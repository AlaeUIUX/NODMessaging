import { useSyncExternalStore } from "react";
import { dayKey, shiftDays, type Block } from "@/lib/chat/mind";

/*
 * Mind items for the docs, one of every kind, written the way the seed fills
 * Alae's Mind. Built on the client only (see useMounted): due dates and
 * reminders read the visitor's clock, so the server's copy would differ.
 */

const DAY = 86_400_000;
const HOUR = 3_600_000;
const photo = (id: string) => `https://images.unsplash.com/${id}?w=700&q=70&fm=jpg`;

export type DemoKind = Block["kind"] | "checklist";

export function demoBlocks(now: number): Record<DemoKind, Block> {
  const b = (id: string, kind: Block["kind"], rest: Partial<Block>): Block => ({ id, kind, title: "", tags: [], createdAt: now - DAY, ...rest });
  return {
    note: b("note", "note", { title: "Writing for NOD", body: "Short sentences. Say what happens, not what the button is called. No exclamation marks.", tags: ["how-we-work"] }),
    link: b("link", "link", { title: "Dative or accusative? The only chart you need", source: "learngerman.dw.com", url: "https://learngerman.dw.com", tags: ["cases"] }),
    video: b("video", "video", {
      title: "Do Germans Like to Work? | Easy German 636", source: "Easy German", duration: "13:58",
      url: "https://www.youtube.com/watch?v=g_h1DtGIAfQ", image: "https://i.ytimg.com/vi/g_h1DtGIAfQ/hqdefault.jpg", tags: ["listening"],
    }),
    book: b("book", "book", {
      title: "Hammer's German Grammar and Usage", source: "Martin Durrell", shelf: "reading", year: 2002, pages: 616,
      image: "https://is1-ssl.mzstatic.com/image/thumb/Publication115/v4/1a/06/77/1a0677dd-d134-82f9-a72e-bc28c8448424/9780429620201.jpg/600x600bb.jpg",
      tags: ["grammar"],
    }),
    quote: b("quote", "quote", { title: "Make it work, make it right, make it fast.", body: "Kent Beck" }),
    flashcard: b("flashcard", "flashcard", { title: "der Feierabend", back: "the end of the working day", due: true, tags: ["vocab"] }),
    todo: b("todo", "todo", { title: "Mock the QR code on the handoff screen", done: false, tags: ["spaces-launch"] }),
    checklist: b("checklist", "todo", {
      title: "Launch week", done: false, tags: ["spaces-launch"],
      checklist: [
        { id: "s0", text: "Freeze the copy", done: true },
        { id: "s1", text: "QA on iOS", done: true },
        { id: "s2", text: "QA on Android", done: false },
        { id: "s3", text: "Brief support", done: false },
      ],
    }),
    reminder: b("reminder", "reminder", { title: "Send the investor update", at: now + 26 * HOUR, done: false }),
    progress: b("progress", "progress", { title: "Hammer's Grammar", value: 7, total: 22, unit: "chapters", tags: ["grammar"] }),
    image: b("image", "image", { title: "Sage walls and a round mirror", image: photo("photo-1616046229478-9901c5536a45"), source: "pinterest.com" }),
    palette: b("palette", "palette", { title: "Sage & oak", colors: ["#8A9A7B", "#C9B79C", "#EDE6DA", "#5B4636", "#2F3A2F"] }),
    file: b("file", "file", { title: "NOD-logo-pack.zip", size: 2_400_000, tags: ["brand-kit"] }),
    amount: b("amount", "amount", { title: "INV-042", source: "Lumen", amount: 2400, paid: false, at: now + 3 * DAY }),
    date: b("date", "date", { title: "Goethe B1 exam", at: now + 46 * DAY }),
    habit: b("habit", "habit", { title: "Review cards for 10 minutes", days: [1, 2, 3, 5].map((n) => dayKey(shiftDays(now, -n))) }),
    chat: b("chat", "chat", { title: "Launch checklist", ref: { chatId: "general", messageId: "g-10" } }),
  };
}

/** The order the kinds are shown in, with what each is called on the page. */
export const KIND_ORDER: [DemoKind, string][] = [
  ["note", "Note"], ["link", "Link"], ["video", "Video"], ["book", "Book"], ["quote", "Quote"], ["flashcard", "Flashcard"],
  ["todo", "To-do"], ["checklist", "Checklist"], ["reminder", "Reminder"], ["progress", "Progress"], ["habit", "Habit"],
  ["image", "Image"], ["palette", "Palette"], ["file", "File"], ["amount", "Amount"], ["date", "Date"], ["chat", "From a chat"],
];

const noop = () => () => {};
/** True once on the client, without a state update in an effect. */
export function useMounted() {
  return useSyncExternalStore(noop, () => true, () => false);
}

/**
 * The one tap a card answers to, on a plain block (Mind's toggleItem does the
 * same on the stored item): tick a to-do or one of its steps, mark a reminder
 * done, one more on progress, today on a habit.
 */
export function toggled(b: Block, stepId?: string): Block {
  if (b.kind === "todo" && stepId && b.checklist) {
    const checklist = b.checklist.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s));
    return { ...b, checklist, done: checklist.every((s) => s.done) };
  }
  if (b.kind === "todo") {
    const done = !b.done;
    return { ...b, done, ...(b.checklist ? { checklist: b.checklist.map((s) => ({ ...s, done })) } : {}) };
  }
  if (b.kind === "reminder") return { ...b, done: !b.done };
  if (b.kind === "progress") return { ...b, value: Math.min(b.total ?? 1, (b.value ?? 0) + 1) };
  if (b.kind === "habit") {
    const today = dayKey(Date.now());
    const has = b.days?.includes(today);
    return { ...b, days: has ? (b.days ?? []).filter((d) => d !== today) : [...(b.days ?? []), today] };
  }
  return b;
}
