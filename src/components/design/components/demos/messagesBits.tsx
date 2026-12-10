"use client";

import { useState } from "react";
import Composer, { DragScroll } from "@/components/chat/Composer";
import FileTypeIcon from "@/components/chat/FileTypeIcon";
import { Ticks } from "@/components/chat/InboxRow";
import { ItemThumb, itemLine, itemTitle } from "@/components/chat/ItemThumb";
import MessageList from "@/components/chat/MessageList";
import MessageRow from "@/components/chat/MessageRow";
import { Segmented, useChatUi } from "@/components/chat/ui";
import styles from "@/components/chat/chat.module.css";
import type { Block } from "@/lib/chat/mind";
import type { DeliveryStatus, Message } from "@/lib/chat/types";
import { ChatScreen, Sandbox } from "../Sandbox";
import { Bubbles, file, Later, mk, PHOTOS, useMounted, WAVE } from "./messagesKit";
import k from "./messages.module.css";

/* ---------- Bubbles ---------- */

export function BubbleHero() {
  return (
    <Bubbles
      status={["h5"]}
      make={(now) => [
        mk(now, { id: "h1", authorId: "charles", minsAgo: 9, body: "Venue moved to Hall B" }),
        mk(now, { id: "h2", authorId: "charles", minsAgo: 9, body: "Can someone tell the caterer?" }),
        mk(now, { id: "h3", authorId: "reema", minsAgo: 7, body: "I'll bring the floor plan 🗺️", reactions: [{ emoji: "👍", userIds: ["charles", "salman"] }] }),
        mk(now, { id: "h4", authorId: "me", minsAgo: 4, body: "On it" }),
        mk(now, { id: "h5", authorId: "me", minsAgo: 4, body: "Chairs go over at **14:00**", replyToId: "h1", readBy: { charles: now - 3 * 60_000, reema: now - 2 * 60_000 } }),
      ]}
    />
  );
}

export function BubbleRuns() {
  return (
    <Bubbles
      make={(now) => [
        mk(now, { id: "r1", authorId: "reema", minsAgo: 12, body: "Doors at 18:00" }),
        mk(now, { id: "r2", authorId: "reema", minsAgo: 12, body: "Bar opens at 18:30" }),
        mk(now, { id: "r3", authorId: "reema", minsAgo: 12, body: "Talks start at 19:00 sharp" }),
        mk(now, { id: "r4", authorId: "me", minsAgo: 10, body: "Got it" }),
      ]}
    />
  );
}

export function BubbleReplies() {
  return (
    <Bubbles
      make={(now) => [
        mk(now, { id: "q1", authorId: "salman", minsAgo: 20, body: "Who has the keys to the store room?" }),
        mk(now, { id: "q2", authorId: "charles", minsAgo: 15, body: "Badges are printed" }),
        mk(now, { id: "q3", authorId: "me", minsAgo: 6, body: "Me, I'll open it at 13:30", replyToId: "q1" }),
      ]}
    />
  );
}

export function BubbleReactions() {
  return (
    <Bubbles
      phone
      height={420}
      make={(now) => [
        mk(now, { id: "x1", authorId: "charles", minsAgo: 30, body: "We hit 400 sign-ups 🎉", reactions: [{ emoji: "🎉", userIds: ["reema", "salman", "jamshad"] }, { emoji: "❤️", userIds: ["reema"] }] }),
        mk(now, { id: "x2", authorId: "reema", minsAgo: 26, body: "Double-tap this one for a heart" }),
        mk(now, { id: "x3", authorId: "me", minsAgo: 20, body: "Ordering more badges", reactions: [{ emoji: "👍", userIds: ["charles"] }] }),
      ]}
    />
  );
}

export function BubblePhotos() {
  return (
    <Bubbles
      phone
      height={640}
      make={(now) => [
        mk(now, { id: "p1", authorId: "reema", minsAgo: 40, body: "", attachments: PHOTOS }),
        mk(now, { id: "p2", authorId: "me", minsAgo: 30, body: "The second one, with the long table", attachments: [PHOTOS[1]] }),
      ]}
    />
  );
}

export function BubbleFiles() {
  return (
    <Bubbles
      make={(now) => [
        mk(now, { id: "f1", authorId: "charles", minsAgo: 22, body: "", attachments: [file("Run of show.pdf", 482_000, "application/pdf")] }),
        mk(now, { id: "f2", authorId: "me", minsAgo: 18, body: "Budget, and the floor plan", attachments: [file("Budget.xlsx", 64_000), file("Hall B.fig", 3_400_000)] }),
      ]}
    />
  );
}

