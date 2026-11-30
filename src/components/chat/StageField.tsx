"use client";

import { useEffect, useRef } from "react";
import styles from "./chat.module.css";

/**
 * The "conversation field" behind the phone: a grid of dots you only see where
 * something reveals it. Your cursor carries a small soft light that shows the dots
 * around it; every tap sends a ripple out that shows them as it passes (taps on the
 * phone too, so the page answers what you do inside the app); sending a message fires
 * a signal out to one of the feature cards (replies travel back in), lighting the dots
 * along its way; and every few seconds a wave sweeps across and shows the whole grid.
 */

interface Ripple { x: number; y: number; t0: number; power: number }
interface Packet { ax: number; ay: number; cx: number; cy: number; bx: number; by: number; t0: number; dur: number; loud: boolean }

const GAP = 22;
const RIPPLE_SPEED = 0.46; // px per ms
const RIPPLE_LIFE = 1900; // ms
const SPOT = 150; // the cursor's light, radius in px
const SWEEP_MS = 2600; // one wave across the stage
const SWEEP_BAND = 150; // its soft width, px

export default function StageField({ dark }: { dark: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const darkRef = useRef(dark);
  useEffect(() => { darkRef.current = dark; }, [dark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !stage || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let dots: number[] = [];
    const ripples: Ripple[] = [];
    const packets: Packet[] = [];
    let mouse: { x: number; y: number } | null = null;
    // The light follows the cursor a little behind it, and fades in and out as it comes and goes.
    let spot = { x: 0, y: 0 };
    let presence = 0;
    // The occasional wave: a direction, and when it started.
    let sweep: { sx: number; sy: number; from: number; to: number; t0: number } | null = null;
    let nextSweep = 0;
    let raf = 0;
    let visible = true;
    let nextAmbient = 0;

    const resize = () => {
      const r = stage.getBoundingClientRect();
      w = r.width;
      h = r.height;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      dots = [];
      const ox = (w % GAP) / 2;
      const oy = (h % GAP) / 2;
      for (let y = oy; y <= h; y += GAP) for (let x = ox; x <= w; x += GAP) dots.push(x, y);
      if (reduce) draw(performance.now());
    };

    const local = (cx: number, cy: number) => {
      const r = stage.getBoundingClientRect();
      return { x: cx - r.left, y: cy - r.top };
    };
    const rectOf = (el: Element) => {
      const s = stage.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height };
    };

    /** A curved flight between the phone and one of the feature cards. */
    const launch = (dir: "out" | "in", loud: boolean) => {
      const phone = stage.querySelector("[data-device]");
      const cards = [...stage.querySelectorAll("[data-float]")].filter((c) => (c as HTMLElement).offsetParent !== null);
      if (!phone || !cards.length) return;
      const p = rectOf(phone);
      const c = rectOf(cards[Math.floor(Math.random() * cards.length)]);
      const cardCx = c.x + c.w / 2;
      const cardCy = c.y + c.h / 2;
      const leftSide = cardCx < p.x + p.w / 2;
      // Leave from the phone's edge facing the card, and land on the card's near edge.
      const px = leftSide ? p.x + 8 : p.x + p.w - 8;
      const py = Math.min(Math.max(cardCy + (Math.random() - 0.5) * 120, p.y + 80), p.y + p.h - 80);
      const cx = leftSide ? c.x + c.w - 6 : c.x + 6;
      const [ax, ay, bx, by] = dir === "out" ? [px, py, cx, cardCy] : [cx, cardCy, px, py];
      const mx = (ax + bx) / 2;
      const my = (ay + by) / 2;
      const bend = (Math.random() > 0.5 ? 1 : -1) * (60 + Math.random() * 60);
      packets.push({ ax, ay, bx, by, cx: mx, cy: my + bend, t0: performance.now(), dur: loud ? 1100 : 1700, loud });
      if (packets.length > 12) packets.shift();
    };

    const onDown = (e: PointerEvent) => {
      const p = local(e.clientX, e.clientY);
      ripples.push({ ...p, t0: performance.now(), power: 1 });
      if (ripples.length > 8) ripples.shift();
    };
    const onMove = (e: PointerEvent) => {
      mouse = local(e.clientX, e.clientY);
      if (presence === 0) spot = { ...mouse };
      if (reduce) { spot = { ...mouse }; presence = 1; draw(performance.now()); }
    };
    const onLeave = () => { mouse = null; if (reduce) { presence = 0; draw(performance.now()); } };
    const onActivity = (e: Event) => {
      const dir = (e as CustomEvent<{ dir: "out" | "in" }>).detail?.dir ?? "out";
      launch(dir, true);
    };

    /** A wave across the stage from one corner's side to the other, along a random diagonal. */
    const startSweep = (now: number) => {
      const a = (Math.random() * 2 - 1) * 0.5 + (Math.random() > 0.5 ? 0 : Math.PI);
      const sx = Math.cos(a);
      const sy = Math.sin(a);
      const proj = [0 * sx + 0 * sy, w * sx, h * sy, w * sx + h * sy];
      sweep = { sx, sy, from: Math.min(...proj) - SWEEP_BAND, to: Math.max(...proj) + SWEEP_BAND, t0: now };
    };

    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const bez = (q: Packet, t: number) => {
      const u = 1 - t;
      return [u * u * q.ax + 2 * u * t * q.cx + t * t * q.bx, u * u * q.ay + 2 * u * t * q.cy + t * t * q.by];
    };

    function draw(now: number) {
      if (!ctx) return;
      const isDark = darkRef.current;
      const ink = isDark ? "255, 255, 255" : "28, 25, 23";
      const glowInk = isDark ? "91, 147, 255" : "47, 107, 224";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const t = now / 1000;

      // Packet heads, so dots near a flying signal light up as it passes.
      const heads: number[] = [];
      for (let i = packets.length - 1; i >= 0; i--) {
        const q = packets[i];
        const p = (now - q.t0) / q.dur;
        if (p >= 1) {
          ripples.push({ x: q.bx, y: q.by, t0: now, power: q.loud ? 0.55 : 0.3 });
          packets.splice(i, 1);
          continue;
        }
        const [hx, hy] = bez(q, ease(p));
        heads.push(hx, hy, q.loud ? 1 : 0.5);
      }

      // The light: eases after the cursor, and in and out as it arrives and leaves.
      if (!reduce) {
        if (mouse) { spot.x += (mouse.x - spot.x) * 0.22; spot.y += (mouse.y - spot.y) * 0.22; }
        presence += ((mouse ? 1 : 0) - presence) * 0.12;
        if (presence < 0.01) presence = 0;
      }
      // Where the wave's front is now (0 when there's none).
      let front = 0;
      let sweepK = 0;
      if (sweep) {
        const p = (now - sweep.t0) / SWEEP_MS;
        if (p >= 1) sweep = null;
        else {
          front = sweep.from + (sweep.to - sweep.from) * (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
          sweepK = Math.sin(Math.PI * p) * 0.9 + 0.1;
        }
      }

      // The dot field: each dot is drawn only as far as something reveals it.
      for (let i = 0; i < dots.length; i += 2) {
        const x0 = dots[i];
        const y0 = dots[i + 1];
        const wave = Math.sin(x0 * 0.011 + y0 * 0.006 - t * 0.8) * Math.sin(y0 * 0.009 - t * 0.45 + x0 * 0.003);
        let reveal = 0;
        let glow = 0;
        let dx = 0;
        let dy = wave * 1.2;

        if (presence > 0) {
          const ddx = x0 - spot.x;
          const ddy = y0 - spot.y;
          const d2 = ddx * ddx + ddy * ddy;
          if (d2 < SPOT * SPOT) reveal = presence * Math.pow(1 - Math.sqrt(d2) / SPOT, 1.4);
        }
        if (sweep) {
          const k = 1 - Math.abs(x0 * sweep.sx + y0 * sweep.sy - front) / SWEEP_BAND;
          if (k > 0) reveal = Math.max(reveal, k * k * sweepK);
        }

        for (const r of ripples) {
          const age = now - r.t0;
          if (age > RIPPLE_LIFE) continue;
          const radius = age * RIPPLE_SPEED;
          const ddx = x0 - r.x;
          const ddy = y0 - r.y;
          const dist = Math.sqrt(ddx * ddx + ddy * ddy) || 1;
          const band = Math.abs(dist - radius);
          if (band > 64) continue;
          const k = (1 - band / 64) * (1 - age / RIPPLE_LIFE) * r.power;
          dx += (ddx / dist) * k * 8;
          dy += (ddy / dist) * k * 8;
          glow += k * 0.7;
        }
        if (mouse) {
          const ddx = x0 - mouse.x;
          const ddy = y0 - mouse.y;
          const d2 = ddx * ddx + ddy * ddy;
          if (d2 < 130 * 130) {
            const dist = Math.sqrt(d2) || 1;
            const k = (1 - dist / 130) ** 2;
            dx += (ddx / dist) * k * 5;
            dy += (ddy / dist) * k * 5;
            glow += k * 0.3;
          }
        }
        let signal = 0;
        for (let j = 0; j < heads.length; j += 3) {
          const ddx = x0 - heads[j];
          const ddy = y0 - heads[j + 1];
          const d2 = ddx * ddx + ddy * ddy;
          if (d2 < 46 * 46) signal = Math.max(signal, (1 - Math.sqrt(d2) / 46) * heads[j + 2]);
        }

        reveal = Math.max(reveal, Math.min(1, glow * 1.4), signal);
        if (reveal < 0.02) continue;
        const alpha = Math.min(0.85, reveal * (0.42 + 0.1 * wave) + glow * 0.35 + signal * 0.3);
        const size = 1.15 + glow * 1.8 + signal * 1.6;
        ctx.fillStyle = signal > 0.05 ? `rgba(${glowInk}, ${alpha})` : `rgba(${ink}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x0 + dx, y0 + dy, size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Signals: a soft trail behind a bright head.
      for (const q of packets) {
        const p = ease(Math.min(1, (now - q.t0) / q.dur));
        for (let k = 14; k >= 0; k--) {
          const tp = p - k * 0.018;
          if (tp <= 0) continue;
          const [x, y] = bez(q, tp);
          const fade = 1 - k / 15;
          ctx.fillStyle = `rgba(${glowInk}, ${(q.loud ? 0.55 : 0.28) * fade})`;
          ctx.beginPath();
          ctx.arc(x, y, (q.loud ? 3.2 : 2.2) * fade + 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Drop finished ripples.
      for (let i = ripples.length - 1; i >= 0; i--) if (now - ripples[i].t0 > RIPPLE_LIFE) ripples.splice(i, 1);
    }

    const frame = (now: number) => {
      if (now > nextAmbient) {
        // A quiet signal every few seconds, so the page is never completely still.
        launch(Math.random() > 0.5 ? "out" : "in", false);
        nextAmbient = now + 2600 + Math.random() * 2200;
      }
      if (now > nextSweep) {
        // Now and then a wave runs through and shows the whole grid for a moment.
        startSweep(now);
        nextSweep = now + SWEEP_MS + 6000 + Math.random() * 6000;
      }
      draw(now);
      raf = visible ? requestAnimationFrame(frame) : 0;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);
    stage.addEventListener("pointerdown", onDown, true);
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerleave", onLeave);
    window.addEventListener("nod:activity", onActivity);

    let io: IntersectionObserver | null = null;
    if (!reduce) {
      nextAmbient = performance.now() + 1200;
      nextSweep = performance.now() + 1800;
      io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(frame);
      });
      io.observe(stage);
      raf = requestAnimationFrame(frame);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io?.disconnect();
      stage.removeEventListener("pointerdown", onDown, true);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("nod:activity", onActivity);
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.stageField} aria-hidden="true" />;
}
