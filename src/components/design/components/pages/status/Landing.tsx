import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { LandingDemo, MindMarkDemo, PoofDemo, ReceiveDemo } from "../../demos/status-feedback";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<div className={\`\${styles.folder} \${justSaved ? LAND : ""}\`} style={{ "--tone": collection.tone }}>
  …
  {justSaved && <LandingGlow round="card" />}
</div>`;

const USAGE = `<div className={LAND}>
  <Bubble />
  <LandingGlow round="bubble" />
</div>`;

const RECEIVE_CODE = `<div key={count} className={\`\${styles.folder} \${RECEIVE}\`}>…</div>`;
const POOF = `<div className={styles.tray}>
  …
  {sorted && <Poof />}
</div>`;
const MARK = `<div className={styles.toast}>
  <MindMark />
  <span>Saved to Mind</span>
</div>`;

export default function LandingPage() {
  return (
    <>
      <Preview code={HERO} minHeight={280}><LandingDemo /></Preview>

      <Source slug="landing" />
      <Usage slug="landing" code={USAGE}>
        <p>Put <Code>LAND</Code> on what holds the new thing, and <Code>LandingGlow</Code> inside it (the holder needs <Code>position: relative</Code>). It plays once, in about three quarters of a second. Colours follow <Code>--tone</Code>, the collection&apos;s colour, and fall back to the accent. With reduced motion on, nothing plays.</p>
      </Usage>

      <Section title="Receive">
        <p>For a container taking something in, like a collection or the Unassigned tray: a small bump instead of a drop. Change its <Code>key</Code> to play it again.</p>
        <Preview code={RECEIVE_CODE} minHeight={240}><ReceiveDemo /></Preview>
      </Section>

      <Section title="Poof">
        <p>Something going away for good, like the tray when the last item is sorted: sparkles drift up and out as it fades.</p>
        <Preview code={POOF} minHeight={240}><PoofDemo /></Preview>
      </Section>

      <Section title="Mind's mark">
        <p>Where a saved message flies to. It leads the toast after Save to Mind and carries <Code>data-mind-target</Code>, so the flight knows where to land.</p>
        <Preview code={MARK} minHeight={160}><MindMarkDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Play it for the moment something arrives in Mind, once.",
            "Give it the collection's tone, so the sparkles match where it went.",
            "Scroll to what landed if it's out of sight. LAND leaves room for the header and composer.",
          ]}
          donts={[
            "Play it on every render, or for things that were already there.",
            "Use it as a loading state or to draw the eye to an ad or a tip.",
            "Add sound or haptics on top of it.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="LandingGlow" props={[
          ["round", "\"bubble\" | \"card\"", "—", "Matches the corners: a message bubble's, or whatever it sits in (inherit)."],
        ]} />
        <ApiTable name="Classes" props={[
          ["LAND", "string", "—", "Settles in with a slight tilt, like a card dropped on a table."],
          ["RECEIVE", "string", "—", "A small bump, for a container taking something in."],
        ]} />
        <p>Poof and MindMark take no props.</p>
      </Section>
    </>
  );
}
