"use client";

import { useDeferredValue, useMemo, useRef, useState, type ReactNode } from "react";
import { askChat, askChats, askMind, isQuestion, suggestedQuestions, type AskAnswer, type AskContext, type AskHit, type AskLine } from "@/lib/chat/ask";
import { initials } from "@/lib/chat/avatar";
import { goToChat } from "@/lib/chat/goto";
import { stripFormatting } from "@/lib/chat/markdown";
import { useMind } from "@/lib/chat/mind";
import { useChat, userById } from "@/lib/chat/store";
import type { Chat, Message } from "@/lib/chat/types";
import { IconArrowUp, IconCheck, IconChevron, IconClose, IconSearch } from "./Icons";
import { BlockView } from "./MindBlocks";
import Avatar from "./Avatar";
import { Sheet } from "./ui";
import styles from "./chat.module.css";
import a from "./askmind.module.css";

/**
 * Ask: a question in your own words, answered from your Mind or from one chat
 * (lib/chat/ask.ts). The answer is a sentence, then what it's from, each one
 * tap away. Nothing leaves the phone, and when nothing fits it says so.
 *
 * Three ways in: the Ask Mind sheet, and the search fields of Mind and of a
 * chat, which answer above their results.
 */
function useAskContext(): AskContext | null {
  const { me, state } = useChat();
  const { mind } = useMind(me);
  const { chats, messages, archive } = state.data;
  return useMemo(() => {
    if (!mind) return null;
    const known = new Set(chats.filter((c) => c.memberIds.includes(me)).flatMap((c) => c.memberIds));
    return { me, mind, chats, messages, archive, people: [...known].map((id) => userById(id)).filter(Boolean).map((u) => ({ id: u.id, name: u.name, fullName: u.fullName })) };
  }, [mind, chats, messages, archive, me]);
}

const said = (m: Message) => stripFormatting(m.body).replace(/\s+/g, " ").trim();

/** The answer: the sentence, a list when it is one, and what it's from. */
function Answer({ answer, onBlock, onMessage }: { answer: AskAnswer; onBlock: (id: string) => void; onMessage: (m: Message) => void }) {
  const { me } = useChat();
  const open = (h: AskHit | AskLine) => (h.block ? onBlock(h.block.id) : h.message && onMessage(h.message));
  const card = (h: AskHit) => {
    if (!h.block) {
      const u = userById(h.message!.authorId);
      return (
        <button key={h.key} className={a.message} onClick={() => open(h)}>
          <Avatar glyph={initials(u.fullName)} tone={u.tone} photo={u.photo} size={32} shape="circle" />
          <span className={a.messageText}>
            <b>{h.message!.authorId === me ? "You" : u.name}</b>
            <span>{h.message!.card || h.message!.attachments.length || !said(h.message!) ? h.name : said(h.message!)}</span>
            <small>{h.reason.split(" · ").slice(1).join(" · ")}</small>
          </span>
          <IconChevron size={15} />
        </button>
      );
    }
    return (
      <div
        key={h.key}
        role="button"
        tabIndex={0}
        className={a.hit}
        aria-label={`${h.name}. ${h.reason}`}
        onClick={() => open(h)}
        onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); open(h); } }}
      >
        {/* The card is for looking at here: its checkbox and links wait for the item's own page. */}
        <div className={a.card} inert><BlockView block={h.block} shape={h.block.kind === "chat" ? "tile" : "row"} onToggle={() => {}} /></div>
        <span className={a.why}>{h.reason}<IconChevron size={13} /></span>
      </div>
    );
  };
  const split = answer.sure && answer.hits.length > 1 && !/^\S*\d|\d (things?|items?|flashcards?|links?|notes?|books?|photos?|files?|messages?|reminders?)\b/.test(answer.lead);
  return (
    <div className={a.said}>
      <p className={a.lead}>{answer.lead}</p>
      {answer.hint && <p className={a.hint}>{answer.hint}</p>}
      {!!answer.lines?.length && (
        <div className={a.lines}>
          {answer.lines.map((l) => (
            <button key={l.key} className={a.line} onClick={() => open(l)}>
              <span className={`${a.tick} ${l.done ? a.ticked : ""}`} aria-hidden="true">{l.done && <IconCheck size={12} />}</span>
              <span className={a.lineText}><b>{l.text}</b>{l.sub && <small>{l.sub}</small>}</span>
              <IconChevron size={15} />
            </button>
          ))}
        </div>
      )}
      {split ? (
        <>
          {card(answer.hits[0])}
          <p className={styles.sheetLabel}>Also</p>
          {answer.hits.slice(1).map(card)}
        </>
      ) : answer.hits.map(card)}
    </div>
  );
}

/** Mind's search field, answering above what it finds. */
export function AskInline({ question, onOpen }: { question: string; onOpen: (blockId: string) => void }) {
  const ctx = useAskContext();
  const q = useDeferredValue(question.trim());
  const answer = useMemo(() => (ctx ? askMind(q, ctx) : null), [ctx, q]);
  if (!answer) return null;
  return <div className={a.inline} aria-live="polite"><Answer answer={answer} onBlock={onOpen} onMessage={(m) => goToChat(m.chatId, m.id)} /></div>;
}

