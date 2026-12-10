import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { CodeBlock } from "../../Code";
import { ActionButton } from "../../demos/mindMenus";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<button onClick={(e) => openSheet(
  <ActionMenu
    anchor={e.currentTarget}
    title="💼 Work"
    actions={[
      { id: "rename", label: "Rename", icon: <IconEdit size={18} />, run: rename },
      { id: "share", label: "Share", icon: <IconShare size={18} />, run: share },
      "sep",
      { id: "delete", label: "Delete collection", icon: <IconTrash size={18} />, danger: true, run: remove },
    ]}
    onClose={closeSheet}
  />
)}>…</button>`;

const USAGE = `<ActionMenu anchor={button} title="💼 Work" actions={actions} onClose={close} />`;

const ANCHOR = `<AnchorMenu anchor={button} label="Sort by" onClose={close}>
  {(close) => SORTS.map((s) => (
    <button key={s.id} className={styles.menuItem} onClick={() => close(() => setSort(s.id))}>{s.label}</button>
  ))}
</AnchorMenu>`;

export default function ActionMenuPage() {
  return (
    <>
      <Preview code={HERO} minHeight={420}><ActionButton /></Preview>

      <Source slug="action-menu" />
      <Usage slug="action-menu" code={USAGE}>
        <p>Open it on the screen, as you would a sheet. It hangs under the button and lines up with its right edge. Nothing behind it dims; a tap anywhere else closes it. A tapped action runs once the menu has closed.</p>
      </Usage>

      <Section title="Your own rows">
        <p><Code>AnchorMenu</Code> is the menu without the rows: give it a function that gets <Code>close</Code> and returns whatever goes inside. The filter menu is built on it.</p>
        <CodeBlock code={ANCHOR} />
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Offer the same actions as holding the thing, minus Open: it's already open.",
            "Put the dangerous one last, after a separator, in red.",
            "Give every row an icon, on the right, as iOS does.",
          ]}
          donts={[
            "Ask for confirmation inside the menu. Delete opens an alert.",
            "Use it for a choice that needs explaining. Use a sheet.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="ActionMenu" props={[
          ["anchor", "HTMLElement", "—", "The button it hangs from."],
          ["title", "ReactNode", "—", "What it acts on, at the top: 💼 Work."],
          ["actions", "HoldAction[]", "—", `The rows, top to bottom; "sep" draws a line.`],
          ["onClose", "() => void", "—", "Runs once it has closed."],
        ]} />
        <ApiTable name="HoldAction" props={[
          ["id", "string", "—", "Its key."],
          ["label", "string", "—", "What it does: Rename, Delete collection."],
          ["icon", "ReactNode", "—", "At 18px."],
          ["danger", "boolean", "false", "In red."],
          ["run", "() => void", "—", "Runs after the menu closes."],
        ]} />
        <ApiTable name="AnchorMenu" props={[
          ["anchor", "HTMLElement", "—", "The button it hangs from."],
          ["label", "string", "—", "Its name for screen readers."],
          ["onClose", "() => void", "—", "Runs once it has closed."],
          ["children", "(close: (after?: () => void) => void) => ReactNode", "—", "The rows. Call close, with what to do after, from a tap."],
        ]} />
      </Section>
    </>
  );
}
