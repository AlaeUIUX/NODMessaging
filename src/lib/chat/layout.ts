"use client";

import { useEffect } from "react";
import { usePrefs } from "./account";
import { setWords } from "./words";

/**
 * How the app reads: which way it runs (Arabic reads from the right). Styles
 * follow by themselves (start and end instead of left and right); a finger has no start or end, so gestures ask flow().
 */
export const RTL = new Set(["ar"]);
export const isRtl = (language: string) => RTL.has(language);

let dir: 1 | -1 = 1;
/** 1 where the page reads left to right, -1 where it reads right to left. */
export const flow = () => dir;
/** How far a touch is from the edge the screen came from (where "back" starts). */
export function fromEdge(e: { clientX: number }, el: HTMLElement) {
  const r = el.getBoundingClientRect();
  return dir === 1 ? e.clientX - r.left : r.right - e.clientX;
}

/** Applies this person's language; gives back the direction for the screen. */
export function useLayout(me: string): "rtl" | "ltr" {
  const [prefs] = usePrefs(me);
  const rtl = isRtl(prefs.language);
  useEffect(() => {
    dir = rtl ? -1 : 1;
    setWords(rtl ? prefs.language : "en");
    return () => { dir = 1; setWords("en"); };
  }, [rtl, prefs.language]);
  return rtl ? "rtl" : "ltr";
}
