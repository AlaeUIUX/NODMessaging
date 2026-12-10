import { Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { EventBuild, EventHero } from "../../demos/cardsTogether";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<CardView message={message} interactive />`;

const USAGE = `ui.openSheet(<EventBuilder onSend={share} onClose={ui.closeSheet} />)`;

export default function EventPage() {
  return (
    <>
      <Preview code={HERO}><EventHero /></Preview>

      <Source slug="event" />
      <Usage slug="event" code={USAGE}>
        <p>The date sits in a tile, the day, time and place beside it. Going, Maybe and Can’t each show how many; tap yours again to take it back. Add to calendar downloads an .ics file for an hour from the start.</p>
      </Usage>

      <Section title="Making one">
        <p>What’s happening, when it starts (the calendar and the time wheels, with a line that says it back: “Tomorrow at 14:00”) and where. No place sends as To be decided.</p>
        <Preview code={USAGE}><EventBuild /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Name it the way people say it: Design crit.",
            "Give a place someone can find.",
          ]}
          donts={[
            "Send an event for a day with several stops. That’s a plan.",
            "Use it to ask a question with more than three answers. That’s a poll.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="EventBuilder" props={[
          ["onSend", "(card: Card, summary: string) => void", "—", "Runs with the event and “Event: Design crit”."],
          ["onClose", "() => void", "—", "Runs when the sheet has closed."],
        ]} />
        <ApiTable name="Card · event" props={[
          ["title", "string", "—", "What’s happening."],
          ["startsAt", "number", "—", "When it starts (ms)."],
          ["place", "string", "—", "Where."],
          ["rsvps", "Record<string, \"going\" | \"maybe\" | \"no\">", "{}", "Each person’s answer."],
        ]} />
      </Section>
    </>
  );
}
