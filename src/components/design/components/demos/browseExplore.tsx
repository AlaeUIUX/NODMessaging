"use client";

import { useMemo, useState } from "react";
import {
  ClusterRow, CollectionStrip, Cover, Endless, InterestsSheet, MapPreview, Mosaic, ThingFace, ThingTile, Wall, type ExploreNav,
} from "@/components/chat/ExplorePages";
import MiniMap from "@/components/chat/MiniMap";
import { useChatUi } from "@/components/chat/ui";
import styles from "@/components/chat/chat.module.css";
import { PUBLIC_COLLECTIONS, TOPIC_LABEL, type PublicCollection, type PublicItem, type Topic, type WallEntry } from "@/lib/chat/explore";
import { ChatScreen, Sandbox } from "../Sandbox";
import b from "./browse.module.css";
import { useMounted } from "./browseInbox";

const pc = (id: string) => PUBLIC_COLLECTIONS.find((x) => x.id === id) ?? PUBLIC_COLLECTIONS[0];
const kindOf = (from: PublicCollection, kind: PublicItem["kind"], picture?: boolean) =>
  from.items.find((i) => i.kind === kind && (picture === undefined || !!i.image === picture)) ?? from.items[0];

/** What Explore would do, said in a toast instead: the docs have no Explore stack to push onto. */
function useNav(): ExploreNav {
  const ui = useChatUi();
  const [saved, setSaved] = useState<Record<string, true>>({});
  const [added, setAdded] = useState<Record<string, true>>({});
  return useMemo<ExploreNav>(() => ({
    me: "me",
    openCollection: (id) => ui.toast(`Opens ${pc(id).name}`),
    openThing: (item) => ui.toast(`Opens ${item.title || "the thing"}`),
    findSimilar: () => ui.toast("Finds more like it"),
    related: () => [],
    suggest: () => ({ emoji: "🎬", name: "Film ideas" }),
    send: () => ui.toast("Opens Send to a chat"),
    openCreator: () => ui.toast("Opens their profile"),
    back: () => {},
    savedTo: (id) => (saved[id] ? { colName: "Film ideas", colEmoji: "🎬" } : null),
    save: (item) => { setSaved((s) => ({ ...s, [item.id]: true })); ui.toast("Saved to Film ideas"); },
    change: () => ui.toast("Opens Move to"),
    added: (id) => !!added[id],
    saveCollection: (x) => { setAdded((s) => ({ ...s, [x.id]: true })); ui.toast(`${x.name} is in your Mind`); },
    following: () => false,
    follow: () => ui.toast("Following"),
    share: () => ui.toast("Opens Share"),
  }), [ui, saved, added]);
}

/* ---------------------------------------------------------------------------
   Things
--------------------------------------------------------------------------- */

