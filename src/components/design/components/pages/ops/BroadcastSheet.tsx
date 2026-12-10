import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { BroadcastSheetDemo } from "../../demos/ops";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `ui.openSheet(<BroadcastSheet groupId={group.id} onClose={ui.closeSheet} />)`;

const USAGE = `<BroadcastSheet groupId="ewc" onClose={close} />`;

export default function BroadcastSheetPage() {
  return (
    <>
      <Preview code={HERO} minHeight={740}><BroadcastSheetDemo /></Preview>

      <Source slug="op-broadcast-sheet" />
      <Usage slug="op-broadcast-sheet" code={USAGE}>
        <p>Command writes the message, then picks who it&apos;s for (Everyone, some crews or some zones) and how loud: Normal or Critical. The count under To says how many it will reach. Send posts it in #broadcasts; Critical breaks through mute and takes over each phone until Got it.</p>
        <p>Only people who may broadcast see the way in. On this page it runs on the sandboxed Operation, so sending is safe.</p>
      </Usage>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Write the instruction first, then the time: All crews to positions. Doors at 16:00.",
            "Pick the crews or zones it's for when it isn't for everyone.",
          ]}
          donts={[
            "Send Critical for anything but safety or the event stopping. The button says Send critical so nobody does it by accident.",
            "Use a broadcast for a back-and-forth. Reply in the channel.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="BroadcastSheet" props={[
          ["groupId", "string", "—", "The Operation's group."],
          ["onClose", "() => void", "—", "Runs once it has animated out."],
        ]} />
        <p>The sheet sends through <Code>useOperation(groupId).act.sendBroadcast</Code>.</p>
      </Section>
    </>
  );
}
