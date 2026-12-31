"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { isOffline, sendMessage as apiSend } from "./api";
import { releaseMedia } from "./media";
import { reduceCardOp, tasksIn, unclaimedItems } from "./ops";
import { accountIds, addAccount, getPrefs, initAccounts } from "./account";
import { allPeople, enablePeople, personById, usePeopleVersion } from "./people";
import { ADMIN, addMember, canPost, cancelInvite, groupInfo, groupOf, invite, newGroupInfo, setMemberRoles, syncChannels } from "./groups";
import { findLink } from "./operation";
import { opDispatch } from "./opstore";
import { blockedAt, hasBlocked, useBlocked } from "./safety";
import { NET_CHANGED } from "./api";
import { activePins, isPinned, PIN_FOR_DEFAULT, PIN_LIMIT, pinMs } from "./pins";
import { buildSeedState, CHATS } from "./seed";
import { localStorageAdapter, readKey } from "./storage";
import {
  createBroadcastTransport, NULL_TRANSPORT, PRESENCE_INTERVAL_MS, PRESENCE_TIMEOUT_MS, samePeers, type Peer,
} from "./transport";
import type { Attachment, AvatarTone, Card, CardOp, Chat, ChatState, ChatTransport, DeliveryStatus, GroupLog, Message, MessagePin, TransportEvent } from "./types";

/**
 * One id per browsing context, fixed at module load — two tabs get different
 * ids, which is what presence needs. Generating it during render would be
 * impure; a ref would be read during render.
 */
const CLIENT_ID = typeof window === "undefined" ? "" : Math.random().toString(36).slice(2);
/** This tab's id (peers carry theirs): the tab with the smallest id drives shared simulations. */
export const clientId = CLIENT_ID;

const ME_KEY = "nod.chat.me";
const TYPING_TIMEOUT_MS = 5000;
const GROUP_WINDOW_MS = 5 * 60 * 1000;
const PAGE_SIZE = 4;

interface State {
  data: ChatState;
  typing: Record<string, Record<string, number>>;
  hydrated: boolean;
}

type Action =
  | { type: "hydrate"; data: ChatState }
  | { type: "append"; message: Message }
  | { type: "patch"; chatId: string; clientId: string; patch: Partial<Message> }
  | { type: "status"; chatId: string; messageId: string; status: DeliveryStatus; byUserId?: string; at?: number }
  | { type: "add-chat"; chat: Chat }
  | { type: "react"; chatId: string; messageId: string; emoji: string; userId: string; op: "add" | "remove" }
  | { type: "edit"; chatId: string; messageId: string; body: string; editedAt: number }
  | { type: "delete"; chatId: string; messageId: string; deletedAt: number }
  | { type: "restore"; chatId: string; message: Message }
  | { type: "hide"; chatId: string; messageIds: string[]; userId: string; hidden: boolean }
  | { type: "pin"; chatId: string; messageId: string; pinned: boolean; pin?: MessagePin }
  | { type: "card"; chatId: string; messageId: string; card: Card }
  | { type: "card-op"; chatId: string; messageId: string; op: CardOp }
  | { type: "load-earlier"; chatId: string }
  | { type: "typing"; chatId: string; userId: string; isTyping: boolean }
  | { type: "read-by"; chatId: string; messageIds: string[]; userId: string; at: number }
  | { type: "mark-read"; chatId: string; userId: string; at: number };

/** Maps one thread; returns the same state when nothing changed, so no-op events don't re-render or re-save. */
function mapMessages(state: State, chatId: string, fn: (m: Message) => Message): State {
  const list = state.data.messages[chatId];
  if (!list) return state;
  let changed = false;
  const next = list.map((m) => {
    const out = fn(m);
    if (out !== m) changed = true;
    return out;
  });
  if (!changed) return state;
  return {
    ...state,
    data: { ...state.data, messages: { ...state.data.messages, [chatId]: next } },
  };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "hydrate":
      return { ...state, data: action.data, hydrated: true };

    case "append": {
      const { chatId } = action.message;
      const list = state.data.messages[chatId] ?? [];
      if (list.some((m) => m.clientId === action.message.clientId)) return state;
      return {
        ...state,
        data: { ...state.data, messages: { ...state.data.messages, [chatId]: [...list, action.message] } },
      };
    }

    case "patch":
      return mapMessages(state, action.chatId, (m) =>
        m.clientId === action.clientId ? { ...m, ...action.patch } : m,
      );

    case "status":
      return mapMessages(state, action.chatId, (m) => {
        if (m.id !== action.messageId) return m;
        // Never walk a status backwards (a late `delivered` must not undo `read`).
        const order: DeliveryStatus[] = ["failed", "pending", "sent", "delivered", "read"];
        const next = order.indexOf(action.status) > order.indexOf(m.status) ? { ...m, status: action.status } : m;
        // Receipts are per person; the message status is the best of them.
        if (action.status === "read" && action.byUserId && action.byUserId !== m.authorId && !m.readBy?.[action.byUserId]) {
          return { ...next, readBy: { ...(m.readBy ?? {}), [action.byUserId]: action.at ?? Date.now() } };
        }
        return next;
      });

    case "react":
      return mapMessages(state, action.chatId, (m) => {
        if (m.id !== action.messageId) return m;
        const reactions = m.reactions.map((r) => ({ ...r, userIds: [...r.userIds] }));
        const existing = reactions.find((r) => r.emoji === action.emoji);
        if (action.op === "add") {
          if (existing) {
            if (!existing.userIds.includes(action.userId)) existing.userIds.push(action.userId);
          } else {
            reactions.push({ emoji: action.emoji, userIds: [action.userId] });
          }
        } else if (existing) {
          existing.userIds = existing.userIds.filter((id) => id !== action.userId);
        }
        return { ...m, reactions: reactions.filter((r) => r.userIds.length > 0) };
      });

    case "edit":
      return mapMessages(state, action.chatId, (m) =>
        m.id === action.messageId
          ? {
              ...m,
              editHistory: [...m.editHistory, { body: m.body, editedAt: m.editedAt ?? m.createdAt }],
              body: action.body,
              editedAt: action.editedAt,
            }
          : m,
      );

    case "delete":
      // Nothing of the old message survives in storage: not its text, earlier versions or card.
      return mapMessages(state, action.chatId, (m) =>
        m.id === action.messageId && !m.deletedAt
          ? { ...m, deletedAt: action.deletedAt, body: "", attachments: [], editHistory: [], reactions: [], card: undefined, pinned: false, sticker: undefined, waveform: undefined }
          : m,
      );

    case "restore":
      return mapMessages(state, action.chatId, (m) => (m.id === action.message.id ? action.message : m));

    case "hide": {
      const ids = new Set(action.messageIds);
      return mapMessages(state, action.chatId, (m) => {
        const had = m.hiddenFor?.includes(action.userId) ?? false;
        if (!ids.has(m.id) || had === action.hidden) return m;
        return { ...m, hiddenFor: action.hidden ? [...(m.hiddenFor ?? []), action.userId] : m.hiddenFor?.filter((u) => u !== action.userId) };
      });
    }

    case "pin":
      return mapMessages(state, action.chatId, (m) =>
        m.id === action.messageId ? { ...m, pinned: action.pinned, pin: action.pinned ? action.pin : undefined } : m,
      );

    case "add-chat": {
      // Upsert: a group edited in one tab (name, roles, members) replaces the old copy everywhere.
      const known = state.data.chats.find((c) => c.id === action.chat.id);
      if (known && JSON.stringify(known) === JSON.stringify(action.chat)) return state;
      return {
        ...state,
        data: {
          ...state.data,
          chats: known ? state.data.chats.map((c) => (c.id === action.chat.id ? action.chat : c)) : [...state.data.chats, action.chat],
          messages: { ...state.data.messages, [action.chat.id]: state.data.messages[action.chat.id] ?? [] },
        },
      };
    }

    case "card":
      return mapMessages(state, action.chatId, (m) => (m.id === action.messageId ? { ...m, card: action.card } : m));

    case "card-op":
      return mapMessages(state, action.chatId, (m) => {
        if (m.id !== action.messageId || !m.card) return m;
        const card = reduceCardOp(m.card, action.op);
        return card === m.card ? m : { ...m, card };
      });

    case "load-earlier": {
      const pool = state.data.archive[action.chatId] ?? [];
      if (!pool.length) return state;
      const page = pool.slice(-PAGE_SIZE);
      return {
        ...state,
        data: {
          ...state.data,
          archive: { ...state.data.archive, [action.chatId]: pool.slice(0, -PAGE_SIZE) },
          messages: {
            ...state.data.messages,
            // Sorted, so an older seeded or synced message never lands out of order.
            [action.chatId]: [...page, ...(state.data.messages[action.chatId] ?? [])].sort((a, b) => a.createdAt - b.createdAt),
          },
        },
      };
    }

    case "typing": {
      const forChat = { ...(state.typing[action.chatId] ?? {}) };
      if (action.isTyping) forChat[action.userId] = Date.now();
      else delete forChat[action.userId];
      return { ...state, typing: { ...state.typing, [action.chatId]: forChat } };
    }

    case "read-by": {
      // Receipts are per person; the message status is the best of them.
      const ids = new Set(action.messageIds);
      return mapMessages(state, action.chatId, (m) =>
        ids.has(m.id) && m.authorId !== action.userId && !m.readBy?.[action.userId]
          ? { ...m, status: m.status === "failed" ? m.status : "read", readBy: { ...(m.readBy ?? {}), [action.userId]: action.at } }
          : m,
      );
    }

    case "mark-read":
      return {
        ...state,
        data: { ...state.data, lastReadAt: { ...state.data.lastReadAt, [readKey(action.chatId, action.userId)]: action.at } },
      };

    default:
      return state;
  }
}

