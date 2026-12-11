// hush: a quiet team game for when you're both here. Level n deals each
// of you n numbers from 1–100; you see only your own. Together, without a word, lay every number
// down lowest first: a tap plays your own lowest card. If the other one was still holding a lower
// number, a heart drifts away and those lower cards are shown and set aside. Three hearts; one comes
// back after levels 3 and 6. Clear level 8 to win. Before every level you both press and hold
// "ready" (the hush). The server holds the true order: plays are serialised (`concurrent`).
// An original take on a cooperative "play in order without talking" card game.
import { illegal, isHere, other, SEATS } from "./kit.js";

export const LEVELS = 8;
export const HEARTS = 3;
export const MAX_HEARTS = 5;
export const BONUS_AFTER = [3, 6];
export const HIGHEST = 100;
/** After a card too early, a breath for both before the next play (both phones unlock together). */
export const MISS_LOCK_MS = 2800;
/** Plays count only while both heartbeats are this fresh (a frozen hand isn't played into; kit.js isHere). */
export const AWAY_MS = 20_000;

const both = (make) => ({ a: make("a"), b: make("b") });

/** Level `level`'s hands: `level` different numbers each, from one shuffled 1–100. */
export function deal(level, rng) {
  const numbers = new Set();
  while (numbers.size < level * 2) numbers.add(1 + Math.floor(rng() * HIGHEST));
  const list = [...numbers];
  return { a: list.slice(0, level).sort((a, b) => a - b), b: list.slice(level).sort((a, b) => a - b) };
}

function levelState(state, level, rng) {
  return {
    ...state,
    level,
    phase: "ready",
    ready: both(() => false),
    pile: [],
    missed: [],
    private: deal(level, rng),
  };
}

export default {
  id: "hush",
  kind: "team",
  title: "hush",
  concurrent: true,
  presence: true,
  best: "high",
  setup({ rng }) {
    // `event` counts what happened (plays, misses, levels), so both screens can animate each once.
    return levelState({ hearts: HEARTS, cleared: 0, slips: 0, event: 0, last: null }, 1, rng);
  },
  turn(state) {
    if (state.phase === "ready") return SEATS.filter((r) => !state.ready[r]);
    if (state.phase === "play") return SEATS.filter((r) => state.private[r].length > 0);
    return null;
  },
  move(state, { seat, move, rng, now = 0, presence }) {
    const level = move?.level;
    if (!Number.isInteger(level) || level !== state.level) illegal("that level has gone by ♡");
    if (move?.type === "ready") {
      if (state.phase !== "ready") illegal("already playing ♡");
      if (state.ready[seat]) illegal("you’re ready ♡");
      const ready = { ...state.ready, [seat]: true };
      const go = ready.a && ready.b;
      const event = state.event + 1;
      return { state: { ...state, ready, event, ...(go ? { phase: "play", lockUntil: null, last: { type: "begin", level, event, at: now } } : {}) } };
    }
    if (move?.type !== "play") illegal("that move didn’t make sense");
    if (state.phase !== "play") illegal("hold ready together first ♡");
    // Live: never into a hand that's paused away, nor during the breath after a card too early.
    if (presence !== undefined && (!isHere(presence, other(seat), now, AWAY_MS) || !isHere(presence, seat, now, AWAY_MS))) illegal("paused till you’re both here ♡");
    if (state.lockUntil && now < state.lockUntil) illegal("a breath first ♡");
    const hand = state.private[seat];
    if (!hand.length) illegal("your hand is empty ♡");
    // The screen says which card it meant (its lowest), so a double tap never plays two.
    if (move.card !== hand[0]) illegal("that card is already down ♡");
    const card = hand[0];
    const partner = other(seat);
    const lower = state.private[partner].filter((n) => n < card);
    const hands = { [seat]: hand.slice(1), [partner]: state.private[partner].filter((n) => n > card) };
    const event = state.event + 1;
    const pile = [...state.pile, { card, by: seat }];
    const missed = [...state.missed, ...lower.map((n) => ({ card: n, by: partner, under: card }))];
    const hearts = lower.length ? state.hearts - 1 : state.hearts;
    const last = { type: lower.length ? "miss" : "play", level, card, by: seat, lower, event, at: now };
    let next = { ...state, private: hands, pile, missed, hearts, event, last, slips: (state.slips ?? 0) + (lower.length ? 1 : 0), lockUntil: lower.length ? now + MISS_LOCK_MS : (state.lockUntil ?? null) };
    if (hearts <= 0) {
      next = { ...next, phase: "over" };
      return { state: next, done: { won: false, score: state.cleared, level, hearts: 0 } };
    }
    if (hands.a.length || hands.b.length) return { state: next };
    // Level cleared.
    const cleared = level;
    if (cleared >= LEVELS) return { state: { ...next, cleared, phase: "over", last: { ...last, cleared } }, done: { won: true, score: cleared, hearts } };
    const bonus = BONUS_AFTER.includes(cleared) && hearts < MAX_HEARTS;
    const after = levelState({ ...next, cleared, hearts: bonus ? hearts + 1 : hearts }, level + 1, rng);
    // The finished level's pile stays readable for the "level cleared" moment.
    return { state: { ...after, last: { ...last, cleared, bonus, pile, missed } } };
  },
  view(state, seat, { done } = {}) {
    const { private: hands, ...rest } = state;
    return {
      ...rest,
      mine: hands[seat],
      theirs: hands[other(seat)].length,
      // Everything shows at the end.
      ...(done ? { hands } : {}),
    };
  },
  // Stopping early scores the levels cleared; with nothing cleared yet it just goes away.
  end(state) {
    if (!state.cleared) return { ended: "abandoned" };
    return { score: state.cleared };
  },
  notify({ by, names, what, done }) {
    const name = names?.[by] ?? "they";
    if (what === "start") return { title: "hush ♡", body: `${name} wants to play hush · come in when you’re both free` };
    if (what === "done" && done) {
      const cleared = done.score ?? 0;
      return { title: "hush ♡", body: done.won ? "all 8 levels, together ✨" : `${cleared} level${cleared === 1 ? "" : "s"} cleared together ♡ again?` };
    }
    // A live game: no pushes for plays while you're both in it.
    return null;
  },
};
