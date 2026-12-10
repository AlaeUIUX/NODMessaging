"use client";

import { useEffect, useState, type ReactNode } from "react";
import Avatar from "@/components/chat/Avatar";
import { ChatHold } from "@/components/chat/InboxHold";
import { RowPreview, SwipeRow, Ticks, type RowData, type SwipeAction } from "@/components/chat/InboxRow";
import { AddToListSheet, ListSheet, MoreSheet, type SheetAction } from "@/components/chat/InboxSheets";
import type { HoldAction } from "@/components/chat/MindHold";
import Logo from "@/components/chat/Logo";
import StatusBar from "@/components/chat/StatusBar";
import { useChatUi } from "@/components/chat/ui";
import {
  IconArchive, IconBellOff, IconHeart, IconListView, IconMarkRead, IconMarkUnread, IconMore, IconPin, IconPlus,
} from "@/components/chat/Icons";
import styles from "@/components/chat/chat.module.css";
import inbox from "@/components/chat/inbox.module.css";
import nav from "@/components/chat/nav.module.css";
import type { ChatList } from "@/lib/chat/chatFlags";
import { chatIdentity, initials, TONES } from "@/lib/chat/avatar";
import { formatPhone } from "@/lib/chat/people";
import { typingLine, useChat, userById } from "@/lib/chat/store";
import type { Chat, DeliveryStatus } from "@/lib/chat/types";
import { Phone } from "../Phone";
import { ChatScreen, Sandbox } from "../Sandbox";
import b from "./browse.module.css";

/* ---------------------------------------------------------------------------
   Rows from the seed, after mount (the seed's times are the visitor's clock)
--------------------------------------------------------------------------- */

/** Mounted on the client: the seed's times come from the visitor's clock, so nothing renders on the server. */
export function useMounted() {
  const [on, setOn] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setOn(true), []);
  return on;
}

type Tweak = Partial<Pick<RowData, "draft" | "quiet" | "marked" | "unread" | "alert" | "mentioned" | "channel">> & { typing?: string[]; pinned?: boolean };

function useRows(spec: [string, Tweak?][]): (RowData & { tweak: Tweak })[] | null {
  const { state, me, lastReadAt } = useChat();
  const mounted = useMounted();
  if (!mounted) return null;
  return spec.flatMap(([id, tweak = {}]) => {
    const chat = state.data.chats.find((x) => x.id === id);
    if (!chat) return [];
    const threads = chat.kind === "group" ? [chat.id, ...state.data.chats.filter((x) => x.groupId === chat.id).map((x) => x.id)] : [chat.id];
    const all = threads.flatMap((t) => state.data.messages[t] ?? []).sort((x, y) => x.createdAt - y.createdAt);
    const last = all[all.length - 1];
    const unread = all.filter((m) => m.authorId !== me && m.createdAt > lastReadAt(m.chatId)).length;
    const row: RowData = {
      chat, threads, last, unread, alert: unread, mentioned: false, quiet: false, draft: null, marked: false,
      channel: chat.kind === "group" && last && last.chatId !== chat.id ? state.data.chats.find((x) => x.id === last.chatId)?.name.split("#")[1] : undefined,
      sortAt: last?.createdAt ?? 0,
    };
    return [{ ...row, ...tweak, tweak }];
  });
}

function timeLabel(ts: number) {
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (new Date(now.getTime() - 86_400_000).toDateString() === d.toDateString()) return "Yesterday";
  return d.toLocaleDateString(undefined, { weekday: "long" });
}

