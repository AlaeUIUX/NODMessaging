"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isOffline } from "@/lib/chat/api";
import { chatIdentity, initials, TONES } from "@/lib/chat/avatar";
import { Emoji, emojify } from "@/lib/chat/emoji";
import {
  addCollection, addedFrom, allPublic, asBlock, friendsOf, hasPicture, onWall as publicOnWall, peopleLine, publicCollection, publicItem, publishedThings, rankGroups,
  saveItem, shapeOf, suggestCollection, TOPIC_LABEL, topicsOnExplore, type PublicCollection, type PublicItem, type Ranked, type Topic,
  type WallEntry, type WallThing,
} from "@/lib/chat/explore";
import { OPEN_EXPLORE, takePendingExplore, toggleFollow, updateExploreFlags, useExploreFlags } from "@/lib/chat/exploreFlags";
import { engage, newSession, nextPage, record, relatedThings, type FeedCtx, type FeedModule, type FeedSession, type FeedThing } from "@/lib/chat/feed";
import { addMember, groupInfo, landingChannel } from "@/lib/chat/groups";
import { failureText, isUnassigned, makeCollection, MIND_FAILED, place, sendItem, useMind, type Mind, type MindFailure } from "@/lib/chat/mind";
import { useChat, userById } from "@/lib/chat/store";
import type { Attachment, Chat } from "@/lib/chat/types";
import Avatar from "./Avatar";
import { DragScroll } from "./Composer";
import {
  appendFeed, ClusterRow, CollectionPage, CollectionStrip, creator, CreatorPage, Endless, FeedWall, insertAfterThing, InterestsSheet, mapThings, prependThing,
  removeThing, restoreThing, SimilarPage, thingsIn, ThingPage, Wall, type ExploreNav, type FeedSeg, type FeedSpot,
} from "./ExplorePages";
import { GroupBanner } from "./Groups";
import { IconBookmark, IconCheck, IconClose, IconEdit, IconFolder, IconOpen, IconPlus, IconSearch, IconShare, IconSparkles, IconUserGroup } from "./Icons";
import { ChipSkeleton, ExploreSkeleton, LoadFailed, RowSkeleton, useFirstLoad, useSettled } from "./Loading";
import Logo from "./Logo";
import { BlockView, KIND_LABEL } from "./MindBlocks";
import { HoldMenu, useHoldMenu, type HoldAction } from "./MindHold";
import { AddPublicSheet, EditPublicSheet, TakeDownAlert, targetOf, YourPage, type Posted, type PublicTarget } from "./Publish";
import { Sheet } from "./ui";
import styles from "./chat.module.css";
import x from "./explore.module.css";

/**
 * Explore, after Pinterest and Cosmos: one wall of pictures that goes on as
 * long as you scroll (lib/chat/feed.ts picks what comes next), with a row of
 * collections, groups or topics across it now and then. It answers you: open
 * something and come back, and things like it have slid in around it. Hold a
 * thing to save, send, find similar or say you're not interested. Anything
 * opens as a page (ExplorePages.tsx) without saving it; saving is one tap.
 */

type Chip = "foryou" | "following" | Topic;
type PageRef = { key: number; kind: "collection" | "thing" | "creator" | "similar"; id: string; from?: string; why?: string; leaving?: boolean };
/** One chip's feed for this visit: what's been shown, and how it's laid out. */
interface FeedState { session: FeedSession; segs: FeedSeg[]; cols: number; grown: Set<string>; /** A topic or Following that's run out. */ done?: boolean }

