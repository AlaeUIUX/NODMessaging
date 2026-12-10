import { Code, Section } from "../../kit";
import { ApiTable, Guidance } from "../Api";
import { TimeBasic, TimeClearable, TimeMoment } from "../Demos";
import { Source, Usage } from "../Parts";
import { Preview } from "../Preview";

const HERO = `const [time, setTime] = useState<number | null>(14 * 60)

<Sheet title="Reminder" solid onClose={close} action={{ label: "Done", onClick: save }}>
  <TimeField label="Remind me at" value={time} onChange={setTime} />
</Sheet>`;

const USAGE = `<TimeField label="Remind me at" value={minutes} onChange={setMinutes} />`;

const CLEAR = `<p className={styles.sheetLabel}>Arrive</p>
<TimePill
  label="Arrive"
  value={arrive}
  onChange={setArrive}
  clearable
  look="field"
  className={styles.plainInput}
/>`;

const MOMENT = `const [when, setWhen] = useState(tomorrowAt1930)

<DateTimeField label="Starts" value={when} onChange={setWhen} min={Date.now()} />`;

export default function TimePickerPage() {
  return (
    <>
      <Preview code={HERO} minHeight={600}><TimeBasic /></Preview>

      <Source slug="time-picker" />
      <Usage slug="time-picker" code={USAGE}>
        <p>Times are minutes after midnight (14:00 is <Code>840</Code>). The wheels follow the phone: 24-hour, or 12-hour with AM and PM where the phone uses that. Use it inside a <Code>Sheet</Code>, like the date picker.</p>
      </Usage>

      <Section title="Field, and Anytime">
        <p><Code>look=&quot;field&quot;</Code> shapes it like the text fields around it, for a form of stacked fields. <Code>clearable</Code> adds a button under the wheels that takes the time away, showing <Code>empty</Code>.</p>
        <Preview code={CLEAR} minHeight={600}><TimeClearable /></Preview>
      </Section>

      <Section title="Day and time">
        <p>A moment, the way Calendar asks for an event&apos;s start: one row, the day in one pill and the time in another.</p>
        <Preview code={MOMENT} minHeight={600}><TimeMoment /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Step in 5 minutes unless the job needs exact minutes.",
            "Use Anytime (clearable) when no time is a real answer, like a plan's stop.",
          ]}
          donts={[
            "Show a clock face or a text box for a time.",
            "Force 24-hour or 12-hour: the phone decides.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="TimePill" props={[
          ["value", "number | null", "—", "Minutes after midnight. null shows empty."],
          ["onChange", "(min: number | null) => void", "—", "Runs as the wheels turn. null when cleared."],
          ["label", "string", "—", "Its name for screen readers."],
          ["look", `"pill" | "field"`, `"pill"`, "A pill at the end of a row, or a field in a form."],
          ["clearable", "boolean", "false", "Adds a button that clears the time."],
          ["empty", "string", `"Anytime"`, "What it says with no time."],
          ["step", "number", "5", "Minutes between the wheel's stops."],
          ["className", "string", "—", "For look=\"field\": the text fields' class, so it matches them."],
        ]} />
        <ApiTable name="TimeField" props={[
          ["label", "string", "—", "The row's label, shown beside the pill. Takes every TimePill prop too."],
        ]} />
        <ApiTable name="DateTimeField" props={[
          ["label", "string", "—", "The row's label."],
          ["value", "number", "—", "The moment, as a timestamp."],
          ["onChange", "(ms: number) => void", "—", "Runs when the day or the time changes."],
          ["min", "number", "—", "Days before this can't be picked."],
        ]} />
      </Section>
    </>
  );
}
