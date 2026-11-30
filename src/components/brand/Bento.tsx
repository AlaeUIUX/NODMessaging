"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Avatar from "@/components/chat/Avatar";
import { IconCheck, IconChecklist, IconChevron, IconPlus, IconTask, IconWallet } from "@/components/chat/Icons";
import { LandingGlow, RECEIVE } from "@/components/chat/Landing";
import styles from "@/components/chat/chat.module.css";
import act from "@/components/chat/activity.module.css";
import x from "@/components/chat/explore.module.css";
import g from "@/components/chat/widgets.module.css";
import { Emoji } from "@/lib/chat/emoji";
import b from "./bento.module.css";

/**
 * The four pages under the live phone, each shown with the app's own pieces (the same
 * markup and classes the app renders, a little smaller), and each telling its story when
 * you hover it: people ticking a checklist together, items landing in Mind, the Explore
 * wall moving and an item saved, a widget joining the dashboard.
 */

/** Steps through a scene while it's active: phase n starts at times[n - 1] ms. Back to 0 when it isn't. */
function usePhase(active: boolean, times: readonly number[]) {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!active) {
      const t = setTimeout(() => setPhase(0), 0);
      return () => clearTimeout(t);
    }
    // With reduced motion, go straight to how the scene ends.
    const timers = reduce ? [setTimeout(() => setPhase(times.length), 0)] : times.map((ms, i) => setTimeout(() => setPhase(i + 1), ms));
    return () => timers.forEach(clearTimeout);
  }, [active, times]);
  return phase;
}

const vars = (v: Record<string, string | number>) => v as CSSProperties;

/* --------------------------------------------------------------------------
   The same page: a checklist, ticked by different people at once
   -------------------------------------------------------------------------- */

const PEOPLE = {
  salman: { name: "Salman", tone: "plum", hex: "#86507A" },
  reema: { name: "Reema", tone: "clay", hex: "#C4573F" },
  charles: { name: "Charles", tone: "denim", hex: "#3E67A6" },
} as const;
type Who = keyof typeof PEOPLE;

const LINES: { id: string; label: string; by: Who; from: [number, number] }[] = [
  { id: "a", label: "Book the van", by: "salman", from: [0, 0] },
  { id: "b", label: "Pack the kitchen", by: "reema", from: [190, 70] },
  { id: "c", label: "Label boxes by room", by: "charles", from: [230, -90] },
];
// Reema's pointer comes in, she ticks; Charles's comes in, he ticks.
const CHECK_TIMES = [150, 900, 1000, 1750] as const;

function Cursor({ who, on, press, from }: { who: Who; on: boolean; press: boolean; from: [number, number] }) {
  const p = PEOPLE[who];
  return (
    <i
      className={b.cursor}
      data-on={on || undefined}
      data-press={press || undefined}
      style={vars({ "--who": p.hex, "--fx": `${from[0]}px`, "--fy": `${from[1]}px` })}
      aria-hidden="true"
    >
      <svg width="16" height="18" viewBox="0 0 16 18"><path d="M1.5 1.5 14 8.6 8.2 9.9 5.6 16Z" fill="currentColor" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" /></svg>
      <b>{p.name}</b>
    </i>
  );
}

