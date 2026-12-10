import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { AddSheet, EditSheet } from "../../demos/mindWidgets";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `{adding && (
  <AddWidgetSheet
    render={render}
    boards={d.boards}
    intro={widgets.list.length === 0}
    onAdd={add}
    onStarter={widgets.starter}
    onClose={() => setAdding(false)}
  />
)}`;

const USAGE = `<AddWidgetSheet render={render} boards={d.boards} intro={false} onAdd={add} onStarter={starter} onClose={close} />`;

const EDIT = `<EditWidgetSheet
  w={widget}
  render={render}
  boards={d.boards}
  index={1}
  count={widgets.list.length}
  onSave={(patch) => widgets.update(widget.id, patch)}
  onStep={(by) => widgets.step(widget.id, by)}
  onRemove={() => remove(widget)}
  onClose={close}
/>`;

export default function WidgetSheetsPage() {
  return (
    <>
      <Preview code={HERO} minHeight={700}><AddSheet /></Preview>

      <Source slug="widget-sheets" />
      <Usage slug="widget-sheets" code={USAGE}>
        <p>Add works like a chat&apos;s + sheet: widgets in four groups (Money, Work, Together, Time), each a tile. Tap one to see it at its real size with your own numbers, then pick its size, what it shows and, where there&apos;s a chart, how it&apos;s drawn. <Code>render</Code> is the same function the board uses, so the preview is exactly what lands.</p>
        <p>On an empty dashboard, <Code>intro</Code> opens on the widget intro first and offers a suggested set at the end.</p>
      </Usage>

      <Section title="Edit widget">
        <p>The same preview and options for one widget already on the board, plus Swap for (a different widget in its place, keeping the size when it can), Move up and Move down, and Remove. Changes land on Done.</p>
        <Preview code={EDIT} minHeight={740}><EditSheet /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Show the widget with the person's own numbers before it's added.",
            "Start each widget on its most useful size and view.",
            "Offer the suggested set only on an empty dashboard.",
          ]}
          donts={[
            "Offer a size or chart the view doesn't have.",
            "Save Edit as each option changes. It waits for Done.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="AddWidgetSheet" props={[
          ["render", "(w: Widget) => ReactNode", "—", "Draws the preview: the board's own render."],
          ["boards", "BoardSummary[]", "—", "The boards there are, for Boards' Which boards."],
          ["intro", "boolean", "—", "Start on the four-step intro."],
          ["onAdd", "(w: Widget) => void", "—", "Add widget was tapped."],
          ["onStarter", "() => void", "—", "Fill the dashboard with the suggested set instead."],
          ["onClose", "() => void", "—", "Runs once it has closed."],
        ]} />
        <ApiTable name="EditWidgetSheet" props={[
          ["w", "Widget", "—", "The widget, as it is."],
          ["render · boards", "", "—", "As in Add."],
          ["index · count", "number", "—", "Where it sits, and how many there are: for Move up and Move down."],
          ["onSave", "(patch: Partial<Widget>) => void", "—", "Done: its kind, size, view, board and chart."],
          ["onStep", "(by: -1 | 1) => void", "—", "Move up or down one place."],
          ["onRemove", "() => void", "—", "Remove widget."],
          ["onClose", "() => void", "—", "Runs once it has closed."],
        ]} />
      </Section>
    </>
  );
}
