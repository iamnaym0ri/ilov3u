// whisper grid (phase 7b's redesign, MIGRATION-MAP decision 2; docs/phase-7.md "whisper grid,
// ours"): a 4×6 garden of 24 cute nouns. Each of you holds a secret key: three pairs of cards that
// belong together (only on your key; the two keys never share a card) and two weeds. Take turns:
// the whisperer whispers one word for one of their pairs (no number: a whisper always means two
// cards), and the other plants two cards at once. Both cards of one pair on the whisperer's key:
// the pair blooms. Otherwise the planter hears how many of the two are halves of the whisperer's
// pairs (0, 1 or 2), never which. Every whisper takes a drop of dew (12); a weed planted takes one
// more and is pulled. All six pairs in bloom before the dew runs out wins; the dew left is the score.
//
// Moves:
//   { type: "clue", item }   the whisperer's word, sealed (phase 7a, decision 11) as a `play` item
//                            the move names; the phone checks it isn't a card or too close to one
//                            (`whisperProblem`) before sealing
//   { type: "plant", at }    the planter's two cards, `at: [i, j]`, judged on the whisperer's key
import { illegal, other, shuffled } from "./kit.js";
import { sealedPart } from "./sealed.js";
import { everydayIn } from "./_words/everyday.js";
import { lexicon } from "./_words/lexicon.js";
import { FAIR, FORMS, NOUNS, PARTS } from "./_words/nouns.js";
import { CARDS, DEW, PAIRS, TOTAL_PAIRS, WEEDS, cleanClue, clueClash, clueShape, stem } from "./_words/whisper.js";

/**
 * 24 different cards (none hiding inside another: no "cup" with "cupcake") and the two keys: each a
 * string of 24 marks, "1"–"3" a card of that pair, "w" a weed, "." soil. The keys share no card:
 * 12 pair cards and 4 weeds between them, 8 cards of plain soil.
 */
export function deal(rng) {
  const cards = [];
  for (const noun of shuffled(NOUNS, rng)) {
    if (cards.some((card) => card.includes(noun) || noun.includes(card) || stem(card) === stem(noun))) continue;
    cards.push(noun);
    if (cards.length === CARDS) break;
  }
  const order = shuffled([...Array(CARDS).keys()], rng);
  const take = (n) => order.splice(0, n);
  const key = () => {
    const marks = Array(CARDS).fill(".");
    for (let pair = 1; pair <= PAIRS; pair += 1) for (const at of take(2)) marks[at] = String(pair);
    for (const at of take(WEEDS)) marks[at] = "w";
    return marks.join("");
  };
  const a = key();
  const b = key();
  return { cards, keys: { a, b } };
}

let everyday = null;
const keyOf = (state, seat) => state.private[seat].key;
const isPairMark = (mark) => mark >= "1" && mark <= "9";
/** Pairs still to bloom on `seat`'s key. */
const pairsLeft = (state, seat) => {
  const key = keyOf(state, seat);
  let left = 0;
  for (let pair = 1; pair <= PAIRS; pair += 1) if (![...key].some((mark, at) => mark === String(pair) && state.bloomed[at])) left += 1;
  return left;
};
const pairsFound = (state) => state.bloomed.filter(Boolean).length / 2;
const planter = (state) => other(state.giver);

/** Why a whisper can't go ("" when it can): one everyday word, not a card nor too close to one. */
export function whisperProblem(text, cards) {
  const word = cleanClue(text);
  const shape = clueShape(word);
  if (shape) return shape;
  everyday ??= everydayIn(lexicon());
  const clash = clueClash(word, cards, { everyday, parts: PARTS, forms: FORMS, fair: FAIR });
  return clash ? `too close to “${clash}” ♡` : "";
}
export const tidyWhisper = (text) => cleanClue(text);

export default {
  id: "whisper-grid",
  kind: "team",
  title: "whisper grid",
  best: "high",

  setup({ first, starter, rng }) {
    const { cards, keys } = deal(rng);
    return {
      cards,
      first,
      starter,
      giver: first,
      phase: "clue",
      clue: null,
      dew: DEW,
      bloomed: Array(CARDS).fill(null),
      pulled: Array(CARDS).fill(null),
      turns: [],
      private: { a: { key: keys.a }, b: { key: keys.b } },
    };
  },

  sealed: (move) => (move?.type === "clue" && move.item ? [move.item] : []),

  turn: (state) => (state.phase === "clue" ? state.giver : state.phase === "plant" ? planter(state) : null),

  move(state, { seat, move }) {
    const type = move?.type;

    if (type === "clue") {
      if (state.phase !== "clue") illegal("a whisper is waiting to be planted ♡");
      if (seat !== state.giver) illegal("it’s their turn to whisper ♡");
      // The word is sealed: the server never reads it, so the clash check is the phone's (whisperProblem).
      const item = sealedPart(move.item, "your whisper");
      return { state: { ...state, phase: "plant", clue: { item }, turns: [...state.turns, { giver: seat, item, at: null, bloom: false, halves: null, weeds: 0 }] } };
    }

    if (type === "plant") {
      if (state.phase !== "plant") illegal("wait for a whisper ♡");
      if (seat !== planter(state)) illegal("your partner is planting ♡");
      const at = move.at;
      if (!Array.isArray(at) || at.length !== 2) illegal("plant two cards ♡");
      for (const card of at) {
        if (typeof card !== "number" || !Number.isInteger(card) || card < 0 || card >= CARDS) illegal("pick a card");
        if (state.bloomed[card]) illegal("that one’s already blooming ♡");
        if (state.pulled[card]) illegal("that one was a weed ♡");
      }
      if (at[0] === at[1]) illegal("two different cards ♡");
      const key = keyOf(state, state.giver);
      const [i, j] = at;
      const bloom = isPairMark(key[i]) && key[i] === key[j];
      const halves = at.filter((card) => isPairMark(key[card])).length;
      const weeds = at.filter((card) => key[card] === "w");
      const bloomed = [...state.bloomed];
      const pulled = [...state.pulled];
      if (bloom) for (const card of at) bloomed[card] = state.giver;
      for (const card of weeds) pulled[card] = state.giver;
      const dew = state.dew - 1 - weeds.length;
      const turns = [...state.turns];
      // A bloom says itself; otherwise only how many halves (never which card).
      turns[turns.length - 1] = { ...turns[turns.length - 1], at: [i, j], bloom, halves: bloom ? 2 : halves, weeds: weeds.length };
      const next = { ...state, bloomed, pulled, dew, turns, clue: null };
      if (pairsFound(next) >= TOTAL_PAIRS) return { state: { ...next, phase: "over" }, done: { won: true, score: Math.max(0, dew), found: TOTAL_PAIRS, total: TOTAL_PAIRS } };
      if (dew <= 0) return { state: { ...next, dew: 0, phase: "over" }, done: { won: false, found: pairsFound(next), total: TOTAL_PAIRS, out: true } };
      // Roles swap every whisper, unless the one whose go it would be has no pairs left to whisper.
      const giver = pairsLeft(next, planter(state)) > 0 ? planter(state) : state.giver;
      return { state: { ...next, giver, phase: "clue" } };
    }

    illegal("that isn’t a whisper grid move");
  },

  // Your own key always; your partner's only once the game is over.
  view(state, seat, { done }) {
    const { private: keys, ...rest } = state;
    return { ...rest, mine: keys[seat].key, keys: done ? { a: keys.a.key, b: keys.b.key } : null };
  },

  end: (state) => ({ found: pairsFound(state), total: TOTAL_PAIRS }),
};
