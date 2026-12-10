import type { CSSProperties, ReactNode } from "react";
import { NodMark } from "@/components/brand/NodMark";
import { AppIcon } from "../plate/Mockups";
import { Divider, Panel, Plate, Spec, Version } from "../plate/Plate";
import f from "./foundations.module.css";

/*
 * Shape, as plates: the pill the mark gives everything round-ended, the
 * radius scale, where each radius goes, concentric corners, and what never
 * to do.
 */

const PART = "Shape";

const RADII: [string, number, number, string][] = [
  ["--r-xs", 8, 44, "Checkboxes, joined bubble corners"],
  ["--r-sm", 12, 56, "Fields, small tiles"],
  ["--r-md", 16, 68, "Buttons, rows"],
  ["--r-lg", 20, 80, "Bubbles, cards, menus"],
  ["--r-xl", 28, 96, "Sheets"],
  ["--r-pill", 999, 48, "Chips, the composer"],
];

/** One piece of the app, at its own radius, with its token beside it. */
function Piece({ token, children }: { token: string; children: ReactNode }) {
  return <div className={f.piece}>{children}<Spec>{token}</Spec></div>;
}

/** A box inside a box: concentric when the outer radius is the inner plus the space between. */
function Nest({ inner, pad, outer }: { inner: number; pad: number; outer: number }) {
  return (
    <span className={f.nest} style={{ padding: pad, borderRadius: outer }}>
      <span className={f.nestIn} style={{ borderRadius: inner }} />
      <span className={f.nestOuter}><Spec>{outer / 3}px</Spec></span>
      <span className={f.nestInner} style={{ top: pad + 10, left: pad + 12 }}><Spec>{inner / 3}px</Spec></span>
    </span>
  );
}

function Avoid({ label, children, style }: { label: string; children: ReactNode; style?: CSSProperties }) {
  return <Panel label={<><span className={f.cross}>✕</span>{label}</>} style={{ aspectRatio: "16 / 10", ...style }}>{children}</Panel>;
}

export default function Shape() {
  return (
    <>
      <Divider no="06" title="Shape" />

      <Plate
        no="06.1"
        part={PART}
        title="The pill"
        text={<><p>nod&apos;s shape is the pill from the mark: a message with round ends.</p><p>Anything round-ended in the app is that pill, at full radius: the composer, chips, the switch. Everything else takes a corner from the scale.</p></>}
      >
        <div className={f.pill}>
          <NodMark height={64} />
          <span className={f.pillArrow} aria-hidden="true" />
          <div className={f.pillUses}>
            <span className={f.composer}><span>Message</span><b>↑</b></span>
            <span className={f.chips}><span>All</span><span data-on="">Unread</span><span>Groups</span></span>
            <span className={f.switch}><i /></span>
          </div>
        </div>
      </Plate>

      <Plate
        no="06.2"
        part={PART}
        title="The radius scale"
        text={<><p>Six radii for everything inside the app. Small things get small corners; the bigger and higher something is, the rounder it gets.</p><p>Pick from the scale, never a radius in between.</p></>}
      >
        <div className={f.radii}>
          {RADII.map(([token, r, size, use]) => (
            <div key={token} className={f.radius}>
              <span className={f.radiusBox} style={{ width: token === "--r-pill" ? 80 : size, height: size, borderRadius: Math.min(r, size / 2) }} />
              <b>{r === 999 ? "Pill" : `${r}px`}</b>
              <Spec>{token}</Spec>
              <span className={f.radiusUse}>{use}</span>
            </div>
          ))}
        </div>
      </Plate>

      <Plate
        no="06.3"
        part={PART}
        title="Where each goes"
        text={<><p>The pieces of the app, each at its own radius.</p><p>A bubble&apos;s corner next to another from the same person drops to xs, so a run of messages reads as one.</p></>}
      >
        <Panel className={f.sheetPanel} style={{ width: "100%", aspectRatio: "4 / 3" }}>
          <div className={f.sheet}>
            <Piece token="--r-xl · 28"><span className={f.grab} /></Piece>
            <Piece token="--r-sm · 12"><span className={f.field}>Task name</span></Piece>
            <Piece token="--r-xs · 8"><span className={f.check}><i>✓</i>Chairs to Hall B</span></Piece>
            <Piece token="--r-lg · 20"><span className={f.bubbles}><span>Venue moved</span><span>to Hall B</span></span></Piece>
            <Piece token="--r-md · 16"><span className={f.button}>Add task</span></Piece>
          </div>
        </Panel>
      </Plate>

      <Plate
        no="06.4"
        part={PART}
        title="Concentric corners"
        text={<><p>When one rounded thing sits inside another, the outer radius is the inner radius plus the space between them: a 12px field, 8px inside a card, makes the card 20px.</p><p>Then the two curves run parallel and the gap stays even all the way round. Here three times life size.</p></>}
      >
        <div className={f.modes}>
          <Panel style={{ aspectRatio: "4 / 3" }} label={<Version>12 + 8 = 20</Version>}><Nest inner={36} pad={24} outer={60} /></Panel>
          <Panel style={{ aspectRatio: "4 / 3" }} label={<><span className={f.cross}>✕</span>The same radius twice</>}><Nest inner={36} pad={24} outer={36} /></Panel>
        </div>
      </Plate>

      <Divider no="06" title="Guidelines" tone="ink" />

      <Plate
        no="06.5"
        part={PART}
        title="Things to avoid"
        text={<><p>Corners come from the scale and nest concentrically. Pictures and the icon follow their own rules.</p><p>Photos in Explore are square-cornered, edge to edge, so the wall scrolls as one surface. The icon takes the platform&apos;s own mask.</p></>}
      >
        <div className={f.modes}>
          <Avoid label="A radius between steps"><span className={f.radiusBox} style={{ width: 80, height: 80, borderRadius: 14 }} /></Avoid>
          <Avoid label="Rounding the icon yourself"><span className={f.roundIcon}><AppIcon size={64} /></span></Avoid>
          <Avoid label="Rounded photos in Explore">
            <span className={f.photos}>{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} />)}</span>
          </Avoid>
          <Avoid label="Square bubbles"><span className={f.bubbles} data-square=""><span>Venue moved</span><span>to Hall B</span></span></Avoid>
        </div>
      </Plate>
    </>
  );
}
