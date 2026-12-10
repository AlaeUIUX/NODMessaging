"use client";

import { useState } from "react";
import { BillFlow } from "@/components/chat/Bill";
import { ConfirmPay, PaymentBuilder } from "@/components/chat/CardBuilders";
import { InvoiceSheet } from "@/components/chat/Invoice";
import { useChatUi } from "@/components/chat/ui";
import styles from "@/components/chat/chat.module.css";
import type { Card } from "@/lib/chat/types";
import { useChat } from "@/lib/chat/store";
import { Bubble, Flow, Live, Posted, Seed, usePosted } from "./cardsKit";
import k from "./cards.module.css";

const DAY = 86_400_000;

/* ---- Payment ---- */

const LUNCH = "Payment request: Konjō Ramen";
const lunch = (): Card => ({ type: "payment", mode: "request", amount: 18.5, note: "Konjō Ramen", from: ["me", "reema"], paidBy: ["reema"] });

export function PaymentHero() {
  return (
    <Live>
      <Posted by="charles" summary={LUNCH} make={lunch} />
    </Live>
  );
}

export function PaymentStates() {
  return (
    <Live height={600}>
      <Seed id="g-17" />
      <Posted by="me" summary="Sent €20.00 to Reema" make={() => ({ type: "payment", mode: "sent", amount: 20, note: "Flowers for Sara", from: ["reema"], paidBy: [] })} />
    </Live>
  );
}

function PaymentFlow({ mode }: { mode: "pay" | "request" }) {
  const ui = useChatUi();
  const { me } = useChat();
  const members = ui.members.filter((u) => u.id !== me);
  return (
    <Flow
      label={mode === "pay" ? "Pay" : "Request money"}
      start
      sheet={(send, close) => <PaymentBuilder mode={mode} members={members} onSend={send} onClose={close} />}
    />
  );
}

export function PaymentRequest() {
  return <Live height={600}><PaymentFlow mode="request" /></Live>;
}

export function PaymentPay() {
  return <Live height={600}><PaymentFlow mode="pay" /></Live>;
}

export function ConfirmLoop() {
  const [round, setRound] = useState(0);
  const [done, setDone] = useState(false);
  return (
    <div className={k.loose} style={{ flexDirection: "column", alignItems: "center" }}>
      <ConfirmPay key={round} amount="€18.50" onDone={() => setDone(true)} />
      <button type="button" className={styles.pillBtn} style={{ width: "auto" }} disabled={!done} onClick={() => { setDone(false); setRound((r) => r + 1); }}>Play again</button>
    </div>
  );
}

/* ---- Invoice ---- */

const INVOICE = "Invoice INV-0007: Brand workshop";
const invoice = (now: number): Card => ({
  type: "payment",
  mode: "request",
  amount: 1680,
  note: "Brand workshop",
  from: ["me"],
  paidBy: [],
  invoice: {
    number: "INV-0007",
    issuedAt: now,
    dueAt: now + 14 * DAY,
    lines: [
      { id: "l1", description: "Workshop facilitation", quantity: 1, unit: 90000 },
      { id: "l2", description: "Moodboard and type study", quantity: 2, unit: 25000 },
    ],
    taxRate: 20,
    note: "Bank transfer within 14 days. Thank you!",
  },
});

export function InvoiceHero() {
  return <Live height={600}><Posted by="charles" summary={INVOICE} make={invoice} /></Live>;
}

function InvoiceOpen() {
  const m = usePosted("general", "charles", INVOICE, invoice);
  if (!m) return null;
  return (
    <Flow label="View invoice" start sheet={() => <InvoiceSheet message={m} />}>
      <Bubble message={m} />
    </Flow>
  );
}

export function InvoicePaper() {
  return <Live height={640}><InvoiceOpen /></Live>;
}

/* ---- Split bill ---- */

export function BillHero() {
  return <Live height={640}><Seed id="bl-1" /></Live>;
}

export function BillBuild() {
  return (
    <Live height={640}>
      <Flow label="Split a bill" start sheet={(send, close) => <BillFlow onSend={send} onClose={close} />} />
    </Live>
  );
}
