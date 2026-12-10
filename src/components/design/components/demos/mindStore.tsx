"use client";

import { useEffect, useMemo, useState } from "react";
import GroupMind, { type ChatFile, type ChatLink } from "@/components/chat/GroupMind";
import { MindEditor, MoveSheet } from "@/components/chat/Mind";
import { useChatUi } from "@/components/chat/ui";
import { groupMindId, startDraft, UNASSIGNED, useMind, type Block } from "@/lib/chat/mind";
import { useChat } from "@/lib/chat/store";
import styles from "@/components/chat/chat.module.css";
import { ChatScreen, MindSandbox, Sandbox } from "../Sandbox";
import c from "../components.module.css";
import m from "./mind.module.css";

/*
 * The pieces that read and write Mind itself. Each sits in <MindSandbox>:
 * every Mind starts from the seed in memory, and nothing reaches the
 * browser's saved Mind (nod.mind.v3) or other tabs.
 */

function Stores({ children, height = 620 }: { children: React.ReactNode; height?: number }) {
  return (
    <MindSandbox>
      <Sandbox>
        <ChatScreen chatId="general" height={height}>{children}</ChatScreen>
      </Sandbox>
    </MindSandbox>
  );
}

/* ------------------------------------------------------------ Group Mind */

/** NOD Team's Mind, as on the group's page: what's kept, the filter, Edit, and files and links from the chat. */
export function GroupMindDemo() {
  return <Stores height={680}><Group /></Stores>;
}

const URL_IN = /https?:\/\/[^\s<>()[\]]+/g;

function Group() {
  const ui = useChatUi();
  const { state } = useChat();
  const messages = useMemo(() => state.data.messages.general ?? [], [state.data.messages]);
  const files = useMemo<ChatFile[]>(() => messages.flatMap((msg) => msg.attachments.filter((a) => a.kind !== "image").map((a) => ({ message: msg, a }))).reverse(), [messages]);
  const links = useMemo<ChatLink[]>(() => messages.filter((msg) => msg.kind === "text" && msg.body).flatMap((msg) => (msg.body.match(URL_IN) ?? []).map((url, i) => {
    const domain = new URL(url).hostname.replace(/^www\./, "");
    return { id: `${msg.id}:${i}`, message: msg, url, domain, label: domain };
  })).reverse(), [messages]);
  return <GroupMind group={ui.chat} files={files} links={links} onJump={ui.jumpTo} onToast={ui.toast} />;
}

/* ----------------------------------------------------------- Mind editor */

/** The editor open on NOD Team's Mind, on its copy: change things, then Save or Cancel. */
export function MindEditorDemo() {
  return <Stores height={680}><Editor /></Stores>;
}

function Editor() {
  const ui = useChatUi();
  const id = groupMindId("general");
  // The editor works on a copy, made just before it opens; it covers the screen, like a board.
  const begin = () => {
    startDraft(id);
    ui.openSheet(
      <MindEditor
        source={id}
        title="NOD Team’s Mind"
        onClose={ui.closeSheet}
        onSaved={() => ui.toast("Saved NOD Team’s Mind for everyone")}
      />,
    );
  };
  // Open on the client once mounted (inside the sandbox).
  useEffect(begin, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <p className={m.hint}>Saved, or closed. Open it again to edit.</p>
      <button type="button" className={`${styles.pillBtn} ${styles.glass} ${c.opener}`} onClick={begin}>Edit NOD Team’s Mind</button>
    </>
  );
}

/* ------------------------------------------------------------ Move sheet */

/** Move to: one of your items, and every collection it could go in. `sorting` starts on one still in Unassigned. */
export function MoveSheetDemo({ sorting = false }: { sorting?: boolean }) {
  return <Stores height={640}><Move sorting={sorting} /></Stores>;
}

function Move({ sorting }: { sorting: boolean }) {
  const ui = useChatUi();
  const { mind } = useMind("me");
  const [open, setOpen] = useState(true);
  // Picked once: after a move the item is somewhere else, and the demo keeps following it.
  const [id] = useState(() => {
    const unassigned = mind?.collections.find((col) => col.id === UNASSIGNED);
    const b: Block | undefined = sorting
      ? unassigned?.items.map((x) => mind!.blocks[x]).find((x) => x?.kind === "note")
      : Object.values(mind?.blocks ?? {}).find((x) => x.title === "Café Sperl");
    return b?.id;
  });
  const where = mind && id ? mind.collections.find((col) => col.items.includes(id)) : undefined;
  return (
    <>
      <p className={m.hint}>{where ? `In ${where.name}` : ""}</p>
      {!open && <button type="button" className={`${styles.pillBtn} ${styles.glass} ${c.opener}`} onClick={() => setOpen(true)}>{sorting ? "Sort it" : "Move it"}</button>}
      {open && id && <MoveSheet me="me" id={id} onClose={() => setOpen(false)} onMoved={ui.toast} />}
    </>
  );
}
