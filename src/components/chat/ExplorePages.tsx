"use client";

import { useEffect, useRef, useState } from "react";
import { initials } from "@/lib/chat/avatar";
import { dayKey, daysUntil, shiftDays } from "@/lib/chat/mind";
import { colorName, inkOn } from "@/lib/chat/palette";
import { Emoji } from "@/lib/chat/emoji";
import {
  asBlock, collectionsBy, followersOf, hasPicture, isTool, onWall, publicCollection, relatedCollections, savesOf, shapeOf,
  publishedThings, STRANGERS, TOPIC_GROUPS, TOPIC_LABEL, type Geo, type PublicCollection, type PublicItem, type Topic, type WallEntry, type WallThing,
} from "@/lib/chat/explore";
import type { FeedEntry, FeedModule, FeedThing, ModuleCard } from "@/lib/chat/feed";
import { useMediaUrl } from "@/lib/chat/media";
import { userById } from "@/lib/chat/store";
import type { AvatarTone } from "@/lib/chat/types";
import Avatar from "./Avatar";
import FileTypeIcon from "./FileTypeIcon";
import { IconBack, IconBook, IconChart, IconCheck, IconChecklist, IconChevron, IconDownload, IconGlobe, IconLink, IconLocation, IconMore, IconPlay, IconPlus, IconRetry, IconShare, IconSparkles } from "./Icons";
import { fileSize } from "./Media";
import { BlockView, KIND_LABEL } from "./MindBlocks";
import { Sheet, pressed } from "./ui";
import { useGlide } from "./useGlide";
import styles from "./chat.module.css";
import x from "./explore.module.css";

/**
 * Explore's screens, after Pinterest and Cosmos: one wall of things with
 * collections in it, a collection as its own page (its name is the brand: no
 * banner), a thing up close with more like it underneath, and the person who
 * made them. Everything can be looked at without saving it; saving is one tap.
 */

/* ===========================================================================
   Shared bits
   =========================================================================== */

/** Whoever made something: someone in the demo, or a stranger on NOD. */
export function creator(id: string): { name: string; tone: AvatarTone; photo?: string; username?: string } {
  const s = STRANGERS.find((p) => p.id === id);
  if (s) return { name: s.name, tone: s.tone, username: s.username };
  const u = userById(id);
  return { name: u.fullName, tone: u.tone, photo: u.photo, username: u.username };
}
export const count = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, "")}k` : String(n));
const things = (n: number) => `${n} ${n === 1 ? "item" : "items"}`;
const pictureOf = (item: PublicItem) => item.image ?? item.attachment?.url ?? item.attachment?.dataUrl ?? null;

/** What a page can do: Explore holds the state and the stack of pages. */
export interface ExploreNav {
  me: string;
  openCollection: (id: string) => void;
  /** `why`: the reason the feed gave it, shown on its page. */
  openThing: (item: PublicItem, from: PublicCollection, why?: string) => void;
  /** A page of things like this one. */
  findSimilar: (item: PublicItem, from: PublicCollection) => void;
  /** Things like this one, none of `exclude`: for endless walls under a thing. */
  related: (item: PublicItem, from: PublicCollection, n: number, exclude: Set<string>) => FeedThing[];
  /** The Mind collection a thing from here would go into. */
  suggest: (pc: PublicCollection) => { emoji: string; name: string } | null;
  /** Send it to a chat. */
  send: (item: PublicItem, from: PublicCollection) => void;
  openCreator: (id: string) => void;
  back: () => void;
  /** Saved this visit: the Mind collection it went into. */
  savedTo: (itemId: string) => { colName: string; colEmoji: string } | null;
  save: (item: PublicItem, from: PublicCollection) => void;
  change: (item: PublicItem, from: PublicCollection) => void;
  added: (pcId: string) => boolean;
  saveCollection: (pc: PublicCollection) => void;
  following: (who: string) => boolean;
  follow: (who: string) => void;
  share: (what: string) => void;
  /** Yours: change its line, or take it down. */
  manage?: (pc: PublicCollection) => void;
}

export function Face({ id, size }: { id: string; size: number }) {
  const c = creator(id);
  return <Avatar glyph={initials(c.name)} tone={c.tone} photo={c.photo} size={size} shape="circle" />;
}

/* ===========================================================================
   The wall
   =========================================================================== */

/* ---- what a thing looks like: each kind its own way, so a book reads as a book and a link as a link ---- */

/** A map around a place, from OpenStreetMap's tiles, with a pin on it. */
export function MapPreview({ geo, big }: { geo: Geo; big?: boolean }) {
  // One zoom step closer, each tile at half size: sharp on a phone's screen.
  const z = (geo.zoom ?? 15) + 1;
  const T = 128;
  const n = 2 ** z;
  const rad = (geo.lat * Math.PI) / 180;
  const fx = ((geo.lng + 180) / 360) * n;
  const fy = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n;
  const tx = Math.floor(fx);
  const ty = Math.floor(fy);
  // The 5 x 5 tiles around the place, moved so the place sits in the middle.
  const left = 2 * T + (fx - tx) * T;
  const top = 2 * T + (fy - ty) * T;
  const steps = [-2, -1, 0, 1, 2];
  return (
    <span data-ltr="" className={`${x.map} ${big ? x.mapBig : ""}`} aria-hidden="true">
      <span className={x.mapTiles} style={{ left: `calc(50% - ${left}px)`, top: `calc(50% - ${top}px)` }}>
        {steps.flatMap((dy) => steps.map((dx) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={`${dx},${dy}`} src={`https://tile.openstreetmap.org/${z}/${tx + dx}/${ty + dy}.png`} alt="" loading="lazy" draggable={false} style={{ left: (dx + 2) * T, top: (dy + 2) * T }} />
        )))}
      </span>
      <span className={x.mapPin}><IconLocation size={big ? 20 : 15} /></span>
      <small className={x.mapCredit}>© OpenStreetMap</small>
    </span>
  );
}

/** A link: its picture on top (a place's photo, a page's image, or the site's own mark), then the title and where it goes. */
function LinkFace({ item, big }: { item: PublicItem; big?: boolean }) {
  const host = item.source ?? (item.url ? item.url.replace(/^https?:\/\//, "").split("/")[0] : "link");
  const shape = shapeOf(item);
  return (
    <span className={`${x.linkFace} ${big ? x.linkBig : ""}`}>
      <span className={`${x.linkPreview} ${item.image ? x.linkPhoto : ""}`} style={item.image && shape && !big ? { aspectRatio: `1 / ${Math.min(shape, 1.25)}` } : undefined}>
        {item.image
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={item.image} alt="" loading="lazy" draggable={false} />
          : item.geo ? <MapPreview geo={item.geo} big={big} />
            : (
              <span className={x.linkSite}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`https://www.google.com/s2/favicons?domain=${host}&sz=128`} alt="" loading="lazy" draggable={false} onError={(e) => { e.currentTarget.hidden = true; }} />
                <b>{host}</b>
              </span>
            )}
      </span>
      {!big && (
        <span className={x.linkText}>
          <b>{item.title}</b>
          {item.note && <span>{item.note}</span>}
          <small>{item.geo ? <><IconLocation size={12} /> {item.geo.area ?? host}</> : <><IconLink size={12} /> {host}</>}</small>
        </span>
      )}
    </span>
  );
}

/** A book, the way Mind shows one: the cover stands on its own, a spine and a shadow, then the title and who wrote it. */
function BookFace({ item, big }: { item: PublicItem; big?: boolean }) {
  return (
    <span className={`${x.bookFace} ${big ? x.bookBig : ""}`}>
      <span className={x.bookCover}>
        <b>{item.title}</b>
        {item.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image} alt={`${item.title}, the cover`} loading="lazy" draggable={false} onError={(e) => { e.currentTarget.hidden = true; }} />
        )}
      </span>
      {!big && (
        <span className={x.bookText}>
          <b>{item.title}</b>
          {item.source && <small>{item.source}</small>}
        </span>
      )}
    </span>
  );
}

