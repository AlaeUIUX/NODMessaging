import type { PublicCollection, PublicItem, Topic } from "./explore";
import photos from "./explorePool.json";

/**
 * The rest of Explore's demo: 48 collections of photos, so the wall can go on
 * for a long time before anything comes back. The photos are CC0 (mostly
 * StockSnap, found through Openverse) and keep their photographer's name.
 * The real app gets all of this from what people publish.
 */

type Def = [id: string, name: string, emoji: string, tone: string, by: string, description: string, topics: Topic[], saves: number, hoursAgo: number];

const DEFS: Def[] = [
  ["pool-neon", "Neon after dark", "🌃", "#7A3E9D", "maya", "Signs, rain and colour that only shows up at night.", ["film", "photography"], 6200, 5],
  ["pool-onset", "Behind the camera", "🎥", "#3E4A5A", "jonas", "Crews, rigs and the bits of a set nobody sees.", ["film"], 2900, 30],
  ["pool-moody", "Moody portraits", "🌘", "#3B3540", "maya", "Faces half in shadow.", ["film", "photography"], 7400, 52],
  ["pool-golden", "Golden hour", "🌅", "#C77B30", "sofia", "The last twenty minutes of light.", ["photography", "travel"], 9100, 14],
  ["pool-street", "Street, unposed", "🚶", "#5A5A55", "tomas", "People going about their day.", ["photography"], 3300, 70],
  ["pool-bw", "Black and white", "⚫️", "#2B2B2B", "hana", "Nothing but light and shape.", ["photography", "art"], 5600, 110],
  ["pool-oldcam", "Old cameras", "📷", "#9C6B3E", "lucas", "Bodies, lenses and the odd light meter.", ["photography", "film"], 1800, 160],
  ["pool-cine", "Cinematic stills", "🎞️", "#2E6F73", "jonas", "Frames that look like they came out of a film.", ["film", "editing"], 4700, 8],
  ["pool-coast", "Coastal towns", "🏖️", "#3C7FA6", "sofia", "White walls, blue doors, salt in the air.", ["travel", "architecture"], 8300, 40],
  ["pool-trains", "Trains and stations", "🚆", "#4B5563", "tomas", "Platforms, carriages and the view out the window.", ["travel"], 2400, 90],
  ["pool-roads", "Open roads", "🛣️", "#A06A3B", "lucas", "Where the road goes on for a while.", ["travel", "nature"], 3900, 20],
  ["pool-old", "Old towns", "🏘️", "#A8643E", "ines", "Cobbles, shutters and narrow streets.", ["travel", "architecture"], 4500, 130],
  ["pool-wien", "Vienna, slowly", "🎻", "#9E3B3B", "lena", "The city between the sights.", ["vienna", "travel"], 2100, 26],
  ["pool-winter", "Winter cities", "❄️", "#6E8BA8", "lena", "Snow on rooftops and warm windows.", ["travel", "vienna"], 3600, 200],
  ["pool-type", "Type on walls", "🔤", "#C2412D", "elif", "Letters found in the street.", ["design"], 5200, 11],
  ["pool-desk", "Desk setups", "💻", "#6B7280", "theo", "Where the work happens.", ["design", "work"], 6900, 48],
  ["pool-palette", "Colour, found", "🟠", "#D9822B", "elif", "Walls and corners worth taking a palette from.", ["design", "art"], 4100, 95],
  ["pool-signs", "Shop signs", "🪧", "#8C5A3C", "ines", "Painted, neon, hand-lettered.", ["design", "travel"], 1500, 150],
  ["pool-living", "Calm living rooms", "🛋️", "#B49A7A", "freya", "Light, wood and room to breathe.", ["home"], 8800, 18],
  ["pool-kitchen", "Small kitchens", "🍳", "#8A9A7B", "freya", "Good kitchens that don't need much space.", ["home", "food"], 5100, 60],
  ["pool-bedroom", "Soft bedrooms", "🛏️", "#C9B79C", "mira", "Linen, lamps and nothing on the floor.", ["home"], 4300, 120],
  ["pool-nook", "Reading corners", "📖", "#7C5C45", "mira", "A chair, a lamp and a book.", ["home", "reading"], 3700, 35],
  ["pool-plants", "Plants everywhere", "🪴", "#4E7A4B", "noah", "Shelves and sills full of green.", ["plants", "home"], 7200, 22],
  ["pool-greenhouse", "Glasshouses", "🌿", "#5E8C61", "noah", "Warm air and a lot of leaves.", ["plants", "nature"], 2600, 170],
  ["pool-pour", "Slow coffee", "☕", "#6F4E37", "aiko", "Pour-overs, crema and the morning cup.", ["coffee"], 6100, 9],
  ["pool-cafes", "Cafés to sit in", "🥐", "#A47551", "aiko", "Places you'd stay for a second cup.", ["coffee", "food"], 4900, 75],
  ["pool-noodles", "Noodles", "🍜", "#C0522B", "nadia", "Ramen, udon, pho and everything in a bowl.", ["food"], 5800, 28],
  ["pool-bakery", "Bakery mornings", "🥖", "#C89B5E", "nadia", "Crust, flour and the first batch.", ["food"], 4400, 100],
  ["pool-table", "Dinner tables", "🍽️", "#8B5E3C", "yara", "Long tables, candles and too many plates.", ["food", "home"], 3200, 44],
  ["pool-fruit", "Market colours", "🍋", "#B8862E", "yara", "Stalls piled high.", ["food", "travel"], 2700, 140],
  ["pool-alps", "Peaks", "🏔️", "#4F6D8A", "lena", "High places and thin air.", ["hiking", "nature"], 9600, 16],
  ["pool-trail", "On the trail", "🥾", "#6B7B4F", "noah", "Paths worth the climb.", ["hiking", "nature"], 3500, 58],
  ["pool-lakes", "Lakes", "🏞️", "#3F7C85", "freya", "Still water and mountains in it.", ["nature", "hiking"], 6400, 85],
  ["pool-cabins", "Cabins", "🛖", "#7A5A3E", "lucas", "Small places far from everything.", ["hiking", "home"], 5300, 190],
  ["pool-library", "Libraries", "🏛️", "#7D5A44", "hana", "Quiet rooms and tall shelves.", ["reading", "architecture"], 4800, 66],
  ["pool-books", "Book stacks", "📚", "#A0522D", "mira", "Piles, shelves and the next one to read.", ["reading"], 3100, 24],
  ["pool-studio", "Workspaces", "🖥️", "#5B6470", "theo", "Studios and offices that make you want to start.", ["work", "design"], 3800, 38],
  ["pool-meet", "Planning walls", "🗒️", "#4B6CB7", "kofi", "Notes, boards and a lot of arrows.", ["work", "startups"], 1700, 115],
  ["pool-notes", "Handwritten", "✍️", "#5C4B3B", "kofi", "Notebooks, lists and words on paper.", ["language", "reading"], 2200, 80],
  ["pool-concrete", "Concrete and light", "🏢", "#7D7D78", "ines", "Buildings that play with shadow.", ["architecture", "design"], 6600, 12],
  ["pool-stairs", "Staircases", "🌀", "#9A8F84", "elif", "Spirals, steps and railings.", ["architecture", "design"], 5900, 105],
  ["pool-facades", "Façades", "🏛️", "#B5835A", "tomas", "Windows in rows.", ["architecture", "travel"], 2800, 180],
  ["pool-knit", "Knitwear", "🧶", "#B07D62", "yara", "Wool, texture and big sweaters.", ["fashion"], 4600, 32],
  ["pool-style", "Street style", "🧥", "#3D3D46", "kofi", "What people actually wear.", ["fashion", "photography"], 5400, 62],
  ["pool-ceramic", "Ceramics", "🏺", "#B9764F", "hana", "Clay, glaze and hands at the wheel.", ["art", "home"], 6800, 19],
  ["pool-paint", "Paint and studio", "🖌️", "#6D5A8C", "elif", "Brushes, palettes and half-finished canvases.", ["art"], 3400, 125],
  ["pool-fog", "Fog", "🌫️", "#8A9499", "sofia", "Forests that disappear into white.", ["nature", "photography"], 7700, 45],
  ["pool-ocean", "Water", "🌊", "#2F6E8E", "freya", "Waves, foam and deep blue.", ["nature", "travel"], 8100, 7],
];

