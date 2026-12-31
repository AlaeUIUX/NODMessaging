"use client";

import { kept } from "@/lib/chat/kept";
import { locale, useSay } from "@/lib/chat/words";
import { formatMoney } from "@/lib/chat/money";
import type { Suggestion } from "@/lib/chat/suggest";
import { IconBell, IconCalendar, IconClose, IconMoneyReceive, IconMoneySend } from "./Icons";
import s from "./messaging.module.css";

/** Suggestions waved away or used, so none comes back. */
const NONE: string[] = [];
const done = kept<string[]>("nod.chat.suggested", NONE);
export const useSuggested = done.use;
export const markSuggested = (me: string, id: string) => done.update(me, (l) => [...l.filter((x) => x !== id), id].slice(-300));

const at = (ts: number) => new Date(ts).toLocaleString(locale(), { weekday: "short", hour: "numeric", minute: "2-digit" });

/** Under a message that's asking for a card: one tap opens it, already filled in. Nothing is sent until you say so. */
export function SuggestChip({ s: x, mine, onTake, onDismiss }: { s: Suggestion; mine: boolean; onTake: () => void; onDismiss: () => void }) {
  const say = useSay();
  const icon = x.kind === "event" ? <IconCalendar size={16} /> : x.kind === "reminder" ? <IconBell size={16} /> : x.kind === "pay" ? <IconMoneySend size={16} /> : <IconMoneyReceive size={16} />;
  const text = x.kind === "event" ? `${say("Make it an event")} · ${at(x.startsAt)}`
    : x.kind === "reminder" ? say("Set a reminder")
    : `${say(x.kind === "pay" ? "Pay" : "Request")} ${x.currency ? formatMoney(x.amount, x.currency) : x.amount}`;
  return (
    <div className={s.suggest} data-mine={mine || undefined}>
      <button onClick={onTake}>{icon}{text}</button>
      <button onClick={onDismiss} aria-label="No thanks"><IconClose size={14} /></button>
    </div>
  );
}
