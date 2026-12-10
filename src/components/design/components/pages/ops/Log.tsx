import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { LogHero } from "../../demos/ops";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<FeedList o={o} />`;

const USAGE = `<FeedList o={o} filter={filter} />`;

export default function LogPage() {
  return (
    <>
      <Preview code={HERO} minHeight={660}><LogHero /></Preview>

      <Source slug="op-log" />
      <Usage slug="op-log" code={USAGE}>
        <p>Every change to the Operation adds an event to its feed; the list shows them newest first, folded into sections by when (the last 15 minutes, earlier today, yesterday). The newest section starts open. Pass the filter from <Code>LogFilterMenu</Code> to narrow it; see Sort and filter.</p>
        <p>Rows that name a zone or a request open it. Here they only say so.</p>
      </Usage>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Write each row as what happened, with who and where: Khalid set C1 to Issue.",
            "Say when the log is empty and what will show up in it.",
          ]}
          donts={[
            "Log every word on the radio. The radio keeps its own transcript.",
            "Open every section at once on a long day.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="FeedList" props={[
          ["o", "Op", "—", "The Operation, from useOp(groupId)."],
          ["filter", "LogFilter", "WHOLE_LOG", "When and what to show."],
        ]} />
      </Section>
    </>
  );
}
