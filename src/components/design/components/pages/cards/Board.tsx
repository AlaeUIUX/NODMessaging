import { Code, Section } from "../../../kit";
import { ApiTable, Guidance, Tree } from "../../Api";
import { BoardBuild, BoardHero, BoardMine, BoardOpen, BoardTask } from "../../demos/cardsTogether";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `// The card's Open board calls ui.openBoard; the chat shows the board over the thread.
<ProjectCardView message={message} card={message.card} interactive />`;

const USAGE = `{openBoardMessage && (
  <ProjectBoard
    message={openBoardMessage}
    boards={projectsOf(messages)}
    onSwitch={showBoard}
    onNew={newBoard}
    onClose={() => setBoardId(null)}
  />
)}`;

const BUILD = `ui.openSheet(
  <ProjectBuilder
    onSend={(card, summary) => { const id = sendCard(chat.id, card, summary); ui.closeSheet(); showBoard(id); }}
    onClose={ui.closeSheet}
  />,
)`;

const TASK = `// From a message's hold menu: Make a task.
ui.openSheet(<TaskFromMessage message={message} chat={chat} onClose={ui.closeSheet} />)`;

const MINE = `<Sheet title="Your tasks" onClose={close}>
  {(close) => <MyTasks onOpenChat={(chat, board) => close(() => open(chat, board))} />}
</Sheet>`;

export default function BoardPage() {
  return (
    <>
      <Preview code={HERO}><BoardHero /></Preview>

      <Source slug="board" />
      <Usage slug="board" code={USAGE}>
        <p>The card is the board’s face in the thread: its name, how far along it is, what’s yours and what moved lately. The board itself is a screen of its own, over the chat, so the chat holds it and opens it from <Code>ui.openBoard</Code>.</p>
      </Usage>

      <Section title="Composition">
        <Tree lines={[
          "ProjectBoard",
          "├── header        name, the chat's other boards, Close",
          "├── columns       swipe or scroll across",
          "│   └── task      title, who, due, priority; drag to move",
          "└── add           a task in the first column",
          "TaskSheet         a task: who, priority, move to, show in chat",
        ]} />
      </Section>

      <Section title="The board">
        <p>Hold a task and drag it to another column, or tap it to change who, when and priority. A task made from a message keeps a link back to it.</p>
        <Preview code={USAGE}><BoardOpen /></Preview>
      </Section>

      <Section title="Making one">
        <p>A name (the group’s, to start with), the columns (To do, Doing, Done, or Backlog to Review for work that gets checked) and the first tasks, one per line.</p>
        <Preview code={BUILD}><BoardBuild /></Preview>
      </Section>

      <Section title="From a message">
        <p>Any message can become a task: its words become the title, and you pick who and when. It goes on this chat’s board, linked back to the message.</p>
        <Preview code={TASK}><BoardTask /></Preview>
      </Section>

      <Section title="Your tasks">
        <p>Everything assigned to you, from every chat’s board, soonest first. Tap one to open its board. The Dashboard’s Tasks widget shows it.</p>
        <Preview code={MINE}><BoardMine /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Give every task someone, or leave it on purpose as Nobody.",
            "Make a task from the message that asked for it, so the why stays one tap away.",
          ]}
          donts={[
            "Use a board for a shopping list. That’s a checklist.",
            "Add columns for every state. Three is usually enough.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="ProjectBoard" props={[
          ["message", "BoardMessage", "—", "The board to show."],
          ["boards", "BoardMessage[]", "—", "Every board in the chat, for the switcher."],
          ["onSwitch", "(messageId: string) => void", "—", "Opens another board."],
          ["onNew", "() => void", "—", "Starts another board."],
          ["onClose", "() => void", "—", "Back to the chat."],
          ["initialZone", "string | null", "null", "Operations: opens filtered to a zone."],
        ]} />
        <ApiTable name="ProjectCardView" props={[
          ["message", "Message", "—", "The board message."],
          ["card", "ProjectCard", "—", "Its card."],
          ["interactive", "boolean", "—", "False disables Open board."],
        ]} />
        <ApiTable name="ProjectBuilder" props={[
          ["onSend", "(card: Card, summary: string) => void", "—", "Runs with the board and “Board: NOD Team”."],
          ["onClose", "() => void", "—", "Runs when the sheet has closed."],
        ]} />
        <ApiTable name="TaskFromMessage" props={[
          ["message", "Message", "—", "The message it comes from."],
          ["chat", "Chat", "—", "The chat it’s in; its people are who you can pick."],
          ["onClose", "() => void", "—", "Runs when the sheet has closed. Add task calls ui.addTask."],
        ]} />
        <ApiTable name="MyTasks" props={[
          ["onOpenChat", "(chat: Chat, board?: BoardMessage) => void", "—", "Runs with the chat, and the board, of the task tapped."],
        ]} />
      </Section>
    </>
  );
}
