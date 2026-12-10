import { Code, Section } from "../../../kit";
import { ApiTable, Guidance, Tree } from "../../Api";
import { ThreadStatic } from "../../demos/messagesBits";
import { LiveChat } from "../../demos/messagesThread";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<MessageList
  chatId={chat.id}
  messages={messages}
  meId={me}
  isGroupChat={false}
  intro={{ title: "Charles", subtitle: "You and Charles are connected on NOD", glyph: "C", tone: "denim" }}
  firstUnreadId={firstUnreadId}
  typingUsers={typingUsers(chat.id)}
  hasEarlier={hasEarlier(chat.id)}
  onLoadEarlier={() => loadEarlier(chat.id)}
>
  {(row) => <MessageRow {...row} {...rowHandlers} />}
</MessageList>`;

const USAGE = `<MessageList {...thread}>
  {(row) => <MessageRow {...row} meId={me} isGroup={isGroup} {...handlers} />}
</MessageList>`;

const STATIC = `<MessageList
  chatId={chat.id}
  messages={messages}
  meId={me}
  isGroupChat
  intro={intro}
  firstUnreadId="t3"          // the New line goes above this one
  typingUsers={["reema"]}     // her face in the bubble, her name over it
  hasEarlier                  // Load earlier messages, instead of the intro
  onLoadEarlier={loadEarlier}
>
  {(row) => <MessageRow {...row} {...handlers} />}
</MessageList>`;

const NOTES = `// Lines between messages, at their time. Tappable when they lead somewhere.
<MessageList
  {...thread}
  notes={[{ id: "pin-1", at: pinnedAt, text: "Charles pinned a message", onTap: () => jumpTo(id) }]}
>`;

export default function ThreadPage() {
  return (
    <>
      <Preview code={HERO} minHeight={680}><LiveChat /></Preview>
      <p>
        This one is live, on the seed&apos;s chat with Charles: send something and he answers. Hold a bubble for the menu,
        swipe one to reply, double-tap for a heart. Nothing is saved.
      </p>

      <Source slug="thread" />
      <Usage slug="thread" code={USAGE}>
        <p>
          It owns the scroll and the reading order, and nothing else. For each message it works out the run, the gap
          above it, the day label and the New line, and passes them to the row you render. It lands at the bottom on
          open, keeps your place when earlier messages load, and shows a jump button with a count when you&apos;ve
          scrolled up and something new arrives.
        </p>
      </Usage>

      <Section title="Composition">
        <Tree lines={[
          "ChatView",
          "├── header            name, back, call",
          "├── PinnedBar         when something's pinned",
          "├── MessageList       this page",
          "│   ├── intro         or Load earlier messages",
          "│   ├── day label     Today 14:02",
          "│   ├── New           above the first unread",
          "│   ├── MessageRow    one per message",
          "│   ├── note          Charles pinned a message",
          "│   └── typing        faces and dots",
          "├── Composer",
          "└── MessageOverlay    while a message is held",
        ]} />
      </Section>

      <Section title="Day labels, New and typing">
        <p>
          A day label opens each day, with the time of its first message. The New line sits above the first message you
          haven&apos;t read. Someone typing shows as a bubble of dots; in a group it carries their faces, and their names
          above it.
        </p>
        <Preview code={STATIC} minHeight={540}><ThreadStatic /></Preview>
      </Section>

      <Section title="Notes">
        <p>Short lines between messages, for what happened rather than what was said: a pin, someone joining.</p>
        <Preview code={NOTES} minHeight={540}><ThreadStatic typing={[]} unread={false} note /></Preview>
      </Section>

      <Section title="Spacing">
        <p>
          Lines in one burst sit 4 apart, a pause from the same person opens 12, and a new speaker gets 18. Cards,
          photos and posts never sit flush: 10 even within a run. The gap is the only divider; there are no lines.
        </p>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Render rows through the children function, so runs and gaps stay right.",
            <>Pass <Code>firstUnreadId</Code> when the chat opens, and keep it while it&apos;s open.</>,
            "Say what happened in a note, in a few words.",
          ]}
          donts={[
            "Sort or group messages yourself before passing them.",
            "Add dividers between messages; the gaps do it.",
            "Scroll to the bottom when someone has scrolled up to read.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="MessageList" props={[
          ["chatId", "string", "—", "Which chat. A new one lands at the bottom."],
          ["messages", "Message[]", "—", "Oldest first."],
          ["meId", "string", "—", "Who I am: my messages go right."],
          ["isGroupChat", "boolean", "—", "Bylines, faces and named typing."],
          ["intro", "{ title, subtitle, glyph, tone, photo? }", "—", "Who it's with, at the very top."],
          ["firstUnreadId", "string | null", "—", "The New line goes above this message."],
          ["typingUsers", "string[]", "—", "Who's typing now."],
          ["hasEarlier", "boolean", "—", "Show Load earlier messages instead of the intro."],
          ["onLoadEarlier", "() => void", "—", "Load the page before. The scroll position holds."],
          ["notes", "{ id, at, text, onTap? }[]", "[]", "Lines between messages, at their time."],
          ["children", "(row: RowArgs) => ReactNode", "—", "Renders one message. RowArgs: message, quoted, isMine, pos, showAvatar, avatarSlot, showByline, showStatus, isNew."],
        ]} />
      </Section>
    </>
  );
}
