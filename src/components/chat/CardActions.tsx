"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { initials } from "@/lib/chat/avatar";
import { eventPhase, isCancelled } from "@/lib/chat/open";
import { billOwed, billPaid, money, requestOwed } from "@/lib/chat/ops";
import { nextRound, rollCard } from "@/lib/chat/repeat";
import { useChat, userById } from "@/lib/chat/store";
import type { Card, Message, User } from "@/lib/chat/types";
import Avatar from "./Avatar";
import { BillEditSheet } from "./Bill";
import { EventBuilder, PaymentBuilder } from "./CardBuilders";
import { clock, dayClock, isToday, markPaid, names, nudge, remindedToday, stillOwing, type SendOp, type Toast, type UpdateCard } from "./CardBits";
import { IconBellPlus, IconBellSnooze, IconCancel, IconCheckCircle, IconEdit, IconMore, IconRepeatOff } from "./Icons";
import { ConfirmAlert, Sheet, useChatUi } from "./ui";
import styles from "./chat.module.css";
import a from "./cardactions.module.css";

/**
 * What can be done to a card after it's sent: change it, call it off, chase
 * it, put it off. The message menu and the card's own More button list the
 * same actions, from cardActionsFor.
 */

type Of<T extends Card["type"]> = Extract<Card, { type: T }>;

export interface CardAction { id: string; label: string; icon: ReactNode; danger?: boolean; run: () => void }
export interface CardActionCtx {
  openSheet: (node: ReactNode) => void;
  closeSheet: () => void;
  toast: Toast;
  updateCard: UpdateCard;
  cardOp: SendOp;
  members: User[];
}

/* ---------------------------------------------------------------------------
   Snooze
--------------------------------------------------------------------------- */

/** How long a reminder that rang offers Snooze on the card, and one that repeats waits before moving on. */
export const RINGS_FOR = 30 * 60_000;

export function snoozeChoices(now = Date.now()) {
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);
  return [
    { id: "10m", label: "10 minutes", at: now + 10 * 60_000 },
    { id: "1h", label: "1 hour", at: now + 3_600_000 },
    { id: "tomorrow", label: `Tomorrow ${clock(tomorrow.getTime())}`, at: tomorrow.getTime() },
  ];
}

/** The reminder, set to ring again at `at`. One that repeats keeps its own time for the rounds after. */
export function snoozeCard(card: Card, at: number, by: string): Card {
  if (card.type !== "reminder" || card.cancelledAt) return card;
  return { ...card, at, firedAt: null, snoozedBy: by, ...(card.repeat ? { seriesAt: card.seriesAt ?? card.at } : {}) };
}

/** Snooze, and say when it rings next. */
export function snooze(message: Message, at: number, by: string, { updateCard, toast }: Pick<CardActionCtx, "updateCard" | "toast">) {
  updateCard(message, (c) => snoozeCard(c, at, by));
  toast(`It rings again ${isToday(at) ? "at" : "on"} ${dayClock(at)}`);
}

/* ---------------------------------------------------------------------------
   Changing a card that was sent
--------------------------------------------------------------------------- */

function editEvent(message: Message, card: Of<"event">, ctx: CardActionCtx) {
  ctx.openSheet(
    <EventBuilder
      editing
      initial={card}
      onClose={ctx.closeSheet}
      onSend={(next) => {
        if (next.type !== "event") return;
        const same = next.title === card.title && next.startsAt === card.startsAt && next.place === card.place && next.repeat === card.repeat;
        if (same) return;
        ctx.updateCard(message, (c) => (c.type === "event" && !c.cancelledAt
          ? { ...c, title: next.title, startsAt: next.startsAt, place: next.place, repeat: next.repeat, changedAt: Date.now() }
          : c));
        ctx.toast("Event changed. Everyone’s answers stay.");
      }}
    />,
  );
}

function editPayment(message: Message, card: Of<"payment">, ctx: CardActionCtx) {
  ctx.openSheet(
    <PaymentBuilder
      mode="request"
      editing
      initial={card}
      members={card.from.map(userById)}
      onClose={ctx.closeSheet}
      onSend={(next) => {
        if (next.type !== "payment") return;
        const now = Date.now();
        // Someone may have paid (in another tab) while the sheet was open: then it stays as they paid it.
        let late = false;
        ctx.updateCard(message, (c) => {
          if (c.type !== "payment" || c.cancelledAt) return c;
          if (c.paidBy.length) { late = true; return c; }
          const roundAt = c.roundAt ?? message.createdAt;
          const round = next.repeat === c.repeat ? {} : next.repeat
            ? { repeat: next.repeat, roundAt, nextAt: nextRound(next.repeat, roundAt, now) }
            : { repeat: undefined, nextAt: undefined };
          return { ...c, amount: next.amount, currency: next.currency, note: next.note, invoice: next.invoice, ...round, changedAt: now };
        });
        ctx.toast(late ? "Someone has just paid, so it stays as it was." : card.invoice ? "Invoice changed" : "Request changed");
      }}
    />,
  );
}

