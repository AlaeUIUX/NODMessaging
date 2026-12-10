import Link from "next/link";
import { Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { SketchBuild, SketchHero } from "../../demos/cardsPlay";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<SketchCard message={message} card={message.card} interactive />`;

const USAGE = `ui.openSheet(<SketchBuilder onSend={share} onClose={ui.closeSheet} />)`;

export default function DoodlePage() {
  return (
    <>
      <Preview code={HERO}><SketchHero /></Preview>

      <Source slug="doodle">
        <p>Already in the app, though the attach menu hides its Artifacts group for now (<Link href="/design/components/attach-menu">Attach menu</Link>). Doodle, Tic-tac-toe and the Decision wheel are artifacts: small apps that live in a message, with their state on the card.</p>
      </Source>
      <Usage slug="doodle" code={USAGE}>
        <p>Draw with a finger or the mouse. Five inks, Undo takes back your own last stroke, Clear wipes the pad. The foot says who has drawn. Strokes are smoothed through their midpoints, so a quick line still looks drawn.</p>
      </Usage>

      <Section title="Making one">
        <p>A prompt, “What are we drawing?”, or one of the ideas under it.</p>
        <Preview code={USAGE}><SketchBuild /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Give it a prompt people can answer in a few strokes."]}
          donts={["Use it for a diagram to keep. Doodles are for fun, not for the record."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="SketchCard" props={[
          ["message", "Message", "—", "The doodle message."],
          ["card", "{ type: \"sketch\" }", "—", "Its card."],
          ["interactive", "boolean", "—", "False shows it without the tools."],
        ]} />
        <ApiTable name="SketchBuilder" props={[
          ["onSend", "(card: Card, summary: string) => void", "—", "Runs with an empty pad and its prompt."],
          ["onClose", "() => void", "—", "Runs when the sheet has closed."],
        ]} />
        <ApiTable name="Card · sketch" props={[
          ["prompt", "string", "—", "What to draw."],
          ["strokes", "{ id, by, color, size, pts: number[] }[]", "[]", "Each stroke: who, which ink, and its points as x, y pairs on a 300 × 220 pad."],
        ]} />
      </Section>
    </>
  );
}
