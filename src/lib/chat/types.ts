export type DeliveryStatus = "pending" | "sent" | "delivered" | "read" | "failed";

export type MessageKind = "text" | "voice" | "card" | "sticker";

/** How often something comes back (see lib/chat/repeat.ts). */
export type Repeat = "daily" | "weekdays" | "weekly" | "monthly";

export interface PollOption { id: string; label: string; votes: string[] }
export type Rsvp = "going" | "maybe" | "no";

/** Structured, interactive messages. Every change syncs as a whole-card replace. */
export type Card =
  | {
      type: "poll";
      question: string;
      options: PollOption[];
      multiple: boolean;
      anonymous: boolean;
      closesAt: number;
      closedAt: number | null;
    }
  | {
      type: "checklist";
      title: string;
      items: { id: string; label: string; doneBy: string | null }[];
      /** When false only the owner and `editors` may change it. */
      everyoneCanEdit: boolean;
      editors: string[];
      requests: string[];
      /** Chores: every tick clears when the next round starts. */
      repeat?: Repeat;
      /** With `repeat`: when the next round starts (ms). */
      nextAt?: number;
    }
  | {
      type: "reminder"; text: string; at: number; audience: "me" | "everyone"; firedAt: number | null;
      repeat?: Repeat;
      /** With `repeat`: the series' own time, kept when one round is snoozed. */
      seriesAt?: number;
      /** Snoozed: `at` was moved to this time by someone. */
      snoozedBy?: string;
      cancelledAt?: number;
    }
  | {
      type: "location"; place: string; address: string; live: boolean; until: number | null;
      /** Where the pin sits on the drawn map (0–1). */
      x: number; y: number;
      /** The real point, for Directions. Older cards have only the address. */
      lat?: number; lng?: number;
    }
  | {
      type: "event"; title: string; startsAt: number; place: string; rsvps: Record<string, Rsvp>;
      /** Weekly football, monthly dinner: once one is over the card moves to the next, with fresh answers. */
      repeat?: Repeat;
      cancelledAt?: number;
      /** Last changed by its owner (time, place, title). */
      changedAt?: number;
    }
  | {
      type: "payment";
      mode: "request" | "sent";
      amount: number;
      /** Left out on older cards: euros. */
      currency?: string;
      note: string;
      /** Requests only: rent, a shared subscription. Asks again each round, with nobody paid. */
      repeat?: Repeat;
      /** With `repeat`: when this round started, and the next one does. */
      roundAt?: number;
      nextAt?: number;
      cancelledAt?: number;
      changedAt?: number;
      /** Reminders sent for it, newest last (ms). */
      nudgedAt?: number;
      /** Sent by Settle up: what it covered. */
      settles?: { bills: number; requests: number };
      /** Request: who is asked to pay. Sent: the recipient. */
      from: string[];
      paidBy: string[];
      /** Requests only: an itemised invoice, billed to the one person in `from`. */
      invoice?: Invoice;
    }
  /* Artifacts: small, playful apps that live in the thread. */
  | { type: "sketch"; prompt: string; strokes: SketchStroke[] }
  | { type: "tictactoe"; players: [string, string | null]; board: (string | null)[] }
  | { type: "wheel"; question: string; options: string[]; spins: { by: string; index: number; at: number }[] }
  /**
   * From Mind: a whole collection, or one item in it, shared into the chat.
   * Only a pointer: the card shows what's there now, to whoever may see it
   * (lib/chat/share.ts). The title and icon are kept for when it's gone.
   */
  | { type: "mind"; owner: string; collectionId: string; blockId?: string; title: string; emoji: string }
  /**
   * From an Operation: a request or a broadcast, posted in a zone channel or
   * #broadcasts. Only a pointer; its live state is in lib/chat/opstore.ts.
   */
  | { type: "opRef"; groupId: string; ref: "request" | "broadcast"; id: string }
  /* Shared work: synced as operations (see lib/chat/ops.ts), not whole-card replaces. */
  | PlanCard
  | BillCard
  | ProjectCard;

/** One line of an invoice. Money is integer cents. */
export interface InvoiceLine { id: string; description: string; quantity: number; /** Cents per unit. */ unit: number }
export interface Invoice {
  /** "INV-0003": numbered per sender. */
  number: string;
  issuedAt: number;
  dueAt: number;
  lines: InvoiceLine[];
  /** VAT, in percent, on top of the lines. */
  taxRate: number;
  /** Payment terms, bank details or a thank-you. */
  note?: string;
}

