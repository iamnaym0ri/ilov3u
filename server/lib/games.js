// The games' bookkeeping (phase 7a; MIGRATION-MAP §3 and §6): each person's progress per game
// (`game_progress`, replacing the `games-luck:*` and `play:played:*` kv rows), the stickers the
// server gives from a finished game or match (shared/games/catalogue.js; the phone never names
// one), and how often each game is played across every space (`game_stats`, no space id).
import { and, eq, gte, sql } from "drizzle-orm";
import { schema } from "../db/client.js";
import { GAMES, GameResultError, checkResult, countFinished, gameEntry } from "../../shared/games/catalogue.js";
import { stickers as CATALOGUE } from "../content/stickers.js";
import { LUCK_STICKERS } from "../content/luck.js";
import { addToStickerBook, readStickerBook } from "./stickerBook.js";
import { localDay } from "./time.js";

const { gameProgress, gameStats } = schema;
const fail = (message, status = 400) => Object.assign(new Error(message), { status });

/** A play is counted into `game_stats` at most this often per person and game. */
export const COUNT_GAP_MS = 15_000;
/** How many of a person's last reports (their keys) a game remembers. */
const REPORTS_KEPT = 24;
/** "Popular" looks back this many weeks. */
export const POPULAR_WEEKS = 4;

/**
 * A sticker's card for the phone: the server's details when it has them (the drawer's catalogue and
 * the luck shelf's), the id otherwise (a game's own sticker: its art and name come with the game,
 * src/world/play/games/<shelf>/<game>/stickers.js).
 */
const byId = new Map([...CATALOGUE, ...LUCK_STICKERS].map((sticker) => [sticker.id, sticker]));
export const stickerCard = (id) => {
  const known = byId.get(id);
  return known ? { id, art: known.art, name: known.name, line: known.line } : { id, art: null, name: null, line: null };
};

/** The Monday (UTC) of the week `now` is in, as YYYY-MM-DD. */
export function weekOf(now = new Date()) {
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return day.toISOString().slice(0, 10);
}

/** A person's row for a game: { data, rev, exists }. */
export async function readProgress(db, userId, game) {
  const [row] = await db.select().from(gameProgress).where(and(eq(gameProgress.userId, userId), eq(gameProgress.game, game)));
  return { data: row?.data && typeof row.data === "object" ? row.data : {}, rev: row?.rev ?? 0, exists: Boolean(row) };
}

/**
 * Applies `change(data)` → `{ data?, result }` to a person's row with a revision check, retrying
 * when another request saved first. No `data` back means nothing changed (nothing is written).
 */
export async function updateProgress(db, userId, game, change, { now = new Date() } = {}) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const current = await readProgress(db, userId, game);
    const { data, result } = await change(structuredClone(current.data));
    if (!data) return result;
    const [row] = current.exists
      ? await db
          .update(gameProgress)
          .set({ data, rev: current.rev + 1, updatedAt: now })
          .where(and(eq(gameProgress.userId, userId), eq(gameProgress.game, game), eq(gameProgress.rev, current.rev)))
          .returning({ rev: gameProgress.rev })
      : await db.insert(gameProgress).values({ userId, game, data, rev: 1, updatedAt: now }).onConflictDoNothing().returning({ rev: gameProgress.rev });
    if (row) return result;
  }
  throw fail("Two taps landed at once. Try again.", 409);
}

/** One more play of `game` this week, across every space (no space id, no person). */
export async function countPlay(db, game, now = new Date()) {
  if (!gameEntry(game)) return;
  const week = weekOf(now);
  await db
    .insert(gameStats)
    .values({ game, week, plays: 1 })
    .onConflictDoUpdate({ target: [gameStats.game, gameStats.week], set: { plays: sql`${gameStats.plays} + 1` } });
}

/**
 * The question cards answered in one sitting, deck by deck (`{ ml: { n, far } }`, routes/games.js checks them): added to this week's
 * totals of everyone, as a game's plays are, so it shows when a deck needs more of them. `far`: how much of it these two have been
 * through, in tenths. No space, no person, no question.
 */
export async function countCards(db, decks, now = new Date()) {
  const week = weekOf(now);
  const rows = Object.entries(decks).flatMap(([deck, { n, far }]) => [
    { game: `ask-${deck}`, week, plays: n },
    { game: `ask-${deck}-far-${far}`, week, plays: 1 },
  ]);
  if (!rows.length) return;
  await db
    .insert(gameStats)
    .values(rows)
    .onConflictDoUpdate({ target: [gameStats.game, gameStats.week], set: { plays: sql`${gameStats.plays} + excluded.plays` } });
}

/** Puts the stickers `granted` earned into the space's sticker book, as `me`'s, and their cards. */
export async function giveStickers(db, me, game, granted, { now = new Date() } = {}) {
  const cards = [];
  for (const reward of granted) {
    const before = await readStickerBook(db);
    const entry = { id: reward.sticker, day: localDay(now, me.tz), game, reason: reward.reason, by: me.userId, at: now.toISOString() };
    const saved = await addToStickerBook(db, entry, (e) => e.game === game && e.reason === reward.reason && e.by === me.userId);
    if (saved) cards.push({ ...stickerCard(reward.sticker), reason: reward.reason, firstOfKind: !before.some((e) => e.id === reward.sticker) });
  }
  return cards;
}

