import {
  ACTIVITY, allPublic, collectionsBy, friendActivity, friendsOf, hasPicture, interestsOf, isTool, onWall, rankGroups, relatedCollections, relatedToMine, shapeOf,
  TOPIC_LABEL, TOPIC_NEAR, type PublicCollection, type PublicItem, type Topic,
} from "./explore";
import { isUnassigned, type Mind } from "./mind";
import type { Chat } from "./types";

/**
 * Explore's feed, the way Pinterest builds one, at NOD's size and on the phone:
 *
 *   1. Gather: candidates from six sources (your interests, like what you just
 *      did, people, fresh, exploration, popular), each with its share of a page.
 *   2. Score: one number each, from your topics, what you've opened, saved or
 *      hidden, the people you follow, whether it's a picture, how kept it is.
 *   3. Mix: never the same collection twice in a row, a few per person, at most
 *      one thing made of words in six, a tool (a palette, a list, a goal, a
 *      habit) no closer than every fourth, interest clusters taking turns.
 *   4. Serve a page of about 24, with a module (a row of collections, groups,
 *      searches) every 15 to 25 things, never on a fixed beat.
 *
 * What you do changes the next page at once (the session), and what you've
 * shown it stays for a while (your taste, which fades over a couple of weeks).
 */

/* ===========================================================================
   Taste: what someone has shown Explore, kept in this browser
   =========================================================================== */

export interface Taste {
  /** When it was last written: older taste fades. */
  at: number;
  topics: Partial<Record<Topic, number>>;
  collections: Record<string, number>;
  creators: Record<string, number>;
  /** Collections someone said they're not interested in, until when. */
  hidden: Record<string, number>;
}

const DAY = 86_400_000;
const EMPTY_TASTE = (): Taste => ({ at: Date.now(), topics: {}, collections: {}, creators: {}, hidden: {} });
const tasteKey = (me: string) => `nod.explore.taste.${me}`;

export function readTaste(me: string): Taste {
  try {
    const raw = localStorage.getItem(tasteKey(me));
    if (!raw) return EMPTY_TASTE();
    const t = JSON.parse(raw) as Taste;
    // Fades by about half in ten days.
    const k = 0.93 ** Math.max(0, (Date.now() - (t.at || Date.now())) / DAY);
    const fade = <K extends string>(r: Partial<Record<K, number>>) => Object.fromEntries(Object.entries(r ?? {}).map(([id, v]) => [id, (v as number) * k])) as Record<K, number>;
    const now = Date.now();
    return {
      at: t.at || now,
      topics: fade(t.topics),
      collections: fade(t.collections),
      creators: fade(t.creators),
      hidden: Object.fromEntries(Object.entries(t.hidden ?? {}).filter(([, until]) => until > now)),
    };
  } catch { return EMPTY_TASTE(); }
}

function writeTaste(me: string, t: Taste) {
  try { localStorage.setItem(tasteKey(me), JSON.stringify({ ...t, at: Date.now() })); } catch { /* private mode: lasts this visit */ }
}

export type Signal = "open" | "save" | "send" | "similar" | "hide" | "unhide";
/** How much each thing someone does says: to the topics, the collection and the person who made it. */
const WEIGHT: Record<Exclude<Signal, "hide" | "unhide">, [topic: number, collection: number, creator: number]> = {
  open: [0.6, 1, 0.3],
  similar: [1.2, 1.5, 0.4],
  send: [1.6, 2, 0.8],
  save: [2, 3, 1],
};

/** Someone did something with a thing from this collection. */
export function record(me: string, signal: Signal, pc: PublicCollection) {
  const t = readTaste(me);
  const bump = <K extends string>(r: Partial<Record<K, number>>, key: K, by: number) => { r[key] = Math.max(-8, Math.min(12, (r[key] ?? 0) + by)); };
  if (signal === "hide") {
    t.hidden[pc.id] = Date.now() + 3 * DAY;
    pc.topics.forEach((tp) => bump(t.topics, tp, -2));
    bump(t.creators, pc.by, -1);
  } else if (signal === "unhide") {
    delete t.hidden[pc.id];
    pc.topics.forEach((tp) => bump(t.topics, tp, 2));
    bump(t.creators, pc.by, 1);
  } else {
    const [tw, cw, pw] = WEIGHT[signal];
    pc.topics.forEach((tp) => bump(t.topics, tp, tw));
    bump(t.collections, pc.id, cw);
    bump(t.creators, pc.by, pw);
  }
  writeTaste(me, t);
}