/** A small itinerary: stops grouped by day, each with an optional time and place. */
export interface PlanStop {
  id: string;
  /** Start time (ms), or null for "sometime that day". */
  at: number | null;
  title: string;
  place?: string;
  note?: string;
  url?: string;
  /** Euros per person. */
  cost?: number;
  /** Who's responsible for this stop (booking, tickets…). */
  owner?: string | null;
  doneBy: string | null;
}
export interface PlanDay { id: string; /** Local midnight (ms). */ date: number; stops: PlanStop[] }
export interface PlanCard {
  type: "plan";
  title: string;
  days: PlanDay[];
  rsvps: Record<string, Rsvp>;
  /** Same access model as checklists: when false only the owner and `editors` change stops. */
  everyoneCanEdit: boolean;
  editors: string[];
}

/** A scanned (or typed) receipt, split by who had what. Amounts are integer cents. */
export interface BillItem { id: string; name: string; quantity: number; /** Line total, cents. */ total: number }
export interface BillCard {
  type: "bill";
  merchant: string;
  currency: string;
  items: BillItem[];
  /** Cents; spread over people in proportion to what they had. */
  tax: number;
  tip: number;
  /** Receipt total, cents (items + tax + tip). */
  total: number;
  /** Who paid the bill, and is owed the shares. */
  paidBy: string;
  /** Who had each item; an item shared by several splits evenly between them. */
  claims: Record<string, string[]>;
  /** Everyone who has paid their share (or was marked settled). */
  paid: string[];
  /** What each person actually paid, and when. Cents. Older bills only have `paid`. */
  payments?: { userId: string; amount: number; at: number }[];
  cancelledAt?: number;
  changedAt?: number;
  /** The last reminder sent to whoever still owes (ms). */
  nudgedAt?: number;
}

export type Priority = "low" | "medium" | "high";
export interface Task {
  id: string;
  title: string;
  column: string;
  /** Position within the column; fractional so a move is one write. */
  order: number;
  assignee: string | null;
  due: number | null;
  /** How much it matters; unset means no priority. */
  priority?: Priority;
  /** The message this task was made from, if any. */
  fromMessageId?: string;
  /** Operations: the zone it belongs to (OperationZone.id). */
  zone?: string | null;
  createdBy: string;
  createdAt: number;
  /** When each field last changed: concurrent edits merge per field, newest wins. */
  updatedAt: Partial<Record<"title" | "column" | "order" | "assignee" | "due" | "priority" | "zone", number>>;
  deleted?: boolean;
}
export interface ProjectCard {
  type: "project";
  name: string;
  columns: { id: string; name: string }[];
  tasks: Record<string, Task>;
}

/** One change to a shared card. Applied by the reducer in every tab, in any order. */
export type CardOp =
  | { kind: "plan.tick"; stopId: string; by: string | null }
  | { kind: "plan.addStop"; dayId: string; stop: PlanStop }
  | { kind: "plan.editStop"; stopId: string; patch: Partial<Omit<PlanStop, "id" | "doneBy">> }
  | { kind: "plan.removeStop"; stopId: string }
  | { kind: "plan.addDay"; day: PlanDay }
  /** A day and everything on it. Undo is plan.addDay with the same day. A plan keeps at least one day. */
  | { kind: "plan.removeDay"; dayId: string }
  | { kind: "plan.rename"; title: string }
  | { kind: "plan.rsvp"; userId: string; value: Rsvp | null }
  | { kind: "bill.claim"; itemId: string; userId: string; on: boolean }
  | { kind: "bill.claimAll"; userIds: string[] }
  /** What they still owe, unless `amount` says otherwise (cents; below zero is money given back). `at` tells two payments apart. */
  | { kind: "bill.pay"; userId: string; amount?: number; at?: number }
  /** Its owner changed it. Claims stay with the items they were on. */
  | { kind: "bill.edit"; merchant: string; items: BillItem[]; tax: number; tip: number; at: number }
  | { kind: "bill.cancel"; at: number }
  | { kind: "bill.nudge"; at: number }
  | { kind: "task.add"; task: Task }
  | { kind: "task.update"; id: string; patch: Partial<Pick<Task, "title" | "column" | "order" | "assignee" | "due" | "priority" | "zone">>; at: number }
  | { kind: "task.remove"; id: string }
  | { kind: "column.rename"; id: string; name: string }
  | { kind: "column.add"; column: { id: string; name: string } }
  | { kind: "column.remove"; id: string };

/** One pen stroke on a shared doodle; points are x,y pairs in a 300×220 space. */
export interface SketchStroke { id: string; by: string; color: string; size: number; pts: number[] }

