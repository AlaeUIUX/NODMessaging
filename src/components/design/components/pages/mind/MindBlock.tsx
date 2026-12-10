import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { BlockGrid, BlockKinds, BlockRows, BlockShapes } from "../../demos/mindBlocks";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<div className={styles.mindGridView}>
  {items.map((b) => (
    <div key={b.id} className={styles.mindBlockWrap}>
      <BlockView block={b} shape="tile" onToggle={(step) => toggleItem(update, b, step)} />
    </div>
  ))}
</div>`;

const USAGE = `<BlockView block={block} shape="tile" />`;

const ROWS = `<div className={styles.mindRows}>
  {items.map((b) => (
    <BlockView key={b.id} block={b} shape={b.kind === "chat" ? "tile" : "row"} onToggle={...} />
  ))}
</div>`;

const SHAPES = `<BlockView block={b} shape="tile" />    // grid, shelf, a card in a chat
<BlockView block={b} shape="row" />     // the list view
<div className={styles.mindDetail}>
  <BlockView block={b} shape="detail" /> // the item opened
</div>`;

const KINDS = `const book: Block = {
  id: "b1", kind: "book", title: "Hammer's German Grammar and Usage",
  source: "Martin Durrell", shelf: "reading", year: 2002, pages: 616,
  image: cover, tags: ["grammar"], createdAt: Date.now(),
}

<BlockView block={book} shape="tile" />`;

export default function MindBlockPage() {
  return (
    <>
      <Preview code={HERO} minHeight={660}><BlockGrid /></Preview>

      <Source slug="mind-block" />
      <Usage slug="mind-block" code={USAGE}>
        <p>Give it a <Code>Block</Code> from Mind and a shape. It draws only what it&apos;s given; the one tap it answers to (tick, +1, done) comes back through <Code>onToggle</Code>, and you save the change. In Mind that&apos;s <Code>toggleItem</Code>.</p>
      </Usage>

      <Section title="Three shapes">
        <p>A tile for grids and shelves, a row for the list view, and detail for the item opened. Pick a shape and a kind to see one item change.</p>
        <Preview code={SHAPES} minHeight={380}><BlockShapes /></Preview>
      </Section>

      <Section title="In a list">
        <p>The list view uses rows: a thumbnail or an icon, the title, one line under it. A save from a chat stays a tile even here, since it shows the live message.</p>
        <Preview code={ROWS} minHeight={460}><BlockRows /></Preview>
      </Section>

      <Section title="Every kind">
        <p>Sixteen kinds, each drawn for what it is, and the checklist a to-do becomes once it has steps. A save from a chat reads the message live, so a poll on it keeps counting.</p>
        <Preview code={KINDS} minHeight={520} align="start"><BlockKinds /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Let the kind decide the look: a book is its cover, a palette is its colours, a link is its site.",
            "Save the tap straight away. Ticking a step or +1 is the whole action; there's no Save to press.",
            "Use detail only for the item opened, inside .mindDetail.",
          ]}
          donts={[
            "Add a title bar or an icon saying what kind it is. The face already says so.",
            "Put a second action on the card. Everything else is in the hold menu or the item itself.",
            "Use row for a save from a chat: it needs the room a tile gives it.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="BlockView" props={[
          ["block", "Block", "—", "The item, as Mind keeps it (lib/chat/mind.ts)."],
          ["shape", `"tile" | "row" | "detail"`, "—", "Where it sits: a grid or shelf, the list, or opened."],
          ["onToggle", "(stepId?: string) => void", "—", "Tick a to-do or one of its steps, mark a reminder done, +1 on progress, today on a habit. Leave it out and the card is read-only."],
          ["autoPlay", "boolean", "false", "Videos in detail: play straight away (it was tapped to be watched)."],
        ]} />
        <ApiTable name="Block (the fields a card reads)" props={[
          ["kind", "BlockKind", "—", "note, link, video, book, quote, flashcard, todo, reminder, progress, habit, image, palette, file, amount, date, chat."],
          ["title", "string", "—", "What it's called. A quote's words, a flashcard's front."],
          ["body · source · image", "string", "—", "A note's text or who said a quote; a link's site or a book's author; a cover or a still."],
          ["checklist", "Step[]", "—", "A to-do's steps. With any, it draws as a checklist."],
          ["value · total · unit", "number · number · string", "—", "Progress: 7 of 22 chapters."],
          ["amount · currency · paid · at", "number · string · boolean · number", "EUR", "An amount, what it's in, whether it's paid, when it's due."],
          ["ref", "{ chatId, messageId }", "—", "A save from a chat: the message it reads live."],
        ]} />
      </Section>
    </>
  );
}