/* ===========================================================================
   What the feed is made of
   =========================================================================== */

export type Source = "interests" | "like" | "people" | "fresh" | "explore" | "popular";

export interface FeedThing {
  kind: "thing";
  item: PublicItem;
  collection: PublicCollection;
  /** Why it's here, in words: "For Cinematography", "Reema saved this". */
  why: string;
  /** Slid in because of something you just did. */
  grown?: boolean;
}

export interface ModuleCard { pc: PublicCollection; note?: string }
export type FeedModule = { kind: "module"; key: string; title: string; sub: string } & (
  | { type: "collections"; cards: ModuleCard[] }
  | { type: "groups"; groups: { id: string; reason: string }[] }
  | { type: "search"; terms: { label: string; topic: Topic }[] }
);
export type FeedEntry = FeedThing | FeedModule;

/** Which feed: everything for you, people you follow, or one topic. */
export type FeedScope = "foryou" | "following" | Topic;

export interface FeedCtx {
  mind: Mind | null;
  chats: Chat[];
  me: string;
  picks: string[];
  follows: string[];
  scope: FeedScope;
  nameOf: (id: string) => string;
}

/** One visit's worth of feed: what's been shown, what you just did, where the next module goes. */
export interface FeedSession {
  seed: number;
  seen: Set<string>;
  /** Shown, oldest first: a thing comes back only once a few hundred others have. */
  order: string[];
  /** What you opened or saved last, newest first. */
  recent: { item: string; col: string }[];
  /** The last few collections served, so a new page doesn't start with the one the last ended on. */
  tail: string[];
  turn: number;
  page: number;
  sinceModule: number;
  nextModuleAt: number;
  modules: string[];
  mineAt: number;
}

export function newSession(): FeedSession {
  const seed = Math.floor(Math.random() * 1e9);
  return { seed, seen: new Set(), order: [], recent: [], tail: [], turn: 0, page: 0, sinceModule: 0, nextModuleAt: 9 + (seed % 6), modules: [], mineAt: 0 };
}

/** You opened or saved this: the next page leans toward it. */
export function engage(s: FeedSession, item: PublicItem, col: PublicCollection) {
  s.recent = [{ item: item.id, col: col.id }, ...s.recent.filter((r) => r.item !== item.id)].slice(0, 5);
}

/* ===========================================================================
   Gathering and scoring
   =========================================================================== */

/** A stable 0..1 from a string and a seed. */
function hash(text: string, seed: number) {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967295;
}

interface Cand {
  item: PublicItem;
  col: PublicCollection;
  /** A plain picture (a photo, a video's still): what the wall is made of. */
  pic: boolean;
  /** Anything else (a note, a flashcard, a link, a book): a card, one in six at most. */
  words: boolean;
  /** Made to be used (a palette, a checklist, a goal, a habit): comes in now and then. */
  tool: boolean;
  /** Wider than it's tall: a run of these makes the columns move in step. */
  wide: boolean;
  base: number;
}

const isPicture = (item: PublicItem) => (item.kind === "image" || item.kind === "video") && hasPicture(item);

/** Your topics, strongest first, each 0..1: your Mind and groups, what you picked, and what you've done here. */
function weightsOf(ctx: FeedCtx, taste: Taste) {
  const w = new Map<Topic, number>();
  for (const [t, v] of interestsOf(ctx.mind, ctx.chats, ctx.me)) w.set(t, v);
  for (const t of ctx.picks) w.set(t as Topic, (w.get(t as Topic) ?? 0) + 6);
  for (const [t, v] of Object.entries(taste.topics) as [Topic, number][]) w.set(t, (w.get(t) ?? 0) + v * 1.5);
  const max = Math.max(1, ...w.values());
  for (const [t, v] of w) w.set(t, Math.max(-1, v / max));
  return w;
}

/** Collections friends have saved or made: people you share a chat with. */
function friendsCollections(ctx: FeedCtx) {
  const friends = friendsOf(ctx.chats, ctx.me);
  const ids = new Set<string>();
  for (const a of ACTIVITY) if (friends.has(a.by) && a.collectionId) ids.add(a.collectionId);
  return { friends, ids };
}

