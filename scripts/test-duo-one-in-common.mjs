// one in common (shared/duo/one-in-common.js): the deck's one-in-common
// property, both modes' moves and refusals, race ties, the server-clock freeze and time-trial
// penalties, what each side may see, full games, and a run through the real API.
//   node --test scripts/test-duo-one-in-common.mjs
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import rules, {
  CLAIM_SLACK_MS,
  COUNTDOWN_MS,
  GRACE_MS,
  STALE_RUN_MS,
  claimFor,
  DECK,
  DECK_SIZE,
  FREEZE_MS,
  NEXT_CARD_MS,
  PENALTY_MS,
  PER_CARD,
  RACE_CARDS,
  SYMBOLS,
  TRIAL_CARDS,
  cardSymbols,
  common,
  seeded,
} from "../shared/duo/one-in-common.js";
import { DuoMoveError } from "../shared/duo/kit.js";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, seatPeople, testDb } from "./test-support/db.mjs";
import { bearer } from "./test-support/session.mjs";
const ME = seatPeople();

const T0 = 1_800_000_000_000;
const names = { a: "Partner A", b: "Partner B" };
const start = (mode = "race", seed = 7) => rules.setup({ first: "a", starter: "a", rng: seeded(seed), now: T0, options: { mode } });
const play = (state, seat, move, now, presence) => rules.move(state, { seat, move, rng: seeded(1), now, presence });
/** Both phones' heartbeats `ago` ms before `now` (live checks). */
const hereAt = (now, { a = 0, b = 0 } = {}) => ({ a: a == null ? null : now - a, b: b == null ? null : now - b });
const refused = (fn, pattern, _why) =>
  assert.throws(fn, (error) => {
    assert.ok(error instanceof DuoMoveError, `expected a refusal, got ${error}`);
    if (pattern) assert.match(error.message, pattern);
    return true;
  });
/** The right picture for `seat` in a race right now, and a wrong one on their own card. */
function answers(state, seat) {
  const right = common(state.seed, state.hands[seat], state.centre);
  const wrong = cardSymbols(state.seed, state.hands[seat]).find((s) => s !== right);
  const wrongMiddle = cardSymbols(state.seed, state.centre).find((s) => s !== right);
  const neither = Array.from({ length: DECK_SIZE }, (_, i) => i).find((s) => !cardSymbols(state.seed, state.hands[seat]).includes(s) && !cardSymbols(state.seed, state.centre).includes(s));
  return { right, wrong, wrongMiddle, neither };
}
const racing = (seed) => play(start("race", seed), "a", { type: "go" }, T0).state;

// ---------- the deck ----------

test("The deck: 57 cards of 8 pictures, any two share exactly one, each picture on 8 cards", () => {
  assert.equal(DECK.length, DECK_SIZE);
  assert.equal(DECK_SIZE, 57);
  for (const card of DECK) {
    assert.equal(card.length, PER_CARD);
    assert.equal(new Set(card).size, PER_CARD);
    for (const point of card) assert.ok(point >= 0 && point < DECK_SIZE);
  }
  for (let a = 0; a < DECK.length; a += 1)
    for (let b = a + 1; b < DECK.length; b += 1) {
      const shared = DECK[a].filter((p) => DECK[b].includes(p));
      assert.equal(shared.length, 1, `cards ${a} and ${b} share ${shared.length}`);
    }
  const counts = new Array(DECK_SIZE).fill(0);
  DECK.flat().forEach((p) => (counts[p] += 1));
  assert.ok(counts.every((n) => n === PER_CARD));
  // Each match maps the points to pictures differently, and the property survives.
  for (const seed of [1, 99, 2 ** 31 - 1]) {
    for (let a = 0; a < DECK_SIZE; a += 1)
      for (let b = a + 1; b < DECK_SIZE; b += 1) {
        const mine = new Set(cardSymbols(seed, a));
        assert.equal(cardSymbols(seed, b).filter((s) => mine.has(s)).length, 1);
      }
  }
  assert.notDeepEqual(cardSymbols(1, 0), cardSymbols(2, 0), "the picture map follows the seed");
});

test("57 different cute pictures, each one emoji, each with a name", () => {
  assert.equal(SYMBOLS.length, 57);
  assert.equal(new Set(SYMBOLS.map((s) => s.emoji)).size, 57);
  assert.equal(new Set(SYMBOLS.map((s) => s.name)).size, 57);
  const graphemes = new Intl.Segmenter();
  for (const { emoji, name } of SYMBOLS) {
    assert.equal([...graphemes.segment(emoji)].length, 1, name);
    assert.match(emoji, /\p{Extended_Pictographic}/u, name);
    assert.ok(!emoji.includes("‍"), `${name}: no joined sequences`);
  }
});

// ---------- race ----------

test("Race setup: three different cards out, 14 more face down, nothing secret in either view", () => {
  const state = start("race");
  assert.equal(state.mode, "race");
  assert.equal(state.phase, "waiting");
  assert.equal(rules.turn(state), "b", "it's on the one who was invited to come in");
  const out = [state.hands.a, state.hands.b, state.centre];
  assert.equal(new Set(out).size, 3);
  assert.equal(state.secret.pile.length, RACE_CARDS - 1);
  assert.ok(state.secret.pile.every((card) => !out.includes(card)));
  for (const seat of ["a", "b"]) {
    const view = rules.view(state, seat, { done: false });
    assert.equal(view.secret, undefined);
    assert.equal(view.left, RACE_CARDS);
    assert.equal(view.hands[seat].symbols.length, 8);
    assert.equal(view.centre, null, "the first middle card stays face down until the race is on");
    assert.equal(rules.view(play(state, seat, { type: "go" }, T0).state, seat, { done: false }).centre.symbols.length, 8);
    const text = JSON.stringify(view);
    for (const card of state.secret.pile) assert.ok(!text.includes(`"id":${card},`), "a face-down card leaks");
  }
});

