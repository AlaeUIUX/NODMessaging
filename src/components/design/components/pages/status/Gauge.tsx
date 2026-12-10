import { Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { GaugeHero } from "../../demos/status-data";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<Gauge segments={[
  { value: todo, color: BLUE.a4 },
  { value: inProgress, color: BLUE.a2 },
  { value: done, color: BLUE.base },
]} />`;

const USAGE = `<Gauge segments={segments} size={200} />`;
const START = `<Gauge segments={[{ value: 6, color: BLUE.a4 }, { value: 0, color: BLUE.a2 }, { value: 0, color: BLUE.base }]} />`;

export default function GaugePage() {
  return (
    <>
      <Preview code={HERO} minHeight={340}><GaugeHero /></Preview>

      <Source slug="gauge" />
      <Usage slug="gauge" code={USAGE}>
        <p>A half ring from left to right, one rounded segment per stage with a gap between them. It scales to the width it&apos;s given; put the figure under the arc yourself.</p>
      </Usage>

      <Section title="Just started">
        <p>Segments at zero are left out, so a new board is one light arc.</p>
        <Preview code={START} minHeight={320}><GaugeHero empty /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Run the stages left to right, lightest to strongest, so done is the strongest blue.", "Say done out of all under it: 11/22 done."]}
          donts={["Use it for a single percentage. Use the dot track or a figure.", "Use green for done. Done is the accent."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="Gauge" props={[
          ["segments", "{ value: number; color: string }[]", "—", "The stages, in order. Zero is left out."],
          ["size", "number", "160", "Its width; the height is a little over half."],
        ]} />
      </Section>
    </>
  );
}
