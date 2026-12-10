import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { BoardsList, WidgetSizes, WidgetViews } from "../../demos/mindWidgets";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const d = buildDashboard(state.data, me, now, prefs.currency)

const render = (w: Widget) => (
  <WidgetBody w={w} d={d} now={now} me={me} open={openInChat} sheet={(kind) => openSheet(kind, w)} />
)

<WidgetBoard widgets={[
  { id: "w1", kind: "spend", size: "small", view: "month" },
  { id: "w2", kind: "spend", size: "medium", view: "month" },
  { id: "w3", kind: "spend", size: "large", view: "month" },
]} render={render} ... />`;

const USAGE = `<WidgetBody w={widget} d={dashboard} now={now} me={me} open={openInChat} sheet={openSheet} />`;

const VIEWS = `WIDGETS.boards.views
// By priority · By board · Deadlines · Missing · Stalled

{ id: "w-boards", kind: "boards", size: "medium", view: "deadlines" }`;

const BOARDS = `<BoardsSheet
  tasks={d.boardTasks}
  view="priority"
  title="Boards"
  now={now}
  onOpen={(t) => openInChat(t.chat, t.message)}
  onClose={close}
/>`;

export default function WidgetPage() {
  return (
    <>
      <Preview code={HERO} minHeight={700}><WidgetSizes /></Preview>

      <Source slug="widget" />
      <Usage slug="widget" code={USAGE}>
        <p>A widget is a <Code>Widget</Code> (its kind, size and view, from <Code>lib/chat/widgets.ts</Code>) drawn by <Code>WidgetBody</Code> inside the board&apos;s frame. Its numbers come from <Code>buildDashboard</Code>, which reads every chat you&apos;re in. A small widget is one number and a line; medium adds the chart or the first rows; large gets the whole picture.</p>
      </Usage>

      <Section title="Views">
        <p>Most widgets can show more than one thing. A boards widget can group open tasks by priority or board, or list deadlines, tasks with nothing set, or tasks nobody has touched.</p>
        <Preview code={VIEWS} minHeight={700}><WidgetViews /></Preview>
      </Section>

      <Section title="Its full list">
        <p>Tapping a widget opens everything behind it in a sheet. Tap the widget below.</p>
        <Preview code={BOARDS} minHeight={700}><BoardsList /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Lead with one number, then what it means: €46 spent, 12% less than October.",
            "Let rows open their own message; the rest of the widget opens the list.",
            "Say when there's nothing: Nothing coming up this week.",
          ]}
          donts={[
            "Use yellow for time or dates. Time is plain ink.",
            "Show more rows than fit whole. The list cuts at the last full row.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="WidgetBody" props={[
          ["w", "Widget", "—", "Which widget, at which size and view."],
          ["d", "DashData", "—", "What buildDashboard returns."],
          ["now", "number", "—", "The time it's drawn for."],
          ["me", "string", "—", "Who's looking."],
          ["open", "(chat: Chat, message: Message) => void", "—", "A row was tapped: open it in its chat."],
          ["sheet", "(kind: string) => void", "—", "Open the full list of this kind."],
        ]} />
        <ApiTable name="Widget" props={[
          ["kind", "WidgetKind", "—", "spend, balances, needs, tasks, boards, checklists, polls, plans, next, week, messages."],
          ["size", `"small" | "medium" | "large"`, "—", "Not every kind has all three: Balances is small or medium."],
          ["view", "string", "—", "One of its kind's views."],
          ["board", "string", "—", "Boards only: one board instead of all of them."],
          ["chart", "ChartKind", "—", "How its numbers are drawn, when its view has a chart."],
        ]} />
        <ApiTable name="BoardsSheet" props={[
          ["tasks", "BoardTask[]", "—", "Open tasks from every board, or one."],
          ["view", "string", "—", "How to group them: priority, project, deadlines…"],
          ["title", "string", "—", "The board's name, or Boards."],
          ["now", "number", "—", "For due dates."],
          ["onOpen", "(t: BoardTask) => void", "—", "A task was tapped."],
          ["onClose", "() => void", "—", "Runs once it has closed."],
        ]} />
      </Section>
    </>
  );
}
