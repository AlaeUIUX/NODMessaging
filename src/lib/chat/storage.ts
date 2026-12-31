import { buildSeedState, CURRENT_VERSION } from "./seed";
import { EWC_ID } from "./seed-ops";
import { syncChannels } from "./groups";
import type { ChatState, ChatStorage, Message } from "./types";

const STATE_KEY = "nod.chat.state";
// The first demo identity keeps the original, un-prefixed keys so existing drafts survive.
const DRAFT_KEY = (chatId: string, userId: string) =>
  userId === "me" ? `nod.chat.draft.${chatId}` : `nod.chat.draft.${userId}.${chatId}`;

/** Where one person's "last read" time for a chat lives in `ChatState.lastReadAt`. */
export const readKey = (chatId: string, userId: string) => (userId === "me" ? chatId : `${userId}:${chatId}`);

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

type LegacyMessage = Partial<Message> & Record<string, unknown>;

/**
 * Backfills a message from any earlier shape. Pre-v2 records came from the
 * prototype and carry no delivery/reaction/reply metadata.
 */
function backfillMessage(raw: LegacyMessage, chatId: string, index: number): Message {
  const id = String(raw.id ?? `migrated-${chatId}-${index}`);
  // Pre-v2 used `from: "me" | "them"` and `text` instead of authorId/body.
  const legacyFrom = raw.from as string | undefined;
  const authorId = String(raw.authorId ?? (legacyFrom === "me" ? "me" : (raw.who as string | undefined)?.toLowerCase() ?? "charles"));
  const body = String(raw.body ?? raw.text ?? "");

  return {
    id,
    clientId: String(raw.clientId ?? id),
    chatId: String(raw.chatId ?? chatId),
    authorId,
    kind: raw.kind === "card" ? "card" : raw.kind === "voice" || raw.type === "voice" ? "voice" : "text",
    body,
    createdAt: Number(raw.createdAt ?? Date.now() - (1000 - index) * 60_000),
    status: (raw.status as Message["status"]) ?? (authorId === "me" ? "read" : "delivered"),
    reactions: Array.isArray(raw.reactions)
      ? (raw.reactions as unknown[]).map((r) => {
          const rec = r as { emoji?: unknown; userIds?: unknown };
          return {
            emoji: String(rec.emoji ?? "❤️"),
            userIds: Array.isArray(rec.userIds) ? (rec.userIds as string[]) : ["charles"],
          };
        })
      : [],
    replyToId: (raw.replyToId as string | null) ?? null,
    editedAt: (raw.editedAt as number | null) ?? null,
    editHistory: Array.isArray(raw.editHistory) ? (raw.editHistory as Message["editHistory"]) : [],
    pinned: Boolean(raw.pinned ?? false),
    pin: raw.pin && typeof raw.pin === "object" ? (raw.pin as Message["pin"]) : undefined,
    deletedAt: (raw.deletedAt as number | null) ?? null,
    attachments: Array.isArray(raw.attachments) ? (raw.attachments as Message["attachments"]) : [],
    durationMs: typeof raw.durationMs === "number" ? raw.durationMs : undefined,
    waveform: Array.isArray(raw.waveform) ? (raw.waveform as number[]) : undefined,
    card: raw.card as Message["card"],
  };
}

/**
 * Keeps everything the person already has and adds demo messages introduced
 * by a newer seed (matched by id), so upgrades never wipe a conversation.
 */
function mergeSeed(
  seeded: Record<string, Message[]>,
  stored: Record<string, Message[]>,
  archive: Record<string, Message[]>,
): Record<string, Message[]> {
  const out: Record<string, Message[]> = { ...seeded };
  for (const [chatId, list] of Object.entries(stored)) {
    const known = new Set([...list, ...(archive[chatId] ?? [])].map((m) => m.id));
    const added = (seeded[chatId] ?? []).filter((m) => !known.has(m.id));
    out[chatId] = [...list, ...added].sort((a, b) => a.createdAt - b.createdAt);
  }
  return out;
}

/** v5 renamed two people (and their DM ids); saved history follows them. */
function renameCast<T>(raw: T): T {
  const json = JSON.stringify(raw)
    .replace(/"roya"/g, '"reema"')
    .replace(/"jamshed"/g, '"jamshad"')
    .replace(/@Roya\b/g, "@Reema")
    .replace(/@Jamshed\b/g, "@Jamshad");
  return JSON.parse(json) as T;
}

