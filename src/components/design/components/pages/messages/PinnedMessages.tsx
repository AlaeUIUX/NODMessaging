import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { LiveChat } from "../../demos/messagesThread";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const pins = activePins(messages, now)   // newest first, expired ones gone

{pins.length > 0 && (
  <PinnedBar
    key={pins[0].id}            // a new pin shows first
    pins={pins}
    me={me}
    group={chat.kind === "group"}
    onJump={jumpTo}
    onOpenList={() => openSheet(<PinnedSheet chatId={chat.id} me={me} canPin onClose={closeSheet} onJump={jumpTo} onUnpin={togglePin} />)}
  />
)}`;

const USAGE = `// From the message menu:
openSheet(
  <PinSheet message={m} chatId={chat.id} onClose={closeSheet} onPin={(forMs) => togglePin(m, forMs)} />,
)`;

const PIN = `<PinSheet
  message={message}
  chatId={chat.id}
  onClose={closeSheet}
  onPin={(forMs) => togglePin(message, forMs)}
/>`;

const LIST = `<PinnedSheet
  chatId={chat.id}
  me={me}
  canPin={can(me, "pin")}
  onClose={closeSheet}
  onJump={jumpTo}
  onUnpin={(m) => togglePin(m)}
/>`;

export default function PinnedMessagesPage() {
  return (
    <>
      <Preview code={HERO} minHeight={680}><LiveChat pins /></Preview>
      <p>
        Live, with two messages pinned. Tap the bar to go to one; it moves on to the next. The pin at its end lists
        them all. Hold any message and choose Pin to pin another.
      </p>

      <Source slug="pinned-messages" />
      <Usage slug="pinned-messages" code={USAGE}>
        <p>
          Three pieces, the way WhatsApp does it: the bar under the header, the sheet that asks for how long, and the
          sheet that lists them. Pins live on the message (<Code>pinned</Code> and <Code>pin</Code>), so everyone in the
          chat sees the same ones, and each lapses on its own.
        </p>
      </Usage>

      <Section title="Pinned bar">
        <p>
          One pin at a time, newest first, with steps on the left when there are several. In a group it says who wrote
          it. Tapping scrolls to the message and flashes it, then shows the next.
        </p>
      </Section>

      <Section title="Pin sheet">
        <p>
          For how long: 24 hours, 7 days (the default) or 30 days. With three pinned already, it says which one makes
          room, by quoting it.
        </p>
        <Preview code={PIN} minHeight={680}><LiveChat pins sheet="pin" composer={false} /></Preview>
      </Section>

      <Section title="Pinned sheet">
        <p>Every pin: who wrote it, the message, how long it has left and who pinned it. Tap one to go to it, or Unpin. It reads live, so an unpinned row leaves.</p>
        <Preview code={LIST} minHeight={680}><LiveChat pins sheet="pinned" composer={false} /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Pin what people will come back for: the address, the plan, the deadline.",
            "Let pins lapse. A week is the default for a reason.",
            <>Pass <Code>canPin</Code> from the person&apos;s role; unpinning takes the same permission.</>,
          ]}
          donts={[
            "Pin a fourth. The oldest gives way, and the sheet says so first.",
            "Use pins for announcements. A group has #announcements.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="PinnedBar" props={[
          ["pins", "Message[]", "—", "Newest first (activePins)."],
          ["me", "string", "—", "Who I am: my pins say You."],
          ["group", "boolean", "—", "Say who wrote each one."],
          ["onJump", "(messageId: string) => void", "—", "Go to the message."],
          ["onOpenList", "() => void", "—", "The pin button: open the list."],
        ]} />
        <ApiTable name="PinSheet" props={[
          ["message", "Message", "—", "The message to pin."],
          ["chatId", "string", "—", "Its chat, to see what's pinned already."],
          ["onPin", "(forMs: number) => void", "—", "Pin, for this long."],
          ["onClose", "() => void", "—", "Closed."],
        ]} />
        <ApiTable name="PinnedSheet" props={[
          ["chatId", "string", "—", "Whose pins."],
          ["me", "string", "—", "Who I am."],
          ["canPin", "boolean", "—", "Show Unpin."],
          ["onJump", "(id: string) => void", "—", "Go to a pin, after the sheet closes."],
          ["onUnpin", "(m: Message) => void", "—", "Unpin."],
          ["onClose", "() => void", "—", "Closed."],
        ]} />
      </Section>
    </>
  );
}
