import Link from "next/link";
import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { InvoiceHero, InvoicePaper, PaymentRequest } from "../../demos/cardsMoney";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `// CardView draws a payment request that carries an invoice as one.
<InvoiceCardView message={message} card={card} invoice={card.invoice} interactive />`;

const USAGE = `ui.openSheet(<InvoiceSheet message={message} />)`;

const SEND = `// The request sheet, with Add an invoice on.
<PaymentBuilder mode="request" members={members} onSend={share} onClose={close} />`;

export default function InvoicePage() {
  return (
    <>
      <Preview code={HERO}><InvoiceHero /></Preview>

      <Source slug="invoice" />
      <Usage slug="invoice" code={USAGE}>
        <p>An invoice is a <Link href="/design/components/payment">payment request</Link> with <Code>invoice</Code> set, billed to one person. The card shows the number, the total, when it’s due and whether it’s paid; View invoice opens the paper, and whoever it’s billed to pays from there.</p>
      </Usage>

      <Section title="The paper">
        <p>Laid out like the printed one: from, bill to, issued and due, the lines, VAT and the total, and the sender’s note. A stamp says Paid, or when it’s due, and turns red once it’s late.</p>
        <Preview code={USAGE}><InvoicePaper /></Preview>
      </Section>

      <Section title="Sending one">
        <p>In Request money, turn on Add an invoice: pick one person, add lines with a quantity and a price, set VAT (none, 10% or 20%) and terms. The lines set the amount. Numbers count up per sender: INV-0001, INV-0002.</p>
        <Preview code={SEND}><PaymentRequest /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Write lines the way the client will read them: Workshop facilitation.",
            "Put payment details in the note.",
          ]}
          donts={[
            "Invoice several people at once. Send one each.",
            "Use an invoice to split lunch. That’s a request or Split bill.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="InvoiceCardView" props={[
          ["message", "Message", "—", "The request message."],
          ["card", "Payment", "—", "Its payment card."],
          ["invoice", "Invoice", "—", "The card’s invoice."],
          ["interactive", "boolean", "—", "False hides Pay."],
        ]} />
        <ApiTable name="InvoiceSheet" props={[
          ["message", "Message", "—", "The request. The sheet reads it live, so a payment from another tab shows straight away."],
        ]} />
        <ApiTable name="Invoice" props={[
          ["number", "string", "—", "“INV-0007”, numbered per sender."],
          ["issuedAt, dueAt", "number", "—", "When it was sent and when it’s due (ms)."],
          ["lines", "{ id, description, quantity, unit }[]", "—", "unit is cents."],
          ["taxRate", "number", "—", "VAT in percent, on top of the lines."],
          ["note", "string", "—", "Terms, bank details or a thank-you."],
        ]} />
      </Section>
    </>
  );
}
