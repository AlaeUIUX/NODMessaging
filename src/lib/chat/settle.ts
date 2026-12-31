"use client";

import { useMemo } from "react";
import { kept } from "./kept";
import { billBalance, billShares, money, requestOwed } from "./ops";
import { useChat } from "./store";
import type { Card, Chat, ChatState, Message } from "./types";

/**
 * Settle up: everything still open between two people, both ways, across every
 * chat they're both in, as one figure per currency (nothing is converted).
 *
 * Counted: a share of a bill the other one paid (or what's due back when
 * someone paid more than their share), and a payment request the other one sent. Not counted: anything cancelled, and the two cards Settle up
 * makes itself, which stand for things that are already counted: the payment
 * it posts (mode "sent"), and the request "Ask" posts (an ask, below).
 */

export const isCancelled = (c: Card) => "cancelledAt" in c && !!c.cancelledAt;
/** A request posted by "Ask Charles for €24.50": it covers bills and requests that are counted on their own. */
export const isAsk = (c: Card) => c.type === "payment" && c.mode === "request" && !!c.settles;

export interface OpenLine {
  key: string;
  kind: "bill" | "request";
  /** "owe": you owe them. "owed": they owe you. */
  dir: "owe" | "owed";
  title: string;
  cents: number;
  /** Bills: paid too much, so this goes back to whoever paid it. */
  back?: boolean;
  currency: string;
  chat: Chat;
  message: Message;
}

/** Everything open with one person in one currency. */
export interface OpenWith {
  userId: string;
  currency: string;
  /** Cents. Above zero: you owe them. Below: they owe you. Zero: it evens out. */
  net: number;
  lines: OpenLine[];
  bills: number;
  requests: number;
  /** An ask that's still waiting to be paid, from either of you. */
  asked: Message | null;
  /** "You owe €24.50", "Owes you €24.50" or "You’re even". */
  label: string;
}

/** What's open with each person: a list per person, one entry per currency, biggest first. */
export function openAll(state: Pick<ChatState, "chats" | "messages">, me: string): Map<string, OpenWith[]> {
  const out = new Map<string, Map<string, OpenWith>>();
  const at = (userId: string, currency: string) => {
    let mine = out.get(userId);
    if (!mine) out.set(userId, (mine = new Map()));
    let w = mine.get(currency);
    if (!w) mine.set(currency, (w = { userId, currency, net: 0, lines: [], bills: 0, requests: 0, asked: null, label: "" }));
    return w;
  };
  const add = (userId: string, line: OpenLine) => {
    if (line.cents <= 0) return;
    const w = at(userId, line.currency);
    w.lines.push(line);
    w.net += line.dir === "owe" ? line.cents : -line.cents;
    if (line.kind === "bill") w.bills++; else w.requests++;
  };

  for (const chat of state.chats) {
    if (!chat.memberIds.includes(me)) continue;
    for (const message of state.messages[chat.id] ?? []) {
      const c = message.card;
      if (!c || message.deletedAt || isCancelled(c)) continue;
      if (c.type === "bill") {
        const base = { kind: "bill" as const, title: c.merchant, currency: c.currency, chat, message };
        // Below zero: they paid more than their share, and are due the rest back.
        const share = (id: string) => {
          const left = billBalance(c, id);
          const mine = id === me;
          add(mine ? c.paidBy : id, { ...base, key: `${message.id}:${id}`, dir: mine === left > 0 ? "owe" : "owed", cents: Math.abs(left), back: left < 0 });
        };
        if (c.paidBy !== me) share(me);
        else for (const id of new Set([...Object.keys(billShares(c)), ...c.paid])) if (id !== me) share(id);
      } else if (c.type === "payment" && c.mode === "request") {
        const currency = c.currency ?? "EUR";
        if (isAsk(c)) {
          const other = message.authorId === me ? c.from[0] : c.from.includes(me) ? message.authorId : null;
          const payer = message.authorId === me ? other : me;
          if (other && payer && !c.paidBy.includes(payer)) {
            const w = at(other, currency);
            if (!w.asked || w.asked.createdAt < message.createdAt) w.asked = message;
          }
          continue;
        }
        const base = { kind: "request" as const, title: c.note || "Payment request", currency, chat, message };
        if (message.authorId !== me) add(message.authorId, { ...base, key: `${message.id}:${me}`, dir: "owe", cents: requestOwed(message, me) });
        else for (const id of c.from) add(id, { ...base, key: `${message.id}:${id}`, dir: "owed", cents: id === me ? 0 : requestOwed(message, id) });
      }
    }
  }

  const list = new Map<string, OpenWith[]>();
  for (const [userId, mine] of out) {
    const open = [...mine.values()].filter((w) => w.lines.length > 0);
    if (!open.length) continue;
    for (const w of open) {
      w.lines.sort((a, b) => b.message.createdAt - a.message.createdAt);
      w.label = netText(w);
    }
    list.set(userId, open.sort((a, b) => Math.abs(b.net) - Math.abs(a.net)));
  }
  return list;
}

const NOTHING: OpenWith[] = [];

/** What's open between you and one person, one entry per currency; empty when you're settled. */
export function useOpenWith(userId: string): OpenWith[] {
  const { state, me } = useChat();
  return useMemo(() => openAll(state.data, me).get(userId) ?? NOTHING, [state.data, me, userId]);
}

/** "You owe Charles €24.50", "Charles owes you €24.50", "You and Charles are even". Without a name: "You owe €24.50". */
export function netText(w: Pick<OpenWith, "net" | "currency">, name?: string) {
  const sum = money(Math.abs(w.net), w.currency);
  if (w.net > 0) return `You owe ${name ? `${name} ` : ""}${sum}`;
  if (w.net < 0) return name ? `${name} owes you ${sum}` : `Owes you ${sum}`;
  return name ? `You and ${name} are even` : "You’re even";
}

/** "2 bills and 1 request". */
export function madeOf(w: Pick<OpenWith, "bills" | "requests">) {
  const n = (k: number, word: string) => (k ? `${k} ${word}${k === 1 ? "" : "s"}` : "");
  return [n(w.bills, "bill"), n(w.requests, "request")].filter(Boolean).join(" and ");
}

/** An ask that's been paid pays off what it covered: everything open between the two when it was sent, in its currency. */
export const coveredBy = (ask: Message, w: OpenWith) => w.lines.filter((l) => l.message.createdAt <= ask.createdAt);

/** Asks whose bills and requests have been marked paid on this account, so each is only gone through once. */
export const paidAsks = kept<string[]>("nod.chat.paidasks", []);