test("Race: nothing until both are here; the first go wins, the second is turned away", () => {
  const state = start("race");
  const { right } = answers(state, "a");
  refused(() => play(state, "a", { type: "tap", round: 1, symbol: right }, T0), /both/);
  const going = play(state, "b", { type: "go" }, T0 + 5).state;
  assert.equal(going.phase, "play");
  assert.equal(going.goAt, T0 + 5 + COUNTDOWN_MS);
  refused(() => play(going, "a", { type: "go" }, T0 + 6), /already/);
});

test("Race refusals: before the card opens, stale rounds, frozen, odd moves, pictures not on the cards", () => {
  const state = racing();
  const go = state.goAt;
  const { right, neither } = answers(state, "a");
  refused(() => play(state, "a", { round: 1, symbol: right }, go - 1), /wait for it/);
  refused(() => play(state, "a", { round: 2, symbol: right }, go), /too slow/);
  refused(() => play(state, "a", { round: "1", symbol: right }, go), /didn’t make sense/);
  refused(() => play(state, "a", { type: "dance", round: 1, symbol: right }, go), /didn’t make sense/);
  refused(() => play(state, "a", { round: 1, symbol: 57 }, go), /picture/);
  refused(() => play(state, "a", { round: 1, symbol: -1 }, go), /picture/);
  refused(() => play(state, "a", { round: 1, symbol: 3.5 }, go), /picture/);
  refused(() => play(state, "a", { round: 1, symbol: neither }, go), /on the cards/);
  refused(() => play(state, "a", null, go), /didn’t make sense/);
});

test("Race: a wrong tap freezes that player for a second on the server's clock; the other plays on", () => {
  const state = racing();
  const go = state.goAt;
  const { right, wrong, wrongMiddle } = answers(state, "a");
  const frozen = play(state, "a", { round: 1, symbol: wrong }, go + 100).state;
  assert.equal(frozen.frozen.a, go + 100 + FREEZE_MS);
  assert.equal(frozen.misses.a, 1);
  assert.equal(frozen.round, 1, "a wrong tap takes nothing");
  refused(() => play(frozen, "a", { round: 1, symbol: right }, go + 100 + FREEZE_MS - 1), /frozen/);
  // A wrong picture from the middle card freezes too.
  const again = play(state, "a", { round: 1, symbol: wrongMiddle }, go + 50).state;
  assert.equal(again.misses.a, 1);
  // The other one isn't frozen.
  const his = answers(frozen, "b").right;
  assert.equal(play(frozen, "b", { round: 1, symbol: his }, go + 200).state.last.by, "b");
  // And once the second is up, the frozen one can take it.
  const taken = play(frozen, "a", { round: 1, symbol: right }, go + 100 + FREEZE_MS).state;
  assert.equal(taken.last.by, "a");
});

test("Race ties: two right taps for the same card, the first the server sees takes it, the second is too slow", () => {
  const state = racing();
  const go = state.goAt;
  const hers = answers(state, "a").right;
  const his = answers(state, "b").right;
  // Both tapped against round 1; the server applies them one after the other (concurrent rules).
  const first = play(state, "b", { round: 1, symbol: his }, go + 400);
  refused(() => play(first.state, "a", { round: 1, symbol: hers }, go + 400), /too slow/);
  const after = first.state;
  assert.equal(after.taken.b, 1);
  assert.equal(after.taken.a, 0);
  assert.equal(after.hands.b, state.centre, "the middle card becomes his card");
  assert.equal(after.hands.a, state.hands.a);
  assert.equal(after.round, 2);
  assert.equal(after.centre, state.secret.pile[0]);
  assert.equal(after.goAt, go + 400 + NEXT_CARD_MS, "the next card opens for both at once, a moment later");
  assert.deepEqual(after.last, { round: 1, by: "b", symbol: his, card: state.centre, ms: 400, measured: 400, at: go + 400, openedAt: go, prev: state.hands.b });
  assert.equal(rules.view(after, "a", { done: false }).left, RACE_CARDS - 1);
  // Partner A's stale tap from round 1 is too slow even after round 2 opens.
  refused(() => play(after, "a", { round: 1, symbol: hers }, after.goAt + 10), /too slow/);
});

