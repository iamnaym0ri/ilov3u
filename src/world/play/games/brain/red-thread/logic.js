// red thread: a board of little pins, and pairs of things that belong together. A thread joins each pair
// from pin to pin, no two threads share a pin, and no pin is left bare. Everything here is plain numbers
// (cells are r * n + c), so it can be tested without a page (scripts/test-games-red-thread.mjs).
//
// A board is made backwards: the whole grid is covered with threads that never touch themselves, then
// `answers` walks the grid row by row and counts every way it could have been tied. Only a board with one
// answer is dealt. Every level is made from its own number, so level 12 is the same board on both phones.

/** Small seeded randomness (mulberry32, public domain): the same level is the same board on both phones. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const nearCache = new Map();
/** For each cell, the cells right beside it: up, right, down, left. */
export function near(n) {
  if (!nearCache.has(n))
    nearCache.set(n, Array.from({ length: n * n }, (_, i) => {
      const r = Math.floor(i / n), c = i % n;
      return [r > 0 && i - n, c < n - 1 && i + 1, r < n - 1 && i + n, c > 0 && i - 1].filter((at) => at !== false);
    }));
  return nearCache.get(n);
}

/** What a level is: how big, and how many pairs. Every fifth board is one to breathe on. */
export function levelPlan(level) {
  if (level <= 1) return { size: 5, pairs: 5 };
  if (level <= 4) return { size: 5, pairs: 4 + (level % 2) };
  if (level <= 12) return level % 5 === 0 ? { size: 5, pairs: 4 } : { size: 6, pairs: level < 9 ? 6 : 5 };
  if (level <= 29) return level % 5 === 0 ? { size: 6, pairs: 5 } : { size: 7, pairs: level < 21 ? 7 : 6 };
  return level % 5 === 0 ? { size: 7, pairs: 6 } : { size: 8, pairs: level % 2 ? 8 : 7 };
}

const SHORTEST = 3;
/**
 * The whole grid covered with `pairs` threads: it starts as rows, then ends reach over and take each
 * other's last pin, again and again. A thread never lies beside itself (it could have cut that corner,
 * and then there would be two answers). Null when it didn't come out.
 */
export function cover(n, pairs, random) {
  const beside = near(n);
  const paths = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => r * n + c));
  const owner = Array(n * n);
  paths.forEach((path, p) => path.forEach((cell) => (owner[cell] = p)));
  const pick = (list) => list[Math.floor(random() * list.length)];
  const touches = (cell, p, but) => beside[cell].some((at) => at !== but && owner[at] === p);
  let alive = paths.map((_, p) => p);
  const turns = n * n * 14;
  for (let turn = 0; turn < turns; turn++) {
    const p = pick(alive);
    const path = paths[p];
    if (random() < 0.5) path.reverse();
    const end = path.at(-1);
    const next = pick(beside[end]);
    const q = owner[next];
    if (q === p) continue;
    const other = paths[q];
    if (other[0] === next) other.reverse();
    if (other.at(-1) !== next) continue;
    // Enough threads left: two of them may become one where their ends meet.
    if (alive.length > pairs && turn > turns * 0.3 && other.every((cell) => !touches(cell, p, cell === next ? end : -1))) {
      path.push(...other.reverse());
      for (const cell of path) owner[cell] = p;
      paths[q] = null;
      alive = alive.filter((id) => id !== q);
    } else if (other.length > SHORTEST && !touches(next, p, end)) {
      other.pop();
      path.push(next);
      owner[next] = p;
    }
  }
  return alive.length === pairs ? alive.map((p) => paths[p]) : null;
}

/**
 * How many ways a board can be tied so that every pin is used, counting no further than two. It goes
 * through the grid once and keeps, for the row in progress, only what the open thread ends are tied to:
 * 0 nothing, 1–99 a pair's number, 100 + k "the open end at k". Boards that look the same from here on
 * are counted together, which is what makes it quick. `most`: give up (and say two) when there are more
 * kinds of rows than this to keep apart.
 */