export function BubbleVoice() {
  return (
    <Bubbles
      make={(now) => [
        mk(now, { id: "v1", authorId: "salman", minsAgo: 8, kind: "voice", durationMs: 14_000, waveform: WAVE }),
        mk(now, { id: "v2", authorId: "me", minsAgo: 6, kind: "voice", durationMs: 6_000, waveform: [...WAVE].reverse() }),
      ]}
    />
  );
}

export function BubbleEmoji() {
  return (
    <Bubbles
      make={(now) => [
        mk(now, { id: "e1", authorId: "jamshad", minsAgo: 5, body: "Lunch is here" }),
        mk(now, { id: "e2", authorId: "me", minsAgo: 4, body: "🙌" }),
        mk(now, { id: "e3", authorId: "reema", minsAgo: 3, body: "🍕🍕🔥" }),
      ]}
    />
  );
}

export function BubblePost() {
  return (
    <Bubbles
      wide
      make={(now) => [
        mk(now, {
          id: "d1", authorId: "charles", minsAgo: 50,
          body: "# Launch week\nWhat happens when, so nobody has to ask.\n\n- **Mon** · press kit goes out\n- **Wed** · doors at 18:00, Hall B\n- **Fri** · retro, lunch on us",
        }),
      ]}
    />
  );
}

export function BubbleDeleted() {
  return (
    <Bubbles
      make={(now) => [
        mk(now, { id: "z1", authorId: "reema", minsAgo: 15, body: "", deletedAt: now - 14 * 60_000 }),
        mk(now, { id: "z2", authorId: "me", minsAgo: 12, body: "Doors at 18:30, not 18:00", editedAt: now - 11 * 60_000 }),
      ]}
    />
  );
}

export function BubbleStatus({ status }: { status: DeliveryStatus }) {
  return (
    <Bubbles
      group={false}
      status={["s1"]}
      make={(now) => [mk(now, { id: "s1", chatId: "dm", authorId: "me", minsAgo: 1, body: "See you at 9", status })]}
    />
  );
}

export function BubbleStatuses() {
  const [status, setStatus] = useState<DeliveryStatus>("read");
  const all: DeliveryStatus[] = ["pending", "sent", "delivered", "read", "failed"];
  return (
    <>
      <div style={{ width: 360, maxWidth: "100%" }}>
        <Segmented value={status} onChange={setStatus} options={all.map((s) => ({ id: s, label: s === "pending" ? "Sending" : s[0].toUpperCase() + s.slice(1) }))} />
      </div>
      <BubbleStatus key={status} status={status} />
    </>
  );
}

export function ReadByGroup() {
  return (
    <Bubbles
      phone
      height={460}
      status={["g2"]}
      open={{ kind: "receipts", id: "g2" }}
      make={(now) => [
        mk(now, { id: "g1", authorId: "charles", minsAgo: 20, body: "Who's doing the welcome?" }),
        mk(now, { id: "g2", authorId: "me", minsAgo: 12, body: "I am, five minutes, then Reema", readBy: { charles: now - 11 * 60_000, reema: now - 9 * 60_000, salman: now - 2 * 60_000 } }),
      ]}
    />
  );
}

export function ReactionsOpen() {
  return (
    <Bubbles
      phone
      height={520}
      open={{ kind: "reactions", id: "a1" }}
      make={(now) => [
        mk(now, { id: "a1", authorId: "charles", minsAgo: 30, body: "We hit 400 sign-ups 🎉", reactions: [{ emoji: "🎉", userIds: ["reema", "salman", "me"] }, { emoji: "❤️", userIds: ["jamshad"] }] }),
      ]}
    />
  );
}

export function PhotosOpen({ many = true }: { many?: boolean }) {
  return (
    <Bubbles
      phone
      height={600}
      open={{ kind: "photos", id: "m1" }}
      make={(now) => [mk(now, { id: "m1", authorId: "reema", minsAgo: 40, body: many ? "" : "The long table", attachments: many ? PHOTOS : [PHOTOS[1]] })]}
    />
  );
}

/* ---------- Thread ---------- */

