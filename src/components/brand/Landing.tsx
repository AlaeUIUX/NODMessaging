"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { IconCheck, IconSelector, IconSmartphone } from "@/components/chat/Icons";
import { DashboardScene, ExploreScene, MindScene, SamePageScene } from "./Bento";
import { PHONES, type PhoneModel } from "./devices";
import { NodLockup, NodMark } from "./NodMark";
import l from "./landing.module.css";
import site from "./site.module.css";

/**
 * Two words in one place: the shown one settles in, the other fades out blurred. Both stay in the
 * layout (stacked), so nothing around them moves. With onWidths it also reports each word's width.
 */
function Swap({ on, a, b, onWidths }: { on: boolean; a: string; b: string; onWidths?: (w: [number, number]) => void }) {
  const ra = useRef<HTMLSpanElement>(null);
  const rb = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!onWidths || !ra.current || !rb.current) return;
    const ro = new ResizeObserver(() => onWidths([ra.current?.offsetWidth ?? 0, rb.current?.offsetWidth ?? 0]));
    ro.observe(ra.current);
    ro.observe(rb.current);
    return () => ro.disconnect();
  }, [onWidths]);
  return (
    <span className={l.swap}>
      <span ref={ra} data-on={!on || undefined} aria-hidden={on}>{a}</span>
      <span ref={rb} data-on={on || undefined} aria-hidden={!on}>{b}</span>
    </span>
  );
}

/**
 * The top of the page: one headline with two readings. "group" is a pill; hover it (or tab to it,
 * or tap it on a touch screen) and the page turns from the group's to the person's:
 * "Every group on the same page." becomes "Every person on their own Mind.", and the line under it follows.
 */
export function LandingHero() {
  const [you, setYou] = useState(false);
  const [widths, setWidths] = useState<[number, number] | null>(null);
  const pointer = useRef("mouse");
  return (
    <section className={l.hero}>
      <h1 className={l.title}>
        <span className={l.line}>
          {/* The fixed words sit back (80%); the variables (group / person, the same page / their own Mind) lead. */}
          <span className={l.fixed}>Every</span>{" "}
          <button
            type="button"
            className={l.swapPill}
            aria-pressed={you}
            aria-label={you ? "person (show the group's reading)" : "group (show the person's reading)"}
            onPointerDown={(e) => { pointer.current = e.pointerType; }}
            onPointerEnter={(e) => { if (e.pointerType === "mouse") setYou(true); }}
            onPointerLeave={(e) => { if (e.pointerType === "mouse") setYou(false); }}
            onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setYou(true); }}
            onBlur={() => setYou(false)}
            onClick={() => { if (pointer.current !== "mouse") setYou((v) => !v); }}
          >
            <span className={l.swapFit} style={widths ? { width: widths[you ? 1 : 0] } : undefined}>
              <Swap on={you} a="group" b="person" onWidths={setWidths} />
            </span>
          </button>{" "}
          <span className={l.fixed}>on</span>
        </span>
        <span className={l.line}>
          <Swap on={you} a="the same page." b="their own Mind." />
        </span>
      </h1>
      <p className={l.lede}>
        <Swap on={you} a="A common place for every group to talk, decide, plan and pay." b="A place of your own for what matters to you." />
      </p>
      <div className={l.ctaPill}>
        <a className={site.cta} href="#demo">Try the live prototype</a>
        <Link className={l.ctaQuiet} href="/design">Read the design system</Link>
      </div>
    </section>
  );
}

/** The next signal strength: mostly 3 or 2, a single bar only rarely (so it never looks offline), and always a change. */
function nextLevel(cur: number, r: number) {
  const n = r < 0.05 ? 1 : r < 0.52 ? 2 : 3;
  return n === cur ? (cur === 3 ? 2 : 3) : n;
}

/** Three bars like a phone's signal, lit in white (ink), wandering between strengths at random moments. */
function Signal() {
  const [level, setLevel] = useState(3);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const r = Math.random();
      setLevel((cur) => nextLevel(cur, r));
      timer = setTimeout(tick, 1100 + Math.random() * 2200);
    };
    timer = setTimeout(tick, 1400);
    return () => clearTimeout(timer);
  }, []);
  return (
    <span className={l.signal} data-level={level} aria-hidden="true">
      <i /><i /><i />
    </span>
  );
}

