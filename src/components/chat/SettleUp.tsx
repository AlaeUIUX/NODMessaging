"use client";

import { useEffect, useRef, useState } from "react";
import { chatIdentity, initials } from "@/lib/chat/avatar";
import { money } from "@/lib/chat/ops";
import { coveredBy, isAsk, isCancelled, madeOf, netText, openAll, paidAsks, useOpenWith, type OpenLine, type OpenWith } from "@/lib/chat/settle";
import { useChat, userById } from "@/lib/chat/store";
import type { Message } from "@/lib/chat/types";
import Avatar from "./Avatar";
import { ConfirmPay } from "./CardBuilders";
import { IconCheck, IconMoneyReceive, IconMoneySend, IconReceipt } from "./Icons";
import { Segmented, Sheet } from "./ui";
import styles from "./chat.module.css";
import a from "./activity.module.css";
import s from "./settle.module.css";

export { netText, useOpenWith } from "@/lib/chat/settle";

const day = (t: number) => {
  const d = new Date(t);
  return d.toDateString() === new Date().toDateString() ? "today" : `on ${d.toLocaleDateString(undefined, { day: "numeric", month: "short" })}`;
};

/** Marks what a settle up covers as paid, on both sides. Every step can run twice without harm. */
function useMarkPaid() {
  const { me, cardOp, updateCard } = useChat();
  const payRequest = (message: Message, who: string) =>
    updateCard(message, (c) => (c.type === "payment" && !c.paidBy.includes(who) ? { ...c, paidBy: [...c.paidBy, who] } : c));
  return {
    lines: (lines: OpenLine[], userId: string) => {
      for (const l of lines) {
        const who = l.dir === "owe" ? me : userId;
        // Money due back on a bill is taken off what the other one paid.
        if (l.back) cardOp(l.message, { kind: "bill.pay", userId: who === me ? userId : me, amount: -l.cents, at: Date.now() });
        else if (l.kind === "bill") cardOp(l.message, { kind: "bill.pay", userId: who });
        else payRequest(l.message, who);
      }
    },
    ask: (ask: Message, userId: string) => payRequest(ask, ask.authorId === me ? userId : me),
  };
}

/**
 * When an ask ("Ask Charles for €24.50") has been paid, the bills and requests
 * it covered are paid too. Draws nothing; mount it once near the top of the
 * app (the Dashboard and the sheet below each keep one as well).
 */
export function SettleWatcher() {
  const { state, me } = useChat();
  const mark = useMarkPaid();
  const latest = useRef(mark);
  useEffect(() => { latest.current = mark; });
  const messages = state.data.messages;
  useEffect(() => {
    const done = paidAsks.read(me);
    const paid = Object.values(messages).flat().filter((m) => {
      const c = m.card;
      if (!c || c.type !== "payment" || m.deletedAt || !isAsk(c) || isCancelled(c) || done.includes(m.id)) return false;
      return m.authorId === me ? c.paidBy.includes(c.from[0]) : c.from.includes(me) && c.paidBy.includes(me);
    });
    if (!paid.length) return;
    paidAsks.write(me, [...done, ...paid.map((m) => m.id)].slice(-200));
    const open = openAll(state.data, me);
    for (const ask of paid) {
      const c = ask.card;
      if (c?.type !== "payment") continue;
      const other = ask.authorId === me ? c.from[0] : ask.authorId;
      const w = open.get(other)?.find((x) => x.currency === (c.currency ?? "EUR"));
      if (w) latest.current.lines(coveredBy(ask, w), other);
    }
  }, [messages, me, state.data]);
  return null;
}

/**
 * Everything open between you and one person, as one figure: what you owe
 * them less what they owe you. Settling pays the difference once and marks
 * every bill and request behind it as paid, on both sides.
 */
