import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { SkeletonOf, SkeletonSearch } from "../../demos/status-feedback";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const run = useSettled(query)

{run.state === "loading" ? <RowSkeleton />
  : run.state === "failed" ? <LoadFailed what="search results" onRetry={run.retry} />
  : <Results />}`;

const USAGE = `{state === "loading" ? <RowSkeleton /> : <Results />}`;

const BONE = `<Bone w="60%" h={16} />
<Bone w="85%" h={12} />
<Bone w={96} h={32} r={999} />
<Bone w={48} h={48} r={12} />`;

const ROWS = `<RowSkeleton rows={3} />`;
const FOLDERS = `<FolderSkeleton count={mind.collections.length || 6} />`;
const EXPLORE = `{load.state === "loading" && <ExploreSkeleton fill />}`;
const BOOKS = `{loading && <BookSkeleton />}`;
const VIDEO = `{!read && <VideoSkeleton />}`;
const SHARED = `if (load.state === "loading") return <SharedSkeleton />`;

export default function SkeletonPage() {
  return (
    <>
      <Preview code={HERO} minHeight={360} align="start"><SkeletonSearch /></Preview>

      <Source slug="skeleton" />
      <Usage slug="skeleton" code={USAGE}>
        <p>Each skeleton is shaped like the screen it stands in for, so pick the one for that screen. They wait 300ms before showing, holding their place invisibly, so a quick load never flashes grey. The hooks beside them (<Code>useFirstLoad</Code>, <Code>useSettled</Code>, <Code>useOpened</Code>) give you the <Code>state</Code>.</p>
      </Usage>

      <Section title="Bone">
        <p>One grey shape that shimmers. The skeletons are built from bones; use one on its own for a single thing that&apos;s late, like a name or a count.</p>
        <Preview code={BONE} minHeight={220}><SkeletonOf kind="bones" /></Preview>
      </Section>

      <Section title="Rows">
        <p>Search results, a collection opening, a link being read. Each row a little shorter than the last, so it reads as text, not a grid.</p>
        <Preview code={ROWS} minHeight={240} align="start"><SkeletonOf kind="rows" /></Preview>
      </Section>

      <Section title="Mind home">
        <p>The collection cards, as many as there were last time, so the page doesn&apos;t grow when they arrive.</p>
        <Preview code={FOLDERS} minHeight={460} align="start"><SkeletonOf kind="folders" /></Preview>
      </Section>

      <Section title="Explore">
        <p>The wall itself: two columns of square tiles 6px apart, a shelf of collection cards where the feed’s first row goes, then the columns again. In Explore, <code>fill</code> runs it edge to edge and down past the bottom of the screen.</p>
        <Preview code={EXPLORE} minHeight={560} align="start"><SkeletonOf kind="explore" /></Preview>
      </Section>

      <Section title="Books">
        <p>A book search on its way: rows with a cover the shape of a book.</p>
        <Preview code={BOOKS} minHeight={260} align="start"><SkeletonOf kind="books" /></Preview>
      </Section>

      <Section title="Video">
        <p>A video&apos;s still before the link has been read: one bone at 16:9.</p>
        <Preview code={VIDEO} minHeight={260} align="start"><SkeletonOf kind="video" /></Preview>
      </Section>

      <Section title="Shared collection">
        <p>A collection someone shared with you: cover, icon, name, owner and the grid. No buttons until it&apos;s known what you may do, so nothing jumps when they come.</p>
        <Preview code={SHARED} minHeight={560} align="start"><SkeletonOf kind="shared" /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Show a skeleton only the first time something loads in a session. After that it's there at once.",
            "Match the layout that's coming: same rows, same gaps, same corners.",
            "Swap to Load failed when it can't come, in the same place.",
          ]}
          donts={[
            "Use a spinner where a skeleton fits. The shape tells people what's coming.",
            "Put text, icons or buttons in a skeleton.",
            "Show one for something that's already on the phone.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="Bone" props={[
          ["w", "number | string", "—", "Width: pixels or any CSS length."],
          ["h", "number | string", "—", "Height."],
          ["r", "number | string", "var(--r-xs)", "Corner radius. 999 for a pill."],
          ["className", "string", "—", "Extra class, for placing it."],
          ["style", "CSSProperties", "—", "Extra styles, such as an aspect-ratio for a tile."],
        ]} />
        <ApiTable name="RowSkeleton" props={[["rows", "number", "4", "How many rows."]]} />
        <ApiTable name="FolderSkeleton" props={[["count", "number", "6", "How many collection cards: as many as last time."]]} />
        <ApiTable name="ExploreSkeleton" props={[["fill", "boolean", "false", "Edge to edge and down to the bottom of Explore’s scroller. Off, it shows a few rows."]]} />
        <p>BookSkeleton, VideoSkeleton and SharedSkeleton take no props.</p>
      </Section>
    </>
  );
}