function gather(ctx: FeedCtx, s: FeedSession, taste: Taste) {
  const w = weightsOf(ctx, taste);
  const follows = new Set(ctx.follows);
  const { friends, ids: friendSaved } = friendsCollections(ctx);
  const now = Date.now();
  const inScope = (c: PublicCollection) =>
    ctx.scope === "foryou" ? true
    : ctx.scope === "following" ? follows.has(c.by) || friends.has(c.by) || friendSaved.has(c.id)
    : c.topics.includes(ctx.scope);
  const cands: Cand[] = [];
  for (const col of allPublic()) {
    if (col.by === ctx.me || taste.hidden[col.id] || !inScope(col)) continue;
    const topical = col.topics.reduce((sum, t) => sum + (w.get(t) ?? 0), 0);
    const colTaste = Math.max(-4, Math.min(6, taste.collections[col.id] ?? 0)) * 0.25;
    const person = (follows.has(col.by) ? 1 : 0) + (friends.has(col.by) ? 0.6 : 0) + Math.max(-3, Math.min(5, taste.creators[col.by] ?? 0)) * 0.2;
    const pop = Math.log10(col.saves + 1) * 0.15;
    const fresh = now - col.updatedAt < 4 * DAY ? 0.3 : 0;
    for (const item of col.items) {
      if (!onWall(item)) continue;
      const pic = isPicture(item);
      const tool = isTool(item);
      const shape = shapeOf(item) ?? 1.3;
      // Tall pictures make the wall: they're what Pinterest is made of.
      const base = 2.2 * topical + colTaste + person + (pic ? 1.6 : tool ? 1.1 : 0) + (pic && shape >= 1.15 ? 0.35 : 0) + pop + fresh + hash(item.id, s.seed) * 0.9;
      cands.push({ item, col, pic, tool, words: !pic && !tool, wide: pic && shape < 0.9, base });
    }
  }
  return { cands, w, follows, friends, friendSaved };
}

/**
 * How much sharing a topic says: a rare one (Vienna, Coffee) a lot, a broad
 * one (Travel, Photography) a little, by how many collections carry it.
 */
function topicWeights(): Map<Topic, number> {
  const all = allPublic();
  const n = new Map<Topic, number>();
  for (const c of all) for (const t of c.topics) n.set(t, (n.get(t) ?? 0) + 1);
  return new Map([...n].map(([t, k]) => [t, 0.6 * Math.log(all.length / k)]));
}

/** How close one thing is to another: same collection, shared tags and topics (rare ones count more), same person. */
function closeness(a: { item: PublicItem; col: PublicCollection }, b: { item: PublicItem; col: PublicCollection }, tw: Map<Topic, number>) {
  if (a.item.id === b.item.id) return -99;
  const tags = new Set(a.item.tags ?? []);
  const sharedTags = (b.item.tags ?? []).filter((t) => tags.has(t)).length;
  const topics = b.col.topics.filter((t) => a.col.topics.includes(t)).reduce((sum, t) => sum + (tw.get(t) ?? 1), 0);
  return (a.col.id === b.col.id ? 2.5 : 0) + sharedTags + topics + (a.col.by === b.col.by ? 0.6 : 0);
}

/* ===========================================================================
   A page
   =========================================================================== */

/** About how many of each source in a page of 24: the plan's 40 / 20 / 15 / 10 / 10 / 5. */
const QUOTA: [Source, number][] = [["interests", 10], ["like", 5], ["people", 3], ["fresh", 2], ["explore", 3], ["popular", 1]];