/** Asks first, then calls it off. The card stays in the chat, greyed. */
function confirmCancel(message: Message, card: Card, ctx: CardActionCtx) {
  const paid = card.type === "payment" ? card.paidBy : card.type === "bill" ? card.paid.filter((id) => id !== card.paidBy && billPaid(card, id) > 0) : [];
  const givenBack = paid.length ? ` ${names(paid)} already paid. nod doesn’t send that back, so return it yourself.` : "";
  const repeats = "repeat" in card && card.repeat;
  const copy = card.type === "event"
    ? { what: "event", body: repeats ? "It won’t come back either. Everyone sees that it’s cancelled." : "Everyone sees that it’s cancelled. Their answers close." }
    : card.type === "reminder" ? { what: "reminder", body: repeats ? "It won’t ring again." : "It won’t ring." }
      : card.type === "bill" ? { what: "bill", body: `Nobody owes anything on it any more.${givenBack}` }
        : { what: card.type === "payment" && card.invoice ? "invoice" : "request", body: `${repeats ? "It won’t ask again. " : ""}Nobody owes anything on it any more.${givenBack}` };
  ctx.openSheet(
    <ConfirmAlert
      title={`Cancel this ${copy.what}?`}
      body={copy.body}
      confirm={`Cancel ${copy.what}`}
      dismiss="Keep it"
      onClose={ctx.closeSheet}
      onConfirm={() => {
        const at = Date.now();
        if (card.type === "bill") ctx.cardOp(message, { kind: "bill.cancel", at });
        else ctx.updateCard(message, (c) => {
          // A cancelled reminder counts as rung, so nothing goes off at its time.
          if (c.type === "reminder") return { ...c, cancelledAt: at, firedAt: c.firedAt ?? at };
          return c.type === "event" || c.type === "payment" ? { ...c, cancelledAt: at } : c;
        });
        ctx.toast(`${copy.what[0].toUpperCase()}${copy.what.slice(1)} cancelled`);
      }}
    />,
  );
}

function stopRepeating(message: Message, ctx: CardActionCtx) {
  ctx.updateCard(message, (c) => {
    if (c.type === "event") return { ...c, repeat: undefined };
    if (c.type === "reminder") return { ...c, repeat: undefined, seriesAt: undefined };
    return c.type === "checklist" || c.type === "payment" ? { ...c, repeat: undefined, nextAt: undefined } : c;
  });
  ctx.toast("It won’t repeat after this one");
}

