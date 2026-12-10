import { DAY, HOUR, MINUTE, msg } from "./seedkit";
import type { BillCard, Card, Message } from "./types";

/**
 * A few things the dashboard's newer cases need, so a fresh prototype shows
 * them (docs/dashboard-answers, 10 Dec 2026):
 * - money in more than one currency: a dinner in London in pounds (paid by
 *   you, Reema has paid you back, Charles hasn't) and a ride in dollars you
 *   still owe Salman;
 * - something paid back to you in euros: concert tickets Reema has paid for;
 * - an unread @mention, and a reminder that went off a few minutes ago
 *   (both show in Needs you);
 * - a design review earlier this week (This week shows it as past).
 */
export function dashboardSeed(now: number): Message[] {
  const dishoom: BillCard = {
    type: "bill",
    merchant: "Dishoom, London",
    currency: "GBP",
    items: [
      { id: "ds-i1", name: "Black daal", quantity: 1, total: 1290 },
      { id: "ds-i2", name: "Chicken ruby", quantity: 1, total: 1590 },
      { id: "ds-i3", name: "Lamb biryani", quantity: 1, total: 1690 },
      { id: "ds-i4", name: "Garlic naan", quantity: 3, total: 1050 },
    ],
    tax: 0,
    tip: 700,
    total: 1290 + 1590 + 1690 + 1050 + 700,
    paidBy: "me",
    claims: { "ds-i1": ["me"], "ds-i2": ["reema"], "ds-i3": ["charles"], "ds-i4": ["me", "reema", "charles"] },
    paid: ["me", "reema"],
  };
  const lyft: BillCard = {
    type: "bill",
    merchant: "Lyft to JFK",
    currency: "USD",
    items: [{ id: "ly-i1", name: "Ride", quantity: 1, total: 6400 }],
    tax: 0,
    tip: 1000,
    total: 7400,
    paidBy: "salman",
    claims: { "ly-i1": ["me", "salman"] },
    paid: ["salman"],
  };
  const tickets: Card = { type: "payment", mode: "request", amount: 45, note: "Concert tickets", from: ["reema", "jamshad"], paidBy: ["reema"] };
  const reminder: Card = { type: "reminder", text: "Send the venue the final headcount", at: now - 12 * MINUTE, audience: "me", firedAt: now - 12 * MINUTE };

  const list: Message[] = [
    msg({ id: "ds-1", chatId: "general", authorId: "me", kind: "card", body: "Bill: Dishoom, London · £63.20", createdAt: now - 2 * DAY - 3 * HOUR, card: dishoom }),
    msg({ id: "ly-1", chatId: "salman", authorId: "salman", kind: "card", body: "Bill: Lyft to JFK · $74.00", createdAt: now - DAY - 5 * HOUR, card: lyft }),
    msg({ id: "tk-1", chatId: "general", authorId: "me", kind: "card", body: "Payment request: Concert tickets · €45", createdAt: now - 3 * DAY, card: tickets }),
    msg({ id: "rm-1", chatId: "dm", authorId: "me", kind: "card", body: "Reminder: Send the venue the final headcount", createdAt: now - 2 * HOUR, card: reminder }),
    msg({ id: "mn-1", chatId: "general", authorId: "reema", body: "@Alae can you look at the hotel shortlist before Friday?", createdAt: now - 25 * MINUTE }),
  ];

  // Earlier this week, when there was an earlier this week: Monday 10:00, if that's a couple of hours gone.
  const monday = new Date(now);
  monday.setHours(10, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  if (monday.getTime() < now - 2 * HOUR) {
    const at = monday.getTime();
    list.push(msg({
      id: "dr-1", chatId: "general", authorId: "charles", kind: "card", body: "Event: Design review", createdAt: at - DAY,
      card: { type: "event", title: "Design review", startsAt: at, place: "Studio", rsvps: { charles: "going", me: "going", reema: "going" } },
    }));
  }
  return list;
}
