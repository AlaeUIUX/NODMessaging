"use client";

import { useLayoutEffect, useSyncExternalStore, type RefObject } from "react";

/**
 * One theme preference for the whole site: the prototype's page and the design
 * docs both read and write "nod.theme" (light, dark or system). With nothing
 * saved, the page follows the device.
 *
 * The inline script runs while the HTML is parsed, before the first paint, so
 * a dark device never sees a light flash (see Next's "Preventing flash before
 * hydration" guide). It marks its parent element with the resolved theme.
 */

export type Pref = "light" | "dark" | "system";
export const THEME_STORE = "nod.theme";
export const PAGE_BG = { light: "#FAFAF9", dark: "#141210" } as const;
const PREF_EVENT = "nod:site-theme";

export function readPref(): Pref {
  try {
    const v = localStorage.getItem(THEME_STORE);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

export function resolve(pref: Pref): "light" | "dark" {
  if (pref !== "system") return pref;
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

const SCRIPT = `(function(){try{var e=document.currentScript.parentElement,p=localStorage.getItem("${THEME_STORE}");if(p!=="light"&&p!=="dark")p="system";var d=p==="dark"||(p==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);e.setAttribute("data-theme",d?"dark":"light");e.setAttribute("data-pref",p);document.documentElement.style.colorScheme=d?"dark":"light";document.body.style.background=d?"${PAGE_BG.dark}":"${PAGE_BG.light}"}catch(_){}})()`;

/** Put first inside the element that carries data-theme. */
export function ThemeScript() {
  return (
    <script
      // Runs on the server-rendered HTML only; on the client it's inert text, so React doesn't warn.
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: SCRIPT }}
    />
  );
}

/** Marks an element with the resolved theme, and the page behind it. */
export function applyTheme(el: HTMLElement | null, pref: Pref) {
  const t = resolve(pref);
  if (el) {
    el.setAttribute("data-theme", t);
    el.setAttribute("data-pref", pref);
  }
  document.documentElement.style.colorScheme = t;
  document.body.style.background = PAGE_BG[t];
}

const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener(PREF_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(PREF_EVENT, cb);
  };
};

/**
 * The saved preference, applied to `root` (and kept in step with the device
 * while it's "system"). The server renders "system"; the inline script has
 * already painted the right theme by the time this hydrates.
 */
export function useSiteTheme(root: RefObject<HTMLElement | null>): [Pref, (p: Pref) => void] {
  const pref = useSyncExternalStore(subscribe, readPref, () => "system" as Pref);

  useLayoutEffect(() => {
    applyTheme(root.current, pref);
    if (pref !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => applyTheme(root.current, "system");
    mq.addEventListener("change", follow);
    return () => mq.removeEventListener("change", follow);
  }, [pref, root]);

  const set = (p: Pref) => {
    try {
      localStorage.setItem(THEME_STORE, p);
    } catch {
      /* private mode: this page only */
    }
    window.dispatchEvent(new Event(PREF_EVENT));
  };
  return [pref, set];
}
