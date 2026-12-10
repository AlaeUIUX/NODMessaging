import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { BookFind } from "../../demos/mindFields";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const [book, setBook] = useState<BookHit | null>(null)

<BookSearch picked={book} onPick={setBook} onManual={() => setByHand(true)} autoFocus>
  <Segmented value={shelf} onChange={setShelf} options={SHELVES} />
</BookSearch>`;

const USAGE = `<BookSearch picked={book} onPick={setBook} onManual={addByHand} />`;

export default function BookSearchPage() {
  return (
    <>
      <Preview code={HERO} minHeight={420} align="start"><BookFind /></Preview>

      <Source slug="book-search" />
      <Usage slug="book-search" code={USAGE}>
        <p>Type at least two letters and it searches Apple Books and Open Library together, through <Code>/api/books</Code>. Tap the book you mean; the list steps aside for it, with whatever you put inside (the shelf to put it on). An ISBN or a link to the book picks it straight away. Try <Code>Hammer&apos;s German Grammar</Code> or <Code>9780429620201</Code>.</p>
      </Usage>

      <Section title="When it can't find it">
        <p>Nothing found says so and offers to add it yourself. When the catalogues don&apos;t answer, a retry line does the same. While it looks, book-shaped skeletons hold the place.</p>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Always offer a way to add the book by hand.",
            "Show where each result came from, under its author and year.",
            "Put the next choice (the shelf) under the picked book, inside the search.",
          ]}
          donts={[
            "Fill in a book from a typed title without asking. Only an ISBN or a link is exact enough.",
            "Search on every key: it waits a moment after typing stops.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="BookSearch" props={[
          ["picked", "BookHit | null", "—", "The book picked, if any."],
          ["onPick", "(b: BookHit | null) => void", "—", "A book was tapped, or null when it's tapped again or the search changes."],
          ["onManual", "() => void", "—", "Add it yourself was tapped."],
          ["autoFocus", "boolean", "false", "Focus the search when the sheet opens."],
          ["children", "ReactNode", "—", "Shown under the picked book."],
        ]} />
      </Section>
    </>
  );
}
