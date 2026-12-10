import Link from "next/link";
import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { ChecklistBuild, ChecklistHero, ChecklistRequest } from "../../demos/cardsTogether";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<CardView message={message} interactive />`;

const USAGE = `ui.openSheet(
  <ChecklistBuilder ownerName="you" onSend={share} onClose={ui.closeSheet} />,
)`;

const REQUEST = `{
  type: "checklist",
  title: "Launch checklist",
  items: [{ id: "c1", label: "Finalise hero copy", doneBy: "charles" }, ...],
  everyoneCanEdit: false,
  editors: ["reema"],   // may tick and add, besides Charles
  requests: [],         // asked to; Charles approves
}`;

export default function ChecklistPage() {
  return (
    <>
      <Preview code={HERO}><ChecklistHero /></Preview>

      <Source slug="checklist">
        <p>Already in the app: the card in <Code>CardView</Code>, the sheet in <Code>ChecklistBuilder</Code>.</p>
      </Source>
      <Usage slug="checklist" code={USAGE}>
        <p>Tick a line to mark it done; your face goes beside it. Swipe a line left to delete it (Undo on the toast puts it back), the way <Link href="/design/components/swipe-to-delete">Swipe to delete</Link> works. The field at the foot adds a line.</p>
      </Usage>

      <Section title="Asking to edit">
        <p>When only some people may change it, everyone else sees the list and an Ask for access link. The owner sees who&apos;s asking and approves it from their side; until then it says Asked for access, and Stop asking takes it back.</p>
        <Preview code={REQUEST}><ChecklistRequest /></Preview>
      </Section>

      <Section title="Making one">
        <p>A title and the first lines. Enter starts the next line. Allow everyone to edit decides whether the whole chat can change it, or only you.</p>
        <Preview code={USAGE}><ChecklistBuild /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Write each line as something to do: Book the van.",
            "Let everyone edit in a small group. Lock it when it’s a list you own.",
          ]}
          donts={[
            "Use a checklist for tasks with owners and dates. That’s a board.",
            "Tick for someone else. The face says who did it.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="ChecklistBuilder" props={[
          ["onSend", "(card: Card, summary: string) => void", "—", "Runs with the checklist and “Checklist: Move prep”."],
          ["onClose", "() => void", "—", "Runs when the sheet has closed."],
          ["ownerName", "string", "—", "How the owner is named in the edit setting: “you”."],
        ]} />
        <ApiTable name="Card · checklist" props={[
          ["title", "string", "—", "The list’s name."],
          ["items", "{ id, label, doneBy: string | null }[]", "—", "The lines, and who ticked each."],
          ["everyoneCanEdit", "boolean", "—", "Anyone in the chat may tick, add and delete."],
          ["editors", "string[]", "[]", "Who else may, when it’s locked."],
          ["requests", "string[]", "[]", "Who has asked to edit."],
        ]} />
      </Section>
    </>
  );
}
