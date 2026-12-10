import { Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { WheelBuild, WheelHero } from "../../demos/cardsPlay";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<WheelCard message={message} card={message.card} interactive />`;

const USAGE = `ui.openSheet(<WheelBuilder onSend={share} onClose={ui.closeSheet} />)`;

export default function WheelPage() {
  return (
    <>
      <Preview code={HERO}><WheelHero /></Preview>

      <Source slug="wheel" />
      <Usage slug="wheel" code={USAGE}>
        <p>Tap Spin. It turns a few times and stops with the chosen slice under the pointer, the same slice on everyone’s phone. The foot says what it landed on and who spun; spin again and it counts.</p>
      </Usage>

      <Section title="Making one">
        <p>What you’re deciding and at least two slices, or one of the ideas: Where do we eat?</p>
        <Preview code={USAGE}><WheelBuild /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Keep slices short; long ones are cut at ten letters."]}
          donts={["Spin for something people should vote on. That’s a poll."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="WheelCard" props={[
          ["message", "Message", "—", "The wheel message."],
          ["card", "{ type: \"wheel\" }", "—", "Its card."],
          ["interactive", "boolean", "—", "False disables Spin."],
        ]} />
        <ApiTable name="WheelBuilder" props={[
          ["onSend", "(card: Card, summary: string) => void", "—", "Runs with the wheel and its question."],
          ["onClose", "() => void", "—", "Runs when the sheet has closed."],
        ]} />
        <ApiTable name="Card · wheel" props={[
          ["question", "string", "—", "What it decides."],
          ["options", "string[]", "—", "The slices."],
          ["spins", "{ by, index, at }[]", "[]", "Every spin: who, where it landed, when."],
        ]} />
      </Section>
    </>
  );
}
