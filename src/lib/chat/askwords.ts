import { whenIn as sentenceWhen } from "./suggest";

/**
 * The language side of Ask (lib/chat/ask.ts): words without their accents and
 * endings, words that mean nearly the same, names however they're spelled
 * ("Rima" is Reema), and the days a question or a message talks about.
 */

export const DAY = 86_400_000;
export const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
export const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

export const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[’‘`]/g, "'").replace(/ß/g, "ss");
export const words = (s: string): string[] => plain(s).replace(/'s\b/g, "").match(/[\p{L}\p{N}]+/gu) ?? [];

/** A word without its ending, so "recipes" finds "recipe" and "drawings" finds "drawing". */
export function stem(w: string) {
  if (w.length > 4 && w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (w.length > 5 && /(ches|shes|sses|xes)$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
  return w;
}

/** Words that mean nearly the same thing: asking for one finds the others, a little less surely. */
const SAME = [
  "birthday bday birth born anniversary", "shoe sneaker trainer boot heel sandal loafer footwear", "restaurant cafe bistro bakery bar diner food eat dinner lunch brunch trattoria ramen",
  "dinner supper meal", "coffee cafe espresso", "lunch meal", "doctor dentist clinic physician appointment checkup", "meeting call sync standup catchup crit review workshop session", "exam test quiz", "flight plane airport boarding",
  "train rail railway bahn", "hotel hostel airbnb accommodation", "flat apartment house home lease", "trip travel journey holiday vacation weekend getaway offsite", "pink rose fuchsia magenta blush",
  "red crimson scarlet", "blue navy teal azure", "green sage olive mint emerald", "grey gray silver charcoal", "brown tan beige oak wood", "sofa couch settee", "lamp light", "shirt tee tshirt top blouse", "trousers pants jeans",
  "bag handbag backpack tote purse", "laptop computer macbook", "phone mobile iphone", "money budget cash", "price cost fee rate", "invoice bill receipt", "password passcode pin login code credentials", "wifi internet network",
  "address location where place", "recipe cooking cook dish", "film movie cinema", "song music track playlist album", "gift present", "party celebration", "wedding marriage", "kid child children son daughter baby", "job work office",
  "boss manager lead", "client customer", "deck slide presentation keynote", "design mockup figma layout", "colour color palette shade", "font typeface type typography", "picture photo image moodboard", "launch release ship shipping",
  "bug issue problem error", "deadline due", "contract lease agreement", "car van taxi uber lyft", "workout gym exercise run running fitness", "medicine pill tablet prescription", "plant monstera flower", "teacher tutor lesson class course",
  "grammar case dative accusative", "vocabulary vocab", "language german english french spanish", "partner tandem exchange", "deposit payment", "ticket booking reservation", "book read", "buy purchase shopping shop", "quick fast", "idea inspiration",
  "approve approved approval signoff sign confirm confirmed greenlight", "late delayed", "wall paint", "table desk", "chair stool armchair seat", "cake torte dessert strudel pastry sweet", "decision decide agree agreed vote", "update status progress", "headcount guests attendees people",
].map((l) => l.split(" "));
const NEAR = new Map<string, Set<string>>();
for (const group of SAME) for (const w of group) {
  const k = stem(w);
  const set = NEAR.get(k) ?? new Set<string>();
  group.forEach((o) => { if (stem(o) !== k) set.add(stem(o)); });
  NEAR.set(k, set);
}

/** How many letters apart two words are, up to `max`. Swapped neighbours count once. */
export function apart(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let two: number[] = [];
  let one = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(one[j] + 1, row[j - 1] + 1, one[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], two[j - 2] + 1);
    }
    two = one;
    one = row;
  }
  return one[b.length];
}
const slack = (w: string) => (w.length >= 8 ? 2 : w.length >= 5 ? 1 : 0);
export const typo = (a: string, b: string) => { const max = Math.min(slack(a), slack(b)); return max > 0 && a[0] === b[0] && apart(a, b, max) <= max; };

/** How well a word in an item answers a word in the question: 1 the same, 0 not at all. */
export function likeness(asked: string, has: string): number {
  if (asked === has) return 1;
  const short = Math.min(asked.length, has.length);
  if (short >= 4 && (has.startsWith(asked) || asked.startsWith(has))) return .9;
  if (NEAR.get(asked)?.has(has)) return .7;
  // German puts words together: "Rechnung" is in "Stromrechnung".
  if (short >= 5 && (has.endsWith(asked) || asked.endsWith(has))) return .65;
  return 0;
}

/** The way a name sounds: Reema and Rima, Jamshad and Jamshed, Sofia and Sophia. */
const sound = (n: string) => n.replace(/ph/g, "f").replace(/ck|q/g, "k").replace(/ee|ea|ie|ii|y/g, "i").replace(/oo|ou/g, "u").replace(/(.)\1+/g, "$1").replace(/ah$/, "a");
export function sameName(said: string, name: string): number {
  if (said === name) return 1;
  // "Reemas birthday", typed without the apostrophe.
  if (said.length > 3 && said.endsWith("s") && !name.endsWith("s") && sameName(said.slice(0, -1), name)) return .85;
  if (said.length < 3 || name.length < 3) return 0;
  const [a, b] = [sound(said), sound(name)];
  if (a === b) return .9;
  if (a.length >= 5 && b.length >= 5 && a[0] === b[0] && apart(a, b, 1) <= 1) return .8;
  return 0;
}

/* ---------------------------------------------------------------------------
   Days
--------------------------------------------------------------------------- */

export interface When { from: number; to: number; label: string }
export const midnight = (t: number, shift = 0) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + shift); return d.getTime(); };
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** The stretch of time a question names ("yesterday", "next week", "in October"), and the question without it. `ahead`: about what's coming, not what was. */
export function whenAsked(text: string, now: number, ahead: boolean): { when?: When; rest: string } {
  const monday = midnight(now, -((new Date(now).getDay() + 6) % 7));
  const d = new Date(now);
  const month = (y: number, m: number): [number, number] => [new Date(y, m, 1).getTime(), new Date(y, m + 1, 1).getTime()];
  const cut = (m: RegExpMatchArray, from: number, to: number, label: string) => ({ when: { from, to, label }, rest: text.replace(m[0], " ") });
  let m: RegExpMatchArray | null;
  if ((m = text.match(/\b(today|this morning|this afternoon|this evening|tonight)\b/))) return cut(m, midnight(now), midnight(now, 1), "today");
  if ((m = text.match(/\byesterday\b/))) return cut(m, midnight(now, -1), midnight(now), "yesterday");
  if ((m = text.match(/\b(tomorrow|tmrw)\b/))) return cut(m, midnight(now, 1), midnight(now, 2), "tomorrow");
  if ((m = text.match(/\blast weekend\b/))) return cut(m, midnight(monday, -2), monday, "last weekend");
  if ((m = text.match(/\b(this|the|next) weekend\b/))) return cut(m, midnight(monday, 5), midnight(monday, 7), "this weekend");
  if ((m = text.match(/\b(next|coming) week\b/))) return cut(m, midnight(monday, 7), midnight(monday, 14), "next week");
  if ((m = text.match(/\b(last|past|a) week( ago)?\b/))) return cut(m, midnight(monday, -7), monday, "last week");
  if ((m = text.match(/\bthis week\b/))) return cut(m, monday, midnight(monday, 7), "this week");
  if ((m = text.match(/\bnext month\b/))) return cut(m, ...month(d.getFullYear(), d.getMonth() + 1), "next month");
  if ((m = text.match(/\b(last|a) month( ago)?\b/))) return cut(m, ...month(d.getFullYear(), d.getMonth() - 1), "last month");
  if ((m = text.match(/\bthis month\b/))) return cut(m, ...month(d.getFullYear(), d.getMonth()), "this month");
  if ((m = text.match(/\blast year\b/))) return cut(m, new Date(d.getFullYear() - 1, 0, 1).getTime(), new Date(d.getFullYear(), 0, 1).getTime(), "last year");
  if ((m = text.match(/\bthis year\b/))) return cut(m, new Date(d.getFullYear(), 0, 1).getTime(), new Date(d.getFullYear() + 1, 0, 1).getTime(), "this year");
  if ((m = text.match(/\b(?:last|past) (\d{1,3}|few|couple of) (day|week|month)s?\b/))) {
    const n = Number(m[1]) || 3;
    return cut(m, midnight(now, -n * (m[2] === "day" ? 1 : m[2] === "week" ? 7 : 30)), midnight(now, 1), `in the last ${m[1]} ${m[2]}s`);
  }
  if ((m = text.match(/\b(\d{1,3}) (day|week|month)s? ago\b/))) {
    const n = Number(m[1]);
    const label = `${n} ${m[2]}${n === 1 ? "" : "s"} ago`;
    if (m[2] === "day") return cut(m, midnight(now, -n), midnight(now, 1 - n), label);
    if (m[2] === "week") return cut(m, midnight(monday, -7 * n), midnight(monday, -7 * (n - 1)), label);
    return cut(m, ...month(d.getFullYear(), d.getMonth() - n), label);
  }
  if ((m = text.match(new RegExp(`\\b(?:in|from|since|during|last|this|next) (${MONTHS.join("|")})(?: (20\\d\\d))?\\b`)))) {
    const i = MONTHS.indexOf(m[1]);
    const here = d.getMonth();
    const y = m[2] ? Number(m[2]) : ahead ? (i < here ? d.getFullYear() + 1 : d.getFullYear()) : i > here ? d.getFullYear() - 1 : d.getFullYear();
    const [from, to] = month(y, i);
    const since = m[0].startsWith("since");
    return cut(m, from, since ? now + DAY : to, `${since ? "since" : "in"} ${cap(m[1])}${m[2] ? ` ${m[2]}` : ""}`);
  }
  if ((m = text.match(new RegExp(`\\b(?:on|last|this|next)? ?\\b(${DAYS.join("|")})\\b`)))) {
    const i = DAYS.indexOf(m[1]);
    const fwd = (i - d.getDay() + 7) % 7;
    const forward = /\b(this|next)\b/.test(m[0]) || (ahead && !/\blast\b/.test(m[0]));
    const shift = forward ? fwd || 7 : -((d.getDay() - i + 7) % 7 || 7);
    return cut(m, midnight(now, shift), midnight(now, shift + 1), `on ${cap(m[1])}`);
  }
  return { rest: text };
}

/** A day named in something written, worked out from when it was written. */
export interface Named { at: number; /** It said what time. */ clock: boolean }
const MONTH_WORD = MONTHS.map((x) => `${x.slice(0, 3)}(?:${x.slice(3)})?`).join("|");
const DATE_RE = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${MONTH_WORD})\\b\\.?(?:,? (\\d{4}))?|\\b(${MONTH_WORD})\\.? (\\d{1,2})(?:st|nd|rd|th)?\\b(?:,? (\\d{4}))?`);
const TIME_RE = /\b(\d{1,2})(?::(\d{2}))\s*(am|pm)?\b|\b(\d{1,2})\s*(am|pm)\b/;

