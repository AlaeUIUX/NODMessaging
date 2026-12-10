import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { OnAirHero, RadioButtonDemo, WaveDemo } from "../../demos/ops";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `{onAir && (
  <OnAirIsland
    by={onAir.by}
    where={zone ? \`\${zone.code} · \${zone.name}\` : null}
    text={onAir.text}
    onOpen={openRadio}
  />
)}`;

const USAGE = `<OnAirIsland by="noura" where="A1 · Main Arena" text={words} onOpen={openRadio} />`;

const WAVE = `<LiveWave bars={14} words={words} />
<LiveWave bars={22} words={words} />
<LiveWave bars={32} words={words} />`;

const RADIO = `<RadioButton groupId={group.id} onOpen={openRadio} />`;

export default function OnAirPage() {
  return (
    <>
      <Preview code={HERO} minHeight={260}><OnAirHero /></Preview>

      <Source slug="on-air" />
      <Usage slug="on-air" code={USAGE}>
        <p>While someone you can hear is talking on the radio, the island sits at the top of the Operation&apos;s chat: their face, their name, where they are, a wave, and their words as they&apos;re spoken, on a line of their own. Tap it to open it up with Open the radio; tap again to tuck it back. It&apos;s near-black in both themes, like the island it&apos;s named after.</p>
      </Usage>

      <Section title="Wave">
        <p>Someone else&apos;s wave swells as each word arrives and settles in the pauses. Your own call (<Code>mic</Code>) moves with the real microphone. With reduced motion it holds still.</p>
        <Preview code={WAVE} minHeight={180}><WaveDemo /></Preview>
      </Section>

      <Section title="Radio button">
        <p>In the chat&apos;s header, beside the menu. It counts the calls you missed and pulses green while someone you hear is on air.</p>
        <Preview code={RADIO} minHeight={160}><RadioButtonDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Show the words, not only the wave. A noisy venue is why the radio is written down.",
            "Say where the speaker is, the way they'd say it on the radio: A1.",
          ]}
          donts={[
            "Squeeze the words onto the name's line.",
            "Keep the island up after the call ends.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="OnAirIsland" props={[
          ["by", "string", "—", "Who's talking."],
          ["where", "string | null", "—", "A2 · Player Lounge, or the channel it came through."],
          ["text", "string", "—", "The words so far."],
          ["onOpen", "() => void", "—", "Open the radio was tapped."],
        ]} />
        <ApiTable name="LiveWave" props={[
          ["bars", "number", "24", "How many bars."],
          ["mic", "boolean", "false", "Moves with the microphone instead of the words."],
          ["words", "string", `""`, "The words so far: each change swells the wave."],
          ["className", "string", "—", "Extra classes. The colour is currentColor."],
        ]} />
        <ApiTable name="RadioButton" props={[
          ["groupId", "string", "—", "The Operation's group."],
          ["onOpen", "() => void", "—", "Runs when tapped."],
        ]} />
      </Section>
    </>
  );
}
