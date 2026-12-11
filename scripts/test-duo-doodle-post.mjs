// doodle post: the rules (every move, every refusal, the word staying
// secret from the guesser until the end, a whole run), the compact drawing format both drawing games
// share (shared/duo/drawing.js), the live-ink messages, and one run through the real API.
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import rules, { LIMITS, SIDE, TIERS, WORDS, bankFor, patternOf } from "../shared/duo/doodle-post.js";
import { DuoMoveError } from "../shared/duo/kit.js";
import { ERASER, MAX_DT, MAX_GAP, checkDrawing, decodeStroke, drawingChars, encodeStroke, inkUsed, kitOf, pointCount, simplify } from "../shared/duo/drawing.js";
import { TAIL, applyInk, emptyInk, inkMessage } from "../src/world/play/together/games/_draw/live.js";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";
import { bearer } from "./test-support/session.mjs";

/** A seeded [0, 1) generator (mulberry32), so every run deals the same words. */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A wobbly line of `n` points across the page, as a phone would record it. */
function line({ ink = 0, size = 0, n = 20, y = 500, from = 100, height = SIDE, rng = seeded(n) } = {}) {
  const points = Array.from({ length: n }, (_, i) => [Math.min(1000, from + i * 9), Math.max(0, Math.min(height, y + Math.round((rng() - 0.5) * 30))), i * 16]);
  return encodeStroke({ ink, size, gapMs: 400, points });
}
const doodle = (count = 6) => Array.from({ length: count }, (_, i) => line({ ink: i % 6, size: i % 2, y: 120 + i * 120, rng: seeded(i + 1) }));

const refuses = (fn, pattern) =>
  assert.throws(fn, (error) => {
    assert.ok(error instanceof DuoMoveError, `expected a refusal, got ${error}`);
    if (pattern) assert.match(error.message, pattern);
    return true;
  });

function play(state, seat, move, rng = seeded(99)) {
  const outcome = rules.move(state, { seat, move, rng, now: Date.now() });
  return outcome;
}
const view = (state, seat, done = false) => rules.view(state, seat, { done });
/** The current word must not be anywhere in what the guesser is sent. */
function assertHidden(state) {
  const word = state.secret.word;
  const guesser = state.drawer === "a" ? "b" : "a";
  const seen = JSON.stringify(view(state, guesser));
  if (word) assert.ok(!seen.includes(`"${word}"`), `the guesser's view leaks “${word}”`);
  for (const choice of state.secret.choices ?? []) assert.ok(!seen.includes(`"${choice}"`), `the guesser's view leaks the choice “${choice}”`);
  const shown = view(state, guesser);
  assert.equal(shown.word, null);
  assert.equal(shown.choices, null);
  assert.equal(shown.secret, undefined);
  if (state.phase !== "guess") {
    assert.equal(shown.bank, null, "no letters before the doodle is posted");
    assert.equal(shown.pattern, null, "no blanks before the doodle is posted");
  }
}

// ---------- the drawing format ----------

test("Strokes encode compactly and decode back to the same points and times", () => {
  const points = [
    [100, 200, 0],
    [112, 205, 16],
    [130, 199, 33],
    [130, 199, 50],
    [150, 260, 4000],
  ];
  const stroke = encodeStroke({ ink: 3, size: 1, gapMs: 1234, points });
  assert.deepEqual(stroke.slice(0, 4), [kitOf(3, 1), 123, 100, 200]);
  const back = decodeStroke(stroke);
  assert.equal(back.ink, 3);
  assert.equal(back.size, 1);
  assert.equal(back.eraser, false);
  assert.deepEqual(
    back.points.map(([x, y]) => [x, y]),
    points.map(([x, y]) => [x, y]),
  );
  // Centiseconds, never drifting; a long rest is capped.
  assert.deepEqual(
    back.points.map((p) => p[2]),
    [0, 2, 3, 5, 5 + MAX_DT],
  );
  assert.equal(encodeStroke({ ink: 0, size: 0, gapMs: 999_999, points: [[1, 1, 0]] })[1], MAX_GAP);
  assert.equal(decodeStroke(encodeStroke({ ink: ERASER, size: 0, points: [[5, 5, 0]] })).eraser, true);
});