test("Race: a full game of 15 cards; most taken wins; the view and turn close", () => {
  let state = racing(11);
  let done = null;
  for (let round = 1; round <= RACE_CARDS; round += 1) {
    assert.equal(state.round, round);
    const seat = round % 3 === 0 ? "b" : "a";
    const outcome = play(state, seat, { round, symbol: answers(state, seat).right }, state.goAt + 250);
    state = outcome.state;
    assert.equal(outcome.done, undefined);
  }
  // The last card waits out the grace window, then settles.
  assert.equal(state.phase, "final");
  assert.equal(rules.view(state, "b", { done: false }).centre, null);
  refused(() => play(state, "b", { type: "settle" }, state.settleAt - 1), /moment/);
  const settled = play(state, "b", { type: "settle" }, state.settleAt);
  state = settled.state;
  done = settled.done;
  refused(() => play(state, "a", { type: "settle" }, state.settleAt ?? 0), /not yet/);
  assert.deepEqual(done, { winner: "a", taken: { a: 10, b: 5 }, mode: "race" });
  assert.equal(state.log.length, RACE_CARDS);
  assert.equal(state.phase, "over");
  assert.equal(rules.turn(state), null);
  const view = rules.view(state, "b", { done: true });
  assert.equal(view.centre, null);
  assert.equal(view.left, 0);
  // Every card that went by is a different one.
  assert.equal(new Set(state.log.map((entry) => entry.card)).size, RACE_CARDS);
});

// ---------- time trial ----------

/** Plays `seat`'s trial: `mistakes` wrong taps on the first card, one right tap per card, `gap` ms apart. */
function runTrial(state, seat, { at, gap = 900, mistakes = 0 }) {
  state = play(state, seat, { type: "begin" }, at).state;
  const startsAt = state.runs[seat].startsAt;
  const run = state.secret.run;
  const taps = [];
  let n = 0;
  for (let step = 0; step < TRIAL_CARDS; step += 1) {
    const right = common(state.seed, run[step], run[step + 1]);
    if (step === 0)
      for (let i = 0; i < mistakes; i += 1) taps.push({ n: n++, step, symbol: cardSymbols(state.seed, run[0]).find((s) => s !== right) });
    taps.push({ n: n++, step, symbol: right });
  }
  // Send them in a few batches, the way the screen does while a request is in flight.
  let outcome;
  for (let i = 0; i < taps.length; i += 7) {
    const batch = taps.slice(i, i + 7);
    const last = batch[batch.length - 1];
    outcome = play(state, seat, { type: "taps", taps: batch }, startsAt + gap * (last.step + 1));
    state = outcome.state;
  }
  return { state, done: outcome.done ?? null, startsAt };
}

test("Time trial: the run stays hidden until you begin; begin stamps a 3-second countdown on the server", () => {
  const state = start("trial");
  assert.equal(state.mode, "trial");
  assert.equal(state.secret.run.length, TRIAL_CARDS + 1);
  assert.equal(new Set(state.secret.run).size, TRIAL_CARDS + 1);
  assert.equal(rules.turn(state).length, 2);
  const before = rules.view(state, "a", { done: false });
  assert.equal(before.me.run, undefined);
  assert.equal(before.secret, undefined);
  const text = JSON.stringify(before);
  assert.ok(!text.includes("symbols"), "no card shows before the run begins");
  refused(() => play(state, "a", { type: "taps", taps: [{ n: 0, step: 0, symbol: 0 }] }, T0), /start your run/);
  const begun = play(state, "a", { type: "begin" }, T0).state;
  assert.equal(begun.runs.a.startsAt, T0 + COUNTDOWN_MS);
  refused(() => play(begun, "a", { type: "begin" }, T0 + 1), /already started/);
  const mine = rules.view(begun, "a", { done: false });
  assert.equal(mine.me.run.length, TRIAL_CARDS + 1);
  assert.deepEqual(mine.me.run[0].symbols, cardSymbols(begun.seed, begun.secret.run[0]));
  // Partner B still sees no cards, and that partner A has started.
  const his = rules.view(begun, "b", { done: false });
  assert.ok(!JSON.stringify(his).includes("symbols"));
  assert.deepEqual(his.them, { started: true, stale: false, finished: false, step: 0 }, "no start time, only whether it went stale");
  const old = { ...begun, runs: { ...begun.runs, a: { ...begun.runs.a, startsAt: Date.now() - STALE_RUN_MS - 1000 } } };
  assert.equal(rules.view(old, "b", { done: false }).them.stale, true, "a run started 10+ minutes ago and never finished");
  // Taps during the countdown are turned away.
  const right = common(begun.seed, begun.secret.run[0], begun.secret.run[1]);
  refused(() => play(begun, "a", { type: "taps", taps: [{ n: 0, step: 0, symbol: right }] }, T0 + COUNTDOWN_MS - 1), /wait for it/);
});

test("Time trial taps: mistakes add 2 s each, resent taps never count twice, gaps and stale steps are refused", () => {
  let state = play(start("trial"), "a", { type: "begin" }, T0).state;
  const go = state.runs.a.startsAt;
  const run = state.secret.run;
  const right = common(state.seed, run[0], run[1]);
  const wrong = cardSymbols(state.seed, run[1]).find((s) => s !== right);
  const neither = Array.from({ length: DECK_SIZE }, (_, i) => i).find((s) => !cardSymbols(state.seed, run[0]).includes(s) && !cardSymbols(state.seed, run[1]).includes(s));
  const batch = [
    { n: 0, step: 0, symbol: wrong },
    { n: 1, step: 0, symbol: right },
  ];
  state = play(state, "a", { type: "taps", taps: batch }, go + 1500).state;
  assert.deepEqual([state.runs.a.step, state.runs.a.misses, state.runs.a.taps], [1, 1, 2]);
  // The same batch again (a retry after a dropped answer) changes nothing.
  const again = play(state, "a", { type: "taps", taps: batch }, go + 1600).state;
  assert.deepEqual(again.runs.a, state.runs.a);
  refused(() => play(state, "a", { type: "taps", taps: [{ n: 3, step: 1, symbol: 0 }] }, go + 1700), /missing/);
  refused(() => play(state, "a", { type: "taps", taps: [{ n: 2, step: 0, symbol: right }] }, go + 1700), /gone by/);
  refused(() => play(state, "a", { type: "taps", taps: [] }, go + 1700), /didn’t make sense/);
  refused(() => play(state, "a", { type: "taps", taps: Array.from({ length: 41 }, (_, i) => ({ n: 2 + i, step: 1, symbol: 0 })) }, go + 1700), /didn’t make sense/);
  refused(() => play(state, "a", { type: "spin" }, go + 1700), /didn’t make sense/);
  const next = common(state.seed, run[1], run[2]);
  const neither2 = Array.from({ length: DECK_SIZE }, (_, i) => i).find((s) => !cardSymbols(state.seed, run[1]).includes(s) && !cardSymbols(state.seed, run[2]).includes(s));
  refused(() => play(state, "a", { type: "taps", taps: [{ n: 2, step: 1, symbol: neither2 }] }, go + 1700), /on the cards/);
  assert.ok(next != null && neither != null);
});

