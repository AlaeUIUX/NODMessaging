"use client";

import { kept } from "./kept";

/**
 * "Remind me about this": a private reminder on any message. Only you see it.
 * It fires once (see ReminderWatcher in ChatApp), and until then a small bell
 * sits on the message and it's listed on the Dashboard under Up next.
 */
export interface Nudge { id: string; chatId: string; messageId: string; /** What the message says, for the banner. */ text: string; at: number; firedAt: number | null }

const NONE: Nudge[] = [];
const store = kept<Nudge[]>("nod.chat.nudges", NONE);
export const useNudges = store.use;
export const readNudges = store.read;
/** One per message: setting it again moves it. */
export const setNudge = (me: string, n: Omit<Nudge, "id" | "firedAt">) => store.update(me, (list) => [
  ...list.filter((x) => x.messageId !== n.messageId && (!x.firedAt || Date.now() - x.firedAt < 7 * 86_400_000)),
  { ...n, id: Math.random().toString(36).slice(2, 9), firedAt: null },
]);
export const clearNudge = (me: string, id: string) => store.update(me, (list) => list.filter((x) => x.id !== id));
export const fireNudge = (me: string, id: string) => store.update(me, (list) => list.map((x) => (x.id === id ? { ...x, firedAt: Date.now() } : x)));
export const waiting = (list: Nudge[]) => list.filter((n) => n.firedAt === null).sort((a, b) => a.at - b.at);

/** The quick choices: in an hour, tonight (or tomorrow night), tomorrow morning, Monday. */
export function laterChoices(now = Date.now()): { id: string; label: string; at: number }[] {
  const on = (days: number, h: number) => { const d = new Date(now); d.setDate(d.getDate() + days); d.setHours(h, 0, 0, 0); return d.getTime(); };
  const day = new Date(now).getDay();
  const out = [{ id: "hour", label: "In an hour", at: now + 3_600_000 }];
  if (on(0, 19) > now + 5_400_000) out.push({ id: "tonight", label: "This evening", at: on(0, 19) });
  out.push({ id: "tomorrow", label: "Tomorrow morning", at: on(1, 9) });
  const toMonday = ((8 - day) % 7) || 7;
  if (toMonday > 1) out.push({ id: "monday", label: "Monday morning", at: on(toMonday, 9) });
  return out;
}
