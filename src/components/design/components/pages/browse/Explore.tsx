import { Code, Section } from "../../../kit";
import { ApiTable, Guidance, Tree } from "../../Api";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";
import {
  ClusterRowDemo, CollectionStripDemo, CoverDemo, InterestsDemo, MapPreviewDemo, MiniMapDemo, MosaicDemo, ThingFaceDemo,
  ThingTileDemo, WallDemo,
} from "../../demos/browseExplore";

/* ===========================================================================
   Thing tile
   =========================================================================== */

const TILE = `<ThingTile
  item={item}
  from={collection}
  saved={!!nav.savedTo(item.id)}
  onOpen={() => nav.openThing(item, collection)}
/>`;

export function ThingTilePage() {
  return (
    <>
      <Preview code={TILE}><ThingTileDemo /></Preview>

      <Source slug="thing-tile" />
      <Usage slug="thing-tile" code={`<ThingTile item={item} from={collection} saved={saved} onOpen={open} />`}>
        <p>One thing on the wall, drawn the way its kind looks, so a book reads as a book and a link as a link: a picture at its own shape, a book as its cover, a link as a card with its picture and source, a note as its words. Pictures have nothing under them, as on Pinterest; who made it is on its page. A tick shows once it&apos;s saved. Until a picture loads the tile shows its collection&apos;s colour.</p>
      </Usage>

      <Section title="With where it's from">
        <p><Code>showFrom</Code> adds the collection and its maker under each tile: for walls that mix collections, like search and a person&apos;s saves. Inside a collection it stays off.</p>
        <Preview code={`<ThingTile item={item} from={collection} saved={saved} showFrom onOpen={open} />`}><ThingTileDemo showFrom /></Preview>
      </Section>

      <Section title="Up close">
        <p><Code>ThingFace</Code> is the tile&apos;s inside on its own. <Code>big</Code> draws it for a thing&apos;s page: full width, with the title as its alt text.</p>
        <Preview code={`<ThingFace item={item} big />`} minHeight={320}><ThingFaceDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Let pictures keep their shape: the wall evens the columns out.", "Mark saved things with the small tick, nothing bigger."]}
          donts={["Put titles under pictures on the wall.", "Crop a book's cover to fit the column."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="ThingTile" props={[
          ["item", "PublicItem", "—", "The thing."],
          ["from", "PublicCollection", "—", "Its collection: colour, maker."],
          ["saved", "boolean", "—", "Shows the tick."],
          ["showFrom", "boolean", "false", "Collection and maker underneath."],
          ["grow", "boolean", "false", "Takes the room left at the end of its column (pictures crop)."],
          ["grown", "boolean", "false", "Just slid in, because of something you did."],
          ["leaving", "boolean", "false", "On its way out, after Not interested."],
          ["onOpen", "() => void", "—", "Tapped, or Enter."],
          ["holdProps", "Record<string, unknown>", "—", "Spread on it for the hold menu."],
        ]} />
        <ApiTable name="ThingFace" props={[
          ["item", "PublicItem", "—", "The thing."],
          ["big", "boolean", "false", "Its page's size."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   Collection
   =========================================================================== */

const STRIP = `<CollectionStrip
  pc={collection}
  added={nav.added(collection.id)}
  onOpen={() => nav.openCollection(collection.id)}
  onCreator={() => nav.openCreator(collection.by)}
/>`;

export function CollectionPage() {
  return (
    <>
      <Preview code={STRIP}><CollectionStripDemo /></Preview>

      <Source slug="collection" />
      <Usage slug="collection" code={`<CollectionStrip pc={collection} added={added} onOpen={open} onCreator={openCreator} />`}>
        <p>A public collection across the wall: its <Code>Cover</Code>, its name, its maker and how many things are in it. Once you&apos;ve added it, In your Mind says so. The cover and the name open it; the maker opens their page.</p>
      </Usage>

      <Section title="Cover">
        <p>The best picture large and two beside it, with how many more there are, like a board. Books show their cover, places a map, and words stand in where there are no pictures.</p>
        <Preview code={`<Cover pc={collection} />`} minHeight={240}><CoverDemo /></Preview>
      </Section>

      <Section title="Mosaic">
        <p>Four pictures in a square, for a collection on a profile or in a row. With fewer than two pictures it shows one, or the collection&apos;s emoji on its colour.</p>
        <Preview code={`<Mosaic pc={collection} />
<Mosaic pc={collection} size="small" />`} minHeight={220}><MosaicDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Lead the cover with a picture when there is one.", "Say how much is in it: 12 things."]}
          donts={["Write a banner over the cover. The name sits under it.", "Show the save count on the wall."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="CollectionStrip" props={[
          ["pc", "PublicCollection", "—", "The collection."],
          ["added", "boolean", "—", "Shows In your Mind."],
          ["onOpen", "() => void", "—", "Cover or name tapped."],
          ["onCreator", "() => void", "—", "Maker tapped."],
          ["holdProps", "Record<string, unknown>", "—", "Spread on it for the hold menu."],
        ]} />
        <ApiTable name="Cover" props={[["pc", "PublicCollection", "—", "The collection."]]} />
        <ApiTable name="Mosaic" props={[
          ["pc", "PublicCollection", "—", "The collection."],
          ["size", `"small" | "large"`, `"large"`, "Its size."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   Explore wall
   =========================================================================== */

const WALL = `const entries: WallEntry[] = [
  ...film.items.map((item) => ({ kind: "thing", item, collection: film })),
  { kind: "collection", collection: golden },
  ...night.items.map((item) => ({ kind: "thing", item, collection: night })),
]

<Wall entries={entries} nav={nav} />
<Endless count={entries.length} done={!hasMore} onMore={loadMore} />`;

const CLUSTER = `<ClusterRow nav={nav} cards={[
  { pc: lenses, note: "Maya, who made Cinematic lighting" },
  { pc: editing, note: "Popular with filmmakers" },
  { pc: onSet },
  { pc: drones },
]} />`;

export function ExploreWallPage() {
  return (
    <>
      <Preview code={WALL}><WallDemo /></Preview>

      <Source slug="explore-wall" />
      <Usage slug="explore-wall" code={`<Wall entries={entries} nav={nav} />`}>
        <p>Runs of things become two columns, each thing going into the shorter one, so the best matches still read left to right at the top. A collection in the list breaks the run and goes across the width. <Code>Endless</Code> sits at the foot and asks for more well before you reach it. Everything a tile can do (open, save, send) goes through <Code>nav</Code>, which Explore holds.</p>
      </Usage>

      <Section title="Composition">
        <Tree lines={[
          "Wall",
          "├── columns          ThingTile, ThingTile, …",
          "├── CollectionStrip  across the width",
          "├── columns",
          "└── Endless          more, before the end",
        ]} />
      </Section>

      <Section title="A row across">
        <p><Code>ClusterRow</Code> is a row of collections that scrolls sideways, each with a line on why it&apos;s there. The feed puts them between runs of the wall.</p>
        <Preview code={CLUSTER}><ClusterRowDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Say why a row is there: Because you saved Cinematic lighting.", "Load more before the end, so it never stops."]}
          donts={["Put two collections across the width back to back.", "Show a spinner at the foot. Endless shows quiet placeholders."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="Wall" props={[
          ["entries", "WallEntry[]", "—", `{ kind: "thing", item, collection } or { kind: "collection", collection }.`],
          ["nav", "ExploreNav", "—", "What tiles can do: open, save, send, follow."],
          ["showFrom", "boolean", "false", "Collection and maker under each thing."],
          ["holdThing · holdCollection", "(x) => Record<string, unknown>", "—", "Props for each one's hold menu."],
        ]} />
        <ApiTable name="Endless" props={[
          ["onMore", "() => void", "—", "Runs when it comes within 1400px."],
          ["count", "number", "—", "How much there is: it checks again when this changes."],
          ["done", "boolean", "false", "Nothing more: no placeholders."],
        ]} />
        <ApiTable name="ClusterRow" props={[
          ["cards", "{ pc: PublicCollection; note?: string }[]", "—", "The collections, and why each is there."],
          ["nav", "ExploreNav", "—", "Opens them."],
          ["holdCollection", "(pc) => Record<string, unknown>", "—", "Props for the hold menu."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   Map
   =========================================================================== */

export function MapPage() {
  return (
    <>
      <Preview code={`<MapPreview geo={{ lat: 48.1985, lng: 16.3607, area: "Mariahilf, Vienna" }} />`} minHeight={240}><MapPreviewDemo /></Preview>

      <Source slug="map" />
      <Usage slug="map" code={`<MapPreview geo={{ lat, lng, zoom: 15 }} />
<MiniMap x={0.42} y={0.48} live />`}>
        <p><Code>MapPreview</Code> is a real map round a place: OpenStreetMap&apos;s tiles, a 5 by 5 grid of them at one zoom closer and half size so it&apos;s sharp on a phone, with a pin in the middle. It fills its box, so give the box a size. Places on Explore and links with a location use it.</p>
      </Usage>

      <Section title="Big">
        <p><Code>big</Code> is the size for a thing&apos;s page.</p>
        <Preview code={`<MapPreview geo={geo} big />`} minHeight={300}><MapPreviewDemo big /></Preview>
      </Section>

      <Section title="Drawn">
        <p><Code>MiniMap</Code> is a calm city drawn in SVG, with no tiles and no network: for location cards and anywhere a real map would be too much. <Code>x</Code> and <Code>y</Code> place the pin, from 0 to 1. <Code>live</Code> adds a pulse for a location being shared now.</p>
        <Preview code={`<MiniMap x={0.42} y={0.48} live />`} minHeight={240}><MiniMapDemo live /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Write the area under it: Mariahilf, Vienna.", "Use the drawn map where there's no network."]}
          donts={["Make a map pannable in a list. Tap opens the place.", "Pulse a pin that isn't live."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="MapPreview" props={[
          ["geo", "{ lat; lng; zoom?; area? }", "—", "The place. Zoom defaults to 15."],
          ["big", "boolean", "false", "Its page's size."],
        ]} />
        <ApiTable name="MiniMap" props={[
          ["x · y", "number", "—", "Where the pin is, 0 to 1 across and down."],
          ["live", "boolean", "false", "A pulse round the pin."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   Interests
   =========================================================================== */

export function InterestsPage() {
  return (
    <>
      <Preview code={`<InterestsSheet initial={picked} onDone={setPicked} onClose={close} />`}><InterestsDemo /></Preview>

      <Source slug="interests" />
      <Usage slug="interests" code={`<InterestsSheet initial={[]} onDone={start} onClose={close} />`}>
        <p>The first time Explore opens. Topics in groups, each a chip that toggles. Show me stays off until one is picked; Skip for now starts Explore with nothing. <Code>onDone</Code> gets the topics.</p>
      </Usage>

      <Section title="Guidelines">
        <Guidance
          dos={["Let people skip it.", "Say it learns from what they save, so the pick isn't for ever."]}
          donts={["Ask for a minimum of three.", "Ask again every visit."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="InterestsSheet" props={[
          ["initial", "string[]", "—", "Topics already picked."],
          ["onDone", "(topics: string[]) => void", "—", "Show me, or Skip for now with []."],
          ["onClose", "() => void", "—", "After it has animated out."],
        ]} />
      </Section>
    </>
  );
}
