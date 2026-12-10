"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import CardView from "@/components/chat/CardView";
import { ChatUiProvider, useChatUi, type ChatUi } from "@/components/chat/ui";
import styles from "@/components/chat/chat.module.css";
import type { Card, Message } from "@/lib/chat/types";
import { useChat } from "@/lib/chat/store";
import { ChatScreen, Sandbox } from "../Sandbox";
import c from "../components.module.css";
import k from "./cards.module.css";

/*
 * The cards' demos run on the app's own store (in sandbox mode) and on a phone
 * screen that gives them a chat's screen-level UI, so a vote, a tick or a
 * payment changes the card the way it does in the app, and the other people
 * in the chat answer what you send.
 */

type Send = (card: Card, summary: string) => void;

/** The store, then the screen, then nothing until the seed is in: dates read the visitor's clock, not the server's. */
export function Live({ children, chatId = "general", height = 560 }: { children: ReactNode; chatId?: string; height?: number }) {
  return (
    <Sandbox>
      <ChatScreen chatId={chatId} height={height}>
        <Ready>{children}</Ready>
      </ChatScreen>
    </Sandbox>
  );
}

function Ready({ children }: { children: ReactNode }) {
  const { state } = useChat();
  return state.hydrated ? <>{children}</> : <div className={k.waiting} aria-hidden="true" />;
}

/** A card as it sits in the thread: 290px wide, on the sender's side. */
export function Bubble({ message }: { message: Message }) {
  const { me } = useChat();
  return (
    <div className={`${k.bubble} ${message.authorId === me ? k.mine : ""}`}>
      <CardView message={message} interactive />
    </div>
  );
}

/** A message from the seed, read live from the store. */
export function useSeed(chatId: string, id: string) {
  const { state } = useChat();
  return state.data.messages[chatId]?.find((m) => m.id === id);
}

export function Seed({ chatId = "general", id }: { chatId?: string; id: string }) {
  const m = useSeed(chatId, id);
  return m ? <Bubble message={m} /> : null;
}

/**
 * A card someone posts once the demo opens (for kinds the seed has none of),
 * found again by its summary. `make` gets the time it was posted.
 */
export function usePosted(chatId: string, authorId: string, summary: string, make: (now: number) => Card) {
  const { state, postAs } = useChat();
  const done = useRef(false);
  const makeRef = useRef(make);
  const found = state.data.messages[chatId]?.find((m) => m.kind === "card" && m.body === summary && m.authorId === authorId);
  useEffect(() => {
    if (done.current || found) return;
    done.current = true;
    postAs(chatId, authorId, summary, makeRef.current(Date.now()));
  }, [chatId, authorId, summary, found, postAs]);
  return found;
}

export function Posted({ chatId = "general", by, summary, make }: { chatId?: string; by: string; summary: string; make: (now: number) => Card }) {
  const m = usePosted(chatId, by, summary, make);
  return m ? <Bubble message={m} /> : null;
}

/**
 * Opens a builder from a button on the screen, sends what it makes into the
 * chat as you, and shows the card it made. `start` opens it straight away.
 */
export function Flow({ label, sheet, start = false, children, chatId = "general" }: {
  label: string;
  sheet: (send: Send, close: () => void) => ReactNode;
  start?: boolean;
  children?: ReactNode;
  chatId?: string;
}) {
  const { state, sendCard } = useChat();
  const ui = useChatUi();
  const [sent, setSent] = useState<string[]>([]);
  const send: Send = (card, summary) => {
    const id = sendCard(chatId, card, summary);
    setSent((s) => [...s, id]);
    ui.closeSheet();
  };
  const open = () => ui.openSheet(sheet(send, ui.closeSheet));
  const opened = useRef(false);
  useEffect(() => {
    if (!start || opened.current) return;
    opened.current = true;
    open();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);
  const list = state.data.messages[chatId] ?? [];
  const mine = sent.map((id) => list.find((m) => m.id === id)).filter((m): m is Message => !!m);
  return (
    <>
      {children}
      {mine.map((m) => <Bubble key={m.id} message={m} />)}
      {!mine.length && !children && <p className={k.empty}>What you send shows here.</p>}
      <button type="button" className={`${styles.pillBtn} ${styles.glass} ${c.opener} ${k.opener}`} onClick={open}>{label}</button>
    </>
  );
}

/** The screen's UI with some of its parts swapped, for demos that open more than a sheet (a board, say). */
export function UiOverride({ patch, children }: { patch: (ui: ChatUi) => Partial<ChatUi>; children: ReactNode }) {
  const ui = useChatUi();
  const value: ChatUi = { ...ui, ...patch(ui) };
  // Sheets render on the screen, outside this; they get the swapped parts too.
  value.openSheet = (node) => ui.openSheet(<ChatUiProvider value={value}>{node}</ChatUiProvider>);
  return <ChatUiProvider value={value}>{children}</ChatUiProvider>;
}