/** A chat's search field: a few words are answered from the conversation (`always`: also a single word nothing contains). */
export function AskInChat({ question, chat, always, onJump }: { question: string; chat: Chat; always: boolean; onJump: (messageId: string) => void }) {
  const ctx = useAskContext();
  const q = useDeferredValue(question.trim());
  const several = /\S\s+\S/.test(q);
  const answer = useMemo(() => (ctx && (several || always) && q.length > 2 ? askChat(q, ctx, chat) : null), [ctx, q, chat, several, always]);
  if (!answer) return null;
  const empty = !answer.hits.length && !answer.lines?.length;
  if (empty && !(always && several)) return null;
  return (
    <div className={a.inChat}>
      <Answer answer={answer} onBlock={() => {}} onMessage={(m) => (m.chatId === chat.id ? onJump(m.id) : goToChat(m.chatId, m.id))} />
    </div>
  );
}

/**
 * Search chats, answering above its rows: any question, and a few words nothing
 * contains (`empty`) when there's an answer to them. `fallback` is what shows
 * when there is none ("No results").
 */
export function AskInInbox({ question, only, empty, onOpen, fallback }: {
  question: string;
  /** The chats of the filter that's on. */
  only?: string[];
  empty: boolean;
  onOpen: (blockId: string) => void;
  fallback?: ReactNode;
}) {
  const ctx = useAskContext();
  const q = useDeferredValue(question.trim());
  const asks = isQuestion(q);
  const key = only?.join(" ");
  const answer = useMemo(() => (ctx && (asks || (empty && /\S\s+\S/.test(q))) ? askChats(q, ctx, key === undefined ? undefined : key.split(" ")) : null), [ctx, q, asks, empty, key]);
  const found = !!answer && (answer.hits.length > 0 || !!answer.lines?.length);
  if (!answer || !(asks || (found && answer.sure))) return <>{fallback}</>;
  return <div className={a.inInbox} aria-live="polite"><Answer key={answer.lead} answer={answer} onBlock={onOpen} onMessage={(m) => goToChat(m.chatId, m.id)} /></div>;
}

export default function AskMind({ question = "", onClose, onOpen }: {
  /** Asked already: what was typed in search. */
  question?: string;
  onClose: () => void;
  /** Opens an item, once the sheet has gone. */
  onOpen: (blockId: string) => void;
}) {
  const ctx = useAskContext();
  const [text, setText] = useState(question);
  const [asked, setAsked] = useState(question);
  const field = useRef<HTMLInputElement>(null);
  const suggested = useMemo(() => (ctx ? suggestedQuestions(ctx) : []), [ctx]);
  const answer = useMemo(() => (ctx && asked ? askMind(asked, ctx) : null), [ctx, asked]);
  const ask = (q: string) => {
    setText(q);
    setAsked(q.trim());
    // The keyboard goes away, so the answer has the room.
    field.current?.blur();
  };
  const others = suggested.filter((q) => q !== asked);
  const works = !!answer && (answer.hits.length > 0 || !!answer.lines?.length);

  return (
    <Sheet title="Ask Mind" onClose={onClose}>
      {(close) => (
        <>
          <form className={a.field} onSubmit={(e) => { e.preventDefault(); if (text.trim()) ask(text); }}>
            <IconSearch size={17} />
            <input
              ref={field}
              data-autofocus={question ? undefined : true}
              value={text}
              onChange={(e) => { setText(e.target.value); if (!e.target.value) setAsked(""); }}
              placeholder="Ask about anything you saved"
              aria-label="Ask about anything in your Mind"
              enterKeyHint="search"
              autoComplete="off"
            />
            {text && <button type="button" className={styles.mindClear} onClick={() => { setText(""); setAsked(""); field.current?.focus(); }} aria-label="Clear the question"><IconClose size={14} /></button>}
            <button type="submit" className={a.go} disabled={!text.trim()} aria-label="Ask"><IconArrowUp size={17} /></button>
          </form>

          <div aria-live="polite" className={a.answer}>
            {answer && <Answer key={asked} answer={answer} onBlock={(id) => close(() => onOpen(id))} onMessage={(m) => close(() => { onClose(); goToChat(m.chatId, m.id); })} />}
          </div>

          {others.length > 0 && !works && (
            <>
              <p className={styles.sheetLabel}>Try asking</p>
              <div className={a.tries}>
                {others.map((q) => (
                  <button key={q} className={a.try} onClick={() => ask(q)}><span>{q}</span><IconChevron size={15} /></button>
                ))}
              </div>
            </>
          )}
          <p className={styles.sheetNote}>It looks through your Mind first, then your chats. Everything stays on this phone.</p>
        </>
      )}
    </Sheet>
  );
}
