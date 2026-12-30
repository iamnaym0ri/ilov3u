// The six charms: heart, star, moon, blossom, kitty and clover of _solo/charms.jsx. Each has its own shape and its own colour, so they
// read apart without colour vision as well. 4×4 puzzles use the first four.
import { One } from "../../_solo/charms.jsx";
import { Painted } from "../../_solo/paint.jsx";

export const CHARMS = [
  { id: 1, name: "heart" },
  { id: 2, name: "star" },
  { id: 3, name: "moon" },
  { id: 4, name: "blossom" },
  { id: 5, name: "kitty" },
  { id: 6, name: "clover" },
];
export const charmName = (v) => CHARMS[v - 1]?.name ?? "empty";

/** One picture for every size on the board (its place says how large it is). */
export function Charm({ value, className = "" }) {
  const kind = CHARMS[value - 1]?.name;
  return kind ? <Painted now id={`charm:${kind}`} box={[0, 0, 100, 100]} width={64} className={`charm ${className}`} style={{ width: null, height: null }}><One of={kind} /></Painted> : null;
}