export function answers(n, ends, most = Infinity) {
  const label = Array(n * n).fill(0);
  ends.forEach(([a, b], i) => (label[a] = label[b] = i + 1));
  // Places 0..n-1: the threads coming down into the columns; n: the one coming from the left.
  let row = new Map([[String.fromCharCode(...Array(n + 1).fill(0)), 1]]);
  for (let cell = 0; cell < n * n; cell++) {
    const c = cell % n, last = c === n - 1, bottom = cell >= n * (n - 1), own = label[cell];
    const next = new Map();
    const keep = (state, ways) => {
      if (last && state[n]) return;
      const key = String.fromCharCode(...state);
      next.set(key, Math.min(2, (next.get(key) ?? 0) + ways));
    };
    // What the open end `was` led to now leads to place `to` (or to a pair's own end).
    const tie = (state, was, to) => {
      if (was >= 100) state[was - 100] = to;
    };
    for (const [key, ways] of row) {
      const state = Array.from(key, (ch) => ch.charCodeAt(0));
      const up = state[c], left = state[n];
      const go = (change) => {
        const copy = state.slice();
        copy[c] = copy[n] = 0;
        if (change(copy) !== false) keep(copy, ways);
      };
      if (own) {
        if (up && left) continue;
        const from = up || left;
        if (from) {
          if (from < 100 && from !== own) continue;
          go((s) => tie(s, from, own));
        } else {
          if (!last) go((s) => void (s[n] = own));
          if (!bottom) go((s) => void (s[c] = own));
        }
      } else if (up && left) {
        if (up === 100 + n) continue; // a ring
        if (up < 100 && left < 100 && up !== left) continue;
        go((s) => {
          tie(s, up, left);
          tie(s, left, up);
        });
      } else if (up || left) {
        const from = up || left;
        if (!last) go((s) => (tie(s, from, 100 + n), void (s[n] = from)));
        if (!bottom) go((s) => (tie(s, from, 100 + c), void (s[c] = from)));
      } else if (!last && !bottom) go((s) => ((s[c] = 100 + n), void (s[n] = 100 + c)));
    }
    if (!next.size) return 0;
    if (next.size > most) return 2;
    row = next;
  }
  return row.get(String.fromCharCode(...Array(n + 1).fill(0))) ?? 0;
}

/** No single try may take longer than a frame or two on a phone. */
const MOST = 900;
/** One try at a level's board: its threads as they lie when it's right, or null. */
function attempt(level, turn) {
  const { size, pairs } = levelPlan(level);
  const paths = cover(size, pairs, seeded(level * 7919 + turn * 104729));
  if (!paths) return null;
  // A few short ones are a kindness, a board full of them is dull; and nobody gets to have it all.
  if (paths.filter((path) => path.length === SHORTEST).length > (size === 5 ? 3 : 2)) return null;
  if (Math.max(...paths.map((path) => path.length)) > size * size * 0.34) return null;
  // The longest is the red one, ours. The others follow, longest first.
  paths.sort((a, b) => b.length - a.length || a[0] - b[0]);
  return answers(size, paths.map((path) => [path[0], path.at(-1)]), MOST) === 1 ? paths : null;
}

/** How many kinds of pairs there are besides the two of us (pairs.jsx draws them). */
export const KINDS = 8;

/**
 * A level: { level, size, paths, kinds }. `kinds[i]` is what pair `i` is; 0 is us, and always red.
 * `makeBoard` tries once and answers null when that try was no good, so the next level can be made a little
 * at a time while this one is played; `newBoard` goes on until there is one.
 */
export function makeBoard(level, turn) {
  const paths = attempt(level, turn);
  if (!paths) return null;
  const random = seeded(level * 31 + 7);
  const hat = Array.from({ length: KINDS }, (_, i) => i + 1);
  for (let i = hat.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [hat[i], hat[j]] = [hat[j], hat[i]];
  }
  return { level, size: levelPlan(level).size, paths, kinds: [0, ...hat.slice(0, paths.length - 1)] };
}
export function newBoard(level) {
  for (let turn = 0; ; turn++) {
    const board = makeBoard(level, turn);
    if (board) return board;
  }
}

/** Threads kept from last time, only if they still fit the board. */
export function fits(board, threads) {
  return (
    Array.isArray(threads) &&
    threads.length === board.paths.length &&
    new Set(threads.flat()).size === threads.flat().length &&
    threads.every(
      (path, pair) =>
        Array.isArray(path) &&
        (!path.length || endAt(board, path[0]) === pair) &&
        path.every((cell, i) => Number.isInteger(cell) && (i === 0 || (near(board.size)[path[i - 1]].includes(cell) && [-1, pair].includes(endAt(board, cell))))),
    )
  );
}

