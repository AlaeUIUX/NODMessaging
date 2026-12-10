"use client";

import { useState } from "react";
import { NEEDS, NEEDS_INK, NEEDS_TONE, type NeedsCategory } from "@/components/chat/Analytics";
import { BigMoney, BLUE, ChecklistTrack, Gauge, NeedsBlocks, Row, Trend } from "@/components/chat/AnalyticsParts";
import { DonutChart, PartBars, StackedBar, TrendChart, type Part, type Point, type Trend as TrendKind } from "@/components/chat/Charts";
import { IconCalendar, IconMoneySend, IconPoll, IconReceipt } from "@/components/chat/Icons";
import { Segmented } from "@/components/chat/ui";
import a from "@/components/chat/activity.module.css";
import s from "./status.module.css";
import { useClient } from "./status-feedback";

/*
 * Live examples for the Data pages: the dashboard's own charts, fed made-up
 * but steady numbers (no randomness, so the server and the browser agree).
 */

/** Figures in a fixed locale, so the server's render matches the browser's. */
const euro = (cents: number) => (cents / 100).toLocaleString("en-GB", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const euroShort = (cents: number) => (cents >= 100_000 ? `€${Math.round(cents / 100_000)}k` : `€${Math.round(cents / 100)}`);
const count = (n: number) => String(n);

/** A month of spend, running total, against last month's: day 1 to 30, "today" the 19th. */
function month(): Point[] {
  let cur = 0;
  let prev = 0;
  return Array.from({ length: 30 }, (_, i) => {
    prev += Math.max(1000, Math.round(5200 + 3600 * Math.sin(i * 0.7) + 2100 * Math.sin(i * 2.1 + 1)));
    if (i < 19) cur += Math.max(1000, Math.round(6500 + 4200 * Math.sin(i * 0.8) + 2600 * Math.sin(i * 2.3 + 1)));
    return { x: String(i + 1), label: `${i + 1} Dec`, value: i < 19 ? cur : undefined, compare: prev };
  });
}
/** A week of messages, a day each. */
const WEEK: Point[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => ({
  x: d,
  label: d,
  value: Math.max(1, Math.round(9 + 5 * Math.sin(i * 0.9) + 3 * Math.sin(i * 2.1 + 1))),
}));
const MONTH = month();
const NAMES = { value: "This month", compare: "Last month" };

export function TrendHero() {
  const [kind, setKind] = useState<TrendKind>("area");
  return (
    <div className={s.panelWide}>
      <p className={s.title}>Spent this month</p>
      <div className={s.chart}>
        <TrendChart data={MONTH} kind={kind} format={euro} axisFormat={euroShort} names={NAMES} xTicks={["1", "10", "20", "30"]} xFormat={(x) => (x === "1" ? "1 Dec" : x)} yAxis />
      </div>
      <div style={{ marginTop: 14 }}>
        <Segmented value={kind} onChange={setKind} options={[{ id: "line", label: "Line" }, { id: "area", label: "Area" }, { id: "bars", label: "Bars" }]} />
      </div>
    </div>
  );
}

export function TrendAverage() {
  const avg = Math.round(WEEK.reduce((n, p) => n + (p.value ?? 0), 0) / WEEK.length);
  return (
    <div className={s.panelWide}>
      <p className={s.title}>Messages this week</p>
      <div className={s.chart}>
        <TrendChart data={WEEK} kind="bars" format={count} names={{ value: "Messages" }} xTicks={WEEK.map((p) => p.x)} average={avg} endDot={false} />
      </div>
    </div>
  );
}

export function TrendMini() {
  return (
    <div className={s.panel}>
      <div className={s.miniRow}>
        <div><p className={s.title}>Spent</p><b style={{ fontSize: 22, fontWeight: 600 }}>{euro(MONTH[18].value ?? 0)}</b></div>
      </div>
      <div className={s.spark}><TrendChart mini data={MONTH} kind="area" format={euro} names={NAMES} /></div>
    </div>
  );
}

/* ---- parts ---- */

const WAITING: Part[] = [
  { key: "votes", label: "Votes", value: 4, color: BLUE.base },
  { key: "rsvp", label: "RSVP", value: 3, color: BLUE.a2 },
  { key: "payment", label: "Payment", value: 2, color: BLUE.a3 },
  { key: "request", label: "Request", value: 1, color: BLUE.a4 },
];
const STAGES: Part[] = [
  { key: "todo", label: "To do", value: 7, color: BLUE.a4 },
  { key: "doing", label: "In progress", value: 4, color: BLUE.a2 },
  { key: "done", label: "Done", value: 11, color: BLUE.base },
];

function Legend({ parts, format = count }: { parts: Part[]; format?: (n: number) => string }) {
  return (
    <div className={s.legend}>
      {parts.map((p) => <span key={p.key}><i style={{ background: p.color }} />{p.label} <b>{format(p.value)}</b></span>)}
    </div>
  );
}

export function DonutHero() {
  const n = WAITING.reduce((t, p) => t + p.value, 0);
  return (
    <div className={s.panel}>
      <p className={s.title}>Needs you</p>
      <div className={s.donutBox}>
        <DonutChart parts={WAITING} format={count} center={<span className={s.center}><b>{n}</b>waiting</span>} />
      </div>
      <Legend parts={WAITING} />
    </div>
  );
}

export function DonutMini() {
  const n = STAGES.reduce((t, p) => t + p.value, 0);
  return (
    <div className={s.panel}>
      <div className={s.miniRow}>
        <div><p className={s.title}>Your tasks</p><small style={{ fontSize: 13, color: "var(--ink-3)" }}>11 done this week</small></div>
        <div className={s.donutMini}><DonutChart mini parts={STAGES} format={count} center={<span className={`${s.center} ${s.centerSmall}`}><b>{n}</b></span>} /></div>
      </div>
    </div>
  );
}

export function DonutEmpty() {
  return (
    <div className={s.panel}>
      <div className={s.donutBox}>
        <DonutChart parts={WAITING.map((p) => ({ ...p, value: 0 }))} format={count} center={<span className={s.center}><b>0</b>waiting</span>} />
      </div>
    </div>
  );
}

export function BarsHero() {
  return (
    <div className={s.panel}>
      <p className={s.title}>Launch board</p>
      <div className={s.barsBox}><PartBars parts={STAGES} format={count} /></div>
    </div>
  );
}

export function BarsMini() {
  return (
    <div className={s.panel}>
      <div className={s.miniRow}>
        <div><p className={s.title}>Needs you</p><b style={{ fontSize: 22, fontWeight: 600 }}>10</b></div>
        <div style={{ width: 96, height: 48 }}><PartBars mini parts={WAITING} format={count} /></div>
      </div>
    </div>
  );
}

const SPLIT: Part[] = [
  { key: "venue", label: "Venue", value: 120000, color: BLUE.base },
  { key: "food", label: "Catering", value: 48000, color: BLUE.a2 },
  { key: "print", label: "Printing", value: 21000, color: BLUE.a3 },
  { key: "other", label: "Other", value: 9000, color: BLUE.a4 },
];

export function StackedHero() {
  return (
    <div className={s.panelWide}>
      <p className={s.title}>Where the money went</p>
      <StackedBar parts={SPLIT} format={euro} />
      <Legend parts={SPLIT} format={euro} />
    </div>
  );
}

export function StackedThick() {
  return (
    <div className={s.panelWide}>
      <StackedBar parts={STAGES} format={count} height={20} />
      <Legend parts={STAGES} />
    </div>
  );
}

export function GaugeHero({ empty }: { empty?: boolean }) {
  const parts = empty ? STAGES.map((p) => ({ ...p, value: p.key === "todo" ? 6 : 0 })) : STAGES;
  const done = parts.find((p) => p.key === "done")!.value;
  const total = parts.reduce((n, p) => n + p.value, 0);
  return (
    <div className={s.panel}>
      <p className={s.title}>Launch board</p>
      <div className={s.gaugeBox}>
        <Gauge segments={parts.map((p) => ({ value: p.value, color: p.color }))} size={200} />
        <span className={s.gaugeNum}><b>{done}/{total}</b>done</span>
      </div>
      <Legend parts={parts} />
    </div>
  );
}

/** The app's own kinds, colours and inks (Analytics.tsx), so the docs show what the dashboard shows. */
const COUNTS: Record<NeedsCategory, number> = { Reminder: 2, Mention: 1, Votes: 4, RSVP: 3, Payment: 2, Request: 1 };
const LABEL = (c: NeedsCategory) => (c === "Mention" ? "Mentions" : c === "Reminder" ? "Reminders" : c);

export function BlocksHero({ only }: { only?: boolean }) {
  const blocks = NEEDS.map((c) => ({
    label: LABEL(c),
    value: only ? (c === "Votes" ? 3 : 0) : COUNTS[c],
    color: NEEDS_TONE[c],
    ink: NEEDS_INK[c],
  }));
  return (
    <div className={s.panelWide}>
      <p className={s.title}>Needs you</p>
      <NeedsBlocks blocks={blocks} />
    </div>
  );
}

const LISTS = [
  { name: "Before the doors open", done: 3, total: 8 },
  { name: "Packing for Vienna", done: 41, total: 80 },
  { name: "Print run", done: 6, total: 6 },
  { name: "Speakers to confirm", done: 0, total: 5 },
];

export function TrackHero() {
  return (
    <div className={s.panel}>
      <div className={s.trackRows}>
        {LISTS.map((l) => (
          <div key={l.name} className={s.trackRow}>
            <span><b>{l.name}</b><small>{l.done} of {l.total}</small></span>
            <ChecklistTrack done={l.done} total={l.total} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function FigureHero({ previous = 154000, approx }: { previous?: number; approx?: boolean }) {
  const client = useClient();
  return (
    <div className={s.panel}>
      <p className={s.title}>Spent in December</p>
      <div className={s.bigRow}>
        <p className={s.big}>{client ? <BigMoney cents={198045} currency="EUR" approx={approx} /> : " "}</p>
        <Trend current={198045} previous={previous} />
      </div>
    </div>
  );
}

export function RowHero() {
  const [opened, setOpened] = useState<string | null>(null);
  return (
    <div className={s.list} style={{ display: "grid", gap: 10 }}>
      <div className={a.list}>
        <Row icon={<IconPoll size={18} />} title="Lunch on Friday?" detail="Vote · NOD Team" detailColor="var(--warn)" action="Vote" onOpen={() => setOpened("Lunch on Friday?")} />
        <Row icon={<IconMoneySend size={18} />} title="Catering deposit" detail="You owe Sara" figure="€120" onOpen={() => setOpened("Catering deposit")} />
        <Row icon={<IconCalendar size={18} />} title="Doors open" detail="Hall B · Venue crew" time="18:30" onOpen={() => setOpened("Doors open")} />
      </div>
      <span className={s.note}>{opened ? `opens: ${opened}` : "tap a row"}</span>
    </div>
  );
}

export function RowPlain() {
  return (
    <div className={s.list}>
      <div className={a.list}>
        <Row icon={<IconReceipt size={18} />} title="Hotel, 2 nights" detail="Paid by Omar" figure="€310" />
        <Row icon={<IconReceipt size={18} />} title="Train to Vienna" detail="Paid by you" figure="€96" />
      </div>
    </div>
  );
}
