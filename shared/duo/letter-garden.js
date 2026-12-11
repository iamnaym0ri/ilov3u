// letter garden: one shared garden of letters; each of you
// plays your own 80-second round whenever you like, tracing words through touching plots. Longer
// words score more; words you both found score for both. When both rounds are in, the gardens are
// compared side by side.
//
// Moves (concurrent: both may play at once; each only touches their own round):
//   { type: "begin" }               start my round (the server stamps the time; the letters appear)
//   { type: "words", words: [..] }  words I found (sent as found and at time-up; repeats are ignored)
//   { type: "done" }                my round is over
//   { type: "settle" }              the other one's round has run out on its own (their phone went away)
// The server refuses words after begin + ROUND_MS + GRACE_MS. Words that aren't in this garden are
// left out (and named in the round's `skipped`), never the whole batch: the app carries its own copy
// of the word list, and one odd word mustn't cost a round.
import { SEATS, illegal, other } from "./kit.js";
import blockedWords from "./_words/blocked.js";
import { everydayIn } from "./_words/everyday.js";
import { GRACE_MS, KEEP_GARDEN_AFTER_MS, MAX_FOUND, MIN_LETTERS, ROUND_MS, SIZES, plant, scoreOf } from "./_words/garden.js";
import { lexicon, makeLexicon } from "./_words/lexicon.js";

const MAX_BATCH = 60;
const MISSED_SHOWN = 6;
const rot13 = (text) => text.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97));
let blocked = null;
const blockedLexicon = () => (blocked ??= makeLexicon(rot13(blockedWords).split(" ").sort()));
let everydayCheck = null;
const everyday = (word) => (everydayCheck ??= everydayIn(lexicon()))(word);
// Never shown among the words you both walked past (true words, but not for a sweet little reveal;
// and "fido", which reads as a dog's name).
const GLOOMY = new Set(
  "fido fidos abort aborted abortion aborts addict bomb bombs bully cancer coffin corpse corpses crime cripple cruel dead deadly death deaths debt die died dies drown drowned drug drugs drunk dying evil fatal funeral grave graves gun guns hate hated hates hatred hell hurt hurts kill killed killer killers killing kills lonely loser murder murders naked nazi poison prison queer racism racist sick slave slaves slavery stab stabbed stupid suicide tomb toxic ugly vomit war wars weapon widow wound wounds".split(" "),
);
const MAX_SKIPPED = 30;

const freshRound = () => ({ began: null, ended: null, words: [] });
const deadline = (round) => round.began + ROUND_MS + GRACE_MS;

/** Rounds whose time ran out without a "done" (the phone went to sleep) count as over. */
function settle(state, now) {
  let changed = false;
  const rounds = { ...state.rounds };
  for (const seat of SEATS) {
    const round = rounds[seat];
    if (round.began != null && round.ended == null && now > deadline(round)) {
      rounds[seat] = { ...round, ended: round.began + ROUND_MS, ranOut: true };
      changed = true;
    }
  }
  return changed ? { ...state, rounds } : state;
}

function finish(state) {
  if (!SEATS.every((seat) => state.rounds[seat].ended != null)) return { state };
  const scores = Object.fromEntries(SEATS.map((seat) => [seat, scoreOf(state.rounds[seat].words)]));
  const found = Object.fromEntries(SEATS.map((seat) => [seat, state.rounds[seat].words.length]));
  const winner = scores.a === scores.b ? "draw" : scores.a > scores.b ? "a" : "b";
  return { state, done: { winner, scores, found, total: state.secret.words.length } };
}

/**
 * The best words nobody found (the garden's hidden treasures): everyday words first, longest first,
 * plain plurals left out; rarer ones only to fill up.
 */
function missedWords(state) {
  const found = new Set(SEATS.flatMap((seat) => state.rounds[seat].words));
  const garden = new Set(state.secret.words);
  const known = new Set(state.secret.everyday ?? []);
  const longest = (a, b) => b.length - a.length || a.localeCompare(b);
  const left = state.secret.words.filter((word) => !found.has(word) && !GLOOMY.has(word) && !(word.endsWith("s") && garden.has(word.slice(0, -1))));
  return [...left.filter((word) => known.has(word)).sort(longest), ...left.filter((word) => !known.has(word)).sort(longest)].slice(0, MISSED_SHOWN);
}

const countWords = (n) => `${n} word${n === 1 ? "" : "s"}`;

