"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getPrefs } from "@/lib/chat/account";
import { initials } from "@/lib/chat/avatar";
import { stripFormatting } from "@/lib/chat/markdown";
import { htmlToMarkdown, markdownToHtml } from "@/lib/chat/richText";
import { releaseMedia, toAttachment, useMediaUrl } from "@/lib/chat/media";
import { canDictate, useDictation } from "@/lib/chat/dictation";
import { prepare as prepareDictation, sttStatus } from "@/lib/chat/stt";
import { localStorageAdapter } from "@/lib/chat/storage";
import { userById, type SendOpts } from "@/lib/chat/store";
import type { Attachment, Message, User } from "@/lib/chat/types";
import Avatar from "./Avatar";
import FileTypeIcon from "./FileTypeIcon";
import type { AddKind } from "./CardBuilders";
import {
  IconArrowUp, IconAt, IconBold, IconBullets, IconCheck, IconChecklist, IconClose, IconCode, IconDictate, IconHeading,
  IconItalic, IconLink, IconMic, IconNumbers, IconPlus, IconPoll, IconQuote, IconSticker, IconStrike, IconUnderline, IconUserGroup,
} from "./Icons";
import { StickerSheet } from "./Stickers";
import { RecordingBar, useRecorder, useVoiceGesture } from "./Voice";
import { getPermission, useOptionalChatUi } from "./ui";
import { useGlide } from "./useGlide";
import styles from "./chat.module.css";
import r from "./operation/radio.module.css";
import x from "./messaging.module.css";

const TYPING_IDLE_MS = 3000;
/** How often "typing" is said again while it goes on (others drop it after 5 s). */
const TYPING_REFRESH_MS = 2500;

type FormatKind = "bold" | "italic" | "underline" | "strike" | "heading" | "link" | "bullet" | "number" | "quote" | "code";
type Tool = { kind: FormatKind; label: string; glyph: React.ReactNode; sep?: boolean };

/** Slack's order: inline styles, then link, then block styles. */
const TOOLS: Tool[] = [
  { kind: "bold", label: "Bold", glyph: <IconBold size={18} /> },
  { kind: "italic", label: "Italic", glyph: <IconItalic size={18} /> },
  { kind: "underline", label: "Underline", glyph: <IconUnderline size={18} /> },
  { kind: "strike", label: "Strikethrough", glyph: <IconStrike size={18} /> },
  { kind: "heading", label: "Heading", glyph: <IconHeading size={18} /> },
  { kind: "link", label: "Link", glyph: <IconLink size={18} />, sep: true },
  { kind: "bullet", label: "Bulleted list", glyph: <IconBullets size={18} />, sep: true },
  { kind: "number", label: "Numbered list", glyph: <IconNumbers size={18} /> },
  { kind: "quote", label: "Quote", glyph: <IconQuote size={18} /> },
  { kind: "code", label: "Code", glyph: <IconCode size={18} /> },
];

/** Native editing commands keep undo/redo working for free. */
const COMMANDS: Partial<Record<FormatKind, string>> = {
  bold: "bold",
  italic: "italic",
  underline: "underline",
  strike: "strikeThrough",
  bullet: "insertUnorderedList",
  number: "insertOrderedList",
};

interface Props {
  chatId: string;
  meId: string;
  members: User[];
  placeholder: string;
  replyTo: Message | null;
  editing: Message | null;
  onCancelReply: () => void;
  onCancelEdit: () => void;
  onSend: (body: string, attachments: Attachment[], extra?: Pick<SendOpts, "voice" | "sticker">) => void;
  /** How many people @all reaches; left out in a direct chat, where there's nobody else. */
  everyone?: number;
  onSaveEdit: (body: string) => void;
  onTyping: (isTyping: boolean) => void;
  onHint: (text: string) => void;
  /** Opens the "Add to message" sheet. */
  onOpenAdd: () => void;
  /** Toolbar shortcuts straight into a flow (poll, checklist, reminder). */
  onQuick: (kind: AddKind) => void;
  /** Files chosen from the screen-level pickers (photos, camera, file). */
  incoming: { files: File[]; id: number } | null;
}

