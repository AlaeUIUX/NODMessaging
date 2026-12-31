"use client";

import { AskInChat } from "./AskMind";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { chatIdentity, initials, TONES } from "@/lib/chat/avatar";
import { can, groupInfo, groupOf, roleNames, visibleChannels } from "@/lib/chat/groups";
import { stripFormatting } from "@/lib/chat/markdown";
import { describe, effectiveRule, isQuiet, QUICK_MUTE, ruleFor, useMutes } from "@/lib/chat/mutes";
import { flow, fromEdge } from "@/lib/chat/layout";
import { isMedia } from "@/lib/chat/media";
import { openItems, type OpenState } from "@/lib/chat/open";
import { sortStops } from "@/lib/chat/ops";
import { useChat, userById } from "@/lib/chat/store";
import type { Attachment, Card, Chat, Message } from "@/lib/chat/types";
import Avatar from "./Avatar";
import {
  IconBack, IconBell, IconBellOff, IconBoard, IconCalendar, IconChecklist, IconChevron, IconClose, IconCompose, IconFile, IconGame,
  IconImage, IconLink, IconLocation, IconLock, IconMoneyReceive, IconOpen, IconPoll, IconReceipt, IconRoute, IconSearch,
  IconSettings, IconSparkles, IconSuitcase, IconUserAdd,
} from "./Icons";
import GroupMind from "./GroupMind";
import { MuteSheet } from "./Mute";
import { MemberSheet, RoleBadges } from "./Groups";
import { BlockAlert, PersonActions, PersonSheet, ReportSheet } from "./Safety";
import { SettleUpSheet } from "./SettleUp";
import ss from "./safety.module.css";
import { FileRow, Photo } from "./Media";
import StatusBar from "./StatusBar";
import { reducedMotion, relative, useChatUi, useDialog, useNow } from "./ui";
import styles from "./chat.module.css";
import s from "./contact.module.css";
import gs from "./groups.module.css";

export type ContactTab = "live" | "media" | "files" | "links" | "mind";

const LEAVE_MS = 220;
const EDGE = 24;

/* ---------------------------------------------------------------------------
   Formatting
--------------------------------------------------------------------------- */

const DAY = 86_400_000;
function when(ts: number, now: number) {
  const d = new Date(ts);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  if (ts >= today.getTime()) return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (ts >= today.getTime() - DAY) return "Yesterday";
  return d.toLocaleDateString(undefined, {
    day: "numeric", month: "short", year: d.getFullYear() === today.getFullYear() ? undefined : "numeric",
  });
}
const ago = (ts: number, now: number) => (now - ts < 60_000 ? "just now" : `${relative(now - ts)} ago`);
function monthLabel(ts: number, now: number) {
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, {
    month: "long", year: d.getFullYear() === new Date(now).getFullYear() ? undefined : "numeric",
  });
}

const CARD_ICON: Partial<Record<Card["type"], ReactNode>> = {
  checklist: <IconChecklist size={18} />,
  poll: <IconPoll size={18} />,
  event: <IconCalendar size={18} />,
  payment: <IconMoneyReceive size={18} />,
  reminder: <IconBell size={18} />,
  location: <IconLocation size={18} />,
  tictactoe: <IconGame size={18} />,
  plan: <IconRoute size={18} />,
  bill: <IconReceipt size={18} />,
  project: <IconBoard size={18} />,
};

/* ---------------------------------------------------------------------------
   Links: markdown [text](url) first, then bare URLs in what's left.
--------------------------------------------------------------------------- */

export interface FoundLink { id: string; message: Message; url: string; domain: string; label: string; context: string }

const MD_LINK = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g;
const BARE_URL = /https?:\/\/[^\s<>()[\]]+/g;

/** A link's path as words ("/caf%C3%A9" → "/café"); a stray % (a "50%" sale) stays as typed instead of throwing. */
function readablePath(path: string) {
  try { return decodeURIComponent(path); } catch { return path; }
}