/** The next page of the feed: things, and now and then a module. */
export function nextPage(ctx: FeedCtx, s: FeedSession, size = 24): FeedEntry[] {
  const taste = readTaste(ctx.me);
  const { cands, w, follows, friends, friendSaved } = gather(ctx, s, taste);
  // Seen everything? For you never ends: the oldest come back, a few hundred later.
  // A topic or Following ends instead, rather than show the same few again.
  let fresh = cands.filter((c) => !s.seen.has(c.item.id));
  if (fresh.length < size && ctx.scope === "foryou") {
    const keep = Math.max(0, s.order.length - Math.min(300, Math.floor(cands.length * 0.6)));
    for (const id of s.order.slice(0, keep)) s.seen.delete(id);
    s.order = s.order.slice(keep);
    fresh = cands.filter((c) => !s.seen.has(c.item.id));
  }

  // Your interest clusters, strongest first: they take turns.
  const clusters = [...w.entries()].filter(([, v]) => v > 0.12).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t]) => t);
  const top = new Set(clusters.slice(0, 3));
  const near = new Set(clusters.flatMap((t) => TOPIC_NEAR[t] ?? []).filter((t) => (w.get(t) ?? 0) < 0.25 && !top.has(t)));
  const recentCands = s.recent
    .map((r) => cands.find((c) => c.item.id === r.item) ?? cands.find((c) => c.col.id === r.col))
    .filter((c): c is Cand => !!c);
  const recentCol = recentCands[0]?.col;
  const tw = topicWeights();
  const now = Date.now();

  /** Ranked lists, one per source. */
  const by = (list: Cand[], score: (c: Cand) => number) => list.map((c) => ({ c, v: score(c) })).sort((a, b) => b.v - a.v).map((x) => x.c);
  const lists: Record<Source, Cand[]> = {
    interests: by(fresh, (c) => c.base),
    like: recentCands.length ? by(fresh.filter((c) => recentCands.some((r) => closeness(r, c, tw) > 1)), (c) => Math.max(...recentCands.map((r) => closeness(r, c, tw))) + c.base * 0.3) : [],
    people: by(fresh.filter((c) => follows.has(c.col.by) || friends.has(c.col.by) || friendSaved.has(c.col.id)), (c) => c.base + (follows.has(c.col.by) ? 2 : 0)),
    fresh: by(fresh.filter((c) => now - c.col.updatedAt < 4 * DAY), (c) => c.base),
    explore: by(fresh.filter((c) => c.col.topics.some((t) => near.has(t)) && !c.col.topics.some((t) => top.has(t))), (c) => Math.log10(c.col.saves + 1) + hash(c.item.id, s.seed + 7) * 2 + (c.pic ? 1 : 0)),
    popular: by(fresh, (c) => Math.log10(c.col.saves + 1) + hash(c.item.id, s.seed + 3)),
  };

  // The order the sources come in this page, shuffled the same way for the same session and page.
  const slots: Source[] = QUOTA.flatMap(([src, n]) => Array.from({ length: Math.round((n * size) / 24) }, () => src));
  slots.sort((a, b) => hash(`${a}${slots.indexOf(a)}`, s.seed + s.page) - hash(`${b}${slots.indexOf(b)}`, s.seed + s.page));
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(hash(`slot${i}`, s.seed + s.page * 31) * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }

  const placed: Cand[] = [];
  const used = new Set<string>();
  const perCreator = new Map<string, number>();
  const ok = (c: Cand, strict: number) => {
    if (used.has(c.item.id)) return false;
    const lastCols = [...s.tail, ...placed.map((p) => p.col.id)].slice(-2);
    if (strict >= 1 && lastCols.includes(c.col.id)) return false;
    if (strict >= 2 && (perCreator.get(c.col.by) ?? 0) >= 3) return false;
    if (strict >= 3 && c.words && placed.slice(-5).some((p) => p.words)) return false;
    if (strict >= 3 && c.tool && placed.slice(-3).some((p) => p.tool)) return false;
    // Tall and wide take turns, so the columns move at different speeds.
    if (strict >= 3 && c.wide && placed.length >= 2 && placed.slice(-2).every((p) => p.wide)) return false;
    // The wall opens on pictures.
    if (strict >= 3 && (c.words || c.tool) && placed.length < 4 && s.page === 0) return false;
    return true;
  };
  /** The first that fits from these lists, in order; the rules loosen only when none of them has one. */
  const take = (tries: [Cand[], ((c: Cand) => boolean)?][]) => {
    for (let strict = 3; strict >= 0; strict--) {
      for (const [list, match] of tries) {
        const c = list.find((x) => (!match || match(x)) && ok(x, strict));
        if (c) return { c, first: list === tries[0][0] && match === tries[0][1] };
      }
    }
    return null;
  };
  const why = (src: Source, c: Cand, cluster?: Topic): string => {
    if (src === "like" && recentCol) return `Like ${recentCol.name}`;
    if (src === "people") return follows.has(c.col.by) ? `${ctx.nameOf(c.col.by)} made this` : friendSaved.has(c.col.id) ? "Friends saved this" : `${ctx.nameOf(c.col.by)} made this`;
    if (src === "fresh") return "New on nod";
    if (src === "explore") return `Something new: ${TOPIC_LABEL[c.col.topics.find((t) => near.has(t)) ?? c.col.topics[0]]}`;
    if (src === "popular") return "Popular on nod";
    const t = cluster ?? c.col.topics.find((x) => top.has(x)) ?? c.col.topics[0];
    return t ? `For ${TOPIC_LABEL[t]}` : "For you";
  };

  const things: FeedThing[] = [];
  for (const src of slots) {
    let cluster: Topic | undefined;
    let got: ReturnType<typeof take>;
    if (src === "interests" && clusters.length && ctx.scope === "foryou") {
      const t = clusters[s.turn++ % clusters.length];
      got = take([[lists.interests, (x) => x.col.topics.includes(t)], [lists.interests]]);
      if (got?.first) cluster = t;
    } else {
      got = take([[lists[src]], [lists.interests]]);
    }
    if (!got) break;
    const c = got.c;
    const from: Source = got.first ? src : "interests";
    placed.push(c);
    used.add(c.item.id);
    perCreator.set(c.col.by, (perCreator.get(c.col.by) ?? 0) + 1);
    things.push({ kind: "thing", item: c.item, collection: c.col, why: why(from, c, cluster) });
  }

  for (const t of things) { s.seen.add(t.item.id); s.order.push(t.item.id); }
  s.tail = things.slice(-2).map((t) => t.collection.id);
  s.page++;

  // A module every 15 to 25 things, somewhere new each time.
  const out: FeedEntry[] = [];
  for (const t of things) {
    out.push(t);
    if (++s.sinceModule >= s.nextModuleAt) {
      const m = moduleFor(ctx, s, taste, recentCol, clusters);
      if (m) out.push(m);
      s.sinceModule = 0;
      s.nextModuleAt = 15 + Math.floor(hash(`mod${s.page}${s.modules.length}`, s.seed) * 11);
    }
  }
  return out;
}

