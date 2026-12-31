import type { Card, Repeat } from "./types";

/**
 * Things that come back: a daily reminder, weekly football, monthly rent, the
 * chores list. A card holds the round it's on; once that round is over it moves
 * itself to the next one (rollCard), with a clean slate.
 */
export const REPEATS: { id: Repeat; label: string; short: string }[] = [
  { id: "daily", label: "Every day", short: "Daily" },
  { id: "weekdays", label: "Every weekday", short: "Weekdays" },
  { id: "weekly", label: "Every week", short: "Weekly" },
  { id: "monthly", label: "Every month", short: "Monthly" },
];

/** "Every Friday", "Every month on the 1st", "Every weekday". */
export function repeatText(repeat: Repeat, at: number) {
  const d = new Date(at);
  if (repeat === "daily") return "Every day";
  if (repeat === "weekdays") return "Every weekday";
  if (repeat === "weekly") return `Every ${d.toLocaleDateString(undefined, { weekday: "long" })}`;
  const n = d.getDate();
  const suffix = n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th";
  return `Every month on the ${n}${suffix}`;
}

/** The first time after `after` in a series that includes `at`. Monthly keeps the day, or the month's last one. */
export function nextRound(repeat: Repeat, at: number, after: number) {
  const start = new Date(at);
  let next = at;
  for (let i = 1; next <= after && i < 5000; i++) {
    const d = new Date(at);
    if (repeat === "monthly") {
      d.setDate(1);
      d.setMonth(start.getMonth() + i);
      d.setDate(Math.min(start.getDate(), new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    } else {
      d.setDate(start.getDate() + (repeat === "weekly" ? 7 : 1) * i);
      if (repeat === "weekdays" && (d.getDay() === 0 || d.getDay() === 6)) continue;
    }
    next = d.getTime();
  }
  return next;
}

/** An event counts as over this long after it starts. */
export const EVENT_LASTS = 3 * 3_600_000;

/** The card on its next round when this one is over; the same card when there's nothing to do. */
export function rollCard(card: Card, now: number): Card {
  if (card.type === "event" && card.repeat && !card.cancelledAt && card.startsAt + EVENT_LASTS < now) {
    return { ...card, startsAt: nextRound(card.repeat, card.startsAt, now), rsvps: {} };
  }
  if (card.type === "checklist" && card.repeat && card.nextAt && card.nextAt <= now) {
    return { ...card, items: card.items.map((i) => ({ ...i, doneBy: null })), nextAt: nextRound(card.repeat, card.nextAt, now) };
  }
  if (card.type === "payment" && card.repeat && !card.cancelledAt && card.nextAt && card.nextAt <= now) {
    return { ...card, paidBy: [], roundAt: card.nextAt, nextAt: nextRound(card.repeat, card.nextAt, now) };
  }
  // Rung: it waits for the next time straight away. The banner has already gone out.
  if (card.type === "reminder" && card.repeat && !card.cancelledAt && card.firedAt !== null && now - card.firedAt > 60_000) {
    const base = card.seriesAt ?? card.at;
    const next = nextRound(card.repeat, base, now);
    return { ...card, at: next, seriesAt: next, firedAt: null, snoozedBy: undefined };
  }
  return card;
}