/** `yearly`: a birthday; the next one from `now`, whatever year it says. */
export function dayIn(raw: string, written: number, now: number, yearly = false): Named | null {
  const text = plain(raw);
  const t = text.match(TIME_RE);
  const m = text.match(DATE_RE);
  const numeric = !m && text.match(/\b(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?\b(?!\s*(?:am|pm|%))/);
  let day: number | undefined, mon: number | undefined, year: number | undefined;
  if (m) {
    day = Number(m[1] ?? m[5]);
    mon = MONTHS.findIndex((x) => x.startsWith((m[2] ?? m[4]).slice(0, 3)));
    year = Number(m[3] ?? m[6]) || undefined;
  } else if (numeric && Number(numeric[2]) <= 12 && Number(numeric[1]) <= 31 && Number(numeric[1]) > 0 && Number(numeric[2]) > 0) {
    day = Number(numeric[1]); mon = Number(numeric[2]) - 1;
    year = numeric[3] ? Number(numeric[3]) + (numeric[3].length === 2 ? 2000 : 0) : undefined;
  }
  if (day !== undefined && mon !== undefined && day >= 1 && day <= 31) {
    const base = new Date(yearly ? now : written);
    const at = new Date(yearly || !year ? base.getFullYear() : year, mon, day);
    if ((yearly || !year) && at.getTime() < midnight(base.getTime())) at.setFullYear(at.getFullYear() + 1);
    if (t) at.setHours((Number(t[1] ?? t[4]) % 12) + ((t[3] ?? t[5]) === "pm" || (!(t[3] ?? t[5]) && Number(t[1]) >= 12) ? 12 : 0), Number(t[2] ?? 0));
    return { at: at.getTime(), clock: !!t };
  }
  const at = /\b(today|tonight|tomorrow|tmrw|(sun|mon|tues|wednes|thurs|fri|satur)day)\b/.test(text) ? sentenceWhen(raw, written) : null;
  return at ? { at, clock: !!t || /\bat \d/.test(text) } : null;
}

/** The colour families in a palette, so "the green palette" finds sage. */
export function colourName(hex: string): string {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2;
  if (d < .07) return l > .9 ? "white" : l < .16 ? "black" : "grey";
  const h = 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
  if (h < 16 || h >= 345) return l > .7 ? "pink" : "red";
  if (h < 45) return l < .5 ? "brown" : l > .8 ? "beige" : "orange";
  if (h < 68) return "yellow";
  if (h < 165) return "green";
  if (h < 255) return "blue";
  return h < 295 ? "purple" : "pink";
}