test("Time trial: the server's clock decides the time; the lower time wins; theirs stays hidden until you finish", () => {
  let state = start("trial", 21);
  // Partner A plays first: 20 cards, 0.9 s each, two mistakes (+4 s).
  const hers = runTrial(state, "a", { at: T0, gap: 900, mistakes: 2 });
  state = hers.state;
  assert.equal(hers.done, null);
  assert.equal(state.runs.a.doneAt, hers.startsAt + 900 * TRIAL_CARDS);
  assert.equal(state.runs.a.time, 900 * TRIAL_CARDS + 2 * PENALTY_MS);
  assert.deepEqual(rules.turn(state), ["b"], "now it's his turn (he hears about it)");
  const notice = rules.notify({ state, by: "a", to: "b", names, what: "move" });
  assert.match(notice.body, /finished the run/);
  // Partner B can't see partner A's time yet.
  const his = rules.view(state, "b", { done: false });
  assert.deepEqual(his.them, { started: true, stale: false, finished: true, step: TRIAL_CARDS });
  refused(() => play(state, "a", { type: "taps", taps: [{ n: 99, step: 20, symbol: 0 }] }, T0 + 99_000), /finished/);
  // Partner B plays an hour later, a little faster per card but with three mistakes.
  const later = T0 + 3_600_000;
  const begun = play(state, "b", { type: "begin" }, later).state;
  assert.deepEqual(rules.turn(begun), ["b"]);
  const run = runTrial(state, "b", { at: later, gap: 850, mistakes: 3 });
  assert.equal(run.state.runs.b.time, 850 * TRIAL_CARDS + 3 * PENALTY_MS);
  assert.deepEqual(run.done, {
    winner: "a",
    times: { a: 22_000, b: 23_000 },
    misses: { a: 2, b: 3 },
    mode: "trial",
  });
  const end = rules.view(run.state, "b", { done: true });
  assert.equal(end.them.time, 22_000);
  const body = rules.notify({ state: run.state, by: "b", to: "a", names, what: "done", done: run.done });
  assert.match(body.title, /faster/);
  assert.match(body.body, /22\.0 s/);
});

test("Time trial: both playing at once, partner A sees partner B's progress but not partner B's time; equal times draw", () => {
  let state = start("trial", 5);
  state = play(state, "a", { type: "begin" }, T0).state;
  state = play(state, "b", { type: "begin" }, T0 + 10).state;
  assert.equal(rules.turn(state).length, 2);
  const a = runTrial(start("trial", 5), "a", { at: T0, gap: 1000 });
  const b = runTrial(a.state, "b", { at: T0, gap: 1000 });
  assert.equal(b.done.winner, "draw");
});

test("Ending early is fair: a give-up while they're still here; called or awarded only once they've gone", () => {
  const T = T0 + 600_000;
  const here = hereAt(T);
  const gone = hereAt(T, { b: 40_000, a: 40_000 });
  // Trials.
  const state = play(start("trial"), "a", { type: "begin" }, T0).state;
  assert.deepEqual(rules.end(state, { seat: "a", now: T, presence: here }), { winner: null, ended: "abandoned" }, "he hasn't started: it just goes away");
  assert.deepEqual(rules.end(state, { seat: "b", now: T, presence: here }), {}, "she has started, he hasn't: if he stops, she wins");
  const finished = runTrial(start("trial", 8), "a", { at: T0 }).state;
  const running = play(finished, "b", { type: "begin" }, T - 60_000).state;
  assert.deepEqual(rules.end(running, { seat: "a", now: T, presence: here }), {}, "he's mid-run and here: ending gives him the win");
  assert.deepEqual(rules.end(running, { seat: "a", now: T, presence: gone }), { winner: "a", ended: "unfinished", mode: "trial" }, "he walked away");
  const stale = play(finished, "b", { type: "begin" }, T - STALE_RUN_MS - 5000).state;
  assert.deepEqual(rules.end(stale, { seat: "a", now: T, presence: here }), { winner: "a", ended: "unfinished", mode: "trial" }, "a run started long ago and never finished");
  assert.deepEqual(rules.end(running, { seat: "b", now: T, presence: here }), {}, "if he stops, she wins as usual");
  // Races.
  assert.deepEqual(rules.end(start("race"), { seat: "b", now: T, presence: here }), { winner: null, ended: "abandoned" });
  const level = racing();
  const ahead = play(level, "b", { round: 1, symbol: answers(level, "b").right }, level.goAt + 300).state;
  assert.deepEqual(rules.end(ahead, { seat: "b", now: T, presence: here }), {}, "leading 1-0 while she's here: ending is a give-up, she wins");
  assert.deepEqual(rules.end(ahead, { seat: "b", now: T, presence: gone }), { winner: "b", ended: "called", taken: { a: 0, b: 1 }, mode: "race" });
  assert.deepEqual(rules.end(ahead, { seat: "a", now: T, presence: gone }).winner, "b", "called where it stands either way");
  assert.deepEqual(rules.end(level, { seat: "b", now: T, presence: gone }), { winner: null, ended: "abandoned" }, "level and she's gone: it doesn't count");
  assert.deepEqual(rules.end(level, { seat: "b", now: T }), { winner: null, ended: "abandoned" }, "no presence known counts as gone");
  // A glance at another app (stepped away 3 s ago) isn't gone: ending is still a give-up.
  const glance = { a: null, b: T, seen: { a: T - 3000, b: T } };
  assert.deepEqual(rules.end(ahead, { seat: "b", now: T, presence: glance }), {}, "she only glanced away");
  assert.deepEqual(rules.end(running, { seat: "a", now: T, presence: { a: T, b: null, seen: { a: T, b: T - 3000 } } }), {});
  // Gone means not in the game at all for 30 s, even counting before the step away.
  const left = { a: null, b: T, seen: { a: T - 31_000, b: T } };
  assert.deepEqual(rules.end(ahead, { seat: "b", now: T, presence: left }).ended, "called");
});

