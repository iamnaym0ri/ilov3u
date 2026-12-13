// The secret word on the phone (phase 7a; redesigned in 7b): the partner sets a word of 4 to 7
// letters, its key sealed; the server referees from tags (shared/games/secretWord.js) and sends back
// each guess's plant: blooms (right place), seeds (elsewhere in the word) and the bee's one place.
// `plainPlant` is what a plant means (the setter's preview, and the tests' check of the tag scheme).
// No colours anywhere: not per letter, not on the keyboard.
import { DEFAULT_TZ } from "../../../../../../shared/timeZone.js";
import { LENGTHS, MAX_LENGTH, MIN_LENGTH, triesFor } from "../../../../../../shared/games/secretWord.js";

export { LENGTHS, MAX_LENGTH, MIN_LENGTH, triesFor };
export const NOTE_MAX = 140;

// Words the game takes as guesses on top of the dictionary (phase 7a: the built-in tin of answers is
// gone; a day nobody set a word for has no puzzle).
export const EXTRA_WORDS = ["mochi", "ramen", "bento"];

export const normalizeWord = (word) => String(word ?? "").trim().toLowerCase();
/** A word the setter may pick: 4 to 7 letters a–z. */
export const isWordShape = (word) => new RegExp(`^[a-z]{${MIN_LENGTH},${MAX_LENGTH}}$`).test(word);
export const isDay = (day) => /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(`${day}T00:00:00Z`));

export function addDays(day, n) {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}

/** The app's calendar day (the server's `localDay()` uses the same zone). */
export function localDay(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: DEFAULT_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** Each place of a guess against the answer, in plain: "hit", "near" or "miss" (repeats count as often as the answer has them, hits first). */
function places(guess, answer) {
  const result = Array(guess.length).fill("miss");
  const left = {};
  for (let i = 0; i < answer.length; i++) {
    if (guess[i] === answer[i]) result[i] = "hit";
    else left[answer[i]] = (left[answer[i]] ?? 0) + 1;
  }
  for (let i = 0; i < guess.length; i++) {
    if (result[i] === "hit") continue;
    if (left[guess[i]] > 0) {
      result[i] = "near";
      left[guess[i]] -= 1;
    }
  }
  return result;
}

/** A guess's plant, in plain: `{ blooms, seeds, bee }` (the bee: the leftmost right place not in `pinned`). */
export function plainPlant(guess, answer, pinned = []) {
  const states = places(guess, answer);
  const bee = states.findIndex((state, i) => state === "hit" && !pinned.includes(i));
  return { blooms: states.filter((x) => x === "hit").length, seeds: states.filter((x) => x === "near").length, bee: bee === -1 ? null : bee };
}

/** "won", "lost" or "playing", from the plants so far and the word's length. */
export function wordStatus(rows, length) {
  if (rows.some((row) => row.blooms === length)) return "won";
  return rows.length >= triesFor(length) ? "lost" : "playing";
}

/** The letters the bee has pinned: `{ place: letter }` from the guesses and their plants. */
export function pinnedLetters(guesses, rows) {
  const pinned = {};
  rows.forEach((row, n) => {
    if (Number.isInteger(row?.bee) && guesses[n]) pinned[row.bee] = guesses[n][row.bee];
  });
  return pinned;
}

/** Days solved in a row, ending today (or yesterday, if today isn't solved yet). */
export function solvedStreak(results, today) {
  let day = results[today]?.status === "won" ? today : addDays(today, -1);
  let streak = 0;
  while (results[day]?.status === "won") {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}
