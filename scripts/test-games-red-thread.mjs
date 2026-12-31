// Red thread (src/world/play/games/brain/red-thread): every board can be done, in one way only, and is made
// quickly; what a finger, a tap and the hint do; what's kept; its entry in the catalogue. Pure: no server.
import assert from "node:assert/strict";
import { test } from "node:test";
import { performance } from "node:perf_hooks";
import { existsSync, readFileSync } from "node:fs";
import * as rules from "../src/world/play/games/brain/red-thread/logic.js";
import { STICKER_ARTS } from "../src/shared/stickers/names.js";
import STICKERS from "../src/world/play/games/brain/red-thread/stickers.js";
import { checkResult, countFinished, gameEntry } from "../shared/games/catalogue.js";

const LEVELS = 200;
const boards = Array.from({ length: LEVELS }, (_, i) => rules.newBoard(i + 1));
const next = (n, a, b) => (Math.abs(a - b) === n) || (Math.abs(a - b) === 1 && Math.floor(a / n) === Math.floor(b / n));

/** Every way to join the pairs over the whole board, tried one by one (slow and simple, to check the quick count by). */
function byHand(board, most = 2) {
  const { size: n, paths } = board, owner = new Int8Array(n * n).fill(-1);
  paths.forEach((path, p) => (owner[path[0]] = owner[path.at(-1)] = p));
  let found = 0;
  const go = (p, at) => {
    if (found >= most) return;
    if (p === paths.length) return void (found += owner.every((o) => o !== -1) ? 1 : 0);
    const goal = paths[p].at(-1);
    for (const to of rules.near(n)[at]) {
      if (to === goal) go(p + 1, paths[p + 1]?.[0]);
      else if (owner[to] === -1) {
        owner[to] = p;
        go(p, to);
        owner[to] = -1;
      }
    }
  };
  go(0, paths[0][0]);
  return found;
}

test(`${LEVELS} boards: each is covered to the last pin by threads that go from neighbour to neighbour`, () => {
  for (const board of boards) {
    const { level, size, paths, kinds } = board;
    assert.equal(new Set(paths.flat()).size, size * size, `board ${level}: every pin once`);
    assert.equal(paths.flat().length, size * size);
    for (const path of paths) {
      assert.ok(path.length >= 3, `board ${level}: nobody sits right beside the one they belong with`);
      for (let i = 1; i < path.length; i++) assert.ok(next(size, path[i - 1], path[i]), `board ${level}`);
    }
    assert.equal(kinds.length, paths.length);
    assert.equal(kinds[0], 0, "the first pair is the two of us, on the red thread");
    assert.equal(new Set(kinds).size, kinds.length, "no pair twice on one board");
    assert.ok(paths.every((path) => path.length <= paths[0].length), "and ours is the longest thread");
  }
});

test("Each has exactly one answer: the quick count says so, and on the small ones so does trying everything", () => {
  for (const { size, paths, level } of boards) assert.equal(rules.answers(size, paths.map((path) => [path[0], path.at(-1)])), 1, `board ${level}`);
  const small = boards.filter((board) => board.size <= 6);
  assert.ok(small.length >= 10);
  for (const board of small) assert.equal(byHand(board), 1, `board ${board.level}`);
  // The count knows a board with two answers, and one with none.
  assert.equal(rules.answers(2, [[0, 1], [2, 3]]), 1);
  assert.equal(rules.answers(3, [[0, 8]]), 2, "one thread from corner to corner of a 3 x 3 goes more than one way");
  assert.equal(rules.answers(2, [[0, 3], [1, 2]]), 0, "two threads that would have to cross");
});

test("They're made quickly, the same on both phones, and get bigger", () => {
  let worst = 0, all = 0;
  for (let level = 1; level <= LEVELS; level++) {
    const from = performance.now();
    const board = rules.newBoard(level);
    const took = performance.now() - from;
    worst = Math.max(worst, took);
    all += took;
    assert.deepEqual(board, boards[level - 1]);
  }
  assert.ok(all / LEVELS < 120, `${(all / LEVELS).toFixed(1)} ms each`);
  assert.ok(worst < 2500, `${worst.toFixed(0)} ms at worst`);
  assert.equal(boards[0].size, 5);
  assert.ok(boards.some((board) => board.size === 8));
  assert.ok(boards.slice(40).every((board) => board.size >= 6));
  // Made a try at a time while the one before is played: the same board comes out.
  for (const level of [2, 17, 44]) {
    let turn = 0, board = null;
    while (!board) board = rules.makeBoard(level, turn++);
    assert.deepEqual(board, boards[level - 1]);
  }
});

test("A finger along the right way ties every pair, and then it's done", () => {
  for (const board of boards.slice(0, 60)) {
    let threads = rules.noThreads(board);
    board.paths.forEach((path, p) => {
      assert.equal(rules.isDone(board, threads), false);
      // from either end, and with a quick finger that skips pins on a straight stretch
      const way = p % 2 ? [...path].reverse() : path;
      let hand = rules.grab(board, threads, way[0]);
      for (let i = 1; i < way.length; i++) hand = rules.towards(board, hand, way[i]);
      threads = rules.lay(board, threads, hand);
      assert.ok(rules.isTied(board, p, threads[p]), `board ${board.level}, pair ${p}`);
    });
    assert.ok(rules.allTied(board, threads));
    assert.deepEqual(rules.bare(board, threads), []);
    assert.ok(rules.isDone(board, threads));
    assert.ok(rules.fits(board, JSON.parse(JSON.stringify(threads))), "and it can be kept");
  }
});

