"use client";

import { Emoji } from "@/lib/chat/emoji";
import { hostOf } from "@/lib/chat/links";
import { stripFormatting } from "@/lib/chat/markdown";
import { daysUntil, isPast, lastSevenDays, todayKey, type Block } from "@/lib/chat/mind";
import { DEFAULT_CURRENCY, formatMoney } from "@/lib/chat/money";
import FileTypeIcon from "./FileTypeIcon";
import { IconBell, IconCheck, IconPlay } from "./Icons";
import { fileSize, Photo } from "./Media";
import { KIND_EMOJI } from "./Mind";
import { KIND_LABEL, relDay, toneFor, whenOf } from "./MindBlocks";
import sh from "./share.module.css";

/**
 * A Mind item as one line of a list: the same 44pt square for every kind, a
 * title on one line and one line of what matters about it. The square shows
 * the thing itself where it has a look (a photo, a cover, the colours, a
 * calendar day, how far along) and a plain sign where it doesn't.
 */

const first = (s?: string) => (s ? stripFormatting(s).split("\n").map((l) => l.trim()).find(Boolean) ?? "" : "");

/** The words a list shows for an item: never empty. */
export function itemTitle(b: Block) {
  if (b.kind === "note") return b.title || first(b.body) || "Note";
  if (b.kind === "quote") return b.title ? `“${b.title}”` : "Quote";
  if (b.kind === "image") return b.title || "Photo";
  return b.title || KIND_LABEL[b.kind];
}

const shelfOf = (b: Block) => (b.shelf === "reading" ? "Reading" : b.shelf === "read" ? "Finished" : "Want to read");
const extOf = (name: string) => (/\.([a-z0-9]{1,5})$/i.exec(name)?.[1] ?? "").toUpperCase();

/** What matters about an item, in one line. */
export function itemLine(b: Block, now: number) {
  switch (b.kind) {
    case "note": return (b.title && first(b.body)) || "Note";
    case "todo": {
      const steps = b.checklist ?? [];
      if (steps.length) return `${steps.filter((s) => s.done).length} of ${steps.length} done`;
      return b.done ? "Done" : "To-do";
    }
    case "reminder": {
      if (b.done) return "Done";
      const w = whenOf(b.at ?? now, now);
      return w.rel ? `${w.label} · ${w.rel}` : w.label;
    }
    case "link": return b.source || (b.url ? hostOf(b.url) : "") || "Link";
    case "video": return [b.duration, b.source].filter(Boolean).join(" · ") || "Video";
    case "book": return [b.source, shelfOf(b)].filter(Boolean).join(" · ");
    case "quote": return b.body || "Quote";
    case "flashcard": return b.due ? "Flashcard · due today" : "Flashcard";
    case "image": return b.attachment ? "Photo" : b.source || "Image";
    case "file": {
      const ext = extOf(b.attachment?.name ?? b.title);
      return [ext, b.size ? fileSize(b.size) : ""].filter(Boolean).join(" · ") || "File";
    }
    case "palette": {
      const n = b.colors?.length ?? 0;
      return `${n} ${n === 1 ? "colour" : "colours"}`;
    }
    case "progress": {
      const total = Math.max(1, b.total ?? 1);
      const value = Math.min(total, Math.max(0, b.value ?? 0));
      return `${value} of ${total}${b.unit?.trim() ? ` ${b.unit.trim()}` : ""}${value >= total ? " · reached" : ""}`;
    }
    case "habit": {
      const n = b.days?.length ?? 0;
      return `${b.days?.includes(todayKey()) ? "Done today · " : ""}${n} ${n === 1 ? "day" : "days"} in total`;
    }
    case "amount": {
      const money = formatMoney(b.amount ?? 0, b.currency);
      const state = b.paid ? "Paid" : !b.at ? "Unpaid" : isPast(b.at) ? `Overdue · ${relDay(b.at)}` : `Due ${relDay(b.at)}`;
      return `${money} · ${state}`;
    }
    case "date": {
      const at = b.at ?? now;
      const n = daysUntil(at);
      const day = new Date(at).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
      return `${day} · ${n === 0 ? "today" : n > 0 ? `in ${n} day${n === 1 ? "" : "s"}` : `${-n} day${n === -1 ? "" : "s"} ago`}`;
    }
    default: return KIND_LABEL[b.kind];
  }
}

/** How far along, as a ring: a checklist's steps, a goal's progress. */
function Ring({ value, total, label }: { value: number; total: number; label: string }) {
  const r = 14;
  const c = 2 * Math.PI * r;
  const f = Math.max(0, Math.min(1, value / Math.max(1, total)));
  return (
    <span className={`${sh.thumb} ${sh.thRing} ${f >= 1 ? sh.thFull : ""}`}>
      <svg viewBox="0 0 34 34" aria-hidden="true">
        <circle cx="17" cy="17" r={r} />
        <circle cx="17" cy="17" r={r} strokeDasharray={`${c * f} ${c}`} transform="rotate(-90 17 17)" />
      </svg>
      <b>{f >= 1 ? <IconCheck size={12} /> : label}</b>
    </span>
  );
}

