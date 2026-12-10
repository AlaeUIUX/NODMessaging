import { Code, Section } from "../../kit";
import { ApiTable, Guidance } from "../Api";
import { SegmentedThree, SegmentedTwo } from "../Demos";
import { Source, Usage } from "../Parts";
import { Preview } from "../Preview";

const HERO = `const [split, setSplit] = useState<"split" | "custom">("split")

<Segmented
  value={split}
  onChange={setSplit}
  options={[
    { id: "split", label: "Split evenly" },
    { id: "custom", label: "Custom" },
  ]}
/>`;

const USAGE = `<Segmented value={view} onChange={setView} options={[
  { id: "day", label: "Day" },
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
]} />`;

export default function SegmentedPage() {
  return (
    <>
      <Preview code={HERO}><SegmentedTwo /></Preview>

      <Source slug="segmented-control" />
      <Usage slug="segmented-control" code={USAGE}>
        <p>Typed by its ids: <Code>value</Code> and <Code>onChange</Code> only ever see one of the options you pass.</p>
      </Usage>

      <Section title="Three options">
        <p>The options share the width equally, so keep their labels about the same length.</p>
        <Preview code={USAGE} minHeight={200}><SegmentedThree /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Use two to four options that switch a view or a mode in place.",
            "Keep labels to one or two words.",
          ]}
          donts={[
            "Use it for navigation between screens: that's the tab bar.",
            "Put more than four options in it. Use a list in a sheet.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="Segmented<T>" props={[
          ["value", "T", "—", "The picked option's id."],
          ["options", "{ id: T; label: string }[]", "—", "The choices, in order."],
          ["onChange", "(id: T) => void", "—", "Runs with the tapped option's id."],
        ]} />
      </Section>
    </>
  );
}
