"use client";

import { useEffect, useState, type ReactNode } from "react";
import { DateField } from "@/components/chat/DatePicker";
import * as Icons from "@/components/chat/Icons";
import { IconCheck } from "@/components/chat/Icons";
import { SwipeLine } from "@/components/chat/SwipeLine";
import { DateTimeField, TimeField, TimePill } from "@/components/chat/TimeWheel";
import { ConfirmAlert, MoreOptions, PermissionAlert, Segmented, Sheet, Toggle, type PermissionKind } from "@/components/chat/ui";
import styles from "@/components/chat/chat.module.css";
import { Group, Row } from "@/components/chat/Settings";
import { Screen } from "./Preview";
import c from "./components.module.css";

/*
 * The live examples on the Components pages. Every one uses the app's own
 * component, unchanged; the code shown beside each is the same code.
 */

const at = (h: number, m = 0, dayOffset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(h, m, 0, 0);
  return d.getTime();
};

/* ---------------------------------------------------------------- Switch */

/** The app's own settings rows (Settings.tsx Group and Row), each with a switch at its end. */
export function SwitchSettings() {
  const [mute, setMute] = useState(false);
  const [preview, setPreview] = useState(true);
  return (
    <div className={c.settingsDemo}>
      <Group>
        <Row title="Mute notifications" trailing={<Toggle on={mute} onChange={setMute} label="Mute notifications" />} />
        <Row title="Show previews" sub="The first line, on the lock screen" trailing={<Toggle on={preview} onChange={setPreview} label="Show previews" />} />
      </Group>
    </div>
  );
}

export function SwitchOne() {
  const [on, setOn] = useState(true);
  return (
    <div className={c.row}>
      <Toggle on={on} onChange={setOn} label="Read receipts" />
      <span className={c.result}>{on ? "on" : "off"}</span>
    </div>
  );
}

/* ---------------------------------------------------- Button */

export type BtnSize = "btnSm" | "btnMd" | "btnLg";
const SIZES: { id: BtnSize; label: string }[] = [{ id: "btnSm", label: "Small" }, { id: "btnMd", label: "Medium" }, { id: "btnLg", label: "Large" }];

