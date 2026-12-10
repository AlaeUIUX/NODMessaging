import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { StackedHero, StackedThick } from "../../demos/status-data";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<StackedBar
  parts={[
    { key: "venue", label: "Venue", value: 120000, color: BLUE.base },
    { key: "food", label: "Catering", value: 48000, color: BLUE.a2 },
    { key: "print", label: "Printing", value: 21000, color: BLUE.a3 },
    { key: "other", label: "Other", value: 9000, color: BLUE.a4 },
  ]}
  format={euro}
/>`;

const USAGE = `<StackedBar parts={parts} format={euro} />`;
const THICK = `<StackedBar parts={stages} format={String} height={20} />`;

export default function StackedBarPage() {
  return (
    <>
      <Preview code={HERO} minHeight={200}><StackedHero /></Preview>

      <Source slug="stacked-bar" />
      <Usage slug="stacked-bar" code={USAGE}>
        <p>Full width, one line, a 2px gap between parts. Touch it for every part&apos;s figure and the total. Put a legend under it; the bar itself has no labels.</p>
      </Usage>

      <Section title="Height">
        <p>12px by default. Go thicker when it&apos;s the main thing on a card.</p>
        <Preview code={THICK} minHeight={180}><StackedThick /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Use it for a share at a glance where there's room for one line.", "Put the biggest or most important part first."]}
          donts={["Use it for more than five parts.", "Rely on it for exact figures without the legend."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="StackedBar" props={[
          ["parts", "Part[]", "—", <><Code>{"{ key, label, value, color }"}</Code>. Parts at zero are left out.</>],
          ["format", "(n: number) => string", "—", "How a value reads in the readout."],
          ["height", "number", "12", "The bar's thickness in pixels."],
        ]} />
      </Section>
    </>
  );
}
