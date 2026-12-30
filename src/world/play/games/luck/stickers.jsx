// The luck shelf's stickers: names and lines as in server/content/luck.js (LUCK_STICKERS), which the capsule machine hands out; `art` is
// the picture's name (shared/stickers/luck.jsx).
import StickerArt from "../../../../shared/stickers/StickerArt.jsx";

export const LUCK_STICKERS = [
  { id: "st-capsule", art: "capsule", name: "Capsule toy", line: "Twist, rattle, pop. Something lovely inside." },
  { id: "st-fortune", art: "fortune", name: "Fortune slip", line: "Today's luck: the sweet kind." },
  { id: "st-lantern", art: "lantern", name: "Wish lantern", line: "Lit, lifted and still glowing." },
  { id: "st-clover", art: "clover", name: "Four-leaf clover", line: "Found where nobody was looking." },
  { id: "st-card", art: "card", name: "Lilac card", line: "Higher, always higher." },
  { id: "st-teacup", art: "teacup", name: "Shuffle teacup", line: "It was under this one all along." },
];

/** Any sticker in the collection. */
export const AnySticker = StickerArt;

export default LUCK_STICKERS;