test("Simplifying keeps the ends and the corners, and drops points a straight line covers", () => {
  const straight = Array.from({ length: 50 }, (_, i) => [i * 10, i * 5, i * 16]);
  assert.deepEqual(simplify(straight, 1), [straight[0], straight.at(-1)]);
  const corner = [
    [0, 0, 0],
    [50, 0, 10],
    [100, 0, 20],
    [100, 50, 30],
    [100, 100, 40],
  ];
  assert.deepEqual(simplify(corner, 1), [corner[0], corner[2], corner[4]]);
  assert.deepEqual(simplify([[1, 1, 0]], 1), [[1, 1, 0]]);
});

test("A typical doodle is a few KB; the limits stop an absurd one", () => {
  const typical = Array.from({ length: 30 }, (_, i) => line({ n: 25, y: 30 + i * 30, ink: i % 6, rng: seeded(i + 7) }));
  const chars = drawingChars(typical);
  assert.ok(chars > 1500 && chars < 8000, `a 30-stroke doodle is ${chars} characters`);
  assert.ok(inkUsed(typical, LIMITS) < 0.3);
  assert.equal(pointCount([[0, 0, 1, 1], [0, 0, 1, 1, 1, 1, 1]]), 3);
  assert.deepEqual(checkDrawing(typical, { height: SIDE, limits: LIMITS }), typical);
  assert.notEqual(checkDrawing(typical, { height: SIDE, limits: LIMITS })[0], typical[0], "a clean copy, not the phone's arrays");
});

test("Drawings that don't fit the format are turned away kindly", () => {
  const check = (strokes) => checkDrawing(strokes, { height: SIDE, limits: LIMITS });
  refuses(() => check(null), /didn’t come through/);
  refuses(() => check("strokes"), /didn’t come through/);
  refuses(() => check([]), /draw something first/);
  refuses(() => check([encodeStroke({ ink: ERASER, size: 1, points: [[10, 10, 0], [20, 20, 16]] })]), /draw something first/);
  refuses(() => check([[0, 0, 10]]), /didn’t come through/, "too short");
  refuses(() => check([[0, 0, 10, 10, 5]]), /didn’t come through/, "a half point");
  refuses(() => check([[0, 0, 10.5, 10]]), /didn’t come through/, "not whole numbers");
  refuses(() => check([[0, 0, "10", 10]]), /didn’t come through/);
  refuses(() => check([[14, 0, 10, 10]]), /didn’t come through/, "no such ink");
  refuses(() => check([[-1, 0, 10, 10]]), /didn’t come through/);
  refuses(() => check([[0, MAX_GAP + 1, 10, 10]]), /didn’t come through/);
  refuses(() => check([[0, 0, 1200, 10]]), /didn’t come through/, "off the page");
  refuses(() => check([[0, 0, 10, 10, 0, 2000, 1]]), /didn’t come through/, "walks off the page");
  refuses(() => check([[0, 0, 10, 10, 1, 1, MAX_DT + 1]]), /didn’t come through/);
  refuses(() => check([[0, 0, 10, 10, 1, 1, -1]]), /didn’t come through/);
  refuses(() => check({ length: 1, 0: [0, 0, 1, 1] }), /didn’t come through/);
  // A little past the edge is fine: that's a line leaving the page.
  assert.equal(check([[0, 0, -40, 1040]]).length, 1);
});

test("An absurdly big drawing is refused with a kind message, however it's big", () => {
  const check = (strokes) => checkDrawing(strokes, { height: SIDE, limits: LIMITS });
  const many = Array.from({ length: LIMITS.strokes + 1 }, () => [0, 0, 500, 500]);
  refuses(() => check(many), /too big to post ♡/);
  const long = [encodeStroke({ ink: 0, size: 0, points: Array.from({ length: LIMITS.points + 5 }, (_, i) => [(i * 7) % 1000, (i * 13) % 1000, i]) })];
  refuses(() => check(long), /too big to post ♡/);
  const heavy = Array.from({ length: 300 }, (_, i) => line({ n: 30, y: (i * 3) % 1000, rng: seeded(i) }));
  assert.ok(drawingChars(heavy) > LIMITS.chars);
  refuses(() => check(heavy), /too big to post ♡/);
  assert.ok(inkUsed(heavy, LIMITS) > 1, "the phone's ink pot would have been empty long before");
});

// ---------- the words ----------

