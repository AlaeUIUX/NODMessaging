"use client";

import { useEffect, useRef } from "react";
import s from "./site.module.css";

/**
 * A dot grid you only see under the cursor, like the field behind the live phone:
 * hover the surface it sits in and a soft circle of dots follows the pointer, a
 * little behind it, and fades as the pointer leaves. Put it first inside any
 * position: relative surface; it fills it and takes no clicks.
 */
export default function DotReveal({ radius = 120 }: { radius?: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    const host = el?.parentElement;
    if (!el || !host) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const at = { x: 0, y: 0 };
    const to = { x: 0, y: 0 };
    const paint = () => {
      el.style.setProperty("--mx", `${at.x}px`);
      el.style.setProperty("--my", `${at.y}px`);
    };
    const step = () => {
      at.x += (to.x - at.x) * 0.22;
      at.y += (to.y - at.y) * 0.22;
      paint();
      raf = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.5 ? requestAnimationFrame(step) : 0;
    };
    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      to.x = e.clientX - r.left;
      to.y = e.clientY - r.top;
      if (!el.hasAttribute("data-on") || reduce) {
        at.x = to.x;
        at.y = to.y;
        paint();
      }
      el.setAttribute("data-on", "");
      if (!raf && !reduce) raf = requestAnimationFrame(step);
    };
    const onLeave = () => el.removeAttribute("data-on");
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <span ref={ref} className={s.dotReveal} style={{ ["--r" as string]: `${radius}px` }} aria-hidden="true" />;
}
