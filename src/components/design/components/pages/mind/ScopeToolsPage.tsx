import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { ScopeHeader } from "../../demos/mindMenus";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<ScopeTools
  searching={search !== null}
  filtering={isFiltering(filter)}
  moreLabel="Collection options"
  onSearch={() => setSearch((s) => (s === null ? "" : null))}
  onFilter={(el) => openSheet(<FilterMenu anchor={el} items={items} filter={filter} onChange={setFilter} onClose={closeSheet} />)}
  onMore={(el) => openSheet(<ActionMenu anchor={el} title="💼 Work" actions={actions} onClose={closeSheet} />)}
/>

{search !== null && (
  <ScopeSearch value={search} placeholder="Search Work" onChange={setSearch} onCancel={() => setSearch(null)} />
)}`;

const USAGE = `<ScopeTools searching={searching} filtering={filtering} moreLabel="Collection options"
  onSearch={toggleSearch} onFilter={openFilter} onMore={openMore} />`;

const TIGHT = `const tight = useTightHeader(headRef, titleRef, col.name)

<ScopeTools tight={tight} ... onMore={(el) => openSheet(
  <ActionMenu
    anchor={el}
    title="💼 Work"
    actions={[...(tight ? scopeActions({ searching, filtering, anchor: el, onSearch, onFilter }) : []), ...actions]}
    onClose={closeSheet}
  />
)} />`;

export default function ScopeToolsPage() {
  return (
    <>
      <Preview code={HERO} minHeight={660}><ScopeHeader /></Preview>

      <Source slug="scope-tools" />
      <Usage slug="scope-tools" code={USAGE}>
        <p>It sits at the end of a collection&apos;s header, where a chat has its call and board buttons. Search opens a bar under the header; Filter and More hand you their button, so the menu can hang from it. A dot on Filter says a filter is on.</p>
      </Usage>

      <Section title="On a tight header">
        <p>A long name or a small phone folds Search and Filter into More, so the name can be read. <Code>useTightHeader</Code> measures against the full layout, so folding never flips it back; <Code>scopeActions</Code> gives the two rows to put first in the menu.</p>
        <Preview code={TIGHT} minHeight={560}><ScopeHeader tight /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Search only what's in view: one collection, one group's Mind.",
            "Show that a filter is on, with the dot and the filter bar.",
            "Fold the tools before cutting the title short.",
          ]}
          donts={[
            "Add a fourth button. Anything else belongs in More.",
            "Keep the search open after Cancel. Cancel clears it.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="ScopeTools" props={[
          ["searching", "boolean", "—", "Search is open: its button shows on."],
          ["filtering", "boolean", "—", "A filter is on: Filter (or More, when tight) gets its dot."],
          ["moreLabel", "string", "—", "What More is called for screen readers: Collection options."],
          ["tight", "boolean", "false", "Only More shows; Search and Filter open from its menu."],
          ["onSearch", "() => void", "—", "Search was tapped."],
          ["onFilter", "(anchor: HTMLElement) => void", "—", "Filter was tapped; hang the menu from anchor."],
          ["onMore", "(anchor: HTMLElement) => void", "—", "More was tapped."],
        ]} />
        <ApiTable name="ScopeSearch" props={[
          ["value", "string", "—", "What's typed."],
          ["placeholder", "string", "—", "Search Work: the place, by name."],
          ["onChange", "(v: string) => void", "—", "Runs as it's typed."],
          ["onCancel", "() => void", "—", "Cancel was tapped: close the bar."],
        ]} />
      </Section>
    </>
  );
}
