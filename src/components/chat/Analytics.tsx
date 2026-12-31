"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { chatIdentity, initials } from "@/lib/chat/avatar";
import { dayKey, locate, patchBlock, updateMind, useMind, type Mind } from "@/lib/chat/mind";
import { usePrefs } from "@/lib/chat/account";
import { convertCents, moneyShort } from "@/lib/chat/money";
import { readKey } from "@/lib/chat/storage";
import { useNudges, type Nudge } from "@/lib/chat/nudges";
import { billBalance, billOwed, billPaid, billShares, doneColumn, money, requestOwed, unclaimedItems } from "@/lib/chat/ops";
import { isAsk, isCancelled, netText, openAll, type OpenWith } from "@/lib/chat/settle";
import { useChat, userById } from "@/lib/chat/store";
import type { Card, Chat, ChatState, Message, Task } from "@/lib/chat/types";
import { useWidgets, WIDGETS, type Widget } from "@/lib/chat/widgets";
import {
  BLUE, BLUE_INK, ChecklistTrack, clock, cumulative, DAY, daysInMonth, dummyBaseline, monthKey,
  monthName, people, plural, prevMonthKey, prevMonthName, Row, rowMoney, shortDate, shortTime, SHOWN, WEEK, type Upcoming,
} from "./AnalyticsParts";
import { outcome } from "./Artifacts";
import Avatar from "./Avatar";
import {
  IconAt, IconBell, IconBoard, IconCalendar, IconCheck, IconChecklist, IconClock, IconGrid, IconLocation, IconMinus, IconMoneyReceive,
  IconMoneySend, IconPlus, IconPoll, IconReceipt, IconRoute, IconSliders,
} from "./Icons";
import Logo from "./Logo";
import { HoldMenu } from "./MindHold";
import { MyTasks } from "./Project";
import { SettleUpSheet, SettleWatcher } from "./SettleUp";
import { Sheet, useNow } from "./ui";
import { TrendChart } from "./Charts";
import { BoardsSheet, bucketOf, currencyOf, isOverdue, isPast, messageStats, nextUp, placeOf, spendSeries, spendTicks, WidgetBody, weekItems, whenText } from "./WidgetBodies";
import { AddWidgetSheet, EditWidgetSheet, WidgetBoard, widgetTitle, type WidgetContext } from "./Widgets";
import { Segmented } from "./ui";
import styles from "./chat.module.css";
import s from "./activity.module.css";
import g from "./widgets.module.css";

/**
 * Analytics: your dashboard, made of widgets you pick, size and arrange
 * (lib/chat/widgets.ts; drawn in WidgetBodies.tsx). Below is what each
 * kind of card feeds, from the original condensed dashboard —
 * a spend chart up top, then Needs you / Tasks / Checklists / This week /
 * Messages, each with its own chart shape. Tapping a section is what reveals
 * what's contributing to it: the itemized list opens in a sheet, never
 * sitting on the page by default.
 *
 * Where every card type lives, so nothing is ambiguously "sort of covered":
 *   payment, bill      → Spending + Balances, each in its own currency (never
 *                         converted) + Needs you (Payment bucket); paid back
 *                         to you → Spending's "paid back" line. The payment
 *                         and the "ask" Settle up posts stand for bills and
 *                         requests counted on their own, so they add nothing
 *                         (lib/chat/settle.ts)
 *   project (boards)   → Tasks widget (stage gauge, MyTasks drill-down)
 *   checklist (items)  → Checklists widget (per-list dot tracks)
 *   checklist (a       → Needs you (Request bucket) — someone asking to edit
 *     pending `requests`) is a distinct owner decision, not open-items progress
 *   poll               → Needs you (Votes bucket) — folded in per the mockup,
 *                         no separate Polls widget anymore
 *   event, plan        → Needs you (RSVP bucket) when a response is owed;
 *                         timed events/stops → This week
 *   reminder           → This week, and Needs you (Reminder) for 30 minutes
 *                         after it goes off: it's asking you to do something now
 *   reminder in Mind   → the same two, marked "From Mind", but until you tick
 *                         it off: once it's past it counts as overdue
 *   "Remind me about   → Up next and This week, and Needs you for 30 minutes;
 *     this" (nudges)      a tap goes to the message
 *   anything cancelled → nowhere
 *   @mention (unread)  → Needs you (Mention): someone asked you by name
 *   location           → excluded — a live status, not a trackable metric
 *   sketch, tictactoe,
 *   wheel              → excluded — playful one-offs, not analytics
 */

type Category = "together" | "money" | "artifacts";

const CATEGORY: Record<Card["type"], Category> = {
  poll: "together", checklist: "together", reminder: "together", event: "together",
  plan: "together", project: "together", location: "together", mind: "together",
  payment: "money", bill: "money",
  sketch: "artifacts", tictactoe: "artifacts", wheel: "artifacts",
  opRef: "together",
};

export const KIND_LABEL: Record<Card["type"], string> = {
  poll: "Poll", checklist: "Checklist", reminder: "Reminder", event: "Event", location: "Location",
  plan: "Plan", project: "Board", bill: "Bill", payment: "Payment", mind: "From Mind",
  sketch: "Doodle", tictactoe: "Tic-tac-toe", wheel: "Wheel",
  opRef: "Operation",
};

/** One icon per kind — the same glyph wherever a row needs to identify what it is. */
const CARD_ICON: Partial<Record<Card["type"], ReactNode>> = {
  poll: <IconPoll size={15} />, checklist: <IconChecklist size={15} />, reminder: <IconBell size={15} />,
  location: <IconLocation size={15} />, event: <IconCalendar size={15} />, plan: <IconRoute size={15} />,
  project: <IconBoard size={15} />, bill: <IconReceipt size={15} />,
};
const cardIcon = (c: Card) => (c.type === "payment" ? (c.mode === "sent" ? <IconMoneySend size={15} /> : <IconMoneyReceive size={15} />) : CARD_ICON[c.type]);

type StatKind = "type" | "progress" | "people" | "time";
interface Stat { kind: StatKind; text: string }

interface ActivityItem {
  message: Message;
  chat: Chat;
  category: Category;
  kind: string;
  title: string;
  stats: Stat[];
  /** What it needs, in a few words. */
  detail: string;
  needsMe: boolean;
  resolved: boolean;
}

/** One line of a money breakdown: who or what, and exactly how much, in its own currency. */
export interface MoneyRow { key: string; title: string; detail: string; amount: number; currency: string; chat: Chat; message: Message }


/** One line each: what it is, and where it stands — independent of `lib/chat/open`'s
 * "still open" semantics, since this feed shows finished and one-off items too. */