const count = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, "")}k` : String(n));
const short = (id: string) => creator(id).name.split(" ")[0];
/** Where a thing is from, in a line: its collection, or who made it public when it's on its own. */
const fromLine = (pc: PublicCollection) => (pc.single ? `From ${short(pc.by)}` : `From ${pc.emoji} ${pc.name}`);
/** What a new collection made for it is called: after the collection it's from, or its topic. */
const newName = (pc: PublicCollection) => (pc.single ? TOPIC_LABEL[pc.topics[0]] ?? "From Explore" : pc.name);
/** The wall with your own things as your Mind has them now. */
const asNow = (segs: FeedSeg[], mind: Mind | null, me: string) => mapThings(segs, (t) => {
  if (t.collection.by !== me) return t;
  const now = mind ? publicItem(t.item.id) : null;
  return now ? { ...t, item: now.item, collection: now.collection } : null;
});
const pictureOf = (item: PublicItem) => item.image ?? item.attachment?.url ?? item.attachment?.dataUrl ?? null;

export default function ExploreTab({ onOpenChat, onSettings }: { onOpenChat: (chat: Chat) => void; onSettings: () => void }) {
  const { state, me, updateGroup } = useChat();
  const { mind, update } = useMind(me);
  const flags = useExploreFlags(me);
  const meUser = userById(me);
  const [query, setQuery] = useState("");
  const [chip, setChip] = useState<Chip>("foryou");
  const [sheet, setSheet] = useState<React.ReactNode>(null);
  const [pages, setPages] = useState<PageRef[]>([]);
  const [toast, setToast] = useState<{ text: string; id: number; leaving?: boolean; action?: { label: string; run: () => void } } | null>(null);
  /** Saved this visit: which Mind collection, and the new item's id there (so Change can move it). */
  const [saved, setSaved] = useState<Record<string, { col: string; block: string }>>({});
  /** The interests question, put off for this visit only. */
  const [notNow, setNotNow] = useState(false);
  const chats = state.data.chats;
  const picks = flags.topics ?? [];

  const flash = useCallback((text: string, action?: { label: string; run: () => void }) => {
    const id = Date.now();
    setToast({ text, id, action });
    const stay = action ? 4000 : 2200;
    setTimeout(() => setToast((t) => (t?.id === id ? { ...t, leaving: true } : t)), stay);
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), stay + 220);
  }, [setToast]);
  // Explore comes from the server in the real app: the first visit this session waits for it, and may not get it.
  const load = useFirstLoad(`explore:${me}`, { canFail: true });
  useEffect(() => {
    const failed = (e: Event) => {
      const d = (e as CustomEvent<MindFailure>).detail;
      if (d.userId !== me) return;
      // Something of yours made public, changed or taken down: said as what it was, with Try again.
      if (d.change === "publish") flash(failureText(d), d.retry && { label: "Try again", run: d.retry });
      else flash(`Couldn't save to Mind. ${isOffline() ? "You're offline." : "Try again."}`);
    };
    window.addEventListener(MIND_FAILED, failed);
    return () => window.removeEventListener(MIND_FAILED, failed);
  }, [me, flash]);
  const closeSheet = () => setSheet(null);

  /* ---- the feed: one per chip this visit, so what you've seen stays put ---- */
  const scrollRef = useRef<HTMLDivElement>(null);
  const [feeds, setFeeds] = useState<Partial<Record<Chip, FeedState>>>({});
  const ctxFor = (scope: Chip): FeedCtx => ({ mind, chats, me, picks, follows: flags.follows, scope, nameOf: short });
  /** A new feed for a chip: two pages to start, in as many columns as fit. */
  const startFeed = (c: Chip) => {
    const session = newSession();
    const cols = (scrollRef.current?.clientWidth ?? 390) >= 620 ? 3 : 2;
    const ctx = ctxFor(c);
    let segs = appendFeed([], [...nextPage(ctx, session), ...nextPage(ctx, session)], cols);
    // What you posted in the last day comes first in For you, newest on top.
    if (c === "foryou") {
      const recent = publishedThings(me).filter((s) => !s.covered && publicOnWall(s.items[0]) && Date.now() - s.updatedAt < 24 * 3600_000).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 2);
      for (const s of recent.reverse()) segs = prependThing(segs, { kind: "thing", item: s.items[0], collection: s, why: "You made this public" }, cols);
    }
    const f: FeedState = { session, segs, cols, grown: new Set() };
    setFeeds((m) => ({ ...m, [c]: f }));
  };
  const changeSegs = (c: Chip, fn: (segs: FeedSeg[]) => FeedSeg[]) =>
    setFeeds((m) => { const cur = m[c]; return cur ? { ...m, [c]: { ...cur, segs: fn(cur.segs) } } : m; });
  useEffect(() => {
    if (load.state !== "ready" || feeds[chip]) return;
    startFeed(chip);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chip, load.state]);
  const feed = feeds[chip] ?? null;
  // Your own things on the wall as they are in Mind now: gone once taken down, changed once edited, back if that didn't go through.
  const segs = feed ? asNow(feed.segs, mind, me) : [];
  const loadMore = () => {
    if (!feed || feed.done) return;
    const entries = nextPage(ctxFor(chip), feed.session);
    if (!entries.some((e) => e.kind === "thing")) {
      setFeeds((m) => { const cur = m[chip]; return cur ? { ...m, [chip]: { ...cur, done: true } } : m; });
      return;
    }
    changeSegs(chip, (segs) => appendFeed(segs, entries, feed.cols));
  };
  /** More like a thing you just opened or saved, slid in right around it. */
  const grow = (c: Chip, item: PublicItem, col: PublicCollection) => {
    const f = feeds[c];
    if (!f || f.grown.has(item.id)) return;
    f.grown.add(item.id);
    const n = item.id.length % 2 ? 4 : 3;
    const more = relatedThings(ctxFor(c), item, col, n, f.session.seen, f.session.seed).map((t) => ({ ...t, grown: true }));
    for (const t of more) { f.session.seen.add(t.item.id); f.session.order.push(t.item.id); }
    changeSegs(c, (segs) => insertAfterThing(segs, item.id, more));
  };
  const selectChip = (c: Chip) => {
    // The chip you're on, tapped again: back to the top, with a fresh feed.
    if (c === chip) {
      startFeed(c);
      scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setChip(c);
    scrollRef.current?.scrollTo({ top: 0 });
  };

  /*
   * ---- the top, as in a chat: the wall scrolls under it and dissolves into a
   * blur. Scrolled, the title folds away and the search bar stays, glass; the
   * chips go on the way down and come back on the way up. ----
   */
  const [top, setTop] = useState({ scrolled: false, folded: false, chipsAway: false });
  const lastY = useRef(0);
  const onScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const y = e.currentTarget.scrollTop;
    const d = y - lastY.current;
    lastY.current = y;
    setTop((s) => {
      const next = { scrolled: y > 4, folded: y > 56, chipsAway: y < 120 ? false : d > 10 ? true : d < -10 ? false : s.chipsAway };
      return next.scrolled === s.scrolled && next.folded === s.folded && next.chipsAway === s.chipsAway ? s : next;
    });
  };

  /* ---- pages: a stack, each sliding in over the last ---- */
  const push = useCallback((p: Omit<PageRef, "key">) => setPages((s) => [...s.filter((q) => !q.leaving), { ...p, key: Date.now() + Math.random() }]), []);
  const back = () => {
    setPages((s) => s.map((p, i) => (i === s.length - 1 ? { ...p, leaving: true } : p)));
    setTimeout(() => setPages((s) => s.filter((p) => !p.leaving)), 220);
  };
  // Mind's "Related on Explore" (or a shared link) opens a collection here.
  useEffect(() => {
    const take = () => { const id = takePendingExplore(); if (id) push({ kind: "collection", id }); };
    take();
    window.addEventListener(OPEN_EXPLORE, take);
    return () => window.removeEventListener(OPEN_EXPLORE, take);
  }, [push]);
  // Back on the wall after opening something from it: more like it slides in.
  const pendingGrow = useRef<{ chip: Chip; item: PublicItem; col: PublicCollection } | null>(null);
  useEffect(() => {
    if (pages.length || !pendingGrow.current) return;
    const g = pendingGrow.current;
    pendingGrow.current = null;
    const t = setTimeout(() => grow(g.chip, g.item, g.col), 180);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pages.length]);

  /* ---- saving ---- */
  const saveTo = (item: PublicItem, colId: string, from?: PublicCollection) => {
    let block = "";
    update((m) => { const r = saveItem(m, item, colId); block = r.id; return r.mind; });
    setSaved((s) => ({ ...s, [item.id]: { col: colId, block } }));
    if (from) {
      record(me, "save", from);
      if (feed) engage(feed.session, item, from);
    }
  };
  /** Into the collection that fits, at once; Change on the toast picks another. */
  const quickSave = (item: PublicItem, from: PublicCollection) => {
    const target = suggestCollection(mind, from.topics as Topic[]);
    if (target) {
      saveTo(item, target.id, from);
      flash(`Saved to ${target.emoji} ${target.name}`, { label: "Change", run: () => change(item, from) });
    } else {
      const col = makeCollection(newName(from), from.emoji, from.tone);
      update((m) => ({ ...m, collections: [...m.collections, col] }));
      saveTo(item, col.id, from);
      flash(`Saved to a new ${from.emoji} ${newName(from)}`, { label: "Change", run: () => change(item, from) });
    }
  };
  /** Pick the collection: moves it if it's already saved, saves it if not. */
  const change = (item: PublicItem, from: PublicCollection) => setSheet(
    <SaveSheet
      item={item}
      from={from}
      current={saved[item.id]?.col}
      onClose={closeSheet}
      onPick={(colId) => {
        const col = mind?.collections.find((c) => c.id === colId);
        const was = saved[item.id];
        if (was) {
          update((m) => place(m, was.block, { collectionId: colId }));
          setSaved((s) => ({ ...s, [item.id]: { ...was, col: colId } }));
          if (col) flash(`Moved to ${col.emoji} ${col.name}`);
        } else {
          saveTo(item, colId, from);
          if (col) flash(`Saved to ${col.emoji} ${col.name}`);
        }
      }}
      onNew={() => {
        const col = makeCollection(newName(from), from.emoji, from.tone);
        update((m) => saveItem({ ...m, collections: [...m.collections, col] }, item, col.id).mind);
        setSaved((s) => ({ ...s, [item.id]: { col: col.id, block: "" } }));
        record(me, "save", from);
        flash(`Saved to ${from.emoji} ${newName(from)}`);
      }}
    />,
  );
  const add = (pc: PublicCollection) => {
    if (addedFrom(mind, pc.id)) return;
    update((m) => addCollection(m, pc).mind);
    record(me, "save", pc);
    flash(`Saved ${pc.emoji} ${pc.name} to Mind`);
  };
  const join = (group: Chat) => {
    updateGroup(group.id, (g) => addMember(g, me));
    flash(`Joined ${group.name}`, { label: "Open", run: () => onOpenChat(landingChannel(chats, group, me)) });
  };
  const showGroup = (group: Chat, reason?: string) => setSheet(
    <GroupSheet groupId={group.id} reason={reason} onClose={closeSheet} onJoin={join} onOpen={(g) => onOpenChat(landingChannel(chats, g, me))} />,
  );
  const send = (item: PublicItem, from: PublicCollection) => setSheet(
    <SendThingSheet item={item} from={from} onClose={closeSheet} onSent={(text) => { record(me, "send", from); flash(text); }} />,
  );

  const openThing = (item: PublicItem, from: PublicCollection, why?: string) => {
    record(me, "open", from);
    if (feed) engage(feed.session, item, from);
    push({ kind: "thing", id: item.id, from: from.id, why });
  };
  /** From the wall itself: when you come back, more like it slides in. */
  const openFromFeed = (t: FeedThing) => {
    pendingGrow.current = { chip, item: t.item, col: t.collection };
    openThing(t.item, t.collection, t.why);
  };

  /* ---- yours: adding, changing and taking down ---- */
  /** Photos still going up: they're on Explore once they have. */
  const [going, setGoing] = useState<string[]>([]);
  const putOnWall = useCallback((blockId: string) => {
    const pc = publishedThings(me).find((s) => s.items[0].id === `${s.id}:${blockId}`);
    if (!pc || !publicOnWall(pc.items[0])) return;
    setFeeds((m) => (m.foryou ? { ...m, foryou: { ...m.foryou, segs: prependThing(m.foryou.segs, { kind: "thing", item: pc.items[0], collection: pc, why: "You made this public", grown: true }, m.foryou.cols) } } : m));
  }, [me, setFeeds]);
  const posted = (r: Posted) => {
    if ("collectionId" in r.target) {
      const id = `pub-${me}-${r.target.collectionId}`;
      flash(`${r.name} is on Explore`, { label: "Open", run: () => push({ kind: "collection", id }) });
      return;
    }
    const { blockId } = r.target;
    if (r.waiting) {
      setGoing((g) => [...g, blockId]);
      flash(isOffline() ? "It goes on Explore once you’re back online." : "Uploading. It’s on Explore when it’s done.");
      return;
    }
    putOnWall(blockId);
    if (!pages.length) {
      setChip("foryou");
      setQuery("");
      scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    }
    flash("It’s on Explore, and in your Mind.");
  };
  useEffect(() => {
    if (!going.length || !mind) return;
    const settled = going.filter((id) => mind.blocks[id]?.unsent !== "waiting");
    if (!settled.length) return;
    const t = setTimeout(() => {
      setGoing((g) => g.filter((id) => !settled.includes(id)));
      for (const id of settled) {
        const b = mind.blocks[id];
        if (b?.unsent === "failed") flash("Couldn’t upload it.", { label: "Try again", run: () => { setGoing((g) => [...g, id]); sendItem(me, id); } });
        else if (b) { putOnWall(id); flash("It’s on Explore, and in your Mind."); }
      }
    });
    return () => clearTimeout(t);
  }, [going, mind, me, flash, putOnWall]);
  const addPublic = () => setSheet(<AddPublicSheet me={me} onClose={closeSheet} onPosted={posted} />);
  const takeDown = (target: PublicTarget) => setSheet(
    <TakeDownAlert
      me={me}
      target={target}
      onClose={closeSheet}
      onDone={(name) => {
        // Its own page has nothing to show now, so it closes too.
        setPages((s) => s.filter((p) => (p.kind === "creator" ? true : p.kind === "collection" ? !!publicCollection(p.id) : !!publicItem(p.id))));
        flash(`${name} is off Explore. It’s still in your Mind.`);
      }}
    />,
  );
  const editPublic = (target: PublicTarget) => setSheet(<EditPublicSheet me={me} target={target} onClose={closeSheet} onSaved={() => flash("Saved")} onTakeDown={() => takeDown(target)} />);

  const nav: ExploreNav = {
    me,
    openCollection: (id) => push({ kind: "collection", id }),
    openThing,
    openCreator: (id) => push({ kind: "creator", id }),
    findSimilar: (item, from) => {
      record(me, "similar", from);
      push({ kind: "similar", id: item.id, from: from.id });
    },
    related: (item, from, n, exclude) => relatedThings(ctxFor("foryou"), item, from, n, exclude, feeds.foryou?.session.seed ?? 1),
    suggest: (pc) => {
      const c = suggestCollection(mind, pc.topics as Topic[]);
      return c ? { emoji: c.emoji, name: c.name } : null;
    },
    send,
    back,
    savedTo: (id) => {
      const s = saved[id];
      const col = s && mind?.collections.find((c) => c.id === s.col);
      return col ? { colName: col.name, colEmoji: col.emoji } : null;
    },
    save: quickSave,
    change,
    added: (pcId) => !!addedFrom(mind, pcId),
    saveCollection: add,
    following: (who) => flags.follows.includes(who),
    follow: (who) => {
      const was = flags.follows.includes(who);
      toggleFollow(me, who);
      flash(was ? `Unfollowed ${short(who)}` : `Following ${short(who)}.`);
    },
    share: (what) => {
      const top = pages[pages.length - 1];
      const id = top?.kind === "collection" ? top.id : top?.from ?? "";
      const link = `${window.location.origin}/?explore=${encodeURIComponent(id)}`;
      void navigator.clipboard?.writeText(link).catch(() => {});
      flash(`Link to ${what} copied`);
    },
    manage: (pc) => editPublic(targetOf(pc)),
  };

  /* ---- Not interested: off the wall, that collection rests for a few days, and Undo puts it back ---- */
  const [leaving, setLeaving] = useState<Set<string>>(new Set());
  const notInterested = (t: WallThing) => {
    const c = chip;
    record(me, "hide", t.collection);
    setLeaving((s) => new Set(s).add(t.item.id));
    // Where it was, for Undo (found as it's taken out).
    const undo: { at: FeedSpot | null; thing: FeedThing | null } = { at: null, thing: null };
    setTimeout(() => {
      changeSegs(c, (segs) => {
        const r = removeThing(segs, t.item.id);
        if (r.at) { undo.at = r.at; undo.thing = r.thing; }
        return r.segs;
      });
      setLeaving((s) => { const n = new Set(s); n.delete(t.item.id); return n; });
    }, 260);
    flash("You’ll see less of this.", {
      label: "Undo",
      run: () => {
        record(me, "unhide", t.collection);
        const { at, thing } = undo;
        if (at && thing) changeSegs(c, (segs) => restoreThing(segs, at, { ...thing, grown: true }));
      },
    });
  };

  /* ---- hold for a menu, like a message ---- */
  const hold = useHoldMenu();
  const menu = (el: HTMLElement, title: React.ReactNode, actions: HoldAction[]) => setSheet(<HoldMenu anchor={el} title={title} actions={actions} onClose={closeSheet} />);
  const holdThing = (t: WallThing) => hold((el) => {
    const into = nav.suggest(t.collection);
    const onWall = !pages.length && !q;
    menu(el, t.item.title || KIND_LABEL[t.item.kind], [
      ...(t.collection.by === me ? [] : [
        saved[t.item.id]
          ? { id: "move", label: "Move to…", icon: <IconFolder />, run: () => change(t.item, t.collection) }
          : {
            id: "save", label: into ? `Save to ${into.name}` : "Save", icon: <IconBookmark />, run: () => {
              quickSave(t.item, t.collection);
              if (onWall) grow(chip, t.item, t.collection);
            },
          },
      ]),
      { id: "send", label: "Send to a chat", icon: <IconShare />, run: () => send(t.item, t.collection) },
      { id: "similar", label: "Find similar", icon: <IconSearch />, run: () => nav.findSimilar(t.item, t.collection) },
      // Public on its own: there's no collection to see, so whoever made it.
      ...(!t.collection.single ? [{ id: "from", label: `See ${t.collection.name}`, icon: <IconSparkles />, run: () => nav.openCollection(t.collection.id) }]
        : t.collection.by !== me ? [{ id: "from", label: `More from ${short(t.collection.by)}`, icon: <IconUserGroup />, run: () => nav.openCreator(t.collection.by) }] : []),
      ...(t.collection.single && t.collection.by === me ? ["sep" as const,
        { id: "edit", label: "Edit description", icon: <IconEdit />, run: () => editPublic(targetOf(t.collection)) },
        { id: "down", label: "Take down", icon: <IconClose />, danger: true, run: () => takeDown(targetOf(t.collection)) }] : []),
      ...(onWall && t.collection.by !== me ? ["sep" as const, { id: "hide", label: "Not interested", icon: <IconClose />, danger: true, run: () => notInterested(t) }] : []),
    ]);
  });
  const holdCollection = (pc: PublicCollection) => hold((el) => menu(el, emojify(`${pc.emoji} ${pc.name}`), [
    { id: "open", label: "Open", icon: <IconOpen />, run: () => nav.openCollection(pc.id) },
    ...(pc.by === me || addedFrom(mind, pc.id) ? [] : [{ id: "add", label: "Save collection", icon: <IconBookmark />, run: () => add(pc) }]),
    { id: "who", label: `More from ${short(pc.by)}`, icon: <IconUserGroup />, run: () => nav.openCreator(pc.by) },
  ]));

  /* ---- rows across the wall ---- */
  const renderModule = (m: FeedModule) => (
    <section className={x.fModule} aria-label={m.title}>
      <div className={x.fModuleHead}>
        <b>{emojify(m.title)}</b>
        <small>{m.sub}</small>
      </div>
      {m.type === "collections" ? (
        <ClusterRow cards={m.cards} nav={nav} holdCollection={holdCollection} />
      ) : m.type === "groups" ? (
        <DragScroll className={x.rail} sideWheel={false} glide>
          {m.groups.map(({ id, reason }) => {
            const g = chats.find((c) => c.id === id);
            if (!g) return null;
            const joined = g.memberIds.includes(me);
            return (
              <div key={id} className={x.groupCard} style={{ ["--tone" as string]: TONES[g.tone ?? "graphite"] }}>
                <button className={x.groupMain} onClick={() => showGroup(g, reason)}>
                  <span className={x.groupAvatar}><Avatar glyph={initials(g.name)} tone={g.tone ?? "graphite"} photo={g.photo} size={44} /></span>
                  <span className={x.groupName}>{g.name}</span>
                  <span className={x.groupMeta}>{count(groupInfo(g).discover?.members ?? g.memberIds.length)} people</span>
                  <span className={x.groupReason}>{reason}</span>
                </button>
                <button className={`${styles.primaryWide} ${x.join} ${joined ? x.joined : ""}`} onClick={() => join(g)} disabled={joined}>{joined ? <><IconCheck size={14} /> Joined</> : "Join"}</button>
              </div>
            );
          })}
        </DragScroll>
      ) : (
        <div className={x.fTerms}>
          {m.terms.map((t) => <button key={t.topic} className={styles.chip} onClick={() => selectChip(t.topic)}>{t.label}</button>)}
        </div>
      )}
    </section>
  );

  /* ---- search: collections, then things, then groups ---- */
  const [groupPicks] = useState(() => rankGroups(mind, chats, me, short).map((r) => ({ id: r.value.id, score: r.score, reason: r.reason })));
  const groups: Ranked<Chat>[] = groupPicks
    .map((p) => ({ ...p, value: chats.find((c) => c.id === p.id) }))
    .filter((p): p is Ranked<Chat> & { id: string } => !!p.value && !p.value.removedAt);
  const q = query.trim().toLowerCase();
  const found = q ? (() => {
    const cols = allPublic().filter((c) => !c.single && [c.name, c.description, creator(c.by).name, ...c.topics.map((t) => TOPIC_LABEL[t])].some((s) => s.toLowerCase().includes(q)));
    const things: WallEntry[] = allPublic().flatMap((c) => c.items
      // A thing matches on its words, or on its collection's topics ("cinematography" finds film).
      .filter((i) => publicOnWall(i) && `${i.title} ${i.body ?? ""} ${i.note ?? ""} ${(i.tags ?? []).join(" ")} ${c.topics.map((t) => TOPIC_LABEL[t]).join(" ")}`.toLowerCase().includes(q))
      .map((item) => ({ kind: "thing" as const, item, collection: c })))
      .sort((a, b) => Number(hasPicture(b.item)) - Number(hasPicture(a.item)))
      .slice(0, 40);
    const gs = groups.filter((r) => [r.value.name, groupInfo(r.value).description, ...(groupInfo(r.value).discover?.topics ?? [])].some((s) => s.toLowerCase().includes(q)));
    return { cols: cols.slice(0, 8), things, groups: gs };
  })() : null;
  const searching = useSettled(q);
  const topics = topicsOnExplore(picks);
  const page = pages[pages.length - 1];
  const chipsAway = top.chipsAway && !q;

  return (
    <>
      <div className={`${x.exHome} ${top.scrolled ? x.isScrolled : ""} ${top.folded ? x.isFolded : ""} ${chipsAway ? x.isChipsAway : ""} ${q ? x.isSearching : ""}`}>
        <div ref={scrollRef} className={x.exScroller} data-scroll-root onScroll={onScroll}>
          {load.state === "loading" ? <ExploreSkeleton fill />
            : load.state === "failed" ? <LoadFailed what="Explore" onRetry={load.retry} />
            : <>
          {found && searching.state === "loading" ? <RowSkeleton />
          : found && searching.state === "failed" ? <LoadFailed what="search results" onRetry={searching.retry} />
          : found ? (
            <div className={x.stack}>
              {found.cols.length > 0 && (
                <div className={x.wallStack}>
                  {found.cols.map((pc) => <CollectionStrip key={pc.id} pc={pc} added={nav.added(pc.id)} own={pc.by === me} onOpen={() => nav.openCollection(pc.id)} onCreator={() => nav.openCreator(pc.by)} holdProps={holdCollection(pc)} />)}
                </div>
              )}
              {found.things.length > 0 && <Wall entries={found.things} nav={nav} showOwn holdThing={holdThing} />}
              {found.groups.length > 0 && <div className={x.groupList}>{found.groups.map((r) => <GroupRow key={r.value.id} r={r} joined={r.value.memberIds.includes(me)} onOpen={() => showGroup(r.value, r.reason)} onJoin={() => join(r.value)} />)}</div>}
              {!found.cols.length && !found.things.length && !found.groups.length && <p className={styles.emptyInbox}>No results for “{query}”.</p>}
            </div>
          ) : feed ? (
            thingsIn(segs) ? (
              <>
                <FeedWall segs={segs} nav={nav} leaving={leaving} onOpen={openFromFeed} holdThing={holdThing} renderModule={renderModule} />
                <Endless onMore={loadMore} count={thingsIn(segs)} done={feed.done} />
                {feed.done && (
                  <div className={x.feedEnd}>
                    <p>{chip === "following" ? "Nothing more from people you follow." : `Nothing more on ${TOPIC_LABEL[chip as Topic]}.`}</p>
                    <button className={styles.chip} onClick={() => selectChip("foryou")}>More in For you</button>
                  </div>
                )}
              </>
            ) : (
              <p className={styles.emptyInbox}>
                {chip === "following" ? "Follow people from their collections to see what they make here." : `Nothing about ${chip === "foryou" ? "this" : TOPIC_LABEL[chip]} yet.`}
              </p>
            )
          ) : <ExploreSkeleton fill />}
          </>}
        </div>

        {/* The wall dissolves under the top: the chat's progressive blur. */}
        <div className={`${styles.edgeTop} ${x.exEdge}`} aria-hidden="true" />
        <header className={x.exTop}>
          <div className={`${styles.profileRow} ${x.exTitle}`} inert={top.folded}>
            <div className={styles.profileId}>
              <button className={`${styles.profileAvatar} ${styles.avatarBtn}`} onClick={onSettings} aria-label="Settings">
                <Avatar glyph={initials(meUser.fullName)} tone={meUser.tone} photo={meUser.photo} size={40} shape="circle" />
                <span className={styles.orgBadge}><Logo size={12} /></span>
              </button>
              <div className={styles.profileText}>
                <b>Explore</b>
                <span>Ideas to keep</span>
              </div>
            </div>
            {load.state === "ready" && (
              <div className={x.exTools}>
                <button className={x.yourPage} onClick={() => nav.openCreator(me)}>Your page</button>
                <button className={styles.plusBtn} onClick={addPublic} aria-label="Add something to Explore"><IconPlus size={16} /></button>
              </div>
            )}
          </div>
          <label className={`${styles.searchBar} ${x.exSearch}`}>
            <span className={styles.maskIcon} style={{ width: 16, height: 16, ["--src" as string]: "url(/nod/search.svg)" }} aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search collections, people and ideas" placeholder="Search collections, people and ideas" />
            {query && <button className={styles.mindClear} onClick={() => setQuery("")} aria-label="Clear search"><IconClose size={14} /></button>}
          </label>
          {!q && load.state === "ready" && (
            <div className={x.chipBar} inert={chipsAway}>
              <DragScroll className={`${styles.chips} ${x.topicChips}`} sideWheel={false} glide role="tablist" aria-label="Topics">
                <button role="tab" aria-selected={chip === "foryou"} className={`${styles.chip} ${chip === "foryou" ? styles.chipOn : ""}`} onClick={() => selectChip("foryou")}>For you</button>
                <button role="tab" aria-selected={chip === "following"} className={`${styles.chip} ${chip === "following" ? styles.chipOn : ""}`} onClick={() => selectChip("following")}>Following</button>
                <span className={x.chipRule} aria-hidden="true" />
                {topics.map((t) => (
                  <button key={t} role="tab" aria-selected={chip === t} className={`${styles.chip} ${chip === t ? styles.chipOn : ""}`} onClick={() => selectChip(t)}>{TOPIC_LABEL[t]}</button>
                ))}
              </DragScroll>
            </div>
          )}
          {!q && load.state === "loading" && <div className={x.chipBar}><ChipSkeleton /></div>}
        </header>
      </div>

      {pages.map((p) => {
        if (p.kind === "collection") {
          const pc = publicCollection(p.id);
          return pc ? <CollectionPage key={p.key} pc={pc} nav={nav} leaving={!!p.leaving} holdThing={holdThing} /> : null;
        }
        if (p.kind === "thing" || p.kind === "similar") {
          const hit = publicItem(p.id);
          if (!hit) return null;
          return p.kind === "thing"
            ? <ThingPage key={p.key} item={hit.item} from={hit.collection} why={p.why} nav={nav} leaving={!!p.leaving} holdThing={holdThing} />
            : <SimilarPage key={p.key} item={hit.item} from={hit.collection} nav={nav} leaving={!!p.leaving} holdThing={holdThing} />;
        }
        if (p.id === me) return <YourPage key={p.key} nav={nav} leaving={!!p.leaving} onAdd={addPublic} onEdit={editPublic} onTakeDown={takeDown} onMenu={setSheet} />;
        return <CreatorPage key={p.key} who={p.id} nav={nav} leaving={!!p.leaving} holdThing={holdThing} />;
      })}

      {/* The first visit asks what you're into (once you've seen it load). */}
      {load.state === "ready" && flags.topics === null && !notNow && !page && !sheet && (
        <InterestsSheet
          initial={[]}
          onClose={() => setNotNow(true)}
          onDone={(t) => {
            updateExploreFlags(me, (f) => ({ ...f, topics: t }));
            // The feed starts again from what was picked.
            setFeeds({});
            setChip("foryou");
            if (t.length) flash(`Explore starts from ${t.map((x) => TOPIC_LABEL[x as Topic]).join(", ")}`);
          }}
        />
      )}
      {sheet}
      {toast && (
        <div key={toast.id} className={`${styles.toast} ${styles.glassStrong} ${styles.mindToast} ${toast.action ? styles.toastActions : ""} ${toast.leaving ? styles.toastLeaving : ""} ${x.exToast}`} role="status">
          <span className={styles.toastText}>{emojify(toast.text)}</span>
          {toast.action && <button className={styles.toastBtn} onClick={() => { setToast(null); toast.action!.run(); }}>{toast.action.label}</button>}
        </div>
      )}
    </>
  );
}

