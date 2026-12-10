import { Code, Section } from "../../kit";
import { ApiTable, Guidance } from "../Api";
import { CodeBlock } from "../Code";
import { IconGrid, IconSizes } from "../Demos";
import { Source, Usage } from "../Parts";
import { Preview } from "../Preview";

const USAGE = `<IconBell />
<IconBell size={16} />
<IconCheck size={12} strokeWidth={2} />`;

const SIZES = `<IconBell size={14} />
<IconBell size={16} />
<IconBell size={18} />
<IconBell size={20} />
<IconBell size={24} />`;

const ADD = `// Icons.tsx: one line per icon, from Tabler's outline set.
export const IconBell = make(T.IconBell)              // 1.5 line
export const IconCheck = make(T.IconCheck, 2)         // a small mark, a heavier line`;

export default function IconsPage() {
  return (
    <>
      <Preview code={USAGE} minHeight={420} align="start"><IconGrid /></Preview>

      <Source slug="icons">
        <p>Every icon is Tabler&apos;s outline set (MIT), wrapped once in <Code>Icons.tsx</Code> so the whole app shares one line weight. Select an icon above to copy its name.</p>
      </Source>
      <Usage slug="icons" code={USAGE}>
        <p>Icons draw in <Code>currentColor</Code> and are <Code>aria-hidden</Code>: colour them with the text around them, and name the button they sit in.</p>
      </Usage>

      <Section title="Sizes">
        <p>20px by default, beside 17px text. 16 to 18 in rows and chips, 14 in small labels.</p>
        <Preview code={SIZES} minHeight={180}><IconSizes /></Preview>
      </Section>

      <Section title="Adding one">
        <p>Find it on tabler.io, then add one line to <Code>Icons.tsx</Code>. Give a heavier line only to small marks (checks, arrows, chevrons) that would look faint at 1.5.</p>
        <CodeBlock code={ADD} title="Icons.tsx" />
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Pair an icon with a word wherever there's room.", "Use the outline set only."]}
          donts={["Import from @tabler/icons-react directly: go through Icons.tsx.", "Mix filled and outline icons in one place."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="Icon*" props={[
          ["size", "number", "20", "Width and height in px."],
          ["strokeWidth", "number", "1.5", "The line weight. Some icons default heavier (1.75, 2)."],
        ]} />
      </Section>
    </>
  );
}
