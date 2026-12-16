// Every gift by its key (shared/shrine.js OFFERINGS): how it's drawn standing on the ledge (`stand`) and
// hanging by the frame (`hang`), its outline for the light a candle throws on it, and how it's held by
// the frame (`how`): on a cord from a brass pin, tied, pinned, taped, or stuck on.
// `Item` is one of them, or a candle, at any size (--it-w).
import { memo } from "react";
import { CandleArt, candleOutline } from "./candles.jsx";
import { bow, cherry, heart, key, moon, pumpkin, shell, snowflake, star } from "./charms.jsx";
import { flower, rose, tulips } from "./flowers.jsx";
import { bunny, crane, fireflies, globe, note } from "./keepsakes.jsx";
import { ensureMaterials, fx } from "./materials.js";
import { cake, mochi, tea } from "./treats.jsx";

export const GIFTS = { flower, rose, tulips, tea, cake, mochi, star, heart, cherry, moon, shell, key, bow, note, crane, fireflies, bunny, globe, snowflake, pumpkin };
export const giftOf = (key) => GIFTS[key] ?? GIFTS.flower;
export const heldBy = (gift) => giftOf(gift).how ?? "cord";

/** A thing's own moment in the shared clock, so no two neighbours move together. */
export function offsetOf(text = "") {
  let n = 7;
  for (const letter of String(text)) n = (n * 31 + letter.codePointAt(0)) % 9973;
  return `${-((n % 173) / 173) * 18}s`;
}

/** The light of the candles beside it: along its left edge, its right one, or both. */
function Warmth({ outline, left = 0, right = 0 }) {
  return (
    <svg className="it-layer it-warmth" viewBox="0 0 96 120" aria-hidden="true" focusable="false">
      <path d={outline} fill={fx("warml")} style={{ opacity: left }} />
      <path d={outline} fill={fx("warmr")} style={{ opacity: right }} />
    </svg>
  );
}

/**
 * One drawn thing. `gift` or `candle` (its key); `pose`: "stand" or "hang"; `lit`, `left` (1 new, 0 burnt
 * down) and `smoke` for a candle; `warm`: `{ left, right }`, 0 to 1, the candles near it.
 */
export const Item = memo(function Item({ gift, candle, pose = "stand", lit = false, left = 1, smoke = false, catching = false, warmLeft = null, warmRight = null, offset, className = "" }) {
  ensureMaterials();
  const art = candle ? null : giftOf(gift);
  const Art = art && (pose === "hang" ? art.hang : art.stand);
  return (
    <span className={`it ${className}`.trim()} data-pose={pose} data-catching={catching || undefined} style={offset ? { "--off": offset } : undefined} aria-hidden="true">
      {candle ? <CandleArt candle={candle} lit={lit} left={left} smoke={smoke} /> : <Art />}
      {warmLeft !== null && pose === "stand" && <Warmth outline={candle ? candleOutline(candle, left) : art.outline} left={warmLeft} right={warmRight} />}
    </span>
  );
});
