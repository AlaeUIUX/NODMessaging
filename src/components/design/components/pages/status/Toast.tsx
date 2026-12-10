import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { ToastAll, ToastMind, ToastPlain, ToastUndo } from "../../demos/status-feedback";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const { toast } = useChatUi()

toast("Copied")
toast("Added “Print the badges” to Launch", [
  { label: "Open board", run: () => openBoard(id) },
])`;

const USAGE = `const { toast } = useChatUi()

toast("Unpinned")`;

const UNDO = `toast(on ? "Chat archived" : "Chat unarchived", [
  { label: "Undo", run: () => setArchived(!on) },
])`;

const MIND = `// ChatView only: Mind's mark leads it instead of the tick.
flash(\`Saved to \${where}\`, [
  { label: waiting ? "Sort" : "Move", run: choose },
  { label: "Done", run: () => {} },
], { mind: true })`;

export default function ToastPage() {
  return (
    <>
      <Preview code={HERO} minHeight={460}><ToastAll /></Preview>

      <Source slug="toast">
        <p>The toast belongs to the chat screen: <Code>ChatView</Code> draws it and hands <Code>toast()</Code> to everything inside through <Code>useChatUi()</Code>. Cards, sheets and menus call it; they never draw their own. The inbox and Explore have the same toast with their own <Code>flash()</Code>.</p>
      </Source>
      <Usage slug="toast" code={USAGE}>
        <p>Say what happened in a few words, past tense, and call it after the change is made. One toast at a time: a new one replaces the last. It goes by itself after 1.8 seconds.</p>
      </Usage>

      <Section title="On its own">
        <p>A tick and the words. Nothing to tap, so it doesn&apos;t take touches from what&apos;s under it.</p>
        <Preview code={USAGE} minHeight={420}><ToastPlain /></Preview>
      </Section>

      <Section title="With an action">
        <p>Up to two buttons. They keep it up for 4.2 seconds, long enough to tap. The last button is the strong one. Undo puts back exactly what the tap changed.</p>
        <Preview code={UNDO} minHeight={420}><ToastUndo /></Preview>
      </Section>

      <Section title="Saved to Mind">
        <p>After Save to Mind the toast leads with Mind&apos;s mark, the place the message flies to. Its buttons are the obvious next step: Move, or Sort when it waits in Unassigned.</p>
        <Preview code={MIND} minHeight={420}><ToastMind /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Say what happened: Copied, Chat archived, Saved to 🧳 Vienna trip.",
            "Offer Undo for anything a tap took away that's easy to put back.",
            "Keep button labels to one short word, so where it went is never cut off.",
          ]}
          donts={[
            "Use a toast for an error the person has to act on. Show it where it happened, or use an alert.",
            "Ask a question in a toast. It's gone before they can answer.",
            "Stack toasts or show one for every small change, like a switch flipping.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="useChatUi().toast" props={[
          ["text", "string", "—", "What happened. Emoji shortcodes are turned into emoji."],
          ["actions", "{ label: string; run: () => void }[]", "—", "Up to two buttons. Tapping one closes the toast, then runs it."],
        ]} />
        <ApiTable name="ChatView flash() options" props={[
          ["mind", "boolean", "false", "Leads with Mind's mark instead of the tick. Used after Save to Mind."],
        ]} />
      </Section>
    </>
  );
}