/** A flashcard: the front, and a Flip that turns it over right there on the wall. */
function FlashFace({ item }: { item: PublicItem }) {
  const [over, setOver] = useState(false);
  return (
    <span className={`${x.flash} ${over ? x.flashOver : ""}`}>
      <span className={x.flashInner}>
        <span className={x.flashSide}><em>Flashcard</em><b>{item.title}</b></span>
        <span className={`${x.flashSide} ${x.flashBack}`}><em>Answer</em><b>{item.back}</b></span>
      </span>
      <button
        className={x.flashFlip}
        onClick={(e) => { e.stopPropagation(); setOver((o) => !o); }}
        onPointerDown={(e) => e.stopPropagation()}
        aria-pressed={over}
      >
        <IconRetry size={13} /> {over ? "Front" : "Flip"}
      </button>
    </span>
  );
}

/** A note as a poster: its words big on the collection's colour, the way a quote reads on Pinterest. */
function NoteFace({ item }: { item: PublicItem }) {
  const body = item.body ?? item.note;
  return (
    <span className={x.note}>
      <b>{item.title}</b>
      {body && <span>{body}</span>}
      <small>{KIND_LABEL[item.kind]}</small>
    </span>
  );
}

/* ---- things made to be used: each shows what it's for at a glance, and how its owner keeps it ---- */

/** A palette, the way Coolors shows one: its colours as bands, tall enough to judge. Big, each band says its hex, and a tap copies it. */
function PaletteFace({ item, big }: { item: PublicItem; big?: boolean }) {
  const [copied, setCopied] = useState<number | null>(null);
  const colors = item.colors ?? [];
  const copy = (i: number, hex: string) => {
    void navigator.clipboard?.writeText(hex).catch(() => {});
    setCopied(i);
    window.setTimeout(() => setCopied((c) => (c === i ? null : c)), 1400);
  };
  return (
    <span className={`${x.pal} ${big ? x.palBig : ""}`}>
      <span className={x.palBands}>
        {colors.map((c, i) => big ? (
          <button key={`${i}${c}`} style={{ background: c, color: inkOn(c) }} onClick={() => copy(i, c)} aria-label={`Copy ${colorName(c)}, ${c}`}>
            <b>{copied === i ? <><IconCheck size={13} /> Copied</> : c.replace("#", "")}</b>
            <small>{colorName(c)}</small>
          </button>
        ) : <i key={`${i}${c}`} style={{ background: c }} />)}
      </span>
      {!big && <span className={x.palText}><b>{item.title}</b><small>{colors.length} colours</small></span>}
    </span>
  );
}

/** A checklist: the steps to work through, none ticked: it's someone's list for you to copy. */
function ChecklistFace({ item, big }: { item: PublicItem; big?: boolean }) {
  const list = item.checklist ?? [];
  const shown = big ? list : list.slice(0, 5);
  return (
    <span className={`${x.tool} ${x.list} ${big ? x.toolBig : ""}`}>
      <em><IconChecklist size={12} /> Checklist · {list.length} steps</em>
      <b className={x.toolTitle}>{item.title}</b>
      <span className={x.listSteps}>
        {shown.map((s) => <span key={s.id}><i aria-hidden="true" />{s.text}</span>)}
      </span>
      {list.length > shown.length && <small className={x.listMore}>+{list.length - shown.length} more</small>}
    </span>
  );
}

/** A goal: a ring filled as far as its owner has got, and the numbers under it. */
function ProgressFace({ item, big }: { item: PublicItem; big?: boolean }) {
  const total = Math.max(1, item.total ?? 1);
  const value = Math.min(total, Math.max(0, item.value ?? 0));
  const pct = Math.round((value / total) * 100);
  const r = 15.9155; // a circle 100 round
  return (
    <span className={`${x.tool} ${x.prog} ${big ? x.toolBig : ""}`}>
      <em><IconChart size={12} /> Goal</em>
      <b className={x.toolTitle}>{item.title}</b>
      <span className={x.ring}>
        <svg viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r={r} className={x.ringTrack} />
          <circle cx="18" cy="18" r={r} className={x.ringFill} strokeDasharray={`${pct} ${100 - pct}`} />
        </svg>
        <b>{pct}%</b>
      </span>
      <span className={x.progNums}><b>{value.toLocaleString()}</b> of {total.toLocaleString()} {item.unit}</span>
      {item.note && <small className={x.toolNote}>{item.note}</small>}
    </span>
  );
}

/** A habit: its last five weeks, a square a day (Monday first), and the streak it's on. */
function HabitFace({ item, big }: { item: PublicItem; big?: boolean }) {
  const kept = new Set(item.days ?? []);
  // Five whole weeks ending with this one, so the columns are weekdays.
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const sinceMonday = (today.getDay() + 6) % 7;
  const start = shiftDays(today.getTime(), -(28 + sinceMonday));
  const cells = Array.from({ length: 35 }, (_, i) => shiftDays(start, i));
  let streak = 0;
  for (let back = kept.has(dayKey(today.getTime())) ? 0 : 1; kept.has(dayKey(shiftDays(today.getTime(), -back))); back++) streak++;
  const perWeek = Math.round((kept.size / 5) * 10) / 10;
  return (
    <span className={`${x.tool} ${x.habit} ${big ? x.toolBig : ""}`}>
      <em><IconRetry size={12} /> Habit</em>
      <b className={x.toolTitle}>{item.title}</b>
      <span className={x.habitGrid} aria-label={`${kept.size} of the last 35 days`}>
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <small key={`h${i}`}>{d}</small>)}
        {cells.map((t) => {
          const k = dayKey(t);
          return <i key={k} className={`${kept.has(k) ? x.habitOn : ""} ${t > today.getTime() ? x.habitAhead : ""}`} />;
        })}
      </span>
      <span className={x.habitFoot}>
        {streak > 1 ? <><b>{streak}</b> days in a row</> : <><b>{perWeek}</b> times a week</>}
      </span>
      {big && item.note && <small className={x.toolNote}>{item.note}</small>}
    </span>
  );
}

/** A quote, set like a page from a book: the words in a serif, who said it under them. */
function QuoteFace({ item, big }: { item: PublicItem; big?: boolean }) {
  return (
    <span className={`${x.quote} ${big ? x.quoteBig : ""}`}>
      <span aria-hidden="true" className={x.quoteMark}>“</span>
      <b>{item.title}</b>
      {item.body && <small>{item.body}</small>}
    </span>
  );
}

