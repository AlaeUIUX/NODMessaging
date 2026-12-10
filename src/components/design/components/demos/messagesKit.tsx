"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import MessageRow, { type BubblePos } from "@/components/chat/MessageRow";
import { ChatUiProvider, useChatUi, type ChatUi } from "@/components/chat/ui";
import { MediaGrid, MediaViewer, ReceiptSheet } from "@/components/chat/MediaViewer";
import ReactionSheet from "@/components/chat/ReactionSheet";
import { isGrouped } from "@/lib/chat/store";
import type { Attachment, AvatarTone, Message } from "@/lib/chat/types";
import Avatar from "@/components/chat/Avatar";
import styles from "@/components/chat/chat.module.css";
import { ChatScreen, Sandbox } from "../Sandbox";
import k from "./messages.module.css";

/*
 * Shared by the Messages demos: made-up messages (times are relative to when
 * the page opened, so nothing renders on the server), and a strip of real
 * bubbles to show them in.
 */

const noop = () => {};
const subscribe = () => noop;

/** True once mounted on the client. Seed times and locale clocks would differ from the prerendered HTML. */
export function useMounted() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

/** Renders its children on the client only, with a quiet box the same size until then. */
export function Later({ children, width = 340, height }: { children: ReactNode; width?: number; height: number }) {
  return useMounted() ? <>{children}</> : <div style={{ width, maxWidth: "100%", height }} aria-hidden="true" />;
}

const MIN = 60_000;

type Draft = Partial<Message> & { id: string; authorId: string; minsAgo: number };

/** A message, filled out with the fields a real one has. */
export function mk(now: number, { minsAgo, ...m }: Draft): Message {
  return {
    clientId: m.id,
    chatId: "general",
    kind: "text",
    body: "",
    createdAt: now - minsAgo * MIN,
    status: "read",
    reactions: [],
    replyToId: null,
    editedAt: null,
    editHistory: [],
    pinned: false,
    deletedAt: null,
    attachments: [],
    ...m,
  };
}

/** The seed's moodboard photos (Unsplash). */
export function photo(id: string, width: number, height: number): Attachment {
  return { id, kind: "image", name: `${id}.jpg`, size: 240_000, width, height, url: `https://images.unsplash.com/${id}?w=900&q=70&fm=jpg` };
}
export const PHOTOS = [
  photo("photo-1618221195710-dd6b41faaea6", 900, 1125),
  photo("photo-1600210492486-724fe5c67fb0", 900, 600),
  photo("photo-1586023492125-27b2c045efd7", 900, 600),
  photo("photo-1616486338812-3dadae4b4ace", 900, 1200),
];

/** A file with a few inline bytes, so its download button is live. */
export function file(name: string, size: number, mime?: string): Attachment {
  return { id: `f-${name}`, kind: "file", name, size, mime, dataUrl: "data:text/plain;charset=utf-8,nod" };
}

/** A short voice note's shape. */
export const WAVE = [3, 5, 8, 6, 9, 12, 7, 5, 9, 14, 10, 6, 4, 7, 11, 8, 5, 3, 6, 9, 12, 8, 6, 4, 5, 7, 4, 3];

/** A photo full screen, or a collection's grid first; both cover the screen they open on. */
export function openMedia(ui: ChatUi, message: Message, index: number | "all") {
  const view = (i: number) => ui.openSheet(<MediaViewer message={message} start={i} onClose={ui.closeSheet} />);
  if (index === "all") ui.openSheet(<MediaGrid message={message} onClose={ui.closeSheet} onPick={view} />);
  else view(index);
}

/** A chat's header, over the status bar, as the app's glass bar is. */
export function ChatHead({ glyph, tone, photo, name, sub }: { glyph: string; tone: AvatarTone; photo?: string; name: string; sub: string }) {
  return (
    <>
    <div className={`${styles.edgeTop} ${k.edgeTop}`} />
    <header className={k.head}>
      <Avatar glyph={glyph} tone={tone} photo={photo} size={34} shape="circle" />
      <span><b>{name}</b><small>{sub}</small></span>
    </header>
    </>
  );
}

/** Where a message sits in its run, as the thread works it out. */
function positions(list: Message[]): BubblePos[] {
  return list.map((m, i) => {
    const joinPrev = isGrouped(list[i - 1], m) && !list[i - 1]?.deletedAt;
    const next = list[i + 1];
    const joinNext = !!next && isGrouped(m, next) && !next.deletedAt;
    return joinPrev ? (joinNext ? "middle" : "last") : joinNext ? "first" : "single";
  });
}

/** The thread's spacing: a run stays close, a new speaker gets a clear break. */
function gap(prev: Message | undefined, m: Message, pos: BubblePos) {
  if (!prev) return 0;
  const block = (x: Message) => x.kind === "card" || x.attachments.some((a) => a.kind === "image");
  if (pos === "middle" || pos === "last") return block(prev) || block(m) ? 10 : 4;
  return prev.authorId === m.authorId ? 12 : 18;
}

