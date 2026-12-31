"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useSay } from "@/lib/chat/words";
import type { Chat, Message, User } from "@/lib/chat/types";
import { animateSpring, project, SPRINGS, VelocityTracker } from "@/lib/chat/motion";
import { IconBack, IconBell, IconCamera, IconChevronDown, IconImage, IconLocation, IconMic, IconUserGroup } from "./Icons";
import styles from "./chat.module.css";

/* ---------------------------------------------------------------------------
   Screen-level UI host: cards live deep inside the scrolling thread, but their
   sheets and alerts must cover the whole phone screen.
--------------------------------------------------------------------------- */

export interface ChatUi {
  chat: Chat;
  members: User[];
  openSheet: (node: ReactNode) => void;
  closeSheet: () => void;
  /** A short note at the bottom of the screen; `actions` (Undo) keep it up a little longer. */
  toast: (text: string, actions?: { label: string; run: () => void }[]) => void;
  /** Resolves true when the permission is (or becomes) granted. */
  ask: (kind: PermissionKind) => Promise<boolean>;
  /** Opens a photo full screen, or a collection's grid ("all"). */
  openMedia: (message: Message, index: number | "all") => void;
  /** Opens a board full screen: the one given, else the last one viewed here, else offers to start one. */
  openBoard: (messageId?: string) => void;
  /** Adds a task to this chat's board, starting the board if there isn't one yet. */
  addTask: (fields: { title: string; assignee: string | null; due: number | null; fromMessageId?: string }) => void;
  /** Scrolls the thread to a message and flashes it. */
  jumpTo: (messageId: string) => void;
  /** Operations only: opens a zone's page. */
  openZone?: (zoneId: string) => void;
  /** Operations only: opens the Radio full screen. */
  openRadio?: () => void;
  /** Operations only: opens the Operation page. */
  openOperation?: () => void;
  /** Moves the chat to another of the group's channels (a zone's, #broadcasts). */
  switchChannel?: (channelId: string) => void;
}

/** Window event asking the open chat to scroll to one of its messages: `{ chatId, messageId }`. */
export const JUMP_EVENT = "nod:jump-to-message";

const Ctx = createContext<ChatUi | null>(null);
export const ChatUiProvider = Ctx.Provider;
export function useChatUi() {
  const ui = useContext(Ctx);
  if (!ui) throw new Error("useChatUi must be used inside ChatView");
  return ui;
}
/** The same, or null outside a chat (for parts that also render elsewhere). */
export function useOptionalChatUi() {
  return useContext(Ctx);
}

/* ---------------------------------------------------------------------------
   Dialog focus: Tab stays inside the top-most dialog, Escape closes only that
   one, and focus goes back to where it was when the dialog closes.
--------------------------------------------------------------------------- */

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';
const dialogs: HTMLElement[] = [];
const isTop = (el: HTMLElement) => dialogs[dialogs.length - 1] === el;

/** Registers a dialog; `onEscape` runs only while it is the top-most one. */
export function useDialog(ref: React.RefObject<HTMLElement | null>, onEscape?: () => void) {
  const escape = useRef(onEscape);
  useEffect(() => { escape.current = onEscape; }, [onEscape]);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const before = document.activeElement as HTMLElement | null;
    dialogs.push(root);
    const onKey = (e: KeyboardEvent) => {
      if (!isTop(root)) return;
      // A field that handled Escape itself (a tag input, a mention list) keeps the dialog open.
      if (e.key === "Escape" && !e.defaultPrevented) { escape.current?.(); return; }
      if (e.key !== "Tab") return;
      const items = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.getClientRects().length > 0);
      if (!items.length) { e.preventDefault(); root.focus({ preventScroll: true }); return; }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !root.contains(active))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (active === last || !root.contains(active))) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      dialogs.splice(dialogs.indexOf(root), 1);
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, [ref]);
}

/* ---------------------------------------------------------------------------
   Permissions — remembered per browser, like the OS would.
--------------------------------------------------------------------------- */

export type PermissionKind = "notifications" | "location" | "camera" | "photos" | "contacts" | "microphone";
export type PermissionState = "prompt" | "granted" | "denied";

const KEY = (k: PermissionKind) => `nod.perm.${k}`;