/** A day worth keeping: a calendar page, and how far off it is. */
function DateFace({ item, big }: { item: PublicItem; big?: boolean }) {
  const d = new Date(item.at ?? 0);
  const n = daysUntil(item.at ?? 0);
  return (
    <span className={`${x.cal} ${big ? x.calBig : ""}`}>
      <span className={x.calPage}>
        <em>{d.toLocaleDateString(undefined, { month: "short" })}</em>
        <b>{d.getDate()}</b>
        <small>{d.toLocaleDateString(undefined, { weekday: "long" })}</small>
      </span>
      <span className={x.calText}>
        <b>{item.title}</b>
        <small>{n === 0 ? "Today" : n > 0 ? `In ${n} day${n === 1 ? "" : "s"}` : `${-n} days ago`}{item.note ? ` · ${item.note}` : ""}</small>
      </span>
    </span>
  );
}

/** Something to download: what kind of file, what's in it, how big. */
function FileFace({ item, big }: { item: PublicItem; big?: boolean }) {
  return (
    <span className={`${x.tool} ${x.fileFace} ${big ? x.toolBig : ""}`}>
      <FileTypeIcon name={item.title} size={big ? 64 : 40} />
      <b className={x.toolTitle}>{item.title}</b>
      {item.note && <small className={x.toolNote}>{item.note}</small>}
      <span className={x.fileSize}><IconDownload size={12} /> {item.size ? fileSize(item.size) : "File"}</span>
    </span>
  );
}

/** A photo from someone's phone, read from where it's kept; its shape is known, so the wall lays out first. */
function UploadFace({ item, big }: { item: PublicItem; big?: boolean }) {
  const src = useMediaUrl(item.attachment!);
  const shape = shapeOf(item);
  const box = shape && !big ? { aspectRatio: `1 / ${shape}` } : undefined;
  if (!src) return <span className={x.uploadWait} style={box ?? { aspectRatio: "1" }} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={big ? item.title : ""}
      draggable={false}
      style={box}
      ref={(el) => { if (el?.complete && el.naturalWidth) el.dataset.loaded = "1"; }}
      onLoad={(e) => { e.currentTarget.dataset.loaded = "1"; }}
    />
  );
}
const isPhoneUpload = (item: PublicItem) => item.kind === "image" && !item.image && !!item.attachment && !pictureOf(item);

