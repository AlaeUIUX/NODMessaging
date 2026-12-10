import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { WhereHero, WhoHereDemo } from "../../demos/ops";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `// Checked in: where, since when, how full, open tasks. Tap opens the zone.
<WhereCard o={o} />

// Not checked in yet: Scan opens the QR scanner.
<WhereCard o={o} />`;

const USAGE = `<WhereCard o={o} />
<WhoHere o={o} zoneId={zone.id} />`;

const WHO = `<WhoHere o={o} zoneId="a1" />`;

export default function WherePage() {
  return (
    <>
      <Preview code={HERO} minHeight={300}><WhereHero /></Preview>

      <Source slug="op-where" />
      <Usage slug="op-where" code={USAGE}>
        <p><Code>WhereCard</Code> reads where you are from the live presence, so it changes the moment you check in anywhere: by tapping, scanning a zone&apos;s QR or being moved. It heads the Operation page for crew.</p>
      </Usage>

      <Section title="Who's here">
        <p>Everyone checked in to a zone, grouped by crew in the Operation&apos;s order with Command first, and the zone lead marked. You show as You.</p>
        <Preview code={WHO} minHeight={360}><WhoHereDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Say why to check in: so Command can see you.",
            "Group people by crew. A zone lead looks for their own crew first.",
          ]}
          donts={[
            "Check people in without them knowing. Moves ask first; only a QR or a tap checks you in.",
            "Show a zone with nobody in it as a blank. Say so.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="WhereCard" props={[
          ["o", "Op", "—", "The Operation, from useOp(groupId). Reads where o.me is."],
        ]} />
        <ApiTable name="WhoHere" props={[
          ["o", "Op", "—", "The Operation."],
          ["zoneId", "string", "—", "The zone to list."],
        ]} />
      </Section>
    </>
  );
}
