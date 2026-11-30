import { NodLockup, NodMark } from "@/components/brand/NodMark";
import { Construction, Sizes } from "../demos/LogoDemos";
import d from "../demos/demos.module.css";
import { Card, docStyles as s, Note, Section, Tile } from "../kit";

const MISUSE = [
  ["Stretch or squash it", { transform: "scaleX(1.45)" }],
  ["Give it a colour", { color: "#E8590C" }],
  ["Tilt it", { transform: "rotate(-14deg)" }],
  ["Add shadows or effects", { filter: "drop-shadow(0 6px 6px rgba(47,107,224,.55))", color: "#2F6BE0" }],
] as const;

const ICONS = [
  ["iOS · dark", "the main icon", d.iconDark],
  ["iOS · light", "white, ink mark", d.iconLight],
  ["iOS · tinted", "the phone colours it", d.iconTint],
  ["Android", "adaptive, in a circle", d.iconRound],
] as const;

export default function Logo() {
  return (
    <>
      <Section title="The mark and the word">
        <p>The mark is a pill with three dots: the moment someone is typing, the smallest sign that a group is talking. The wordmark is nod in Outfit Bold, its x-height matched to the pill. Together they&apos;re the lockup; each also works alone.</p>
        <Card style={{ margin: "24px 0" }}>
          <div className={d.logoHero}>
            <NodLockup height={118} />
            <span className={d.logoNotes}><Note>{"// nod"}</Note><Note>{"// mark · pill, three dots"}</Note><Note>{"// outfit bold"}</Note></span>
          </div>
        </Card>
        <div className={s.caution}>
          <b>Before it ships.</b> The mark follows a published design by another designer (convo, by mehidy on Dribbble). As nod&apos;s real logo it needs one of two things first: redrawn so the details are nod&apos;s own, or licensed. Otherwise it&apos;s a trademark and copyright risk at launch.
        </div>
      </Section>

      <Section title="Construction">
        <p>One unit runs the whole logo: <b>u</b>, the height of the pill. Turn the guides off to see it as it ships.</p>
        <Construction />
      </Section>

      <Section title="Lockup, mark, wordmark">
        <div className={s.grid3}>
          <Tile note="// lockup · the default" title="Website, store, decks">The splash, the top of every page, anything that introduces nod.</Tile>
          <Tile note="// mark alone" title="Where nod is already named">The app icon, avatars, the favicon, a sticker.</Tile>
          <Tile note="// wordmark alone" title="Running headers">Headers and footers, and anywhere the mark would sit too small.</Tile>
        </div>
      </Section>

      <Section title="Sizes">
        <p>The lockup no narrower than 96px; the mark no shorter than 24px. Below that the micro mark takes over.</p>
        <Sizes />
      </Section>

      <Section title="Never">
        <div className={d.misuse}>
          {MISUSE.map(([label, style]) => (
            <Card key={label}>
              <div className={d.misuseArt}>
                <span style={{ display: "inline-flex", ...style }}><NodLockup height={44} /></span>
              </div>
              <div className={d.misuseLabel}><span>✕</span>{label}</div>
            </Card>
          ))}
        </div>
        <p className={s.muted}>Also never: change the number of dots, round or square the pill differently, or set &ldquo;nod&rdquo; in another font.</p>
      </Section>

      <Section title="App icon">
        <p>The mark, white, on the app&apos;s near-black: the pill spans 56% of the icon&apos;s width, centred. Every version comes from that one drawing.</p>
        <div className={d.icons}>
          {ICONS.map(([name, note, cls]) => (
            <figure key={name}>
              <span className={`${d.icon} ${cls}`}><NodMark height={36} /></span>
              <figcaption><b>{name}</b><Note>{`// ${note}`}</Note></figcaption>
            </figure>
          ))}
          <figure>
            <span className={d.favicons}>
              <span className={d.fav32}><NodMark height={14} /></span>
              <span className={d.fav16}><NodMark height={7} /></span>
            </span>
            <figcaption><b>Favicon</b><Note>{"// 32 and 16 · micro mark"}</Note></figcaption>
          </figure>
        </div>
      </Section>
    </>
  );
}
