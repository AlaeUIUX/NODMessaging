import { colourName, DAY, dayIn, likeness, midnight, plain, sameName, stem, typo, whenAsked, words, type Named, type When } from "./askwords";
import { visibleChannels } from "./groups";
import { findUrl, hostOf } from "./links";
import { stripFormatting } from "./markdown";
import { dayKey, isUnassigned, locate, type Block, type Collection, type Mind } from "./mind";
import { formatMoney } from "./money";
import { openAll } from "./settle";
import type { Card, Chat, Message } from "./types";

/**
 * Ask: a question in your own words, answered on the phone, about your Mind
 * ("What was the last thing I saved to Work?") or one conversation ("When is
 * Reema's birthday?").
 *
 * It works in three steps. `read` takes the question apart: who, what kind of
 * thing, which collection, when, the latest or the first, done or still open,
 * and what's left is what it's about. `Finder` scores everything against that,
 * allowing for typos, endings and words that mean the same. Then `answer`
 * says it the way it was asked: a day for "when", a number for "how many", the
 * list for "what's left". It only ever repeats what's there: every answer
 * shows the things it came from, and when nothing fits it says so.
 */

export interface AskPerson { id: string; name: string; fullName: string }
export interface AskContext {
  me: string;
  mind: Mind;
  chats: Chat[];
  messages: Record<string, Message[]>;
  /** Older messages not loaded in their chat yet. */
  archive: Record<string, Message[]>;
  /** Whoever you share a chat with. */
  people: AskPerson[];
  now?: number;
}
export interface AskHit {
  key: string;
  /** Something in Mind… */
  block?: Block;
  /** …or a message in a chat. */
  message?: Message;
  /** What to call it. */
  name: string;
  /** Why it's here: "Reema sent it · 12 Dec · in Trip ideas". */
  reason: string;
}
/** One thing on a list answer: a step still to do, a day coming up. */
export interface AskLine { key: string; text: string; sub?: string; done?: boolean; block?: Block; message?: Message }
export interface AskAnswer {
  /** The answer, in a sentence. */
  lead: string;
  /** Where it's from, best first. Empty: nothing fits (unless there are `lines`). */
  hits: AskHit[];
  lines?: AskLine[];
  /** One clear answer; the rest are other possibilities. */
  sure: boolean;
  /** What to try instead, when nothing fits; or how it was read. */
  hint?: string;
  /** Everything asked about is in the first one. */
  full?: boolean;
}

type Kind =
  | "food" | "place" | "link" | "book" | "photo" | "note" | "quote" | "video" | "file" | "todo" | "reminder" | "date" | "amount"
  | "palette" | "flashcard" | "habit" | "goal" | "message" | "poll" | "voice";

const NOUN: Record<Kind, [one: string, many: string]> = {
  food: ["restaurant", "restaurants and cafés"], place: ["place", "places"], link: ["link", "links"], book: ["book", "books"], photo: ["photo", "photos"],
  note: ["note", "notes"], quote: ["quote", "quotes"], video: ["video", "videos"], file: ["file", "files"], todo: ["to-do", "to-dos"],
  reminder: ["reminder", "reminders"], date: ["date", "dates"], amount: ["amount", "amounts"], palette: ["palette", "palettes"],
  flashcard: ["flashcard", "flashcards"], habit: ["habit", "habits"], goal: ["goal", "goals"], message: ["message", "messages"], poll: ["poll", "polls"], voice: ["voice message", "voice messages"],
};
/** The words people use for each kind (without accents, as `words` gives them). */
const KIND_WORDS: Record<Kind, string> = {
  food: "restaurant restaurants cafe cafes bistro bakery bar bars diner brunch",
  place: "place places spot spots address location",
  link: "link links url site website page article articles",
  book: "book books novel novels",
  photo: "photo photos picture pictures pic pics image images screenshot screenshots",
  note: "note notes",
  quote: "quote quotes",
  video: "video videos clip clips",
  file: "file files pdf pdfs document documents doc docs attachment",
  todo: "todo todos task tasks checklist checklists chore chores",
  reminder: "reminder reminders",
  date: "date dates event events",
  amount: "amount amounts invoice invoices bill bills payment payments expense expenses",
  palette: "palette palettes colours colors colour color",
  flashcard: "flashcard flashcards card cards word words",
  habit: "habit habits",
  goal: "goal goals",
  message: "message messages",
  poll: "poll polls",
  voice: "voice",
};
const KIND_OF_WORD = new Map(Object.entries(KIND_WORDS).flatMap(([k, ws]) => ws.split(" ").map((w) => [w, k as Kind] as const)));

/** Somewhere to eat or drink, from its name or what was said about it. */
const FOOD = /\b(restaurants?|cafes?|coffee ?(shop|house)?|bistro|trattoria|osteria|pizzeria|bakery|patisserie|brasserie|diner|brunch|ramen|sushi|tapas|heuriger|steakhouse|wine bar)\b/;

const STOP = new Set((
  "a an and any anything are ago about again all also am as at be been before being but by can cant could couple did didn didnt do does doesn doing don done dont each else ever every few find for from gave get getting give go going gone got gotta had has have haven havent having he her here hers hey him his hi " +
  "how i id if ill im in into is isn it its ive just keep kept know last late later least left let like list lists little look looking lot made make many may maybe me mention mentioned mentions might mind mine more most much must my myself need needed needs never new next no not now of off ok okay old older on one ones only or other our out over own " +
  "part people person please posted probably put question quick quite read reading really recall recent recently recommend recommended regarding related remember remind right s said same save saved saving saw say saying says see send sent several shall share shared she should show since so some somebody someone something somewhere soon still stuff such suggested sure " +
  "t take talk talked talking tell telling than thank thanks that thats the their them then there these they thing things think this those thought til till to told too two under until up us use used ve very want wanted wants was wasn way we well went were weren what whats whatever when whens where wheres whether which while who whos whose why will with within without wondering would write written wrote yes yet you your yours " +
  "spend spent total sum cost costs owe owed owes paid pay unpaid altogether money add added adding adds item items collection collections category categories folder folders called named latest newest first oldest earliest finish finished finishing complete completed open pending remaining outstanding undone overdue due mean means meaning translate translation " +
  "ask asked asks asking idea ideas choose chose chosen decide decided decision pick picked win won winner winning voted agree agreed result results " +
  "chat conversation thread group happen happened happening exactly day days time date long far away ahead upcoming coming plan planned everything everyone anyone anybody nobody contain contains include includes inside actually again already currently stored store located kind type sort types"
).split(" "));

/* ---------------------------------------------------------------------------
   Everything there is to ask about, in one shape
--------------------------------------------------------------------------- */

interface Doc {
  key: string;
  block?: Block;
  message?: Message;
  card?: Card;
  chat?: Chat;
  name: string;
  /** What it says, sentence by sentence. */
  lines: string[];
  kinds: Set<Kind>;
  who?: string;
  /** When it was said or sent. */
  at: number;
  /** When it was put in Mind. */
  saved: number;
  /** The day it's about. */
  due?: number;
  place?: string;
  done?: boolean;
  /** Steps and tasks in it. */
  steps: { id: string; text: string; done: boolean; by?: string | null; due?: number | null }[];
  collection?: Collection;
  fields: { stems: string[]; weight: number }[];
  same: string;
  /** Said as a question: it asks, it doesn't answer. */
  asks?: boolean;
  /** Said right after a question: probably its answer. */
  answers?: string;
}