/** Composer tray chip; photos preview from local storage once saved. */
function AttachChip({ a, onRemove }: { a: Attachment; onRemove: () => void }) {
  const url = useMediaUrl(a);
  return (
    <span className={styles.attachChip}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {a.kind === "video" && a.poster ? <img src={a.poster} alt="" /> : a.kind === "image" && url ? <img src={url} alt="" /> : a.kind !== "image" && <FileTypeIcon name={a.name} mime={a.mime} size={22} />}
      {a.name.length > 16 ? `${a.name.slice(0, 16)}…` : a.name}
      <button onClick={onRemove} aria-label="Remove">×</button>
    </span>
  );
}

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function exec(command: string, value?: string) {
  // execCommand is deprecated but remains the only API that edits
  // contenteditable with native undo; every evergreen browser supports it.
  document.execCommand(command, false, value);
}

/**
 * A horizontally overflowing toolbar that can be dragged with a mouse (touch
 * already scrolls natively) and scrolled with a vertical wheel. A drag never
 * triggers the button it started on.
 */
/**
 * Any sideways row (this toolbar, Explore's shelves, Mind's shelves, a group's
 * channels): dragged with a mouse it glides with momentum and springs back at
 * the ends, the inbox chips' physics (useGlide). Touch scrolls natively.
 */