/* ===========================================================================
   Modules: a row across the wall
   =========================================================================== */

type ModuleType = "mine" | "like" | "friends" | "groups" | "following" | "search";

function moduleFor(ctx: FeedCtx, s: FeedSession, taste: Taste, recentCol: PublicCollection | undefined, clusters: Topic[]): FeedModule | null {
  const order: ModuleType[] = ctx.scope === "foryou" ? ["mine", "like", "groups", "friends", "search", "following"]
    : ctx.scope === "following" ? ["friends", "following", "like"]
    : ["like", "search"];
  const visible = (pc: PublicCollection) => pc.by !== ctx.me && !taste.hidden[pc.id] && pc.items.length > 0;
  const key = () => `m-${s.page}-${s.modules.length}-${s.seed % 1000}`;
  // Start after the last one shown, so they take turns.
  const start = (order.indexOf(s.modules[s.modules.length - 1] as ModuleType) + 1) % order.length;
  for (let k = 0; k < order.length; k++) {
    const type = order[(start + k) % order.length];
    // Groups and friends don't change while you scroll: once a visit is enough.
    if ((type === "groups" || type === "friends") && s.modules.includes(type)) continue;
    const done = (m: FeedModule) => { s.modules.push(type); return m; };
    if (type === "mine" && ctx.mind) {
      const mine = ctx.mind.collections.filter((c) => !isUnassigned(c));
      for (let i = 0; i < mine.length; i++) {
        const c = mine[(s.mineAt + i) % mine.length];
        const cards = relatedToMine(ctx.mind, c, ctx.me, 8).filter(visible).slice(0, 6);
        if (cards.length >= 2) {
          s.mineAt = (s.mineAt + i + 1) % mine.length;
          return done({ kind: "module", key: key(), type: "collections", title: `Ideas for ${c.emoji} ${c.name}`, sub: "From your Mind", cards: cards.map((pc) => ({ pc })) });
        }
      }
    }
    if (type === "like" && recentCol && !recentCol.single) {
      const cards = relatedCollections(recentCol, 10).filter(visible).slice(0, 6);
      if (cards.length >= 2) return done({ kind: "module", key: key(), type: "collections", title: `More like ${recentCol.name}`, sub: "Because you looked at it", cards: cards.map((pc) => ({ pc })) });
    }
    if (type === "friends") {
      const seen = new Set<string>();
      const cards = friendActivity(ctx.chats, ctx.me)
        .filter((a) => a.collectionId && !seen.has(a.collectionId) && seen.add(a.collectionId))
        .map((a) => ({ a, pc: allPublic().find((p) => p.id === a.collectionId) }))
        .filter((x): x is { a: typeof x.a; pc: PublicCollection } => !!x.pc && visible(x.pc))
        .map(({ a, pc }) => ({ pc, note: `${ctx.nameOf(a.by)} ${a.kind === "made" ? "made" : "saved"} this` }));
      if (cards.length >= 2) return done({ kind: "module", key: key(), type: "collections", title: "Friends saved", sub: "People you chat with", cards });
    }
    if (type === "groups") {
      const groups = rankGroups(ctx.mind, ctx.chats, ctx.me, ctx.nameOf).slice(0, 6).map((r) => ({ id: r.value.id, reason: r.reason }));
      if (groups.length >= 2) return done({ kind: "module", key: key(), type: "groups", title: "Groups for you", sub: "Public groups you can join", groups });
    }
    if (type === "following" && ctx.follows.length) {
      const cards = ctx.follows.flatMap((who) => collectionsBy(who)).filter(visible).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 6);
      if (cards.length >= 2) return done({ kind: "module", key: key(), type: "collections", title: "New from people you follow", sub: "Updated lately", cards: cards.map((pc) => ({ pc })) });
    }
    if (type === "search") {
      const base: Topic[] = ctx.scope === "foryou" || ctx.scope === "following" ? clusters : [ctx.scope];
      // A different few each time it comes round.
      const all = [...new Set([...base.flatMap((t) => TOPIC_NEAR[t] ?? []), ...base])].filter((t) => t !== ctx.scope);
      const turn = s.modules.filter((m) => m === "search").length;
      const terms = Array.from({ length: Math.min(6, all.length) }, (_, i) => all[(turn * 4 + i) % all.length])
        .map((t) => ({ label: TOPIC_LABEL[t], topic: t }));
      if (terms.length >= 3) return done({ kind: "module", key: key(), type: "search", title: "Try something new", sub: "Topics next to yours", terms });
    }
  }
  return null;
}

