// Every gift by its key (shared/shrine.js OFFERINGS): its drawing, its outline for the light a candle throws
// on it, and how it's held by the frame (`how`): on a cord from a brass pin, tied, taped, or stuck on. The
// same drawing stands on the ledge and hangs by the frame, a little smaller, from the point it hangs by (`top`).
// `Item` is one of them, or a candle, at any size (--it-w).
import { memo } from "react";
import { CandleArt, candleOutline } from "./candles.jsx";
import { bow, cherry, heart, key, moon, star } from "./charms.jsx";
import { birds, bunny, cat, crane } from "./friends.jsx";
import { boat, book, globe, mixtape, note, record, snapshot, ticket } from "./keepsakes.jsx";
import { ensureMaterials, fx, ink } from "./materials.js";
import { fireflies, flower, lantern, plant, pumpkin, rose, shell, snowflake, tulips } from "./nature.jsx";
import { cake, mochi, mugs, ramen, tea } from "./treats.jsx";
import { NoteTag } from "../notes/NoteTag.jsx";

export const GIFTS = { flower, rose, tulips, tea, cake, mochi, star, heart, cherry, moon, shell, key, bow, note, crane, fireflies, bunny, globe, snowflake, pumpkin, mugs, ramen, mixtape, record, snapshot, ticket, book, boat, plant, lantern, cat, birds };
export const giftOf = (key) => GIFTS[key] ?? GIFTS.flower;
export const heldBy = (gift) => giftOf(gift).how ?? "cord";

/** A thing's own moment in the shared clock, so no two neighbours move together. */
export function offsetOf(text = "") {
  let n = 7;
  for (const letter of String(text)) n = (n * 31 + letter.codePointAt(0)) % 9973;
  return `${-((n % 173) / 173) * 18}s`;
}

/** The light of the candles beside it: over its near side, with a bright edge there. */
function Warmth({ outline, left = 0, right = 0 }) {
  const shapes = Array.isArray(outline) ? outline : [[outline]];
  return (
    <svg className="it-layer it-warmth" viewBox="0 0 96 120" aria-hidden="true" focusable="false">
      {[["l", left], ["r", right]].map(([side, much]) => (
        <g key={side} style={{ opacity: much }}>
          {shapes.map(([d, transform], i) => (
            <path key={i} d={d} transform={transform} fill={fx(`warm${side}`)} stroke={fx(`rim${side}`)} strokeWidth="2" strokeLinejoin="round" />
          ))}
        </g>
      ))}
    </svg>
  );
}

/** By the frame it's this much of its size on the ledge. */
const HUNG = 0.8;
/** The thread and the ring a charm hangs by. The pin is the frame's (FrameGifts). */
const Ring = () => (
  <svg className="it-layer" viewBox="0 0 96 120" aria-hidden="true" focusable="false">
    <path d="M48 0V13" stroke={ink("red", 2)} strokeWidth="2" strokeLinecap="round" />
    <circle cx="48" cy="17.4" r="4.4" fill="none" stroke={ink("gold", 4)} strokeWidth="4.6" />
    <circle cx="48" cy="17.4" r="4.4" fill="none" stroke={ink("gold", 2)} strokeWidth="1.9" />
  </svg>
);
/** A bit of paper tape across what's taped on: its top edge, or a flower's stem. */
const Tape = ({ y = 0 }) => (
  <svg className="it-layer" viewBox={`0 ${-y} 96 120`} aria-hidden="true" focusable="false">
    <path d="M32 3L62 .6L63.4 12.6L33.4 15Z" fill={ink("kraft", 1)} stroke={ink("kraft", 4)} strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M38 5.4L39 12M44 4.8L45 11.6M50 4.2L51 11M56 3.8L57 10.6" stroke={ink("kraft", 3)} strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/**
 * One drawn thing. `gift` or `candle` (its key); `pose`: "stand" or "hang"; `lit`, `left` (1 new, 0 burnt
 * down) and `smoke` for a candle; `warmLeft`, `warmRight`: 0 to 1, the candles near it. `note`: "new" or "read",
 * there are words with it (a small paper leans on it, and it shakes: notes/note.css); an envelope is its own paper.
 */
export const Item = memo(function Item({ gift, candle, pose = "stand", lit = false, left = 1, smoke = false, catching = false, warmLeft = null, warmRight = null, offset, note = null, className = "" }) {
  ensureMaterials();
  const art = candle ? null : giftOf(gift);
  const Art = art?.art;
  const hung = art && pose === "hang";
  const paper = note && gift !== "note" ? <NoteTag of={candle ?? gift} /> : null;
  const y = art?.how === "stick" ? 6 : art?.how === "tape" ? 7 : 22;
  return (
    <span className={`it ${className}`.trim()} data-pose={pose} data-kind={candle ? "candle" : GIFTS[gift] ? gift : "flower"} data-candle={candle || undefined} data-lit={(candle && lit) || undefined} data-catching={catching || undefined} data-noted={note || undefined} style={offset ? { "--off": offset } : undefined} aria-hidden="true">
      {hung && art.how !== "stick" && art.how !== "tape" && <Ring />}
      {!hung && paper}
      {candle ? (
        <CandleArt candle={candle} lit={lit} left={left} smoke={smoke} />
      ) : hung ? (
        <span className="it-hung" style={{ transform: `translate(${((48 - art.top[0] * HUNG) / 96) * 100}%, ${((y - art.top[1] * HUNG) / 120) * 100}%) scale(${HUNG})` }}>
          {paper}
          <Art />
        </span>
      ) : (
        <Art />
      )}
      {hung && art.how === "tape" && <Tape y={art.tape} />}
      {warmLeft !== null && pose === "stand" && <Warmth outline={candle ? candleOutline(candle, left) : art.outline} left={warmLeft} right={warmRight} />}
    </span>
  );
});
