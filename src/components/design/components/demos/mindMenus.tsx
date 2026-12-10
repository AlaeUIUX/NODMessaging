"use client";

import { useState } from "react";
import { IconArchive, IconEdit, IconFolder, IconPin, IconShare, IconTrash } from "@/components/chat/Icons";
import { BlockView } from "@/components/chat/MindBlocks";
import { ActionMenu, FilterBar, FilterMenu, isFiltering, NO_FILTER, passes, scopeActions, ScopeSearch, ScopeTools, type MindFilter } from "@/components/chat/MindFilter";
import { HoldMenu, useHoldMenu, type HoldAction } from "@/components/chat/MindHold";
import { useChatUi } from "@/components/chat/ui";
import type { Block } from "@/lib/chat/mind";
import styles from "@/components/chat/chat.module.css";
import { ChatScreen } from "../Sandbox";
import m from "./mind.module.css";
import { demoBlocks, toggled, useMounted, type DemoKind } from "./mindData";

/* Items with tags and ages, so the filter has something to offer. */
const SCOPE: DemoKind[] = ["checklist", "todo", "link", "video", "note", "file", "reminder", "date"];
function scopeItems(now: number): Block[] {
  const all = demoBlocks(now);
  return SCOPE.map((k, i) => ({ ...all[k], createdAt: now - [0, 1, 3, 6, 9, 20, 40, 2][i] * 86_400_000 }));
}

/** The "…" actions on a collection, the same ones holding it gives. */
function collectionActions(toast: (t: string) => void): HoldAction[] {
  return [
    { id: "rename", label: "Rename", icon: <IconEdit size={18} />, run: () => toast("Rename") },
    { id: "share", label: "Share", icon: <IconShare size={18} />, run: () => toast("Share") },
    { id: "pin", label: "Pin to the top", icon: <IconPin size={18} />, run: () => toast("Pinned") },
    "sep",
    { id: "delete", label: "Delete collection", icon: <IconTrash size={18} />, danger: true, run: () => toast("Deleted Work") },
  ];
}

/* ---------------------------------------------------------- Scope tools */

/** A collection's header: search, filter and "…" in one capsule, and what they open. */
export function ScopeHeader({ tight = false }: { tight?: boolean }) {
  const mounted = useMounted();
  return (
    <ChatScreen height={580}>{mounted && <Scope tight={tight} />}</ChatScreen>
  );
}

function Scope({ tight }: { tight: boolean }) {
  const ui = useChatUi();
  const [items] = useState(() => scopeItems(Date.now()));
  const [search, setSearch] = useState<string | null>(null);
  const [filter, setFilter] = useState<MindFilter>(NO_FILTER);
  const filtering = isFiltering(filter);
  const toggleSearch = () => setSearch((s) => (s === null ? "" : null));
  const openFilter = (el: HTMLElement) => ui.openSheet(<FilterMenu anchor={el} items={items} filter={filter} onChange={setFilter} onClose={ui.closeSheet} />);
  const q = search?.trim().toLowerCase() ?? "";
  const shown = items.filter((b) => passes(filter, b) && (!q || b.title.toLowerCase().includes(q)));
  return (
    <>
      <div className={m.head}>
        <b>{tight ? "Spaces launch, week 11" : "Work"}</b>
        <ScopeTools
          searching={search !== null}
          filtering={filtering}
          moreLabel="Collection options"
          tight={tight}
          onSearch={toggleSearch}
          onFilter={openFilter}
          onMore={(el) => ui.openSheet(
            <ActionMenu
              anchor={el}
              title="💼 Work"
              actions={[...(tight ? scopeActions({ searching: search !== null, filtering, anchor: el, onSearch: toggleSearch, onFilter: openFilter }) : []), ...collectionActions(ui.toast)]}
              onClose={ui.closeSheet}
            />,
          )}
        />
      </div>
      {search !== null && <ScopeSearch value={search} placeholder="Search Work" onChange={setSearch} onCancel={() => setSearch(null)} />}
      <FilterBar filter={filter} onChange={setFilter} />
      <div className={styles.mindRows}>
        {shown.map((b) => <div key={b.id} className={styles.mindTileBtn}><BlockView block={b} shape="row" /></div>)}
        {!shown.length && <p className={styles.emptyInbox}>Nothing in Work matches.</p>}
      </div>
    </>
  );
}