/** A thing's face, the way its kind looks: on the wall, or big on its own page. */
export function ThingFace({ item, big }: { item: PublicItem; big?: boolean }) {
  if (item.kind === "book") return <BookFace item={item} big={big} />;
  if (item.kind === "link") return <LinkFace item={item} big={big} />;
  if (item.kind === "palette") return <PaletteFace item={item} big={big} />;
  if (item.kind === "todo" && item.checklist?.length) return <ChecklistFace item={item} big={big} />;
  if (item.kind === "progress") return <ProgressFace item={item} big={big} />;
  if (item.kind === "habit") return <HabitFace item={item} big={big} />;
  if (item.kind === "quote") return <QuoteFace item={item} big={big} />;
  if (item.kind === "date") return <DateFace item={item} big={big} />;
  if (item.kind === "file") return <FileFace item={item} big={big} />;
  if (isPhoneUpload(item)) return <UploadFace item={item} big={big} />;
  const src = hasPicture(item) ? pictureOf(item) : null;
  const shape = shapeOf(item);
  if (src) return (
    <>
      {/* Fades in once it's here; until then the tile shows its collection's colour. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={big ? item.title : ""}
        loading="lazy"
        draggable={false}
        style={shape && !big ? { aspectRatio: `1 / ${shape}` } : undefined}
        ref={(el) => { if (el?.complete && el.naturalWidth) el.dataset.loaded = "1"; }}
        onLoad={(e) => { e.currentTarget.dataset.loaded = "1"; }}
      />
      {item.kind === "video" && <span className={`${x.tilePlay} ${big ? "" : x.tileGlyph}`}><IconPlay size={big ? 22 : 11} /></span>}
    </>
  );
  if (item.kind === "image") return <BlockView block={asBlock(item)} shape="tile" />;
  if (item.kind === "flashcard" && item.back) return <FlashFace item={item} />;
  return <NoteFace item={item} />;
}

/** Roughly how tall a thing stands on the wall, in column widths, so the two columns come out even. */
function heightOf(item: PublicItem) {
  if (item.kind === "book") return 1.72;
  if (item.kind === "link") return (item.image ? Math.min(shapeOf(item) ?? 0.75, 1.25) : 0.62) + (item.note ? 0.5 : 0.36);
  if (hasPicture(item) || isPhoneUpload(item)) return shapeOf(item) ?? 1.3;
  if (item.kind === "flashcard") return 0.8;
  if (item.kind === "palette") return 1.3;
  if (item.kind === "todo") return 0.5 + 0.22 * Math.min(5, item.checklist?.length ?? 0) + ((item.checklist?.length ?? 0) > 5 ? 0.14 : 0);
  if (item.kind === "progress") return 1.45 + (item.note ? 0.14 : 0);
  if (item.kind === "habit") return 1.32;
  if (item.kind === "quote") return 0.5 + Math.min(1, item.title.length / 120);
  if (item.kind === "date") return 1.15;
  if (item.kind === "file") return 0.95 + (item.note ? 0.2 : 0);
  return 0.95;
}

/** Things that can stretch to end a run flush: plain pictures, which crop. Cards keep their own size. */
const canGrow = (item: PublicItem) => hasPicture(item) && item.kind !== "book";

/**
 * One thing on the wall, as its kind looks. Pictures have nothing under them,
 * as on Pinterest and Cosmos: who made it and why it's here are on its page.
 */
export function ThingTile({ item, from, saved, own, showFrom = false, grow, grown, leaving, onOpen, holdProps }: {
  item: PublicItem;
  from: PublicCollection;
  saved: boolean;
  /** You made it public: it says so. */
  own?: boolean;
  /** Under it, the collection it's from and who made it. Off on the wall. */
  showFrom?: boolean;
  /** Takes the room left at the end of its column (a picture, cropped to fit). */
  grow?: boolean;
  /** Just slid in, because of something you did. */
  grown?: boolean;
  /** On its way out (Not interested). */
  leaving?: boolean;
  onOpen: () => void;
  holdProps?: Record<string, unknown>;
}) {
  const kind = item.kind === "book" ? x.tileBook : item.kind === "link" ? x.tileCard : !hasPicture(item) && item.kind !== "image" ? x.tileWords : "";
  return (
    <div className={`${x.tile} ${grow ? x.tileGrow : ""} ${grown ? x.tileGrown : ""} ${leaving ? x.tileLeaving : ""}`} style={{ ["--tone" as string]: from.tone }}>
      <div role="button" tabIndex={0} className={`${x.tileMain} ${kind} ${x.holdable}`} onClick={onOpen} onKeyDown={(e) => { if (pressed(e)) onOpen(); }} aria-label={`${item.title || KIND_LABEL[item.kind]}${own ? ", yours" : ""}`} {...holdProps}>
        <ThingFace item={item} />
        {saved && <span className={x.tileSaved} aria-label="Saved"><IconCheck size={12} /></span>}
        {own && <span className={x.tileOwn} aria-hidden="true"><IconGlobe size={11} /> Yours</span>}
      </div>
      {showFrom && (
        <span className={x.tileFrom}>
          <Face id={from.by} size={18} />
          <span>{from.single ? creator(from.by).name : from.name}</span>
        </span>
      )}
    </div>
  );
}

/** A tool on a cover: a small picture of what it is (a ring, a streak, a list, a day) over its name. */
function CoverTool({ item }: { item: PublicItem }) {
  const pct = Math.round(((item.value ?? 0) / Math.max(1, item.total ?? 1)) * 100);
  const kept = new Set(item.days ?? []);
  const art = item.kind === "progress" ? (
    <span className={x.cvRing}>
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="15.9155" className={x.ringTrack} />
        <circle cx="18" cy="18" r="15.9155" className={x.ringFill} strokeDasharray={`${pct} ${100 - pct}`} />
      </svg>
      <b>{pct}%</b>
    </span>
  ) : item.kind === "habit" ? (
    <span className={x.cvHabit}>{Array.from({ length: 21 }, (_, k) => <i key={k} className={kept.has(dayKey(shiftDays(new Date().getTime(), k - 20))) ? x.habitOn : ""} />)}</span>
  ) : item.kind === "todo" ? (
    <span className={x.cvList}>{(item.checklist ?? []).slice(0, 3).map((st) => <span key={st.id}><i />{st.text}</span>)}</span>
  ) : item.kind === "date" ? (
    <span className={x.cvDay}><em>{new Date(item.at ?? 0).toLocaleDateString(undefined, { month: "short" })}</em><b>{new Date(item.at ?? 0).getDate()}</b></span>
  ) : item.kind === "file" ? (
    <FileTypeIcon name={item.title} size={30} />
  ) : <span className={x.cvQuote} aria-hidden="true">“</span>;
  return (
    <span className={`${x.coverWord} ${x.coverTool}`}>
      {art}
      <em>{KIND_LABEL[item.kind === "todo" ? "todo" : item.kind]}</em>
      <span className={x.cvTitle}>{item.title}</span>
    </span>
  );
}

/**
 * A collection's cover: its best picture large, two more beside it, and how
 * many more there are, like a board on Pinterest. Words stand in where it has no pictures.
 */
export function Cover({ pc }: { pc: PublicCollection }) {
  const pics = pc.items.filter((i) => (hasPicture(i) && i.kind !== "book") || (i.kind === "link" && !!i.image));
  const books = pc.items.filter((i) => i.kind === "book");
  const rest = pc.items.filter((i) => !hasPicture(i) && onWall(i) && !(i.kind === "link" && i.image))
    .sort((a, b) => Number(b.kind === "palette") - Number(a.kind === "palette"));
  const cells = [...pics, ...books, ...rest].slice(0, 3);
  const more = pc.items.length - cells.length;
  const cell = (i: PublicItem | undefined, k: number) => {
    if (!i) return <span key={k} className={x.coverBlank} />;
    if (i.kind === "book") return <span key={i.id} className={x.coverBook}><span className={x.bookCover}><b>{i.title}</b>{i.image && (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={i.image} alt="" loading="lazy" draggable={false} onError={(e) => { e.currentTarget.hidden = true; }} />
    )}</span></span>;
    if (hasPicture(i) || (i.kind === "link" && i.image)) {
      // eslint-disable-next-line @next/next/no-img-element
      return <img key={i.id} src={pictureOf(i)!} alt="" loading="lazy" draggable={false} />;
    }
    if (i.kind === "link" && i.geo) return <span key={i.id} className={x.coverMap}><MapPreview geo={i.geo} /></span>;
    if (i.kind === "palette") return <span key={i.id} className={x.coverPal}>{i.colors?.map((c, k) => <i key={k} style={{ background: c }} />)}</span>;
    if (isTool(i)) return <CoverTool key={i.id} item={i} />;
    return <span key={i.id} className={x.coverWord}><em>{KIND_LABEL[i.kind]}</em>{i.title}</span>;
  };
  return (
    <span className={x.cover} style={{ ["--tone" as string]: pc.tone }} aria-hidden="true">
      {cells.length ? (
        <>
          <span className={x.coverMain}>{cell(cells[0], 0)}</span>
          <span className={x.coverSide}>
            {cell(cells[1], 1)}
            <span className={x.coverLast}>
              {cell(cells[2], 2)}
              {more > 0 && <b className={x.coverMore}>+{more}</b>}
            </span>
          </span>
        </>
      ) : <span className={x.stripEmpty}><Emoji char={pc.emoji} /></span>}
    </span>
  );
}

/** A collection on the wall: its cover, its name, who made it. */
export function CollectionStrip({ pc, added, own, onOpen, onCreator, holdProps }: {
  pc: PublicCollection;
  added: boolean;
  own?: boolean;
  onOpen: () => void;
  onCreator: () => void;
  holdProps?: Record<string, unknown>;
}) {
  const c = creator(pc.by);
  return (
    <article className={`${x.colStrip} ${x.holdable}`} {...holdProps}>
      <button className={x.colStripMain} onClick={onOpen} aria-label={`Open ${pc.name}`}>
        <Cover pc={pc} />
      </button>
      <div className={x.colStripText}>
        <button className={x.colStripName} onClick={onOpen}>{pc.name}</button>
        <span className={x.colStripMeta}>
          <button onClick={onCreator}><Face id={pc.by} size={18} /> {c.name}</button>
          <span>· {things(pc.items.length)}</span>
          {own ? <span className={x.inMind}><IconGlobe size={11} /> Yours</span> : added && <span className={x.inMind}><IconCheck size={11} /> In your Mind</span>}
        </span>
      </div>
    </article>
  );
}

/**
 * Two columns, each thing into the shorter one, so the best matches read
 * left to right at the top. A picture's height comes from its shape; the rest are guessed.
 */
function columns(list: WallThing[], showFrom: boolean): [WallThing[], WallThing[]] {
  const cols: [WallThing[], WallThing[]] = [[], []];
  const h = [0, 0];
  for (const t of list) {
    const k = h[0] <= h[1] ? 0 : 1;
    cols[k].push(t);
    h[k] += heightOf(t.item) + (showFrom ? 0.2 : 0.06);
  }
  return cols;
}

/** The wall: things two by two at their own heights, a collection across the width every few rows. */
export function Wall({ entries, nav, showFrom = false, showOwn = false, holdThing, holdCollection }: {
  entries: WallEntry[];
  /** Mark your own things: in search, not inside your own collection. */
  showOwn?: boolean;
  /** Under each thing, the collection it's from: not inside that collection. */
  showFrom?: boolean;
  nav: ExploreNav;
  holdThing?: (t: WallThing) => Record<string, unknown>;
  holdCollection?: (pc: PublicCollection) => Record<string, unknown>;
}) {
  // Runs of things become a two-column wall; a collection breaks the run.
  const runs: (WallThing[] | PublicCollection)[] = [];
  for (const e of entries) {
    if (e.kind === "collection") runs.push(e.collection);
    else {
      const last = runs[runs.length - 1];
      if (Array.isArray(last)) last.push(e);
      else runs.push([e]);
    }
  }
  const tile = (t: WallThing, grow: boolean) => (
    <ThingTile key={t.item.id} item={t.item} from={t.collection} saved={!!nav.savedTo(t.item.id)} own={showOwn && t.collection.by === nav.me} showFrom={showFrom} grow={grow} onOpen={() => nav.openThing(t.item, t.collection)} holdProps={holdThing?.(t)} />
  );
  return (
    <div className={x.wallStack}>
      {runs.map((r, i) => Array.isArray(r) ? (
        <div key={`run-${i}`} className={x.wall}>
          {columns(r, showFrom).map((col, k) => {
            const last = col.map((t) => canGrow(t.item)).lastIndexOf(true);
            return <div key={k} className={x.wallCol}>{col.map((t, i) => tile(t, i === last))}</div>;
          })}
        </div>
      ) : (
        <CollectionStrip key={r.id} pc={r} added={nav.added(r.id)} onOpen={() => nav.openCollection(r.id)} onCreator={() => nav.openCreator(r.by)} holdProps={holdCollection?.(r)} />
      ))}
    </div>
  );
}

/* ===========================================================================
   The feed: a wall that goes on, with rows across it now and then
   =========================================================================== */

/**
 * The feed as it's laid out: runs of columns, broken by modules. Each thing
 * keeps the column it was first put in, so loading more never moves what's
 * on screen, and things that slide in after a tap land right around it.
 */
export type FeedSeg =
  | { kind: "wall"; key: string; cols: FeedThing[][]; h: number[] }
  | { kind: "module"; key: string; module: FeedModule };
export interface FeedSpot { seg: string; col: number; index: number }

/** A 6px gap, in column widths. */
const GAP = 0.035;
const tall = (t: FeedThing) => heightOf(t.item) + GAP;
const copy = (segs: FeedSeg[]): FeedSeg[] => segs.map((s) => (s.kind === "wall" ? { ...s, cols: s.cols.map((c) => [...c]), h: [...s.h] } : s));

/** More of the feed at the end: each thing into the shortest column. */
export function appendFeed(segs: FeedSeg[], entries: FeedEntry[], ncols: number): FeedSeg[] {
  const out = copy(segs);
  for (const e of entries) {
    if (e.kind === "module") { out.push({ kind: "module", key: e.key, module: e }); continue; }
    let last = out[out.length - 1];
    if (!last || last.kind !== "wall") {
      last = { kind: "wall", key: `w-${e.item.id}`, cols: Array.from({ length: ncols }, () => []), h: Array(ncols).fill(0) };
      out.push(last);
    }
    const k = last.h.indexOf(Math.min(...last.h));
    last.cols[k].push(e);
    last.h[k] += tall(e);
  }
  return out;
}

/**
 * Things slid in after one you tapped: the first right under it, the rest
 * beside it in the other columns, at the same height, so they read as "more of that".
 */
export function insertAfterThing(segs: FeedSeg[], itemId: string, things: FeedThing[]): FeedSeg[] {
  const out = copy(segs);
  for (const s of out) {
    if (s.kind !== "wall") continue;
    const k = s.cols.findIndex((c) => c.some((t) => t.item.id === itemId));
    if (k < 0) continue;
    const i = s.cols[k].findIndex((t) => t.item.id === itemId);
    const bottom = s.cols[k].slice(0, i + 1).reduce((sum, t) => sum + tall(t), 0);
    const at = s.cols.map((col, c) => {
      if (c === k) return i + 1;
      let top = 0;
      let n = 0;
      for (const t of col) { if (top >= bottom - 0.3) break; top += tall(t); n++; }
      return n;
    });
    const order = [k, ...s.cols.map((_, c) => c).filter((c) => c !== k)];
    things.forEach((t, j) => {
      const c = order[j % order.length];
      s.cols[c].splice(at[c], 0, t);
      at[c]++;
      s.h[c] += tall(t);
    });
    return out;
  }
  return segs;
}

/** One thing out of the feed (Not interested), and where it was, for Undo. */
export function removeThing(segs: FeedSeg[], itemId: string): { segs: FeedSeg[]; at: FeedSpot | null; thing: FeedThing | null } {
  const out = copy(segs);
  for (const s of out) {
    if (s.kind !== "wall") continue;
    for (let c = 0; c < s.cols.length; c++) {
      const index = s.cols[c].findIndex((t) => t.item.id === itemId);
      if (index < 0) continue;
      const [thing] = s.cols[c].splice(index, 1);
      s.h[c] -= tall(thing);
      return { segs: out, at: { seg: s.key, col: c, index }, thing };
    }
  }
  return { segs, at: null, thing: null };
}

/** Undo: the thing back where it was. */
export function restoreThing(segs: FeedSeg[], at: FeedSpot, thing: FeedThing): FeedSeg[] {
  const out = copy(segs);
  const s = out.find((x) => x.key === at.seg);
  if (!s || s.kind !== "wall") return segs;
  s.cols[at.col].splice(Math.min(at.index, s.cols[at.col].length), 0, thing);
  s.h[at.col] += tall(thing);
  return out;
}

/** Something of yours, just posted: first on the wall. */
export function prependThing(segs: FeedSeg[], thing: FeedThing, ncols: number): FeedSeg[] {
  const out = copy(removeThing(segs, thing.item.id).segs);
  if (out[0]?.kind !== "wall") return [...appendFeed([], [thing], ncols), ...out];
  out[0].cols[0].unshift(thing);
  out[0].h[0] += tall(thing);
  return out;
}

/** Things already on the wall, brought up to date (or dropped, when `fn` returns null): your own, after you change or take one down. */
export function mapThings(segs: FeedSeg[], fn: (t: FeedThing) => FeedThing | null): FeedSeg[] {
  return segs.map((s) => {
    if (s.kind !== "wall") return s;
    const cols = s.cols.map((c) => c.flatMap((t) => fn(t) ?? []));
    return { ...s, cols, h: cols.map((c) => c.reduce((n, t) => n + tall(t), 0)) };
  });
}

export const thingsIn = (segs: FeedSeg[]) => segs.reduce((n, s) => n + (s.kind === "wall" ? s.cols.reduce((m, c) => m + c.length, 0) : 0), 0);

/**
 * Asks for more as the end comes near: a screen and a half before it, so the
 * wall never seems to stop. Watches inside whatever scrolls around it.
 */
export function Endless({ onMore, count, done }: { onMore: () => void; /** How much there is: it checks again when this changes. */ count: number; done?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const more = useRef(onMore);
  useEffect(() => { more.current = onMore; }, [onMore]);
  useEffect(() => {
    const el = ref.current;
    if (!el || done) return;
    const root = el.closest("[data-scroll-root]") as HTMLElement | null;
    const io = new IntersectionObserver((list) => { if (list.some((e) => e.isIntersecting)) more.current(); }, { root, rootMargin: "0px 0px 1400px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [count, done]);
  return (
    <div ref={ref} className={x.endless} aria-hidden="true">
      {!done && <><span /><span /><span /><span /></>}
    </div>
  );
}

/** The feed's wall: runs of columns, and whatever goes across between them. */
export function FeedWall({ segs, nav, leaving, onOpen, holdThing, renderModule }: {
  segs: FeedSeg[];
  nav: ExploreNav;
  leaving?: Set<string>;
  onOpen: (t: FeedThing) => void;
  holdThing?: (t: FeedThing) => Record<string, unknown>;
  renderModule?: (m: FeedModule) => React.ReactNode;
}) {
  return (
    <div className={x.feedStack}>
      {segs.map((s, si) => {
        if (s.kind === "module") return <div key={s.key} className={x.fModuleSlot}>{renderModule?.(s.module)}</div>;
        // A run that a row closes ends flush: the last picture in each column stretches.
        const closed = segs[si + 1]?.kind === "module";
        return (
          <div key={s.key} className={x.fWall} style={{ ["--cols" as string]: s.cols.length }}>
            {s.cols.map((col, k) => {
              const last = closed ? col.map((t) => canGrow(t.item)).lastIndexOf(true) : -1;
              return (
                <div key={k} className={x.fCol}>
                  {col.map((t, i) => (
                    <ThingTile
                      key={t.item.id}
                      item={t.item}
                      from={t.collection}
                      saved={!!nav.savedTo(t.item.id)}
                      own={t.collection.by === nav.me}
                      grow={i === last}
                      grown={t.grown}
                      leaving={leaving?.has(t.item.id)}
                      onOpen={() => onOpen(t)}
                      holdProps={holdThing?.(t)}
                    />
                  ))}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

/** A collection as a card in a row: three of its pictures, its name, who made it (or why it's here). */
function ClusterCard({ card, added, onOpen, holdProps }: { card: ModuleCard; added: boolean; onOpen: () => void; holdProps?: Record<string, unknown> }) {
  const { pc, note } = card;
  const pics = pc.items.filter((i) => hasPicture(i) || (i.kind === "link" && !!i.image)).slice(0, 3);
  return (
    <button className={`${x.cluster} ${x.holdable}`} onClick={onOpen} style={{ ["--tone" as string]: pc.tone }} {...holdProps}>
      <span className={`${x.clusterPics} ${pics.length < 3 ? x.clusterFew : ""}`} aria-hidden="true">
        {pics.length
          // eslint-disable-next-line @next/next/no-img-element
          ? pics.map((i) => <img key={i.id} src={pictureOf(i)!} alt="" loading="lazy" draggable={false} />)
          : <span className={x.mosaicEmoji}><Emoji char={pc.emoji} /></span>}
      </span>
      <b>{pc.name}</b>
      <small>{added ? <><IconCheck size={11} /> In your Mind</> : note ?? `${creator(pc.by).name.split(" ")[0]} · ${things(pc.items.length)}`}</small>
    </button>
  );
}

/** Collections in a row across the wall, like Cosmos's clusters. */
export function ClusterRow({ cards, nav, holdCollection }: { cards: ModuleCard[]; nav: ExploreNav; holdCollection?: (pc: PublicCollection) => Record<string, unknown> }) {
  const ref = useRef<HTMLDivElement>(null);
  useGlide(ref, [cards.length]);
  return (
    <div ref={ref} className={x.clusterRow} role="list">
      {cards.map((c) => (
        <ClusterCard key={c.pc.id} card={c} added={nav.added(c.pc.id)} onOpen={() => nav.openCollection(c.pc.id)} holdProps={holdCollection?.(c.pc)} />
      ))}
    </div>
  );
}

/**
 * An endless wall of things like one thing: under a thing's page, and on its
 * own as Find similar. Each page of 20 never repeats what's above it.
 */
export function MoreWall({ item, from, nav, holdThing }: { item: PublicItem; from: PublicCollection; nav: ExploreNav; holdThing?: (t: FeedThing) => Record<string, unknown> }) {
  const [wall, setWall] = useState(() => {
    const shown = new Set([item.id]);
    const first = nav.related(item, from, 20, shown);
    first.forEach((t) => shown.add(t.item.id));
    return { segs: appendFeed([], first, 2), shown, done: false };
  });
  const more = () => {
    const next = nav.related(item, from, 20, wall.shown);
    if (!next.length) { setWall((w) => ({ ...w, done: true })); return; }
    next.forEach((t) => wall.shown.add(t.item.id));
    setWall((w) => ({ ...w, segs: appendFeed(w.segs, next, 2) }));
  };
  return (
    <>
      <FeedWall segs={wall.segs} nav={nav} onOpen={(t) => nav.openThing(t.item, t.collection, t.why)} holdThing={holdThing} />
      <Endless onMore={more} count={thingsIn(wall.segs)} done={wall.done} />
    </>
  );
}

/* ===========================================================================
   Pages
   =========================================================================== */

/** A page over Explore: back on the left, its own actions on the right; the title shows once you scroll. */
export function Page({ title, leaving, onBack, right, floating, children }: {
  title: string;
  leaving: boolean;
  onBack: () => void;
  right?: React.ReactNode;
  floating?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [scrolled, setScrolled] = useState(false);
  return (
    <div className={`${styles.screen} ${styles.chatScreen} ${x.exPage} ${leaving ? styles.leaving : ""}`}>
      <header className={`${x.exBar} ${scrolled ? x.exBarOn : ""}`}>
        <button className={`${styles.iconBtn} ${styles.glass}`} onClick={onBack} aria-label="Back"><IconBack /></button>
        <b aria-hidden={!scrolled}>{title}</b>
        <span className={x.exBarRight}>{right}</span>
      </header>
      <div className={x.exScroll} data-scroll-root onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 90)}>
        {children}
      </div>
      {floating}
    </div>
  );
}

/** Related collections in a row you scroll sideways: a little mosaic, the name, how many things. */
function RelatedRow({ list, onOpen, className = "" }: { list: PublicCollection[]; onOpen: (id: string) => void; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useGlide(ref, [list.length]);
  if (!list.length) return null;
  return (
    <div ref={ref} className={`${x.related} ${className}`} role="list" aria-label="Related collections">
      {list.map((pc) => (
        <button key={pc.id} role="listitem" className={x.relatedCard} onClick={() => onOpen(pc.id)}>
          <Mosaic pc={pc} size="small" />
          <span><b>{pc.name}</b><small>{things(pc.items.length)}</small></span>
        </button>
      ))}
    </div>
  );
}

/** Under a collection of yours in Mind: public ones like it, a tap away on Explore. */
export function RelatedOnExplore({ list, onOpen }: { list: PublicCollection[]; onOpen: (id: string) => void }) {
  if (!list.length) return null;
  return (
    <section className={x.relatedMindSection} aria-label="Related on Explore">
      <p className={styles.sheetLabel}><IconSparkles size={13} /> Related on Explore</p>
      <RelatedRow list={list} onOpen={onOpen} className={x.relatedMind} />
    </section>
  );
}

/** Four pictures in a square: a collection's cover on a profile or in a row. */
export function Mosaic({ pc, size = "large" }: { pc: PublicCollection; size?: "small" | "large" }) {
  const pics = pc.items.filter(hasPicture).slice(0, 4);
  return (
    <span className={`${x.mosaic} ${size === "small" ? x.mosaicSmall : ""} ${pics.length < 2 ? x.mosaicOne : ""}`} style={{ ["--tone" as string]: pc.tone }} aria-hidden="true">
      {pics.length >= 2
        // eslint-disable-next-line @next/next/no-img-element
        ? pics.map((i) => <img key={i.id} src={pictureOf(i)!} alt="" loading="lazy" draggable={false} />)
        : pics[0]
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={pictureOf(pics[0])!} alt="" loading="lazy" draggable={false} />
          : <span className={x.mosaicEmoji}><Emoji char={pc.emoji} /></span>}
    </span>
  );
}

/**
 * A collection, opened: its name big and centred, who made it, what it's
 * about, Follow. Collections like it in a row, its tags to narrow it, then
 * everything in it as a wall. The bar at the bottom saves it whole, finds
 * similar ones, or shares it.
 */
export function CollectionPage({ pc, nav, leaving, holdThing }: { pc: PublicCollection; nav: ExploreNav; leaving: boolean; holdThing?: (t: WallThing) => Record<string, unknown> }) {
  const [tag, setTag] = useState<string | null>(null);
  const relatedRef = useRef<HTMLDivElement>(null);
  const tagsRef = useRef<HTMLDivElement>(null);
  useGlide(tagsRef, [pc.id]);
  const c = creator(pc.by);
  const own = pc.by === nav.me;
  const added = nav.added(pc.id);
  const tags = [...new Set(pc.items.flatMap((i) => i.tags ?? []))];
  const shown = pc.items.filter(onWall).filter((i) => !tag || (i.tags ?? []).includes(tag));
  const todos = pc.items.filter((i) => i.kind === "todo" && !i.checklist?.length);
  const related = relatedCollections(pc, 8);
  const entries: WallEntry[] = shown.map((item) => ({ kind: "thing", item, collection: pc }));
  return (
    <Page
      title={pc.name}
      leaving={leaving}
      onBack={nav.back}
      right={<button className={`${styles.iconBtn} ${styles.glass}`} onClick={() => nav.share(pc.name)} aria-label="Share"><IconShare size={18} /></button>}
      floating={(
        <div className={x.floatBar}>
          {own ? (
            nav.manage
              ? <button className={x.floatMain} onClick={() => nav.manage?.(pc)}><IconGlobe size={16} /> Yours · Edit</button>
              : <span className={x.floatNote}>Yours, on Explore</span>
          ) : (
            <button className={`${x.floatMain} ${added ? x.floatDone : ""}`} onClick={() => nav.saveCollection(pc)} disabled={added}>
              {added ? <><IconCheck size={16} /> In your Mind</> : <><IconPlus size={16} /> Save collection</>}
            </button>
          )}
          <button className={x.floatBtn} onClick={() => relatedRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })}><IconSparkles size={17} /><span>Similar</span></button>
          <button className={x.floatBtn} onClick={() => nav.share(pc.name)}><IconShare size={17} /><span>Share</span></button>
        </div>
      )}
    >
      <div className={x.colHead} style={{ ["--tone" as string]: pc.tone }}>
        <span className={x.colHeadEmoji}><Emoji char={pc.emoji} /></span>
        <h1>{pc.name}</h1>
        <button className={x.colHeadBy} onClick={() => nav.openCreator(pc.by)}>
          <Face id={pc.by} size={22} /> <b>{c.name}</b>
        </button>
        <span className={x.colHeadMeta}>{things(pc.items.length)} · {pc.saves ? `${count(pc.saves)} saves` : "New"}</span>
        {pc.description && <p>{pc.description}</p>}
        {!own && (
          <button className={`${x.followBtn} ${nav.following(pc.by) ? x.followOn : ""}`} onClick={() => nav.follow(pc.by)}>
            {nav.following(pc.by) ? <><IconCheck size={14} /> Following {c.name.split(" ")[0]}</> : `Follow ${c.name.split(" ")[0]}`}
          </button>
        )}
      </div>

      <div ref={relatedRef}>
        {related.length > 0 && <p className={x.label}>Like this</p>}
        <RelatedRow list={related} onOpen={nav.openCollection} />
      </div>

      {tags.length > 1 && (
        <div ref={tagsRef} className={x.tagRow} role="group" aria-label="Filter by tag">
          <button aria-pressed={!tag} className={`${styles.chip} ${!tag ? styles.chipOn : ""}`} onClick={() => setTag(null)}>All {pc.items.length}</button>
          {tags.map((t) => (
            <button aria-pressed={tag === t} key={t} className={`${styles.chip} ${tag === t ? styles.chipOn : ""}`} onClick={() => setTag(tag === t ? null : t)}>{t.replace(/-/g, " ")}</button>
          ))}
        </div>
      )}

      <Wall entries={entries} nav={nav} showFrom={false} holdThing={holdThing} />
      {todos.length > 0 && !tag && (
        <div className={x.todoCard} style={{ ["--tone" as string]: pc.tone }}>
          <em>Checklist</em>
          {todos.map((t) => <span key={t.id}><i aria-hidden="true" />{t.title}</span>)}
        </div>
      )}
      <div className={x.floatSpace} />
    </Page>
  );
}

/**
 * A thing up close: as big as it gets, Save (into the collection Mind
 * suggests, with ⌄ to pick another), Send, who's saved it, why it's here,
 * where it comes from, then an endless wall of more like it, so one leads to many.
 */
export function ThingPage({ item, from, why, nav, leaving, holdThing }: { item: PublicItem; from: PublicCollection; why?: string; nav: ExploreNav; leaving: boolean; holdThing?: (t: WallThing) => Record<string, unknown> }) {
  const plain = !hasPicture(item) && !isPhoneUpload(item) && item.kind !== "link" && !isTool(item);
  const owner = creator(from.by).name.split(" ")[0];
  // Things kept over time are shown as their owner has them; yours starts from the beginning.
  const startsFresh = item.kind === "progress" ? `${owner} is ${(item.value ?? 0).toLocaleString()} of ${(item.total ?? 0).toLocaleString()} ${item.unit ?? ""} in. Yours starts at 0.`
    : item.kind === "habit" ? `${owner}'s last five weeks. Yours starts today.`
      : item.kind === "todo" ? "Save it and tick the steps off in your Mind."
        : item.kind === "palette" ? "Tap a colour to copy its hex."
          : null;
  const saved = nav.savedTo(item.id);
  const own = from.by === nav.me;
  const into = nav.suggest(from);
  const fans = STRANGERS.filter((s) => s.id !== from.by).slice(0, 3);
  const words = item.kind === "flashcard" ? item.back : item.kind === "quote" ? null : item.body || item.note;
  // Public on its own: the line its owner wrote for it, unless that's already said above.
  const line = from.single && from.description && from.description !== words && from.description !== item.title ? from.description : null;
  const saves = savesOf(item, from);
  const real = from.single || from.id.startsWith("pub-");
  return (
    <Page
      title={item.title || KIND_LABEL[item.kind]}
      leaving={leaving}
      onBack={nav.back}
      right={from.single
        ? own && nav.manage ? <button className={`${styles.iconBtn} ${styles.glass}`} onClick={() => nav.manage?.(from)} aria-label="Edit or take down"><IconMore size={18} /></button> : undefined
        : <button className={`${styles.iconBtn} ${styles.glass}`} onClick={() => nav.openCollection(from.id)} aria-label={`Open ${from.name}`}><IconMore size={18} /></button>}
    >
      <div className={x.thingMedia} style={{ ["--tone" as string]: from.tone }}>
        {plain ? <div className={x.thingCard}><BlockView block={asBlock(item)} shape="detail" /></div> : <ThingFace item={item} big />}
      </div>
      {item.geo && item.image && <div className={x.thingMap}><MapPreview geo={item.geo} /></div>}

      <div className={x.thingActions}>
        <button className={`${styles.iconBtn} ${x.thingRound}`} onClick={() => nav.send(item, from)} aria-label="Send to a chat"><IconShare size={18} /></button>
        {own ? (from.single && nav.manage
          ? <button className={`${x.saveBig} ${x.saveBigDone}`} onClick={() => nav.manage?.(from)}><IconGlobe size={17} /> Public · Edit</button>
          : <span className={x.thingOwn}>{from.single ? "Yours, on Explore" : "From your collection"}</span>) : saved ? (
          <button className={`${x.saveBig} ${x.saveBigDone}`} onClick={() => nav.change(item, from)}>
            <IconCheck size={17} /> Saved to <Emoji char={saved.colEmoji} /> {saved.colName}
          </button>
        ) : (
          <span className={x.saveSplit}>
            <button className={x.saveBig} onClick={() => nav.save(item, from)}>
              <IconPlus size={18} /> {into ? <>Save to <Emoji char={into.emoji} /> {into.name}</> : "Save"}
            </button>
            <button className={x.saveMore} onClick={() => nav.change(item, from)} aria-label="Save to another collection"><IconChevron size={16} /></button>
          </span>
        )}
      </div>

      <div className={x.thingText}>
        {item.title && item.kind !== "quote" && <b>{item.title}</b>}
        {words && <p>{words}</p>}
        {line && <p>{line}</p>}
        {startsFresh && <span className={x.thingMeta}><IconSparkles size={13} /> {startsFresh}</span>}
        {item.kind === "book" && item.source && <span className={x.thingMeta}><IconBook size={13} /> by {item.source}</span>}
        {item.kind === "link" && (
          <span className={x.thingMeta}>
            {item.geo ? <><IconLocation size={13} /> {item.geo.area ?? "A place"} · {item.source}</> : <><IconLink size={13} /> {item.source}</>}
          </span>
        )}
        {item.url && (
          <a className={x.thingLink} href={item.geo ? `https://www.openstreetmap.org/?mlat=${item.geo.lat}&mlon=${item.geo.lng}#map=17/${item.geo.lat}/${item.geo.lng}` : item.url} target="_blank" rel="noreferrer">
            {item.geo ? <><IconLocation size={15} /> Open map</> : item.kind === "book" ? <><IconBook size={15} /> Open book</> : <><IconLink size={15} /> Open {item.source ?? "link"}</>}
          </a>
        )}
        {/* Something from a Mind counts who really keeps it: no faces, no number until there's one. */}
        {real ? <span className={x.savedBy}>{saves ? `Saved by ${count(saves)} ${saves === 1 ? "person" : "people"}` : "No saves yet"}</span> : (
          <span className={x.savedBy}>
            <span className={x.faces}>{fans.map((f) => <Face key={f.id} id={f.id} size={22} />)}</span>
            Saved by {count(saves)} people
          </span>
        )}
        {(why || item.credit) && (
          <span className={x.thingWhy}>
            {why && <span><IconSparkles size={12} /> {why}</span>}
            {item.credit && <span>Photo by {item.credit}</span>}
          </span>
        )}
      </div>

      {from.single ? (
        <button className={x.fromCard} onClick={() => nav.openCreator(from.by)}>
          <Face id={from.by} size={44} />
          <span><small>{own ? "Made public by you" : "Made public by"}</small><b>{own ? "Your page" : creator(from.by).name}</b><small>See everything {own ? "you’ve" : "they’ve"} made public</small></span>
          <IconChevron size={16} />
        </button>
      ) : (
        <button className={x.fromCard} onClick={() => nav.openCollection(from.id)}>
          <Mosaic pc={from} size="small" />
          <span><small>From</small><b>{from.name}</b><small>by {creator(from.by).name} · {things(from.items.length)}</small></span>
          <IconChevron size={16} />
        </button>
      )}

      <h2 className={x.moreTitle}>More to explore</h2>
      <MoreWall key={item.id} item={item} from={from} nav={nav} holdThing={holdThing} />
    </Page>
  );
}

/** Find similar: things like one thing, on a page of their own, as far down as you like. */
export function SimilarPage({ item, from, nav, leaving, holdThing }: { item: PublicItem; from: PublicCollection; nav: ExploreNav; leaving: boolean; holdThing?: (t: WallThing) => Record<string, unknown> }) {
  const pic = hasPicture(item) ? pictureOf(item) : null;
  return (
    <Page title="Like this" leaving={leaving} onBack={nav.back}>
      <div className={x.similarHead} style={{ ["--tone" as string]: from.tone }}>
        <span className={x.similarThumb}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {pic ? <img src={pic} alt="" draggable={false} /> : <Emoji char={from.emoji} />}
        </span>
        <span><small>Like</small><b>{item.title || KIND_LABEL[item.kind]}</b></span>
      </div>
      <MoreWall key={item.id} item={item} from={from} nav={nav} holdThing={holdThing} />
    </Page>
  );
}

/** Someone who publishes: their face, how many follow them, Follow, and everything they've made public. */
export function CreatorPage({ who, nav, leaving, holdThing }: { who: string; nav: ExploreNav; leaving: boolean; holdThing?: (t: WallThing) => Record<string, unknown> }) {
  const c = creator(who);
  const list = collectionsBy(who);
  const singles: WallEntry[] = publishedThings(who).filter((s) => onWall(s.items[0])).map((s) => ({ kind: "thing", item: s.items[0], collection: s }));
  const me = who === nav.me;
  return (
    <Page title={c.name} leaving={leaving} onBack={nav.back} right={<button className={`${styles.iconBtn} ${styles.glass}`} onClick={() => nav.share(c.name)} aria-label="Share"><IconShare size={18} /></button>}>
      <div className={x.creatorHead}>
        <Face id={who} size={88} />
        <h1>{c.name}</h1>
        {c.username && <span className={x.creatorHandle}>@{c.username}</span>}
        <span className={x.creatorMeta}>{count(followersOf(who) + (nav.following(who) ? 1 : 0))} followers · {list.length} {list.length === 1 ? "collection" : "collections"}</span>
        {!me && (
          <button className={`${x.followBtn} ${nav.following(who) ? x.followOn : ""}`} onClick={() => nav.follow(who)}>
            {nav.following(who) ? <><IconCheck size={14} /> Following</> : "Follow"}
          </button>
        )}
      </div>
      {singles.length > 0 && <><p className={x.label}>Things</p><div className={x.creatorThings}><Wall entries={singles} nav={nav} holdThing={holdThing} /></div></>}
      {(list.length > 0 || !singles.length) && <p className={x.label}>Collections</p>}
      <div className={x.creatorGrid}>
        {list.map((pc) => (
          <button key={pc.id} className={x.creatorCol} onClick={() => nav.openCollection(pc.id)}>
            <Mosaic pc={pc} />
            <b>{pc.name}</b>
            <small>{things(pc.items.length)}{pc.saves ? ` · ${count(pc.saves)} saves` : ""}</small>
          </button>
        ))}
        {!list.length && !singles.length && <p className={styles.emptyInbox}>No published collections yet.</p>}
      </div>
    </Page>
  );
}

/**
 * The first visit: pick what you're into, and Explore starts there. It
 * learns from what you save after that; Skip leaves it to what you keep.
 */
export function InterestsSheet({ initial, onDone, onClose }: { initial: string[]; onDone: (topics: string[]) => void; onClose: () => void }) {
  const [picked, setPicked] = useState<string[]>(initial);
  const toggle = (t: Topic) => setPicked((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]));
  return (
    <Sheet title="What are you into?" onClose={onClose} action={{ label: "Show me", disabled: picked.length < 1, onClick: () => onDone(picked) }}>
      {(close) => (
        <>
          <p className={x.interestsLede}>Pick one or more. Explore starts there, and learns from what you save.</p>
          {TOPIC_GROUPS.map((g) => (
            <div key={g.title} className={x.interestGroup}>
              <p className={styles.sheetLabel}>{g.title}</p>
              <div className={x.interestChips}>
                {g.topics.map((t) => {
                  const on = picked.includes(t);
                  return (
                    <button key={t} className={`${x.interest} ${on ? x.interestOn : ""}`} onClick={() => toggle(t)} aria-pressed={on}>
                      {TOPIC_LABEL[t]} <span aria-hidden="true">{on ? <IconCheck size={13} /> : <IconPlus size={13} />}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <button className={x.skip} onClick={() => close(() => onDone([]))}>Skip</button>
        </>
      )}
    </Sheet>
  );
}

/** A public collection by id, for pages that hold only the id. */
export const pcOf = (id: string) => publicCollection(id);
