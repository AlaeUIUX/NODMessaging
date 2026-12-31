"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AddSheet } from "@/components/chat/CardBuilders";
import Composer from "@/components/chat/Composer";
import MessageList from "@/components/chat/MessageList";
import MessageOverlay from "@/components/chat/MessageOverlay";
import MessageRow, { type BubblePos } from "@/components/chat/MessageRow";
import { ReceiptSheet } from "@/components/chat/MediaViewer";
import { PinnedBar, PinnedSheet, PinSheet } from "@/components/chat/PinnedBar";
import ReactionSheet from "@/components/chat/ReactionSheet";
import { ChatUiProvider, useChatUi, useNow } from "@/components/chat/ui";
import styles from "@/components/chat/chat.module.css";
import { initials } from "@/lib/chat/avatar";
import { stripFormatting } from "@/lib/chat/markdown";
import { activePins, isPinned } from "@/lib/chat/pins";
import { useChat, userById } from "@/lib/chat/store";
import type { Message } from "@/lib/chat/types";
import { ChatScreen, Sandbox } from "../Sandbox";
import { ChatHead, Later, openMedia } from "./messagesKit";
import k from "./messages.module.css";

/*
 * A working conversation on a phone screen: the app's own thread, bubbles,
 * hold menu, sheets and composer, on the chat store in sandbox mode (the
 * seed, never saved). Send, react, reply, edit, pin and delete all work;
 * Charles answers the way he does in the prototype.
 */

interface MenuState {
  message: Message;
  pos: BubblePos;
  armed: boolean;
  rect: { top: number; left: number; width: number; height: number };
  bounds: { width: number; height: number };
}

export function LiveChat({ chatId = "dm", composer = true, pins = false, autoMenu = false, sheet }: {
  chatId?: string;
  composer?: boolean;
  /** Pins two messages once it opens, so the bar shows. */
  pins?: boolean;
  /** Opens the hold menu on the last message from someone else, once it's settled. */
  autoMenu?: boolean;
  /** Opens a pin sheet once it's settled: the list of pins, or Pin message on the last one from someone else. */
  sheet?: "pinned" | "pin";
}) {
  return (
    <Later width={402} height={890}>
      <Sandbox>
        <ChatScreen chatId={chatId}>
          <Live chatId={chatId} composer={composer} pins={pins} autoMenu={autoMenu} sheet={sheet} />
        </ChatScreen>
      </Sandbox>
    </Later>
  );
}

