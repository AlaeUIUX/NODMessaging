import { Concentric } from "../demos/ShapeDepthMotion";
import d from "../demos/demos.module.css";
import { Code, docStyles as s, Note, Section } from "../kit";

const RADII = [
  ["--r-xs", 8, "Joined bubble corners, checkboxes, marks"],
  ["--r-sm", 12, "Fields, small tiles"],
  ["--r-md", 16, "Buttons, rows"],
  ["--r-lg", 20, "Bubbles, cards, menus, alerts"],
  ["--r-xl", 28, "Sheets"],
  ["--r-pill", 9999, "Chips, the composer, anything round-ended"],
] as const;

export default function Shape() {
  return (
    <>
      <Section title="The radius scale">
        <p>One scale for everything inside the app. Small things get small corners; the bigger and higher something is, the rounder it gets.</p>
        <div className={d.radii}>
          {RADII.map(([token, r, use]) => (
            <div key={token} className={d.radius}>
              <span className={d.radiusBox} style={{ borderRadius: Math.min(r, 48), width: token === "--r-pill" ? 96 : 64 }} />
              <Note code>{token}</Note>
              <b>{r === 9999 ? "pill" : `${r}px`}</b>
              <span>{use}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Concentric corners">
        <p>When one rounded thing sits inside another, the outer radius is the inner radius plus the space between them. Every card in these docs is built that way: a 4px ring around an 18px card makes a 22px outside.</p>
        <Concentric />
      </Section>

      <Section title="Rules">
        <ul className={s.list}>
          <li>Pick from the scale; never a radius in between.</li>
          <li>Pictures in Explore are square-cornered, edge to edge, so the wall scrolls as one surface.</li>
          <li>A bubble&apos;s corner next to another from the same person drops to <Code>--r-xs</Code>, so a run of messages reads as one.</li>
          <li>The app icon follows the platform&apos;s own mask; never round it yourself.</li>
        </ul>
      </Section>
    </>
  );
}
