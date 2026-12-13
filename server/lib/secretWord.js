// The secret word, refereed from tags (phase 7a; shared/games/secretWord.js has the scheme): each
// person's partner sets their words, a day each, and the server keeps only each word's tags and the
// id of its sealed key, in the guesser's own game_progress row (game "secret-word"; it was the kv
// rows `games.secret-word.*`, and a built-in tin whose word went to the phone in plain). A guess
// arrives as tags, and the server answers with its colours; it never holds a letter, and the
// guesser's phone never gets the answer's tags. A day nobody set a word for has no puzzle.
//
// Phase 7b (the redesign): a word is 4 to 7 letters (its tags say how many); a guess is answered with
// its plant, `{ blooms, seeds, bee }` (shared/games/secretWord.js `plant`), and that is all a play
// keeps: no colours per place. Tries: the length + 4.
import { randomUUID } from "node:crypto";
import { isClassList, isTagList, pinnedBy, plant, solvedRow, triesFor } from "../../shared/games/secretWord.js";
import { gameEntry } from "../../shared/games/catalogue.js";
import { giveStickers, readProgress, updateProgress } from "./games.js";
import { localDay } from "./time.js";

export const GAME = "secret-word";
const KEEP_PLAYS_DAYS = 400;
const KEEP_PAST_WORDS_DAYS = 60;
const MAX_QUEUE = 400;
const ITEM_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export class SecretWordError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

const isDay = (day) => typeof day === "string" && DAY.test(day) && !Number.isNaN(Date.parse(`${day}T00:00:00Z`));
export const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const byDay = (a, b) => a.day.localeCompare(b.day);

/** A guesser's row: { queue: [{ id, day, key, pos, has, setAt }], plays: { day: { rows: [{ blooms, seeds, bee }], solved, at } } }. */
async function readWords(db, player) {
  const { data } = await readProgress(db, player, GAME);
  return { queue: Array.isArray(data.queue) ? data.queue : [], plays: data.plays && typeof data.plays === "object" ? data.plays : {} };
}
function tidy(data, today) {
  const oldestWord = addDays(today, -KEEP_PAST_WORDS_DAYS);
  const oldestPlay = addDays(today, -KEEP_PLAYS_DAYS);
  const plays = Object.fromEntries(Object.entries(data.plays ?? {}).filter(([day]) => day >= oldestPlay));
  return { ...data, queue: (data.queue ?? []).filter((item) => item.day >= oldestWord).sort(byDay), plays };
}