/** Who has paid and who hasn't, for the sender to tick off money that came another way. Reads the card live. */
function MarkPaidSheet({ message, onClose }: { message: Message; onClose: () => void }) {
  const { state, updateCard, cardOp } = useChat();
  const { toast } = useChatUi();
  const live = state.data.messages[message.chatId]?.find((m) => m.id === message.id) ?? message;
  const card = live.card;
  if (card?.type !== "payment" && card?.type !== "bill") return null;
  const people = card.type === "payment" ? card.from : Object.keys(card.claims).flatMap((k) => card.claims[k]).filter((id, i, all) => id !== card.paidBy && all.indexOf(id) === i);
  const owed = (id: string) => (card.type === "payment" ? requestOwed(live, id) : billOwed(card, id));
  return (
    <Sheet title="Mark as paid" onClose={onClose}>
      <p className={styles.sheetNote}>For money that came another way, like cash or a bank transfer.</p>
      <ul className={a.people}>
        {people.map((id) => {
          const u = userById(id);
          const left = owed(id);
          return (
            <li key={id}>
              <Avatar glyph={initials(u.fullName)} tone={u.tone} photo={u.photo} size={36} shape="circle" />
              <span><b>{u.fullName}</b><small>{left ? `Owes ${money(left, card.currency)}` : "Paid"}</small></span>
              {left
                ? <button className={styles.pillBtn} onClick={() => markPaid(live, id, { updateCard, cardOp, toast })} aria-label={`Mark ${u.name} as paid`}>Mark paid</button>
                : <IconCheckCircle size={20} />}
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}

function SnoozeSheet({ message, me, ctx }: { message: Message; me: string; ctx: CardActionCtx }) {
  return (
    <Sheet title="Snooze" onClose={ctx.closeSheet}>
      {(close) => (
        <div className={a.menu}>
          {snoozeChoices().map((s) => (
            <button key={s.id} onClick={() => close(() => snooze(message, s.at, me, ctx))}><IconBellSnooze /> {s.label}</button>
          ))}
        </div>
      )}
    </Sheet>
  );
}

/* ---------------------------------------------------------------------------
   The actions, for the message menu and the card's More button
--------------------------------------------------------------------------- */

/** What this person can do to this card now. Empty for cards with nothing to do, and for cancelled ones. */
export function cardActionsFor(message: Message, me: string, ctx: CardActionCtx): CardAction[] {
  const card = message.card;
  if (!card || message.deletedAt || isCancelled(card)) return [];
  const mine = message.authorId === me;
  const now = Date.now();
  const cancel = (what: string): CardAction => ({ id: "card-cancel", label: `Cancel ${what}`, icon: <IconCancel />, danger: true, run: () => confirmCancel(message, card, ctx) });
  const stop: CardAction = { id: "card-stop-repeat", label: "Stop repeating", icon: <IconRepeatOff />, run: () => stopRepeating(message, ctx) };

  if (card.type === "event") {
    if (!mine || (eventPhase(card, now) === "over" && !card.repeat)) return [];
    return [
      { id: "card-edit", label: "Edit event", icon: <IconEdit />, run: () => editEvent(message, card, ctx) },
      ...(card.repeat ? [stop] : []),
      cancel("event"),
    ];
  }

  if (card.type === "checklist") return mine && card.repeat ? [stop] : [];

  if (card.type === "reminder") {
    const rang = card.firedAt !== null || now >= card.at;
    const forMe = card.audience === "everyone" || mine;
    return [
      ...(rang && forMe ? [{ id: "card-snooze", label: "Snooze", icon: <IconBellSnooze />, run: () => ctx.openSheet(<SnoozeSheet message={message} me={me} ctx={ctx} />) }] : []),
      ...(mine && card.repeat ? [stop] : []),
      ...(mine && (!rang || card.repeat) ? [cancel("reminder")] : []),
    ];
  }

  const money = card.type === "bill" || (card.type === "payment" && card.mode === "request");
  if (!money || !mine) return [];
  const owing = stillOwing(message);
  const chase: CardAction[] = owing.length ? [
    {
      id: "card-mark-paid", label: "Mark as paid", icon: <IconCheckCircle />,
      run: () => (owing.length === 1 ? markPaid(message, owing[0], ctx) : ctx.openSheet(<MarkPaidSheet message={message} onClose={ctx.closeSheet} />)),
    },
    { id: "card-nudge", label: remindedToday(card) ? "Reminded today" : "Send a reminder", icon: <IconBellPlus />, run: () => nudge(message, ctx) },
  ] : [];

  if (card.type === "bill") {
    return [
      { id: "card-edit", label: "Edit bill", icon: <IconEdit />, run: () => ctx.openSheet(<BillEditSheet message={message} onClose={ctx.closeSheet} />) },
      ...chase,
      cancel("bill"),
    ];
  }
  const what = card.invoice ? "invoice" : "request";
  return [
    // Once someone has paid, what they paid for stays as it was.
    ...(card.paidBy.length ? [] : [{ id: "card-edit", label: `Edit ${what}`, icon: <IconEdit />, run: () => editPayment(message, card, ctx) }]),
    ...chase,
    ...(card.repeat ? [stop] : []),
    ...(owing.length || card.repeat ? [cancel(what)] : []),
  ];
}

const NAMES: Partial<Record<Card["type"], string>> = { event: "event", checklist: "checklist", reminder: "reminder", bill: "bill" };

/** The three dots on a card you can change: the same actions as holding the message. */
export function CardMore({ message }: { message: Message }) {
  const { me, updateCard, cardOp } = useChat();
  const ui = useChatUi();
  const ctx: CardActionCtx = { openSheet: ui.openSheet, closeSheet: ui.closeSheet, toast: ui.toast, updateCard, cardOp, members: ui.members };
  const actions = cardActionsFor(message, me, ctx);
  if (!actions.length) return null;
  const card = message.card!;
  const what = card.type === "payment" ? (card.invoice ? "invoice" : "request") : NAMES[card.type] ?? "card";
  return (
    <button
      className={a.more}
      aria-label={`More for this ${what}`}
      aria-haspopup="dialog"
      onClick={() => ui.openSheet(
        <Sheet title={what[0].toUpperCase() + what.slice(1)} onClose={ui.closeSheet}>
          {(close) => (
            <div className={a.menu}>
              {actions.map((x) => (
                <button key={x.id} className={x.danger ? a.danger : undefined} onClick={() => close(x.run)}>{x.icon} {x.label}</button>
              ))}
            </div>
          )}
        </Sheet>,
      )}
    >
      <IconMore size={18} />
    </button>
  );
}

/* ---------------------------------------------------------------------------
   Rounds
--------------------------------------------------------------------------- */

/**
 * Moves the cards this person sent on to their next round (lib/chat/repeat):
 * once when the app opens, then every 20 seconds. Only the sender's app does
 * it, so two phones never start the same round twice.
 */
export function RepeatKeeper() {
  const { state, me, updateCard } = useChat();
  const latest = useRef(state.data);
  useEffect(() => { latest.current = state.data; }, [state.data]);
  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      for (const list of Object.values(latest.current.messages)) {
        for (const m of list) {
          if (!m.card || m.authorId !== me || m.deletedAt) continue;
          // One that just rang stays put for a while, so there's time to snooze it.
          const waits = (c: Card) => c.type === "reminder" && c.firedAt !== null && now - c.firedAt < RINGS_FOR;
          if (waits(m.card) || rollCard(m.card, now) === m.card) continue;
          updateCard(m, (c) => (waits(c) ? c : rollCard(c, now)));
        }
      }
    };
    tick();
    const t = setInterval(tick, 20_000);
    return () => clearInterval(t);
  }, [me, updateCard]);
  return null;
}
