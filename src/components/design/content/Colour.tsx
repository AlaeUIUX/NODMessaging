import type { CSSProperties, ReactNode } from "react";
import { NodLockup, NodMark } from "@/components/brand/NodMark";
import { TokenTable } from "../demos/ColourDemos";
import { ACCENTS, contrast, NEUTRALS, tokenValue } from "../demos/tokens";
import { Section } from "../kit";
import Copy from "../plate/Copy";
import { Divider, Panel, Panels, Plate, Spec, Version } from "../plate/Plate";
import f from "./foundations.module.css";

/*
 * Colour, as plates: the brand's mono scale and its light and grain first,
 * then the app's own tokens (stone and one blue), their contrast, and what
 * never to do. Every swatch copies its value.
 */

const PART = "Colour";

/** The brand's scale, sampled from the logo artwork (brand book, part 3). */
const MONO: [string, string, string][] = [
  ["Night", "#0A0A0A", "Grounds, ink"],
  ["Graphite", "#181818", "Dark panels"],
  ["Shadow", "#252525", "Light's edge"],
  ["Steel", "#474747", "Lines on ink"],
  ["Haze", "#6A6A6A", "Notes on ink"],
  ["Silver", "#B0B4B7", "Notes on paper"],
  ["Paper", "#F5F5F5", "Light panels"],
  ["White", "#FFFFFF", "The page"],
];

const RATIO: [string, number, string][] = [
  ["Night", 50, "#0A0A0A"],
  ["White", 30, "#FFFFFF"],
  ["Dark greys", 12, "#252525"],
  ["Light greys", 8, "#8A8A8A"],
];

const LIGHT = "radial-gradient(90% 80% at 10% 115%, #4A4A4A 0%, #262626 32%, #0A0A0A 68%)";
const RIM = "inset 0 0 0 1px rgba(255, 255, 255, .08)";

type Mode = "light" | "dark";
const v = (name: string, mode: Mode) => tokenValue(name, mode);
/** "rgba(255,255,255,.08)" reads as "white 8%". */
const short = (c: string) => {
  const m = c.match(/^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/);
  return m ? `${m[1] === "255" ? "white" : `rgb ${m[1]} ${m[2]} ${m[3]}`} ${Math.round(+m[4] * 100)}%` : c;
};

/** A small chat in the app's tokens: what the blue is for. */
function Chat({ mode }: { mode: Mode }) {
  return (
    <div className={f.chat} style={{ background: v("--bg", mode), color: v("--ink", mode) }}>
      <span className={f.chatIn} style={{ background: v("--surface", mode), boxShadow: `0 0 0 1px ${v("--line", mode)}` }}>Venue moved to Hall B</span>
      <span className={f.chatCard} style={{ background: v("--surface", mode), boxShadow: `0 0 0 1px ${v("--line", mode)}` }}>
        <small style={{ color: v("--ink-3", mode) }}>Checklist · 2 of 3</small>
        <span><i style={{ background: v("--accent-fill", mode) }}>✓</i>Chairs to Hall B</span>
        <span><i style={{ boxShadow: `inset 0 0 0 1.5px ${v("--line-2", mode)}` }} />Update the map</span>
      </span>
      <span className={f.chatOut} style={{ background: v("--sent", mode) }}>On it, moving them now</span>
      <span className={f.chatTime} style={{ color: v("--ink-3", mode) }}>14:02 · <b style={{ color: v("--accent-ink", mode) }}>Read</b></span>
      <span className={f.chatBar}>
        <span style={{ background: v("--fill", mode), color: v("--ink-3", mode) }}>Message</span>
        <b style={{ background: v("--accent", mode) }}>↑</b>
      </span>
    </div>
  );
}

const TEXTS = ["--ink", "--ink-2", "--ink-3", "--accent-ink"];
const GROUNDS = ["--bg", "--surface", "--fill"];

