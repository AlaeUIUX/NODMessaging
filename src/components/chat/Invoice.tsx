"use client";

import { useRef, useState, type ReactNode } from "react";
import { initials } from "@/lib/chat/avatar";
import { dueLabel, invoiceTotals, isOverdue, longDate } from "@/lib/chat/invoice";
import { money } from "@/lib/chat/ops";
import { useChat, userById } from "@/lib/chat/store";
import type { Card, Invoice, Message } from "@/lib/chat/types";
import Avatar from "./Avatar";
import { ConfirmPay } from "./CardBuilders";
import { CancelledTag, CardNotes, markPaid, nudge, NudgeFoot } from "./CardBits";
import { IconCheck, IconReceipt } from "./Icons";
import { Sheet, useChatUi, useNow } from "./ui";
import styles from "./chat.module.css";
import iv from "./invoice.module.css";
import a from "./cardactions.module.css";

type Payment = Extract<Card, { type: "payment" }>;

/** Paid, overdue, or when it's due, from where the invoice stands right now. */
function status(card: Payment, inv: Invoice, now: number) {
  if (card.cancelledAt) return { label: "Cancelled", tone: iv.due };
  if (card.paidBy.includes(card.from[0])) return { label: "Paid", tone: iv.ok };
  return { label: dueLabel(inv.dueAt, now), tone: isOverdue(inv.dueAt, now) ? iv.late : iv.due };
}

/**
 * A request that carries an invoice: the total, who it's billed to, the
 * first few items, and the whole document one tap away.
 */
export function InvoiceCardView({ message, card, invoice, interactive, more }: {
  message: Message; card: Payment; invoice: Invoice; interactive: boolean;
  /** The card's More button, for whoever sent it. */
  more?: ReactNode;
}) {
  const { me, updateCard, cardOp } = useChat();
  const ui = useChatUi();
  const now = useNow(60_000);
  const author = userById(message.authorId);
  const to = userById(card.from[0]);
  const paid = card.paidBy.includes(to.id);
  const off = !!card.cancelledAt;
  const mine = message.authorId === me;
  const owes = to.id === me && !paid && !off;
  const st = status(card, invoice, now);
  const { total } = invoiceTotals(invoice);
  const fmt = (c: number) => money(c, card.currency);
  const does = { updateCard, cardOp, toast: ui.toast };
  const open = () => ui.openSheet(<InvoiceSheet message={message} />);

  return (
    <div className={`${styles.card} ${iv.card} ${off ? a.cancelled : ""}`}>
      <p className={styles.cardKicker}><span><IconReceipt size={14} /> Invoice {invoice.number}</span>{off ? <CancelledTag /> : <span className={st.tone}>{st.label}</span>}{more}</p>
      <b className={`${styles.payAmount} ${a.struck}`}>{fmt(total)}</b>
      {card.note && <p className={styles.cardSub}>{card.note}</p>}
      {!off && <CardNotes changedAt={card.changedAt} />}
      <ul className={iv.peek}>
        {invoice.lines.slice(0, 3).map((l) => (
          <li key={l.id}>
            <span>{l.quantity > 1 ? `${l.quantity} × ` : ""}{l.description}</span>
            <em>{fmt(l.quantity * l.unit)}</em>
          </li>
        ))}
        {invoice.lines.length > 3 && <li className={iv.more}>+{invoice.lines.length - 3} more</li>}
      </ul>
      <p className={iv.billed}>
        <Avatar glyph={initials(to.fullName)} tone={to.tone} photo={to.photo} size={22} shape="circle" />
        <span className={iv.billedText}>{mine ? `Billed to ${to.id === me ? "you" : to.name}` : owes ? `${author.name} billed you` : `${author.name} billed ${to.name}`}</span>
        <em className={paid ? iv.ok : undefined}>{paid ? "Paid" : off ? "Cancelled" : "Unpaid"}</em>
      </p>
      {!off && (
        <div className={iv.actions}>
          <button className={styles.secondaryWide} onClick={open}>View invoice</button>
          {interactive && owes && <button className={styles.primaryWide} onClick={open}>Pay</button>}
          {interactive && mine && !paid && <button className={styles.secondaryWide} onClick={() => markPaid(message, to.id, does)}>Mark as paid</button>}
        </div>
      )}
      {interactive && !off && !paid && <NudgeFoot message={message} mine={mine} owes={owes} left="" onNudge={() => nudge(message, does)} />}
    </div>
  );
}

