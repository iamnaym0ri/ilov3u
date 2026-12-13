// The secret word, sealed (phase 7a; MIGRATION-MAP §3 and §6): your partner sets your word, and
// neither the server nor your phone ever holds it until you find it.
//
// The setter's phone makes a key K for the word and seals it to the space as a `play` item (part
// "key"; with the setter's note, if any). It sends the server tags, never letters: HMAC-SHA-256 under
// K of `answerMessages(word)`: one per place ("p2:e": an "e" in the third place) and one per letter
// and its count ("h:e:1", "h:e:2" for two e's), the latter shuffled. The guesser's phone opens the key
// and sends the same kind of tags for each guess (`guessMessages`), plus which places share a letter
// (`cls`). The server compares tags (`plant`): equal place tags are blooms; for each letter of the
// guess, as many of its places as the answer has that letter (blooms first) are seeds. It learns the
// counts, as the guesser does, the bee's place, and which places of a guess repeat a letter; never a
// letter. Without the answer's tags the guesser's phone can't test a word except by guessing it.
//
// The redesign (phase 7b, MIGRATION-MAP decision 2; docs/phase-7.md "the secret word, ours"):
// - any length from 4 to 7 letters, the setter's choice; more tries for longer words (length + 4);
// - no coloured tiles and no coloured keyboard: a guess is answered with a little plant beside it,
//   its blooms (letters in their right place) and seeds (letters in the word, elsewhere), counted,
//   never shown letter by letter;
// - and the bee: each guess with a right-place letter the bee hasn't shown yet lets the bee settle on
//   one of them (the leftmost new one). That place is pinned above the guesses, so the guesser
//   learns one place at a time, at most one per guess.
// The server works out the counts and the bee from tags (it never holds a letter), keeps only them,
// and the guesser's phone never gets the answer's tags.

export const LENGTHS = Object.freeze([4, 5, 6, 7]);
/** The longest a word can be (and the shortest). */
export const MIN_LENGTH = 4;
export const MAX_LENGTH = 7;
/** Tries for a word of `length` letters. */
export const triesFor = (length) => length + 4;
export const MAX_TRIES = triesFor(MAX_LENGTH);
/** A tag: 32 bytes of HMAC as unpadded base64url. */
const TAG = /^[A-Za-z0-9_-]{43}$/;
export const isLength = (length) => LENGTHS.includes(length);
export const isTagList = (list, length) => isLength(length) && Array.isArray(list) && list.length === length && list.every((tag) => typeof tag === "string" && TAG.test(tag));

/** The strings the setter's phone tags for a word: { pos: [n], has: [n] } (`has` in letter order; shuffle before sending). */
export function answerMessages(word) {
  const letters = [...word];
  const seen = {};
  const has = letters.map((letter) => {
    seen[letter] = (seen[letter] ?? 0) + 1;
    return `h:${letter}:${seen[letter]}`;
  });
  return { pos: letters.map((letter, i) => `p${i}:${letter}`), has };
}

/**
 * The strings the guesser's phone tags for a guess, and which places share a letter:
 * { pos: [n], has: [n] (the n-th time a letter shows in the guess: "h:e:n"), cls: [n] (the same
 * number for the same letter, numbered in order of first showing) }.
 */
export function guessMessages(guess) {
  const letters = [...guess];
  const seen = {};
  const order = [];
  const has = [];
  const cls = [];
  for (const letter of letters) {
    seen[letter] = (seen[letter] ?? 0) + 1;
    if (!order.includes(letter)) order.push(letter);
    has.push(`h:${letter}:${seen[letter]}`);
    cls.push(order.indexOf(letter));
  }
  return { pos: letters.map((letter, i) => `p${i}:${letter}`), has, cls };
}

/** A guess's `cls` is well formed: numbered from 0 in order of first showing. */
export function isClassList(cls, length) {
  if (!isLength(length) || !Array.isArray(cls) || cls.length !== length) return false;
  let next = 0;
  for (const n of cls) {
    if (!Number.isInteger(n) || n < 0 || n > next) return false;
    if (n === next) next += 1;
  }
  return true;
}

/**
 * Each place of a guess from tags alone: "hit" (right letter, right place), "near" (in the word,
 * elsewhere) or "miss"; a repeated letter counts only as often as the answer has it, hits first.
 * The server keeps none of this: only `plant` below, counted.
 */
export function placesOf(answer, guess) {
  const result = guess.pos.map((tag, i) => (tag === answer.pos[i] ? "hit" : "miss"));
  const has = new Set(answer.has);
  const classes = new Map();
  guess.cls.forEach((c, i) => classes.set(c, [...(classes.get(c) ?? []), i]));
  for (const places of classes.values()) {
    // How many of this letter the answer has, up to as many as the guess shows (`has` tags for the
    // 1st, 2nd… time it shows are in the answer's set exactly while the answer has that many).
    const inAnswer = places.filter((i) => has.has(guess.has[i])).length;
    let left = inAnswer - places.filter((i) => result[i] === "hit").length;
    for (const i of places) {
      if (left <= 0) break;
      if (result[i] === "hit") continue;
      result[i] = "near";
      left -= 1;
    }
  }
  return result;
}

/**
 * What a guess earns (and all the server keeps of it): `{ blooms, seeds, bee }`. `blooms`: letters
 * in their right place; `seeds`: letters in the word but elsewhere; `bee`: the leftmost right place
 * no earlier bee settled on (`pinned`, the places the bee has shown), or null.
 */
export function plant(answer, guess, pinned = []) {
  const places = placesOf(answer, guess);
  const bee = places.findIndex((state, i) => state === "hit" && !pinned.includes(i));
  return { blooms: places.filter((state) => state === "hit").length, seeds: places.filter((state) => state === "near").length, bee: bee === -1 ? null : bee };
}

/** The places the bee has shown, from the plants so far. */
export const pinnedBy = (rows) => rows.map((row) => row.bee).filter((at) => Number.isInteger(at));

/** Whether a plant is the word itself: every letter in bloom. */
export const solvedRow = (row, length) => row.blooms === length;
