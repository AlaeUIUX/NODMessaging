import { stripFormatting } from "./markdown";
import type { Message } from "./types";

/**
 * Cards a message is asking for, worked out on the phone with plain rules (no
 * model, nothing sent anywhere): a plan with a day or a time is an event, "you
 * owe me 20" is a request, "remind me to…" a reminder. Rules only know the
 * common ways of saying it, in English; it's better to miss one than to nag.
 */
export type Suggestion =
  | { kind: "event"; title: string; startsAt: number; place?: string }
  | { kind: "request" | "pay"; amount: number; currency?: string; userId: string }
  | { kind: "reminder"; text: string };

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const PLAN = /\b(breakfast|brunch|lunch|dinner|drinks?|coffee|meeting|meet(?:\s?up)?|call|standup|party|movie|cinema|concert|gym|game|match|picnic|bbq|barbecue|appointment|review|workshop)\b/i;
const HINT = /\?|\b(let['’]?s|shall we|how about|what about|want to|wanna|see you|are you free|we could|fancy|join)\b/i;
const CURRENCY: Record<string, string> = { "€": "EUR", $: "USD", "£": "GBP", eur: "EUR", euro: "EUR", euros: "EUR", usd: "USD", dollars: "USD", bucks: "USD", gbp: "GBP", pounds: "GBP", sar: "SAR", riyals: "SAR", aed: "AED" };
const MONEY = "([€$£])?\\s?(\\d{1,5}(?:[.,]\\d{1,2})?)\\s?(€|eur(?:os?)?|usd|dollars|bucks|gbp|pounds|sar|riyals|aed)?(?![\\d:%]|\\s?(?:min|hour|am|pm|people|days?|weeks?)\\b)";

/** The day and time a sentence names, from when it was written; null without either. */
export function whenIn(text: string, from: number): number | null {
  const t = text.toLowerCase();
  const d = new Date(from);
  let day: number | null = null;
  if (/\btoday\b/.test(t)) day = 0;
  else if (/\btonight\b/.test(t)) day = 0;
  else if (/\btomorrow\b|\btmrw\b/.test(t)) day = 1;
  else {
    const m = new RegExp(`\\b(?:(next)\\s+)?(${DAYS.map((x) => `${x.slice(0, 3)}(?:${x.slice(3)})?`).join("|")})\\b`).exec(t);
    // "sat" and "sun" are words too: the short forms count only after "on", "next" or "this", or before a time.
    if (m && (m[2].length > 3 || /\b(on|next|this)\s+\w{3}\b/.test(t) || new RegExp(`\\b${m[2]}\\s+(at\\s+)?\\d`).test(t))) {
      const want = DAYS.findIndex((x) => x.startsWith(m[2].slice(0, 3)));
      day = ((want - d.getDay() + 7) % 7) || 7;
      if (m[1] && day < 7 && want > d.getDay()) day += 7;
    }
  }
  const clock = /\b(?:at|@|around|from)\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/.exec(t) ?? /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/.exec(t) ?? /\b(\d{1,2}):(\d{2})\b()/.exec(t);
  let hour: number | null = null;
  let min = 0;
  if (clock && Number(clock[1]) < 24 && Number(clock[2] ?? 0) < 60) {
    hour = Number(clock[1]);
    min = Number(clock[2] ?? 0);
    const early = /\b(breakfast|morning|standup)\b/.test(t);
    if (clock[3] === "pm" && hour < 12) hour += 12;
    else if (clock[3] === "am" && hour === 12) hour = 0;
    // "at 8" for dinner is the evening; "at 3" is never the night.
    else if (!clock[3] && !clock[2] && hour >= 1 && !early && (hour <= 7 || (/\b(dinner|tonight|evening|drinks?|party|movie|concert)\b/.test(t) && hour < 12))) hour += 12;
  }
  if (day === null && hour === null) return null;
  if (hour === null) hour = /\bbreakfast|morning\b/.test(t) ? 9 : /\b(lunch|noon)\b/.test(t) ? 12 : /\b(dinner|tonight|evening|drinks?|party)\b/.test(t) ? 19 : 12;
  const at = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (day ?? 0), hour, min);
  if (day === null && at.getTime() <= from) at.setDate(at.getDate() + 1);
  return at.getTime() > from ? at.getTime() : null;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** What a message suggests to `me`; `others` are the people it could be about. */
export function suggestFor(message: Message, me: string, others: { id: string; name: string }[]): Suggestion | null {
  if (message.kind !== "text" || message.deletedAt || message.attachments.length || message.forwarded) return null;
  const text = stripFormatting(message.body).trim();
  if (!text || text.length > 220) return null;
  const mine = message.authorId === me;
  const named = others.find((o) => new RegExp(`(^|\\W)@?${o.name.replace(/\W/g, "")}(\\W|$)`, "i").test(text));
  const other = !mine ? message.authorId : named?.id ?? (others.length === 1 ? others[0].id : null);
  const sum = (m: RegExpExecArray) => ({ amount: Number(m[2].replace(",", ".")), currency: CURRENCY[(m[1] ?? m[3] ?? "").toLowerCase()] });

  if (other) {
    const owedToAuthor = new RegExp(`\\b(?:you (?:still )?owe me|(?:can|could) you (?:please )?(?:send|pay|transfer) me|send me|pay me(?: back)?)\\s+(?:about )?${MONEY}`, "i").exec(text);
    const owedByAuthor = new RegExp(`\\b(?:i (?:still )?owe (?:you|@?\\w+)|i['’]?ll (?:send|pay|transfer) (?:you|@?\\w+)(?: back)?)\\s+(?:about )?${MONEY}`, "i").exec(text);
    const m = owedToAuthor ?? owedByAuthor;
    if (m) {
      const { amount, currency } = sum(m);
      if (amount > 0) return { kind: !!owedToAuthor === mine ? "request" : "pay", amount, currency, userId: other };
    }
  }

  const remind = /\b(?:remind (?:me|us) to|(?:don['’]?t|do not) forget to|we need to remember to)\s+(.{3,80})/i.exec(text);
  if (remind) return { kind: "reminder", text: cap(remind[1].split(/[.!?\n]/)[0].trim()) };

  const what = PLAN.exec(text);
  if (what && HINT.test(text)) {
    const startsAt = whenIn(text, message.createdAt);
    if (startsAt && startsAt > Date.now()) {
      const place = /\b(?:at|in)\s+((?:the\s+)?[A-ZÄÖÜ][\p{L}’'&-]*(?:\s+[A-ZÄÖÜ][\p{L}’'&-]*){0,3})/u.exec(text)?.[1];
      const day = place && DAYS.includes(place.toLowerCase());
      return { kind: "event", title: cap(what[1].toLowerCase()), startsAt, ...(place && !day ? { place } : {}) };
    }
  }
  return null;
}
