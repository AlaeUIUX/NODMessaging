"use client";

import { useState, type ReactNode } from "react";
import { GIFS, stickerById, STICKERS, type StickerDef } from "@/lib/chat/stickers";
import type { Attachment } from "@/lib/chat/types";
import { Segmented, Sheet, uid } from "./ui";
import styles from "./chat.module.css";
import s from "./messaging.module.css";

function Eye({ kind, x, ink }: { kind: StickerDef["eyes"]; x: number; ink: string }) {
  const line = { fill: "none", stroke: ink, strokeWidth: 5, strokeLinecap: "round" as const };
  if (kind === "happy") return <path d={`M${x - 8} 66q8-11 16 0`} {...line} />;
  if (kind === "shut") return <path d={`M${x - 8} 62q8 9 16 0`} {...line} />;
  if (kind === "heart") return <path d={`M${x} 73c-14-9-12-20-5-20 3 0 5 3 5 5 0-2 2-5 5-5 7 0 9 11-5 20z`} fill="#fff" />;
  if (kind === "wide") return <><circle cx={x} cy="63" r="10" fill="#fff" /><circle cx={x} cy="64" r="5" fill={ink} /></>;
  if (kind === "wink") return x < 80 ? <circle cx={x} cy="63" r="6" fill={ink} /> : <path d={`M${x - 8} 64h16`} {...line} />;
  if (kind === "tear") return <><path d={`M${x - 8} 62q8 9 16 0`} {...line} /><path d={`M${x} 72c5 7 5 11 0 11s-5-4 0-11z`} fill="#fff" opacity=".9" /></>;
  return <circle cx={x} cy="63" r="6" fill={ink} />;
}
const MOUTHS: Record<StickerDef["mouth"], (ink: string) => ReactNode> = {
  smile: (i) => <path d="M66 82q14 14 28 0" fill="none" stroke={i} strokeWidth="5" strokeLinecap="round" />,
  grin: (i) => <path d="M62 79h36c0 22-36 22-36 0z" fill={i} />,
  flat: (i) => <path d="M71 86h18" fill="none" stroke={i} strokeWidth="5" strokeLinecap="round" />,
  o: (i) => <ellipse cx="80" cy="88" rx="8" ry="10" fill={i} />,
  sad: (i) => <path d="M67 92q13-13 26 0" fill="none" stroke={i} strokeWidth="5" strokeLinecap="round" />,
  wave: (i) => <path d="M64 86q8-8 16 0t16 0" fill="none" stroke={i} strokeWidth="5" strokeLinecap="round" />,
  kiss: (i) => <path d="M78 79q9 3 1 7 9 3 0 8" fill="none" stroke={i} strokeWidth="5" strokeLinecap="round" />,
};
const heart = (x: number, y: number, k: number) => <path key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${k})`} d="M0 10C-14 0-11-11-5-11c3 0 5 3 5 5 0-2 2-5 5-5 6 0 9 11-5 21z" fill="#E8604C" />;
const EXTRAS: Record<NonNullable<StickerDef["extra"]>, (ink: string) => ReactNode> = {
  steam: (i) => <path d="M64 14q6-6 0-12M80 14q6-6 0-12M96 14q6-6 0-12" fill="none" stroke={i} strokeWidth="4" strokeLinecap="round" opacity=".5" />,
  zzz: (i) => <g fill="none" stroke={i} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round"><path d="M118 34h13l-13 15h13" /><path d="M136 14h9l-9 11h9" /></g>,
  hearts: () => <>{heart(128, 34, 1)}{heart(30, 44, .7)}</>,
  spark: () => <path d="M128 18l4 12 12 4-12 4-4 12-4-12-12-4 12-4z" fill="#F2B84B" />,
  sweat: () => <path d="M124 36c8 11 8 18 0 18s-8-7 0-18z" fill="#7CC4F0" />,
  hat: () => <><path d="M80-4l20 32H60z" fill="#4E79E6" /><circle cx="80" cy="-3" r="6" fill="#F2B84B" /></>,
  tick: () => <><circle cx="126" cy="36" r="14" fill="#fff" /><path d="M119 36l5 5 9-10" fill="none" stroke="#2E8B57" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></>,
};

/** One sticker, drawn at any size. */
export function Sticker({ id, size = 148 }: { id: string; size?: number }) {
  const d = stickerById(id);
  if (!d) return null;
  const fs = (d.says?.length ?? 0) > 10 ? 15 : 20;
  return (
    <svg className={s.sticker} width={size} height={size} viewBox="0 -10 160 160" role="img" aria-label={`Sticker: ${d.name}`}>
      <circle cx="80" cy="70" r="50" fill={d.face} stroke="#fff" strokeWidth="6" />
      <Eye kind={d.eyes} x={62} ink={d.ink} /><Eye kind={d.eyes} x={98} ink={d.ink} />
      {MOUTHS[d.mouth](d.ink)}
      {d.extra && EXTRAS[d.extra](d.ink)}
      {d.says && (
        <text x="80" y="138" textAnchor="middle" fontSize={fs} fontWeight="800" fill={d.ink} stroke="#fff" strokeWidth="6" paintOrder="stroke" strokeLinejoin="round" letterSpacing=".3">{d.says}</text>
      )}
    </svg>
  );
}

/** Stickers and GIFs, from the composer. One tap sends. */
export function StickerSheet({ onSticker, onGif, onClose }: { onSticker: (id: string, name: string) => void; onGif: (a: Attachment) => void; onClose: () => void }) {
  const [tab, setTab] = useState<"stickers" | "gifs">("stickers");
  const [q, setQ] = useState("");
  const gifs = GIFS.filter((g) => `${g.name} ${g.tags}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Sheet title={tab === "gifs" ? "GIFs" : "Stickers"} onClose={onClose}>
      {(close) => (
        <>
          <Segmented value={tab} options={[{ id: "stickers", label: "Stickers" }, { id: "gifs", label: "GIFs" }]} onChange={setTab} />
          {tab === "stickers" ? (
            <div className={s.stickerGrid}>
              {STICKERS.map((x) => <button key={x.id} onClick={() => close(() => onSticker(x.id, x.name))} aria-label={`Send ${x.name}`}><Sticker id={x.id} size={92} /></button>)}
            </div>
          ) : (
            <>
              <input className={styles.plainInput} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search GIFs" aria-label="Search GIFs" />
              <div className={s.gifGrid}>
                {gifs.map((g) => (
                  <button key={g.id} aria-label={`Send ${g.name}`} onClick={() => close(() => onGif({ id: `gif-${uid()}`, kind: "image", name: `${g.name}.gif`, size: 0, url: g.url, mime: "image/gif", width: g.size, height: g.size }))}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={g.url} alt={g.name} />
                  </button>
                ))}
              </div>
              {!gifs.length && <p className={styles.sheetNote}>Nothing for “{q.trim()}”.</p>}
              <p className={styles.demoNote}>Demo set. Searching all GIFs needs a service like Giphy or Tenor.</p>
            </>
          )}
        </>
      )}
    </Sheet>
  );
}
