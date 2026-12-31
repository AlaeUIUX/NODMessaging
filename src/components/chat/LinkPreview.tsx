"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { hostOf } from "@/lib/chat/links";
import { unfurl, type LinkMeta } from "@/lib/chat/lookup";
import s from "./messaging.module.css";

/** What's been looked up in this tab, so a preview already seen is there on the first frame. */
const known = new Map<string, LinkMeta | null>();
const URL_RE = /https?:\/\/[^\s<>()[\]]+|\bwww\.[^\s<>()[\]]+/;

/** The first link written in a message (not one hidden behind words). */
export function firstLink(body: string) {
  const raw = body.replace(/`[^`]*`/g, "").match(URL_RE)?.[0]?.replace(/[.,;:!?'"’”*_~]+$/, "");
  return raw ? (raw.startsWith("http") ? raw : `https://${raw}`) : null;
}

/** The page behind a link, as the lower half of its bubble: picture edge to edge, then title and site. Nothing shows when the site doesn't say. */
export function LinkPreview({ url, alone }: { url: string; /** The message is only this link: the preview stands for it. */ alone?: boolean }) {
  const [meta, setMeta] = useState<LinkMeta | null>(() => known.get(url) ?? null);
  const ref = useRef<HTMLAnchorElement>(null);
  const anchor = useRef<HTMLSpanElement>(null);
  const stick = useRef(false);
  useLayoutEffect(() => {
    if (known.has(url)) return;
    let live = true;
    void unfurl(url).then((m) => {
      if (m) known.set(url, m);
      if (!live || !m) return;
      const t = anchor.current?.closest<HTMLElement>("[data-thread]");
      stick.current = !!t && t.scrollHeight - t.scrollTop - t.clientHeight < 60;
      setMeta(m);
    });
    return () => { live = false; };
  }, [url]);
  // Reading at the bottom stays at the bottom when a preview grows in.
  useLayoutEffect(() => {
    const t = ref.current?.closest<HTMLElement>("[data-thread]");
    if (stick.current && t) t.scrollTop = t.scrollHeight;
    stick.current = false;
  }, [meta]);
  if (!meta?.title) return <span ref={anchor} hidden />;
  return (
    <a ref={ref} className={s.link} data-preview={alone ? "alone" : "under"} href={url} target="_blank" rel="noopener noreferrer">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {meta.image && <img src={meta.image} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = "none"; }} />}
      <span dir="auto"><b>{meta.title}</b><small>{meta.kind === "video" ? "▶ " : ""}{meta.site || hostOf(url)}{meta.duration ? ` · ${meta.duration}` : ""}</small></span>
    </a>
  );
}
