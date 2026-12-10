import { Code, Section } from "../../kit";
import { ApiTable, Guidance } from "../Api";
import { DateBasic, DateEmpty } from "../Demos";
import { Source, Usage } from "../Parts";
import { Preview } from "../Preview";

const HERO = `const [due, setDue] = useState<number | null>(friday9am)

<Sheet title="Chairs to Hall B" solid onClose={close} action={{ label: "Done", onClick: save }}>
  <DateField label="Due" value={due} onChange={setDue} />
</Sheet>`;

const USAGE = `<DateField label="Due" value={due} onChange={setDue} />`;

const EMPTY = `const [day, setDay] = useState<number | null>(null)

<DateField label="Day" value={day} onChange={setDay} empty="Choose a day" />`;

export default function DatePickerPage() {
  return (
    <>
      <Preview code={HERO} minHeight={600}><DateBasic /></Preview>

      <Source slug="date-picker" />
      <Usage slug="date-picker" code={USAGE}>
        <p>Values are timestamps in milliseconds. Picking a day keeps the time of day the value already had, so a due time survives a change of day. Use it inside a <Code>Sheet</Code>: the calendar opens over the screen the sheet is on.</p>
      </Usage>

      <Section title="No date yet">
        <p>With <Code>null</Code>, the pill says so in grey and the calendar opens on today (or <Code>start</Code>).</p>
        <Preview code={EMPTY} minHeight={600}><DateEmpty /></Preview>
      </Section>

      <Section title="Keyboard">
        <p>The chosen day takes focus when the calendar opens. Arrow keys move by day and week, Page Up and Page Down by month, Enter picks, Escape closes.</p>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Label the row with what the date is for: Due, Day, Ends.",
            "Pass min when days before it make no sense (an event's end).",
            "Pair it with a Time picker, or use DateTimeField, for a moment.",
          ]}
          donts={[
            "Ask people to type a date.",
            "Open it on its own outside a sheet: the calendar needs a screen to cover.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="DateField" props={[
          ["label", "string", "—", "The row's label, also used to name the pill."],
          ["value", "number | null", "—", "The date, as a timestamp. null shows empty."],
          ["onChange", "(ts: number) => void", "—", "Runs with the picked day, at value's time of day."],
          ["empty", "string", `"Choose"`, "What the pill says with no date."],
          ["start", "number", "today", "Where the calendar opens, and the time a pick gets, while there's no date."],
          ["set", "boolean", "false", "Rings the row: the date is one the person chose, not a preset."],
        ]} />
      </Section>
    </>
  );
}
