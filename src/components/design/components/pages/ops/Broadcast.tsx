import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { BannerDemo, BroadcastCritical, BroadcastHero } from "../../demos/ops";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<BroadcastView groupId="ewc" broadcast={broadcast} />`;

const USAGE = `const b = live?.broadcasts.find((x) => x.id === id)

{b && <BroadcastView groupId={groupId} broadcast={b} />}`;

const CRITICAL = `<BroadcastView groupId="ewc" broadcast={{ ...b, level: "critical" }} />
<BroadcastView groupId="ewc" broadcast={readByEveryone} />`;

const BANNER = `{unreadBroadcasts(o).map((b) => <BroadcastBanner key={b.id} o={o} b={b} />)}`;

export default function BroadcastPage() {
  return (
    <>
      <Preview code={HERO} minHeight={280}><BroadcastHero /></Preview>

      <Source slug="op-broadcast" />
      <Usage slug="op-broadcast" code={USAGE}>
        <p>Command writes a broadcast to everyone, some crews or some zones; it lands in #broadcasts. The card counts how many it reaches have read it. Command gets Remind for the rest; anyone it&apos;s for and who hasn&apos;t read it gets Got it.</p>
        <p>The examples run on a sandboxed copy of the Operation, so Remind and Got it work. Pass <Code>interactive={"{false}"}</Code> where the card is only a record.</p>
      </Usage>

      <Section title="Critical">
        <p>Critical is for safety. It reads in red and takes over every phone it reaches until each person taps Got it. When everyone has read one, the bar fills and says so.</p>
        <Preview code={CRITICAL} minHeight={420}><BroadcastCritical /></Preview>
      </Section>

      <Section title="Banner">
        <p>On the Operation page, each broadcast you haven&apos;t read yet waits at the top as a banner, until Got it.</p>
        <Preview code={BANNER} minHeight={200}><BannerDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Write it as the instruction: Gates open at 16:00. All crews to positions.",
            "Send it to the crews or zones it's for, so nobody learns to ignore broadcasts.",
          ]}
          donts={[
            "Use Critical for anything that isn't about people's safety or the event stopping.",
            "Remind again straight away. Give people a minute.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="BroadcastView" props={[
          ["groupId", "string", "—", "The Operation's group."],
          ["broadcast", "OpBroadcast", "—", "The broadcast, from the live state."],
          ["interactive", "boolean", "true", "Off: no Remind and no Got it."],
        ]} />
        <ApiTable name="BroadcastBanner" props={[
          ["o", "Op", "—", "The Operation, from useOp(groupId)."],
          ["b", "OpBroadcast", "—", "The broadcast to show."],
          ["className", "string", "—", "Extra classes, for placing it."],
        ]} />
      </Section>
    </>
  );
}