function Live({ chatId, composer, pins: pinSome, autoMenu, sheet }: { chatId: string; composer: boolean; pins: boolean; autoMenu: boolean; sheet?: "pinned" | "pin" }) {
  const base = useChatUi();
  const { state, me, send, toggleReaction, editMessage, deleteMessage, togglePin, typingUsers, setTyping, retry } = useChat();
  const chat = state.data.chats.find((x) => x.id === chatId) ?? base.chat;
  const messages = useMemo(() => state.data.messages[chatId] ?? [], [state.data.messages, chatId]);
  const frame = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [editing, setEditing] = useState<Message | null>(null);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const now = useNow(60_000);
  const pins = activePins(messages, now);

  const other = chat.kind === "dm" ? userById(chat.memberIds.find((id) => id !== me) ?? "charles") : null;
  const name = other ? other.name : chat.name;
  const glyph = initials(other ? other.fullName : chat.name);
  const tone = other ? other.tone : chat.tone ?? "graphite";

  const jumpTo = useCallback((id: string) => {
    const row = frame.current?.querySelector<HTMLElement>(`[data-message-id="${CSS.escape(id)}"]`);
    row?.scrollIntoView({ block: "center", behavior: "smooth" });
    setHighlighted(id);
    setTimeout(() => setHighlighted((h) => (h === id ? null : h)), 1200);
  }, []);

  const ui = useMemo(() => ({
    ...base,
    chat,
    openMedia: (m: Message, i: number | "all") => openMedia(base, m, i),
    jumpTo,
  }), [base, chat, jumpTo]);

  const onMenu = useCallback((message: Message, pos: BubblePos, bubble: HTMLElement, armed: boolean) => {
    const host = frame.current?.getBoundingClientRect();
    if (!host) return;
    const r = bubble.getBoundingClientRect();
    setMenu({
      message, pos, armed,
      rect: { top: r.top - host.top, left: r.left - host.left, width: r.width, height: r.height },
      bounds: { width: host.width, height: host.height },
    });
  }, []);

  const menuOn = useCallback((id: string) => {
    const bubble = frame.current?.querySelector<HTMLElement>(`[data-message-id="${CSS.escape(id)}"] [data-bubble]`);
    const m = messages.find((x) => x.id === id);
    if (bubble && m) onMenu(m, "single", bubble, false);
  }, [messages, onMenu]);
  const lastTheirs = [...messages].reverse().find((m) => m.authorId !== me && !m.deletedAt && m.kind !== "card");

  const pinWith = (m: Message) => {
    if (isPinned(m)) { togglePin(m); base.toast("Unpinned"); return; }
    base.openSheet(<PinSheet message={m} chatId={chatId} onClose={base.closeSheet} onPin={(forMs) => { togglePin(m, forMs); base.toast("Pinned"); }} />);
  };
  const openPins = () => base.openSheet(
    <PinnedSheet chatId={chatId} me={me} canPin onClose={base.closeSheet} onJump={jumpTo} onUnpin={(m) => togglePin(m)} />,
  );
  // Once the seed is in: pin two messages, and open the menu, as asked.
  const started = useRef(false);
  useEffect(() => {
    if (!state.hydrated || started.current) return;
    started.current = true;
    if (pinSome) {
      const texts = (state.data.messages[chatId] ?? []).filter((m) => m.kind === "text" && m.body && !m.deletedAt);
      texts.slice(-4, -2).forEach((m) => togglePin(m));
    }
    if (autoMenu && lastTheirs) {
      const id = lastTheirs.id;
      setTimeout(() => menuOn(id), 700);
    }
    if (sheet === "pinned") setTimeout(() => openPins(), 700);
    if (sheet === "pin" && lastTheirs) { const m = lastTheirs; setTimeout(() => pinWith(m), 700); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.hydrated]);

  // The thread's foot follows the composer, which grows as it opens (ChatView does the same).
  const composerWrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = composerWrap.current?.firstElementChild as HTMLElement | null;
    const host = frame.current;
    if (!el || !host) return;
    const ro = new ResizeObserver(() => host.style.setProperty("--composer-h", `${el.offsetHeight + 8}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, [composer]);

  const menuMessage = menu ? messages.find((m) => m.id === menu.message.id) ?? null : null;


  return (
    <ChatUiProvider value={ui}>
      <div ref={frame} className={k.frame} data-chat-screen data-composer={composer ? undefined : "off"} data-pins={pins.length ? "" : undefined}>
        <ChatHead glyph={glyph} tone={tone} photo={other?.photo ?? chat.photo} name={name} sub={chat.kind === "dm" ? "Online" : `${chat.memberIds.length} people`} />

        {pins.length > 0 && (
          <div className={k.pins}>
            <PinnedBar key={pins[0].id} pins={pins} me={me} group={chat.kind === "group"} onJump={jumpTo} onOpenList={openPins} />
          </div>
        )}

        <MessageList
          chatId={chatId}
          messages={messages}
          meId={me}
          isGroupChat={chat.kind === "group"}
          intro={{ title: name, subtitle: chat.kind === "dm" ? `You and ${name} are connected on NOD` : "", glyph, tone }}
          firstUnreadId={null}
          typingUsers={typingUsers(chatId)}
          hasEarlier={false}
          onLoadEarlier={() => {}}
        >
          {(row) => (
            <MessageRow
              {...row}
              highlighted={highlighted === row.message.id}
              focused={menu?.message.id === row.message.id}
              meId={me}
              isGroup={chat.kind === "group"}
              onReply={(m) => { setReplyTo(m); setEditing(null); }}
              onMenu={onMenu}
              onToggleReaction={toggleReaction}
              onShowReactions={(m) => base.openSheet(
                <ReactionSheet message={m} meId={me} onRemove={(e) => toggleReaction(m, e)} onClose={base.closeSheet} />,
              )}
              onShowReceipts={(m) => base.openSheet(<ReceiptSheet message={m} chat={chat} onClose={base.closeSheet} />)}
              onRetry={retry}
              onJumpTo={jumpTo}
            />
          )}
        </MessageList>

        {composer && <div className={styles.edgeBottom} />}
        {composer ? (
          <div ref={composerWrap}>
          <Composer
            chatId={`docs-${chatId}`}
            meId={me}
            members={base.members}
            placeholder={`Message ${name}`}
            replyTo={replyTo}
            editing={editing}
            onCancelReply={() => setReplyTo(null)}
            onCancelEdit={() => setEditing(null)}
            onSend={(body, attachments) => { send(chatId, body, { replyToId: replyTo?.id ?? null, attachments }); setReplyTo(null); }}
            onSaveEdit={(body) => { if (editing) editMessage(editing, body); setEditing(null); }}
            onTyping={(on) => setTyping(chatId, on)}
            onHint={(t) => base.toast(t)}
            onOpenAdd={() => base.openSheet(<AddSheet onClose={base.closeSheet} onPick={() => base.toast("Opens that card's builder")} />)}
            onQuick={() => base.toast("Opens that card's builder")}
            incoming={null}
          />
          </div>
        ) : lastTheirs && !menu && (
          <button type="button" className={`${styles.pillBtn} ${styles.glass} ${k.hint}`} onClick={() => menuOn(lastTheirs.id)}>
            Hold a message, or tap here
          </button>
        )}

        {menu && menuMessage && (
          <MessageOverlay
            message={menuMessage}
            isMine={menuMessage.authorId === me}
            pos={menu.pos}
            rect={menu.rect}
            bounds={menu.bounds}
            armed={menu.armed}
            meId={me}
            onClose={() => setMenu(null)}
            onReact={(emoji) => toggleReaction(menuMessage, emoji)}
            onReply={() => { setReplyTo(menuMessage); setEditing(null); }}
            onCopy={() => { void navigator.clipboard?.writeText(stripFormatting(menuMessage.body)).catch(() => {}); base.toast("Copied"); }}
            onEdit={() => { setEditing(menuMessage); setReplyTo(null); }}
            onPin={() => pinWith(menuMessage)}
            onSave={() => base.toast("Saved to Mind")}
            onTask={() => base.addTask({ title: stripFormatting(menuMessage.body).slice(0, 40) || "Task", assignee: null, due: null, fromMessageId: menuMessage.id })}
            onDelete={() => { deleteMessage(menuMessage); base.toast("Message deleted"); }}
            onForward={() => base.toast("Opens Forward to")}
            onSelect={() => base.toast("Starts choosing messages")}
            onRemind={() => base.toast("Opens Remind me about this")}
          />
        )}
      </div>
    </ChatUiProvider>
  );
}
