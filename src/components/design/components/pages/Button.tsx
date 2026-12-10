import { IconArrowUp, IconPlus } from "@/components/chat/Icons";
import styles from "@/components/chat/chat.module.css";
import { Code, Section } from "../../kit";
import { ApiTable, Guidance } from "../Api";
import { Source, Usage } from "../Parts";
import { ButtonSizes } from "../Demos";
import { Preview } from "../Preview";
import c from "../components.module.css";

const HERO = `// One class for the shape, one for the size: btnSm, btnMd or btnLg.
<button className={\`\${styles.primaryWide} \${styles.btnLg}\`}>Create group</button>
<button className={\`\${styles.secondaryWide} \${styles.btnLg}\`}>Not now</button>
<button className={\`\${styles.pillBtn} \${styles.btnLg}\`}>Edit</button>
<button className={\`\${styles.iconBtn} \${styles.glass} \${styles.btnLg}\`} aria-label="Add">
  <IconPlus />
</button>`;

const USAGE = `<button className={styles.primaryWide} onClick={create}>Create group</button>`;

const PILL = `<button className={styles.pillBtn}>Edit</button>
<button className={\`\${styles.pillBtn} \${styles.glass}\`}>Jump to latest</button>`;

const ICON = `<button className={\`\${styles.iconBtn} \${styles.glass}\`} aria-label="Add">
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

const SIZES = `<button className={\`\${styles.primaryWide} \${styles.btnMd}\`}>Create group</button>
<button className={\`\${styles.pillBtn} \${styles.btnSm}\`}>Edit</button>
<button className={\`\${styles.iconBtn} \${styles.btnLg}\`} aria-label="Add"><IconPlus /></button>`;

const DISABLED = `<button className={styles.primaryWide} disabled>Create group</button>`;

export default function ButtonPage() {
  return (
    <>
      <Preview code={HERO} minHeight={380}>
        <ButtonSizes />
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

      <Section title="Sizes">
        <p>Every shape comes in three sizes. Large is the default and the one a thumb finds without looking: a form&apos;s main action, the header&apos;s Back. Medium fits a card or a row. Small sits inside dense content, beside text. Keep one size per row of buttons.</p>
        <Preview code={SIZES} minHeight={260}>
          <div className={c.sizeRows}>
            {(["btnLg", "btnMd", "btnSm"] as const).map((z) => (
              <div key={z} className={c.sizeRow}>
                <span className={c.result}>{z}</span>
                <button type="button" className={`${styles.primaryWide} ${styles[z]}`} style={{ width: "auto" }}>Create group</button>
                <button type="button" className={`${styles.pillBtn} ${styles[z]}`}>Edit</button>
                <button type="button" className={`${styles.iconBtn} ${styles.glass} ${styles[z]}`} aria-label="Add"><IconPlus /></button>
              </div>
            ))}
          </div>
        </Preview>
      </Section>

      <Section title="Icon only">
        <p>An icon with no label: back, add, close. Large is 44px, so a thumb finds it. It always has an <Code>aria-label</Code>, since there&apos;s no text to read out.</p>
        <Preview code={ICON} minHeight={200}>
          <div className={c.row}>
            <button type="button" className={`${styles.iconBtn} ${styles.glass}`} aria-label="Add"><IconPlus /></button>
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
          ["iconBtn", "class", "—", "Icon only: a 44px circle for one icon, with an aria-label. Pair with glass over content."],
          ["sendBtn", "class", "—", "34px circle in the sent blue. Add sendIdle while there's nothing to send."],
          ["glass", "class", "—", "Adds the blur and rim, for buttons floating over content."],
          ["btnLg", "class", "—", "Large: wide 50px, pill 44px, icon only 44px. Each shape's default."],
          ["btnMd", "class", "—", "Medium: wide 42px, pill 36px, icon only 36px. Cards and rows."],
          ["btnSm", "class", "—", "Small: wide 34px (sized to its label), pill 28px, icon only 28px. Inside dense content."],
        ]} />
      </Section>
    </>
  );
}
