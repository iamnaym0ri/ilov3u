// Everyday words (common.js: one bit per word of enable.js, from a SCOWL size-50 list). Letter
// garden's server shows these first among the words you both walked past; whisper grid's clue check
// (server and whisper box alike) only calls a clue a compound when the leftover piece is one of them.
import bits from "./common.js";

let decoded = null;
/** A checker for "is this an everyday word?" over the given lexicon (lexicon.js). */
export function everydayIn(lex) {
  decoded ??= Uint8Array.from(atob(bits), (c) => c.charCodeAt(0));
  return (word) => {
    const at = lex.indexOf(word);
    return at >= 0 && Boolean(decoded[at >> 3] & (1 << (at & 7)));
  };
}
