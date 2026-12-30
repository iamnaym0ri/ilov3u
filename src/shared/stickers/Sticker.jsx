// A sticker as it's shown: its drawing cut out, painted once and kept as a picture (paint.jsx). Comes with the first sticker on the page.
import { lazy } from "react";
import { usePiece } from "../../world/play/games/_solo/paint.jsx";
import { Cut } from "./cut.jsx";

const MOST = 0.0105; // (of its place for one unit: the small ones aren't blown up)
const BOX = [-16, -14, 132, 132], LEFT = new Set(["wardrobe", "stamp", "brush", "herbal-tea", "clover", "letter-seal"]); // (the corner that has come loose)
/** Up to 64 px all sizes share one picture, so the book, the drawer and the moment paint a sticker once. */
function Sticker({ Art, name, size }) {
  const px = size <= 64 ? 64 : size;
  const piece = usePiece(`sticker:${name}`, <Cut lift={LEFT.has(name) ? "left" : "right"}><Art /></Cut>, BOX, px, { within: [px, px, px * MOST] });
  if (!piece) return null;
  const [, , w, h] = piece.box, one = Math.min(1 / w, 1 / h, MOST) * size;
  return <img src={piece.url} style={{ width: w * one, height: h * one }} alt="" draggable="false" />;
}
const from = (file) => lazy(async () => { const { default: ART } = await file(); return { default: ({ name, size }) => <Sticker Art={ART[name]} name={name} size={size} /> }; });
export const SHEETS = {
  little: from(() => import("./little.jsx")),
  luck: from(() => import("./luck.jsx")),
  artsy: from(() => import("./artsy.jsx")),
  brain: from(() => import("./brain.jsx")),
  dexterity: from(() => import("./dexterity.jsx")),
  pastime: from(() => import("./pastime.jsx")),
};
export default function Shown({ name, file, size }) {
  const Sheet = SHEETS[file];
  return <Sheet name={name} size={size} />;
}