test("About 300 words of our own, in three tiers, each spellable from the letter bank", () => {
  const all = Object.values(WORDS).flat();
  assert.ok(all.length >= 300, `${all.length} words`);
  assert.equal(new Set(all).size, all.length, "no word twice");
  for (const tier of TIERS) assert.ok(WORDS[tier.id].length >= 75, `${tier.id}: ${WORDS[tier.id].length}`);
  for (const word of all) {
    assert.match(word, /^[a-z]+( [a-z]+)*$/, word);
    assert.ok(word.replace(/ /g, "").length <= 10, `${word} is too long for the bank`);
    const bank = bankFor(word, seeded(word.length));
    assert.ok(bank.length === 12 || bank.length === 14);
    const left = [...bank];
    for (const letter of word.replace(/ /g, "")) {
      const at = left.indexOf(letter);
      assert.ok(at >= 0, `${word}: the bank is missing a letter`);
      left.splice(at, 1);
    }
  }
  assert.deepEqual(patternOf("ice cream"), [3, 5]);
});

// ---------- the rules ----------

test("Setup: the first player draws and picks from three words the other can't see", () => {
  const state = rules.setup({ first: "b", starter: "a", rng: seeded(1), now: 0, options: {} });
  assert.equal(rules.turn(state), "b");
  assert.equal(state.phase, "pick");
  const mine = view(state, "b");
  assert.equal(mine.choices.length, 3);
  mine.choices.forEach((word, i) => assert.ok(WORDS[TIERS[i].id].includes(word), `${word} is a ${TIERS[i].id} word`));
  assertHidden(state);
});

test("Picking: only the drawer, only once, only one of the three", () => {
  let state = rules.setup({ first: "a", rng: seeded(2) });
  refuses(() => play(state, "b", { type: "pick", choice: 0 }), /drawing this one/);
  for (const choice of [3, -1, "1", 1.5, null, undefined]) refuses(() => play(state, "a", { type: "pick", choice }), /pick one of the three/);
  refuses(() => play(state, "a", { type: "draw", strokes: doodle() }), /pick a word first/);
  refuses(() => play(state, "a", { type: "dance" }), /isn’t a doodle post move/);
  refuses(() => play(state, "a", null), /isn’t a doodle post move/);
  const choices = view(state, "a").choices;
  state = play(state, "a", { type: "pick", choice: 2 }).state;
  assert.equal(state.phase, "draw");
  assert.equal(state.tier, "hard");
  assert.equal(view(state, "a").word, choices[2]);
  assert.deepEqual(view(state, "a").pattern, patternOf(choices[2]));
  assert.equal(rules.turn(state), "a");
  assertHidden(state);
  refuses(() => play(state, "a", { type: "pick", choice: 0 }), /already picked/);
  refuses(() => play(state, "a", { type: "reroll" }), /already picked/);
});

test("New words: once per turn, never the same three, and only for the drawer", () => {
  let state = rules.setup({ first: "a", rng: seeded(3) });
  const before = view(state, "a").choices;
  refuses(() => play(state, "b", { type: "reroll" }), /drawing this one/);
  state = play(state, "a", { type: "reroll" }).state;
  const after = view(state, "a").choices;
  assert.equal(after.length, 3);
  after.forEach((word) => assert.ok(!before.includes(word), `${word} came back`));
  assertHidden(state);
  refuses(() => play(state, "a", { type: "reroll" }), /one new set of words per turn/);
});

test("Drawing: only the drawer, a real drawing, then the guesser gets the blanks and letters (not the word)", () => {
  let state = rules.setup({ first: "a", rng: seeded(4) });
  state = play(state, "a", { type: "pick", choice: 1 }).state;
  refuses(() => play(state, "b", { type: "draw", strokes: doodle() }), /drawing this one/);
  refuses(() => play(state, "b", { type: "guess", guess: "cat" }), /isn’t here yet/);
  refuses(() => play(state, "b", { type: "pass" }), /isn’t here yet/);
  refuses(() => play(state, "a", { type: "draw", strokes: [] }), /draw something first/);
  refuses(() => play(state, "a", { type: "draw" }), /didn’t come through/);
  refuses(() => play(state, "a", { type: "draw", strokes: Array.from({ length: 401 }, () => [0, 0, 1, 1]) }), /too big to post/);
  const strokes = doodle(8);
  const { state: posted, done } = play(state, "a", { type: "draw", strokes, ms: 41_234.7 });
  assert.equal(done, undefined);
  assert.equal(posted.phase, "guess");
  assert.equal(rules.turn(posted), "b");
  assert.equal(posted.drawnMs, 41_235);
  const theirs = view(posted, "b");
  assert.deepEqual(theirs.drawing, strokes);
  assert.deepEqual(theirs.pattern, patternOf(state.secret.word));
  assert.ok(theirs.bank.length >= 12);
  assertHidden(posted);
  refuses(() => play(posted, "a", { type: "draw", strokes }), /guessing your doodle|already posted/);
});