// ---------------------------------------------------------------- pulling a thread
// `threads[p]` is what is laid of pair p: [] or a list of cells that begins at one of its two ends.
// A thread in the hand is { pair, path }; the others keep what they had until the hand lets go, so
// drawing it back again gives back what it crossed.

export const noThreads = (board) => board.paths.map(() => []);
/** Whose end lies on a cell, or -1. */
export const endAt = (board, cell) => board.paths.findIndex((path) => path[0] === cell || path.at(-1) === cell);
export const otherEnd = (board, pair, cell) => (board.paths[pair][0] === cell ? board.paths[pair].at(-1) : board.paths[pair][0]);
export const isTied = (board, pair, path) => path.length > 1 && path.at(-1) === otherEnd(board, pair, path[0]);
export const threadAt = (threads, cell) => threads.findIndex((path) => path.includes(cell));

/** Takes hold: of an end (that thread starts anew from there), or of a thread where it lies. Null on a bare pin. */
export function grab(board, threads, cell) {
  const end = endAt(board, cell);
  if (end !== -1) return { pair: end, path: [cell] };
  const pair = threadAt(threads, cell);
  return pair === -1 ? null : { pair, path: threads[pair].slice(0, threads[pair].indexOf(cell) + 1) };
}

/** One pin further (or back). The same hand when that can't be. */
export function step(board, hand, cell) {
  const { pair, path } = hand;
  const at = path.indexOf(cell);
  if (at !== -1) return at === path.length - 1 ? hand : { pair, path: path.slice(0, at + 1) };
  if (isTied(board, pair, path) || !near(board.size)[path.at(-1)].includes(cell)) return hand;
  const end = endAt(board, cell);
  if (end !== -1 && end !== pair) return hand;
  return { pair, path: [...path, cell] };
}

/** To a pin further off, the way a quick finger went: along the longer side first, and round what's in the way. */
export function towards(board, hand, cell) {
  const n = board.size;
  for (let left = n * 2; left > 0; left--) {
    const at = hand.path.at(-1);
    if (at === cell) return hand;
    if (hand.path.includes(cell)) return step(board, hand, cell);
    const down = Math.floor(cell / n) - Math.floor(at / n), across = (cell % n) - (at % n);
    const ways = [...(down ? [at + Math.sign(down) * n] : []), ...(across ? [at + Math.sign(across)] : [])];
    if (Math.abs(across) > Math.abs(down)) ways.reverse();
    const next = ways.map((way) => step(board, hand, way)).find((moved) => moved !== hand && moved.path.length > hand.path.length);
    if (!next) return hand;
    hand = next;
  }
  return hand;
}

/** The threads with the hand's laid down: what it crosses comes loose from there on. */
export function lay(board, threads, hand) {
  if (!hand) return threads;
  const taken = new Set(hand.path);
  return threads.map((path, pair) => {
    if (pair === hand.pair) return hand.path.length > 1 ? hand.path : [];
    const cut = path.findIndex((cell) => taken.has(cell));
    if (cut === -1) return path;
    // One that was tied has two ends to hang on to: the longer piece stays.
    const last = path.findLastIndex((cell) => taken.has(cell));
    const kept = isTied(board, pair, path) && path.length - 1 - last > cut ? path.slice(last + 1).reverse() : path.slice(0, cut);
    return kept.length > 1 ? kept : [];
  });
}

/** The pins without a thread (an end that waits for its own is one too). */
export function bare(board, threads) {
  const used = new Set(threads.flat());
  return Array.from({ length: board.size ** 2 }, (_, cell) => cell).filter((cell) => !used.has(cell));
}
export const allTied = (board, threads) => threads.every((path, pair) => isTied(board, pair, path));
export const isDone = (board, threads) => allTied(board, threads) && bare(board, threads).length === 0;

const same = (a, b) => a.length === b.length && (a.every((cell, i) => cell === b[i]) || a.every((cell, i) => cell === b[b.length - 1 - i]));
/** The next pair to show the way for: one that's tied the wrong way first, then the shortest that isn't tied. */
export function nextHint(board, threads) {
  const wrong = threads.findIndex((path, pair) => isTied(board, pair, path) && !same(path, board.paths[pair]));
  if (wrong !== -1) return { pair: wrong, wrong: true };
  let pair = -1;
  board.paths.forEach((path, p) => {
    if (!isTied(board, p, threads[p]) && (pair === -1 || path.length < board.paths[pair].length)) pair = p;
  });
  return pair === -1 ? null : { pair, wrong: false };
}