/** The links in a message (also the Operation page's Mind tab). */
export function linksIn(message: Message): FoundLink[] {
  const out: FoundLink[] = [];
  const body = message.body;
  const plain = stripFormatting(body);
  // Sentences of the plain text, so a link comes with the words around it.
  const sentences = plain.split(/(?<=[.!?])\s+/);
  const around = (needle: string) => {
    const hit = sentences.find((x) => x.includes(needle)) ?? "";
    return hit.replace(BARE_URL, "").replace(/\s+/g, " ").trim();
  };
  const push = (url: string, text: string | null, at: number) => {
    let parsed: URL;
    try { parsed = new URL(url); } catch { return; }
    const path = `${parsed.pathname === "/" ? "" : parsed.pathname}${parsed.search}`;
    const context = around(text ?? url);
    out.push({
      id: `${message.id}-${at}`,
      message,
      url: parsed.href,
      domain: parsed.hostname.replace(/^www\./, ""),
      label: text ?? (path ? readablePath(path) : parsed.hostname),
      // A link sent on its own has no sentence worth repeating.
      context: context === text ? "" : context,
    });
  };

  let masked = body;
  for (const m of body.matchAll(MD_LINK)) {
    push(m[2], m[1], m.index);
    masked = masked.slice(0, m.index) + " ".repeat(m[0].length) + masked.slice(m.index + m[0].length);
  }
  for (const m of masked.matchAll(BARE_URL)) {
    push(m[0].replace(/[.,;:!?'"’”]+$/, ""), null, m.index);
  }
  return out;
}

/* ---------------------------------------------------------------------------
   Search: plain-text match with a snippet around the first hit.
--------------------------------------------------------------------------- */

function snippet(text: string, q: string): ReactNode {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return text;
  const start = Math.max(0, i - 32);
  // Start on a word boundary when the hit is deep into the message.
  const pre = start > 0 ? `…${text.slice(start, i).replace(/^\S*\s+/, "")}` : text.slice(0, i);
  return <>{pre}<mark className={s.mark}>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length, i + q.length + 120)}</>;
}

/* ---------------------------------------------------------------------------
   The page
--------------------------------------------------------------------------- */

/**
 * The person (DM) or Space behind a chat: Live items, media, files and links
 * in tabs; for a Space, its members in their own section below.
 */
export default function ContactPage({ chat: opened, startTab, onClose, onJump, onSwitchChannel, onInvite, onSettings, onCatchUp, onTrip }: {
  chat: Chat;
  startTab: ContactTab;
  onClose: () => void;
  /** Closes the page and scrolls the thread to this message. */
  onJump: (messageId: string) => void;
  /** Groups: open another channel. */
  onSwitchChannel?: (channelId: string) => void;
  onInvite?: () => void;
  onSettings?: () => void;
  /** What happened here lately, what needs you first. */
  onCatchUp?: () => void;
  /** This chat is planning a trip: everything about it on one page. */
  onTrip?: () => void;
}) {
  const { state, me, isOnline, updateCard, cardOp } = useChat();
  // A group's page is about the group; the shared tabs are about this channel.
  const chat = state.data.chats.find((c) => c.id === opened.id) ?? opened;
  const group = chat.kind === "group" ? groupOf(state.data.chats, chat) : null;
  const gInfo = group ? groupInfo(group) : null;
  const ui = useChatUi();
  const rootRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const heroNameRef = useRef<HTMLHeadingElement>(null);
  const tabsAnchorRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const isGroup = chat.kind === "group";
  const [tab, setTab] = useState<ContactTab>(() => (opened.kind === "group" && (startTab === "files" || startTab === "links") ? "mind" : startTab));
  const [leaving, setLeaving] = useState(false);
  const [compact, setCompact] = useState(false);
  // Groups: the bar is clear at rest, and frosts once anything scrolls under it.
  const [scrolled, setScrolled] = useState(false);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  // A group is muted as a whole, the way its inbox row is; its channels can each have their own rule.
  const muteId = group?.id ?? chat.id;
  const { rules, set: setRule } = useMutes(me);
  const now = useNow(30_000);
  const muted = isQuiet(ruleFor(rules, muteId, now));

  const messages = useMemo(
    () => (state.data.messages[chat.id] ?? []).filter((m) => !m.deletedAt),
    [state.data.messages, chat.id],
  );
  const identity = chatIdentity(group ?? chat, me, userById);
  const other = isGroup ? undefined : chat.memberIds.find((id) => id !== me);
  const online = !!other && isOnline(other);
  const channels = group ? visibleChannels(group, me) : [];
  const presence = group
    ? `${group.memberIds.length} ${group.memberIds.length === 1 ? "person" : "people"}${channels.length > 1 ? ` · ${channels.length} channels` : ""}`
    : online ? "Active now" : "Active recently";
  const nameOf = (id: string) => (id === me ? "You" : userById(id).name);

  const live = useMemo(() => openItems(messages, me, now), [messages, me, now]);
  const needsMe = live.filter((x) => x.state.needsMe);
  const waiting = live.filter((x) => !x.state.needsMe);

  const photos = useMemo(() => {
    const out: { message: Message; a: Attachment; index: number }[] = [];
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      m.attachments.filter(isMedia).forEach((a, index) => out.push({ message: m, a, index }));
    }
    return out;
  }, [messages]);
  const files = useMemo(
    () => messages.flatMap((m) => (m.kind === "voice" ? [] : m.attachments.filter((a) => !isMedia(a))).map((a) => ({ message: m, a }))).reverse(),
    [messages],
  );
  const links = useMemo(
    () => messages.filter((m) => m.kind === "text" && m.body).flatMap(linksIn).reverse(),
    [messages],
  );
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return messages
      .filter((m) => m.kind === "text" && m.body && stripFormatting(m.body).toLowerCase().includes(q))
      .reverse()
      .slice(0, 60);
  }, [messages, query]);

  // Leave with the same push animation in reverse, then hand back to the chat. Once, however fast the taps.
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closing = useRef(false);
  const close = (after: () => void = onClose) => {
    if (closing.current) return;
    closing.current = true;
    setLeaving(true);
    leaveTimer.current = setTimeout(after, reducedMotion() ? 0 : LEAVE_MS);
  };
  useEffect(() => () => { if (leaveTimer.current) clearTimeout(leaveTimer.current); }, []);
  const jump = (id: string) => close(() => onJump(id));

  useDialog(rootRef, () => close());
  useEffect(() => { rootRef.current?.focus({ preventScroll: true }); }, []);

  // The name moves into the top bar once the big one scrolls under it.
  useEffect(() => {
    const root = scrollRef.current;
    const name = heroNameRef.current;
    if (!root || !name) return;
    const bar = topRef.current?.offsetHeight ?? 0;
    const io = new IntersectionObserver(([e]) => setCompact(!e.isIntersecting), { root, rootMargin: `-${bar}px 0px 0px 0px` });
    io.observe(name);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (searching) searchRef.current?.focus({ preventScroll: true });
  }, [searching]);

  // Switching tabs keeps the tab bar where it is instead of jumping back to the top.
  const pick = (next: ContactTab) => {
    setTab(next);
    const scroller = scrollRef.current;
    const anchor = tabsAnchorRef.current;
    if (!scroller || !anchor) return;
    const pinnedAt = anchor.offsetTop - (topRef.current?.offsetHeight ?? 0);
    if (scroller.scrollTop > pinnedAt) scroller.scrollTop = pinnedAt;
  };

  // Unmuting is one tap; muting asks what should still get through, and for how long.
  const toggleMute = () => {
    if (muted) { setRule(muteId, null); ui.toast("Notifications on"); return; }
    ui.openSheet(<MuteSheet me={me} chatId={muteId} name={isGroup ? identity.label : identity.label.split(" ")[0]} onClose={ui.closeSheet} onToast={ui.toast} />);
  };
  /** A channel's bell: one tap mutes it (mentions still come through) or turns it back on. */
  const toggleChannel = (channelId: string, name: string) => {
    const t = state.data.chats.find((c) => c.id === channelId);
    if (!t) return;
    if (isQuiet(effectiveRule(rules, t, now))) {
      // On again: its own "everything" if the group is muted, otherwise just follow the group.
      setRule(channelId, group && isQuiet(ruleFor(rules, group.id, now)) ? { messages: "all", calls: false, until: null } : null);
      ui.toast(`#${name} notifications on`);
    } else {
      setRule(channelId, QUICK_MUTE(false));
      ui.toast(`#${name}: ${describe(QUICK_MUTE(false), now).toLowerCase()}`);
    }
  };

  // Swipe from the left edge to go back, like any pushed screen.
  const drag = useRef<{ x: number; dx: number; t: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    const el = rootRef.current;
    if (!el || e.button !== 0 || closing.current) return;
    if (fromEdge(e, el) > EDGE) return;
    e.stopPropagation();
    drag.current = { x: flow() * e.clientX, dx: 0, t: performance.now() };
    el.setPointerCapture(e.pointerId);
    el.style.animation = "none";
    el.style.transition = "none";
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = rootRef.current;
    if (!d || !el) return;
    d.dx = Math.max(0, flow() * e.clientX - d.x);
    el.style.transform = `translateX(${flow() * d.dx}px)`;
  };
  const onPointerUp = () => {
    const d = drag.current;
    const el = rootRef.current;
    drag.current = null;
    if (!d || !el) return;
    const width = el.offsetWidth || 400;
    const velocity = d.dx / Math.max(1, performance.now() - d.t);
    const back = d.dx > width * 0.35 || (velocity > 0.5 && d.dx > 24);
    const ms = reducedMotion() ? 0 : 280;
    el.style.transition = `transform ${ms}ms cubic-bezier(.22, 1, .36, 1)`;
    el.style.transform = back ? `translateX(${flow() * 100}%)` : "";
    if (back) {
      closing.current = true;
      leaveTimer.current = setTimeout(onClose, ms);
    } else {
      leaveTimer.current = setTimeout(() => { el.style.transition = ""; }, ms);
    }
  };

  /* ---- Live ---- */

  const quickAction = (m: Message): { label: string; run: () => void } => {
    const c = m.card;
    const open = { label: "Open", run: () => jump(m.id) };
    if (!c) return open;
    const canEdit = "everyoneCanEdit" in c && (c.everyoneCanEdit || m.authorId === me || c.editors.includes(me));
    if (c.type === "checklist" && canEdit) {
      const next = c.items.find((i) => !i.doneBy);
      if (!next) return open;
      return {
        label: "Tick next",
        run: () => {
          updateCard(m, (x) => (x.type === "checklist"
            ? { ...x, items: x.items.map((it) => (it.id === next.id && !it.doneBy ? { ...it, doneBy: me } : it)) }
            : x));
          ui.toast(`Ticked “${next.label}”`);
        },
      };
    }
    if (c.type === "plan" && canEdit) {
      // The same "next" the summary names: the first stop still ahead, else the first one left.
      const left = [...c.days].sort((a, b) => a.date - b.date).flatMap((d) => sortStops(d.stops)).filter((x) => !x.doneBy);
      const next = left.find((x) => x.at === null || x.at >= now) ?? left[0];
      if (!next) return open;
      return {
        label: "Tick next",
        run: () => {
          cardOp(m, { kind: "plan.tick", stopId: next.id, by: me });
          ui.toast(`Ticked “${next.title}”`);
        },
      };
    }
    if (c.type === "project") {
      return {
        label: "Open board",
        // The board pushes its own history entry, so it opens once this page's entry is gone.
        run: () => close(() => {
          let done = false;
          const go = () => {
            if (done) return;
            done = true;
            window.removeEventListener("popstate", go);
            clearTimeout(fallback);
            ui.openBoard(m.id);
          };
          window.addEventListener("popstate", go);
          const fallback = setTimeout(go, 400);
          onClose();
        }),
      };
    }
    return open;
  };

  const liveRow = ({ message: m, state: st }: { message: Message; state: OpenState }) => {
    const action = quickAction(m);
    return (
      <li key={m.id} className={s.liveRow}>
        <button className={s.liveMain} onClick={() => jump(m.id)}>
          <span className={`${s.liveIcon} ${st.needsMe ? s.liveIconMine : ""}`}>{m.card ? CARD_ICON[m.card.type] : null}</span>
          <span className={s.liveText}>
            <b>{st.title}</b>
            <span>{st.summary}</span>
            <small>{nameOf(m.authorId)} · {ago(m.createdAt, now)}</small>
          </span>
        </button>
        <button className={`${s.pill} ${st.needsMe ? s.pillPrimary : ""}`} onClick={action.run}>{action.label}</button>
      </li>
    );
  };

  const livePanel = live.length ? (
    <>
      {needsMe.length > 0 && (
        <section className={s.section}>
          <h3 className={s.sectionHead}>Needs you<em>{needsMe.length}</em></h3>
          <ul className={s.list}>{needsMe.map(liveRow)}</ul>
        </section>
      )}
      {waiting.length > 0 && (
        <section className={s.section}>
          <h3 className={s.sectionHead}>Waiting on others<em>{waiting.length}</em></h3>
          <ul className={s.list}>{waiting.map(liveRow)}</ul>
        </section>
      )}
    </>
  ) : (
    <Empty icon={<IconSparkles size={22} />} title="Nothing open">
      Checklists, polls, plans and requests that still need something show up here.
    </Empty>
  );

  /* ---- Media ---- */

  const mediaPanel = photos.length ? (
    (() => {
      const groups: { label: string; items: typeof photos }[] = [];
      for (const p of photos) {
        const label = monthLabel(p.message.createdAt, now);
        const last = groups[groups.length - 1];
        if (last?.label === label) last.items.push(p);
        else groups.push({ label, items: [p] });
      }
      return groups.map((g) => (
        <section key={g.label} className={s.section}>
          <h3 className={s.sectionHead}>{g.label}<em>{g.items.length}</em></h3>
          <div className={s.grid}>
            {g.items.map((p) => (
              <button
                key={`${p.message.id}-${p.a.id}`}
                className={s.tile}
                onClick={() => ui.openMedia(p.message, p.index)}
                aria-label={`Photo from ${nameOf(p.message.authorId)}, ${when(p.message.createdAt, now)}`}
              >
                <Photo a={p.a} className={s.tileImg} />
              </button>
            ))}
          </div>
        </section>
      ));
    })()
  ) : (
    <Empty icon={<IconImage size={22} />} title="No photos yet">Photos shared in this chat collect here.</Empty>
  );

  /* ---- Files ---- */

  const filesPanel = files.length ? (
    <ul className={s.list}>
      {files.map(({ message: m, a }) => (
        <li key={`${m.id}-${a.id}`} className={s.fileItem}>
          <FileRow a={a} />
          <div className={s.itemFoot}>
            <span>{nameOf(m.authorId)} · {when(m.createdAt, now)}</span>
            <button className={s.textBtn} onClick={() => jump(m.id)}>Show in chat</button>
          </div>
        </li>
      ))}
    </ul>
  ) : (
    <Empty icon={<IconFile size={22} />} title="No files yet">Files shared in this chat show up here.</Empty>
  );

  /* ---- Links ---- */

  const linksPanel = links.length ? (
    <ul className={s.list}>
      {links.map((l) => (
        <li key={l.id} className={s.linkItem}>
          <a className={s.linkMain} href={l.url} target="_blank" rel="noopener noreferrer">
            <span className={s.linkIcon}><IconLink size={18} /></span>
            <span className={s.linkText}>
              <b>{l.domain}</b>
              <span className={s.linkLabel}>{l.label}</span>
              {l.context && <span className={s.linkContext}>{l.context}</span>}
            </span>
            <span className={s.linkOpen} aria-hidden="true"><IconOpen size={16} /></span>
          </a>
          <div className={s.itemFoot}>
            <span>{nameOf(l.message.authorId)} · {when(l.message.createdAt, now)}</span>
            <button className={s.textBtn} onClick={() => jump(l.message.id)}>Show in chat</button>
          </div>
        </li>
      ))}
    </ul>
  ) : (
    <Empty icon={<IconLink size={22} />} title="No links yet">Links sent in this chat show up here.</Empty>
  );

  // A group keeps its files and links in its own Mind (with what was shared in the chat underneath).
  const panels: Record<ContactTab, ReactNode> = {
    live: livePanel, media: mediaPanel, files: filesPanel, links: linksPanel,
    mind: group ? <GroupMind group={group} files={files} links={links} onJump={jump} onToast={ui.toast} /> : null,
  };
  const tabs: { id: ContactTab; label: string; count?: number }[] = group
    ? [{ id: "live", label: "Live", count: live.length }, { id: "media", label: "Media" }, { id: "mind", label: "Mind" }]
    : [{ id: "live", label: "Live", count: live.length }, { id: "media", label: "Media" }, { id: "files", label: "Files" }, { id: "links", label: "Links" }];
  const tabIndex = Math.max(0, tabs.findIndex((t) => t.id === tab));

  /* ---- Search ---- */

  const q = query.trim();
  const searchPanel = !q ? (
    <p className={s.hint}>Search or ask, like “{isGroup ? "What’s left to do?" : `When is ${identity.label.split(" ")[0]}’s birthday?`}”</p>
  ) : results.length ? (
    <ul className={`${s.list} ${s.group}`} aria-label={`${results.length} ${results.length === 1 ? "result" : "results"}`}>
      {results.map((m) => {
        const u = userById(m.authorId);
        return (
          <li key={m.id}>
            <button className={s.result} onClick={() => jump(m.id)}>
              <Avatar glyph={initials(u.fullName)} tone={u.tone} photo={u.photo} size={32} shape="circle" />
              <span className={s.resultText}>
                <span className={s.resultHead}><b>{nameOf(m.authorId)}</b><small>{when(m.createdAt, now)}</small></span>
                <span className={s.resultBody}>{snippet(stripFormatting(m.body), q)}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  ) : (
    /\S\s+\S/.test(q) ? null : <p className={s.hint}>No messages with “{q}” in them.</p>
  );

  const endSearch = () => { setSearching(false); setQuery(""); };

  return (
    <div
      ref={rootRef}
      className={`${s.page} ${leaving ? s.leaving : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${identity.label}, details`}
      tabIndex={-1}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <StatusBar />
      <header ref={topRef} className={`${s.top} ${compact ? s.topCompact : ""} ${group ? gs.groupTop : ""} ${group && scrolled ? gs.groupTopScrolled : ""}`}>
        <button className={`${styles.iconBtn} ${styles.glass}`} onClick={() => close()} aria-label="Back to chat">
          <IconBack />
        </button>
        <span className={s.topTitle} aria-hidden={!compact}>{identity.label}</span>
        {group && onSettings ? (
          // Everyone in a group has settings (notifications, members, leaving); admins get the rest there too.
          <button className={`${styles.iconBtn} ${styles.glass}`} onClick={onSettings} aria-label="Group settings">
            <IconSettings />
          </button>
        ) : <span className={s.topSpacer} />}
      </header>

      <div ref={scrollRef} className={s.scroll} onScroll={group ? (e) => setScrolled(e.currentTarget.scrollTop > 4) : undefined}>
        {group ? (
          // No cover: the group's picture (or its initials) is the group, the way a contact's photo is them.
          <div className={gs.groupHead}>
            <div className={gs.groupHeadBody}>
              <span className={gs.groupHeadAvatar}><Avatar glyph={identity.glyph} tone={identity.tone} photo={identity.photo} size={88} /></span>
              <h2 ref={heroNameRef} className={gs.groupName}>{identity.label}</h2>
              <p className={gs.groupMeta}>{presence}</p>
              {gInfo?.description && <p className={gs.pageDesc}>{gInfo.description}</p>}
              <div className={gs.groupActions}>
                <button className={gs.searchPill} onClick={() => (searching ? endSearch() : setSearching(true))} aria-pressed={searching}>
                  <IconSearch size={17} /><span>Search</span>
                </button>
                {gInfo && onInvite && can(gInfo, me, "invite") && (
                  <button className={gs.iconPill} onClick={onInvite} aria-label="Invite people">
                    <IconUserAdd size={19} /><span>Invite</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
        <div className={s.hero}>
          <Avatar glyph={identity.glyph} tone={identity.tone} photo={identity.photo} size={96} online={online} />
          <h2 ref={heroNameRef} className={s.name}>{identity.label}</h2>
          <p className={`${s.presence} ${online ? s.online : ""}`}>{presence}</p>
          {gInfo?.description && <p className={gs.pageDesc}>{gInfo.description}</p>}
          <div className={s.actions}>
            <button className={s.action} onClick={() => close()}>
              <IconCompose size={20} /><span>Message</span>
            </button>
            <button className={s.action} onClick={() => (searching ? endSearch() : setSearching(true))} aria-pressed={searching}>
              <IconSearch size={20} /><span>Search</span>
            </button>
            <button className={s.action} onClick={toggleMute} aria-pressed={muted}>
              {muted ? <IconBellOff size={20} /> : <IconBell size={20} />}<span>{muted ? "Unmute" : "Mute"}</span>
            </button>
          </div>
        </div>
        )}

        <div ref={tabsAnchorRef} />
        {searching ? (
          <>
            <div className={s.stick}>
              <div className={s.searchRow}>
                <label className={s.searchField}>
                  <IconSearch size={17} />
                  <input
                    ref={searchRef}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); endSearch(); } }}
                    placeholder="Search or ask"
                    aria-label="Search messages"
                    enterKeyHint="search"
                  />
                  {query && (
                    <button className={s.clear} onClick={() => { setQuery(""); searchRef.current?.focus(); }} aria-label="Clear search">
                      <IconClose size={14} />
                    </button>
                  )}
                </label>
                <button className={s.textBtn} onClick={endSearch}>Cancel</button>
              </div>
            </div>
            <div className={s.panel} aria-live="polite">
              {q && <AskInChat question={query} chat={chat} always={!results.length} onJump={jump} />}
              {searchPanel}
            </div>
          </>
        ) : (
          <>
            {/* Its own block, so the sticky tabs let go before the group's sections below. */}
            <section className={s.tabbed} aria-label="Shared in this chat">
            {/* In a group the tabs are one block among the group's sections: they scroll with the page. */}
            <div className={`${s.stick} ${isGroup ? s.flat : ""}`}>
              <div className={s.tabs} role="tablist" aria-label="Details" style={{ ["--n" as string]: tabs.length }}>
                <span className={s.lens} style={{ transform: `translateX(calc(${tabIndex * 100}% * var(--flow, 1)))` }} aria-hidden="true" />
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    id={`contact-tab-${t.id}`}
                    role="tab"
                    aria-selected={t.id === tab}
                    aria-controls="contact-panel"
                    className={t.id === tab ? s.tabOn : undefined}
                    onClick={() => pick(t.id)}
                  >
                    {t.label}
                    {!!t.count && <em className={s.count}>{t.count}</em>}
                  </button>
                ))}
              </div>
            </div>
            <div key={tab} id="contact-panel" className={s.panel} role="tabpanel" aria-labelledby={`contact-tab-${tab}`}>
              {panels[tab]}
            </div>
            </section>
            {group && channels.length > 1 && (
              <section className={s.space} aria-labelledby="group-channels">
                <h3 id="group-channels" className={s.spaceHead}>Channels <em>{channels.length}</em></h3>
                <ul className={`${s.list} ${s.group}`}>
                  {channels.map((c) => {
                    const t = state.data.chats.find((x) => x.id === c.id);
                    const rule = t ? effectiveRule(rules, t, now) : null;
                    const quiet = isQuiet(rule);
                    return (
                      <li key={c.id} className={gs.channelLi}>
                        <button className={gs.channelItem} onClick={() => (c.id === chat.id ? close() : onSwitchChannel?.(c.id))} aria-current={c.id === chat.id ? "page" : undefined}>
                          <span className={gs.channelIcon} style={{ ["--tone" as string]: TONES[identity.tone] }}>{c.roles.length ? <IconLock size={14} /> : "#"}</span>
                          <span className={s.memberText}>
                            <b>#{c.name}{c.id === chat.id && <em> · You’re here</em>}</b>
                            <span>{quiet ? describe(rule, now) : [c.topic, c.roles.length ? `${roleNames(gInfo!, c.roles)} only` : "", c.postRoles.length ? `${roleNames(gInfo!, c.postRoles)} post` : ""].filter(Boolean).join(" · ") || "Everyone"}</span>
                          </span>
                        </button>
                        <button className={`${gs.bell} ${quiet ? gs.bellOff : ""}`} onClick={() => toggleChannel(c.id, c.name)} aria-label={quiet ? `Unmute #${c.name}` : `Mute #${c.name}`} aria-pressed={quiet}>
                          {quiet ? <IconBellOff size={17} /> : <IconBell size={17} />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
            {(onTrip || onCatchUp) && (
              <section className={s.space}>
                <div className={styles.listGroup}>
                  {onTrip && <button className={`${styles.contactRow} ${ss.listAction}`} onClick={onTrip}><IconSuitcase size={20} /><span>Trip</span><small>Plan, bills, places</small><IconChevron size={14} /></button>}
                  {onCatchUp && <button className={`${styles.contactRow} ${ss.listAction}`} onClick={onCatchUp}><IconSparkles size={20} /><span>Catch me up</span><IconChevron size={14} /></button>}
                </div>
              </section>
            )}
            {group && <SpaceMembers chat={group} onInvite={gInfo && can(gInfo, me, "invite") ? onInvite : undefined} />}
            {other && !userById(other).deleted && (
              <section className={`${s.space} ${ss.personActions}`}>
                <PersonActions
                  userId={other}
                  onToast={ui.toast}
                  onSettle={() => ui.openSheet(<SettleUpSheet userId={other} onClose={ui.closeSheet} onToast={ui.toast} />)}
                  onBlock={() => ui.openSheet(<BlockAlert userId={other} onClose={ui.closeSheet} onToast={ui.toast} />)}
                  onReport={() => ui.openSheet(<ReportSheet target={{ kind: "person", userId: other }} onClose={ui.closeSheet} onToast={ui.toast} />)}
                />
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** A group's people, with their roles, apart from the shared-content tabs. */
function SpaceMembers({ chat, onInvite }: { chat: Chat; onInvite?: () => void }) {
  const { me, isOnline } = useChat();
  const ui = useChatUi();
  const manage = can(groupInfo(chat), me, "manageRoles");
  const openPerson = (id: string) => ui.openSheet(
    <PersonSheet
      userId={id}
      onClose={ui.closeSheet}
      onToast={ui.toast}
      openSheet={ui.openSheet}
      onRoles={manage ? () => ui.openSheet(<MemberSheet groupId={chat.id} userId={id} onClose={ui.closeSheet} onToast={ui.toast} />) : undefined}
    />,
  );
  const members = [...chat.memberIds].sort((a, b) =>
    a === me ? -1 : b === me ? 1 : Number(isOnline(b)) - Number(isOnline(a)) || userById(a).fullName.localeCompare(userById(b).fullName));
  const online = members.filter((id) => id !== me && isOnline(id)).length;
  return (
    <section className={s.space} aria-labelledby="space-members">
      <h3 id="space-members" className={s.spaceHead}>
        People <em>{members.length}{online ? ` · ${online} online` : ""}</em>
      </h3>
      <ul className={`${s.list} ${s.group}`}>
        {onInvite && (
          <li>
            <button className={gs.channelItem} onClick={onInvite}>
              <span className={gs.inviteIcon}><IconUserAdd size={18} /></span>
              <span className={s.memberText}><b>Invite people</b><span>Send invites or share the link</span></span>
            </button>
          </li>
        )}
        {members.map((id) => {
          const u = userById(id);
          const on = id !== me && isOnline(id);
          return (
            <li key={id}>
              <button className={`${s.member} ${ss.memberBtn}`} onClick={() => openPerson(id)} disabled={id === me}>
                <Avatar glyph={initials(u.fullName)} tone={u.tone} photo={u.photo} size={40} shape="circle" online={on} />
                <span className={s.memberText}>
                  <b>{u.fullName}{id === me && <em> · You</em>}</b>
                  <span className={on ? s.online : undefined}>{on ? "Active now" : u.username ? `@${u.username}` : u.name}</span>
                </span>
                <RoleBadges group={chat} userId={id} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Empty({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className={s.empty}>
      <span className={s.emptyIcon}>{icon}</span>
      <b>{title}</b>
      <p>{children}</p>
    </div>
  );
}