test("Guessing: wrong guesses are kept for the drawer to see; a right one scores and swaps", () => {
  let state = rules.setup({ first: "a", rng: seeded(5) });
  state = play(state, "a", { type: "pick", choice: 1 }).state;
  const word = state.secret.word;
  state = play(state, "a", { type: "draw", strokes: doodle() }).state;
  const bank = state.bank;
  const letters = word.replace(/ /g, "");
  refuses(() => play(state, "a", { type: "guess", guess: letters }), /they’re guessing your doodle/);
  refuses(() => play(state, "a", { type: "pass" }), /they’re guessing your doodle/);
  refuses(() => play(state, "b", { type: "guess", guess: letters.slice(1) }), /fill in every blank/);
  refuses(() => play(state, "b", { type: "guess", guess: 42 }), /fill in every blank/);
  refuses(() => play(state, "b", { type: "guess", guess: "z".repeat(letters.length) }), /use the letters below|fill in/);
  // A wrong guess made from the bank's own letters.
  const wrong = [...letters].reverse().join("") === letters ? null : [...letters].reverse().join("");
  if (wrong) {
    const outcome = play(state, "b", { type: "guess", guess: wrong });
    assert.equal(outcome.done, undefined);
    state = outcome.state;
    assert.equal(state.phase, "guess");
    assert.equal(state.triesCount, 1);
    assert.equal(state.tries[0].replace(/ /g, ""), wrong);
    assertHidden(state);
  }
  const right = play(state, "b", { type: "guess", guess: word.toUpperCase() });
  assert.equal(right.done, undefined);
  state = right.state;
  assert.equal(state.phase, "pick");
  assert.equal(state.drawer, "b", "the guesser draws next");
  assert.equal(state.round, 2);
  assert.equal(state.points, 2);
  assert.deepEqual(state.last, { word, by: "a", guessedBy: "b", points: 2, tries: wrong ? 2 : 1 });
  assert.equal(state.rounds.length, 1);
  assert.equal(state.rounds[0].guessed, true);
  assert.ok(state.rounds[0].drawing.length > 0);
  assert.equal(view(state, "b").choices.length, 3);
  assert.ok(!view(state, "b").choices.includes(word), "a word isn't dealt twice in a run");
  assertHidden(state);
  assert.ok(bank.length >= 12);
});

test("Giving up ends the run: the word is shown, the points stay", () => {
  let state = rules.setup({ first: "b", rng: seeded(6) });
  state = play(state, "b", { type: "pick", choice: 0 }).state;
  const word = state.secret.word;
  state = play(state, "b", { type: "draw", strokes: doodle() }).state;
  state = play(state, "a", { type: "guess", guess: word }).state;
  state = play(state, "a", { type: "pick", choice: 2 }).state;
  const second = state.secret.word;
  state = play(state, "a", { type: "draw", strokes: doodle(3) }).state;
  refuses(() => play(state, "a", { type: "pass" }), /guessing your doodle/);
  const { state: over, done } = play(state, "b", { type: "pass" });
  assert.deepEqual(done, { won: true, score: 1, rounds: 1, word: second, ended: "passed" });
  assert.equal(rules.turn(over), null);
  assert.equal(view(over, "b", true).word, second);
  assert.equal(over.rounds.length, 2);
  assert.equal(over.rounds[1].guessed, false);
  assert.ok(over.rounds[1].drawing.length > 0, "the one that got away is in the gallery");
  assert.equal(over.drawing, null, "and isn't kept twice");
  assert.equal(over.last.guessedBy, null);
  // Nothing won yet: the run isn't a win.
  let zero = rules.setup({ first: "a", rng: seeded(7) });
  zero = play(zero, "a", { type: "pick", choice: 0 }).state;
  zero = play(zero, "a", { type: "draw", strokes: doodle() }).state;
  assert.equal(play(zero, "b", { type: "pass" }).done.won, false);
});

