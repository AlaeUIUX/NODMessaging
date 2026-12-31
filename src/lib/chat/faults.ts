"use client";

import { useSyncExternalStore } from "react";

/**
 * Developer switches that break something on purpose, to see (and test) what a
 * person sees when it happens for real: one card in a chat, or a whole screen.
 */
export type Fault = "card" | "screen";
const on = new Set<Fault>();
const listeners = new Set<() => void>();
export function setFault(f: Fault, broken: boolean) {
  if (broken) on.add(f);
  else on.delete(f);
  listeners.forEach((l) => l());
}
export const useFault = (f: Fault) => useSyncExternalStore(
  (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
  () => on.has(f),
  () => false,
);
