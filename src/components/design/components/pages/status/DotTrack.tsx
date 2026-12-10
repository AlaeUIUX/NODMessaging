import { Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { TrackHero } from "../../demos/status-data";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<span>
  <b>{list.name}</b>
  <small>{done} of {total}</small>
</span>
<ChecklistTrack done={done} total={total} />`;

const USAGE = `<ChecklistTrack done={3} total={8} />`;

export default function DotTrackPage() {
  return (
    <>
      <Preview code={HERO} minHeight={300}><TrackHero /></Preview>

      <Source slug="dot-track" />
      <Usage slug="dot-track" code={USAGE}>
        <p>Each dot is worth 10%. One is filled as soon as anything is done, the tenth only when everything is, and then they all turn blue. Put the real count beside it.</p>
      </Usage>

      <Section title="Guidelines">
        <Guidance
          dos={["Use it at the end of a row, beside the list's name and its count.", "Let the blue mean finished, and nothing else."]}
          donts={["Use it for money or time.", "Show it without the real count. Ten dots for 80 items hides the detail."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="ChecklistTrack" props={[
          ["done", "number", "—", "How many are ticked."],
          ["total", "number", "—", "How many there are."],
        ]} />
      </Section>
    </>
  );
}