test("After a swap, a tap that's right for the card you briefly held isn't a slip", () => {
  const state = racing(31);
  const go = state.goAt;
  const first = play(state, "b", { round: 1, symbol: answers(state, "b").right, seen: 420 }, go + 440).state;
  const swapped = play(first, "a", { round: 1, symbol: answers(state, "a").right, seen: 300 }, go + 560).state;
  // Partner B's phone already showed round 2 with the card partner B had taken; partner B taps what it shares with the new one.
  const ghost = common(state.seed, state.centre, swapped.centre);
  const real = answers(swapped, "b").right;
  if (ghost !== real) refused(() => play(swapped, "b", { round: 2, symbol: ghost }, swapped.goAt + 300), /went to them/);
  // A genuinely wrong one still freezes.
  const slip = cardSymbols(swapped.seed, swapped.hands.b).find((sym) => sym !== real && sym !== ghost && !cardSymbols(swapped.seed, state.centre).includes(sym));
  assert.equal(play(swapped, "b", { round: 2, symbol: slip }, swapped.goAt + 300).state.misses.b, 1);
});

test("Live races: go, taps, pause and resume follow who's really here", () => {
  const T = T0 + 50_000;
  const state = start("race");
  refused(() => play(state, "a", { type: "go" }, T, hereAt(T, { b: 20_000 })), /both/);
  const going = play(state, "a", { type: "go" }, T, hereAt(T)).state;
  const go = going.goAt;
  const right = answers(going, "a").right;
  // Partner B hasn't beaten for 20 s: partner A's taps don't count, and partner A can say the race is paused.
  const gone = hereAt(go + 100, { b: 21_000 });
  // Nor do anyone's while it's partner A's own heartbeat that has gone quiet (no solo window either way).
  refused(() => play(going, "b", { round: 1, symbol: answers(going, "b").right }, go + 100, hereAt(go + 100, { a: 21_000 })), /paused/);
  refused(() => play(going, "a", { round: 1, symbol: right }, go + 100, hereAt(go + 100, { a: 21_000 })), /paused/);
  refused(() => play(going, "a", { round: 1, symbol: right }, go + 100, gone), /paused/);
  refused(() => play(going, "a", { type: "pause" }, go + 100, hereAt(go + 100)), /here/);
  const paused = play(going, "a", { type: "pause" }, go + 100, gone).state;
  assert.equal(paused.pausedAt, go + 100);
  refused(() => play(paused, "a", { round: 1, symbol: right }, go + 5000, hereAt(go + 5000)), /paused/);
  refused(() => play(paused, "a", { type: "resume" }, go + 5000, gone), /both/);
  // Partner B is back: a fresh middle card (the one that was up may have been studied), after a 3 · 2 · 1.
  const back = play(paused, "b", { type: "resume" }, go + 9000, hereAt(go + 9000)).state;
  assert.equal(back.pausedAt, null);
  assert.equal(back.resumed, 1);
  assert.equal(back.goAt, go + 9000 + COUNTDOWN_MS);
  assert.notEqual(back.centre, paused.centre, "a different card");
  assert.ok(![back.hands.a, back.hands.b].includes(back.centre));
  assert.ok(!back.secret.pile.includes(back.centre), "not one still to come");
  assert.equal(back.secret.spare.length, paused.secret.spare.length, "the old one goes back under the spares");
  assert.ok(back.secret.spare.includes(paused.centre));
  const right2 = answers(back, "a").right;
  refused(() => play(back, "a", { type: "resume" }, go + 9001, hereAt(go + 9001)), /nothing/);
  refused(() => play(back, "a", { round: 1, symbol: right2 }, go + 9100, hereAt(go + 9100)), /wait for it/);
  const took = play(back, "a", { round: 1, symbol: right2 }, back.goAt + 500, hereAt(back.goAt + 500)).state;
  assert.equal(took.last.by, "a");
  // Later cards come back after the short gap.
  const paused2 = play(took, "b", { type: "pause" }, took.goAt + 100, hereAt(took.goAt + 100, { a: 20_000 })).state;
  const back2 = play(paused2, "a", { type: "resume" }, took.goAt + 4000, hereAt(took.goAt + 4000)).state;
  assert.equal(back2.goAt, took.goAt + 4000 + COUNTDOWN_MS);
  assert.equal(back2.resumed, 2);
});

