"use client";

import { useEffect, useState } from "react";
import type { Attachment } from "./types";

/**
 * Attachment bytes live in IndexedDB, not in the message. Messages stay small
 * (so localStorage and the cross-tab channel never choke on a 20 MB video), and
 * another tab of the same browser can still open the file by id.
 */
const DB = "nod-media";
const STORE = "blobs";
export const MAX_ATTACHMENT_BYTES = 100 * 1024 * 1024;
/** A video from the phone may be bigger than other files. */
export const MAX_VIDEO_BYTES = 200 * 1024 * 1024;

/** One connection per tab, opened on first use. */
let connection: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB unavailable"));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => {
      // Another tab upgrading the schema asks us to let go.
      req.result.onversionchange = () => { req.result.close(); connection = null; };
      resolve(req.result);
    };
    req.onerror = () => reject(req.error);
  }).catch((e) => { connection = null; throw e; });
  return connection;
}

async function put(id: string, blob: Blob) {
  const db = await open();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function get(id: string): Promise<Blob | null> {
  try {
    const db = await open();
    return await new Promise((resolve) => {
      const req = db.transaction(STORE, "readonly").objectStore(STORE).get(id);
      req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

/** Photos and videos: what opens full screen. */
export const isMedia = (a: Attachment) => a.kind === "image" || a.kind === "video";

/** A video's shape, length and a still from its start. Null when this browser can't play it: then it's just a file. */
function readVideo(file: File): Promise<{ width: number; height: number; durationMs?: number; poster?: string } | null> {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    const url = URL.createObjectURL(file);
    let answered = false;
    const done = (r: Awaited<ReturnType<typeof readVideo>>) => {
      if (answered) return;
      answered = true;
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(r);
    };
    const facts = () => ({ width: v.videoWidth, height: v.videoHeight, durationMs: Number.isFinite(v.duration) ? Math.round(v.duration * 1000) : undefined });
    const timer = setTimeout(() => done(v.videoWidth ? facts() : null), 6000);
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.onerror = () => done(null);
    v.onloadeddata = () => { v.currentTime = Math.min(.1, (v.duration || 1) / 2); };
    v.onseeked = () => {
      try {
        const k = Math.min(1, 480 / Math.max(v.videoWidth, v.videoHeight));
        const c = document.createElement("canvas");
        c.width = Math.round(v.videoWidth * k);
        c.height = Math.round(v.videoHeight * k);
        c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
        done({ ...facts(), poster: c.toDataURL("image/jpeg", .7) });
      } catch { done(facts()); }
    };
    v.src = url;
  });
}

/** Object URLs by attachment id, so each file is read from disk once per tab. */
const urls = new Map<string, string>();

function naturalSize(file: File): Promise<{ width: number; height: number } | null> {
  if (!file.type.startsWith("image/")) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => { resolve({ width: img.naturalWidth, height: img.naturalHeight }); URL.revokeObjectURL(url); };
    img.onerror = () => { resolve(null); URL.revokeObjectURL(url); };
    img.src = url;
  });
}

/**
 * Frees attachments nobody will show again (a deleted message, a chip taken
 * out of the tray): the tab's object URL and the stored bytes.
 */
export function releaseMedia(ids: string[]) {
  if (!ids.length) return;
  for (const id of ids) {
    const url = urls.get(id);
    if (url) URL.revokeObjectURL(url);
    urls.delete(id);
  }
  void open()
    .then((db) => {
      const tx = db.transaction(STORE, "readwrite");
      ids.forEach((id) => tx.objectStore(STORE).delete(id));
    })
    .catch(() => { /* nothing stored */ });
}

/** Drops every stored file, for "Reset demo data". */
export async function clearMedia() {
  urls.forEach((u) => URL.revokeObjectURL(u));
  urls.clear();
  try {
    const db = await open();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch { /* nothing stored */ }
}

/** Turns a picked/pasted/dropped file into an attachment, storing its bytes. */
export async function toAttachment(file: File, max = file.type.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_ATTACHMENT_BYTES): Promise<Attachment | null> {
  if (file.size > max) return null;
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  urls.set(id, URL.createObjectURL(file));
  const video = file.type.startsWith("video/") ? await readVideo(file) : null;
  const dims = video ?? await naturalSize(file);
  try {
    await put(id, file);
  } catch {
    // Private mode or quota: this tab can still show it from memory.
  }
  return {
    id,
    kind: video ? "video" : file.type.startsWith("image/") ? "image" : "file",
    name: file.name || (file.type.startsWith("image/") ? "photo.png" : "file"),
    size: file.size,
    mime: file.type || undefined,
    stored: "idb",
    ...(dims ?? {}),
  };
}

function initialUrl(a: Attachment) {
  return a.url ?? a.dataUrl ?? urls.get(a.id) ?? null;
}

/**
 * A displayable URL for an attachment: remote, inline, or loaded from IndexedDB.
 * What was loaded is remembered with the attachment it belongs to, so a viewer
 * that swipes to the next photo never hands back the previous one's.
 */
export function useMediaUrl(a: Attachment): string | null {
  const [loaded, setLoaded] = useState<{ id: string; url: string } | null>(null);
  useEffect(() => {
    if (initialUrl(a) || a.stored !== "idb") return;
    let live = true;
    void get(a.id).then((blob) => {
      if (!blob || !live) return;
      const u = URL.createObjectURL(blob);
      urls.set(a.id, u);
      setLoaded({ id: a.id, url: u });
    });
    return () => { live = false; };
  }, [a]);
  return initialUrl(a) ?? (loaded?.id === a.id ? loaded.url : null);
}
