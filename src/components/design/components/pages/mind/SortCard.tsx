import { Code, Section } from "../../../kit";
import { ApiTable, Guidance, Tree } from "../../Api";
import { SortFaces, SortPile } from "../../demos/mindBlocks";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<div className={sortCss.pile}>
  {waiting.slice(0, 4).map((id, i) => (
    <div key={id} className={sortCss.letter} data-depth={Math.min(3, i)}>
      <SortFace block={mind.blocks[id]} />
    </div>
  ))}
</div>`;

const USAGE = `<div className={sortCss.letter} data-depth={0}>
  <SortFace block={item} />
</div>`;

const FACES = `<SortFace block={video} />    // the still, play, its length and channel
<SortFace block={palette} />  // the colours, named
<SortFace block={progress} /> // anything else: its tile, whole, in the middle`;

export default function SortCardPage() {
  return (
    <>
      <Preview code={HERO} minHeight={420}><SortPile /></Preview>

      <Source slug="sort-card" />
      <Usage slug="sort-card" code={USAGE}>
        <p>Sort shows what&apos;s in Unassigned one at a time. Each item is a <Code>.letter</Code>: every card the same size, front or back, and <Code>data-depth</Code> says where it sits in the pile. Moving up is only a new depth, so it eases forward as the same object.</p>
      </Usage>

      <Section title="Composition">
        <Tree lines={[
          "Sort",
          "├── kind label             NOTE, BOOK, LINK…",
          "├── pile                   .pile",
          "│   └── letter × 4         .letter, data-depth 0 to 3",
          "│       └── SortFace       the item, as it looks opened",
          "└── Move to                search, then every collection in one row",
        ]} />
      </Section>

      <Section title="Faces">
        <p>Books, photos, videos, links, palettes, flashcards, quotes and notes get a face made for a card this size. Everything else is its own tile, whole, in the middle.</p>
        <Preview code={FACES} minHeight={380}><SortFaces /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Keep every card the same size: a long note is cut at the edge, a short one fills it.",
            "Move the item by tapping a collection under the pile. It flies into it.",
            "Offer Undo after each move.",
          ]}
          donts={[
            "Swipe to sort, or stamp a best guess on the card. Sort has neither since 10 Nov.",
            "Highlight one collection as the likely answer. They're in the likeliest order; that's enough.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="SortFace" props={[
          ["block", "Block", "—", "The item on the card."],
        ]} />
        <ApiTable name=".letter" props={[
          ["data-depth", `0 | 1 | 2 | 3`, "—", "Its place in the pile. 0 is the front; 3 waits out of sight, ready to slide in at the back."],
          [".flyPlace", "class", "—", "Gone into a collection: set --fx and --fy to where it lands."],
          [".skipPlace", "class", "—", "Skipped: set aside to the left while the next steps up."],
        ]} />
      </Section>
    </>
  );
}