/** The row's insides, as the inbox lays them out: avatar, name, preview, time and badge. */
function RowFace({ r, me }: { r: RowData & { tweak: Tweak }; me: string }) {
  const { chat, alert, mentioned, quiet, unread, marked } = r;
  const id = chatIdentity(chat, me, userById);
  const typing = r.tweak.typing ?? [];
  const badge = alert > 0 ? (mentioned ? "@" : String(alert)) : quiet && unread > 0 ? String(unread) : marked ? "" : null;
  const hot = alert > 0 || marked;
  return (
    <>
      {chat.kind === "group" ? (
        id.photo
          // eslint-disable-next-line @next/next/no-img-element
          ? <img className={styles.spaceAvatar} src={id.photo} alt="" />
          : <span className={styles.spaceAvatar} style={{ background: TONES[id.tone] }}><Logo size={36} /></span>
      ) : (
        <Avatar glyph={id.glyph} tone={id.tone} photo={id.photo} size={56} shape="circle" online={chat.id === "dm"} />
      )}
      <div className={styles.rowMain}>
        <div className={styles.rowText}>
          <span className={styles.rowName}>{id.label}</span>
          <span className={styles.rowPreview}>
            <RowPreview
              row={r}
              me={me}
              typing={typing.length ? <>{chat.kind === "group" ? typingLine(typing) : "typing"}<span className={styles.ellipsis}><i>.</i><i>.</i><i>.</i></span></> : null}
            />
          </span>
        </div>
        <div className={styles.rowSide}>
          <span className={`${styles.rowTime} ${hot ? styles.rowTimeUnread : ""}`}>
            {r.tweak.pinned && <IconPin size={11} />}
            {quiet && <IconBellOff size={11} />}
            {r.sortAt ? timeLabel(r.sortAt) : ""}
          </span>
          {badge !== null && (
            <span className={`${styles.rowBadge} ${inbox.badge}`} data-quiet={alert === 0 && !marked ? "" : undefined} data-dot={badge === "" ? "" : undefined}>
              {badge}
            </span>
          )}
        </div>
      </div>
    </>
  );
}

const nameOf = (chat: Chat, me: string) => chatIdentity(chat, me, userById).label;

/* ---------------------------------------------------------------------------
   Inbox row: swipe both ways, hold for the peek
--------------------------------------------------------------------------- */

const SPEC: [string, Tweak?][] = [
  ["general", { pinned: true }],
  ["dm", { alert: 2, unread: 2 }],
  ["reema", { draft: { text: "Can you send the deck before 3?", at: 0 } }],
  ["jamshad", { typing: ["jamshad"] }],
  ["salman", { quiet: true, alert: 0, unread: 3 }],
];

