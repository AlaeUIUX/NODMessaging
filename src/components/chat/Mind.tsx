"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { flow } from "@/lib/chat/layout";
import { netDown } from "@/lib/chat/api";
import { DEFAULT_CURRENCY, lastCurrency, rememberCurrency } from "@/lib/chat/money";
import { initials, TONES } from "@/lib/chat/avatar";
import { cantPublish, relatedToMine, TOPIC_LABEL, topicsIn, topicsOf, type Topic } from "@/lib/chat/explore";
import { openOnExplore } from "@/lib/chat/exploreFlags";
import { Emoji, emojify, firstEmoji } from "@/lib/chat/emoji";
import { findUrl, hostOf, normalizeUrl, parseVideo, splitUrl, videoProvider, videoThumb, watchUrl } from "@/lib/chat/links";
import { findBooks, sameTitle, unfurl, type BookHit, type LinkMeta } from "@/lib/chat/lookup";
import { isLanding, land } from "@/lib/chat/landing";
import { MAX_VIDEO_BYTES, toAttachment } from "@/lib/chat/media";
import {
  amendBlock, collectionItems, commitDraft, commitShareDraft, draftOf, dropDraft, failureText, intoUnassigned, isUnassigned, learnChat, locate, makeCollection, MIND_FAILED, newId, nowMs,
  isUpload, meetSharers, patchBlock, patchCollection, peopleMinds, place, projectCollection, removeBlock, sendItem, tagOf, tagsOf, todayKey, UNASSIGNED,
  updateMind, useAllMinds, useMind, useUploadProgress,
  type Block, type MindFailure, type BlockKind, type Collection, type Mind, type MindView, type Step, type TaskStatus,
} from "@/lib/chat/mind";
import { paletteName, randomPalette, swatchesOf, type Swatch } from "@/lib/chat/palette";
import {
  accessOf, audienceLabel, cloneCollection, copiedItem, copyIn, hideShare, lookUp, NO_SHARING, sharedWithMe, shareName, useHiddenShares,
  type SharedEntry, type ShareRef,
} from "@/lib/chat/share";
import { useChat, userById } from "@/lib/chat/store";
import type { Chat } from "@/lib/chat/types";
import AskMind, { AskInline } from "./AskMind";
import Avatar from "./Avatar";
import { BlockView, KIND_LABEL, SortFace, whenOf } from "./MindBlocks";
import { DateField } from "./DatePicker";
import { TimeField } from "./TimeWheel";
import { DragScroll } from "./Composer";
import { LAND, LandingGlow, Poof, RECEIVE } from "./Landing";
import { AmountField, BookSearch, FilePicker, PasteButton, PasteField, PhotoPicker, VideoPicker, VideoPreview, type PhoneClip } from "./MindFields";
import {
  FolderSkeleton, LoadFailed, OfflineLine, RetryLine, RowSkeleton, Unsent, UploadMark, useFirstLoad, useOffline, useOpened, useSettled, VideoSkeleton,
} from "./Loading";
import { ActionMenu, FilterBar, FilterMenu, isFiltering, NO_FILTER, passes, scopeActions, ScopeSearch, ScopeTools, useTightHeader, type MindFilter } from "./MindFilter";
import { RelatedOnExplore } from "./ExplorePages";
import PaletteEditor from "./PaletteEditor";
import { AddPublicSheet, EditPublicSheet, PublicChip, TakeDownAlert } from "./Publish";
import { pendingRequests, PersonAvatar, requestLine, RequestsSheet, requestsIn, SendSheet, SharedItemSheet, SharedPage, ShareSheet, type PendingRequest } from "./Share";
import {
  IconArrowRight, IconArrowUp, IconBack, IconBell, IconCheck, IconChevron, IconClose, IconEdit, IconGrid,
  IconFolder, IconGlobe, IconInbox, IconLink, IconListView, IconMessage, IconOpen, IconPalette, IconPlus, IconSearch, IconShare, IconShelf, IconSmile, IconTrash, IconUndo, IconUserGroup, IconVideo,
  IconCopy, IconHide,
} from "./Icons";
import { HoldMenu, useHold, type HoldAction, type HoldBind, type HoldSrc } from "./MindHold";
import Logo from "./Logo";
import { ConfirmAlert, getPermission, PermissionAlert, Segmented, setPermission, Sheet, smooth, Toggle } from "./ui";
import ask from "./askmind.module.css";
import styles from "./chat.module.css";
import fieldStyles from "./mindfields.module.css";
import pub from "./publish.module.css";
import tray from "./tray.module.css";
import sortCss from "./sort.module.css";

/**
 * Mind: collections, each holding everything on one level, built one + (or one
 * line of the quick-add field) at a time. What groups things is their tags, and
 * the filter at the top brings any group back. The same parts as the messaging
 * app: collections push in like chats, sheets rise like the Add sheet, the
 * quick-add field works like the composer, and anything held for a moment can
 * be picked up and dropped somewhere else.
 */

const VIEW_META: Record<MindView, { label: string; icon: React.ReactNode }> = {
  shelf: { label: "Shelf", icon: <IconShelf size={15} /> },
  list: { label: "List", icon: <IconListView size={15} /> },
  grid: { label: "Grid", icon: <IconGrid size={15} /> },
};
const COLLECTION_VIEWS: MindView[] = ["list", "grid", "shelf"];
/** Mind's home: the collections as folders, or as a list. */
const HOME_VIEWS: MindView[] = ["grid", "list"];

function ViewSwitch({ views, value, onPick }: { views: MindView[]; value: MindView; onPick: (v: MindView) => void }) {
  return (
    <div className={styles.mindViews} role="tablist" aria-label="View">
      {views.map((v) => (
        <button key={v} role="tab" aria-selected={value === v} className={value === v ? styles.mindViewOn : undefined} onClick={() => onPick(v)}>
          {VIEW_META[v].icon}{VIEW_META[v].label}
        </button>
      ))}
    </div>
  );
}

const COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: "todo", label: "To do" },
  { id: "doing", label: "Doing" },
  { id: "done", label: "Done" },
];

/** Everything the + button can make, with the emoji it wears in sheets. */
const KINDS: { kind: BlockKind; label: string; emoji: string; group: "Capture" | "Track" }[] = [
  { kind: "note", label: "Note", emoji: "📝", group: "Capture" },
  { kind: "link", label: "Link", emoji: "🔗", group: "Capture" },
  { kind: "image", label: "Image", emoji: "🖼️", group: "Capture" },
  { kind: "file", label: "File", emoji: "📎", group: "Capture" },
  { kind: "quote", label: "Quote", emoji: "💬", group: "Capture" },
  { kind: "flashcard", label: "Flashcard", emoji: "🃏", group: "Capture" },
  { kind: "book", label: "Book", emoji: "📚", group: "Capture" },
  { kind: "video", label: "Video", emoji: "🎬", group: "Capture" },
  { kind: "palette", label: "Palette", emoji: "🎨", group: "Capture" },
  { kind: "todo", label: "To-do", emoji: "✅", group: "Track" },
  { kind: "reminder", label: "Reminder", emoji: "🔔", group: "Track" },
  { kind: "progress", label: "Progress", emoji: "📈", group: "Track" },
  { kind: "habit", label: "Habit", emoji: "🔁", group: "Track" },
  { kind: "amount", label: "Amount", emoji: "💶", group: "Track" },
  { kind: "date", label: "Date", emoji: "📅", group: "Track" },
];
export const KIND_EMOJI = Object.fromEntries(KINDS.map((k) => [k.kind, k.emoji])) as Record<BlockKind, string>;
/** The picture an item brings to a folder's peek: a photo, a book's cover, a video's still. */
const peekImage = (b: Block) => (b.kind === "image" || b.kind === "book" || b.kind === "video" ? b.image : undefined);





type ToastAction = { label: string; run: () => void };

interface Ctx {
  mind: Mind;
  /** Which Mind is being changed: yours, or the copy of a group's being edited. */
  store: string;
  /** The collection that's open, if any. */
  col: Collection | null;
  /** False when it was refused (offline), so nothing says it happened. */
  update: (fn: (m: Mind) => Mind) => boolean;
  me: string;
  flash: (t: string, actions?: ToastAction[]) => void;
  openFolder: (id: string) => void;
  openSheet: (n: React.ReactNode) => void;
  closeSheet: () => void;
  /** Opens a chat. Unset in an editor (a group's or a shared Mind), which can't leave for one without losing its copy. */
  openChat?: (chatId: string) => void;
}

export default function MindTab({ onOpenChat, onSettings, openItem, onItemOpened }: {
  onOpenChat: (chat: Chat) => void;
  onSettings: () => void;
  /** Opened from an answer in Search chats: this item comes up first. */
  openItem?: string | null;
  onItemOpened?: () => void;
}) {
  const { me, state } = useChat();
  const { mind, update } = useMind(me);
  const meUser = userById(me);
  const [query, setQuery] = useState("");
  const [folder, setFolder] = useState<{ id: string; leaving: boolean } | null>(null);
  const [sheet, setSheet] = useState<React.ReactNode>(null);
  const [arrived, setArrived] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; id: number; leaving?: boolean; actions?: ToastAction[] } | null>(null);
  const flash = useCallback((text: string, actions?: ToastAction[]) => {
    const id = nowMs();
    setToast({ text, id, actions });
    // A toast with actions (Undo) waits longer, so there's time to tap them.
    const stay = actions ? 4200 : 1800;
    setTimeout(() => setToast((t) => (t?.id === id ? { ...t, leaving: true } : t)), stay);
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), stay + 220);
  }, []);
  // A change that didn't go through has already been put back, or was refused offline (see updateMind): say what, and offer to try again.
  useEffect(() => {
    const failed = (e: Event) => {
      const f = (e as CustomEvent<MindFailure>).detail;
      if (f.userId === me) flash(failureText(f), f.retry ? [{ label: "Try again", run: f.retry }] : undefined);
    };
    window.addEventListener(MIND_FAILED, failed);
    return () => window.removeEventListener(MIND_FAILED, failed);
  }, [me, flash]);

  useEffect(() => { if (openItem) onItemOpened?.(); }, [openItem, onItemOpened]);

  // What others shared with you, in one place on Mind home.
  const shared = useSharedWithMe(me);
  const [sharedOpen, setSharedOpen] = useState<{ leaving: boolean } | null>(null);

  // Switching person (Developer → Signed in as) starts from their Mind.
  const [seenMe, setSeenMe] = useState(me);
  if (seenMe !== me) {
    setSeenMe(me);
    setFolder(null);
    setSharedOpen(null);
    setSheet(null);
    setQuery("");
  }

  // Mind comes from the server in the real app: the first visit this session waits for it, and may not get it.
  // Offline, it's read from what's on this phone.
  const home = useFirstLoad(`mind:${me}`, { canFail: true, cached: true });
  const offline = useOffline();

  if (!mind) return <div className={styles.inboxBody} />;
  const col = folder ? mind.collections.find((c) => c.id === folder.id) ?? null : null;
  // Everyone asking for access to something of yours, wherever it is.
  const requests = pendingRequests(mind, me);
  if (folder && !col) setFolder(null);

  const ctx: Ctx = {
    mind, col, update, me, store: me, flash,
    openFolder: (id) => {
      update((m) => ({ ...m, current: id }));
      setFolder({ id, leaving: false });
    },
    openSheet: setSheet,
    closeSheet: () => setSheet(null),
    openChat: (chatId) => {
      const chat = state.data.chats.find((c) => c.id === chatId);
      if (chat) onOpenChat(chat);
    },
  };
  const leave = () => {
    setFolder((x) => (x ? { ...x, leaving: true } : x));
    // Only clear what's still leaving: something opened meanwhile stays open.
    setTimeout(() => setFolder((x) => (x?.leaving ? null : x)), 220);
  };
  const dismissToast = () => {
    setToast((t) => (t ? { ...t, leaving: true } : t));
    setTimeout(() => setToast((t) => (t?.leaving ? null : t)), 220);
  };

  // Come from an answer in Search chats: that item, once, on the way in.
  if (openItem && openItem !== arrived) {
    setArrived(openItem);
    if (mind.blocks[openItem]) setSheet(<BlockSheet ctx={ctx} id={openItem} />);
  }

  const itemCount = Object.keys(mind.blocks).length;
  // Unassigned is a queue, not a collection: it isn't counted as one.
  const kept = mind.collections.filter((c) => !isUnassigned(c)).length;
  const q = query.trim().toLowerCase();

  return (
    <>
      <header className={styles.profile}>
        <div className={styles.profileRow}>
          <div className={styles.profileId}>
            <button className={`${styles.profileAvatar} ${styles.avatarBtn}`} onClick={onSettings} aria-label="Settings">
              <Avatar glyph={initials(meUser.fullName)} tone={meUser.tone} photo={meUser.photo} size={40} shape="circle" />
              <span className={styles.orgBadge}><Logo size={12} /></span>
            </button>
            <div className={styles.profileText}>
              <b>{me === "me" ? "Your Mind" : `${meUser.name}'s Mind`}</b>
              <span>{offline ? <OfflineLine /> : mind.collections.length ? `${kept} collection${kept === 1 ? "" : "s"} · ${itemCount} items` : "Empty"}</span>
            </div>
          </div>
          <button className={styles.plusBtn} aria-label="Add an item" onClick={() => setSheet(<MindAddSheet ctx={ctx} collectionId={UNASSIGNED} />)}>
            <IconPlus size={16} />
          </button>
        </div>
        {mind.collections.length > 0 && (
          <div className={ask.row}>
          <label className={styles.searchBar}>
            <span className={styles.maskIcon} style={{ width: 16, height: 16, ["--src" as string]: "url(/nod/search.svg)" }} aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search Mind" placeholder="Search Mind" />
            {query && <button className={styles.mindClear} onClick={() => setQuery("")} aria-label="Clear search"><IconClose size={14} /></button>}
          </label>
          {!query && itemCount > 0 && <button type="button" className={ask.entry} onClick={() => openAsk(ctx)}><IconSearch size={16} /> Ask Mind</button>}
          </div>
        )}
      </header>

      <div className={styles.inboxBody}>
        <div className={styles.inboxScroll} key={me}>
          {home.state === "loading" ? <FolderSkeleton count={kept || 6} />
            : home.state === "failed" ? <LoadFailed what="your Mind" onRetry={home.retry} />
            : q ? (
              <>
                {/* A few words read like a question: they're answered right here. */}
                {/\S\s+\S/.test(query) && <AskInline question={query} onOpen={(id) => ctx.openSheet(<BlockSheet ctx={ctx} id={id} />)} />}
                <SearchResults ctx={ctx} q={q} answered={/\S\s+\S/.test(query)} />
              </>
            )
            : mind.collections.length ? (
              <FolderGrid
                ctx={ctx}
                shared={shared}
                onOpenShared={() => setSharedOpen({ leaving: false })}
                requests={requests}
                onOpenRequests={() => setSheet(<RequestsSheet me={me} onClose={() => setSheet(null)} onOpenShare={(ref) => openShare(ctx, ref)} onToast={flash} />)}
              />
            )
            : <EmptyMind ctx={ctx} shared={shared} onOpenShared={() => setSharedOpen({ leaving: false })} />}
        </div>
      </div>

      {/* Under a collection opened from it (your copy of a share), which slides in on top. */}
      {sharedOpen && (
        <SharedScreen
          ctx={ctx}
          entries={shared}
          leaving={sharedOpen.leaving}
          onBack={() => {
            setSharedOpen({ leaving: true });
            setTimeout(() => setSharedOpen((x) => (x?.leaving ? null : x)), 220);
          }}
        />
      )}
      {folder && col && <FolderScreen ctx={ctx} col={col} leaving={folder.leaving} onBack={leave} />}
      {sheet}
      {toast && (
        <div key={toast.id} className={`${styles.toast} ${styles.glassStrong} ${styles.mindToast} ${toast.actions ? styles.toastActions : ""} ${toast.leaving ? styles.toastLeaving : ""}`} role="status">
          <span className={styles.toastText}>{emojify(toast.text)}</span>
          {toast.actions?.map((a) => (
            <button key={a.label} className={styles.toastBtn} onClick={() => { dismissToast(); a.run(); }}>{a.label}</button>
          ))}
        </div>
      )}
    </>
  );
}

/* ===========================================================================
   Editing a group's Mind, full screen
   =========================================================================== */

/**
 * A group's Mind, or a collection someone shared with you to edit, opened
 * full screen the way a board opens: the same Mind as your own (items,
 * tags, views, the one +, hold and drag), working on a copy made when Edit
 * was tapped (startDraft, startShareDraft). Save puts the copy back for
 * everyone; leaving with changes asks first.
 */
