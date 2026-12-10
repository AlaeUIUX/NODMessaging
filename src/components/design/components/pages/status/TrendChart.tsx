import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { TrendAverage, TrendHero, TrendMini } from "../../demos/status-data";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<div style={{ height: 200 }}>
  <TrendChart
    data={days}
    kind="area"
    format={euro}
    axisFormat={euroShort}
    names={{ value: "This month", compare: "Last month" }}
    xTicks={["1", "10", "20", "30"]}
    yAxis
  />
</div>`;

const USAGE = `const days: Point[] = [
  { x: "1", label: "1 Dec", value: 6500, compare: 5200 },
  { x: "2", label: "2 Dec", value: 14100, compare: 9800 },
  …
]

<TrendChart data={days} kind="line" format={euro} names={{ value: "This month" }} />`;

const AVERAGE = `<TrendChart
  data={week}
  kind="bars"
  format={String}
  names={{ value: "Messages" }}
  xTicks={week.map((p) => p.x)}
  average={avg}
  endDot={false}
/>`;

const MINI = `<div className={g.spark}>
  <TrendChart mini data={days} kind="area" format={euro} names={names} />
</div>`;

export default function TrendChartPage() {
  return (
    <>
      <Preview code={HERO} minHeight={360}><TrendHero /></Preview>

      <Source slug="trend-chart" />
      <Usage slug="trend-chart" code={USAGE}>
        <p>It fills the box it&apos;s in, so give the box a height. A day with no <Code>value</Code> yet (later this month) leaves the line where today is, with a dot on it. <Code>compare</Code> draws last period faint behind. Touch or hover to read a day: values lead, names follow.</p>
      </Usage>

      <Section title="Average line">
        <p>Columns over time take their colour from how much they hold: the more, the bluer. <Code>average</Code> adds a hairline, labelled.</p>
        <Preview code={AVERAGE} minHeight={320}><TrendAverage /></Preview>
      </Section>

      <Section title="Sparkline">
        <p><Code>mini</Code> drops the axes and the readout, for a small widget. Taps then go to the widget, not the chart.</p>
        <Preview code={MINI} minHeight={220}><TrendMini /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Use a line or area for running totals, columns for counts per day.",
            "Compare with the same stretch last time: this month with last month.",
            "Label only a few days on the axis: the 1st, 10th, 20th and 30th.",
          ]}
          donts={[
            "Stretch it to fill a wide box. Give it its real size.",
            "Colour a series with anything but the blue scale. Red only for overdue.",
            "Put the figures in the series' colour. Labels are always ink.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="TrendChart" props={[
          ["data", "Point[]", "—", <><Code>{"{ x, label, value?, compare?, color? }"}</Code>: place on the axis, readout name, values. <Code>color</Code> overrides a column (overdue in red).</>],
          ["kind", "\"line\" | \"area\" | \"bars\"", "—", "How the series is drawn."],
          ["format", "(n: number) => string", "—", "How a value reads in the readout and labels."],
          ["names", "Record<string, string>", "—", "What each series is called: { value, compare }."],
          ["axisFormat", "(n: number) => string", "—", "Shorter figures for the y axis: €200."],
          ["xFormat", "(x: string) => string", "—", "What an x value reads as under the chart."],
          ["xTicks", "string[]", "—", "Which x values get a label. None hides the axis."],
          ["yAxis", "boolean", "false", "Shows the y axis."],
          ["average", "number", "—", "A labelled hairline at this value."],
          ["endDot", "boolean", "true", "A dot where the current series ends (today)."],
          ["mini", "boolean", "false", "No axes and no readout: a sparkline."],
        ]} />
      </Section>
    </>
  );
}