/** Days solved in a row, ending today (or yesterday, if today isn't solved yet). */
export function solvedStreak(plays, today) {
  let day = plays[today]?.solved ? today : addDays(today, -1);
  let streak = 0;
  while (plays[day]?.solved) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

// `guesses`: the id of the guesser's sealed list of their guesses (a `play` item, part "guesses"), so
// another of their phones shows the letters too; the server holds only the plants.
const lengthOf = (entry) => entry.pos.length;
const playView = (play, length) =>
  play ? { rows: play.rows, tries: play.rows.length, solved: Boolean(play.solved), done: Boolean(play.solved) || play.rows.length >= triesFor(length), pinned: pinnedBy(play.rows), guesses: play.guesses ?? null } : null;

/**
 * What the guesser's phone gets for today: the sealed key's id (to make its guesses' tags), never
 * the answer's tags; their colours so far; their streak.
 */
export async function todayFor(db, me, { now = new Date() } = {}) {
  const day = localDay(now, me.tz);
  const { queue, plays } = await readWords(db, me.userId);
  const entry = queue.find((item) => item.day === day);
  return {
    day,
    maxTries: entry ? triesFor(lengthOf(entry)) : null,
    puzzle: entry ? { id: entry.id, key: entry.key, length: lengthOf(entry), by: "partner" } : null,
    play: entry ? playView(plays[day]?.id === entry.id ? plays[day] : null, lengthOf(entry)) : null,
    streak: solvedStreak(plays, day),
    waiting: queue.filter((item) => item.day > day).length,
  };
}

/** A guess, as tags: its plant, and the stickers a solve earns. */
export async function guessWord(db, me, input, { now = new Date() } = {}) {
  const today = localDay(now, me.tz);
  if (input?.day !== today) throw new SecretWordError("old_day", "That day’s word has gone ♡ have a look at today’s");
  const length = Array.isArray(input?.pos) ? input.pos.length : 0;
  if (!isTagList(input?.pos, length) || !isTagList(input?.has, length) || !isClassList(input?.cls, length)) throw new SecretWordError("bad_guess", "That guess didn’t come through sealed, try again?");
  if (input.guesses !== undefined && (typeof input.guesses !== "string" || !ITEM_ID.test(input.guesses))) throw new SecretWordError("bad_guess", "That guess didn’t come through sealed, try again?");
  const outcome = await updateProgress(db, me.userId, GAME, (raw) => {
    const data = tidy({ queue: raw.queue ?? [], plays: raw.plays ?? {} }, today);
    const entry = data.queue.find((item) => item.day === today);
    if (!entry) throw new SecretWordError("no_word", "Nobody set a word for today yet ♡", 404);
    const play = data.plays[today]?.id === entry.id ? data.plays[today] : { id: entry.id, rows: [], solved: false };
    if (play.solved || play.rows.length >= triesFor(lengthOf(entry))) throw new SecretWordError("done", "Today’s word is done ♡", 409);
    if (length !== lengthOf(entry)) throw new SecretWordError("bad_length", `Today’s word has ${lengthOf(entry)} letters ♡`);
    const row = plant({ pos: entry.pos, has: entry.has }, { pos: input.pos, has: input.has, cls: input.cls }, pinnedBy(play.rows));
    const solved = solvedRow(row, length);
    const next = { ...play, rows: [...play.rows, row], solved, at: now.toISOString(), ...(input.guesses ? { guesses: input.guesses.toLowerCase() } : {}) };
    data.plays = { ...data.plays, [today]: next };
    return { data, result: { row, play: next, length, streak: solvedStreak(data.plays, today) } };
  });
  let rewards = [];
  if (outcome.play.solved) {
    const by = Object.fromEntries(gameEntry(GAME).rewards.map((reward) => [reward.id, reward]));
    const granted = [by.first, ...(outcome.play.rows.length <= 3 ? [by.two] : []), ...(outcome.streak >= 7 ? [by.week] : [])];
    rewards = await giveStickers(db, me, GAME, granted, { now });
  }
  return { row: outcome.row, play: playView(outcome.play, outcome.length), streak: outcome.streak, rewards };
}

function cleanEntry(input) {
  const out = {};
  if (input.day !== undefined) {
    if (!isDay(input.day)) throw new SecretWordError("bad_day", "Pick a day for this word.");
    out.day = input.day;
  }
  if (input.key !== undefined || input.pos !== undefined || input.has !== undefined) {
    const length = Array.isArray(input.pos) ? input.pos.length : 0;
    if (typeof input.key !== "string" || !ITEM_ID.test(input.key) || !isTagList(input.pos, length) || !isTagList(input.has, length)) throw new SecretWordError("bad_word", "That word didn’t come through sealed, try again?");
    Object.assign(out, { key: input.key.toLowerCase(), pos: input.pos, has: input.has });
  }
  return out;
}

/** Sets a word for `player` (the setter's partner) on a day: its key's id and its tags. */
export async function addWord(db, player, input, { now = new Date(), tz } = {}) {
  const today = localDay(now, tz);
  const clean = cleanEntry(input ?? {});
  if (!clean.key) throw new SecretWordError("bad_word", "That word didn’t come through sealed, try again?");
  if (!clean.day || clean.day < today) throw new SecretWordError("bad_day", "Pick today or a day ahead.");
  return updateProgress(db, player, GAME, (raw) => {
    const data = tidy({ queue: raw.queue ?? [], plays: raw.plays ?? {} }, today);
    if (data.queue.length >= MAX_QUEUE) throw new SecretWordError("full", "That’s a lot of words already. Use some up first ♡");
    if (data.queue.some((item) => item.day === clean.day)) throw new SecretWordError("day_taken", "That day already has a word. Change that one instead.", 409);
    if (clean.day === today && data.plays[today]?.rows?.length) throw new SecretWordError("day_taken", "They’ve started today’s already ♡", 409);
    const entry = { id: randomUUID(), ...clean, setAt: now.toISOString() };
    data.queue = [...data.queue, entry].sort(byDay);
    return { data, result: { id: entry.id, day: entry.day, key: entry.key } };
  });
}

/** Moves a word to another day, or replaces it (a new key and tags), before its day. */
export async function editWord(db, player, id, input, { now = new Date(), tz } = {}) {
  const today = localDay(now, tz);
  const clean = cleanEntry(input ?? {});
  return updateProgress(db, player, GAME, (raw) => {
    const data = tidy({ queue: raw.queue ?? [], plays: raw.plays ?? {} }, today);
    const index = data.queue.findIndex((item) => item.id === id);
    if (index === -1) throw new SecretWordError("not_found", "That word isn’t in the queue any more.", 404);
    const before = data.queue[index];
    if (before.day < today || (before.day === today && data.plays[today]?.rows?.length)) throw new SecretWordError("started", "That one’s been played already ♡", 409);
    const after = { ...before, ...clean };
    if (after.day < today) throw new SecretWordError("bad_day", "Pick today or a day ahead.");
    if (data.queue.some((item, i) => i !== index && item.day === after.day)) throw new SecretWordError("day_taken", "That day already has a word. Change that one instead.", 409);
    data.queue = data.queue.map((item, i) => (i === index ? after : item)).sort(byDay);
    return { data, result: { id: after.id, day: after.day, key: after.key } };
  });
}

export async function deleteWord(db, player, id, { now = new Date(), tz } = {}) {
  const today = localDay(now, tz);
  return updateProgress(db, player, GAME, (raw) => {
    const data = tidy({ queue: raw.queue ?? [], plays: raw.plays ?? {} }, today);
    if (!data.queue.some((item) => item.id === id)) throw new SecretWordError("not_found", "That word isn’t in the queue any more.", 404);
    data.queue = data.queue.filter((item) => item.id !== id);
    return { data, result: { deleted: true } };
  });
}

/**
 * The setter's view of their partner's words: each set day (its id and key: the setter's phone
 * remembers its own words, the server has none), and how the partner did lately (plants only).
 */
export async function pickerView(db, player, { now = new Date(), tz, past = 10 } = {}) {
  const today = localDay(now, tz);
  const { queue, plays } = await readWords(db, player);
  const recent = [];
  for (let n = 0, day = today; n < past; n += 1, day = addDays(day, -1)) {
    const entry = queue.find((item) => item.day === day);
    const play = entry && plays[day]?.id === entry.id ? playView(plays[day], lengthOf(entry)) : null;
    recent.push({ day, set: Boolean(entry), id: entry?.id ?? null, theirs: play });
  }
  return { today, queue: queue.filter((item) => item.day >= today).map((item) => ({ id: item.id, day: item.day, key: item.key })), recent };
}
