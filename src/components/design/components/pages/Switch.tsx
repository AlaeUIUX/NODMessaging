import { Code, Section } from "../../kit";
import { ApiTable, Guidance } from "../Api";
import { SwitchOne, SwitchSettings } from "../Demos";
import { Source, Usage } from "../Parts";
import { Preview } from "../Preview";

const HERO = `const [mute, setMute] = useState(false)
const [preview, setPreview] = useState(true)

// Settings.tsx: a Group of Rows, the switch at each row's end.
<Group>
  <Row title="Mute notifications"
    trailing={<Toggle on={mute} onChange={setMute} label="Mute notifications" />} />
  <Row title="Show previews" sub="The first line, on the lock screen"
    trailing={<Toggle on={preview} onChange={setPreview} label="Show previews" />} />
</Group>`;

const USAGE = `<Toggle on={on} onChange={setOn} label="Read receipts" />`;

export default function SwitchPage() {
  return (
    <>
      <Preview code={HERO}><SwitchSettings /></Preview>

      <Source slug="switch" />
      <Usage slug="switch" code={USAGE}>
        <p>It&apos;s controlled: you hold the state and pass it in. <Code>label</Code> names it for screen readers, since the visible label sits beside it, not in it.</p>
      </Usage>

      <Section title="On its own">
        <p>The switch reports its state as <Code>role=&quot;switch&quot;</Code> with <Code>aria-checked</Code>. Space and Enter flip it.</p>
        <Preview code={USAGE} minHeight={200}><SwitchOne /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Use it for a setting that applies the moment it flips.",
            "Label the row with the thing that's on, not with a question: Mute notifications.",
            "Add a second line under the label when the effect isn't obvious.",
          ]}
          donts={[
            "Use a switch for a choice that waits for Save. Use a checkbox or a segmented control.",
            "Flip the meaning: Off should never mean on.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="Toggle" props={[
          ["on", "boolean", "—", "Whether it's on."],
          ["onChange", "(on: boolean) => void", "—", "Runs with the new state when tapped."],
          ["label", "string", "—", "Its name for screen readers."],
        ]} />
      </Section>
    </>
  );
}