function summarize(message: Message, me: string, now: number): Omit<ActivityItem, "message" | "chat" | "kind"> | null {
  const c = message.card;
  if (!c || message.deletedAt || isCancelled(c)) return null;
  const category = CATEGORY[c.type];

  switch (c.type) {
    // Operation requests and broadcasts have their own views (the Operation page).
    case "opRef":
      return null;
    case "checklist": {
      const done = c.items.filter((i) => i.doneBy).length;
      const left = c.items.length - done;
      const canEdit = c.everyoneCanEdit || message.authorId === me || c.editors.includes(me);
      const pct = c.items.length ? Math.round((done / c.items.length) * 100) : 0;
      return {
        category, title: c.title,
        stats: [{ kind: "type", text: plural(c.items.length, "item") }, { kind: "progress", text: `${pct}%` }],
        detail: left ? `${left} of ${c.items.length} left` : "All done", needsMe: left > 0 && canEdit, resolved: left === 0,
      };
    }
    case "poll": {
      const open = c.closedAt === null && now < c.closesAt;
      const voted = c.options.some((o) => o.votes.includes(me));
      // Distinct voters, not total selections — a `multiple: true` poll would otherwise double-count.
      const votes = new Set(c.options.flatMap((o) => o.votes)).size;
      return {
        category, title: c.question, stats: [{ kind: "type", text: plural(votes, "vote") }],
        detail: !open ? "Closed" : voted ? "You voted" : "Waiting for your vote", needsMe: open && !voted, resolved: !open,
      };
    }
    case "event": {
      const open = c.startsAt > now;
      const mine = c.rsvps[me];
      const going = Object.values(c.rsvps).filter((r) => r === "going").length;
      return {
        category, title: c.title,
        stats: [{ kind: "type", text: shortDate(c.startsAt) }, { kind: "people", text: `${going} going` }],
        detail: !open ? "Past" : mine === "going" ? "You're in" : mine ? "You responded" : "Waiting for your RSVP",
        needsMe: open && !mine, resolved: !open,
      };
    }
    case "reminder": {
      const fired = c.firedAt !== null || c.at <= now;
      return { category, title: c.text, stats: [{ kind: "type", text: shortTime(c.at) }], detail: fired ? "Done" : "Upcoming", needsMe: false, resolved: fired };
    }
    case "location": {
      const live = c.live && (c.until ?? 0) > now;
      return {
        category, title: c.place, stats: [{ kind: "type", text: c.live ? "Live" : "Static" }],
        detail: !c.live ? "Shared" : live ? "Sharing live" : "Sharing ended", needsMe: false, resolved: !live,
      };
    }
    case "plan": {
      const stops = c.days.flatMap((d) => d.stops);
      const done = stops.filter((x) => x.doneBy).length;
      const left = stops.filter((x) => !x.doneBy);
      const pct = stops.length ? Math.round((done / stops.length) * 100) : 0;
      // Absent from `rsvps` means never responded (no implicit default) — still relevant to ask while the plan has open stops.
      const neverRsvpd = !(me in c.rsvps) && left.length > 0;
      return {
        category, title: c.title,
        stats: [{ kind: "type", text: plural(stops.length, "stop") }, { kind: "progress", text: `${pct}%` }],
        detail: left.length ? `${left.length} of ${stops.length} left` : "Done",
        needsMe: left.some((x) => x.owner === me) || neverRsvpd, resolved: left.length === 0,
      };
    }
    case "project": {
      const done = doneColumn(c);
      const live = Object.values(c.tasks).filter((t) => !t.deleted);
      const open = live.filter((t) => t.column !== done).length;
      const mine = live.filter((t) => t.assignee === me && t.column !== done).length;
      const pct = live.length ? Math.round(((live.length - open) / live.length) * 100) : 0;
      return {
        category, title: c.name,
        stats: [{ kind: "type", text: plural(live.length, "task") }, { kind: "progress", text: `${pct}%` }],
        detail: !live.length ? "No tasks yet" : open ? `${open} open${mine ? ` · ${mine} yours` : ""}` : "All done",
        needsMe: mine > 0, resolved: live.length > 0 && open === 0,
      };
    }
    case "payment": {
      const sum = money(Math.round(c.amount * 100), c.currency);
      if (c.mode === "sent") {
        const isAuthor = message.authorId === me;
        return {
          category, title: c.note || "Payment", stats: [{ kind: "type", text: sum }],
          detail: `${isAuthor ? "You sent" : "Sent to you"} · ${sum}`, needsMe: false, resolved: true,
        };
      }
      const unpaid = c.from.filter((id) => !c.paidBy.includes(id));
      const owe = requestOwed(message, me) > 0;
      return {
        category, title: c.note || `Request · ${sum}`, stats: [{ kind: "type", text: sum }],
        detail: owe ? `You owe ${sum}` : unpaid.length ? `${unpaid.length} unpaid` : "Settled",
        needsMe: owe, resolved: unpaid.length === 0,
      };
    }
    case "bill": {
      const shares = billShares(c);
      const owing = Object.keys(shares).filter((id) => billOwed(c, id) > 0);
      const unclaimed = unclaimedItems(c).length;
      const mine = owing.includes(me);
      return {
        category, title: c.merchant,
        stats: [{ kind: "type", text: money(c.total, c.currency) }, { kind: "people", text: people(Object.keys(shares).length) }],
        detail: mine ? `You owe ${money(billOwed(c, me), c.currency)}` : unclaimed ? `${unclaimed} unclaimed` : owing.length ? `${owing.length} to pay` : "Settled",
        needsMe: mine, resolved: owing.length === 0 && unclaimed === 0,
      };
    }
    case "tictactoe": {
      const res = outcome(c.board);
      const moves = c.board.filter(Boolean).length;
      return {
        category, title: "Tic-tac-toe", stats: [{ kind: "type", text: plural(moves, "move") }],
        detail: !res ? "In progress" : res.winner === "draw" ? "A draw" : `${res.winner === me ? "You" : userById(res.winner).name} won`,
        needsMe: false, resolved: !!res,
      };
    }
    case "sketch":
      return {
        category, title: c.prompt || "Doodle", stats: [{ kind: "type", text: plural(c.strokes.length, "stroke") }],
        detail: c.strokes.length ? "In progress" : "Empty canvas", needsMe: false, resolved: false,
      };
    // Something shared from Mind is a pointer, not a task: it has nothing to finish.
    case "mind":
      return null;
    case "wheel": {
      const last = c.spins[c.spins.length - 1];
      return {
        category, title: c.question, stats: [{ kind: "type", text: plural(c.spins.length, "spin") }],
        detail: last ? `Landed on ${c.options[last.index]}` : `${c.options.length} options`, needsMe: false, resolved: false,
      };
    }
  }
}


type SheetKind = "needs" | "tasks" | "checklists" | "spent" | "owe" | "owed" | "boards" | "polls" | "plans" | "week" | "chats" | null;
/**
 * What's waiting on you, most urgent first. Mentions and reminders count as
 * well: someone asked you something by name, or a reminder you were sent is
 * due (for 30 minutes after it fires). Your own unfinished checklists don't:
 * nobody is waiting on them (they're in Checklists and Your tasks).
 */
export type NeedsCategory = "Reminder" | "Mention" | "Votes" | "RSVP" | "Payment" | "Request";
export const NEEDS: NeedsCategory[] = ["Reminder", "Mention", "Votes", "RSVP", "Payment", "Request"];
export const NEEDS_ACTION: Record<NeedsCategory, string> = { Reminder: "Done", Mention: "Reply", Votes: "Vote", RSVP: "Going", Payment: "Pay", Request: "Review" };
/** How a count reads: "2 to reply". */
export const NEEDS_WORDS: Record<NeedsCategory, string> = { Reminder: "due", Mention: "to reply", Votes: "to vote", RSVP: "to answer", Payment: "to pay", Request: "to review" };
const CARD_NEEDS_CATEGORY: Partial<Record<Card["type"], NeedsCategory>> = { poll: "Votes", event: "RSVP", plan: "RSVP", payment: "Payment", bill: "Payment" };
/* Requests are ink: the palest blue step was too soft against the card (1.3:1) to read as a block. */
export const NEEDS_TONE: Record<NeedsCategory, string> = { Reminder: BLUE.a6, Mention: BLUE.a5, Votes: BLUE.base, RSVP: BLUE.a2, Payment: BLUE.a3, Request: "var(--ink)" };
export const NEEDS_INK: Record<NeedsCategory, string> = { Reminder: BLUE_INK.a6, Mention: BLUE_INK.a5, Votes: BLUE_INK.base, RSVP: BLUE_INK.a2, Payment: BLUE_INK.a3, Request: "var(--bg)" };
export const NEEDS_ICON: Record<NeedsCategory, ReactNode> = {
  Reminder: <IconBell size={15} />, Mention: <IconAt size={15} />, Votes: <IconPoll size={15} />,
  RSVP: <IconCalendar size={15} />, Payment: <IconMoneySend size={15} />, Request: <IconChecklist size={15} />,
};

/** Open and untouched this long: stalled. */
export const STALLED_AFTER = 3 * DAY;
/** Something that has started stays in Up next (and a due reminder in Needs you) this long. */
export const LIVE_FOR = 30 * 60_000;