test("Close calls: a quicker claim within the grace window swaps the take; claims stay within the server's measure", () => {
  assert.equal(claimFor(300, 400), 300);
  assert.equal(claimFor(-50, 400), 0, "never negative");
  assert.equal(claimFor(9999, 400), 400, "never more than the server measured");
  assert.equal(claimFor(10, 1800), 1800 - CLAIM_SLACK_MS, "never more than the slack quicker than the server saw it");
  assert.equal(claimFor(undefined, 700), 700);
  const state = racing(31);
  const go = state.goAt;
  const hers = answers(state, "a").right;
  const his = answers(state, "b").right;
  // Partner B is nearer the server: partner B's tap lands first (seen 420 ms on partner B's phone)...
  const first = play(state, "b", { round: 1, symbol: his, seen: 420 }, go + 440).state;
  assert.equal(first.last.by, "b");
  assert.equal(first.round, 2);
  // ...but partner A saw it and tapped sooner on partner A's (300 ms), and partner A's tap arrives 120 ms later: partner A's.
  const swapped = play(first, "a", { round: 1, symbol: hers, seen: 300 }, go + 560).state;
  assert.equal(swapped.last.by, "a");
  assert.equal(swapped.last.swapped, true);
  assert.equal(swapped.last.at, first.last.at, "the grace window doesn't stretch");
  assert.deepEqual(swapped.taken, { a: 1, b: 0 });
  assert.equal(swapped.hands.a, state.centre, "the card is hers");
  assert.equal(swapped.hands.b, state.hands.b, "his card is back");
  assert.equal(swapped.log.length, 1);
  assert.equal(swapped.round, 2, "the next card is unchanged");
  assert.equal(swapped.goAt, first.goAt);
  // Partner B can't claim it back, not with an equal claim, nor a quicker one: a swapped take is final.
  refused(() => play(swapped, "b", { round: 1, symbol: his, seen: 300 }, go + 600), /too slow/);
  refused(() => play(swapped, "b", { round: 1, symbol: his, seen: 50 }, go + 600), /too slow/);
  // A slower claim of partner A's would not have swapped; nor would a wrong picture, nor after the window.
  refused(() => play(first, "a", { round: 1, symbol: hers, seen: 450 }, go + 560), /too slow/);
  refused(() => play(first, "a", { round: 1, symbol: answers(state, "a").wrong, seen: 100 }, go + 560), /too slow/);
  refused(() => play(first, "a", { round: 1, symbol: hers, seen: 100 }, first.last.at + GRACE_MS + 1), /too slow/);
  // Claiming "0 ms" counts only as quick as the server allows (its measure minus the slack, never below 0).
  const cheeky = play(first, "a", { round: 1, symbol: hers, seen: -100 }, go + 560).state;
  assert.equal(cheeky.last.ms, 0);
  refused(() => play(first, "a", { round: 1, symbol: hers, seen: 9999 }, go + 560), /too slow/, "a claim can't be slower than the server's measure either");
});

test("Close calls on the last card: the grace window can change who wins before it settles", () => {
  let state = racing(13);
  for (let round = 1; round < RACE_CARDS; round += 1) state = play(state, round % 2 ? "a" : "b", { round, symbol: answers(state, round % 2 ? "a" : "b").right }, state.goAt + 300).state;
  assert.deepEqual(state.taken, { a: 7, b: 7 });
  const go = state.goAt;
  const hisLast = play(state, "b", { round: RACE_CARDS, symbol: answers(state, "b").right, seen: 500 }, go + 500).state;
  assert.equal(hisLast.phase, "final");
  const hersLast = play(hisLast, "a", { round: RACE_CARDS, symbol: answers(state, "a").right, seen: 350 }, go + 650).state;
  assert.equal(hersLast.last.by, "a");
  const end = play(hersLast, "b", { type: "settle" }, hersLast.settleAt);
  assert.deepEqual(end.done, { winner: "a", taken: { a: 8, b: 7 }, mode: "race" });
  // Ending during the settle simply finishes it.
  assert.deepEqual(rules.end(hersLast, { seat: "b", now: go + 700, presence: hereAt(go + 700) }), { winner: "a", taken: { a: 8, b: 7 }, mode: "race", ended: undefined });
});