test("The next run starts with the one who didn't draw last", () => {
  const row = { first: "a" };
  let state = rules.setup({ first: "a", rng: seeded(3) });
  assert.equal(rules.nextFirst(state, row), "a", "stopped before anything was drawn: the same one starts");
  state = play(state, "a", { type: "pick", choice: 0 }).state;
  assert.equal(rules.nextFirst(state, row), "b", "she's drawing: he starts next");
  const word = state.secret.word;
  state = play(state, "a", { type: "draw", strokes: doodle() }).state;
  assert.equal(rules.nextFirst(state, row), "b");
  state = play(state, "b", { type: "guess", guess: word }).state;
  // Stopped right after the right guess (partner B is picking, hasn't drawn): partner B starts the next run.
  assert.equal(state.phase, "pick");
  assert.equal(rules.nextFirst(state, row), "b", "the one about to draw, not the one who just drew");
  state = play(state, "b", { type: "pick", choice: 0 }).state;
  state = play(state, "b", { type: "draw", strokes: doodle() }).state;
  const { state: over } = play(state, "a", { type: "pass" });
  assert.equal(rules.nextFirst(over, row), "a", "a give-up hands the pencil over");
  assert.equal(rules.setup({ first: "b", rng: seeded(4) }).drawer, "b", "setup draws with the engine's first");
});

test("Ending from the menu keeps the run's points", () => {
  let state = rules.setup({ first: "a", rng: seeded(8) });
  assert.deepEqual(rules.end(state, { seat: "a" }), { score: 0, won: null, rounds: 0 }, "an empty run neither counts nor breaks a streak");
  state = play(state, "a", { type: "pick", choice: 2 }).state;
  const word = state.secret.word;
  state = play(state, "a", { type: "draw", strokes: doodle() }).state;
  state = play(state, "b", { type: "guess", guess: word }).state;
  assert.deepEqual(rules.end(state, { seat: "b" }), { score: 3, won: true, rounds: 1 });
});

test("Notifications: the invite, the posted doodle, the end — and never the word before it", () => {
  const names = { a: "Partner A", b: "Partner B" };
  const said = (state, by, what = "move", done) => rules.notify({ state, by, to: by === "a" ? "b" : "a", names, what, done });
  // Partner A starts it but it's partner B's turn to draw first: "start" invites partner B.
  let state = rules.setup({ first: "b", starter: "a", rng: seeded(9) });
  assert.match(rules.notify({ state, by: "a", to: "b", names, what: "start" }).body, /you draw first/);
  state = play(state, "b", { type: "pick", choice: 1 }).state;
  const word = state.secret.word;
  assert.equal(said(state, "b"), null, "his pick is no news for her (null: not even the invite; the posted doodle carries it)");
  state = play(state, "b", { type: "draw", strokes: doodle() }).state;
  const posted = said(state, "b");
  assert.deepEqual(posted, { title: "Partner B sent you a doodle ✉︎", body: "a medium one (2 ♡), can you guess it?" });
  const wrong = [...word.replace(/ /g, "")].reverse().join("");
  if (wrong !== word.replace(/ /g, "")) {
    const tried = play(state, "a", { type: "guess", guess: wrong }).state;
    assert.equal(said(tried, "a"), undefined, "a wrong guess doesn't buzz him");
  }
  const right = play(state, "a", { type: "guess", guess: word }).state;
  assert.ok(!said(right, "a"), "nor does the right one (her doodle will)");
  const { state: over, done } = play(state, "a", { type: "pass" });
  assert.match(said(over, "a", "done", done).body, new RegExp(`it was “${word}”`));
  // Partner A starts and draws first: rerolling and picking stay quiet; partner A's posted doodle is the one push.
  let mine = rules.setup({ first: "a", starter: "a", rng: seeded(11) });
  mine = play(mine, "a", { type: "reroll" }).state;
  assert.ok(!said(mine, "a"), "new words are no news");
  mine = play(mine, "a", { type: "pick", choice: 0 }).state;
  assert.ok(!said(mine, "a"), "nor is picking");
  mine = play(mine, "a", { type: "draw", strokes: doodle() }).state;
  assert.match(said(mine, "a").title, /Partner A sent you a doodle/);
  for (const text of [posted, said(mine, "a")]) assert.ok(!JSON.stringify(text ?? "").includes(mine.secret?.word ?? "\u0000") && !JSON.stringify(text ?? "").includes(word));
});

