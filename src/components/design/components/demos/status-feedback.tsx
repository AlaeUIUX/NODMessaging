"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { IconCheck } from "@/components/chat/Icons";
import { LAND, LandingGlow, MindMark, Poof, RECEIVE } from "@/components/chat/Landing";
import {
  Bone, BookSkeleton, ExploreSkeleton, FolderSkeleton, LoadFailed, OfflineLine, ProgressRing, RetryLine, RowSkeleton,
  SharedSkeleton, Unsent, UploadMark, VideoSkeleton,
} from "@/components/chat/Loading";
import LockScreen, { type LockNote } from "@/components/chat/LockScreen";
import styles from "@/components/chat/chat.module.css";
import c from "../components.module.css";
import s from "./status.module.css";

/*
 * Live examples for the Feedback pages. The components are the app's own;
 * what's around them (a phone screen, a button to play it again) is the docs'.
 */

/** True once on the client: for anything that reads the clock or the phone's locale. */
const noop = () => () => {};
export function useClient() {
  return useSyncExternalStore(noop, () => true, () => false);
}

function Again({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button type="button" className={s.again} onClick={onClick}>{children}</button>;
}

/* ----------------------------------------------------------------- Toast */

type Toast = { id: number; text: string; actions?: { label: string; run: () => void }[]; mind?: boolean; leaving?: boolean };

/**
 * The toast as ChatView draws it: the same classes, the same timings (1.8s,
 * or 4.2s when it has buttons, then a 220ms fade).
 */
function useToast() {
  const [toast, setToast] = useState<Toast | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const flash = (text: string, actions?: Toast["actions"], opts?: { mind?: boolean }) => {
    timers.current.forEach(clearTimeout);
    const id = Date.now();
    setToast({ id, text, actions, mind: opts?.mind });
    const stay = actions ? 4200 : 1800;
    timers.current = [
      setTimeout(() => setToast((t) => (t?.id === id ? { ...t, leaving: true } : t)), stay),
      setTimeout(() => setToast((t) => (t?.id === id ? null : t)), stay + 220),
    ];
  };
  const dismiss = () => {
    setToast((t) => (t ? { ...t, leaving: true } : t));
    timers.current.push(setTimeout(() => setToast(null), 220));
  };
  const node = toast && (
    <div key={toast.id} className={`${styles.toast} ${styles.glassStrong} ${toast.actions ? styles.toastActions : ""} ${toast.leaving ? styles.toastLeaving : ""}`} role="status">
      {toast.mind ? <MindMark /> : <IconCheck />}
      <span className={styles.toastText}>{toast.text}</span>
      {toast.actions?.map((a) => (
        <button key={a.label} type="button" className={styles.toastBtn} onClick={() => { dismiss(); a.run(); }}>{a.label}</button>
      ))}
    </div>
  );
  return { flash, node };
}

function ToastPhone({ hint, children, node }: { hint: string; children: ReactNode; node: ReactNode }) {
  return (
    <div className={`${c.screen} ${s.toastScreen}`}>
      <div className={s.toastFace}>
        <p>{hint}</p>
        {children}
      </div>
      {node}
    </div>
  );
}

export function ToastAll() {
  const { flash, node } = useToast();
  return (
    <ToastPhone hint="Each one is a toast the app shows" node={node}>
      <button type="button" className={styles.pillBtn} onClick={() => flash("Copied")}>Copy a message</button>
      <button type="button" className={styles.pillBtn} onClick={() => flash("Added “Print the badges” to Launch", [{ label: "Open board", run: () => {} }])}>Add a task</button>
      <button type="button" className={styles.pillBtn} onClick={() => flash("Saved to 🧳 Trips", [{ label: "Move", run: () => {} }, { label: "Done", run: () => {} }], { mind: true })}>Save to Mind</button>
    </ToastPhone>
  );
}

export function ToastPlain() {
  const { flash, node } = useToast();
  return (
    <ToastPhone hint="Gone by itself after 1.8 seconds" node={node}>
      <button type="button" className={styles.pillBtn} onClick={() => flash("Unpinned")}>Unpin</button>
    </ToastPhone>
  );
}

export function ToastUndo() {
  const { flash, node } = useToast();
  const [archived, setArchived] = useState(false);
  return (
    <ToastPhone hint={archived ? "Venue crew is archived" : "Venue crew is in the inbox"} node={node}>
      <button
        type="button"
        className={styles.pillBtn}
        onClick={() => {
          const on = !archived;
          setArchived(on);
          flash(on ? "Chat archived" : "Chat unarchived", [{ label: "Undo", run: () => setArchived(!on) }]);
        }}
      >
        {archived ? "Unarchive" : "Archive"} Venue crew
      </button>
    </ToastPhone>
  );
}

export function ToastMind() {
  const { flash, node } = useToast();
  return (
    <ToastPhone hint="Mind's mark leads it, where the message flies to" node={node}>
      <button type="button" className={styles.pillBtn} onClick={() => flash("Saved to 📥 Unassigned", [{ label: "Sort", run: () => {} }, { label: "Done", run: () => {} }], { mind: true })}>Save to Mind</button>
    </ToastPhone>
  );
}

/* -------------------------------------------------------------- Skeleton */

const FOUND = [
  { e: "🎟️", t: "Badges for the launch", d: "Checklist · NOD Team" },
  { e: "📍", t: "Hall B, Messe Wien", d: "Place · Venue crew" },
  { e: "🧾", t: "Catering deposit", d: "Payment · €480" },
  { e: "📅", t: "Doors open 18:30", d: "Event · Friday" },
];

/** A search: rows of bones for a moment, then the results in the same places. */
export function SkeletonSearch() {
  const [run, setRun] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setDone(true), 1400);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className={s.phone}>
      {done ? (
        <div className={s.results}>
          {FOUND.map((f) => <span key={f.t} className={s.result}><i>{f.e}</i><span><b>{f.t}</b><small>{f.d}</small></span></span>)}
        </div>
      ) : <RowSkeleton key={run} />}
      <div className={s.controls}><Again onClick={() => { setDone(false); setRun((n) => n + 1); }}>Search again</Again></div>
    </div>
  );
}

