"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { IconMenu } from "@/components/chat/Icons";
import { ChatUiProvider, useChatUi, type ChatUi } from "@/components/chat/ui";
import styles from "@/components/chat/chat.module.css";
import { Av, Code, CrewDot, PrioDot, Ring, Stack, StatusChip, Urgent } from "@/components/chat/operation/kit";
import { BroadcastSheet, BroadcastView, KindIcon, KIND_LABEL, RequestSheet, RequestView } from "@/components/chat/operation/OpCards";
import {
  ALL_ZONES, FilterButton, LogChips, LogFilterMenu, WHOLE_LOG, ZoneChips, ZoneFilterMenu, zonesFor,
  type LogFilter, type ZoneFilter,
} from "@/components/chat/operation/OpFilters";
import { OpMenu } from "@/components/chat/operation/OpMenu";
import { useOperation } from "@/components/chat/operation/useOperation";
import { LiveWave, OnAirIsland } from "@/components/chat/operation/OnAir";
import { RadioButton, RadioScreen } from "@/components/chat/operation/Radio";
import { CrewSheet, midnight, NewOperationFields, Stepper, TemplatePicker, TurnIntoOperationSheet, ZoneSheet } from "@/components/chat/operation/Setup";
import {
  AssignSheet, BroadcastBanner, byStep, FeedList, FloorMap, MapLegend, NewTaskSheet, StatusSheet, TaskRow, useOp, WhereCard, WhoHere, ZoneMenu, ZoneTile, type Op,
} from "@/components/chat/operation/zones";
import p from "@/components/chat/operation/pages.module.css";
import type { OpBroadcast, OperationSetup, OpRequest, RequestKind } from "@/lib/chat/operation";
import { opDispatch, opLive } from "@/lib/chat/opstore";
import { EWC_GROUP, EWC_ID, EWC_ZONES } from "@/lib/chat/seed-ops";
import type { OperationInfo } from "@/lib/chat/types";
import { ChatScreen, OpSandbox, Sandbox } from "../Sandbox";
import c from "../components.module.css";
import o from "./ops.module.css";

/*
 * Live demos of the Operation pieces, on the EWC 2026 demo Operation.
 *
 * Every demo that reads the Operation runs inside <OpSandbox> (the live
 * Operation store, seeded from ewcLive, in memory) and <Sandbox> (the chat
 * store, seeded). Nothing is saved and nothing reaches other tabs, so the
 * demos act for real: approve, remind, step tasks, send people.
 */

const MIN = 60_000;
const ZONE = Object.fromEntries(EWC_ZONES.map((z) => [z.id, z]));
const useMounted = () => useSyncExternalStore(() => () => {}, () => true, () => false);

/** The sandboxed EWC Operation and chat store, and a screen, round a demo. `phone` frames it. */
function Ops({ children, phone, height }: { children: ReactNode; phone?: boolean; height?: number }) {
  return (
    <OpSandbox>
      <Sandbox>
        <ChatScreen chatId={EWC_ID} plain={!phone} height={height}>
          <Quiet>{children}</Quiet>
        </ChatScreen>
      </Sandbox>
    </OpSandbox>
  );
}

/** The screen's UI, with opening a zone, the radio or the Operation page answering with a toast (they're whole screens). */
function Quiet({ children }: { children: ReactNode }) {
  const ui = useChatUi();
  // The live Operation only exists in the browser: render after mount, so the server's times and the browser's never disagree.
  const mounted = useMounted();
  const value = useMemo<ChatUi>(() => ({
    ...ui,
    openZone: (id) => ui.toast(`Opens ${ZONE[id]?.code ?? ""} · ${ZONE[id]?.name ?? "the zone"}`),
    openRadio: () => ui.toast("Opens the radio"),
    openOperation: () => ui.toast("Opens the Operation page"),
  }), [ui]);
  return <ChatUiProvider value={value}>{mounted ? children : null}</ChatUiProvider>;
}

const useDocOp = () => useOp(EWC_ID);

