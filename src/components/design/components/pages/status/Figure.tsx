import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { FigureHero } from "../../demos/status-data";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<b className={g.balNum}>
  <BigMoney cents={198045} currency="EUR" />
</b>
<Trend current={198045} previous={154000} />`;

const USAGE = `<BigMoney cents={d.spent} currency={d.currency} approx={d.approx.spent} />`;
const DOWN = `<Trend current={198045} previous={240000} />`;
const APPROX = `<BigMoney cents={198045} currency="EUR" approx />`;

export default function FigurePage() {
  return (
    <>
      <Preview code={HERO} minHeight={200}><FigureHero /></Preview>

      <Source slug="figure" />
      <Usage slug="figure" code={USAGE}>
        <p><Code>BigMoney</Code> writes an amount in the phone&apos;s own format and makes the cents small and quiet. It inherits its size, so put it in the big number&apos;s element. <Code>Trend</Code> only shows when there is a last time to compare with.</p>
      </Usage>

      <Section title="Going down">
        <p>Up is green and down is red, by the numbers alone. Use it where up is good: messages, tasks done.</p>
        <Preview code={DOWN} minHeight={200}><FigureHero previous={240000} /></Preview>
      </Section>

      <Section title="Converted">
        <p>When amounts in other currencies were converted to add them up, <Code>approx</Code> puts ≈ in front.</p>
        <Preview code={APPROX} minHeight={200}><FigureHero approx /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Show money in the currency it was spent in, and say when it's converted.", "Compare with the same stretch last time."]}
          donts={["Show a trend with nothing to compare against.", "Round away the cents in a total people may check."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="BigMoney" props={[
          ["cents", "number", "—", "The amount in cents."],
          ["currency", "string", "\"EUR\"", "An ISO currency code."],
          ["approx", "boolean", "false", "Puts ≈ in front: it was converted."],
        ]} />
        <ApiTable name="Trend" props={[
          ["current", "number", "—", "This period's figure."],
          ["previous", "number", "—", "Last period's. Zero hides the pill."],
        ]} />
      </Section>
    </>
  );
}