function autoReply(text: string): string {
  const t = text.toLowerCase();
  if (t.includes("review") || t.includes("look")) return "Appreciate it — no rush though.";
  if (t.includes("thanks") || t.includes("thank")) return "Anytime 🙂";
  if (t.includes("call") || t.includes("meet")) return "Works for me, I'll send an invite.";
  const pool = ["Sounds good.", "Got it, thank you!", "Perfect, talk soon.", "👍", "Makes sense to me."];
  return pool[Math.floor(Math.random() * pool.length)];
}

/** A second voice in a group: short, the way people pile on. */
function chimeIn(): string {
  const pool = ["+1", "Same here.", "Agreed 👍", "Count me in.", "Nice one 🙌"];
  return pool[Math.floor(Math.random() * pool.length)];
}

interface ChatContextValue {
  state: State;
  me: string;
  setMe: (id: string) => void;
  /** Other tabs, and who is signed in to each. */
  peers: Peer[];
  /** Whether another tab is signed in as this person (so a real human answers, not the simulation). */
  isOnline: (userId: string) => boolean;
  /** When the signed-in person last read a chat (ms, 0 if never). */
  lastReadAt: (chatId: string) => number;
  /** True once a save failed (storage full or blocked); changes since then live only in this tab. */
  saveFailed: boolean;
  send: (chatId: string, body: string, opts?: SendOpts) => void;
  /** Sends messages on to other chats, oldest first (text, photos, voice, stickers and location cards; other cards go as their summary). */
  forward: (messages: Message[], chatIds: string[]) => void;
  /** Sends a structured message; `summary` is what previews and quotes show. Returns its id. */
  sendCard: (chatId: string, card: Card, summary: string) => string;
  /** A message from a simulated person (someone with no tab of their own): text, or a card with `body` as its summary. */
  postAs: (chatId: string, authorId: string, body: string, card?: Card) => string;
  /** Creates a group (with #general) run by the current user, invites people to it, and returns it. */
  createGroup: (input: NewGroup) => Chat;
  /** Applies an edit to a group (see lib/chat/groups.ts) and brings its channels in line, here and in every tab. */
  updateGroup: (groupId: string, edit: (group: Chat) => Chat) => void;
  /** Invites people (who take group invites) to a group; returns how many were invited. */
  inviteToGroup: (groupId: string, userIds: string[]) => number;
  /** The signed-in person's answer to an invitation. */
  respondInvite: (groupId: string, accept: boolean) => void;
  /** Joins through an invite link's code: the group, "dead" when no group has that link any more, "removed" when an admin took you out of it. */
  joinByCode: (code: string) => Chat | "dead" | "removed";
  /** The direct chat with someone, started if there isn't one yet. */
  openDm: (userId: string) => Chat;
  /** Changes when anyone's profile does (name, photo…), so views that show people re-render. */
  peopleVersion: string;
  /** Replaces a card's state (votes, ticks, RSVPs…) and syncs it. */
  updateCard: (message: Message, update: (card: Card) => Card) => void;
  /** Applies one change to a shared card (plans, bills, projects) here and in every tab. */
  cardOp: (message: Message, op: CardOp) => void;
  retry: (message: Message) => void;
  toggleReaction: (message: Message, emoji: string) => void;
  editMessage: (message: Message, body: string) => void;
  /** Deletes for everyone. The returned function puts it back as it was; its media is only released once undo has passed. */
  deleteMessage: (message: Message) => () => void;
  /** Deletes for the signed-in person only; returns the undo. */
  hideMessages: (messages: Message[]) => () => void;
  /** Pins for `forMs` (or unpins). A fourth pin in a chat takes the oldest one's place. */
  togglePin: (message: Message, forMs?: number) => void;
  loadEarlier: (chatId: string) => void;
  hasEarlier: (chatId: string) => boolean;
  setTyping: (chatId: string, isTyping: boolean) => void;
  typingUsers: (chatId: string) => string[];
  /** Marks everything in the chat read by the signed-in person, sending receipts once per message. */
  markRead: (chatId: string) => void;
}