/** What the phone sees of a person's progress in a game: counts and the best, never the raw row. */
export const progressView = (data = {}) => ({ finished: data.finished ?? 0, best: data.best ?? null, rewards: data.rewards ?? [], opened: Boolean(data.opened) });

/**
 * A finished solo game (`POST /me/games/:game/finish { result }`): the report is checked against the
 * game's fields and ranges, counted, kept as the best when it is one, and the stickers it earns are
 * given. Returns { progress, rewards } (rewards: the cards of stickers given just now). `key` (request
 * 481 A): the phone's own name for this report, which it keeps and sends again until it's answered;
 * one already counted is never counted again.
 */
export async function finishGame(db, me, game, input, { now = new Date(), key = null } = {}) {
  const entry = gameEntry(game);
  if (!entry || entry.kind !== "solo") throw fail("that game isn’t here ♡", 404);
  let result;
  try {
    result = checkResult(game, input);
  } catch (error) {
    if (error instanceof GameResultError) throw fail(error.message, 400);
    throw error;
  }
  const outcome = await updateProgress(
    db,
    me.userId,
    game,
    (data) => {
      const sent = Array.isArray(data.sent) ? data.sent : [];
      if (key && sent.includes(key)) return { result: { data, granted: [], countIt: false } };
      const counted = countFinished(game, result, data);
      if (key) counted.data.sent = [...sent, key].slice(-REPORTS_KEPT);
      const last = Date.parse(data.countedAt ?? 0);
      const countIt = !(now - last < COUNT_GAP_MS);
      if (countIt) counted.data.countedAt = now.toISOString();
      return { data: counted.data, result: { data: counted.data, granted: counted.granted, countIt } };
    },
    { now },
  );
  if (outcome.countIt) await countPlay(db, game, now);
  const rewards = await giveStickers(db, me, game, outcome.granted, { now });
  return { progress: progressView(outcome.data), rewards };
}

/**
 * A two-player match finished on the server (lib/duo.js): counted once for the game, and each of
 * the two gets the game's reward the first time (a match given up before anyone moved, one that
 * expired, or one closed unplayed doesn't count).
 */
export async function finishMatch(db, people, game, result, { now = new Date() } = {}) {
  const entry = gameEntry(game);
  if (!entry || entry.kind !== "duo") return [];
  if (!result || ["abandoned", "expired", "unplayed"].includes(result.ended)) return [];
  await countPlay(db, game, now);
  const given = [];
  for (const person of people) {
    const outcome = await updateProgress(db, person.userId, game, (data) => {
      const counted = countFinished(game, {}, data);
      return { data: counted.data, result: counted.granted };
    }, { now });
    given.push(...(await giveStickers(db, person, game, outcome, { now })).map((card) => ({ ...card, to: person.userId })));
  }
  return given;
}

/** The hub's "new" mark goes away for this person and game (was `play:played:*`). */
export async function markOpened(db, me, game, { now = new Date() } = {}) {
  if (!gameEntry(game)) throw fail("that game isn’t here ♡", 404);
  await updateProgress(db, me.userId, game, (data) => (data.opened ? { result: null } : { data: { ...data, opened: true }, result: null }), { now });
  return openedGames(db, me);
}

async function openedGames(db, me) {
  const rows = await db.select({ game: gameProgress.game, data: gameProgress.data }).from(gameProgress).where(eq(gameProgress.userId, me.userId));
  return rows.filter((row) => row.data?.opened).map((row) => row.game);
}

/**
 * The play hub (`GET /me/games`): the space's sticker collection with details, the catalogue, the
 * games this person has opened, and their progress per game (finished counts and bests, theirs and
 * their partner's: bests are kept per space, never across spaces).
 */
export async function gamesState(db, me) {
  const [collection, rows] = await Promise.all([readStickerBook(db), db.select().from(gameProgress)]);
  const seen = new Set();
  const collected = [];
  for (const entry of collection) {
    if (!entry?.id || seen.has(entry.id)) continue;
    seen.add(entry.id);
    const count = collection.filter((other) => other.id === entry.id).length;
    collected.push({ ...stickerCard(entry.id), day: entry.day ?? null, game: entry.game ?? null, count });
  }
  const mine = rows.filter((row) => row.userId === me.userId);
  const theirs = rows.filter((row) => row.userId === me.partnerId);
  const progressOf = (list) => Object.fromEntries(list.filter((row) => gameEntry(row.game)).map((row) => [row.game, progressView(row.data)]));
  return {
    played: mine.filter((row) => row.data?.opened).map((row) => row.game),
    collected,
    catalogue: CATALOGUE.map((sticker) => stickerCard(sticker.id)),
    progress: { me: progressOf(mine), partner: progressOf(theirs) },
  };
}

/** Plays per game over the last few weeks, across every space (decision 7): { weeks, plays }. */
export async function popularGames(db, { now = new Date(), weeks = POPULAR_WEEKS } = {}) {
  const since = weekOf(new Date(now.getTime() - (weeks - 1) * 7 * 86_400_000));
  const rows = await db
    .select({ game: gameStats.game, plays: sql`sum(${gameStats.plays})`.mapWith(Number) })
    .from(gameStats)
    .where(gte(gameStats.week, since))
    .groupBy(gameStats.game);
  const plays = Object.fromEntries(GAMES.map((game) => [game.id, 0]));
  for (const row of rows) if (Object.hasOwn(plays, row.game)) plays[row.game] = row.plays;
  return { weeks, plays };
}
