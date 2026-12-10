import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { LiveChat } from "../../demos/messagesThread";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const [menu, setMenu] = useState<MenuState | null>(null)

// The row calls this on a long press, a right-click or Enter:
const openMenu = (message, pos, bubble, armed) => {
  const host = screenRef.current.getBoundingClientRect()
  const r = bubble.getBoundingClientRect()
  setMenu({
    message, pos, armed,
    rect: { top: r.top - host.top, left: r.left - host.left, width: r.width, height: r.height },
    bounds: { width: host.width, height: host.height },
  })
}

{menu && (
  <MessageOverlay
    {...menu}
    isMine={menu.message.authorId === me}
    meId={me}
    onClose={() => setMenu(null)}
    onReact={(emoji) => toggleReaction(menu.message, emoji)}
    onReply={() => setReplyTo(menu.message)}
    onCopy={copy}
    onEdit={() => setEditing(menu.message)}
    onPin={canPin ? pin : undefined}
    onSave={saveToMind}
    onTask={makeTask}
    onDelete={() => deleteMessage(menu.message)}
  />
)}`;

const USAGE = `<MessageRow {...row} onMenu={openMenu} focused={menu?.message.id === row.message.id} />

{menu && <MessageOverlay {...menu} {...actions} onClose={() => setMenu(null)} />}`;

export default function MessageMenuPage() {
  return (
    <>
      <Preview code={HERO} minHeight={680}><LiveChat composer={false} autoMenu /></Preview>
      <p>
        Live. Pick a reaction and it flies onto the bubble. + opens every reaction. Hold one of your own messages for
        Edit and Delete.
      </p>

      <Source slug="message-menu" />
      <Usage slug="message-menu" code={USAGE}>
        <p>
          It covers the chat screen, blurs it, and lifts a copy of the bubble to where it was. Pass the bubble&apos;s
          rectangle and the screen&apos;s size, relative to the screen; it nudges the copy as little as it can to fit the
          reactions above and the actions below. Set <Code>focused</Code> on the row while it&apos;s open, so the original
          hides under the copy. Every action closes the menu first, then runs.
        </p>
      </Usage>

      <Section title="What it offers">
        <p>Only what applies to that message, in this order:</p>
        <ul>
          <li><b>Reply</b>, always.</li>
          <li><b>Copy</b>, for text.</li>
          <li><b>Edit</b>, for your own text.</li>
          <li><b>Pin</b> or <b>Unpin</b>, if your role may. Leave out <Code>onPin</Code> and it goes.</li>
          <li><b>Save to Mind</b>, always.</li>
          <li><b>Make a task</b>, for anything but a board.</li>
          <li><b>Delete</b>, in red, after a line, for your own.</li>
        </ul>
      </Section>

      <Section title="Opening it">
        <p>
          A long press (380 ms) on touch, a right-click or a long press with a mouse, and Enter or the menu key on a
          focused bubble. <Code>armed</Code> says it came from a held finger: lifting that finger doesn&apos;t close it, and
          sliding onto an item and letting go picks it. A tap outside or Escape closes it, after a moment, so the
          lift itself never does.
        </p>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Offer only what that person may do to that message.",
            "Keep Delete last, apart, and in red.",
            "Show what happened after: a toast, the bubble catching the light, the reaction landing.",
          ]}
          donts={[
            "Ask before deleting. It's one message, and it's said as it goes.",
            "Add actions that belong in a card's own buttons.",
            "Open it on a single tap. Taps are for links, photos and cards.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="MessageOverlay" props={[
          ["message", "Message", "—", "The held message."],
          ["isMine", "boolean", "—", "Mine: the copy and menu sit right, and Edit and Delete show."],
          ["pos", "BubblePos", "—", "Its place in a run, so the copy keeps its corners."],
          ["rect", "{ top, left, width, height }", "—", "The bubble, relative to the screen."],
          ["bounds", "{ width, height }", "—", "The screen's size."],
          ["armed", "boolean", "—", "Opened by a held finger: slide and release to pick."],
          ["meId", "string", "—", "Who I am, to mark the reactions I've already sent."],
          ["onReact", "(emoji: string) => void", "—", "A reaction, added or taken back."],
          ["onReply", "() => void", "—", "Reply."],
          ["onCopy", "() => void", "—", "Copy."],
          ["onEdit", "() => void", "—", "Edit (mine)."],
          ["onPin", "() => void", "—", "Pin or Unpin. Leave out where pinning isn't allowed."],
          ["onSave", "() => void", "—", "Save to Mind."],
          ["onTask", "() => void", "—", "Make a task."],
          ["onDelete", "() => void", "—", "Delete (mine)."],
          ["onClose", "() => void", "—", "Closed, after it's faded. Unmount it here."],
        ]} />
      </Section>
    </>
  );
}
