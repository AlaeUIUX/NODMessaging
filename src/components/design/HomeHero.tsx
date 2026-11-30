"use client";

import { useEffect, useRef, useState } from "react";
import { MARK_PATH, WORD } from "@/components/brand/NodMark";
import DotReveal from "@/components/brand/DotReveal";
import site from "@/components/brand/site.module.css";
import d from "./demos/demos.module.css";

/**
 * The docs' opening picture: the lockup on a canvas, picked like a layer in a
 * design tool, with its values called out around it. The size chip is measured.
 */
export default function HomeHero() {
  const art = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState("");
  useEffect(() => {
    const el = art.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize(`${Math.round(e.contentRect.width)} × ${Math.round(e.contentRect.height)}`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className={d.heroCanvas}>
      <DotReveal radius={140} />
      <div className={d.heroArt} ref={art}>
        <svg viewBox="-6 -34 432 124" aria-label="nod" role="img">
          <path fill="currentColor" fillRule="evenodd" d={MARK_PATH} />
          <text x={WORD.x} y={WORD.baseline} fill="currentColor" fontSize={WORD.size} fontWeight={700} letterSpacing={WORD.spacing} style={{ fontFamily: "var(--font-outfit), system-ui, sans-serif" }}>nod</text>
        </svg>
        <span className={site.selection}>
          <i /><i /><i /><i />
          {size && <span className={site.chip}>{size}</span>}
        </span>
        <span className={d.heroGuideX} />
        <span className={d.heroGuideBase} />

        {/* Each callout's dot lands on what it names. */}
        <span className={`${site.callout} ${site.calloutDown} ${d.coInk}`} style={{ animationDelay: "200ms" }}>
          <span className={`${site.chip} ${site.chipCode}`}><i style={{ background: "var(--ink)" }} />--ink</span><b /><s />
        </span>
        <span className={`${site.callout} ${site.calloutDown} ${d.coFont}`} style={{ animationDelay: "320ms" }}>
          <span className={site.chip}>outfit · 700</span><b /><s />
        </span>
        <span className={`${site.callout} ${site.calloutUp} ${d.coU}`} style={{ animationDelay: "440ms" }}>
          <span className={site.chip}>u = pill height</span><b /><s />
        </span>
        <span className={`${site.callout} ${site.calloutUp} ${d.coX}`} style={{ animationDelay: "560ms" }}>
          <span className={site.chip}>x-height 0.92u</span><b /><s />
        </span>
      </div>
    </div>
  );
}
