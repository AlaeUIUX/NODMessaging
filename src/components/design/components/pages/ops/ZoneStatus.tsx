import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { PrioRow, StatusHero } from "../../demos/ops";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<Code z={zone} />
<Code z={zone} size="lg" />

<StatusChip status={zoneStatus(live, zone.id)} />
{r.urgency === "urgent" && <Urgent />}`;

const USAGE = `<Code z={zone} /> <StatusChip status="busy" />`;

const PRIO = `<PrioDot />
<PrioDot p="low" />
<PrioDot p="medium" />
<PrioDot p="high" />`;

export default function ZoneStatusPage() {
  return (
    <>
      <Preview code={HERO} minHeight={220}><StatusHero /></Preview>

      <Source slug="op-zone-status" />
      <Usage slug="op-zone-status" code={USAGE}>
        <p>A zone is said by its code on the radio (&quot;A1&quot;), so the code goes first everywhere, in mono, before the name. <Code>Code</Code> takes anything with a <Code>code</Code>, so templates can use it before a zone exists.</p>
        <p>OK is quiet. Under pressure is amber, Issue is red, Closed is grey. Urgent marks a request, not a zone: it says someone needs an answer now.</p>
      </Usage>

      <Section title="Priority">
        <p>The task&apos;s priority from the board, as a dot before its title. No priority is a hollow grey.</p>
        <Preview code={PRIO} minHeight={160}><PrioRow /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Lead with the code: A1 · Main Arena.",
            "Show a status chip only when it isn't OK, in lists. A wall of OK hides the one that isn't.",
          ]}
          donts={[
            "Add new status colours. Four states cover it.",
            "Use Urgent for a zone. Set the zone to Issue.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="Code" props={[
          ["z", `{ code: string }`, "—", "The zone, or anything with its code."],
          ["size", `"sm" | "lg"`, `"sm"`, "lg heads a zone's own page."],
        ]} />
        <ApiTable name="StatusChip" props={[
          ["status", `"ok" | "busy" | "issue" | "closed"`, "—", "Shown as OK, Under pressure, Issue or Closed."],
        ]} />
        <ApiTable name="Urgent" props={[["(none)", "—", "—", "The bolt and the word."]]} />
        <ApiTable name="PrioDot" props={[
          ["p", `"low" | "medium" | "high"`, "—", "The task's priority. None without one."],
        ]} />
      </Section>
    </>
  );
}
