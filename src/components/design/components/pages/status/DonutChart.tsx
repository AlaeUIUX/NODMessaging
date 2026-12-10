import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { DonutEmpty, DonutHero, DonutMini } from "../../demos/status-data";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const parts: Part[] = [
  { key: "votes", label: "Votes", value: 4, color: BLUE.base },
  { key: "rsvp", label: "RSVP", value: 3, color: BLUE.a2 },
  { key: "payment", label: "Payment", value: 2, color: BLUE.a3 },
  { key: "request", label: "Request", value: 1, color: BLUE.a4 },
]

<div style={{ height: 180 }}>
  <DonutChart parts={parts} format={String} center={<span><b>10</b>waiting</span>} />
</div>`;

const USAGE = `<DonutChart parts={parts} format={String} center={<b>{total}</b>} />`;
const MINI = `<div className={g.donutSmall}>
  <DonutChart mini parts={stages} format={String} center={<b>{total}</b>} />
</div>`;
const EMPTY = `<DonutChart parts={allZero} format={String} center={<span><b>0</b>waiting</span>} />`;

export default function DonutChartPage() {
  return (
    <>
      <Preview code={HERO} minHeight={380}><DonutHero /></Preview>

      <Source slug="donut-chart" />
      <Usage slug="donut-chart" code={USAGE}>
        <p>It&apos;s as tall as its box and as wide as it is tall. Parts start at the top and go clockwise, with a small gap between them. Whatever you pass as <Code>center</Code> sits in the hole.</p>
      </Usage>

      <Section title="Mini">
        <p>For a small widget: no readout, no animation, and taps go to the widget.</p>
        <Preview code={MINI} minHeight={200}><DonutMini /></Preview>
      </Section>

      <Section title="Nothing yet">
        <p>When every part is zero it draws one grey ring, so the widget keeps its shape.</p>
        <Preview code={EMPTY} minHeight={280}><DonutEmpty /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Use it for two to four parts of one total.",
            "Colour parts from the blue scale, strongest for what matters most.",
            "Put the total in the middle and a legend under it.",
          ]}
          donts={[
            "Use it for change over time. That's a trend chart.",
            "Give it more than four parts. Use a bar chart.",
            "Use yellow, or a new colour per part.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="DonutChart" props={[
          ["parts", "Part[]", "—", <><Code>{"{ key, label, value, color }"}</Code>. Parts at zero are left out.</>],
          ["format", "(n: number) => string", "—", "How a value reads in the readout."],
          ["center", "ReactNode", "—", "What sits in the hole."],
          ["mini", "boolean", "false", "No readout and no animation."],
        ]} />
      </Section>
    </>
  );
}