/** A static thread: a day label, the New line, and someone typing. */
export function ThreadStatic({ typing = ["reema"], unread = true, note = false }: { typing?: string[]; unread?: boolean; note?: boolean }) {
  const mounted = useMounted();
  const [list] = useState(() => {
    const now = Date.now();
    return [
      mk(now, { id: "t1", authorId: "charles", minsAgo: 26 * 60, body: "Hall B is ours from 13:00" }),
      mk(now, { id: "t2", authorId: "me", minsAgo: 26 * 60 - 2, body: "Perfect" }),
      mk(now, { id: "t3", authorId: "salman", minsAgo: 14, body: "Caterer's confirmed for 80" }),
      mk(now, { id: "t4", authorId: "salman", minsAgo: 14, body: "Vegetarian is a third" }),
    ];
  });
  if (!mounted) return <div style={{ width: 340, height: 480 }} aria-hidden="true" />;
  return (
    <Sandbox>
      <ChatScreen chatId="general" height={480}>
        <div className={k.frame} data-composer="off">
          <MessageList
            chatId="docs-static"
            messages={list}
            meId="me"
            isGroupChat
            intro={{ title: "NOD Team", subtitle: "", glyph: "NT", tone: "ochre" }}
            firstUnreadId={unread ? "t3" : null}
            typingUsers={typing}
            hasEarlier
            onLoadEarlier={() => {}}
            notes={note ? [
              { id: "n1", at: list[1].createdAt + 60_000, text: "Charles pinned a message" },
              { id: "n2", at: list[2].createdAt - 60_000, text: "Salman joined" },
            ] : []}
          >
            {(row) => <StaticRow row={row} />}
          </MessageList>
        </div>
      </ChatScreen>
    </Sandbox>
  );
}

function StaticRow({ row }: { row: Parameters<React.ComponentProps<typeof MessageList>["children"]>[0] }) {
  const ui = useChatUi();
  const say = () => ui.toast("Works in the live thread above");
  return (
    <MessageRow
      {...row}
      highlighted={false}
      focused={false}
      meId="me"
      isGroup
      onReply={say}
      onMenu={say}
      onToggleReaction={say}
      onShowReactions={say}
      onShowReceipts={say}
      onRetry={say}
      onJumpTo={say}
    />
  );
}

/* ---------- Composer ---------- */

export function ComposerAlone({ mode }: { mode: "reply" | "edit" }) {
  return (
    <Later height={300}>
      <Sandbox>
        <ChatScreen chatId="general" height={300}>
          <ComposerBody mode={mode} />
        </ChatScreen>
      </Sandbox>
    </Later>
  );
}

function ComposerBody({ mode }: { mode: "reply" | "edit" }) {
  const ui = useChatUi();
  const [now] = useState(() => Date.now());
  const quoted = mk(now, { id: "c1", authorId: "charles", minsAgo: 3, body: "Can someone tell the caterer?" });
  const mine = mk(now, { id: "c2", authorId: "me", minsAgo: 2, body: "Doors at 18:00" });
  const [replyTo, setReplyTo] = useState<Message | null>(mode === "reply" ? quoted : null);
  const [editing, setEditing] = useState<Message | null>(mode === "edit" ? mine : null);
  return (
    <div className={k.composerStage}>
      <p>{replyTo ? "Replying: send, or cancel the quote." : editing ? "Editing: save, or cancel." : "Cancelled. Swipe a bubble in the live thread to reply."}</p>
      <Composer
        chatId={`docs-${mode}`}
        meId="me"
        members={ui.members}
        placeholder="Message NOD Team"
        replyTo={replyTo}
        editing={editing}
        onCancelReply={() => setReplyTo(null)}
        onCancelEdit={() => setEditing(null)}
        onSend={(body) => { ui.toast(`Sent “${body.slice(0, 24)}”`); setReplyTo(null); }}
        onSaveEdit={(body) => { ui.toast(`Saved “${body.slice(0, 24)}”`); setEditing(null); }}
        onTyping={() => {}}
        onHint={(t) => ui.toast(t)}
        onOpenAdd={() => ui.toast("Opens Add to message")}
        onQuick={() => ui.toast("Opens that card's builder")}
        incoming={null}
      />
    </div>
  );
}

export function DragRow() {
  const [on, setOn] = useState("All");
  const chips = ["All", "Unread", "Groups", "Venue crew", "NOD Team", "Mentions", "Pinned", "Files", "Photos"];
  return (
    <DragScroll className={k.drag} sideWheel={false}>
      {chips.map((x) => (
        <button key={x} type="button" className={`${styles.chip} ${on === x ? styles.chipOn : ""}`} onClick={() => setOn(x)}>{x}</button>
      ))}
    </DragScroll>
  );
}

/* ---------- Ticks ---------- */

const STATUSES: [DeliveryStatus, string][] = [
  ["pending", "Sending"], ["sent", "Sent"], ["delivered", "Delivered"], ["read", "Read"], ["failed", "Not delivered"],
];

