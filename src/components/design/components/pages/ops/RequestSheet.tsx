import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { RequestSheetIssue, RequestSheetStaff, RequestSheetSupplies } from "../../demos/ops";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `ui.openSheet(
  <RequestSheet groupId={group.id} zoneId={zone.id} kind="staff" onClose={ui.closeSheet} />
)`;

const USAGE = `<RequestSheet groupId="ewc" zoneId="b2" kind="staff" onClose={close} />`;

const SUPPLIES = `<RequestSheet groupId="ewc" zoneId="d1" kind="supplies" onClose={close} />`;

const ISSUE = `<RequestSheet groupId="ewc" zoneId="c1" kind="issue" onClose={close} />`;

export default function RequestSheetPage() {
  return (
    <>
      <Preview code={HERO} minHeight={700}><RequestSheetStaff /></Preview>

      <Source slug="op-request-sheet" />
      <Usage slug="op-request-sheet" code={USAGE}>
        <p>How a zone asks for something: people, supplies or help. <Code>kind</Code> picks the tab it opens on; the segmented control switches between them, and the zone codes let you send it for another zone. Send posts the request card in the zone&apos;s channel, and the toast says who it went to: Command, and the zone lead for supplies and issues.</p>
        <p>Open it with the screen&apos;s <Code>useChatUi().openSheet</Code>. Everything here runs on the sandboxed Operation, so sending works and changes nothing outside this page.</p>
      </Usage>

      <Section title="Supplies">
        <p>What&apos;s needed, in a line. The zone lead can approve it without waiting for Command.</p>
        <Preview code={SUPPLIES} minHeight={700}><RequestSheetSupplies /></Preview>
      </Section>

      <Section title="Issue">
        <p>Issues start as urgent until you choose otherwise, and can carry a photo; adding one asks for the camera first.</p>
        <Preview code={ISSUE} minHeight={700}><RequestSheetIssue /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Ask for a number of people, not names. Command picks who goes.",
            "Say what's needed and why in the note: the queue is past the merch stand.",
          ]}
          donts={[
            "Make urgent the default for people or supplies.",
            "Send without a note. Send stays off until there is one.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="RequestSheet" props={[
          ["groupId", "string", "—", "The Operation's group."],
          ["zoneId", "string", "—", "The zone it's for, to start with."],
          ["kind", `"staff" | "move" | "supplies" | "issue"`, "—", "The tab it opens on. move opens on People."],
          ["onClose", "() => void", "—", "Runs once it has animated out."],
        ]} />
      </Section>
    </>
  );
}
