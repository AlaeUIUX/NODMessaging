/** Every page of the design system docs, in reading order. */

export type DocGroup = "Brand" | "Foundations" | "Applications" | "Components";

export interface DocPage {
  slug: string;
  title: string;
  group: DocGroup;
  /** One sentence under the title. */
  lede: string;
  /** The // note above the title. */
  note: string;
  /** Not written yet: listed, not linked. */
  next?: boolean;
}

export const DOC_PAGES: DocPage[] = [
  {
    slug: "foundation",
    title: "Foundation",
    group: "Brand",
    note: "// brand · why nod exists",
    lede: "Why nod exists, who it's for, and the one idea that runs through everything we make.",
  },
  {
    slug: "voice",
    title: "Voice",
    group: "Brand",
    note: "// brand · how nod speaks",
    lede: "Strictly crisp: the fact, in as few words as stay clear. In English and Arabic, from launch.",
  },
  {
    slug: "logo",
    title: "Logo",
    group: "Brand",
    note: "// brand · mark and wordmark",
    lede: "A pill with three dots, and nod in Outfit Bold. One unit, u, draws all of it.",
  },
  {
    slug: "colour",
    title: "Colour",
    group: "Foundations",
    note: "// foundations · mono, light and grain",
    lede: "The brand is black, white and the greys between, lit and grained. In the app, one warm stone scale and one blue.",
  },
  {
    slug: "typography",
    title: "Typography",
    group: "Foundations",
    note: "// foundations · one ramp, three weights",
    lede: "Geist in the app, on the iOS text ramp. Outfit for headlines on the site, Geist Mono for notes.",
  },
  {
    slug: "shape",
    title: "Shape",
    group: "Foundations",
    note: "// foundations · radius",
    lede: "Six radii for everything inside the app, nested so corners stay concentric.",
  },
  {
    slug: "depth",
    title: "Depth and glass",
    group: "Foundations",
    note: "// foundations · elevation and materials",
    lede: "Four elevations, each a contact shadow plus an ambient one. Glass only where content scrolls beneath.",
  },
  {
    slug: "motion",
    title: "Motion",
    group: "Foundations",
    note: "// foundations · durations and curves",
    lede: "Three durations, two curves. Things settle; nothing bounces for show.",
  },
  {
    slug: "emails",
    title: "Emails",
    group: "Applications",
    note: "// applications · invite emails",
    lede: "What you get when a friend invites you to nod, and what they get back. The app's tokens, safe in every mail app.",
  },
];

export const LIVE_PAGES = DOC_PAGES.filter((p) => !p.next);
export const pageBySlug = (slug: string) => LIVE_PAGES.find((p) => p.slug === slug);

/** An id for a section heading, from its title. */
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