export function MindEditor({ source, title, note = "Editing for everyone", shared, onClose, onSaved }: {
  /** What's being edited: a group's Mind id, or a shared collection's shareKey. Its copy is already made. */
  source: string;
  title: string;
  /** Under the title while nothing has changed. */
  note?: string;
  /** Editing a collection shared with you: whose it is, and which. */
  shared?: { owner: string; collectionId: string };
  onClose: () => void;
  onSaved: () => void;
}) {
  const { me } = useChat();
  const store = draftOf(source);
  const { mind, update } = useMind(store);
  const { mind: savedMind } = useMind(shared ? shared.owner : source);
  // A shared collection is compared with just that collection of its owner's Mind.
  const saved = shared ? projectCollection(savedMind, shared.collectionId) : savedMind;
  const [sheet, setSheet] = useState<React.ReactNode>(null);
  const [toast, setToast] = useState<{ text: string; id: number; leaving?: boolean; actions?: ToastAction[] } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const col = mind?.collections[0] ?? null;
  // When an item was last touched isn't a change (ticking a to-do and unticking it leaves nothing to save),
  // and neither is the copy's own note of what it started with.
  const content = (m: Mind) => JSON.stringify(m, (k, v) => (k === "updatedAt" || k === "draftBase" ? undefined : v));
  const dirty = !!mind && !!saved && content(mind) !== content(saved);

  // The copy is forgotten once the screen has slid away, when nothing reads it any more.
  // Saving offline is refused: the editor stays open with everything in it, and says so.
  const finish = (save: boolean, after?: () => void) => {
    if (leaving) return;
    if (save && !(shared ? commitShareDraft(shared.owner, shared.collectionId, me) : commitDraft(source))) {
      flash(failureText({ change: "edit", offline: true }));
      return;
    }
    setLeaving(true);
    setTimeout(() => {
      onClose();
      dropDraft(source);
      if (save) onSaved();
      after?.();
    }, 220);
  };
  const cancel = () => (dirty ? setAsking(true) : finish(false));

  if (!mind || !col) return null;
  const flash = (text: string, actions?: ToastAction[]) => {
    const id = nowMs();
    setToast({ text, id, actions });
    const stay = actions ? 4200 : 1800;
    setTimeout(() => setToast((t) => (t?.id === id ? { ...t, leaving: true } : t)), stay);
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), stay + 220);
  };
  // No openChat: going to a chat from here would close the editor, and with it any unsaved changes.
  const ctx: Ctx = {
    mind, col, update, me, store, flash,
    // One collection, already open: there's nowhere else to go.
    openFolder: () => {},
    openSheet: setSheet,
    closeSheet: () => setSheet(null),
  };
  // A shared collection is saved only while you may still edit it: the owner may have changed that meanwhile.
  const save = () => {
    if (shared) {
      const ref = { owner: shared.owner, collectionId: shared.collectionId };
      const now = lookUp(ref);
      const may = now ? accessOf(ref, now, me) : null;
      if (may !== "edit" && may !== "owner") {
        flash(now ? `Couldn't save. ${userById(shared.owner).name} changed your access.` : "Couldn't save. This collection was deleted.");
        return;
      }
    }
    finish(true);
  };

  return (
    <div className={styles.mindEditor}>
      <FolderScreen ctx={ctx} col={col} leaving={leaving} onBack={cancel} edit={{ title, note, dirty, onCancel: cancel, onSave: save }} />
      {sheet}
      {toast && (
        <div key={toast.id} className={`${styles.toast} ${styles.glassStrong} ${styles.mindToast} ${toast.actions ? styles.toastActions : ""} ${toast.leaving ? styles.toastLeaving : ""}`} role="status">
          <span className={styles.toastText}>{emojify(toast.text)}</span>
          {toast.actions?.map((a) => (
            <button key={a.label} className={styles.toastBtn} onClick={() => { setToast(null); a.run(); }}>{a.label}</button>
          ))}
        </div>
      )}
      {asking && (
        <div className={styles.alertScrim} role="alertdialog" aria-modal="true" aria-label="Discard changes?">
          <div className={`${styles.alert} ${styles.glassStrong}`}>
            <h4>Discard changes?</h4>
            <p>Your changes to {title} aren’t saved.</p>
            <div className={styles.alertActions}>
              <button data-autofocus onClick={() => setAsking(false)}>Keep editing</button>
              <button className={styles.alertDanger} onClick={() => { setAsking(false); finish(false); }}>Discard changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ===========================================================================
   Collections, shown as folders
   =========================================================================== */

function FolderGrid({ ctx, shared, onOpenShared, requests, onOpenRequests }: {
  ctx: Ctx;
  shared: SharedEntry[];
  onOpenShared: () => void;
  requests: PendingRequest[];
  onOpenRequests: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  // Unassigned isn't one of them: it waits in the tray above until it's sorted away.
  const cols = ctx.mind.collections.filter((c) => !isUnassigned(c));
  // Hold a collection for its menu; hold and move to put it somewhere else in the grid.
  const hold = useHold<Drop>({
    root: rootRef,
    menu: (src, el) => openHoldMenu(ctx, src, el),
    closeMenu: ctx.closeSheet,
    find: (x, y, src) => {
      const el = hitAt(x, y)?.closest<HTMLElement>('[data-hold^="collection:"]');
      const id = el?.dataset.hold?.slice("collection:".length);
      if (!el || !id || id === src.id) return null;
      const list = cols.map((c) => c.id).filter((c) => c !== src.id);
      return { t: "collectionBefore", before: afterHalf(el, x, y) ? list[list.indexOf(id) + 1] ?? null : id };
    },
    drop: (src, t) => {
      if (t.t !== "collectionBefore") return;
      ctx.update((m) => {
        const moving = m.collections.find((c) => c.id === src.id);
        if (!moving) return m;
        const list = m.collections.filter((c) => c.id !== src.id);
        const at = t.before ? list.findIndex((c) => c.id === t.before) : -1;
        list.splice(at >= 0 ? at : list.length, 0, moving);
        return { ...m, collections: list };
      });
    },
  });
  const target = hold.target;
  // Folders side by side, or a list with one per row (like a drive); the same folders either way.
  const home: MindView = ctx.mind.home === "list" ? "list" : "grid";
  const setHome = (v: MindView) => ctx.update((m) => ({ ...m, home: v === "list" ? "list" : "grid" }));
  const newFolder = () => ctx.openSheet(<NewFolderSheet ctx={ctx} />);
  const props = (c: Collection, i: number) => ({
    ctx, col: c, i,
    hold: hold.bind({ kind: "collection", id: c.id }),
    before: target?.t === "collectionBefore" && target.before === c.id,
    lifted: hold.isDragging("collection", c.id),
  });
  return (
    <div className={styles.mindStack} ref={rootRef} style={{ position: "relative" }} {...hold.rootHandlers}>
      {requests.length > 0 && <RequestsRow requests={requests} onOpen={onOpenRequests} />}
      {shared.length > 0 && <SharedRow entries={shared} onOpen={onOpenShared} />}
      <TraySlot ctx={ctx} />
      <div className={styles.mindSectionBar}>
        <p className={styles.sheetLabel}>Collections</p>
        <span className={styles.mindBarEnd}>
          <ViewSwitch views={HOME_VIEWS} value={home} onPick={setHome} />
          <button className={styles.mindIconBtn} onClick={newFolder} aria-label="New collection" title="New collection"><IconPlus size={16} /></button>
        </span>
      </div>
      {home === "list" ? (
        <div className={styles.folderList}>
          {cols.map((c, i) => <FolderRow key={c.id} {...props(c, i)} />)}
          <button className={styles.folderRowNew} onClick={newFolder}><IconPlus size={16} /> New collection</button>
        </div>
      ) : (
        <div className={styles.folderGrid}>
          {cols.map((c, i) => <FolderCard key={c.id} {...props(c, i)} />)}
          <button className={styles.folderNew} onClick={newFolder}>
            <IconPlus size={18} />
            <span>New collection</span>
          </button>
        </div>
      )}
      {hold.ghost}
    </div>
  );
}

/* ===========================================================================
   Shared with you: one place on Mind home for everything others shared with you
   =========================================================================== */

/** What's been shared with you, kept up to date. The people who share in the demo are met first, so theirs can be found. */
function useSharedWithMe(me: string) {
  const all = useAllMinds();
  const hidden = useHiddenShares(me);
  useEffect(() => { meetSharers(); }, []);
  return useMemo(() => sharedWithMe(me, peopleMinds(all), hidden), [me, all, hidden]);
}

/** "Charles and Reema", "Charles, Reema and Maya". */
const namesOf = (ids: string[]) => {
  const names = ids.map((id) => shareName(id).name);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0] ?? "";
};

/** On Mind home, once something has been shared with you: the faces of the last few people who did, and how many things. */
function SharedRow({ entries, onOpen }: { entries: SharedEntry[]; onOpen: () => void }) {
  const people = [...new Set(entries.map((e) => e.owner))];
  return (
    <button className={`${styles.folderRow} ${styles.sharedRow}`} onClick={onOpen} aria-label={`Shared with you: ${entries.length} from ${namesOf(people)}`}>
      <span className={styles.sharedFaces} aria-hidden="true">
        {people.slice(0, 3).map((id) => <PersonAvatar key={id} id={id} size={28} />)}
      </span>
      <span className={styles.mindPageText}>
        <b>Shared with you</b>
        <small>From {namesOf(people.slice(0, 3))}{people.length > 3 ? " and others" : ""}</small>
      </span>
      <span className={styles.mindPageSide}>
        <em className={styles.sharedCount}>{entries.length}</em>
        <IconChevron size={14} />
      </span>
    </button>
  );
}

/**
 * On Mind home while anyone is asking for access to something of yours: their
 * faces, who and what (or how many), and the count. Opens Requests, the one
 * list of them all. It goes away once every request is answered.
 */
function RequestsRow({ requests, onOpen }: { requests: PendingRequest[]; onOpen: () => void }) {
  const people = [...new Set(requests.map((r) => r.userId))];
  const first = requests[0];
  const line = requests.length === 1
    ? `${shareName(first.userId).name} · ${requestLine(first).replace(/^Wants/, "wants")}`
    : `${namesOf(people.slice(0, 2))}${people.length > 2 ? ` and ${people.length - 2} more` : ""} want access`;
  return (
    <button className={`${styles.folderRow} ${styles.requestsRow}`} onClick={onOpen} aria-label={`Asking for access: ${requests.length}. ${line}`}>
      <span className={styles.sharedFaces} aria-hidden="true">
        {people.slice(0, 3).map((id) => <PersonAvatar key={id} id={id} size={28} />)}
      </span>
      <span className={styles.mindPageText}>
        <b>Asking for access</b>
        <small>{emojify(line)}</small>
      </span>
      <span className={styles.mindPageSide}>
        <em className={styles.requestsCount}>{requests.length}</em>
        <IconChevron size={14} />
      </span>
    </button>
  );
}

/**
 * Everything shared with you: collections first, then single items, newest
 * first, each with who shared it. Opening one opens the share, or your copy
 * once you've made one. Swipe or hold a row for Save a copy and Hide.
 */
function SharedScreen({ ctx, entries, leaving, onBack }: { ctx: Ctx; entries: SharedEntry[]; leaving: boolean; onBack: () => void }) {
  const collections = entries.filter((e) => !e.block);
  const items = entries.filter((e) => e.block);
  const name = (e: SharedEntry) => shareName(e.owner).name;
  const copyOfIt = (e: SharedEntry) => (e.block ? copiedItem(ctx.mind, e.ref) : copyIn(ctx.mind, e.ref));
  const open = (e: SharedEntry) => {
    const copy = copyOfIt(e);
    if (e.block) ctx.openSheet(copy ? <BlockSheet ctx={ctx} id={copy.id} /> : <SharedItemSheet share={e.ref} onClose={ctx.closeSheet} onToast={ctx.flash} />);
    else if (copy) ctx.openFolder(copy.id);
    else ctx.openSheet(<SharedPage share={e.ref} onClose={ctx.closeSheet} onToast={ctx.flash} />);
  };
  const actions = (e: SharedEntry): SwipeAction[] => {
    const sharing = e.block ? e.block.sharing : e.collection.sharing;
    const copyable = (sharing?.copy ?? true) && e.block?.kind !== "chat" && !copyOfIt(e);
    return [
      ...(copyable ? [{
        id: "copy", label: "Save a copy", icon: <IconCopy size={18} />, tone: "accent" as const,
        run: () => {
          if (e.block) { ctx.openSheet(<SharedItemSheet share={e.ref} onClose={ctx.closeSheet} onToast={ctx.flash} saving />); return; }
          const c = cloneCollection(e.ref, ctx.me);
          if (c) ctx.flash(`Saved a copy to ${c.emoji} ${c.name}`);
        },
      }] : []),
      {
        id: "hide", label: "Hide", icon: <IconHide size={18} />, tone: "ink",
        run: () => {
          hideShare(ctx.me, e.ref);
          ctx.flash(`Hidden. It’s still in ${name(e)}’s Mind.`, [{ label: "Undo", run: () => hideShare(ctx.me, e.ref, false) }]);
        },
      },
    ];
  };
  const row = (e: SharedEntry) => {
    const b = e.block;
    const copied = !!copyOfIt(e);
    const role = e.role === "edit" ? "Can edit" : "Can view";
    return (
      <SwipeItem key={`${e.ref.collectionId}:${b?.id ?? ""}:${e.owner}`} actions={actions(e)}>
        <SharedEntryRow
          tone={e.collection.tone}
          icon={b ? (peekImage(b)
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={peekImage(b)} alt="" />
            : <Emoji char={KIND_EMOJI[b.kind] ?? "📌"} />) : <Emoji char={e.collection.emoji} />}
          title={b ? b.title || KIND_LABEL[b.kind] : e.collection.name}
          sub={b ? `${KIND_LABEL[b.kind]} · from ${name(e)}` : `${name(e)} · ${role}`}
          copied={copied}
          onOpen={() => open(e)}
          onHold={(el) => ctx.openSheet(<ActionMenu anchor={el} title={b ? b.title || KIND_LABEL[b.kind] : e.collection.name} actions={actions(e).map((a) => ({ id: a.id, label: a.label, icon: a.icon, run: a.run }))} onClose={ctx.closeSheet} />)}
        />
      </SwipeItem>
    );
  };
  return (
    <div className={`${styles.screen} ${styles.chatScreen} ${styles.mindPageScreen} ${leaving ? styles.leaving : ""}`}>
      <div className={styles.edgeTop} />
      <header className={styles.chatHeader}>
        <div className={styles.headerSide}>
          <button className={`${styles.iconBtn} ${styles.glass}`} onClick={onBack} aria-label="Back to Mind"><IconBack /></button>
        </div>
        <div className={styles.titleCapsule}>
          <span className={styles.mindPageBadge}><IconUserGroup size={18} /></span>
          <div className={`${styles.tcName} ${styles.glass}`}><span>Shared with you</span></div>
          <span className={styles.tcPresence}>{entries.length} {entries.length === 1 ? "thing" : "things"}</span>
        </div>
        <div className={`${styles.headerSide} ${styles.headerEnd}`} />
      </header>
      <div className={styles.mindPageScroll}>
        {!entries.length && <p className={styles.emptyInbox}>Nothing shared with you.</p>}
        {collections.length > 0 && (
          <>
            <p className={styles.sheetLabel}>Collections</p>
            <div className={styles.sharedList}>{collections.map(row)}</div>
          </>
        )}
        {items.length > 0 && (
          <>
            <p className={styles.sheetLabel}>Items</p>
            <div className={styles.sharedList}>{items.map(row)}</div>
          </>
        )}
      </div>
    </div>
  );
}

/** One thing shared with you, as a row. Held for a moment, it offers what a swipe does. */
function SharedEntryRow({ tone, icon, title, sub, copied, onOpen, onHold }: {
  tone: string;
  icon: React.ReactNode;
  title: string;
  sub: string;
  copied: boolean;
  onOpen: () => void;
  onHold: (el: HTMLElement) => void;
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const held = useRef(false);
  const cancel = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; start.current = null; };
  return (
    <button
      className={styles.folderRow}
      style={{ ["--tone" as string]: tone }}
      onPointerDown={(e) => {
        held.current = false;
        start.current = { x: e.clientX, y: e.clientY };
        const el = e.currentTarget;
        timer.current = setTimeout(() => { held.current = true; onHold(el); }, 450);
      }}
      onPointerMove={(e) => { if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 8) cancel(); }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => { e.preventDefault(); cancel(); onHold(e.currentTarget); }}
      onClick={() => { if (held.current) { held.current = false; return; } onOpen(); }}
    >
      <span className={styles.folderRowIcon}>{icon}</span>
      <span className={styles.mindPageText}><b>{emojify(title)}</b><small>{sub}</small></span>
      <span className={styles.mindPageSide}>
        {copied && <span className={styles.sharedIn}>In your Mind</span>}
        <IconChevron size={14} />
      </span>
    </button>
  );
}

/**
 * Where the tray sits, above the collections. Once everything in it has a
 * place it doesn't blink out: it fades, softens and shrinks away in a small
 * puff of sparkles, and the collections below close the gap.
 */
function TraySlot({ ctx }: { ctx: Ctx }) {
  const waiting = ctx.mind.collections.find(isUnassigned);
  const live = waiting?.items.length ? waiting : null;
  // The tray as last shown, kept on screen while it vanishes.
  const [shown, setShown] = useState<Collection | null>(live);
  if (live && live !== shown) setShown(live);
  const col = live ?? shown;
  if (!col) return null;
  const leaving = !live;
  return (
    <div
      className={`${tray.slot} ${leaving ? tray.leaving : ""}`}
      onAnimationEnd={(e) => { if (leaving && e.target === e.currentTarget) setShown(null); }}
    >
      <div className={tray.clip} inert={leaving}>
        <SortTray ctx={ctx} col={col} leaving={leaving} />
      </div>
      {leaving && <Poof />}
    </div>
  );
}

/**
 * Unassigned, as what it is: not a collection but a pile waiting to be put
 * away. It sits above the collections as an inbox (a little fan of what's in
 * it, how many, and Sort), and goes away once everything has a place. When
 * some of it clearly belongs somewhere, one tap puts it there.
 */
function SortTray({ ctx, col, leaving }: { ctx: Ctx; col: Collection; leaving?: boolean }) {
  const items = collectionItems(ctx.mind, col);
  if (!items.length) return null;
  const n = items.length;
  const fan = [...items].sort((a, b) => b.createdAt - a.createdAt).slice(0, 3);
  const arriving = !leaving && items.some((b) => isLanding(b.id));
  const sort = () => ctx.openSheet(<SortSheet ctx={ctx} />);
  return (
    <section className={`${tray.tray} ${arriving ? RECEIVE : ""}`} aria-label={`${n} to sort`}>
      <button className={tray.open} onClick={() => ctx.openFolder(col.id)} aria-label={`See the ${n} in Unassigned`}>
        <span className={tray.fan} aria-hidden="true">
          {fan.map((b, i) => (
            <span key={b.id} className={`${tray.card} ${!leaving && isLanding(b.id) ? LAND : ""}`} style={{ ["--n" as string]: i }}>
              {peekImage(b)
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={peekImage(b)} alt="" />
                : <Emoji char={KIND_EMOJI[b.kind] ?? "💬"} />}
            </span>
          ))}
          <b className={tray.count}>{n}</b>
        </span>
        <span className={tray.text}>
          <b>{n} {n === 1 ? "item" : "items"} to sort</b>
          <small>Saved without a collection. Sort {n === 1 ? "it" : "them"} to clear this.</small>
        </span>
      </button>
      <button className={tray.sort} onClick={sort}>Sort</button>
      {arriving && <LandingGlow round="card" />}
    </section>
  );
}

/** A collection as a row: the same little folder, its name, what's in it. */
function FolderRow({ ctx, col, i, hold, before, lifted, q }: { ctx: Ctx; col: Collection; i: number; hold?: HoldBind; before?: boolean; lifted?: boolean; q?: string }) {
  const items = collectionItems(ctx.mind, col);
  const asking = requestsIn(ctx.mind, col.id);
  // Something just went in: the row takes it with a bump and a glint.
  const arriving = items.some((b) => isLanding(b.id));
  return (
    <button
      className={[styles.folderRow, arriving ? RECEIVE : styles.rowEnter, before ? styles.mindDropAbove : "", lifted ? styles.mindDragSource : ""].filter(Boolean).join(" ")}
      style={{ ["--tone" as string]: col.tone, ["--i" as string]: i }}
      {...hold}
      onClick={() => ctx.openFolder(col.id)}
    >
      <span className={styles.folderRowIcon}><Emoji char={col.emoji} /></span>
      <span className={styles.mindPageText}>
        <b>{q ? <Mark text={col.name} q={q} /> : col.name}</b>
        <small>{q ? "Collection · " : ""}{countLabel(col, items.length)}</small>
      </span>
      <span className={styles.mindPageSide}>
        {asking > 0 && <span className={styles.folderAsk} title={`${asking} asking for access`}>{asking}</span>}
        {isShared(col.sharing) && <span className={styles.folderPub} title="Shared"><IconUserGroup size={12} /></span>}
        {col.published && <span className={styles.folderPub} title="On Explore"><IconGlobe size={12} /></span>}
        <IconChevron size={14} />
      </span>
      {arriving && <LandingGlow />}
    </button>
  );
}

function FolderCard({ ctx, col, i, hold, before, lifted }: { ctx: Ctx; col: Collection; i: number; hold?: HoldBind; before?: boolean; lifted?: boolean }) {
  const items = collectionItems(ctx.mind, col);
  const peek = [...items].sort((a, b) => b.createdAt - a.createdAt).slice(0, 3);
  // People asking for it, or for something in it: a count on the card, like an app's badge.
  const asking = requestsIn(ctx.mind, col.id);
  // Something just went in: the folder takes it with a bump, and its peek of it drops into place.
  const arriving = items.some((b) => isLanding(b.id));
  return (
    <button
      className={[styles.folderCard, arriving ? RECEIVE : styles.rowEnter, before ? styles.mindStackBeforeX : "", lifted ? styles.mindDragSource : ""].filter(Boolean).join(" ")}
      style={{ ["--tone" as string]: col.tone, ["--i" as string]: i }}
      data-axis="x"
      {...hold}
      onClick={() => ctx.openFolder(col.id)}
    >
      <span className={styles.folderTop}>
        <span className={styles.folderIcon}><Emoji char={col.emoji} /></span>
        <span className={styles.folderBadges}>
          {asking > 0 && <span className={styles.folderAsk} title={`${asking} asking for access`}>{asking}</span>}
          {isShared(col.sharing) && <span className={styles.folderPub} title="Shared"><IconUserGroup size={12} /></span>}
          {col.published && <span className={styles.folderPub} title="On Explore"><IconGlobe size={12} /></span>}
        </span>
      </span>
      <span className={styles.folderText}>
        <b>{col.name}</b>
        <small>{countLabel(col, items.length)}</small>
      </span>
      <span className={styles.folderPeek} aria-hidden="true">
        {peek.map((b) => (peekImage(b)
          // eslint-disable-next-line @next/next/no-img-element
          ? <img key={b.id} className={isLanding(b.id) ? LAND : undefined} src={peekImage(b)} alt="" />
          : <span key={b.id} className={isLanding(b.id) ? LAND : undefined}><Emoji char={KIND_EMOJI[b.kind] ?? "💬"} /></span>))}
      </span>
      {arriving && <LandingGlow round="card" />}
    </button>
  );
}

/** The shelf view's rows: one per tag, the most used first, then whatever has no tag. */
function shelvesOf(items: Block[]) {
  const shelves: { tag: string | null; items: Block[] }[] = tagsOf(items).map((tag) => ({ tag, items: items.filter((b) => b.tags?.includes(tag)) }));
  const loose = items.filter((b) => !b.tags?.length);
  if (loose.length) shelves.push({ tag: null, items: loose });
  return shelves;
}

/** "12 items", or for Unassigned, how many are waiting for a place. */
const countLabel = (col: Collection, n: number) => (isUnassigned(col) ? `${n} to sort` : `${n} item${n === 1 ? "" : "s"}`);

/**
 * Nothing of your own yet. What others shared with you still comes first (a
 * new person's first share is often why they opened Mind at all), then the
 * way to start your own.
 */
function EmptyMind({ ctx, shared, onOpenShared }: { ctx: Ctx; shared: SharedEntry[]; onOpenShared: () => void }) {
  const from = [...new Set(shared.map((e) => e.owner))];
  return (
    <div className={styles.mindStack}>
      {shared.length > 0 && <SharedRow entries={shared} onOpen={onOpenShared} />}
      <div className={styles.mindStarter}>
        <Logo size={36} />
        <h2>{shared.length ? "Nothing of your own yet" : "Your Mind is empty"}</h2>
        <p>
          {shared.length
            ? `What ${namesOf(from.slice(0, 2))}${from.length > 2 ? " and others" : ""} shared is above. Make a collection of your own, or add an item to sort later.`
            : "Make a collection for a project, a trip or a room, or add an item to sort later."}
        </p>
        <button className={styles.mindPrimary} onClick={() => ctx.openSheet(<NewFolderSheet ctx={ctx} />)}>
          <IconPlus size={14} /> New collection
        </button>
        <button className={styles.mindSecondary} onClick={() => ctx.openSheet(<MindAddSheet ctx={ctx} collectionId={UNASSIGNED} />)}>
          Add an item
        </button>
      </div>
    </div>
  );
}

/**
 * Inside a collection: everything in it on one level, laid out by the view picked at the top. Tags group it:
 * the filter at the top right brings any group of them back. The + (or the
 * quick-add field at the bottom) adds to it; anything can be held for its
 * menu, or held and moved between things to reorder.
 */
function FolderScreen({ ctx, col, leaving, onBack, edit }: {
  ctx: Ctx;
  col: Collection;
  leaving: boolean;
  onBack: () => void;
  /** Editing a group's Mind: the header names it and offers Cancel and Save instead of Back and settings. */
  edit?: { title: string; note: string; dirty: boolean; onCancel: () => void; onSave: () => void };
}) {
  const [filter, setFilter] = useState<MindFilter>(NO_FILTER);
  const headRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLSpanElement>(null);
  const tight = useTightHeader(headRef, titleRef, col.name);
  // Opening a collection reads its items in the real app: the first time this session, NOD may not answer. An editor works on a copy.
  const opened = useOpened(`mind:${ctx.store}:${col.id}`);
  const offline = useOffline();
  /** Searching inside: null when the field is closed. */
  const [search, setSearch] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const composeRef = useRef<HTMLInputElement>(null);
  const all = collectionItems(ctx.mind, col);
  const toggleSearch = () => setSearch((s) => (s === null ? "" : null));
  const openFilter = (el: HTMLElement) => ctx.openSheet(<FilterMenu anchor={el} items={all} filter={filter} onChange={setFilter} onClose={ctx.closeSheet} />);
  const filtering = isFiltering(filter);
  const has = (b: Block) => passes(filter, b);
  const items = all.filter(has);
  const unsorted = isUnassigned(col);
  // Public collections like this one, under your own (not a group's, not one shared with you).
  const related = useMemo(() => (edit || unsorted || ctx.store !== ctx.me ? [] : relatedToMine(ctx.mind, col, ctx.me)), [edit, unsorted, ctx.store, ctx.me, ctx.mind, col]);
  const q = search?.trim().toLowerCase() ?? "";
  const view = col.view && COLLECTION_VIEWS.includes(col.view) ? col.view : "list";
  const setView = (v: MindView) => ctx.update((m) => patchCollection(m, col.id, (c) => ({ ...c, view: v })));
  const add = () => ctx.openSheet(<MindAddSheet ctx={ctx} collectionId={col.id} />);
  const sort = () => ctx.openSheet(<SortSheet ctx={ctx} onDone={onBack} />);
  const open = (b: Block) => ctx.openSheet(<BlockSheet ctx={ctx} id={b.id} />);

  /* ---- quick add, like the composer: a line becomes a note, a link a link (or a video), "word = meaning" a flashcard; "#words" are its tags ---- */
  const quickAdd = () => {
    const { text, tags } = takeTags(draft);
    if (!text) return;
    const id = newId();
    const { url, rest } = splitUrl(text);
    const video = url ? parseVideo(url) : null;
    const host = url ? hostOf(url) : "";
    // While the filter's on, a new item joins what's shown: it gets the tags being filtered by.
    const b: Block = { id, kind: "note", title: text, tags: [...new Set([...tags, ...filter.tags])], createdAt: nowMs() };
    let standIn = false;
    const card = !url && text.match(/^(.+?)\s+=\s+(.+)$/);
    if (card) {
      b.kind = "flashcard";
      b.title = card[1];
      b.back = card[2];
      b.due = true;
    } else if (url) {
      b.kind = video ? "video" : "link";
      b.url = video ? watchUrl(video) : url;
      if (!video) b.source = host || "link";
      if (video) b.image = videoThumb(video) ?? undefined;
      b.title = rest || (video ? videoProvider(video) : host) || text;
      standIn = !rest;
    }
    land(id);
    ctx.update((m) => place({ ...m, blocks: { ...m.blocks, [id]: b } }, id, { collectionId: col.id }));
    if (b.url) enrich(ctx.store, id, b, standIn);
    setDraft("");
  };

  const hold = useHold<Drop>({
    root: rootRef,
    scroll: scrollRef,
    menu: (src, el) => openHoldMenu(ctx, src, el),
    closeMenu: ctx.closeSheet,
    find: (x, y, src) => {
      if (src.kind !== "item") return null;
      const hit = hitAt(x, y);
      const it = hit?.closest<HTMLElement>("[data-root-item]");
      if (it && it.dataset.rootItem !== src.id) {
        const list = col.items.filter((id) => id !== src.id);
        const id = it.dataset.rootItem!;
        return { t: "rootBefore", before: afterHalf(it, x, y) ? list[list.indexOf(id) + 1] ?? null : id };
      }
      if (hit?.closest("[data-drop-root]")) return { t: "rootBefore", before: null };
      return null;
    },
    drop: (src, t) => {
      if (t.t !== "rootBefore") return;
      ctx.update((m) => place(m, src.id, { collectionId: col.id, beforeId: t.before }));
    },
  });
  const target = hold.target;

  // Something just landed out of sight (the end of a long collection): bring it into view so it's seen arriving.
  useEffect(() => {
    scrollRef.current?.querySelector("[data-landing]")?.scrollIntoView({ block: "nearest", behavior: smooth() });
  }, [all.length]);

  const axis = view === "list" ? "y" : "x";
  const item = (b: Block, body: React.ReactNode) => {
    const landing = isLanding(b.id);
    return (
    <div
      key={b.id}
      data-root-item={b.id}
      data-axis={axis}
      data-landing={landing || undefined}
      className={[
        styles.mindBlockWrap,
        landing ? LAND : "",
        isUpload(b) && b.unsent ? styles.mindUploading : "",
        hold.isDragging("item", b.id) ? styles.mindDragSource : "",
        target?.t === "rootBefore" && target.before === b.id ? (axis === "x" ? styles.mindDropLeft : styles.mindDropAbove) : "",
      ].filter(Boolean).join(" ")}
      {...hold.bind({ kind: "item", id: b.id })}
    >
      {body}
      {b.public && !b.unsent && canShare(ctx) && <PublicChip over />}
      {b.unsent && <SendingState block={b} store={ctx.store} />}
      {landing && <LandingGlow />}
    </div>
    );
  };
  const tile = (b: Block) => item(b, <Tile onOpen={() => open(b)}><BlockView block={b} shape="tile" onToggle={(step) => toggleItem(ctx.update, b, step)} /></Tile>);
  const row = (b: Block) => item(b, (
    <SwipeItem actions={itemActions(ctx, b)}>
      <Tile onOpen={() => open(b)}>
        <BlockView block={b} shape={b.kind === "chat" ? "tile" : "row"} onToggle={(step) => toggleItem(ctx.update, b, step)} />
      </Tile>
    </SwipeItem>
  ));
  const endDrop = target?.t === "rootBefore" && target.before === null;

  // What's in the collection, as the view and the filter say; a search shows its results instead.
  const contents = (
    <>
      <div className={styles.mindToolbar}>
        <ViewSwitch views={COLLECTION_VIEWS} value={view} onPick={setView} />
        {!unsorted && !edit && canShare(ctx) && (
          <button className={styles.mindPill} onClick={() => openShare(ctx, { owner: ctx.me, collectionId: col.id })}>
            {isShared(col.sharing) ? <IconUserGroup size={14} /> : <IconShare size={14} />} {isShared(col.sharing) ? "Shared" : "Share"}
          </button>
        )}
      </div>

      {unsorted && all.length > 0 && (
        <div className={tray.banner}>
          <span className={tray.bannerIcon}><IconInbox size={18} /></span>
          <p><b>Waiting for a place</b>Saved without a collection. Sort them and Unassigned goes away.</p>
          <button className={tray.sort} onClick={sort}>Sort {all.length}</button>
        </div>
      )}

      <FilterBar filter={filter} onChange={setFilter} />

      <div className={`${styles.mindSectionBar} ${endDrop ? styles.mindDropInto : ""}`} data-drop-root>
        <p className={styles.sheetLabel}>In {col.name}</p>
        <button className={styles.mindIconBtn} onClick={add} aria-label={`Add to ${col.name}`} title="Add"><IconPlus size={16} /></button>
      </div>
      <div data-drop-root>
        {!items.length ? (
          filtering ? <p className={styles.emptyInbox}>Nothing in {col.name} matches the filter.</p> : (
            <button className={styles.mindEmptySection} onClick={add}>
              <IconPlus size={14} /> Add an item
            </button>
          )
        ) : view === "shelf" ? (
          // A shelf per tag, like rows on a streaming app; something with two tags sits on both. Untagged things get the last one.
          <div className={styles.mindShelves}>
            {shelvesOf(items).map((s) => (
              <section key={s.tag ?? ""} className={styles.mindShelfGroup} aria-label={s.tag ? `#${s.tag}` : "No tag"}>
                <p className={styles.mindShelfHead}>{s.tag ? `#${s.tag}` : "No tag"} <em>{s.items.length}</em></p>
                <DragScroll className={styles.mindShelf} sideWheel={false}>{s.items.map(tile)}</DragScroll>
              </section>
            ))}
          </div>
        ) : view === "grid" ? (
          <div className={styles.mindGridView}>{items.map(tile)}</div>
        ) : (
          <div className={styles.mindRows}>{items.map(row)}</div>
        )}
      </div>
      {!filtering && <RelatedOnExplore list={related} onOpen={openOnExplore} />}
    </>
  );

  return (
    <div
      ref={rootRef}
      className={`${styles.screen} ${styles.chatScreen} ${styles.mindPageScreen} ${styles.mindFolderScreen} ${leaving ? styles.leaving : ""}`}
      style={{ ["--tone" as string]: col.tone }}
      {...hold.rootHandlers}
    >
      <div className={styles.edgeTop} />
      {edit ? (
        <header className={styles.chatHeader}>
          <div className={styles.headerSide}>
            <button className={`${styles.iconBtn} ${styles.glass}`} onClick={edit.onCancel} aria-label="Cancel editing"><IconClose /></button>
          </div>
          <div className={styles.titleCapsule}>
            <span className={styles.mindPageBadge}><Emoji char={col.emoji} /></span>
            <div className={`${styles.tcName} ${styles.glass}`}><span>{edit.title}</span></div>
            <span className={styles.tcPresence}>{edit.dirty ? "Unsaved changes" : edit.note}</span>
          </div>
          <div className={`${styles.headerSide} ${styles.headerEnd}`}>
            <button className={`${styles.mindSave} ${edit.dirty ? styles.mindSaveOn : styles.glass}`} onClick={edit.onSave}>Save</button>
          </div>
        </header>
      ) : (
        <header className={styles.chatHeader} ref={headRef}>
          <div className={`${styles.headerSide} ${styles.mindHeadSide} ${tight ? styles.mindHeadTight : ""}`}>
            <button className={`${styles.iconBtn} ${styles.glass}`} onClick={onBack} aria-label="Back to Mind"><IconBack /></button>
          </div>
          <div className={styles.titleCapsule}>
            <span className={styles.mindPageBadge}><Emoji char={col.emoji} /></span>
            <div className={`${styles.tcName} ${styles.glass}`}><span ref={titleRef}>{col.name}</span></div>
            <span className={styles.tcPresence}>{offline ? "Offline · " : ""}{countLabel(col, all.length)}</span>
          </div>
          <div className={`${styles.headerSide} ${styles.headerEnd} ${styles.mindHeadSide} ${tight ? styles.mindHeadTight : ""}`}>
            <ScopeTools
              searching={search !== null}
              filtering={filtering}
              moreLabel="Collection options"
              tight={tight}
              onSearch={toggleSearch}
              onFilter={openFilter}
              onMore={(el) => ctx.openSheet(<ActionMenu
                anchor={el}
                title={emojify(`${col.emoji} ${col.name}`)}
                actions={[...(tight ? scopeActions({ searching: search !== null, filtering, anchor: el, onSearch: toggleSearch, onFilter: openFilter }) : []), ...collectionActions(ctx, col, onBack)]}
                onClose={ctx.closeSheet}
              />)}
            />
          </div>
        </header>
      )}

      <div className={styles.mindPageScroll} ref={scrollRef}>
        {search !== null && <ScopeSearch value={search} placeholder={`Search ${col.name}`} onChange={setSearch} onCancel={() => setSearch(null)} />}
        {!edit && opened.state === "failed" ? <LoadFailed what={col.name} onRetry={opened.retry} />
          : !edit && opened.state === "loading" ? <RowSkeleton />
          : q ? <SearchResults ctx={ctx} q={q} within={col} keep={filtering ? has : undefined} /> : contents}
      </div>

      <div className={styles.mindCompose}>
        <div className={`${styles.mindComposeField} ${styles.glassStrong}`}>
          <button className={styles.mindComposePlus} onClick={add} aria-label={`Add to ${col.name}`}>
            <IconPlus size={18} />
          </button>
          <input
            ref={composeRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") quickAdd(); }}
            placeholder="A note, a link, #tags"
            aria-label={`Quick add to ${col.name}`}
          />
          {/* Paste while the field is empty (a link, most often); then it's Add. */}
          {!draft.trim() ? (
            <PasteButton
              onPaste={(t) => { setDraft(findUrl(t) ?? t); composeRef.current?.focus({ preventScroll: true }); }}
              onRefused={() => composeRef.current?.focus({ preventScroll: true })}
            />
          ) : (
            <button className={`${styles.mindComposeSend} ${styles.mindComposeReady}`} onClick={quickAdd} aria-label="Add">
              <IconArrowUp size={16} />
            </button>
          )}
        </div>
      </div>
      {hold.ghost}
    </div>
  );
}

/**
 * An item only on this phone: a photo or file going up shows its ring or bar
 * (a retry arrow if it didn't make it); anything else, or an upload waiting for
 * the network, says so in a line under it.
 */
function SendingState({ block: b, store }: { block: Block; store: string }) {
  const progress = useUploadProgress(b.id);
  const retry = () => sendItem(store, b.id);
  // Stopping an upload takes the item away: it never made it.
  const cancel = () => updateMind(store, (m) => removeBlock(m, b.id));
  if (isUpload(b) && (progress !== null || b.unsent === "failed")) {
    return <UploadMark kind={b.kind === "file" ? "file" : "image"} value={progress} failed={b.unsent === "failed"} onRetry={retry} onCancel={cancel} />;
  }
  return <Unsent state={b.unsent!} onRetry={retry} />;
}

/** The part of a name that matches, marked. */
function Mark({ text, q }: { text: string; q: string }) {
  const at = text.toLowerCase().indexOf(q);
  if (!q || at < 0) return <>{emojify(text)}</>;
  return <>{emojify(text.slice(0, at))}<mark className={styles.searchMark}>{text.slice(at, at + q.length)}</mark>{emojify(text.slice(at + q.length))}</>;
}

/** Where something lives: "In 📁 Collection". */
function Crumbs({ trail }: { trail: { key: string; emoji?: string; label: string }[] }) {
  return (
    <span className={styles.crumbs}>
      <span className={styles.crumbIn}>In</span>
      {trail.map((t, i) => (
        <Fragment key={t.key}>
          {i > 0 && <i aria-hidden="true">›</i>}
          <span>{t.emoji && <Emoji char={t.emoji} />}{t.label}</span>
        </Fragment>
      ))}
    </span>
  );
}

/**
 * Search across Mind, sorted by what each result is (collections, then
 * items), each item saying which collection it's in. Tags match too. `within`
 * keeps it to one collection.
 */
function SearchResults({ ctx, q, within, keep, answered }: {
  ctx: Ctx;
  q: string;
  within?: Collection;
  /** The page's filter, when one is on: items it hides stay out of the results too. */
  keep?: (b: Block) => boolean;
  /** Ask has already said something above: no "No results" under it. */
  answered?: boolean;
}) {
  const folders = within ? [] : ctx.mind.collections.filter((c) => c.name.toLowerCase().includes(q));
  const blocks = Object.values(ctx.mind.blocks).filter((b) => {
    if (keep && !keep(b)) return false;
    if (![b.title, b.body, b.source, b.back, b.note, ...(b.tags ?? [])].some((x) => x?.toLowerCase().includes(q))) return false;
    return !within || locate(ctx.mind, b.id)?.collection.id === within.id;
  });
  const total = folders.length + blocks.length;
  // Search runs on the server in the real app: a moment of placeholder rows first.
  const run = useSettled(q);
  if (run.state === "loading") return <RowSkeleton />;
  if (run.state === "failed") return <LoadFailed what="search results" onRetry={run.retry} />;
  return (
    <div className={styles.mindStack}>
      {total === 0 ? answered ? null : (
        <p className={styles.emptyInbox}>No results for “{q}”{within ? ` in ${within.name}` : ""}.</p>
      ) : (
        <p className={styles.searchCount}>{total} {total === 1 ? "result" : "results"}</p>
      )}

      {folders.length > 0 && (
        <section className={styles.searchGroup}>
          <p className={styles.searchHead}><IconFolder size={13} /> Collections <em>{folders.length}</em></p>
          <div className={styles.folderList}>
            {folders.map((c, i) => <FolderRow key={c.id} ctx={ctx} col={c} i={i} q={q} />)}
          </div>
        </section>
      )}

      {blocks.length > 0 && (
        <section className={styles.searchGroup}>
          <p className={styles.searchHead}><IconInbox size={13} /> Items <em>{blocks.length}</em></p>
          <div className={styles.mindRows}>
            {blocks.map((b) => {
              const at = locate(ctx.mind, b.id);
              const trail = at ? [{ key: at.collection.id, emoji: at.collection.emoji, label: at.collection.name }] : [];
              return (
                <div key={b.id} className={styles.searchItem}>
                  <span className={styles.searchItemTop}>
                    {trail.length > 0 ? <Crumbs trail={trail} /> : <span className={styles.crumbs}>Not in a collection</span>}
                    {b.public && canShare(ctx) ? <PublicChip /> : <span className={styles.searchKind}>{KIND_LABEL[b.kind]}</span>}
                  </span>
                  <Tile onOpen={() => ctx.openSheet(<BlockSheet ctx={ctx} id={b.id} />)}>
                    <BlockView block={b} shape={b.kind === "chat" ? "tile" : "row"} onToggle={(step) => toggleItem(ctx.update, b, step)} />
                  </Tile>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

/** A tappable item. Not a <button>: items hold their own controls (a checkbox, a download link). */
function Tile({ onOpen, children }: { onOpen: () => void; children: React.ReactNode }) {
  return (
    <div
      role="button"
      tabIndex={0}
      className={styles.mindTileBtn}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
        e.preventDefault();
        onOpen();
      }}
    >
      {children}
    </div>
  );
}

/**
 * The one tap an item answers to right on its card: tick a to-do (or one step
 * of its checklist), mark a reminder done, count one more on progress, mark a
 * habit for today. Reads the item as it is now, not as the card last saw it.
 */
export function toggleItem(update: Ctx["update"], b: Block, stepId?: string) {
  if (b.kind === "todo" && stepId) {
    update((m) => {
      const cur = m.blocks[b.id];
      if (!cur?.checklist) return m;
      const checklist = cur.checklist.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s));
      return patchBlock(m, b.id, { checklist, done: checklist.every((s) => s.done) });
    });
  } else if (b.kind === "todo") {
    const done = !b.done;
    update((m) => patchBlock(m, b.id, {
      done,
      status: b.status ? (done ? "done" : "todo") : undefined,
      // The whole list at once: every step follows.
      ...(b.checklist ? { checklist: b.checklist.map((s) => ({ ...s, done })) } : {}),
    }));
  } else if (b.kind === "reminder") {
    update((m) => patchBlock(m, b.id, { done: !m.blocks[b.id]?.done }));
  } else if (b.kind === "progress") {
    update((m) => {
      const cur = m.blocks[b.id];
      return cur ? patchBlock(m, b.id, { value: Math.min(cur.total ?? 1, (cur.value ?? 0) + 1) }) : m;
    });
  } else if (b.kind === "habit") {
    const today = todayKey();
    const has = b.days?.includes(today);
    update((m) => patchBlock(m, b.id, { days: has ? (b.days ?? []).filter((d) => d !== today) : [...(b.days ?? []), today] }));
  }
}

/* ===========================================================================
   Collection sheets
   =========================================================================== */

/** The one + in a collection (or on Mind's home, for Unassigned): every kind of item in one grid, so there's never a second menu to find. */
function MindAddSheet({ ctx, collectionId }: { ctx: Ctx; collectionId: string }) {
  return (
    <Sheet title={collectionId === UNASSIGNED ? "Add an item" : `Add to ${nameOf(ctx.mind, collectionId)}`} onClose={ctx.closeSheet}>
      {(close) => (
        <>
          {collectionId === UNASSIGNED && <p className={styles.sheetNote}>It waits in Unassigned until you sort it.</p>}
          <KindGrid onPick={(k) => close(() => ctx.openSheet(<AddItemSheet ctx={ctx} collectionId={collectionId} kind={k} />))} />
        </>
      )}
    </Sheet>
  );
}
const nameOf = (mind: Mind, collectionId: string) => mind.collections.find((x) => x.id === collectionId)?.name ?? (collectionId === UNASSIGNED ? "Unassigned" : "");

const FOLDER_EMOJIS = ["📁", "💼", "🚀", "🏡", "✈️", "📚", "🎓", "💡", "🎨", "🌿", "🍳", "🏃", "🎸", "🛒", "💶", "🌐", "📱", "🇩🇪"];

function NewFolderSheet({ ctx }: { ctx: Ctx }) {
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("📁");
  const [tone, setTone] = useState<string>(TONES.denim);
  const create = () => {
    const c = makeCollection(name, emoji, tone);
    ctx.update((m) => ({ ...m, collections: [...m.collections, c], current: c.id }));
    ctx.closeSheet();
    ctx.openFolder(c.id);
  };
  return (
    <Sheet title="New collection" onClose={ctx.closeSheet} action={{ label: "Create", disabled: !name.trim(), onClick: create }}>
      <NameIconField
        name={name}
        emoji={emoji}
        options={FOLDER_EMOJIS}
        label="Collection name"
        placeholder="e.g. Trip to Lisbon"
        autoFocus
        onName={setName}
        onEmoji={setEmoji}
        onEnter={() => { if (name.trim()) create(); }}
      />
      <p className={styles.sheetLabel}>Colour</p>
      <div className={styles.mindSwatches}>
        {Object.values(TONES).map((c) => <button aria-pressed={tone === c} key={c} style={{ background: c }} className={tone === c ? styles.mindPickOn : undefined} onClick={() => setTone(c)} aria-label={`Colour ${toneName(c)}`} />)}
      </div>
    </Sheet>
  );
}

/**
 * Publishing a collection to Explore: anyone on NOD can find it, look inside
 * and add a copy to their Mind. It stays live (what you change shows there)
 * until you turn it off. A collection added from someone else's isn't yours
 * to publish.
 */
function PublishField({ ctx, col, onChange }: { ctx: Ctx; col: Collection; onChange: (p: Collection["published"]) => boolean }) {
  const theirs = col.from && col.from.by !== ctx.me;
  return (
    <>
      <p className={styles.sheetLabel}>Explore</p>
      {theirs ? (
        <p className={styles.sheetNote}>
          {col.from?.id.startsWith("share:") ? `A copy of ${userById(col.from.by).name}’s collection.` : "Added from Explore."} Only collections you made can be published.
        </p>
      ) : (
        <div className={styles.mindPublish}>
          <div className={styles.mindPublishRow}>
            <span className={styles.mindPublishIcon}><IconGlobe size={18} /></span>
            <span className={styles.contactText}>
              <b>Publish to Explore</b>
              <small>{col.published ? `On Explore since ${new Date(col.published.at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}` : "Anyone on nod can find it and add a copy"}</small>
            </span>
            <Toggle
              on={!!col.published}
              onChange={(v) => {
                if (v) { ctx.openSheet(<PublishSheet ctx={ctx} colId={col.id} />); return; }
                if (!onChange(undefined)) return;
                ctx.flash(`${col.emoji} ${col.name} removed from Explore`);
              }}
              label="Publish to Explore"
            />
          </div>
          {col.published && (
            <>
              <input
                className={styles.plainInput}
                value={col.published.description}
                maxLength={120}
                onChange={(e) => onChange({ ...col.published!, description: e.target.value })}
                placeholder="A line about it, e.g. Phrases for cafés and trains"
                aria-label="What it's about"
              />
              <p className={styles.sheetNote}>What you add or change later shows on Explore too.</p>
            </>
          )}
        </div>
      )}
    </>
  );
}

/**
 * Publishing a collection to Explore: the card as people will see it, a line
 * about what's in it (asked for here, so nobody has to find it later), then Publish.
 */
function PublishSheet({ ctx, colId }: { ctx: Ctx; colId: string }) {
  const { mind } = useMind(ctx.store);
  const col = mind?.collections.find((c) => c.id === colId);
  const [about, setAbout] = useState(col?.published?.description ?? "");
  // Where it shows on Explore: up to three topics, guessed from what's in it until you pick.
  const [guessed] = useState<Topic[]>(() => (mind && col ? topicsOf(mind, col).slice(0, 3) : []));
  const [topics, setTopics] = useState<Topic[]>(() => (col?.published?.topics as Topic[] | undefined) ?? guessed);
  if (!mind || !col) return null;
  const n = collectionItems(mind, col).length;
  const line = about.trim();
  const offered = [...new Set([...topics, ...guessed, ...(Object.keys(TOPIC_LABEL) as Topic[])])];
  const pick = (t: Topic) => setTopics((p) => (p.includes(t) ? p.filter((x) => x !== t) : p.length < 3 ? [...p, t] : p));
  return (
    <Sheet title="Publish to Explore" onClose={ctx.closeSheet}>
      {(close) => {
        const publish = () => {
          if (!line) return;
          close(() => {
            if (!ctx.update((m) => patchCollection(m, col.id, (x) => ({ ...x, published: { at: x.published?.at ?? Date.now(), description: line, topics } })))) return;
            ctx.flash(`${col.emoji} ${col.name} is on Explore`);
          });
        };
        return (
        <>
          <div className={styles.publishPreview} style={{ ["--tone" as string]: col.tone }} aria-hidden="true">
            <span className={styles.publishCover}><Emoji char={col.emoji} /></span>
            <span className={styles.publishText}>
              <b>{col.name}</b>
              <span className={line ? undefined : styles.publishHint}>{line || "What it's about shows here"}</span>
              <small>{n} {n === 1 ? "thing" : "things"} · by you</small>
            </span>
          </div>
          <p className={styles.sheetLabel}>What it’s about</p>
          <input
            className={styles.plainInput}
            value={about}
            maxLength={120}
            autoFocus
            onChange={(e) => setAbout(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") publish(); }}
            placeholder="e.g. Phrases for cafés and trains"
            aria-label="What it's about"
            enterKeyHint="done"
          />
          <p className={styles.sheetLabel}>Shows under <small className={styles.publishCount}>{topics.length} of 3</small></p>
          <DragScroll className={`${styles.chips} ${styles.publishTopics}`} sideWheel={false} aria-label="Topics on Explore">
            {offered.map((t) => {
              const on = topics.includes(t);
              return (
                <button key={t} className={`${styles.chip} ${on ? styles.chipOn : ""}`} onClick={() => pick(t)} aria-pressed={on} disabled={!on && topics.length >= 3}>
                  {TOPIC_LABEL[t]}
                </button>
              );
            })}
          </DragScroll>
          <p className={styles.sheetNote}>Anyone on nod can find it and add a copy. What you add or change later shows on Explore too.</p>
          <button className={styles.primaryWide} disabled={!line} onClick={publish}>Publish</button>
        </>
        );
      }}
    </Sheet>
  );
}

function FolderSheet({ ctx, colId, onDeleted }: { ctx: Ctx; colId: string; onDeleted: () => void }) {
  const { mind, update } = useMind(ctx.store);
  const col = mind?.collections.find((c) => c.id === colId);
  if (!col) return null;
  const set = (patch: Partial<Collection>) => update((m) => patchCollection(m, colId, (c) => ({ ...c, ...patch })));
  return (
    <Sheet title="Collection" onClose={ctx.closeSheet}>
      {(close) => (
        <>
          <NameIconField name={col.name} emoji={col.emoji} options={FOLDER_EMOJIS} label="Collection name" onName={(name) => set({ name })} onEmoji={(emoji) => set({ emoji })} />
          <p className={styles.sheetLabel}>Colour</p>
          <div className={styles.mindSwatches}>
            {Object.values(TONES).map((c) => <button aria-pressed={col.tone === c} key={c} style={{ background: c }} className={col.tone === c ? styles.mindPickOn : undefined} onClick={() => set({ tone: c })} aria-label={`Colour ${toneName(c)}`} />)}
          </div>
          {canShare(ctx) && (
            <>
              <p className={styles.sheetLabel}>Sharing</p>
              <div className={styles.listGroup}>
                <button className={styles.actionRow} onClick={() => close(() => openShare(ctx, { owner: ctx.me, collectionId: col.id }))}>
                  <span className={styles.mindEmoji}><IconUserGroup size={18} /></span>
                  <span className={styles.contactText}><b>Share {col.name}</b><small>{audienceLabel({ ...NO_SHARING, ...col.sharing }, (id) => userById(id).name)}</small></span>
                  <IconChevron size={14} />
                </button>
              </div>
            </>
          )}
          <PublishField ctx={ctx} col={col} onChange={(published) => set({ published })} />
          <button
            className={styles.mindDanger}
            onClick={() => close(() => {
              if (deleteCollection(ctx, colId)) onDeleted();
            })}
          >
            Delete {col.name}
          </button>
        </>
      )}
    </Sheet>
  );
}


/* ===========================================================================
   Shared pieces: the icon picker, and swipe-to-reveal actions on items
   =========================================================================== */

/**
 * A name and its icon as one field: the icon sits at the start of the name.
 * Tapping the icon brings the keyboard straight up (the tap focuses a hidden
 * field, so a phone opens its keyboard on the spot): type any emoji and it
 * becomes the icon, then the name takes the keyboard back. With a mouse there's
 * no emoji keyboard, so a row of suggestions shows under the field too.
 */
function NameIconField({ name, emoji, options, label, placeholder, autoFocus, onName, onEmoji, onEnter }: {
  name: string;
  emoji: string;
  /** Suggestions for a mouse; a phone types its own. */
  options: string[];
  label: string;
  placeholder?: string;
  autoFocus?: boolean;
  onName: (v: string) => void;
  onEmoji: (e: string) => void;
  onEnter?: () => void;
}) {
  const [picking, setPicking] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const pick = (e: string) => {
    onEmoji(e);
    // Moving focus from field to field keeps a phone's keyboard up, now for the name.
    nameRef.current?.focus({ preventScroll: true });
  };
  return (
    <div className={styles.nameIcon}>
      <div className={`${styles.nameIconRow} ${picking ? styles.nameIconPicking : ""}`}>
        <label className={styles.nameIconBtn} title="Change icon">
          <Emoji char={emoji} />
          <i aria-hidden="true"><IconSmile size={11} /></i>
          <input
            className={styles.nameIconEmoji}
            value=""
            onFocus={() => setPicking(true)}
            onBlur={() => setPicking(false)}
            onChange={(e) => {
              const picked = firstEmoji(e.target.value);
              if (picked) pick(picked);
            }}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); nameRef.current?.focus({ preventScroll: true }); } }}
            aria-label={`Icon, now ${emoji}. Type an emoji to change it`}
            autoComplete="off"
            enterKeyHint="done"
          />
        </label>
        <input
          ref={nameRef}
          className={styles.nameIconInput}
          data-autofocus={autoFocus || undefined}
          value={name}
          placeholder={placeholder}
          onChange={(e) => onName(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") onEnter?.(); }}
          aria-label={label}
        />
      </div>
      {picking && (
        <div className={styles.nameIconPicker}>
          <p>Type an emoji to make it the icon</p>
          {/* Pressing a suggestion mustn't blur the hidden field first, or the row would close before the click lands. */}
          <div className={`${styles.mindEmojiGrid} ${styles.nameIconQuick}`} onMouseDown={(e) => e.preventDefault()}>
            {options.map((e) => <button aria-pressed={emoji === e} key={e} className={emoji === e ? styles.mindPickOn : undefined} onClick={() => pick(e)} aria-label={`Icon ${e}`}><Emoji char={e} /></button>)}
          </div>
        </div>
      )}
    </div>
  );
}

type SwipeAction = { id: string; label: string; icon: React.ReactNode; tone: "ink" | "accent" | "danger"; run: () => void };

/** What a swipe on an item offers: open its source, move it, or remove it. */
function itemActions(ctx: Ctx, b: Block): SwipeAction[] {
  const list: SwipeAction[] = [];
  const openChat = ctx.openChat;
  if (b.ref && openChat) list.push({ id: "open", label: "Chat", icon: <IconOpen size={18} />, tone: "ink", run: () => openChat(b.ref!.chatId) });
  else if (b.url) list.push({ id: "open", label: "Open", icon: <IconOpen size={18} />, tone: "ink", run: () => window.open(b.url, "_blank", "noopener") });
  list.push({ id: "move", label: "Move", icon: <IconFolder size={18} />, tone: "accent", run: () => ctx.openSheet(<MoveSheet me={ctx.store} id={b.id} onClose={ctx.closeSheet} onMoved={ctx.flash} />) });
  list.push({ id: "remove", label: "Delete", icon: <IconTrash size={18} />, tone: "danger", run: () => removeItem(ctx.update, ctx.flash, b.id) });
  return list;
}

/** The share sheet for something in your own Mind; "Send in a chat" follows it. */
function openShare(ctx: Ctx, ref: ShareRef) {
  ctx.openSheet(<ShareSheet share={ref} onClose={ctx.closeSheet} onSend={() => ctx.openSheet(<SendSheet share={ref} onClose={ctx.closeSheet} onSent={ctx.flash} />)} />);
}
/** Only your own Mind shares: not a group's, not a copy being edited. */
const canShare = (ctx: Ctx) => ctx.store === ctx.me;
/** Shared with anyone at all: people, emails or the link. */
const isShared = (s: Collection["sharing"]) => !!s && (s.link !== "off" || Object.keys(s.people).length > 0 || Object.keys(s.emails ?? {}).length > 0);

/** Remove an item, with an Undo that puts it back exactly where it was. */
function removeItem(update: Ctx["update"], flash: Ctx["flash"], id: string) {
  let back: ((m: Mind) => Mind) | null = null;
  const done = update((m) => {
    const b = m.blocks[id];
    const at = locate(m, id);
    if (b) back = (n) => {
      if (n.blocks[id]) return n;
      const next = { ...n, blocks: { ...n.blocks, [id]: b } };
      const c = at && n.collections.find((x) => x.id === at.collection.id);
      if (!at) return next;
      if (!c) return at.unsorted ? intoUnassigned(next, id) : n;
      const i = at.collection.items.indexOf(id);
      return patchCollection(next, c.id, (x) => ({ ...x, items: [...x.items.slice(0, i), id, ...x.items.slice(i)] }));
    };
    return removeBlock(m, id);
  });
  if (!done) return;
  const undo = back as ((m: Mind) => Mind) | null;
  flash("Deleted from Mind", undo ? [{ label: "Undo", run: () => update(undo) }] : undefined);
}

const SWIPE_EVENT = "nod:mind-swipe";

/**
 * Drag an item to the left, like a chat row, to reveal what you can do with
 * it. One item is open at a time; tapping anywhere else closes it. Holding
 * still (without sliding) still picks the item up to drag it elsewhere.
 */
function SwipeItem({ actions, children }: { actions: SwipeAction[]; children: React.ReactNode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; base: number; active: boolean } | null>(null);
  const swiped = useRef(false);
  const [open, setOpen] = useState(false);
  const [settling, setSettling] = useState(false);
  const width = actions.length * 60 + 8;

  const apply = (x: number) => {
    if (bodyRef.current) bodyRef.current.style.transform = x ? `translateX(${flow() * x}px)` : "";
    wrapRef.current?.style.setProperty("--reveal", String(Math.min(1, -x / width)));
  };
  const settle = (x: number) => {
    setSettling(true);
    apply(x);
    setOpen(x !== 0);
    if (x !== 0) window.dispatchEvent(new CustomEvent(SWIPE_EVENT, { detail: wrapRef.current }));
    setTimeout(() => setSettling(false), 340);
  };

  // Close when another item opens, or on a tap anywhere else.
  useEffect(() => {
    if (!open) return;
    const other = (e: Event) => { if ((e as CustomEvent).detail !== wrapRef.current) settle(0); };
    const outside = (e: PointerEvent) => { if (!wrapRef.current?.contains(e.target as Node)) settle(0); };
    window.addEventListener(SWIPE_EVENT, other);
    document.addEventListener("pointerdown", outside, true);
    return () => {
      window.removeEventListener(SWIPE_EVENT, other);
      document.removeEventListener("pointerdown", outside, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <div className={styles.mindSwipe} ref={wrapRef}>
      <div className={styles.mindSwipeActions} aria-hidden={!open}>
        {actions.map((a) => (
          <button
            key={a.id}
            className={`${styles.mindSwipeBtn} ${styles[`mindSwipe_${a.tone}`]}`}
            tabIndex={open ? 0 : -1}
            onClick={(e) => { e.stopPropagation(); settle(0); a.run(); }}
          >
            <span>{a.icon}</span>
            <small>{a.label}</small>
          </button>
        ))}
      </div>
      <div
        ref={bodyRef}
        className={`${styles.mindSwipeBody} ${settling ? styles.mindSwipeSettling : ""}`}
        onPointerDown={(e) => {
          swiped.current = false;
          drag.current = { x: flow() * e.clientX, y: e.clientY, base: open ? -width : 0, active: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = flow() * e.clientX - d.x;
          const dy = e.clientY - d.y;
          if (!d.active) {
            if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) { drag.current = null; return; }
            if (Math.abs(dx) < 8) return;
            d.active = true;
            swiped.current = true;
            try { bodyRef.current?.setPointerCapture(e.pointerId); } catch { /* pointer gone */ }
          }
          // Rubber-band past the actions so it never feels like a wall.
          let x = Math.min(0, d.base + dx);
          if (x < -width) x = -width - (-width - x) * .25;
          apply(x);
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (!d?.active) return;
          const x = Math.min(0, d.base + (flow() * e.clientX - d.x));
          settle(x < -width / 2.5 ? -width : 0);
        }}
        onPointerCancel={() => { if (drag.current?.active) settle(open ? -width : 0); drag.current = null; }}
        onClickCapture={(e) => {
          // A swipe (or a tap on an open item) shouldn't also open the item.
          if (swiped.current || open) {
            e.stopPropagation();
            e.preventDefault();
            if (!swiped.current) settle(0);
            swiped.current = false;
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}

/* ===========================================================================
   Holding and moving: drop targets, the hold menus, and what they do
   =========================================================================== */

/** Where a held thing would land if let go now: before an item (null: at the end), or before a collection on Mind's home. */
type Drop =
  | { t: "rootBefore"; before: string | null }
  | { t: "collectionBefore"; before: string | null };

const hitAt = (x: number, y: number) => document.elementFromPoint(x, y) as HTMLElement | null;

/** Past the middle of an element (across for a row of cards, down for a list). */
function afterHalf(el: HTMLElement, x: number, y: number) {
  const r = el.getBoundingClientRect();
  return el.dataset.axis === "x" ? x > r.left + r.width / 2 : y > r.top + r.height / 2;
}

/** Delete a collection and everything in it, with an Undo that puts it back where it was. False when it was refused. */
function deleteCollection(ctx: Ctx, colId: string) {
  let back: ((m: Mind) => Mind) | null = null;
  let name = "";
  const done = ctx.update((m) => {
    const at = m.collections.findIndex((c) => c.id === colId);
    const gone = m.collections[at];
    if (!gone) return m;
    const ids = collectionItems(m, gone).map((b) => b.id);
    // Unassigned isn't a collection to name: say what went.
    name = isUnassigned(gone) ? `${ids.length} ${ids.length === 1 ? "item" : "items"}` : gone.name;
    const kept = Object.fromEntries(ids.map((id) => [id, m.blocks[id]]));
    const wasCurrent = m.current === colId;
    back = (n) => (n.collections.some((c) => c.id === colId) ? n : {
      ...n,
      blocks: { ...n.blocks, ...kept },
      collections: [...n.collections.slice(0, at), gone, ...n.collections.slice(at)],
      current: wasCurrent ? colId : n.current,
    });
    const blocks = { ...m.blocks };
    ids.forEach((id) => delete blocks[id]);
    const collections = m.collections.filter((c) => c.id !== colId);
    return { ...m, blocks, collections, current: collections[0]?.id ?? null };
  });
  if (!done) return false;
  const undo = back as ((m: Mind) => Mind) | null;
  ctx.flash(`${name} deleted`, undo ? [{ label: "Undo", run: () => ctx.update(undo) }] : undefined);
  return true;
}

const renameAction = (ctx: Ctx, what: string, value: string, save: (v: string) => void) => () => ctx.openSheet(<RenameSheet ctx={ctx} what={what} value={value} onSave={save} />);

/** What a collection offers, held on Mind's home or from "…" inside it. `onDeleted` leaves it, when it's open. */
function collectionActions(ctx: Ctx, c: Collection, onDeleted?: () => void): HoldAction[] {
  if (isUnassigned(c)) return [
    { id: "sort", label: "Sort", icon: <IconFolder />, run: () => ctx.openSheet(<SortSheet ctx={ctx} onDone={onDeleted} />) },
    "sep",
    {
      id: "delete", label: "Delete all items", icon: <IconTrash />, danger: true,
      run: () => {
        // The count on the button: "everything" is only your own things now (shared ones live in Shared with you).
        const n = collectionItems(ctx.mind, c).length;
        const things = `${n} ${n === 1 ? "item" : "items"}`;
        ctx.openSheet(
          <ConfirmAlert
            title="Delete everything in Unassigned?"
            body={`${things[0].toUpperCase()}${things.slice(1)}. You can undo for a few seconds.`}
            confirm={`Delete ${things}`}
            onConfirm={() => { if (deleteCollection(ctx, c.id)) onDeleted?.(); }}
            onClose={ctx.closeSheet}
          />,
        );
      },
    },
  ];
  return [
    { id: "rename", label: "Rename", icon: <IconEdit />, run: renameAction(ctx, "collection", c.name, (name) => ctx.update((m) => patchCollection(m, c.id, (x) => ({ ...x, name })))) },
    { id: "style", label: "Icon & colour", icon: <IconPalette />, run: () => ctx.openSheet(<FolderSheet ctx={ctx} colId={c.id} onDeleted={onDeleted ?? (() => {})} />) },
    ...(canShare(ctx) ? [{ id: "share", label: "Share", icon: <IconShare />, run: () => openShare(ctx, { owner: ctx.me, collectionId: c.id }) }] : []),
    ...(c.from && c.from.by !== ctx.me ? [] : [{
      id: "publish",
      label: c.published ? "Remove from Explore" : "Publish to Explore",
      icon: <IconGlobe />,
      run: () => {
        // Publishing asks for a line about it first; taking it off Explore is one tap.
        if (!c.published) { ctx.openSheet(<PublishSheet ctx={ctx} colId={c.id} />); return; }
        if (!ctx.update((m) => patchCollection(m, c.id, (x) => ({ ...x, published: undefined })))) return;
        ctx.flash(`${c.emoji} ${c.name} removed from Explore`);
      },
    }]),
    "sep",
    { id: "delete", label: "Delete collection", icon: <IconTrash />, danger: true, run: () => { if (deleteCollection(ctx, c.id)) onDeleted?.(); } },
  ];
}

/* One thing on Explore: made public after a look at it on the wall, changed, or taken down. */
const makePublic = (ctx: Ctx, id: string) => ctx.openSheet(<AddPublicSheet me={ctx.me} start={{ blockId: id }} onClose={ctx.closeSheet} onPosted={() => ctx.flash("It’s on Explore now.")} />);
const takeDown = (ctx: Ctx, id: string) => ctx.openSheet(<TakeDownAlert me={ctx.me} target={{ blockId: id }} onClose={ctx.closeSheet} onDone={(name) => ctx.flash(`${name} is off Explore. It’s still here.`)} />);
const editPublic = (ctx: Ctx, id: string) => ctx.openSheet(<EditPublicSheet me={ctx.me} target={{ blockId: id }} onClose={ctx.closeSheet} onSaved={() => ctx.flash("Saved")} onTakeDown={() => takeDown(ctx, id)} />);

/** Ask Mind, over Mind's home; an answer opens the item it's about. */
const openAsk = (ctx: Ctx, question?: string) => ctx.openSheet(
  <AskMind question={question} onClose={ctx.closeSheet} onOpen={(id) => ctx.openSheet(<BlockSheet ctx={ctx} id={id} />)} />,
);

/** What holding something offers. Opens as a lifted copy with a menu under it, like a message. */
function openHoldMenu(ctx: Ctx, src: HoldSrc, el: HTMLElement) {
  const show = (title: React.ReactNode, actions: HoldAction[]) => ctx.openSheet(<HoldMenu anchor={el} title={title} actions={actions} onClose={ctx.closeSheet} />);
  const rename = (what: string, value: string, save: (v: string) => void) => renameAction(ctx, what, value, save);

  if (src.kind === "collection") {
    const c = ctx.mind.collections.find((x) => x.id === src.id);
    if (!c) return;
    show(emojify(`${c.emoji} ${c.name}`), [
      { id: "open", label: "Open", icon: <IconArrowRight />, run: () => ctx.openFolder(c.id) },
      ...collectionActions(ctx, c),
    ]);
    return;
  }
  const b = ctx.mind.blocks[src.id];
  if (!b) return;
  const where = locate(ctx.mind, b.id);
  show(KIND_LABEL[b.kind] ?? "Item", [
    { id: "open", label: "Open", icon: <IconArrowRight />, run: () => ctx.openSheet(<BlockSheet ctx={ctx} id={b.id} />) },
    ...(b.kind !== "chat" && b.kind !== "image" ? [{ id: "rename", label: "Rename", icon: <IconEdit />, run: rename(KIND_LABEL[b.kind]?.toLowerCase() ?? "item", b.title, (title) => ctx.update((m) => patchBlock(m, b.id, { title }))) }] : []),
    {
      id: "move", label: where?.unsorted ? "Sort into" : "Move to", icon: <IconFolder />,
      run: () => ctx.openSheet(<MoveSheet me={ctx.store} id={b.id} onClose={ctx.closeSheet} onMoved={ctx.flash} />),
    },
    ...(canShare(ctx) && where && !where.unsorted && b.kind !== "chat" && !b.unsent
      ? [{ id: "share", label: "Share", icon: <IconShare />, run: () => openShare(ctx, { owner: ctx.me, collectionId: where.collection.id, blockId: b.id }) }]
      : []),
    ...(!canShare(ctx) ? []
      : b.public ? [{ id: "public", label: "Take down from Explore", icon: <IconGlobe />, run: () => takeDown(ctx, b.id) }]
      : cantPublish(ctx.mind, b) ? [] : [{ id: "public", label: "Make public", icon: <IconGlobe />, run: () => makePublic(ctx, b.id) }]),
    ...(b.ref ? (ctx.openChat ? [{ id: "chat", label: "Show in chat", icon: <IconMessage />, run: () => ctx.openChat?.(b.ref!.chatId) }] : [])
      : b.url ? [{ id: "link", label: "Open link", icon: <IconOpen />, run: () => window.open(b.url, "_blank", "noopener") }] : []),
    "sep",
    { id: "delete", label: "Delete", icon: <IconTrash />, danger: true, run: () => removeItem(ctx.update, ctx.flash, b.id) },
  ]);
}

function RenameSheet({ ctx, what, value, onSave }: { ctx: Ctx; what: string; value: string; onSave: (v: string) => void }) {
  const [v, setV] = useState(value);
  const save = () => { onSave(v.trim()); ctx.closeSheet(); };
  return (
    <Sheet title={`Rename ${what}`} onClose={ctx.closeSheet} action={{ label: "Save", disabled: !v.trim() || v.trim() === value, onClick: save }}>
      <input
        className={`${styles.plainInput} ${styles.mindTitleInput}`}
        data-autofocus
        value={v}
        onChange={(e) => setV(e.target.value)}
        onFocus={(e) => e.currentTarget.select()}
        onKeyDown={(e) => { if (e.key === "Enter" && v.trim() && v.trim() !== value) save(); }}
        aria-label="Name"
      />
    </Sheet>
  );
}

/* ===========================================================================
   Quick add, and what a new item learns about itself
   =========================================================================== */

/**
 * "#words" typed in the quick-add field are its tags: "Der Hund #animals #a1"
 * adds "Der Hund" tagged animals and a1. Only a # that starts a word and is
 * followed by a letter counts, so a link's #anchor or "#1" stays as typed.
 */
function takeTags(input: string) {
  const tags: string[] = [];
  const text = input
    .replace(/(^|\s)#(\p{L}[\p{L}\p{N}_-]*)/gu, (_, before: string, tag: string) => { tags.push(tag.toLowerCase()); return before; })
    .replace(/\s+/g, " ")
    .trim();
  return { text, tags: [...new Set(tags)] };
}

/** What a found book fills in on an item. */
const bookFields = (hit: BookHit): Partial<Block> => ({
  title: hit.title, source: hit.author || undefined, image: hit.cover, url: hit.url, isbn: hit.isbn, year: hit.year, pages: hit.pages, body: hit.description,
});

/**
 * Looks up what wasn't known yet when an item was made, and fills it in when
 * the answer comes: a link's or a video's title (only while the title is
 * still a stand-in like the site's name), a video's channel and still, a
 * book's cover and author (only when the catalogue's title matches what was
 * typed, or it was an ISBN).
 */
function enrich(store: string, id: string, block: Block, titleStandIn: boolean) {
  if ((block.kind === "link" || block.kind === "video") && block.url) {
    const standIn = block.title;
    void unfurl(block.url).then((meta) => {
      if (!meta) return;
      amendBlock(store, id, (b) => {
        const patch: Partial<Block> = {};
        if (titleStandIn && meta.title && b.title === standIn) patch.title = meta.title;
        if (b.kind === "video") {
          if (!b.source && meta.author) patch.source = meta.author;
          if (!b.image && meta.image) patch.image = meta.image;
          if (!b.duration && meta.duration) patch.duration = meta.duration;
        }
        return Object.keys(patch).length ? patch : null;
      });
    });
  } else if (block.kind === "book" && !block.image) {
    const typed = block.title;
    void findBooks(block.isbn ?? typed).then((hits) => {
      const hit = hits?.[0];
      if (!hit || !(block.isbn || sameTitle(typed, hit))) return;
      amendBlock(store, id, (b) => (b.title === typed ? bookFields(hit) : null));
    });
  }
}

/* ===========================================================================
   The + sheets
   =========================================================================== */

function KindGrid({ onPick, first }: { onPick: (k: BlockKind) => void; first?: BlockKind }) {
  const ordered = first ? [...KINDS.filter((k) => k.kind === first), ...KINDS.filter((k) => k.kind !== first)] : KINDS;
  return (
    <>
      {(["Capture", "Track"] as const).map((g, gi) => (
        <div key={g} className={styles.addGroup}>
          <p className={styles.sheetLabel}>{g === "Capture" ? "Keep" : "Track"}</p>
          <div className={styles.addGrid}>
            {ordered.filter((k) => k.group === g).map((k, i) => (
              <button key={k.kind} className={styles.addTile} style={{ ["--i" as string]: gi * 5 + i }} onClick={() => onPick(k.kind)}>
                <span className={`${styles.addIcon} ${styles.mindKindIcon} ${k.kind === first ? styles.mindKindFirst : ""}`}><Emoji char={k.emoji} /></span>
                {k.label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

/** Quick times for a reminder, the way Reminders offers them. */
function soon(id: "hour" | "evening" | "morning" | "week") {
  const d = new Date();
  if (id === "hour") { d.setMinutes(d.getMinutes() + 60, 0, 0); return d.getTime(); }
  if (id === "evening") {
    // Tonight at six, or tomorrow's if six has gone.
    if (d.getHours() >= 17) d.setDate(d.getDate() + 1);
    d.setHours(18, 0, 0, 0);
    return d.getTime();
  }
  if (id === "morning") { d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return d.getTime(); }
  // Next Monday morning.
  d.setDate(d.getDate() + (((8 - d.getDay()) % 7) || 7));
  d.setHours(9, 0, 0, 0);
  return d.getTime();
}
const SOONS = [
  { id: "hour", label: "In an hour" },
  { id: "evening", label: new Date().getHours() >= 17 ? "Tomorrow evening" : "This evening" },
  { id: "morning", label: "Tomorrow morning" },
  { id: "week", label: "Next week" },
] as const;
/** The same day, at the time typed into a time field ("18:30"). */
function atTime(t: number, value: string) {
  const [h, min] = value.split(":").map(Number);
  const d = new Date(t);
  if (Number.isFinite(h) && Number.isFinite(min)) d.setHours(h, min, 0, 0);
  return d.getTime();
}

/** What progress is counted in: the usual ones to tap, or your own word. */
const UNITS = ["pages", "chapters", "km", "lessons", "workouts", "€"];

/**
 * When a reminder goes off: a quick pick (in an hour, this evening, tomorrow
 * morning, next week), or a day and a time of your own. The line under it says
 * it back ("Tomorrow · 9:00, in 15 h").
 */
function WhenField({ value, onChange }: { value: number; onChange: (t: number) => void }) {
  const [quick, setQuick] = useState<string | null>(null);
  const w = whenOf(value);
  return (
    <div className={styles.mindWhen}>
      <div className={styles.chipGrid}>
        {SOONS.map((s) => (
          <button key={s.id} type="button" className={`${styles.choice} ${quick === s.id ? styles.choiceOn : ""}`} aria-pressed={quick === s.id} onClick={() => { setQuick(s.id); onChange(soon(s.id)); }}>
            {s.label}
          </button>
        ))}
      </div>
      <DateField label="Day" value={value} onChange={(t) => { setQuick(null); onChange(t); }} />
      <TimeField
        label="Time"
        value={new Date(value).getHours() * 60 + new Date(value).getMinutes()}
        onChange={(m) => { if (m === null) return; setQuick(null); onChange(atTime(value, `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`)); }}
      />
      <p className={`${styles.mindWhenSays} ${styles[`mbWhen_${w.state}`]}`}><IconBell size={13} /> {w.label}{w.rel ? `, ${w.rel}` : ""}</p>
    </div>
  );
}

/**
 * A to-do's steps, as a list you type straight into: Enter adds the step and
 * keeps the cursor in the field for the next, the way a checklist in Notes
 * does. Tick a step, edit it in place, or empty it to take it out.
 */
function ChecklistEditor({ steps, onChange, addRef, placeholder = "Add a step" }: {
  steps: Step[];
  onChange: (steps: Step[]) => void;
  /** The "add a step" field, for whoever wants to send the cursor there. */
  addRef?: React.RefObject<HTMLInputElement | null>;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState("");
  const own = useRef<HTMLInputElement>(null);
  const field = addRef ?? own;
  const add = () => {
    const text = draft.trim();
    if (text) onChange([...steps, { id: newId("s"), text, done: false }]);
    setDraft("");
  };
  const change = (id: string, patch: Partial<Step>) => onChange(steps.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const drop = (id: string) => onChange(steps.filter((s) => s.id !== id));
  return (
    <div className={styles.mindSteps}>
      {steps.map((s, i) => (
        <div key={s.id} className={`${styles.mindStep} ${s.done ? styles.mindStepDone : ""}`}>
          <button type="button" className={`${styles.mbCheck} ${s.done ? styles.mbCheckOn : ""}`} onClick={() => change(s.id, { done: !s.done })} aria-label={s.done ? "Mark as not done" : "Mark as done"} aria-pressed={s.done}>
            {s.done && <IconCheck size={12} />}
          </button>
          <input
            value={s.text}
            onChange={(e) => change(s.id, { text: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); field.current?.focus(); }
              if (e.key === "Backspace" && !s.text) { e.preventDefault(); drop(s.id); field.current?.focus(); }
            }}
            onBlur={() => { if (!s.text.trim()) drop(s.id); }}
            enterKeyHint="next"
            aria-label={`Step ${i + 1}`}
          />
          <button type="button" className={styles.mindStepDrop} onClick={() => drop(s.id)} aria-label={`Remove ${s.text || "this step"}`}><IconClose size={12} /></button>
        </div>
      ))}
      <div className={`${styles.mindStep} ${styles.mindStepNew}`}>
        <span className={styles.mindStepPlus} aria-hidden="true"><IconPlus size={13} /></span>
        <input
          ref={field}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
          onBlur={add}
          placeholder={placeholder}
          enterKeyHint="next"
          aria-label="New step"
        />
      </div>
    </div>
  );
}

const SAMPLE_IMAGES = ["photo-1586023492125-27b2c045efd7", "photo-1616137466211-f939a420be84", "photo-1519710164239-da123dc03ef4", "photo-1505693416388-ac5ce068fe85"];
const DAY_MS = 86_400_000;
/** A week from now, at this hour: where a new date starts. */
function inAWeek(hour: number) {
  const d = new Date(nowMs() + 7 * DAY_MS);
  d.setHours(hour, 0, 0, 0);
  return d.getTime();
}
type Shelf = NonNullable<Block["shelf"]>;
const SHELVES: { id: Shelf; label: string }[] = [{ id: "want", label: "Want to read" }, { id: "reading", label: "Reading" }, { id: "read", label: "Finished" }];
const isPhoto = (file: File | null) => (file?.type.startsWith("image/") ? file : null);

/**
 * Making one item. Each kind asks for what it needs, the main thing first: a
 * link to paste, a photo to pick, a book to find, a palette to generate.
 * Links and videos read their own title (and a video its channel and still);
 * books come from Apple Books and Open Library, covers and all.
 */
function AddItemSheet({ ctx, collectionId, kind: picked }: { ctx: Ctx; collectionId: string; kind: BlockKind }) {
  // One kind per sheet: changing your mind is Back, to everything + makes.
  const kind: BlockKind = picked === "chat" ? "note" : picked;
  const [tags, setTags] = useState<string[]>([]);
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [c, setC] = useState("");
  // Once a title or channel is typed, what the link says no longer replaces it.
  const [typedA, setTypedA] = useState(false);
  const [typedB, setTypedB] = useState(false);
  const [url, setUrl] = useState("");
  const [found, setFound] = useState<{ url: string; meta: LinkMeta | null; failed?: boolean } | null>(null);
  const [tries, setTries] = useState(0);
  const [book, setBook] = useState<BookHit | null>(null);
  const [byHand, setByHand] = useState(false);
  const [shelf, setShelf] = useState<Shelf>("want");
  const [at, setAt] = useState(() => inAWeek(9));
  const [flag, setFlag] = useState(false);
  const [swatches, setSwatches] = useState<Swatch[]>(() => randomPalette(5));
  const [image, setImage] = useState<string>(SAMPLE_IMAGES[0]);
  const [upload, setUpload] = useState<File | null>(null);
  const [asking, setAsking] = useState<{ host: HTMLElement; answer: (ok: boolean) => void } | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const stepRef = useRef<HTMLInputElement>(null);
  const [remindAt, setRemindAt] = useState(() => soon("hour"));
  const [unit, setUnit] = useState("pages");
  // A video: a link (YouTube, Vimeo), or one from the phone.
  const [videoFrom, setVideoFrom] = useState<"link" | "phone">("link");
  const [clip, setClip] = useState<PhoneClip | null>(null);
  // An amount starts in the currency used last.
  const [currency, setCurrency] = useState(lastCurrency);
  const where = nameOf(ctx.mind, collectionId);
  const info = KINDS.find((k) => k.kind === kind)!;

  // A pasted link is read for its title; a video's for its channel and still too.
  const link = kind === "link" || kind === "video" ? normalizeUrl(url) ?? findUrl(url) : null;
  const video = link ? parseVideo(link) : null;
  useEffect(() => {
    if (!link) return;
    let live = true;
    // Nothing back while the network is down is a failure, not a page without a title: it can be tried again.
    const wait = setTimeout(() => { void unfurl(link).then((meta) => { if (live) setFound({ url: link, meta, failed: !meta && netDown() }); }); }, 300);
    return () => { live = false; clearTimeout(wait); };
  }, [link, tries]);
  const meta = link && found?.url === link ? found.meta : null;
  const looking = !!link && found?.url !== link;
  const unread = !!link && found?.url === link && !!found.failed;
  const reread = () => { setFound(null); setTries((n) => n + 1); };
  const title = typedA ? a : meta?.title || a;
  const channel = typedB ? b : meta?.author || b;
  const still = meta?.image ?? (video ? videoThumb(video) ?? undefined : undefined);
  const photo = isPhoto(upload);

  const fields: Partial<Record<BlockKind, [string, string?, string?]>> = {
    note: ["Title", "Write something"],
    quote: ["The quote", "Who said it, or what it means"], flashcard: ["Front, e.g. gemütlich", "Back, e.g. cosy"],
    habit: ["A habit, e.g. Review for 10 minutes"],
    amount: ["What for? e.g. Invoice 044", "From whom? e.g. Acme Co"], date: ["What's happening? e.g. Pitch day"],
  };
  const simple = fields[kind];
  const ready = kind === "file" ? !!upload
    : kind === "image" || kind === "palette" ? true
    : kind === "link" ? !!link || !!title.trim()
    : kind === "video" ? (videoFrom === "phone" ? !!clip : !!link)
    : kind === "book" ? (byHand ? !!a.trim() : !!book)
    : kind === "todo" ? !!a.trim() || steps.length > 0
    : kind === "progress" ? !!a.trim() && Number(c) > 0
    : !!a.trim();

  /** Asks for the photo library the way iOS does, once; then it just opens. */
  const askPhotos = (from: HTMLElement) => new Promise<boolean>((resolve) => {
    if (getPermission("photos") === "granted") { resolve(true); return; }
    const host = (from.closest('[role="dialog"]')?.parentElement ?? document.body) as HTMLElement;
    setAsking({ host, answer: (ok) => { setPermission("photos", ok ? "granted" : "denied"); setAsking(null); resolve(ok); } });
  });

  const create = async () => {
    const id = newId();
    const t = a.trim();
    const base: Block = { id, kind, title: t, tags, createdAt: nowMs() };
    let block: Block = base;
    let standIn = false;
    if (kind === "note") block = { ...base, body: b.trim() };
    if (kind === "link") {
      const site = link ? hostOf(link) : "";
      standIn = !title.trim() && !!link;
      block = { ...base, title: title.trim() || site || "Link", source: site || "link", url: link ?? undefined };
    }
    if (kind === "video" && clip) {
      // From the phone: it lands at once with its still and length, and goes up from there.
      const att = await toAttachment(clip.file, MAX_VIDEO_BYTES);
      block = {
        ...base,
        title: t || clip.file.name.replace(/\.[^.]+$/, "") || "Video",
        source: "From your phone",
        image: clip.still,
        duration: clip.duration,
        size: clip.file.size,
        attachment: att ?? undefined,
        unsent: att && !ctx.store.startsWith("draft:") ? "waiting" : undefined,
      };
    } else if (kind === "video") {
      standIn = !title.trim();
      block = {
        ...base,
        title: title.trim() || (video ? videoProvider(video) : link ? hostOf(link) : "Video"),
        source: channel.trim() || undefined,
        url: video ? watchUrl(video) : link ?? undefined,
        image: still,
        duration: meta?.duration,
      };
    }
    if (kind === "book") block = book && !byHand ? { ...base, ...bookFields(book), shelf } : { ...base, source: b.trim(), shelf };
    if (kind === "quote") block = { ...base, body: b.trim() };
    if (kind === "flashcard") block = { ...base, back: b.trim() || "…", due: true };
    if (kind === "todo") {
      // A step still being typed counts: Add shouldn't lose it.
      const typed = stepRef.current?.value.trim();
      const all = typed ? [...steps, { id: newId("s"), text: typed, done: false }] : steps;
      block = all.length ? { ...base, title: t || "Checklist", checklist: all, done: false } : { ...base, done: false };
    }
    if (kind === "reminder") block = { ...base, at: remindAt, done: false };
    if (kind === "progress") {
      const total = Math.max(1, Number(c) || 1);
      block = { ...base, value: Math.min(total, Math.max(0, Number(b) || 0)), total, unit: unit.trim() || undefined };
    }
    if (kind === "habit") block = { ...base, days: [] };
    if (kind === "amount") {
      block = { ...base, source: b.trim(), amount: Number(c.replace(",", ".")) || 0, currency, paid: flag, at };
      rememberCurrency(currency);
    }
    if (kind === "date") block = { ...base, at };
    if (kind === "palette") {
      const colors = swatches.map((s) => s.hex);
      block = { ...base, title: t || paletteName(colors), colors };
    }
    // A photo or file lands at once from the phone's copy and goes up from there (see sendItem).
    // An editor's copy isn't sent: it goes up with the rest when it's saved.
    const sends = !ctx.store.startsWith("draft:");
    if (kind === "image") {
      if (photo) {
        const att = await toAttachment(photo);
        block = { ...base, title: "", attachment: att ?? undefined, source: "Uploaded by you", unsent: att && sends ? "waiting" : undefined };
      } else {
        block = { ...base, title: "", image: `https://images.unsplash.com/${image}?w=700&q=70&fm=jpg`, source: "Saved by you" };
      }
    }
    if (kind === "file" && upload) {
      const att = await toAttachment(upload);
      block = { ...base, title: t || upload.name, size: upload.size, attachment: att ?? undefined, unsent: att && sends ? "waiting" : undefined };
    }
    land(id);
    ctx.update((m) => place({ ...m, blocks: { ...m.blocks, [id]: block } }, id, { collectionId }));
    if (block.unsent) sendItem(ctx.store, id);
    // Added before the link answered: its title and still follow when they come.
    if (block.url && (kind === "link" || kind === "video") && (standIn || !meta)) enrich(ctx.store, id, block, standIn);
    // No toast: the item landing in its collection says it was added.
    ctx.closeSheet();
  };
  const enter = (e: React.KeyboardEvent) => { if (e.key === "Enter" && ready) void create(); };

  return (
    <Sheet
      title={`${info.label} · ${where}`}
      onClose={ctx.closeSheet}
      onBack={() => ctx.openSheet(<MindAddSheet ctx={ctx} collectionId={collectionId} />)}
      action={{ label: "Add", disabled: !ready, onClick: () => { void create(); } }}
    >

      {kind === "video" && (
        <Segmented value={videoFrom} options={[{ id: "link", label: "A link" }, { id: "phone", label: "From your phone" }]} onChange={setVideoFrom} />
      )}
      {kind === "video" && videoFrom === "phone" && (
        <>
          <VideoPicker clip={clip} onClip={setClip} before={askPhotos} />
          {clip && (
            <input
              className={`${styles.plainInput} ${styles.mindTitleInput}`}
              placeholder={clip.file.name.replace(/\.[^.]+$/, "") || "Title"}
              value={a}
              onChange={(e) => setA(e.target.value)}
              onKeyDown={enter}
              aria-label="Title"
            />
          )}
        </>
      )}
      {(kind === "link" || (kind === "video" && videoFrom === "link")) && (
        <>
          <PasteField
            value={url}
            onChange={setUrl}
            pick={(text) => findUrl(text) ?? text}
            icon={kind === "video" ? <IconVideo size={18} /> : <IconLink size={18} />}
            label={kind === "video" ? "Video link" : "Link"}
            placeholder={kind === "video" ? "Paste a YouTube or Vimeo link" : "Paste a link, e.g. dw.com"}
            autoFocus
            onEnter={() => { if (ready) void create(); }}
          />
          {kind === "link" && looking && <RowSkeleton rows={1} />}
          {kind === "video" && link && (looking && !still ? <VideoSkeleton /> : <VideoPreview image={still} duration={meta?.duration} site={video ? videoProvider(video) : meta?.site} />)}
          {unread && <RetryLine onRetry={reread}>Couldn’t read the link. Check your connection, or type the title yourself.</RetryLine>}
          {(kind === "link" || link) && (
            <input
              className={`${styles.plainInput} ${styles.mindTitleInput}`}
              placeholder={looking ? "Reading the title…" : "Title"}
              value={title}
              onChange={(e) => { setTypedA(true); setA(e.target.value); }}
              onKeyDown={enter}
              aria-label="Title"
            />
          )}
          {kind === "video" && link && (
            <input
              className={styles.plainInput}
              placeholder={looking ? "Finding the channel…" : "Channel (optional)"}
              value={channel}
              onChange={(e) => { setTypedB(true); setB(e.target.value); }}
              onKeyDown={enter}
              aria-label="Channel"
            />
          )}
          {kind === "video" && !link && <p className={styles.sheetNote}>The title and channel fill in from the link. Videos play right in Mind.</p>}
        </>
      )}

      {kind === "book" && (byHand ? (
        <>
          <input className={`${styles.plainInput} ${styles.mindTitleInput}`} data-autofocus placeholder="Book title" value={a} onChange={(e) => setA(e.target.value)} onKeyDown={enter} aria-label="Book title" />
          <input className={styles.plainInput} placeholder="Author" value={b} onChange={(e) => setB(e.target.value)} onKeyDown={enter} aria-label="Author" />
          <Segmented value={shelf} options={SHELVES} onChange={setShelf} />
          <button type="button" className={fieldStyles.manual} onClick={() => setByHand(false)}>Search books instead</button>
        </>
      ) : (
        <BookSearch picked={book} onPick={setBook} onManual={() => setByHand(true)} autoFocus>
          <Segmented value={shelf} options={SHELVES} onChange={setShelf} />
        </BookSearch>
      ))}

      {kind === "image" && (
        <>
          {/* No title: a picture speaks for itself. Tags find it again. */}
          <PhotoPicker file={photo} onFile={setUpload} before={askPhotos} />
          {!photo && (
            <>
              <p className={styles.sheetLabel}>Or use a sample</p>
              <div className={styles.mindPickImages}>
                {SAMPLE_IMAGES.map((src) => (
                  <button key={src} className={image === src ? styles.mindPickOn : undefined} onClick={() => setImage(src)} aria-label="Use this sample" aria-pressed={image === src}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`https://images.unsplash.com/${src}?w=200&q=60&fm=jpg`} alt="" />
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {kind === "file" && (
        <>
          <FilePicker file={upload} onFile={setUpload} />
          <input className={`${styles.plainInput} ${styles.mindTitleInput}`} placeholder="Name (optional)" value={a} onChange={(e) => setA(e.target.value)} onKeyDown={enter} aria-label="Name" />
        </>
      )}

      {kind === "palette" && (
        <>
          <PaletteEditor value={swatches} onChange={setSwatches} />
          <input className={`${styles.plainInput} ${styles.mindTitleInput}`} placeholder={paletteName(swatches.map((s) => s.hex))} value={a} onChange={(e) => setA(e.target.value)} onKeyDown={enter} aria-label="Palette name (optional)" />
        </>
      )}

      {kind === "todo" && (
        <>
          <input
            className={`${styles.plainInput} ${styles.mindTitleInput}`}
            data-autofocus
            placeholder="What needs doing? e.g. Before the trip"
            value={a}
            onChange={(e) => setA(e.target.value)}
            // Enter goes on to the first step, not straight to Add.
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); stepRef.current?.focus(); } }}
            aria-label="What needs doing"
          />
          <p className={styles.sheetLabel}>Checklist</p>
          <ChecklistEditor steps={steps} onChange={setSteps} addRef={stepRef} placeholder={steps.length ? "Add another step" : "Add a step, press Enter for the next"} />
        </>
      )}

      {kind === "reminder" && (
        <>
          <input className={`${styles.plainInput} ${styles.mindTitleInput}`} data-autofocus placeholder="Remind me to… e.g. Call the landlord" value={a} onChange={(e) => setA(e.target.value)} onKeyDown={enter} aria-label="Remind me to" />
          <p className={styles.sheetLabel}>When</p>
          <WhenField value={remindAt} onChange={setRemindAt} />
        </>
      )}

      {kind === "progress" && (
        <>
          <input className={`${styles.plainInput} ${styles.mindTitleInput}`} data-autofocus placeholder="What's the goal? e.g. Read Dune" value={a} onChange={(e) => setA(e.target.value)} onKeyDown={enter} aria-label="What's the goal" />
          <p className={styles.sheetLabel}>Counted in</p>
          <div className={styles.chipGrid}>
            {UNITS.map((u) => (
              <button key={u} type="button" className={`${styles.choice} ${unit === u ? styles.choiceOn : ""}`} aria-pressed={unit === u} onClick={() => setUnit(u)}>{u}</button>
            ))}
            <input className={styles.mindTagInput} placeholder="other" value={UNITS.includes(unit) ? "" : unit} size={Math.max(6, (UNITS.includes(unit) ? 0 : unit.length) + 1)} onChange={(e) => setUnit(e.target.value)} aria-label="Something else" />
          </div>
          <div className={styles.mindNumbers}>
            <label className={styles.mindNumber}>
              <span>Done so far</span>
              <input inputMode="numeric" placeholder="0" value={b} onChange={(e) => setB(e.target.value.replace(/[^\d.]/g, ""))} onKeyDown={enter} />
            </label>
            <label className={styles.mindNumber}>
              <span>Goal</span>
              <input inputMode="numeric" placeholder="e.g. 300" value={c} onChange={(e) => setC(e.target.value.replace(/[^\d.]/g, ""))} onKeyDown={enter} />
            </label>
          </div>
          {/* What it'll look like, as you fill it in. */}
          {Number(c) > 0 && (
            <div className={styles.mindDetail}>
              <BlockView block={{ id: "preview", kind: "progress", title: a.trim() || "Your goal", value: Math.min(Number(c), Number(b) || 0), total: Number(c), unit, tags: [], createdAt: 0 }} shape="row" />
            </div>
          )}
        </>
      )}

      {simple && (
        <>
          <input className={`${styles.plainInput} ${styles.mindTitleInput}`} data-autofocus placeholder={simple[0]} value={a} onChange={(e) => setA(e.target.value)} onKeyDown={enter} aria-label={simple[0]} />
          {simple[1] && (kind === "note"
            ? <textarea className={`${styles.plainInput} ${styles.mindNote}`} placeholder={simple[1]} value={b} onChange={(e) => setB(e.target.value)} rows={3} aria-label={simple[1]} />
            : <input className={styles.plainInput} placeholder={simple[1]} value={b} onChange={(e) => setB(e.target.value)} inputMode={kind === "progress" ? "numeric" : undefined} aria-label={simple[1]} />)}
          {simple[2] && <input className={styles.plainInput} placeholder={simple[2]} value={c} onChange={(e) => setC(e.target.value)} inputMode={kind === "progress" || kind === "amount" ? "decimal" : undefined} aria-label={simple[2]} />}
          {kind === "date" && <DateField label="Date" value={at} onChange={setAt} />}
          {kind === "amount" && <AmountField value={c} currency={currency} onChange={setC} onCurrency={setCurrency} onEnter={() => { if (ready) void create(); }} />}
          {kind === "amount" && <DateField label="Due" value={at} onChange={setAt} />}
          {kind === "amount" && <div className={styles.mindField}><span>Already paid</span><Toggle on={flag} onChange={setFlag} label="Already paid" /></div>}
        </>
      )}

      <p className={styles.sheetLabel}>Tags</p>
      <TagField value={tags} suggestions={tagsOf(Object.values(ctx.mind.blocks))} onChange={setTags} />

      {asking && createPortal(<PermissionAlert kind="photos" onResolve={asking.answer} />, asking.host)}
    </Sheet>
  );
}

/* ===========================================================================
   Item and move sheets
   =========================================================================== */

function BlockSheet({ ctx, id }: { ctx: Ctx; id: string }) {
  const { mind, update } = useMind(ctx.store);
  const b = mind?.blocks[id];
  if (!mind || !b) return null;
  const at = locate(mind, id);
  const set = (patch: Partial<Block>) => update((m) => patchBlock(m, id, patch));

  // Opening the source is a quiet header action, not a big button.
  const openChat = ctx.openChat;
  const action = b.ref
    ? (openChat ? { label: "Open chat", onClick: () => openChat(b.ref!.chatId) } : undefined)
    : b.url ? { label: "Open", href: b.url, onClick: () => {} } : undefined;

  return (
    <Sheet title={KIND_LABEL[b.kind]} onClose={ctx.closeSheet} action={action}>
      {(close) => (
        <>
          <BlockEditor b={b} set={set} onToggle={() => toggleItem(update, b)} />

          <p className={styles.sheetLabel}>Your note</p>
          <textarea className={`${styles.plainInput} ${styles.mindNote}`} aria-label="Your note" placeholder="Why did you save this?" value={b.note ?? ""} onChange={(e) => set({ note: e.target.value })} rows={2} />

          <p className={styles.sheetLabel}>Tags</p>
          <TagField value={b.tags} suggestions={tagsOf(Object.values(mind.blocks))} onChange={(tags) => set({ tags })} />

          <div className={styles.mindSectionBar}>
            <p className={styles.sheetLabel}>Lives in</p>
            <span className={styles.mindBarEnd}>
              {canShare(ctx) && at && !at.unsorted && b.kind !== "chat" && !b.unsent && (
                <button className={styles.mindPill} onClick={() => close(() => openShare(ctx, { owner: ctx.me, collectionId: at.collection.id, blockId: id }))}>
                  <IconShare size={14} /> Share
                </button>
              )}
              <button className={styles.mindPill} onClick={() => close(() => ctx.openSheet(<MoveSheet me={ctx.store} id={id} onClose={ctx.closeSheet} onMoved={ctx.flash} />))}>
                <IconFolder size={14} /> {at?.unsorted ? "Sort" : "Move"}
              </button>
            </span>
          </div>
          {at ? (
            <nav className={styles.mindCrumbs} aria-label="Location">
              <ol>
                <li>
                  <button onClick={() => close(() => ctx.openFolder(at.collection.id))}><Emoji char={at.collection.emoji} /> {at.collection.name}</button>
                </li>
              </ol>
            </nav>
          ) : <p className={styles.mindHint}>Not in a collection.</p>}

          {canShare(ctx) && (b.public || !cantPublish(mind, b)) && (
            <button className={pub.explore} onClick={() => close(() => (b.public ? editPublic(ctx, id) : makePublic(ctx, id)))}>
              <span className={pub.exploreIcon}><IconGlobe size={18} /></span>
              <span className={pub.rowText}>
                <b>{b.public ? "Public on Explore" : "Make public"}</b>
                <small>{b.public ? b.public.description || "Change what it says, or take it down" : "Anyone on nod can find it and save a copy"}</small>
              </span>
              <span className={pub.go}><IconChevron size={16} /></span>
            </button>
          )}

          <button className={styles.mindDanger} onClick={() => close(() => removeItem(update, ctx.flash, id))}>Delete from Mind</button>
        </>
      )}
    </Sheet>
  );
}

/**
 * Tags as you type them: a field where each word becomes a tag the moment you
 * press Enter (or space, or a comma), and the field stays open for the next.
 * Backspace on an empty field takes the last one back. Tags used elsewhere in
 * Mind sit under it, narrowed to what's being typed, to add with a tap. Tags
 * aren't places: the same word ties things together across every collection.
 */
function TagField({ value, suggestions, onChange }: { value: string[]; suggestions: string[]; onChange: (tags: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  /** Adds every word in `text` as a tag. */
  const commit = (text: string) => {
    const words = text.split(/[\s,]+/).map(tagOf).filter(Boolean);
    if (words.length) onChange([...new Set([...value, ...words])]);
  };
  const typing = tagOf(draft);
  const offered = suggestions.filter((t) => !value.includes(t) && (!typing || t.startsWith(typing))).slice(0, 10);
  return (
    <div className={styles.mindTags}>
      {/* The whole box is the field: a tap anywhere in it puts the cursor at the end. */}
      <div className={styles.mindTagBox} onClick={() => inputRef.current?.focus()}>
        {value.map((t) => (
          <span key={t} className={styles.mindTagChip}>
            #{t}
            <button type="button" onClick={(e) => { e.stopPropagation(); onChange(value.filter((x) => x !== t)); }} aria-label={`Remove the tag ${t}`}><IconClose size={11} /></button>
          </span>
        ))}
        <input
          ref={inputRef}
          value={draft}
          placeholder={value.length ? "Add another" : "Type a tag, press Enter"}
          onChange={(e) => {
            const v = e.target.value;
            // A space or a comma ends the word: it becomes a tag and the rest keeps going.
            if (/[\s,]/.test(v)) {
              const parts = v.split(/[\s,]+/);
              commit(parts.slice(0, -1).join(" "));
              setDraft(parts[parts.length - 1]);
            } else setDraft(v);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit(draft);
              setDraft("");
            } else if (e.key === "Backspace" && !draft && value.length) {
              onChange(value.slice(0, -1));
            } else if (e.key === "Escape" && draft) {
              // Clear the word only, not the sheet: the sheet listens for Escape on window.
              e.preventDefault();
              e.stopPropagation();
              e.nativeEvent.stopImmediatePropagation();
              setDraft("");
            }
          }}
          onBlur={() => { commit(draft); setDraft(""); }}
          enterKeyHint="done"
          autoCapitalize="none"
          autoCorrect="off"
          aria-label="Add a tag"
        />
      </div>
      {offered.length > 0 && (
        <div className={styles.mindTagSuggest} aria-label="Your tags">
          {offered.map((t) => (
            // Down on the pointer, before the field's blur, so tapping one doesn't also add a half-typed word.
            <button key={t} type="button" className={styles.choice} onPointerDown={(e) => e.preventDefault()} onClick={() => { onChange([...new Set([...value, t])]); setDraft(""); }}>
              <IconPlus size={12} /> {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** An amount's figure and currency, changed in its sheet. The figure is saved once it reads as a number. */
function AmountEditor({ b, set }: { b: Block; set: (patch: Partial<Block>) => void }) {
  const [text, setText] = useState(String(b.amount ?? ""));
  return (
    <AmountField
      value={text}
      currency={b.currency ?? DEFAULT_CURRENCY}
      onChange={(v) => {
        setText(v);
        const n = Number(v.replace(",", "."));
        if (v.trim() && Number.isFinite(n)) set({ amount: n });
      }}
      onCurrency={(code) => { set({ currency: code }); rememberCurrency(code); }}
    />
  );
}

/** What each kind says, as fields you can change after adding it (saved as you type). Saves from a chat stay as they were. */
type DetailField = { key: "title" | "body" | "url" | "source" | "back" | "year"; label: string; long?: boolean; placeholder?: string };
const DETAILS: Partial<Record<BlockKind, DetailField[]>> = {
  note: [{ key: "title", label: "Title" }, { key: "body", label: "Text", long: true, placeholder: "Write it down" }],
  link: [{ key: "title", label: "Title" }, { key: "url", label: "Address", placeholder: "https://" }],
  video: [{ key: "title", label: "Title" }, { key: "url", label: "Address", placeholder: "https://" }, { key: "source", label: "Channel" }],
  quote: [{ key: "title", label: "Words", long: true }, { key: "body", label: "Who said it" }],
  flashcard: [{ key: "title", label: "Front" }, { key: "back", label: "Back" }],
  book: [{ key: "title", label: "Title" }, { key: "source", label: "Author" }, { key: "year", label: "Year", placeholder: "2024" }, { key: "body", label: "About", long: true }],
  amount: [{ key: "title", label: "What for" }, { key: "source", label: "From", placeholder: "Who it's from" }],
  todo: [{ key: "title", label: "To-do" }],
  reminder: [{ key: "title", label: "Reminder" }],
  date: [{ key: "title", label: "What's on" }],
  progress: [{ key: "title", label: "Title" }],
  habit: [{ key: "title", label: "Habit" }],
  image: [{ key: "title", label: "Caption" }],
  file: [{ key: "title", label: "Name" }],
};

function DetailFields({ b, set }: { b: Block; set: (patch: Partial<Block>) => void }) {
  // A checklist and a palette already name themselves at the top of the sheet.
  const fields = (DETAILS[b.kind] ?? [])
    .filter((f) => !(f.key === "title" && b.kind === "todo" && b.checklist?.length))
    // A video from the phone has no address or channel: only its title.
    .filter((f) => !(b.kind === "video" && b.attachment && f.key !== "title"));
  if (!fields.length) return null;
  const value = (f: DetailField) => (f.key === "year" ? (b.year ? String(b.year) : "") : (b[f.key] ?? ""));
  const change = (f: DetailField, v: string) => {
    if (f.key === "year") { const y = Number(v.replace(/\D/g, "")); set({ year: y || undefined }); return; }
    set({ [f.key]: f.key === "title" ? v : v || undefined } as Partial<Block>);
  };
  return (
    <>
      <p className={styles.sheetLabel}>Details</p>
      <div className={styles.itemFields}>
        {fields.map((f) => (
          <label key={f.key} className={styles.itemField}>
            <span>{f.label}</span>
            {f.long
              ? <textarea rows={f.key === "body" && b.kind === "note" ? 4 : 2} value={value(f)} placeholder={f.placeholder} onChange={(e) => change(f, e.target.value)} />
              : <input value={value(f)} placeholder={f.placeholder} inputMode={f.key === "year" ? "numeric" : f.key === "url" ? "url" : undefined} onChange={(e) => change(f, e.target.value)} />}
          </label>
        ))}
      </div>
    </>
  );
}

/**
 * An item in detail, with what can be changed right there: the palette
 * maker, a date, a shelf, a status, the stepper. The item sheet shows it, and
 * so does a shared item opened by someone allowed to edit it.
 */
export function BlockEditor({ b, set, onToggle }: { b: Block; set: (patch: Partial<Block>) => void; onToggle: (stepId?: string) => void }) {
  const steps = (checklist: Step[]) => set({ checklist: checklist.length ? checklist : undefined, done: checklist.length ? checklist.every((s) => s.done) : b.done });
  return (
    <>
      {b.kind === "todo" && b.checklist?.length ? (
        // A checklist opens as a list you can work through and change: tick, edit, add, take out.
        <>
          <input className={`${styles.plainInput} ${styles.mindTitleInput}`} value={b.title} onChange={(e) => set({ title: e.target.value })} placeholder="Checklist" aria-label="Checklist name" />
          <div className={styles.mindStepsHead}>
            <span className={styles.mbBar}><i style={{ width: `${(b.checklist.filter((s) => s.done).length / b.checklist.length) * 100}%` }} /></span>
            <em>{b.checklist.filter((s) => s.done).length} of {b.checklist.length} done</em>
          </div>
          <ChecklistEditor steps={b.checklist} onChange={steps} placeholder="Add a step" />
        </>
      ) : b.kind === "palette" ? (
        // A palette opens in the palette maker: lock, generate, add, undo, all saved as you go.
        <>
          <input className={`${styles.plainInput} ${styles.mindTitleInput}`} value={b.title} onChange={(e) => set({ title: e.target.value })} placeholder={paletteName(b.colors ?? [])} aria-label="Palette name" />
          <PaletteSaver key={b.id} colors={b.colors ?? []} onColors={(colors) => set({ colors })} />
        </>
      ) : (
        // Tapping a video means watching it: it plays straight away.
        <div className={styles.mindDetail}><BlockView block={b} shape="detail" onToggle={onToggle} autoPlay /></div>
      )}
      {b.kind === "date" && <DateField label="Date" value={b.at ?? nowMs()} onChange={(at) => set({ at })} />}
      {b.kind === "amount" && <AmountEditor b={b} set={set} />}
      {b.kind === "amount" && <DateField label="Due" value={b.at ?? nowMs()} onChange={(at) => set({ at })} />}
      {b.kind === "book" && <Segmented value={b.shelf ?? "want"} options={SHELVES} onChange={(v) => set({ shelf: v })} />}
      {b.kind === "todo" && b.status && <Segmented value={b.status} options={COLUMNS} onChange={(v) => set({ status: v, done: v === "done" })} />}
      {/* A single to-do grows into a checklist the moment it gets a step. */}
      {b.kind === "todo" && !b.checklist?.length && !b.status && (
        <>
          <p className={styles.sheetLabel}>Steps</p>
          <ChecklistEditor steps={[]} onChange={steps} placeholder="Break it into steps" />
        </>
      )}
      {b.kind === "reminder" && <WhenField value={b.at ?? nowMs()} onChange={(at) => set({ at, done: false })} />}
      {b.kind === "flashcard" && <Segmented value={b.due ? "due" : "known"} options={[{ id: "due", label: "Still learning" }, { id: "known", label: "I know it" }]} onChange={(v) => set({ due: v === "due" })} />}
      {b.kind === "amount" && <Segmented value={b.paid ? "paid" : "unpaid"} options={[{ id: "unpaid", label: "Unpaid" }, { id: "paid", label: "Paid" }]} onChange={(v) => set({ paid: v === "paid" })} />}
      {b.kind === "progress" && (
        <>
          <div className={styles.mindStepper}>
            <button onClick={() => set({ value: Math.max(0, (b.value ?? 0) - 1) })} aria-label="One less">−</button>
            <span><b>{b.value ?? 0}</b> / {b.total}{b.unit ? ` ${b.unit}` : ""}</span>
            <button onClick={() => set({ value: Math.min(b.total ?? 1, (b.value ?? 0) + 1) })} aria-label="One more">+</button>
          </div>
          <div className={styles.mindNumbers}>
            <label className={styles.mindNumber}>
              <span>Done so far</span>
              <input inputMode="numeric" value={b.value ?? 0} onChange={(e) => set({ value: Math.min(b.total ?? 1, Math.max(0, Number(e.target.value.replace(/[^\d.]/g, "")) || 0)) })} />
            </label>
            <label className={styles.mindNumber}>
              <span>Goal</span>
              <input inputMode="numeric" value={b.total ?? 1} onChange={(e) => { const total = Math.max(1, Number(e.target.value.replace(/[^\d.]/g, "")) || 1); set({ total, value: Math.min(total, b.value ?? 0) }); }} />
            </label>
            <label className={styles.mindNumber}>
              <span>Counted in</span>
              <input value={b.unit ?? ""} placeholder="pages" onChange={(e) => set({ unit: e.target.value || undefined })} />
            </label>
          </div>
        </>
      )}
      {b.kind !== "chat" && b.kind !== "palette" && <DetailFields b={b} set={set} />}
    </>
  );
}

/** The palette maker on a saved palette: its colours are written back as they change. */
function PaletteSaver({ colors, onColors }: { colors: string[]; onColors: (colors: string[]) => void }) {
  const [swatches, setSwatches] = useState(() => swatchesOf(colors));
  return <PaletteEditor value={swatches} onChange={(next) => { setSwatches(next); onColors(next.map((s) => s.hex)); }} />;
}

/** A collection colour by name, so a screen reader says "denim" and not its code. */
const toneName = (c: string) => Object.entries(TONES).find(([, v]) => v === c)?.[0] ?? c;

function WhereRow({ emoji, title, count, on, onPick }: { emoji: string; title: string; count: number; on: boolean; onPick: () => void }) {
  return (
    <button aria-pressed={on} className={styles.actionRow} onClick={onPick}>
      <span className={styles.mindEmoji}><Emoji char={emoji} /></span>
      <span className={styles.contactText}><b>{title}</b><small>{count} {count === 1 ? "item" : "items"}</small></span>
      <span className={`${styles.pickCircle} ${on ? styles.pickOn : ""}`}>{on && <IconCheck size={12} />}</span>
    </button>
  );
}

/** A collection made on the spot while picking a place: the name's first emoji is its icon, else a folder. */
function quickCollection(name: string, count: number) {
  const icon = firstEmoji(name);
  const tones = Object.values(TONES);
  return makeCollection(icon ? name.replace(icon, "").trim() || name : name, icon ?? "📁", tones[count % tones.length]);
}

/** "New collection" at the end of a list of places: tap it, name it, Enter makes it and puts the thing there. */
function NewPlace({ chip, onCreate }: { chip?: boolean; onCreate: (name: string) => void }) {
  const [name, setName] = useState<string | null>(null);
  // Escape drops the name: the blur that follows mustn't make the collection anyway.
  const discard = useRef(false);
  const make = () => {
    const n = (name ?? "").trim();
    if (!discard.current && n) onCreate(n);
    setName(null);
  };
  if (name === null) {
    return chip ? (
      <button className={`${styles.choice} ${styles.mindAddTag}`} onClick={() => { discard.current = false; setName(""); }}><IconPlus size={14} /> New</button>
    ) : (
      <button className={styles.actionRow} onClick={() => { discard.current = false; setName(""); }}>
        <span className={styles.mindEmoji}><IconPlus size={16} /></span>
        <span className={styles.contactText}><b>New collection</b><small>Make one and move it there</small></span>
      </button>
    );
  }
  const field = (
    <input
      className={chip ? styles.mindTagInput : `${styles.plainInput} ${styles.mindNewPlace}`}
      ref={(el) => el?.focus({ preventScroll: true })}
      placeholder={chip ? "Name it" : "Name it, e.g. Trip to Lisbon"}
      value={name}
      size={chip ? Math.max(8, name.length + 1) : undefined}
      onChange={(e) => setName(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") make();
        if (e.key === "Escape") {
          // Cancel the name only, not the sheet: the sheet listens for Escape on window.
          e.preventDefault();
          e.stopPropagation();
          e.nativeEvent.stopImmediatePropagation();
          discard.current = true;
          setName(null);
        }
      }}
      onBlur={make}
      enterKeyHint="done"
      aria-label="New collection's name"
    />
  );
  return chip ? field : <div className={styles.actionRow}><span className={styles.mindEmoji}><Emoji char={firstEmoji(name) ?? "📁"} /></span>{field}</div>;
}

/** How long a sorted card takes to fly into the collection it went to. */
const FLY_MS = 440;
/** How long a skipped card takes to slide aside. */
const SKIP_MS = 320;
const SKIP = "skip";

/** Words too common to say where something belongs. */
const STOP = new Set(["about", "with", "from", "into", "this", "that", "your", "what", "when", "find", "have", "will", "there", "their"]);
const wordsOf = (text: string) => new Set((text.toLowerCase().match(/[a-zà-ÿß]{4,}/g) ?? []).filter((w) => !STOP.has(w)));
const textOf = (b: Block) => [b.title, b.body, b.source, b.back, b.note, ...(b.tags ?? [])].filter(Boolean).join(" ");

/**
 * Every collection, the likeliest place for `b` first, and the best guess
 * when there's a real reason for one, with that reason: saves from its chat
 * go there, it shares a tag, its title names the collection, words in it come
 * up there, or it's about the same thing. Places picked this time round
 * (`used`) and things of the same kind only break ties: they're no reason.
 */
function rankPlaces(mind: Mind, b: Block, places: Collection[], used: Record<string, number>) {
  const text = textOf(b);
  const mine = [...wordsOf(text)];
  const topics = topicsIn(text);
  const scored = places.map((c) => {
    const items = collectionItems(mind, c);
    const body = items.map(textOf).join(" ");
    const theirs = wordsOf(body);
    const name = wordsOf(c.name);
    const tags = (b.tags ?? []).filter((t) => items.some((x) => x.tags?.includes(t)));
    const hits = mine.filter((w) => theirs.has(w));
    const about = topics.filter((t) => topicsIn(`${c.name} ${body}`).includes(t));
    const reasons: [number, string][] = [
      [b.ref && c.chatIds.includes(b.ref.chatId) ? 100 : 0, "Saves from this chat go here"],
      [tags.length * 8, `Tagged ${tags[0]} there too`],
      [mine.some((w) => name.has(w)) ? 12 : 0, `Its title says ${c.name}`],
      [Math.min(hits.length, 4) * 3, `“${hits[0]}” comes up there too`],
      [about.length * 5, `Also about ${about[0] ? TOPIC_LABEL[about[0]] : ""}`],
    ];
    const score = reasons.reduce((n, [x]) => n + x, 0);
    const why = [...reasons].sort((p, q) => q[0] - p[0])[0][1];
    const tie = (used[c.id] ?? 0) * 2 + Math.min(1, items.filter((x) => x.kind === b.kind).length / 10);
    return { c, score, why, rank: score + tie };
  }).sort((p, q) => q.rank - p.rank);
  const top = scored[0];
  return { ranked: scored.map((x) => x.c), guess: top && top.score >= 5 ? { c: top.c, why: top.why } : null };
}

/** One card sorted, so it can be undone: where it went (null for Later), and what changed with it. */
type Sorted = {
  id: string;
  to: string | null;
  /** A collection made for it. */
  made?: string;
  /** Which chats' saves each collection learned, before it taught them. */
  chats?: Record<string, string[]>;
  /** The last card's move waits for the sheet to close: undoing it just drops that. */
  deferred?: boolean;
};

/**
 * Sorting Unassigned: one item in the middle, and every collection in a row
 * under it that scrolls sideways (likeliest first, with momentum). Tap one and
 * the item flies into it; the next comes up off the pile. A search on its own
 * line above the row finds a collection among many, or makes a new one. Undo
 * puts the last one back. No swiping: you always choose where it goes (closing
 * the sheet leaves the rest in Unassigned). When the last item has a place a
 * check pops, the sheet closes and Unassigned goes away behind it. Saves from
 * a chat teach Mind where that chat's saves go next time.
 */
function SortSheet({ ctx, onDone }: { ctx: Ctx; onDone?: () => void }) {
  const { mind, update } = useMind(ctx.store);
  /** What was waiting when the sheet opened, in order. */
  const [queue] = useState<string[]>(() => {
    const u = ctx.mind.collections.find(isUnassigned);
    return u ? collectionItems(ctx.mind, u).map((b) => b.id) : [];
  });
  const [at, setAt] = useState(0);
  const [history, setHistory] = useState<Sorted[]>([]);
  /** Places picked this time round: they move up the row. */
  const [used, setUsed] = useState<Record<string, number>>({});
  const [query, setQuery] = useState("");
  /** The card flying into the collection it went to. */
  const [fly, setFly] = useState<{ x: number; y: number; to: string } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  /** The last move waits for the sheet to close, so Unassigned is seen going away. */
  const last = useRef<(() => void) | null>(null);

  const rest = mind ? queue.slice(at).filter((id) => mind.blocks[id]) : [];
  const b = mind && rest.length ? mind.blocks[rest[0]] : null;
  const places = mind ? mind.collections.filter((c) => !isUnassigned(c)) : [];
  const ranked = mind && b ? rankPlaces(mind, b, places, used).ranked : places;
  const sorted = history.filter((h) => h.to).length;
  const later = history.length - sorted;
  const total = history.length + rest.length;
  const finished = !!mind && !b && queue.length > 0;
  const q = query.trim().toLowerCase();
  const row = q ? ranked.filter((c) => c.name.toLowerCase().includes(q)) : ranked;
  const offerNew = !!q && !places.some((c) => c.name.toLowerCase() === q);

  /** Sorts the card into `col`: it flies into the collection's chip in the row. */
  const go = (col: Collection, { el, made }: { el?: Element | null; made?: boolean } = {}) => {
    if (!b || !mind || fly) return;
    const card = cardRef.current?.getBoundingClientRect();
    const target = el?.getBoundingClientRect();
    const x = card && target ? target.left + target.width / 2 - (card.left + card.width / 2) : 0;
    const y = card && target ? target.top + target.height / 2 - (card.top + card.height / 2) : 0;
    setFly({ x, y, to: col.id });
    const { id, ref } = b;
    const isLast = rest.length === 1;
    const entry: Sorted = { id, to: col.id, made: made ? col.id : undefined, deferred: isLast };
    if (ref) entry.chats = Object.fromEntries(mind.collections.filter((c) => c.id === col.id || c.chatIds.includes(ref.chatId)).map((c) => [c.id, c.chatIds]));
    const move = () => {
      land(id);
      update((m) => {
        let out = made && !m.collections.some((c) => c.id === col.id) ? { ...m, collections: [...m.collections, col] } : m;
        out = place(out, id, { collectionId: col.id });
        if (ref) out = learnChat(out, col.id, ref.chatId);
        return out;
      });
    };
    setUsed((u) => ({ ...u, [col.id]: (u[col.id] ?? 0) + 1 }));
    if (entry.deferred) last.current = move;
    setTimeout(() => {
      if (!entry.deferred) move();
      setFly(null);
      setQuery("");
      setHistory((h) => [...h, entry]);
      setAt(queue.indexOf(id) + 1);
    }, FLY_MS);
  };

  /** Not sure where it goes yet: it slides aside, stays in Unassigned for later, and the next one comes up. */
  const skip = () => {
    if (!b || fly) return;
    const { id } = b;
    setFly({ x: 0, y: 0, to: SKIP });
    setTimeout(() => {
      setFly(null);
      setQuery("");
      setHistory((h) => [...h, { id, to: null }]);
      setAt(queue.indexOf(id) + 1);
    }, SKIP_MS);
  };

  /** Puts the last card back on top, and back in Unassigned where it was. */
  const undo = () => {
    const e = history[history.length - 1];
    if (!e || fly) return;
    setHistory((h) => h.slice(0, -1));
    if (e.deferred) last.current = null;
    else if (e.to) {
      update((m) => {
        const after = queue.slice(queue.indexOf(e.id) + 1).find((id) => locate(m, id)?.unsorted);
        let out = place(m, e.id, { collectionId: UNASSIGNED, beforeId: after ?? null });
        const chats = e.chats;
        if (chats) out = { ...out, collections: out.collections.map((c) => (chats[c.id] ? { ...c, chatIds: chats[c.id] } : c)) };
        if (e.made) out = { ...out, collections: out.collections.filter((c) => c.id !== e.made || c.items.length) };
        return out;
      });
    }
    setAt(queue.indexOf(e.id));
  };

  // On a keyboard: ⌘Z undo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest("input, textarea")) return;
      if ((e.metaKey || e.ctrlKey) && e.key === "z") { e.preventDefault(); undo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Runs as the sheet starts closing, however it closes: the last move, and Unassigned's screen slides out first when it's about to go.
  const settle = () => {
    const move = last.current;
    last.current = null;
    if (!move) return;
    if (!later && onDone) { onDone(); setTimeout(move, 240); } else move();
  };

  if (!mind) return null;
  const allDone = finished && !later;
  const cardStyle = {
    ["--fx" as string]: `${fly?.x ?? 0}px`,
    ["--fy" as string]: `${fly?.y ?? 0}px`,
  };
  const undoBtn = (
    <button className={sortCss.undo} onClick={undo} disabled={!history.length || !!fly} title="Undo (⌘Z)">
      <IconUndo size={15} /> Undo
    </button>
  );

  return (
    <Sheet title="Sort" onClose={ctx.closeSheet} onClosing={settle}>
      {(close) => !queue.length ? <p className={styles.emptyInbox}>Nothing to sort.</p> : finished ? (
        <div className={sortCss.done}>
          <AutoClose close={close} after={allDone ? 1500 : 1900} />
          <span className={`${sortCss.doneMark} ${allDone ? "" : sortCss.doneMarkSome}`}>
            {allDone ? <IconCheck size={30} /> : <IconInbox size={26} />}
            <Poof />
          </span>
          <b>{allDone ? "All sorted" : sorted ? `${sorted} sorted` : "Nothing sorted"}</b>
          <small>
            {allDone
              ? `${sorted === 1 ? "It has" : `All ${sorted} have`} a place. Unassigned is empty.`
              : `${later} still ${later === 1 ? "waits" : "wait"} in Unassigned for later.`}
          </small>
          {undoBtn}
        </div>
      ) : b && (
        <div className={sortCss.deck}>
          <div className={sortCss.progress}>
            <span>{history.length + 1} of {total}</span>
            <i aria-hidden="true"><b style={{ width: `${(history.length / total) * 100}%` }} /></i>
            {undoBtn}
            <button className={sortCss.undo} onClick={skip} disabled={!!fly} title="Leave it in Unassigned for now">
              Skip <IconArrowRight size={14} />
            </button>
          </div>

          {/* A pile of the items themselves, like post: the next ones peek out behind the top one. */}
          <div className={sortCss.stage}>
            <span className={sortCss.kind}>{KIND_LABEL[b.kind]}</span>
            {/* Each item is one object for its whole time in the pile (kept by its id), so moving up is
                that same thing sliding forward, never a fresh copy drawn in its place. The moment one
                flies into a collection, the rest step forward together. */}
            <div className={sortCss.pile}>
              {rest.slice(0, 4).map((id, i) => {
                const item = mind.blocks[id];
                if (!item) return null;
                const leaving = !!fly && id === b.id;
                const depth = fly ? i - 1 : i;
                return (
                  <div
                    key={id}
                    ref={id === b.id ? cardRef : undefined}
                    className={`${sortCss.letter} ${leaving ? (fly.to === SKIP ? sortCss.skipPlace : sortCss.flyPlace) : ""}`}
                    data-depth={leaving ? undefined : Math.min(3, depth)}
                    style={leaving ? cardStyle : undefined}
                    aria-hidden={depth !== 0 && !leaving ? true : undefined}
                    aria-roledescription={depth === 0 ? "card" : undefined}
                  >
                    <SortFace block={item} />
                  </div>
                );
              })}
            </div>
          </div>

          <div className={sortCss.choose}>
            <p className={sortCss.chooseLabel}>Move to</p>
            {/* Search on its own line: the row under it is only collections. */}
            <label className={sortCss.find}>
              <IconSearch size={16} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" || !q) return;
                  if (row.length === 1 && !offerNew) go(row[0], { el: document.querySelector(`[data-sort-place="${row[0].id}"]`) });
                  else if (offerNew) go(quickCollection(query.trim(), places.length), { el: document.querySelector('[data-sort-place="new"]'), made: true });
                }}
                placeholder="Find a collection, or name a new one"
                aria-label="Find a collection, or name a new one"
                enterKeyHint="go"
              />
            </label>
            <DragScroll className={sortCss.row} aria-label="Collections, likeliest first">
              {row.map((c) => (
                <button
                  key={c.id}
                  data-sort-place={c.id}
                  className={`${sortCss.place} ${fly?.to === c.id ? sortCss.took : ""}`}
                  style={{ ["--tone" as string]: c.tone }}
                  onClick={(e) => go(c, { el: e.currentTarget })}
                  disabled={!!fly}
                >
                  <Emoji char={c.emoji} /> {c.name}
                </button>
              ))}
              {offerNew && (
                <button
                  data-sort-place="new"
                  className={`${sortCss.place} ${sortCss.placeNew}`}
                  onClick={(e) => go(quickCollection(query.trim(), places.length), { el: e.currentTarget, made: true })}
                  disabled={!!fly}
                >
                  <IconPlus size={14} /> Create “{query.trim()}”
                </button>
              )}
              {!row.length && !offerNew && <span className={sortCss.noMatch}>No collection called that</span>}
            </DragScroll>
          </div>
        </div>
      )}
    </Sheet>
  );
}

/** Closes the sheet on its own after a moment: the end of sorting shows its check, then goes. */
function AutoClose({ close, after }: { close: (after?: () => void) => void; after: number }) {
  useEffect(() => {
    const t = setTimeout(() => close(), after);
    return () => clearTimeout(t);
  }, [close, after]);
  return null;
}

/**
 * Where should this go? Sorts one thing out of Unassigned, moves items between
 * collections, and backs the chat's "Choose collection" after Save to Mind.
 * Picking a collection for a chat item teaches Mind where that chat's saves
 * belong, so the next one goes straight there.
 */
export function MoveSheet({ me, id, onClose, onMoved, title }: { me: string; id: string; onClose: () => void; onMoved?: (text: string) => void; title?: string }) {
  const { mind, update } = useMind(me);
  if (!mind) return null;
  const current = locate(mind, id);
  const b = mind.blocks[id];
  if (!b) return null;
  const sorting = !current || current.unsorted;
  const places = mind.collections.filter((c) => !isUnassigned(c));
  const move = (col: Collection, isNew = false) => {
    land(id);
    const done = update((m) => {
      let next = isNew ? { ...m, collections: [...m.collections, col] } : m;
      next = place(next, id, { collectionId: col.id });
      if (b.ref && current?.collection.id !== col.id) next = learnChat(next, col.id, b.ref.chatId);
      return next;
    });
    if (done) onMoved?.(`${sorting ? "Sorted into" : "Moved to"} ${col.emoji} ${col.name}`);
  };

  return (
    <Sheet title={title ?? (sorting ? "Sort into" : "Move to")} onClose={onClose}>
      {(close) => (
        <>
          <div className={styles.mindDetail}><BlockView block={b} shape={b.kind === "chat" ? "tile" : "row"} /></div>
          <div className={styles.listGroup}>
            {places.map((c) => (
              <WhereRow
                key={c.id}
                emoji={c.emoji}
                title={c.name}
                count={c.items.length}
                on={current?.collection.id === c.id}
                onPick={() => close(() => move(c))}
              />
            ))}
            <NewPlace onCreate={(name) => close(() => move(quickCollection(name, places.length), true))} />
          </div>
        </>
      )}
    </Sheet>
  );
}
