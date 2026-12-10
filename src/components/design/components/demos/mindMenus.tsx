"use client";

import { useState, type ReactNode } from "react";
import { IconArchive, IconEdit, IconFolder, IconPin, IconShare, IconTrash } from "@/components/chat/Icons";
import { IconFilter } from "@/components/chat/Icons";
import { BlockView } from "@/components/chat/MindBlocks";
import { ActionMenu, FilterBar, FilterMenu, isFiltering, NO_FILTER, scopeActions, ScopeSearch, ScopeTools, type MindFilter } from "@/components/chat/MindFilter";
import { HoldMenu, useHoldMenu, type HoldAction } from "@/components/chat/MindHold";
import { useChatUi } from "@/components/chat/ui";
import type { Block } from "@/lib/chat/mind";
import styles from "@/components/chat/chat.module.css";
import { ChatScreen } from "../Sandbox";
import m from "./mind.module.css";
import { demoBlocks, toggled, useMounted, type DemoKind } from "./mindData";

/* Items with tags and ages: never shown, only what the filter menu offers is drawn from them. */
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

/*
 * The menus are shown the way the app opens them, from their trigger alone:
 * the trigger sits on the stage, and the menu opens over the stage as it
 * would over the screen. Nothing else is drawn, so it's clear what to tap.
 */
function MenuStage({ children, height = 460, end = true }: { children: ReactNode; height?: number; end?: boolean }) {
  // `end`: menus that hang from a button line up with its right edge, so on a narrow page the button sits at the right, as in a header.
  return (
    <div className={m.menuStage} style={{ minHeight: height }} data-end={end ? "" : undefined}>
      <ChatScreen plain>{children}</ChatScreen>
    </div>
  );
}

/* ---------------------------------------------------------- Scope tools */

/** Search, filter and "…" in one capsule, and what each opens. `tight` folds them into "…". */
export function ScopeHeader({ tight = false }: { tight?: boolean }) {
  return <MenuStage height={tight ? 560 : 660}><Scope tight={tight} /></MenuStage>;
}

function Scope({ tight }: { tight: boolean }) {
  const ui = useChatUi();
  const [items] = useState(() => scopeItems(Date.now()));
  const [search, setSearch] = useState<string | null>(null);
  const [filter, setFilter] = useState<MindFilter>(NO_FILTER);
  const filtering = isFiltering(filter);
  const toggleSearch = () => setSearch((s) => (s === null ? "" : null));
  const openFilter = (el: HTMLElement) => ui.openSheet(<FilterMenu anchor={el} items={items} filter={filter} onChange={setFilter} onClose={ui.closeSheet} />);
  return (
    <div className={m.menuTrigger}>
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
      {search !== null && <div className={m.menuWide}><ScopeSearch value={search} placeholder="Search Work" onChange={setSearch} onCancel={() => setSearch(null)} /></div>}
      <div className={m.menuWide}><FilterBar filter={filter} onChange={setFilter} /></div>
    </div>
  );
}

/* --------------------------------------------------------------- Filter */

/** The filter button and its menu; what's picked shows as chips under it. */
export function FilterButton() {
  return <MenuStage height={660}><FilterDemo /></MenuStage>;
}

function FilterDemo() {
  const ui = useChatUi();
  const [items] = useState(() => scopeItems(Date.now()));
  const [filter, setFilter] = useState<MindFilter>(NO_FILTER);
  const on = isFiltering(filter);
  return (
    <div className={m.menuTrigger}>
      <div className={`${styles.mindTools} ${styles.glass}`}>
        <button
          className={on ? styles.mindToolOn : undefined}
          onClick={(e) => ui.openSheet(<FilterMenu anchor={e.currentTarget} items={items} filter={filter} onChange={setFilter} onClose={ui.closeSheet} />)}
          aria-label={on ? "Filter, on" : "Filter"}
          aria-haspopup="menu"
        >
          <IconFilter size={18} />
          {on && <i className={styles.mindToolDot} aria-hidden="true" />}
        </button>
      </div>
      <div className={m.menuWide}><FilterBar filter={filter} onChange={setFilter} /></div>
    </div>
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

/** One item to hold (or right-click): it lifts, the rest dims, and its actions open under it. */
export function HoldItem() {
  const mounted = useMounted();
  return <MenuStage height={580} end={false}>{mounted && <Hold />}</MenuStage>;
}

function Hold() {
  const ui = useChatUi();
  const hold = useHoldMenu();
  const [item, setItem] = useState<Block | null>(() => demoBlocks(Date.now()).checklist);
  const actions = (b: Block): HoldAction[] => [
    { id: "edit", label: "Edit", icon: <IconEdit size={18} />, run: () => ui.toast(`Opens ${b.title}`) },
    { id: "move", label: "Move to…", icon: <IconFolder size={18} />, run: () => ui.toast("Opens Move to") },
    { id: "share", label: "Send to a chat", icon: <IconShare size={18} />, run: () => ui.toast("Opens Send") },
    "sep",
    { id: "archive", label: "Archive", icon: <IconArchive size={18} />, run: () => ui.toast("Archived") },
    { id: "delete", label: "Delete", icon: <IconTrash size={18} />, danger: true, run: () => setItem(null) },
  ];
  if (!item) {
    return (
      <div className={m.menuTrigger}>
        <button type="button" className={styles.pillBtn} onClick={() => setItem(demoBlocks(Date.now()).checklist)}>Bring it back</button>
      </div>
    );
  }
  return (
    <div className={`${m.menuTrigger} ${m.menuItem}`}>
      <div
        className={`${styles.mindTileBtn} ${m.holdTarget}`}
        {...hold((el) => ui.openSheet(<HoldMenu anchor={el} title={item.title} actions={actions(item)} onClose={ui.closeSheet} />))}
        onClick={() => ui.toast(`Opens ${item.title}`)}
      >
        <BlockView block={item} shape="row" onToggle={(step) => setItem((x) => (x ? toggled(x, step) : x))} />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- Action menu */

/** The "…" button alone, and the menu hanging from it. */
export function ActionButton() {
  return <MenuStage height={420}><ActionDemo /></MenuStage>;
}

function ActionDemo() {
  const ui = useChatUi();
  return (
    <div className={m.menuTrigger}>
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
  );
}
