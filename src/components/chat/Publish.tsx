"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { netDown } from "@/lib/chat/api";
import { Emoji } from "@/lib/chat/emoji";
import {
  cantPublish, collectionsBy, hasPicture, onWall, PUBLIC_COLLECTIONS, publishedThings, setPublic, singleOf, suggestCollection, TOPIC_LABEL, topicsOf, topicsOfThing,
  type PublicCollection, type Topic, type WallThing,
} from "@/lib/chat/explore";
import { land } from "@/lib/chat/landing";
import { findUrl, hostOf, normalizeUrl, parseVideo, videoProvider, videoThumb, watchUrl } from "@/lib/chat/links";
import { unfurl, type LinkMeta } from "@/lib/chat/lookup";
import { releaseMedia, toAttachment, useMediaUrl } from "@/lib/chat/media";
import {
  collectionItems, intoUnassigned, isUnassigned, locate, mindOf, newId, nowMs, patchCollection, place, sendItem, updateMind, useMind, useUploadProgress,
  type Block, type Collection, type Mind,
} from "@/lib/chat/mind";
import { DragScroll } from "./Composer";
import { count, Cover, creator, Face, Page, ThingTile, type ExploreNav } from "./ExplorePages";
import { IconCheck, IconChevron, IconClose, IconEdit, IconFolder, IconGlobe, IconImage, IconLink, IconMore, IconOpen, IconPlus, IconSearch } from "./Icons";
import { RetryLine, RowSkeleton } from "./Loading";
import { KIND_LABEL } from "./MindBlocks";
import { PasteField, PhotoPicker } from "./MindFields";
import { ActionMenu } from "./MindFilter";
import { ConfirmAlert, getPermission, PermissionAlert, Segmented, setPermission, Sheet } from "./ui";
import styles from "./chat.module.css";
import x from "./explore.module.css";
import p from "./publish.module.css";

/**
 * Making things public. Mind owns what's public: a thing carries `public` and
 * a collection carries `published`, and Explore shows both. Here is how one
 * gets there from Explore's + (a photo, a link, a note, or something already in
 * Mind, looked at on the wall before it's posted), and Your page, where all of
 * it is kept: how many saved each, its line, and taking it down.
 */

/** Something of yours that's public, or about to be. */
export type PublicTarget = { blockId: string } | { collectionId: string };

/** Which thing or collection in Mind a public one is. */
export function targetOf(pc: PublicCollection): PublicTarget {
  return pc.single ? { blockId: pc.items[0].id.slice(pc.id.length + 1) } : { collectionId: pc.id.slice(`pub-${pc.by}-`.length) };
}

const MAX_LINE = 120;
const ALL_TOPICS = Object.keys(TOPIC_LABEL) as Topic[];
const things = (n: number) => `${n} ${n === 1 ? "item" : "items"}`;
const day = (t: number) => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" });
const savedLine = (n: number) => (n ? `Saved by ${count(n)} ${n === 1 ? "person" : "people"}` : "No saves yet");

/* ===========================================================================
   Pieces
   =========================================================================== */

/** Up to three topics to show under: the guessed ones first, then all of them. */
function TopicPick({ value, guessed, onChange }: { value: Topic[]; guessed: Topic[]; onChange: (t: Topic[]) => void }) {
  // The order it opened with: a chip doesn't jump when it's tapped.
  const [offered] = useState(() => [...new Set([...value, ...guessed, ...ALL_TOPICS])]);
  const pick = (t: Topic) => onChange(value.includes(t) ? value.filter((o) => o !== t) : value.length < 3 ? [...value, t] : value);
  return (
    <>
      <p className={styles.sheetLabel}>Shows under <small className={styles.publishCount}>{value.length} of 3</small></p>
      <DragScroll className={`${styles.chips} ${styles.publishTopics}`} sideWheel={false} aria-label="Topics on Explore">
        {offered.map((t) => {
          const on = value.includes(t);
          return (
            <button key={t} className={`${styles.chip} ${on ? styles.chipOn : ""}`} onClick={() => pick(t)} aria-pressed={on} disabled={!on && value.length >= 3}>
              {TOPIC_LABEL[t]}
            </button>
          );
        })}
      </DragScroll>
    </>
  );
}