type Photo = { u: string; s: number; t: string; c: string; p: string };
const PHOTOS = photos as Record<string, Photo[]>;

/** A title from a photo's own: kept short, and something better than a file name. */
function titleOf(t: string, fallback: string) {
  let clean = t
    .replace(/[[\]()_]+/g, " ")
    .replace(/\boriginal\b.*$/i, "")
    .replace(/^free\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
  // An archive caption ("Am hof, vienna, austria, open…"): its first part.
  if (clean.length > 28 && /[,:.]/.test(clean)) clean = clean.split(/[,:.]/)[0].trim();
  clean = clean.replace(/[.,:;\s-]+$/, "");
  if (!clean || /^(img|dsc|photo|image)\s?\d*$/i.test(clean) || clean.length < 3) return fallback;
  clean = clean.charAt(0).toUpperCase() + clean.slice(1);
  return clean.length > 40 ? `${clean.slice(0, 38).trim()}…` : clean;
}

const HOUR = 3_600_000;

export function poolCollections(now: number): PublicCollection[] {
  return DEFS.flatMap(([id, name, emoji, tone, by, description, topics, saves, hoursAgo]) => {
    const list = PHOTOS[id] ?? [];
    if (!list.length) return [];
    const items: PublicItem[] = list.map((p, i) => ({
      id: `${id}:${i + 1}`,
      kind: "image",
      title: titleOf(p.t, name),
      image: p.u,
      source: "Explore",
      shape: p.s,
      credit: p.c || undefined,
      tags: [],
    }));
    return [{
      id, name, emoji, tone, by, description, topics, saves,
      cover: items[0].image ?? "",
      updatedAt: now - hoursAgo * HOUR,
      view: "grid" as const,
      items,
    }];
  });
}