export function getPermission(kind: PermissionKind): PermissionState {
  try {
    const v = localStorage.getItem(KEY(kind));
    return v === "granted" || v === "denied" ? v : "prompt";
  } catch {
    return "prompt";
  }
}
export function setPermission(kind: PermissionKind, state: PermissionState) {
  try {
    if (state === "prompt") localStorage.removeItem(KEY(kind));
    else localStorage.setItem(KEY(kind), state);
  } catch { /* private mode */ }
}

const COPY: Record<PermissionKind, { title: string; body: string; allow: string[]; icon: ReactNode }> = {
  notifications: {
    title: "“nod” Would Like to Send You Notifications",
    body: "Reminders, mentions and replies arrive even when nod is closed. Change this any time in Settings.",
    allow: ["Allow"],
    icon: <IconBell size={26} />,
  },
  location: {
    title: "Allow “nod” to use your location?",
    body: "Your location is shared only when you send it. Live sharing ends on its own.",
    allow: ["Allow Once", "Allow While Using App"],
    icon: <IconLocation size={26} />,
  },
  camera: {
    title: "“nod” Would Like to Access the Camera",
    body: "Take photos and send them into a chat.",
    allow: ["OK"],
    icon: <IconCamera size={26} />,
  },
  contacts: {
    title: "“nod” Would Like to Access Your Contacts",
    body: "nod checks which of your contacts are on nod, so you can message them. Numbers stay private, and no one is told.",
    allow: ["OK"],
    icon: <IconUserGroup size={26} />,
  },
  photos: {
    title: "“nod” Would Like to Access Your Photos",
    body: "Pick photos to send. nod uploads only what you send.",
    allow: ["Allow Full Access", "Select Photos…"],
    icon: <IconImage size={26} />,
  },
  microphone: {
    title: "“nod” Would Like to Access the Microphone",
    body: "Record voice messages, dictate, and talk on the radio. nod listens only while you’re recording.",
    allow: ["OK"],
    icon: <IconMic size={26} />,
  },
};

/** An iOS-style alert before something hard to take back: what happens, the action in red, and Cancel. */
export function ConfirmAlert({ title, body, confirm, dismiss = "Cancel", danger = true, onConfirm, onClose }: {
  title: string;
  body: string;
  /** The action, saying what it does ("Delete 12 items"). */
  confirm: string;
  /** The way out, when "Cancel" would read like the action itself ("Cancel event" · "Keep it"). */
  dismiss?: string;
  /** Red, for something that removes; off for a yes that only needs a second look (Allow). */
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const [closing, setClosing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const say = useSay();
  const answered = useRef(false);
  const done = (ok: boolean) => {
    if (answered.current) return;
    answered.current = true;
    setClosing(true);
    setTimeout(() => { onClose(); if (ok) onConfirm(); }, 180);
  };
  useDialog(ref, () => done(false));
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true });
  }, []);
  return (
    <div ref={ref} className={`${styles.alertScrim} ${closing ? styles.alertClosing : ""}`} role="alertdialog" aria-modal="true" aria-label={title}>
      <div className={`${styles.alert} ${styles.glassStrong}`}>
        <h4>{say(title)}</h4>
        <p>{say(body)}</p>
        <div className={styles.alertActions}>
          <button className={danger ? styles.alertDanger : undefined} onClick={() => done(true)}>{say(confirm)}</button>
          <button data-autofocus onClick={() => done(false)}>{say(dismiss)}</button>
        </div>
      </div>
    </div>
  );
}

/** The same kind of alert with more than one way to go ahead ("Delete for everyone", "Delete for me"). */
export function ChoiceAlert({ title, body, choices, onClose }: {
  title: string;
  body?: string;
  choices: { label: string; danger?: boolean; run: () => void }[];
  onClose: () => void;
}) {
  const [closing, setClosing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const say = useSay();
  const answered = useRef(false);
  const done = (run?: () => void) => {
    if (answered.current) return;
    answered.current = true;
    setClosing(true);
    setTimeout(() => { onClose(); run?.(); }, 180);
  };
  useDialog(ref, () => done());
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true });
  }, []);
  return (
    <div ref={ref} className={`${styles.alertScrim} ${closing ? styles.alertClosing : ""}`} role="alertdialog" aria-modal="true" aria-label={title}>
      <div className={`${styles.alert} ${styles.glassStrong}`}>
        <h4>{say(title)}</h4>
        {body && <p>{say(body)}</p>}
        <div className={styles.alertActions}>
          {choices.map((c) => <button key={c.label} className={c.danger ? styles.alertDanger : undefined} onClick={() => done(c.run)}>{say(c.label)}</button>)}
          <button className={styles.alertDeny} data-autofocus onClick={() => done()}>{say("Cancel")}</button>
        </div>
      </div>
    </div>
  );
}

