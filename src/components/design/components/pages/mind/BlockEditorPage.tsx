import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { EditorSheet } from "../../demos/mindBlocks";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<Sheet title="Launch week" solid onClose={close} action={{ label: "Done", onClick: close }}>
  <BlockEditor
    b={item}
    set={(patch) => update((m) => patchBlock(m, item.id, patch))}
    onToggle={(step) => toggleItem(update, item, step)}
  />
</Sheet>`;

const USAGE = `<BlockEditor b={item} set={save} onToggle={tick} />`;

export default function BlockEditorPage() {
  return (
    <>
      <Preview code={HERO} minHeight={720}><EditorSheet /></Preview>

      <Source slug="block-editor" />
      <Usage slug="block-editor" code={USAGE}>
        <p>It&apos;s the body of an item&apos;s sheet. Every change goes straight through <Code>set</Code> as a patch, so there&apos;s no separate Edit mode: items change by tapping them. Pick another kind above to see what each one offers.</p>
      </Usage>

      <Section title="What each kind offers">
        <p>The item at the top, then only what makes sense for it:</p>
        <ul>
          <li><b>Checklist</b>: its name, how far along, and every step to tick, rename, add or take out.</li>
          <li><b>To-do</b>: Steps, so a single to-do becomes a checklist the moment it gets one.</li>
          <li><b>Progress</b>: − and +, then done so far, the goal and what it&apos;s counted in.</li>
          <li><b>Amount</b>: the amount and currency, when it&apos;s due, Paid or Unpaid.</li>
          <li><b>Book</b>: Want to read, Reading or Finished. <b>Flashcard</b>: Still learning or I know it.</li>
          <li><b>Palette</b>: the palette maker. <b>Date</b> and <b>Reminder</b>: the date and time pickers.</li>
          <li>Then <b>Details</b>: the title, link, author or text, whatever the kind has.</li>
        </ul>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Save every change as it happens.",
            "Open it in a solid sheet, so the fields read clearly over anything.",
            "Show the item itself first, as it looks in its collection.",
          ]}
          donts={[
            "Add an Edit button. Tapping the item is how you change it.",
            "Ask for fields a kind doesn't have. A quote has no due date.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="BlockEditor" props={[
          ["b", "Block", "—", "The item, as it is now."],
          ["set", "(patch: Partial<Block>) => void", "—", "Runs with each change. Save it straight away."],
          ["onToggle", "(stepId?: string) => void", "—", "The item's one tap, as on its card: a step ticked, +1, done."],
        ]} />
      </Section>
    </>
  );
}