export interface Attachment {
  id: string;
  kind: "image" | "video" | "file";
  name: string;
  size: number;
  /** Inline bytes (seeded demo files only). */
  dataUrl?: string;
  /** A remote file (seeded demo photos). */
  url?: string;
  /** Bytes live in IndexedDB under the attachment id (see lib/chat/media). */
  stored?: "idb";
  mime?: string;
  /** Natural image size, so photos reserve their shape before loading. */
  width?: number;
  height?: number;
  /** Videos: how long, and a still from it (data URL). */
  durationMs?: number;
  poster?: string;
}

export interface Reaction {
  emoji: string;
  userIds: string[];
}

export interface EditRecord {
  body: string;
  editedAt: number;
}

export interface MessagePin { by: string; at: number; until: number }

export interface Message {
  id: string;
  /** Stable across optimistic render → server ack, so retries reconcile instead of duplicating. */
  clientId: string;
  chatId: string;
  authorId: string;
  kind: MessageKind;
  body: string;
  createdAt: number;
  status: DeliveryStatus;
  reactions: Reaction[];
  replyToId: string | null;
  editedAt: number | null;
  editHistory: EditRecord[];
  pinned: boolean;
  /** While pinned: who pinned it, when, and until when (see lib/chat/pins.ts). */
  pin?: MessagePin;
  deletedAt: number | null;
  attachments: Attachment[];
  /** Structured messages only. */
  card?: Card;
  /** Who has read this message, and when (ms). */
  readBy?: Record<string, number>;
  /** Voice notes only. */
  durationMs?: number;
  waveform?: number[];
  /** Stickers and GIFs: the id in lib/chat/stickers.ts (kind "sticker"; the body is its name). */
  sticker?: string;
  /** Sent on from another chat. */
  forwarded?: boolean;
  /** "Delete for me": gone for these people only (the store leaves them out of what they see). */
  hiddenFor?: string[];
}

/** Named avatar colours — resolved to real values in `lib/chat/avatar.ts`. */
export type AvatarTone = "clay" | "sage" | "ochre" | "denim" | "plum" | "graphite";

export interface User {
  id: string;
  /** Short name used in mentions and group bylines. */
  name: string;
  fullName: string;
  tone: AvatarTone;
  /** Unique handle, without the @. */
  username?: string;
  /** E.164, e.g. +43123456789. */
  phone?: string;
  /** A small square photo (data URL); initials show when there's none. */
  photo?: string;
  bio?: string;
  /** They deleted their account: only what they sent to others is left. */
  deleted?: true;
}

export interface Chat {
  id: string;
  name: string;
  kind: "dm" | "group";
  memberIds: string[];
  /** Groups only; DMs take their colour from the other member. */
  tone?: AvatarTone;
  /** Groups (and their channels): the group's picture, a small square data URL. */
  photo?: string;
  /** A group: its look, roles, channels and invitations. Its own thread is the first channel (#general). */
  group?: GroupInfo;
  /** A channel: the group it belongs to. Channels are chats of their own, listed under the group. */
  groupId?: string;
  /** Deleted (a group, or a removed channel): kept for its history, shown nowhere. */
  removedAt?: number;
}

/* ---------------------------------------------------------------------------
   Groups: channels, roles and invitations (see lib/chat/groups.ts)
--------------------------------------------------------------------------- */

export type GroupPermission =
  | "manageGroup" | "manageChannels" | "manageRoles" | "invite" | "pinMessages" | "editMind"
  // Operations only (see lib/chat/operation.ts): Command's powers.
  | "approveRequests" | "broadcast" | "manageZones";

export interface GroupRole {
  id: string;
  name: string;
  tone: AvatarTone;
  permissions: GroupPermission[];
}

export interface GroupChannel {
  /** The channel's chat id; the first channel is the group's own chat. */
  id: string;
  /** Lowercase, no spaces: shown as #name. */
  name: string;
  topic?: string;
  /** Who can see it: these roles (and admins). Empty: everyone in the group. */
  roles: string[];
  /** Who can post: these roles (and admins). Empty: everyone who can see it. */
  postRoles: string[];
}

/** What happened to the group, for the quiet lines in its thread ("Charles added Reema"). */
export interface GroupLog {
  id: string;
  at: number;
  kind: "created" | "joined" | "added" | "left" | "removed" | "renamed" | "photo" | "admin";
  /** Who did it. */
  by: string;
  /** Who it happened to (added, removed, made admin). */
  who?: string;
  /** The new name. */
  value?: string;
}

export interface GroupInvite { userId: string; by: string; at: number }