/* ===========================================================================
   More like one thing: slid in after a tap, and endless under a thing's page
   =========================================================================== */

/**
 * Things like this one, best first, none of `exclude`: the closest share its
 * collection, tags, topics or maker; when those run out, what you're into.
 */
export function relatedThings(ctx: FeedCtx, item: PublicItem, col: PublicCollection, n: number, exclude: Set<string>, seed = 1): FeedThing[] {
  const taste = readTaste(ctx.me);
  const { cands } = gather({ ...ctx, scope: "foryou" }, { ...newSession(), seed }, taste);
  const me = { item, col };
  const tw = topicWeights();
  const pool = cands.filter((c) => !exclude.has(c.item.id) && c.item.id !== item.id);
  const close = pool
    .map((c) => ({ c, v: closeness(me, c, tw) }))
    .filter((x) => x.v > 1)
    .map((x) => ({ c: x.c, v: x.v + (x.c.pic ? 1.2 : 0) + hash(x.c.item.id, seed) * 0.9 }))
    .sort((a, b) => b.v - a.v)
    .map((x) => x.c);
  const rest = pool.filter((c) => !close.includes(c)).sort((a, b) => b.base - a.base);
  const out: FeedThing[] = [];
  const perCol = new Map<string, number>();
  let words = 0;
  let tools = 0;
  for (const c of [...close, ...rest]) {
    if (out.length >= n) break;
    // A mix: a few from any one collection per batch, and only now and then a card of words.
    if ((perCol.get(c.col.id) ?? 0) >= Math.max(2, Math.ceil(n / 5))) continue;
    if (c.words && words >= Math.max(1, Math.floor(n / 6))) continue;
    if (c.tool && tools >= Math.max(1, Math.floor(n / 4))) continue;
    perCol.set(c.col.id, (perCol.get(c.col.id) ?? 0) + 1);
    if (c.words) words++;
    if (c.tool) tools++;
    out.push({ kind: "thing", item: c.item, collection: c.col, why: close.includes(c) ? `Like ${item.title || col.name}` : "For you" });
  }
  return out;
}
