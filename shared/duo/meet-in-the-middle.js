// meet in the middle: team us. Round one, you both secretly type any
// word. Both are shown; now each of you types a word that sits between those two. Shown again; again
// find the middle of the newest pair, until you both type the same word. Fewer rounds is better (the
// score is the rounds it took); after ten rounds it's "so close" and you start again. A word can't be
// one that was already said. Each plays whenever they like (`concurrent`), and a round shows when
// the second word is in. A classic word game played aloud by friends; this version is our own.
//
// Secrets: this round's word stays in `state.private[seat]` until both are in; the other one only
// sees that you've picked (`state.picked`).
import { illegal, isSeat, other } from "./kit.js";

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

/** Why this word can't be played ("" when it can). */
export function wordProblem(word, chain) {
  if (!word) return "type a word ♡";
  if ([...word].length > WORD_MAX) return "a shorter word, please ♡";
  if (!/\p{L}/u.test(word)) return "a word with letters ♡";
  if (!/^[\p{L}\p{M}\p{N}' -]+$/u.test(word)) return "just letters, please ♡";
  if (word.split(" ").length > WORDS_MAX) return "three words at most ♡";
  for (const pair of chain) for (const said of [pair.a, pair.b]) if (sameWord(word, said)) return `“${said}” was already said ♡`;
  return "";
}

export default {
  id: "meet-in-the-middle",
  kind: "team",
  title: "meet in the middle",
  concurrent: true,
  best: "low",

  setup: () => ({
    round: 1,
    max: MAX_ROUNDS,
    // Each shown round: { a, b, match } (the word each seat said).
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
    const word = typeof move.word === "string" ? tidyWord(move.word) : "";
    const problem = wordProblem(word, state.chain);
    if (problem) illegal(problem);
    const theirs = state.private[other(seat)].word;
    if (!state.picked[other(seat)]) {
      return { state: { ...state, picked: { ...state.picked, [seat]: true }, private: { ...state.private, [seat]: { word } }, last: { by: seat, what: "pick" } } };
    }
    const pair = { [seat]: word, [other(seat)]: theirs };
    const match = sameWord(pair.a, pair.b);
    const shown = { a: pair.a, b: pair.b, match };
    const chain = [...state.chain, shown];
    const base = { ...state, chain, revealAt: now + REVEAL_MS, last: { by: seat, what: "reveal" }, private: { a: { word: null }, b: { word: null } } };
    if (match) return { state: { ...base, picked: { a: true, b: true } }, done: { won: true, score: state.round, word: pair.a } };
    if (state.round >= state.max) return { state: { ...base, picked: { a: true, b: true } }, done: { won: false, score: state.round } };
    return { state: { ...base, round: state.round + 1, picked: { a: false, b: false } } };
  },

  /** Your own word this round; theirs only once both are in (then it's in the chain). */
  view(state, seat) {
    const { private: words, ...rest } = state;
    return { ...rest, mine: words?.[seat] ?? null };
  },

  /**
   * The words on the other phone's notification; null when this move needn't buzz them. The second
   * word of a round always goes ("see what you both said"); a first word goes from round two on
   * (round one's invite already asked for one); taking a word back is quiet.
   */
  notify({ state, by, names, what, done }) {
    const who = names?.[by] ?? "they";
    if (what === "start") return { title: `${who} wants to play meet in the middle ♡`, body: "type any word, then find your way to each other" };
    if (what === "done") return { title: "meet in the middle", body: done?.won ? `you both said the same word! ♡ in ${done.score} ${done.score === 1 ? "step" : "steps"}` : "ten steps of almost ♡ try again together?" };
    const last = state.last;
    if (!last || last.by !== by) return null;
    if (last.what === "reveal") return { title: "meet in the middle ♡", body: `${who} picked a word too. see what you both said ♡` };
    if (last.what === "pick" && state.round > 1) return { title: "meet in the middle ♡", body: `${who} picked a word ♡ what’s yours? (step ${state.round})` };
    return null;
  },
};
