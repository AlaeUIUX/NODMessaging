"use client";

import { useState } from "react";
import { MARK_PATH, MARK_MIN, NodMark, WORD } from "@/components/brand/NodMark";
import { Demo, HeadTabs, Seg, Slider, Toggle } from "../kit";
import d from "./demos.module.css";

const U = 85;
const CLEAR = U / 2;
/** Where the word's ink starts and ends, in the lockup's units. */
const INK = { from: 144.5, to: 420 };

const VIEWS = [
  { value: "lockup", label: "lockup" },
  { value: "mark", label: "mark" },
  { value: "word", label: "wordmark" },
] as const;
type View = (typeof VIEWS)[number]["value"];

const SURFACES = [
  { value: "paper", label: "On the page" },
  { value: "ink", label: "On ink" },
] as const;

/** The drawing's box for each view, before the clear space. */
const BOUNDS: Record<View, { x: number; y: number; w: number; h: number }> = {
  lockup: { x: 0, y: -30, w: INK.to, h: 115 },
  mark: { x: 0, y: 0, w: 126, h: U },
  word: { x: INK.from, y: -30, w: INK.to - INK.from, h: 115 },
};

function Label({ x, y, children, anchor = "middle", tone = "accent" }: { x: number; y: number; children: string; anchor?: "start" | "middle" | "end"; tone?: "accent" | "mark" }) {
  // Mono capitals at 13 units with .06em tracking: about 8.6 units a character.
  const w = children.length * 8.6 + 14;
  const left = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
  return (
    <g className={tone === "mark" ? d.gLabelMark : d.gLabel}>
      <rect x={left} y={y - 11} width={w} height={22} rx={6} />
      <text x={left + w / 2} y={y + 4} textAnchor="middle">{children}</text>
    </g>
  );
}

/** The logo with its construction drawn over it: u, the gap, the x-height, the clear space. */
export function Construction() {
  const [view, setView] = useState<View>("lockup");
  const [surface, setSurface] = useState<"paper" | "ink">("paper");
  const [guides, setGuides] = useState(true);
  const b = BOUNDS[view];
  const pad = CLEAR + 40;
  const vb = `${b.x - pad} ${b.y - pad} ${b.w + pad * 2} ${b.h + pad * 2}`;
  const showMark = view !== "word";
  const showWord = view !== "mark";

  return (
    <Demo
      head={<HeadTabs options={VIEWS} value={view} onChange={setView} />}
      controls={<><Seg label="Surface" options={SURFACES} value={surface} onChange={setSurface} /><Toggle on={guides} onChange={setGuides}>Show guides</Toggle></>}
      caption="u is the pill's height. The word's x-height is 0.92u, the gap between them 0.22u, and nothing comes closer than 0.5u on any side."
      plain
      stageStyle={{ padding: 0, minHeight: 0, background: surface === "ink" ? "#1C1917" : undefined }}
    >
      <svg className={d.construct} data-surface={surface} viewBox={vb} role="img" aria-label={`The nod ${view} with its construction guides`}>
        {guides && (
          <g className={d.gLines}>
            {/* construction lines, edge to edge, along the drawing's bounds */}
            {showMark && <line x1={0} x2={0} y1={b.y - pad} y2={b.y + b.h + pad} />}
            {showWord && <line x1={INK.to} x2={INK.to} y1={b.y - pad} y2={b.y + b.h + pad} />}
            {view === "word" && <line x1={INK.from} x2={INK.from} y1={b.y - pad} y2={b.y + b.h + pad} />}
            <line x1={b.x - pad} x2={b.x + b.w + pad} y1={0} y2={0} />
            <line x1={b.x - pad} x2={b.x + b.w + pad} y1={U} y2={U} />
            {/* clear space */}
            <rect className={d.gClear} x={b.x - CLEAR} y={(view === "mark" ? 0 : b.y) - CLEAR} width={b.w + CLEAR * 2} height={(view === "mark" ? U : b.h) + CLEAR * 2} />
          </g>
        )}

        {showMark && <path className={d.gInk} fillRule="evenodd" d={MARK_PATH} />}
        {showWord && (
          <text className={d.gInk} x={WORD.x} y={WORD.baseline} fontSize={WORD.size} fontWeight={700} letterSpacing={WORD.spacing} style={{ fontFamily: "var(--font-outfit), system-ui, sans-serif" }}>nod</text>
        )}

        {guides && (
          <g>
            {showMark && (
              <g className={d.gDim}>
                <line x1={-18} x2={-18} y1={0} y2={U} />
                <line x1={-24} x2={-12} y1={0} y2={0} />
                <line x1={-24} x2={-12} y1={U} y2={U} />
                <Label x={-30} y={U / 2} anchor="end">u</Label>
              </g>
            )}
            {view === "lockup" && (
              <g className={d.gGap}>
                <rect x={126} y={0} width={INK.from - 126} height={U} />
                <Label x={(126 + INK.from) / 2} y={U + 26} tone="mark">0.22u</Label>
              </g>
            )}
            {showWord && (
              <g className={d.gX}>
                <line x1={INK.from - 8} x2={INK.to + 8} y1={WORD.baseline - 78} y2={WORD.baseline - 78} />
                <line x1={INK.from - 8} x2={INK.to + 8} y1={WORD.baseline} y2={WORD.baseline} />
                <Label x={INK.to + 14} y={WORD.baseline - 39} anchor="start">x 0.92u</Label>
              </g>
            )}
            <Label x={b.x + b.w / 2} y={(view === "mark" ? 0 : b.y) - CLEAR - 18}>clear space 0.5u</Label>
            {view === "mark" && <Label x={63} y={U + 26} tone="mark">3 dots · r 6.5 · 24 apart</Label>}
          </g>
        )}
      </svg>
    </Demo>
  );
}

/** Drag the mark smaller: below 24px the micro mark takes over, with bigger dots. */
export function Sizes() {
  const [h, setH] = useState(40);
  const micro = h < MARK_MIN;
  return (
    <Demo
      controls={<Slider label="Height" value={h} min={10} max={96} onChange={setH} />}
      caption={micro ? "Micro mark: the same pill, three larger dots, so they don't vanish." : "The standard mark, down to 24px tall."}
      stageStyle={{ minHeight: 220 }}
    >
      <div className={d.sizes}>
        <span className={d.sizeMark} style={{ height: 96 }}>
          <NodMark height={h} />
        </span>
        <span className={d.sizeChip} data-micro={micro ? "" : undefined}>{micro ? "micro mark" : "standard"} · {h}px</span>
      </div>
    </Demo>
  );
}
