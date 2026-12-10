import type { CSSProperties } from "react";
import { RAMP } from "../demos/tokens";
import { Divider, Panel, Panels, Plate, Spec, Version } from "../plate/Plate";
import f from "./foundations.module.css";

/*
 * Typography, as plates: the four faces, each one's specimen, the app's
 * ramp, and the details that keep text steady.
 */

const PART = "Typography";

const OUTFIT: CSSProperties = { fontFamily: "var(--font-outfit), system-ui, sans-serif" };
const GEIST: CSSProperties = { fontFamily: "var(--font-geist), system-ui, sans-serif" };
const MONO: CSSProperties = { fontFamily: "var(--font-geist-mono), ui-monospace, monospace" };
const READEX: CSSProperties = { fontFamily: "var(--font-readex), system-ui, sans-serif" };

const FACES: [string, string, CSSProperties, string, boolean?][] = [
  ["Outfit", "Headlines", { ...OUTFIT, fontWeight: 600, letterSpacing: "-.04em" }, "Aa"],
  ["Geist", "The app", { ...GEIST, fontWeight: 500, letterSpacing: "-.03em" }, "Aa"],
  ["Geist Mono", "Notes", { ...MONO, fontWeight: 400 }, "Aa"],
  ["Readex Pro", "Arabic", { ...READEX, fontWeight: 500 }, "أب", true],
];

const ABC = "abcdefghijklmnopqrstuvwxyz";
const DIGITS = "0123456789";

/** A face's specimen: big letters on the left, the alphabet, figures and weights beside them. */
function Specimen({ font, big, weights, sample }: { font: CSSProperties; big: string; weights: [number, string][]; sample: string }) {
  return (
    <div className={f.specimen}>
      <span className={f.specBig} style={font}>{big}</span>
      <div className={f.specSide}>
        <span className={f.specSample} style={font}>{sample}</span>
        <span className={f.specAbc} style={font}>{ABC.toUpperCase()}<br />{ABC}<br />{DIGITS}</span>
        <span className={f.specWeights}>
          {weights.map(([w, name]) => <span key={w} style={{ ...font, fontWeight: w }}>{name}<Spec>{w}</Spec></span>)}
        </span>
      </div>
    </div>
  );
}