test("A finger that skips ahead lays the pins between, sideways and along the top and left edges too", () => {
  const board = boards[2], n = board.size;
  for (const path of board.paths) {
    for (const way of [path, [...path].reverse()]) {
      let straight = 1;
      while (straight + 1 < way.length && way[straight + 1] - way[straight] === way[1] - way[0]) straight++;
      const hand = rules.towards(board, rules.grab(board, rules.noThreads(board), way[0]), way[straight]);
      assert.deepEqual(hand.path, way.slice(0, straight + 1), `from ${way[0]} to ${way[straight]} on ${n} x ${n}`);
    }
  }
});

test("Threads never share a pin: running over one cuts it, going back along one's own takes it up again", () => {
  const board = boards[10];
  const [first] = board.paths;
  let hand = rules.grab(board, rules.noThreads(board), first[0]);
  for (const cell of first.slice(1, 4)) hand = rules.towards(board, hand, cell);
  assert.deepEqual(hand.path, first.slice(0, 4));
  hand = rules.towards(board, hand, first[1]);
  assert.deepEqual(hand.path, first.slice(0, 2), "back again");
  // Over every board: whatever way a finger wanders, no pin is ever held twice and other ends are never crossed.
  const random = rules.seeded(9);
  for (const some of boards.slice(0, 80)) {
    let threads = rules.noThreads(some);
    for (let pull = 0; pull < 14; pull++) {
      let held = rules.grab(some, threads, Math.floor(random() * some.size ** 2));
      if (!held) continue;
      for (let i = 0; i < 12; i++) held = rules.towards(some, held, Math.floor(random() * some.size ** 2));
      threads = rules.lay(some, threads, held);
      assert.equal(new Set(threads.flat()).size, threads.flat().length);
      threads.forEach((path, p) => path.forEach((cell) => assert.ok([-1, p].includes(rules.endAt(some, cell)))));
      assert.ok(rules.fits(some, threads));
    }
  }
});

test("Hints alone lead to the end, one pair at a time, a wrong one first", () => {
  for (const board of boards.slice(0, 40)) {
    let threads = rules.noThreads(board), hints = 0;
    while (!rules.isDone(board, threads)) {
      const hint = rules.nextHint(board, threads);
      assert.ok(hint, `board ${board.level}`);
      let hand = rules.grab(board, threads, board.paths[hint.pair][0]);
      for (const cell of board.paths[hint.pair].slice(1)) hand = rules.towards(board, hand, cell);
      threads = rules.lay(board, threads, hand);
      assert.ok((hints += 1) <= board.paths.length);
    }
    assert.equal(rules.nextHint(board, threads), null);
  }
});

test("What was kept comes back only when it still fits the board", () => {
  const board = boards[6], none = rules.noThreads(board);
  assert.ok(rules.fits(board, none));
  for (const bad of [null, undefined, "", {}, [], [[0]], none.map(() => null), none.map((_, i) => (i ? [] : [board.paths[1][0]])), none.map((_, i) => (i ? [] : [board.paths[0][0], 999]))]) assert.equal(rules.fits(board, bad), false, JSON.stringify(bad));
});

test("Its entry: a report the game sends is taken, the best is the board, and the stickers come when they should", () => {
  const entry = gameEntry("red-thread");
  assert.equal(entry.best, "level");
  const given = (reports) => {
    let data = {};
    const stickers = [];
    for (const report of reports) {
      const outcome = countFinished("red-thread", checkResult("red-thread", report), data);
      data = outcome.data;
      stickers.push(...outcome.granted.map((reward) => reward.sticker));
    }
    return stickers;
  };
  const report = (level) => ({ level, size: rules.levelPlan(level).size, pulls: 7 });
  assert.deepEqual(given([1, 2, 3, 4].map(report)), []);
  assert.deepEqual(given([1, 2, 3, 4, 5].map(report)), ["st-red-thread"]);
  assert.deepEqual(given([...Array(60)].map((_, i) => report(i + 1))), ["st-red-thread", "st-bow"]);
  assert.ok(checkResult("red-thread", report(1000)));
  assert.deepEqual(STICKERS.map((sticker) => sticker.id), ["st-red-thread"]);
  for (const sticker of STICKERS) assert.ok(sticker.name && sticker.line && STICKER_ARTS.includes(sticker.art));
});

test("Its card and its cover are there, and its files make no request and name no price", () => {
  const read = (file) => readFileSync(new URL(`../src/world/play/games/brain/red-thread/${file}`, import.meta.url), "utf8");
  assert.ok(existsSync(new URL("../public/covers/red-thread.webp", import.meta.url)));
  assert.match(read("index.js"), /id: "red-thread",\s+shelf: "brain",/);
  for (const file of ["index.js", "Game.jsx", "Loom.jsx", "logic.js", "pairs.jsx", "yarn.js", "harp.js", "red-thread.css"]) assert.doesNotMatch(read(file), /fetch\(|https?:\/\/(?!www\.w3\.org)|\bplus\b.*(ilov3u|member)|\$\d/i, file);
});