/* ===========================================================================
   Groups, and the sheets that save, send and show
   =========================================================================== */

function GroupRow({ r, joined, onOpen, onJoin }: { r: Ranked<Chat>; joined: boolean; onOpen: () => void; onJoin: () => void }) {
  const g = r.value;
  const info = groupInfo(g);
  return (
    <div className={x.groupRow} style={{ ["--tone" as string]: TONES[g.tone ?? "graphite"] }}>
      <button className={x.groupRowMain} onClick={onOpen}>
        <span className={x.groupThumb}><Avatar glyph={initials(g.name)} tone={g.tone ?? "graphite"} photo={g.photo} size={64} /></span>
        <span className={x.groupRowText}>
          <b>{g.name}</b>
          <small>{info.description}</small>
          <em>{count(info.discover?.members ?? g.memberIds.length)} members · {r.reason}</em>
        </span>
      </button>
      <button className={`${x.joinPill} ${joined ? x.joined : ""}`} onClick={onJoin} disabled={joined}>{joined ? "Joined" : "Join"}</button>
    </div>
  );
}

function SaveSheet({ item, from, current, onClose, onPick, onNew }: { item: PublicItem; from: PublicCollection; /** Where it was just saved: picking another moves it. */ current?: string; onClose: () => void; onPick: (colId: string) => void; onNew: () => void }) {
  const { me } = useChat();
  const { mind } = useMind(me);
  const suggested = suggestCollection(mind, from.topics as Topic[]);
  const list = (mind?.collections ?? []).filter((c) => !isUnassigned(c)).sort((a, b) => (a.id === suggested?.id ? -1 : b.id === suggested?.id ? 1 : 0));
  return (
    <Sheet title={current ? "Move to" : "Save to Mind"} onClose={onClose}>
      {(close) => (
        <>
          {hasPicture(item) ? (
            // A picture as a small row, so the collections stay in view.
            <div className={x.savePreview}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.image ?? item.attachment?.url ?? item.attachment?.dataUrl} alt="" draggable={false} />
              <span><b>{item.title || KIND_LABEL[item.kind]}</b><small>{fromLine(from)}</small></span>
            </div>
          ) : <div className={styles.mindDetail}><BlockView block={asBlock(item)} shape="row" /></div>}
          {list.length ? (
            <>
              <p className={styles.sheetLabel}>Into</p>
              <div className={styles.listGroup}>
                {list.map((c) => (
                  <button key={c.id} className={styles.actionRow} onClick={() => close(() => onPick(c.id))}>
                    <span className={styles.mindEmoji} style={{ background: `color-mix(in srgb, ${c.tone} 16%, transparent)` }}><Emoji char={c.emoji} /></span>
                    <span className={styles.contactText}><b>{c.name}</b><small>{c.id === suggested?.id ? "It fits what’s in here" : `${c.items.length} ${c.items.length === 1 ? "item" : "items"}`}</small></span>
                    {c.id === current ? <span className={x.suggested}><IconCheck size={11} /> Saved here</span> : c.id === suggested?.id && <span className={x.suggested}>Suggested</span>}
                  </button>
                ))}
              </div>
              <p className={styles.sheetNote}>Saved with its tags, so filters find it.</p>
            </>
          ) : (
            <button className={`${styles.primaryWide} ${x.rowBtn}`} onClick={() => close(onNew)}>Create “{newName(from)}”</button>
          )}
        </>
      )}
    </Sheet>
  );
}

