"use client";

import { useSyncExternalStore } from "react";

/**
 * A small value one person keeps in this browser (who they blocked, what they
 * asked to be reminded of): one localStorage key per person, the same copy in
 * every screen and tab, and nothing read on the server.
 */
export function kept<T>(prefix: string, empty: T) {
  const keyOf = (id: string) => `${prefix}.${id}`;
  const cache = new Map<string, { raw: string | null; value: T }>();
  const listeners = new Set<() => void>();
  let watching = false;

  const read = (id: string): T => {
    let raw: string | null = null;
    try { raw = localStorage.getItem(keyOf(id)); } catch { /* storage blocked */ }
    const hit = cache.get(id);
    if (hit && hit.raw === raw) return hit.value;
    let value = empty;
    try { if (raw) value = JSON.parse(raw) as T; } catch { /* damaged: start again */ }
    cache.set(id, { raw, value });
    return value;
  };
  const write = (id: string, value: T) => {
    try { localStorage.setItem(keyOf(id), JSON.stringify(value)); } catch { /* storage full */ }
    listeners.forEach((l) => l());
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    if (!watching) {
      watching = true;
      window.addEventListener("storage", (e) => { if (e.key === null || e.key.startsWith(`${prefix}.`)) listeners.forEach((x) => x()); });
    }
    return () => { listeners.delete(l); };
  };
  const use = (id: string) => useSyncExternalStore(subscribe, () => read(id), () => empty);
  return { read, write, use, update: (id: string, change: (v: T) => T) => write(id, change(read(id))) };
}