/** Every text colour on every ground, with its contrast ratio. */
function ContrastGrid({ mode }: { mode: Mode }) {
  return (
    <div className={f.cgrid}>
      <span />
      {GROUNDS.map((g) => <Spec key={g}>{g.slice(2)}</Spec>)}
      {TEXTS.map((t) => (
        <div key={t} className={f.crow}>
          <Spec>{t.slice(2)}</Spec>
          {GROUNDS.map((g) => {
            const r = contrast(v(t, mode), v(g, mode));
            return (
              <span key={g} className={f.cell} style={{ background: v(g, mode), color: v(t, mode) }} data-low={r < 4.5 ? "" : undefined}>
                <b>Aa</b>
                <small>{r.toFixed(1)}</small>
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Avoid({ label, children, style }: { label: string; children: ReactNode; style?: CSSProperties }) {
  return <Panel label={<><span className={f.cross}>✕</span>{label}</>} style={style}>{children}</Panel>;
}

export default function Colour() {
  return (
    <>
      {/* ---------------------------------------------------------------- Brand */}
      <Divider no="04" title="Colour" />

      <Plate
        no="04.1"
        part={PART}
        title="Mono"
        text={<><p>The brand is black and white, and the greys between them. No hero colour: nothing to clash with the photos, collections and people that fill the app.</p><p>Click a swatch to copy it.</p></>}
      >
        <div className={f.strips}>
          {MONO.map(([name, hex, use]) => (
            <Copy key={hex} value={hex} className={f.strip} style={{ background: hex, color: parseInt(hex.slice(1, 3), 16) > 128 ? "#0A0A0A" : "#FFFFFF" }}>
              <b>{name}</b>
              <span className={f.stripUse}>{use}</span>
              <span className={f.val}>{hex}</span>
            </Copy>
          ))}
        </div>
      </Plate>

      <Plate
        no="04.2"
        part={PART}
        title="Ratio"
        text={<><p>About half night and a third white. The greys are for depth and quiet words, never for decoration.</p><p>When something must stand out, it goes darker or catches the light. It doesn&apos;t change colour.</p></>}
      >
        <div className={f.ratio}>
          <div className={f.ratioBar}>
            {RATIO.map(([name, n, hex]) => <span key={name} style={{ flex: n, background: hex }} />)}
          </div>
          <div className={f.ratioKeys}>
            {RATIO.map(([name, n, hex]) => (
              <span key={name}><i style={{ background: hex }} /><b>{n}%</b><Spec>{name}</Spec></span>
            ))}
          </div>
        </div>
      </Plate>

      <Plate
        no="04.3"
        part={PART}
        title="Light and grain"
        tone="ink"
        text={<><p>Depth comes from light, not hue. Every dark ground is night, lit softly from below left, with film grain over it.</p><p>The grain sits under words and marks, so they stay sharp.</p></>}
      >
        <Panels n={3} ratio="3 / 4">
          <Panel tone="dark" grain={false} style={{ background: "#0A0A0A", boxShadow: RIM }} label={<Version>01 · Night</Version>}><NodMark height={30} /></Panel>
          <Panel tone="dark" grain={false} style={{ background: LIGHT, boxShadow: RIM }} label={<Version>02 · Light</Version>}><NodMark height={30} /></Panel>
          <Panel tone="dark" style={{ background: LIGHT, boxShadow: RIM }} label={<Version>03 · Grain</Version>}><NodMark height={30} /></Panel>
        </Panels>
        <div className={f.recipe}>
          <Spec>Night #0A0A0A</Spec>
          <Spec>Light · radial from below left · #4A4A4A to night</Spec>
          <Spec>Grain · fractal noise · overlay · 28%</Spec>
        </div>
      </Plate>

      {/* --------------------------------------------------------------- In the app */}
      <Divider no="04" title="In the app" tone="ink" />

      <Plate
        no="04.4"
        part={PART}
        title="Stone"
        text={<><p>Inside the app the greys warm up: one stone scale, ten steps, each with a job. Pages sit on bg, cards rise to surface, text comes in three strengths.</p><p>Dark is a warm near-black, lifted off pure black, so cards don&apos;t float on a void.</p></>}
      >
        <div className={f.modes}>
          {(["light", "dark"] as const).map((mode) => (
            <Panel key={mode} tone={mode === "light" ? "light" : "dark"} grain={false} style={{ background: v("--bg", mode), color: v("--ink", mode) }} label={<Version>{mode === "light" ? "Light" : "Dark"}</Version>}>
              <div className={f.tokens}>
                {NEUTRALS.map((t) => (
                  <Copy key={t.name} value={t[mode]} className={f.token}>
                    <i style={{ background: t[mode], boxShadow: `inset 0 0 0 1px ${v("--line-2", mode)}` }} />
                    <code>{t.name}</code>
                    <span className={f.val}>{short(t[mode])}</span>
                  </Copy>
                ))}
              </div>
            </Panel>
          ))}
        </div>
      </Plate>

      <Plate
        no="04.5"
        part={PART}
        title="One blue"
        text={<><p>The app has one colour: a blue for what&apos;s yours and what&apos;s next. Your messages, the Send button, links, a ticked box.</p><p>In dark, blue words lift to a lighter blue so they read; shapes with white on them keep the deeper one.</p></>}
      >
        <div className={f.modes}>
          {(["light", "dark"] as const).map((mode) => (
            <Panel key={mode} tone={mode === "light" ? "light" : "dark"} grain={false} style={{ background: v("--bg-sunk", mode) }} label={<Version>{mode === "light" ? "Light" : "Dark"}</Version>}>
              <Chat mode={mode} />
            </Panel>
          ))}
        </div>
        <div className={f.blues}>
          {ACCENTS.filter((t) => !t.name.includes("soft") && t.name !== "--sent").map((t) => (
            <Copy key={t.name} value={t.light} className={f.blue}>
              <i style={{ background: t.light }} /><i style={{ background: t.dark }} />
              <code>{t.name}</code>
            </Copy>
          ))}
        </div>
      </Plate>

      <Plate
        no="04.6"
        part={PART}
        title="Contrast"
        text={<><p>Every text colour on every ground, in both modes. Body text is ink; ink-3 is the faintest the app uses for words.</p><p>Ratios under 4.5:1 are marked. ink-3 is one of them on a fill, so keep it off fills.</p></>}
      >
        <div className={f.modes}>
          {(["light", "dark"] as const).map((mode) => (
            <Panel key={mode} tone={mode === "light" ? "light" : "dark"} grain={false} style={{ aspectRatio: "auto" }} label={<Version>{mode === "light" ? "Light" : "Dark"}</Version>}>
              <ContrastGrid mode={mode} />
            </Panel>
          ))}
        </div>
      </Plate>

      {/* --------------------------------------------------------------- Guidelines */}
      <Divider no="04" title="Guidelines" />

      <Plate
        no="04.7"
        part={PART}
        title="Things to avoid"
        text={<><p>Colour comes from people, not chrome. The interface stays quiet so their photos, collections and messages carry it.</p><p>Use the token, never the value: a hex in a component is a bug.</p></>}
      >
        <Panels n={3} ratio="16 / 11">
          <Avoid label="Blue in the brand"><span style={{ color: "#2F6BE0", display: "inline-flex" }}><NodLockup height={28} /></span></Avoid>
          <Avoid label="Colour for status">
            <span className={f.statuses}><span style={{ background: "#DCFCE7", color: "#15803D" }}>Done</span><span style={{ background: "#FEF3C7", color: "#B45309" }}>Pending</span></span>
          </Avoid>
          <Avoid label="Red as a badge">
            <span className={f.badge}>Chairs<b>New</b></span>
          </Avoid>
          <Avoid label="Colour on chrome">
            <span className={f.chrome}><b>Venue crew</b><span>Sara, Omar, you</span></span>
          </Avoid>
          <Avoid label="Cool greys" style={{ background: "#E4E9F0" }}>
            <span className={f.coolBubble}>Venue moved to Hall B</span>
          </Avoid>
          <Avoid label="Pure black" style={{ background: "#000000" }}>
            <span className={f.coolBubble} style={{ background: "#111111", color: "#FFFFFF", boxShadow: "none" }}>Venue moved to Hall B</span>
          </Avoid>
        </Panels>
      </Plate>

      <Section title="All tokens">
        <p>The app&apos;s tokens, with what each one is for. Click a value to copy it.</p>
        <TokenTable tokens={NEUTRALS} />
        <TokenTable tokens={ACCENTS} />
      </Section>
    </>
  );
}
