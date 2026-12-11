// whisper grid: a team word game on a 5×5 grid of cute
// nouns. Each of you holds a secret key over the same grid: 8 blooms (words your partner must find
// from your clues), 2 thorns (lose at once) and the rest leaves. Take turns whispering one word and a
// number; the other taps cards. A bloom on the whisperer's key: keep going. A leaf: the turn ends. A
// thorn: you both lose. Every turn costs a petal (10). Find all 13 blooms between you to win; the
// petals left are the score.
//
// Moves:
//   { type: "clue", word, count }  the whisperer's clue (one word, not a card, 1…blooms they have left)
//   { type: "guess", at }          the guesser picks card `at`, judged by the whisperer's key
//   { type: "stop" }               the guesser ends the turn (after at least one pick)
import { illegal, other, shuffled } from "./kit.js";
import { everydayIn } from "./_words/everyday.js";
import { lexicon } from "./_words/lexicon.js";
import { FAIR, FORMS, NOUNS, PARTS } from "./_words/nouns.js";
import { BLOOMS, CARDS, PETALS, SHARED_BLOOMS, TOTAL_BLOOMS, cleanClue, clueClash, clueShape, stem } from "./_words/whisper.js";

/** 25 different cards (none hiding inside another: no "cup" with "cupcake") and the two keys. */
export function deal(rng) {
  const cards = [];
  for (const noun of shuffled(NOUNS, rng)) {
    if (cards.some((card) => card.includes(noun) || noun.includes(card) || stem(card) === stem(noun))) continue;
    cards.push(noun);
    if (cards.length === CARDS) break;
  }
  // 3 blooms on both keys, 5 only on seat a's, 5 only on seat b's, 1 thorn on both; each one's second thorn
  // is a bloom the other one needs found (careful clues!). 11 cards are leaves on both keys.
  const order = shuffled([...Array(CARDS).keys()], rng);
  const take = (n) => order.splice(0, n);
  const both = take(SHARED_BLOOMS);
  const mineA = take(BLOOMS - SHARED_BLOOMS);
  const mineB = take(BLOOMS - SHARED_BLOOMS);
  const [thorn] = take(1);
  const key = (own, theirs) => {
    const marks = Array(CARDS).fill("n");
    for (const at of [...both, ...own]) marks[at] = "b";
    marks[thorn] = "t";
    marks[theirs[0]] = "t";
    return marks.join("");
  };
  return { cards, keys: { a: key(mineA, mineB), b: key(mineB, mineA) } };
}

let everyday = null;
const keyOf = (state, seat) => state.private[seat].key;
/** Cards still to find on `seat`'s key. */
const leftOn = (state, seat) => [...keyOf(state, seat)].filter((mark, at) => mark === "b" && !state.bloomed[at]).length;
const bloomCount = (state) => state.bloomed.filter(Boolean).length;
const guesser = (state) => other(state.giver);
const lastTurn = (state) => state.turns[state.turns.length - 1];

function withLastTurn(state, change) {
  const turns = [...state.turns];
  turns[turns.length - 1] = { ...turns[turns.length - 1], ...change };
  return { ...state, turns };
}

