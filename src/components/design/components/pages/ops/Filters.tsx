import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { FilterChipsOnly, FilterHero, FilterLog } from "../../demos/ops";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const [filter, setFilter] = useState<ZoneFilter>(ALL_ZONES)
const [anchor, setAnchor] = useState<HTMLElement | null>(null)

<FilterButton on={isNarrowingZones(filter)} label="Sort and filter zones" onOpen={setAnchor} />
<ZoneChips filter={filter} onChange={setFilter} />
{zonesFor(o.live, o.op.zones, filter).map((z) => <ZoneTile key={z.id} o={o} zone={z} />)}

{anchor && (
  <ZoneFilterMenu anchor={anchor} filter={filter} onChange={setFilter} onClose={() => setAnchor(null)} />
)}`;

const USAGE = `<FilterButton on={isNarrowingZones(filter)} label="Sort and filter zones" onOpen={setAnchor} />`;

const LOG = `<FilterButton on={isNarrowingLog(filter)} label="Filter the log" onOpen={setAnchor} />
<LogChips filter={filter} onChange={setFilter} />
<FeedList o={o} filter={filter} />

{anchor && <LogFilterMenu anchor={anchor} filter={filter} onChange={setFilter} onClose={() => setAnchor(null)} />}`;

const CHIPS = `<ZoneChips filter={{ sort: "least", only: ["issue", "waiting"] }} onChange={setFilter} />`;

export default function FiltersPage() {
  return (
    <>
      <Preview code={HERO} minHeight={660}><FilterHero /></Preview>

      <Source slug="op-filters" />
      <Usage slug="op-filters" code={USAGE}>
        <p>The same pattern as Mind&apos;s filters. The button passes itself as the anchor; the menu drops from it and stays open while you pick, so you can set several at once. Each pick also shows as a chip under the heading, and the button carries a dot while anything narrows the list. You hold the filter; <Code>zonesFor</Code> applies it.</p>
      </Usage>

      <Section title="The log">
        <p>The log narrows by when (the last 15 minutes, the hour, today, yesterday) and by what happened.</p>
        <Preview code={LOG} minHeight={660}><FilterLog /></Preview>
      </Section>

      <Section title="Chips">
        <p>Each chip takes one pick off; Clear takes them all. With nothing picked there are no chips at all.</p>
        <Preview code={CHIPS} minHeight={180}><FilterChipsOnly /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Show every pick as a chip, so a narrowed list never looks like the whole one.",
            "Keep the menu open while picking. Closing after each tap makes three picks three trips.",
          ]}
          donts={[
            "Filter by default. The list starts whole, in the order it was set up.",
            "Put sorting and filtering in separate buttons. One menu, two headings.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="FilterButton" props={[
          ["on", "boolean", "—", "Something narrows the list: shows a dot."],
          ["label", "string", "—", "Its name for screen readers."],
          ["onOpen", "(anchor: HTMLElement) => void", "—", "Runs with the button, for the menu to drop from."],
        ]} />
        <ApiTable name="ZoneFilterMenu · LogFilterMenu" props={[
          ["anchor", "HTMLElement", "—", "The button it drops from."],
          ["filter", "ZoneFilter | LogFilter", "—", "The filter as it is when the menu opens."],
          ["onChange", "(f) => void", "—", "Runs on every pick."],
          ["onClose", "() => void", "—", "Runs once it has animated out."],
        ]} />
        <ApiTable name="ZoneChips · LogChips" props={[
          ["filter", "ZoneFilter | LogFilter", "—", "The current filter."],
          ["onChange", "(f) => void", "—", "Runs with a pick taken off, or with everything cleared."],
        ]} />
      </Section>
    </>
  );
}
