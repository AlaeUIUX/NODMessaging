import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { RingHero, RingSizes } from "../../demos/ops";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const st = staffing(live, zone) // { n, target, level }

<Ring n={st.n} target={st.target} level={st.level} size={56} />`;

const USAGE = `<Ring n={2} target={5} level="short" />`;

const SIZES = `<Ring n={3} target={5} level="short" size={32} />
<Ring n={3} target={5} level="short" size={44} />
<Ring n={3} target={5} level="short" size={56} />
<Ring n={3} target={5} level="short" size={72} />`;

export default function RingPage() {
  return (
    <>
      <Preview code={HERO} minHeight={220}><RingHero /></Preview>

      <Source slug="op-staffing-ring" />
      <Usage slug="op-staffing-ring" code={USAGE}>
        <p>Pass the numbers and the level from <Code>staffing()</Code> in <Code>lib/chat/operation</Code>, so the ring and every other screen agree on what &quot;short&quot; means. The ring fills to the share on site and stops at full; the count in the middle says the rest.</p>
        <p>Green when full, amber when short, red when critical, and a quiet blue-grey when there are more than needed: spare people aren&apos;t a problem, just worth knowing.</p>
      </Usage>

      <Section title="Sizes">
        <p>Under 40 the count drops to 11px so it still fits. 44 is the default, beside a zone&apos;s name.</p>
        <Preview code={SIZES} minHeight={200}><RingSizes /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Show the count with the ring. The colour alone says nothing to someone who can't see it.",
            "Use it where people scan many zones at once.",
          ]}
          donts={[
            "Work out the level yourself. Take it from staffing().",
            "Use a ring for anything that isn't people against a target.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="Ring" props={[
          ["n", "number", "—", "How many are on site."],
          ["target", "number", "—", "How many the zone needs."],
          ["level", `"ok" | "short" | "critical" | "over"`, "—", "From staffing(): sets the colour."],
          ["size", "number", "44", "Width and height in pixels."],
        ]} />
      </Section>
    </>
  );
}