export default function Typography() {
  return (
    <>
      <Divider no="05" title="Typography" />

      <Plate
        no="05.1"
        part={PART}
        title="Typefaces"
        text={<><p>Four faces, one job each. The app itself uses only Geist; the other three belong to the brand around it.</p><p>Outfit and Readex Pro are geometric and round, like the pill. Geist is plain, made for reading at small sizes.</p></>}
      >
        <Panels n={2} ratio="16 / 10">
          {FACES.map(([name, job, style, big, rtl], i) => (
            <Panel key={name} tone={i === 0 ? "dark" : "light"} grain={false} label={<><span>{name}</span><span className={f.chipJob}>{job}</span></>}>
              <span className={f.faceBig} style={style} dir={rtl ? "rtl" : undefined}>{big}</span>
            </Panel>
          ))}
        </Panels>
      </Plate>

      <Plate
        no="05.2"
        part={PART}
        title="Outfit"
        tone="ink"
        text={<><p>For the wordmark (Bold, drawn as outlines) and every headline on the site, the store and in decks.</p><p>Medium or Semibold, tracked tight, in sentence case. Never in capitals, and never inside the app.</p></>}
      >
        <Specimen font={{ ...OUTFIT, letterSpacing: "-.035em" }} big="Aa" sample="Every group on the same page." weights={[[400, "Regular"], [500, "Medium"], [600, "Semibold"], [700, "Bold"]]} />
      </Plate>

      <Plate
        no="05.3"
        part={PART}
        title="Geist"
        text={<><p>The app&apos;s only face, and the one for reading everywhere else: these docs, the site&apos;s paragraphs, the changelog.</p><p>Three weights and nothing heavier. Regular for reading, Medium for small control labels, Semibold for headlines and emphasis.</p></>}
      >
        <Specimen font={{ ...GEIST, letterSpacing: "-.02em" }} big="Aa" sample="Venue moved to Hall B. Chairs go over at 14:00." weights={[[400, "Regular"], [500, "Medium"], [600, "Semibold"]]} />
      </Plate>

      <Plate
        no="05.4"
        part={PART}
        title="The ramp"
        text={<><p>The app follows the iOS text styles, set in Geist, so it sits in the phone like a native app.</p><p>Eleven sizes, each with its own line height. Weight never changes on selection (colour does), so labels never shift.</p></>}
      >
        <div className={f.ramp}>
          {RAMP.map((r) => (
            <div key={r.token} className={f.rampRow}>
              <span className={f.rampSample} style={{ ...GEIST, fontSize: r.size, lineHeight: `${r.line}px`, fontWeight: r.weight }}>
                {r.size >= 20 ? "Same page" : r.token === "headline" ? "Venue crew" : "Venue moved to Hall B"}
              </span>
              <Spec>{r.token}</Spec>
              <Spec>{r.size}/{r.line}{r.weight === 600 ? " · 600" : ""}</Spec>
            </div>
          ))}
        </div>
      </Plate>

      <Plate
        no="05.5"
        part={PART}
        title="Geist Mono"
        tone="ink"
        text={<><p>For notes and labels: plate numbers, versions, a place and a time. Capitals with a little tracking, quiet beside the words they name.</p><p>Labels, never sentences. Code (tokens and values) keeps its own case.</p></>}
      >
        <div className={f.monos}>
          <span className={f.monoBig} style={MONO}>05.5</span>
          <span className={f.monoList}>
            <span><Spec>Note</Spec><span className={f.monoCaps}>{"// for operations"}</span></span>
            <span><Spec>Label</Spec><span className={f.monoCaps}>Version · Light</span></span>
            <span><Spec>Running footer</Spec><span className={f.monoCaps}>05.5 · Typography</span></span>
            <span><Spec>Code</Spec><span className={f.monoCode} style={MONO}>--accent-ink: #1F55CF</span></span>
          </span>
        </div>
      </Plate>

      <Plate
        no="05.6"
        part={PART}
        title="Arabic"
        text={<><p>Readex Pro, in the same weights as Outfit, so English and Arabic sit together on one page.</p><p>A taller line than English at the same size: the marks need the room. Western digits; nod stays in Latin letters.</p></>}
      >
        <div className={f.arabic}>
          <span className={f.arBig} style={READEX} dir="rtl" lang="ar">كل مجموعة على الصفحة نفسها.</span>
          <span className={f.arGloss}>Every group on the same page.</span>
          <span className={f.arRow} dir="rtl" lang="ar" style={READEX}>
            <span style={{ fontWeight: 400 }}>عادي</span>
            <span style={{ fontWeight: 500 }}>متوسط</span>
            <span style={{ fontWeight: 600 }}>شبه عريض</span>
            <span style={{ fontWeight: 700 }}>عريض</span>
          </span>
          <span className={f.arRow} dir="rtl" lang="ar" style={{ ...READEX, fontWeight: 400 }}>نُقل المكان إلى القاعة الثانية · 14:02</span>
        </div>
      </Plate>

      <Plate
        no="05.7"
        part={PART}
        title="Details"
        text={<><p>Small rules that keep text steady while things change.</p><p>Fields on a phone are 16px, so iOS doesn&apos;t zoom the page when one is focused. Browsers draw bold at 700; the app sets it to 600.</p></>}
      >
        <Panels n={3} ratio="4 / 5">
          <Panel label={<Version>Tabular</Version>}>
            <span className={f.figures}>
              {["11:11", "14:02", "09:48", "£1,180"].map((n) => <span key={n} style={GEIST}>{n}</span>)}
            </span>
          </Panel>
          <Panel label={<Version>Balanced</Version>}>
            <span className={f.balance} style={GEIST}>Chairs go over to Hall B at two</span>
          </Panel>
          <Panel label={<Version>Same weight</Version>}>
            <span className={f.seg} style={GEIST}><span>Chats</span><span data-on="">Mind</span><span>Explore</span></span>
          </Panel>
        </Panels>
      </Plate>
    </>
  );
}