/** An iOS-style system alert, rendered inside the phone. */
export function PermissionAlert({ kind, onResolve }: { kind: PermissionKind; onResolve: (granted: boolean) => void }) {
  const c = COPY[kind];
  const [closing, setClosing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const answered = useRef(false);
  const done = (granted: boolean) => {
    if (answered.current) return;
    answered.current = true;
    setClosing(true);
    setTimeout(() => onResolve(granted), 180);
  };
  useDialog(ref, () => done(false));
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
  }, []);
  return (
    <div ref={ref} className={`${styles.alertScrim} ${closing ? styles.alertClosing : ""}`} role="alertdialog" aria-modal="true" aria-label={c.title}>
      <div className={`${styles.alert} ${styles.glassStrong}`}>
        <div className={styles.alertIcon} aria-hidden="true">{c.icon}</div>
        <h4>{c.title}</h4>
        <p>{c.body}</p>
        <div className={styles.alertActions}>
          {c.allow.map((label) => (
            <button key={label} onClick={() => done(true)}>{label}</button>
          ))}
          <button className={styles.alertDeny} onClick={() => done(false)}>Don’t Allow</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Bottom sheet with an iOS header: Cancel · Title · Action
--------------------------------------------------------------------------- */

export function Sheet({
  title, onClose, onClosing, onBack, onStepBack, solid, action, children, footer,
}: {
  title: string;
  /** A plain white sheet instead of glass: forms you fill in, where the fields and switches must read clearly. */
  solid?: boolean;
  /** A step inside this same sheet: the top-left reads Back and goes to the step before, without closing. */
  onStepBack?: () => void;
  onClose: () => void;
  /** Runs the moment the sheet starts closing (Cancel, scrim, Escape), before the exit animation. */
  onClosing?: () => void;
  /** A step inside a flow: the top-left reads Back (not Cancel), closes this sheet and runs this to reopen the one before. */
  onBack?: () => void;
  /**
   * The top-right action closes the sheet, then runs; `keepOpen` runs it in
   * place (a step that moves on). `first` runs in place before it (an upload
   * that has to finish): the sheet only closes and runs it once that says yes.
   */
  action?: { label: string; disabled?: boolean; onClick: () => void; href?: string; keepOpen?: boolean; first?: () => Promise<boolean> };
  /** A function child receives `close(after)`, which animates out, then runs `after`. */
  children: ReactNode | ((close: (after?: () => void) => void) => ReactNode);
  footer?: ReactNode;
}) {
  const [closing, setClosing] = useState(false);
  const say = useSay();
  const closingRef = useRef(false);
  const sheetRef = useRef<HTMLElement>(null);
  // Focus the sheet's first field without scrolling anything behind it (a
  // plain autoFocus scrolls the whole page to bring the field into view), or
  // the sheet itself, so focus never stays behind the scrim. Keyed on the
  // title: a sheet that changes step (New group) focuses the new step's field.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const sheet = sheetRef.current;
      const target = sheet?.querySelector<HTMLElement>("[data-autofocus]") ?? sheet;
      target?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [title]);
  // Once, however fast the taps: a double-tap on Send must not send twice.
  const close = (after?: () => void) => {
    if (closingRef.current) return;
    closingRef.current = true;
    onClosing?.();
    setClosing(true);
    // Unmount first, then run the follow-up, so a follow-up that opens the
    // next sheet isn't immediately cleared by this one's onClose.
    setTimeout(() => { onClose(); after?.(); }, 220);
  };
  useDialog(sheetRef, () => close());

  /*
   * Pull it down to dismiss, the way iOS sheets go: by the grabber or the
   * header, or (with a mouse) anywhere once its content is scrolled to the
   * top. It follows the finger, resists being pulled up, and on release
   * either springs back or carries on down from the flick's own speed.
   */
  const scrimRef = useRef<HTMLDivElement>(null);
  const pull = useRef<{ y0: number; x0: number; dy: number; active: boolean; head: boolean; mouse: boolean; track: VelocityTracker } | null>(null);
  const spring = useRef<(() => { x: number; v: number }) | null>(null);
  const pulled = useRef(0);
  const paintPull = (dy: number) => {
    pulled.current = dy;
    const el = sheetRef.current;
    if (!el) return;
    el.style.transform = Math.abs(dy) < .01 ? "" : `translate3d(0,${dy}px,0)`;
    if (scrimRef.current) scrimRef.current.style.opacity = String(1 - Math.min(1, Math.max(0, dy) / Math.max(1, el.offsetHeight)));
  };
  useEffect(() => () => { spring.current?.(); }, []);
  const dismissFrom = (velocity: number) => {
    if (closingRef.current) return;
    closingRef.current = true;
    onClosing?.();
    if (scrimRef.current) scrimRef.current.style.pointerEvents = "none";
    const h = (sheetRef.current?.offsetHeight ?? 600) + 24;
    spring.current = animateSpring({ from: pulled.current, to: h, velocity: Math.max(velocity, 900), spring: SPRINGS.exit, onFrame: paintPull, onDone: onClose });
  };
  const swallowClick = () => {
    const swallow = (e: MouseEvent) => { e.preventDefault(); e.stopPropagation(); window.removeEventListener("click", swallow, true); };
    window.addEventListener("click", swallow, true);
    setTimeout(() => window.removeEventListener("click", swallow, true), 0);
  };
  const onPullDown = (e: React.PointerEvent<HTMLElement>) => {
    if (closingRef.current || e.button > 0) return;
    const t = e.target as HTMLElement;
    if (t.closest("input, textarea, select, [contenteditable='true'], [data-no-pull]")) return;
    const track = new VelocityTracker();
    track.reset(e.timeStamp, e.clientY);
    pull.current = { y0: e.clientY, x0: e.clientX, dy: 0, active: false, head: !!t.closest("[data-sheet-handle]"), mouse: e.pointerType === "mouse", track };
  };
  const onPullMove = (e: React.PointerEvent<HTMLElement>) => {
    const d = pull.current;
    const el = sheetRef.current;
    if (!d || !el) return;
    const dy = e.clientY - d.y0;
    if (!d.active) {
      if (Math.abs(dy) < 6) return;
      const body = el.querySelector<HTMLElement>(`.${styles.bsheetBody}`);
      // Sideways, upwards in the content, or content that can still scroll up: not a pull.
      const fromBody = !d.head;
      if (Math.abs(e.clientX - d.x0) > Math.abs(dy) || (fromBody && (dy < 0 || !d.mouse || (body?.scrollTop ?? 0) > 0))) {
        pull.current = null;
        return;
      }
      d.active = true;
      // Caught mid-spring (or mid-entrance): it stops where it is and follows from there.
      const caught = spring.current?.();
      spring.current = null;
      el.style.animation = "none";
      d.y0 = e.clientY - (caught?.x ?? pulled.current);
      try { el.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    }
    d.track.add(e.timeStamp, e.clientY);
    const raw = e.clientY - d.y0;
    // Down follows the finger; up gives a little and resists.
    paintPull(raw > 0 ? raw : raw * .15);
    d.dy = raw;
  };
  const onPullUp = () => {
    const d = pull.current;
    pull.current = null;
    if (!d?.active) return;
    swallowClick();
    const v = d.track.velocity();
    const h = sheetRef.current?.offsetHeight ?? 600;
    if (project(pulled.current, v) > h * .4 || v > 1100) dismissFrom(v);
    else spring.current = animateSpring({ from: pulled.current, to: 0, velocity: v, onFrame: paintPull });
  };

  return (
    <>
      <div ref={scrimRef} className={`${styles.bsheetScrim} ${closing ? styles.bsheetClosing : ""}`} onClick={() => close()} />
      <section
        ref={sheetRef}
        className={`${styles.bsheet} ${solid ? styles.bsheetSolid : styles.glassStrong} ${closing ? styles.bsheetClosing : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onPointerDown={onPullDown}
        onPointerMove={onPullMove}
        onPointerUp={onPullUp}
        onPointerCancel={onPullUp}
      >
        <div className={styles.sheetHandle} data-sheet-handle><div className={styles.grabber} /></div>
        <header className={styles.bsheetHead} data-sheet-handle data-tight="">
          {onStepBack
            ? <button className={styles.bsheetBack} onClick={onStepBack}><IconBack size={18} />Back</button>
            : onBack
              ? <button className={styles.bsheetBack} onClick={() => close(onBack)}><IconBack size={18} />Back</button>
              : <button onClick={() => close()}>{say("Cancel")}</button>}
          <h3>{say(title)}</h3>
          {action?.href && !action.disabled ? (
            <a className={styles.bsheetAction} href={action.href} target="_blank" rel="noopener noreferrer" onClick={() => close(action.onClick)}>
              {say(action.label)}
            </a>
          ) : action ? (
            <button
              className={styles.bsheetAction}
              disabled={action.disabled}
              onClick={() => {
                if (action.keepOpen) action.onClick();
                else if (action.first) void action.first().then((ok) => { if (ok) close(action.onClick); });
                else close(action.onClick);
              }}
            >
              {say(action.label)}
            </button>
          ) : <span />}
        </header>
        {/* `close` reads its ref only when called from an event handler, never while rendering. */}
        {/* eslint-disable-next-line react-hooks/refs */}
        <div className={styles.bsheetBody}>{typeof children === "function" ? children(close) : children}</div>
        {footer}
      </section>
    </>
  );
}

/**
 * The choices most people never touch, folded under one row. Closed, the row says what's set
 * ("One answer · Names shown · Closes in 24 hours"), so nothing is hidden by surprise; a tap
 * opens them in place.
 */
export function MoreOptions({ summary, children, label = "More options" }: { summary: string; children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`${styles.moreOptions} ${open ? styles.moreOptionsOpen : ""}`}>
      <button type="button" className={styles.moreOptionsRow} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span><b>{label}</b>{!open && <small>{summary}</small>}</span>
        <IconChevronDown size={18} />
      </button>
      <div className={styles.moreOptionsBody} inert={!open}>
        <div>{children}</div>
      </div>
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button className={styles.toggle} role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}>
      <span />
    </button>
  );
}

/** Enter or Space on something that acts as a button but holds other controls: true when it was pressed itself. */
export function pressed(e: React.KeyboardEvent) {
  if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return false;
  e.preventDefault();
  return true;
}

export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
  /** What is being chosen, for a screen reader. */
  label?: string;
}) {
  const i = Math.max(0, options.findIndex((o) => o.id === value));
  return (
    <div role="group" aria-label={label} className={styles.segmented} style={{ ["--n" as string]: options.length }}>
      <span className={styles.segmentedLens} style={{ transform: `translateX(calc(${i * 100}% * var(--flow, 1)))` }} />
      {options.map((o) => (
        <button key={o.id} aria-pressed={o.id === value} className={o.id === value ? styles.segOn : undefined} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** A clock that re-renders on an interval, for countdowns. */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function relative(ms: number) {
  const s = Math.round(Math.abs(ms) / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h}h`;
  return `${Math.round(h / 24)}d`;
}

export const uid = () => Math.random().toString(36).slice(2, 9);

/**
 * A screen stacked on the chat (contact page, board) gets its own history
 * entry, so the phone's Back closes it rather than the chat underneath.
 */
export function useBackLayer(key: string, open: boolean, onBack: () => void) {
  const back = useRef(onBack);
  useEffect(() => { back.current = onBack; }, [onBack]);
  useEffect(() => {
    if (!open) return;
    // These entries are screens inside the phone, not pages: Back must not scroll the
    // page around the phone to wherever it was when the screen opened.
    window.history.scrollRestoration = "manual";
    window.history.pushState({ ...window.history.state, [key]: true }, "");
    const onPop = () => { if (!window.history.state?.[key]) back.current(); };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      // Closed from the page itself: drop the entry so Back doesn't land on it.
      if (window.history.state?.[key]) window.history.back();
    };
  }, [key, open]);
}

/** For motion driven from script (Web Animations, smooth scrolling), which the CSS reduced-motion rule can't reach. */
export const reducedMotion = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
export const smooth = (): ScrollBehavior => (reducedMotion() ? "auto" : "smooth");
