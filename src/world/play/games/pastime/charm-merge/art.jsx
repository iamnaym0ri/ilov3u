// Charm ladder's charms: a pearl becomes a heart, a star, a bell, a bow, a moon, a blossom, a gem and at last a crown (and a few
// fancier crowns after it). They're the charms of _solo/charms.jsx, so a charm is the same charm in every game.
import { Painted } from "../../_solo/paint.jsx";
import { Charm } from "../../_solo/charms.jsx";
import { Rung } from "./box.jsx";

const KIND = [null, "bead", "heart", "star", "bell", "bow", "moon", "blossom", "gem", "crown", "crown", "crown", "crown", "crown"];
/** The fancier crowns: other velvet, other stones, and a charm on top. */
const FINER = { 10: { look: { velvet: "#5b3fb0", stone: "#f7a52a" }, carries: "star" }, 11: { look: { velvet: "#2f4fb0", stone: "#5aa9f2" }, carries: "moon" }, 12: { look: { velvet: "#e0568c", stone: "#ff6d9d" }, carries: "heart" }, 13: { look: { velvet: "#1f7f6f", stone: "#a267e6" }, carries: "blossom" } };

/** Each rung's own colour; the tile under it is a breath of it (Game.css). */
export const TONES = [null, "#a88be0", "#ef5b78", "#f7bd2f", "#f58a35", "#ee7aa4", "#6d94e8", "#a274dc", "#3fb8a4", "#f7b719", "#f2a51c", "#7c8fe0", "#e8476a", "#a274dc"];

export function CharmArt({ tier, size = 48 }) {
  return <span className="rung-art" style={{ width: size, height: size }}><Charm kind={KIND[tier]} look={FINER[tier]?.look} size={size} /></span>;
}
/** The charm on its cushion, as it lies in the box. */
export function RungArt({ tier, size, dark }) {
  return (
    <span className="rung-art" style={{ width: size, height: size }}>
      <Painted now id={`rung:${tier}:${dark}`} box={[0, 0, 100, 100]} width={size}><Rung kind={KIND[tier]} tone={TONES[tier]} grand={tier >= 9} dark={dark} {...FINER[tier]} /></Painted>
    </span>
  );
}
