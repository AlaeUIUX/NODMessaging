"use client";

import { useState } from "react";
import { Demo, HeadTabs } from "../kit";
import d from "./demos.module.css";

const MODES = [
  { value: "same", label: "the same page" },
  { value: "yours", label: "your page" },
  { value: "everyone", label: "everyone's pages" },
  { value: "all", label: "every page at once" },
] as const;
type Mode = (typeof MODES)[number]["value"];

const CAPTION: Record<Mode, string> = {
  same: "Groups and operations. Everything the group shares lands on one page, and everyone sees it at the same time.",
  yours: "Mind. What you collect, arranged exactly your way. Private until you share it.",
  everyone: "Explore. What other people collect, to look through and take ideas from.",
  all: "Dashboard. Where everything you're part of stands, in the widgets you choose.",
};

/** Where each of the four pages sits in each mode: x, y, rotation, scale, opacity. */
const PLACES: Record<Mode, [number, number, number, number, number][]> = {
  same: [[0, 0, 0, 1, 1], [0, 0, 0, 1, 1], [0, 0, 0, 1, 1], [0, 0, 0, 1, 1]],
  yours: [[-70, 6, -4, .92, .35], [-62, 2, -2, .94, .5], [-54, -2, 0, .96, .7], [96, -8, 3, 1.04, 1]],
  everyone: [[-150, -10, -6, .86, 1], [-50, 14, -2, .86, 1], [50, -6, 2, .86, 1], [150, 12, 6, .86, 1]],
  all: [[-58, -44, 0, .62, 1], [58, -44, 0, .62, 1], [-58, 58, 0, .62, 1], [58, 58, 0, .62, 1]],
};

const WHO = ["#2F6BE0", "#E8590C", "#12B76A"];

export default function BrandIdea() {
  const [mode, setMode] = useState<Mode>("same");
  return (
    <Demo
      head={<HeadTabs options={MODES} value={mode} onChange={setMode} />}
      caption={CAPTION[mode]}
      stageStyle={{ minHeight: 320 }}
    >
      <div className={d.idea} data-mode={mode}>
        {PLACES[mode].map(([x, y, r, sc, o], i) => (
          <div
            key={i}
            className={d.ideaPage}
            style={{ transform: `translate(${x}px, ${y}px) rotate(${r}deg) scale(${sc})`, opacity: o, zIndex: i, transitionDelay: `${i * 40}ms` }}
          >
            <i style={{ width: "62%" }} />
            <i style={{ width: "84%" }} />
            <i style={{ width: "48%" }} />
            <span className={d.ideaBlock} data-k={i} />
            <i style={{ width: "70%" }} />
          </div>
        ))}
        <div className={d.ideaWho} aria-hidden="true">
          {WHO.map((c) => <b key={c} style={{ background: c }} />)}
        </div>
        {mode === "all" && <div className={d.ideaFrame} aria-hidden="true" />}
      </div>
    </Demo>
  );
}
