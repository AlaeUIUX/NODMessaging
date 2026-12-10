import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { ItemThumbGrid, ItemThumbs } from "../../demos/messagesBits";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `{blocks.map((b) => (
  <div key={b.id} className={styles.row}>
    <ItemThumb block={b} now={now} />
    <span>
      <b>{itemTitle(b)}</b>
      <small>{itemLine(b, now)}</small>
    </span>
  </div>
))}`;

const USAGE = `<ItemThumb block={block} now={now} />`;

const KINDS = `<ItemThumb block={{ kind: "note", … }} now={now} />      // lines of paper
<ItemThumb block={{ kind: "todo", checklist }} now={now} /> // a ring: 2/3
<ItemThumb block={{ kind: "date", at }} now={now} />        // a calendar day
<ItemThumb block={{ kind: "palette", colors }} now={now} /> // the colours`;

export default function ItemThumbPage() {
  return (
    <>
      <Preview code={HERO} minHeight={700}><ItemThumbs /></Preview>

      <Source slug="item-thumb" />
      <Usage slug="item-thumb" code={USAGE}>
        <p>
          Every Mind item gets the same 44 pt square at the start of its row, whatever kind it is. With it come two
          helpers: <Code>itemTitle</Code> (the words for it, never empty) and <Code>itemLine</Code> (one line of what
          matters: 2 of 3 done, Due Fri, €600 · Unpaid). Used where Mind items are listed outside Mind: sharing, and
          picking an item to send.
        </p>
      </Usage>

      <Section title="Every kind">
        <p>
          Photos, videos, links and books show themselves. A checklist or a goal shows how far along it is, a date its
          day, a palette its colours, a habit the last seven days. Everything else gets a plain sign.
        </p>
        <Preview code={KINDS} minHeight={320}><ItemThumbGrid /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            <>Pair it with <Code>itemTitle</Code> and <Code>itemLine</Code>, so rows read the same everywhere.</>,
            <>Pass one <Code>now</Code> for the whole list, so every row agrees on today.</>,
          ]}
          donts={[
            "Change the square's size per kind.",
            "Add a kind's name as well. The square and the line say it.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="ItemThumb" props={[
          ["block", "Block", "—", "The Mind item."],
          ["now", "number", "—", "The time to measure due dates and days from."],
        ]} />
      </Section>
    </>
  );
}
