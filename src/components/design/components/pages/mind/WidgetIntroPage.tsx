import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { Intro } from "../../demos/mindWidgets";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const [step, setStep] = useState(0)

<WidgetIntro step={step} onStep={setStep} onDone={() => setStep(INTRO_STEPS)} />`;

const USAGE = `<WidgetIntro step={step} onStep={setStep} onDone={pickFirstWidget} />`;

export default function WidgetIntroPage() {
  return (
    <>
      <Preview code={HERO} minHeight={460}><Intro /></Preview>

      <Source slug="widget-intro" />
      <Usage slug="widget-intro" code={USAGE}>
        <p>Four steps: what a widget is, its sizes, its views, and how to move one. Each is a small scene that plays on a loop above a line or two of text. Swipe or tap Next; the last step calls <Code>onDone</Code>. In the app it&apos;s the start of the add sheet on an empty dashboard.</p>
      </Usage>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Show it once, on an empty dashboard, before the first widget.",
            "Keep each step to one idea and one or two lines.",
          ]}
          donts={[
            "Show it again once there's a widget. The dashboard explains itself from there.",
            "Make people sit through it: swiping skips ahead.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="WidgetIntro" props={[
          ["step", "number", "—", "Which step, from 0 to INTRO_STEPS − 1."],
          ["onStep", "(n: number) => void", "—", "Next, Back or a swipe."],
          ["onDone", "() => void", "—", "Next on the last step."],
        ]} />
      </Section>
    </>
  );
}
