/**
 * The app's colour tokens, as set in components/chat/chat.module.css (.theme).
 * The docs show these values; the app reads the CSS. Change both together.
 */

export interface Token {
  name: string;
  role: string;
  light: string;
  dark: string;
}

export const NEUTRALS: Token[] = [
  { name: "--bg", role: "The page and every screen", light: "#FAFAF9", dark: "#141210" },
  { name: "--bg-sunk", role: "Below the page: wells, the stage", light: "#F5F5F4", dark: "#110F0E" },
  { name: "--surface", role: "Cards, sheets, bubbles from others", light: "#FDFDFC", dark: "#1E1B18" },
  { name: "--fill", role: "Quiet fills: chips, fields, hovers", light: "#EFEDEA", dark: "#221F1C" },
  { name: "--fill-2", role: "A step up: pressed, selected", light: "#E7E5E4", dark: "#2C2825" },
  { name: "--line", role: "Hairlines between rows", light: "#E7E5E4", dark: "rgba(255,255,255,.08)" },
  { name: "--line-2", role: "Edges that must show", light: "#D7D3D0", dark: "rgba(255,255,255,.14)" },
  { name: "--ink", role: "Text and icons", light: "#1C1917", dark: "#F5F5F4" },
  { name: "--ink-2", role: "Secondary text", light: "#57534E", dark: "#C2BCB6" },
  { name: "--ink-3", role: "Faint text: times, hints", light: "#79716B", dark: "#A29B95" },
];

export const ACCENTS: Token[] = [
  { name: "--accent", role: "The one blue: links, the Send button", light: "#2F6BE0", dark: "#5B93FF" },
  { name: "--accent-ink", role: "Small blue text and links", light: "#1F55CF", dark: "#8DB3FF" },
  { name: "--accent-fill", role: "Blue shapes with white on them", light: "#2F6BE0", dark: "#2F6BE0" },
  { name: "--sent", role: "Your own messages", light: "#2F6BE0", dark: "#2F6BE0" },
  { name: "--accent-soft", role: "A blue tint behind a selection", light: "rgba(47,107,224,.10)", dark: "rgba(91,147,255,.16)" },
  { name: "--danger", role: "Delete, errors, nothing else", light: "#D92D20", dark: "#FF5A4E" },
];

export const ALL = [...NEUTRALS, ...ACCENTS];
export const tokenValue = (name: string, mode: "light" | "dark") => ALL.find((t) => t.name === name)?.[mode] ?? "#000000";

/** WCAG contrast between two opaque hex colours. */
export function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The app's text ramp (chat.module.css, --t-*): the iOS sizes, in Geist. */
export const RAMP = [
  { token: "large-title", size: 34, line: 41, weight: 400, use: "The top of a screen, before it scrolls" },
  { token: "title1", size: 28, line: 34, weight: 400, use: "Big numbers, sheet titles" },
  { token: "title2", size: 22, line: 28, weight: 400, use: "Section titles in a sheet" },
  { token: "title3", size: 20, line: 25, weight: 400, use: "Card titles" },
  { token: "headline", size: 17, line: 22, weight: 600, use: "Names in a list, the bar's title" },
  { token: "body", size: 17, line: 22, weight: 400, use: "Messages and reading" },
  { token: "callout", size: 16, line: 21, weight: 400, use: "Text inside cards" },
  { token: "subhead", size: 15, line: 20, weight: 400, use: "Second lines, previews" },
  { token: "footnote", size: 13, line: 18, weight: 400, use: "Times, notes under rows" },
  { token: "caption1", size: 12, line: 16, weight: 400, use: "Labels, badges" },
  { token: "caption2", size: 11, line: 13, weight: 400, use: "The tab bar" },
] as const;
