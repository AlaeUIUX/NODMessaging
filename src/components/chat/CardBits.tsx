"use client";

import type { ReactNode } from "react";
import { billBalance, billOwed, billShares, requestOwed } from "@/lib/chat/ops";
import { repeatText } from "@/lib/chat/repeat";
import { userById } from "@/lib/chat/store";
import type { Card, CardOp, Message, Repeat } from "@/lib/chat/types";
import { IconCancel, IconRepeat } from "./Icons";
import styles from "./chat.module.css";
import a from "./cardactions.module.css";

/**
 * Small parts several cards share: the line under one that repeats or was
 * changed, the Cancelled tag, and the two things a sender does about money
 * that hasn't come in (mark it paid, send a reminder).
 */

export type UpdateCard = (message: Message, update: (card: Card) => Card) => void;
export type SendOp = (message: Message, op: CardOp) => void;
export type Toast = (text: string, actions?: { label: string; run: () => void }[]) => void;

const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);
export const isToday = (t: number, now = Date.now()) => midnight(t) === midnight(now);
export const clock = (t: number) => new Date(t).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
const day = (t: number) => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" });
/** "14:20" today, "3 Jan" before that. */
export const stamp = (t: number) => (isToday(t) ? clock(t) : day(t));
/** "9:00" today, "Fri 3 Jan, 9:00" on any other day. */
export const dayClock = (t: number) =>
  (isToday(t) ? clock(t) : `${new Date(t).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}, ${clock(t)}`);

/** "Maya", "Maya and Leo", "Maya, Leo and 2 more". */
export function names(ids: string[]) {
  const n = ids.map((id) => userById(id).name);
  if (n.length < 3) return n.join(" and ");
  return n.length === 3 ? `${n[0]}, ${n[1]} and ${n[2]}` : `${n[0]}, ${n[1]} and ${n.length - 2} more`;
}

/** The quiet line under a card's title: how often it comes back, and when it was last changed. */
export function CardNotes({ repeat, at, changedAt, children }: { repeat?: Repeat; at?: number; changedAt?: number; children?: ReactNode }) {
  if (!repeat && !changedAt && !children) return null;
  return (
    <p className={a.notes}>
      {repeat && <span><IconRepeat size={13} />{repeatText(repeat, at ?? 0)}</span>}
      {changedAt && <span>Changed · {stamp(changedAt)}</span>}
      {children}
    </p>
  );
}

/** Says a card was called off, in its kicker. */
export const CancelledTag = () => <span className={a.cancelledTag}><IconCancel size={13} /> Cancelled</span>;

/* ---- money still to come in ---- */

/** Everyone who still owes on a request, an invoice or a bill. */
export function stillOwing(message: Message): string[] {
  const c = message.card;
  if (c?.type === "payment") return c.from.filter((id) => requestOwed(message, id) > 0);
  if (c?.type === "bill") return Object.keys(billShares(c)).filter((id) => billOwed(c, id) > 0);
  return [];
}

export const remindedToday = (c: { nudgedAt?: number }) => !!c.nudgedAt && isToday(c.nudgedAt);

/** A reminder to whoever still owes: once a day, so it stays a nudge. */
export function nudge(message: Message, { updateCard, cardOp, toast }: { updateCard: UpdateCard; cardOp: SendOp; toast: Toast }) {
  const c = message.card;
  const owing = stillOwing(message);
  if ((c?.type !== "payment" && c?.type !== "bill") || !owing.length) return;
  if (remindedToday(c)) { toast("You already sent a reminder today. You can send another tomorrow."); return; }
  const at = Date.now();
  if (c.type === "bill") cardOp(message, { kind: "bill.nudge", at });
  else updateCard(message, (x) => (x.type === "payment" && !x.cancelledAt ? { ...x, nudgedAt: at } : x));
  toast(`Sent a reminder to ${names(owing)}`);
}

/** Paid some other way (cash, a transfer): the sender says so, and can take it back from the note. */
export function markPaid(message: Message, id: string, { updateCard, cardOp, toast }: { updateCard: UpdateCard; cardOp: SendOp; toast: Toast }) {
  const c = message.card;
  const said = `Marked ${userById(id).name} as paid`;
  if (c?.type === "bill") {
    const amount = billOwed(c, id);
    if (!amount) return;
    const at = Date.now();
    cardOp(message, { kind: "bill.pay", userId: id, amount, at });
    toast(said, [{ label: "Undo", run: () => cardOp(message, { kind: "bill.pay", userId: id, amount: -amount, at: at + 1 }) }]);
  } else if (c?.type === "payment") {
    updateCard(message, (x) => (x.type === "payment" && !x.cancelledAt && !x.paidBy.includes(id) ? { ...x, paidBy: [...x.paidBy, id] } : x));
    toast(said, [{
      label: "Undo",
      run: () => updateCard(message, (x) => (x.type === "payment" ? { ...x, paidBy: x.paidBy.filter((p) => p !== id) } : x)),
    }]);
  }
}

/** The bill went down after someone paid: whoever paid it says the difference has gone back. */
export function markReturned(message: Message, id: string, { cardOp, toast }: { cardOp: SendOp; toast: Toast }) {
  const c = message.card;
  const back = c?.type === "bill" ? billBalance(c, id) : 0;
  if (back >= 0) return;
  cardOp(message, { kind: "bill.pay", userId: id, amount: back, at: Date.now() });
  toast(`${userById(id).name} has the difference back`);
}

/**
 * The foot of a card with money still to come: what's left, and Send a
 * reminder for its sender. People who owe see when they were last reminded.
 */
export function NudgeFoot({ message, mine, owes, left, onNudge }: { message: Message; mine: boolean; owes: boolean; left: string; onNudge?: () => void }) {
  const c = message.card;
  if (c?.type !== "payment" && c?.type !== "bill") return null;
  const said = !c.nudgedAt ? "" : mine ? (remindedToday(c) ? "Reminded today" : `Reminded ${stamp(c.nudgedAt)}`) : owes ? `${userById(message.authorId).name} sent a reminder · ${stamp(c.nudgedAt)}` : "";
  if (!mine && !said && !left) return null;
  return (
    <div className={styles.cardFoot}>
      <span>{[left, said].filter(Boolean).join(" · ")}</span>
      {mine && onNudge && !remindedToday(c) && <button className={styles.cardLink} onClick={onNudge}>Send a reminder</button>}
    </div>
  );
}