/** How it will look: your thing on the wall, first, among a few that are really there. */
function WallPreview({ pc }: { pc: PublicCollection }) {
  const near = useMemo<WallThing[]>(() => {
    const cols = [...PUBLIC_COLLECTIONS]
      .filter((c) => c.by !== pc.by)
      .sort((a, b) => b.topics.filter((t) => pc.topics.includes(t)).length - a.topics.filter((t) => pc.topics.includes(t)).length);
    const out: WallThing[] = [];
    for (const c of cols) {
      const item = c.items.find((i) => i.kind === "image" && hasPicture(i));
      if (item) out.push({ kind: "thing", item, collection: c });
      if (out.length === 3) break;
    }
    return out;
  }, [pc.by, pc.topics]);
  const tile = (t: WallThing) => <ThingTile key={t.item.id} item={t.item} from={t.collection} saved={false} onOpen={() => {}} />;
  return (
    <div className={p.preview} role="img" aria-label={`On the wall: ${pc.name}`}>
      <div className={p.previewWall} inert>
        <div className={p.previewCol}>
          <span className={p.previewMine}><ThingTile item={pc.items[0]} from={pc} saved={false} own onOpen={() => {}} /></span>
          {near[2] && <span className={p.previewDim}>{tile(near[2])}</span>}
        </div>
        <div className={`${p.previewCol} ${p.previewDim}`}>{near.slice(0, 2).map(tile)}</div>
      </div>
    </div>
  );
}

function UploadThumb({ block }: { block: Block }) {
  const src = useMediaUrl(block.attachment!);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" draggable={false} /> : null;
}
/** A thing, small: its picture, or its kind on its collection's colour. */
function Thumb({ block, emoji, tone }: { block: Block; emoji: string; tone: string }) {
  return (
    <span className={p.thumb} style={{ ["--tone" as string]: tone }} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {block.image ? <img src={block.image} alt="" draggable={false} />
        : block.kind === "image" && block.attachment ? <UploadThumb block={block} />
        : <Emoji char={emoji} />}
    </span>
  );
}

const wordsOf = (b: Block) => b.title || b.public?.description || b.body || KIND_LABEL[b.kind];

/* ===========================================================================
   Add something
   =========================================================================== */

type Step = "pick" | "photo" | "link" | "note" | "mind" | "look";
const SAMPLES = ["photo-1586023492125-27b2c045efd7", "photo-1616137466211-f939a420be84", "photo-1519710164239-da123dc03ef4", "photo-1505693416388-ac5ce068fe85"];
const TITLES: Record<Step, string> = { pick: "Add to Explore", photo: "A photo", link: "A link", note: "A note", mind: "From Mind", look: "How it will look" };

export interface Posted {
  /** The thing (or collection) that's public now. */
  target: PublicTarget;
  /** Still on this phone: it's on Explore once it has gone up. */
  waiting: boolean;
  name: string;
}

/**
 * Explore's +: what to add, its fields, then how it looks on the wall with its
 * line and topics, and Post. It's saved in Mind and made public in one go.
 * `start` opens it at the last step, for something already in Mind.
 */