/** The guesser's turn is over (a leaf, or they stopped): a petal falls and the next one whispers. */
function endTurn(state, how) {
  const petals = state.petals - 1;
  state = withLastTurn({ ...state, petals, clue: null }, { ended: how });
  if (petals <= 0) return { state: { ...state, phase: "over" }, done: { won: false, found: bloomCount(state), total: TOTAL_BLOOMS, out: true } };
  // Roles swap every turn, unless the one whose go it would be has nothing left on their key.
  const next = leftOn(state, guesser(state)) > 0 ? guesser(state) : state.giver;
  return { state: { ...state, giver: next, phase: "clue" } };
}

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
      petals: PETALS,
      bloomed: Array(CARDS).fill(null),
      tried: { a: [], b: [] },
      turns: [],
      private: { a: { key: keys.a }, b: { key: keys.b } },
    };
  },

  turn: (state) => (state.phase === "clue" ? state.giver : state.phase === "guess" ? guesser(state) : null),

  move(state, { seat, move }) {
    const type = move?.type;

    if (type === "clue") {
      if (state.phase !== "clue") illegal("a whisper is waiting to be guessed ♡");
      if (seat !== state.giver) illegal("it’s their turn to whisper ♡");
      const word = cleanClue(move.word);
      const shape = clueShape(word);
      if (shape) illegal(shape);
      everyday ??= everydayIn(lexicon());
      const clash = clueClash(word, state.cards, { everyday, parts: PARTS, forms: FORMS, fair: FAIR });
      if (clash) illegal(`too close to “${clash}” ♡`);
      const count = move.count;
      const left = leftOn(state, seat);
      if (typeof count !== "number" || !Number.isInteger(count) || count < 1 || count > left) illegal(`pick a number from 1 to ${left}`);
      return {
        state: { ...state, phase: "guess", clue: { word, count }, turns: [...state.turns, { giver: seat, word, count, picks: [], ended: null }] },
      };
    }

    if (type === "guess" || type === "stop") {
      if (state.phase !== "guess") illegal("wait for a whisper ♡");
      if (seat !== guesser(state)) illegal("your partner is guessing ♡");
      if (type === "stop") {
        if (!lastTurn(state).picks.length) illegal("pick at least one first ♡");
        return endTurn(state, "stop");
      }
      const at = move.at;
      if (typeof at !== "number" || !Number.isInteger(at) || at < 0 || at >= CARDS) illegal("pick a card");
      if (state.bloomed[at]) illegal("that one’s already blooming ♡");
      if (state.tried[state.giver].includes(at)) illegal("that one’s a leaf on this key ♡");
      const mark = keyOf(state, state.giver)[at];
      const hit = mark === "b" ? "bloom" : mark === "t" ? "thorn" : "leaf";
      const picks = [...lastTurn(state).picks, { at, hit }];
      if (hit === "thorn") {
        const next = withLastTurn({ ...state, phase: "over", clue: null }, { picks, ended: "thorn" });
        return { state: next, done: { won: false, thorn: at, found: bloomCount(state), total: TOTAL_BLOOMS } };
      }
      if (hit === "leaf") {
        const tried = { ...state.tried, [state.giver]: [...state.tried[state.giver], at] };
        return endTurn(withLastTurn({ ...state, tried }, { picks }), "leaf");
      }
      const bloomed = [...state.bloomed];
      bloomed[at] = state.giver;
      const next = withLastTurn({ ...state, bloomed }, { picks });
      if (bloomCount(next) >= TOTAL_BLOOMS) {
        const won = withLastTurn({ ...next, phase: "over", clue: null }, { ended: "won" });
        return { state: won, done: { won: true, score: next.petals, found: TOTAL_BLOOMS, total: TOTAL_BLOOMS } };
      }
      // Everything on the whisperer's key is found: nothing left to guess this turn.
      if (leftOn(next, state.giver) === 0) return endTurn(next, "cleared");
      return { state: next };
    }

    illegal("that isn’t a whisper grid move");
  },

  // Your own key always; your partner's only once the game is over.
  view(state, seat, { done }) {
    const { private: keys, ...rest } = state;
    return { ...rest, mine: keys[seat].key, keys: done ? { a: keys.a.key, b: keys.b.key } : null };
  },

  end: (state) => ({ found: bloomCount(state), total: TOTAL_BLOOMS }),

  notify({ state, by, to, names, what, done }) {
    const byName = names[by] ?? "they";
    const title = "whisper grid ♡";
    if (what === "start") return state.giver === to ? { title, body: `${byName} wants to play ♡ you whisper first` } : null;
    if (done) {
      if (done.won) return { title, body: `you found every bloom together ♡ ${done.score} petal${done.score === 1 ? "" : "s"} left` };
      if (done.thorn != null) return { title, body: `oh no, a thorn ♡ ${done.found} of ${done.total} blooms. again?` };
      return { title, body: `out of petals: ${done.found} of ${done.total} blooms ♡ again?` };
    }
    // A new whisper (no picks on it yet). The starter's very first one carries the invite.
    if (state.phase === "guess" && state.clue && !lastTurn(state).picks.length) {
      const whispered = `“${state.clue.word}” · ${state.clue.count}`;
      if (state.turns.length === 1 && by === state.starter) return { title: `${byName} wants to play whisper grid ♡`, body: `they whispered ${whispered} · your guess ♡` };
      return { title, body: `${byName} whispered ${whispered} ♡` };
    }
    if (state.phase === "clue" && state.giver === to) {
      const found = (lastTurn(state)?.picks ?? []).filter((pick) => pick.hit === "bloom").length;
      return { title, body: `${byName} found ${found ? `${found} bloom${found === 1 ? "" : "s"}` : "a leaf"} ✿ your turn to whisper` };
    }
    return undefined;
  },
};
