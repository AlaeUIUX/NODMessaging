"use client";

import { useState } from "react";
import chat from "@/components/chat/chat.module.css";
import siteStyles from "@/components/brand/site.module.css";
import { Demo, HeadTabs, Seg, Slider, Toggle } from "../kit";
import d from "./demos.module.css";

/* --------------------------------------------------------------------------
   Shape
   -------------------------------------------------------------------------- */

/** Nested corners: the outer radius is the inner radius plus the gap between them. */
export function Concentric() {
  const [inner, setInner] = useState(12);
  const [pad, setPad] = useState(8);
  const [on, setOn] = useState(true);
  const outer = on ? inner + pad : inner;
  return (
    <Demo
      head={<HeadTabs options={[{ value: "on", label: "outer = inner + padding" }, { value: "off", label: "the same radius" }]} value={on ? "on" : "off"} onChange={(v) => setOn(v === "on")} />}
      controls={<><Slider label="Inner radius" value={inner} min={4} max={28} onChange={setInner} /><Slider label="Padding" value={pad} min={0} max={24} onChange={setPad} /></>}
      caption={on ? "Concentric: the two curves run parallel, so the gap stays even all the way round." : "The same radius twice: the gap swells at the corners and the inner box looks pinched."}
      stageStyle={{ minHeight: 300 }}
    >
      <div className={d.nest} style={{ padding: pad, borderRadius: outer }}>
        <div className={d.nestIn} style={{ borderRadius: inner }} />
        <span className={`${siteStyles.chip} ${on ? siteStyles.chipAccent : ""} ${d.nestOuter}`}>{outer}px</span>
        <span className={`${siteStyles.chip} ${d.nestInner}`} style={{ top: pad + 10, left: pad + 10 }}>{inner}px</span>
      </div>
    </Demo>
  );
}

/* --------------------------------------------------------------------------
   Depth
   -------------------------------------------------------------------------- */

const LEVELS = [
  { value: "e1", label: "e1", room: 3, use: "Resting: cards, fields, the theme switch's knob" },
  { value: "e2", label: "e2", room: 10, use: "Raised: tiles and buttons that sit up off the page" },
  { value: "e3", label: "e3", room: 28, use: "Floating: glass bars and menus" },
  { value: "e4", label: "e4", room: 60, use: "Held: a message you long-press, an item you drag in Mind" },
] as const;

export function Elevation() {
  const [lv, setLv] = useState<(typeof LEVELS)[number]["value"]>("e2");
  const [room, setRoom] = useState(true);
  const L = LEVELS.find((l) => l.value === lv)!;
  return (
    <Demo
      head={<HeadTabs options={LEVELS} value={lv} onChange={setLv} />}
      controls={<><span className={d.spec}>--{lv} · reach {L.room}px</span><Toggle on={room} onChange={setRoom}>Show room</Toggle></>}
      caption={`${L.use}. A clipping container keeps at least ${L.room}px of room below, so the shadow isn't cut.`}
      plain
      stageStyle={{ minHeight: 300, background: "var(--bg)" }}
    >
      <div className={d.lift}>
        <div className={d.liftCard} style={{ boxShadow: `var(--${lv})`, transform: `translateY(${-[0, 2, 6, 12][LEVELS.indexOf(L)]}px)` }}>
          <b>Chairs to Hall B</b>
          <span>Omar · due 14:00</span>
        </div>
        {room && <div className={d.liftRoom} style={{ height: L.room }}><span>{L.room}px</span></div>}
      </div>
    </Demo>
  );
}

const GLASSES = [
  { value: "glass", label: "glass" },
  { value: "strong", label: "glass strong" },
  { value: "solid", label: "solid" },
] as const;

const SWATCHES = ["#E8590C", "#2F6BE0", "#12B76A", "#AE3EC9", "#F59F00", "#1C1917", "#D6336C", "#0CA678"];