/** A task on any board in your chats, with where it lives. */
export interface BoardTask {
  task: Task;
  board: string;
  boardKey: string;
  chat: Chat;
  message: Message;
  stage: "todo" | "doing" | "done";
  /** When anything on it last changed. */
  touched: number;
}
export interface BoardSummary { key: string; name: string; chat: Chat; message: Message; todo: number; doing: number; done: number }
export interface PollSummary {
  key: string; question: string; chat: Chat; message: Message;
  open: boolean; voted: boolean; closesAt: number; voters: number;
  /** Most votes first. */
  options: { label: string; votes: number; mine: boolean }[];
}
export interface PlanSummary {
  key: string; title: string; chat: Chat; message: Message; total: number; done: number;
  /** Stops still to do, soonest first; `at` is the stop's time, or its day. */
  next: { key: string; title: string; at: number; timed: boolean; place?: string }[];
}
export interface NeedsEntry {
  key: string; category: NeedsCategory; title: string; detail: string;
  /** Where it is. A reminder from Mind is in no chat: it has `mind`, its item's id, instead. */
  chat?: Chat; message?: Message; mind?: string;
}
/** What a person keeps for themselves that belongs on the dashboard too. */
export interface Own { mind?: Mind | null; nudges?: Nudge[] }
const NO_OWN: Own = {};
type ChecklistItem = ActivityItem & { message: Message & { card: Extract<Card, { type: "checklist" }> } };

/**
 * One currency's money. Nothing is ever converted: a bill in pounds counts in
 * pounds, and each Spending or Balances widget shows the one currency it keeps.
 */
export interface MoneyBucket {
  currency: string;
  youOwe: number;
  owedToYou: number;
  owedByIds: Set<string>;
  oweRows: MoneyRow[];
  owedRows: MoneyRow[];
  /** Your share of what went out this month, and last month to the same scale. */
  spent: number;
  spentLastMonth: number;
  spentRows: MoneyRow[];
  /** The demo's everyday baseline, in the main currency only. */
  spentOther: number;
  spendCurCum: number[];
  spendPrevCum: number[];
  /** Paid back to you this month: requests and bill shares people settled. */
  received: number;
  receivedRows: MoneyRow[];
}

/** One message, for the Messages widget's filters (whose, which chat). */
export interface MessageLog { chat: string; group: string | null; author: string; at: number }

/** Monday 00:00 of the week `t` is in. */
export function weekStart(t: number) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

