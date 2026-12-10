import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { AssignSheetDemo, NewTaskSheetDemo, StatusSheetDemo, ZoneMenuDemo } from "../../demos/ops";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `// Holding a zone tile
ui.openSheet(<ZoneMenu groupId={group.id} zoneId={zone.id} onClose={ui.closeSheet} />)`;

const USAGE = `<ZoneMenu groupId="ewc" zoneId="b2" onClose={close} />`;

const ASSIGN = `<AssignSheet groupId="ewc" zoneId="b2" onClose={close} />`;

const STATUS = `<StatusSheet groupId="ewc" zoneId="c1" onClose={close} />`;

const TASK = `<NewTaskSheet groupId="ewc" zoneId="a1" onClose={close} />`;

export default function ZoneMenuPage() {
  return (
    <>
      <Preview code={HERO} minHeight={620}><ZoneMenuDemo /></Preview>

      <Source slug="op-zone-menu" />
      <Usage slug="op-zone-menu" code={USAGE}>
        <p>What holding a zone offers, depending on who you are: open it, assign people (Command) or ask for them (a lead), set its status, open its chat, and edit it (admins). Each row closes the menu, then opens its own sheet on the same screen.</p>
        <p>The demos run on the sandboxed Operation: sending people, setting a status and adding a task all work here and stay on this page.</p>
      </Usage>

      <Section title="Assign people">
        <p>Suggestions come first, with why: spare in another zone, already in this crew. Then whoever&apos;s on shift and not checked in. Each person you send gets a move request to accept.</p>
        <Preview code={ASSIGN} minHeight={700}><AssignSheetDemo /></Preview>
      </Section>

      <Section title="Set status">
        <p>OK, Under pressure, Issue or Closed, each with a line saying what it means. Picking one sets it and closes the sheet.</p>
        <Preview code={STATUS} minHeight={620}><StatusSheetDemo /></Preview>
      </Section>

      <Section title="New task">
        <p>A task on the Operation&apos;s board for this zone: what, priority and when it&apos;s due. It shows up in the zone&apos;s tasks and in My tasks for whoever takes it.</p>
        <Preview code={TASK} minHeight={700}><NewTaskSheetDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Show only what this person may do. A lead asks; Command assigns.",
            "Say under each row what will happen: They get a move request to accept.",
          ]}
          donts={[
            "Move someone without asking them. Assigning sends a request they accept.",
            "Put Delete in the menu. It's at the foot of Edit zone, behind a second tap.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="ZoneMenu · AssignSheet · StatusSheet · NewTaskSheet" props={[
          ["groupId", "string", "—", "The Operation's group."],
          ["zoneId", "string", "—", "The zone."],
          ["onClose", "() => void", "—", "Runs once it has animated out."],
        ]} />
        <p>Each one reads the Operation itself with <Code>useOp(groupId)</Code>, so it stays live while open.</p>
      </Section>
    </>
  );
}