export function SettleUpSheet({ userId, currency, onClose, onToast }: {
  userId: string;
  /** Start on this currency, when there's more than one. */
  currency?: string;
  onClose: () => void;
  onToast: (text: string) => void;
}) {
  const { me, openDm, sendCard, updateCard } = useChat();
  const open = useOpenWith(userId);
  const mark = useMarkPaid();
  const [cur, setCur] = useState(currency ?? null);
  /** What's being paid, fixed the moment Face ID starts, so something arriving meanwhile isn't swept in with it. */
  const [paying, setPaying] = useState<OpenWith | null>(null);
  const cancelled = useRef(false);
  const user = userById(userId);
  const w = paying ?? open.find((x) => x.currency === cur) ?? open[0];
  const face = <Avatar glyph={initials(user.fullName)} tone={user.tone} photo={user.photo} size={56} shape="circle" />;

  if (!w) {
    return (
      <Sheet title="Settle up" onClose={onClose}>
        <SettleWatcher />
        <div className={s.head}>
          {face}
          <b className={s.even}>All settled with {user.name}</b>
          <p>Bills and requests between you show up here.</p>
        </div>
      </Sheet>
    );
  }

  const sum = money(Math.abs(w.net), w.currency);
  const settles = { bills: w.bills, requests: w.requests };
  const clear = (x: OpenWith) => {
    mark.lines(x.lines, userId);
    if (x.asked) mark.ask(x.asked, userId);
  };
  const ask = w.asked?.card?.type === "payment" ? w.asked.card : null;
  /** Asked already, for what's still open now. If that changed since, a new ask takes its place. */
  const stillAsked = !!ask && w.asked!.authorId === me && Math.round(ask.amount * 100) === -w.net;
  const theyAsked = !!ask && w.asked!.authorId !== me;

  const pay = () => {
    if (cancelled.current) return;
    clear(w);
    sendCard(openDm(userId).id, {
      type: "payment", mode: "sent", amount: w.net / 100, currency: w.currency, note: "Settled up", from: [userId], paidBy: [], settles,
    }, `Sent ${sum} · Settled up`);
    onClose();
    onToast(`Paid ${sum} to ${user.name}. You’re settled.`);
  };
  const request = () => {
    // What's open has changed since the last ask: the new one takes its place.
    if (w.asked?.authorId === me) updateCard(w.asked, (c) => (c.type === "payment" ? { ...c, cancelledAt: Date.now() } : c));
    sendCard(openDm(userId).id, {
      type: "payment", mode: "request", amount: -w.net / 100, currency: w.currency, note: "Settle up", from: [userId], paidBy: [], settles,
    }, `Requested ${sum} · Settle up`);
    onToast(`Asked ${user.name} for ${sum}`);
  };
  const markSettled = () => { clear(w); onToast(`Settled with ${user.name}`); };

  const lines = (dir: OpenLine["dir"], title: string) => {
    const list = w.lines.filter((l) => l.dir === dir);
    if (!list.length) return null;
    return (
      <>
        <p className={s.label}>{title}<em>{money(list.reduce((n, l) => n + l.cents, 0), w.currency)}</em></p>
        <ul className={s.lines}>
          {list.map((l) => (
            <li key={l.key}>
              <span className={a.rowIcon}>{l.kind === "bill" ? <IconReceipt size={15} /> : dir === "owe" ? <IconMoneySend size={15} /> : <IconMoneyReceive size={15} />}</span>
              <span className={a.rowText}>
                <b>{l.title}</b>
                <small>{l.back ? "Paid too much on a bill" : l.kind === "bill" ? "Bill" : "Request"} · {chatIdentity(l.chat, me, userById).label}</small>
              </span>
              <span className={a.figure}>{money(l.cents, l.currency)}</span>
            </li>
          ))}
        </ul>
      </>
    );
  };

  return (
    <Sheet
      title="Settle up"
      onClose={onClose}
      onClosing={() => { cancelled.current = true; }}
      footer={(
        <div className={`${styles.sheetFooter} ${s.foot}`}>
          {paying ? (
            <ConfirmPay amount={sum} onDone={pay} />
          ) : w.net > 0 ? (
            <button className={styles.primaryWide} onClick={() => setPaying(w)}><IconMoneySend size={18} />Settle up · {sum}</button>
          ) : (
            <>
              {w.net < 0 && !stillAsked && (
                <button className={styles.primaryWide} onClick={request}><IconMoneyReceive size={18} />Ask {user.name} for {sum}</button>
              )}
              <button className={styles.secondaryWide} onClick={markSettled}><IconCheck size={18} />Mark as settled</button>
            </>
          )}
          {w.net > 0 && <p className={styles.demoNote}>Demo payments. No real money moves.</p>}
        </div>
      )}
    >
      <SettleWatcher />
      {open.length > 1 && !paying && (
        <Segmented<string> value={w.currency} options={open.map((x) => ({ id: x.currency, label: x.currency }))} onChange={setCur} />
      )}
      <div className={s.head}>
        {face}
        <p>{netText(w, user.name).replace(` ${sum}`, "")}</p>
        {w.net !== 0 && <b className={s.sum}>{sum}</b>}
        {ask && (stillAsked || theyAsked) && (
          <p className={s.asked}>
            {stillAsked ? `You asked ${day(w.asked!.createdAt)}. This clears when ${user.name} pays.` : `${user.name} asked you to settle up ${day(w.asked!.createdAt)}.`}
          </p>
        )}
      </div>
      {lines("owe", `You owe ${user.name}`)}
      {lines("owed", `${user.name} owes you`)}
      <p className={s.note}>
        {w.net > 0 ? "One payment covers" : "Settling covers"} {madeOf(w)}, from every chat you’re both in.{open.length > 1 ? " Each currency is settled on its own." : ""}
      </p>
    </Sheet>
  );
}