/** Everything the dashboard's widgets draw from, in one pass over your chats. */
export function buildDashboard(state: ChatState, me: string, now: number, home = "EUR", own: Own = NO_OWN) {
  const items: ActivityItem[] = [];
  const upcoming: Upcoming[] = [];
  const messageLog: MessageLog[] = [];
  const mentions: (NeedsEntry & { message: Message })[] = [];
  const dueReminders: NeedsEntry[] = [];
  // This week runs Monday to Sunday, earlier days included; Up next looks a full seven days ahead from now.
  const monday = weekStart(now);
  const sunday = monday + WEEK;
  const horizon = Math.max(sunday, now + WEEK);
  const myName = userById(me).name;

  // In the first few days of a real month there's barely any "this month" spend to
  // draw — a near-empty sliver nobody can read anything into. A prototype is for
  // showing the vision, so the hero shows the last *complete* month instead until
  // there's enough of the real one to be worth looking at.
  const nowDate = new Date(now);
  const earlyInMonth = nowDate.getDate() <= 3;
  const heroRef = earlyInMonth ? new Date(nowDate.getFullYear(), nowDate.getMonth() - 1, 1) : nowDate;
  const heroNow = heroRef.getTime();
  const thisMonth = monthKey(heroNow);
  const lastMonth = prevMonthKey(heroNow);
  const curDays = earlyInMonth ? daysInMonth(heroRef.getFullYear(), heroRef.getMonth()) : nowDate.getDate();
  const prevRef = new Date(heroRef.getFullYear(), heroRef.getMonth() - 1, 1);
  const prevDaysTotal = daysInMonth(prevRef.getFullYear(), prevRef.getMonth());

  const byStage = { todo: 0, inProgress: 0, done: 0 };
  let overdueTasks = 0;
  const accessRequests: { chat: Chat; message: Message; title: string; count: number }[] = [];
  const boardTasks: BoardTask[] = [];
  const boards: BoardSummary[] = [];
  const polls: PollSummary[] = [];
  const plans: PlanSummary[] = [];

  // Someone's ask to settle up stands for everything open between you when they sent it: one thing to pay, not each of them again.
  const asks = new Map<string, number>();
  for (const list of Object.values(state.messages)) {
    for (const m of list) {
      const c = m.card;
      if (c?.type !== "payment" || m.deletedAt || !isAsk(c) || !requestOwed(m, me)) continue;
      const k = `${m.authorId}:${c.currency ?? "EUR"}`;
      asks.set(k, Math.max(asks.get(k) ?? 0, m.createdAt));
    }
  }
  const inAsk = (m: Message) => {
    const c = m.card;
    if (c?.type !== "bill" && c?.type !== "payment") return false;
    if (isAsk(c)) return false;
    return m.createdAt <= (asks.get(`${c.type === "bill" ? c.paidBy : m.authorId}:${c.currency ?? "EUR"}`) ?? 0);
  };

  // Money, kept apart per currency: a payment or a bill counts in its own (see lib/chat/money.ts).
  type Building = MoneyBucket & { curDaily: number[]; prevDaily: number[] };
  const buckets = new Map<string, Building>();
  const B = (currency: string): Building => {
    let b = buckets.get(currency);
    if (!b) {
      b = {
        currency, youOwe: 0, owedToYou: 0, owedByIds: new Set(), oweRows: [], owedRows: [],
        spent: 0, spentLastMonth: 0, spentRows: [], spentOther: 0, spendCurCum: [], spendPrevCum: [],
        received: 0, receivedRows: [],
        curDaily: new Array(curDays).fill(0) as number[], prevDaily: new Array(prevDaysTotal).fill(0) as number[],
      };
      buckets.set(currency, b);
    }
    return b;
  };
  B(home);
  /** Your share, spent: into the chart, the month's total, and (this month) a row. */
  const spend = (b: Building, cents: number, at: number, r: Omit<MoneyRow, "amount" | "currency">) => {
    const mk = monthKey(at);
    const day = new Date(at).getDate();
    if (mk === thisMonth) {
      if (day <= curDays) b.curDaily[day - 1] += cents;
      b.spent += cents;
      b.spentRows.push({ ...r, amount: cents, currency: b.currency });
    } else if (mk === lastMonth) {
      if (day <= prevDaysTotal) b.prevDaily[day - 1] += cents;
      b.spentLastMonth += cents;
    }
  };
  /**
   * Paid back to you. The backend counts it in the month you were paid; the
   * prototype doesn't keep when someone paid, so it uses the request's month.
   */
  const receive = (b: Building, cents: number, at: number, r: Omit<MoneyRow, "amount" | "currency">) => {
    if (monthKey(at) !== thisMonth) return;
    b.received += cents;
    b.receivedRows.push({ ...r, amount: cents, currency: b.currency });
  };

  for (const chat of state.chats) {
    if (!chat.memberIds.includes(me)) continue;
    const label = chatIdentity(chat, me, userById).label;
    const messages = state.messages[chat.id] ?? [];
    const lastRead = state.lastReadAt[readKey(chat.id, me)] ?? 0;

    for (const m of [...(state.archive[chat.id] ?? []), ...messages]) {
      if (m.deletedAt) continue;
      if (now - m.createdAt < 14 * DAY) messageLog.push({ chat: chat.id, group: chat.groupId ?? null, author: m.authorId, at: m.createdAt });
    }

    for (const message of messages) {
      // Someone asked you something by name, and you haven't read it yet.
      if (!message.deletedAt && message.authorId !== me && message.createdAt > lastRead && message.body.includes(`@${myName}`)) {
        mentions.push({
          key: `at:${message.id}`, category: "Mention", title: message.body.replace(/\s+/g, " ").trim(),
          detail: `${userById(message.authorId).name} mentioned you`, chat, message,
        });
      }
      const c = message.card;
      if (!c || message.deletedAt || isCancelled(c)) continue;
      const sum = summarize(message, me, now);
      if (sum) items.push({ message, chat, kind: KIND_LABEL[c.type], ...sum });

      // A payment or an ask from Settle up covers bills and requests that are counted below on their own.
      if (c.type === "payment" && !c.settles) {
        const currency = c.currency ?? "EUR";
        const b = B(currency);
        const cents = Math.round(c.amount * 100);
        const at = message.createdAt;
        if (c.mode === "sent" && message.authorId === me) {
          spend(b, cents, at, { key: message.id, title: c.note || "Payment sent", detail: `To ${c.from.map((id) => userById(id).name).join(", ")}`, chat, message });
        }
        if (c.mode === "request") {
          if (c.from.includes(me) && !c.paidBy.includes(me)) {
            b.youOwe += cents;
            b.oweRows.push({ key: message.id, title: c.note || "Payment request", detail: `To ${userById(message.authorId).name}`, amount: cents, currency, chat, message });
          }
          if (message.authorId === me) {
            for (const id of c.from) {
              if (c.paidBy.includes(id)) {
                receive(b, cents, at, { key: `${message.id}:${id}:back`, title: userById(id).name, detail: c.note || "Payment request", chat, message });
                continue;
              }
              b.owedToYou += cents;
              b.owedByIds.add(id);
              b.owedRows.push({ key: `${message.id}:${id}`, title: userById(id).name, detail: c.note || "Payment request", amount: cents, currency, chat, message });
            }
          }
          if (c.from.includes(me) && c.paidBy.includes(me)) {
            spend(b, cents, at, { key: `${message.id}:paid`, title: c.note || "Payment request", detail: `To ${userById(message.authorId).name}`, chat, message });
          }
        }
      }
      if (c.type === "checklist" && message.authorId === me && c.requests.length > 0) {
        accessRequests.push({ chat, message, title: c.title, count: c.requests.length });
      }
      if (c.type === "bill") {
        // A bill is in its own currency, and counts there.
        const b = B(c.currency);
        const shares = billShares(c);
        const mine = shares[me] ?? 0;
        /** What's left of someone's share. Below zero, they paid too much and the rest goes back to them. */
        const owe = (amount: number, to: string) => {
          b.youOwe += amount;
          b.oweRows.push({ key: `${message.id}:${to}`, title: c.merchant, detail: `${to === c.paidBy ? "To" : "Back to"} ${userById(to).name}`, amount, currency: c.currency, chat, message });
        };
        const owed = (amount: number, by: string) => {
          b.owedByIds.add(by);
          b.owedToYou += amount;
          b.owedRows.push({ key: `${message.id}:${by}`, title: userById(by).name, detail: c.merchant, amount, currency: c.currency, chat, message });
        };
        if (c.paidBy !== me) {
          const left = billBalance(c, me);
          if (left > 0) owe(left, c.paidBy);
          if (left < 0) owed(-left, c.paidBy);
        } else {
          for (const id of new Set([...Object.keys(shares), ...c.paid])) {
            if (id === me) continue;
            const left = billBalance(c, id);
            const back = Math.min(billPaid(c, id), shares[id] ?? 0);
            if (back > 0) receive(b, back, message.createdAt, { key: `${message.id}:${id}:back`, title: userById(id).name, detail: c.merchant, chat, message });
            if (left > 0) owed(left, id);
            if (left < 0) owe(-left, id);
          }
        }
        const gone = c.paidBy === me ? (c.paid.includes(me) ? mine : 0) : Math.min(billPaid(c, me), mine);
        if (gone > 0) {
          spend(b, gone, message.createdAt, { key: `${message.id}:bill`, title: c.merchant, detail: c.paidBy === me ? "Your share" : `Paid to ${userById(c.paidBy).name}`, chat, message });
        }
      }
      if (c.type === "event" && c.startsAt >= monday && c.startsAt < horizon) {
        const going = Object.values(c.rsvps).filter((r) => r === "going").length;
        upcoming.push({ key: `ev:${message.id}`, at: c.startsAt, timed: true, title: c.title, sub: `${c.place ? `${c.place} · ` : ""}${going} going · ${label}`, icon: <IconCalendar size={15} />, chat, message });
      }
      if (c.type === "reminder" && c.at >= monday && c.at < horizon && (c.audience === "everyone" || message.authorId === me)) {
        // One that has gone off still shows on its day, as past.
        upcoming.push({ key: `rem:${message.id}`, at: c.at, timed: true, title: c.text, sub: `Reminder · ${label}`, icon: <IconBell size={15} />, chat, message });
        if (c.at <= now && now - c.at < LIVE_FOR) {
          dueReminders.push({ key: `rem:${message.id}`, category: "Reminder", title: c.text, detail: `Due ${clock(c.at)}`, chat, message });
        }
      }
      if (c.type === "plan") {
        const going = c.rsvps[me] === "going";
        for (const stop of c.days.flatMap((x) => x.stops)) {
          if (stop.at === null || stop.at < monday || stop.at > horizon) continue;
          if (stop.owner === me || going) upcoming.push({ key: `stop:${stop.id}`, at: stop.at, timed: true, done: !!stop.doneBy, title: stop.title, sub: `${c.title}${stop.place ? ` · ${stop.place}` : ""}`, icon: <IconRoute size={15} />, chat, message });
        }
        const stops = c.days.flatMap((d) => d.stops.map((x) => ({ x, day: d.date })));
        plans.push({
          key: message.id, title: c.title, chat, message,
          total: stops.length, done: stops.filter(({ x }) => x.doneBy).length,
          next: stops
            .filter(({ x, day }) => !x.doneBy && (x.at ?? day + DAY) >= now)
            .map(({ x, day }) => ({ key: x.id, title: x.title, at: x.at ?? day, timed: x.at !== null, place: x.place }))
            .sort((a, b) => a.at - b.at),
        });
      }
      if (c.type === "poll") {
        const voters = new Set(c.options.flatMap((o) => o.votes)).size;
        polls.push({
          key: message.id, question: c.question, chat, message,
          open: c.closedAt === null && now < c.closesAt,
          voted: c.options.some((o) => o.votes.includes(me)),
          closesAt: c.closedAt ?? c.closesAt, voters,
          options: c.options.map((o) => ({ label: o.label, votes: o.votes.length, mine: o.votes.includes(me) })).sort((a, b) => b.votes - a.votes),
        });
      }
      if (c.type === "project") {
        const doneCol = doneColumn(c);
        const firstCol = c.columns[0]?.id;
        const summary: BoardSummary = { key: message.id, name: c.name, chat, message, todo: 0, doing: 0, done: 0 };
        for (const t of Object.values(c.tasks)) {
          if (t.deleted) continue;
          const stage = t.column === doneCol ? "done" : t.column === firstCol ? "todo" : "doing";
          summary[stage]++;
          boardTasks.push({ task: t, board: c.name, boardKey: message.id, chat, message, stage, touched: Math.max(t.createdAt, ...Object.values(t.updatedAt)) });
          if (t.assignee !== me) continue;
          if (stage === "done") byStage.done++;
          else if (stage === "todo") byStage.todo++;
          else byStage.inProgress++;
          if (stage !== "done" && t.due !== null && t.due < now) overdueTasks++;
          // Only a task can be overdue: it stays until it's done, whatever week it was due in.
          if (stage !== "done" && t.due !== null && t.due < horizon) {
            upcoming.push({ key: `task:${t.id}`, at: t.due, timed: false, title: t.title, sub: c.name, icon: <IconClock size={15} />, chat, message });
          }
        }
        boards.push(summary);
      }
    }
  }

  // Your own reminders. One in Mind waits until you tick it off, however old; one on a message rings once, like a chat's.
  for (const b of Object.values(own.mind?.blocks ?? {})) {
    if (b.kind !== "reminder" || b.done || !b.at || b.at >= horizon) continue;
    const title = b.title || "Reminder";
    upcoming.push({ key: `mind:${b.id}`, at: b.at, timed: true, title, sub: "From Mind", icon: <IconBell size={15} />, mind: b.id });
    if (b.at <= now) {
      dueReminders.push({ key: `mind:${b.id}`, category: "Reminder", title, detail: `Due ${dayKey(b.at) === dayKey(now) ? clock(b.at) : shortDate(b.at)}`, mind: b.id });
    }
  }
  for (const n of own.nudges ?? []) {
    if (n.at >= horizon || (n.firedAt === null ? n.at < monday : now - n.at >= LIVE_FOR)) continue;
    const chat = state.chats.find((c) => c.id === n.chatId);
    const message = [...(state.archive[n.chatId] ?? []), ...(state.messages[n.chatId] ?? [])].find((m) => m.id === n.messageId);
    if (!chat?.memberIds.includes(me) || !message || message.deletedAt) continue;
    const label = chatIdentity(chat, me, userById).label;
    upcoming.push({ key: `nudge:${n.id}`, at: n.at, timed: true, title: n.text, sub: `About a message · ${label}`, icon: <IconBell size={15} />, chat, message });
    if (n.at <= now && now - n.at < LIVE_FOR) {
      dueReminders.push({ key: `nudge:${n.id}`, category: "Reminder", title: n.text, detail: `Due ${clock(n.at)}`, chat, message });
    }
  }

  items.sort((a, b) => b.message.createdAt - a.message.createdAt);
  upcoming.sort((a, b) => a.at - b.at);
  polls.sort((a, b) => b.message.createdAt - a.message.createdAt);
  plans.sort((a, b) => (a.next[0]?.at ?? Infinity) - (b.next[0]?.at ?? Infinity));
  messageLog.sort((a, b) => a.at - b.at);

  // A plausible few-euros-a-day baseline, so the hero chart is never a flat empty
  // line on a fresh account or right after the month turns over — added on top of
  // whatever's really there, in the main currency only, and folded into its totals.
  const main = B(home);
  const dummyCur = main.curDaily.map((_, i) => convertCents(dummyBaseline(i), "EUR", home));
  // Last month gets its own shape (a few days along, a little heavier), so the comparison means something.
  const dummyPrev = main.prevDaily.map((_, i) => convertCents(Math.round(dummyBaseline(i + 9) * 1.18), "EUR", home));
  main.spentOther = dummyCur.reduce((a, b) => a + b, 0);
  main.spent += main.spentOther;
  main.spentLastMonth += dummyPrev.reduce((a, b) => a + b, 0);
  main.curDaily = main.curDaily.map((v, i) => v + dummyCur[i]);
  main.prevDaily = main.prevDaily.map((v, i) => v + dummyPrev[i]);

  const money: Record<string, MoneyBucket> = {};
  for (const { curDaily, prevDaily, ...b } of buckets.values()) {
    const big = (a: MoneyRow, z: MoneyRow) => z.amount - a.amount;
    money[b.currency] = {
      ...b,
      spendCurCum: cumulative(curDaily),
      spendPrevCum: cumulative(prevDaily),
      spentRows: b.spentRows.sort(big), oweRows: b.oweRows.sort(big), owedRows: b.owedRows.sort(big), receivedRows: b.receivedRows.sort(big),
    };
  }
  // The main currency first, then the rest by how much is in them.
  const weight = (b: MoneyBucket) => b.spent + b.youOwe + b.owedToYou + b.received;
  const currencies = Object.values(money)
    .filter((b) => b.currency === home || weight(b) > 0)
    .sort((a, b) => (a.currency === home ? -1 : b.currency === home ? 1 : weight(b) - weight(a)))
    .map((b) => b.currency);

  const needsEntries: NeedsEntry[] = [
    ...dueReminders,
    ...mentions.sort((a, b) => b.message.createdAt - a.message.createdAt),
    ...items
      .filter((it) => it.needsMe && !["project", "checklist"].includes(it.message.card!.type) && !inAsk(it.message))
      .map((it) => ({ key: it.message.id, category: CARD_NEEDS_CATEGORY[it.message.card!.type]!, title: it.title, detail: it.detail, chat: it.chat, message: it.message })),
    ...accessRequests.map((r) => ({
      key: `access:${r.message.id}`, category: "Request" as const, title: r.title,
      detail: `${r.count} ${r.count === 1 ? "person" : "people"} asked to edit`, chat: r.chat, message: r.message,
    })),
  ];
  const needsCounts = Object.fromEntries(NEEDS.map((c) => [c, 0])) as Record<NeedsCategory, number>;
  for (const it of needsEntries) needsCounts[it.category]++;

  const checklistList = (items.filter((it) => it.message.card!.type === "checklist") as ChecklistItem[])
    .sort((a, b) => b.message.createdAt - a.message.createdAt);

  return {
    home, money, currencies, items, upcoming, monday, messageLog,
    chats: state.chats.filter((c) => c.memberIds.includes(me)),
    byStage, overdueTasks, heroNow,
    needsEntries, needsCounts,
    checklistList,
    openChecklists: checklistList.filter((it) => !it.resolved),
    doneChecklists: checklistList.filter((it) => it.resolved),
    listDone: checklistList.reduce((n, it) => n + it.message.card.items.filter((i) => i.doneBy).length, 0),
    listTotal: checklistList.reduce((n, it) => n + it.message.card.items.length, 0),
    boardTasks, boards, polls, plans,
  };
}
export type DashData = ReturnType<typeof buildDashboard>;

