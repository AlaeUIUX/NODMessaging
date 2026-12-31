import { mentions } from "./groups";
import { stripFormatting } from "./markdown";
import { openState } from "./open";
import type { Message } from "./types";

/**
 * Catch me up: what happened while you were away, by rules, on the phone. It
 * never rewrites what someone said: it picks out the messages that matter and
 * shows them in the sender's own words, each one a tap away from its place.
 */
export interface CatchItem { message: Message; why: string }
export interface CatchUp {
  total: number;
  people: string[];
  /** Waiting on you: cards to answer, your name, questions to everyone. */
  needsYou: CatchItem[];
  /** Plans, bills, polls and changes anyone made. */
  happened: CatchItem[];
  /** What people reacted to and replied to most. */
  talked: CatchItem[];
  photos: number;
  links: number;
}

const QUESTION = /\?\s*$/;

export function catchUp(messages: Message[], since: number, me: string, myName: string, now: number): CatchUp {
  const fresh = messages.filter((m) => m.createdAt > since && !m.deletedAt);
  const theirs = fresh.filter((m) => m.authorId !== me);
  const needsYou: CatchItem[] = [];
  const happened: CatchItem[] = [];
  const used = new Set<string>();
  const answered = (m: Message) => messages.some((r) => r.authorId === me && r.createdAt > m.createdAt && r.replyToId === m.id);
  // Newest first within each part: the last word on something is the one that counts.
  for (const m of [...theirs].reverse()) {
    if (m.card) {
      const open = openState(m, me, now);
      (open?.needsMe ? needsYou : happened).push({ message: m, why: open?.needsMe ? open.summary : open?.summary ?? "" });
      used.add(m.id);
    } else if (mentions(m.body, myName) && !answered(m)) {
      needsYou.push({ message: m, why: new RegExp(`@${myName}\\b`, "i").test(m.body) ? "Mentions you" : "To everyone" });
      used.add(m.id);
    }
  }
  const replies = new Map<string, number>();
  for (const m of fresh) if (m.replyToId) replies.set(m.replyToId, (replies.get(m.replyToId) ?? 0) + 1);
  const talked = theirs
    .filter((m) => !used.has(m.id) && (m.body.trim() || m.attachments.length))
    .map((m) => {
      const r = replies.get(m.id) ?? 0;
      const likes = m.reactions.reduce((n, x) => n + x.userIds.length, 0);
      const words = stripFormatting(m.body).split(/\s+/).length;
      const why = [r && `${r} ${r === 1 ? "reply" : "replies"}`, likes && `${likes} ${likes === 1 ? "reaction" : "reactions"}`, QUESTION.test(m.body.trim()) && "A question"].filter(Boolean).join(" · ");
      return { message: m, why, score: r * 3 + likes * 2 + (QUESTION.test(m.body.trim()) ? 2 : 0) + (m.pinned ? 4 : 0) + Math.min(2, words / 14) };
    })
    .filter((x) => x.score >= 1.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .sort((a, b) => a.message.createdAt - b.message.createdAt);
  return {
    total: theirs.length,
    people: [...new Set(theirs.map((m) => m.authorId))],
    needsYou: needsYou.slice(0, 6),
    happened: happened.slice(0, 6),
    talked,
    photos: theirs.reduce((n, m) => n + m.attachments.filter((a) => a.kind !== "file").length, 0),
    links: theirs.filter((m) => /https?:\/\//.test(m.body)).length,
  };
}