export function TicksAll() {
  return (
    <div className={k.ticks}>
      {STATUSES.map(([s, label]) => (
        <div key={s} className={k.tick}><span><Ticks status={s} /></span><b>{label}</b></div>
      ))}
    </div>
  );
}

export function TicksInbox() {
  return (
    <div className={k.inboxLine}>
      <Ticks status="read" />
      <span>Chairs go over at 14:00</span>
      <small>14:02</small>
    </div>
  );
}

/* ---------- File icons ---------- */

const FILES = [
  "Run of show.pdf", "Contract.docx", "Budget.xlsx", "Pitch.key", "Photos.zip", "Interview.m4a",
  "Teaser.mp4", "Badge.png", "Hall B.fig", "index.tsx", "Notes.md", "Archive.unknown",
];

export function FileIcons() {
  return (
    <div className={k.grid}>
      {FILES.map((n) => (
        <div key={n} className={k.cell}><FileTypeIcon name={n} size={36} /><span>{n}</span></div>
      ))}
    </div>
  );
}

export function FileIconSizes() {
  return (
    <div className={k.sizes}>
      {[26, 34, 48, 64].map((s) => <FileTypeIcon key={s} name="Run of show.pdf" size={s} />)}
    </div>
  );
}

export function FileIconMime() {
  return (
    <div className={k.grid} style={{ maxWidth: 300 }}>
      <div className={k.cell}><FileTypeIcon name="scan" mime="application/pdf" size={36} /><span>scan, a PDF</span></div>
      <div className={k.cell}><FileTypeIcon name="IMG_2041" mime="image/heic" size={36} /><span>IMG_2041, a photo</span></div>
      <div className={k.cell}><FileTypeIcon name="untitled" size={36} /><span>untitled</span></div>
    </div>
  );
}

/* ---------- Item thumbnails ---------- */

const DAY = 86_400_000;
function blocks(now: number): Block[] {
  const b = (x: Partial<Block> & Pick<Block, "id" | "kind" | "title">): Block => ({ tags: [], createdAt: now - DAY, ...x });
  return [
    b({ id: "n", kind: "note", title: "Welcome speech", body: "Thank the caterer first" }),
    b({ id: "t", kind: "todo", title: "Before the doors open", checklist: [
      { id: "1", text: "Chairs to Hall B", done: true }, { id: "2", text: "Tell the caterer", done: true }, { id: "3", text: "Print badges", done: false },
    ] as Block["checklist"] }),
    b({ id: "r", kind: "reminder", title: "Call the venue", at: now + 3 * 3_600_000 }),
    b({ id: "d", kind: "date", title: "Launch", at: now + 6 * DAY }),
    b({ id: "a", kind: "amount", title: "Deposit for Hall B", amount: 600, currency: "EUR", at: now + 2 * DAY }),
    b({ id: "p", kind: "palette", title: "Launch colours", colors: ["#1C1917", "#F5F5F4", "#2B63D9", "#D2621F", "#A8A29E"] }),
    b({ id: "g", kind: "progress", title: "Sign-ups", value: 400, total: 500 }),
    b({ id: "l", kind: "link", title: "Hall B floor plan", url: "https://venue.example.com/hall-b" }),
    b({ id: "f", kind: "file", title: "Run of show.pdf", size: 482_000, attachment: file("Run of show.pdf", 482_000, "application/pdf") }),
    b({ id: "q", kind: "quote", title: "Make it easy to say yes", body: "Reema" }),
  ];
}

export function ItemThumbs() {
  const mounted = useMounted();
  const [now] = useState(() => Date.now());
  if (!mounted) return <div style={{ width: 340, height: 640 }} aria-hidden="true" />;
  return (
    <div className={k.itemList}>
      {blocks(now).map((b) => (
        <div key={b.id} className={k.itemRow}>
          <ItemThumb block={b} now={now} />
          <span><b>{itemTitle(b)}</b><small>{itemLine(b, now)}</small></span>
        </div>
      ))}
    </div>
  );
}

export function ItemThumbGrid() {
  const mounted = useMounted();
  const [now] = useState(() => Date.now());
  if (!mounted) return <div style={{ width: 340, height: 200 }} aria-hidden="true" />;
  return (
    <div className={k.grid}>
      {blocks(now).map((b) => <div key={b.id} className={k.cell}><ItemThumb block={b} now={now} /><span>{b.kind}</span></div>)}
    </div>
  );
}
