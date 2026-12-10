import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { FilterButton, FilterChips } from "../../demos/mindMenus";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const [filter, setFilter] = useState<MindFilter>(NO_FILTER)
const shown = items.filter((b) => passes(filter, b))

<button onClick={(e) => openSheet(
  <FilterMenu anchor={e.currentTarget} items={items} filter={filter} onChange={setFilter} onClose={closeSheet} />
)}>Filter</button>

<FilterBar filter={filter} onChange={setFilter} />`;

const USAGE = `<FilterMenu anchor={button} items={items} filter={filter} onChange={setFilter} onClose={close} />
<FilterBar filter={filter} onChange={setFilter} />`;

const BAR = `<FilterBar
  filter={{ tags: ["spaces-launch", "cases"], kinds: ["todo"], since: "week" }}
  onChange={setFilter}
/>`;

export default function FilterPage() {
  return (
    <>
      <Preview code={HERO} minHeight={660}><FilterButton /></Preview>

      <Source slug="mind-filter" />
      <Usage slug="mind-filter" code={USAGE}>
        <p>Tap the filter button above: the chips under it are the filter bar. The menu offers only the tags and kinds that are in <Code>items</Code>, and stays open while you pick: each tap runs <Code>onChange</Code>. <Code>passes</Code> tells you whether an item stays in view. A tag matches if an item has any of the ones picked.</p>
      </Usage>

      <Section title="Filter bar">
        <p>Under the header, one chip for each thing filtering the page. Tap a chip to take it off, or Clear for all of them. It draws nothing when no filter is on.</p>
        <Preview code={BAR} minHeight={180}><FilterChips /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Offer only what's there: no tag that matches nothing.",
            "Show the filter bar whenever a filter is on, so nothing seems missing.",
            "Say so when nothing matches: Nothing in Work matches the filter.",
          ]}
          donts={[
            "Close the menu after each pick.",
            "Keep a filter on after leaving the collection.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="FilterMenu" props={[
          ["anchor", "HTMLElement", "—", "The button it hangs from."],
          ["items", "Block[]", "—", "Everything in scope, to offer only the tags and kinds there are."],
          ["filter", "MindFilter", "—", "The filter as it is when the menu opens."],
          ["onChange", "(f: MindFilter) => void", "—", "Runs with each pick."],
          ["onClose", "() => void", "—", "Runs once it has closed."],
        ]} />
        <ApiTable name="FilterBar" props={[
          ["filter", "MindFilter", "—", "What's on."],
          ["onChange", "(f: MindFilter) => void", "—", "A chip came off, or Clear."],
        ]} />
        <ApiTable name="MindFilter" props={[
          ["tags", "string[]", "[]", "Any of these tags."],
          ["kinds", "BlockKind[]", "[]", "Any of these kinds."],
          ["since", `"any" | "today" | "week" | "month"`, `"any"`, "Changed in this time."],
        ]} />
      </Section>
    </>
  );
}
