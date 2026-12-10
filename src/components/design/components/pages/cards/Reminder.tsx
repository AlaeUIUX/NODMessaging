import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { ReminderBuild, ReminderHero } from "../../demos/cardsTogether";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<CardView message={message} interactive />`;

const USAGE = `ui.openSheet(
  <ReminderBuilder
    seed=""
    onClose={ui.closeSheet}
    onSend={async (card, summary) => {
      // Ask for notifications first; send either way.
      if (getPermission("notifications") === "prompt") await ui.ask("notifications");
      share(card, summary);
    }}
  />,
)`;

export default function ReminderPage() {
  return (
    <>
      <Preview code={HERO}><ReminderHero /></Preview>

      <Source slug="reminder" />
      <Usage slug="reminder" code={USAGE}>
        <p>It reads like every other card: the kicker says Reminder and who it rings for, then what, then when, <Code>15:30 · in 3h</Code>. The bell in the kicker rocks while it waits. Once it rings, the card dims and says <Code>Rang at 15:30</Code>.</p>
        <p>It always rings in the chat. A notification is extra, so the card offers one quietly: Notify me too, only to the people it rings for, only before it rings, and only if they haven’t answered the browser’s question yet.</p>
      </Usage>

      <Section title="Making one">
        <p>What to be reminded of, who for (Everyone here or Only me), and when: in a minute, in 20 minutes, in an hour, or tomorrow at 9:00.</p>
        <Preview code={USAGE}><ReminderBuild /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Start with the thing to do: Send the investor update.",
            "Use Only me for your own nudges in a group.",
          ]}
          donts={[
            "Set a reminder for a meeting people answer. That’s an event.",
            "Ring everyone for something only you need.",
            "Explain on the card what isn’t switched on. Offer it once, in a few words, or say nothing.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="ReminderBuilder" props={[
          ["onSend", "(card: Card, summary: string) => void", "—", "Runs with the reminder and “Reminder: Send the investor update”."],
          ["onClose", "() => void", "—", "Runs when the sheet has closed."],
          ["seed", "string", "—", "Text to start with, say from a message."],
        ]} />
        <ApiTable name="Card · reminder" props={[
          ["text", "string", "—", "What it’s about."],
          ["at", "number", "—", "When it rings (ms)."],
          ["audience", "\"me\" | \"everyone\"", "—", "Who it rings for."],
          ["firedAt", "number | null", "null", "When it rang."],
        ]} />
      </Section>
    </>
  );
}