export function DragScroll({ className, children, sideWheel = true, glide = false, ...rest }: React.HTMLAttributes<HTMLDivElement> & {
  /** Turn a mouse wheel's up/down into sideways gliding. Only where nothing scrolls up and down around it (a toolbar);
   * inside a page that scrolls, it would move the row and the page at once. */
  sideWheel?: boolean;
  /** A row of cards: a throw lands on a card (touch has the browser's own snapping). */
  glide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useGlide(ref, [], { wheel: sideWheel, snap: glide });
  return (
    <div {...rest} ref={ref} className={className}>
      {children}
    </div>
  );
}

function closestIn(root: HTMLElement, node: Node | null, selector: string): HTMLElement | null {
  const el = node instanceof HTMLElement ? node : node?.parentElement ?? null;
  const hit = el?.closest<HTMLElement>(selector) ?? null;
  return hit && root.contains(hit) ? hit : null;
}

export default function Composer({
  chatId, meId, members, placeholder, replyTo, editing,
  onCancelReply, onCancelEdit, onSend, onSaveEdit, onTyping, onHint, onOpenAdd, onQuick, incoming, everyone,
}: Props) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const linkRange = useRef<Range | null>(null);
  const typingRef = useRef(false);
  const typingRefresh = useRef<ReturnType<typeof setInterval> | null>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [hasText, setHasText] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [dropping, setDropping] = useState(false);
  const [focused, setFocused] = useState(false);
  const [formatting, setFormatting] = useState(false);
  const [active, setActive] = useState<Set<FormatKind>>(() => new Set());
  const [mention, setMention] = useState<{ query: string; node: Text; offset: number } | null>(null);
  const [mentionIndex, setMentionIndex] = useState(0);
  const [linkUrl, setLinkUrl] = useState<string | null>(null);
  // Dictation into the draft: the text run being filled, and the space that goes before it.
  const ui = useOptionalChatUi();
  const dict = useDictation();
  const [listening, setListening] = useState(false);
  const listeningRef = useRef(false);
  const dictNode = useRef<Text | null>(null);
  const dictLead = useRef("");

  // Voice notes: held or hands-free, sent as a message of their own.
  const rec = useRecorder();
  const voice = useVoiceGesture({
    rec,
    allow: async () => {
      if (getPermission("microphone") === "granted") return { ok: true, asked: false };
      return { ok: ui ? await ui.ask("microphone") : true, asked: true };
    },
    onTake: (t) => {
      void toAttachment(t.file).then((a) => { if (a) onSend("", [a], { voice: { durationMs: t.durationMs, waveform: t.waveform } }); });
    },
    onHint,
  });
  const openStickers = () => ui?.openSheet(
    <StickerSheet onClose={ui.closeSheet} onSticker={(id, name) => onSend(name, [], { sticker: id })} onGif={(a) => onSend("", [a])} />,
  );

  const placeCaretAtEnd = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  };

  /** Writes a pending draft now instead of after the debounce. */
  const flushDraft = (el = editorRef.current) => {
    if (!draftTimer.current || !el) return;
    clearTimeout(draftTimer.current);
    draftTimer.current = null;
    localStorageAdapter.saveDraft(chatId, meId, htmlToMarkdown(el));
  };

  // The composer stays mounted across edit mode (so the attachment tray
  // survives); the editor swaps between the draft and the message being edited.
  const editId = editing?.id ?? null;
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    // Save the draft before the edited message's text replaces it.
    flushDraft();
    el.innerHTML = markdownToHtml(editing ? editing.body : localStorageAdapter.loadDraft(chatId, meId));
    setHasText(!!el.textContent?.trim());
    if (editing) placeCaretAtEnd();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId]);

  useEffect(() => {
    if (replyTo) placeCaretAtEnd();
  }, [replyTo]);

  // The parent passes a fresh onTyping each render; keyed on it, the cleanup
  // below would announce "stopped typing" on every re-render mid-sentence.
  const onTypingRef = useRef(onTyping);
  useEffect(() => { onTypingRef.current = onTyping; }, [onTyping]);

  const stopTyping = useCallback(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    if (typingRefresh.current) clearInterval(typingRefresh.current);
    typingRefresh.current = null;
    if (!typingRef.current) return;
    typingRef.current = false;
    onTypingRef.current(false);
  }, []);

  // Leaving the chat: stop typing, and keep whatever was typed in the last 250ms.
  // The editor is captured now: by the time this cleanup runs, React has already cleared the ref.
  useEffect(() => {
    const el = editorRef.current;
    return () => {
      stopTyping();
      flushDraft(el);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signalTyping = () => {
    // Fixing a sent message isn't writing a new one, so nobody hears about it.
    if (editing) return;
    if (!typingRef.current) {
      typingRef.current = true;
      onTypingRef.current(true);
      // Said again every few seconds while it goes on: others drop "typing" after 5 s without news.
      typingRefresh.current = setInterval(() => onTypingRef.current(true), TYPING_REFRESH_MS);
    }
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(stopTyping, TYPING_IDLE_MS);
  };

  /** Reads formatting at the caret for toolbar states, and any @mention in progress. */
  const syncCaret = useCallback(() => {
    const el = editorRef.current;
    const sel = window.getSelection();
    if (!el || !sel || !sel.rangeCount || !el.contains(sel.anchorNode)) return;
    const on = new Set<FormatKind>();
    (Object.keys(COMMANDS) as FormatKind[]).forEach((k) => {
      try { if (document.queryCommandState(COMMANDS[k]!)) on.add(k); } catch { /* unsupported */ }
    });
    if (closestIn(el, sel.anchorNode, "blockquote")) on.add("quote");
    if (closestIn(el, sel.anchorNode, "h1, h2, h3")) on.add("heading");
    if (closestIn(el, sel.anchorNode, "code")) on.add("code");
    if (closestIn(el, sel.anchorNode, "a")) on.add("link");
    setActive(on);

    const node = sel.anchorNode;
    if (sel.isCollapsed && node instanceof Text) {
      const m = /(?:^|\s)@([A-Za-z]*)$/.exec(node.data.slice(0, sel.anchorOffset));
      setMention(m ? { query: m[1], node, offset: sel.anchorOffset } : null);
    } else {
      setMention(null);
    }
  }, [setActive, setMention]);

  useEffect(() => {
    document.addEventListener("selectionchange", syncCaret);
    return () => document.removeEventListener("selectionchange", syncCaret);
  }, [syncCaret]);

  const afterEdit = () => {
    const el = editorRef.current;
    if (!el) return;
    // A cleared editor keeps a stray <br>; drop it so the placeholder returns.
    if (!el.textContent?.trim() && !el.querySelector("li, blockquote, code, img")) el.innerHTML = "";
    setHasText(!!el.textContent?.replace(/\u200B/g, "").trim());
    syncCaret();
    if (!editing) {
      if (draftTimer.current) clearTimeout(draftTimer.current);
      draftTimer.current = setTimeout(() => {
        draftTimer.current = null;
        localStorageAdapter.saveDraft(chatId, meId, htmlToMarkdown(el));
      }, 250);
    }
  };

  const toggleCode = () => {
    const el = editorRef.current!;
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    const code = closestIn(el, sel.anchorNode, "code");
    if (code) {
      code.replaceWith(document.createTextNode((code.textContent ?? "").replace(/\u200B/g, "")));
      return;
    }
    if (!sel.isCollapsed) {
      exec("insertHTML", `<code>${escapeHtml(sel.toString())}</code>\u200B`);
      return;
    }
    exec("insertHTML", "<code>\u200B</code>\u200B");
    const fresh = Array.from(el.querySelectorAll("code")).find((c) => c.textContent === "\u200B");
    if (fresh?.firstChild) {
      const r = document.createRange();
      r.setStart(fresh.firstChild, 1);
      r.collapse(true);
      sel.removeAllRanges();
      sel.addRange(r);
    }
  };

  const format = (kind: FormatKind) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    if (kind === "link") {
      const sel = window.getSelection();
      linkRange.current = sel && sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
      const a = closestIn(el, sel?.anchorNode ?? null, "a");
      setLinkUrl(a?.getAttribute("href") ?? "https://");
      return;
    }
    if (kind === "quote") {
      const sel = window.getSelection();
      exec("formatBlock", closestIn(el, sel?.anchorNode ?? null, "blockquote") ? "div" : "blockquote");
    } else if (kind === "heading") {
      const sel = window.getSelection();
      exec("formatBlock", closestIn(el, sel?.anchorNode ?? null, "h1, h2, h3") ? "div" : "h3");
    } else if (kind === "code") {
      toggleCode();
    } else {
      exec(COMMANDS[kind]!);
    }
    afterEdit();
  };

  const applyLink = (url: string) => {
    const el = editorRef.current;
    const range = linkRange.current;
    setLinkUrl(null);
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (range && sel) { sel.removeAllRanges(); sel.addRange(range); }
    const clean = url.trim();
    if (!/^https?:\/\/\S+\.\S+/.test(clean)) { afterEdit(); return; }
    if (sel && !sel.isCollapsed) exec("createLink", clean);
    else exec("insertHTML", `<a href="${escapeHtml(clean)}">${escapeHtml(clean.replace(/^https?:\/\//, ""))}</a>&nbsp;`);
    afterEdit();
  };

  const mentionCandidates: User[] = mention
    ? [
        ...(everyone && "all".startsWith(mention.query.toLowerCase()) ? [{ id: "@all", name: "all", fullName: "Everyone", tone: "graphite" as const }] : []),
        ...members.filter((m) => m.name.toLowerCase().startsWith(mention.query.toLowerCase())),
      ]
    : [];
  const showMentions = focused && mentionCandidates.length > 0;

  const insertMention = (user: User) => {
    if (!mention) return;
    const range = document.createRange();
    range.setStart(mention.node, mention.offset - mention.query.length - 1);
    range.setEnd(mention.node, mention.offset);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    exec("insertText", `@${user.name} `);
    setMention(null);
    setMentionIndex(0);
    afterEdit();
  };

  // Up to 10 files per message; anything over the size cap is skipped with a note.
  const addFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).slice(0, 10);
    const next = await Promise.all(list.map((f) => toAttachment(f)));
    const kept = next.filter((a): a is Attachment => !!a);
    if (kept.length < next.length) onHint("That’s too big: files go up to 100 MB, videos up to 200 MB.");
    setAttachments((prev) => [...prev, ...kept].slice(0, 10));
  };

  // The parent re-creates onHint every render; a ref keeps this effect keyed on files only.
  const hintRef = useRef(onHint);
  useEffect(() => { hintRef.current = onHint; }, [onHint]);

  useEffect(() => {
    if (!incoming) return;
    let live = true;
    void Promise.all(incoming.files.slice(0, 10).map((f) => toAttachment(f))).then((next) => {
      if (!live) return;
      const kept = next.filter((a): a is Attachment => !!a);
      if (kept.length < next.length) hintRef.current("That’s too big: files go up to 100 MB, videos up to 200 MB.");
      setAttachments((prev) => [...prev, ...kept].slice(0, 10));
    });
    return () => { live = false; };
  }, [incoming]);

  // Files still in the tray when the chat closes are never sent: free them.
  const trayRef = useRef(attachments);
  useEffect(() => { trayRef.current = attachments; }, [attachments]);
  useEffect(() => () => releaseMedia(trayRef.current.map((a) => a.id)), []);
  const removeAttachment = (id: string) => {
    releaseMedia([id]);
    setAttachments((prev) => prev.filter((x) => x.id !== id));
  };

  const clear = () => {
    // Sent or cancelled: dictation stops, and nothing it hears afterwards comes back.
    if (listeningRef.current) {
      listeningRef.current = false;
      dictNode.current = null;
      setListening(false);
      void dict.stop("");
    }
    const el = editorRef.current;
    if (el) el.innerHTML = "";
    setHasText(false);
    setActive(new Set());
  };

  const submit = () => {
    const el = editorRef.current;
    if (!el) return;
    const body = htmlToMarkdown(el);
    if (editing) {
      if (body.trim()) onSaveEdit(body.trim());
      clear();
      onCancelEdit();
      return;
    }
    if (!body.trim() && attachments.length === 0) return;
    onSend(body, attachments);
    clear();
    setAttachments([]);
    trayRef.current = [];
    if (draftTimer.current) clearTimeout(draftTimer.current);
    draftTimer.current = null;
    localStorageAdapter.saveDraft(chatId, meId, "");
    stopTyping();
    el.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // Enter that confirms an IME candidate (Japanese, Chinese, Korean) is not a send.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (showMentions) {
      if (e.key === "ArrowDown") { e.preventDefault(); setMentionIndex((i) => (i + 1) % mentionCandidates.length); return; }
      if (e.key === "ArrowUp") { e.preventDefault(); setMentionIndex((i) => (i - 1 + mentionCandidates.length) % mentionCandidates.length); return; }
      if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); insertMention(mentionCandidates[mentionIndex % mentionCandidates.length]); return; }
      if (e.key === "Escape") { e.preventDefault(); setMention(null); return; }
    }
    if (e.metaKey || e.ctrlKey) {
      const shortcut: Record<string, FormatKind> = { b: "bold", i: "italic", u: "underline", k: "link" };
      const kind = e.shiftKey && e.key.toLowerCase() === "x" ? "strike" : shortcut[e.key.toLowerCase()];
      if (kind) { e.preventDefault(); format(kind); return; }
    }
    // Touch keyboards have no Shift+Enter: there Return is a new line and the
    // send button sends, the way phone messengers work.
    const touchKeyboard = window.matchMedia?.("(pointer: coarse)").matches && !e.metaKey && !e.ctrlKey;
    // Settings → Chats: with "Return sends" off, Return is a new line and ⌘/Ctrl+Return sends.
    const returnSends = getPrefs(meId).enterToSend || e.metaKey || e.ctrlKey;
    if (e.key === "Enter" && (e.shiftKey || touchKeyboard || !returnSends)) {
      // A new paragraph continues lists and quotes; an empty item ends them.
      e.preventDefault();
      exec("insertParagraph");
      afterEdit();
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
      return;
    }
    if (e.key === "Escape") {
      if (formatting) setFormatting(false);
      else if (editing) onCancelEdit();
      else if (replyTo) onCancelReply();
    }
  };

  /* ---- dictation: what's said is appended to the draft, word by word ---- */

  const stopDictation = async () => {
    if (!listeningRef.current) return;
    listeningRef.current = false;
    setListening(false);
    const { text } = await dict.stop("");
    const node = dictNode.current;
    dictNode.current = null;
    const el = editorRef.current;
    if (!el || !node) return;
    if (text) {
      if (!el.contains(node)) el.appendChild(node);
      node.data = dictLead.current + text;
    }
    afterEdit();
    if (text) placeCaretAtEnd();
  };

  const dictate = async () => {
    if (listeningRef.current) return;
    if (!canDictate()) { onHint("Dictation isn’t available in this browser."); return; }
    // The on-device model downloads the first time (once); what's said meanwhile is written down when it's here.
    prepareDictation();
    if (sttStatus().state === "loading") onHint("Getting dictation ready on this device. Keep talking.");
    const granted = ui ? await ui.ask("microphone") : getPermission("microphone") !== "denied";
    const el = editorRef.current;
    if (!granted || !el || listeningRef.current) return;
    // The words go in after whatever is already typed, as one text run that grows as they're heard.
    const node = document.createTextNode("");
    dictLead.current = el.textContent?.replace(/\u200B/g, "").trim() ? " " : "";
    el.appendChild(node);
    dictNode.current = node;
    listeningRef.current = true;
    setListening(true);
    dict.start("", (text) => {
      const box = editorRef.current;
      if (!box || dictNode.current !== node) return;
      if (!box.contains(node)) box.appendChild(node);
      node.data = text ? dictLead.current + text : "";
      afterEdit();
      signalTyping();
    }, {
      simulate: false,
      // Silence or an error ended it: keep what was heard, stop listening.
      onEnd: () => { void stopDictation(); },
      onError: (code) => {
        if (code === "not-allowed" || code === "service-not-allowed") onHint("Microphone blocked. Allow it in your browser settings.");
        else if (code === "network") onHint("Couldn’t start dictation. Check your connection.");
        else if (code === "audio-capture") onHint("No microphone found.");
      },
    });
  };

  const hasContent = hasText || (attachments.length > 0 && !editing);
  const canSend = hasContent || !!editing;
  const expanded = focused || hasContent || formatting || !!replyTo || !!editing || linkUrl !== null;

  return (
    <div
      className={styles.composer}
      onDragOver={(e) => { e.preventDefault(); setDropping(true); }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setDropping(false); }}
      onDrop={(e) => {
        e.preventDefault();
        setDropping(false);
        if (e.dataTransfer.files.length) void addFiles(e.dataTransfer.files);
      }}
    >
      <input
        ref={fileRef}
        type="file"
        multiple
        hidden
        onChange={(e) => { if (e.target.files?.length) void addFiles(e.target.files); e.target.value = ""; }}
      />

      <div className={styles.composerRow}>
        <div className={`${styles.outsidePlus} ${expanded ? styles.tucked : ""}`}>
          <button
            className={`${styles.iconBtn} ${styles.glass}`}
            onClick={onOpenAdd}
            aria-label="Add to message"
            tabIndex={expanded ? -1 : 0}
          >
            <IconPlus />
          </button>
        </div>

        <div
          className={`${styles.field} ${styles.glassStrong} ${expanded ? styles.fieldOpen : ""} ${dropping ? styles.dropping : ""}`}
          data-composer-field
          onMouseDown={(e) => {
            // Taps on the card's chrome keep the caret (and selection) in the editor.
            const t = e.target as HTMLElement;
            if (!editorRef.current?.contains(t) && t.tagName !== "INPUT") e.preventDefault();
          }}
        >
          {showMentions && (
            <div className={`${styles.mentionPop} ${styles.glassStrong}`} role="listbox" id="mentions" aria-label="People to mention">
              {mentionCandidates.map((m, i) => (
                <button
                  key={m.id}
                  id={`mention-${i}`}
                  role="option"
                  aria-selected={i === mentionIndex}
                  className={`${styles.mentionItem} ${i === mentionIndex ? styles.mentionOn : ""}`}
                  onClick={() => insertMention(m)}
                >
                  {m.id === "@all" ? <span className={x.allIcon}><IconUserGroup size={16} /></span> : <Avatar glyph={initials(m.fullName)} tone={m.tone} photo={m.photo} size={28} shape="circle" />}
                  {m.fullName}
                  <span>{m.id === "@all" ? `@all · ${everyone} people` : `@${m.name}`}</span>
                </button>
              ))}
            </div>
          )}

          {linkUrl !== null && (
            <form
              className={`${styles.linkPop} ${styles.glassStrong}`}
              onSubmit={(e) => { e.preventDefault(); applyLink(linkUrl); }}
            >
              <IconLink size={16} />
              <input
                autoFocus
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); setLinkUrl(null); editorRef.current?.focus(); } }}
                onFocus={(e) => e.currentTarget.select()}
                aria-label="Link address"
                placeholder="https://"
              />
              <button type="submit" aria-label="Add link"><IconCheck size={16} /></button>
            </form>
          )}

          {editing ? (
            <div className={styles.fieldContext}>
              <div className={styles.fcText}>
                <b>Editing message</b>
                <span>{stripFormatting(editing.body)}</span>
              </div>
              <button onClick={() => { clear(); onCancelEdit(); }} aria-label="Cancel edit"><IconClose /></button>
            </div>
          ) : replyTo && (
            <div className={styles.fieldContext} key={replyTo.id}>
              <div className={styles.fcText}>
                <b>Replying to {replyTo.authorId === meId ? "yourself" : userById(replyTo.authorId).name}</b>
                <span>{replyTo.kind === "voice" ? "Voice message" : stripFormatting(replyTo.body) || "Attachment"}</span>
              </div>
              <button onClick={onCancelReply} aria-label="Cancel reply"><IconClose /></button>
            </div>
          )}

          {/* An edit changes text only; the tray waits for the next send. */}
          {attachments.length > 0 && !editing && (
            <div className={styles.attachTray}>
              {attachments.map((a) => (
                <AttachChip key={a.id} a={a} onRemove={() => removeAttachment(a.id)} />
              ))}
            </div>
          )}

          {rec.on && <RecordingBar rec={rec} voice={voice} />}
          <div className={styles.inputRow} style={rec.on ? { display: "none" } : undefined}>
            <div
              ref={editorRef}
              className={`${styles.input} ${styles.editor}`}
              contentEditable
              dir="auto"
              suppressContentEditableWarning
              role="textbox"
              aria-multiline="true"
              aria-controls={showMentions ? "mentions" : undefined}
              aria-activedescendant={showMentions ? `mention-${mentionIndex}` : undefined}
              aria-label={placeholder}
              data-placeholder={listening ? "Listening…" : placeholder}
              onFocus={() => { setFocused(true); syncCaret(); }}
              onBlur={() => { setFocused(false); setMention(null); }}
              onInput={() => { afterEdit(); signalTyping(); }}
              onKeyDown={onKeyDown}
              onPaste={(e) => {
                e.preventDefault();
                if (e.clipboardData.files.length) { void addFiles(e.clipboardData.files); return; }
                // Paste as plain text so foreign styles never leak into a message.
                exec("insertText", e.clipboardData.getData("text/plain"));
                afterEdit();
              }}
            />
            {!expanded && ui && (
              <button className={styles.micInline} onClick={openStickers} aria-label="Stickers and GIFs" title="Stickers and GIFs"><IconSticker size={20} /></button>
            )}
            {!expanded && (
              <button className={styles.micInline} style={{ touchAction: "none" }} {...voice.button} aria-label="Record a voice message" title="Hold to record, tap for hands-free">
                <IconMic size={19} />
              </button>
            )}
          </div>

          <div className={styles.toolbarWrap} aria-hidden={!expanded}>
            <div className={styles.toolbarInner}>
              <div className={styles.toolbar}>
                {formatting ? (
                  <DragScroll className={styles.toolSet} key="format" role="toolbar" aria-label="Text formatting">
                    <button className={`${styles.toolBtn} ${styles.toolClose}`} onClick={() => setFormatting(false)} aria-label="Close formatting">
                      <IconClose size={16} />
                    </button>
                    {TOOLS.map((t, i) => (
                      <span key={t.kind} className={styles.toolItem} style={{ ["--i" as string]: i }}>
                        {t.sep && <i className={styles.toolSep} />}
                        <button
                          className={`${styles.toolBtn} ${active.has(t.kind) ? styles.toolOn : ""}`}
                          onClick={() => format(t.kind)}
                          aria-label={t.label}
                          aria-pressed={active.has(t.kind)}
                          title={t.label}
                        >
                          {t.glyph}
                        </button>
                      </span>
                    ))}
                  </DragScroll>
                ) : (
                  <div className={styles.toolSet} key="main">
                    <button className={styles.toolBtn} onClick={onOpenAdd} aria-label="Add to message" tabIndex={expanded ? 0 : -1}>
                      <IconPlus size={19} />
                    </button>
                    <button className={`${styles.toolBtn} ${styles.toolAa}`} onClick={() => setFormatting(true)} aria-label="Show formatting" tabIndex={expanded ? 0 : -1}>
                      Aa
                    </button>
                    <button
                      className={styles.toolBtn}
                      onClick={() => { editorRef.current?.focus(); exec("insertText", "@"); afterEdit(); }}
                      aria-label="Mention someone"
                      tabIndex={expanded ? 0 : -1}
                    >
                      <IconAt size={18} />
                    </button>
                    <button
                      className={`${styles.toolBtn} ${listening ? r.micListening : ""}`}
                      onClick={() => void (listening ? stopDictation() : dictate())}
                      aria-label={listening ? "Stop dictation" : "Dictate"}
                      aria-pressed={listening}
                      title={listening ? "Listening… tap to stop" : "Dictate: talk, and it’s written down"}
                      tabIndex={expanded ? 0 : -1}
                    >
                      <IconDictate size={18} />
                    </button>
                    {ui && <button className={styles.toolBtn} onClick={openStickers} aria-label="Stickers and GIFs" title="Stickers and GIFs" tabIndex={expanded ? 0 : -1}><IconSticker size={19} /></button>}
                    <i className={styles.toolSep} />
                    <button className={styles.toolBtn} onClick={() => onQuick("poll")} aria-label="New poll" title="Poll" tabIndex={expanded ? 0 : -1}>
                      <IconPoll size={18} />
                    </button>
                    <button className={styles.toolBtn} onClick={() => onQuick("checklist")} aria-label="New checklist" title="Checklist" tabIndex={expanded ? 0 : -1}>
                      <IconChecklist size={18} />
                    </button>
                  </div>
                )}

                {/* Nothing written yet: the same spot records a voice message instead. */}
                {ui && !canSend && !replyTo && !formatting ? (
                  <button className={`${styles.sendBtn} ${styles.sendIdle} ${styles.sendMic}`} style={{ touchAction: "none" }} {...voice.button} aria-label="Record a voice message" title="Hold to record, tap for hands-free" tabIndex={expanded ? 0 : -1}>
                    <IconMic size={18} />
                  </button>
                ) : <button
                  className={`${styles.sendBtn} ${canSend ? "" : styles.sendIdle}`}
                  onClick={submit}
                  disabled={!canSend}
                  aria-label={editing ? "Save edit" : "Send"}
                  tabIndex={expanded ? 0 : -1}
                >
                  <IconArrowUp size={17} />
                </button>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