export function SamePageScene({ active }: { active: boolean }) {
  const phase = usePhase(active, CHECK_TIMES);
  const done = (id: string) => id === "a" || (id === "b" && phase >= 2) || (id === "c" && phase >= 4);
  const count = LINES.filter((l) => done(l.id)).length;
  return (
    <div className={b.scene} style={{ zoom: 0.92 }}>
      <div className={styles.card} style={{ width: 300 }}>
        <p className={styles.cardKicker}>
          <span><IconChecklist size={14} /> Checklist</span>
          <span>{count} of {LINES.length}</span>
        </p>
        <h4 className={styles.cardTitle}>Move prep</h4>
        <div className={styles.progress}><span style={{ width: `${(count / LINES.length) * 100}%` }} /></div>
        <ul className={styles.checkList}>
          {LINES.map((l) => {
            const p = PEOPLE[l.by];
            const isDone = done(l.id);
            return (
              <li key={l.id} className={styles.checkRow} style={{ position: "relative" }}>
                <div className={`${styles.checkItem} ${isDone ? styles.checkDone : ""}`}>
                  <span className={styles.checkBox}>{isDone && <IconCheck size={12} />}</span>
                  <span className={styles.checkText}>
                    <span className={styles.checkLabel}>{l.label}</span>
                    {isDone && (
                      <span className={styles.checkBy}>
                        <Avatar glyph={p.name[0]} tone={p.tone} size={20} shape="circle" />
                        Done by {p.name}
                      </span>
                    )}
                  </span>
                </div>
                {l.id === "b" && <Cursor who="reema" from={l.from} on={phase >= 1} press={phase === 2} />}
                {l.id === "c" && <Cursor who="charles" from={l.from} on={phase >= 3} press={phase === 4} />}
              </li>
            );
          })}
        </ul>
        <div className={styles.cardFoot}><span>Everyone can edit</span></div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
   Your page: Mind's collections, things landing in them
   -------------------------------------------------------------------------- */

const COLLECTIONS = [
  { id: "german", name: "German", emoji: "🇩🇪", tone: "#C99432", items: 12 },
  { id: "work", name: "Work", emoji: "💼", tone: "#3E67A6", items: 31 },
  { id: "trip", name: "Trip ideas", emoji: "✈️", tone: "#5B8A6B", items: 8 },
];
// A photo shows up, flies into Trip ideas and lands; then a word card does the same into German.
const MIND_TIMES = [150, 700, 1300, 1500, 2050, 2650] as const;

export function MindScene({ active }: { active: boolean }) {
  const phase = usePhase(active, MIND_TIMES);
  const root = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLDivElement>(null);
  const rows = useRef<Record<string, HTMLDivElement | null>>({});

  // Where each flying item lands: the icon of its collection's row, measured in the scene's own (zoomed) space.
  useLayoutEffect(() => {
    const place = (el: HTMLElement | null, id: string) => {
      const row = rows.current[id];
      const box = root.current;
      if (!el || !row || !box) return;
      const zoom = parseFloat(getComputedStyle(box).zoom || "1") || 1;
      const r = row.getBoundingClientRect();
      const s = el.getBoundingClientRect();
      el.style.setProperty("--tx", `${(r.left + 34 - (s.left + s.width / 2)) / zoom}px`);
      el.style.setProperty("--ty", `${(r.top + r.height / 2 - (s.top + s.height / 2)) / zoom}px`);
    };
    if (phase === 1) place(photo.current, "trip");
    if (phase === 4) place(word.current, "german");
  }, [phase]);

  const count = (id: string) => {
    const c = COLLECTIONS.find((k) => k.id === id)!;
    return c.items + (id === "trip" && phase >= 3 ? 1 : 0) + (id === "german" && phase >= 6 ? 1 : 0);
  };
  const arriving = phase === 3 || phase === 4 ? "trip" : phase === 6 ? "german" : "";
  const state = (from: number) => (phase < from ? "wait" : phase === from ? "in" : phase === from + 1 ? "fly" : "gone");

  return (
    <div ref={root} className={`${b.scene} ${b.mind}`} style={{ zoom: 0.92 }}>
      <div className={styles.mindSectionBar}>
        <p className={styles.sheetLabel}>Collections</p>
      </div>
      <div className={styles.folderList}>
        {COLLECTIONS.map((c) => {
          const n = count(c.id);
          const landing = arriving === c.id;
          return (
            <div
              key={`${c.id}-${n}`}
              ref={(el) => { rows.current[c.id] = el; }}
              className={`${styles.folderRow} ${landing ? RECEIVE : ""}`}
              style={vars({ "--tone": c.tone })}
            >
              <span className={styles.folderRowIcon}><Emoji char={c.emoji} /></span>
              <span className={styles.mindPageText}>
                <b>{c.name}</b>
                <small>{n} items</small>
              </span>
              <span className={styles.mindPageSide}><IconChevron size={14} /></span>
              {landing && <LandingGlow />}
            </div>
          );
        })}
      </div>
      <div ref={photo} className={`${b.flyer} ${b.flyPhoto}`} data-state={state(1)} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="https://cdn.stocksnap.io/img-thumbs/960w/PCUZTJAMT7.jpg" alt="" />
      </div>
      <div ref={word} className={`${b.flyer} ${b.flyWord}`} data-state={state(4)} aria-hidden="true">
        <b>die Wohnung</b>
        <span>the flat</span>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
   Everyone's pages: the Explore wall, moving, one picture saved
   -------------------------------------------------------------------------- */

/** Places people collect: cities and destinations from the app's Explore pool (src, height ÷ width, placeholder tone). */
const WALL: [string, number, string][][] = [
  [
    ["https://cdn.stocksnap.io/img-thumbs/960w/0W5RKLKLZI.jpg", 1.5, "#3E67A6"], // New York
    ["https://cdn.stocksnap.io/img-thumbs/960w/ZWPFXLWDKH.jpg", 0.67, "#5B8A6B"], // a coastal village
    ["https://cdn.stocksnap.io/img-thumbs/960w/YHKAOI3IXT.jpg", 0.67, "#5B8A6B"], // the Dolomites
    ["https://api.openverse.org/v1/images/7468fbec-6551-41bd-b298-8154bb9d61c1/thumb/", 1.28, "#C99432"], // Vienna, the Graben
    ["https://cdn.stocksnap.io/img-thumbs/960w/171KGI3VPL.jpg", 0.71, "#3E67A6"], // a lake by kayak
  ],
  [
    ["https://cdn.stocksnap.io/img-thumbs/960w/J98HWXTPPV.jpg", 0.67, "#C4573F"], // the Golden Gate
    ["https://api.openverse.org/v1/images/61e18116-a5a2-4911-ac0b-25e5eba90547/thumb/", 0.73, "#C99432"], // Vienna, Am Hof
    ["https://cdn.stocksnap.io/img-thumbs/960w/PCUZTJAMT7.jpg", 0.67, "#5B8A6B"], // a coastal town (the one saved)
    ["https://cdn.stocksnap.io/img-thumbs/960w/VZBJUVPO25.jpg", 0.6, "#3E67A6"], // a lake in the mountains
    ["https://cdn.stocksnap.io/img-thumbs/960w/VOVU4FRFKD.jpg", 0.67, "#3E67A6"], // Milan
    ["https://api.openverse.org/v1/images/9a5584e9-ea0e-48cd-8d78-819a5a4ce28b/thumb/", 0.75, "#C99432"], // a city on the water
  ],
  [
    ["https://api.openverse.org/v1/images/2a0144b9-2c59-4efd-8ad2-0dce26ab3050/thumb/", 0.56, "#C99432"], // Vienna State Opera
    ["https://cdn.stocksnap.io/img-thumbs/960w/172BEFC2CF.jpg", 0.75, "#3E67A6"], // New York
    ["https://api.openverse.org/v1/images/84868752-0488-4c47-82cd-da6bbc07cce2/thumb/", 0.66, "#C99432"], // a bridge at sunset
    ["https://cdn.stocksnap.io/img-thumbs/960w/5FXFH2O3DL.jpg", 0.67, "#2E2D2B"], // a road trip
    ["https://cdn.stocksnap.io/img-thumbs/960w/A4Y2Q66EL4.jpg", 0.67, "#5B8A6B"], // mountains in cloud
    ["https://cdn.stocksnap.io/img-thumbs/960w/AFJ2YJAZUK.jpg", 0.52, "#2E2D2B"], // city architecture
    ["https://api.openverse.org/v1/images/86eb21b3-5a78-4f0d-bd47-9d1aa189537f/thumb/", 0.67, "#5B8A6B"], // Schönbrunn
  ],
];
// The wall drifts up, then a picture is saved.
const WALL_TIMES = [80, 1500] as const;

export function ExploreScene({ active }: { active: boolean }) {
  const phase = usePhase(active, WALL_TIMES);
  return (
    <div className={`${b.scene} ${b.explore}`}>
      <div className={b.wallWindow}>
        <div className={b.wallMove} data-on={phase >= 1 || undefined}>
          <div className={x.fWall} style={vars({ "--cols": 3 })}>
            {WALL.map((col, k) => (
              <div key={k} className={x.fCol}>
                {col.map(([src, shape, tone], i) => {
                  const saved = phase >= 2 && k === 1 && i === 2;
                  return (
                    <div key={src} className={`${x.tile} ${saved ? x.tileGrown : ""}`} style={vars({ "--tone": tone })}>
                      <div className={x.tileMain}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt="" fetchPriority="low" decoding="async" draggable={false} data-loaded="1" style={{ aspectRatio: `1 / ${shape}` }} />
                        {saved && <span className={x.tileSaved} aria-label="Saved"><IconCheck size={12} /></span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <span className={b.savedToast} data-on={phase >= 2 || undefined}>Saved to Trip ideas</span>
    </div>
  );
}

/* --------------------------------------------------------------------------
   Every page at once: the dashboard, a widget joining it
   -------------------------------------------------------------------------- */

const DASH_TIMES = [120] as const;

function Widget({ title, tone, icon, size, view, children }: { title: string; tone: string; icon: ReactNode; size: "small" | "medium"; view?: string; children: ReactNode }) {
  return (
    <section className={`${g.widget} ${g[size]}`} style={vars({ "--tone": tone })} aria-label={title}>
      <header className={g.head}>
        <span className={g.icon}>{icon}</span>
        <span className={g.title}>{title}</span>
        {view && size !== "small" && <span className={g.view}>{view}</span>}
      </header>
      <div className={g.body}>{children}</div>
    </section>
  );
}

export function DashboardScene({ active }: { active: boolean }) {
  const phase = usePhase(active, DASH_TIMES);
  return (
    <div className={`${b.scene} ${b.board}`} style={{ zoom: 0.8 }}>
      <div className={b.cellSmall}>
        <Widget title="Tasks" tone="var(--tone-work)" icon={<IconTask size={14} />} size="small">
          <div className={g.col}>
            <div className={g.bigRow}><b className={g.big}>3</b><span className={g.bigLabel}>due this week</span></div>
            <span className={g.clampBtn}>Send the floor plan to Reema</span>
            <span className={g.cap}>Next · today 16:00</span>
          </div>
        </Widget>
      </div>
      <div className={b.cellSmall}>
        <Widget title="Checklists" tone="var(--tone-work)" icon={<IconChecklist size={14} />} size="small">
          <div className={g.col}>
            <div className={g.bigRow}><b className={g.big}>67%</b><span className={g.bigLabel}>ticked</span></div>
            <span className={g.cap}>8 of 12 items</span>
            <span className={g.oneLine}>Move prep</span>
            <span className={act.track}>
              {Array.from({ length: 10 }, (_, i) => <i key={i} className={i < 7 ? act.dotOn : ""} />)}
            </span>
          </div>
        </Widget>
      </div>
      <div className={b.cellWide}>
        <span className={b.addSlot} data-gone={phase >= 1 || undefined}><IconPlus size={16} /> Add widget</span>
        <div className={b.joining} data-on={phase >= 1 || undefined}>
          <Widget title="Balances" tone="var(--ink)" icon={<IconWallet size={14} />} size="medium" view="This month">
            <div className={g.halves}>
              <div className={g.balance}>
                <span className={act.balLabel}><i style={{ background: "var(--warn-mark)" }} />You owe</span>
                <b className={g.balNum}>€40</b>
                <span className={g.pill}>Settle up</span>
              </div>
              <div className={g.balance}>
                <span className={act.balLabel}><i style={{ background: "var(--ok-mark)" }} />Owed to you</span>
                <b className={g.balNum}>€126<span className={act.cents}>.50</span></b>
                <span className={`${act.faces} ${g.balFoot}`}>
                  <Avatar glyph="R" tone="clay" size={24} shape="circle" />
                  <Avatar glyph="C" tone="denim" size={24} shape="circle" />
                  <Avatar glyph="S" tone="plum" size={24} shape="circle" />
                  <em>3 people</em>
                </span>
              </div>
            </div>
          </Widget>
        </div>
      </div>
    </div>
  );
}