/** "Tap anything" goes once you have: the first press inside the phone, remembered in this browser. */
const TAPPED_KEY = "nod.tapped";
const TAPPED_EVENT = "nod:tapped";
const subscribeTapped = (cb: () => void) => {
  window.addEventListener(TAPPED_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(TAPPED_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};
const readTapped = () => {
  try {
    return localStorage.getItem(TAPPED_KEY) === "1";
  } catch {
    return false;
  }
};

function useTapped() {
  const tapped = useSyncExternalStore(subscribeTapped, readTapped, () => false);
  useEffect(() => {
    if (tapped) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest("[data-device]")) return;
      try {
        localStorage.setItem(TAPPED_KEY, "1");
      } catch {
        /* private mode: gone for this visit only */
      }
      window.dispatchEvent(new Event(TAPPED_EVENT));
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [tapped]);
  return tapped;
}

/** The phone the prototype sits in: the pill names it and its size; open it to pick another, SE to 18 Pro. */
/** The phone pill and its list. `className` restyles the pill (the design docs use their own pill). */
export function PhonePicker({ phone, onPhone, className }: { phone: PhoneModel; onPhone: (id: string) => void; className?: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const listId = useId();

  // Close on a press outside, or Escape (focus back on the pill).
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    // Start on the phone that's in use.
    list.current?.querySelector<HTMLElement>("[aria-selected='true']")?.focus({ preventScroll: true });
    list.current?.querySelector<HTMLElement>("[aria-selected='true']")?.scrollIntoView({ block: "nearest" });
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const choose = (id: string) => {
    onPhone(id);
    setOpen(false);
    button.current?.focus();
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape" || e.key === "Tab") {
      if (e.key === "Escape") e.preventDefault();
      setOpen(false);
      button.current?.focus();
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const items = [...(list.current?.querySelectorAll<HTMLElement>("[role='option']") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : e.key === "ArrowDown" ? Math.min(items.length - 1, i + 1) : Math.max(0, i - 1);
    items[next]?.focus({ preventScroll: true });
    items[next]?.scrollIntoView({ block: "nearest" });
  };

  const years = [...new Set(PHONES.map((p) => p.year))].sort((a, b) => b - a);
  return (
    <div ref={root} className={l.picker}>
      <button
        ref={button}
        type="button"
        className={`${className ?? l.stagePill} ${l.pickerButton}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`Phone: ${phone.name}, ${phone.w} by ${phone.h}. Change`}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => { if (e.key === "ArrowDown" && !open) { e.preventDefault(); setOpen(true); } }}
      >
        <IconSmartphone size={15} />
        {phone.name}
        <span>{phone.w} × {phone.h}</span>
        <i className={l.pickerChevron}><IconSelector size={14} /></i>
      </button>
      {open && (
        <div ref={list} id={listId} className={l.pickerList} role="listbox" aria-label="Phone" onKeyDown={onKey}>
          {years.map((y) => (
            <div key={y} role="group" aria-label={String(y)}>
              <span className={l.pickerYear}>{y}</span>
              {PHONES.filter((p) => p.year === y).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="option"
                  aria-selected={p.id === phone.id}
                  tabIndex={-1}
                  className={l.pickerItem}
                  onClick={() => choose(p.id)}
                >
                  <b>{p.name}</b>
                  <span>{p.w} × {p.h}</span>
                  <i aria-hidden="true">{p.id === phone.id && <IconCheck size={15} />}</i>
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Around the live phone: the two pills, guide lines that keep clear of it, and a note on each of nod's pages. */
export function StageNotes({ phone, onPhone }: { phone: PhoneModel; onPhone: (id: string) => void }) {
  const tapped = useTapped();
  return (
    <>
      <div className={l.stageHead}>
        <span className={l.stagePill}>
          <Signal />Live prototype
          <span className={l.hint} data-gone={tapped || undefined} aria-hidden={tapped}>Tap anything</span>
        </span>
        <PhonePicker phone={phone} onPhone={onPhone} />
      </div>
      <div className={l.guides} aria-hidden="true"><i /><i /><i /><i /></div>
      {NOTES.map((n) => (
        <div key={n.title} data-float className={`${l.stageNote} ${l[n.at]}`}>
          <b>{n.title}</b>
          <span>{n.body}</span>
          <i className={l.leader} aria-hidden="true"><s /></i>
        </div>
      ))}
    </>
  );
}

const NOTES = [
  { at: "nLeftTop", title: "A group for every project", body: "Channels, roles, and boards, plans and polls in the thread." },
  { at: "nLeftBottom", title: "Collect from everyone", body: "Payments, requests and bill splits, without leaving the chat." },
  { at: "nRightTop", title: "Keep what matters", body: "Save anything from any chat, arranged your way." },
  { at: "nRightBottom", title: "Your dashboard", body: "Everything you're part of, in the widgets you choose." },
] as const;

const PAGES = [
  {
    tag: "The same page",
    title: "Groups and operations",
    body: "Everything the group shares lands here, and everyone sees it at once: the chat, the board, the plan, the money.",
    art: "same",
  },
  {
    tag: "Your page",
    title: "Mind",
    body: "What you collect from every chat, arranged exactly your way: lists, grids or shelves. Private until you share it.",
    art: "mind",
  },
  {
    tag: "Everyone's pages",
    title: "Explore",
    body: "An endless wall of what other people collect, to look through and take ideas from.",
    art: "explore",
  },
  {
    tag: "Every page at once",
    title: "Dashboard",
    body: "Where everything you're part of stands, in the widgets you choose.",
    art: "dash",
  },
] as const;

const SCENES = { same: SamePageScene, mind: MindScene, explore: ExploreScene, dash: DashboardScene } as const;

/**
 * One of the four pages: the app's own piece for it, which plays its story while you hover the card
 * (or focus it, or tap it on a touch screen).
 */
function PageCard({ page }: { page: (typeof PAGES)[number] }) {
  const [on, setOn] = useState(false);
  const pointer = useRef("mouse");
  const Scene = SCENES[page.art];
  return (
    <div
      className={`${l.ring} ${l.pageCard}`}
      tabIndex={0}
      aria-label={`${page.title}: ${page.body}`}
      data-on={on || undefined}
      onPointerDown={(e) => { pointer.current = e.pointerType; }}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setOn(true); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") setOn(false); }}
      onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setOn(true); }}
      onBlur={() => setOn(false)}
      onClick={() => { if (pointer.current !== "mouse") setOn((v) => !v); }}
    >
      <div className={l.card}>
        <div className={l.cardArt}>
          <Scene active={on} />
        </div>
        <div className={l.cardBody}>
          <span className={l.tag}>{page.tag}</span>
          <b>{page.title}</b>
          <p>{page.body}</p>
        </div>
      </div>
    </div>
  );
}

/** Below the phone: what nod is, its four pages, and the system it's built on. */
export function LandingMore() {
  return (
    <div className={l.more}>
      <section className={l.col}>
        <h2 className={l.h2}>One app to run it together</h2>
        <p>Every job done with other people has a group chat: a project, an event, a crew, a small business. The chat can&apos;t hold the work, though. The list lives in a spreadsheet, the budget in someone&apos;s notes, the payment in another app.</p>
        <p>nod gives the group a common place and each person a place of their own. Boards, plans, checklists, polls, payments and files live in the chat as things you act on, and the same pieces run a car wash, an event, a design project or a training plan.</p>
      </section>

      <section className={l.wide}>
        <h2 className={`${l.h2} ${l.colHead}`}>Four pages</h2>
        <div className={l.cards}>
          {PAGES.map((p) => <PageCard key={p.title} page={p} />)}
        </div>
      </section>

      <section className={l.col}>
        <h2 className={l.h2}>Built on one system</h2>
        <p>How nod looks, speaks and moves, written down with live demos: the brand, the app&apos;s colours and type, its corners, depth and motion. The page you&apos;re on uses the same tokens as the phone.</p>
        <Link href="/design" className={`${l.ring} ${l.systemLink}`}>
          <span className={l.card}>
            <span className={l.system}>
              <span className={l.systemArt}>
                <NodMark height={34} />
                <span className={`${site.chip} ${site.chipCode}`}><i style={{ background: "var(--bg)" }} />--bg</span>
                <span className={`${site.chip} ${site.chipCode}`}><i style={{ background: "var(--ink)" }} />--ink</span>
                <span className={`${site.chip} ${site.chipCode}`}><i style={{ background: "var(--accent)" }} />--accent</span>
                <span className={`${site.chip} ${site.chipCode}`}>--r-lg · 20px</span>
                <span className={`${site.chip} ${site.chipCode}`}>--ease-out</span>
              </span>
              <span className={l.systemText}>
                <b>nod design system</b>
                <span>Foundation, voice, logo, colour, type, shape, depth and motion.</span>
              </span>
              <span className={l.arrow} aria-hidden="true">→</span>
            </span>
          </span>
        </Link>
        <p className={l.small}>What changed each week, with recordings, is in the <Link href="/changelog">changelog</Link>.</p>
      </section>

      <footer className={l.footer}>
        <NodLockup height={22} />
        <span className={l.footNote}>Interactive prototype</span>
        <span className={l.footNote}>Follows your device, light or dark</span>
      </footer>
    </div>
  );
}
