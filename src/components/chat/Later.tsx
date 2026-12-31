"use client";

import { useState } from "react";
import { clearNudge, laterChoices, setNudge, useNudges, waiting } from "@/lib/chat/nudges";
import { stripFormatting } from "@/lib/chat/markdown";
import { useChat } from "@/lib/chat/store";
import type { Message } from "@/lib/chat/types";

import { IconBell, IconCheck, IconTrash } from "./Icons";
import { DateTimeField } from "./TimeWheel";
import { Sheet } from "./ui";
import styles from "./chat.module.css";

export const whenLabel = (at: number) => new Date(at).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
export const nudgeText = (m: Message) => stripFormatting(m.body).slice(0, 140) || (m.kind === "voice" ? "Voice message" : m.attachments[0]?.name ?? "Message");

/** "Remind me about this": when. Only you see it. */
export function LaterSheet({ message, onClose, onToast }: { message: Message; onClose: () => void; onToast: (t: string) => void }) {
  const { me } = useChat();
  const current = waiting(useNudges(me)).find((n) => n.messageId === message.id);
  const [opened] = useState(() => Date.now());
  const [at, setAt] = useState(() => current?.at ?? laterChoices(opened).find((c) => c.id === "tomorrow")!.at);
  const set = (when: number) => {
    setNudge(me, { chatId: message.chatId, messageId: message.id, text: nudgeText(message), at: when });
    onToast(`We’ll remind you ${whenLabel(when)}`);
  };
  return (
    <Sheet title="Remind me about this" onClose={onClose} action={{ label: "Set", disabled: at <= opened, onClick: () => set(at) }}>
      {(close) => (
        <>
          <div className={styles.listGroup}>
            {laterChoices(opened).map((c) => (
              <button aria-pressed={current?.at === c.at} key={c.id} className={styles.contactRow} onClick={() => close(() => set(c.at))}>
                <IconBell size={18} />
                <span className={styles.contactText}><b>{c.label}</b><small>{whenLabel(c.at)}</small></span>
                {current?.at === c.at && <IconCheck size={16} />}
              </button>
            ))}
          </div>
          <p className={styles.sheetLabel}>Or pick a time</p>
          <DateTimeField label="Remind me" value={at} min={opened} onChange={setAt} />
          {current && (
            <button className={styles.mindDanger} onClick={() => close(() => { clearNudge(me, current.id); onToast("Reminder removed"); })}><IconTrash size={16} /> Remove reminder</button>
          )}
          <p className={styles.sheetNote}>Only you see this. Nobody else in the chat is told.</p>
        </>
      )}
    </Sheet>
  );
}