test("Time trial clock: the phone's own time for each tap, kept within the server's measure", () => {
  let state = play(start("trial", 3), "a", { type: "begin" }, T0).state;
  const go = state.runs.a.startsAt;
  const run = state.secret.run;
  const taps = [];
  for (let step = 0; step < TRIAL_CARDS; step += 1) taps.push({ n: step, step, symbol: common(state.seed, run[step], run[step + 1]), at: 500 * (step + 1) });
  // Sent in two batches: the second reaches the server 400 ms after partner A's last tap (a slow trip).
  state = play(state, "a", { type: "taps", taps: taps.slice(0, 10) }, go + 5000 + 150).state;
  assert.equal(state.runs.a.lastAt, 5000);
  state = play(state, "a", { type: "taps", taps: taps.slice(10) }, go + 10_000 + 400).state;
  assert.equal(state.runs.a.time, 10_000, "her own 10.0 s, not the server's 10.4 s");
  // Claims can't be quicker than the slack, slower than the server, or go back in time.
  let other = play(start("trial", 3), "b", { type: "begin" }, T0).state;
  const go2 = other.runs.b.startsAt;
  const r2 = other.secret.run;
  const fast = Array.from({ length: TRIAL_CARDS }, (_, step) => ({ n: step, step, symbol: common(other.seed, r2[step], r2[step + 1]), at: step === 5 ? 100 : 10 }));
  other = play(other, "b", { type: "taps", taps: fast }, go2 + 12_000).state;
  assert.equal(other.runs.b.time, 12_000 - CLAIM_SLACK_MS, "claiming 10 ms counts as the server's measure minus the slack");
  const slow = play(play(start("trial", 3), "b", { type: "begin" }, T0).state, "b", { type: "taps", taps: fast.map((t) => ({ ...t, at: 99_999 })) }, go2 + 12_000).state;
  assert.equal(slow.runs.b.time, 12_000, "never more than the server saw");
});

test("Notifications: a race invites, a trial says play whenever; no pushes mid-race", () => {
  assert.match(rules.notify({ state: start("race"), by: "a", to: "b", names, what: "start" }).body, /race you/);
  assert.match(rules.notify({ state: start("trial"), by: "b", to: "a", names, what: "start" }).body, /whenever/);
  assert.equal(rules.notify({ state: racing(), by: "b", to: "a", names, what: "move" }), null);
  const done = { winner: "b", taken: { a: 6, b: 9 }, mode: "race" };
  assert.match(rules.notify({ state: racing(), by: "b", to: "a", names, what: "done", done }).body, /Partner B won 9–6/);
});

// ---------- through the real API ----------

test("Through the API: start a race, go, simultaneous taps (one takes it, one is too slow), then a full trial", async (t) => {
  const api = await apiHarness();
  const her = await api.unlock("a");
  const him = await api.unlock("b");
  const started = await api.call(her, "me/duo/games/one-in-common/start", { body: { options: { mode: "race" } } }, 201);
  const match = started.match;
  assert.equal(match.view.mode, "race");
  assert.equal(match.view.secret, undefined);
  assert.equal(match.turn, "b", "a race nobody joined yet is on the one invited");
  const list = await api.call(her, "me/duo");
  assert.equal(list.games["one-in-common"].live.yourTurn, false, "the starter's tab doesn't say 'your move'");
  // Not both here yet: "go" is turned away.
  const alone = await api.move(her, match, { type: "go" });
  assert.equal(alone.status, 400);
  assert.match(alone.data.message, /both/);
  // Both phones open the game (heartbeats), see each other and send "go" at the same moment.
  await api.call(her, "me/duo/here", { body: { game: "one-in-common" } });
  await api.call(him, "me/duo/here", { body: { game: "one-in-common" } });
  const [a, b] = await Promise.all([api.move(her, match, { type: "go" }), api.move(him, match, { type: "go" })]);
  assert.deepEqual([a.status, b.status].sort(), [200, 400]);
  const live = (await api.call(him, "me/duo/games/one-in-common")).match;
  assert.equal(live.view.phase, "play");
  const wait = live.view.goAt - Date.now();
  assert.ok(wait > 2000 && wait <= COUNTDOWN_MS + 50, `goAt ${wait} ms away`);
  // A tap before the card opens is refused with the latest board.
  const early = await api.move(her, live, { round: 1, symbol: common(live.view.seed, live.view.hands.a.id, live.view.centre.id) });
  assert.equal(early.status, 400);
  assert.match(early.data.message, /wait for it/);
  await new Promise((resolve) => setTimeout(resolve, wait + 20));
  const hers = common(live.view.seed, live.view.hands.a.id, live.view.centre.id);
  const his = common(live.view.seed, live.view.hands.b.id, live.view.centre.id);
  const [x, y] = await Promise.all([api.move(her, live, { round: 1, symbol: hers }), api.move(him, live, { round: 1, symbol: his })]);
  const statuses = [x.status, y.status];
  assert.deepEqual([...statuses].sort(), [200, 400], JSON.stringify([x.data, y.data]));
  const loser = x.status === 400 ? x : y;
  assert.match(loser.data.message, /too slow/);
  assert.equal(loser.data.match.view.round, 2, "the refusal carries the latest board");
  const winner = x.status === 200 ? "a" : "b";
  assert.equal(loser.data.match.view.last.by, winner);
  assert.equal(loser.data.match.view.taken[winner], 1);
  // Play the rest on the engine with a moved-on clock (no waiting for every card), both still here.
  const { moveDuo, setHere } = api.duo;
  let row = loser.data.match;
  for (let round = 2; round <= RACE_CARDS; round += 1) {
    const view = (await api.call(her, "me/duo/games/one-in-common")).match.view;
    const seat = round % 2 ? "a" : "b";
    const symbol = common(view.seed, view.hands[seat].id, view.centre.id);
    const now = new Date(view.goAt + 300);
    for (const who of ["a", "b"]) await setHere(api.db, ME[who], "one-in-common", { now });
    row = await moveDuo(api.db, ME[seat], row.id, { version: 0, move: { round, symbol } }, { now, send: async () => null });
  }
  assert.equal(row.status, "active", "the last card waits out its grace window");
  assert.equal(row.view.phase, "final");
  const settleAt = Date.parse(row.updatedAt) + GRACE_MS;
  row = await moveDuo(api.db, ME.a, row.id, { version: 0, move: { type: "settle" } }, { now: new Date(settleAt), send: async () => null });
  assert.equal(row.status, "done");
  const totals = row.result.taken;
  assert.equal(totals.a + totals.b, RACE_CARDS);
  const after = await api.call(him, "me/duo/games/one-in-common");
  assert.equal(after.stats.played, 1);
  assert.equal(after.stats[row.result.winner], 1);
  t.diagnostic(`race ${totals.a}–${totals.b}`);

  // A time trial next: partner A begins and plays a few taps over HTTP; partner B hears nothing of partner A's time.
  const trial = (await api.call(him, "me/duo/games/one-in-common/start", { body: { options: { mode: "trial" } } }, 201)).match;
  assert.equal(trial.view.mode, "trial");
  const begun = await api.move(her, trial, { type: "begin" });
  assert.equal(begun.status, 200);
  assert.equal(begun.data.view.me.run.length, TRIAL_CARDS + 1);
  const hisView = (await api.call(him, "me/duo/games/one-in-common")).match.view;
  assert.ok(!JSON.stringify(hisView).includes("symbols"));
  // Finish both runs on the engine's clock.
  const play = async (seat, at) => {
    let view = (await moveDuo(api.db, ME[seat], trial.id, { version: 0, move: { type: "begin" } }, { now: new Date(at), send: async () => null }).catch(() => null))?.view;
    view ??= (await api.call(seat === "a" ? her : him, "me/duo/games/one-in-common")).match.view;
    const startsAt = view.me.startsAt;
    let last;
    for (let step = 0; step < TRIAL_CARDS; step += 1) {
      const symbol = common(view.seed, view.me.run[step].id, view.me.run[step + 1].id);
      last = await moveDuo(api.db, ME[seat], trial.id, { version: 0, move: { type: "taps", taps: [{ n: step, step, symbol }] } }, { now: new Date(startsAt + (step + 1) * (seat === "a" ? 700 : 800)), send: async () => null });
    }
    return last;
  };
  await play("a", Date.now());
  const end = await play("b", Date.now() + 60_000);
  assert.equal(end.status, "done");
  assert.equal(end.result.winner, "a");
  assert.deepEqual(end.result.times, { a: 14_000, b: 16_000 });
  // Ending a trial nobody else started just clears it.
  const third = (await api.call(her, "me/duo/games/one-in-common/start", { body: { options: { mode: "trial" } } }, 201)).match;
  await api.move(her, third, { type: "begin" });
  const ended = await api.call(her, `me/duo/matches/${third.id}/end`, { body: {} });
  assert.equal(ended.result.ended, "abandoned");
  const shown = await api.call(him, "me/duo/games/one-in-common");
  assert.equal(shown.stats.played, 2, "the cancelled trial doesn't count");
});

