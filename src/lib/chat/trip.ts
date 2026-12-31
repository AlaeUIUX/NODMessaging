import { billOwed, billShares, requestOwed } from "./ops";
import { addDays, allStops, midnight } from "./plan";
import { isAsk, isCancelled } from "./settle";
import type { Attachment, Card, Message, PlanCard } from "./types";

/**
 * Trip mode: a chat with a plan, seen as one trip. Everything here is read
 * from the chat's own messages (the plan, its bills, places, photos and
 * lists); nothing about a trip is stored anywhere else.
 */

type With<T extends Card["type"]> = Message & { card: Extract<Card, { type: T }> };
const isKind = <T extends Card["type"]>(type: T) => (m: Message): m is With<T> => m.card?.type === type && !m.deletedAt && !isCancelled(m.card);

/** The chat's trip: its latest plan that's still on, or null. */
export function tripOf(messages: Message[]): With<"plan"> | null {
  let latest: With<"plan"> | null = null;
  for (const m of messages) if (isKind("plan")(m) && m.card.days.length && (!latest || m.createdAt >= latest.createdAt)) latest = m;
  return latest;
}

const DAY = 86_400_000;
const daysBetween = (a: number, b: number) => Math.round((midnight(b) - midnight(a)) / DAY);

/** First midnight of the trip, and the midnight after its last day. */
export function tripSpan(card: PlanCard) {
  const dates = card.days.map((d) => d.date);
  return { start: midnight(Math.min(...dates)), end: addDays(Math.max(...dates), 1) };
}

/** "Starts in 3 days", "Starts tomorrow", "Day 2 of 3", "Today", "Ended yesterday". `on`: it's happening now. */
export function tripCountdown(card: PlanCard, now: number): { text: string; on: boolean } {
  const { start, end } = tripSpan(card);
  if (now < start) {
    const n = daysBetween(now, start);
    return { text: n === 1 ? "Starts tomorrow" : `Starts in ${n} days`, on: false };
  }
  if (now >= end) {
    const n = daysBetween(end, now) + 1;
    return { text: n === 1 ? "Ended yesterday" : `Ended ${n} days ago`, on: false };
  }
  const length = daysBetween(start, end);
  return { text: length === 1 ? "Today" : `Day ${daysBetween(start, now) + 1} of ${length}`, on: true };
}

export interface TripMoney {
  currency: string;
  /** Cents: the bills in this chat, what of them is mine, and what I still owe in this chat (requests too). */
  total: number;
  mine: number;
  owe: number;
  owed: number;
}

/** The chat's bills, and who I still have something open with here. One entry per currency; nothing is converted. */
export function tripMoney(messages: Message[], me: string) {
  const by = new Map<string, TripMoney>();
  const at = (currency: string) => {
    let t = by.get(currency);
    if (!t) by.set(currency, (t = { currency, total: 0, mine: 0, owe: 0, owed: 0 }));
    return t;
  };
  const bills = messages.filter(isKind("bill"));
  /** Everyone something is open with, for a Settle up each. */
  const people = new Set<string>();
  for (const m of bills) {
    const c = m.card;
    const t = at(c.currency);
    t.total += c.total;
    t.mine += billShares(c)[me] ?? 0;
    if (c.paidBy !== me) {
      const left = billOwed(c, me);
      t.owe += left;
      if (left) people.add(c.paidBy);
    } else {
      for (const id of Object.keys(billShares(c))) {
        const left = billOwed(c, id);
        t.owed += left;
        if (left) people.add(id);
      }
    }
  }
  for (const m of messages.filter(isKind("payment"))) {
    const c = m.card;
    // An ask to settle up stands for the bills above.
    if (c.mode !== "request" || isAsk(c)) continue;
    const mine = m.authorId === me ? 0 : requestOwed(m, me);
    if (mine) { at(c.currency ?? "EUR").owe += mine; people.add(m.authorId); }
    if (m.authorId === me) {
      for (const id of c.from) {
        const left = id === me ? 0 : requestOwed(m, id);
        if (left) { at(c.currency ?? "EUR").owed += left; people.add(id); }
      }
    }
  }
  return {
    bills: [...bills].reverse(),
    totals: [...by.values()].sort((a, b) => b.total - a.total),
    people: [...people],
  };
}

export interface TripPlace {
  key: string;
  name: string;
  detail: string;
  /** What Directions looks for: a point when it's known, else the words. */
  query: string;
  messageId: string;
  live: boolean;
}

/** The plan's stops that say where, then the places shared in the chat. The same place twice shows once. */
export function tripPlaces(messages: Message[], plan: With<"plan">, now: number): TripPlace[] {
  const out: TripPlace[] = [];
  const seen = new Set<string>();
  const add = (p: TripPlace) => {
    const k = p.name.trim().toLowerCase();
    if (!k || seen.has(k)) return;
    seen.add(k);
    out.push(p);
  };
  for (const s of allStops(plan.card)) if (s.place) add({ key: s.id, name: s.place, detail: s.title, query: s.place, messageId: plan.id, live: false });
  for (const m of messages.filter(isKind("location"))) {
    const c = m.card;
    const live = c.live && (c.until ?? 0) > now;
    // A live location that has ended is where someone was, not a place to go.
    if (c.live && !live) continue;
    add({
      key: m.id, name: c.place, detail: live ? "Sharing live" : c.address,
      query: c.lat !== undefined && c.lng !== undefined ? `${c.lat},${c.lng}` : c.address || c.place, messageId: m.id, live,
    });
  }
  return out;
}

export interface TripPhoto { message: Message; a: Attachment; index: number }
/** Photos sent during the trip, newest first; if there are none, every photo in the chat. */
export function tripPhotos(messages: Message[], card: PlanCard): { photos: TripPhoto[]; during: boolean } {
  const all: TripPhoto[] = [];
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.deletedAt) continue;
    m.attachments.filter((a) => a.kind === "image").forEach((a, index) => all.push({ message: m, a, index }));
  }
  const { start, end } = tripSpan(card);
  const during = all.filter((p) => p.message.createdAt >= start && p.message.createdAt < end);
  return during.length ? { photos: during, during: true } : { photos: all, during: false };
}

/** The chat's checklists: the ones with something left first, newest first. */
export const tripLists = (messages: Message[]) =>
  messages.filter(isKind("checklist")).reverse()
    .sort((a, b) => Number(a.card.items.every((i) => i.doneBy)) - Number(b.card.items.every((i) => i.doneBy)));