const BLOCK_KIND: Partial<Record<Block["kind"], Kind>> = {
  note: "note", todo: "todo", reminder: "reminder", link: "link", video: "video", book: "book", quote: "quote", flashcard: "flashcard", image: "photo",
  file: "file", palette: "palette", progress: "goal", habit: "habit", amount: "amount", date: "date",
};
const stems = (...parts: (string | undefined | null | false)[]) => words(parts.filter(Boolean).join(" ")).map(stem);
const sentences = (s: string) => s.split(/(?<=[.!?…])\s+|\n+/).map((x) => x.replace(/^[-*>#\s]+/, "").trim()).filter(Boolean);

function messageDoc(m: Message, chat: Chat | undefined, nameOf: (id: string) => string): Doc {
  const kinds = new Set<Kind>(["message"]);
  const text = stripFormatting(m.body);
  const c = m.card;
  const d: Doc = { key: `m:${m.id}`, message: m, card: c, chat, name: text, lines: c ? [] : sentences(text), kinds, who: m.authorId, at: m.createdAt, saved: m.createdAt, steps: [], fields: [], same: `${m.chatId}/${m.id}`, asks: !c && /\?\s*$/.test(text) };
  let extra = "";
  if (m.kind === "voice") { kinds.add("voice"); d.name = "Voice message"; }
  for (const a of m.attachments) {
    kinds.add(a.kind === "image" ? "photo" : a.kind === "video" ? "video" : "file");
    extra += ` ${a.name.replace(/[-_.]/g, " ")}`;
    if (!text) d.name = a.kind === "image" ? (m.attachments.length > 1 ? `${m.attachments.length} photos` : "Photo") : a.kind === "video" ? "Video" : a.name;
  }
  const url = findUrl(m.body);
  if (url) { kinds.add("link"); extra += ` ${hostOf(url)}`; }
  if (FOOD.test(plain(text))) { kinds.add("food"); kinds.add("place"); }
  switch (c?.type) {
    case "poll": kinds.add("poll"); d.name = c.question; extra += ` ${c.options.map((o) => o.label).join(" ")} poll vote`; break;
    case "checklist": kinds.add("todo"); d.name = c.title; d.steps = c.items.map((i) => ({ id: i.id, text: i.label, done: !!i.doneBy, by: i.doneBy })); d.done = d.steps.every((s) => s.done); break;
    case "reminder": kinds.add("reminder"); d.name = c.text; d.due = c.at; d.done = !!c.cancelledAt || !!c.firedAt; break;
    case "location": kinds.add("place"); d.name = c.place; d.place = [c.place, c.address].filter(Boolean).join(", "); break;
    case "event": kinds.add("date"); d.name = c.title; d.due = c.startsAt; d.place = c.place; d.done = !!c.cancelledAt; extra += " event"; break;
    case "payment": kinds.add("amount"); d.name = c.note || (c.mode === "request" ? "Payment request" : "Payment"); d.done = !!c.cancelledAt || c.from.every((x) => c.paidBy.includes(x)); extra += " payment request money"; break;
    case "bill": kinds.add("amount"); d.name = c.merchant; extra += ` bill ${c.items.map((i) => i.name).join(" ")}`; break;
    case "plan": {
      kinds.add("date"); d.name = c.title; d.due = c.days[0]?.date;
      const stops = c.days.flatMap((x) => x.stops.map((s) => ({ ...s, day: x.date })));
      d.lines = stops.map((s) => `${s.title}${s.place ? `, ${s.place}` : ""}${s.note ? `. ${s.note}` : ""}`);
      extra += ` plan ${stops.map((s) => `${s.title} ${s.place ?? ""} ${s.note ?? ""}`).join(" ")}`;
      break;
    }
    case "project": {
      kinds.add("todo"); d.name = c.name; extra += " board tasks";
      const last = c.columns.at(-1)?.id;
      d.steps = Object.values(c.tasks).filter((t) => !t.deleted).map((t) => ({ id: t.id, text: t.title, done: t.column === last, by: t.assignee, due: t.due }));
      break;
    }
    case "mind": d.name = c.title; break;
  }
  // "My birthday" is the birthday of whoever wrote it.
  const own = /\b(my|i|i'm|me)\b/.test(plain(text)) ? nameOf(m.authorId) : "";
  d.fields = [
    { stems: stems(c ? d.name : text), weight: 3 },
    { stems: stems(extra, own, ...d.steps.map((s) => s.text)), weight: 2 },
  ];
  return d;
}

function blockDoc(b: Block, ctx: AskContext, nameOf: (id: string) => string): Doc {
  const home = locate(ctx.mind, b.id)?.collection;
  let from: Doc | undefined;
  if (b.ref) {
    // Only what you can still read: a chat you left, or a deleted message, keeps to its title.
    const { chatId, messageId } = b.ref;
    const chat = ctx.chats.find((c) => c.id === chatId && c.memberIds.includes(ctx.me));
    const m = chat && [...(ctx.messages[chatId] ?? []), ...(ctx.archive[chatId] ?? [])].find((o) => o.id === messageId);
    if (m && !m.deletedAt && !m.hiddenFor?.includes(ctx.me)) from = messageDoc(m, chat, nameOf);
  }
  const kinds = new Set<Kind>(from?.kinds ?? []);
  if (b.ref) kinds.add("message");
  const own = BLOCK_KIND[b.kind];
  if (own) kinds.add(own);
  const site = b.url ? hostOf(b.url) : "";
  if ((b.kind === "link" || b.kind === "note" || b.kind === "image" || b.ref) && FOOD.test(plain(`${b.title} ${b.kind === "note" ? "" : site}`))) { kinds.add("food"); kinds.add("place"); }
  if (/\b(maps\.google|goo\.gl\/maps|maps\.apple|openstreetmap)\b/.test(b.url ?? "")) kinds.add("place");
  const sent = b.sentBy && ctx.chats.some((c) => c.id === b.sentBy!.chatId && c.memberIds.includes(ctx.me)) ? b.sentBy : undefined;
  // What it is, in words it doesn't say itself.
  const back = plain(b.back ?? "");
  const says = [
    b.kind === "flashcard" && `vocabulary vocab word flashcard ${/^to \w/.test(back) ? "verb" : /^(der|die|das) /.test(plain(b.title)) ? "noun" : ""}`,
    b.kind === "palette" && `palette ${(b.colors ?? []).map(colourName).join(" ")}`,
    b.kind === "book" && "book", b.kind === "video" && "video", b.kind === "amount" && "invoice bill payment",
    b.shelf === "want" && "want", b.kind === "habit" && "habit", b.kind === "progress" && "goal progress",
  ].filter(Boolean).join(" ");
  const steps = b.checklist?.map((s) => ({ id: s.id, text: s.text, done: s.done })) ?? from?.steps ?? [];
  const name = (b.title || b.public?.description || from?.name || "").replace(/\s+/g, " ").trim();
  return {
    key: `b:${b.id}`, block: b, message: from?.message, card: from?.card, chat: from?.chat, name, kinds, collection: home,
    lines: from && !from.card ? from.lines : b.kind === "flashcard" ? [`${b.title}: ${b.back ?? ""}`] : [...(b.kind === "note" ? [b.title] : []), ...sentences([b.body, b.note].filter(Boolean).join("\n"))],
    who: from?.who ?? sent?.userId, at: from?.at ?? sent?.at ?? b.createdAt, saved: b.createdAt,
    due: b.kind === "date" || b.kind === "reminder" || b.kind === "amount" ? b.at : from?.due, place: from?.place,
    done: b.kind === "todo" ? !!b.done || b.status === "done" : b.kind === "reminder" ? !!b.done : b.kind === "amount" ? !!b.paid : b.kind === "book" ? b.shelf === "read" : from?.done,
    steps,
    fields: [
      { stems: stems(b.title), weight: 3 },
      { stems: b.tags.flatMap((t) => stems(t)), weight: 3 },
      { stems: home && !isUnassigned(home) ? stems(home.name) : [], weight: 1.5 },
      { stems: stems(b.body, b.back, b.note, b.source, site, b.attachment?.name.replace(/[-_.]/g, " "), b.public?.description, ...steps.map((s) => s.text)), weight: 2 },
      { stems: from ? from.fields.flatMap((f) => f.stems) : [], weight: 1.8 },
      { stems: stems(says), weight: 1.6 },
    ],
    same: b.ref ? `${b.ref.chatId}/${b.ref.messageId}` : b.id,
    // "Ask Reema about the flat": something to ask, not an answer.
    asks: b.kind === "note" && /^(ask|tell|email|text|check with)\b/i.test(b.title) && !b.body,
  };
}

/** Messages as they answer each other: a reply right after a question is about what the question was about. */
function chatDocs(ctx: AskContext, chatIds: string[], nameOf: (id: string) => string): Doc[] {
  return chatIds.flatMap((id) => {
    const chat = ctx.chats.find((c) => c.id === id);
    const seen = new Set<string>();
    const list = [...(ctx.archive[id] ?? []), ...(ctx.messages[id] ?? [])]
      .filter((m) => !m.deletedAt && !m.hiddenFor?.includes(ctx.me) && m.kind !== "sticker" && (seen.has(m.id) ? false : (seen.add(m.id), true)))
      .sort((a, b) => a.createdAt - b.createdAt)
      .map((m) => messageDoc(m, chat, nameOf));
    list.forEach((d, i) => {
      if (d.asks || d.card) return;
      const to = d.message?.replyToId ? list.find((o) => o.message?.id === d.message!.replyToId) : undefined;
      const before = to ?? list.slice(Math.max(0, i - 3), i).reverse().find((o) => o.asks && o.who !== d.who && d.at - o.at < 6 * 3_600_000);
      if (before?.asks) { d.fields.push({ stems: before.fields[0].stems, weight: 2.6 }); d.answers = before.key; }
    });
    return list;
  });
}

/* ---------------------------------------------------------------------------
   What's being asked
--------------------------------------------------------------------------- */

type Form = "when" | "where" | "who" | "count" | "howmuch" | "means" | "yesno" | "agenda" | "overview" | "what";
interface Topic { stem: string; /** Only where it should be ("in my vocabulary"): helps, but isn't needed. */ soft?: boolean }
interface Asked {
  text: string;
  form: Form;
  who?: AskPerson;
  /** They have to have sent it ("Reema sent", "from Reema"), not only be named. */
  sentBy: boolean;
  /** "What did Reema say about…": what was said counts most. */
  told: boolean;
  kind?: Kind;
  /** The word that said so ("video"): it may only be part of what it's about. */
  kindWord?: string;
  /** "Who had the idea": who said it, not who has the task. */
  voiced?: boolean;
  /** When it was saved or sent. */
  when?: When;
  /** The days it has to be about. */
  due?: When;
  topics: Topic[];
  collection?: Collection;
  /** A collection that was named, and isn't there. */
  missing?: string;
  order?: "latest" | "first" | "next";
  /** "The last three", "the second last". */
  take?: number;
  skip?: number;
  state?: "open" | "done" | "overdue";
  /** What a word means, or how to say one. */
  word?: string;
  /** Books: the ones being read, still to read, or read. */
  shelf?: Block["shelf"];
}

const NUMBER: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, few: 5, couple: 3, some: 5 };

function read(question: string, ctx: AskContext, inMind: boolean, now: number): Asked {
  let text = plain(question).replace(/\bto[- ]?dos?\b(?! \w+ing)/g, (m, i, all: string) => (/\b(need|have|want|got|left|supposed|going|able|how|used|trying|what) (\w+ )?$/.test(all.slice(0, i)) && !/s$/.test(m) ? m : " task ")).replace(/\s+/g, " ").trim();
  const typed = new Set(question.normalize("NFD").replace(/\p{M}/gu, "").match(/[\p{L}\p{N}]+/gu) ?? []);
  const eat = (re: RegExp) => { const m = text.match(re); if (m) text = `${text.slice(0, m.index)} ${text.slice(m.index! + m[0].length)}`.replace(/\s+/g, " "); return m; };

  /* What a word means comes first: everything in it is the word. */
  const mean = plain(question).replace(/[?.!"“”]/g, "").match(/^(?:what does|whats|what's|what is|what was) (?:the word |the german (?:word )?for )?(.+?) (?:mean|means|in (?:german|english))$|^(?:how (?:do|would|can) (?:you|i) say|translate|what(?:'s| is) the (?:german |english )?(?:word|translation|german|english) (?:for|of)|german (?:word )?for|meaning of|what(?:'s| is) the meaning of) (.+?)(?: (?:in|to|into) (?:german|english))?$/);
  const word = mean ? (mean[1] ?? mean[2]).trim() : undefined;

  /* Who. The name may be spelled the way it sounds. */
  const said = words(text);
  const isName = (n: string) => (STOP.has(n) || KIND_OF_WORD.has(n) || ["may", "june", "april", "august", "will", "mark"].includes(n) ? typed.has(n[0].toUpperCase() + n.slice(1)) : true);
  const found = ctx.people.filter((p) => p.id !== ctx.me).flatMap((p) => {
    const names = [...new Set([words(p.name)[0], words(p.fullName)[0], ...words(p.fullName).slice(1)])].filter((n) => n && n.length > 1);
    const best = said.map((w) => ({ w, q: isName(w) ? Math.max(0, ...names.map((n, i) => sameName(w, n) * (i > 1 ? .7 : 1))) : 0 })).sort((a, b) => b.q - a.q)[0];
    const full = words(p.fullName).filter((n) => said.includes(n)).length;
    return best?.q ? [{ p, w: best.w, score: best.q + full * .1 + (ctx.chats.some((c) => c.kind === "dm" && c.memberIds.includes(ctx.me) && c.memberIds.includes(p.id)) ? .05 : 0) }] : [];
  }).sort((a, b) => b.score - a.score)[0];
  const mine = /\bi('ve| have)? (just )?(sent|shared|posted|wrote|recommended|said|told)\b/.test(text);
  const myOwn = !found && /\bmy (birthday|bday)\b/.test(text);
  const heard = found?.w;
  // Just the two of you: "he", "she" and "they" are the other one.
  const other = !found && !inMind && ctx.people.length === 2 && /\b(he|she|they|her|him|his|their)\b/.test(text) ? ctx.people.find((p) => p.id !== ctx.me) : undefined;
  const told = (!!found || !!other) && /\b(tell|told|say|said|says|mention(ed)?|talk(ed)?|think|thought|ask(ed|s)?|write|wrote|want(s|ed)?)\b/.test(text) && !mine;
  const sentBy = mine || (!!other && /\b(sent|send|shared?|gave)\b/.test(text)) || (told && !heard) || (!!heard && (/\b(sent|send|shared?|gave|recommend(ed)?|posted|suggested)\b/.test(text) || told || new RegExp(`\\b(from|by) ${heard}\\b|\\b${heard}'s (link|photo|picture|file|message|note|video|poll|voice)`).test(text)));
  if (heard) text = text.replace(new RegExp(`\\b${heard}('s)?\\b`), " ");
  if (found) for (const n of words(found.p.fullName)) text = text.replace(new RegExp(`\\b${n}('s)?\\b`), " ");

  /* How it's asked. */
  const form: Form = word ? "means"
    : /^\W*(so |and |hey |ok )?(when|what day|what date|what time|which day|on what day)\b|\bhow (long|many (days|weeks)) (is it )?(until|till|til|to|before|left)\b|\bhow soon\b/.test(text) && !/\bwhen did i\b/.test(text) ? "when"
    : /^\W*(so |and )?where\b/.test(text) ? "where"
    : /^\W*(so |and )?(who|whos|whose|who's)\b/.test(text) ? "who"
    : /\bhow many\b|\b(number|count) of\b/.test(text) ? "count"
    : /\bhow much\b|\b(spend|spent|owe|owes|owed|unpaid)\b|\btotal\b/.test(text) ? "howmuch"
    : /\b(coming up|upcoming|agenda|schedule|on my plate|what's next|whats next|what is next|any plans|planned)\b/.test(text) ? "agenda"
    : /\b(what's|whats|what is|what are|everything) in\b|\b(summari[sz]e|overview|sum up)\b/.test(text) ? "overview"
    : /^\W*(so |and )?(is|are|was|were|do|does|did|has|have|can|will|any)\b/.test(text) ? "yesno"
    : "what";

  /* Done, or still to do. */
  const state: Asked["state"] = /\b(overdue|missed|late on|behind on)\b/.test(text) ? "overdue"
    : /\b(left|still|remaining|undone|unfinished|outstanding|pending|not done|unticked|unpaid|need to do|have to do|got to do|should i do|must i do|need to|havent|haven't)\b/.test(text) || /\bdo i (need|have) to\b/.test(text) ? "open"
    : /\b(done|finished|completed|ticked|complete)\b/.test(text) ? "done" : undefined;

  /* The latest, the first, the next one. */
  let order: Asked["order"];
  let take: number | undefined;
  let skip: number | undefined;
  const before = eat(/\b(?:second|2nd) (?:to |most )?(?:last|latest|newest|recent)\b|\b(?:last|latest) but one\b|\bone before (?:the )?last\b/);
  if (before) { order = "latest"; skip = 1; }
  const several = !before && eat(/\b(last|latest|newest|recent|first|next) (\d{1,2}|two|three|four|five|six|seven|eight|nine|ten|few|couple)(?: of)?\b(?! (?:day|week|month|year)s?\b)/);
  if (several) { order = several[1] === "first" ? "first" : several[1] === "next" ? "next" : "latest"; take = Number(several[2]) || NUMBER[several[2]]; }
  const AHEAD = /\b(tomorrow|next|upcoming|coming|due|need to|have to|should|will|until|planned|plans)\b/;
  const looks = !/\b(saved?|added?|sent|send|put|posted|shared|said|told|kept|wrote|did|was|were|had)\b/.test(text) && (AHEAD.test(text) || state === "open" || form === "when" || form === "agenda" || /\b(tasks?|reminders?|dates?|events?|meetings?|appointments?)\b/.test(text) || /\bdo i have\b/.test(text));
  const w = whenAsked(text, now, looks);
  text = w.rest;
  if (!order) {
    if (/\b(last|latest|newest|most recent|recently|recent|lately)\b/.test(text)) order = "latest";
    else if (/\b(first|oldest|earliest)\b/.test(text)) order = "first";
    else if (/\bnext\b/.test(text)) order = "next";
  }
  if (order && take === undefined && /\b(recently|lately)\b/.test(text)) take = 5;
  const some = text.match(/\b(few|some|couple|three|four|five|two)\b/);
  if (take === undefined && some && !order) take = NUMBER[some[1]];

  /* Which collection. "Category", "folder" and "list" are collections too. */
  let collection: Collection | undefined;
  let missing: string | undefined;
  if (inMind) {
    const cols = ctx.mind.collections.filter((c) => !isUnassigned(c));
    const tokens = words(text);
    const fits = (a: string, b: string) => stem(a) === stem(b) || (a.length > 4 && typo(a, b));
    const about = (ws: string[]) => new RegExp(`\\babout (?:my |the )?${ws[0]}\\b`).test(text);
    const match = cols.map((c) => ({ c, ws: words(c.name) })).filter(({ ws }) => ws.length > 0 && !about(ws) && ws.every((x) => tokens.some((t) => fits(t, x))))
      .sort((a, b) => b.ws.length - a.ws.length)[0]
      ?? cols.map((c) => ({ c, ws: words(c.name).filter((x) => x.length > 3 && !STOP.has(x)).slice(0, 1) })).find(({ ws }) => ws.length && new RegExp(`\\b(to|in|into|from|inside|my) (my |the )?${ws[0]}\\b`).test(text));
    if (match) {
      collection = match.c;
      for (const x of match.ws) { const t = tokens.find((y) => fits(y, x)); if (t) text = text.replace(new RegExp(`\\b${t}\\b`), " "); }
    } else if (/\b(unassigned|unsorted|to sort|without a collection)\b/.test(text)) {
      collection = ctx.mind.collections.find(isUnassigned);
      text = text.replace(/\b(unassigned|unsorted|to sort|without a collection)\b/, " ");
    } else {
      const m = text.match(/\b(?:to|in|into|from|inside|under) (?:my |the |a )?(?:collection|category|folder) (?:called |named )?([\p{L}\p{N}][\p{L}\p{N} ]{0,30})|\b(?:to|in|into|from|inside|under) (?:my |the )?([\p{L}\p{N}]+(?: [\p{L}\p{N}]+)?) (?:collection|category|folder)\b/u);
      if (m) { missing = (m[1] ?? m[2]).trim(); text = text.replace(m[0], " "); }
    }
  }

  /* What's left is what it's about. */
  let kind: Kind | undefined;
  const topics: Topic[] = [];
  const list = words(text);
  const place = new Set([...text.matchAll(/\b(?:to|in|into|from|inside|under) my ([\p{L}\p{N}]+)/gu)].map((m) => m[1]));
  let kindWord: string | undefined;
  // "Did we book the van" isn't about a book.
  const verbs = new Set([...text.matchAll(/\b(?:to|we|i|you|they|can|should|already|please|not) (book|note|link|file|poll|quote|message|picture|date)\b/g)].map((m) => m[1]));
  for (const t of list) {
    const k = verbs.has(t) ? undefined : KIND_OF_WORD.get(t);
    if (k && (!kind || k === kind)) { kind = k; kindWord = t; continue; }
    if (k && ["message", "messages", "card", "cards"].includes(t)) continue;
    if (STOP.has(t) || (t.length < 2 && !/\d/.test(t))) continue;
    if (!topics.some((o) => o.stem === stem(t))) topics.push({ stem: stem(t), soft: place.has(t) });
  }
  // Nothing but where to look: then that is the question.
  if (topics.every((t) => t.soft)) topics.forEach((t) => { t.soft = false; });
  if (!kind && /\b(do i (need|have) to do|should i do|must i do|left to do|have to do|need to do|to do)\b/.test(text)) kind = "todo";
  // A verb is a flashcard; "how far" is about a goal; whoever "wrote" something wrote a book.
  if (!kind && inMind) {
    if (topics.some((t) => ["verb", "noun"].includes(t.stem))) kind = "flashcard";
    else if (/\b(how far|progress)\b/.test(text)) kind = "goal";
    else if (/\b(wrote|author|reading)\b|\bread next\b|\bshould i read\b/.test(text) && form !== "yesno") kind = "book";
  }
  const shelf = kind !== "book" ? undefined : /\b(am i|i'm|im|i am|currently|now) (still |currently )?reading\b|\bbooks? .*\breading\b/.test(text) ? "reading" as const : /\b(want|going|like|plan|should) (i |to )*read\b|\bto read\b|\bread next\b/.test(text) ? "want" as const : /\b(have|did|had) i (already )?(read|finish(ed)?)\b|\bi('ve| have)? (already )?(read|finished)\b/.test(text) ? "read" as const : undefined;
  const isDue = !!w.when && (looks || (form === "agenda"));
  return {
    text, form, who: mine || myOwn ? { id: ctx.me, name: "You", fullName: "You" } : found?.p ?? other, sentBy, told, kind, kindWord, topics, voiced: form === "who" && /\b(had|said|suggested|proposed|asked|mentioned|came up|told|thought|wants?|wanted)\b/.test(text), collection, missing, order, take, skip, state, word, shelf,
    when: isDue ? undefined : w.when, due: isDue ? w.when : undefined,
  };
}

/* ---------------------------------------------------------------------------
   Finding it
--------------------------------------------------------------------------- */

interface Found { doc: Doc; score: number; /** Everything asked about is in it. */ full: boolean; /** …in the very same words. */ exact: boolean }

class Finder {
  private seen: Map<string, number>;
  private near = new Map<string, Map<string, number>>();
  constructor(readonly docs: Doc[]) {
    this.seen = new Map();
    for (const d of docs) for (const s of new Set(d.fields.flatMap((f) => f.stems))) this.seen.set(s, (this.seen.get(s) ?? 0) + 1);
  }
  /** The words in here that answer one in the question, and how well. A typo counts only when nothing else does. */
  words(t: string) {
    const had = this.near.get(t);
    if (had) return had;
    const out = new Map<string, number>();
    for (const s of this.seen.keys()) { const q = likeness(t, s); if (q) out.set(s, q); }
    if (![...out.values()].some((q) => q >= .65)) for (const s of this.seen.keys()) if (typo(t, s)) out.set(s, .6);
    this.near.set(t, out);
    return out;
  }
  knows(t: string) { return this.words(t).size > 0; }
  rare(t: string) {
    let n = 0;
    for (const s of this.words(t).keys()) n += this.seen.get(s) ?? 0;
    return Math.log(1.6 + this.docs.length / Math.max(1, n));
  }
  score(d: Doc, topics: Topic[]) {
    let got = 0, all = 0, score = 0, hit = 0, need = 0, same = 0;
    for (const t of topics) {
      const near = this.words(t.stem);
      const rare = this.rare(t.stem);
      let best = 0, like = 0;
      for (const f of d.fields) for (const s of f.stems) { const q = near.get(s); if (q && q * q * f.weight > best) best = q * q * f.weight; if (q && q > like) like = q; }
      score += best * rare * (t.soft ? .4 : 1);
      if (t.soft) continue;
      need++; all += rare;
      if (best) { hit++; got += rare; }
      if (like >= .9) same++;
    }
    return { score, share: all ? got / all : 1, full: hit === need, exact: same === need, hit, need };
  }
  search(topics: Topic[], only: (d: Doc) => boolean, share = .5, asker = false): Found[] {
    const seen = new Set<string>();
    return this.docs.flatMap((doc) => {
      if (!only(doc)) return [];
      const s = this.score(doc, topics);
      if (s.need && (!s.hit || (s.share < share && s.hit * 2 < s.need))) return [];
      return [{ doc, score: s.score * (doc.asks && !asker ? .5 : 1), full: s.full, exact: s.exact }];
    }).sort((a, b) => b.score - a.score || b.doc.at - a.doc.at)
      .filter(({ doc }) => (seen.has(doc.same) ? false : (seen.add(doc.same), true)));
  }
}

/* ---------------------------------------------------------------------------
   Saying it
--------------------------------------------------------------------------- */

const MAX_HITS = 5;
const MAX_LINES = 8;
const clip = (s: string, n = 60) => (s.length > n ? `${s.slice(0, n).trimEnd()}…` : s);
const joined = (parts: string[]) => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`);
const many = (n: number, [one, more]: readonly [string, string]) => `${n} ${n === 1 ? one : more}`;
const quoted = (s: string, n = 90) => `“${clip(s.replace(/\s+/g, " ").trim(), n)}”`;
/** A full stop after it, unless it already ends (inside the quotes too). */
const stop = (s: string) => (/[.!?…]”?$/.test(s) ? s : `${s}.`);
const shortDay = (t: number, now: number) => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short", ...(new Date(t).getFullYear() !== new Date(now).getFullYear() && Math.abs(t - now) > 200 * DAY ? { year: "numeric" } : {}) });
const clock = (t: number) => new Date(t).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
const daysTo = (t: number, now: number) => Math.round((midnight(t) - midnight(now)) / DAY);
function longDay(t: number, now: number, time = false) {
  const n = daysTo(t, now);
  const day = n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : `on ${new Date(t).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}`;
  return `${day}${time ? ` at ${clock(t)}` : ""}`;
}
const away = (t: number, now: number) => {
  const n = daysTo(t, now);
  return n > 1 ? ` That’s in ${n < 14 ? `${n} days` : n < 60 ? `${n} days` : `${Math.round(n / 30)} months`}.` : n < -1 ? ` That was ${-n} days ago.` : "";
};
const isBirthday = (t: Topic) => ["birthday", "bday"].includes(t.stem);

function engine(question: string, ctx: AskContext, docs: Doc[], where: "mind" | "chat", nameOf: (id: string) => string, chatIds: string[], strict = false, here = where === "mind" ? "your Mind" : chatIds.length > 1 ? "this group" : "this chat"): AskAnswer | null {
  const now = ctx.now ?? Date.now();
  const inMind = where === "mind";
  const asked = read(question, ctx, inMind, now);
  const { who, topics, form } = asked;
  const finder = new Finder(docs);
  const none = (lead: string, hint?: string): AskAnswer => ({ lead, hits: [], sure: false, hint });
  if (!asked.word && !who && !asked.kind && !asked.when && !asked.due && !topics.length && !asked.order && !asked.state && !asked.collection && form !== "agenda" && form !== "howmuch" && !asked.missing) {
    return none("That’s a bit too open to look up.", inMind ? "Say what it’s about, who sent it, or when. For example, “links from last week”." : "Say what it’s about, who said it, or when.");
  }

  const calls = (id?: string) => (id === ctx.me ? "You" : id ? nameOf(id) : "Someone");
  const inWhere = (d: Doc) => (d.collection ? (isUnassigned(d.collection) ? "in Unassigned" : `in ${d.collection.name}`) : null);
  const hit = (d: Doc): AskHit => ({
    key: d.key, block: d.block, message: d.block ? undefined : d.message, name: clip(d.name, 90),
    reason: (d.block ? [
      d.block.kind === "amount" ? `${formatMoney(d.block.amount ?? 0, d.block.currency)}, ${d.block.paid ? "paid" : "not paid yet"}` : null,
      d.who ? `${calls(d.who)} sent it` : "You saved it", shortDay(d.who ? d.at : d.saved, now), inWhere(d),
    ] : [calls(d.who), shortDay(d.at, now), chatIds.length > 1 && d.chat ? chatLabel(d.chat, ctx, nameOf) : null]).filter(Boolean).join(" · "),
  });
  const hits = (list: Found[], n = MAX_HITS) => list.slice(0, n).map((f) => hit(f.doc));
  const title = (d: Doc) => (d.name ? (["note", "quote", "todo", "flashcard"].includes(d.block?.kind ?? "") || (d.kinds.has("message") && !d.card) || /[?!.]$/.test(d.name) ? quoted(d.name, 60) : clip(d.name)) : `a ${NOUN[[...d.kinds][0] ?? "note"][0]}`);
  const the = (d: Doc) => { const t = title(d); return t[0] === "a" && !d.name ? `A${t.slice(1)}` : t; };
  const inIt = asked.collection ? ` in ${isUnassigned(asked.collection) ? "Unassigned" : asked.collection.name}` : "";
  const noCollection = asked.missing ? `There’s no collection called “${asked.missing}”. ` : "";
  const latestAt = (d: Doc) => (inMind && !asked.sentBy ? d.saved : d.at);

  /* What has to be true of it, whatever it's about. */
  const byWho = (d: Doc) => {
    if (!who) return true;
    if (d.who === who.id) return true;
    const first = stem(words(who.name)[0]);
    const named = d.fields.some((f) => f.stems.includes(first));
    return asked.sentBy ? asked.told && topics.length > 0 && named && d.block?.kind === "note" : named || !!d.steps.some((s) => s.by === who.id);
  };
  const ok = (skip: { kind?: boolean; col?: boolean; when?: boolean; state?: boolean; who?: boolean } = {}) => (d: Doc) =>
    (skip.who || byWho(d))
    && (!asked.shelf || d.block?.shelf === asked.shelf)
    && (skip.kind || !asked.kind || d.kinds.has(asked.kind) || (asked.kind === "todo" && d.kinds.has("reminder")))
    && (skip.col || !asked.collection || d.collection?.id === asked.collection.id)
    && (skip.when || ((!asked.when || (latestAt(d) >= asked.when.from && latestAt(d) < asked.when.to) || (asked.sentBy && d.at >= asked.when.from && d.at < asked.when.to))
      && (!asked.due || (!!d.due && d.due >= asked.due.from && d.due < asked.due.to) || d.steps.some((s) => !!s.due && s.due >= asked.due!.from && s.due < asked.due!.to))))
    && (skip.state || !asked.state || asked.kind === "todo" || d.done === undefined || d.steps.length > 0 || (asked.state === "done" ? d.done : !d.done));

  /* ---- What a word means ---- */
  if (asked.word) {
    const want = words(asked.word).filter((w) => !["to", "the", "a", "an", "der", "die", "das"].includes(w)).map(stem);
    const cards = docs.filter((d) => d.block?.kind === "flashcard").map((d) => {
      const side = (s?: string) => { const has = stems(s); const n = want.filter((w) => has.some((h) => h === w || typo(w, h))).length; return want.length && n === want.length ? n / Math.max(1, has.length) + 1 : 0; };
      return { d, f: side(d.block!.title), b: side(d.block!.back) };
    }).filter((x) => x.f || x.b).sort((a, b) => Math.max(b.f, b.b) - Math.max(a.f, a.b));
    if (cards.length) {
      const { d, f, b } = cards[0];
      return { lead: f >= b ? `${quoted(d.block!.title)} means ${stop(quoted(d.block!.back ?? ""))}` : `${quoted(d.block!.back ?? "")} is ${stop(quoted(d.block!.title))}`, hits: cards.slice(0, 3).map((c) => hit(c.d)), sure: true };
    }
  }

  /* ---- Did I do it today: a habit ---- */
  if (inMind && /^\W*(did|have|has) (i|my)\b/.test(asked.text)) {
    const about = words(question).filter((w) => !STOP.has(w) && !["today", "yesterday"].includes(w)).map((w) => ({ stem: stem(w) }));
    const [h] = about.length ? finder.search(about, (d) => d.block?.kind === "habit") : [];
    if (h && finder.score(h.doc, about).hit >= Math.min(2, about.length)) {
      const days = new Set(h.doc.block!.days ?? []);
      let run = 0;
      for (let i = days.has(dayKey(now)) ? 0 : 1; days.has(dayKey(midnight(now, -i))); i++) run++;
      const day = asked.when?.label === "yesterday" ? midnight(now, -1) : now;
      return { lead: `${days.has(dayKey(day)) ? "Yes" : `Not ${day === now ? "yet today" : "yesterday"}`}. ${run ? `You’re on ${many(run, ["day", "days"])} in a row.` : "No days in a row yet."}`, hits: [hit(h.doc)], sure: true, full: true };
    }
  }

  /* ---- Money ---- */
  if (form === "howmuch" || (asked.kind === "amount" && asked.state === "open") || (!inMind && form === "who" && /\b(owe|owes|paid|pay)\b/.test(asked.text))) {
    if (inMind) {
      const f = finder.search(topics, (d) => ok({ state: true })(d) && d.block?.kind === "amount").map((r) => r.doc);
      if (f.length) {
        const sum = (list: Doc[]) => {
          const by = new Map<string, number>();
          for (const { block: b } of list) by.set(b!.currency ?? "EUR", (by.get(b!.currency ?? "EUR") ?? 0) + (b!.amount ?? 0));
          return joined([...by].map(([c, n]) => formatMoney(Math.round(n * 100) / 100, c)));
        };
        const done = f.filter((d) => d.block!.paid);
        const open = f.filter((d) => !d.block!.paid);
        const over = (n: number) => (n === 1 ? "one amount" : `${n} amounts`);
        const unpaid = /\b(unpaid|owe|owed|not paid|to pay)\b/.test(asked.text) || asked.state === "open";
        const paid = !unpaid && /\b(paid|spend|spent)\b/.test(asked.text);
        const lead = paid ? (done.length ? `${sum(done)} is marked paid, from ${over(done.length)}.${open.length ? ` Another ${sum(open)} isn’t paid yet.` : ""}` : `Nothing is marked paid. ${sum(open)} isn’t paid yet.`)
          : unpaid ? (open.length ? `${sum(open)} isn’t paid yet, from ${over(open.length)}.` : `Nothing left to pay. ${sum(done)} is marked paid.`)
          : `${sum(f)}, from ${over(f.length)}.`;
        const shown = paid && done.length ? [...done, ...open] : unpaid && open.length ? open : f;
        return { lead, hits: shown.map(hit), sure: true };
      }
    }
    if (!inMind || strict || !topics.length) {
      const chats = ctx.chats.filter((c) => chatIds.includes(c.id));
      const open = [...openAll({ chats, messages: ctx.messages }, ctx.me)].flatMap(([id, list]) => list.map((o) => ({ id, o }))).filter(({ id, o }) => (!who || id === who.id) && o.net !== 0);
      const about = topics.length ? open.map(({ id, o }) => ({ id, o: { ...o, lines: o.lines.filter((l) => topics.some((t) => stems(l.title).some((s) => likeness(t.stem, s) > .6))) } })).filter(({ o }) => o.lines.length) : open;
      const iOwe = /\bi (still )?owe\b|\bdo i\b/.test(asked.text) && !/\bowes? me\b/.test(asked.text);
      const meOwed = /\bowes? me\b|\bowed\b|\bi get\b/.test(asked.text);
      const list = about.filter(({ o }) => (iOwe ? o.net > 0 : meOwed ? o.net < 0 : true));
      if (list.length) {
        const by = new Map<string, string[]>();
        for (const { id, o } of list) { const k = o.net > 0 ? `you owe ${nameOf(id)}` : `${nameOf(id)} owes you`; by.set(k, [...(by.get(k) ?? []), formatMoney(Math.abs(o.net) / 100, o.currency)]); }
        const parts = [...by].map(([k, amounts]) => `${k} ${joined(amounts)}`);
        const from = new Set<string>();
        const lines = list.flatMap(({ o }) => o.lines).filter((l) => (from.has(l.message.id) ? false : (from.add(l.message.id), true)));
        const lead = `${joined(parts)}.`;
        return { lead: lead[0].toUpperCase() + lead.slice(1), hits: lines.slice(0, MAX_HITS).map((l) => hit(messageDoc(l.message, l.chat, nameOf))), sure: true };
      }
      if (iOwe || meOwed || !topics.length) return none(iOwe ? `You don’t owe ${who ? who.name : "anyone"} anything${inMind ? "" : " here"}.` : meOwed ? `Nobody owes you anything${inMind ? "" : " here"}.` : `There are no amounts in ${here}.`);
    }
  }

  /* ---- When it is ---- */
  if (form === "when") {
    const birthday = topics.some(isBirthday);
    /** Whose birthday a line is about. */
    const whose = (d: Doc, line: string): string | undefined => {
      const l = plain(line);
      if (/\bmy (\d+(st|nd|rd|th) )?(birthday|bday)\b|\bi('m| am) turning\b|\bi was born\b/.test(l) && d.who) return d.who;
      const other = ctx.people.find((p) => stems(line).includes(stem(words(p.name)[0])));
      return other?.id ?? (/\byour birthday\b/.test(l) ? undefined : d.block || d.card ? undefined : "?");
    };
    const options: { d: Doc; day: Named; score: number; birthday: boolean; line?: string }[] = [];
    for (const f of finder.search(topics, (d) => ok({ kind: true, state: true })(d) || (!!who && birthday && ok({ kind: true, state: true })({ ...d, who: who.id })))) {
      const d = f.doc;
      const isBday = birthday && finder.score(d, topics.filter(isBirthday)).hit > 0;
      if (birthday && !isBday) continue;
      if (d.due && (d.card?.type !== "checklist")) {
        const owner = isBday && who ? whose(d, `${d.name} ${d.lines.join(" ")}`) : undefined;
        if (!(isBday && who && owner && owner !== who.id)) options.push({ d, day: { at: d.due, clock: d.block?.kind !== "date" && d.card?.type !== "plan" }, score: f.score + 2 + (f.full ? 2 : 0), birthday: isBday });
        // A plan's own stops have their day and time.
        if (d.card?.type === "plan") for (const day of d.card.days) for (const s of day.stops) {
          const has = stems(s.title, s.place);
          const like = Math.max(0, ...topics.flatMap((t) => has.map((h) => likeness(t.stem, h))));
          if (like >= .7) options.push({ d, day: { at: s.at === null ? day.date : s.at > 1e6 ? s.at : day.date + s.at * 60_000, clock: s.at !== null }, score: f.score + (like >= .9 ? 6 : 2), birthday: false, line: s.title });
        }
        continue;
      }
      for (const s of d.steps) if (s.due && topics.every((t) => stems(s.text).some((h) => likeness(t.stem, h) >= .7))) options.push({ d, day: { at: s.due, clock: false }, score: f.score + 2, birthday: false, line: s.text });
      // A day in passing answers only what was asked in full.
      if (!f.full) continue;
      const text = d.lines.length ? d.lines : [d.name];
      for (const line of text) {
        const day = dayIn(line, d.at, now, isBday);
        if (!day) continue;
        const owner = isBday && who ? whose(d, text.join(" ")) : undefined;
        if (isBday && who && owner !== undefined && owner !== who.id) continue;
        options.push({ d, day, score: f.score + 1 + (f.full ? 1 : 0), birthday: isBday, line });
        break;
      }
    }
    // The same thing twice: the one that's still to come, then what was said last.
    options.sort((a, b) => (Math.abs(b.score - a.score) > Math.max(a.score, b.score) * .3 ? b.score - a.score : Number(b.day.at >= midnight(now)) - Number(a.day.at >= midnight(now)) || b.score - a.score || b.d.at - a.d.at));
    const top = options[0];
    // "What time is standup": a poll about exactly that beats a day about something like it.
    const about = finder.search(topics, ok({ kind: true, state: true }))[0];
    const polled = about?.doc.card?.type === "poll" && about.exact && (!top || !finder.score(top.d, topics).exact);
    if (top && !polled) {
      const { d, day } = top;
      const past = day.at < now && daysTo(day.at, now) <= 0 && !(daysTo(day.at, now) === 0 && !day.clock);
      const be = past ? "was" : "is";
      const long = /\bhow (long|many|soon)\b/.test(asked.text);
      const n = daysTo(day.at, now);
      const subject = top.birthday ? `${who ? (who.id === ctx.me ? "Your" : `${who.name}’s`) : d.who && plain(top.line ?? "").includes("my ") ? `${calls(d.who)}’s` : "The"} birthday` : top.line && d.due === undefined && !d.steps.length ? null : top.line && (d.card?.type === "plan" || d.steps.length) ? top.line : the(d);
      const lead = subject
        ? `${subject} ${be} ${long && n > 1 ? `in ${n} days, ` : ""}${longDay(day.at, now, day.clock)}${d.place && d.card?.type === "event" ? `, at ${d.place}` : ""}.${long ? "" : away(day.at, now)}`
        : `${longDay(day.at, now, day.clock)[0].toUpperCase()}${longDay(day.at, now, day.clock).slice(1)}.${away(day.at, now)}`;
      const seen = new Set<string>();
      return { lead, hits: options.filter((o) => o.score >= top.score * .6 && (seen.has(o.d.same) ? false : (seen.add(o.d.same), true))).slice(0, 3).map((o) => hit(o.d)), sure: true };
    }
    if (birthday && !polled) return none(who ? `${here[0].toUpperCase()}${here.slice(1)} ${/chats$/.test(here) ? "don’t" : "doesn’t"} say when ${who.id === ctx.me ? "your" : `${who.name}’s`} birthday is.` : `There’s no birthday in ${here}.`, "Once someone mentions the day, or you save it as a date, it’s found.");
  }

  /* ---- What's left, what's coming up ---- */
  const stepLines = (list: Doc[], want: "open" | "done"): AskLine[] => list.flatMap((d) => {
    const mine = (by?: string | null) => (who && d.card?.type === "project" ? by === who.id : true);
    const base = { block: d.block, message: d.block ? undefined : d.message };
    if (d.steps.length) {
      const inWin = (s: Doc["steps"][number]) => !asked.due || (!!s.due && s.due >= asked.due.from && s.due < asked.due.to);
      const overdue = (s: Doc["steps"][number]) => asked.state !== "overdue" || (!!s.due && s.due < midnight(now));
      return d.steps.filter((s) => s.done === (want === "done") && mine(s.by) && inWin(s) && overdue(s)).map((s) => ({
        ...base, key: `${d.key}:${s.id}`, text: s.text, done: s.done,
        sub: [d.name, s.done && s.by ? `${calls(s.by)} did it` : !s.done && d.card?.type === "project" && s.by ? calls(s.by) : null, s.due ? shortDay(s.due, now) : null].filter(Boolean).join(" · "),
      }));
    }
    if (d.done === undefined || !!d.done !== (want === "done")) return [];
    if (asked.state === "overdue" && !(d.due && d.due < now)) return [];
    return [{ ...base, key: d.key, text: d.name, done: !!d.done, sub: [d.due ? `${longDay(d.due, now, true).replace(/^on /, "")}` : null, inWhere(d), !d.block && d.who ? calls(d.who) : null].filter(Boolean).map((x) => String(x)[0].toUpperCase() + String(x).slice(1)).join(" · ") }];
  });
  const tasky = asked.kind === "todo" || asked.kind === "reminder" || (asked.state && !asked.kind && form !== "yesno" && form !== "who" && form !== "howmuch");
  if (tasky && !asked.order && form !== "where") {
    const want = asked.state === "done" ? "done" : "open";
    const isTask = (d: Doc) => (asked.kind === "reminder" ? d.kinds.has("reminder") : d.kinds.has("todo") || d.kinds.has("reminder"));
    const pool = (col: boolean) => finder.search(topics, (d) => ok({ kind: true, state: true, col })(d) && isTask(d)).map((f) => f.doc);
    let list = pool(false);
    let elsewhere = false;
    // Its name says it all ("the launch checklist"): that one, not everything about launches.
    const named = words(question).filter((w) => KIND_OF_WORD.get(w) === asked.kind).map(stem);
    const called = (extra: string[]) => list.filter((d) => { const n = stems(d.name); return topics.length > 0 && [...topics.map((t) => t.stem), ...extra].every((t) => n.some((s) => likeness(t, s) >= .9)); });
    for (const only of [called(named), called([])]) if (only.length && only.some((d) => d.steps.length)) { list = only; break; }
    if (!list.length && asked.collection) { list = pool(true); elsewhere = list.length > 0; }
    // Asked about one step ("the kitchen"): that step, not the whole list it's in.
    let lines = stepLines(list, want);
    if (topics.length) {
      const exact = lines.filter((l) => topics.every((t) => stems(l.text).some((s) => (finder.words(t.stem).get(s) ?? 0) >= .6)));
      if (exact.length && !list.some((d) => finder.score({ ...d, fields: d.fields.slice(0, 2) }, topics).full && d.steps.length)) lines = exact;
    }
    if (lines.length || list.length) {
      const total = lines.length;
      const about = asked.due ? ` ${asked.due.label}` : "";
      const one = !elsewhere && list.length === 1 && list[0].steps.length ? ` on ${title(list[0])}` : elsewhere ? "" : inIt;
      const other = stepLines(list, want === "open" ? "done" : "open").length;
      const noun = asked.kind === "reminder" ? NOUN.reminder : (["thing", "things"] as const);
      const lead = total
        ? asked.state === "overdue" ? `${many(total, noun)} ${total === 1 ? "is" : "are"} overdue${one}.` : want === "open" ? `${many(total, noun)} left to do${one}${about}.` : `${many(total, noun)} done${one}${about}.`
        : asked.state === "overdue" ? `Nothing is overdue${inIt}.` : want === "open" ? `Nothing left to do${one}${about}.` : `Nothing is done yet${one}${about}.`;
      const shown = lines.slice(0, Math.min(asked.take && form !== "count" ? asked.take : MAX_LINES, MAX_LINES));
      return {
        lead: `${noCollection}${elsewhere ? `Nothing like that${inIt}, but ` : ""}${elsewhere ? lead[0].toLowerCase() + lead.slice(1) : lead}`, hits: total || asked.state === "overdue" ? [] : list.slice(0, 2).map(hit), lines: shown, sure: true,
        hint: total > shown.length ? `Showing ${shown.length} of ${total}.` : other && want === "open" && list.length === 1 ? `${other} already done.` : undefined,
      };
    }
    if (!topics.length) return none(asked.state === "overdue" ? `Nothing is overdue${inIt}.` : `Nothing ${want === "open" ? "left to do" : "done"}${inIt}${asked.due ? ` ${asked.due.label}` : ""}.`);
  }
  if ((form === "agenda" || asked.due || asked.order === "next") && !(form === "yesno" && topics.length)) {
    const list = finder.search(topics, (d) => ok({ kind: !asked.kind })(d) && !!d.due && !d.done && (!!asked.due || d.due >= midnight(now)) && d.kinds.has("amount") === (asked.kind === "amount")).map((f) => f.doc).sort((a, b) => a.due! - b.due!);
    if (list.length) {
      const only = asked.order === "next" && !asked.take ? list.slice(0, 1) : list.slice(0, asked.take ?? MAX_LINES);
      const first = list[0];
      const time = first.block?.kind !== "date" && first.card?.type !== "plan";
      const lead = asked.order === "next" || (form === "agenda" && !asked.due) ? `Next is ${stop(title(first))} It’s ${longDay(first.due!, now, time)}${first.place && first.card?.type === "event" ? `, at ${first.place}` : ""}.` : `${many(list.length, ["thing", "things"])} ${asked.due?.label ?? "coming up"}${inIt}.`;
      return {
        lead, sure: true, hits: only.length === 1 ? [hit(first)] : [],
        lines: only.length === 1 ? undefined : only.map((d) => ({ key: d.key, block: d.block, message: d.block ? undefined : d.message, text: d.name, sub: [longDay(d.due!, now, d.block?.kind !== "date" && d.card?.type !== "plan").replace(/^on /, ""), d.place, inWhere(d)?.replace(/^in /, "")].filter(Boolean).map((x) => String(x)[0].toUpperCase() + String(x).slice(1)).join(" · ") })),
      };
    }
    if (asked.due && !topics.length) return none(`Nothing ${asked.due.label}${inIt}.`);
    if (form === "agenda" && !topics.length) return none(`Nothing coming up${inIt}.`);
  }

  /* ---- The search itself, letting go of one thing at a time ---- */
  let note = "";
  let share = strict ? .6 : .5;
  if (who && birthdayless(topics)) share = .5;
  let found = finder.search(topics, ok(), share, asked.voiced);
  if (asked.voiced) { const said = found.filter((f) => !f.doc.card && f.doc.message); if (said.length) found = said; }
  if (asked.told && who && /\bask(ed|s)?\b/.test(asked.text)) { const put = found.filter((f) => f.doc.asks && f.doc.who === who.id); if (put.length) found = put; }
  if (asked.told && !topics.length) { const spoke = found.filter((f) => !f.doc.card && f.doc.lines.length); if (spoke.length) found = spoke; }
  // What they said themselves, before what only mentions them.
  if (who) found = found.map((f) => ({ ...f, score: f.score * (f.doc.who === who.id ? 1.4 : 1) * (asked.told && f.exact && f.doc.message && !f.doc.card && !f.doc.block ? 1.6 : 1) })).sort((a, b) => b.score - a.score || b.doc.at - a.doc.at);
  let loose = false;
  const inside = () => (asked.collection ? ` in ${asked.collection.name}` : "");
  const tryWithout = (o: Parameters<typeof ok>[0], say: string) => { if (!found.length) { found = finder.search(topics, ok(o), share); if (found.length) { note = say; loose = true; } } };
  if (asked.collection && topics.length) tryWithout({ col: true }, `Nothing like that${inside()}, but there’s this: `);
  if (!found.length && asked.kind && asked.kindWord && topics.length) {
    // "Record the demo video": the word was part of what it's about.
    const more = finder.search([...topics, { stem: stem(asked.kindWord) }], ok({ kind: true }), share).filter((f) => f.full);
    if (more.length) { found = more; topics.push({ stem: stem(asked.kindWord) }); asked.kind = undefined; }
  }
  if (asked.kind && (topics.length || asked.collection || who)) tryWithout({ kind: true }, `No ${NOUN[asked.kind][1]} match, but this is close: `);
  if (!found.length && (asked.when || asked.due) && topics.length) {
    // "Lunch on Friday": it says Friday itself.
    const day = stem(words((asked.when ?? asked.due)!.label).at(-1)!);
    const more = finder.search(topics, (d) => ok({ when: true })(d) && d.fields.some((f) => f.stems.includes(day)), share);
    if (more.length) found = more;
  }
  if ((asked.when || asked.due) && topics.length) tryWithout({ when: true }, `Nothing from ${(asked.when ?? asked.due)!.label.replace(/^(on|in) /, "")}, but there’s this: `);
  if (asked.state && topics.length) tryWithout({ state: true }, "");
  if (who && topics.length && !strict) tryWithout({ who: true }, `Nothing from ${who.name} about that, but there’s this: `);
  if (!found.length && asked.collection && topics.length === 0 && !asked.kind) return none(`${asked.collection.name} is empty.`);
  if (!found.length) {
    const from = who && asked.sentBy ? ` from ${who.id === ctx.me ? "you" : who.name}` : "";
    const unknown = topics.filter((t) => !finder.knows(t.stem)).length;
    return none(
      `${noCollection}${asked.kind && !topics.length ? `No ${NOUN[asked.kind][1]}${from}${inIt || ` in ${here}`}.` : `Nothing${from}${inIt} in ${here} matches.`}`,
      asked.when ? `Try it without “${asked.when.label.replace(/^(in|on|since) /, "")}”, or use another word for it.`
        : unknown ? "Try another word for it, or say who sent it." : "Try fewer words, or say who sent it.",
    );
  }
  const top = found[0].doc;
  const missed = topics.filter((t) => !t.soft && !finder.knows(t.stem)).map((t) => words(question).find((w) => stem(w) === t.stem) ?? t.stem);
  if (!note && missed.length && !found[0].full) { note = `Nothing says “${missed.join(" ")}”, but this is close: `; loose = true; }
  const say = (lead: string, h: AskHit[], more: Partial<AskAnswer> = {}): AskAnswer => ({ lead: `${noCollection}${note}${lead}`, hits: h, sure: !loose, full: found[0].full && !loose && (form !== "when" || found[0].doc.card?.type === "poll"), ...more });

  /* ---- How many ---- */
  if (form === "count") {
    // Counting is exact: only what has all of it.
    const list = found.filter((f) => f.full && (!topics.length || f.score >= found[0].score * .35));
    const noun = asked.kind ? NOUN[asked.kind] : (["thing", "things"] as const);
    const about = topics.length ? ` for “${topics.map((t) => words(question).find((w) => stem(w) === t.stem) ?? t.stem).join(" ")}”` : "";
    return say(`${many(list.length, noun)}${about}${inIt}${asked.when ? ` ${asked.when.label.startsWith("last") || asked.when.label.startsWith("this") ? `from ${asked.when.label}` : asked.when.label}` : ""}.`, hits(list), { hint: list.length > MAX_HITS ? `Here are ${MAX_HITS} of them.` : undefined });
  }

  /* ---- The latest, the first ---- */
  if (asked.order === "latest" || asked.order === "first") {
    const good = found.filter((f) => !topics.length || (f.full && f.score >= found[0].score * .5));
    const soft = topics.filter((t) => t.soft);
    const pool = good.length ? good : found;
    const within = soft.length ? pool.filter((f) => soft.every((t) => finder.score(f.doc, [{ stem: t.stem }]).hit)) : pool;
    const list = (within.length ? within : pool).map((f) => f.doc).sort((a, b) => (asked.order === "latest" ? latestAt(b) - latestAt(a) : latestAt(a) - latestAt(b))).slice(asked.skip ?? 0);
    if (list.length) {
      const d = list[0];
      if (asked.take && asked.take > 1) {
        const some = list.slice(0, Math.min(asked.take, 10));
        return say(`${asked.order === "latest" ? "The latest" : "The first"} ${many(some.length, asked.kind ? NOUN[asked.kind] : ["thing", "things"])}${inIt}.`, some.map(hit));
      }
      const what = topics.find((t) => ["verb", "noun"].includes(t.stem))?.stem ?? (asked.kind ? NOUN[asked.kind][0] : topics.filter((t) => !t.soft).map((t) => words(question).find((w) => stem(w) === t.stem) ?? t.stem).join(" ") || "thing");
      const verb = inMind && !asked.sentBy ? `you saved${inIt ? ` to ${isUnassigned(asked.collection) ? "Unassigned" : asked.collection!.name}` : ""}` : `${who ? (who.id === ctx.me ? "you" : who.name) : "anyone"} sent`;
      const extra = d.block?.kind === "flashcard" && d.block.back ? ` It means ${stop(quoted(d.block.back))}` : "";
      if (d.message && !d.card && !d.lines.length && !d.block) return say(`${calls(d.who)} sent ${d.name === "Photo" || d.name === "Video" || d.name === "Voice message" ? `a ${d.name.toLowerCase()}` : d.name} ${longDay(d.at, now)}.`, list.slice(0, 3).map(hit));
      const body = !d.card && d.message && !d.block ? quoted(d.lines.join(" ") || d.name, 110) : title(d);
      return say(`The ${asked.skip ? "one before the last" : asked.order === "latest" ? "last" : "first"} ${what} ${verb} ${asked.skip ? "is" : "is"} ${stop(body)}${extra || ` ${inMind && !asked.sentBy ? "You saved it" : !d.who || d.who === ctx.me ? "You sent it" : `${nameOf(d.who)} sent it`} ${longDay(latestAt(d), now)}.`}`, list.slice(0, 3).map(hit));
    }
  }

  /* ---- What's in it ---- */
  if (!topics.length && asked.collection && !asked.kind && !asked.when && !asked.state && !who) {
    const count = new Map<Kind, number>();
    for (const { doc } of found) { const k = (doc.block && BLOCK_KIND[doc.block.kind]) ?? "message"; count.set(k, (count.get(k) ?? 0) + 1); }
    const parts = [...count].sort((a, b) => b[1] - a[1]);
    const open = stepLines(found.map((f) => f.doc).filter((d) => d.kinds.has("todo") || d.kinds.has("reminder")), "open").length;
    const newest = [...found].sort((a, b) => b.doc.saved - a.doc.saved);
    return say(`${asked.collection.name} has ${many(found.length, ["item", "items"])}: ${joined(parts.slice(0, 4).map(([k, n]) => many(n, k === "message" ? ["saved message", "saved messages"] : NOUN[k])).concat(parts.length > 4 ? ["more"] : []))}.${open ? ` ${many(open, ["thing is", "things are"])} still open.` : ""}`, hits(newest, 4));
  }

  // Its question comes along with an answer, not beside it.
  const near = (topics.length || who ? found.filter((f) => f.score >= found[0].score * .45) : found).filter((f, i) => i === 0 || !f.doc.asks || top.asks);
  const clear = near.length === 1 || (!!topics.length && found[0].exact && !near[1]?.exact) || (topics.length > 0 && found[0].full && found[0].score >= (near[1]?.score ?? 0) * 1.35);
  const step = found.slice(0, 8).flatMap((f) => f.doc.steps.map((s) => ({ ...s, doc: f.doc }))).map((s) => ({ s, n: topics.filter((t) => stems(s.text).some((h) => (finder.words(t.stem).get(h) ?? 0) >= .6)).length })).sort((a, b) => b.n - a.n)[0];
  const onStep = step && topics.length > 0 && step.n >= (form === "yesno" ? topics.filter((t) => !t.soft).length || 1 : Math.max(1, Math.ceil(topics.length / 2))) ? step.s : undefined;

  /* ---- "Is launch week finished": the whole list ---- */
  if (form === "yesno" && asked.state && topics.length) {
    const whole = found.find((f) => f.doc.steps.length && topics.every((t) => stems(f.doc.name).some((s) => likeness(t.stem, s) >= .9)))?.doc;
    if (whole) {
      const left = whole.steps.filter((s) => !s.done).length;
      return say(left ? `Not yet. ${left} of ${many(whole.steps.length, ["thing", "things"])} on ${title(whole)} ${left === 1 ? "is" : "are"} left.` : `Yes, everything on ${title(whole)} is done.`, left ? [] : [hit(whole)], { lines: left ? stepLines([whole], "open").slice(0, MAX_LINES) : undefined });
    }
  }

  /* ---- Is it done, who did it ---- */
  if (onStep && !asked.voiced && (form === "yesno" || form === "who" || asked.state)) {
    const s = onStep;
    const from = [hit(onStep.doc)];
    if (form === "who") return say(s.by ? (s.done ? `${calls(s.by)} did ${stop(quoted(s.text))}` : `${calls(s.by)} ${s.by === ctx.me ? "have" : "has"} ${stop(quoted(s.text))}`) : `Nobody yet: ${stop(quoted(s.text))}`, from);
    return say(s.done ? `Yes, ${quoted(s.text)} is done${s.by ? `, by ${s.by === ctx.me ? "you" : nameOf(s.by)}` : ""}.` : `Not yet: ${quoted(s.text)} is still open.`, from);
  }

  /* ---- What a poll came to ---- */
  const poll = found.find((f, i) => f.doc.card?.type === "poll" && (i === 0 || (f.exact && f.score >= found[0].score * .75)))?.doc;
  if (poll?.card?.type === "poll" && !asked.told && !asked.voiced) {
    const c = poll.card;
    const ranked = [...c.options].sort((a, b) => b.votes.length - a.votes.length);
    const votes = ranked.reduce((n, o) => n + o.votes.length, 0);
    const closed = !!c.closedAt || c.closesAt < now;
    const tie = ranked[1] && ranked[1].votes.length === ranked[0].votes.length;
    if (form === "who" && !c.anonymous) {
      const voted = c.options.find((o) => topics.some((t) => stems(o.label).some((s) => likeness(t.stem, s) >= .7) && !stems(c.question).includes(t.stem)));
      const ids = voted ? voted.votes : [...new Set(c.options.flatMap((o) => o.votes))];
      return say(ids.length ? `${joined(ids.map(calls))} voted${voted ? ` for ${quoted(voted.label)}` : ""}.` : `Nobody voted${voted ? ` for ${quoted(voted.label)}` : ""} yet.`, [hit(poll)]);
    }
    if (votes) return say(tie ? `It’s a tie between ${quoted(ranked[0].label)} and ${quoted(ranked[1].label)}${closed ? "" : " so far"}.` : closed ? `${quoted(ranked[0].label)} won, with ${ranked[0].votes.length} of ${many(votes, ["vote", "votes"])}.` : `${quoted(ranked[0].label)} is ahead, with ${ranked[0].votes.length} of ${many(votes, ["vote", "votes"])} so far.`, [hit(poll)]);
  }

  /* ---- Who ---- */
  if (form === "who" && (clear || asked.voiced || top.card?.type === "event")) {
    const c = top.card;
    if (c?.type === "event" || c?.type === "plan") {
      const going = Object.entries(c.rsvps).filter(([, v]) => v === "going").map(([id]) => calls(id));
      return say(going.length ? `${joined(going)} ${going.length === 1 && going[0] !== "You" ? "is" : "are"} going to ${top.name}.` : `Nobody has said they’re going to ${top.name} yet.`, [hit(top)]);
    }
    if (top.block?.kind === "book" && top.block.source) return say(`${top.block.source} wrote ${title(top)}.`, [hit(top)]);
    if (top.who) return say(`${calls(top.who)}${c || top.block ? ` sent ${stop(title(top))}` : `: ${quoted(top.lines.join(" ") || top.name, 120)}`}`, hits(near, 3));
  }
  /* ---- Where ---- */
  if (form === "where" && (clear || top.place)) {
    if (top.place && !/\b(save|saved|put|keep|kept)\b/.test(asked.text)) return say(`${top.card?.type === "location" ? "It’s at" : `${the(top)} is at`} ${top.place}.`, [hit(top)]);
    if (top.collection) return say(`${the(top)} is ${inWhere(top)}.`, hits(near, 3));
  }

  /* ---- How far along ---- */
  if (clear && top.block?.kind === "progress" && top.block.total) {
    const b = top.block;
    return say(`${title(top)}: ${b.value ?? 0} of ${b.total}${b.unit ? ` ${b.unit}` : ""}, ${Math.round(((b.value ?? 0) / b.total!) * 100)}%.`, [hit(top)]);
  }
  if (clear && top.block?.kind === "habit") {
    const days = new Set(top.block.days ?? []);
    let run = 0;
    for (let i = days.has(dayKey(now)) ? 0 : 1; days.has(dayKey(midnight(now, -i))); i++) run++;
    return say(`${days.has(dayKey(now)) ? "Done today" : "Not yet today"}${run ? `, ${many(run, ["day", "days"])} in a row` : ""}: ${stop(title(top))}`, [hit(top)]);
  }

  /* ---- What somebody said, or what a note says ---- */
  const best = (d: Doc) => {
    const ranked = d.lines.map((l, i) => ({ l, i, n: topics.reduce((n, t) => n + Math.max(0, ...stems(l).map((s) => (finder.words(t.stem).get(s) ?? 0) ** 2)), 0) })).sort((a, b) => b.n - a.n || a.i - b.i);
    const at = ranked[0]?.i ?? 0;
    // A line of its own says little ("For Vienna: Café Sperl."): the next one comes along.
    return d.lines.slice(at, at + (d.lines[at]?.length < 70 ? 2 : 1)).join(" ");
  };
  const speaks = !top.card && !!top.message && !top.block;
  const spoken = !!top.lines.length && (clear || asked.told || asked.voiced || (form === "yesno" && !!top.answers) || near.every((f) => f.doc.message && !f.doc.card && !f.doc.block));
  if (asked.told && top.block?.kind === "note" && !loose) return say(top.block.body ? `Your note ${title(top)} says: ${stop(clip(best({ ...top, lines: top.lines.slice(1) }), 200))}` : `It’s in your note ${stop(title(top))}`, hits(near));
  if (clear && top.card?.type === "plan" && topics.length && !loose) return say(stop(best({ ...top, lines: top.lines.map((l) => l.padEnd(70)) }).trim()), [hit(top)]);
  if (asked.told && !topics.length && who && speaks && top.lines.length) return say(`${calls(top.who)} ${top.asks ? "asked" : "said"} ${stop(quoted(top.lines.join(" "), 160))}`, hits(near));
  if (spoken && speaks) return say(`${calls(top.who)} said ${stop(quoted(best(top), 160))}`, hits(near, asked.told ? MAX_HITS : 3));
  if (clear && top.block?.kind === "note" && top.block.body && !loose) return say(stop(clip(sentences(top.block.body).length > 2 ? best(top) : top.block.body.replace(/\s+/g, " "), 200)), hits(near, 3));
  if (clear && top.block?.kind === "flashcard" && !loose) return say(`${quoted(top.name)} means ${stop(quoted(top.block.back ?? ""))}`, hits(near, 3));
  if (clear && top.card?.type === "event" && !loose) return say(`${top.name} is ${longDay(top.due!, now, true)}${top.place ? `, at ${top.place}` : ""}.`, [hit(top)]);

  const n = near.length;
  const noun = asked.kind && !loose ? NOUN[asked.kind] : (["thing", "things"] as const);
  if (form === "yesno" && !loose && found[0].full) return say(`Yes, ${many(n, noun)}${n > MAX_HITS ? `. These ${MAX_HITS} fit best` : ""}.`, hits(near));
  if (loose) return say(note ? `${title(top)}.`.replace(/([.!?…])”\.$/, "$1”") : `This is close: ${stop(title(top))}`, hits(near, 3));
  if (clear) return say(`It’s ${topics.length ? "probably " : ""}${stop(title(top))}`, hits(near));
  const sorted = topics.length ? near : [...near].sort((a, b) => latestAt(b.doc) - latestAt(a.doc));
  return say(`Found ${many(n, noun)}${who && asked.sentBy ? ` from ${who.id === ctx.me ? "you" : who.name}` : ""}${inIt}${asked.when ? `, ${asked.when.label}` : ""}.${n > MAX_HITS ? (topics.length ? ` These ${MAX_HITS} fit best.` : ` Here are the latest ${MAX_HITS}.`) : ""}`, hits(sorted), { sure: false });
}
const birthdayless = (t: Topic[]) => !t.some(isBirthday);

/* ---------------------------------------------------------------------------
   What's in the way: "Is anything blocking Charles?"
--------------------------------------------------------------------------- */

const IN_THE_WAY = /\b(blockers?|blocking|blocked|blocks|stuck|held up|on hold|in the way|(hold|holding|held) .{0,24}\b(up|back)|(stopping|preventing|delaying)|slowing .{0,24}\bdown|waiting (on|for))\b/;
const NOT_ABOUT_WORK = /\b(did|do|can|should|how) i (un)?block\b|\bblocked (people|contacts|users|list)\b|\bcalendar\b/;
/** Said and it's fine: "no blockers for now", "that unblocks the build", "nothing's holding us up". */
const CLEAR = /\b(no|zero|without|0) ((more|current|new|real|big|major|other|open) )*(blockers?|blocks?)\b|\bnothing( is|'s|s)?( really| currently)? (blocking|holding|stopping|in (the|my|our) way|stuck)\b|\b(not|isn'?t|aren'?t|no longer|never|wasn'?t)( really| currently| being)? (blocked|blocking|stuck|held up|on hold|waiting (on|for))\b|\bunblock(s|ed)\b|\b(blockers?|blocks?) (is|are|has been|have been|got|was|were)( all| now)? (gone|fixed|solved|resolved|cleared|sorted)\b|\b(fixed|solved|resolved|cleared|sorted|removed) (the|that|my|our|all|every) ([\p{L}]+ )?blockers?\b/u;
const BLOCKED = /\b(blocked|blocking|blockers?|stuck|held up|on hold)\b|\b(holding|slowing) (me|us|them|him|her|it|this|that|things|everything|everyone)( all)? (up|back|down)\b|\bin (the|my|our) way\b|\b(?<!can't |cant |cannot )wait(ing)? (on|for)\b|\bdepends on\b|\bunblock\b|\bcan'?t (start|continue|move|ship|go|finish|build|merge|send|launch|test|do)\b.*\b(until|till|without|before|yet)\b/;
const NOPE = /^(no|nope|nah|none|nothing|not (really|right now|at the moment|today|yet|for now)|all (good|clear|fine)|we'?re (good|fine)|i'?m (good|fine))\b/;

/** Finds what people last said about being held up, and tells "I'm stuck" from "no blockers for now". Null: that isn't the question. */
function inTheWay(question: string, ctx: AskContext, docs: Doc[], nameOf: (id: string) => string, chatIds: string[], here: string): AskAnswer | null {
  const q = plain(question);
  if (!IN_THE_WAY.test(q) || NOT_ABOUT_WORK.test(q)) return null;
  const now = ctx.now ?? Date.now();
  const asked = read(question, ctx, false, now);
  // "Am I blocking anyone?", "who's waiting on me?": the other way round.
  const onMe = /\bam i (blocking|holding|stopping|in)\b|\bi'?m blocking\b|\bwaiting (on|for) me\b|\bblocked (by|on) me\b/.test(q);
  const me = !onMe && !asked.who && /\b(blocking|stopping|holding|slowing|delaying|preventing) me\b|\bin my way\b|\bam i\b|\bi (am|'m)?\b.*\b(stuck|blocked|waiting)\b|\bmy blockers?\b/.test(q);
  const who = me ? { id: ctx.me, name: "You" } : onMe ? undefined : asked.who;
  const topics = asked.topics.filter((t) => !/^(block|blocker|blocking|blocked|unblock|stuck|hold|holding|held|stop|stopping|way|wait|waiting|prevent|preventing|slow|slowing|delay|delaying|down|team|work|progress|nothing|today|current)$/.test(t.stem));
  const finder = new Finder(docs);
  const names = who ? ctx.people.filter((p) => p.id === who.id).flatMap((p) => [stem(words(p.name)[0]), stem(words(p.fullName)[0])]) : [];

  interface Said { d: Doc; line: string; clear: boolean; task?: boolean }
  const said: Said[] = [];
  for (const d of docs) {
    // A board column called "Blocked", and what's still in it.
    if (d.card?.type === "project") {
      const cols = new Set(d.card.columns.filter((c) => /\b(blocked|on hold|waiting|stuck)\b/i.test(c.name)).map((c) => c.id));
      for (const t of Object.values(d.card.tasks)) if (!t.deleted && cols.has(t.column) && (!who || t.assignee === who.id)) said.push({ d, line: t.title, clear: false, task: true });
      continue;
    }
    if (d.card || d.asks) continue;
    const toBlocker = d.answers !== undefined && docs.some((o) => o.key === d.answers && IN_THE_WAY.test(plain(o.name)));
    for (const line of d.lines) {
      const l = plain(line);
      if (/\?$/.test(l.trim())) continue;
      const clear = CLEAR.test(l) || (toBlocker && NOPE.test(l));
      if (!clear && !BLOCKED.test(l) && !(toBlocker && /^(yes|yeah|yep|still)\b/.test(l))) continue;
      if (onMe && !clear && !/\b(you|your)\b/.test(l)) continue;
      if (onMe && clear) continue;
      if (who) {
        const about = stems(line).some((s) => names.includes(s));
        const two = d.chat?.kind === "dm" && d.chat.memberIds.includes(who.id) && who.id !== ctx.me && clear && !/\b(i|i'm|im|my|me)\b/.test(l);
        // "Charles is blocked by the API" is about Charles; "I'm waiting on Charles" is about whoever wrote it.
        const waiting = about && new RegExp(`(on|for|by|from) (${names.join("|")})\\b`).test(l);
        if (!(d.who === who.id || (about && !waiting) || two)) continue;
      }
      said.push({ d, line: d.lines.length > 1 && line.length < 40 ? d.lines.join(" ") : line, clear });
      break;
    }
  }
  const fits = topics.length ? said.filter((x) => finder.score(x.d, topics).hit > 0) : said;
  fits.sort((a, b) => b.d.at - a.d.at);
  const hit = (d: Doc): AskHit => ({ key: d.key, block: d.block, message: d.block ? undefined : d.message, name: clip(d.name, 90), reason: [d.who ? nameOf2(d.who) : "Your note", shortDay(d.at, now), chatIds.length > 1 && d.chat ? chatLabel(d.chat, ctx, nameOf) : null].filter(Boolean).join(" · ") });
  const nameOf2 = (id: string) => (id === ctx.me ? "You" : nameOf(id));
  const unique = (list: Said[]) => { const seen = new Set<string>(); return list.filter((x) => (seen.has(x.d.same) ? false : (seen.add(x.d.same), true))).slice(0, MAX_HITS).map((x) => hit(x.d)); };
  const spoke = (x: Said) => `${x.d.who ? `${nameOf2(x.d.who)} said` : "Your note says"} ${stop(quoted(x.line, 150)).replace(/\.$/, "")} ${longDay(x.d.at, now)}.`;
  // Still in the way: nobody has said since that it's clear (the same person, or anyone in that chat unblocking it).
  const open = fits.filter((x) => !x.clear && (x.task || !fits.some((o) => o.clear && o.d.at > x.d.at && (o.d.who === x.d.who || o.d.chat?.id === x.d.chat?.id))));
  const about = topics.length ? ` “${topics.map((t) => words(question).find((w) => stem(w) === t.stem) ?? t.stem).join(" ")}”` : "";
  if (open.length) {
    const people = new Set(open.map((x) => x.d.who));
    const lead = open.length === 1 ? (open[0].task ? `${quoted(open[0].line)} is blocked, on ${stop(open[0].d.name)}` : spoke(open[0]))
      : open.every((x) => x.task) ? `${many(open.length, ["task is", "tasks are"])} blocked.` : `${open.length} things${who ? ` for ${who.id === ctx.me ? "you" : who.name}` : people.size > 1 ? `, from ${joined([...people].map((id) => (id ? nameOf2(id) : "you")))}` : ""}. The latest: ${spoke(open[0])}`;
    return { lead, hits: unique(open), sure: true, full: true };
  }
  const clear = fits.find((x) => x.clear);
  if (clear) return { lead: `${who ? `Nothing is blocking ${who.id === ctx.me ? "you" : who.name}, as far as ${here} ${/chats$/.test(here) ? "say" : "says"}.` : about ? `Nothing is blocking${about}, as far as ${here} ${/chats$/.test(here) ? "say" : "says"}.` : `No open blockers in ${here}.`}`, hits: unique([clear]), sure: true, full: true };

  /* Nobody said a word about it: say so, and show what's still open there. */
  const mineOnly = who && docs.filter((d) => d.card?.type === "project").flatMap((d) => d.steps.filter((s) => !s.done && s.by === who.id).map((s) => ({ d, s })));
  const list = topics.length ? docs.filter((d) => d.steps.length && topics.some((t) => stems(d.name).some((s) => likeness(t.stem, s) >= .9))).flatMap((d) => d.steps.filter((s) => !s.done).map((s) => ({ d, s }))) : mineOnly || [];
  const seen = new Set<string>();
  const lines: AskLine[] = list.filter(({ s }) => (seen.has(plain(s.text)) ? false : (seen.add(plain(s.text)), true))).slice(0, 5).map(({ d, s }) => ({ key: `${d.key}:${s.id}`, text: s.text, sub: [d.name, s.due ? shortDay(s.due, now) : null].filter(Boolean).join(" · "), done: false, block: d.block, message: d.block ? undefined : d.message }));
  return {
    lead: onMe ? `Nobody in ${here} says they’re waiting for you.` : `Nobody in ${here} has mentioned ${who ? `anything blocking ${who.id === ctx.me ? "you" : who.name}` : about ? `anything blocking${about}` : "a blocker"}.`,
    hits: [], lines: lines.length ? lines : undefined, sure: true, full: true,
    hint: lines.length ? `Still open${who ? ` for ${who.id === ctx.me ? "you" : who.name}` : ""}:` : undefined,
  };
}

const chatLabel = (c: Chat, ctx: AskContext, nameOf: (id: string) => string) => (c.kind === "dm" ? `chat with ${nameOf(c.memberIds.find((id) => id !== ctx.me) ?? ctx.me)}` : c.name.replace(" · #", " #"));
const naming = (ctx: AskContext) => (id: string) => ctx.people.find((p) => p.id === id)?.name ?? "Someone";
const works = (a: AskAnswer | null) => !!a && (a.hits.length > 0 || !!a.lines?.length);

/** Answers a question from your Mind; what isn't there is looked for in your chats. Null when there's no question in it yet. */
export function askMind(question: string, ctx: AskContext): AskAnswer | null {
  if (!question.trim()) return null;
  const nameOf = naming(ctx);
  const docs = Object.values(ctx.mind.blocks).map((b) => blockDoc(b, ctx, nameOf));
  const mine = ctx.chats.filter((c) => c.memberIds.includes(ctx.me) && !c.removedAt).map((c) => c.id);
  const held = inTheWay(question, ctx, [...chatDocs(ctx, mine, nameOf), ...docs.filter((d) => !d.message && d.block?.kind === "note")], nameOf, mine, "your chats");
  if (held) return held;
  const inChats = () => engine(question, ctx, chatDocs(ctx, mine, nameOf), "chat", nameOf, mine, true);
  const own = engine(question, ctx, docs, "mind", nameOf, mine);
  const asked = read(question, ctx, true, ctx.now ?? Date.now());
  // What somebody told you is in your chats, or in a note you made of it: both are looked through together.
  if (asked.told && asked.who && !asked.collection) {
    const said = engine(question, ctx, [...chatDocs(ctx, mine, nameOf), ...docs.filter((d) => !d.message)], "chat", nameOf, mine);
    if (works(said)) return said;
  }
  if (works(own) && own!.sure && own!.full !== false) return own;
  if (asked.collection || asked.missing || asked.kind === "flashcard" || asked.form === "means" || /\b(i|ive) ((have )?(just )?)(saved?|added?|put|kept)\b/.test(plain(question).replace("'", ""))) return own;
  const said = inChats();
  if (works(said) && said!.sure && (said!.full !== false || !works(own)) && (asked.topics.length || asked.form === "howmuch" || (!!asked.who && !!asked.kind))) return { ...said!, hint: said!.hint ?? "This isn’t in your Mind. It’s from your chats." };
  return own;
}

/** Answers a question from one conversation (a group: every channel you can see). */
export function askChat(question: string, ctx: AskContext, chat: Chat): AskAnswer | null {
  if (!question.trim()) return null;
  const nameOf = naming(ctx);
  const root = chat.groupId ? ctx.chats.find((c) => c.id === chat.groupId) ?? chat : chat;
  const ids = root.kind === "group" ? [...new Set([chat.id, ...visibleChannels(root, ctx.me).map((c) => c.id)])] : [chat.id];
  const people = ctx.people.filter((p) => root.memberIds.includes(p.id));
  const docs = chatDocs(ctx, ids, nameOf);
  return inTheWay(question, { ...ctx, people }, docs, nameOf, ids, root.kind === "group" ? "this group" : "this chat") ?? engine(question, { ...ctx, people }, docs, "chat", nameOf, ids);
}

/** It asks something, rather than being a name or a word to look up. */
export const isQuestion = (s: string) => /\S\s+\S/.test(s.trim()) && (/\?\s*$/.test(s) || /^\W*(so |and |hey )?(when|what|which|who|whos|whose|where|how|why|is|are|was|were|am|do|does|did|has|have|can|could|will|should|any|anything|anyone|whens|whats|wheres|show me|find|list|tell me)(['’]s|['’]re)?\s/i.test(s));

/** Answers a question from all your chats (or the ones in `only`), and from your Mind when they don't say. */
export function askChats(question: string, ctx: AskContext, only?: string[]): AskAnswer | null {
  if (!question.trim()) return null;
  const nameOf = naming(ctx);
  const ids = [...new Set((only ? ctx.chats.filter((c) => only.includes(c.id) || (c.groupId && only.includes(c.groupId))) : ctx.chats).filter((c) => c.memberIds.includes(ctx.me) && !c.removedAt)
    .flatMap((c) => (c.kind === "group" && !c.groupId ? [c.id, ...visibleChannels(c, ctx.me).map((x) => x.id)] : [c.id])))];
  const docs = chatDocs(ctx, ids, nameOf);
  const here = only ? "these chats" : "your chats";
  const held = inTheWay(question, ctx, docs, nameOf, ids, here);
  if (held) return held;
  // "What did I save last" is about Mind, wherever it's asked.
  if (!only && /\b(i|ive) (have )?(just )?(saved?|kept)\b|\bmy mind\b/.test(plain(question).replace("'", ""))) { const kept = askMind(question, ctx); if (works(kept)) return { ...kept!, hint: kept!.hint ?? "This is from your Mind." }; }
  const said = engine(question, ctx, docs, "chat", nameOf, ids, false, here);
  if (only || (works(said) && said!.sure && said!.full !== false)) return said;
  const own = engine(question, ctx, Object.values(ctx.mind.blocks).map((b) => blockDoc(b, ctx, nameOf)), "mind", nameOf, ids);
  if (works(own) && own!.sure && own!.full !== false) return { ...own!, hint: own!.hint ?? "This is from your Mind." };
  return said;
}

/* ---------------------------------------------------------------------------
   Questions to start from
--------------------------------------------------------------------------- */

/** Up to four questions this Mind can really answer: each is asked first, and kept only if it's answered. */
export function suggestedQuestions(ctx: AskContext): string[] {
  const now = ctx.now ?? Date.now();
  const nameOf = naming(ctx);
  const all = Object.values(ctx.mind.blocks).map((b) => blockDoc(b, ctx, nameOf));
  const cols = ctx.mind.collections.filter((c) => !isUnassigned(c));
  const withTasks = cols.find((c) => all.some((d) => d.collection === c && d.kinds.has("todo") && !d.done));
  const busiest = [...cols].sort((a, b) => b.items.length - a.items.length).find((c) => c !== withTasks) ?? withTasks;
  const sent = all.filter((d) => d.who && d.who !== ctx.me && ctx.people.some((p) => p.id === d.who)).sort((a, b) => Number(b.kinds.has("food")) - Number(a.kinds.has("food")) || b.at - a.at)[0];
  const date = all.filter((d) => d.block?.kind === "date" && (d.due ?? 0) > now).sort((a, b) => a.due! - b.due!)[0];
  const tries = [
    withTasks && `What’s left to do in ${withTasks.name}?`,
    busiest && `What was the last thing I saved to ${busiest.name}?`,
    sent && `What was that ${sent.kinds.has("food") ? (/\bcafe\b/.test(plain(sent.name)) ? "café" : "restaurant") : sent.kinds.has("link") ? "link" : "message"} ${nameOf(sent.who!)} sent?`,
    date && `When is ${clip(date.name, 32)}?`,
    all.some((d) => d.block?.kind === "amount" && !d.block.paid) && "How much is still unpaid?",
    "What did I save today?",
  ].filter(Boolean) as string[];
  return tries.filter((q) => works(askMind(q, ctx))).slice(0, 4);
}
