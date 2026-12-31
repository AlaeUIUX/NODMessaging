"use client";

import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { locale, useSay } from "@/lib/chat/words";
import { useOffline } from "./Loading";
import { flow } from "@/lib/chat/layout";
import { renderBody, stripFormatting } from "@/lib/chat/markdown";
import { haptic } from "@/lib/chat/haptics";
import { animateSpring, VelocityTracker } from "@/lib/chat/motion";
import { isPinned } from "@/lib/chat/pins";
import { userById } from "@/lib/chat/store";
import type { Message } from "@/lib/chat/types";
import { initials } from "@/lib/chat/avatar";
import Avatar from "./Avatar";
import CardView from "./CardView";
import { isMedia } from "@/lib/chat/media";
import { CardBoundary } from "./Boundary";
import { firstLink, LinkPreview } from "./LinkPreview";
import { FileRow, MediaBlock } from "./Media";
import { Sticker } from "./Stickers";
import { reducedMotion, useChatUi } from "./ui";
import { VoiceNote } from "./Voice";
import { Emoji, emojiCount, emojify } from "@/lib/chat/emoji";
import { IconBell, IconChevron, IconForward, IconPin, IconReply } from "./Icons";
import { LandingGlow, RECEIVE } from "./Landing";
import styles from "./chat.module.css";
import x from "./messaging.module.css";

export type BubblePos = "single" | "first" | "middle" | "last";

const LONG_PRESS_MS = 380;
const SWIPE_TRIGGER = 56;
const SWIPE_MAX = 84;
const DOUBLE_TAP_MS = 320;

// One haptic for the whole app (it also reaches iPhone Safari): see lib/chat/haptics.ts.
export { haptic } from "@/lib/chat/haptics";

/** Up to three emoji and nothing else renders large, without a bubble. */
function isEmojiOnly(body: string) {
  const n = emojiCount(body);
  return n > 0 && n <= 3;
}

/** The bubble itself, shared by the thread and the long-press focus overlay. */
/** Long-form posts (they open with a heading) render as a document, not a bubble. */
export const isDoc = (m: Message) => m.kind === "text" && !m.deletedAt && /^# /.test(m.body);

const hasPhotos = (m: Message) => !m.deletedAt && m.attachments.some(isMedia);
const isSticker = (m: Message) => m.kind === "sticker" && !m.deletedAt && !!m.sticker;

/** What a message says, for people listening instead of looking. */
function spoken(m: Message) {
  if (m.deletedAt) return "deleted";
  if (m.kind === "voice") return "voice message";
  if (m.kind === "sticker") return `sticker, ${m.body}`;
  const words = stripFormatting(m.body);
  const videos = m.attachments.filter((a) => a.kind === "video").length;
  const photos = m.attachments.filter((a) => a.kind === "image").length;
  const files = m.attachments.filter((a) => !isMedia(a)).map((a) => a.name);
  const n = (k: number, one: string) => (k ? (k === 1 ? one : `${k} ${one}s`) : "");
  return [words, n(photos, "photo"), n(videos, "video"), ...files].filter(Boolean).join(", ");
}

export function BubbleBody({ message, interactive = true }: { message: Message; interactive?: boolean }) {
  const ui = useChatUi();
  if (message.deletedAt) return <>Message deleted</>;
  if (message.kind === "card" && message.card) return <CardBoundary><CardView message={message} interactive={interactive} /></CardBoundary>;
  if (isSticker(message)) return <Sticker id={message.sticker!} />;
  const files = message.kind === "voice" ? [] : message.attachments.filter((a) => !isMedia(a));
  const link = message.kind === "text" && !message.attachments.length && !isDoc(message) ? firstLink(message.body) : null;
  const text = message.kind === "voice" ? (
    <VoiceNote message={message} interactive={interactive} />
  ) : message.body ? (
    <>
      <div className={styles.said} dir="auto">{renderBody(message.body, { article: isDoc(message) })}</div>
      {message.editedAt && <span className={styles.edited}>Edited</span>}
      {link && <LinkPreview url={link} alone={/^\S+$/.test(message.body.trim())} />}
    </>
  ) : null;

  if (hasPhotos(message)) {
    return (
      <>
        <MediaBlock message={message} onOpen={interactive ? (i) => ui.openMedia(message, i) : undefined} />
        {(text || files.length > 0) && (
          <div className={styles.caption}>
            {text}
            {files.map((a) => <FileRow key={a.id} a={a} />)}
          </div>
        )}
      </>
    );
  }
  return (
    <>
      {text}
      {files.length > 0 && (
        <div className={styles.attachments}>
          {files.map((a) => <FileRow key={a.id} a={a} />)}
        </div>
      )}
    </>
  );
}

