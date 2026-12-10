import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { BillBuild, BillHero } from "../../demos/cardsMoney";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<BillCardView message={message} card={message.card} interactive />`;

const USAGE = `ui.openSheet(<BillFlow onSend={share} onClose={ui.closeSheet} />)`;

export default function SplitBillPage() {
  return (
    <>
      <Preview code={HERO}><BillHero /></Preview>

      <Source slug="split-bill" />
      <Usage slug="split-bill" code={USAGE}>
        <p>Whoever paid sends the receipt. Everyone opens it, taps what they had, and pays their share; tax and tip are shared out the same way. The card says what’s unclaimed and who still owes, and whoever paid can mark someone settled.</p>
      </Usage>

      <Section title="Making one">
        <p>Four steps: take or choose a photo of the receipt (or try the sample, or type it), check what was read against the printed total, then tap who had each item. Lines that couldn’t be read are flagged, not guessed.</p>
        <Preview code={USAGE}><BillBuild /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Show the receipt’s total beside the lines’ total until they agree.",
            "Let people claim their own items; the sender only starts it.",
          ]}
          donts={[
            "Split evenly by default. People pay for what they had.",
            "Hide unclaimed items. They stay on the card until someone takes them.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="BillFlow" props={[
          ["onSend", "(card: Card, summary: string) => void", "—", "Runs with the bill and “Bill: Konjō Ramen · €89.60”."],
          ["onClose", "() => void", "—", "Runs when the sheet has closed."],
        ]} />
        <ApiTable name="BillCardView" props={[
          ["message", "Message", "—", "The bill message."],
          ["card", "BillCard", "—", "Its card."],
          ["interactive", "boolean", "—", "False draws it read-only."],
        ]} />
        <ApiTable name="Card · bill" props={[
          ["merchant", "string", "—", "Where it was."],
          ["currency", "string", "\"EUR\"", "The receipt’s currency."],
          ["items", "{ id, name, quantity, total }[]", "—", "The lines, totals in cents."],
          ["tax, tip, total", "number", "—", "In cents."],
          ["paidBy", "string", "—", "Who paid the bill."],
          ["claims", "Record<string, string[]>", "{}", "Who had each item."],
          ["paid", "string[]", "—", "Who has settled up."],
        ]} />
        <p>Read a receipt photo with <Code>/api/receipt</Code>; without a key set up, the sheet says so and offers the sample.</p>
      </Section>
    </>
  );
}
