"use client";

import { useMemo, useState } from "react";
import { chatIdentity } from "@/lib/chat/avatar";
import { stripFormatting } from "@/lib/chat/markdown";
import { canPost, groupInfo, visibleChannels } from "@/lib/chat/groups";
import { useBlocked } from "@/lib/chat/safety";
import { useChat, userById } from "@/lib/chat/store";
import type { Chat, Message } from "@/lib/chat/types";
import Avatar from "./Avatar";
import { IconCheck, IconForward } from "./Icons";
import { Sheet } from "./ui";
import styles from "./chat.module.css";
import s from "./safety.module.css";

const MOST = 5;

/** Sends messages on to other chats: most recent first, up to five at once. A group shows the channel used last; searching shows them all. */
export function ForwardSheet({ messages, onClose, onSent }: { messages: Message[]; onClose: () => void; onSent: (text: string) => void }) {
  const { state, me, forward } = useChat();
  const blocked = useBlocked(me);
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const targets = useMemo(() => {
    const { chats, messages: all } = state.data;
    const last = (id: string) => all[id]?.[all[id].length - 1]?.createdAt ?? 0;
    const out: { chat: Chat; label: string; sub: string; at: number }[] = [];
    for (const c of chats) {
      if (!c.memberIds.includes(me) || c.removedAt || c.groupId) continue;
      const label = chatIdentity(c, me, userById).label;
      if (c.kind === "dm") {
        const other = userById(c.memberIds.find((id) => id !== me)!);
        if (!other.deleted && blocked[other.id] === undefined) out.push({ chat: c, label, sub: other.username ? `@${other.username}` : "", at: last(c.id) });
        continue;
      }
      // A group: each channel you can write in.
      const info = groupInfo(c);
      const channels = visibleChannels(c, me).filter((ch) => canPost(info, ch, me));
      for (const ch of channels) {
        const chat = chats.find((x) => x.id === ch.id && !x.removedAt);
        if (chat) out.push({ chat, label, sub: channels.length > 1 ? `#${ch.name}` : `${c.memberIds.length} people`, at: last(ch.id) });
      }
    }
    return out.sort((a, b) => b.at - a.at);
  }, [state.data, me, blocked]);
  const needle = q.trim().toLowerCase();
  const groupOf = (t: (typeof targets)[number]) => t.chat.groupId ?? t.chat.id;
  const shown = needle
    ? targets.filter((t) => `${t.label} ${t.sub}`.toLowerCase().includes(needle))
    : targets.filter((t, i) => picked.includes(t.chat.id) || targets.findIndex((x) => groupOf(x) === groupOf(t)) === i);
  const cards = messages.filter((m) => m.card && !(m.card.type === "location" && !m.card.live)).length;
  const first = messages[0];
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < MOST ? [...p, id] : p));
  return (
    <Sheet
      title="Forward to"
      onClose={onClose}
      action={{
        label: "Send", disabled: !picked.length,
        onClick: () => {
          forward(messages, picked);
          const one = targets.find((t) => t.chat.id === picked[0]);
          onSent(picked.length === 1 ? `Forwarded to ${one!.label}` : `Forwarded to ${picked.length} chats`);
        },
      }}
    >
      <div className={s.reported}>
        <small><IconForward size={13} /> {messages.length === 1 ? `From ${first.authorId === me ? "you" : userById(first.authorId).name}` : `${messages.length} messages`}</small>
        <span>{messages.length === 1 ? stripFormatting(first.body) || (first.kind === "voice" ? "Voice message" : first.attachments[0]?.name ?? "Message") : messages.map((m) => stripFormatting(m.body) || "Attachment").join(" · ")}</span>
      </div>
      <input className={styles.plainInput} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people, groups and channels" aria-label="Search people, groups and channels" />
      <div className={styles.listGroup}>
        {shown.map(({ chat, label, sub }) => {
          const id = chatIdentity(chat, me, userById);
          const on = picked.includes(chat.id);
          return (
            <button key={chat.id} className={styles.contactRow} aria-pressed={on} disabled={!on && picked.length >= MOST} onClick={() => toggle(chat.id)}>
              <Avatar glyph={id.glyph} tone={id.tone} photo={id.photo} size={40} shape={chat.kind === "dm" ? "circle" : undefined} />
              <span className={styles.contactText}><b>{label}</b><small>{sub}</small></span>
              <span className={`${styles.pickCircle} ${on ? styles.pickOn : ""}`}>{on && <IconCheck size={12} />}</span>
            </button>
          );
        })}
      </div>
      {!shown.length && <p className={styles.sheetNote}>Nobody called “{q.trim()}”.</p>}
      <p className={styles.sheetNote}>
        {picked.length >= MOST ? `Up to ${MOST} chats at once.` : cards ? "Cards go as text: votes and payments stay in this chat." : "They’ll see it was forwarded, not who wrote it."}
      </p>
    </Sheet>
  );
}
