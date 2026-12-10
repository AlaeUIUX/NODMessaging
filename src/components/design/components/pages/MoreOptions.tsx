import { Code, Section } from "../../kit";
import { ApiTable, Guidance } from "../Api";
import { MoreOptionsPoll } from "../Demos";
import { Source, Usage } from "../Parts";
import { Preview } from "../Preview";

const HERO = `<input className={styles.plainInput} placeholder="Ask a question" />

<MoreOptions summary={\`\${multi ? "Several answers" : "One answer"} · \${anon ? "Names hidden" : "Names shown"} · Closes in 24 hours\`}>
  <div className={styles.settingRow}>
    Several answers <Toggle on={multi} onChange={setMulti} label="Several answers" />
  </div>
  <div className={styles.settingRow}>
    Hide names <Toggle on={anon} onChange={setAnon} label="Hide names" />
  </div>
</MoreOptions>`;

const USAGE = `<MoreOptions summary="One answer · Names shown · Closes in 24 hours">
  {/* the settings most people never change */}
</MoreOptions>`;

export default function MoreOptionsPage() {
  return (
    <>
      <Preview code={HERO} minHeight={360}><MoreOptionsPoll /></Preview>

      <Source slug="more-options" />
      <Usage slug="more-options" code={USAGE}>
        <p>Closed, the row shows <Code>summary</Code>: what&apos;s set right now, so nothing is hidden by surprise. Build the summary from the same state the settings change. Closed contents are <Code>inert</Code>, so Tab skips them.</p>
      </Usage>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Fold the settings most people leave as they are.",
            "Write the summary as the current values, joined by a dot.",
          ]}
          donts={[
            "Hide something people need to finish the task.",
            "Nest a More options inside another.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="MoreOptions" props={[
          ["summary", "string", "—", "What's set, shown while closed."],
          ["label", "string", `"More options"`, "The row's title."],
          ["children", "ReactNode", "—", "The folded settings."],
        ]} />
      </Section>
    </>
  );
}