/** One of the app's skeletons, with a button to load it again (it waits 300ms before it shows). */
export function SkeletonOf({ kind }: { kind: "rows" | "folders" | "explore" | "books" | "video" | "shared" | "bones" }) {
  const [run, setRun] = useState(0);
  const body =
    kind === "rows" ? <RowSkeleton key={run} rows={3} />
    : kind === "folders" ? <FolderSkeleton key={run} count={4} />
    : kind === "explore" ? <ExploreSkeleton key={run} />
    : kind === "books" ? <BookSkeleton key={run} />
    : kind === "video" ? <VideoSkeleton key={run} />
    : kind === "shared" ? <SharedSkeleton key={run} />
    : (
      <div key={run} className={s.panel} style={{ display: "grid", gap: 10 }}>
        <Bone w="60%" h={16} />
        <Bone w="85%" h={12} />
        <Bone w={96} h={32} r={999} />
        <div style={{ display: "flex", gap: 8 }}><Bone w={48} h={48} r={12} /><Bone w={48} h={48} r={12} /><Bone w={48} h={48} r={12} /></div>
      </div>
    );
  return (
    <div className={s.phone}>
      {body}
      {kind !== "bones" && <div className={s.controls}><Again onClick={() => setRun((n) => n + 1)}>Load again</Again></div>}
    </div>
  );
}

/* ----------------------------------------------------------- Load failed */

export function LoadFailedDemo() {
  const [state, setState] = useState<"failed" | "loading" | "ready">("failed");
  useEffect(() => {
    if (state !== "loading") return;
    const t = setTimeout(() => setState("ready"), 1100);
    return () => clearTimeout(t);
  }, [state]);
  return (
    <div className={s.phone}>
      {state === "failed" ? <LoadFailed what="your Mind" onRetry={() => setState("loading")} />
        : state === "loading" ? <RowSkeleton rows={3} />
        : (
          <>
            <div className={s.results}>
              {FOUND.slice(0, 3).map((f) => <span key={f.t} className={s.result}><i>{f.e}</i><span><b>{f.t}</b><small>{f.d}</small></span></span>)}
            </div>
            <div className={s.controls}><Again onClick={() => setState("failed")}>Fail again</Again></div>
          </>
        )}
    </div>
  );
}

