"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  MindPickSheet, MindShareCard, RequestsSheet, SendSheet, SharedItemSheet, SharedLink, SharedPage, ShareSettingsLink, ShareSheet,
} from "@/components/chat/Share";
import { useChatUi } from "@/components/chat/ui";
import styles from "@/components/chat/chat.module.css";
import { mindOf } from "@/lib/chat/mind";
import { requestAccess, type ShareRef } from "@/lib/chat/share";
import { useChat } from "@/lib/chat/store";
import type { Card, Message } from "@/lib/chat/types";
import { ChatScreen, MindSandbox, Sandbox } from "../Sandbox";
import b from "./browse.module.css";

/*
 * Sharing from Mind, in the docs: the chat store and the Mind store both in
 * sandbox mode, so every share, request and send stays on this page.
 */

function Both({ children, height = 640 }: { children: ReactNode; height?: number }) {
  useKeepHidden();
  return <Sandbox><MindSandbox><ChatScreen height={height}>{children}</ChatScreen></MindSandbox></Sandbox>;
}

/*
 * Giving someone access also clears it from their hidden shares
 * (nod.mind.hidden.<id>, in localStorage, outside the Mind sandbox). Those
 * keys are put back as they were after every send, and when the demo goes.
 */
const HIDDEN = "nod.mind.hidden.";
let hiddenAtStart: Map<string, string> | null = null;
function hiddenNow() {
  const out = new Map<string, string>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(HIDDEN)) out.set(k, localStorage.getItem(k) ?? "");
    }
  } catch { /* storage blocked */ }
  return out;
}
/** Puts the hidden-share keys back as they were when the first demo on the page started. */
function restoreHidden() {
  if (!hiddenAtStart) return;
  try {
    for (const [k, v] of hiddenNow()) {
      const was = hiddenAtStart.get(k);
      if (was === undefined) localStorage.removeItem(k);
      else if (was !== v) localStorage.setItem(k, was);
    }
  } catch { /* storage blocked */ }
}
function useKeepHidden() {
  useEffect(() => {
    hiddenAtStart ??= hiddenNow();
    window.addEventListener("pagehide", restoreHidden);
    return () => { window.removeEventListener("pagehide", restoreHidden); restoreHidden(); };
  }, []);
}

function Low({ label, onClick }: { label: string; onClick: () => void }) {
  return <button type="button" className={`${styles.pillBtn} ${styles.glass} ${b.lowBtn}`} onClick={onClick}>{label}</button>;
}

/** Your German collection: yours to share. */
function useMine(): ShareRef {
  const { me } = useChat();
  return { owner: me, collectionId: "c-german" };
}

/** A line or two behind the sheet, saying what's being shared. */
function What({ children }: { children: ReactNode }) {
  return <p className={b.cap} style={{ marginTop: 12 }}>{children}</p>;
}

/* ---------------------------------------------------------------------------
   Share sheet, then Send
--------------------------------------------------------------------------- */

function ShareFlow({ start }: { start: "share" | "send" }) {
  const ui = useChatUi();
  const share = useMine();
  const openSend = () => ui.openSheet(<SendSheet share={share} onClose={ui.closeSheet} onSent={(t) => { restoreHidden(); ui.toast(t); }} />);
  const openShare = () => ui.openSheet(<ShareSheet share={share} onClose={ui.closeSheet} onSend={openSend} />);
  return (
    <>
      <What>🇩🇪 German, a collection in your Mind</What>
      <Low label={start === "share" ? "Share German" : "Send German"} onClick={start === "share" ? openShare : openSend} />
    </>
  );
}
export function ShareSheetDemo() {
  return <Both><ShareFlow start="share" /></Both>;
}
export function SendSheetDemo() {
  return <Both><ShareFlow start="send" /></Both>;
}

/* ---------------------------------------------------------------------------
   Requests: someone asked for access
--------------------------------------------------------------------------- */

/** Charles and Salman ask for German, in the sandbox only. */
function useAsked() {
  const share = useMine();
  useEffect(() => {
    requestAccess(share, "charles", "edit");
    requestAccess(share, "salman", "view");
  }, [share.owner, share.collectionId]); // eslint-disable-line react-hooks/exhaustive-deps
  return share;
}

function Requests() {
  const ui = useChatUi();
  const { me } = useChat();
  useAsked();
  const openShare = (s: ShareRef) => ui.openSheet(<ShareSheet share={s} onClose={ui.closeSheet} onSend={() => ui.toast("Opens Send")} />);
  return (
    <>
      <What>Charles and Salman asked for German</What>
      <Low label="Requests" onClick={() => ui.openSheet(<RequestsSheet me={me} onClose={ui.closeSheet} onOpenShare={openShare} onToast={ui.toast} />)} />
    </>
  );
}
export function RequestsDemo() {
  return <Both><Requests /></Both>;
}

