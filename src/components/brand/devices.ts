import type { CSSProperties } from "react";

/**
 * The phones the prototype can sit in on the landing page, newest first.
 * Sizes are the screen in points (what CSS sees), from Apple's specs:
 * pixels ÷ the scale (2× for the SE, 3× for the rest). The iPhone 18 Pro is
 * 2622 × 1206 px at 3×, so 402 × 874, with a smaller Dynamic Island.
 *
 * Frame parts, all in px around the screen:
 *   r     the screen's corner radius
 *   bx/by the black bezel at the sides / top and bottom (the SE has a forehead and chin)
 *   dr    the body's corner radius
 *   cut   "island" (Dynamic Island), "notch", or "home" (no cut-out, a home button)
 *   isl   the island's width
 */
export interface PhoneModel {
  id: string;
  name: string;
  year: number;
  w: number;
  h: number;
  r: number;
  bx: number;
  by: number;
  dr: number;
  cut: "island" | "notch" | "home";
  isl?: number;
}

const island = (id: string, name: string, year: number, w: number, h: number, isl = 124): PhoneModel => {
  const r = w >= 420 ? 56 : w >= 402 ? 52 : 50;
  return { id, name, year, w, h, r, bx: 12, by: 12, dr: r + 16, cut: "island", isl };
};

export const PHONES: PhoneModel[] = [
  island("iphone-18-pro-max", "iPhone 18 Pro Max", 2026, 440, 956, 100),
  island("iphone-18-pro", "iPhone 18 Pro", 2026, 402, 874, 100),
  island("iphone-17-pro-max", "iPhone 17 Pro Max", 2025, 440, 956),
  island("iphone-17-pro", "iPhone 17 Pro", 2025, 402, 874),
  island("iphone-air", "iPhone Air", 2025, 420, 912),
  island("iphone-17", "iPhone 17", 2025, 402, 874),
  island("iphone-16-pro-max", "iPhone 16 Pro Max", 2024, 440, 956),
  island("iphone-16-pro", "iPhone 16 Pro", 2024, 402, 874),
  island("iphone-15-plus", "iPhone 15 Plus", 2023, 430, 932),
  island("iphone-15", "iPhone 15", 2023, 393, 852),
  { id: "iphone-14", name: "iPhone 14", year: 2022, w: 390, h: 844, r: 46, bx: 12, by: 12, dr: 62, cut: "notch" },
  { id: "iphone-13-mini", name: "iPhone 13 mini", year: 2021, w: 375, h: 812, r: 42, bx: 12, by: 12, dr: 58, cut: "notch" },
  { id: "iphone-se", name: "iPhone SE", year: 2022, w: 375, h: 667, r: 0, bx: 20, by: 96, dr: 58, cut: "home" },
];

export const DEFAULT_PHONE = "iphone-18-pro";
export const phoneById = (id: string) => PHONES.find((p) => p.id === id) ?? PHONES.find((p) => p.id === DEFAULT_PHONE)!;

/** The frame's measurements as CSS variables, for the stage that holds the phone (and its guide lines). */
export function phoneVars(p: PhoneModel): CSSProperties {
  return {
    ["--scr-w" as string]: `${p.w}px`,
    ["--scr-h" as string]: `${p.h}px`,
    ["--scr-r" as string]: `${p.r}px`,
    ["--bez-x" as string]: `${p.bx}px`,
    ["--bez-y" as string]: `${p.by}px`,
    ["--dev-r" as string]: `${p.dr}px`,
    ["--isl-w" as string]: `${p.isl ?? 124}px`,
  };
}