test("A whole run: many rounds, swapping, the word always hidden, the state staying small", () => {
  const rng = seeded(10);
  let state = rules.setup({ first: "a", rng });
  let total = 0;
  for (let round = 1; round <= 24; round += 1) {
    const drawer = state.drawer;
    const guesser = drawer === "a" ? "b" : "a";
    assert.equal(rules.turn(state), drawer);
    assertHidden(state);
    const choice = round % 3;
    state = play(state, drawer, { type: "pick", choice }, rng).state;
    assertHidden(state);
    // Big but allowed drawings, so the run's gallery has to make room.
    const strokes = Array.from({ length: 120 }, (_, i) => line({ n: 30, y: (i * 8) % 1000, ink: i % 6, rng: seeded(round * 1000 + i) }));
    assert.ok(drawingChars(strokes) < LIMITS.chars);
    state = play(state, drawer, { type: "draw", strokes }, rng).state;
    assertHidden(state);
    assert.equal(rules.turn(state), guesser);
    state = play(state, guesser, { type: "guess", guess: state.secret.word }, rng).state;
    total += TIERS[choice].points;
    assert.equal(state.points, total);
    assert.equal(state.drawer, guesser);
    const size = JSON.stringify(state).length;
    assert.ok(size < 100_000, `round ${round}: the state is ${size} characters`);
  }
  assert.ok(state.rounds.some((r) => r.drawing === null), "the oldest doodles gave up their drawings to stay small");
  assert.ok(view(state, "a").rounds.every((r) => r.drawing === null), "mid-run, the gallery's drawings stay on the server");
  assert.ok(JSON.stringify(view(state, "b")).length < 12_000, "so a move's answer stays small");
  assert.ok(state.rounds.at(-1).drawing, "the newest keep theirs");
  assert.equal(new Set(state.rounds.map((r) => r.word)).size, 24, "no word twice in a run");
  const drawer = state.drawer;
  state = play(state, drawer, { type: "pick", choice: 0 }, rng).state;
  state = play(state, drawer, { type: "draw", strokes: doodle() }, rng).state;
  const { done } = play(state, drawer === "a" ? "b" : "a", { type: "pass" }, rng);
  assert.equal(done.score, total);
  assert.equal(done.rounds, 24);
});

// ---------- live ink (the bonus while both are here) ----------

test("Live ink: every message stands alone, so throttling (latest wins) never loses a stroke", () => {
  const strokes = Array.from({ length: 9 }, (_, i) => line({ n: 5 + i, y: 100 + i * 80, rng: seeded(i + 40) }));
  const partial = strokes[3].slice(0, 7);
  let seen = emptyInk("m:1");
  // The first stroke, still being drawn.
  seen = applyInk(seen, inkMessage("m:1", [], partial));
  assert.deepEqual(seen.strokes, []);
  assert.deepEqual(seen.live, partial);
  // Some messages are dropped (throttled): the next one still carries the last few strokes.
  seen = applyInk(seen, inkMessage("m:1", strokes.slice(0, 3), partial));
  assert.deepEqual(seen.strokes, strokes.slice(0, 3));
  seen = applyInk(seen, inkMessage("m:1", strokes.slice(0, 6)));
  assert.deepEqual(seen.strokes, strokes.slice(0, 6));
  assert.equal(seen.live, null);
  // Undo.
  seen = applyInk(seen, inkMessage("m:1", strokes.slice(0, 5)));
  assert.deepEqual(seen.strokes, strokes.slice(0, 5));
  // Too far behind (more than the tail missed): flagged, picture kept, then a full catch-up.
  const fresh = applyInk(emptyInk("m:1"), inkMessage("m:1", strokes.slice(0, 9)));
  assert.equal(fresh.behind, true);
  assert.deepEqual(fresh.strokes, []);
  const caught = applyInk(fresh, { r: "m:1", all: strokes });
  assert.deepEqual(caught.strokes, strokes);
  assert.equal(caught.behind, false);
  assert.ok(inkMessage("m:1", strokes).tail.length <= TAIL);
  // A new drawing starts clean; nonsense is ignored.
  const next = applyInk(caught, inkMessage("m:2", strokes.slice(0, 1)));
  assert.deepEqual(next.strokes, strokes.slice(0, 1));
  assert.equal(next.r, "m:2");
  assert.equal(applyInk(next, null), next);
  assert.equal(applyInk(next, { r: "m:2", n: -1 }), next);
  assert.equal(applyInk(next, { r: "m:2", n: 3, from: 0, tail: [strokes[0]] }).behind, true, "a tail that doesn't add up asks for everything");
});