export function bubbleClass(message: Message) {
  return [
    styles.bubble,
    message.kind === "card" && !message.deletedAt ? styles.cardBubble : "",
    isDoc(message) ? styles.docBubble : "",
    message.deletedAt ? styles.deleted : "",
    hasPhotos(message) ? styles.mediaBubble : "",
    !message.deletedAt && !message.body && message.kind === "text" && !hasPhotos(message) && message.attachments.length ? styles.fileBubble : "",
    message.kind === "text" && !message.deletedAt && !message.attachments.length && isEmojiOnly(message.body) ? styles.emojiOnly : "",
    isSticker(message) ? styles.emojiOnly : "",
  ].filter(Boolean).join(" ");
}

interface Props {
  message: Message;
  quoted?: Message;
  isMine: boolean;
  pos: BubblePos;
  showAvatar: boolean;
  avatarSlot: boolean;
  showByline: boolean;
  showStatus: boolean;
  isGroup: boolean;
  isNew: boolean;
  highlighted: boolean;
  /** Just saved to Mind: the bubble catches the light for a moment. */
  saved?: boolean;
  /** You asked to be reminded about this one, and when. */
  remindAt?: number;
  onReminder?: (message: Message) => void;
  focused: boolean;
  meId: string;
  onReply: (message: Message) => void;
  onMenu: (message: Message, pos: BubblePos, bubble: HTMLElement, armed: boolean) => void;
  onToggleReaction: (message: Message, emoji: string) => void;
  onShowReactions: (message: Message) => void;
  onShowReceipts: (message: Message) => void;
  onRetry: (message: Message) => void;
  onJumpTo: (messageId: string) => void;
}

type Mode = "idle" | "pending" | "swipe" | "menu";

/**
 * Memoized: with stable callbacks from ChatView, a new message or a typing
 * change re-renders only the rows it touches, not the whole thread (each row
 * re-parses its markdown).
 */
