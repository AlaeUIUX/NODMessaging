import type { CSSProperties, ReactNode } from "react";
import { MARK_PATH, NodLockup, NodMark, NodStacked } from "@/components/brand/NodMark";
import { ConstructionPlate } from "../demos/LogoDemos";
import DotField from "../plate/DotField";
import { AppIcon, Browser, HomeScreen, LockScreen, Notification, Splash } from "../plate/Mockups";
import { Divider, Panel, Panels, Plate, Spec, Version } from "../plate/Plate";
import l from "./logo.module.css";

/*
 * The logo, as a set of plates, in sections the way a brand deck is split:
 * the logo (how it was made, what it means, its versions, its construction),
 * the pattern it makes, the assets cut from it, where it's used, and what
 * never to do. Mono only; grid lines and the field only behind specimens.
 */

const PILL_ONLY = "M42.5 0H83.5A42.5 42.5 0 0 1 83.5 85H42.5A42.5 42.5 0 0 1 42.5 0Z";

const MISUSE: [string, CSSProperties, "word" | "busy" | null][] = [
  ["Stretch it", { transform: "scaleX(1.4)" }, null],
  ["Colour it", { color: "#E8590C" }, null],
  ["Tilt it", { transform: "rotate(-12deg)" }, null],
  ["Add effects", { filter: "drop-shadow(0 6px 8px rgba(47,107,224,.6))", color: "#2F6BE0" }, null],
  ["Change the font", {}, "word"],
  ["Busy ground", {}, "busy"],
];

/** One step of making the mark, drawn at 0..126 × 0..85. */
function Step({ n, label, children }: { n: number; label: string; children: ReactNode }) {
  return (
    <div className={l.step}>
      <svg viewBox="-4 -4 134 93" className={l.stepArt} aria-hidden="true">{children}</svg>
      <span className={l.stepLabel}><Spec>{`0${n}`}</Spec>{label}</span>
    </div>
  );
}