// ---------- through the API ----------

test("Through the API: pick, post, a wrong and a right guess, then a give-up", async () => {
  const api = await openApi();
  const GAME = "doodle-post";
  const started = await api.json(await api.request(`me/duo/games/${GAME}/start`, { method: "POST", auth: api.her, body: {} }), 201);
  let match = started.match;
  assert.equal(match.first, "a");
  assert.equal(match.view.choices.length, 3);
  const his = await api.json(await api.request(`me/duo/games/${GAME}`, { auth: api.him }));
  assert.equal(his.match.view.choices, null);
  assert.equal(his.match.view.word, null);
  const move = (auth, m, status = 200) => api.request(`me/duo/matches/${match.id}/move`, { method: "POST", auth, body: { version: match.version, move: m } }).then((r) => api.json(r, status));
  const refused = await move(api.him, { type: "pick", choice: 0 }, 400);
  assert.match(refused.message, /drawing this one/);
  match = await move(api.her, { type: "pick", choice: 1 });
  const word = match.view.word;
  assert.ok(WORDS.medium.includes(word));
  const tooBig = await move(api.her, { type: "draw", strokes: Array.from({ length: 300 }, (_, i) => line({ n: 30, y: (i * 3) % 1000, rng: seeded(i) })) }, 400);
  assert.match(tooBig.message, /too big to post ♡/);
  match = await move(api.her, { type: "draw", strokes: doodle(), ms: 12_000 });
  assert.equal(match.turn, "b");
  let theirs = (await api.json(await api.request(`me/duo/games/${GAME}`, { auth: api.him }))).match;
  assert.ok(!JSON.stringify(theirs).includes(`"${word}"`), "the guesser's match never carries the word");
  assert.equal(theirs.view.drawing.length, 6);
  match = theirs;
  const letters = word.replace(/ /g, "");
  const wrong = [...letters].reverse().join("");
  if (wrong !== letters) {
    match = await move(api.him, { type: "guess", guess: wrong });
    assert.equal(match.view.phase, "guess");
    assert.equal(match.view.triesCount, 1);
  }
  match = await move(api.him, { type: "guess", guess: word });
  assert.equal(match.view.phase, "pick");
  assert.equal(match.view.drawer, "b");
  assert.equal(match.view.points, 2);
  assert.equal(match.yourTurn, true);
  match = await move(api.him, { type: "pick", choice: 0 });
  match = await move(api.him, { type: "draw", strokes: doodle(2) });
  match = (await api.json(await api.request(`me/duo/games/${GAME}`, { auth: api.her }))).match;
  const over = await move(api.her, { type: "pass" });
  assert.equal(over.status, "done");
  assert.equal(over.result.score, 2);
  assert.equal(over.result.won, true);
  assert.equal(over.result.ended, "passed");
  assert.ok(over.view.word);
  const after = await api.json(await api.request(`me/duo/games/${GAME}`, { auth: api.him }));
  assert.equal(after.stats.best, 2);
  assert.equal(after.stats.won, 1);
  assert.ok((await api.notified()).includes("b"), "Partner B heard about the start and the posted doodle");
});

/** The real app on an in-memory database, signed in as both of them (copied from test-duo.mjs). */
async function openApi() {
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
  app.onError((error) => {
    throw error;
  });
  function request(route, { method = "GET", auth, body } = {}) {
    const original = new URL(`/api/${route}`, "https://ilov3u.love");
    const rewritten = new URL("/api", original);
    rewritten.search = original.search;
    rewritten.searchParams.set("__route", original.pathname.slice(5));
    rewritten.searchParams.set("route", original.pathname.slice(5));
    return handlers[method](
      new Request(rewritten, {
        method,
        headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    );
  }
  const json = async (response, status = 200) => {
    const data = await response.json();
    assert.equal(response.status, status, JSON.stringify(data).slice(0, 400));
    return data;
  };
  const unlock = (seat) => bearer(seat);
  const her = await unlock("a");
  const him = await unlock("b");
  // Who was told about a match: the rows' `notified` stamps (the push service itself is off here).
  const notified = async () => (await db.select().from(schema.duoMatches)).flatMap((row) => Object.keys(row.notified ?? {}));
  return { request, json, her, him, notified };
}