export interface GroupInfo {
  description: string;
  /** Admin and Member first, then custom roles. */
  roles: GroupRole[];
  /** The roles each person has on top of Member. */
  memberRoles: Record<string, string[]>;
  channels: GroupChannel[];
  /** Waiting for an answer. */
  invites: GroupInvite[];
  /** The invite link: nod.app/g/<code>. */
  inviteCode: string;
  /** Removed by an admin: no link lets them back in, only a new invitation. */
  barred?: string[];
  createdBy: string;
  createdAt: number;
  /** Newest last; the last 60. */
  log?: GroupLog[];
  /** Listed on Explore: anyone can find it and join. `members` is the total shown there. */
  discover?: { topics: string[]; members: number };
  /** An Operation: a group running a live event, with zones, crews and Command (see lib/chat/operation.ts). */
  operation?: OperationInfo;
}

/* ---------------------------------------------------------------------------
   Operations: the setup lives on the group; what happens live (who is where,
   requests, broadcasts, the radio) lives in lib/chat/opstore.ts.
--------------------------------------------------------------------------- */

/** A physical place. Every zone is also a channel of the group (#a1-main-arena). */
export interface OperationZone {
  id: string;
  /** Short code for radio and signs: "A1". */
  code: string;
  name: string;
  /** "Hall A", "Outdoor". */
  area: string;
  /** People needed there now. */
  target: number;
  leadId?: string;
  /** Crew role ids that work here. */
  crews: string[];
  /** The zone's channel id. */
  channelId: string;
  /** 0..1 on the venue map, when there is one. */
  pin?: { x: number; y: number };
}

/** A join link that also gives roles (a crew) and, optionally, a zone to check in to. */
export interface OperationLink {
  code: string;
  label: string;
  roleIds: string[];
  zoneId?: string;
  createdBy: string;
  createdAt: number;
}

export interface OperationShift { id: string; name: string; from: string; to: string }

export interface OperationInfo {
  venue: string;
  /** Local midnight of day 1. */
  startsAt: number;
  days: number;
  shifts: OperationShift[];
  template: "esports" | "conference" | "blank";
  zones: OperationZone[];
  /** Role ids that are crews, in order. */
  crews: string[];
  /** The Command role: approves requests, broadcasts, keys up to anyone on the radio. */
  commandRole: string;
  /** The read-only #broadcasts channel. */
  broadcastsChannel: string;
  /** The Ops board: a project card in the group's own thread. */
  boardMessageId?: string;
  /** Crew invite links. The group's own invite code still works and joins as a plain member. */
  links: OperationLink[];
  /** The drawn venue map (only the demo venue has one). */
  map?: "ewc";
}

export interface ChatState {
  version: number;
  chats: Chat[];
  messages: Record<string, Message[]>;
  /** Older pages not yet pulled into the thread, keyed by chat id. */
  archive: Record<string, Message[]>;
  /** Last time each person read each chat (see `readKey`), for unread counts and the divider. */
  lastReadAt: Record<string, number>;
}

export type TransportEvent =
  | { type: "message"; message: Message }
  | { type: "status"; chatId: string; messageId: string; status: DeliveryStatus; byUserId: string }
  /** One person read several messages at once (opening a chat), as a single event. */
  | { type: "read-by"; chatId: string; messageIds: string[]; userId: string; at: number }
  | { type: "typing"; chatId: string; userId: string; isTyping: boolean }
  | { type: "reaction"; chatId: string; messageId: string; emoji: string; userId: string; op: "add" | "remove" }
  | { type: "edit"; chatId: string; messageId: string; body: string; editedAt: number }
  | { type: "delete"; chatId: string; messageId: string; deletedAt: number }
  /** Undo of a delete: the message as it was. */
  | { type: "restore"; chatId: string; message: Message }
  /** Delete for me (or its undo). */
  | { type: "hide"; chatId: string; messageIds: string[]; userId: string; hidden: boolean }
  | { type: "pin"; chatId: string; messageId: string; pinned: boolean; pin?: MessagePin }
  | { type: "card"; chatId: string; messageId: string; card: Card }
  | { type: "card-op"; chatId: string; messageId: string; op: CardOp; by: string }
  | { type: "chat"; chat: Chat }
  | { type: "presence"; clientId: string; userId: string; at: number }
  | { type: "presence-bye"; clientId: string };

export interface ChatTransport {
  publish(event: TransportEvent): void;
  subscribe(handler: (event: TransportEvent) => void): () => void;
  close(): void;
}

export interface ChatStorage {
  load(): ChatState | null;
  /** False when the write failed (quota, blocked storage). */
  save(state: ChatState): boolean;
  loadDraft(chatId: string, userId: string): string;
  saveDraft(chatId: string, userId: string, draft: string): void;
}
