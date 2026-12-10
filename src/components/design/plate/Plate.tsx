import type { CSSProperties, ReactNode } from "react";
import { NodLockup } from "@/components/brand/NodMark";
import { slugify } from "../pages";
import p from "./plate.module.css";

/**
 * A plate: one page of the brand guidelines, one idea on it. White paper
 * (or ink), the small lockup top left, the title and two or three sentences
 * of why centred on the left, the specimen centred on the right, a running
 * footer with the plate's number. Crop marks at the corners, as on a printed
 * sheet.
 *
 * Grid lines only where they show something (construction, the field), and
 * only behind the specimen, never behind words. Grain only on ink.
 *
 * Each plate is a section with an h2, so it shows in "On this page".
 */

export type PlateTone = "paper" | "ink";

export function Plate({
  no,
  title,
  tone = "paper",
  text,
  children,
  part = "Logo",
  below,
  grid,
  bleed,
  id,
}: {
  /** "03.1": the part, then the plate. */
  no: string;
  title: string;
  tone?: PlateTone;
  /** The why: two or three short sentences, beside the specimen. */
  text?: ReactNode;
  /** The specimen, centred in the right-hand two thirds. */
  children?: ReactNode;
  part?: string;
  /** Controls under the sheet (a demo's tabs and toggles), outside the artwork. */
  below?: ReactNode;
  /** Hairline columns behind the specimen: only when they show something. */
  grid?: boolean;
  /** Something that fills the whole sheet behind everything (the dot field). Fades out under the words. */
  bleed?: ReactNode;
  id?: string;
}) {
  return (
    <section id={id ?? slugify(title)} className={p.plate}>
      <div className={p.sheet} data-tone={tone}>
        {tone === "ink" && <div className={p.grain} aria-hidden="true" />}
        {bleed && <div className={p.bleed} aria-hidden="true">{bleed}</div>}

        <header className={p.top}>
          <NodLockup height={13} title="nod" />
        </header>

        <div className={p.body}>
          <div className={p.words}>
            <h2 className={p.title}>{title}</h2>
            {text && <div className={p.text}>{text}</div>}
          </div>
          {children && (
            <div className={p.art}>
              {grid && <div className={p.cols} aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i} />)}</div>}
              {children}
            </div>
          )}
        </div>

        <footer className={p.foot} aria-hidden="true">
          <span>{no}</span>
          <span>{part} — {title}</span>
          <i className={p.rule} />
          <span>nod brand guidelines</span>
        </footer>
      </div>
      <i className={p.crops} aria-hidden="true" />
      {below && <div className={p.below}>{below}</div>}
    </section>
  );
}

/** A section's opening plate: "nod \ Logo", nothing else. */
export function Divider({ no, title, tone = "paper", id }: { no: string; title: string; tone?: PlateTone; id?: string }) {
  return (
    <section id={id ?? slugify(title)} className={`${p.plate} ${p.dividerPlate}`}>
      <div className={p.sheet} data-tone={tone}>
        {tone === "ink" && <div className={p.grain} aria-hidden="true" />}
        <div className={p.divider}>
          <NodLockup height={56} />
          <i className={p.slash} aria-hidden="true" />
          <h2 className={p.dividerTitle}>{title}</h2>
        </div>
        <footer className={p.foot} aria-hidden="true">
          <span>{no}</span>
          <span>{title}</span>
          <i className={p.rule} />
          <span>nod brand guidelines</span>
        </footer>
      </div>
      <i className={p.crops} aria-hidden="true" />
    </section>
  );
}

/**
 * A panel inside a plate, as on the Psych Mind slides: a rounded tile in
 * light, dark or texture (graphite light and grain), the specimen centred,
 * and a small "Version · Light" chip in its corner.
 */
export function Panel({ tone = "light", label, children, style, grain = tone !== "light", className }: { tone?: "light" | "dark" | "texture"; label?: ReactNode; children: ReactNode; style?: CSSProperties; grain?: boolean; className?: string }) {
  return (
    <figure className={`${p.panel} ${className ?? ""}`} data-tone={tone} style={style}>
      {grain && <div className={p.grain} aria-hidden="true" />}
      <div className={p.panelArt}>{children}</div>
      {label && <figcaption className={p.chip}>{label}</figcaption>}
    </figure>
  );
}

/** Panels side by side, filling the specimen's width. */
export function Panels({ children, n, ratio }: { children: ReactNode; n?: number; ratio?: string }) {
  return <div className={p.panels} style={{ ["--n" as string]: n, ["--ar" as string]: ratio }}>{children}</div>;
}

/** "Version" and its value, for a panel's chip. */
export function Version({ children }: { children: ReactNode }) {
  return <><span className={p.chipKey}>Version</span>{children}</>;
}

/** Mono capitals, for specs on a plate ("u = 85 · x-height 0.92u"). */
export function Spec({ children }: { children: ReactNode }) {
  return <span className={p.spec}>{children}</span>;
}

export { p as plateStyles };
