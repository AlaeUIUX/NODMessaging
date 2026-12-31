/** nod's own stickers and GIFs. Stickers are drawn in code (Stickers.tsx); GIFs are files in public/gifs. */
export type Eyes = "dot" | "happy" | "shut" | "heart" | "wide" | "wink" | "tear";
export type Mouth = "smile" | "grin" | "flat" | "o" | "sad" | "wave" | "kiss";
export interface StickerDef { id: string; name: string; says?: string; face: string; ink: string; eyes: Eyes; mouth: Mouth; extra?: "steam" | "zzz" | "hearts" | "spark" | "sweat" | "hat" | "tick" }

export const STICKERS: StickerDef[] = [
  { id: "yes", name: "Yes", says: "YES!", face: "#4E79E6", ink: "#0F1B3D", eyes: "happy", mouth: "grin", extra: "tick" },
  { id: "thanks", name: "Thank you", says: "THANK YOU", face: "#F2A7B8", ink: "#4A1524", eyes: "shut", mouth: "smile", extra: "hearts" },
  { id: "omw", name: "On my way", says: "ON MY WAY", face: "#6FBF8B", ink: "#0F2E1B", eyes: "wide", mouth: "smile", extra: "sweat" },
  { id: "love", name: "Love it", says: "LOVE IT", face: "#E8604C", ink: "#3D0F08", eyes: "heart", mouth: "grin" },
  { id: "haha", name: "Haha", says: "HAHA", face: "#F2B84B", ink: "#3D2705", eyes: "tear", mouth: "grin" },
  { id: "coffee", name: "Coffee?", says: "COFFEE?", face: "#B98A65", ink: "#2E1A0B", eyes: "dot", mouth: "smile", extra: "steam" },
  { id: "night", name: "Good night", says: "NIGHT", face: "#6B62B8", ink: "#17123D", eyes: "shut", mouth: "flat", extra: "zzz" },
  { id: "party", name: "Happy birthday", says: "HAPPY BIRTHDAY", face: "#E58BD0", ink: "#431237", eyes: "happy", mouth: "grin", extra: "hat" },
  { id: "what", name: "Wait, what?", says: "WHAT?!", face: "#5BC0C9", ink: "#0A3035", eyes: "wide", mouth: "o" },
  { id: "sorry", name: "Sorry", says: "SORRY", face: "#9FB3C8", ink: "#1B2733", eyes: "tear", mouth: "sad" },
  { id: "deal", name: "Deal", says: "DEAL", face: "#A7C957", ink: "#25330A", eyes: "wink", mouth: "smile", extra: "spark" },
  { id: "miss", name: "Miss you", says: "MISS YOU", face: "#F4C7AB", ink: "#4A2614", eyes: "dot", mouth: "kiss", extra: "hearts" },
];
export const stickerById = (id: string) => STICKERS.find((s) => s.id === id);

/** A small set made for the demo. Searching every GIF there is needs a service (Giphy or Tenor) and its key. */
export interface GifDef { id: string; name: string; tags: string; url: string; size: number }
export const GIFS: GifDef[] = [
  { id: "nodding", name: "Nodding", tags: "yes agree ok sure", url: "/gifs/nodding.gif", size: 240 },
  { id: "nope", name: "Nope", tags: "no shake never", url: "/gifs/nope.gif", size: 240 },
  { id: "dance", name: "Dancing", tags: "party happy yay", url: "/gifs/dance.gif", size: 240 },
  { id: "loading", name: "Thinking", tags: "wait hmm one second", url: "/gifs/loading.gif", size: 240 },
  { id: "hearts", name: "Hearts", tags: "love thanks cute", url: "/gifs/hearts.gif", size: 240 },
  { id: "confetti", name: "Confetti", tags: "congratulations birthday done", url: "/gifs/confetti.gif", size: 240 },
];
