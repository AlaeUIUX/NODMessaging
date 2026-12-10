import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { CodeBlock } from "../../Code";
import { MindEditorDemo } from "../../demos/mindStore";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const id = groupMindId(group.id)

const edit = () => {
  startDraft(id)
  openSheet(
    <MindEditor
      source={id}
      title={\`\${group.name}’s Mind\`}
      onClose={closeSheet}
      onSaved={() => toast(\`Saved \${group.name}’s Mind for everyone\`)}
    />
  )
}`;

const USAGE = `startDraft(id)
<MindEditor source={id} title="NOD Team’s Mind" onClose={close} onSaved={saved} />`;

const SHARED = `startShareDraft(owner, collectionId, me)

<MindEditor
  source={shareKey(owner, collectionId, me)}
  shared={{ owner, collectionId }}
  title="Home ideas"
  note="Editing Reema’s collection"
  onClose={close}
  onSaved={saved}
/>`;

export default function MindEditorPage() {
  return (
    <>
      <Preview code={HERO} minHeight={740}><MindEditorDemo /></Preview>

      <Source slug="mind-editor" />
      <Usage slug="mind-editor" code={USAGE}>
        <p>Make the copy first with <Code>startDraft</Code>, then open the editor over the screen. It&apos;s the whole collection screen, with everything your own Mind can do, working on the copy. Save puts the copy back in one write; Cancel drops it, asking first when something changed. Nothing anyone else sees changes until Save.</p>
      </Usage>

      <Section title="A collection shared with you">
        <p>With edit access to someone&apos;s collection, the same editor opens on a copy of that collection alone. Save checks you may still edit it first: the owner may have changed that meanwhile.</p>
        <CodeBlock code={SHARED} />
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Say whose it is under the title until something changes: Editing for everyone.",
            "Ask before throwing changes away.",
            "Keep the editor open, with everything in it, when Save can't go through.",
          ]}
          donts={[
            "Save as you go. A shared Mind changes for everyone only on Save.",
            "Link out to a chat from inside: leaving would close the editor.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="MindEditor" props={[
          ["source", "string", "—", "What's being edited: a group's Mind id, or a shared collection's shareKey. Its copy is already made."],
          ["title", "string", "—", "In the header."],
          ["note", "string", `"Editing for everyone"`, "Under the title while nothing has changed."],
          ["shared", "{ owner: string; collectionId: string }", "—", "Editing a collection shared with you: whose, and which."],
          ["onClose", "() => void", "—", "Runs once it has slid away, saved or not."],
          ["onSaved", "() => void", "—", "Runs after a save went through."],
        ]} />
      </Section>
    </>
  );
}
