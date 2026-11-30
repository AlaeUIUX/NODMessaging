"use client";

import { useState } from "react";
import { Demo, HeadTabs, Seg } from "../kit";
import d from "./demos.module.css";
import { contrast, tokenValue, type Token } from "./tokens";

const MODES = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;
type Mode = "light" | "dark";

/** A token table: click a value to copy it. */
export function TokenTable({ tokens }: { tokens: Token[] }) {
  const [copied, setCopied] = useState("");
  const copy = async (v: string) => {
    try {
      await navigator.clipboard.writeText(v);
      setCopied(v);
      setTimeout(() => setCopied(""), 1400);
    } catch { /* no clipboard */ }
  };
  return (
    <div className={d.tokens}>
      <div className={d.tokenHead}><span>token</span><span>light</span><span>dark</span></div>
      {tokens.map((t) => (
        <div key={t.name} className={d.tokenRow}>
          <div>
            <code>{t.name}</code>
            <span>{t.role}</span>
          </div>
          {(["light", "dark"] as const).map((m) => (
            <button key={m} type="button" className={d.swatchBtn} onClick={() => copy(t[m])} title={`Copy ${t[m]}`}>
              <i data-mode={m}><b style={{ background: t[m] }} /></i>
              <span>{copied === t[m] ? "copied" : t[m].replace("rgba", "").replace(/\s/g, "")}</span>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

const TEXTS = [
  { value: "--ink", label: "ink" },
  { value: "--ink-2", label: "ink-2" },
  { value: "--ink-3", label: "ink-3" },
  { value: "--accent-ink", label: "accent-ink" },
] as const;
const GROUNDS = [
  { value: "--bg", label: "bg" },
  { value: "--surface", label: "surface" },
  { value: "--fill", label: "fill" },
] as const;

/** Every text colour on every ground, in both modes, with its contrast. */
export function Contrast() {
  const [text, setText] = useState<string>("--ink-3");
  const [ground, setGround] = useState<string>("--surface");
  const [mode, setMode] = useState<Mode>("light");
  const fg = tokenValue(text, mode);
  const bg = tokenValue(ground, mode);
  const r = contrast(fg, bg);
  const grade = r >= 7 ? "AAA" : r >= 4.5 ? "AA" : r >= 3 ? "AA large" : "fails";
  return (
    <Demo
      head={<HeadTabs options={TEXTS} value={text} onChange={setText} />}
      controls={<><Seg label="Ground" options={GROUNDS} value={ground} onChange={setGround} /><Seg label="Mode" options={MODES} value={mode} onChange={setMode} /></>}
      caption="ink-3, the faintest text, passes on the page and on cards in both modes. On a light fill it drops to 4.1:1, so keep it off fills."
      plain
      stageStyle={{ background: bg, transition: "background 220ms" }}
    >
      <div className={d.contrast} style={{ color: fg }}>
        <span className={d.contrastRatio}>{r.toFixed(2)}<small>:1</small></span>
        <span className={d.contrastGrade} data-fail={r < 4.5 ? "" : undefined}>{grade}</span>
        <p>Sara: Venue moved to Hall B · 14:02</p>
        <span className={d.contrastPair}>{fg} on {bg}</span>
      </div>
    </Demo>
  );
}

/** The tokens at work: a chat, in either mode, whatever the page's own theme. */
export function InContext() {
  const [mode, setMode] = useState<Mode>("light");
  const v = (n: string) => tokenValue(n, mode);
  return (
    <Demo
      head={<HeadTabs options={MODES.map((m) => ({ value: m.value, label: m.label.toLowerCase() }))} value={mode} onChange={setMode} />}
      caption="Colour comes from people, not chrome: the only colour on screen is your own messages, and the blue that marks what's new."
      plain
      stageStyle={{ background: v("--bg-sunk"), transition: "background 220ms" }}
    >
      <div className={d.ctx} style={{ background: v("--bg"), color: v("--ink"), boxShadow: `0 0 0 1px ${v("--line-2")}` }}>
        <div className={d.ctxTop} style={{ boxShadow: `inset 0 -1px 0 ${v("--line")}` }}>
          <b>Venue crew</b>
          <span style={{ color: v("--ink-3") }}>Sara, Omar, you</span>
        </div>
        <div className={d.ctxBody}>
          <span className={d.ctxIn} style={{ background: v("--surface"), boxShadow: `0 0 0 1px ${v("--line")}` }}>Venue moved to Hall B</span>
          <span className={d.ctxCard} style={{ background: v("--surface"), boxShadow: `0 0 0 1px ${v("--line")}` }}>
            <small style={{ color: v("--ink-3") }}>Checklist · 2 of 3</small>
            <span><i style={{ background: v("--accent-fill") }}>✓</i>Chairs to Hall B</span>
            <span><i style={{ background: v("--accent-fill") }}>✓</i>Tell the caterer</span>
            <span><i style={{ boxShadow: `inset 0 0 0 1.5px ${v("--line-2")}` }} />Update the map</span>
          </span>
          <span className={d.ctxOut} style={{ background: v("--sent") }}>On it, moving the chairs now</span>
          <span className={d.ctxTime} style={{ color: v("--ink-3") }}>14:02 · Read</span>
        </div>
        <div className={d.ctxBar} style={{ boxShadow: `inset 0 1px 0 ${v("--line")}` }}>
          <span style={{ background: v("--fill"), color: v("--ink-3") }}>Message</span>
          <b style={{ background: v("--accent") }}>↑</b>
        </div>
      </div>
    </Demo>
  );
}