export interface SendOpts {
  replyToId?: string | null;
  attachments?: Attachment[];
  /** A voice note: the sound is the first attachment. */
  voice?: { durationMs: number; waveform: number[] };
  /** A sticker or GIF, by id; `body` is its name. */
  sticker?: string;
  forwarded?: boolean;
}

/** How long a deleted message can be brought back; its photos and files stay on the phone until then. */
export const UNDO_MS = 6000;

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export interface NewGroup { name: string; description: string; tone: AvatarTone; photo?: string; invite: string[] }

/** What an edit to a group changed, as lines for its thread. */
function groupChanges(prev: Chat, next: Chat, by: string): GroupLog[] {
  const at = Date.now();
  const before = groupInfo(prev);
  const after = groupInfo(next);
  const line = (l: Omit<GroupLog, "id" | "at" | "by"> & { by?: string }): GroupLog => ({ id: newId(), at, by, ...l });
  const out: GroupLog[] = [];
  for (const u of next.memberIds.filter((x) => !prev.memberIds.includes(x))) {
    const asked = before.invites.find((i) => i.userId === u);
    out.push(asked ? line({ kind: "added", by: asked.by, who: u }) : line({ kind: "joined", by: u }));
  }
  for (const u of prev.memberIds.filter((x) => !next.memberIds.includes(x))) out.push(u === by ? line({ kind: "left" }) : line({ kind: "removed", who: u }));
  if (prev.name !== next.name) out.push(line({ kind: "renamed", value: next.name }));
  if (prev.photo !== next.photo && next.photo) out.push(line({ kind: "photo" }));
  for (const u of next.memberIds) {
    const had = (before.memberRoles[u] ?? []).includes(ADMIN) || before.createdBy === u;
    if (!had && (after.memberRoles[u] ?? []).includes(ADMIN) && prev.memberIds.includes(u)) out.push(line({ kind: "admin", who: u }));
  }
  return out;
}

/** A plain text message, for simulated people. */
function textFrom(chatId: string, authorId: string, body: string): Message {
  const id = `sim-${newId()}`;
  return {
    id, clientId: id, chatId, authorId, kind: "text", body, createdAt: Date.now(), status: "delivered", reactions: [],
    replyToId: null, editedAt: null, editHistory: [], pinned: false, deletedAt: null, attachments: [],
  };
}
const HELLOS = ["Thanks for the invite 👋", "Hi everyone!", "Happy to be here 🙌", "Hey all, thanks for adding me"];

const ChatContext = createContext<ChatContextValue | null>(null);

/** Lets the page around the prototype react to activity inside it (see StageField). */
function signal(dir: "out" | "in") {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("nod:activity", { detail: { dir } }));
}

/** A little hand-drawn smiley, for simulated doodle replies. */
function smiley(): number[][] {
  const ring: number[] = [];
  for (let a = 0; a <= Math.PI * 2 + 0.01; a += Math.PI / 16) ring.push(+(230 + Math.cos(a) * 34).toFixed(1), +(150 + Math.sin(a) * 34).toFixed(1));
  const smile: number[] = [];
  for (let a = 0.2 * Math.PI; a <= 0.8 * Math.PI + 0.01; a += Math.PI / 14) smile.push(+(230 + Math.cos(a) * 20).toFixed(1), +(152 + Math.sin(a) * 18).toFixed(1));
  return [ring, [218, 140, 218.5, 141], [242, 140, 242.5, 141], smile];
}

/**
 * `sandbox` (the design docs): starts from the seed every time, never reads or
 * saves localStorage and never talks to other tabs, so playing with a demo
 * can't touch someone's real prototype data.
 */