/** From a notification: your share's settings, with the request waiting at the top. */
function SettingsLink() {
  const ui = useChatUi();
  const share = useAsked();
  return (
    <>
      <div className={`${styles.glassStrong} ${b.note}`}>
        <b>Charles wants to edit</b>
        <span>🇩🇪 German · Tap to answer</span>
      </div>
      <Low label="Tap the notification" onClick={() => ui.openSheet(<ShareSettingsLink share={share} onClose={() => { restoreHidden(); ui.closeSheet(); }} />)} />
    </>
  );
}
export function ShareSettingsLinkDemo() {
  return <Both><SettingsLink /></Both>;
}

/* ---------------------------------------------------------------------------
   Picking something from your Mind, in a chat
--------------------------------------------------------------------------- */

function Pick() {
  const ui = useChatUi();
  const [sent, setSent] = useState<string | null>(null);
  const open = (mode: "collection" | "item") => ui.openSheet(
    <MindPickSheet chatId="dm" mode={mode} onClose={ui.closeSheet} onSend={(_card, summary) => { restoreHidden(); setSent(summary); ui.toast("Sent to Charles"); }} />,
  );
  return (
    <>
      <What>{sent ? `Sent: ${sent}` : "In your chat with Charles"}</What>
      <div className={b.lowRow}>
        <button type="button" className={`${styles.pillBtn} ${styles.glass}`} onClick={() => open("collection")}>A collection</button>
        <button type="button" className={`${styles.pillBtn} ${styles.glass}`} onClick={() => open("item")}>An item</button>
      </div>
    </>
  );
}
export function MindPickDemo() {
  return <Both><Pick /></Both>;
}

/* ---------------------------------------------------------------------------
   What the people it's shared with see
--------------------------------------------------------------------------- */

/** Reema's Sage & oak palette, shared with you on its own, to view. */
function sagePalette(): ShareRef | null {
  const m = mindOf("reema");
  const block = Object.values(m.blocks).find((x) => x.kind === "palette" && x.sharing);
  return block ? { owner: "reema", collectionId: "c-home", blockId: block.id } : null;
}

/** The message a card arrives in (MindShareCard takes it, though it reads only the card). */
const fakeMessage = (card: Card, authorId: string): Message => ({
  id: `docs-${authorId}-${card.type}`, clientId: `docs-${authorId}`, chatId: "dm", authorId, kind: "card", body: "", createdAt: 0, status: "read",
  reactions: [], replyToId: null, editedAt: null, editHistory: [], pinned: false, deletedAt: null, attachments: [], card,
});

function Cards() {
  const sage = sagePalette();
  const lumen: Extract<Card, { type: "mind" }> = { type: "mind", owner: "charles", collectionId: "c-lumen", title: "Lumen", emoji: "📱" };
  const money: Extract<Card, { type: "mind" }> = { type: "mind", owner: "charles", collectionId: "c-money", title: "Money", emoji: "💶" };
  const palette: Extract<Card, { type: "mind" }> | null = sage ? { type: "mind", owner: "reema", collectionId: sage.collectionId, blockId: sage.blockId, title: "Sage & oak", emoji: "🎨" } : null;
  return (
    <div className={b.cards}>
      <MindShareCard message={fakeMessage(lumen, "charles")} card={lumen} interactive />
      {palette && <MindShareCard message={fakeMessage(palette, "reema")} card={palette} interactive />}
      <MindShareCard message={fakeMessage(money, "charles")} card={money} interactive />
    </div>
  );
}
export function MindShareCardDemo() {
  return <Both height={680}><Cards /></Both>;
}

function ItemOpen() {
  const ui = useChatUi();
  const sage = sagePalette();
  if (!sage) return null;
  return (
    <>
      <What>Reema shared Sage &amp; oak with you, to view</What>
      <Low label="Open Sage & oak" onClick={() => ui.openSheet(<SharedItemSheet share={sage} onClose={ui.closeSheet} onToast={ui.toast} />)} />
    </>
  );
}
export function SharedItemDemo() {
  return <Both><ItemOpen /></Both>;
}

function PageOpen() {
  const ui = useChatUi();
  const share: ShareRef = { owner: "charles", collectionId: "c-lumen" };
  return (
    <>
      <What>Charles shared Lumen with you, to edit</What>
      <Low label="Open Lumen" onClick={() => ui.openSheet(<SharedPage share={share} onClose={ui.closeSheet} onToast={ui.toast} />)} />
    </>
  );
}
export function SharedPageDemo() {
  return <Both height={680}><PageOpen /></Both>;
}

function LinkOpen() {
  const ui = useChatUi();
  const sage = sagePalette();
  return (
    <>
      <What>A nod link opened in the browser</What>
      <div className={b.lowRow}>
        <button type="button" className={`${styles.pillBtn} ${styles.glass}`} onClick={() => ui.openSheet(<SharedLink share={{ owner: "charles", collectionId: "c-lumen" }} onClose={ui.closeSheet} />)}>A collection</button>
        {sage && <button type="button" className={`${styles.pillBtn} ${styles.glass}`} onClick={() => ui.openSheet(<SharedLink share={sage} onClose={ui.closeSheet} />)}>An item</button>}
      </div>
    </>
  );
}
export function SharedLinkDemo() {
  return <Both height={680}><LinkOpen /></Both>;
}