export default memo(function MessageRow({
  message, quoted, isMine, pos, showAvatar, avatarSlot, showByline, showStatus, isGroup, isNew, highlighted, saved, focused, remindAt, onReminder,
  meId, onReply, onMenu, onToggleReaction, onShowReactions, onShowReceipts, onRetry, onJumpTo,
}: Props) {
  const bubbleRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLSpanElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const suppressClick = useRef(false);
  const g = useRef({ mode: "idle" as Mode, x: 0, y: 0, armed: false, timer: 0 as unknown as ReturnType<typeof setTimeout> });
  const lastTap = useRef(0);
  const [burst, setBurst] = useState(0);
  const [pressing, setPressing] = useState(false);
  const author = userById(message.authorId);
  const deleted = message.deletedAt !== null;

  // Where the bubble is now, the finger's speed, and the spring bringing it home.
  const swipeX = useRef(0);
  const track = useRef(new VelocityTracker());
  const homing = useRef<(() => { x: number; v: number }) | null>(null);
  useEffect(() => () => { homing.current?.(); }, []);

  const setSwipe = (x: number, quiet = false) => {
    swipeX.current = x;
    const el = bubbleRef.current;
    if (el) el.style.transform = Math.abs(x) < .01 ? "" : `translate3d(${flow() * x}px,0,0)`;
    const p = Math.min(1, Math.abs(x) / SWIPE_TRIGGER);
    rowRef.current?.style.setProperty("--p", String(p));
    const armed = Math.abs(x) >= SWIPE_TRIGGER;
    if (armed !== g.current.armed) {
      g.current.armed = armed;
      hintRef.current?.classList.toggle(styles.armed, armed);
      if (armed && !quiet) haptic(6);
    }
  };

  /** Lets go: the bubble springs home from the finger's own speed (no fixed easing). */
  const reset = (velocity = 0) => {
    clearTimeout(g.current.timer);
    setPressing(false);
    g.current.mode = "idle";
    homing.current?.();
    homing.current = null;
    const from = swipeX.current;
    if (Math.abs(from) < .5) {
      bubbleRef.current?.classList.remove(styles.dragging);
      setSwipe(0, true);
      g.current.armed = false;
      return;
    }
    // While it springs, the bubble's own CSS transition stays off, as during the drag.
    homing.current = animateSpring({
      from,
      to: 0,
      velocity,
      onFrame: (x) => setSwipe(x, true),
      onDone: () => {
        homing.current = null;
        bubbleRef.current?.classList.remove(styles.dragging);
      },
    });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    suppressClick.current = false;
    // A right-click starts fresh, even if the last gesture was a mouse long-press.
    if (e.button > 0 && g.current.mode === "menu") g.current.mode = "idle";
    if (deleted || e.button > 0) return;
    // Controls inside cards (vote, tick, download…) get plain taps, not gestures.
    const t = e.target as HTMLElement;
    if (t !== e.currentTarget && t.closest("button, a, input, label, form")) return;
    g.current = {
      mode: "pending",
      x: flow() * e.clientX,
      y: e.clientY,
      armed: false,
      timer: setTimeout(() => {
        if (g.current.mode !== "pending") return;
        g.current.mode = "menu";
        suppressClick.current = true;
        setPressing(false);
        haptic(12);
        if (bubbleRef.current) onMenu(message, pos, bubbleRef.current, true);
      }, LONG_PRESS_MS),
    };
    setPressing(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const s = g.current;
    if (s.mode === "idle" || s.mode === "menu") return;
    const dx = flow() * e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (s.mode === "pending") {
      if (Math.abs(dy) > 8) { reset(); return; }
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        clearTimeout(s.timer);
        setPressing(false);
        s.mode = "swipe";
        suppressClick.current = true;
        bubbleRef.current?.setPointerCapture(e.pointerId);
        bubbleRef.current?.classList.add(styles.dragging);
        // Caught while springing home: it stops under the finger.
        homing.current?.();
        homing.current = null;
        track.current.reset(e.timeStamp, flow() * e.clientX);
      } else return;
    }
    track.current.add(e.timeStamp, flow() * e.clientX);
    // Replies pull toward the centre of the screen: right for theirs, left for mine.
    const raw = isMine ? Math.min(0, dx) : Math.max(0, dx);
    const mag = Math.abs(raw);
    const eased = mag > SWIPE_TRIGGER ? SWIPE_TRIGGER + (mag - SWIPE_TRIGGER) * .3 : mag;
    setSwipe((isMine ? -1 : 1) * Math.min(SWIPE_MAX, eased));
  };

  const onPointerUp = () => {
    const s = g.current;
    const releaseV = s.mode === "swipe" ? track.current.velocity() : 0;
    if (s.mode === "swipe" && s.armed) onReply(message);
    if (s.mode === "pending") {
      const now = Date.now();
      if (now - lastTap.current < DOUBLE_TAP_MS) {
        lastTap.current = 0;
        setBurst(now);
        haptic(10);
        const hasHeart = message.reactions.some((r) => r.emoji === "❤️" && r.userIds.includes(meId));
        if (!hasHeart) onToggleReaction(message, "❤️");
      } else {
        lastTap.current = now;
      }
    }
    // Past the trigger the bubble only gives a third of the finger's travel, so a third of its speed too.
    reset(releaseV * (Math.abs(swipeX.current) > SWIPE_TRIGGER ? .3 : 1));
  };

  useEffect(() => () => clearTimeout(g.current.timer), []);

  // Your own sends grow out of the composer, the way iMessage's do.
  const fromComposer = isNew && isMine && message.status === "pending";
  useLayoutEffect(() => {
    if (!fromComposer) return;
    const el = bubbleRef.current;
    const field = el?.closest("[data-chat-screen]")?.querySelector<HTMLElement>("[data-composer-field]");
    if (!el || !field || reducedMotion()) return;
    const to = el.getBoundingClientRect();
    const from = field.getBoundingClientRect();
    const dx = from.left + 16 - to.left;
    const dy = from.bottom - to.bottom;
    const anim = el.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(.94)`, opacity: .4, transformOrigin: "left bottom" },
        { transform: "none", opacity: 1, transformOrigin: "left bottom" },
      ],
      { duration: 340, easing: "cubic-bezier(.22, 1, .36, 1)" },
    );
    // Cancelled on cleanup so a re-run measures the resting position, not a mid-flight one.
    return () => anim.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The exit animations below each end on their own timer. They're only cancelled when the row goes:
  // cancelling on the next change would leave a quick second change's predecessor on screen for good.
  const exits = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => exits.current.forEach(clearTimeout), []);

  // A deleted message fades its old content out before the placeholder fades in.
  const [vanishing, setVanishing] = useState<Message | null>(null);
  const prevMessage = useRef(message);
  useEffect(() => {
    const was = prevMessage.current;
    prevMessage.current = message;
    if (!was.deletedAt && message.deletedAt) {
      setVanishing(was);
      exits.current.push(setTimeout(() => setVanishing(null), 220));
    }
  }, [message]);

  // Removed reactions shrink away instead of popping out of existence.
  const [leavingReactions, setLeavingReactions] = useState<Message["reactions"]>([]);
  const prevReactions = useRef(message.reactions);
  useEffect(() => {
    const gone = prevReactions.current.filter((r) => !message.reactions.some((x) => x.emoji === r.emoji));
    prevReactions.current = message.reactions;
    if (!gone.length) return;
    setLeavingReactions((cur) => [...cur, ...gone]);
    exits.current.push(setTimeout(() => setLeavingReactions((cur) => cur.filter((r) => !gone.includes(r))), 220));
  }, [message.reactions]);

  const time = new Date(message.createdAt).toLocaleTimeString(locale(), { hour: "numeric", minute: "2-digit" });
  const readers = message.readBy ? Object.keys(message.readBy) : [];
  const tail = (pos === "last" || pos === "single") && !message.deletedAt && message.kind !== "card"
    && !isDoc(message) && !hasPhotos(message) && !isEmojiOnly(message.body) && message.kind !== "sticker";

  const say = useSay();
  const offline = useOffline();
  const statusLabel =
    message.status === "pending" ? "Sending…"
    : message.status === "sent" ? "Sent"
    : message.status === "delivered" ? "Delivered"
    : "Read";

  const rowClass = [
    styles.row,
    isMine ? styles.mine : styles.theirs,
    pos === "middle" || pos === "last" ? styles.grouped : "",
    message.reactions.length ? styles.hasReactions : "",
    fromComposer ? styles.enterFromComposer : isNew ? (isMine ? styles.enterMine : styles.enterTheirs) : "",
    tail ? styles.withTail : "",
  ].filter(Boolean).join(" ");

  return (
    <div ref={rowRef} className={rowClass} data-pos={pos} data-message-id={message.id}>
      {avatarSlot && (
        <div className={styles.avatarSlot}>
          {showAvatar && <Avatar glyph={initials(author.fullName)} tone={author.tone} photo={author.photo} size={28} />}
        </div>
      )}

      {isMine && message.status === "failed" && (
        <button className={styles.failMark} onClick={() => onRetry(message)} aria-label="Retry sending">!</button>
      )}

      <div className={styles.stack}>
        {/* Posts carry one caption that names the sender, instead of a byline
            stacked on a "made with" label. */}
        {isDoc(message) ? (
          <span className={styles.madeWith}>
            {isMine ? "You" : author.name} made this with <b><i>Aa</i> Text composer</b>
          </span>
        ) : showByline && <span className={styles.byline}>{author.name}</span>}

        {message.forwarded && !deleted && <span className={x.forwarded}><IconForward size={13} />Forwarded</span>}

        {quoted && !deleted && (
          <div
            className={styles.replyCtx}
            role="button"
            tabIndex={0}
            aria-label="Show the message this replies to"
            onClick={() => onJumpTo(quoted.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onJumpTo(quoted.id); }
            }}
          >
            <span className={styles.replyCaption}>
              <IconReply size={12} />
              {isMine ? "You" : author.name} replied to {quoted.authorId === meId ? "you" : userById(quoted.authorId).name}
            </span>
            <span className={styles.quote}>
              {quoted.deletedAt ? "Message deleted" : quoted.kind === "voice" ? "Voice message" : quoted.kind === "sticker" ? `Sticker: ${quoted.body}` : emojify(stripFormatting(quoted.body)) || "Attachment"}
            </span>
          </div>
        )}

        <div className={styles.bubbleWrap}>
          {/* Sits under the bubble's resting spot: the further you drag, the more it shows. */}
          <span className={styles.swipeInfo} aria-hidden="true">
            <b>{time}</b>
            {isMine && message.status !== "failed" && <span>{statusLabel}</span>}
            {message.editedAt && <span>Edited</span>}
          </span>
          <div
            ref={bubbleRef}
            data-bubble
            tabIndex={deleted ? -1 : 0}
            role="group"
            aria-label={`${author.name}: ${spoken(message)}${isMine ? "" : `, ${time}`}`}
            className={[
              bubbleClass(message),
              pressing ? styles.pressing : "",
              message.status === "pending" ? styles.pending : "",
              highlighted ? styles.flash : "",
              saved ? RECEIVE : "",
              focused ? styles.hiddenForOverlay : "",
              vanishing ? styles.vanishing : "",
            ].filter(Boolean).join(" ")}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => reset()}
            onClickCapture={(e) => {
              if (suppressClick.current) {
                e.stopPropagation();
                e.preventDefault();
                suppressClick.current = false;
              }
            }}
            onPointerLeave={() => { if (g.current.mode === "pending") reset(); }}
            onContextMenu={(e) => {
              e.preventDefault();
              // Touch browsers fire this after our own long-press already opened the menu.
              if (g.current.mode === "menu") return;
              reset();
              if (!deleted && bubbleRef.current) onMenu(message, pos, bubbleRef.current, false);
            }}
            onKeyDown={(e) => {
              // Only the bubble itself: Enter in a card's field or on its buttons is theirs.
              if (e.target !== e.currentTarget) return;
              if ((e.key === "Enter" || e.key === "ContextMenu") && bubbleRef.current && !deleted) {
                e.preventDefault();
                onMenu(message, pos, bubbleRef.current, false);
              }
            }}
          >
            <BubbleBody message={vanishing ?? message} />
            {burst > 0 && <span key={burst} className={styles.heartBurst}><Emoji char="❤️" /></span>}
            {saved && <LandingGlow round="card" />}
            {tail && <span className={styles.tail} aria-hidden="true" />}
          </div>

          {isPinned(message) && !deleted && <span className={styles.pinBadge} title="Pinned" aria-label="Pinned"><IconPin size={10} /></span>}
          <span ref={hintRef} className={styles.replyHint}><IconReply /></span>

          {(message.reactions.length > 0 || leavingReactions.length > 0) && !deleted && (
            <div className={styles.reactions}>
              {leavingReactions.map((r) => (
                <span key={`out-${r.emoji}`} className={`${styles.reaction} ${styles.reactionOut}`} aria-hidden="true">
                  <Emoji char={r.emoji} />
                </span>
              ))}
              {message.reactions.map((r) => (
                <button
                  key={`${r.emoji}-${r.userIds.length}`}
                  className={`${styles.reaction} ${r.userIds.includes(meId) ? styles.reactionMine : ""}`}
                  onClick={() => onShowReactions(message)}
                  aria-label={`${r.emoji} from ${r.userIds.map((id) => userById(id).name).join(", ")}`}
                >
                  <Emoji char={r.emoji} />
                  {r.userIds.length > 1 && <b>{r.userIds.length}</b>}
                </button>
              ))}
            </div>
          )}
        </div>

        {!!remindAt && !deleted && (
          <button className={x.nudged} onClick={() => onReminder?.(message)}>
            <IconBell size={13} />{say("Reminder")} {new Date(remindAt).toLocaleString(locale(), { weekday: "short", hour: "numeric", minute: "2-digit" })}
          </button>
        )}

        {showStatus && (
          message.status === "failed" && offline ? (
            // It goes by itself once the phone is back online.
            <div className={styles.statusLine} key="waiting">{say("Waiting to send")}</div>
          ) : message.status === "failed" ? (
            <div className={`${styles.statusLine} ${styles.failed}`}>
              Couldn’t send · <button onClick={() => onRetry(message)}>Retry</button>
            </div>
          ) : (
            isGroup && message.status === "read" ? (
              <button className={`${styles.statusLine} ${styles.statusButton}`} key="read" onClick={() => onShowReceipts(message)}>
                {readers.length ? `${say("Read by")} ${readers.length}` : say("Read")}
                <IconChevron size={12} />
              </button>
            ) : (
              <div className={styles.statusLine} key={message.status}>{say(statusLabel)}</div>
            )
          )
        )}
      </div>
    </div>
  );
});
