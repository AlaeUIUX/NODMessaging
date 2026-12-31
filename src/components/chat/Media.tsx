"use client";

import { isMedia, useMediaUrl } from "@/lib/chat/media";
import type { Attachment, Message } from "@/lib/chat/types";
import FileTypeIcon from "./FileTypeIcon";
import { pressed } from "./ui";
import { IconDownload, IconPlayFilled, IconVideo } from "./Icons";
import { voiceClock } from "./Voice";
import styles from "./chat.module.css";
import s from "./messaging.module.css";

export function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** A photo, or a video's still with its play mark. */
export function Photo({ a, className, bare }: { a: Attachment; className?: string; bare?: boolean }) {
  if (a.kind !== "video") return <Still a={a} className={className} />;
  return (
    <>
      <Still a={a} className={className} />
      {!bare && <span className={s.videoPlay} aria-hidden="true"><IconPlayFilled size={22} /></span>}
      {!bare && !!a.durationMs && <span className={s.videoTime}><IconVideo size={12} />{voiceClock(a.durationMs)}</span>}
    </>
  );
}

function Still({ a, className }: { a: Attachment; className?: string }) {
  const media = useMediaUrl(a);
  const url = a.kind === "video" ? a.poster : media;
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={className} src={url} alt={a.name} draggable={false} />
  ) : (
    <span className={`${className ?? ""} ${styles.photoLoading}`} aria-label="Loading photo" />
  );
}

/**
 * Photos sit on their own, never inside a text bubble. One photo keeps its
 * shape; several become a stacked collection with a count (Instagram-style).
 */
export function MediaBlock({ message, onOpen }: { message: Message; onOpen?: (index: number | "all") => void }) {
  const photos = message.attachments.filter(isMedia);
  if (!photos.length) return null;
  const videos = photos.filter((a) => a.kind === "video").length;
  const things = videos === photos.length ? "videos" : videos ? "photos and videos" : "photos";

  if (photos.length === 1) {
    const a = photos[0];
    const ratio = a.width && a.height ? a.width / a.height : 4 / 3;
    return (
      <div
        className={styles.photoSingle}
        style={{ aspectRatio: String(Math.min(Math.max(ratio, 0.66), 1.6)) }}
        role={onOpen ? "button" : undefined}
        tabIndex={onOpen ? 0 : undefined}
        aria-label={a.kind === "video" ? "Play video" : "Open photo"}
        onClick={() => onOpen?.(0)}
        onKeyDown={(e) => { if (onOpen && pressed(e)) onOpen(0); }}
      >
        <Photo a={a} className={styles.photoImg} />
      </div>
    );
  }

  const layers = photos.slice(0, 3);
  return (
    <div
      className={styles.photoStack}
      role={onOpen ? "button" : undefined}
      tabIndex={onOpen ? 0 : undefined}
      aria-label={`Open ${photos.length} ${things}`}
      onClick={() => onOpen?.("all")}
      onKeyDown={(e) => { if (onOpen && pressed(e)) onOpen("all"); }}
    >
      {layers.slice(1).reverse().map((a, i) => (
        <span key={a.id} className={`${styles.stackCard} ${i === 0 && layers.length === 3 ? styles.stackBack2 : styles.stackBack1}`}>
          <Photo a={a} className={styles.photoImg} bare />
        </span>
      ))}
      <span className={`${styles.stackCard} ${styles.stackTop}`}>
        <Photo a={layers[0]} className={styles.photoImg} />
      </span>
      <span className={styles.stackCount}>{photos.length} {videos ? "items" : "photos"}</span>
    </div>
  );
}

/** One row per file: icon, name and size, and a download button, all on one axis. */
export function FileRow({ a }: { a: Attachment }) {
  const url = useMediaUrl(a);
  return (
    <div className={styles.fileRow}>
      <FileTypeIcon name={a.name} mime={a.mime} size={34} />
      <span className={styles.fileMeta}><b>{a.name}</b><small>{fileSize(a.size)}</small></span>
      {url ? (
        // A round icon button, like other messengers: the file's name gets the room.
        <a className={styles.fileDownload} href={url} download={a.name} onClick={(e) => e.stopPropagation()} aria-label={`Download ${a.name}`} title="Download">
          <IconDownload size={17} />
        </a>
      ) : (
        <span className={styles.fileDownload} aria-disabled="true" aria-label="Loading"><span className={styles.spinner} /></span>
      )}
    </div>
  );
}
