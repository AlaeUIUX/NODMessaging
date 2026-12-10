import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { MoveSheetDemo } from "../../demos/mindStore";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<MoveSheet
  me={me}
  id={item.id}
  onClose={closeSheet}
  onMoved={(text) => toast(text)}   // "Moved to ✈️ Trip ideas"
/>`;

const USAGE = `<MoveSheet me={me} id={item.id} onClose={close} onMoved={toast} />`;

const SORT = `// Still in Unassigned: "Sort into", then "Sorted into 🇩🇪 German"
<MoveSheet me={me} id={note.id} onClose={close} onMoved={toast} />

// Straight after Save to Mind in a chat
<MoveSheet me={me} id={saved.blockId} title="Save to" onClose={close} onMoved={toast} />`;

export default function MoveSheetPage() {
  return (
    <>
      <Preview code={HERO} minHeight={700}><MoveSheetDemo /></Preview>

      <Source slug="move-sheet" />
      <Usage slug="move-sheet" code={USAGE}>
        <p>Give it whose Mind (<Code>me</Code>, or a draft&apos;s id inside the Mind editor) and the item. It shows the item, then every collection with how many things are in it; the one it&apos;s in is ticked. Tapping one moves it there and the sheet closes. The last row makes a new collection by name.</p>
      </Usage>

      <Section title="Sorting">
        <p>An item still in Unassigned has no place yet, so the title says Sort into and the toast says Sorted into. From a chat it says Save to.</p>
        <Preview code={SORT} minHeight={700}><MoveSheetDemo sorting /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Move on one tap. There's nothing to confirm.",
            "Say where it went in the toast, with the collection's emoji.",
            "Let people make a collection right there.",
          ]}
          donts={[
            "Hide the collection it's already in. Tick it.",
            "Add Cancel and Done. Cancel is enough.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="MoveSheet" props={[
          ["me", "string", "—", "Whose Mind: yours, or the copy being edited."],
          ["id", "string", "—", "The item."],
          ["onClose", "() => void", "—", "Runs once it has closed."],
          ["onMoved", "(text: string) => void", "—", "What happened, for a toast: Moved to 💼 Work."],
          ["title", "string", `"Move to" or "Sort into"`, "Instead of the usual title: Save to."],
        ]} />
      </Section>
    </>
  );
}
