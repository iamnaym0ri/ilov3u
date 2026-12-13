// Sealed parts of a two-player game (phase 7a, ENCRYPTION.md decision 11): what someone types or
// draws travels as a sealed `play` item (the core's kind, `{ game, part, text? | strokes? | key? }`),
// and a move names it by id. The server referees the board and checks that each named item is the
// mover's own; it never reads one.
//
// Where the rules must compare two typed words without reading them (meet in the middle: "did we
// say the same word?"), each phone sends a tag beside its item: HMAC-SHA-256 of the word's key under
// the match's own key, which the starter's phone made and sealed as the match's `key` part. Both
// phones open that item; the server holds only its id, so it learns whether two tags are equal and
// nothing about the words. The phones make tags with `wordTag` (src/lib/gameSeal.js).
import { illegal } from "./kit.js";

const ITEM_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** A tag: 32 bytes of HMAC as unpadded base64url. */
const TAG = /^[A-Za-z0-9_-]{43}$/;

export const isItemId = (value) => typeof value === "string" && ITEM_ID.test(value);
export const isTag = (value) => typeof value === "string" && TAG.test(value);

/** The item a move names for its words or drawing; refused when it isn't an item id. */
export function sealedPart(value, what = "that") {
  if (!isItemId(value)) illegal(`${what} didn’t come through sealed, try again? ♡`);
  return value.toLowerCase();
}

/** A tag a move sends beside its sealed word; refused when it isn't one. */
export function tagOf(value) {
  if (!isTag(value)) illegal("that word didn’t come through sealed, try again? ♡");
  return value;
}

/** The parts a sealed `play` item may be (the core's PLAY_PARTS). */
export const PLAY_PARTS = Object.freeze(["drawing", "strip", "word", "clue", "name", "key", "guesses", "bouquet", "outfit", "colour", "photo", "fortune", "quiz", "answers"]);
