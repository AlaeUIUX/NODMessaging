import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { ComposerAlone, DragRow } from "../../demos/messagesBits";
import { LiveChat } from "../../demos/messagesThread";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<Composer
  chatId={chat.id}
  meId={me}
  members={members}
  placeholder="Message Charles"
  replyTo={replyTo}
  editing={editing}
  onCancelReply={() => setReplyTo(null)}
  onCancelEdit={() => setEditing(null)}
  onSend={(body, attachments) => send(chat.id, body, { replyToId: replyTo?.id ?? null, attachments })}
  onSaveEdit={(body) => editMessage(editing, body)}
  onTyping={(on) => setTyping(chat.id, on)}
  onHint={toast}
  onOpenAdd={() => openSheet(<AddSheet onPick={startFlow} onClose={closeSheet} />)}
  onQuick={startFlow}
  incoming={picked}
/>`;

const USAGE = `<Composer
  chatId={chat.id}
  meId={me}
  members={members}
  placeholder="Message NOD Team"
  replyTo={null}
  editing={null}
  onSend={(body, attachments) => send(chat.id, body, { attachments })}
  {...rest}
/>`;

const REPLY = `const [replyTo, setReplyTo] = useState<Message | null>(null)

// A swipe on a bubble, or Reply in its menu, sets it:
<MessageRow {...row} onReply={setReplyTo} />

<Composer
  {...props}
  replyTo={replyTo}
  onCancelReply={() => setReplyTo(null)}
  onSend={(body) => { send(chat.id, body, { replyToId: replyTo?.id ?? null }); setReplyTo(null) }}
/>`;

const EDIT = `<Composer
  {...props}
  editing={editing}                       // its text fills the field
  onCancelEdit={() => setEditing(null)}
  onSaveEdit={(body) => { editMessage(editing, body); setEditing(null) }}
/>`;

const DRAG = `// Any sideways row: touch scrolls natively; a mouse drags it,
// with momentum, springing back at the ends.
<DragScroll className={styles.chips} sideWheel={false}>
  {filters.map((f) => <button key={f} className={styles.chip}>{f}</button>)}
</DragScroll>`;

export default function ComposerPage() {
  return (
    <>
      <Preview code={HERO} minHeight={680}><LiveChat /></Preview>
      <p>
        Live: type and send, and Charles answers. Tap the field and it opens into a card with its toolbar: + for cards,
        Aa for formatting, @ to mention, then a poll, a checklist and a reminder. Type @ for the people in the chat.
      </p>

      <Source slug="composer" />
      <Usage slug="composer" code={USAGE}>
        <p>
          It sits at the foot of the chat screen. It keeps the draft for each chat as you type, so leaving and coming
          back finds it there. It says when you&apos;re typing, a few seconds at a time. Files can be dropped or pasted
          onto it. It doesn&apos;t send anything itself: <Code>onSend</Code> gets the text, as markdown, and the files.
        </p>
      </Usage>

      <Section title="Replying">
        <p>A quote of the message sits over the field, with a close button. Sending clears it.</p>
        <Preview code={REPLY} minHeight={360}><ComposerAlone mode="reply" /></Preview>
      </Section>

      <Section title="Editing">
        <p>The message&apos;s text fills the field and Send becomes a tick. An edit changes the words only; files wait for the next send.</p>
        <Preview code={EDIT} minHeight={360}><ComposerAlone mode="edit" /></Preview>
      </Section>

      <Section title="Formatting">
        <p>
          Aa swaps the toolbar for formatting, in Slack&apos;s order: bold, italic, underline, strikethrough, heading, then
          link, then lists, quote and code. ⌘B, ⌘I, ⌘U and ⌘K work too. A paste comes in as plain text, so no one
          else&apos;s styles leak in.
        </p>
      </Section>

      <Section title="Sideways rows">
        <p>
          The formatting row is a <Code>DragScroll</Code>, and so are the inbox chips, Explore&apos;s shelves and a
          group&apos;s channels. With a mouse it drags and glides like the touch version.
        </p>
        <Preview code={DRAG} minHeight={140}><DragRow /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Name the chat in the placeholder: Message Charles, Message #design.",
            "Clear the reply or the edit once it's sent.",
            "Send hints (a file too large, dictation blocked) through onHint, as a toast.",
          ]}
          donts={[
            "Disable the field while sending. Messages queue and retry on their own.",
            "Add buttons to the field. Its toolbar shows when it's open.",
            "Use it for forms. A sheet's fields are plain inputs.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="Composer" props={[
          ["chatId", "string", "—", "Which chat: the draft is kept per chat and person."],
          ["meId", "string", "—", "Who's writing."],
          ["members", "User[]", "—", "Who can be @mentioned."],
          ["placeholder", "string", "—", "What the empty field says."],
          ["replyTo", "Message | null", "—", "Shows the quote over the field."],
          ["editing", "Message | null", "—", "Fills the field with that message, and Send saves it."],
          ["onCancelReply", "() => void", "—", "The quote's close button."],
          ["onCancelEdit", "() => void", "—", "The edit's close button."],
          ["onSend", "(body: string, attachments: Attachment[]) => void", "—", "Send: markdown text and the files."],
          ["onSaveEdit", "(body: string) => void", "—", "Send while editing."],
          ["onTyping", "(isTyping: boolean) => void", "—", "Typing started or stopped."],
          ["onHint", "(text: string) => void", "—", "A short note for the person, as a toast."],
          ["onOpenAdd", "() => void", "—", "The + button: open Add to message."],
          ["onQuick", `(kind: AddKind) => void`, "—", "A poll, checklist or reminder from the toolbar."],
          ["incoming", "{ files: File[]; id: number } | null", "—", "Files picked elsewhere on the screen (photos, camera), to add to the tray."],
        ]} />
        <ApiTable name="DragScroll" props={[
          ["sideWheel", "boolean", "true", "A mouse wheel's up and down scroll it sideways. Off inside a page that scrolls."],
          ["glide", "boolean", "false", "A row of cards: a throw lands on a card."],
          ["…div props", "HTMLAttributes<HTMLDivElement>", "—", "className, role, aria-label and the rest."],
        ]} />
      </Section>
    </>
  );
}
