import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { RadioDemo } from "../../demos/ops";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const [radio, setRadio] = useState(false)

<RadioButton groupId={group.id} onOpen={() => setRadio(true)} />
{radio && <RadioScreen groupId={group.id} onClose={() => setRadio(false)} />}`;

const USAGE = `<RadioScreen groupId="ewc" onClose={close} />`;

export default function RadioPage() {
  return (
    <>
      <Preview code={HERO} minHeight={740}><RadioDemo /></Preview>

      <Source slug="op-radio" />
      <Usage slug="op-radio" code={USAGE}>
        <p>A walkie-talkie for the Operation, full screen over the chat. At the top, the channel you&apos;re on (everyone, Command, your crew or your zone); in the middle, what was said, written down, with what you missed since you last looked marked; at the foot, hold to talk. Who you talk to can be narrowed to some zones or crews for one call.</p>
        <p>Your words are written down as you speak, on the phone. Opening the radio loads speech-to-text, so the first open takes a moment. Talking asks for the microphone. On this page calls go to the sandboxed Operation, so nobody else hears them.</p>
      </Usage>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Say the zone code first, the way people talk on a radio: A1, casters are live.",
            "Keep the transcript: in a loud hall, reading it back is how calls get heard.",
          ]}
          donts={[
            "Use the radio for something that needs a decision. Raise a request.",
            "Talk to everyone when your zone will do.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="RadioScreen" props={[
          ["groupId", "string", "—", "The Operation's group."],
          ["onClose", "() => void", "—", "Runs once it has slid away."],
        ]} />
        <p>Opening it marks the calls as heard (<Code>act.radioSeen</Code>), which clears the radio button&apos;s count.</p>
      </Section>
    </>
  );
}
