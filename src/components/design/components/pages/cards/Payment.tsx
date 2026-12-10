import Link from "next/link";
import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { ConfirmLoop, PaymentHero, PaymentPay, PaymentRequest, PaymentStates } from "../../demos/cardsMoney";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<CardView message={message} interactive />`;

const USAGE = `ui.openSheet(
  <PaymentBuilder mode="request" members={members} onSend={share} onClose={ui.closeSheet} />,
)`;

const STATES = `{ type: "payment", mode: "request", amount: 45, note: "Studio Loft deposit",
  from: ["charles", "reema"], paidBy: [] }

{ type: "payment", mode: "sent", amount: 20, note: "Flowers for Sara",
  from: ["reema"], paidBy: [] }`;

const PAY = `<PaymentBuilder mode="pay" members={members} onSend={share} onClose={close} />`;

const CONFIRM = `const [confirming, setConfirming] = useState(false)

confirming
  ? <ConfirmPay amount="€18.50" onDone={markPaid} />
  : <button className={styles.primaryWide} onClick={() => setConfirming(true)}>Pay €18.50</button>`;

export default function PaymentPage() {
  return (
    <>
      <Preview code={HERO}><PaymentHero /></Preview>

      <Source slug="payment" />
      <Usage slug="payment" code={USAGE}>
        <p>A request lists who’s asked and who has paid. If you owe, Pay opens a sheet and Face ID confirms it; the card ticks you off and the toast says who got it. Payments are a demo: no real money moves, and the sheets say so.</p>
      </Usage>

      <Section title="Requested and sent">
        <p>Your own request waits for everyone and says Everyone has paid at the end. Money you sent is a receipt: a tick, who it went to, and what for.</p>
        <Preview code={STATES}><PaymentStates /></Preview>
      </Section>

      <Section title="Requesting">
        <p>The amount, what it’s for and who from. In a group you can ask several people at once. Add an invoice turns it into an <Link href="/design/components/invoice">Invoice</Link>.</p>
        <Preview code={USAGE}><PaymentRequest /></Preview>
      </Section>

      <Section title="Paying">
        <p>The same sheet with one person to pay, and Face ID before it sends.</p>
        <Preview code={PAY}><PaymentPay /></Preview>
      </Section>

      <Section title="Face ID step">
        <p><Code>ConfirmPay</Code> stands in for the button once it’s tapped: a scan ring, then a tick and “€18.50 sent”. It calls <Code>onDone</Code> when the tick has shown.</p>
        <Preview code={CONFIRM} minHeight={220}><ConfirmLoop /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Say what it’s for: Studio Loft deposit.",
            "Put the amount on the button: Pay €18.50.",
          ]}
          donts={[
            "Move money without the confirmation step.",
            "Split a receipt with a request. That’s Split bill.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="PaymentBuilder" props={[
          ["mode", "\"pay\" | \"request\"", "—", "Send money, or ask for it."],
          ["members", "User[]", "—", "Who it can go to or come from."],
          ["onSend", "(card: Card, summary: string) => void", "—", "Runs with the payment once it’s confirmed."],
          ["onClose", "() => void", "—", "Runs when the sheet has closed."],
        ]} />
        <ApiTable name="ConfirmPay" props={[
          ["amount", "string", "—", "As it should read: “€18.50”."],
          ["onDone", "() => void", "—", "Runs after the tick."],
        ]} />
        <ApiTable name="Card · payment" props={[
          ["mode", "\"request\" | \"sent\"", "—", "Asked for, or sent."],
          ["amount", "number", "—", "In euros."],
          ["note", "string", "\"\"", "What it’s for."],
          ["from", "string[]", "—", "A request: who’s asked. Sent: who got it."],
          ["paidBy", "string[]", "[]", "Who has paid a request."],
          ["invoice", "Invoice", "—", "Requests only: makes it an invoice."],
        ]} />
      </Section>
    </>
  );
}
