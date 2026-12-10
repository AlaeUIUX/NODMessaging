import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { BarsHero, BarsMini } from "../../demos/status-data";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const stages: Part[] = [
  { key: "todo", label: "To do", value: 7, color: BLUE.a4 },
  { key: "doing", label: "In progress", value: 4, color: BLUE.a2 },
  { key: "done", label: "Done", value: 11, color: BLUE.base },
]

<div style={{ height: 180 }}>
  <PartBars parts={stages} format={String} />
</div>`;

const USAGE = `<PartBars parts={stages} format={String} />`;
const MINI = `<div className={g.spark}>
  <PartBars mini parts={waiting} format={String} />
</div>`;

export default function BarChartPage() {
  return (
    <>
      <Preview code={HERO} minHeight={320}><BarsHero /></Preview>

      <Source slug="bar-chart" />
      <Usage slug="bar-chart" code={USAGE}>
        <p>One column per part, at most 22px wide, its figure on the cap. Each column fades from its colour at the top to a lighter wash at its foot. It fills its box, so give the box a height.</p>
      </Usage>

      <Section title="Mini">
        <p>Thin columns with no labels or readout, beside a big figure in a small widget.</p>
        <Preview code={MINI} minHeight={200}><BarsMini /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Use it to compare a few named parts: a board's stages, kinds of request.",
            "Keep the order the parts have in the app: To do, In progress, Done.",
          ]}
          donts={[
            "Use it for days. That's a trend chart with bars.",
            "Sort the columns by size when they have an order of their own.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="PartBars" props={[
          ["parts", "Part[]", "—", <><Code>{"{ key, label, value, color }"}</Code>, one column each.</>],
          ["format", "(n: number) => string", "—", "How a value reads on the cap and in the readout."],
          ["mini", "boolean", "false", "Thin columns, no axis, no labels, no readout."],
        ]} />
      </Section>
    </>
  );
}