export function RetryLineDemo() {
  const [state, setState] = useState<"failed" | "loading" | "ready">("failed");
  useEffect(() => {
    if (state !== "loading") return;
    const t = setTimeout(() => setState("ready"), 900);
    return () => clearTimeout(t);
  }, [state]);
  return (
    <div className={s.phone}>
      {state === "failed" ? (
        <RetryLine onRetry={() => setState("loading")}>The book catalogues didn’t answer. Try again, or type it in yourself.</RetryLine>
      ) : state === "loading" ? <BookSkeleton /> : (
        <>
          <span className={s.result}><i>📕</i><span><b>The Design of Everyday Things</b><small>Don Norman · 2013</small></span></span>
          <div className={s.controls}><Again onClick={() => setState("failed")}>Fail again</Again></div>
        </>
      )}
    </div>
  );
}

/* --------------------------------------------------------------- Offline */

export function OfflineHead() {
  const [offline, setOffline] = useState(true);
  return (
    <div className={s.phone}>
      <div className={s.mindHead}>
        <b>Mind</b>
        <span>{offline ? <OfflineLine /> : "6 collections · 128 items"}</span>
      </div>
      <div className={s.controls}>
        <label className={s.check}><input type="checkbox" checked={offline} onChange={(e) => setOffline(e.target.checked)} /> Offline</label>
      </div>
    </div>
  );
}

export function UnsentDemo({ start = "waiting" }: { start?: "waiting" | "failed" }) {
  const [state, setState] = useState<"waiting" | "failed" | "sent">(start);
  useEffect(() => {
    if (state !== "waiting" || start === "waiting") return;
    const t = setTimeout(() => setState("sent"), 1200);
    return () => clearTimeout(t);
  }, [state, start]);
  return (
    <div className={s.phone}>
      <div>
        <div className={s.item}>Ask the caterer about Hall B<small>Note · just now</small></div>
        {state !== "sent" && <Unsent state={state} onRetry={() => setState("waiting")} />}
      </div>
      {state === "sent" && <div className={s.controls}><span className={s.note}>sent</span><Again onClick={() => setState("failed")}>Fail it again</Again></div>}
    </div>
  );
}

/* ---------------------------------------------------------------- Upload */

/** Runs from 0 to 1 over about three seconds; `failAt` stops it there as failed. */
function useUpload(failAt: number | null) {
  const [run, setRun] = useState(0);
  const [value, setValue] = useState<number | null>(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let v = 0;
    const t = setInterval(() => {
      v = Math.min(1, v + 0.03);
      if (failAt !== null && v >= failAt) { setFailed(true); clearInterval(t); return; }
      setValue(v >= 1 ? null : v);
      if (v >= 1) clearInterval(t);
    }, 90);
    return () => clearInterval(t);
  }, [run, failAt]);
  const restart = () => { setFailed(false); setValue(0); setRun((n) => n + 1); };
  return { value, failed, restart, cancel: () => setValue(null) };
}

export function UploadDemo() {
  const [fail, setFail] = useState(false);
  const photo = useUpload(fail ? 0.6 : null);
  const file = useUpload(fail ? 0.45 : null);
  return (
    <div className={s.phone} style={{ width: "min(420px, 100%)" }}>
      <div className={s.tiles}>
        <div className={s.photo}><UploadMark kind="image" value={photo.value} failed={photo.failed} onRetry={photo.restart} onCancel={photo.cancel} /></div>
        <div className={s.file}>
          <span className={s.fileIcon}>PDF</span>
          <span><b>Floor plan.pdf</b><small>2.4 MB</small></span>
          <UploadMark kind="file" value={file.value} failed={file.failed} onRetry={file.restart} />
        </div>
      </div>
      <div className={s.controls}>
        <Again onClick={() => { photo.restart(); file.restart(); }}>Upload again</Again>
        <label className={s.check}><input type="checkbox" checked={fail} onChange={(e) => { setFail(e.target.checked); photo.restart(); file.restart(); }} /> Lose the connection</label>
      </div>
    </div>
  );
}

