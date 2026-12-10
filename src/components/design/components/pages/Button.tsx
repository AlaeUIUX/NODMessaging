import { IconArrowUp, IconPlus } from "@/components/chat/Icons";
import styles from "@/components/chat/chat.module.css";
import { Code, Section } from "../../kit";
import { ApiTable, Guidance } from "../Api";
import { Source, Usage } from "../Parts";
import { Preview } from "../Preview";
import c from "../components.module.css";

const HERO = `<button className={styles.primaryWide}>Create group</button>
<button className={styles.secondaryWide}>Not now</button>`;

const USAGE = `<button className={styles.primaryWide} onClick={create}>Create group</button>`;

const PILL = `<button className={styles.pillBtn}>Edit</button>
<button className={\`\${styles.pillBtn} \${styles.glass}\`}>Jump to latest</button>`;

const CIRCLE = `<button className={\`\${styles.circleBtn} \${styles.glass}\`} aria-label="Back">
  <IconPlus />
</button>`;

const SEND = `<button className={styles.sendBtn} aria-label="Send"><IconArrowUp size={18} /></button>
<button className={\`\${styles.sendBtn} \${styles.sendIdle}\`} aria-label="Send" disabled>
  <IconArrowUp size={18} />
</button>`;

const SECOND = `<button className={styles.primaryWide}>
  Pay £60
  <small>Your share of £180, to Sara</small>
</button>`;

const DISABLED = `<button className={styles.primaryWide} disabled>Create group</button>`;

export default function ButtonPage() {
  return (
    <>
      <Preview code={HERO}>
        <div className={c.col}>
          <button type="button" className={styles.primaryWide}>Create group</button>
          <button type="button" className={styles.secondaryWide}>Not now</button>
        </div>
      </Preview>

      <Source slug="button">
        <p>Buttons are classes, not a component: put the class on a plain <Code>&lt;button&gt;</Code>. Each class is one shape for one job.</p>
      </Source>
      <Usage slug="button" code={USAGE} />

      <Section title="Pill">
        <p>A small action inside content: Edit, See all, Jump to latest. Add <Code>glass</Code> when it floats over moving content.</p>
        <Preview code={PILL} minHeight={200}>
          <div className={c.row}>
            <button type="button" className={styles.pillBtn}>Edit</button>
            <button type="button" className={`${styles.pillBtn} ${styles.glass}`}>Jump to latest</button>
          </div>
        </Preview>
      </Section>

      <Section title="Circle">
        <p>An icon on its own, 44px so a thumb finds it: back, add, close. It always has an <Code>aria-label</Code>.</p>
        <Preview code={CIRCLE} minHeight={200}>
          <div className={c.row}>
            <button type="button" className={`${styles.circleBtn} ${styles.glass}`} aria-label="Add"><IconPlus /></button>
          </div>
        </Preview>
      </Section>

      <Section title="Send">
        <p>The composer&apos;s button, in the blue of your own messages. Idle until there&apos;s something to send.</p>
        <Preview code={SEND} minHeight={200}>
          <div className={c.row}>
            <button type="button" className={styles.sendBtn} aria-label="Send"><IconArrowUp size={18} /></button>
            <button type="button" className={`${styles.sendBtn} ${styles.sendIdle}`} aria-label="Send" disabled><IconArrowUp size={18} /></button>
          </div>
        </Preview>
      </Section>

      <Section title="With a second line">
        <p>A <Code>&lt;small&gt;</Code> inside a wide button says what the tap will do when the label alone can&apos;t.</p>
        <Preview code={SECOND} minHeight={200}>
          <div className={c.col}>
            <button type="button" className={styles.primaryWide}>Pay £60<small>Your share of £180, to Sara</small></button>
          </div>
        </Preview>
      </Section>

      <Section title="Disabled">
        <p>Disable a button until it can work; don&apos;t let it fail after the tap.</p>
        <Preview code={DISABLED} minHeight={200}>
          <div className={c.col}><button type="button" className={styles.primaryWide} disabled>Create group</button></div>
        </Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Say what happens: Create group, Pay £60, Delete for everyone.",
            "One primary button per screen or sheet.",
            "Put the main action of a sheet in its header; use a wide button only when it needs more room.",
          ]}
          donts={[
            "Write OK, Submit or Yes.",
            "Colour a button blue. The primary is ink; blue belongs to Send and to your own messages.",
            "Use an icon-only button without an aria-label.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="classes" props={[
          ["primaryWide", "class", "—", "Full width, 50px, ink with the page's colour on it. The main action of a form."],
          ["secondaryWide", "class", "—", "The same shape in a quiet fill. The other choice beside a primary."],
          ["pillBtn", "class", "—", "30px, round-ended, a light fill. Inline actions."],
          ["circleBtn", "class", "—", "44px circle for one icon. Pair with glass over content."],
          ["sendBtn", "class", "—", "34px circle in the sent blue. Add sendIdle while there's nothing to send."],
          ["glass", "class", "—", "Adds the blur and rim, for buttons floating over content."],
        ]} />
      </Section>
    </>
  );
}