export default function Logo() {
  return (
    <>
      {/* ---------------------------------------------------------------- Logo */}
      <Divider no="03" title="Logo" />

      <Plate
        no="03.1"
        title="Steps of creation"
        text={<><p>The mark starts as a pill: a chat bubble with nothing in it yet.</p><p>Three dots go on its centre line, 24 units apart, the way a chat shows someone typing. Cut through, they become the mark. The word sits beside it, its x-height matched to the pill.</p></>}
      >
        <Panel label={<Version>Steps of creation</Version>} style={{ width: "100%", aspectRatio: "16 / 10" }}>
          <div className={l.steps}>
            <Step n={1} label="Base pill"><path d={PILL_ONLY} fill="none" stroke="currentColor" strokeWidth="2.5" /></Step>
            <Step n={2} label="Three dots">
              <path d={PILL_ONLY} fill="none" stroke="currentColor" strokeWidth="2.5" />
              {[39, 63, 87].map((x) => <circle key={x} cx={x} cy={42.5} r={6.5} fill="currentColor" />)}
            </Step>
            <Step n={3} label="Cut through"><path d={MARK_PATH} fill="currentColor" fillRule="evenodd" /></Step>
          </div>
          <div className={l.stepFinal}><NodLockup height={46} /><Spec>04 · With the word</Spec></div>
        </Panel>
      </Plate>

      <Plate
        no="03.2"
        title="Meaning"
        tone="ink"
        text={<><p>The pill is a message. The three dots are the moment someone is typing: the smallest sign that a group is talking, and that someone is about to say something.</p><p>nod is where groups get on the same page. The mark is the second before they do.</p></>}
      >
        <div className={l.meaning}>
          <span className={l.markBox}>
            <NodMark height={140} />
            <span className={l.callout} data-at="pill"><Spec>The pill · a message</Spec><i /></span>
            <span className={l.callout} data-at="dots"><i /><Spec>Three dots · someone typing</Spec></span>
          </span>
        </div>
      </Plate>

      <Plate
        no="03.3"
        title="Horizontal lockup"
        text={<><p>The mark and the word side by side: the default, for anything that introduces nod.</p><p>The website, the store, decks, the top of every page.</p></>}
      >
        <Panels n={2}>
          <Panel label={<Version>Light</Version>}><NodLockup height={40} /></Panel>
          <Panel tone="dark" label={<Version>Dark</Version>}><NodLockup height={40} /></Panel>
        </Panels>
      </Plate>

      <Plate
        no="03.4"
        title="Mark only"
        text={<><p>Where nod is already named: the app icon, avatars, the favicon, a sticker.</p><p>Black on light, white on dark or on texture. Never in a colour.</p></>}
      >
        <Panels n={3} ratio="3 / 4">
          <Panel label={<Version>Standard</Version>}><NodMark height={40} /></Panel>
          <Panel tone="dark" label={<Version>Reversed</Version>}><NodMark height={40} /></Panel>
          <Panel tone="texture" label={<Version>On texture</Version>}><NodMark height={40} /></Panel>
        </Panels>
      </Plate>

      <Plate
        no="03.5"
        title="Stacked lockup"
        text={<><p>The mark centred above the word, 0.35u between them.</p><p>For square places: a profile, a sticker, a splash with room above and below.</p></>}
      >
        <Panels n={2}>
          <Panel label={<Version>Light</Version>}><NodStacked height={92} /></Panel>
          <Panel tone="dark" label={<Version>Dark</Version>}><NodStacked height={92} /></Panel>
        </Panels>
      </Plate>

      <Plate
        no="03.6"
        title="Wordmark"
        text={<><p>nod in Outfit Bold, drawn as outlines, always lowercase, even at the start of a sentence.</p><p>For running headers and footers, and anywhere the mark would sit too small.</p></>}
      >
        <Panels n={2}>
          <Panel label={<Version>Light</Version>}><NodLockup height={46} wordOnly /></Panel>
          <Panel tone="dark" label={<Version>Dark</Version>}><NodLockup height={46} wordOnly /></Panel>
        </Panels>
      </Plate>

      <ConstructionPlate />

      <Plate
        no="03.8"
        title="Space and size"
        text={<><p>Keep 0.5u clear on every side.</p><p>The lockup no narrower than 96px; the mark no shorter than 24px. Below that, the micro mark: the same pill with larger dots, so they don&apos;t vanish.</p></>}
      >
        <div className={l.space}>
          <span className={l.clear}><NodLockup height={72} /><i className={l.u}>0.5u</i></span>
          <div className={l.ladder}>
            {[40, 32, 24].map((h) => (
              <span key={h}><span className={l.rung}><NodMark height={h} /></span><Spec>{h}px</Spec></span>
            ))}
            <span className={l.ladderGap} aria-hidden="true" />
            {[20, 16].map((h) => (
              <span key={h}><span className={l.rung}><NodMark height={h} /></span><Spec>{h} · micro</Spec></span>
            ))}
            <span className={l.ladderGap} aria-hidden="true" />
            <span><span className={l.rung}><NodLockup height={28} /></span><Spec>96px · lockup</Spec></span>
          </div>
        </div>
      </Plate>

      {/* ------------------------------------------------------------- Pattern */}
      <Divider no="03" title="Pattern" tone="ink" />

      <Plate
        no="03.9"
        title="The dot field"
        tone="ink"
        bleed={<DotField pitch={9} r={1} alpha={.26} mark={{ x: .69, y: .5, m: 9, typing: true }} label="A field of fine dots that stops around a pill, leaving the mark's three dots inside" />}
        text={<><p>nod&apos;s pattern is made of the mark&apos;s own dots, on a step that divides the space between them, so the mark always lands on the field.</p><p>Here the field stops around a pill and leaves its three dots: the mark, by absence.</p></>}
      />

      <Plate
        no="03.10"
        title="Lines"
        tone="ink"
        bleed={<DotField pitch={9} r={1} alpha={.16} lines={{ seed: 11, from: .44 }} label="Rows of brighter dots from the left and right, like a conversation" />}
        text={<><p>Rows of brighter dots, from the left and from the right, like a thread of messages.</p><p>A quiet way to carry information, or a texture behind words, never under them.</p></>}
      />

      {/* -------------------------------------------------------------- Assets */}
      <Divider no="03" title="Assets" />

      <Plate
        no="03.11"
        title="App icon"
        text={<><p>The mark, white, on near-black: the pill spans 56% of the icon, centred.</p><p>Every version comes from that one drawing. Below 24px, the favicon uses the micro mark.</p></>}
      >
        <Panels n={3} ratio="1 / 1">
          <Panel label={<Version>iOS</Version>}><AppIcon size={76} /></Panel>
          <Panel tone="dark" label={<Version>On dark</Version>}><AppIcon size={76} /></Panel>
          <Panel label={<Version>Favicon</Version>}>
            <span className={l.favs}><span className={l.fav32}><NodMark height={13} micro /></span><span className={l.fav16}><NodMark height={7} micro /></span></span>
          </Panel>
        </Panels>
      </Plate>

      <Plate
        no="03.12"
        title="Avatars"
        text={<><p>nod&apos;s own profile picture, wherever it posts: the mark in a circle, at every size it&apos;s shown.</p><p>White on near-black on light grounds; the reverse on dark ones.</p></>}
      >
        <Panels n={2}>
          <Panel label={<Version>Light ground</Version>}>
            <span className={l.avatars}>{[64, 44, 30, 20].map((s) => <span key={s} className={l.avatar} style={{ width: s, height: s }}><NodMark height={s * .36} micro={s < 30} /></span>)}</span>
          </Panel>
          <Panel tone="dark" label={<Version>Dark ground</Version>}>
            <span className={l.avatars}>{[64, 44, 30, 20].map((s) => <span key={s} className={`${l.avatar} ${l.avatarLight}`} style={{ width: s, height: s }}><NodMark height={s * .36} micro={s < 30} /></span>)}</span>
          </Panel>
        </Panels>
      </Plate>

      {/* -------------------------------------------------------- Applications */}
      <Divider no="03" title="Applications" />

      <Plate
        no="03.13"
        title="Notification"
        text={<><p>Most people meet nod in a notification: the icon, who, what, and where a tap goes.</p><p>The title says who and what. The body says where, and what to do. Nothing else.</p></>}
      >
        <div className={l.notify}>
          <LockScreen width={160} />
          <div className={l.notifyDetail}>
            <Notification title="Reema wants to edit" body="German · Tap to answer" scale={.92} />
            <span className={l.notifyKeys}>
              <Spec>Icon · the mark on near-black</Spec>
              <Spec>Title · who, and what</Spec>
              <Spec>Body · where, and the action</Spec>
            </span>
          </div>
        </div>
      </Plate>

      <Plate
        no="03.14"
        title="Opening the app"
        tone="ink"
        text={<><p>From the home screen to the app: the icon, then black with the mark in the middle, then the chats.</p><p>The splash shows nothing else. No words, no motion beyond the dots.</p></>}
      >
        <div className={l.phones}>
          <HomeScreen width={160} />
          <span className={l.arrow} aria-hidden="true" />
          <Splash width={160} />
        </div>
      </Plate>

      <Plate
        no="03.15"
        title="Website"
        text={<><p>On the web the lockup leads the bar, small, with room around it. The favicon is the micro mark on near-black.</p><p>The product does the talking: the page under the bar is the app&apos;s own.</p></>}
      >
        <Browser>
          <div className={l.hero}>
            <span className={l.heroTitle}>Every group on<br />the same page.</span>
            <span className={l.heroSub}>Run projects, events and operations from the conversation.</span>
          </div>
        </Browser>
      </Plate>

      {/* ---------------------------------------------------------- Guidelines */}
      <Divider no="03" title="Guidelines" tone="ink" />

      <Plate
        no="03.16"
        title="Things to avoid"
        text={<><p>The logo is drawn once. Don&apos;t redraw it, recolour it or dress it up.</p><p>Also never: change the number of dots, round the pill differently, or set nod in capitals.</p></>}
      >
        <Panels n={3} ratio="16 / 11">
          {MISUSE.map(([label, style, kind]) => (
            <Panel key={label} label={<><span className={l.cross}>✕</span>{label}</>} style={kind === "busy" ? { background: "repeating-linear-gradient(115deg, #CFCFCF 0 6px, #EFEFEF 6px 13px)" } : undefined}>
              {kind === "word" ? (
                <span className={l.wrongWord}><NodMark height={26} /><span>Nod</span></span>
              ) : (
                <span style={{ display: "inline-flex", ...style }}><NodLockup height={28} /></span>
              )}
            </Panel>
          ))}
        </Panels>
      </Plate>
    </>
  );
}
