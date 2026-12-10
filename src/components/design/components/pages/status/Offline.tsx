import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { OfflineHead, UnsentDemo } from "../../demos/status-feedback";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const offline = useOffline()

<span>{offline ? <OfflineLine /> : \`\${kept} collections · \${itemCount} items\`}</span>`;

const USAGE = `{offline && <OfflineLine />}`;

const WAITING = `<Unsent state="waiting" onRetry={retry} />`;
const FAILED = `<Unsent state={b.unsent} onRetry={retry} />`;

export default function OfflinePage() {
  return (
    <>
      <Preview code={HERO} minHeight={220}><OfflineHead /></Preview>

      <Source slug="offline" />
      <Usage slug="offline" code={USAGE}>
        <p><Code>useOffline()</Code> follows the phone (and the developer panel&apos;s offline switch). The line takes the place of the counts under a title; it has no colour and no close button, and goes away by itself when the phone is back.</p>
      </Usage>

      <Section title="Waiting to send">
        <p>Something made offline is kept on the phone and goes up when it can. A quiet line under it says so, the way a message says it hasn&apos;t been delivered.</p>
        <Preview code={WAITING} minHeight={200}><UnsentDemo start="waiting" /></Preview>
      </Section>

      <Section title="Didn't send">
        <p>When it was tried and didn&apos;t make it, the line turns red and becomes the button to try again.</p>
        <Preview code={FAILED} minHeight={200}><UnsentDemo start="failed" /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Keep everything on the phone readable and editable offline.",
            "Mark each thing that hasn't gone up, under the thing itself.",
            "Let Retry live on the line, not in a menu.",
          ]}
          donts={[
            "Cover the screen with a banner or block it with an alert.",
            "Colour the offline line. Only a failure is red.",
            "Throw away what was made offline.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <p>OfflineLine takes no props.</p>
        <ApiTable name="Unsent" props={[
          ["state", "\"waiting\" | \"failed\"", "—", "Waiting shows a clock; failed shows Retry."],
          ["onRetry", "() => void", "—", "Runs when the failed line is tapped."],
        ]} />
        <ApiTable name="useOffline()" props={[["returns", "boolean", "false", "Whether the phone is offline, kept up to date. False on the server."]]} />
      </Section>
    </>
  );
}
