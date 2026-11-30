import type { CSSProperties, ReactNode } from "react";
import DotReveal from "@/components/brand/DotReveal";
import { slugify } from "./pages";
import s from "./docs.module.css";

/** A chapter of a page: its heading feeds "On this page". */
export function Section({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section id={id ?? slugify(title)} className={s.section}>
      <h2 className={s.h2}>{title}</h2>
      {children}
    </section>
  );
}

/** A small mono label, in capitals. With code, it names a token and keeps the case it is typed in. */
export function Note({ children, style, code }: { children: ReactNode; style?: CSSProperties; code?: boolean }) {
  return <span className={code ? `${s.note} ${s.noteCode}` : s.note} style={style}>{children}</span>;
}

export function Code({ children }: { children: ReactNode }) {
  return <code className={s.code}>{children}</code>;
}

/** The framed canvas every demo sits in: labels on top, the stage, controls below, a caption under it. */
export function Demo({
  head,
  controls,
  caption,
  wide,
  plain,
  stageStyle,
  children,
}: {
  head?: ReactNode;
  controls?: ReactNode;
  caption?: ReactNode;
  wide?: boolean;
  /** No dot grid behind the stage. */
  plain?: boolean;
  stageStyle?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <figure className={`${s.demo} ${wide ? s.demoWide : ""}`}>
      <div className={s.demoRing}>
        {head && <div className={s.demoHead}>{head}</div>}
        <div className={`${s.demoStage} ${plain ? s.plainStage : ""}`} style={stageStyle}>
          {!plain && <DotReveal />}
          {children}
        </div>
        {controls && <div className={s.demoControls}>{controls}</div>}
      </div>
      {caption && <figcaption className={s.demoCaption}>{caption}</figcaption>}
    </figure>
  );
}

/** Tabs in a demo's head: mono labels, one pressed. */
export function HeadTabs<T extends string>({ options, value, onChange }: { options: readonly { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "px",
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  const id = `sl-${slugify(label)}`;
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className={s.slider}>
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{format ? format(value) : `${value}${unit}`}</output>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ ["--pct" as string]: `${pct}%` }}
      />
    </div>
  );
}

export function Seg<T extends string>({ options, value, onChange, label }: { options: readonly { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className={s.seg} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <button type="button" className={s.toggle} aria-pressed={on} onClick={() => onChange(!on)}>
      <i>{on && <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 5.2 4.1 7.2 8 3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>}</i>
      {children}
    </button>
  );
}

/** Write / Not, side by side. */
export function Pair({ yes, no }: { yes: ReactNode; no: ReactNode }) {
  return (
    <div className={s.pair}>
      <div className={s.yes}><span className={s.lab}>{"// write"}</span>{yes}</div>
      <div className={s.no}><span className={s.lab}>{"// not"}</span>{no}</div>
    </div>
  );
}

/** The outer ring and the card inside it. */
export function Card({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={s.ring} style={style}>
      <div className={`${s.card} ${className ?? ""}`}>{children}</div>
    </div>
  );
}

export function Tile({ note, title, children }: { note?: string; title: string; children: ReactNode }) {
  return (
    <Card className={s.tile}>
      {note && <span className={s.note}>{note}</span>}
      <h4>{title}</h4>
      <p>{children}</p>
    </Card>
  );
}

export { s as docStyles };
