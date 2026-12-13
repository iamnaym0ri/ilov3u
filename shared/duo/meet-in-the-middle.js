// meet in the middle: team us. Round one, you both secretly type any
// word. Both are shown; now each of you types a word that sits between those two. Shown again; again
// find the middle of the newest pair, until you both type the same word. Fewer rounds is better (the
// score is the rounds it took); after ten rounds it's "so close" and you start again. A word can't be
// one that was already said. Each plays whenever they like (`concurrent`), and a round shows when
// the second word is in. A classic word game played aloud by friends; this version is our own.
//
// Sealed (phase 7a, ENCRYPTION.md decision 11): each word is a sealed `play` item (part "word") the
// move names, with its tags (shared/duo/sealed.js): the word's key under the match's key, and the
// keys of its plural forms. The server says "the same word" when the tags say so, and refuses a word
// whose tag was already said; it never reads a word. The starter's phone seals the match's key as
// its `key` part (`options.key`). This round's pick stays in `state.private[seat]` until both are
// in; the other one only sees that you've picked (`state.picked`).
import { illegal, isSeat, other } from "./kit.js";
import { isTag, sealedPart, tagOf } from "./sealed.js";

export const MAX_ROUNDS = 10;
export const WORD_MAX = 24;
export const WORDS_MAX = 3;
/** The pause before a round shows, so both phones count 3-2-1 together. */
export const REVEAL_MS = 3200;