/* ---------------------------------------------------------------------------
   Crew faces
--------------------------------------------------------------------------- */

const A1_CREW = ["noura", "omar", "abdullah", "ziyad", "fahad", "sara"];
const ROLES = EWC_GROUP.group?.roles.filter((r) => r.id.startsWith("ewc-")) ?? [];

export function CrewHero() {
  return (
    <div className={o.stackCol}>
      <div className={o.line}><Stack ids={A1_CREW} size={28} /><span className={o.label}>A1 · Main Arena, 6 here</span></div>
      <div className={o.crews}>
        {ROLES.map((r) => <span key={r.id} className={o.crew}><CrewDot tone={r.tone} />{r.name}</span>)}
      </div>
    </div>
  );
}

export function AvSizes() {
  return (
    <div className={c.row}>
      {[22, 28, 38, 48].map((s) => (
        <span key={s} className={o.sized}><Av id="noura" size={s} /><small>{s}</small></span>
      ))}
    </div>
  );
}

export function StackMax() {
  return (
    <div className={o.stackCol}>
      <div className={o.line}><Stack ids={A1_CREW.slice(0, 3)} /><span className={o.label}>3, all shown</span></div>
      <div className={o.line}><Stack ids={A1_CREW} /><span className={o.label}>6, max 4</span></div>
      <div className={o.line}><Stack ids={A1_CREW} max={2} size={28} /><span className={o.label}>6, max 2, size 28</span></div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Staffing ring
--------------------------------------------------------------------------- */

const RINGS = [
  { code: "A1", n: 5, target: 5, level: "ok", say: "Full" },
  { code: "B2", n: 2, target: 5, level: "short", say: "3 short" },
  { code: "C1", n: 1, target: 4, level: "critical", say: "Critical" },
  { code: "A2", n: 4, target: 3, level: "over", say: "1 spare" },
] as const;

export function RingHero() {
  return (
    <div className={c.row}>
      {RINGS.map((r) => (
        <span key={r.code} className={o.ringCell}>
          <Ring n={r.n} target={r.target} level={r.level} size={56} />
          <b>{r.code}</b><small>{r.say}</small>
        </span>
      ))}
    </div>
  );
}

export function RingSizes() {
  return (
    <div className={c.row}>
      {[32, 44, 56, 72].map((s) => (
        <span key={s} className={o.ringCell}><Ring n={3} target={5} level="short" size={s} /><small>{s}</small></span>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Zone status
--------------------------------------------------------------------------- */

export function StatusHero() {
  return (
    <div className={o.stackCol}>
      <div className={o.line}><Code z={ZONE.a1} /><Code z={ZONE.b2} /><Code z={ZONE.c1} /><Code z={ZONE.d2} size="lg" /></div>
      <div className={o.line}><StatusChip status="ok" /><StatusChip status="busy" /><StatusChip status="issue" /><StatusChip status="closed" /><Urgent /></div>
    </div>
  );
}

export function PrioRow() {
  return (
    <div className={o.line}>
      {([undefined, "low", "medium", "high"] as const).map((x) => (
        <span key={x ?? "none"} className={o.crew}><PrioDot p={x} />{x ? x[0].toUpperCase() + x.slice(1) : "None"}</span>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Zone tile
--------------------------------------------------------------------------- */

function Tiles({ variant }: { variant: "row" | "tile" }) {
  const op = useDocOp();
  if (!op) return null;
  const zones = variant === "row" ? [ZONE.a1, ZONE.b2, ZONE.c1] : [ZONE.a1, ZONE.a2, ZONE.b1, ZONE.b2];
  return (
    <div className={o.panel}>
      <div className={variant === "row" ? p.zoneList : p.zoneGrid}>
        {zones.map((z) => <ZoneTile key={z.id} o={op} zone={z} variant={variant} />)}
      </div>
    </div>
  );
}

export function ZoneRows() {
  return <Ops phone height={520}><Tiles variant="row" /></Ops>;
}

export function ZoneGrid() {
  return <Ops phone height={560}><Tiles variant="tile" /></Ops>;
}

/* ---------------------------------------------------------------------------
   Floor map
--------------------------------------------------------------------------- */

function Floor({ areas }: { areas?: boolean }) {
  const op = useDocOp();
  const [pin, setPin] = useState<string | null>("b2");
  if (!op) return null;
  const shown: Op = areas ? { ...op, op: { ...op.op, map: undefined } } : op;
  const z = pin ? ZONE[pin] : null;
  return (
    <div className={o.wide}>
      <FloorMap o={shown} onPick={(id) => setPin((x) => (x === id ? null : id))} picked={pin} />
      {!areas && <MapLegend />}
      {!areas && (z ? <ZoneTile o={op} zone={z} /> : <p className={p.hint}>Tap a pin to see the zone.</p>)}
    </div>
  );
}

export function FloorHero() {
  return <Ops><Floor /></Ops>;
}

export function FloorAreas() {
  return <Ops><Floor areas /></Ops>;
}

/* ---------------------------------------------------------------------------
   Where you are, and who's here
--------------------------------------------------------------------------- */

function Where({ checkedIn }: { checkedIn: boolean }) {
  const op = useDocOp();
  const [now] = useState(() => Date.now());
  if (!op) return null;
  const presence = { ...op.live.presence };
  if (checkedIn) presence[op.me] = { zoneId: "a1", since: now - 25 * MIN, via: "qr" };
  else delete presence[op.me];
  return <div className={o.panel}><WhereCard o={{ ...op, live: { ...op.live, presence } }} /></div>;
}

export function WhereHero() {
  return (
    <Ops phone height={420}>
      <div className={o.stackCol}><Where checkedIn /><Where checkedIn={false} /></div>
    </Ops>
  );
}

function Who({ zoneId }: { zoneId: string }) {
  const op = useDocOp();
  if (!op) return null;
  return <div className={o.panel}><WhoHere o={op} zoneId={zoneId} /></div>;
}

export function WhoHereDemo() {
  return <Ops><Who zoneId="a1" /></Ops>;
}

/* ---------------------------------------------------------------------------
   Tasks
--------------------------------------------------------------------------- */

function Tasks({ showZone }: { showZone?: boolean }) {
  const op = useDocOp();
  if (!op) return null;
  const tasks = op.tasks().sort(byStep(op)).slice(0, 4);
  if (!tasks.length) return <p className={p.emptyBox}>No tasks on the board.</p>;
  return <div className={`${o.panel} ${o.tasks}`}>{tasks.map((t) => <TaskRow key={t.id} o={op} task={t} showZone={showZone} />)}</div>;
}

export function TaskRows() {
  return <Ops><Tasks showZone /></Ops>;
}

export function TaskRowsHere() {
  return <Ops><Tasks /></Ops>;
}

/* ---------------------------------------------------------------------------
   Requests: the seed's, plus two states it doesn't have, added to the sandbox
--------------------------------------------------------------------------- */

/** Seed requests by what they show. */
const SEEDED: Record<string, string> = { staff: "r-b2", supplies: "r-d1", issue: "r-c1", done: "r-a2", declined: "r-d2" };

type Draft = Omit<OpRequest, "id" | "at" | "chatId"> & { mins: number };
const EXTRA: Record<string, Draft> = {
  move: { kind: "move", zoneId: "d2", fromZoneId: "c2", count: 2, people: ["bandar", "hessa"], note: "Two more pairs of hands for VIP arrivals.", urgency: "normal", status: "approved", by: "nasser", mins: 9, decidedBy: "reema", accepts: { bandar: "accepted", hessa: "pending" } },
  stale: { kind: "supplies", zoneId: "c2", note: "Card reader on till 2 keeps dropping.", urgency: "normal", status: "pending", by: "dana", mins: 8, accepts: {} },
};

/** A request from the sandboxed Operation; the extra ones are added to it on first use. */
function useDocRequest(key: string): OpRequest | undefined {
  const { live } = useOperation(EWC_ID);
  const id = SEEDED[key] ?? `doc-${key}`;
  useEffect(() => {
    const d = EXTRA[key];
    if (!d || opLive(EWC_ID)?.requests.some((r) => r.id === id)) return;
    const { mins, ...rest } = d;
    const at = Date.now() - mins * MIN;
    const request: OpRequest = { ...rest, id, at, chatId: ZONE[d.zoneId]?.channelId, ...(d.decidedBy ? { decidedAt: at + 4 * MIN } : {}) };
    opDispatch(EWC_ID, { t: "request.add", request, feedId: `f-doc-${key}` });
  }, [key, id]);
  return live?.requests.find((r) => r.id === id);
}

function Req({ k, compact, interactive = true }: { k: string; compact?: boolean; interactive?: boolean }) {
  const r = useDocRequest(k);
  return r ? <RequestView groupId={EWC_ID} request={r} compact={compact} interactive={interactive} /> : null;
}

export function RequestHero() {
  return <Ops phone height={460}><Req k="staff" /></Ops>;
}

export function RequestKinds() {
  return <Ops phone height={620}><div className={o.cards}><Req k="supplies" /><Req k="issue" /></div></Ops>;
}

export function RequestAfter() {
  return (
    <Ops>
      <div className={`${o.panel} ${o.cards}`}><Req k="move" /><Req k="done" /><Req k="declined" /></div>
    </Ops>
  );
}

export function RequestStale() {
  return <Ops><div className={o.panel}><Req k="stale" /></div></Ops>;
}

export function RequestCompact() {
  return (
    <Ops>
      <div className={`${o.panel} ${o.cards}`}><Req k="issue" compact interactive={false} /><Req k="supplies" compact interactive={false} /></div>
    </Ops>
  );
}

export function KindIcons() {
  return (
    <div className={o.line}>
      {(["staff", "move", "supplies", "issue"] as RequestKind[]).map((k) => (
        <span key={k} className={o.kind}><span className={o.kindIcon}><KindIcon kind={k} /></span>{KIND_LABEL[k]}</span>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Broadcasts
--------------------------------------------------------------------------- */

/** A critical broadcast most haven't read yet: the seed's critical one has been read by everyone. */
function useCriticalBroadcast(): OpBroadcast | undefined {
  const { live } = useOperation(EWC_ID);
  useEffect(() => {
    if (opLive(EWC_ID)?.broadcasts.some((b) => b.id === "doc-critical")) return;
    const at = Date.now() - 4 * MIN;
    const acks = Object.fromEntries(EWC_GROUP.memberIds.filter((_, i) => i % 3 === 0).map((u) => [u, at + 30_000]));
    opDispatch(EWC_ID, {
      t: "broadcast.add",
      broadcast: { id: "doc-critical", level: "critical", text: "Evacuate Hall B by the north doors. Leads, count your crews out.", audience: { all: true }, by: "reema", at, acks: { ...acks, reema: at } },
      feedId: "f-doc-critical",
    });
  }, []);
  return live?.broadcasts.find((b) => b.id === "doc-critical");
}

function Bc({ id }: { id: string }) {
  const { live } = useOperation(EWC_ID);
  const b = live?.broadcasts.find((x) => x.id === id);
  return b ? <BroadcastView groupId={EWC_ID} broadcast={b} /> : null;
}

function Critical() {
  const b = useCriticalBroadcast();
  return b ? <BroadcastView groupId={EWC_ID} broadcast={b} /> : null;
}

export function BroadcastHero() {
  return <Ops><div className={o.panel}><Bc id="b-water" /></div></Ops>;
}

export function BroadcastCritical() {
  return <Ops><div className={`${o.panel} ${o.cards}`}><Critical /><Bc id="b-gates" /></div></Ops>;
}

function Banner() {
  const op = useDocOp();
  const b = op?.live.broadcasts.find((x) => x.id === "b-water");
  if (!op || !b) return null;
  return (
    <div className={o.panel}>
      {b.acks[op.me] ? <p className={c.result}>Read · the banner has gone</p> : <BroadcastBanner o={op} b={b} />}
    </div>
  );
}

export function BannerDemo() {
  return <Ops><Banner /></Ops>;
}

/* ---------------------------------------------------------------------------
   Sort and filter
--------------------------------------------------------------------------- */

function ZonesFiltered() {
  const op = useDocOp();
  const [filter, setFilter] = useState<ZoneFilter>({ sort: "urgency", only: [] });
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  if (!op) return null;
  const shown = zonesFor(op.live, op.op.zones, filter);
  return (
    <>
      <div className={p.secHead}>
        <h3 className={p.h3}>Zones<em>{shown.length}</em></h3>
        <FilterButton on={filter.sort !== "setup" || filter.only.length > 0} label="Sort and filter zones" onOpen={setAnchor} />
      </div>
      <ZoneChips filter={filter} onChange={setFilter} />
      <div className={p.zoneList}>{shown.slice(0, 4).map((z) => <ZoneTile key={z.id} o={op} zone={z} />)}</div>
      {anchor && <ZoneFilterMenu anchor={anchor} filter={filter} onChange={setFilter} onClose={() => setAnchor(null)} />}
    </>
  );
}

export function FilterHero() {
  return <Ops phone height={600}><ZonesFiltered /></Ops>;
}

function LogFiltered() {
  const op = useDocOp();
  const [filter, setFilter] = useState<LogFilter>({ when: "any", kinds: ["requests"] });
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  if (!op) return null;
  return (
    <>
      <div className={p.secHead}>
        <h3 className={p.h3}>Log</h3>
        <FilterButton on={filter.when !== "any" || filter.kinds.length > 0} label="Filter the log" onOpen={setAnchor} />
      </div>
      <LogChips filter={filter} onChange={setFilter} />
      <FeedList o={op} filter={filter} />
      {anchor && <LogFilterMenu anchor={anchor} filter={filter} onChange={setFilter} onClose={() => setAnchor(null)} />}
    </>
  );
}

export function FilterLog() {
  return <Ops phone height={600}><LogFiltered /></Ops>;
}

export function FilterChipsOnly() {
  const [filter, setFilter] = useState<ZoneFilter>({ sort: "least", only: ["issue", "waiting"] });
  return (
    <div className={o.panel}>
      <ZoneChips filter={filter} onChange={setFilter} />
      {filter.sort === ALL_ZONES.sort && !filter.only.length && <p className={c.result}>No chips: showing every zone</p>}
      {filter.sort === ALL_ZONES.sort && !filter.only.length && (
        <button type="button" className={styles.pillBtn} onClick={() => setFilter({ sort: "least", only: ["issue", "waiting"] })}>Put them back</button>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   The log
--------------------------------------------------------------------------- */

function Log() {
  const op = useDocOp();
  if (!op) return null;
  return <div className={o.panel}><FeedList o={op} filter={WHOLE_LOG} /></div>;
}

export function LogHero() {
  return <Ops phone height={600}><Log /></Ops>;
}

/* ---------------------------------------------------------------------------
   The Operation menu
--------------------------------------------------------------------------- */

function MenuOpener({ start }: { start?: boolean }) {
  const ui = useChatUi();
  const mounted = useMounted();
  const [open, setOpen] = useState(false);
  const shown = open || (!!start && mounted);
  const [closed, setClosed] = useState(false);
  return (
    <>
      <div className={o.menuBar}>
        <b>EWC 2026 · Riyadh</b>
        <button type="button" className={`${styles.circleBtn} ${styles.glass}`} aria-label="Zones, channels and people" onClick={() => { setClosed(false); setOpen(true); }}>
          <IconMenu size={18} />
        </button>
      </div>
      {shown && !closed && (
        <OpMenu
          groupId={EWC_ID}
          currentChatId={`${EWC_ID}--general`}
          onClose={() => { setOpen(false); setClosed(true); }}
          onZone={(id) => ui.toast(`Opens ${ZONE[id]?.code} · ${ZONE[id]?.name}`)}
          onChannel={() => ui.toast("Switches to that channel")}
        />
      )}
    </>
  );
}

export function MenuHero() {
  return <Ops phone height={620}><MenuOpener start /></Ops>;
}

/* ---------------------------------------------------------------------------
   On air
--------------------------------------------------------------------------- */

const SAYS = "A1, casters are live. Keep aisle four clear for the camera dolly.";

/** The words arriving one at a time, then a pause, then again. */
function useSpoken(text: string) {
  const words = text.split(" ");
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((x) => (x >= words.length + 6 ? 0 : x + 1)), 260);
    return () => clearInterval(t);
  }, [words.length]);
  return words.slice(0, n).join(" ");
}

function Island() {
  const ui = useChatUi();
  const text = useSpoken(SAYS);
  return <OnAirIsland by="noura" where="A1 · Main Arena" text={text} onOpen={() => ui.toast("Opens the radio")} />;
}

export function OnAirHero() {
  return <Ops><div className={o.island}><Island /></div></Ops>;
}

export function WaveDemo() {
  const text = useSpoken(SAYS);
  return (
    <div className={o.waves}>
      {[14, 22, 32].map((b) => <span key={b} className={o.waveCell}><LiveWave bars={b} words={text} /><small>{b} bars</small></span>)}
    </div>
  );
}

function RadioBtn() {
  const ui = useChatUi();
  return (
    <div className={o.menuBar}>
      <b>EWC 2026 · Riyadh</b>
      <span className={o.line}>
        <RadioButton groupId={EWC_ID} onOpen={() => ui.toast("Opens the radio")} />
        <button type="button" className={`${styles.circleBtn} ${styles.glass}`} aria-label="Zones, channels and people"><IconMenu size={18} /></button>
      </span>
    </div>
  );
}

export function RadioButtonDemo() {
  return <Ops><div className={o.panel}><RadioBtn /></div></Ops>;
}

/* ---------------------------------------------------------------------------
   Setting up an Operation
--------------------------------------------------------------------------- */

export function SetupFields() {
  const mounted = useMounted();
  const [now] = useState(() => Date.now());
  const [value, setValue] = useState<Pick<OperationSetup, "venue" | "startsAt" | "days">>(() => ({ venue: "Boulevard Riyadh City", startsAt: midnight(now), days: 3 }));
  if (!mounted) return <div className={o.form} />;
  return (
    <div className={o.form}>
      <NewOperationFields value={value} onChange={(patch) => setValue((v) => ({ ...v, ...patch }))} />
    </div>
  );
}

export function TemplateDemo() {
  const [t, setT] = useState<OperationInfo["template"]>("esports");
  return <div className={o.form}><TemplatePicker value={t} onChange={setT} /></div>;
}

export function StepperDemo() {
  const [n, setN] = useState(5);
  return (
    <div className={c.settings}>
      <div className={c.setting}><span>People needed<small>A1 · Main Arena</small></span><Stepper value={n} min={1} max={12} onChange={setN} label="people" /></div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Sheets: on a phone screen, open from the start, with a button to open again
--------------------------------------------------------------------------- */

/** Opens `make`'s sheet on the screen once mounted, and again from the button. */
function SheetOpener({ label, make, start = true }: { label: string; make: (close: () => void, toast: (t: string) => void) => ReactNode; start?: boolean }) {
  const ui = useChatUi();
  const open = () => ui.openSheet(make(ui.closeSheet, (t) => ui.toast(t)));
  const once = useRef(false);
  useEffect(() => {
    if (!start || once.current) return;
    once.current = true;
    ui.openSheet(make(ui.closeSheet, (t) => ui.toast(t)));
  }, [start, ui, make]);
  return (
    <div className={o.opener}>
      <p className={o.openerNote}>EWC 2026 · Riyadh</p>
      <button type="button" className={`${styles.pillBtn} ${styles.glass}`} onClick={open}>{label}</button>
    </div>
  );
}

function SheetDemo({ label, make, height = 640, start }: { label: string; make: (close: () => void, toast: (t: string) => void) => ReactNode; height?: number; start?: boolean }) {
  return <Ops phone height={height}><SheetOpener label={label} make={make} start={start} /></Ops>;
}

const g = EWC_ID;
const mkStaff = (close: () => void) => <RequestSheet groupId={g} zoneId="b2" kind="staff" onClose={close} />;
const mkSupplies = (close: () => void) => <RequestSheet groupId={g} zoneId="d1" kind="supplies" onClose={close} />;
const mkIssue = (close: () => void) => <RequestSheet groupId={g} zoneId="c1" kind="issue" onClose={close} />;
const mkBroadcast = (close: () => void) => <BroadcastSheet groupId={g} onClose={close} />;
const mkMenu = (close: () => void) => <ZoneMenu groupId={g} zoneId="b2" onClose={close} />;
const mkAssign = (close: () => void) => <AssignSheet groupId={g} zoneId="b2" onClose={close} />;
const mkStatus = (close: () => void) => <StatusSheet groupId={g} zoneId="c1" onClose={close} />;
const mkTask = (close: () => void) => <NewTaskSheet groupId={g} zoneId="a1" onClose={close} />;
const mkZoneEdit = (close: () => void, toast: (t: string) => void) => <ZoneSheet groupId={g} zoneId="a1" onClose={close} onToast={toast} />;
const mkZoneNew = (close: () => void, toast: (t: string) => void) => <ZoneSheet groupId={g} onClose={close} onToast={toast} />;
const mkCrew = (close: () => void, toast: (t: string) => void) => <CrewSheet groupId={g} onClose={close} onToast={toast} />;
/** NOD Team: a plain group, so it can become an Operation. */
const mkTurnInto = (close: () => void, toast: (t: string) => void) => <TurnIntoOperationSheet groupId="general" onClose={close} onToast={toast} />;

export const RequestSheetStaff = () => <SheetDemo label="Need people" make={mkStaff} />;
export const RequestSheetSupplies = () => <SheetDemo label="Need supplies" make={mkSupplies} />;
export const RequestSheetIssue = () => <SheetDemo label="Report an issue" make={mkIssue} />;
export const BroadcastSheetDemo = () => <SheetDemo label="New broadcast" make={mkBroadcast} height={680} />;
export const ZoneMenuDemo = () => <SheetDemo label="Hold B2 · Stage B" make={mkMenu} height={560} />;
export const AssignSheetDemo = () => <SheetDemo label="Assign people" make={mkAssign} />;
export const StatusSheetDemo = () => <SheetDemo label="Set status" make={mkStatus} height={560} />;
export const NewTaskSheetDemo = () => <SheetDemo label="New task" make={mkTask} />;
export const ZoneSheetEdit = () => <SheetDemo label="Edit A1" make={mkZoneEdit} height={680} />;
export const ZoneSheetNew = () => <SheetDemo label="Add a zone" make={mkZoneNew} height={680} />;
export const CrewSheetDemo = () => <SheetDemo label="New crew" make={mkCrew} />;
export const TurnIntoDemo = () => <SheetDemo label="Turn into an Operation" make={mkTurnInto} height={700} />;

/* ---------------------------------------------------------------------------
   The radio, full screen
--------------------------------------------------------------------------- */

function RadioOpener() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className={o.opener}>
        <p className={o.openerNote}>The radio loads speech-to-text when it opens, as in the app.</p>
        <button type="button" className={`${styles.pillBtn} ${styles.glass}`} onClick={() => setOpen(true)}>Open the radio</button>
      </div>
      {open && <RadioScreen groupId={g} onClose={() => setOpen(false)} />}
    </>
  );
}

export function RadioDemo() {
  return <Ops phone height={680}><RadioOpener /></Ops>;
}