/** The invoice itself, laid out like the paper version, with Pay for whoever it's billed to. */
export function InvoiceSheet({ message }: { message: Message }) {
  const { me, state, updateCard } = useChat();
  const ui = useChatUi();
  const now = useNow(60_000);
  // Closing the sheet during the Face ID step wins, even in the last moments of the scan.
  const closed = useRef(false);
  // Read the live message, so a payment from another tab shows here straight away.
  const live = state.data.messages[message.chatId]?.find((m) => m.id === message.id) ?? message;
  const card = live.card;
  if (card?.type !== "payment" || !card.invoice) return null;
  const inv = card.invoice;
  const from = userById(live.authorId);
  const to = userById(card.from[0]);
  const paid = card.paidBy.includes(to.id);
  const owes = to.id === me && !paid && !card.cancelledAt;
  const st = status(card, inv, now);
  const { subtotal, tax, total } = invoiceTotals(inv);
  const fmt = (c: number) => money(c, card.currency);

  return (
    <Sheet
      title={`Invoice ${inv.number}`}
      onClose={ui.closeSheet}
      onClosing={() => { closed.current = true; }}
      footer={owes ? (
        <div className={styles.sheetFooter}>
          {/* Keyed on the amount: if it changes while this is open, the button comes back and says the new one. */}
          <PayStep key={total} amount={fmt(total)} onPaid={() => {
            if (closed.current) return;
            updateCard(live, (c) => (c.type === "payment" && !c.cancelledAt && !c.paidBy.includes(me) ? { ...c, paidBy: [...c.paidBy, me] } : c));
            ui.closeSheet();
            ui.toast(`Paid ${fmt(total)} to ${from.name}`);
          }} />
        </div>
      ) : undefined}
    >
      <article className={iv.paper} aria-label={`Invoice ${inv.number}`}>
        <header className={iv.paperHead}>
          <div>
            <p className={iv.eyebrow}>Invoice</p>
            <b>{inv.number}</b>
          </div>
          <span className={`${iv.stamp} ${st.tone}`}>{paid ? <><IconCheck size={12} /> Paid</> : st.label}</span>
        </header>
        <div className={iv.parties}>
          <div><p className={iv.eyebrow}>From</p><b>{from.fullName}</b></div>
          <div><p className={iv.eyebrow}>Bill to</p><b>{to.fullName}</b></div>
          <div><p className={iv.eyebrow}>Issued</p><span>{longDate(inv.issuedAt)}</span></div>
          <div><p className={iv.eyebrow}>Due</p><span>{inv.dueAt - inv.issuedAt < 86_400_000 ? "On receipt" : longDate(inv.dueAt)}</span></div>
        </div>
        {card.note && <p className={iv.subject}>{card.note}</p>}
        <table className={iv.table}>
          <thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Amount</th></tr></thead>
          <tbody>
            {inv.lines.map((l) => (
              <tr key={l.id}><td>{l.description}</td><td>{l.quantity}</td><td>{fmt(l.unit)}</td><td>{fmt(l.quantity * l.unit)}</td></tr>
            ))}
          </tbody>
        </table>
        <dl className={iv.sums}>
          <div><dt>Subtotal</dt><dd>{fmt(subtotal)}</dd></div>
          {inv.taxRate > 0 && <div><dt>VAT {inv.taxRate}%</dt><dd>{fmt(tax)}</dd></div>}
          <div className={iv.sumTotal}><dt>Total</dt><dd>{fmt(total)}</dd></div>
        </dl>
        {inv.note && <p className={iv.paperNote}>{inv.note}</p>}
      </article>
      <p className={styles.demoNote}>Demo payments. No real money moves.</p>
    </Sheet>
  );
}

/** Pay, then the Face ID step in place of the button. */
function PayStep({ amount, onPaid }: { amount: string; onPaid: () => void }) {
  const [confirming, setConfirming] = useState(false);
  return confirming
    ? <ConfirmPay amount={amount} onDone={onPaid} />
    : <button className={styles.primaryWide} onClick={() => setConfirming(true)}>Pay {amount}</button>;
}