export function UploadFailed() {
  return (
    <div className={s.tiles}>
      <div className={s.photo}><UploadMark kind="image" value={null} failed onRetry={() => {}} /></div>
    </div>
  );
}

export function ProgressRingDemo() {
  const [v, setV] = useState(0.42);
  return (
    <div className={s.phone} style={{ justifyItems: "center" }}>
      <div className={s.tiles}><ProgressRing value={v} /><ProgressRing value={v} size={64} /></div>
      <input className={s.range} type="range" min={0} max={100} value={Math.round(v * 100)} onChange={(e) => setV(Number(e.target.value) / 100)} aria-label="Progress" />
    </div>
  );
}

/* --------------------------------------------------------------- Landing */

export function LandingDemo() {
  const [run, setRun] = useState(0);
  return (
    <div className={s.phone} style={{ justifyItems: "center" }}>
      <div key={run} className={`${s.folder} ${LAND}`}>
        <span className={s.folderEmoji}>🧳</span>
        <span><b>Vienna trip</b><br /><small>Hotel booking, just saved</small></span>
        <LandingGlow round="card" />
      </div>
      <Again onClick={() => setRun((n) => n + 1)}>Save it again</Again>
    </div>
  );
}

export function ReceiveDemo() {
  const [run, setRun] = useState(0);
  const [n, setN] = useState(12);
  return (
    <div className={s.phone} style={{ justifyItems: "center" }}>
      <div key={run} className={`${s.folder} ${run ? RECEIVE : ""}`}>
        <span className={s.folderEmoji}>🎟️</span>
        <span><b>Launch</b><br /><small>{n} items</small></span>
      </div>
      <Again onClick={() => { setN((x) => x + 1); setRun((x) => x + 1); }}>Move one in</Again>
    </div>
  );
}

export function PoofDemo() {
  const [gone, setGone] = useState(false);
  const [run, setRun] = useState(0);
  return (
    <div className={s.phone} style={{ justifyItems: "center" }}>
      <div className={`${s.tray} ${gone ? s.trayGone : ""}`}>
        <b>Unassigned</b>
        <small>{gone ? "All sorted" : "1 item waiting for a place"}</small>
        {gone && <Poof key={run} />}
      </div>
      <Again onClick={() => { if (gone) { setGone(false); } else { setRun((n) => n + 1); setGone(true); } }}>{gone ? "Bring it back" : "Sort the last one"}</Again>
    </div>
  );
}

export function MindMarkDemo() {
  return <span className={s.markRow}><MindMark /> Saved to Mind</span>;
}

/* ----------------------------------------------------------- Lock screen */

export function LockScreenDemo({ count = 3 }: { count?: number }) {
  const client = useClient();
  const [notes] = useState<LockNote[]>(() => {
    const now = Date.now();
    return [
      { id: 1, title: "Reema wants to edit", body: "🇩🇪 German · Tap to answer", at: now - 60_000 },
      { id: 2, title: "Venue crew", body: "Sara: Chairs go over at 14:00", at: now - 9 * 60_000 },
      { id: 3, title: "NOD Team", body: "Charles voted in Lunch on Friday?", at: now - 42 * 60_000 },
    ].slice(0, count);
  });
  const [opened, setOpened] = useState<string | null>(null);
  return (
    <div className={`${c.screen} ${s.lockScreen}`}>
      {opened !== null ? (
        <div className={s.unlocked}>
          <b>{opened || "nod opens"}</b>
          <small>{opened ? "A tap on a notification opens what it's about" : "Swiped up, or tapped the bar"}</small>
          <Again onClick={() => setOpened(null)}>Lock again</Again>
        </div>
      ) : client ? (
        <LockScreen notes={notes} onOpen={(n) => setOpened(`Opens: ${n.title}`)} onUnlock={() => setOpened("")} />
      ) : null}
    </div>
  );
}
