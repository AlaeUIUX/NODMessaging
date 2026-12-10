import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { BubbleStatuses, ReadByGroup, TicksAll, TicksInbox } from "../../demos/messagesBits";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<Ticks status="pending" />    // a clock
<Ticks status="sent" />       // one tick
<Ticks status="delivered" />  // two ticks
<Ticks status="read" />       // two ticks, blue
<Ticks status="failed" />     // a red alert`;

const USAGE = `{last.authorId === me && <Ticks status={last.status} />}`;

const INBOX = `<span className={inbox.preview}>
  {isMine && <Ticks status={last.status} />}
  {preview}
</span>`;

const LINE = `// In the thread the same states are words, under my last message:
// Sending…, Sent, Delivered, Read, or Not delivered · Retry
<MessageRow {...row} showStatus onRetry={retry} />`;

const RECEIPTS = `<MessageRow {...row} isGroup showStatus onShowReceipts={(m) =>
  openSheet(<ReceiptSheet message={m} chat={chat} onClose={closeSheet} />)
} />`;

export default function TicksPage() {
  return (
    <>
      <Preview code={HERO} minHeight={220}><TicksAll /></Preview>

      <Source slug="ticks" />
      <Usage slug="ticks" code={USAGE}>
        <p>
          A message&apos;s <Code>status</Code> moves from pending to sent, delivered and read, or to failed. The inbox shows it
          as ticks before the preview of your own last message; the thread spells it out under the message itself.
          Someone who has turned read receipts off only ever shows as delivered.
        </p>
      </Usage>

      <Section title="In the inbox">
        <Preview code={INBOX} minHeight={160}><TicksInbox /></Preview>
      </Section>

      <Section title="In the thread">
        <p>Words, not ticks, and only under the last of my messages while the conversation is still on it: three newer messages and it goes. A failure always stays.</p>
        <Preview code={LINE} minHeight={320}><BubbleStatuses /></Preview>
      </Section>

      <Section title="Read by">
        <p>
          In a group, Read becomes Read by 3, with a chevron. It opens Message info: who has read it, earliest first,
          with the time each did, then who it&apos;s only delivered to.
        </p>
        <Preview code={RECEIPTS} minHeight={520}><ReadByGroup /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Show where my own messages have got to; never theirs.",
            "Let blue mean read, and nothing else.",
          ]}
          donts={[
            "Show ticks on every bubble in the thread.",
            "Show read when someone has turned receipts off.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="Ticks" props={[
          ["status", `"pending" | "sent" | "delivered" | "read" | "failed"`, "—", "Where the message has got to."],
        ]} />
        <ApiTable name="ReceiptSheet" props={[
          ["message", "Message", "—", "The message, with its readBy times."],
          ["chat", "Chat", "—", "Its chat, for who else is in it."],
          ["onClose", "() => void", "—", "Closed."],
        ]} />
      </Section>
    </>
  );
}