// The real API, in memory (copied from scripts/test-duo.mjs).
async function apiHarness() {
  for (const name of ["DATABASE_URL", "kData_DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "KLIPY_APP_KEY"])
    process.env[name] = "";
  const phrases = { a: randomBytes(12).toString("hex"), b: randomBytes(12).toString("hex") };
  process.env.NODE_ENV = "production";
  process.env.ILOV3U_ENV = "production";
// Production refuses to start without these (QC6 F2); a test that sets one itself keeps its own.
for (const [name, value] of Object.entries(productionBootVars())) if (!process.env[name]) process.env[name] = value;
  process.env.SUB_HASH_SECRET = randomBytes(32).toString("base64url");
  // Production needs a database address to start (server/env.js); never connected: testDb() hands the server its own.
  process.env.DATABASE_URL = "postgresql://test:test@db.example.invalid/ilov3u";
  process.env.VERCEL_ENV = "production";
  process.env.SITE_URL = "https://ilov3u.love";
  process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
  globalThis.fetch = () => {
    throw new Error("External network is disabled in these tests");
  };
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const schema = await import("../server/db/schema.js");
  const { client, raw, db } = await testDb();
  const handlers = await import("../api/index.js");
  const { default: app } = await import("../server/app.js");
  const duo = await import("../server/lib/duo.js");
  app.onError((error) => {
    throw error;
  });
  const request = (route, { method = "GET", auth, body } = {}) => {
    const original = new URL(`/api/${route}`, "https://ilov3u.love");
    const rewritten = new URL("/api", original);
    rewritten.searchParams.set("__route", original.pathname.slice(5));
    rewritten.searchParams.set("route", original.pathname.slice(5));
    return handlers[method](
      new Request(rewritten, {
        method,
        headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    );
  };
  return {
    db,
    duo,
    unlock: (seat) => bearer(seat),
    async call(auth, route, { body } = {}, status = 200) {
      const response = await request(route, { method: body === undefined ? "GET" : "POST", auth, body });
      const data = await response.json();
      assert.equal(response.status, status, JSON.stringify(data));
      return data;
    },
    async move(auth, match, move) {
      const response = await request(`me/duo/matches/${match.id}/move`, { method: "POST", auth, body: { version: match.version, move } });
      return { status: response.status, data: await response.json() };
    },
  };
}