function symbolOf(currency = DEFAULT_CURRENCY) {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency, currencyDisplay: "narrowSymbol" })
      .formatToParts(0).find((p) => p.type === "currency")?.value ?? currency;
  } catch { return currency; }
}

/** The 44pt square at the start of an item's row. */
export function ItemThumb({ block: b, now }: { block: Block; now: number }) {
  switch (b.kind) {
    case "image": return (
      <span className={`${sh.thumb} ${sh.thPic}`} style={{ ["--c" as string]: toneFor(b.title || b.id) }}>
        {b.attachment ? <Photo a={b.attachment} /> : b.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={b.image} alt="" loading="lazy" draggable={false} />
        )}
      </span>
    );
    case "video": return (
      <span className={`${sh.thumb} ${sh.thPic}`} style={{ ["--c" as string]: toneFor(b.title) }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {b.image && <img src={b.image} alt="" loading="lazy" draggable={false} />}
        <i className={sh.thPlay}><IconPlay size={9} /></i>
      </span>
    );
    case "link": {
      const host = b.source || (b.url ? hostOf(b.url) : "") || b.title;
      return (
        <span className={`${sh.thumb} ${sh.thPic} ${sh.thSite}`} style={{ ["--c" as string]: toneFor(host) }}>
          {b.image
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={b.image} alt="" loading="lazy" draggable={false} />
            : <b>{(host || "?").replace(/^www\./, "")[0].toUpperCase()}</b>}
        </span>
      );
    }
    case "book": return (
      <span className={`${sh.thumb} ${sh.thBookSlot}`}>
        <span className={sh.thBook} style={{ ["--c" as string]: toneFor(b.title) }}>
          <b>{(b.title || "?")[0].toUpperCase()}</b>
          {b.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={b.image} alt="" loading="lazy" draggable={false} onError={(e) => { e.currentTarget.hidden = true; }} />
          )}
        </span>
      </span>
    );
    case "palette": return (
      <span className={`${sh.thumb} ${sh.thPalette}`}>
        {(b.colors?.length ? b.colors : ["#D7D3D0"]).slice(0, 6).map((c, i) => <i key={`${i}${c}`} style={{ background: c }} />)}
      </span>
    );
    case "note": return (
      <span className={`${sh.thumb} ${sh.thPaper} ${sh.thNote}`} aria-hidden="true"><i /><i /><i /></span>
    );
    case "date": {
      const d = new Date(b.at ?? now);
      return (
        <span className={`${sh.thumb} ${sh.thPaper} ${sh.thCal}`}>
          <em>{d.toLocaleDateString(undefined, { month: "short" })}</em>
          <b>{d.getDate()}</b>
        </span>
      );
    }
    case "todo": {
      const steps = b.checklist ?? [];
      if (steps.length) return <Ring value={steps.filter((s) => s.done).length} total={steps.length} label={`${steps.filter((s) => s.done).length}/${steps.length}`} />;
      return (
        <span className={`${sh.thumb} ${sh.thGlyph}`}>
          <i className={`${sh.thBox} ${b.done ? sh.thBoxOn : ""}`}>{b.done && <IconCheck size={11} />}</i>
        </span>
      );
    }
    case "progress": {
      const total = Math.max(1, b.total ?? 1);
      const value = Math.min(total, Math.max(0, b.value ?? 0));
      return <Ring value={value} total={total} label={`${Math.round((value / total) * 100)}`} />;
    }
    case "reminder": {
      const state = b.done ? "done" : whenOf(b.at ?? now, now).state;
      return (
        <span className={`${sh.thumb} ${sh.thGlyph}`} data-state={state}>
          {b.done ? <IconCheck size={18} /> : <IconBell size={19} />}
        </span>
      );
    }
    case "amount": {
      const state = b.paid ? "ok" : b.at && isPast(b.at) ? "late" : "open";
      const sym = symbolOf(b.currency);
      return (
        <span className={`${sh.thumb} ${sh.thGlyph} ${sh.thMoney}`} data-state={state}>
          <b data-long={sym.length > 2 || undefined}>{sym}</b>
        </span>
      );
    }
    case "habit": {
      const done = new Set(b.days ?? []);
      return (
        <span className={`${sh.thumb} ${sh.thGlyph} ${sh.thWeek}`} aria-hidden="true">
          {lastSevenDays().map((d) => <i key={d} data-on={done.has(d) || undefined} />)}
        </span>
      );
    }
    case "quote": return <span className={`${sh.thumb} ${sh.thGlyph} ${sh.thQuote}`} aria-hidden="true">“</span>;
    case "flashcard": return (
      <span className={`${sh.thumb} ${sh.thGlyph} ${sh.thCards}`} aria-hidden="true"><i /><i>?</i></span>
    );
    case "file": return (
      <span className={`${sh.thumb} ${sh.thGlyph}`}>
        <FileTypeIcon name={b.attachment?.name ?? b.title} mime={b.attachment?.mime} size={26} />
      </span>
    );
    default: return <span className={`${sh.thumb} ${sh.thGlyph}`}><Emoji char={KIND_EMOJI[b.kind] ?? "📌"} /></span>;
  }
}