/** Pure so it can be exercised without a browser. */
export function migrate(stored: unknown): ChatState {
  const seed = buildSeedState();
  if (!stored || typeof stored !== "object") return seed;

  let raw = stored as Partial<ChatState> & { version?: number };
  if ((raw.version ?? 0) < 5) raw = renameCast(raw);
  // v11 -> v12 only adds the EWC Operation, v13 a day of talk in its
  // channels, and v14 channels (with descriptions) for the public groups on
  // Explore: keep everything as it is (edits to seeded groups, read
  // receipts), add the chats that are new, and merge in the EWC messages
  // that aren't there yet, read up to where the seed has them read.
  if (
    (raw.version === 11 || raw.version === 12 || raw.version === 13)
    && Array.isArray(raw.chats) && isRecord(raw.messages) && isRecord(raw.archive) && isRecord(raw.lastReadAt)
  ) {
    const chats = (raw.chats as ChatState["chats"]).map((c) => {
      const s = c.group?.discover && seed.chats.find((x) => x.id === c.id);
      if (!s?.group || !c.group) return c;
      return {
        ...c,
        memberIds: [...new Set([...c.memberIds, ...s.memberIds])],
        group: c.group.channels.length < 2 ? { ...c.group, channels: s.group.channels } : c.group,
      };
    });
    // Public groups' new channels need their channel chats (for anyone who had already joined).
    const channelChats = chats.filter((c) => c.group?.discover).flatMap((g) => syncChannels(g, chats));
    const added = [...seed.chats, ...channelChats].filter((c) => !chats.some((x) => x.id === c.id));
    const messages = { ...Object.fromEntries(added.map((c) => [c.id, seed.messages[c.id] ?? []])), ...(raw.messages as ChatState["messages"]) };
    for (const c of seed.chats.filter((x) => x.id === EWC_ID || x.groupId === EWC_ID)) {
      const have = messages[c.id] ?? [];
      const extra = (seed.messages[c.id] ?? []).filter((m) => !have.some((x) => x.id === m.id));
      if (extra.length) messages[c.id] = [...have, ...extra].sort((a, b) => a.createdAt - b.createdAt);
    }
    const read = raw.lastReadAt as Record<string, number>;
    const marks = Object.fromEntries(Object.entries(seed.lastReadAt).map(([k, at]) => [k, Math.max(read[k] ?? 0, at)]));
    return { ...(raw as ChatState), version: CURRENT_VERSION, chats: [...chats, ...added], messages, lastReadAt: { ...read, ...marks } };
  }
  // Current-version data is trusted only if it has the right shape; anything
  // else (a hand-edited or half-written record) goes through the backfill.
  if (
    raw.version === CURRENT_VERSION && Array.isArray(raw.chats) && isRecord(raw.messages)
    && isRecord(raw.archive) && isRecord(raw.lastReadAt)
  ) {
    // Demo chats kept from before Reema mentioned her birthday get that one message; nothing else changes.
    const state = raw as ChatState;
    const reema = state.messages.reema ?? [];
    const birthday = seed.messages.reema?.find((m) => m.id === "r-birthday");
    const i = reema.findIndex((m) => m.id === "r-1");
    if (!birthday || i < 0 || reema.some((m) => m.id === birthday.id)) return state;
    return { ...state, messages: { ...state.messages, reema: [...reema.slice(0, i), birthday, ...reema.slice(i)] } };
  }

  const messages: Record<string, Message[]> = {};
  for (const [chatId, list] of Object.entries(isRecord(raw.messages) ? raw.messages : {})) {
    if (!Array.isArray(list)) continue;
    messages[chatId] = list.map((m, i) => backfillMessage(m as LegacyMessage, chatId, i));
  }

  const archive: Record<string, Message[]> = {};
  for (const [chatId, list] of Object.entries(isRecord(raw.archive) ? raw.archive : {})) {
    if (!Array.isArray(list)) continue;
    archive[chatId] = list.map((m, i) => backfillMessage(m as LegacyMessage, chatId, i));
  }

  return {
    version: CURRENT_VERSION,
    // Chats are static config (v3 dropped photo avatars for colour tones), so
    // always take the current list and backfill threads for any new chat.
    chats: [...seed.chats, ...(Array.isArray(raw.chats) ? raw.chats : []).filter((c) => !seed.chats.some((s) => s.id === c.id))],
    messages: mergeSeed(seed.messages, messages, archive),
    archive: { ...seed.archive, ...archive },
    lastReadAt: isRecord(raw.lastReadAt) ? (raw.lastReadAt as Record<string, number>) : {},
  };
}

export const localStorageAdapter: ChatStorage = {
  load() {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(STATE_KEY);
      if (!raw) return null;
      return migrate(JSON.parse(raw));
    } catch {
      return null;
    }
  },
  save(state) {
    if (typeof window === "undefined") return true;
    try {
      window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
      return true;
    } catch {
      // Quota exceeded or storage blocked: the session still works, but the caller should say so.
      return false;
    }
  },
  loadDraft(chatId, userId) {
    if (typeof window === "undefined") return "";
    try {
      return window.localStorage.getItem(DRAFT_KEY(chatId, userId)) ?? "";
    } catch {
      return "";
    }
  },
  saveDraft(chatId, userId, draft) {
    if (typeof window === "undefined") return;
    const key = DRAFT_KEY(chatId, userId);
    try {
      if (draft) {
        // When it was last changed: the inbox lists a chat with a draft by that time, like WhatsApp.
        if (window.localStorage.getItem(key) !== draft) window.localStorage.setItem(`${key}.at`, String(Date.now()));
        window.localStorage.setItem(key, draft);
      } else {
        window.localStorage.removeItem(key);
        window.localStorage.removeItem(`${key}.at`);
      }
    } catch {
      // ignore
    }
  },
};

/** An unsent draft and when it was last changed, for the inbox row. */
export function draftOf(chatId: string, userId: string): { text: string; at: number } | null {
  if (typeof window === "undefined") return null;
  try {
    const key = DRAFT_KEY(chatId, userId);
    const text = window.localStorage.getItem(key);
    if (!text?.trim()) return null;
    return { text, at: Number(window.localStorage.getItem(`${key}.at`)) || 0 };
  } catch {
    return null;
  }
}
