import { TONES } from "@/lib/chat/avatar";
import type { AvatarTone } from "@/lib/chat/types";
import { RAMP, tokenValue } from "@/components/design/demos/tokens";

/**
 * The design system, flattened for email. Email clients take no CSS
 * variables, so every colour, size and radius here is read from the same
 * tokens the app and the docs use (components/design/demos/tokens.ts, which
 * mirrors chat.module.css) and written out as plain values.
 */

type Mode = "light" | "dark";

/** An rgba() token laid over an opaque colour, as a hex: some clients drop alpha. */
function solid(value: string, over: string) {
  const m = value.match(/rgba?\(([^)]+)\)/);
  if (!m) return value;
  const [r, g, b, a = 1] = m[1].split(",").map((x) => parseFloat(x));
  const base = parseInt(over.slice(1), 16);
  const mix = (c: number, shift: number) => Math.round(c * a + ((base >> shift) & 255) * (1 - a));
  return `#${[mix(r, 16), mix(g, 8), mix(b, 0)].map((n) => n.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

function palette(mode: Mode) {
  const t = (name: string) => tokenValue(name, mode);
  const card = t("--surface");
  return {
    /** Around the card: below the page, like the stage. */
    page: t("--bg-sunk"),
    card,
    line: solid(t("--line"), card),
    ink: t("--ink"),
    ink2: t("--ink-2"),
    ink3: t("--ink-3"),
    /** A bubble from someone else, on the card: one fill step up (two in the dark, where the first barely shows). */
    bubble: t(mode === "light" ? "--fill" : "--fill-2"),
    /** The primary button is the app's: ink, with the page colour on it. */
    button: t("--ink"),
    buttonInk: t("--bg"),
    link: t("--accent-ink"),
  };
}

export const LIGHT = palette("light");
export const DARK = palette("dark");
export type Palette = typeof LIGHT;

/** The avatar tones, and what goes on them (white, as in the app). */
export const tone = (t: AvatarTone) => TONES[t];

/** chat.module.css --r-*: one radius scale. */
export const RADIUS = { xs: 8, sm: 12, md: 16, lg: 20, xl: 28, pill: 9999 } as const;

/** The iOS ramp the app sets in Geist, by token: [size, line height, weight]. */
const ramp = (token: (typeof RAMP)[number]["token"]) => {
  const r = RAMP.find((x) => x.token === token)!;
  return { size: r.size, line: r.line, weight: r.weight };
};
export const TYPE = {
  title1: { ...ramp("title1"), weight: 600 },
  headline: ramp("headline"),
  body: ramp("body"),
  callout: ramp("callout"),
  subhead: ramp("subhead"),
  footnote: ramp("footnote"),
  caption1: ramp("caption1"),
};

/** Geist, the app's face (loaded by invite.ts where the mail app allows); elsewhere the system's own UI face. */
export const FONT = "Geist, -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
