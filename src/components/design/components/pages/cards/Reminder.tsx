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
        <p>The bell rocks while it’s waiting and the line counts down: <Code>15:30 · in 3 hours</Code>. Once it rings the card dims and says when. If notifications are off, the card says so and offers Turn on.</p>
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
