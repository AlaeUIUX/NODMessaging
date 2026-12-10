"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { IconCheck } from "@/components/chat/Icons";
import { ChatUiProvider, type ChatUi } from "@/components/chat/ui";
import styles from "@/components/chat/chat.module.css";
import { CHATS, USERS } from "@/lib/chat/seed";
import { enterMindSandbox } from "@/lib/chat/mind";
import { enterOpSandbox } from "@/lib/chat/opstore";
import { ChatProvider } from "@/lib/chat/store";
import c from "./components.module.css";
import { Phone } from "./Phone";

/*
 * What the app's bigger pieces need around them to render in the docs:
 *
 * - <Sandbox> is the app's chat store in sandbox mode: the seed data, never
 *   read from or saved to localStorage, never shared with other tabs. Put it
 *   round any demo whose component calls useChat().
 * - <ChatScreen> is a phone screen with the screen-level UI a chat gives its
 *   cards (useChatUi): sheets open on this screen, toasts show at its foot,
 *   permission asks say yes, and opening media or a board just says so.
 */

export function Sandbox({ children }: { children: ReactNode }) {
  return <ChatProvider sandbox>{children}</ChatProvider>;
}

/**
 * The Mind store in sandbox mode: every Mind starts from its seed, in memory
 * only. Children render once it's in, so they never see (or write) real Minds.
 */
export function MindSandbox({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const leave = enterMindSandbox();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReady(true);
    return leave;
  }, []);
  return ready ? <>{children}</> : null;
}

/**
 * The live Operation store (opstore) in sandbox mode, for Operations demos:
 * the seed EWC Operation in memory, nothing saved or sent to other tabs.
 * Children render once it's in, so they never see the real state.
 */
export function OpSandbox({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const leave = enterOpSandbox();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReady(true);
    return leave;
  }, []);
  return ready ? <>{children}</> : null;
}

/** A group from the seed ("general" is NOD Team), and its members. */
export function seedChat(id = "general") {
  const chat = CHATS.find((c) => c.id === id) ?? CHATS[0];
  const members = USERS.filter((u) => chat.memberIds.includes(u.id));
  return { chat, members };
}

export function ChatScreen({ children, chatId = "general", plain }: { children: ReactNode; chatId?: string; height?: number; plain?: boolean }) {
  const [sheet, setSheet] = useState<ReactNode>(null);
  const [toast, setToast] = useState<{ id: number; text: string; leaving?: boolean; actions?: { label: string; run: () => void }[] } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const flash = useCallback((text: string, actions?: { label: string; run: () => void }[]) => {
    // The app's timings: it stays, then fades out before it goes.
    clearTimeout(timer.current);
    const id = Date.now();
    setToast({ id, text, actions });
    timer.current = setTimeout(() => {
      setToast((t) => (t?.id === id ? { ...t, leaving: true } : t));
      timer.current = setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 260);
    }, actions ? 4000 : 2200);
  }, []);
  const ui = useMemo<ChatUi>(() => {
    const { chat, members } = seedChat(chatId);
    return {
      chat,
      members,
      openSheet: setSheet,
      closeSheet: () => setSheet(null),
      toast: flash,
      ask: async () => true,
      openMedia: () => flash("Opens the photo full screen"),
      openBoard: () => flash("Opens the board"),
      addTask: (f) => flash(`Added “${f.title}”`),
      jumpTo: () => flash("Scrolls to the message"),
    };
  }, [chatId, flash]);

  const body = (
    <ChatUiProvider value={ui}>
      {plain ? children : <div className={c.screenBare}>{children}</div>}
      {sheet}
      {toast && (
        <div key={toast.id} className={`${styles.toast} ${styles.glassStrong} ${toast.actions ? styles.toastActions : ""} ${sheet ? styles.toastOverSheet : ""} ${toast.leaving ? styles.toastLeaving : ""}`} role="status" style={{ ["--composer-h" as string]: "calc(var(--inset-bottom) + 12px)" }}>
          <IconCheck />
          <span className={styles.toastText}>{toast.text}</span>
          {toast.actions?.map((a) => (
            <button key={a.label} type="button" className={styles.toastBtn} onClick={() => { setToast(null); a.run(); }}>{a.label}</button>
          ))}
        </div>
      )}
    </ChatUiProvider>
  );
  // The content scrolls; sheets and the toast sit over it, on the screen itself.
  return plain ? body : <Phone>{body}</Phone>;
}
