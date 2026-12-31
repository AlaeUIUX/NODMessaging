"use client";

import { kept } from "./kept";

/**
 * Blocking and reporting. Both belong to the person who does them: the other
 * side is never told. Blocking stops messages, invitations and calls in the
 * chat between the two of you; in a shared group their messages fold away.
 */

/** Who someone blocked, and when: what was said before stays. */
export type Blocked = Record<string, number>;
const NOBODY: Blocked = {};
const blocks = kept<Blocked>("nod.chat.blocked", NOBODY);

export const useBlocked = blocks.use;
export const readBlocked = blocks.read;
export const blockedAt = (b: Blocked, userId: string): number | undefined => b[userId];
export const hasBlocked = (who: string, whom: string) => blocks.read(who)[whom] !== undefined;
export const block = (me: string, userId: string) => blocks.update(me, (b) => ({ ...b, [userId]: Date.now() }));
export const unblock = (me: string, userId: string) => blocks.update(me, (b) => {
  const next = { ...b };
  delete next[userId];
  return next;
});

export type ReportTarget =
  | { kind: "message"; chatId: string; messageId: string; userId: string; text: string }
  | { kind: "person"; userId: string }
  | { kind: "group"; chatId: string; name: string };

export const REPORT_REASONS = [
  { id: "spam", label: "Spam or a scam", sub: "Adverts, fake offers, asking for money" },
  { id: "abuse", label: "Bullying or harassment", sub: "Insults, threats, unwanted contact" },
  { id: "hate", label: "Hate or violence", sub: "Attacks on people for who they are" },
  { id: "sexual", label: "Nudity or sexual content", sub: "Sent without asking, or not wanted" },
  { id: "fake", label: "Pretending to be someone", sub: "A fake profile or stolen photos" },
  { id: "danger", label: "Someone may be in danger", sub: "Self-harm, or a child at risk" },
  { id: "other", label: "Something else", sub: "Tell us in your own words" },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]["id"];

export interface Report { id: string; at: number; target: ReportTarget; reason: ReportReason; note: string }
const NONE: Report[] = [];
const reports = kept<Report[]>("nod.chat.reports", NONE);
export const useReports = reports.use;
export const report = (me: string, r: Omit<Report, "id" | "at">) =>
  reports.update(me, (list) => [{ ...r, id: Math.random().toString(36).slice(2, 9), at: Date.now() }, ...list].slice(0, 50));