export function ChatProvider({ children, sandbox = false }: { children: ReactNode; sandbox?: boolean }) {
  const [state, dispatch] = useReducer(reducer, null, (): State => ({
    data: buildSeedState(),
    typing: {},
    hydrated: false,
  }));

  const [me, setMeState] = useState("me");
  const [peers, setPeers] = useState<Peer[]>([]);
  const [saveFailed, setSaveFailed] = useState(false);
  // Opened after mount and closed on unmount; until then publishes are dropped.
  const transport = useRef<ChatTransport>(NULL_TRANSPORT);
  const typingTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  // Heartbeat times live here; `peers` only changes when someone arrives or leaves.
  const peerSeen = useRef(new Map<string, Peer>());
  // Long-lived subscriptions read the current identity without re-subscribing.
  const meRef = useRef(me);
  const peersRef = useRef(peers);
  // Timers, subscriptions and child effects must read the freshest state, not
  // the snapshot captured when they were scheduled. A layout effect updates it
  // before any passive effect (ChatView's markRead among them) runs.
  const latest = useRef(state.data);
  useLayoutEffect(() => {
    meRef.current = me;
    peersRef.current = peers;
    latest.current = state.data;
  }, [me, peers, state.data]);

  /** A timeout that is cleared if the provider unmounts first. */
  const later = useCallback((fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      timers.current.delete(t);
      fn();
    }, ms);
    timers.current.add(t);
  }, []);
  useEffect(() => {
    const pending = timers.current;
    const typing = typingTimers.current;
    return () => {
      pending.forEach(clearTimeout);
      pending.clear();
      Object.values(typing).forEach(clearTimeout);
    };
  }, []);

  // Identity is per-tab so two tabs can hold a real conversation with each other.
  // `?as=charles` signs a fresh tab in as someone else (the "second window"
  // link uses it). Read after mount rather than in a lazy initializer: the
  // prerendered HTML always says "me", so reading it during render would
  // hydrate mismatched markup.
  // Signed-in accounts belong to the device (this browser); a tab uses one of them.
  const [peopleReady, setPeopleReady] = useState(false);
  useEffect(() => {
    enablePeople();
    let id: string | null = null;
    try {
      const url = new URL(window.location.href);
      const as = url.searchParams.get("as");
      if (as && allPeople().some((u) => u.id === as)) {
        id = as;
        window.sessionStorage.setItem(ME_KEY, as);
        addAccount(as);
        url.searchParams.delete("as");
        window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
      } else {
        id = window.sessionStorage.getItem(ME_KEY);
      }
    } catch {
      // ignore
    }
    initAccounts(id);
    const signedIn = accountIds();
    // Logged out of this identity elsewhere: fall back to another one on the device.
    if (!id || !signedIn.includes(id)) id = signedIn[0] ?? null;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (id) setMeState(id);
    setPeopleReady(true);
  }, []);
  const peopleVersion = usePeopleVersion();

  /** Signs this tab in as someone; they join the device's accounts if they weren't there. */
  const setMe = useCallback((id: string) => {
    addAccount(id);
    setMeState(id);
    try {
      window.sessionStorage.setItem(ME_KEY, id);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    dispatch({ type: "hydrate", data: (sandbox ? null : localStorageAdapter.load()) ?? buildSeedState() });
  }, [sandbox]);

  useEffect(() => {
    if (!state.hydrated || sandbox) return;
    const ok = localStorageAdapter.save(state.data);
    // Surfaced once, so the page can say changes won't survive a reload.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaveFailed((was) => was || !ok);
  }, [state.data, state.hydrated, sandbox]);

  const publish = useCallback((event: TransportEvent) => transport.current.publish(event), []);

  const clearTypingLater = useCallback((chatId: string, userId: string) => {
    const key = `${chatId}:${userId}`;
    clearTimeout(typingTimers.current[key]);
    typingTimers.current[key] = setTimeout(
      () => dispatch({ type: "typing", chatId, userId, isTyping: false }),
      TYPING_TIMEOUT_MS,
    );
  }, []);

  const chatOf = useCallback(
    (chatId: string) => latest.current.chats.find((c) => c.id === chatId) ?? CHATS.find((c) => c.id === chatId),
    [],
  );

  // Realtime: one channel per tab, plus presence. Every tab stores every
  // event (localStorage is shared, the way a server would be); what each
  // person sees is filtered by chat membership in the UI.
  useEffect(() => {
    if (sandbox) return;
    const t = createBroadcastTransport();
    transport.current = t;

    const syncPeers = () => {
      const now = Date.now();
      for (const [id, p] of peerSeen.current) if (now - p.at >= PRESENCE_TIMEOUT_MS) peerSeen.current.delete(id);
      const next = [...peerSeen.current.values()].sort((a, b) => a.clientId.localeCompare(b.clientId));
      setPeers((prev) => (samePeers(prev, next) ? prev : next));
    };

    const unsubscribe = t.subscribe((event) => {
      switch (event.type) {
        case "message": {
          const m = event.message;
          // Sent by this same person from another tab: show it as-is, no receipts.
          const own = m.authorId === meRef.current;
          // From someone I blocked, in our own chat: kept (as a server would), but no receipt and nothing to see.
          if (!own && hasBlocked(meRef.current, m.authorId) && chatOf(m.chatId)?.kind === "dm") {
            dispatch({ type: "append", message: m });
            break;
          }
          dispatch({ type: "append", message: own ? m : { ...m, status: "delivered" } });
          if (own || !chatOf(m.chatId)?.memberIds.includes(meRef.current)) break;
          signal("in");
          dispatch({ type: "typing", chatId: m.chatId, userId: m.authorId, isTyping: false });
          // Acknowledge receipt; ChatView marks it read if the chat is on screen.
          t.publish({ type: "status", chatId: m.chatId, messageId: m.id, status: "delivered", byUserId: meRef.current });
          break;
        }
        case "status":
          dispatch({ type: "status", chatId: event.chatId, messageId: event.messageId, status: event.status, byUserId: event.byUserId, at: Date.now() });
          break;
        case "read-by":
          dispatch({ type: "read-by", chatId: event.chatId, messageIds: event.messageIds, userId: event.userId, at: event.at });
          break;
        case "chat":
          // Known right away, so a message that follows in the same tick passes the membership check.
          latest.current = {
            ...latest.current,
            chats: latest.current.chats.some((c) => c.id === event.chat.id)
              ? latest.current.chats.map((c) => (c.id === event.chat.id ? event.chat : c))
              : [...latest.current.chats, event.chat],
          };
          dispatch({ type: "add-chat", chat: event.chat });
          break;
        case "typing":
          if (event.userId === meRef.current) return;
          dispatch({ type: "typing", chatId: event.chatId, userId: event.userId, isTyping: event.isTyping });
          if (event.isTyping) clearTypingLater(event.chatId, event.userId);
          break;
        case "reaction":
          // Adding and removing are idempotent, so this person's other tabs apply theirs too.
          dispatch({
            type: "react",
            chatId: event.chatId,
            messageId: event.messageId,
            emoji: event.emoji,
            userId: event.userId,
            op: event.op,
          });
          break;
        case "edit":
          dispatch({
            type: "edit",
            chatId: event.chatId,
            messageId: event.messageId,
            body: event.body,
            editedAt: event.editedAt,
          });
          break;
        case "delete": {
          // The tab that deleted it clears its photos and files, once Undo has passed.
          dispatch({
            type: "delete",
            chatId: event.chatId,
            messageId: event.messageId,
            deletedAt: event.deletedAt,
          });
          break;
        }
        case "restore":
          dispatch({ type: "restore", chatId: event.chatId, message: event.message });
          break;
        case "hide":
          dispatch({ type: "hide", chatId: event.chatId, messageIds: event.messageIds, userId: event.userId, hidden: event.hidden });
          break;
        case "pin":
          dispatch({
            type: "pin",
            chatId: event.chatId,
            messageId: event.messageId,
            pinned: event.pinned,
            pin: event.pin,
          });
          break;
        case "card":
          dispatch({ type: "card", chatId: event.chatId, messageId: event.messageId, card: event.card });
          break;
        case "card-op":
          dispatch({ type: "card-op", chatId: event.chatId, messageId: event.messageId, op: event.op });
          break;
        case "presence":
          if (event.clientId === CLIENT_ID) return;
          peerSeen.current.set(event.clientId, { clientId: event.clientId, userId: event.userId, at: event.at });
          syncPeers();
          break;
        case "presence-bye":
          peerSeen.current.delete(event.clientId);
          syncPeers();
          break;
      }
    });

    // Presence heartbeat — drives whether the simulated members are needed.
    const beat = () => t.publish({ type: "presence", clientId: CLIENT_ID, userId: meRef.current, at: Date.now() });
    beat();
    const interval = setInterval(() => {
      beat();
      syncPeers();
    }, PRESENCE_INTERVAL_MS);
    const bye = () => t.publish({ type: "presence-bye", clientId: CLIENT_ID });
    window.addEventListener("pagehide", bye);

    return () => {
      clearInterval(interval);
      window.removeEventListener("pagehide", bye);
      bye();
      unsubscribe();
      t.close();
      transport.current = NULL_TRANSPORT;
    };
  }, [chatOf, clearTypingLater, sandbox]);

  // Switching identity announces the new person straight away.
  useEffect(() => {
    publish({ type: "presence", clientId: CLIENT_ID, userId: me, at: Date.now() });
  }, [me, publish]);

  /** Someone other than me who is in this chat has a tab open, so they answer for themselves. */
  const memberOnline = useCallback(
    (chatId: string) => {
      const members = chatOf(chatId)?.memberIds ?? [];
      return peersRef.current.some((p) => p.userId !== meRef.current && members.includes(p.userId));
    },
    [chatOf],
  );

  /** Applies a receipt here and in every other tab. */
  const receipt = useCallback(
    (chatId: string, messageId: string, status: DeliveryStatus, byUserId: string) => {
      // Someone who turned read receipts off only ever shows as "delivered".
      if (status === "read" && !getPrefs(byUserId).readReceipts) status = "delivered";
      dispatch({ type: "status", chatId, messageId, status, byUserId, at: Date.now() });
      publish({ type: "status", chatId, messageId, status, byUserId });
    },
    [publish],
  );

  // Simulated members act through the same events a real tab would send, so
  // this person's other tabs see the replies too.
  const simulate = useCallback(
    (sent: Message) => {
      const chat = chatOf(sent.chatId);
      // In a channel, only someone who may post there answers (nobody, in an admins-only channel run by you).
      const group = chat?.kind === "group" ? groupOf(latest.current.chats, chat) : null;
      const info = group ? groupInfo(group) : null;
      const channel = info?.channels.find((c) => c.id === sent.chatId);
      const others = chat ? chat.memberIds.filter((id) => id !== sent.authorId) : ["charles"];
      const posters = info && channel ? others.filter((id) => canPost(info, channel, id)) : others;
      const counterpart = posters[0];
      if (!counterpart) {
        others.forEach((uid, i) => later(() => receipt(sent.chatId, sent.id, "read", uid), 1400 + i * 1300));
        return;
      }
      const typing = (userId: string, isTyping: boolean) => {
        dispatch({ type: "typing", chatId: sent.chatId, userId, isTyping });
        publish({ type: "typing", chatId: sent.chatId, userId, isTyping });
        if (isTyping) clearTypingLater(sent.chatId, userId);
      };
      const answer = (authorId: string, body: string) => {
        typing(authorId, false);
        const id = `sim-${newId()}`;
        const reply: Message = {
          id,
          clientId: id,
          chatId: sent.chatId,
          authorId,
          kind: "text",
          body,
          createdAt: Date.now(),
          status: "delivered",
          reactions: [],
          replyToId: null,
          editedAt: null,
          editHistory: [],
          pinned: false,
          deletedAt: null,
          attachments: [],
        };
        dispatch({ type: "append", message: reply });
        publish({ type: "message", message: reply });
        signal("in");
        receipt(sent.chatId, sent.id, "read", authorId);
      };

      later(() => receipt(sent.chatId, sent.id, "delivered", counterpart), 700);
      later(() => typing(counterpart, true), 1200);
      later(() => answer(counterpart, autoReply(sent.body)), 2600);
      // In a group, two more start typing while the first answers: one chimes in, the other thinks better of it.
      const [second, third] = chat?.kind === "group" ? posters.slice(1).sort(() => Math.random() - 0.5) : [];
      if (second) {
        later(() => typing(second, true), 1700);
        later(() => answer(second, chimeIn()), 4200);
      }
      if (third) {
        later(() => typing(third, true), 2200);
        later(() => typing(third, false), 3600);
      }
      // In a group, everyone else reads it too, one by one.
      (chat?.memberIds ?? [])
        .filter((id) => id !== sent.authorId && id !== counterpart && id !== second)
        .forEach((uid, i) => later(() => receipt(sent.chatId, sent.id, "read", uid), 3400 + i * 1300));
    },
    [chatOf, clearTypingLater, later, publish, receipt],
  );

  /** In a direct chat with someone who blocked me: it goes out, and nothing ever comes back. */
  const shutOut = useCallback((chatId: string) => {
    const c = chatOf(chatId);
    return c?.kind === "dm" && c.memberIds.some((u) => u !== meRef.current && hasBlocked(u, meRef.current));
  }, [chatOf]);

  const send = useCallback<ChatContextValue["send"]>(
    (chatId, body, opts) => {
      const trimmed = body.trim();
      if (!trimmed && !opts?.attachments?.length) return;
      const id = newId();
      const optimistic: Message = {
        id,
        clientId: id,
        chatId,
        authorId: meRef.current,
        kind: opts?.voice ? "voice" : opts?.sticker ? "sticker" : "text",
        body: trimmed,
        createdAt: Date.now(),
        status: "pending",
        reactions: [],
        replyToId: opts?.replyToId ?? null,
        editedAt: null,
        editHistory: [],
        pinned: false,
        deletedAt: null,
        attachments: opts?.attachments ?? [],
        ...(opts?.voice ? { durationMs: opts.voice.durationMs, waveform: opts.voice.waveform } : {}),
        ...(opts?.sticker ? { sticker: opts.sticker } : {}),
        ...(opts?.forwarded ? { forwarded: true } : {}),
      };

      dispatch({ type: "append", message: optimistic });
      signal("out");

      apiSend(optimistic)
        .then((accepted) => {
          dispatch({ type: "patch", chatId, clientId: optimistic.clientId, patch: { status: "sent" } });
          publish({ type: "message", message: { ...accepted, status: "sent" } });
          if (!memberOnline(chatId) && !shutOut(chatId)) simulate(accepted);
        })
        .catch(() => {
          dispatch({ type: "patch", chatId, clientId: optimistic.clientId, patch: { status: "failed" } });
        });
    },
    [memberOnline, publish, shutOut, simulate],
  );

  const retry = useCallback<ChatContextValue["retry"]>(
    (message) => {
      dispatch({ type: "patch", chatId: message.chatId, clientId: message.clientId, patch: { status: "pending" } });
      apiSend(message)
        .then((accepted) => {
          dispatch({ type: "patch", chatId: message.chatId, clientId: message.clientId, patch: { status: "sent" } });
          publish({ type: "message", message: { ...accepted, status: "sent" } });
          if (!memberOnline(message.chatId) && !shutOut(message.chatId)) simulate(accepted);
        })
        .catch(() => {
          dispatch({ type: "patch", chatId: message.chatId, clientId: message.clientId, patch: { status: "failed" } });
        });
    },
    [memberOnline, publish, shutOut, simulate],
  );

  // Back online: whatever didn't go out while the phone was offline goes now, oldest first, without a tap.
  const retryRef = useRef(retry);
  useEffect(() => { retryRef.current = retry; }, [retry]);
  useEffect(() => {
    if (sandbox) return;
    const flush = () => {
      if (isOffline()) return;
      const waiting = Object.values(latest.current.messages).flat()
        .filter((m) => m.status === "failed" && m.authorId === meRef.current && !m.deletedAt)
        .sort((a, b) => a.createdAt - b.createdAt);
      waiting.forEach((m, i) => later(() => {
        const now = latest.current.messages[m.chatId]?.find((x) => x.id === m.id);
        if (now?.status === "failed" && !now.deletedAt) retryRef.current(now);
      }, 300 + i * 250));
    };
    window.addEventListener("online", flush);
    window.addEventListener(NET_CHANGED, flush);
    return () => { window.removeEventListener("online", flush); window.removeEventListener(NET_CHANGED, flush); };
  }, [later, sandbox]);

  const updateCard = useCallback<ChatContextValue["updateCard"]>(
    (message, update) => {
      const current = latest.current.messages[message.chatId]?.find((m) => m.id === message.id) ?? message;
      if (!current.card) return;
      const card = update(current.card);
      latest.current = {
        ...latest.current,
        messages: {
          ...latest.current.messages,
          [message.chatId]: (latest.current.messages[message.chatId] ?? []).map((m) => (m.id === message.id ? { ...m, card } : m)),
        },
      };
      dispatch({ type: "card", chatId: message.chatId, messageId: message.id, card });
      publish({ type: "card", chatId: message.chatId, messageId: message.id, card });
    },
    [publish],
  );

  const cardOp = useCallback<ChatContextValue["cardOp"]>(
    (message, op) => {
      dispatch({ type: "card-op", chatId: message.chatId, messageId: message.id, op });
      publish({ type: "card-op", chatId: message.chatId, messageId: message.id, op, by: meRef.current });
    },
    [publish],
  );

  /** With nobody else online, the other members answer structured messages. */
  const simulateCard = useCallback(
    (sent: Message) => {
      const others = (chatOf(sent.chatId)?.memberIds ?? []).filter((id) => id !== sent.authorId);
      const card = sent.card;
      if (!card || !others.length) return;
      const act = (delay: number, fn: (c: Card) => Card) => later(() => updateCard(sent, fn), delay);
      if (card.type === "poll") {
        others.forEach((uid, i) => act(1400 + i * 1100, (c) => {
          if (c.type !== "poll" || c.closedAt) return c;
          const pick = (i + uid.charCodeAt(0)) % c.options.length;
          return { ...c, options: c.options.map((o, j) => (j === pick && !o.votes.includes(uid) ? { ...o, votes: [...o.votes, uid] } : o)) };
        }));
      } else if (card.type === "event") {
        const answers: ("going" | "maybe" | "no")[] = ["going", "going", "maybe"];
        others.forEach((uid, i) => act(1600 + i * 1200, (c) => (c.type === "event" ? { ...c, rsvps: { ...c.rsvps, [uid]: answers[i % answers.length] } } : c)));
      } else if (card.type === "payment" && card.mode === "request") {
        card.from.slice(0, 1).forEach((uid) => act(3200, (c) => (c.type === "payment" && !c.paidBy.includes(uid) ? { ...c, paidBy: [...c.paidBy, uid] } : c)));
      } else if (card.type === "sketch") {
        // Someone adds a little smiley to the corner of the doodle.
        const by = others[0];
        act(2600, (c) => (c.type === "sketch"
          ? { ...c, strokes: [...c.strokes, ...smiley().map((pts, i) => ({ id: `sim-${newId()}-${i}`, by, color: "blue", size: 4, pts }))] }
          : c));
      } else if (card.type === "wheel") {
        const by = others[0];
        act(4200, (c) => (c.type === "wheel" && c.spins.length === 0
          ? { ...c, spins: [{ by, index: Math.floor(Math.random() * c.options.length), at: Date.now() }] }
          : c));
      } else if (card.type === "checklist" && card.everyoneCanEdit && card.items.length) {
        act(2400, (c) => (c.type === "checklist" ? { ...c, items: c.items.map((it, j) => (j === 0 && !it.doneBy ? { ...it, doneBy: others[0] } : it)) } : c));
      } else if (card.type === "plan") {
        // Everyone says whether they're in, one by one.
        const answers = ["going", "going", "maybe"] as const;
        others.forEach((uid, i) => later(() => cardOp(sent, { kind: "plan.rsvp", userId: uid, value: answers[i % answers.length] }), 1500 + i * 1100));
      } else if (card.type === "bill") {
        // Each person claims an unclaimed item, then pays their share a little later.
        const open = unclaimedItems(card);
        others.forEach((uid, i) => {
          const item = open[i];
          if (item) later(() => cardOp(sent, { kind: "bill.claim", itemId: item.id, userId: uid, on: true }), 1600 + i * 1200);
          if (item) later(() => cardOp(sent, { kind: "bill.pay", userId: uid }), 4200 + i * 1500);
        });
      } else if (card.type === "project") {
        // Someone picks up the first task.
        const first = card.columns[0] && card.columns[1] ? tasksIn(card, card.columns[0].id)[0] : undefined;
        if (first) {
          later(() => cardOp(sent, {
            kind: "task.update", id: first.id, at: Date.now(),
            patch: { column: card.columns[1].id, assignee: first.assignee ?? others[0] },
          }), 3000);
        }
      }
    },
    [cardOp, chatOf, later, updateCard],
  );

  /** Puts chats in place here and in every other tab. */
  const putChats = useCallback((chats: Chat[]) => {
    for (const chat of chats) {
      latest.current = {
        ...latest.current,
        chats: latest.current.chats.some((c) => c.id === chat.id)
          ? latest.current.chats.map((c) => (c.id === chat.id ? chat : c))
          : [...latest.current.chats, chat],
      };
      dispatch({ type: "add-chat", chat });
      publish({ type: "chat", chat });
    }
  }, [publish]);

  const updateGroup = useCallback<ChatContextValue["updateGroup"]>(
    (groupId, edit) => {
      const current = chatOf(groupId);
      if (!current) return;
      const edited = edit(current);
      // What changed leaves a line in the group's thread. Leaving or removing says who; edits to settings that nobody would miss say nothing.
      const lines = groupChanges(current, edited, meRef.current);
      const next = lines.length ? { ...edited, group: { ...groupInfo(edited), log: [...(edited.group?.log ?? []), ...lines].slice(-60) } } : edited;
      putChats([next, ...syncChannels(next, latest.current.chats)]);
    },
    [chatOf, putChats],
  );

  const inviteToGroup = useCallback<ChatContextValue["inviteToGroup"]>(
    (groupId, userIds) => {
      const by = meRef.current;
      const group = chatOf(groupId);
      if (!group) return 0;
      // People who said no to group invites (Settings › Privacy) can't be invited.
      const asked = userIds.filter((u) => !group.memberIds.includes(u) && getPrefs(u).spaceInvites !== "nobody");
      if (!asked.length) return 0;
      updateGroup(groupId, (g) => invite(g, asked, by));
      // Simulated people (no tab of their own) say yes after a moment, and say hello in #general.
      asked.forEach((u, i) => {
        if (peersRef.current.some((p) => p.userId === u)) return;
        later(() => {
          const g = chatOf(groupId);
          if (!g || g.removedAt || !groupInfo(g).invites.some((x) => x.userId === u)) return;
          updateGroup(groupId, (x) => addMember(x, u));
          const hello = textFrom(groupId, u, HELLOS[(i + u.length) % HELLOS.length]);
          dispatch({ type: "append", message: hello });
          publish({ type: "message", message: hello });
          signal("in");
        }, 4000 + i * 2500);
      });
      return asked.length;
    },
    [chatOf, later, publish, updateGroup],
  );

  const createGroup = useCallback<ChatContextValue["createGroup"]>(
    (input) => {
      const who = meRef.current;
      const draft: Chat = {
        id: `group-${Date.now().toString(36)}`,
        name: input.name.trim() || "New group",
        kind: "group",
        memberIds: [who],
        tone: input.tone,
        ...(input.photo ? { photo: input.photo } : {}),
        group: newGroupInfo(who, input.description.trim()),
      };
      const chat: Chat = { ...draft, group: groupInfo(draft) };
      putChats([chat]);
      if (input.invite.length) inviteToGroup(chat.id, input.invite);
      return chat;
    },
    [inviteToGroup, putChats],
  );

  const respondInvite = useCallback<ChatContextValue["respondInvite"]>(
    (groupId, accept) => updateGroup(groupId, (g) => (accept ? addMember(g, meRef.current) : cancelInvite(g, meRef.current))),
    [updateGroup],
  );

  const joinByCode = useCallback<ChatContextValue["joinByCode"]>(
    (code) => {
      const who = meRef.current;
      // An Operation's crew link: join, take its crew, and check in to its zone.
      const crew = findLink(latest.current.chats, code);
      if (crew) {
        const { group, link } = crew;
        // Already in it (Command trying their own link, a member opening it again): just open it.
        if (group.memberIds.includes(who)) return chatOf(group.id) ?? group;
        if (groupInfo(group).barred?.includes(who)) return "removed";
        updateGroup(group.id, (g) => {
          const joined = addMember(g, who);
          const had = groupInfo(joined).memberRoles[who] ?? [];
          return setMemberRoles(joined, who, [...new Set([...had, ...link.roleIds])]);
        });
        if (link.zoneId) opDispatch(group.id, { t: "checkIn", userId: who, zoneId: link.zoneId, via: "link", at: Date.now(), feedId: newId() });
        return chatOf(group.id) ?? group;
      }
      const group = latest.current.chats.find((c) => c.kind === "group" && !c.groupId && !c.removedAt && c.group?.inviteCode === code);
      if (!group) return "dead";
      if (group.group?.barred?.includes(who)) return "removed";
      if (!group.memberIds.includes(who)) updateGroup(group.id, (g) => addMember(g, who));
      return chatOf(group.id) ?? group;
    },
    [chatOf, updateGroup],
  );

  const openDm = useCallback<ChatContextValue["openDm"]>(
    (userId) => {
      const who = meRef.current;
      const existing = latest.current.chats.find((c) => c.kind === "dm" && c.memberIds.length === 2 && c.memberIds.includes(who) && c.memberIds.includes(userId));
      if (existing) return existing;
      const chat: Chat = { id: `dm-${[who, userId].sort().join("-")}`, name: personById(userId).name, kind: "dm", memberIds: [who, userId] };
      latest.current = { ...latest.current, chats: [...latest.current.chats, chat] };
      dispatch({ type: "add-chat", chat });
      publish({ type: "chat", chat });
      return chat;
    },
    [publish],
  );

  const sendCard = useCallback<ChatContextValue["sendCard"]>(
    (chatId, card, summary) => {
      const id = newId();
      const message: Message = {
        id,
        clientId: id,
        chatId,
        authorId: meRef.current,
        kind: "card",
        body: summary,
        card,
        createdAt: Date.now(),
        status: "pending",
        reactions: [],
        replyToId: null,
        editedAt: null,
        editHistory: [],
        pinned: false,
        deletedAt: null,
        attachments: [],
      };
      dispatch({ type: "append", message });
      signal("out");
      apiSend(message)
        .then((accepted) => {
          // Whatever changed while it was sending (a task added, a stop ticked) goes out with it:
          // other tabs dropped those ops, since the message didn't exist for them yet.
          const current = latest.current.messages[chatId]?.find((m) => m.id === id);
          const out: Message = { ...accepted, card: current?.card ?? card };
          dispatch({ type: "patch", chatId, clientId: id, patch: { status: "sent" } });
          publish({ type: "message", message: { ...out, status: "sent" } });
          if (!memberOnline(chatId)) {
            const to = chatOf(chatId)?.memberIds.find((m) => m !== meRef.current) ?? "charles";
            later(() => receipt(chatId, id, "delivered", to), 700);
            simulateCard(out);
          }
        })
        .catch(() => dispatch({ type: "patch", chatId, clientId: id, patch: { status: "failed" } }));
      return id;
    },
    [chatOf, later, memberOnline, publish, receipt, simulateCard],
  );

  const forward = useCallback<ChatContextValue["forward"]>((messages, chatIds) => {
    const list = messages.filter((m) => !m.deletedAt).sort((a, b) => a.createdAt - b.createdAt);
    for (const chatId of chatIds) {
      for (const m of list) {
        // A card belongs to its chat (votes, shares, who's coming): what travels is what it says. A place is just a place.
        if (m.card?.type === "location" && !m.card.live) { sendCard(chatId, m.card, m.body); continue; }
        send(chatId, m.body, {
          attachments: m.attachments, forwarded: true, sticker: m.sticker,
          ...(m.kind === "voice" ? { voice: { durationMs: m.durationMs ?? 0, waveform: m.waveform ?? [] } } : {}),
        });
      }
    }
  }, [send, sendCard]);

  const postAs = useCallback<ChatContextValue["postAs"]>(
    (chatId, authorId, body, card) => {
      const message: Message = card ? { ...textFrom(chatId, authorId, body), kind: "card", card } : textFrom(chatId, authorId, body);
      latest.current = { ...latest.current, messages: { ...latest.current.messages, [chatId]: [...(latest.current.messages[chatId] ?? []), message] } };
      dispatch({ type: "append", message });
      publish({ type: "message", message });
      signal("in");
      return message.id;
    },
    [publish],
  );

  const toggleReaction = useCallback<ChatContextValue["toggleReaction"]>(
    (message, emoji) => {
      const mine = message.reactions.find((r) => r.emoji === emoji)?.userIds.includes(meRef.current);
      const op = mine ? "remove" : "add";
      if (op === "add") signal("out");
      dispatch({ type: "react", chatId: message.chatId, messageId: message.id, emoji, userId: meRef.current, op });
      publish({ type: "reaction", chatId: message.chatId, messageId: message.id, emoji, userId: meRef.current, op });
    },
    [publish],
  );

  const editMessage = useCallback<ChatContextValue["editMessage"]>(
    (message, body) => {
      const editedAt = Date.now();
      dispatch({ type: "edit", chatId: message.chatId, messageId: message.id, body, editedAt });
      publish({ type: "edit", chatId: message.chatId, messageId: message.id, body, editedAt });
    },
    [publish],
  );

  const deleteMessage = useCallback<ChatContextValue["deleteMessage"]>(
    (message) => {
      const deletedAt = Date.now();
      const was = latest.current.messages[message.chatId]?.find((m) => m.id === message.id) ?? message;
      let undone = false;
      dispatch({ type: "delete", chatId: message.chatId, messageId: message.id, deletedAt });
      publish({ type: "delete", chatId: message.chatId, messageId: message.id, deletedAt });
      const stored = was.attachments.filter((a) => a.stored === "idb").map((a) => a.id);
      if (stored.length) {
        later(() => {
          // A forwarded copy may still show the same photo.
          const used = new Set(Object.values(latest.current.messages).flat().flatMap((m) => m.attachments.map((a) => a.id)));
          if (!undone) releaseMedia(stored.filter((id) => !used.has(id)));
        }, UNDO_MS);
      }
      return () => {
        if (undone) return;
        undone = true;
        dispatch({ type: "restore", chatId: was.chatId, message: was });
        publish({ type: "restore", chatId: was.chatId, message: was });
      };
    },
    [later, publish],
  );

  const hideMessages = useCallback<ChatContextValue["hideMessages"]>(
    (messages) => {
      const who = meRef.current;
      const set = (hidden: boolean) => {
        for (const chatId of new Set(messages.map((m) => m.chatId))) {
          const messageIds = messages.filter((m) => m.chatId === chatId).map((m) => m.id);
          dispatch({ type: "hide", chatId, messageIds, userId: who, hidden });
          publish({ type: "hide", chatId, messageIds, userId: who, hidden });
        }
      };
      set(true);
      return () => set(false);
    },
    [publish],
  );

  const togglePin = useCallback<ChatContextValue["togglePin"]>(
    (message, forMs = pinMs(PIN_FOR_DEFAULT)) => {
      const set = (m: Message, pinned: boolean, pin?: MessagePin) => {
        dispatch({ type: "pin", chatId: m.chatId, messageId: m.id, pinned, pin });
        publish({ type: "pin", chatId: m.chatId, messageId: m.id, pinned, pin });
      };
      if (isPinned(message)) return set(message, false);
      const now = Date.now();
      const pins = activePins(latest.current.messages[message.chatId] ?? [], now);
      pins.slice(PIN_LIMIT - 1).forEach((oldest) => set(oldest, false));
      set(message, true, { by: meRef.current, at: now, until: now + forMs });
    },
    [publish],
  );

  const loadEarlier = useCallback((chatId: string) => dispatch({ type: "load-earlier", chatId }), []);
  const hasEarlier = useCallback(
    (chatId: string) => (state.data.archive[chatId] ?? []).length > 0,
    [state.data.archive],
  );

  const setTyping = useCallback<ChatContextValue["setTyping"]>(
    (chatId, isTyping) => {
      // With the typing indicator off, nobody hears about it (a "stopped" still goes out, in case it was just turned off).
      if (isTyping && !getPrefs(meRef.current).typing) return;
      publish({ type: "typing", chatId, userId: meRef.current, isTyping });
    },
    [publish],
  );

  const typingUsers = useCallback(
    (chatId: string) => {
      const forChat = state.typing[chatId] ?? {};
      const now = Date.now();
      return Object.entries(forChat)
        .filter(([, at]) => now - at < TYPING_TIMEOUT_MS)
        .map(([userId]) => userId);
    },
    [state.typing],
  );

  const markRead = useCallback(
    (chatId: string) => {
      const who = meRef.current;
      const list = latest.current.messages[chatId] ?? [];
      const unread = list.filter((m) => m.authorId !== who && !m.readBy?.[who]);
      const at = Date.now();
      if (unread.length && getPrefs(who).readReceipts) {
        // One event for the lot: opening a long chat must not send a receipt per message.
        const messageIds = unread.map((m) => m.id);
        dispatch({ type: "read-by", chatId, messageIds, userId: who, at });
        publish({ type: "read-by", chatId, messageIds, userId: who, at });
      }
      const newest = list[list.length - 1]?.createdAt ?? 0;
      if (unread.length || newest > (latest.current.lastReadAt[readKey(chatId, who)] ?? 0)) {
        dispatch({ type: "mark-read", chatId, userId: who, at });
      }
    },
    [publish],
  );

  // Someone who hides their online status never shows as online to others.
  const isOnline = useCallback((userId: string) => userId !== me && getPrefs(userId).lastSeen !== "nobody" && peers.some((p) => p.userId === userId), [peers, me]);
  const lastReadAt = useCallback(
    (chatId: string) => state.data.lastReadAt[readKey(chatId, me)] ?? 0,
    [state.data.lastReadAt, me],
  );

  // What this person sees: without what they deleted for themselves, nor what someone they blocked
  // wrote to them since. Every screen reads this one copy; saving and syncing keep the whole one.
  const blocked = useBlocked(me);
  const seen = useMemo<State>(() => {
    let changed = false;
    const messages = Object.fromEntries(Object.entries(state.data.messages).map(([chatId, list]) => {
      const dm = state.data.chats.find((c) => c.id === chatId)?.kind === "dm";
      const hides = (m: Message) => !!m.hiddenFor?.includes(me)
        || (dm && m.authorId !== me && m.createdAt > (blockedAt(blocked, m.authorId) ?? Infinity));
      if (!list.some(hides)) return [chatId, list];
      changed = true;
      return [chatId, list.filter((m) => !hides(m))];
    }));
    return changed ? { ...state, data: { ...state.data, messages } } : state;
  }, [state, me, blocked]);

  const value = useMemo<ChatContextValue>(
    () => ({
      state: seen, me, setMe, peers, isOnline, lastReadAt, saveFailed, send, sendCard, postAs, updateCard, cardOp, createGroup, updateGroup, inviteToGroup, respondInvite, joinByCode, openDm, retry, forward,
      toggleReaction, editMessage, deleteMessage, hideMessages, togglePin, loadEarlier, hasEarlier, setTyping, typingUsers, markRead,
      peopleVersion: `${peopleReady ? 1 : 0}:${peopleVersion}`,
    }),
    [seen, me, setMe, peers, isOnline, lastReadAt, saveFailed, send, sendCard, postAs, updateCard, cardOp, createGroup, updateGroup, inviteToGroup, respondInvite, joinByCode, openDm, retry, forward,
      toggleReaction, editMessage, deleteMessage, hideMessages, togglePin, loadEarlier, hasEarlier, setTyping, typingUsers, markRead, peopleReady, peopleVersion],
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChat must be used inside <ChatProvider>");
  return ctx;
}

/** Anyone on NOD, with their latest profile. */
export function userById(id: string) {
  return personById(id);
}

/** Who's typing, by name: "Charles", "Charles and Reema", "Charles, Reema and Jamshad", "Charles, Reema and 2 others". */
export function typingNames(ids: string[]) {
  const names = ids.map((id) => userById(id).name);
  if (names.length <= 2) return names.join(" and ");
  return `${names[0]}, ${names[1]} and ${names.length === 3 ? names[2] : `${names.length - 2} others`}`;
}

/** One short line for a chat's header and its inbox row: a name or two, else how many. */
export function typingLine(ids: string[]) {
  if (ids.length > 2) return `${ids.length} people are typing`;
  return `${typingNames(ids)} ${ids.length === 1 ? "is" : "are"} typing`;
}

/** Consecutive messages from one author inside the window collapse together. */
export function isGrouped(previous: Message | undefined, message: Message) {
  if (!previous) return false;
  if (previous.authorId !== message.authorId) return false;
  return message.createdAt - previous.createdAt < GROUP_WINDOW_MS;
}