function InboxList({ withHold }: { withHold: boolean }) {
  const { me } = useChat();
  const ui = useChatUi();
  const rows = useRows(SPEC);
  const [open, setOpen] = useState<string | null>(null);
  const [state, setState] = useState<Record<string, { pinned?: boolean; read?: boolean }>>({});
  if (!rows) return <div className={b.loading} />;

  const lead = (r: RowData): SwipeAction[] => {
    const s = state[r.chat.id] ?? {};
    const unread = (r.alert > 0 || r.marked) && !s.read;
    return [
      unread
        ? { id: "read", label: "Read", icon: <IconMarkRead />, tone: "accent", run: () => { setState((x) => ({ ...x, [r.chat.id]: { ...s, read: true } })); ui.toast("Marked as read"); } }
        : { id: "unread", label: "Unread", icon: <IconMarkUnread />, tone: "accent", run: () => { setState((x) => ({ ...x, [r.chat.id]: { ...s, read: false } })); ui.toast("Marked as unread"); } },
      { id: "pin", label: s.pinned ? "Unpin" : "Pin", icon: <IconPin />, tone: "ink", run: () => { setState((x) => ({ ...x, [r.chat.id]: { ...s, pinned: !s.pinned } })); ui.toast(s.pinned ? "Unpinned" : "Pinned"); } },
    ];
  };
  const trail = (r: RowData): SwipeAction[] => [
    { id: "more", label: "More", icon: <IconMore />, tone: "grey", run: () => ui.openSheet(<MoreSheet title={nameOf(r.chat, me)} actions={more(r)} onClose={ui.closeSheet} />) },
    { id: "archive", label: "Archive", icon: <IconArchive />, tone: "accent", run: () => ui.toast("Chat archived", [{ label: "Undo", run: () => {} }]) },
  ];
  const more = (r: RowData): SheetAction[] => [
    { id: "mute", label: "Mute…", icon: <IconBellOff />, run: () => ui.toast(`${nameOf(r.chat, me)} muted`) },
    { id: "fav", label: "Add to Favourites", icon: <IconHeart />, run: () => ui.toast("Added to Favourites") },
    { id: "list", label: "Add to list…", icon: <IconListView />, run: () => ui.toast("Opens Add to list") },
  ];
  const hold = (r: RowData): HoldAction[] => [
    { id: "read", label: "Mark as read", icon: <IconMarkRead />, run: () => ui.toast("Marked as read") },
    { id: "pin", label: "Pin", icon: <IconPin />, run: () => ui.toast("Pinned") },
    ...more(r),
    "sep",
    { id: "archive", label: "Archive", icon: <IconArchive />, run: () => ui.toast("Chat archived") },
  ];

  return (
    <div className={styles.rows}>
      {rows.map((r, i) => {
        const s = state[r.chat.id] ?? {};
        const shown = { ...r, alert: s.read ? 0 : r.alert, marked: s.read === false && r.alert === 0, tweak: { ...r.tweak, pinned: s.pinned ?? r.tweak.pinned } };
        return (
          <div key={r.chat.id} className={styles.rowEnter} style={{ ["--i" as string]: i }}>
            <SwipeRow
              onTap={() => ui.toast(`Opens ${nameOf(r.chat, me)}`)}
              onHold={(el) => {
                setOpen(null);
                if (withHold) ui.openSheet(<ChatHold anchor={el} row={r} me={me} actions={hold(r)} onOpen={() => ui.toast(`Opens ${nameOf(r.chat, me)}`)} onClose={ui.closeSheet} />);
              }}
              leading={lead(r)}
              trailing={trail(r)}
              open={open === r.chat.id}
              onOpenChange={(o) => setOpen((x) => (o ? r.chat.id : x === r.chat.id ? null : x))}
            >
              <RowFace r={shown} me={me} />
            </SwipeRow>
          </div>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   The inbox screen, as Inbox.tsx lays it out, in the docs' phone
--------------------------------------------------------------------------- */

/**
 * A phone with the sandbox's chats in it; sheets and toasts open on its screen.
 * The app's screens draw their own status bar too: with the phone's on, theirs is emptied.
 */
export function InPhone({ children, statusBar = true }: { children: ReactNode; statusBar?: boolean }) {
  return <Sandbox><Phone statusBar={statusBar} className={statusBar ? b.ownStatus : undefined}><ChatScreen plain>{children}</ChatScreen></Phone></Sandbox>;
}

/** The inbox screen: the header, the chips and the rows scrolling under them, the tab bar over the bottom. */
function InboxFrame({ children, status, chips = true, dock = true }: { children: ReactNode; status?: ReactNode; chips?: boolean; dock?: boolean }) {
  return (
    <div className={`${styles.screen} ${styles.inboxScreen}`}>
      {status}
      <InboxHead />
      <div className={styles.inboxBody}>
        <div className={styles.inboxScroll}>
          {chips && <Chips />}
          {children}
        </div>
      </div>
      {dock && <><div className={styles.edgeBottom} /><TabBar /></>}
    </div>
  );
}

export function InboxRowDemo() {
  return <InPhone><InboxFrame><InboxList withHold /></InboxFrame></InPhone>;
}

/** The preview line's states, one row each, nothing to swipe. */
export function RowStatesDemo() {
  return <InPhone><InboxFrame chips={false}><StaticRows /></InboxFrame></InPhone>;
}
function StaticRows() {
  const { me } = useChat();
  const rows = useRows([
    ["jamshad", { typing: ["jamshad"] }],
    ["reema", { draft: { text: "Can you send the deck before 3?", at: 0 } }],
    ["general", { alert: 1, unread: 1, mentioned: true }],
    ["salman", { quiet: true, alert: 0, unread: 3 }],
    ["dm", { alert: 0, unread: 0, marked: true }],
  ]);
  if (!rows) return <div className={b.loading} />;
  return (
    <div className={styles.rows}>
      {rows.map((r, i) => <StaticRow key={r.chat.id} r={r} me={me} i={i} />)}
    </div>
  );
}

/** A row with nothing to swipe: the SwipeRow's own classes, so it sits exactly as the inbox's rows do. */
function StaticRow({ r, me, i = 0, rowRef }: { r: RowData & { tweak: Tweak }; me: string; i?: number; rowRef?: (el: HTMLDivElement | null) => void }) {
  return (
    <div className={styles.rowEnter} style={{ ["--i" as string]: i }}>
      <div ref={rowRef} className={`${styles.inboxRowWrap} ${inbox.swipeWrap}`}>
        <div className={`${styles.inboxRow} ${inbox.swipeRow}`}><RowFace r={r} me={me} /></div>
      </div>
    </div>
  );
}

const TICKS: DeliveryStatus[] = ["pending", "sent", "delivered", "read", "failed"];
const TICK_LABEL: Record<DeliveryStatus, string> = { pending: "Sending", sent: "Sent", delivered: "Delivered", read: "Read", failed: "Not delivered" };
export function TicksDemo() {
  return (
    <div className={b.ticks}>
      {TICKS.map((t) => (
        <span key={t}><Ticks status={t} /><small>{TICK_LABEL[t]}</small></span>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Hold menu, on its own
--------------------------------------------------------------------------- */

function HoldOpener() {
  const { me } = useChat();
  const ui = useChatUi();
  const rows = useRows([["general"]]);
  const [el, setEl] = useState<HTMLElement | null>(null);
  if (!rows) return <div className={b.loading} />;
  const r = rows[0];
  const open = () => {
    if (!el) return;
    ui.openSheet(
      <ChatHold
        anchor={el}
        row={r}
        me={me}
        actions={[
          { id: "read", label: "Mark as read", icon: <IconMarkRead />, run: () => ui.toast("Marked as read") },
          { id: "pin", label: "Pin", icon: <IconPin />, run: () => ui.toast("Pinned") },
          { id: "mute", label: "Mute…", icon: <IconBellOff />, run: () => ui.toast("NOD Team muted") },
          "sep",
          { id: "archive", label: "Archive", icon: <IconArchive />, run: () => ui.toast("Chat archived") },
        ]}
        onOpen={() => ui.toast("Opens NOD Team")}
        onClose={ui.closeSheet}
      />,
    );
  };
  return (
    <>
      <div className={styles.rows}>
        <StaticRow r={r} me={me} rowRef={setEl} />
      </div>
      <button type="button" className={`${styles.pillBtn} ${styles.glass} ${b.lowBtn}`} onClick={open}>Hold NOD Team</button>
    </>
  );
}
export function ChatHoldDemo() {
  return <InPhone><InboxFrame chips={false} dock={false}><HoldOpener /></InboxFrame></InPhone>;
}

/* ---------------------------------------------------------------------------
   More sheet, Add to list and the list editor
--------------------------------------------------------------------------- */

function Opener({ label, open }: { label: string; open: (ui: ReturnType<typeof useChatUi>) => ReactNode }) {
  const ui = useChatUi();
  return <button type="button" className={`${styles.pillBtn} ${styles.glass} ${b.lowBtn}`} onClick={() => ui.openSheet(open(ui))}>{label}</button>;
}

export function MoreSheetDemo() {
  return (
    <InPhone>
      <InboxFrame chips={false} dock={false}>
        <StaticRows />
        <Opener
          label="More on Charles"
          open={(ui) => (
            <MoreSheet
              title="Charles Owen"
              onClose={ui.closeSheet}
              actions={[
                { id: "mute", label: "Mute…", icon: <IconBellOff />, run: () => ui.toast("Charles muted") },
                { id: "fav", label: "Add to Favourites", icon: <IconHeart />, run: () => ui.toast("Charles added to Favourites") },
                { id: "list", label: "Add to list…", icon: <IconListView />, run: () => ui.toast("Opens Add to list") },
              ]}
            />
          )}
        />
      </InboxFrame>
    </InPhone>
  );
}

const LISTS: ChatList[] = [
  { id: "work", name: "Work", chatIds: ["general", "dm"] },
  { id: "trip", name: "Vienna trip", chatIds: ["reema"] },
];

function AddToList({ onClose }: { onClose: () => void }) {
  const ui = useChatUi();
  const [fav, setFav] = useState(false);
  const [lists, setLists] = useState(LISTS);
  return (
    <AddToListSheet
      chatName="Reema"
      chatId="reema"
      inFavourites={fav}
      lists={lists}
      onToggleFavourite={setFav}
      onToggleList={(id, on) => setLists((ls) => ls.map((l) => (l.id === id ? { ...l, chatIds: on ? [...l.chatIds, "reema"] : l.chatIds.filter((x) => x !== "reema") } : l)))}
      onNewList={() => ui.toast("Opens New list")}
      onClose={onClose}
    />
  );
}
export function AddToListDemo() {
  return <InPhone><InboxFrame chips={false} dock={false}><StaticRows /><Opener label="Add Reema to a list" open={(ui) => <AddToList onClose={ui.closeSheet} />} /></InboxFrame></InPhone>;
}

function NewList({ onClose }: { onClose: () => void }) {
  const { state, me } = useChat();
  const ui = useChatUi();
  const chats = state.data.chats.filter((x) => x.memberIds.includes(me) && !x.groupId && !x.removedAt).slice(0, 8);
  return (
    <ListSheet
      mode={{ kind: "list", chatIds: ["general"] }}
      chats={chats}
      me={me}
      onSave={(name, ids) => ui.toast(`“${name}” is ready, ${ids.length} ${ids.length === 1 ? "chat" : "chats"}`)}
      onClose={onClose}
    />
  );
}
export function ListSheetDemo() {
  return <InPhone><InboxFrame dock={false}><StaticRows /><Opener label="New list" open={(ui) => <NewList onClose={ui.closeSheet} />} /></InboxFrame></InPhone>;
}

/* ---------------------------------------------------------------------------
   Chrome: the tab bar, the inbox header, the status bar
--------------------------------------------------------------------------- */

const TABS = [
  { id: "chats", label: "Chats", icon: "/nod/chats.svg", w: 18, h: 18 },
  { id: "mind", label: "Mind", icon: "/nod/mind.svg", w: 16, h: 16 },
  { id: "analytics", label: "Dashboard", icon: "/nod/dashboard.svg", w: 16, h: 16 },
  { id: "explore", label: "Explore", icon: "/nod/explore.svg", w: 16, h: 16 },
] as const;
type Tab = (typeof TABS)[number]["id"];

function Mask({ src, w, h }: { src: string; w: number; h: number }) {
  return <span className={styles.maskIcon} style={{ width: w, height: h, ["--src" as string]: `url(${src})` }} aria-hidden="true" />;
}

/** The inbox's tab bar, as it's built in Inbox.tsx (NavDock, not exported). */
function TabBar({ dots }: { dots?: Partial<Record<Tab, "unread" | "sort" | "request">> }) {
  const [tab, setTab] = useState<Tab>("chats");
  const [stretch, setStretch] = useState(false);
  const index = TABS.findIndex((t) => t.id === tab);
  const choose = (t: Tab) => {
    if (t === tab) return;
    setStretch(true);
    setTimeout(() => setStretch(false), 220);
    setTab(t);
  };
  return (
    <div className={styles.navDock}>
      <nav className={`${styles.navCapsule} ${styles.liquid}`} aria-label="Primary">
        <div className={styles.navTabs}>
          <span className={`${styles.navLens} ${stretch ? styles.navLensMoving : ""}`} style={{ ["--x" as string]: `${index * 100}%`, width: `calc(100% / ${TABS.length})` }} aria-hidden="true" />
          {TABS.map((t) => (
            <button key={t.id} type="button" className={`${styles.navItem} ${tab === t.id ? styles.navOn : ""}`} onClick={() => choose(t.id)} aria-current={tab === t.id ? "page" : undefined}>
              <span className={`${styles.tabIcon} ${nav.icon}`}>
                <Mask src={t.icon} w={t.w} h={t.h} />
                {dots?.[t.id] && <span className={`${nav.dot} ${nav[dots[t.id]!]}`} aria-hidden="true" />}
              </span>
              {t.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

export function TabBarDemo({ dots }: { dots?: boolean }) {
  return (
    <InPhone>
      <InboxFrame dock={false}><StaticRows /></InboxFrame>
      <div className={styles.edgeBottom} />
      <TabBar dots={dots ? { chats: "unread", mind: "sort" } : undefined} />
    </InPhone>
  );
}

/** The inbox's header: your avatar (Settings), "Your inbox", the plus and the search bar. */
function InboxHead() {
  const { me } = useChat();
  const u = userById(me);
  const mounted = useMounted();
  return (
    <header className={styles.profile}>
      <div className={styles.profileRow}>
        <div className={styles.profileId}>
          <button type="button" className={`${styles.profileAvatar} ${styles.avatarBtn}`} aria-label="Settings">
            {mounted && <Avatar glyph={initials(u.fullName)} tone={u.tone} photo={u.photo} size={40} shape="circle" />}
            <span className={styles.orgBadge}><Logo size={12} /></span>
          </button>
          <div className={styles.profileText}>
            <b>Your inbox</b>
            <span>
              <Mask src="/nod/phone.svg" w={12} h={12} />
              {mounted ? formatPhone(u.phone) || (u.username ? `@${u.username}` : "") : ""}
            </span>
          </div>
        </div>
        <button type="button" className={styles.plusBtn} aria-label="New message">
          <Mask src="/nod/plus.svg" w={16} h={16} />
        </button>
      </div>
      <label className={styles.searchBar}>
        <Mask src="/nod/search.svg" w={16} h={16} />
        <input placeholder="Search chats" aria-label="Search chats" />
      </label>
    </header>
  );
}

/** The filter chips at the top of the rows, with the plus for a new list. */
function Chips() {
  const [filter, setFilter] = useState("all");
  const chips = [{ id: "all", label: "All" }, { id: "unread", label: "Unread", badge: "3" }, { id: "favourites", label: "Favourites" }, { id: "dms", label: "DMs" }, { id: "groups", label: "Groups" }];
  return (
    <div className={styles.chips} role="tablist">
      {chips.map((x) => (
        <button key={x.id} type="button" role="tab" aria-selected={filter === x.id} className={`${styles.chip} ${filter === x.id ? styles.chipOn : ""}`} onClick={() => setFilter(x.id)}>
          {x.label}
          {x.badge && <span className={styles.chipBadge}>{x.badge}</span>}
        </button>
      ))}
      <button type="button" className={`${styles.chip} ${inbox.chipAdd}`} aria-label="New list"><IconPlus /></button>
    </div>
  );
}

export function InboxHeaderDemo() {
  return <InPhone><InboxFrame><StaticRows /></InboxFrame></InPhone>;
}

/** The app's own status bar, in place of the docs phone's. */
export function StatusBarDemo({ left }: { left?: string }) {
  return <InPhone statusBar={false}><InboxFrame status={<StatusBar left={left} />}><StaticRows /></InboxFrame></InPhone>;
}
