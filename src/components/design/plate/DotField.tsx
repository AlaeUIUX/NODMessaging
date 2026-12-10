"use client";

import { useEffect, useRef, useState } from "react";
import f from "./dotfield.module.css";

/**
 * The dot field: nod's pattern, made of the mark's own dots. It's drawn on a
 * canvas at the screen's own pixel density, every dot on a whole pixel, so it
 * stays crisp at any size (an SVG pattern blurs and shimmers when scaled).
 *
 * The mark sits on the field: its three dots are `m` field steps apart (the
 * mark's dots are 24 units apart, so one step is 24/m units), and its pill is
 * cut out of the field around them. Lines are rows of brighter dots, from the
 * left and the right, like a thread of messages.
 *
 * Colours come from the plate: --pl-ink for everything, at the field's alpha.
 */

type Line = { row: number; from: number; to: number };

export type FieldMark = {
  /** Where the middle dot goes, as a share of the width and height (snapped to the field). */
  x: number;
  y: number;
  /** The mark's dot spacing in field steps. */
  m: number;
  /** The three dots light one after another, as when someone types. */
  typing?: boolean;
};

/** Messages from the left and the right, of different lengths. Same seed, same thread. */
function thread(cols: number, rows: number, seed: number, from: number): Line[] {
  let s = seed;
  const rand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const out: Line[] = [];
  let mine = false;
  for (let row = 3; row < rows - 3; row += 3) {
    if (rand() < .28) { mine = !mine; row += 2; if (row >= rows - 3) break; }
    const span = cols - from - 2;
    const len = Math.max(6, Math.round(span * (.25 + rand() * .45)));
    out.push(mine ? { row, from: cols - 2 - len, to: cols - 3 } : { row, from, to: from + len - 1 });
  }
  return out;
}

export default function DotField({
  pitch = 9,
  r = 1,
  alpha = .22,
  mark,
  lines,
  className,
  label,
}: {
  /** Space between dots, in CSS px. */
  pitch?: number;
  /** Dot radius, in CSS px. */
  r?: number;
  /** How strong the field's dots are. */
  alpha?: number;
  mark?: FieldMark;
  /** Draw a thread of lines; the number seeds it, `from` keeps them off the left (a share of the width). */
  lines?: { seed: number; from: number };
  className?: string;
  label?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [dots, setDots] = useState<{ x: number; y: number; r: number }[]>([]);
  const markKey = mark ? `${mark.x}:${mark.y}:${mark.m}` : "";
  const linesKey = lines ? `${lines.seed}:${lines.from}` : "";

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const draw = () => {
      const box = canvas.getBoundingClientRect();
      const W = box.width;
      const H = box.height;
      if (!W || !H) return;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const ink = getComputedStyle(canvas).getPropertyValue("--pl-ink").trim() || "#fff";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const cols = Math.floor(W / pitch);
      const rows = Math.floor(H / pitch);
      const ox = (W - (cols - 1) * pitch) / 2;
      const oy = (H - (rows - 1) * pitch) / 2;
      // Every dot's centre on a whole device pixel.
      const px = (v: number) => Math.round(v * dpr) / dpr;
      const at = (i: number, j: number) => ({ x: px(ox + i * pitch), y: px(oy + j * pitch) });

      // The mark: its middle dot on the field point nearest (x, y).
      let inPill = (x: number, y: number) => x !== x || y !== y;
      const markDots: { x: number; y: number; r: number }[] = [];
      if (mark) {
        // On a narrow plate the mark comes to the middle, and shrinks until its pill fits in 62% of the width.
        const narrow = W < 600;
        const steps = Math.max(2, Math.min(mark.m, Math.floor((W * .62 * 24) / (126 * pitch))));
        const c = at(Math.round(((narrow ? .5 : mark.x) * W - ox) / pitch), Math.round((mark.y * H - oy) / pitch));
        const gap = steps * pitch;             // 24 units
        const unit = gap / 24;
        const half = 42.5 * unit;              // the pill's radius
        const reach = 63 * unit - half;        // centre to the end of the straight
        const pad = pitch * .7;
        inPill = (x, y) => {
          const nx = Math.max(c.x - reach, Math.min(c.x + reach, x));
          return Math.hypot(x - nx, y - c.y) <= half + pad;
        };
        for (const n of [-1, 0, 1]) markDots.push({ x: c.x + n * gap, y: c.y, r: 6.5 * unit });
      }

      const lit = new Set<string>();
      if (lines) for (const l of thread(cols, rows, lines.seed, Math.round(cols * lines.from))) for (let i = l.from; i <= l.to; i++) lit.add(`${i}:${l.row}`);

      // The field, then the lines brighter on top.
      ctx.fillStyle = ink;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const d = at(i, j);
          if (inPill(d.x, d.y) || lit.has(`${i}:${j}`)) continue;
          ctx.moveTo(d.x + r, d.y);
          ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
        }
      }
      ctx.fill();
      if (lit.size) {
        ctx.globalAlpha = .92;
        ctx.beginPath();
        for (const key of lit) {
          const [i, j] = key.split(":").map(Number);
          const d = at(i, j);
          ctx.moveTo(d.x + r * 1.3, d.y);
          ctx.arc(d.x, d.y, r * 1.3, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      setDots(markDots);
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => ro.disconnect();
    // The mark and lines are compared by value (markKey, linesKey), not by object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pitch, r, alpha, markKey, linesKey]);

  return (
    <div className={`${f.field} ${className ?? ""}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <canvas ref={ref} className={f.canvas} />
      {dots.map((d, n) => (
        <i
          key={n}
          className={`${f.markDot} ${mark?.typing ? f.typing : ""}`}
          style={{ left: d.x - d.r, top: d.y - d.r, width: d.r * 2, height: d.r * 2, animationDelay: `${n * 180}ms` }}
        />
      ))}
    </div>
  );
}
