// The little things on the shelves of the thinking games, put on the page; what they look like is in trinkets.jsx.
import { Painted } from "./paint.jsx";
import { TRINKETS } from "./trinkets.jsx";

export const THING_NAMES = { leaf: "herb sprig", flower: "flower", bottle: "little bottle", mushroom: "mushroom", scroll: "notebook", cup: "tea cup", mortar: "mortar and pestle", lantern: "paper lantern" };

const FREE = { width: null, height: null }; // (each game's CSS says how large)
export function Thing({ kind, className = "" }) {
  const Art = TRINKETS[kind];
  return <Painted now id={`thing:${kind}`} box={[0, 0, 64, 64]} width={96} className={`thing ${className}`.trim()} style={FREE}><Art /></Painted>;
}