function Tiles({ showFrom }: { showFrom?: boolean }) {
  const ui = useChatUi();
  const mounted = useMounted();
  const [saved, setSaved] = useState<string[]>([]);
  if (!mounted) return null;
  const film = pc("pc-cine-light");
  const coffee = pc("pc-vienna-coffee");
  const grammar = pc("pc-grammar");
  const design = pc("pc-design-reading");
  const picks: [PublicItem, PublicCollection][] = [
    [kindOf(film, "image", true), film],
    [kindOf(design, "book"), design],
    [kindOf(coffee, "link", true), coffee],
    [kindOf(grammar, "note"), grammar],
  ];
  const cols = [picks.filter((_, i) => i % 2 === 0), picks.filter((_, i) => i % 2 === 1)];
  return (
    <div className={b.tiles}>
      {cols.map((col, k) => (
        <div key={k} style={{ display: "grid", gap: 8 }}>
          {col.map(([item, from]) => (
            <ThingTile
              key={item.id}
              item={item}
              from={from}
              saved={saved.includes(item.id)}
              showFrom={showFrom}
              onOpen={() => { setSaved((s) => (s.includes(item.id) ? s : [...s, item.id])); ui.toast(`Opens ${item.title || "it"}, saved for the demo`); }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
export function ThingTileDemo({ showFrom }: { showFrom?: boolean }) {
  return <Sandbox><ChatScreen><Tiles showFrom={showFrom} /></ChatScreen></Sandbox>;
}

export function ThingFaceDemo() {
  return <Sandbox><ChatScreen><BigFace /></ChatScreen></Sandbox>;
}
/** The face at the top of a thing's page, the screen's width. */
function BigFace() {
  const mounted = useMounted();
  if (!mounted) return <div className={b.loading} />;
  const coffee = pc("pc-vienna-coffee");
  return <div style={{ borderRadius: 20, overflow: "hidden" }}><ThingFace item={kindOf(coffee, "link", true)} big /></div>;
}

/* ---------------------------------------------------------------------------
   Collections
--------------------------------------------------------------------------- */

function Strips() {
  const ui = useChatUi();
  const mounted = useMounted();
  const [added, setAdded] = useState(false);
  if (!mounted) return null;
  return (
    <div style={{ display: "grid", gap: 20 }}>
      <CollectionStrip pc={pc("pc-golden")} added={added} onOpen={() => { setAdded(true); ui.toast("Opens Golden hour portraits"); }} onCreator={() => ui.toast("Opens Sofia's profile")} />
      <CollectionStrip pc={pc("pc-design-reading")} added onOpen={() => ui.toast("Opens Design systems reading list")} onCreator={() => ui.toast("Opens Charles's profile")} />
    </div>
  );
}
export function CollectionStripDemo() {
  return <Sandbox><ChatScreen><Strips /></ChatScreen></Sandbox>;
}

export function CoverDemo() {
  const mounted = useMounted();
  if (!mounted) return <div className={b.loading} />;
  return (
    <div className={b.row}>
      {["pc-night", "pc-design-reading", "pc-launch"].map((id) => (
        <div key={id} className={b.col} style={{ width: 200 }}>
          <div style={{ width: 200 }}><Cover pc={pc(id)} /></div>
          <span className={b.cap}>{pc(id).name}</span>
        </div>
      ))}
    </div>
  );
}

export function MosaicDemo() {
  const mounted = useMounted();
  if (!mounted) return <div className={b.loading} />;
  return (
    <div className={b.row} style={{ alignItems: "center" }}>
      <div className={b.col}><div style={{ width: 160 }}><Mosaic pc={pc("pc-golden")} /></div><span className={b.cap}>large</span></div>
      <div className={b.col}><div style={{ width: 72 }}><Mosaic pc={pc("pc-night")} size="small" /></div><span className={b.cap}>small</span></div>
      <div className={b.col}><div style={{ width: 72 }}><Mosaic pc={pc("pc-grammar")} size="small" /></div><span className={b.cap}>No pictures: its emoji</span></div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   The wall and the rows across it
--------------------------------------------------------------------------- */

function WallIn() {
  const nav = useNav();
  const mounted = useMounted();
  const [more, setMore] = useState(0);
  if (!mounted) return null;
  const film = pc("pc-cine-light");
  const night = pc("pc-night");
  const entries: WallEntry[] = [
    ...film.items.slice(0, 4).map((item) => ({ kind: "thing" as const, item, collection: film })),
    { kind: "collection", collection: pc("pc-golden") },
    ...night.items.slice(0, 4 + more * 2).map((item) => ({ kind: "thing" as const, item, collection: night })),
  ];
  return (
    <>
      <Wall entries={entries} nav={nav} />
      <Endless count={entries.length} done={more >= 2} onMore={() => setMore((m) => Math.min(2, m + 1))} />
    </>
  );
}
export function WallDemo() {
  return <Sandbox><ChatScreen><WallIn /></ChatScreen></Sandbox>;
}

function Cluster() {
  const nav = useNav();
  const mounted = useMounted();
  if (!mounted) return null;
  return (
    <>
      <p className={styles.sheetLabel}>Because you saved Cinematic lighting</p>
      <ClusterRow nav={nav} cards={[
        { pc: pc("pc-lenses"), note: "Maya, who made Cinematic lighting" },
        { pc: pc("pc-edit"), note: "Popular with filmmakers" },
        { pc: pc("pc-set") },
        { pc: pc("pc-drone") },
      ]} />
    </>
  );
}
export function ClusterRowDemo() {
  return <Sandbox><ChatScreen><Cluster /></ChatScreen></Sandbox>;
}

/* ---------------------------------------------------------------------------
   Maps
--------------------------------------------------------------------------- */

export function MapPreviewDemo({ big }: { big?: boolean }) {
  const map = <MapPreview geo={{ lat: 48.1985, lng: 16.3607, area: "Mariahilf, Vienna" }} big={big} />;
  // Big is a page's map, the screen's width; the small one is a card, on its own.
  if (big) return <Sandbox><ChatScreen><div className={b.map} style={{ width: "100%", height: 240 }}>{map}</div></ChatScreen></Sandbox>;
  return <div className={b.map}>{map}</div>;
}

export function MiniMapDemo({ live }: { live?: boolean }) {
  return <div className={b.mini} style={{ borderRadius: 20, overflow: "hidden" }}><MiniMap x={0.42} y={0.48} live={live} /></div>;
}

/* ---------------------------------------------------------------------------
   Interests
--------------------------------------------------------------------------- */

function Interests() {
  const ui = useChatUi();
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <>
      <p className={b.cap}>{picked.length ? `Explore starts with ${picked.map((t) => TOPIC_LABEL[t as Topic] ?? t).join(", ")}` : "Nothing picked yet"}</p>
      <button
        type="button"
        className={`${styles.pillBtn} ${styles.glass} ${b.lowBtn}`}
        onClick={() => ui.openSheet(<InterestsSheet initial={picked} onClose={ui.closeSheet} onDone={setPicked} />)}
      >
        What are you into?
      </button>
    </>
  );
}
export function InterestsDemo() {
  return <Sandbox><ChatScreen><Interests /></ChatScreen></Sandbox>;
}