/** As typed, tidied: one line, lowercase, single spaces. */
export function tidyWord(text) {
  return String(text ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’ʼ]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The word's bare letters, for matching: no accents, spaces, dashes or a leading "a"/"the". An
 * apostrophe stays ("we'll" isn't "well", "the person will" isn't "shell").
 */
export function wordKey(text) {
  return tidyWord(text)
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/^(?:a|an|the) (?=\S)/, "")
    .replace(/[^\p{L}\p{N}']+/gu, "");
}

/** Words that end like a plural but aren't one ("news" isn't many "new"). */
const NOT_PLURAL = new Set(["news", "bus", "gas", "yes", "his", "this", "plus", "lens", "us", "is", "as", "hers", "ours", "yours", "sometimes", "besides", "physics", "goods", "pants"]);

/**
 * How `stem` is written as many: cat → cats, box → boxes, berry → berries, leaf → leaves,
 * knife → knives, potato → potatoes. Only for stems of three letters or more, so "hi" and "their partner's",
 * "to" and "toes", "bu" and "bus" stay different words.
 */
function plurals(stem) {
  if ([...stem].length < 3) return [];
  // "es" after s, x, z, sh; after ch both (church → churches, stomach → stomachs).
  const out = [/(?:s|x|z|sh)$/.test(stem) ? `${stem}es` : `${stem}s`];
  if (stem.endsWith("ch")) out.push(`${stem}es`);
  if (/[^aeiou]o$/.test(stem) && stem.length >= 4) out.push(`${stem}es`);
  if (/[^aeiou]y$/.test(stem)) out.push(`${stem.slice(0, -1)}ies`);
  // leaf, loaf, wolf, half, shelf, thief, scarf: not every -f (serf isn't "serves").
  if (/(?:l|ea|oa|ie|ar)f$/.test(stem)) out.push(`${stem.slice(0, -1)}ves`);
  // quiz → quizzes
  if (/[aeiou]z$/.test(stem)) out.push(`${stem}zes`);
  if (stem.endsWith("ife")) out.push(`${stem.slice(0, -2)}ves`);
  return out;
}

/** The same word? Case, spaces, accents, a leading "a"/"the" and simple plurals don't matter. */
export function sameWord(a, b) {
  const x = wordKey(a);
  const y = wordKey(b);
  if (!x || !y) return false;
  if (x === y) return true;
  return (!NOT_PLURAL.has(y) && plurals(x).includes(y)) || (!NOT_PLURAL.has(x) && plurals(y).includes(x));
}

/**
 * Why this word can't be played ("" when it can). The phone checks it before sealing: `said` is the
 * words already shown, opened from their items.
 */
export function wordProblem(word, said = []) {
  if (!word) return "type a word ♡";
  if ([...word].length > WORD_MAX) return "a shorter word, please ♡";
  if (!/\p{L}/u.test(word)) return "a word with letters ♡";
  if (!/^[\p{L}\p{M}\p{N}' -]+$/u.test(word)) return "just letters, please ♡";
  if (word.split(" ").length > WORDS_MAX) return "three words at most ♡";
  for (const before of said) if (before && sameWord(word, before)) return `“${before}” was already said ♡`;
  return "";
}

/**
 * The strings a phone tags for a word (each under the match's key): its key, then its plural forms,
 * and whether it may be matched as a plural (not "news", "bus"…). `sameTags` mirrors `sameWord`.
 */
export function wordForms(word) {
  const key = wordKey(word);
  return { key, forms: key ? plurals(key).filter((form) => form !== key) : [], plural: !NOT_PLURAL.has(key) };
}
/** Two picks' tags say the same word (as `sameWord` would on the words). */
export function sameTags(x, y) {
  if (!x || !y) return false;
  if (x.tag === y.tag) return true;
  return (y.plural && x.forms.includes(y.tag)) || (x.plural && y.forms.includes(x.tag));
}
/** A pick as the move sends it, checked: { item, tag, forms (≤ 6 tags), plural }. */
function pickOf(move) {
  const forms = Array.isArray(move?.forms) ? move.forms : [];
  if (forms.length > 6 || !forms.every(isTag)) illegal("that word didn’t come through sealed, try again? ♡");
  return { item: sealedPart(move?.item, "your word"), tag: tagOf(move?.tag), forms, plural: move?.plural !== false };
}

export default {
  id: "meet-in-the-middle",
  kind: "team",
  title: "meet in the middle",
  concurrent: true,
  best: "low",

  /** The sealed items a move or a start names (lib/duo.js checks each is the mover's own). */
  sealed: (move) => (move?.type === "pick" && move.item ? [move.item] : []),
  sealedOptions: (options) => (options?.key ? [options.key] : []),

  setup: ({ options }) => ({
    // The match's key, sealed by the starter's phone: both phones open it to make their tags.
    key: sealedPart(options?.key, "the game’s key"),
    round: 1,
    max: MAX_ROUNDS,
    // Each shown round: { a, b, match }: each seat's pick ({ item, tag, forms, plural }).
    chain: [],
    picked: { a: false, b: false },
    revealAt: null,
    // The newest move ({ by, what: "pick" | "unpick" | "reveal" }), so a notification knows what happened.
    last: null,
    private: { a: { word: null }, b: { word: null } },
  }),

  turn: (state) => ["a", "b"].filter((seat) => !state.picked[seat]),

  move(state, { seat, move, now }) {
    if (!isSeat(seat)) illegal("who’s that?");
    const type = move?.type;
    if (type !== "pick" && type !== "unpick") illegal("that move isn’t part of meet in the middle");
    // Moves here skip the engine's board check, so each says which round it's for.
    if (move.round !== state.round || state.chain.at(-1)?.match) illegal("that round already showed ♡ have a look", 409);
    if (type === "unpick") {
      // Taking your word back (a typo, a better idea) is fine until theirs is in too.
      if (!state.picked[seat]) illegal("you haven’t picked yet ♡");
      return { state: { ...state, picked: { ...state.picked, [seat]: false }, private: { ...state.private, [seat]: { word: null } }, last: { by: seat, what: "unpick" } } };
    }
    if (state.picked[seat]) illegal("your word is in ♡");
    const pick = pickOf(move);
    // A word already said can't be said again (the tags say so; the phone checks the words too).
    for (const pair of state.chain) for (const said of [pair.a, pair.b]) if (sameTags(pick, said)) illegal("that word was already said ♡");
    const theirs = state.private[other(seat)].word;
    if (!state.picked[other(seat)]) {
      return { state: { ...state, picked: { ...state.picked, [seat]: true }, private: { ...state.private, [seat]: { word: pick } }, last: { by: seat, what: "pick" } } };
    }
    const pair = { [seat]: pick, [other(seat)]: theirs };
    const match = sameTags(pair.a, pair.b);
    const shown = { a: pair.a, b: pair.b, match };
    const chain = [...state.chain, shown];
    const base = { ...state, chain, revealAt: now + REVEAL_MS, last: { by: seat, what: "reveal" }, private: { a: { word: null }, b: { word: null } } };
    if (match) return { state: { ...base, picked: { a: true, b: true } }, done: { won: true, score: state.round } };
    if (state.round >= state.max) return { state: { ...base, picked: { a: true, b: true } }, done: { won: false, score: state.round } };
    return { state: { ...base, round: state.round + 1, picked: { a: false, b: false } } };
  },

  /** Your own word this round; theirs only once both are in (then it's in the chain). */
  view(state, seat) {
    const { private: words, ...rest } = state;
    return { ...rest, mine: words?.[seat] ?? null };
  },
};
