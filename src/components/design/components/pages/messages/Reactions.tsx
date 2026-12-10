import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { BubbleReactions, ReactionsOpen } from "../../demos/messagesBits";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const [sheetFor, setSheetFor] = useState<Message | null>(null)

<MessageRow {...row} onShowReactions={setSheetFor} />

{sheetFor && (
  <ReactionSheet
    message={sheetFor}
    meId={me}
    onRemove={(emoji) => toggleReaction(sheetFor, emoji)}
    onClose={() => setSheetFor(null)}
  />
)}`;

const USAGE = `<ReactionSheet message={message} meId={me} onRemove={remove} onClose={close} />`;

const BADGES = `toggleReaction(message, "❤️")   // adds mine, or takes it back

// message.reactions: one entry per emoji, in the order they were first used
[{ emoji: "🎉", userIds: ["reema", "salman", "jamshad"] }, { emoji: "❤️", userIds: ["reema"] }]`;

export default function ReactionsPage() {
  return (
    <>
      <Preview code={HERO} minHeight={580}><ReactionsOpen /></Preview>

      <Source slug="reactions" />
      <Usage slug="reactions" code={USAGE}>
        <p>
          Opens from a reaction badge. A tab for all of them, then one per emoji with its count; under them, who sent
          what. Your own row says Tap to remove: tapping it closes the sheet, then takes the reaction back.
        </p>
      </Usage>

      <Section title="Badges">
        <p>
          Badges hang off the bottom corner of the bubble, on the side nearest the middle of the screen. Yours is
          tinted blue. A count shows from two. One goes out with a shrink rather than vanishing. Double-tap the
          middle message for a heart; tap a badge for the sheet.
        </p>
        <Preview code={BADGES} minHeight={480}><BubbleReactions /></Preview>
      </Section>

      <Section title="Adding one">
        <p>
          A double-tap adds a heart, with a burst over the bubble. Holding the message offers six (❤️ 👍 😂 😮 😢 🔥) and +
          for more; see Message menu. There is no limit per person, and no picker of every emoji: the set is short on
          purpose.
        </p>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Let a reaction answer when a message would only say ok.",
            <>Take a reaction back the same way it was given: <Code>toggleReaction</Code> both ways.</>,
          ]}
          donts={[
            "Count reactions as votes. A poll is a card.",
            "Show reactions on deleted messages.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="ReactionSheet" props={[
          ["message", "Message", "—", "Whose reactions."],
          ["meId", "string", "—", "Who I am: my rows can be removed."],
          ["onRemove", "(emoji: string) => void", "—", "Runs after the sheet closes, when I tap my own row."],
          ["onClose", "() => void", "—", "Closed. Unmount it here."],
        ]} />
      </Section>
    </>
  );
}
