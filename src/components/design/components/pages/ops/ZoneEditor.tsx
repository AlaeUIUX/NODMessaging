import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { CrewSheetDemo, ZoneSheetEdit, ZoneSheetNew } from "../../demos/ops";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<ZoneSheet groupId="ewc" zoneId="a1" onClose={close} onToast={ui.toast} />`;

const USAGE = `<ZoneSheet groupId="ewc" onClose={close} onToast={ui.toast} />
<CrewSheet groupId="ewc" onClose={close} onToast={ui.toast} />`;

const NEW = `// No zoneId: a new zone, with the next free code filled in
<ZoneSheet groupId="ewc" onClose={close} onToast={ui.toast} />`;

const CREW = `<CrewSheet groupId="ewc" onClose={close} onToast={ui.toast} />`;

export default function ZoneEditorPage() {
  return (
    <>
      <Preview code={HERO} minHeight={740}><ZoneSheetEdit /></Preview>

      <Source slug="op-zone-editor" />
      <Usage slug="op-zone-editor" code={USAGE}>
        <p>Where an Operation&apos;s zones and crews are set up, from its settings (and Edit zone in the zone menu). A zone has a code, a name, an area, how many people it needs, a lead and the crews that work there; its channel is named after it. Delete sits at the foot and needs a second tap.</p>
        <p>Both sheets change the group in the chat store and report with <Code>onToast</Code>. On this page that store is sandboxed.</p>
      </Usage>

      <Section title="New zone">
        <p>Without a <Code>zoneId</Code> it adds one. The code must be free; Add stays off until it is and the zone has a name.</p>
        <Preview code={NEW} minHeight={740}><ZoneSheetNew /></Preview>
      </Section>

      <Section title="New crew">
        <p>A crew is a role: a name, one of the six tones, and the zones it works in. People get their crew in Crews &amp; permissions or from a crew link.</p>
        <Preview code={CREW} minHeight={700}><CrewSheetDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Keep codes short and said aloud easily: A1, B2.",
            "Give every zone a lead, so supplies and issues have someone to go to besides Command.",
          ]}
          donts={[
            "Reuse a crew's tone for another crew.",
            "Delete a zone mid-event without telling the crew in it: their open requests close.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="ZoneSheet" props={[
          ["groupId", "string", "—", "The Operation's group."],
          ["zoneId", "string", "—", "The zone to edit. Leave out to add one."],
          ["onClose", "() => void", "—", "Runs once it has animated out."],
          ["onToast", "(text: string) => void", "—", "Says what was saved or deleted."],
        ]} />
        <ApiTable name="CrewSheet" props={[
          ["groupId", "string", "—", "The Operation's group."],
          ["onClose", "() => void", "—", "Runs once it has animated out."],
          ["onToast", "(text: string) => void", "—", "Says the crew was added."],
        ]} />
      </Section>
    </>
  );
}
