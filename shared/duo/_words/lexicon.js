// The word list the word games share: ENABLE2K, trimmed and front-coded
// in enable.js. The server reads it when a letter garden is planted (and for whisper grid's clue
// check); letter garden's screen imports this file lazily, so the play tab never carries it.
import packed from "./enable.js";

/** Unpacks a front-coded list ("0aah3ed": aah, aahed) into a sorted array. */
export function decode(text) {
  const words = [];
  let previous = "";
  let at = 0;
  while (at < text.length) {
    const mark = text.charCodeAt(at);
    const shared = mark <= 57 ? mark - 48 : mark - 55; // "0"–"9", then "A" = 10, "B" = 11
    let end = at + 1;
    while (end < text.length && text.charCodeAt(end) >= 97) end += 1;
    previous = previous.slice(0, shared) + text.slice(at + 1, end);
    words.push(previous);
    at = end;
  }
  return words;
}

/** Looking words (and the starts of words) up in a sorted list. */
export function makeLexicon(sorted) {
  const lowerBound = (value) => {
    let lo = 0;
    let hi = sorted.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (sorted[mid] < value) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  return {
    size: sorted.length,
    has: (word) => sorted[lowerBound(word)] === word,
    /** Where the word sits in the list (common.js has one bit per place), or -1. */
    indexOf: (word) => {
      const at = lowerBound(word);
      return sorted[at] === word ? at : -1;
    },
    /** Whether any word starts with `prefix` (the word itself counts). */
    hasPrefix: (prefix) => sorted[lowerBound(prefix)]?.startsWith(prefix) ?? false,
  };
}

let shared = null;
/** The whole list, unpacked on first use (about 150k words; ~60 ms on a phone). */
export function lexicon() {
  shared ??= makeLexicon(decode(packed));
  return shared;
}
