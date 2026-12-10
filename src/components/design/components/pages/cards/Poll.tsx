import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { PollAnonymous, PollBuild, PollClosed, PollHero } from "../../demos/cardsTogether";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `// In the thread: MessageRow hands any card message to CardView.
<CardView message={message} interactive />`;

const USAGE = `// Open the builder from the attach menu; send what it makes.
ui.openSheet(
  <PollBuilder
    onSend={(card, summary) => { sendCard(chat.id, card, summary); ui.closeSheet(); }}
    onClose={ui.closeSheet}
  />,
)`;

const CLOSED = `{
  type: "poll",
  question: "Standup time?",
  options: [
    { id: "so1", label: "9:30am", votes: ["jamshad", "salman"] },
    { id: "so2", label: "10:00am", votes: ["me", "charles", "reema"] },
  ],
  multiple: false,
  anonymous: false,
  closesAt: now - 2 * HOUR,
  closedAt: now - 2 * HOUR,
}`;

const ANON = `{
  type: "poll",
  question: "What should we bring to the offsite?",
  options: [...],
  multiple: true,   // squares, and pick as many as you like
  anonymous: true,  // no faces on the answers
  closesAt: now + 3 * DAY,
  closedAt: null,
}`;

export default function PollPage() {
  return (
    <>
      <Preview code={HERO}><PollHero /></Preview>

      <Source slug="poll">
        <p>Already in the app. The card is drawn by <Code>CardView</Code>, which picks the right card from <Code>message.card.type</Code>; the sheet that makes one is <Code>PollBuilder</Code>.</p>
      </Source>
      <Usage slug="poll" code={USAGE}>
        <p>Cards live on the message, so a vote is a change to the message and every tab sees it. <Code>CardView</Code> needs the chat store (<Code>useChat</Code>) and the chat’s screen (<Code>useChatUi</Code>) around it, as every card does.</p>
      </Usage>

      <Section title="Making one">
        <p>A question and at least two answers. Enter adds another answer, up to eight. More options holds Multiple choice, Anonymous and when it closes: 1 hour, 24 hours, 3 days or a week. Send it, and the others in the demo vote.</p>
        <Preview code={USAGE}><PollBuild /></Preview>
      </Section>

      <Section title="Closed">
        <p>When time runs out, or whoever asked taps End poll, the answers stop taking votes and the winner is marked. The foot says Final results.</p>
        <Preview code={CLOSED}><PollClosed /></Preview>
      </Section>

      <Section title="Multiple choice, anonymous">
        <p>Multiple choice turns the circles into squares. Anonymous drops the faces, so the card only shows how many.</p>
        <Preview code={ANON}><PollAnonymous /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Ask one thing, as a question: Where for lunch on Friday?",
            "Keep answers short enough for one line.",
            "Close it when the answer is needed, not a week later.",
          ]}
          donts={[
            "Use a poll for yes or no about coming along. That’s an event.",
            "Make it anonymous by habit. Seeing who picked what is half the point.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="CardView" props={[
          ["message", "Message", "—", "The card message. Its card picks what’s drawn."],
          ["interactive", "boolean", "—", "False draws it read-only, as in a quote or a search result."],
        ]} />
        <ApiTable name="PollBuilder" props={[
          ["onSend", "(card: Card, summary: string) => void", "—", "Runs with the poll and its preview line, “Poll: Where for lunch on Friday?”."],
          ["onClose", "() => void", "—", "Runs when the sheet has closed."],
        ]} />
        <ApiTable name="Card · poll" props={[
          ["question", "string", "—", "The title of the card."],
          ["options", "{ id, label, votes: string[] }[]", "—", "The answers, with who picked each."],
          ["multiple", "boolean", "false", "More than one answer each."],
          ["anonymous", "boolean", "false", "Hides who voted for what."],
          ["closesAt", "number", "—", "When it stops taking votes (ms)."],
          ["closedAt", "number | null", "null", "Set when it was ended early."],
        ]} />
      </Section>
    </>
  );
}
