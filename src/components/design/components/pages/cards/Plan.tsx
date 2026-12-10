import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { PlanBuild, PlanHero } from "../../demos/cardsTogether";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<PlanCardView message={message} card={message.card} interactive />`;

const USAGE = `ui.openSheet(<PlanBuilder onSend={share} onClose={ui.closeSheet} />)`;

export default function PlanPage() {
  return (
    <>
      <Preview code={HERO}><PlanHero /></Preview>

      <Source slug="plan" />
      <Usage slug="plan" code={USAGE}>
        <p><Code>CardView</Code> draws it for a <Code>plan</Code> card; use <Code>PlanCardView</Code> on its own when you already hold the card. The card shows five stops around the next open one, marks what’s on now, and adds up the cost per person. Tick a stop when it’s done. Open plan shows every day in a sheet, where whoever may edit changes stops.</p>
      </Usage>

      <Section title="Making one">
        <p>Four steps in one sheet: the plan’s name, when it starts (today, tomorrow, the coming Saturday or a day from the calendar), the stops for each day, then a look over it with Everyone can edit. A stop can be typed in one go, “13:00 Lunch at Figlmüller €16”, and it’s read into a time, a title, a place and a cost.</p>
        <Preview code={USAGE}><PlanBuild /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Give stops times when they matter, and leave them Anytime when they don’t.",
            "Put a cost on stops people pay for, so the total per person is right.",
          ]}
          donts={[
            "Use a plan for one thing at one time. That’s an event.",
            "Lock it in a group that plans together.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="PlanCardView" props={[
          ["message", "Message", "—", "The plan message."],
          ["card", "PlanCard", "—", "Its card."],
          ["interactive", "boolean", "—", "False draws it read-only."],
        ]} />
        <ApiTable name="PlanBuilder" props={[
          ["onSend", "(card: Card, summary: string) => void", "—", "Runs with the plan and its preview line."],
          ["onClose", "() => void", "—", "Runs when the sheet has closed."],
        ]} />
        <ApiTable name="Card · plan" props={[
          ["title", "string", "—", "The plan’s name."],
          ["days", "{ id, date, stops: PlanStop[] }[]", "—", "Stops by day. A stop has a time or null, a title, a place, a cost and who ticked it."],
          ["rsvps", "Record<string, Rsvp>", "{}", "I’m in, Maybe, Can’t."],
          ["everyoneCanEdit", "boolean", "—", "Anyone may change stops, not only whoever made it."],
        ]} />
      </Section>
    </>
  );
}