/* ----------------------------------------------------------- Filter bar */

/** The chips alone, with a filter already on. */
export function FilterChips() {
  const [filter, setFilter] = useState<MindFilter>({ tags: ["spaces-launch", "cases"], kinds: ["todo"], since: "week" });
  return (
    <div className={m.fields}>
      <FilterBar filter={filter} onChange={setFilter} />
      {!isFiltering(filter) && (
        <button type="button" className={styles.pillBtn} style={{ justifySelf: "center" }} onClick={() => setFilter({ tags: ["spaces-launch"], kinds: ["todo"], since: "week" })}>
          Filter again
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ Hold menu */

/** Hold an item (or right-click it): it lifts, the rest dims, and its actions open under it. */
export function HoldItem() {
  const mounted = useMounted();
  return (
    <ChatScreen height={560}>{mounted && <Hold />}</ChatScreen>
  );
}

function Hold() {
  const ui = useChatUi();
  const hold = useHoldMenu();
  const [items, setItems] = useState(() => {
    const all = demoBlocks(Date.now());
    return [all.checklist, all.progress, all.note];
  });
  const actions = (b: Block): HoldAction[] => [
    { id: "edit", label: "Edit", icon: <IconEdit size={18} />, run: () => ui.toast(`Opens ${b.title}`) },
    { id: "move", label: "Move to…", icon: <IconFolder size={18} />, run: () => ui.toast("Opens Move to") },
    { id: "share", label: "Send to a chat", icon: <IconShare size={18} />, run: () => ui.toast("Opens Send") },
    "sep",
    { id: "archive", label: "Archive", icon: <IconArchive size={18} />, run: () => ui.toast("Archived") },
    { id: "delete", label: "Delete", icon: <IconTrash size={18} />, danger: true, run: () => setItems((l) => l.filter((x) => x.id !== b.id)) },
  ];
  return (
    <>
      <div className={styles.mindRows}>
        {items.map((b) => (
          <div
            key={b.id}
            className={`${styles.mindTileBtn} ${m.holdTarget}`}
            {...hold((el) => ui.openSheet(<HoldMenu anchor={el} title={b.title} actions={actions(b)} onClose={ui.closeSheet} />))}
            onClick={() => ui.toast(`Opens ${b.title}`)}
          >
            <BlockView block={b} shape="row" onToggle={(step) => setItems((l) => l.map((x) => (x.id === b.id ? toggled(x, step) : x)))} />
          </div>
        ))}
      </div>
      <p className={m.hint}>Hold an item, or right-click it.</p>
    </>
  );
}

/* ---------------------------------------------------------- Action menu */

/** A "…" button anywhere: the same menu, hanging from the button. */
export function ActionButton() {
  return (
    <ChatScreen height={460}><ActionDemo /></ChatScreen>
  );
}

function ActionDemo() {
  const ui = useChatUi();
  const mounted = useMounted();
  const [items] = useState(() => scopeItems(Date.now()).slice(2, 5));
  return (
    <>
    <div className={m.head}>
      <b>💼 Work</b>
      <ScopeTools
        searching={false}
        filtering={false}
        moreLabel="Collection options"
        tight
        onSearch={() => {}}
        onFilter={() => {}}
        onMore={(el) => ui.openSheet(<ActionMenu anchor={el} title="💼 Work" actions={collectionActions(ui.toast)} onClose={ui.closeSheet} />)}
      />
    </div>
    <div className={styles.mindRows}>
      {mounted && items.map((b) => <div key={b.id} className={styles.mindTileBtn}><BlockView block={b} shape="row" /></div>)}
    </div>
    <p className={m.hint}>Tap … for the menu.</p>
    </>
  );
}