/**
 * Real MessageRows for a made-up exchange, in a strip of thread. `phone`
 * puts them on a phone screen, so the sheets they open (reactions, read by,
 * photos) have a screen to cover.
 */
export function Bubbles({ make, group = true, status, phone, wide, open }: {
  make: (now: number) => Message[];
  group?: boolean;
  /** Message ids that show their delivery line. */
  status?: string[];
  phone?: boolean;
  wide?: boolean;
  /** Opens a sheet on one message once it's up: its reactions, who read it, or its photos. */
  open?: { kind: "reactions" | "receipts" | "photos"; id: string };
}) {
  const mounted = useMounted();
  if (!mounted) return <div style={{ width: phone ? 402 : 360, maxWidth: "100%", height: phone ? 890 : 160 }} aria-hidden="true" />;
  return (
    <Sandbox>
      {phone ? (
        <ChatScreen chatId="general">
          <div className={k.frame}>
            <ChatHead glyph="NT" tone="ochre" name="NOD Team" sub="5 people" />
            <div className={k.scroll}><Rows make={make} group={group} status={status} open={open} /></div>
          </div>
        </ChatScreen>
      ) : (
        <div className={k.bubbles} data-wide={wide || undefined}>
          <ChatScreen chatId="general" plain><Rows make={make} group={group} status={status} /></ChatScreen>
        </div>
      )}
    </Sandbox>
  );
}

function Rows({ make, group, status = [], open }: { make: (now: number) => Message[]; group: boolean; status?: string[]; open?: { kind: "reactions" | "receipts" | "photos"; id: string } }) {
  const base = useChatUi();
  const [list, setList] = useState(() => make(Date.now()));
  const pos = positions(list);
  const byId = new Map(list.map((m) => [m.id, m]));

  /** Reactions toggle for real here; the rest of a thread's gestures say what they'd do. */
  const react = (m: Message, emoji: string) => setList((all) => all.map((x) => {
    if (x.id !== m.id) return x;
    const had = x.reactions.find((r) => r.emoji === emoji);
    const reactions = had?.userIds.includes("me")
      ? x.reactions.map((r) => (r.emoji === emoji ? { ...r, userIds: r.userIds.filter((u) => u !== "me") } : r)).filter((r) => r.userIds.length)
      : had ? x.reactions.map((r) => (r.emoji === emoji ? { ...r, userIds: [...r.userIds, "me"] } : r)) : [...x.reactions, { emoji, userIds: ["me"] }];
    return { ...x, reactions };
  }));

  const opened = useRef(false);
  useEffect(() => {
    const m = open && list.find((x) => x.id === open.id);
    if (!open || !m || opened.current) return;
    const t = setTimeout(() => {
      opened.current = true;
      if (open.kind === "reactions") base.openSheet(<ReactionsFor message={m} onRemove={(e) => react(m, e)} />);
      else if (open.kind === "receipts") base.openSheet(<ReceiptsFor message={m} />);
      else openMedia(base, m, m.attachments.filter((a) => a.kind === "image").length > 1 ? "all" : 0);
    }, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ui = { ...base, openMedia: (message: Message, index: number | "all") => openMedia(base, message, index) };

  return (
    <ChatUiProvider value={ui}>
      {list.map((m, i) => {
        const mine = m.authorId === "me";
        return (
          <div key={m.id} style={{ paddingTop: gap(list[i - 1], m, pos[i]) }}>
            <MessageRow
              message={m}
              quoted={m.replyToId ? byId.get(m.replyToId) : undefined}
              isMine={mine}
              pos={pos[i]}
              avatarSlot={group && !mine}
              showAvatar={group && !mine && (pos[i] === "last" || pos[i] === "single")}
              showByline={group && !mine && (pos[i] === "first" || pos[i] === "single")}
              showStatus={status.includes(m.id)}
              isGroup={group}
              isNew={false}
              highlighted={false}
              focused={false}
              meId="me"
              onReply={() => base.toast("Swipe to reply: the composer quotes it")}
              onMenu={() => base.toast("Holding opens the message menu")}
              onToggleReaction={react}
              onShowReactions={(x) => base.openSheet(<ReactionsFor message={x} onRemove={(e) => react(x, e)} />)}
              onShowReceipts={(x) => base.openSheet(<ReceiptsFor message={x} />)}
              onRetry={(x) => setList((all) => all.map((y) => (y.id === x.id ? { ...y, status: "sent" } : y)))}
              onJumpTo={() => base.toast("Scrolls to the message it replies to")}
            />
          </div>
        );
      })}
    </ChatUiProvider>
  );
}

function ReactionsFor({ message, onRemove }: { message: Message; onRemove: (emoji: string) => void }) {
  const ui = useChatUi();
  return <ReactionSheet message={message} meId="me" onRemove={onRemove} onClose={ui.closeSheet} />;
}

function ReceiptsFor({ message }: { message: Message }) {
  const ui = useChatUi();
  return <ReceiptSheet message={message} chat={ui.chat} onClose={ui.closeSheet} />;
}