export default function AnalyticsTab({ onOpenChat, onSettings }: {
  /** A tapped item opens in its chat, scrolled to and highlighted. */
  onOpenChat: (chat: Chat, messageId?: string) => void;
  /** Your avatar opens Settings, as on every tab. */
  onSettings: () => void;
}) {
  const { state, me } = useChat();
  const meUser = userById(me);
  const now = useNow(60_000);
  const dateLabel = new Date(now).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const hour = new Date(now).getHours();
  const greetingWord = hour < 5 ? "Good night" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const [allNeeds, setAllNeeds] = useState(false);
  const [sheet, setSheet] = useState<SheetKind>(null);
  /** The widget a sheet was opened from: a board sheet follows its view and board. */
  const [from, setFrom] = useState<Widget | null>(null);
  const open = (chat: Chat, message: Message) => onOpenChat(chat, message.id);
  /** The person whose Settle up sheet is open, and the currency it starts on. */
  const [settling, setSettling] = useState<{ userId: string; currency: string } | null>(null);
  /** A reminder kept in Mind, opened from a row. */
  const [reminder, setReminder] = useState<string | null>(null);
  const { mind } = useMind(me);
  const nudges = useNudges(me);

  const widgets = useWidgets(me);
  const [editing, setEditing] = useState(false);
  /** The add sheet: on its intro (an empty dashboard), or straight to the widgets. */
  const [adding, setAdding] = useState<"intro" | "add" | null>(null);
  /** The widget just added, which pops in. */
  const [fresh, setFresh] = useState<string | null>(null);
  const [editingWidget, setEditingWidget] = useState<Widget | null>(null);
  const [menu, setMenu] = useState<{ w: Widget; el: HTMLElement } | null>(null);
  const [toast, setToast] = useState<{ text: string; id: number; undo?: () => void; leaving?: boolean } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Money is kept per currency; the main one (Settings › Currency) is where a new money widget starts.
  const [prefs] = usePrefs(me);
  const data = useMemo(() => buildDashboard(state.data, me, now, prefs.currency, { mind, nudges }), [state.data, me, now, prefs.currency, mind, nudges]);
  const between = useMemo(() => openAll(state.data, me), [state.data, me]);
  /** The currency a money sheet shows: the widget's it was opened from, and you can switch. */
  const [sheetCur, setSheetCur] = useState<string | null>(null);
  const ctx: WidgetContext = useMemo(() => {
    // Chats and groups (a group with its channels), busiest this fortnight first.
    const n = new Map<string, number>();
    for (const m of data.messageLog) n.set(m.group ?? m.chat, (n.get(m.group ?? m.chat) ?? 0) + 1);
    const chats = data.chats
      .filter((c) => !c.groupId && !c.removedAt)
      .sort((a, b) => (n.get(b.id) ?? 0) - (n.get(a.id) ?? 0))
      .map((c) => ({ id: c.id, label: chatIdentity(c, me, userById).label }));
    return { boards: data.boards, currencies: data.currencies, home: data.home, chats };
  }, [data, me]);

  const flash = (text: string, undo?: () => void) => {
    const id = Date.now();
    setToast({ text, id, undo });
    setTimeout(() => setToast((t) => (t?.id === id ? { ...t, leaving: true } : t)), 3400);
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 3620);
  };
  const remove = (w: Widget) => {
    const at = widgets.list.findIndex((x) => x.id === w.id);
    widgets.remove(w.id);
    flash(`${WIDGETS[w.kind].label} removed`, () => widgets.add(w, at));
  };
  const add = (w: Widget) => {
    const first = widgets.list.length === 0;
    widgets.add(w);
    setFresh(w.id);
    setTimeout(() => setFresh((x) => (x === w.id ? null : x)), 900);
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    if (first) flash("First widget added. Hold it to edit or move.");
  };
  // The intro plays the first time, while there's nothing here yet.
  const startAdding = () => setAdding(widgets.list.length ? "add" : "intro");
  const tickReminder = (id: string) => {
    if (updateMind(me, (m) => patchBlock(m, id, { done: true }))) flash("Reminder done", () => updateMind(me, (m) => patchBlock(m, id, { done: false })));
  };
  const openMind = (id: string, done?: boolean) => (done ? tickReminder(id) : setReminder(id));
  /** A row that's in a chat goes there; one from Mind opens here (or is ticked off). */
  const go = (x: { chat?: Chat; message?: Message; mind?: string }, done?: boolean) => {
    if (x.mind) openMind(x.mind, done);
    else if (x.chat && x.message) open(x.chat, x.message);
  };

  const openSheet = (kind: SheetKind, w?: Widget) => { setFrom(w ?? null); setSheetCur(w ? currencyOf(w, data) : null); setSheet(kind); };
  const tapWidget = (w: Widget) => {
    switch (w.kind) {
      case "spend": return openSheet("spent");
      case "balances": return openSheet(w.view === "owed" ? "owed" : "owe");
      case "needs": return openSheet("needs");
      case "tasks": return openSheet("tasks");
      case "boards": return openSheet("boards", w);
      case "checklists": return openSheet("checklists");
      case "polls": return openSheet("polls", w);
      case "plans": return openSheet("plans");
      case "week": return openSheet("week");
      case "messages": return openSheet("chats");
      case "next": {
        const first = nextUp(data, w.view, now)[0];
        if (first) go(first);
      }
    }
  };
  const body = (w: Widget) => <WidgetBody w={w} d={data} now={now} me={me} open={open} openMind={openMind} openChat={(c) => onOpenChat(c)} sheet={(k) => openSheet(k as SheetKind, w)} />;
  const titleOf = (w: Widget) => widgetTitle(w, ctx);
  // A money sheet: one currency at a time, with a switch when there's money in more than one.
  const bucket = bucketOf(data, sheetCur ?? data.home);
  const cash = (cents: number) => money(cents, bucket.currency);
  const curSwitch = (pick: (b: MoneyBucket) => number) => {
    const list = data.currencies.filter((c) => c === bucket.currency || pick(data.money[c]) > 0);
    return list.length > 1 ? (
      <div className={s.curSwitch}>
        <Segmented<string> value={bucket.currency} options={list.map((c) => ({ id: c, label: c }))} onChange={setSheetCur} />
      </div>
    ) : null;
  };
  /** Who it's with, each with one Settle up for everything between you in this currency. */
  const perPerson = (dir: "owe" | "owed", close: (after?: () => void) => void) => {
    const list = [...between.values()].flat().filter((w) => w.currency === bucket.currency && w.lines.some((l) => l.dir === dir));
    const both = (w: OpenWith) => w.lines.some((l) => l.dir !== dir);
    return list.length > 0 && (
      <>
        <p className={s.shs}>With each person</p>
        <div className={s.list}>
          {list.map((w) => {
            const u = userById(w.userId);
            return (
              <Row
                key={w.userId}
                icon={<Avatar glyph={initials(u.fullName)} tone={u.tone} photo={u.photo} size={32} shape="circle" />}
                title={u.name}
                detail={both(w) ? `${netText(w)}, both ways counted` : netText(w)}
                action="Settle up"
                onOpen={() => close(() => setSettling({ userId: w.userId, currency: w.currency }))}
              />
            );
          })}
        </div>
        <p className={s.shs}>What it’s made of</p>
      </>
    );
  };
  const week = weekItems(data, now);
  const chatStats = messageStats(data, from?.kind === "messages" ? from : { view: "chats" }, me, now);
  const boardSheetTasks = from?.kind === "boards" && from.board ? data.boardTasks.filter((t) => t.boardKey === from.board) : data.boardTasks;

  return (
    <>
      <header className={styles.profile}>
        <div className={styles.profileRow}>
          <div className={s.greeting} data-tight="">
            <span className={s.greetingDate}>{dateLabel}</span>
            <b className={s.greetingText}>{greetingWord}, {meUser.name}</b>
          </div>
          <div className={g.headActions}>
            <button className={g.plus} onClick={startAdding} aria-label="Add a widget"><IconPlus size={20} /></button>
            {editing ? (
              <button className={g.done} onClick={() => setEditing(false)}>Done</button>
            ) : (
              <button className={`${styles.profileAvatar} ${styles.avatarBtn}`} onClick={onSettings} aria-label="Settings">
                <Avatar glyph={initials(meUser.fullName)} tone={meUser.tone} photo={meUser.photo} size={40} shape="circle" />
                <span className={styles.orgBadge}><Logo size={12} /></span>
              </button>
            )}
          </div>
        </div>
      </header>

      <div className={styles.inboxBody}>
        <div className={styles.inboxScroll} ref={scrollRef}>
          {!widgets.ready ? null : widgets.list.length === 0 ? (
            // Nothing yet: a sketch of the widgets to come, and the way in.
            <div className={g.emptyDash}>
              <div className={g.sketch} aria-hidden="true">
                <span><span className={g.sketchBits}><i /><i /></span></span>
                <span><span className={g.sketchBits}><i /><i /></span></span>
                <span><span className={g.sketchPlus}><i><IconPlus size={18} /></i></span></span>
              </div>
              <h2>Make Dashboard yours</h2>
              <p>Pick what to keep an eye on: money, boards, polls, plans. Each becomes a widget you can size and move.</p>
              <button className={styles.primaryWide} onClick={startAdding}>Set up Dashboard</button>
            </div>
          ) : (
            <>
            <WidgetBoard
              widgets={widgets.list}
              editing={editing}
              scroll={scrollRef}
              render={body}
              titleOf={titleOf}
              fresh={fresh}
              onTap={tapWidget}
              onMenu={(w, el) => setMenu({ w, el })}
              closeMenu={() => setMenu(null)}
              onPlace={widgets.place}
              onEdit={setEditingWidget}
              onRemove={remove}
              onEditAll={() => setEditing(true)}
              onAdd={startAdding}
            />
            </>
          )}
        </div>
      </div>

      {menu && (
        <HoldMenu
          anchor={menu.el}
          title={titleOf(menu.w)}
          onClose={() => setMenu(null)}
          actions={[
            { id: "edit", label: "Edit widget", icon: <IconSliders size={18} />, run: () => setEditingWidget(menu.w) },
            { id: "all", label: "Edit Dashboard", icon: <IconGrid size={18} />, run: () => setEditing(true) },
            "sep",
            { id: "remove", label: "Remove widget", icon: <IconMinus size={18} />, danger: true, run: () => remove(menu.w) },
          ]}
        />
      )}

      {adding && (
        <AddWidgetSheet
          render={body}
          ctx={ctx}
          intro={adding === "intro"}
          empty={widgets.list.length === 0}
          onAdd={add}
          onStarter={() => { widgets.starter(); flash("Suggested widgets added. Hold one to edit."); }}
          onClose={() => setAdding(null)}
        />
      )}
      {editingWidget && (
        <EditWidgetSheet
          w={editingWidget}
          render={body}
          ctx={ctx}
          index={widgets.list.findIndex((x) => x.id === editingWidget.id)}
          count={widgets.list.length}
          onSave={(patch) => widgets.update(editingWidget.id, patch)}
          onStep={(by) => widgets.step(editingWidget.id, by)}
          onRemove={() => remove(editingWidget)}
          onClose={() => setEditingWidget(null)}
        />
      )}

      {sheet === "needs" && (
        <Sheet title="Needs you" onClose={() => setSheet(null)}>
          {(close) => data.needsEntries.length === 0 ? (
            <p className={s.hint}>Nothing needs you. Mentions, due reminders, votes, RSVPs and payments appear here.</p>
          ) : (
            <div className={s.list}>
              {(allNeeds ? data.needsEntries : data.needsEntries.slice(0, SHOWN + 3)).map((it) => (
                <Row
                  key={it.key}
                  icon={NEEDS_ICON[it.category]}
                  title={it.title}
                  detail={`${it.detail} · ${placeOf(it, me)}`}
                  detailColor="var(--warn)"
                  action={NEEDS_ACTION[it.category]}
                  onOpen={() => close(() => go(it, true))}
                />
              ))}
              {data.needsEntries.length > SHOWN + 3 && (
                <button className={s.more} onClick={() => setAllNeeds((v) => !v)} aria-expanded={allNeeds}>
                  {allNeeds ? "Show fewer" : `Show all ${data.needsEntries.length}`}
                </button>
              )}
            </div>
          )}
        </Sheet>
      )}

      {sheet === "tasks" && (
        <Sheet title="Your tasks" onClose={() => setSheet(null)}>
          {(close) => <MyTasks onOpenChat={(chat, board) => close(() => (board ? open(chat, board) : onOpenChat(chat)))} />}
        </Sheet>
      )}

      {sheet === "boards" && (
        <BoardsSheet
          tasks={boardSheetTasks}
          view={from?.kind === "boards" ? from.view : "priority"}
          title={from?.board ? data.boards.find((b) => b.key === from.board)?.name ?? "Boards" : "Boards"}
          now={now}
          onOpen={(t) => open(t.chat, t.message)}
          onClose={() => setSheet(null)}
        />
      )}

      {sheet === "polls" && (
        <Sheet title="Polls" onClose={() => setSheet(null)}>
          {(close) => data.polls.length === 0 ? (
            <p className={s.hint}>No polls yet. Polls from your chats appear here.</p>
          ) : (
            <div className={s.list}>
              {data.polls.map((p) => (
                <Row
                  key={p.key}
                  icon={<IconPoll size={15} />}
                  title={p.question}
                  detail={`${p.open ? (p.voted ? "You voted" : "Waiting for your vote") : "Closed"} · ${p.options[0]?.votes ? `${p.options[0].label} leads` : "No votes yet"} · ${chatIdentity(p.chat, me, userById).label}`}
                  detailColor={p.open && !p.voted ? "var(--warn)" : undefined}
                  action={p.open && !p.voted ? "Vote" : undefined}
                  onOpen={() => close(() => open(p.chat, p.message))}
                />
              ))}
            </div>
          )}
        </Sheet>
      )}

      {sheet === "plans" && (
        <Sheet title="Plans" onClose={() => setSheet(null)}>
          {(close) => data.plans.length === 0 ? (
            <p className={s.hint}>No plans yet. Plans from your chats appear here.</p>
          ) : (
            <div className={s.list}>
              {data.plans.map((p) => (
                <Row
                  key={p.key}
                  icon={<IconRoute size={15} />}
                  title={p.title}
                  detail={`${p.done} of ${plural(p.total, "stop")} done${p.next[0] ? ` · next: ${p.next[0].title}` : ""}`}
                  onOpen={() => close(() => open(p.chat, p.message))}
                />
              ))}
            </div>
          )}
        </Sheet>
      )}

      {sheet === "week" && (
        <Sheet title="This week" onClose={() => setSheet(null)}>
          {(close) => week.all.length === 0 ? (
            <p className={s.hint}>No events, plan stops, reminders or due tasks this week.</p>
          ) : (
            <>
              {week.late.length > 0 && (
                <>
                  <p className={`${s.shs} ${s.shsLate}`}>Overdue · {week.late.length}</p>
                  <div className={s.list}>
                    {week.late.map((u) => <Row key={u.key} icon={u.icon} title={u.title} detail={u.sub} time={whenText(u, now)} timeColor="var(--bad)" onOpen={() => close(() => go(u))} />)}
                  </div>
                </>
              )}
              {Array.from({ length: 7 }, (_, i) => data.monday + i * DAY).map((t) => {
                const day = new Date(t);
                const list = week.all.filter((u) => !isOverdue(u, now) && dayKey(u.at) === dayKey(day.getTime()));
                if (list.length === 0) return null;
                const today = dayKey(t) === dayKey(now);
                return (
                  <div key={t}>
                    <p className={s.shs}>{today ? "Today" : day.toLocaleDateString(undefined, { weekday: "long" })} · {day.getDate()}</p>
                    <div className={s.list}>
                      {list.map((u) => (
                        <Row key={u.key} icon={u.icon} title={u.title} detail={u.sub} time={whenText(u, now)} muted={isPast(u, now)} onOpen={() => close(() => go(u))} />
                      ))}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </Sheet>
      )}

      {sheet === "chats" && (
        <Sheet title={from?.kind === "messages" && from.chat ? titleOf(from) : "Busiest chats"} onClose={() => setSheet(null)}>
          {(close) => chatStats.byPerson ? (
            <div className={s.list}>
              {chatStats.talkers.map(({ id, n }) => {
                const u = userById(id);
                const chat = data.chats.find((c) => c.id === from?.chat);
                return (
                  <Row
                    key={id}
                    icon={<Avatar glyph={initials(u.fullName)} tone={u.tone} photo={u.photo} size={32} shape="circle" />}
                    title={id === me ? "You" : u.name}
                    detail="Last 7 days"
                    figure={plural(n, "message")}
                    onOpen={chat ? () => close(() => onOpenChat(chat)) : undefined}
                  />
                );
              })}
            </div>
          ) : chatStats.chats.length === 0 ? (
            <p className={s.hint}>No messages in the last 7 days.</p>
          ) : (
            <div className={s.list}>
              {chatStats.chats.map(({ chat, n }) => {
                const id = chatIdentity(chat, me, userById);
                return (
                  <Row
                    key={chat.id}
                    icon={<Avatar glyph={id.glyph} tone={id.tone} photo={id.photo} size={32} shape={chat.kind === "dm" ? "circle" : "square"} />}
                    title={id.label}
                    detail={chatStats.whose === "mine" ? "Your messages, last 7 days" : chatStats.whose === "others" ? "From others, last 7 days" : "Last 7 days"}
                    figure={plural(n, "message")}
                    onOpen={() => close(() => onOpenChat(chat))}
                  />
                );
              })}
            </div>
          )}
        </Sheet>
      )}

      {sheet === "spent" && (
        <Sheet title={`Spent in ${monthName(data.heroNow)}`} onClose={() => setSheet(null)}>
          {(close) => (
            <>
              {curSwitch((b) => b.spent)}
              <div className={s.chartCard}>
                <p className={s.chartLabel}>So far this month, against {prevMonthName(data.heroNow)}</p>
                <div className={s.sheetChart}>
                  <TrendChart
                    data={spendSeries(bucket, data.heroNow, "area")}
                    kind="area"
                    format={cash}
                    axisFormat={(c) => moneyShort(c, bucket.currency)}
                    names={{ value: monthName(data.heroNow), compare: prevMonthName(data.heroNow) }}
                    xTicks={spendTicks(bucket)}
                    yAxis
                  />
                </div>
              </div>
              {(bucket.spentRows.length > 0 || bucket.spentOther > 0) ? (
                <div className={s.list}>
                  {bucket.spentRows.map((r) => (
                    <Row
                      key={r.key}
                      icon={cardIcon(r.message.card!)}
                      title={r.title}
                      detail={r.detail}
                      figure={rowMoney(r)}
                      onOpen={() => close(() => open(r.chat, r.message))}
                    />
                  ))}
                  {bucket.spentOther > 0 && (
                    <Row
                      key="spent-other"
                      icon={<IconMoneySend size={15} />}
                      title="Everyday spending"
                      detail="Estimated — coffee, transport, small bills"
                      figure={cash(bucket.spentOther)}
                    />
                  )}
                </div>
              ) : (
                <p className={s.empty}>Nothing spent in {bucket.currency} this month yet.</p>
              )}
              {bucket.received > 0 && (
                <>
                  <p className={s.shs}>Paid back to you · {cash(bucket.received)}</p>
                  <p className={s.fxNote}>Only your share counts as spent, so money paid back isn’t taken off it.</p>
                <div className={s.list}>
                  {bucket.receivedRows.map((r) => (
                    <Row
                      key={r.key}
                      icon={<IconMoneyReceive size={15} />}
                      title={r.title}
                      detail={r.detail}
                      figure={rowMoney(r)}
                      onOpen={() => close(() => open(r.chat, r.message))}
                    />
                  ))}
                </div>
                </>
              )}
            </>
          )}
        </Sheet>
      )}

      {sheet === "owe" && (
        <Sheet title="You owe" onClose={() => setSheet(null)}>
          {(close) => (
            <>
              {curSwitch((b) => b.youOwe)}
              <div className={s.money}>
                <div><span>Total in {bucket.currency}</span><b style={{ color: bucket.youOwe ? "var(--warn)" : undefined }}>{cash(bucket.youOwe)}</b></div>
              </div>
              {perPerson("owe", close)}
              {bucket.oweRows.length > 0 ? (
                <div className={s.list}>
                  {bucket.oweRows.map((r) => (
                    <Row
                      key={r.key}
                      icon={cardIcon(r.message.card!)}
                      title={r.title}
                      detail={r.detail}
                      figure={rowMoney(r)}
                      onOpen={() => close(() => open(r.chat, r.message))}
                    />
                  ))}
                </div>
              ) : (
                <p className={s.empty}>You don&rsquo;t owe anyone in {bucket.currency}.</p>
              )}
            </>
          )}
        </Sheet>
      )}

      {sheet === "owed" && (
        <Sheet title="Owed to you" onClose={() => setSheet(null)}>
          {(close) => (
            <>
              {curSwitch((b) => b.owedToYou)}
              <div className={s.money}>
                <div><span>Total in {bucket.currency}</span><b>{cash(bucket.owedToYou)}</b></div>
              </div>
              {perPerson("owed", close)}
              {bucket.owedRows.length > 0 ? (
                <div className={s.list}>
                  {bucket.owedRows.map((r) => (
                    <Row
                      key={r.key}
                      icon={cardIcon(r.message.card!)}
                      title={r.title}
                      detail={r.detail}
                      figure={rowMoney(r)}
                      onOpen={() => close(() => open(r.chat, r.message))}
                    />
                  ))}
                </div>
              ) : (
                <p className={s.empty}>No one owes you {bucket.currency}.</p>
              )}
            </>
          )}
        </Sheet>
      )}

      {sheet === "checklists" && (
        <Sheet title="All checklists" onClose={() => setSheet(null)}>
          {(close) => data.checklistList.length === 0 ? (
            <p className={s.hint}>No checklists yet. Checklists from your chats appear here.</p>
          ) : (
            <>
              {data.openChecklists.length > 0 && <p className={s.shs}>In progress · {data.openChecklists.length}</p>}
              <div className={s.crows}>
                {data.openChecklists.map((it) => {
                  const done = it.message.card.items.filter((i) => i.doneBy).length;
                  const totalItems = it.message.card.items.length;
                  return (
                    <button key={it.message.id} className={s.crow} onClick={() => close(() => open(it.chat, it.message))}>
                      <span className={s.cn}>{it.title}</span>
                      <ChecklistTrack done={done} total={totalItems} />
                      <span className={s.cc}>{done}<em>/{totalItems}</em></span>
                    </button>
                  );
                })}
              </div>
              {data.doneChecklists.length > 0 && <p className={s.shs}>Done · {data.doneChecklists.length}</p>}
              <div className={s.crows}>
                {data.doneChecklists.map((it) => {
                  const done = it.message.card.items.filter((i) => i.doneBy).length;
                  const totalItems = it.message.card.items.length;
                  return (
                    <button key={it.message.id} className={s.crow} onClick={() => close(() => open(it.chat, it.message))}>
                      <span className={s.cn}>{it.title}</span>
                      <ChecklistTrack done={done} total={totalItems} />
                      <span className={s.cc}>{done}<em>/{totalItems}</em></span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </Sheet>
      )}

      <SettleWatcher />
      {settling && <SettleUpSheet {...settling} onClose={() => setSettling(null)} onToast={flash} />}
      {reminder && mind?.blocks[reminder] && (
        <ReminderSheet
          title={mind.blocks[reminder].title || "Reminder"}
          at={mind.blocks[reminder].at ?? now}
          where={locate(mind, reminder)?.collection.name}
          onDone={() => tickReminder(reminder)}
          onLater={() => {
            const at = Date.now() + 3_600_000;
            if (updateMind(me, (m) => patchBlock(m, reminder, { at }))) flash(`Moved to ${clock(at)}`);
          }}
          onClose={() => setReminder(null)}
        />
      )}

      {toast && (
        <div key={toast.id} className={`${styles.toast} ${styles.glassStrong} ${styles.mindToast} ${toast.undo ? styles.toastActions : ""} ${toast.leaving ? styles.toastLeaving : ""}`} role="status">
          <span className={styles.toastText}>{toast.text}</span>
          {toast.undo && <button className={styles.toastBtn} onClick={() => { setToast(null); toast.undo!(); }}>Undo</button>}
        </div>
      )}
    </>
  );
}

/** A reminder kept in Mind, opened from Up next or This week: when it's for, and the two things to do with it. */
function ReminderSheet({ title, at, where, onDone, onLater, onClose }: {
  title: string;
  at: number;
  /** The collection it's in. */
  where?: string;
  onDone: () => void;
  onLater: () => void;
  onClose: () => void;
}) {
  return (
    <Sheet title="Reminder" onClose={onClose}>
      {(close) => (
        <>
          <div className={styles.accessSheet}>
            <span className={styles.accessIcon}><IconBell size={24} /></span>
            <b>{title}</b>
            <p>
              {new Date(at).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}, {clock(at)}
              <br />
              From Mind{where ? ` · ${where}` : ""}
            </p>
          </div>
          <button className={`${styles.primaryWide} ${g.wideRow}`} onClick={() => close(onDone)}><IconCheck size={18} />Mark as done</button>
          <button className={`${styles.secondaryWide} ${g.wideRow}`} onClick={() => close(onLater)}><IconClock size={18} />Remind me in an hour</button>
        </>
      )}
    </Sheet>
  );
}