export function Glass() {
  const [g, setG] = useState<(typeof GLASSES)[number]["value"]>("glass");
  const cls = g === "glass" ? chat.glass : g === "strong" ? chat.glassStrong : d.solidBar;
  return (
    <Demo
      head={<HeadTabs options={GLASSES} value={g} onChange={setG} />}
      caption={g === "solid" ? "Solid: the bar cuts the screen in two, and nothing tells you there's more above." : "Glass lets what scrolls beneath glow through: a blur, a stone tint, a bright rim on top."}
      plain
      stageStyle={{ padding: 0, minHeight: 320, background: "var(--bg)" }}
    >
      <div className={d.glassScene}>
        <div className={d.glassFeed} aria-hidden="true">
          {[...SWATCHES, ...SWATCHES].map((c, i) => (
            <span key={i} style={{ background: c, height: 70 + ((i * 37) % 60) }} />
          ))}
        </div>
        <div className={`${d.glassBar} ${cls}`}>
          <b>Explore</b>
          <span>Search pictures, people, collections</span>
        </div>
      </div>
    </Demo>
  );
}

/* --------------------------------------------------------------------------
   Motion
   -------------------------------------------------------------------------- */

const CURVES = [
  { value: "out", label: "--ease-out", bez: [0.22, 1, 0.36, 1] as const, use: "Most things: arriving, leaving, changing size." },
  { value: "spring", label: "--ease-spring", bez: [0.34, 1.4, 0.64, 1] as const, use: "Things you flick or toggle: a switch's knob, a pill snapping into place. It overshoots once, a little." },
] as const;
const SPEEDS = [
  { value: "120", label: "fast 120" },
  { value: "220", label: "mid 220" },
  { value: "340", label: "slow 340" },
] as const;

export function Curves() {
  const [c, setC] = useState<(typeof CURVES)[number]["value"]>("out");
  const [ms, setMs] = useState<(typeof SPEEDS)[number]["value"]>("340");
  const [slow, setSlow] = useState(true);
  const [run, setRun] = useState(0);
  const C = CURVES.find((x) => x.value === c)!;
  const [x1, y1, x2, y2] = C.bez;
  const dur = Number(ms) * (slow ? 5 : 1);
  // The curve drawn in a 200 × 200 box, y up, with room for the spring's overshoot.
  const X = (t: number) => 20 + t * 200;
  const Y = (v: number) => 230 - v * 200;
  const path = `M${X(0)} ${Y(0)} C${X(x1)} ${Y(y1)} ${X(x2)} ${Y(y2)} ${X(1)} ${Y(1)}`;
  const replay = () => setRun((r) => r + 1);
  return (
    <Demo
      head={<HeadTabs options={CURVES} value={c} onChange={(v) => { setC(v); replay(); }} />}
      controls={<><Seg label="Duration" options={SPEEDS} value={ms} onChange={(v) => { setMs(v); replay(); }} /><Toggle on={slow} onChange={(v) => { setSlow(v); replay(); }}>Slow motion</Toggle><button type="button" className={siteStyles.cta} onClick={replay}>Play</button></>}
      caption={C.use}
      stageStyle={{ minHeight: 320 }}
    >
      <div className={d.curveWrap}>
        <svg className={d.curve} viewBox="0 0 240 280" role="img" aria-label={`The ${C.label} curve`}>
          <rect x={20} y={30} width={200} height={200} className={d.curveBox} />
          <line x1={X(0)} y1={Y(0)} x2={X(x1)} y2={Y(y1)} className={d.curveArm} />
          <line x1={X(1)} y1={Y(1)} x2={X(x2)} y2={Y(y2)} className={d.curveArm} />
          <path d={path} className={d.curveLine} />
          <circle cx={X(x1)} cy={Y(y1)} r={4.5} className={d.curveHandle} />
          <circle cx={X(x2)} cy={Y(y2)} r={4.5} className={d.curveHandle} />
          <text x={20} y={258} className={d.curveText}>cubic-bezier({C.bez.join(", ")})</text>
        </svg>
        <div className={d.tracks}>
          {["move", "scale", "fade"].map((k) => (
            <div key={k} className={d.track}>
              <span className={d.trackLabel}>{k}</span>
              <div className={d.trackLane}>
                <i
                  key={`${run}-${k}`}
                  data-k={k}
                  style={{ animationDuration: `${dur}ms`, animationTimingFunction: `cubic-bezier(${C.bez.join(",")})` }}
                />
              </div>
            </div>
          ))}
          <span className={d.spec}>{ms}ms{slow ? " × 5" : ""}</span>
        </div>
      </div>
    </Demo>
  );
}