/** Every shape at one size, picked above it. */
export function ButtonSizes() {
  const [size, setSize] = useState<BtnSize>("btnLg");
  const z = styles[size];
  return (
    <div className={c.btnPlay}>
      <div className={c.btnPick}><Segmented value={size} onChange={setSize} options={SIZES} /></div>
      <div className={c.btnShapes}>
        <button type="button" className={`${styles.primaryWide} ${z}`}>Create group</button>
        <button type="button" className={`${styles.secondaryWide} ${z}`}>Not now</button>
        <div className={c.row}>
          <button type="button" className={`${styles.pillBtn} ${z}`}>Edit</button>
          <button type="button" className={`${styles.iconBtn} ${styles.glass} ${z}`} aria-label="Add"><Icons.IconPlus /></button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------- Segmented control */

export function SegmentedTwo() {
  const [v, setV] = useState<"split" | "custom">("split");
  return (
    <div className={c.col}>
      <Segmented value={v} onChange={setV} options={[{ id: "split", label: "Split evenly" }, { id: "custom", label: "Custom" }]} />
      <span className={c.result} style={{ textAlign: "center" }}>value: {v}</span>
    </div>
  );
}

export function SegmentedThree() {
  const [v, setV] = useState<"day" | "week" | "month">("week");
  return (
    <div className={c.col}>
      <Segmented value={v} onChange={setV} options={[{ id: "day", label: "Day" }, { id: "week", label: "Week" }, { id: "month", label: "Month" }]} />
    </div>
  );
}

/* ----------------------------------------------------------------- Sheet */

/** A screen with a button that opens whatever `render` gives, and closes it again. */
function Opener({ label, render, start = false, height }: { label: string; start?: boolean; height?: number; render: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  // Opens on the client only: dates and times read the visitor's clock and locale, not the server's.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (start) setOpen(true); }, [start]);
  return (
    <Screen height={height}>
      <button type="button" className={`${styles.pillBtn} ${styles.glass} ${c.opener}`} onClick={() => setOpen(true)}>{label}</button>
      {open && render(() => setOpen(false))}
    </Screen>
  );
}

export function SheetBasic() {
  const [title, setTitle] = useState("");
  return (
    <Opener
      label="New task"
      render={(close) => (
        <Sheet title="New task" onClose={close} action={{ label: "Add", disabled: !title.trim(), onClick: () => setTitle("") }}>
          <input className={styles.plainInput} placeholder="What needs doing?" value={title} onChange={(e) => setTitle(e.target.value)} data-autofocus />
          <p className={styles.sheetLabel}>Due</p>
          <input className={styles.plainInput} placeholder="Today, 14:00" />
        </Sheet>
      )}
    />
  );
}

export function SheetSolid() {
  const [notify, setNotify] = useState(true);
  return (
    <Opener
      label="Group settings"
      render={(close) => (
        <Sheet title="Venue crew" solid onClose={close} action={{ label: "Done", onClick: () => {} }}>
          <input className={styles.plainInput} defaultValue="Venue crew" aria-label="Group name" />
          <div className={c.setting} style={{ padding: "0 2px" }}>
            <span>Notifications</span>
            <Toggle on={notify} onChange={setNotify} label="Notifications" />
          </div>
        </Sheet>
      )}
    />
  );
}

export function SheetSteps() {
  const [step, setStep] = useState<"who" | "amount">("who");
  return (
    <Opener
      label="Split a bill"
      render={(close) => (
        <Sheet
          title={step === "who" ? "Who's in" : "Amount"}
          onClose={() => { close(); setStep("who"); }}
          onStepBack={step === "amount" ? () => setStep("who") : undefined}
          action={step === "who" ? { label: "Next", keepOpen: true, onClick: () => setStep("amount") } : { label: "Send", onClick: () => setStep("who") }}
        >
          {step === "who" ? (
            <>
              <p className={styles.sheetLabel}>Splitting with</p>
              <input className={styles.plainInput} defaultValue="Sara, Omar" aria-label="People" />
            </>
          ) : (
            <>
              <p className={styles.sheetLabel}>Total</p>
              <input className={styles.plainInput} defaultValue="£180" inputMode="decimal" aria-label="Total" data-autofocus />
            </>
          )}
        </Sheet>
      )}
    />
  );
}

export function SheetFooter() {
  return (
    <Opener
      label="Delete chat"
      render={(close) => (
        <Sheet
          title="Delete chat"
          onClose={close}
          footer={(
            <div className={styles.sheetFooter}>
              <button type="button" className={styles.primaryWide} onClick={close}>Delete for everyone</button>
            </div>
          )}
        >
          <p style={{ margin: 0, fontSize: 15, lineHeight: "21px", color: "var(--ink-2)" }}>Messages, files and Mind items in Venue crew go for everyone. This can&apos;t be undone.</p>
        </Sheet>
      )}
    />
  );
}

/* ----------------------------------------------------------------- Alert */

export function AlertConfirm() {
  const [last, setLast] = useState("");
  return (
    <Opener
      label={last || "Delete 12 items"}
      height={460}
      render={(close) => (
        <ConfirmAlert
          title="Delete 12 items?"
          body="They go from Mind on all your devices."
          confirm="Delete 12 items"
          onConfirm={() => setLast("Deleted")}
          onClose={close}
        />
      )}
    />
  );
}

export function AlertNotDanger() {
  return (
    <Opener
      label="Share location"
      height={460}
      render={(close) => (
        <ConfirmAlert
          title="Share your location?"
          body="Venue crew sees where you are for the next hour."
          confirm="Share for 1 hour"
          danger={false}
          onConfirm={() => {}}
          onClose={close}
        />
      )}
    />
  );
}

export function AlertPermission() {
  const [kind, setKind] = useState<PermissionKind>("notifications");
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState("");
  return (
    <div className={c.col} style={{ width: "auto", justifyItems: "center" }}>
      <Screen height={500}>
        <button type="button" className={`${styles.pillBtn} ${styles.glass} ${c.opener}`} onClick={() => setOpen(true)}>{answer || "Ask"}</button>
        {open && <PermissionAlert kind={kind} onResolve={(ok) => { setOpen(false); setAnswer(ok ? "Allowed" : "Not allowed"); }} />}
      </Screen>
      <Segmented
        value={kind}
        onChange={(k) => { setKind(k); setAnswer(""); }}
        options={[{ id: "notifications", label: "Notify" }, { id: "location", label: "Location" }, { id: "photos", label: "Photos" }]}
      />
    </div>
  );
}

/* ---------------------------------------------------------- Date picker */

export function DateBasic() {
  const [due, setDue] = useState<number | null>(() => at(9, 0, 3));
  return (
    <Opener
      label="Edit task"
      start
      render={(close) => (
        <Sheet title="Chairs to Hall B" solid onClose={close} action={{ label: "Done", onClick: () => {} }}>
          <DateField label="Due" value={due} onChange={setDue} />
        </Sheet>
      )}
    />
  );
}

export function DateEmpty() {
  const [day, setDay] = useState<number | null>(null);
  return (
    <Opener
      label="New event"
      start
      render={(close) => (
        <Sheet title="New event" solid onClose={close} action={{ label: "Add", disabled: day === null, onClick: () => setDay(null) }}>
          <DateField label="Day" value={day} onChange={setDay} empty="Choose a day" />
        </Sheet>
      )}
    />
  );
}

/* ---------------------------------------------------------- Time picker */

export function TimeBasic() {
  const [start, setStart] = useState<number | null>(14 * 60);
  return (
    <Opener
      label="Edit reminder"
      start
      render={(close) => (
        <Sheet title="Reminder" solid onClose={close} action={{ label: "Done", onClick: () => {} }}>
          <TimeField label="Remind me at" value={start} onChange={setStart} />
        </Sheet>
      )}
    />
  );
}

export function TimeClearable() {
  const [t, setT] = useState<number | null>(null);
  return (
    <Opener
      label="Edit stop"
      start
      render={(close) => (
        <Sheet title="Stop 2" solid onClose={close} action={{ label: "Done", onClick: () => {} }}>
          <p className={styles.sheetLabel}>Arrive</p>
          <TimePill label="Arrive" value={t} onChange={setT} clearable look="field" className={styles.plainInput} />
        </Sheet>
      )}
    />
  );
}

export function TimeMoment() {
  const [when, setWhen] = useState(() => at(19, 30, 1));
  const [min] = useState(() => Date.now());
  return (
    <Opener
      label="New event"
      start
      render={(close) => (
        <Sheet title="Team dinner" solid onClose={close} action={{ label: "Add", onClick: () => {} }}>
          <DateTimeField label="Starts" value={when} onChange={setWhen} min={min} />
        </Sheet>
      )}
    />
  );
}

/* --------------------------------------------------------- More options */

export function MoreOptionsPoll() {
  const [multi, setMulti] = useState(false);
  const [anon, setAnon] = useState(false);
  return (
    <div className={c.card}>
      <p className={c.cardTitle}>New poll</p>
      <input className={styles.plainInput} placeholder="Ask a question" aria-label="Question" />
      <MoreOptions summary={`${multi ? "Several answers" : "One answer"} · ${anon ? "Names hidden" : "Names shown"} · Closes in 24 hours`}>
        <div className={c.setting} style={{ padding: "0 14px" }}>
          <span>Several answers</span>
          <Toggle on={multi} onChange={setMulti} label="Several answers" />
        </div>
        <div className={c.setting} style={{ padding: "0 14px" }}>
          <span>Hide names</span>
          <Toggle on={anon} onChange={setAnon} label="Hide names" />
        </div>
      </MoreOptions>
    </div>
  );
}

/* ------------------------------------------------------ Swipe to delete */

const START = [
  { id: "a", label: "Chairs to Hall B" },
  { id: "b", label: "Tell the caterer" },
  { id: "c", label: "Update the map" },
  { id: "d", label: "Print the badges" },
];

export function SwipeList() {
  const [items, setItems] = useState(START);
  const [open, setOpen] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>(["a"]);
  return (
    <div className={c.col} style={{ width: "min(340px, 100%)" }}>
      <div className={styles.card}>
        <h4 className={styles.cardTitle}>Before the doors open</h4>
        <ul className={styles.checkList}>
          {items.map((it) => (
            <li key={it.id} className={styles.checkRow}>
              <SwipeLine
                label={it.label}
                open={open === it.id}
                onOpenChange={(o) => setOpen((cur) => (o ? it.id : cur === it.id ? null : cur))}
                onDelete={() => setItems((list) => list.filter((x) => x.id !== it.id))}
              >
                <button
                  type="button"
                  className={`${styles.checkItem} ${done.includes(it.id) ? styles.checkDone : ""}`}
                  aria-pressed={done.includes(it.id)}
                  onClick={() => setDone((d) => (d.includes(it.id) ? d.filter((x) => x !== it.id) : [...d, it.id]))}
                >
                  <span className={styles.checkBox}>{done.includes(it.id) && <IconCheck size={12} />}</span>
                  <span className={styles.checkText}><span className={styles.checkLabel}>{it.label}</span></span>
                </button>
              </SwipeLine>
            </li>
          ))}
        </ul>
      </div>
      {items.length < START.length && (
        <button type="button" className={styles.pillBtn} style={{ justifySelf: "center" }} onClick={() => { setItems(START); setOpen(null); }}>Put them back</button>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- Icons */

const ICONS = Object.entries(Icons)
  .filter(([name, v]) => name.startsWith("Icon") && typeof v === "function")
  .sort(([a], [b]) => a.localeCompare(b)) as [string, (p: { size?: number }) => ReactNode][];

export function IconGrid() {
  const [q, setQ] = useState("");
  const [copied, setCopied] = useState("");
  const shown = ICONS.filter(([n]) => n.toLowerCase().includes(q.toLowerCase().replace(/\s/g, "")));
  return (
    <div style={{ width: "100%", display: "grid", gap: 14 }}>
      <input className={styles.plainInput} placeholder={`Search ${ICONS.length} icons`} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search icons" />
      <div className={c.iconGrid}>
        {shown.map(([name, Icon]) => (
          <button
            key={name}
            type="button"
            className={c.iconCell}
            data-copied={copied === name ? "" : undefined}
            title={`Copy ${name}`}
            onClick={async () => {
              try { await navigator.clipboard.writeText(name); setCopied(name); setTimeout(() => setCopied(""), 1200); } catch { /* no clipboard */ }
            }}
          >
            <Icon size={22} />
            <span>{copied === name ? "Copied" : name.replace(/^Icon/, "")}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function IconSizes() {
  return (
    <div className={c.row} style={{ gap: 24, alignItems: "flex-end" }}>
      {[14, 16, 18, 20, 24].map((s) => (
        <span key={s} style={{ display: "grid", justifyItems: "center", gap: 8 }}>
          <Icons.IconBell size={s} />
          <span className={c.result}>{s}</span>
        </span>
      ))}
    </div>
  );
}
