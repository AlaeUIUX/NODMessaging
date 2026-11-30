"use client";

import { useState } from "react";
import { Demo, HeadTabs, Toggle } from "../kit";
import d from "./demos.module.css";

const FACES = [
  { value: "geist", label: "geist · the app" },
  { value: "outfit", label: "outfit · headlines" },
  { value: "mono", label: "geist mono · notes" },
  { value: "readex", label: "readex pro · arabic" },
] as const;
type Face = (typeof FACES)[number]["value"];

const SAMPLE: Record<Face, { text: string; font: string; size: number; line: number; weight: number; dir?: "rtl"; spacing?: string }> = {
  geist: { text: "Venue moved to Hall B. Chairs go over at 14:00, the caterer knows.", font: "var(--font-geist)", size: 17, line: 22, weight: 400 },
  outfit: { text: "Every group on the same page.", font: "var(--font-outfit)", size: 48, line: 50, weight: 600, spacing: "-.035em" },
  mono: { text: "// for operations · v1.0 · riyadh", font: "var(--font-geist-mono)", size: 14, line: 20, weight: 400 },
  readex: { text: "كل مجموعة على الصفحة نفسها، ولكل شخص صفحته.", font: "var(--font-readex)", size: 28, line: 44, weight: 600, dir: "rtl" },
};

/** Each face at work, with its metrics drawn over it. */
export function Faces() {
  const [face, setFace] = useState<Face>("geist");
  const [guides, setGuides] = useState(true);
  const f = SAMPLE[face];
  return (
    <Demo
      head={<HeadTabs options={FACES} value={face} onChange={setFace} />}
      controls={<><span className={d.spec}>{f.size}/{f.line} · {f.weight}{f.spacing ? ` · ${f.spacing}` : ""}</span><Toggle on={guides} onChange={setGuides}>Show lines</Toggle></>}
      caption={face === "geist" ? "Geist runs the whole app: one face, three weights." : face === "outfit" ? "Outfit for the wordmark and headlines on the site and the store. Never inside the app." : face === "mono" ? "Geist Mono only for the // notes: labels, never sentences." : "Readex Pro for Arabic: geometric like Outfit, with matching weights."}
      stageStyle={{ minHeight: 240 }}
    >
      <p
        key={face}
        className={d.faceSample}
        dir={f.dir}
        data-guides={guides ? "" : undefined}
        style={{ fontFamily: `${f.font}, system-ui, sans-serif`, fontSize: f.size, lineHeight: `${f.line}px`, fontWeight: f.weight, letterSpacing: f.spacing, ["--lh" as string]: `${f.line}px` }}
      >
        {f.text}
      </p>
    </Demo>
  );
}
