"use client";

import { useMemo, useState } from "react";
import { initials } from "@/lib/chat/avatar";
import { catchUp, type CatchItem } from "@/lib/chat/catchup";
import { groupInfo, groupOf, visibleChannels } from "@/lib/chat/groups";
import { stripFormatting } from "@/lib/chat/markdown";
import { useBlocked } from "@/lib/chat/safety";
import { useChat, userById } from "@/lib/chat/store";
import type { Chat, Message } from "@/lib/chat/types";
import Avatar from "./Avatar";
import { IconChevron } from "./Icons";
import { Segmented, Sheet } from "./ui";
import styles from "./chat.module.css";
import s from "./messaging.module.css";

const DAY = 86_400_000;
const list = (names: string[]) => (names.length < 2 ? names[0] ?? "" : names.length > 3 ? `${names.slice(0, 2).join(", ")} and ${names.length - 2} others` : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);
const when = (ts: number) => new Date(ts).toLocaleString(undefined, { weekday: "short", hour: "numeric", minute: "2-digit" });

/** What happened in a chat (a group: in every channel you can see), what needs you first. */
export function CatchUpSheet({ chat, since, onJump, onClose }: {
  chat: Chat;
  /** When you last looked; null when there's nothing new. */
  since: number | null;
  onJump: (m: Message) => void;
  onClose: () => void;
}) {
  const { state, me } = useChat();
  const blocked = useBlocked(me);
  const [now] = useState(() => Date.now());
  const [span, setSpan] = useState<"new" | "day" | "week">(since ? "new" : "week");
  const from = span === "new" && since ? since : now - (span === "day" ? DAY : 7 * DAY);
  const group = chat.kind === "group" ? groupOf(state.data.chats, chat) : null;
  const channels = useMemo(() => (group ? visibleChannels(group, me) : []), [group, me]);
  const got = useMemo(() => {
    const ids = channels.length ? channels.map((c) => c.id) : [chat.id];
    const all = ids.flatMap((id) => state.data.messages[id] ?? []).filter((m) => blocked[m.authorId] === undefined).sort((a, b) => a.createdAt - b.createdAt);
    return catchUp(all, from, me, userById(me).name, now);
  }, [channels, chat.id, state.data.messages, blocked, from, me, now]);
  const channelOf = (m: Message) => (channels.length > 1 ? groupInfo(group!).channels.find((c) => c.id === m.chatId)?.name : undefined);
  const extras = [got.photos && `${got.photos} ${got.photos === 1 ? "photo" : "photos"}`, got.links && `${got.links} ${got.links === 1 ? "link" : "links"}`].filter(Boolean).join(" and ");

  return (
    <Sheet title="Catch me up" onClose={onClose}>
      {(close) => {
        const part = (label: string, items: CatchItem[]) => items.length > 0 && (
          <>
            <p className={styles.sheetLabel}>{label}</p>
            <div className={styles.listGroup}>
              {items.map(({ message: m, why }) => {
                const u = userById(m.authorId);
                const channel = channelOf(m);
                return (
                  <button key={m.id} className={`${styles.contactRow} ${s.catchRow}`} onClick={() => close(() => onJump(m))}>
                    <Avatar glyph={initials(u.fullName)} tone={u.tone} photo={u.photo} size={32} shape="circle" />
                    <span className={styles.contactText}>
                      <small>{[m.authorId === me ? "You" : u.name, channel && `#${channel}`, when(m.createdAt)].filter(Boolean).join(" · ")}</small>
                      <p>{stripFormatting(m.body) || (m.kind === "voice" ? "Voice message" : m.attachments[0]?.name ?? "Message")}</p>
                      {why && <small>{why}</small>}
                    </span>
                    <IconChevron size={14} />
                  </button>
                );
              })}
            </div>
          </>
        );
        return (
          <>
            <Segmented
              value={span}
              options={[...(since ? [{ id: "new" as const, label: "Since you looked" }] : []), { id: "day" as const, label: "24 hours" }, { id: "week" as const, label: "7 days" }]}
              onChange={setSpan}
            />
            <p className={styles.sheetLabel}>In short</p>
            <p className={s.catchLead}>
              {got.total
                ? `${got.total} ${got.total === 1 ? "message" : "messages"} from ${list(got.people.map((id) => userById(id).name))}${extras ? `, with ${extras}` : ""}. ${got.needsYou.length ? `${got.needsYou.length} ${got.needsYou.length === 1 ? "thing needs" : "things need"} you.` : "Nothing needs you."}`
                : "Nothing new here."}
            </p>
            {part("Needs you", got.needsYou)}
            {part("What came up", got.happened)}
            {part("Most talked about", got.talked)}
            <p className={styles.sheetNote}>Picked out on your phone, in people’s own words. Tap one to see it in the chat.</p>
          </>
        );
      }}
    </Sheet>
  );
}