export function AddPublicSheet({ me, start, onClose, onPosted }: {
  me: string;
  start?: PublicTarget;
  onClose: () => void;
  onPosted: (r: Posted) => void;
}) {
  const { mind } = useMind(me);
  const [step, setStep] = useState<Step>(start ? "look" : "pick");
  const [from, setFrom] = useState<Step>("pick");
  // What's being posted: something new (not in Mind yet), or something that's there.
  const [draft, setDraft] = useState<Block | null>(null);
  const [target, setTarget] = useState<PublicTarget | null>(start ?? null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState("");
  const [typedTitle, setTypedTitle] = useState(false);
  const [found, setFound] = useState<{ url: string; meta: LinkMeta | null; failed: boolean } | null>(null);
  const [tries, setTries] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [sample, setSample] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tooBig, setTooBig] = useState(false);
  const [asking, setAsking] = useState<{ host: HTMLElement; answer: (ok: boolean) => void } | null>(null);
  const [about, setAbout] = useState("");
  const [topics, setTopics] = useState<Topic[] | null>(null);
  const [where, setWhere] = useState<string | null>(null);
  // A photo kept for a preview that's never posted goes again.
  const loose = useRef<string | null>(null);
  useEffect(() => () => { if (loose.current) releaseMedia([loose.current]); }, []);

  const link = step === "link" ? normalizeUrl(url) ?? findUrl(url) : null;
  useEffect(() => {
    if (!link) return;
    let live = true;
    const wait = setTimeout(() => { void unfurl(link).then((meta) => { if (live) setFound({ url: link, meta, failed: !meta && netDown() }); }); }, 300);
    return () => { live = false; clearTimeout(wait); };
  }, [link, tries]);
  const meta = link && found?.url === link ? found.meta : null;
  const looking = !!link && found?.url !== link;
  const linkTitle = typedTitle ? title : meta?.title || title;

  if (!mind) return null;

  const askPhotos = (el: HTMLElement) => new Promise<boolean>((resolve) => {
    if (getPermission("photos") === "granted") { resolve(true); return; }
    const host = (el.closest('[role="dialog"]')?.parentElement ?? document.body) as HTMLElement;
    setAsking({ host, answer: (ok) => { setPermission("photos", ok ? "granted" : "denied"); setAsking(null); resolve(ok); } });
  });

  const look = (b: Block | null, t: PublicTarget | null, back: Step) => {
    setDraft(b);
    setTarget(t);
    setFrom(back);
    setTopics(null);
    setWhere(null);
    setAbout("");
    setStep("look");
  };
  const stepBack = () => {
    if (step !== "look") { setStep("pick"); return; }
    if (loose.current) { releaseMedia([loose.current]); loose.current = null; }
    setDraft(null);
    setTarget(null);
    setStep(from);
  };
  const base = (kind: Block["kind"], name: string): Block => ({ id: newId(), kind, title: name.trim(), tags: [], createdAt: nowMs() });
  const next = async () => {
    if (step === "note") look({ ...base("note", title), body: body.trim() }, null, "note");
    if (step === "link" && link) {
      const video = parseVideo(link);
      look(video
        ? { ...base("video", linkTitle || videoProvider(video)), source: meta?.author || undefined, url: watchUrl(video), image: meta?.image ?? videoThumb(video) ?? undefined, duration: meta?.duration }
        : { ...base("link", linkTitle || hostOf(link)), source: hostOf(link), url: link, image: meta?.image }, null, "link");
    }
    if (step === "photo") {
      if (!file) { if (sample) look({ ...base("image", ""), image: `https://images.unsplash.com/${sample}?w=700&q=70&fm=jpg`, source: "Saved by you" }, null, "photo"); return; }
      setBusy(true);
      const att = await toAttachment(file);
      setBusy(false);
      if (!att) { setTooBig(true); return; }
      loose.current = att.id;
      look({ ...base("image", ""), attachment: att, source: "Uploaded by you" }, null, "photo");
    }
  };
  const ready = step === "note" ? !!title.trim() : step === "link" ? !!link && !looking : step === "photo" ? (!!file || !!sample) && !busy : false;

  return (
    <Sheet
      title={step === "look" && start ? "Make it public" : TITLES[step]}
      onClose={onClose}
      onStepBack={step === "pick" || (step === "look" && start) ? undefined : stepBack}
      action={step === "photo" || step === "link" || step === "note" ? { label: busy ? "Reading…" : "Next", disabled: !ready, onClick: () => { void next(); }, keepOpen: true } : undefined}
    >
      {(close) => (
        <>
          {step === "pick" && (
            <>
              <p className={styles.sheetNote}>It’s kept in your Mind, and anyone on nod can find it.</p>
              <div className={p.choices}>
                <Choice icon={<IconImage size={20} />} title="A photo" sub="From your phone" onClick={() => setStep("photo")} />
                <Choice icon={<IconLink size={20} />} title="A link" sub="A page, a place, a video" onClick={() => setStep("link")} />
                <Choice icon={<IconEdit size={20} />} title="A note" sub="A few words of your own" onClick={() => setStep("note")} />
                <Choice icon={<IconFolder size={20} />} title="From Mind" sub="An item or a collection you already have" onClick={() => setStep("mind")} />
              </div>
            </>
          )}

          {step === "photo" && (
            <>
              <PhotoPicker file={file} onFile={(f) => { setFile(f); setTooBig(false); if (f) setSample(null); }} before={askPhotos} />
              {tooBig && <p className={p.warn} role="alert">That photo is over 100 MB. Pick a smaller one.</p>}
              {!file && (
                <>
                  <p className={styles.sheetLabel}>Or use a sample</p>
                  <div className={styles.mindPickImages}>
                    {SAMPLES.map((src) => (
                      <button key={src} className={sample === src ? styles.mindPickOn : undefined} onClick={() => setSample(src)} aria-label="Use this sample" aria-pressed={sample === src}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`https://images.unsplash.com/${src}?w=200&q=60&fm=jpg`} alt="" />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}

          {step === "link" && (
            <>
              <PasteField value={url} onChange={setUrl} pick={(t) => findUrl(t) ?? t} icon={<IconLink size={18} />} label="Link" placeholder="Paste a link, e.g. cafesperl.at" autoFocus onEnter={() => { if (ready) void next(); }} />
              {looking && <RowSkeleton rows={1} />}
              {link && found?.url === link && found.failed && <RetryLine onRetry={() => { setFound(null); setTries((n) => n + 1); }}>Couldn’t read the link. Check your connection, or type the title yourself.</RetryLine>}
              {link && !looking && (
                <input className={`${styles.plainInput} ${styles.mindTitleInput}`} placeholder="Title" value={linkTitle} onChange={(e) => { setTypedTitle(true); setTitle(e.target.value); }} aria-label="Title" />
              )}
            </>
          )}

          {step === "note" && (
            <>
              <input className={`${styles.plainInput} ${styles.mindTitleInput}`} data-autofocus placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" />
              <textarea className={`${styles.plainInput} ${styles.mindNote}`} placeholder="Write something" value={body} onChange={(e) => setBody(e.target.value)} rows={4} aria-label="Note" />
            </>
          )}

          {step === "mind" && <PickFromMind mind={mind} onPick={(t) => look(null, t, "mind")} />}

          {step === "look" && (
            <Look
              key={draft?.id ?? JSON.stringify(target)}
              me={me} mind={mind} draft={draft} target={target}
              about={about} onAbout={setAbout}
              topics={topics} onTopics={setTopics}
              where={where} onWhere={setWhere}
              onPost={(r) => { loose.current = null; close(() => onPosted(r)); }}
            />
          )}
          {asking && createPortal(<PermissionAlert kind="photos" onResolve={asking.answer} />, asking.host)}
        </>
      )}
    </Sheet>
  );
}

function Choice({ icon, title, sub, onClick }: { icon: React.ReactNode; title: string; sub: string; onClick: () => void }) {
  return (
    <button className={p.choice} onClick={onClick}>
      <span className={p.choiceIcon} aria-hidden="true">{icon}</span>
      <span className={p.rowText}><b>{title}</b><small>{sub}</small></span>
      <span className={p.go} aria-hidden="true"><IconChevron size={16} /></span>
    </button>
  );
}

/** Your own things and collections that aren't public yet. What can't be is left out, with a line saying why. */
function PickFromMind({ mind, onPick }: { mind: Mind; onPick: (t: PublicTarget) => void }) {
  const [tab, setTab] = useState<"items" | "collections">("items");
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const items = Object.values(mind.blocks)
    .filter((b) => !b.public && !cantPublish(mind, b))
    .filter((b) => !query || [b.title, b.body, b.source, ...b.tags].some((s) => s?.toLowerCase().includes(query)))
    .sort((a, b) => b.createdAt - a.createdAt);
  const cols = mind.collections
    .filter((c) => !isUnassigned(c) && !c.published && !c.from && collectionItems(mind, c).length > 0)
    .filter((c) => !query || c.name.toLowerCase().includes(query));
  const none = tab === "items" ? !items.length : !cols.length;
  return (
    <>
      <Segmented value={tab} onChange={setTab} options={[{ id: "items", label: "Items" }, { id: "collections", label: "Collections" }]} />
      <label className={styles.searchBar}>
        <IconSearch size={16} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Mind" aria-label="Search Mind" autoComplete="off" />
        {q && <button className={styles.mindClear} onClick={() => setQ("")} aria-label="Clear search"><IconClose size={14} /></button>}
      </label>
      {none ? (
        <p className={p.none}>{query ? `No results for “${q.trim()}”.` : tab === "items" ? "Nothing here can be made public yet." : "No collections left to publish."}</p>
      ) : (
        <div className={p.list}>
          {tab === "items" ? items.slice(0, 40).map((b) => {
            const home = locate(mind, b.id)?.collection;
            return (
              <button key={b.id} className={p.row} onClick={() => onPick({ blockId: b.id })}>
                <Thumb block={b} emoji={singleOf("", b, { at: 0, description: "" }).emoji} tone={home?.tone ?? "#78716C"} />
                <span className={p.rowText}><b>{wordsOf(b)}</b><small>{KIND_LABEL[b.kind]}{home ? ` · ${home.name}` : ""}</small></span>
                <span className={p.go} aria-hidden="true"><IconChevron size={16} /></span>
              </button>
            );
          }) : cols.map((c) => (
            <button key={c.id} className={p.row} onClick={() => onPick({ collectionId: c.id })}>
              <span className={p.thumb} style={{ ["--tone" as string]: c.tone }} aria-hidden="true"><Emoji char={c.emoji} /></span>
              <span className={p.rowText}><b>{c.name}</b><small>{things(collectionItems(mind, c).length)}</small></span>
              <span className={p.go} aria-hidden="true"><IconChevron size={16} /></span>
            </button>
          ))}
        </div>
      )}
      <p className={styles.sheetNote}>Amounts, reminders, chat messages and things you saved from others aren’t listed. They stay yours.</p>
    </>
  );
}

/** The last step: it on the wall, a line about it, its topics, where it's kept, and Post. */
function Look({ me, mind, draft, target, about, onAbout, topics, onTopics, where, onWhere, onPost }: {
  me: string;
  mind: Mind;
  draft: Block | null;
  target: PublicTarget | null;
  about: string;
  onAbout: (s: string) => void;
  topics: Topic[] | null;
  onTopics: (t: Topic[]) => void;
  /** The collection it's kept in; null: not picked, "" : sort it later. */
  where: string | null;
  onWhere: (id: string) => void;
  onPost: (r: Posted) => void;
}) {
  const block = draft ?? (target && "blockId" in target ? mind.blocks[target.blockId] : null) ?? null;
  const col = target && "collectionId" in target ? mind.collections.find((c) => c.id === target.collectionId) ?? null : null;
  const home = block && !draft ? locate(mind, block.id)?.collection : undefined;
  const [at] = useState(nowMs);
  const line = about.trim();
  const guessed = col ? topicsOf(mind, col).slice(0, 3) : block ? topicsOfThing(block, home && !isUnassigned(home) ? home.name : undefined, line) : [];
  const [first] = useState(guessed);
  const picked = topics ?? guessed;
  if (!block && !col) return <p className={p.none}>It’s no longer in your Mind.</p>;

  // Kept where it fits. Not in a collection that came from somebody else: only what you made is public.
  const homes = mind.collections.filter((c) => !isUnassigned(c) && !c.from);
  const fits = picked.length ? suggestCollection({ ...mind, collections: homes, current: null }, picked) : null;
  const keep = where ?? fits?.id ?? "";
  const keepIn = homes.find((c) => c.id === keep);
  const blocked = block && !draft ? cantPublish(mind, block) : null;
  const words = { at, description: line, topics: picked };

  const post = () => {
    if (col) {
      if (!line || !updateMind(me, (m) => patchCollection(m, col.id, (c) => ({ ...c, published: { at: nowMs(), description: line, topics: picked } })))) return;
      onPost({ target: { collectionId: col.id }, waiting: false, name: col.name });
      return;
    }
    if (!block || blocked) return;
    const name = block.title || line || KIND_LABEL[block.kind];
    if (!draft) {
      if (updateMind(me, (m) => setPublic(m, block.id, { description: line, topics: picked }))) onPost({ target: { blockId: block.id }, waiting: false, name });
      return;
    }
    const made: Block = { ...draft, public: { ...words, at: nowMs() }, ...(draft.attachment ? { unsent: "waiting" as const } : {}) };
    land(made.id);
    updateMind(me, (m) => {
      const to = m.collections.find((c) => c.id === keep);
      const next = { ...m, blocks: { ...m.blocks, [made.id]: made } };
      return to ? place(next, made.id, { collectionId: to.id }) : intoUnassigned(next, made.id);
    });
    if (made.unsent) sendItem(me, made.id);
    onPost({ target: { blockId: made.id }, waiting: !!mindOf(me).blocks[made.id]?.unsent, name });
  };

  return (
    <>
      {block ? <WallPreview pc={singleOf(me, block, words, draft ? keepIn?.tone : home?.tone)} /> : <CollectionPreview me={me} mind={mind} col={col!} line={line} />}

      <p className={styles.sheetLabel}>{col ? "What it’s about" : "A line about it"}{!col && <small className={styles.publishCount}>Optional</small>}</p>
      <input
        className={styles.plainInput}
        value={about}
        maxLength={MAX_LINE}
        onChange={(e) => onAbout(e.target.value)}
        placeholder={col ? "e.g. Phrases for cafés and trains" : "e.g. The best strudel in Vienna"}
        aria-label={col ? "What it's about" : "A line about it, optional"}
        enterKeyHint="done"
      />
      <TopicPick value={picked} guessed={first} onChange={onTopics} />

      {draft && (
        <>
          <p className={styles.sheetLabel}>Kept in your Mind, in</p>
          <DragScroll className={`${styles.chips} ${styles.publishTopics}`} sideWheel={false} role="radiogroup" aria-label="Collection it's kept in">
            <button role="radio" aria-checked={!keepIn} className={`${styles.chip} ${!keepIn ? styles.chipOn : ""}`} onClick={() => onWhere("")}>Sort it later</button>
            {homes.map((c) => (
              <button key={c.id} role="radio" aria-checked={keep === c.id} className={`${styles.chip} ${keep === c.id ? styles.chipOn : ""}`} onClick={() => onWhere(c.id)}>
                <Emoji char={c.emoji} /> {c.name}
              </button>
            ))}
          </DragScroll>
        </>
      )}

      <p className={styles.sheetNote}>
        {blocked ?? (col ? "Anyone on nod can find it and save a copy. What you add later shows on Explore too." : "Anyone on nod can find it and save a copy. Your note, who sent it and when stay private.")}
      </p>
      <button className={styles.primaryWide} disabled={!!blocked || (!!col && !line)} onClick={post}>Post to Explore</button>
    </>
  );
}

function CollectionPreview({ me, mind, col, line }: { me: string; mind: Mind; col: Collection; line: string }) {
  const items = collectionItems(mind, col).map((b) => singleOf(me, b, { at: 0, description: "" }).items[0]).filter(onWall);
  const pc: PublicCollection = {
    id: `preview-${col.id}`, name: col.name, emoji: col.emoji, tone: col.tone, cover: "", by: me, description: line, topics: [], saves: 0, updatedAt: 0, view: "grid", items,
  };
  return (
    <div className={p.colPreview}>
      <Cover pc={pc} />
      <b>{col.name}</b>
      <span className={line ? undefined : p.hint}>{line || "What it’s about shows here"}</span>
      <small>{creator(me).name} · {things(items.length)}</small>
    </div>
  );
}

/* ===========================================================================
   Changing its line, and taking it down
   =========================================================================== */

function lineOf(mind: Mind | null, target: PublicTarget) {
  if (!mind) return null;
  if ("blockId" in target) {
    const b = mind.blocks[target.blockId];
    return b?.public ? { name: wordsOf(b), line: b.public, col: false } : null;
  }
  const c = mind.collections.find((o) => o.id === target.collectionId);
  return c?.published ? { name: c.name, line: c.published, col: true } : null;
}

/** Changes what people read under it, and where it shows. Take down is here too. */
export function EditPublicSheet({ me, target, onClose, onSaved, onTakeDown }: {
  me: string;
  target: PublicTarget;
  onClose: () => void;
  onSaved: () => void;
  onTakeDown: () => void;
}) {
  const { mind } = useMind(me);
  const now = lineOf(mind, target);
  const [about, setAbout] = useState(now?.line.description ?? "");
  const [topics, setTopics] = useState<Topic[]>(() => {
    if (now?.line.topics?.length) return now.line.topics as Topic[];
    const c = "collectionId" in target ? mind?.collections.find((o) => o.id === target.collectionId) : undefined;
    return mind && c ? topicsOf(mind, c).slice(0, 3) : [];
  });
  if (!mind || !now) return null;
  const line = about.trim();
  const save = () => {
    const ok = updateMind(me, (m) => "blockId" in target
      ? setPublic(m, target.blockId, { description: line, topics })
      : patchCollection(m, target.collectionId, (c) => (c.published ? { ...c, published: { ...c.published, description: line, topics } } : c)));
    if (ok) onSaved();
  };
  return (
    <Sheet title={now.name} onClose={onClose} action={{ label: "Save", disabled: now.col && !line, onClick: save }}>
      {(close) => (
        <>
          <p className={styles.sheetLabel}>{now.col ? "What it’s about" : "A line about it"}{!now.col && <small className={styles.publishCount}>Optional</small>}</p>
          <input className={styles.plainInput} data-autofocus value={about} maxLength={MAX_LINE} onChange={(e) => setAbout(e.target.value)} placeholder={now.col ? "e.g. Phrases for cafés and trains" : "e.g. The best strudel in Vienna"} aria-label={now.col ? "What it's about" : "A line about it, optional"} />
          <TopicPick value={topics} guessed={[]} onChange={setTopics} />
          <p className={styles.sheetNote}>Public since {day(now.line.at)}.</p>
          <button className={styles.mindDanger} onClick={() => close(onTakeDown)}>Take down from Explore</button>
        </>
      )}
    </Sheet>
  );
}

/** Off Explore, after a second look. It stays in Mind, and copies stay with whoever saved them. */
export function TakeDownAlert({ me, target, onClose, onDone }: { me: string; target: PublicTarget; onClose: () => void; onDone: (name: string) => void }) {
  const { mind } = useMind(me);
  const now = lineOf(mind, target);
  const [name] = useState(now?.name ?? "");
  const what = name.length > 40 ? `${name.slice(0, 40).trimEnd()}…` : name;
  return (
    <ConfirmAlert
      title={`Take down “${what}”?`}
      body="People can’t find it on Explore anymore. It stays in your Mind, and copies people saved stay theirs."
      confirm="Take down"
      onConfirm={() => {
        const ok = updateMind(me, (m) => "blockId" in target
          ? setPublic(m, target.blockId, null)
          : patchCollection(m, target.collectionId, (c) => ({ ...c, published: undefined })));
        if (ok) onDone(what);
      }}
      onClose={onClose}
    />
  );
}

/* ===========================================================================
   Your page
   =========================================================================== */

/** Something still on this phone: how far its upload is, or Try again. */
function Sending({ me, block }: { me: string; block: Block }) {
  const progress = useUploadProgress(block.id);
  if (block.unsent === "failed") return <button className={p.retry} onClick={() => sendItem(me, block.id)}>Didn’t go up · Try again</button>;
  return <small role="status">{progress !== null ? `Uploading, ${Math.round(progress * 100)}%` : "Waiting to go up"}</small>;
}

/** Everything you've made public, in one place: how many saved each, its line, and taking it down. */
export function YourPage({ nav, leaving, onAdd, onEdit, onTakeDown, onMenu }: {
  nav: ExploreNav;
  leaving: boolean;
  onAdd: () => void;
  onEdit: (t: PublicTarget) => void;
  onTakeDown: (t: PublicTarget) => void;
  /** Shows a sheet or menu over the page (null closes it). */
  onMenu: (n: React.ReactNode) => void;
}) {
  const me = nav.me;
  const { mind } = useMind(me);
  if (!mind) return null;
  const singles = publishedThings(me);
  const cols = collectionsBy(me);
  const mine = Object.values(mind.blocks).filter((b) => b.public).sort((a, b) => b.public!.at - a.public!.at);
  const total = mine.length + cols.length;
  const saves = [...singles, ...cols].reduce((n, c) => n + c.saves, 0);
  const menu = (el: HTMLElement, name: string, target: PublicTarget, open?: () => void) => onMenu(
    <ActionMenu
      anchor={el}
      title={name}
      onClose={() => onMenu(null)}
      actions={[
        ...(open ? [{ id: "open", label: "Open", icon: <IconOpen />, run: open }] : []),
        { id: "edit", label: "Edit description", icon: <IconEdit />, run: () => onEdit(target) },
        "sep",
        { id: "down", label: "Take down", icon: <IconClose />, danger: true, run: () => onTakeDown(target) },
      ]}
    />,
  );
  return (
    <Page
      title="Your page"
      leaving={leaving}
      onBack={nav.back}
      right={<button className={`${styles.iconBtn} ${styles.glass}`} onClick={onAdd} aria-label="Add something to Explore"><IconPlus size={18} /></button>}
    >
      <div className={x.creatorHead}>
        <Face id={me} size={72} />
        <h1>Your page</h1>
        <span className={x.creatorMeta}>{total ? `${total} public · ${saves ? `saved ${count(saves)} ${saves === 1 ? "time" : "times"}` : "no saves yet"}` : "What you make public, in one place"}</span>
      </div>

      {!total && (
        <div className={p.empty}>
          <span className={p.emptyIcon} aria-hidden="true"><IconGlobe size={26} /></span>
          <b>Nothing public yet</b>
          <p>Add a photo, a link or a note, or pick something from Mind. Anyone on nod can find it and save a copy.</p>
          <button className={styles.primaryWide} onClick={onAdd}>Add something</button>
        </div>
      )}

      {mine.length > 0 && (
        <section aria-label="Things">
          <p className={x.label}>Things</p>
          <div className={p.list}>
            {mine.map((b) => {
              const pc = singles.find((s) => s.items[0].id === `${s.id}:${b.id}`);
              const name = wordsOf(b);
              const open = pc ? () => nav.openThing(pc.items[0], pc) : undefined;
              const line = b.public!.description;
              return (
                <div key={b.id} className={p.item}>
                  <button className={p.row} onClick={open} disabled={!open}>
                    <Thumb block={b} emoji={pc?.emoji ?? "✨"} tone={pc?.tone ?? "#78716C"} />
                    <span className={p.rowText}>
                      <b>{name}</b>
                      {line && line !== name && <span className={p.line}>{line}</span>}
                      {pc && <small>{savedLine(pc.saves)} · {day(b.public!.at)}</small>}
                    </span>
                  </button>
                  {b.unsent && <Sending me={me} block={b} />}
                  <button className={p.more} onClick={(e) => menu(e.currentTarget, name, { blockId: b.id }, open)} aria-label={`Options for ${name}`}><IconMore size={18} /></button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {cols.length > 0 && (
        <section aria-label="Collections" className={p.section}>
          <p className={x.label}>Collections</p>
          <div className={p.list}>
            {cols.map((pc) => (
              <div key={pc.id} className={p.item}>
                <button className={p.row} onClick={() => nav.openCollection(pc.id)}>
                  <span className={p.thumb} style={{ ["--tone" as string]: pc.tone }} aria-hidden="true"><Emoji char={pc.emoji} /></span>
                  <span className={p.rowText}>
                    <b>{pc.name}</b>
                    <span className={p.line}>{pc.description}</span>
                    <small>{things(pc.items.length)} · {savedLine(pc.saves)}</small>
                  </span>
                </button>
                <button className={p.more} onClick={(e) => menu(e.currentTarget, pc.name, targetOf(pc), () => nav.openCollection(pc.id))} aria-label={`Options for ${pc.name}`}><IconMore size={18} /></button>
              </div>
            ))}
          </div>
        </section>
      )}

      {total > 0 && <p className={p.foot}><IconCheck size={13} /> It all lives in your Mind. Taking something down leaves it there.</p>}
      <div className={x.floatSpace} />
    </Page>
  );
}

/** "Public", with a globe: on what's on Explore, wherever Mind shows it. */
export function PublicChip({ over }: { /** On top of a card, in its corner. */ over?: boolean }) {
  return <span className={`${p.chip} ${over ? p.chipOver : ""}`}><IconGlobe size={11} /> Public</span>;
}