/** A picture from Explore as a photo in a chat: its shape known, so it holds its place while it loads. */
function pictureAttachment(url: string, title: string, shape: number): Attachment {
  return { id: `att-${Date.now().toString(36)}`, kind: "image", name: `${title}.jpg`, size: 0, url, width: 1000, height: Math.round(1000 * shape), mime: "image/jpeg" };
}

/**
 * Send a thing from Explore to a chat: the picture itself (or its words),
 * with where it's from, and a message if you want one.
 */
function SendThingSheet({ item, from, onClose, onSent }: { item: PublicItem; from: PublicCollection; onClose: () => void; onSent: (text: string) => void }) {
  const { me, state, send } = useChat();
  const [q, setQ] = useState("");
  const [pick, setPick] = useState<string | null>(null);
  const [text, setText] = useState("");
  const lastAt = (c: Chat) => state.data.messages[c.id]?.at(-1)?.createdAt ?? 0;
  const label = (c: Chat) => chatIdentity(c, me, userById).label;
  // Your DMs and groups (a group's own chat, not each channel), most recent first.
  const list = state.data.chats
    .filter((c) => c.memberIds.includes(me) && c.memberIds.length > 1 && !c.removedAt && !c.groupId)
    .sort((a, b) => lastAt(b) - lastAt(a));
  const shown = list.filter((c) => !q.trim() || label(c).toLowerCase().includes(q.trim().toLowerCase()));
  const chat = list.find((c) => c.id === pick) ?? null;
  const pic = hasPicture(item) || (item.kind === "link" && item.image) ? pictureOf(item) : null;
  const title = item.title || KIND_LABEL[item.kind];
  const go = () => {
    if (!chat) return;
    const words = item.kind === "flashcard" ? item.back : item.body ?? item.note;
    const about = `${title} · from ${from.single ? short(from.by) : from.name} on Explore`;
    const body = [text.trim(), pic ? about : [about, words, item.url].filter(Boolean).join("\n")].filter(Boolean).join("\n");
    send(chat.id, body, pic ? { attachments: [pictureAttachment(pic, title, shapeOf(item) ?? 1)] } : undefined);
    onSent(`Sent to ${label(chat)}`);
  };
  return (
    <Sheet title="Send to a chat" onClose={onClose} action={{ label: "Send", disabled: !chat, onClick: go }}>
      <div className={x.savePreview}>
        {pic
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={pic} alt="" draggable={false} />
          : <span className={x.sendGlyph} style={{ ["--tone" as string]: from.tone }}><Emoji char={from.emoji} /></span>}
        <span><b>{title}</b><small>{fromLine(from)}</small></span>
      </div>
      <label className={styles.searchBar}>
        <IconSearch size={16} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chats" aria-label="Search chats" autoComplete="off" />
      </label>
      <div className={styles.listGroup} role="radiogroup" aria-label="Chats">
        {shown.slice(0, 30).map((c) => {
          const id = chatIdentity(c, me, userById);
          const on = c.id === pick;
          return (
            <button key={c.id} type="button" role="radio" aria-checked={on} className={styles.actionRow} onClick={() => setPick(on ? null : c.id)}>
              <Avatar glyph={id.glyph} tone={id.tone} photo={id.photo} size={36} shape={c.kind === "dm" ? "circle" : "square"} />
              <span className={styles.contactText}><b>{id.label}</b><small>{c.kind === "dm" ? "Direct message" : `${c.memberIds.length} people`}</small></span>
              <span className={`${styles.pickCircle} ${on ? styles.pickOn : ""}`}>{on && <IconCheck size={12} />}</span>
            </button>
          );
        })}
        {!shown.length && <p className={styles.sheetNote}>No results for “{q.trim()}”.</p>}
      </div>
      {chat && <input className={styles.plainInput} value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a message (optional)" aria-label="Add a message" />}
    </Sheet>
  );
}

function GroupSheet({ groupId, reason, onClose, onJoin, onOpen }: { groupId: string; reason?: string; onClose: () => void; onJoin: (g: Chat) => void; onOpen: (g: Chat) => void }) {
  const { state, me } = useChat();
  const group = state.data.chats.find((c) => c.id === groupId);
  if (!group) return null;
  const info = groupInfo(group);
  const joined = group.memberIds.includes(me);
  // Friends in it (people you share a chat with), not everyone.
  const friends = friendsOf(state.data.chats, me);
  const known = group.memberIds.filter((u) => u !== me && friends.has(u));
  const channels = info.channels.filter((c) => !c.roles.length);
  return (
    <Sheet title={group.name} onClose={onClose}>
      {(close) => (
        <>
          <GroupBanner look={{ name: group.name, description: info.description, tone: group.tone ?? "graphite", photo: group.photo }} compact />
          <div className={x.groupFacts}>
            <span><IconUserGroup size={15} /> {(info.discover?.members ?? group.memberIds.length).toLocaleString()} people</span>
            {/* Friends in it are named under their faces below; the reason is for groups with none. */}
            {reason && !known.length && <span><IconSparkles size={14} /> {reason}</span>}
          </div>
          {info.discover && (
            <div className={styles.chipGrid}>
              {info.discover.topics.map((t) => <span key={t} className={`${styles.choice} ${x.topic}`}>{TOPIC_LABEL[t as Topic] ?? t}</span>)}
            </div>
          )}
          {known.length > 0 && (
            <div className={x.faces}>
              {known.slice(0, 5).map((u) => { const p = userById(u); return <Avatar key={u} glyph={initials(p.fullName)} tone={p.tone} photo={p.photo} size={28} shape="circle" />; })}
              <small>{peopleLine(known.map((u) => userById(u).name), "in it")}</small>
            </div>
          )}
          <p className={styles.sheetLabel}>Channels</p>
          <ul className={x.channelList}>
            {channels.map((c, i) => (
              <li key={c.id}>
                <span className={x.channelName}>
                  <b>#{c.name}</b>
                  {i === 0 && <span className={x.opensHere}>Opens here</span>}
                </span>
                {c.topic && <small>{c.topic}</small>}
              </li>
            ))}
          </ul>
          {joined ? (
            <button className={styles.primaryWide} onClick={() => close(() => onOpen(group))}>Open {group.name}</button>
          ) : (
            <button className={styles.primaryWide} onClick={() => close(() => onJoin(group))}>Join group</button>
          )}
          <p className={styles.sheetNote}>Public group: anyone can join. Leave from its settings.</p>
        </>
      )}
    </Sheet>
  );
}
