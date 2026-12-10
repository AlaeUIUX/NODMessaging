import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { AmountPick } from "../../demos/mindFields";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const [value, setValue] = useState("2400")
const [currency, setCurrency] = useState("EUR")

<AmountField value={value} currency={currency} onChange={setValue} onCurrency={setCurrency} />`;

const USAGE = `<AmountField value={value} currency={currency} onChange={setValue} onCurrency={setCurrency} />`;

export default function AmountFieldPage() {
  return (
    <>
      <Preview code={HERO} minHeight={460} align="start"><AmountPick /></Preview>

      <Source slug="amount-field" />
      <Usage slug="amount-field" code={USAGE}>
        <p>The value stays a string while it&apos;s typed (so <Code>24,</Code> isn&apos;t lost); turn it into a number when you save. Tap the currency for the list: the ones you used recently, then the common ones receipts know, then every other. Search by code, name or country.</p>
      </Usage>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Start on the person's last currency, else their region's.",
            "Show money with formatMoney, so €2,400 and 2.400 € follow the visitor's locale.",
            "Give currencies their flag and code, never a symbol alone: $ is several currencies.",
          ]}
          donts={[
            "Put the currency in a separate field below the amount.",
            "Turn the text into a number on every key.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="AmountField" props={[
          ["value", "string", "—", "The amount as typed."],
          ["currency", "string", "—", "An ISO code: EUR, GBP, AED."],
          ["onChange", "(v: string) => void", "—", "Runs as it's typed."],
          ["onCurrency", "(code: string) => void", "—", "A currency was picked from the list."],
          ["onEnter", "() => void", "—", "Return was pressed."],
          ["autoFocus", "boolean", "false", "Focus it when the sheet opens."],
        ]} />
      </Section>
    </>
  );
}
