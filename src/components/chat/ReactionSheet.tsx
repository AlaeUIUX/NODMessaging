"use client";

import { useEffect, useRef, useState } from "react";
import { initials } from "@/lib/chat/avatar";
import { userById } from "@/lib/chat/store";
import type { Message } from "@/lib/chat/types";
import Avatar from "./Avatar";
import { Emoji } from "@/lib/chat/emoji";
import { useDialog } from "./ui";
import styles from "./chat.module.css";

interface Props {
  message: Message;
  meId: string;
  onRemove: (emoji: string) => void;
  onClose: () => void;
}

/** Who reacted with what — opened from a reaction badge. */
export default function ReactionSheet({ message, meId, onRemove, onClose }: Props) {
  const [tab, setTab] = useState<string>("all");
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);
  const ref = useRef<HTMLDivElement>(null);

  // Once only: a double-tap on "Tap to remove" must not remove, then re-add.
  const dismiss = (after?: () => void) => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    setTimeout(() => { after?.(); onClose(); }, 200);
  };
  useDialog(ref, () => dismiss());
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);

  const entries = message.reactions.flatMap((r) => r.userIds.map((userId) => ({ emoji: r.emoji, userId })));
  const shown = tab === "all" ? entries : entries.filter((e) => e.emoji === tab);

  return (
    <>
      <div className={`${styles.sheetScrim} ${closing ? styles.sheetClosing : ""}`} onClick={() => dismiss()} />
      <div
        ref={ref}
        className={`${styles.sheet} ${styles.glassStrong} ${closing ? styles.sheetClosing : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Reactions"
        tabIndex={-1}
      >
        <div className={styles.grabber} />
        <h3>Reactions</h3>
        <div className={styles.sheetTabs}>
          <button aria-pressed={tab === "all"} className={`${styles.segment} ${tab === "all" ? styles.segmentOn : ""}`} onClick={() => setTab("all")}>
            All<em>{entries.length}</em>
          </button>
          {message.reactions.map((r) => (
            <button aria-pressed={tab === r.emoji}
              key={r.emoji}
              className={`${styles.segment} ${tab === r.emoji ? styles.segmentOn : ""}`}
              onClick={() => setTab(r.emoji)}
            >
              <Emoji char={r.emoji} /><em>{r.userIds.length}</em>
            </button>
          ))}
        </div>
        {shown.map(({ emoji, userId }) => {
          const user = userById(userId);
          const isMe = userId === meId;
          const body = (
            <>
              <Avatar glyph={initials(user.fullName)} tone={user.tone} photo={user.photo} size={36} />
              <span className={styles.srName}>
                {isMe ? "You" : user.fullName}
                {isMe && <small>Tap to remove</small>}
              </span>
              <span className={styles.srEmoji}><Emoji char={emoji} /></span>
            </>
          );
          return isMe ? (
            <button key={emoji + userId} className={styles.sheetRow} onClick={() => dismiss(() => onRemove(emoji))}>{body}</button>
          ) : (
            <div key={emoji + userId} className={styles.sheetRow}>{body}</div>
          );
        })}
      </div>
    </>
  );
}
