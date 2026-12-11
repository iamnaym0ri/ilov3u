// Letter garden's board: the plots, which plots touch, scoring, and
// planting a fresh garden. Plain functions, no word list inside: the rules (shared/duo/letter-garden.js)
// and the screen both import this file, and hand in the word list (lexicon.js) when they need it.
import { randomInt, shuffled } from "../kit.js";

export const ROUND_MS = 80_000;
/** Words that reach the server this long after the round ends still count (a slow network). */
export const GRACE_MS = 5_000;
export const SIZES = [4, 5];
/** A garden is replanted until it holds at least this many words (the design asks 40 / 60; a little
 * richer means more everyday words among the rare ones). */
export const MIN_WORDS = { 4: 60, 5: 100 };
export const MIN_LETTERS = 3;
export const MAX_LETTERS = 12;
/**
 * If the other one never starts their round, you can close the match and keep your garden (no
 * give-up) once this long has passed since your own round ended.
 */
export const KEEP_GARDEN_AFTER_MS = 24 * 3600_000;
/** The most words one round can hold (a 5×5 garden rarely has more than ~700). */
export const MAX_FOUND = 400;

/** Points by length: 3→1, 4→2, 5→4, 6→6, 7→9, 8+→12. */
export function points(word) {
  const n = word.length;
  return n < 3 ? 0 : n === 3 ? 1 : n === 4 ? 2 : n === 5 ? 4 : n === 6 ? 6 : n === 7 ? 9 : 12;
}
export const scoreOf = (words) => words.reduce((sum, word) => sum + points(word), 0);

const NEIGHBOURS = new Map();
/** For each plot, the plots that touch it (8 directions). */
export function neighbours(size) {
  if (!NEIGHBOURS.has(size)) {
    const list = [];
    for (let at = 0; at < size * size; at += 1) {
      const row = Math.floor(at / size);
      const col = at % size;
      const near = [];
      for (let dr = -1; dr <= 1; dr += 1)
        for (let dc = -1; dc <= 1; dc += 1) {
          const r = row + dr;
          const c = col + dc;
          if ((dr || dc) && r >= 0 && r < size && c >= 0 && c < size) near.push(r * size + c);
        }
      list.push(near);
    }
    NEIGHBOURS.set(size, list);
  }
  return NEIGHBOURS.get(size);
}
export const touching = (size, a, b) => a !== b && Math.abs(Math.floor(a / size) - Math.floor(b / size)) <= 1 && Math.abs((a % size) - (b % size)) <= 1;

/** The word a path of plots spells ("qu" plots give two letters). */
export const wordOf = (grid, path) => path.map((at) => grid[at]).join("");

/** Whether `path` is a real trace: plots on the board, each touching the last, none twice. */
export function isTrace(size, path) {
  if (!Array.isArray(path) || !path.length) return false;
  const seen = new Set();
  for (let i = 0; i < path.length; i += 1) {
    const at = path[i];
    if (!Number.isInteger(at) || at < 0 || at >= size * size || seen.has(at)) return false;
    if (i && !touching(size, path[i - 1], at)) return false;
    seen.add(at);
  }
  return true;
}

/**
 * Every word in `lex` (anything with has/hasPrefix) that can be traced on the board, sorted.
 * Depth-first from each plot, giving up on a branch as soon as no word starts that way.
 */
export function solve(grid, size, lex, { min = MIN_LETTERS, max = MAX_LETTERS } = {}) {
  const near = neighbours(size);
  const found = new Set();
  const used = new Uint8Array(size * size);
  const walk = (at, sofar) => {
    const word = sofar + grid[at];
    if (word.length > max || !lex.hasPrefix(word)) return;
    if (word.length >= min && lex.has(word)) found.add(word);
    used[at] = 1;
    for (const next of near[at]) if (!used[next]) walk(next, word);
    used[at] = 0;
  };
  for (let at = 0; at < size * size; at += 1) walk(at, "");
  return [...found].sort();
}

/** One way to trace `word` on the board (a list of plots), or null. */
export function findPath(grid, size, word) {
  const near = neighbours(size);
  const used = new Uint8Array(size * size);
  const walk = (at, rest) => {
    const tile = grid[at];
    if (!rest.startsWith(tile)) return null;
    if (rest.length === tile.length) return [at];
    used[at] = 1;
    for (const next of near[at]) {
      if (used[next]) continue;
      const tail = walk(next, rest.slice(tile.length));
      if (tail) {
        used[at] = 0;
        return [at, ...tail];
      }
    }
    used[at] = 0;
    return null;
  };
  for (let at = 0; at < size * size; at += 1) {
    const path = walk(at, word);
    if (path) return path;
  }
  return null;
}

// ---------- planting ----------

// Our own seed mix (not any game's dice): vowels and consonants drawn from separate bags, so every
// garden has a sensible number of vowels, then shuffled into place.
const VOWELS = { e: 13, a: 10, i: 8.5, o: 8.5, u: 4 };
const CONSONANTS = { s: 8, t: 8, r: 8, n: 8, l: 6, d: 4.5, c: 4, h: 3.5, m: 3.5, p: 3.5, g: 3, b: 2.5, y: 2.5, f: 2, w: 2, k: 1.5, v: 1.2, x: 0.5, z: 0.5, j: 0.4, qu: 0.6 };
const RARE = new Set(["j", "k", "qu", "v", "x", "z"]);
const VOWEL_RANGE = { 4: [5, 7], 5: [8, 11] };
/** How many plots one letter may take: a few of the same vowel is fine, a pile of m's isn't. */
const MOST_OF_ONE = { vowel: { 4: 3, 5: 4 }, consonant: { 4: 2, 5: 3 } };

function draw(bag, rng) {
  const entries = Object.entries(bag);
  let roll = rng() * entries.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [letter, weight] of entries) {
    roll -= weight;
    if (roll < 0) return letter;
  }
  return entries[entries.length - 1][0];
}

/** A random mix of seeds for a size×size garden (before any checks). */
export function seeds(size, rng) {
  const [low, high] = VOWEL_RANGE[size];
  const vowels = low + randomInt(rng, high - low + 1);
  const tiles = [];
  const count = {};
  let rare = 0;
  while (tiles.length < size * size) {
    const vowel = tiles.length < vowels;
    const letter = draw(vowel ? VOWELS : CONSONANTS, rng);
    if ((count[letter] ?? 0) >= MOST_OF_ONE[vowel ? "vowel" : "consonant"][size]) continue;
    if (RARE.has(letter) && (count[letter] || rare >= 2)) continue;
    count[letter] = (count[letter] ?? 0) + 1;
    if (RARE.has(letter)) rare += 1;
    tiles.push(letter);
  }
  return shuffled(tiles, rng);
}

/**
 * Plants a garden: seeds until one holds at least MIN_WORDS words and spells none of the `blocked`
 * words in any direction (blocked is a lexicon of them). Returns the grid and every word in it.
 */
export function plant({ size, rng, lex, blocked, tries = 400 }) {
  let best = null;
  for (let attempt = 0; attempt < tries; attempt += 1) {
    const grid = seeds(size, rng);
    if (blocked && solve(grid, size, blocked, { min: 1 }).length) continue;
    const words = solve(grid, size, lex);
    if (words.length >= MIN_WORDS[size]) return { grid, words };
    if (!best || words.length > best.words.length) best = { grid, words };
  }
  // Never seen in practice (a few tries is typical); the richest clean garden is still a garden.
  return best;
}