export default {
  id: "letter-garden",
  kind: "versus",
  title: "letter garden",
  concurrent: true,

  setup({ first, rng, options }) {
    const size = SIZES.includes(Number(options?.size)) ? Number(options.size) : 4;
    const garden = plant({ size, rng, lex: lexicon(), blocked: blockedLexicon() });
    if (!garden) illegal("the garden didn’t grow, try again?");
    const secret = { words: garden.words, everyday: garden.words.filter(everyday) };
    return { size, grid: garden.grid, first, rounds: { a: freshRound(), b: freshRound() }, secret };
  },

  // Who the garden waits on: whoever is mid-round; otherwise whoever hasn't played yet.
  turn(state) {
    const left = SEATS.filter((seat) => state.rounds[seat].ended == null);
    const playing = left.filter((seat) => state.rounds[seat].began != null);
    return playing.length ? playing : left;
  },

  move(state, { seat, move, now }) {
    const before = state;
    const type = move?.type;
    // `last` remembers what just happened, so the notification goes out once, for a finished round.
    state = { ...settle(state, now), last: { seat, type } };
    const round = state.rounds[seat];
    const save = (next) => finish({ ...state, rounds: { ...state.rounds, [seat]: next } });

    if (type === "begin") {
      if (round.began != null) illegal(round.ended != null ? "you’ve played this garden ♡" : "your round has already started");
      return save({ ...round, began: now });
    }

    if (type === "words") {
      if (round.began == null) illegal("start your round first ♡");
      if (round.ended != null) illegal(round.ranOut ? "time’s up ♡" : "your round is over ♡");
      const words = move.words;
      if (!Array.isArray(words) || !words.length) illegal("no words there");
      if (words.length > MAX_BATCH) illegal("that’s a lot of words at once");
      const garden = new Set(state.secret.words);
      const mine = new Set(round.words);
      const added = [];
      const skipped = [];
      for (const raw of words) {
        const word = typeof raw === "string" ? raw.trim().toLowerCase().slice(0, 24) : "";
        if (mine.has(word)) continue;
        // Not a word in this garden (too short, or the phone's word list differs): left out, named.
        if (word.length < MIN_LETTERS || !garden.has(word)) {
          if (word && !skipped.includes(word)) skipped.push(word);
          continue;
        }
        if (mine.size >= MAX_FOUND) break;
        mine.add(word);
        added.push(word);
      }
      const next = { ...round, words: [...round.words, ...added] };
      if (skipped.length) next.skipped = [...(round.skipped ?? []), ...skipped].slice(-MAX_SKIPPED);
      return save(next);
    }

    if (type === "done") {
      if (round.began == null) illegal("start your round first ♡");
      // Once only (a resend after a lost answer mustn't tell them twice).
      if (before.rounds[seat].ended != null) illegal("you’ve played this garden ♡");
      // Ran out just now (the phone slept past the clock): the round closes at the 80 s mark.
      if (round.ended != null) return finish(state);
      return save({ ...round, ended: Math.min(now, round.began + ROUND_MS) });
    }

    if (type === "settle") {
      if (SEATS.every((who) => (state.rounds[who].ended != null) === (before.rounds[who].ended != null))) illegal("still growing ♡");
      return finish(state);
    }

    illegal("that isn’t a letter garden move");
  },

  /**
   * Ending early. If the other one never started their round and a day has passed since yours
   * ended, the one ending keeps their garden: the scores stand (yours against their 0) and it isn't a
   * give-up (`ended: "unplayed"`: counted as played, never as a win). Before that, or mid-round, the
   * engine's usual "the other one wins" applies.
   */
  end(state, { seat, now }) {
    const at = now ?? Date.now();
    const settled = settle(state, at);
    const them = other(seat);
    const mine = settled.rounds[seat];
    if (settled.rounds[them].began != null || mine.ended == null || at - mine.ended < KEEP_GARDEN_AFTER_MS) return {};
    const scores = Object.fromEntries(SEATS.map((who) => [who, scoreOf(settled.rounds[who].words)]));
    const found = Object.fromEntries(SEATS.map((who) => [who, settled.rounds[who].words.length]));
    return { winner: scores[seat] > 0 ? seat : "draw", ended: "unplayed", scores, found, total: settled.secret.words.length };
  },

  view(state, seat, { done }) {
    const them = other(seat);
    const mine = state.rounds[seat];
    const shown = (round) => ({ ...round, score: scoreOf(round.words) });
    if (done) {
      return {
        size: state.size,
        grid: state.grid,
        rounds: { [seat]: shown(mine), [them]: shown(state.rounds[them]) },
        total: state.secret.words.length,
        missed: missedWords(state),
      };
    }
    // Before your own round the letters stay covered (no peeking), and the other one's words and
    // score stay hidden until both have played: only whether they've started or finished.
    const theirs = state.rounds[them];
    return {
      size: state.size,
      grid: mine.began != null ? state.grid : null,
      rounds: {
        [seat]: shown(mine),
        [them]: { began: theirs.began, ended: theirs.ended != null ? true : null, words: null, score: null },
      },
    };
  },

  notify({ state, by, to, names, what, done }) {
    // No notification when a garden is planted: the one that matters comes when the planter has played.
    if (what === "start") return null;
    const byName = names[by] ?? "they";
    if (done) {
      const mine = done.scores[to];
      const theirs = done.scores[by];
      const body =
        done.winner === "draw" ? `a draw, ${mine} each ♡ come see the garden` : done.winner === to ? `you won ${mine} to ${theirs} ✨ come see the garden` : `${byName} won ${theirs} to ${mine} ♡ come see the garden`;
      return { title: "letter garden ♡", body };
    }
    // Only the move that closed their round says so (the engine sends any text we return).
    if (state.last?.seat !== by || state.last.type !== "done") return undefined;
    const n = state.rounds[by].words.length;
    return { title: "letter garden ♡", body: `${byName} played their garden${n ? `: ${countWords(n)}` : ""}. your turn ♡` };
  },
};

