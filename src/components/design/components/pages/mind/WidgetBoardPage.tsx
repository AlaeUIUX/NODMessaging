import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { Dashboard } from "../../demos/mindWidgets";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const widgets = useWidgets(me)

<WidgetBoard
  widgets={widgets.list}
  editing={editing}
  scroll={scrollRef}
  render={render}
  titleOf={(w) => widgetTitle(w, d.boards)}
  fresh={justAdded}
  onTap={openList}
  onMenu={(w, el) => setMenu({ w, el })}
  closeMenu={() => setMenu(null)}
  onPlace={widgets.place}
  onEdit={setEditing}
  onRemove={remove}
  onEditAll={() => setEditing(true)}
  onAdd={startAdding}
/>`;

const USAGE = `<WidgetBoard widgets={list} editing={editing} scroll={scrollRef} render={render} titleOf={titleOf} ... />`;

const EDIT = `<WidgetBoard editing ... />
// each widget jiggles and gets three tools: move, edit, remove`;

export default function WidgetBoardPage() {
  return (
    <>
      <Preview code={HERO} minHeight={740}><Dashboard /></Preview>

      <Source slug="widget-board" />
      <Usage slug="widget-board" code={USAGE}>
        <p>The board lays widgets out two cells wide: small takes one cell, medium a whole row, large two rows. It owns how they move and you own the list: it tells you where something was dropped (<Code>onPlace</Code>) and you save the new order. In the app that&apos;s <Code>useWidgets</Code>, kept per person.</p>
        <p>Hold a widget for its menu. Hold and move to pick it up and carry it; the others make room as it goes.</p>
      </Usage>

      <Section title="Editing">
        <p>Edit widgets (or Edit Dashboard from the menu) makes every widget jiggle and gives it three tools: the grip to move it (arrow keys work too), the sliders to edit it, and minus to remove it. In edit mode a short press picks a widget up, so a swipe still scrolls.</p>
        <Preview code={EDIT} minHeight={740}><Dashboard startEditing /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Save the order the moment a widget lands.",
            "Offer Undo when a widget is removed.",
            "Scroll to the top when one is added, so it's seen popping in.",
          ]}
          donts={[
            "Pull a widget back to fill a gap. A small one alone leaves half its row free, so the order set is the order seen.",
            "Open a widget's list while editing: a tap there edits it.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="WidgetBoard" props={[
          ["widgets", "Widget[]", "—", "In order."],
          ["editing", "boolean", "—", "Jiggling, with their tools out."],
          ["scroll", "RefObject<HTMLElement>", "—", "What scrolls, so a carried widget can scroll it near the edges."],
          ["render", "(w: Widget) => ReactNode", "—", "What's inside each one: a WidgetBody."],
          ["titleOf", "(w: Widget) => string", "—", "Its name in its header."],
          ["fresh", "string | null", "—", "Newly added: it pops in."],
          ["onTap", "(w: Widget) => void", "—", "Tapped, not editing: open its list."],
          ["onMenu", "(w: Widget, el: HTMLElement) => void", "—", "Held: open its hold menu from el."],
          ["closeMenu", "() => void", "—", "A hold turned into a drag: close the menu."],
          ["onPlace", "(id: string, at: number) => void", "—", "Dropped at this place in the list."],
          ["onEdit", "(w: Widget) => void", "—", "Its sliders, or a tap while editing."],
          ["onRemove", "(w: Widget) => void", "—", "Its minus."],
          ["onEditAll", "() => void", "—", "Edit widgets, under the board."],
          ["onAdd", "() => void", "—", "Add a widget, under the board while editing."],
        ]} />
      </Section>
    </>
  );
}
