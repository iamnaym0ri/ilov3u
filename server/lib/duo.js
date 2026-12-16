// Play together: two-player games for the two people of a space, the server as referee. The games
// see the players as seats "a" and "b" (shared/people.js: stable order, who moves first, colours);
// a match's `started_by` is a user id, the answers here speak in seats (`me` is the caller's seat). Each game's rules live in shared/duo/<game>.js and decide what a move
// does; this file keeps the matches (one live match per game), turns moves made against an old board
// away, tells the other phone something changed (Ably, the space's channel), and sends "your move"
// notifications. Scores and streaks are worked out from the finished matches each time, so they
// can't drift.
//
// Phase 7a (ENCRYPTION.md decision 11, MIGRATION-MAP §3 and decision 8):
// - every push about a match says only "your move": no game, no name, no clue, no result (a made
//   game's, phase 7b, says only "something new ♡": MADE_PUSH);
// - a match with no move for 7 days expires, and the one whose move it is hears "your move" once at
//   day 3 (`expires_at`, `reminded_at`; the hourly sweep, `sweepMatches`);
// - words typed and drawings made are sealed `play` items; a move names them by id
//   (`rules.sealed(move)`), and the server checks each is the mover's own item in this space;
// - nothing in a move or a start's options may be an address (pictures are bundled or sealed);
// - a finished match is counted for the game's popularity and gives each of them its reward
//   (lib/games.js), never one given up before a move or one that expired.
import { randomInt } from "node:crypto";
import { and, asc, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { schema } from "../db/client.js";
import { DUO_RULES, duoRules } from "../../shared/duo/index.js";
import { DuoMoveError, SEATS, other, plainView } from "../../shared/duo/kit.js";
import { BRAND } from "../../shared/brand.js";
import { sendToSubscribers } from "../push/webpush.js";
import { membersOf } from "../db/members.js";
import { finishMatch } from "./games.js";
import { names } from "./names.js";
import { ablyConfigured, publish } from "./realtime.js";

/** A heartbeat this recent means they have that game open right now. */
export const HERE_MS = 30_000;
/**
 * Two "your turn" notifications about one match, to someone who hasn't moved in between, at least
 * this far apart (quick live games). Moving clears it: the next one always goes.
 */
export const NOTIFY_GAP_MS = 90_000;
/** "Wants to play" for the same game at most this often (start, give up, start again…). */
export const INVITE_GAP_MS = 10 * 60_000;
/** A nudge ("I'm waiting for you ♡") at most this often. */
export const NUDGE_GAP_MS = 10 * 60_000;
/** The largest move a game may send (drawings travel as sealed items now, so moves are small). */
export const MOVE_MAX_BYTES = 64 * 1024;
/** A match with no move for this long expires (decision 8). */
export const EXPIRE_MS = 7 * 24 * 3600_000;
/**
 * lists/66 U3: when a match runs out (7 days with no move): a two-player match does; a made thing
 * (a bouquet, a look, a fortune, a colour, a puzzle, teacups, a quiz: one of you makes it, the other
 * opens or plays it) never does. It waits in "for you" until it's opened; the day-3 nudge stays,
 * and its maker can take it back while it's unopened (endDuo).
 */
export const expiryFrom = (game, at) => (DUO_RULES[game]?.made ? null : new Date(at.getTime() + EXPIRE_MS));
/** …and the one whose move it is hears "your move" once after this long. */
export const REMIND_MS = 3 * 24 * 3600_000;
/** The only words a match's push ever says. */
export const DUO_PUSH = Object.freeze({ title: BRAND.name, body: "your move" });
/** …and a made thing's (phase 7b: a bouquet, a look, a photo puzzle, a quiz…), whatever it is. */
export const MADE_PUSH = Object.freeze({ title: BRAND.name, body: "something new ♡" });
/** The push for a match of `game`: "something new ♡" for a made game, "your move" for any other. */
export const pushFor = (game) => (DUO_RULES[game]?.made ? MADE_PUSH : DUO_PUSH);
/** A sealed item a move names: its id. */
const ITEM_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LAST_DONE_SHOWN_MS = 7 * 24 * 3600_000;

const fail = (message, status = 400, extra = {}) => Object.assign(new Error(message), { status, ...extra });
function mustRules(game) {
  const rules = duoRules(game);
  if (!rules) throw fail("that game isn’t here ♡", 404);
  return rules;
}
/** The players' names by seat, for the rules and the screens (lib/names.js names are by user id). */
async function seatNames(db, me) {
  const who = await names(db, me);
  return { [me.seat]: who[me.userId], [me.partnerSeat]: who[me.partnerId] ?? null };
}
/** The user id in a seat, from the session's person. */
const userInSeat = (me, seat) => (seat === me.seat ? me.userId : seat === me.partnerSeat ? me.partnerId : null);
/** A stored `started_by` (a user id) as a seat. */
const seatOfUser = (me, userId) => (userId === me.userId ? me.seat : userId && userId === me.partnerId ? me.partnerSeat : null);

const notAbandoned = or(isNull(schema.duoMatches.result), sql`coalesce(${schema.duoMatches.result}->>'ended', '') <> 'abandoned'`);

/** The engine's dice: [0, 1) from the system's secure random source. */
export const secureRng = () => randomInt(0, 2 ** 47) / 2 ** 47;

/** The rules' `turn(state)` (a seat, "both", null, or a list of roles still to move) as the stored column. */
export function turnColumn(value) {
  const list = Array.isArray(value) ? value.filter((r) => SEATS.includes(r)) : value === "both" ? SEATS : SEATS.includes(value) ? [value] : [];
  const unique = [...new Set(list)];
  return unique.length === 2 ? "both" : (unique[0] ?? null);
}
export const waitingOn = (turn) => (turn === "both" ? [...SEATS] : SEATS.includes(turn) ? [turn] : []);

/**
 * A match as one of its two players sees it: the game's own `view` hides the other one's secrets
 * (their ships, their hand, their clue's target). Nobody sees a match from the other side.
 */
function shape(row, me, rules) {
  if (!row) return null;
  const seat = me.seat;
  const done = row.status !== "active";
  return {
    id: row.id,
    game: row.game,
    status: row.status,
    version: row.version,
    turn: row.turn,
    yourTurn: waitingOn(row.turn).includes(seat),
    startedBy: seatOfUser(me, row.startedBy),
    first: row.first,
    view: (rules.view ?? plainView)(row.state, seat, { done }),
    result: row.result ?? null,
    // Who starts the next one ("again ♡"): the game's own say, or turns alternating.
    nextFirst: done ? (rules.nextFirst?.(row.state, row) ?? other(row.first)) : undefined,
    nudgedAt: row.nudgedAt?.toISOString?.() ?? null,
    expiresAt: row.expiresAt?.toISOString?.() ?? null,
    createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
    updatedAt: row.updatedAt?.toISOString?.() ?? row.updatedAt,
    finishedAt: row.finishedAt?.toISOString?.() ?? null,
  };
}

// ---------- who's here ----------

// Each seat's heartbeat lives in this server's memory, never in the database (phase 5a: the
// `duo:here:*` documents are gone; a phone's presence is Ably's). A restart forgets it, and the next
// heartbeat (every ~12 s) brings it back. One server instance serves a space (MIGRATION-MAP §6).
const HERE = new Map();
const HERE_KEEP_MS = 10 * 60_000;
const hereKey = (db, seat) => `${db.spaceId}:${seat}`;
function readHere(db) {
  return Object.fromEntries(SEATS.map((seat) => [seat, HERE.get(hereKey(db, seat)) ?? null]));
}
function writeHere(db, seat, value, now) {
  HERE.set(hereKey(db, seat), value);
  if (HERE.size > 4000) for (const [key, entry] of HERE) if (now - Date.parse(entry.wasAt ?? entry.at) > HERE_KEEP_MS) HERE.delete(key);
}
/** Tests: a seat's heartbeat as the server holds it. */
export const hereOf = (db, seat) => HERE.get(hereKey(db, seat)) ?? null;
const hereIn = (entry, game, now, window = HERE_MS) => Boolean(entry?.game && entry.game === game && now - Date.parse(entry.at) < window);
/** Live games (`rules.presence`) count "here" over the same window their rules do (kit.js isHere). */
const LIVE_HERE_MS = 20_000;
/**
 * Where the other one is in play together right now: { game, here } (game null when away). For a
 * live game, `here` uses the rules' window, and `seenAt` says when they were last in it at all
 * (across a step away), so the screen judges "gone" the way the rules' end() does.
 */
function theirPresence(all, seat, game, now) {
  const entry = all[other(seat)];
  const fresh = Boolean(entry?.game) && now - Date.parse(entry.at) < HERE_MS;
  const live = Boolean(game && DUO_RULES[game]?.presence);
  if (!live) return { game: fresh ? entry.game : null, here: hereIn(entry, game, now) };
  const seenAt = entry?.game === game ? Date.parse(entry.at) : entry?.was === game && entry.wasAt ? Date.parse(entry.wasAt) : null;
  return { game: fresh ? entry.game : null, here: hereIn(entry, game, now, LIVE_HERE_MS), seenAt };
}

/**
 * A heartbeat from the phone while a game is open (every ~12 s), or `game: null` when it closes.
 * Answers with the other one's presence and the game's live version, so the phone can catch up if
 * a live event went missing.
 */
export async function setHere(db, me, game, { now = new Date() } = {}) {
  const seat = me.seat;
  if (game != null) mustRules(game);
  const before = readHere(db)[seat];
  // A leave keeps when they were last in that game (`was`, `wasAt`): stepping away for a moment
  // isn't the same as being gone (live games judge an early end by it).
  const value = game != null ? { game, at: now.toISOString() } : { game: null, at: now.toISOString(), was: before?.game ?? before?.was ?? null, wasAt: before?.game ? before.at : (before?.wasAt ?? null) };
  writeHere(db, seat, value, now.getTime());
  const arrived = (before?.game ?? null) !== (game ?? null) || now - Date.parse(before?.at ?? 0) > HERE_MS;
  if (arrived) await publish(db.spaceId, "here", { seat, game: game ?? null });
  const all = readHere(db);
  let live = null;
  if (game) {
    const [row] = await db.select({ id: schema.duoMatches.id, version: schema.duoMatches.version }).from(schema.duoMatches).where(and(eq(schema.duoMatches.game, game), eq(schema.duoMatches.status, "active")));
    live = row ?? null;
  }
  return { them: theirPresence(all, seat, game, now.getTime()), live, serverNow: now.getTime() };
}

/**
 * A cheap "has anything changed?" for an open game: the live match's id and version, the other
 * one's presence and the server's clock. The phone fetches the whole game only when the version moves.
 */
export async function duoPulse(db, me, game, { now = new Date() } = {}) {
  const seat = me.seat;
  mustRules(game);
  await stillHere(db, me, game, { now });
  const m = schema.duoMatches;
  const [row] = await db.select({ id: m.id, version: m.version, status: m.status }).from(m).where(and(eq(m.game, game), eq(m.status, "active")));
  return { live: row ? { id: row.id, version: row.version } : null, them: theirPresence(readHere(db), seat, game, now.getTime()), serverNow: now.getTime() };
}

/**
 * For live games (`rules.presence: true`): when each of them last said "I'm here" in this game, in
 * ms (null if not here in it). Rules can refuse a tap while the other one has dropped away, or
 * judge an early end fairly.
 */
async function presenceFor(db, rules, game) {
  if (!rules.presence) return undefined;
  const all = readHere(db);
  const at = (entry) => (entry?.game === game ? Date.parse(entry.at) : null);
  const seen = (entry) => (entry?.game === game ? Date.parse(entry.at) : entry?.was === game && entry.wasAt ? Date.parse(entry.wasAt) : null);
  // `a`/`b`: each seat's heartbeat in this game (null once they've stepped away: pause now).
  // `seen`: the last time each was in this game at all, across a step away (gone = long ago).
  return { a: at(all.a), b: at(all.b), seen: { a: seen(all.a), b: seen(all.b) } };
}

/**
 * Any request from an open game (a read, a pulse, a move) also says "I'm still here" when the last
 * heartbeat is a few seconds old, so one lost heartbeat never makes a player look away.
 */
const STILL_HERE_EVERY_MS = 4000;
export async function stillHere(db, me, game, { now = new Date() } = {}) {
  const seat = me.seat;
  const entry = readHere(db)[seat];
  if (entry?.game !== game || now - Date.parse(entry.at) < STILL_HERE_EVERY_MS) return;
  writeHere(db, seat, { game, at: now.toISOString() }, now.getTime());
}

// ---------- scores ----------

/** Wins, draws and co-op bests for each game, from its finished matches. */
export function tally(results, kind, { lowBest = false } = {}) {
  const stats = { played: 0, a: 0, b: 0, draws: 0, won: 0, best: null, streak: 0, streakBy: null };
  for (const result of results) {
    if (!result || result.ended === "abandoned") continue;
    stats.played += 1;
    // Closed because the other one never played their part: it happened, but it isn't a win.
    if (result.ended === "unplayed") continue;
    if (result.winner === "a" || result.winner === "b") stats[result.winner] += 1;
    if (result.winner === "draw") stats.draws += 1;
    // A co-op "best" is the highest score, or the lowest for games where fewer is better (`best: "low"`).
    if (typeof result.score === "number" && result.ended !== "stopped" && (!lowBest || result.won !== false)) stats.best = stats.best == null ? result.score : lowBest ? Math.min(stats.best, result.score) : Math.max(stats.best, result.score);
    if (kind === "versus") {
      // The current run of wins in a row, and whose it is.
      if (result.winner === "a" || result.winner === "b") {
        stats.streak = stats.streakBy === result.winner ? stats.streak + 1 : 1;
        stats.streakBy = result.winner;
      } else if (result.winner === "draw") {
        stats.streak = 0;
        stats.streakBy = null;
      }
    } else {
      if (result.won) stats.won += 1;
      // A round stopped early (won: null) neither adds to the streak nor breaks it.
      stats.streak = result.won ? stats.streak + 1 : result.won === false ? 0 : stats.streak;
    }
  }
  return stats;
}

async function statsFor(db, games) {
  // Only the few result fields the tally reads (a game's `done` may carry much more).
  const rows = await db
    .select({
      game: schema.duoMatches.game,
      winner: sql`${schema.duoMatches.result}->>'winner'`,
      // Typed in SQL: a game that stored something odd in `done` can never break the tally.
      won: sql`case when jsonb_typeof(${schema.duoMatches.result}->'won') = 'boolean' then (${schema.duoMatches.result}->>'won')::boolean end`,
      score: sql`case when jsonb_typeof(${schema.duoMatches.result}->'score') = 'number' then (${schema.duoMatches.result}->>'score')::float8 end`,
      ended: sql`${schema.duoMatches.result}->>'ended'`,
    })
    .from(schema.duoMatches)
    .where(and(inArray(schema.duoMatches.game, games), eq(schema.duoMatches.status, "done")))
    .orderBy(asc(schema.duoMatches.finishedAt));
  const by = Object.fromEntries(games.map((game) => [game, []]));
  for (const row of rows) {
    const score = row.score == null ? null : Number(row.score);
    by[row.game]?.push({ winner: row.winner ?? null, won: typeof row.won === "boolean" ? row.won : null, score: Number.isFinite(score) ? score : null, ended: row.ended ?? null });
  }
  return Object.fromEntries(games.map((game) => [game, tally(by[game], DUO_RULES[game]?.kind, { lowBest: DUO_RULES[game]?.best === "low" })]));
}

// ---------- reading ----------

/** The play-together section: every game's live match (if any), scores, and where the other one is. */
export async function duoSummary(db, me, { now = new Date() } = {}) {
  const seat = me.seat;
  const ids = Object.keys(DUO_RULES).filter((id) => !DUO_RULES[id].stub);
  const m = schema.duoMatches;
  const live = await db.select({ id: m.id, game: m.game, version: m.version, turn: m.turn, startedBy: m.startedBy, lastBy: m.lastBy, updatedAt: m.updatedAt }).from(m).where(eq(m.status, "active"));
  const stats = await statsFor(db, ids);
  const here = readHere(db);
  const games = Object.fromEntries(
    ids.map((id) => {
      const row = live.find((match) => match.game === id);
      return [
        id,
        {
          live: row
            ? {
                id: row.id,
                version: row.version,
                turn: row.turn,
                // A live game only waits on you when the other one is there to play with.
                yourTurn: waitingOn(row.turn).includes(seat) && (!DUO_RULES[id].presence || theirPresence(here, seat, id, now.getTime()).here),
                startedBy: seatOfUser(me, row.startedBy),
                lastBy: row.lastBy ?? seatOfUser(me, row.startedBy),
                updatedAt: row.updatedAt.toISOString(),
              }
            : null,
          stats: stats[id],
        },
      ];
    }),
  );
  return { me: seat, games, them: theirPresence(here, seat, null, now.getTime()), names: await seatNames(db, me), live: ablyConfigured() };
}

/** One game: its live match (or the last one, for a week, so the result and "again?" stay), scores and presence. */
export async function duoGame(db, me, game, { now = new Date() } = {}) {
  const seat = me.seat;
  const rules = mustRules(game);
  if (rules.presence) await stillHere(db, me, game, { now });
  const m = schema.duoMatches;
  const [live] = await db.select().from(m).where(and(eq(m.game, game), eq(m.status, "active")));
  let row = live ?? null;
  if (!row) {
    // The latest finished one, for a week; a match cancelled before anyone moved means a fresh start.
    const [last] = await db.select().from(m).where(and(eq(m.game, game), eq(m.status, "done"))).orderBy(desc(m.finishedAt)).limit(1);
    if (last && now - last.finishedAt < LAST_DONE_SHOWN_MS && last.result?.ended !== "abandoned") row = last;
  }
  let last = null;
  if (row?.status === "active") {
    const [previous] = await db
      .select({ id: m.id, result: m.result, finishedAt: m.finishedAt })
      .from(m)
      .where(and(eq(m.game, game), eq(m.status, "done"), notAbandoned))
      .orderBy(desc(m.finishedAt))
      .limit(1);
    if (previous && now - previous.finishedAt < LAST_DONE_SHOWN_MS) last = { id: previous.id, result: previous.result, finishedAt: previous.finishedAt.toISOString() };
  }
  return {
    game,
    kind: rules.kind,
    me: seat,
    match: shape(row, me, rules),
    last,
    stats: (await statsFor(db, [game]))[game],
    them: theirPresence(readHere(db), seat, game, now.getTime()),
    names: await seatNames(db, me),
    live: ablyConfigured(),
    serverNow: now.getTime(),
  };
}

/** The last finished matches of a game (newest first), each as this person sees it at the end. */
export async function duoHistory(db, me, game, { limit = 20 } = {}) {
  const seat = me.seat;
  const rules = mustRules(game);
  const m = schema.duoMatches;
  const rows = await db.select().from(m).where(and(eq(m.game, game), eq(m.status, "done"), notAbandoned)).orderBy(desc(m.finishedAt)).limit(Math.min(50, limit));
  return rows.map((row) => shape(row, me, rules));
}

/** The most finished matches /me/duo/results returns (plenty of years of play). */
export const RESULTS_MAX = 5000;

/**
 * Every finished match's outcome, oldest first, for the phone to count games and wins itself (the
 * stats screen, phase 7). Only the outcome: the game, when it ended, the winning seat (versus), won
 * (co-op) and how it ended; never the board. Only finished ones, as for plays and stickers
 * (games.js finishMatch): a match nobody moved in (abandoned), one that ran out of time (expired)
 * or one closed because someone never played their part (unplayed) isn't here.
 */
export async function duoResults(db, me, { limit = RESULTS_MAX } = {}) {
  const m = schema.duoMatches;
  const rows = await db
    .select({
      game: m.game,
      finishedAt: m.finishedAt,
      winner: sql`${m.result}->>'winner'`,
      won: sql`case when jsonb_typeof(${m.result}->'won') = 'boolean' then (${m.result}->>'won')::boolean end`,
      ended: sql`${m.result}->>'ended'`,
    })
    .from(m)
    .where(and(eq(m.status, "done"), notAbandoned, sql`coalesce(${m.result}->>'ended', '') not in ('expired', 'unplayed')`))
    .orderBy(desc(m.finishedAt))
    .limit(Math.min(RESULTS_MAX, limit));
  const results = rows
    .filter((row) => DUO_RULES[row.game])
    .map((row) => ({
      game: row.game,
      kind: DUO_RULES[row.game].kind,
      at: row.finishedAt?.toISOString() ?? null,
      winner: ["a", "b", "draw"].includes(row.winner) ? row.winner : null,
      won: typeof row.won === "boolean" ? row.won : null,
      ended: row.ended ?? null,
    }))
    .reverse();
  return { me: me.seat, results };
}

// ---------- notifications ----------

// lists/66 U5: where a push opens is the match's id only (`/world/play?match=<id>`), never the game:
// the payload passes through Apple's servers and sits in the phone's notification store. The app
// asks /me/duo/matches/:id which game it is once it's open (duoMatchGame).
export function link(id) {
  return id ? `/world/play?match=${encodeURIComponent(id)}` : "/world/play";
}

/** lists/66 U5: which game a match of this space is, for a notification's opaque link. */
export async function duoMatchGame(db, me, id) {
  const m = schema.duoMatches;
  const [row] = await db.select({ game: m.game, status: m.status }).from(m).where(eq(m.id, id)).limit(1);
  if (!row || !DUO_RULES[row.game]) throw Object.assign(new Error("that game isn’t here any more ♡"), { status: 404 });
  return { game: row.game, status: row.status };
}

/**
 * "your move" to `to` about a match. Notifications don't depend on whether they're looking at the
 * game: the app shows nothing while it's open anyway (ios AppNotifications willPresent), and a
 * heartbeat can't tell a locked phone from an open one. `gap` (ms, keyed by `slot`) keeps quick live
 * play from buzzing over and over; a move by `to` clears their slot, so a real turn always goes.
 */
async function tell(db, { me, to, row, slot = to, gap = NOTIFY_GAP_MS, send, now }) {
  const last = Date.parse(row.notified?.[slot] ?? 0);
  if (gap && now - last < gap) return false;
  await db
    .update(schema.duoMatches)
    .set({ notified: sql`${schema.duoMatches.notified} || ${JSON.stringify({ [slot]: now.toISOString() })}::jsonb` })
    .where(eq(schema.duoMatches.id, row.id));
  await deliver(db, { me, to, row, send });
  return true;
}
const deliver = (db, { me, to, row, send }) => {
  const userId = userInSeat(me, to);
  if (!userId) return Promise.resolve(null);
  return send(db, { ...pushFor(row.game), navigate: link(row.id), kind: "duo", threadId: "duo" }, { userId, ttlSeconds: 24 * 3600, appOnly: true }).catch(() => null);
};

/**
 * Whether `to` already heard about this game in the last INVITE_GAP_MS, from this match or one
 * just before it (start, give up, start again shouldn't buzz three times). Read from the matches
 * themselves (phase 7a: the `duo:invite:*` kv rows are gone).
 */
async function toldLately(db, { game, to, now }) {
  const m = schema.duoMatches;
  const rows = await db.select({ notified: m.notified }).from(m).where(and(eq(m.game, game), sql`${m.createdAt} > ${new Date(now - INVITE_GAP_MS)}`)).orderBy(desc(m.createdAt)).limit(4);
  return rows.some((row) => now - Date.parse(row.notified?.[to] ?? 0) < INVITE_GAP_MS);
}

/** Whether the match before this one was cancelled before anyone moved, by the same starter. */
async function lastWasCancelled(db, row) {
  const m = schema.duoMatches;
  const [before] = await db
    .select({ result: m.result, startedBy: m.startedBy })
    .from(m)
    .where(and(eq(m.game, row.game), sql`${m.id} <> ${row.id}`, sql`${m.createdAt} <= ${row.createdAt}`))
    .orderBy(desc(m.createdAt))
    .limit(1);
  return before?.result?.ended === "abandoned" && before.startedBy === row.startedBy;
}
/** Start, give up, start again (by the same one): the first "your move" was enough. */
const againTooSoon = async (db, row, to, now) => (await lastWasCancelled(db, row)) && (await toldLately(db, { game: row.game, to, now }));

/** The two people of the space, for rewards (each with their own day). */
const peopleOfSpace = (me) => [{ userId: me.userId, tz: me.tz }, ...(me.partnerId ? [{ userId: me.partnerId, tz: me.partnerTz ?? me.tz }] : [])];

// ---------- sealed parts and addresses ----------

/** True if any string in `value` (a move, a start's options) looks like an address. */
export function holdsAddress(value) {
  if (typeof value === "string") return /[a-z][a-z0-9+.-]*:\/\//i.test(value) || /^(?:data|blob|javascript):/i.test(value.trim()) || /^\/\//.test(value.trim());
  if (Array.isArray(value)) return value.some(holdsAddress);
  if (value && typeof value === "object") return Object.values(value).some(holdsAddress);
  return false;
}

/**
 * The sealed items a move names (`rules.sealed(move)`) must each be the mover's own, in this space,
 * not deleted: a move can't point at the partner's words or at nothing.
 */
export async function checkSealedParts(db, me, ids) {
  const list = [...new Set(ids ?? [])];
  if (!list.length) return;
  if (list.some((id) => typeof id !== "string" || !ITEM_ID.test(id))) throw fail("that move didn’t make sense ♡", 400);
  const s = schema.sealedItems;
  const rows = await db.select({ id: s.id, author: s.authorUserId, deletedAt: s.deletedAt, viewOnce: s.viewOnce }).from(s).where(inArray(s.id, list));
  const ok = new Set(rows.filter((row) => row.author === me.userId && !row.deletedAt && !row.viewOnce).map((row) => row.id));
  if (list.some((id) => !ok.has(id))) throw fail("that part of your move isn’t here yet, try again? ♡", 409);
}

// ---------- changing ----------

/**
 * Starts a new match of `game` (or answers with the live one, if there is one: one live match per
 * game per space). The other one hears "your move" now if it is theirs; otherwise the starter's
 * first move tells them.
 */
export async function startDuo(db, me, game, input = {}, { now = new Date(), rng = secureRng, send = sendToSubscribers, after = (task) => task() } = {}) {
  const seat = me.seat;
  const rules = mustRules(game);
  const m = schema.duoMatches;
  const [live] = await db.select({ id: m.id }).from(m).where(and(eq(m.game, game), eq(m.status, "active")));
  if (live) return { ...(await duoGame(db, me, game, { now })), existing: true };
  const options = input?.options ?? {};
  if (holdsAddress(options)) throw fail("a game’s pictures come with the app or from your phone ♡", 400);
  await checkSealedParts(db, me, rules.sealedOptions?.(options) ?? []);
  // Turns alternate: whoever didn't go first last time goes first now (the starter, the first time).
  // A match given up before anyone moved doesn't count.
  const [previous] = await db.select({ first: m.first, state: m.state, result: m.result, status: m.status }).from(m).where(and(eq(m.game, game), notAbandoned)).orderBy(desc(m.createdAt)).limit(1);
  // A game may know better who should start the next one (doodle post: whoever didn't draw last).
  const suggested = previous ? (rules.nextFirst?.(previous.state, previous) ?? other(previous.first)) : seat;
  const first = suggested === "a" || suggested === "b" ? suggested : previous ? other(previous.first) : seat;
  let state;
  try {
    // `previous` (the last finished match's state and result) lets a game carry something over,
    // e.g. who drew last, so the next run starts with the other one. Server side only.
    state = rules.setup({ first, starter: seat, rng, now: now.getTime(), options, previous: previous && previous.status === "done" ? { first: previous.first, state: previous.state, result: previous.result } : null });
  } catch (error) {
    if (error instanceof DuoMoveError) throw fail(error.message, error.status ?? 400);
    throw error;
  }
  const turn = turnColumn(rules.turn(state));
  // Whoever really moves first (a game's setup may decide differently), so the next match alternates from it.
  const movesFirst = turn === "a" || turn === "b" ? turn : first;
  const [row] = await db
    .insert(m)
    .values({ game, status: "active", startedBy: me.userId, lastBy: seat, first: movesFirst, state, turn, version: 0, createdAt: now, updatedAt: now, expiresAt: expiryFrom(game, now) })
    .onConflictDoNothing()
    .returning();
  // The other phone started one in the same moment: theirs it is.
  if (!row) return { ...(await duoGame(db, me, game, { now })), existing: true };
  const to = other(seat);
  const waiting = waitingOn(turn);
  await after(async () => {
    await publish(db.spaceId, "duo", { game, id: row.id, version: row.version, turn: row.turn, status: row.status, by: seat, what: "start" });
    // Their move (or both of theirs): "your move", unless this is start, give up, start again and
    // they heard about it moments ago. If the starter moves first, that move tells them.
    if (!waiting.includes(to) || (await againTooSoon(db, row, to, now))) return;
    await tell(db, { me, to, row, gap: 0, send, now });
  });
  return duoGame(db, me, game, { now });
}

/** A move's own key, made on the phone (request 481 A): the same one again is the same move. */
const MOVE_KEY = /^[A-Za-z0-9_-]{8,64}$/;
export const keyOfMove = (value) => (typeof value === "string" && MOVE_KEY.test(value) ? value : null);
/** How many of each player's last keys a match remembers (a phone resends only what's unanswered). */
const KEYS_KEPT = 24;
const sentSlot = (seat) => `sent:${seat}`;
const sentKeys = (row, seat) => (Array.isArray(row.notified?.[sentSlot(seat)]) ? row.notified[sentSlot(seat)] : []);

/**
 * A move. `version` is the version of the board the player was looking at; if anything changed
 * since, the move is turned away (409) with the latest board, so nothing is ever overwritten.
 * `key`: the phone's own name for this move (it keeps unanswered moves and sends them again, also
 * after it was closed): one already played is answered with the board as it is, never played twice.
 */
export async function moveDuo(db, me, id, input = {}, { now = new Date(), rng = secureRng, send = sendToSubscribers, after = (task) => task() } = {}) {
  const seat = me.seat;
  const m = schema.duoMatches;
  let [row] = await db.select().from(m).where(eq(m.id, id));
  if (!row) throw fail("that game isn’t here any more ♡", 404);
  const rules = mustRules(row.game);
  if (rules.presence) await stillHere(db, me, row.game, { now });
  const latest = async () => (await duoGame(db, me, row.game, { now })).match;
  const key = keyOfMove(input?.key);
  // Games whose two players act on their own corners at the same time (`concurrent: true`, e.g.
  // each playing their own round) take a move against any board; the rules check it still fits.
  for (let attempt = 0; ; attempt += 1) {
    if (key && sentKeys(row, seat).includes(key)) return shape(row, me, rules);
    if (row.status !== "active") throw fail("that game has finished ♡", 409, { match: await latest() });
    if (input?.version !== row.version && !rules.concurrent) throw fail("the board changed, have a look ♡", 409, { match: await latest() });
    if (attempt === 0) {
      if (holdsAddress(input?.move ?? null)) throw fail("a game’s pictures come with the app or from your phone ♡", 400, { match: shape(row, me, rules) });
      await checkSealedParts(db, me, rules.sealed?.(input?.move ?? null) ?? []);
    }
    let outcome;
    try {
      outcome = rules.move(row.state, { seat, move: input?.move ?? null, rng, now: now.getTime(), presence: await presenceFor(db, rules, row.game) });
    } catch (error) {
      if (error instanceof DuoMoveError) throw fail(error.message, error.status ?? 400, { match: shape(row, me, rules) });
      throw error;
    }
    const state = outcome.state;
    const done = outcome.done ?? null;
    const turn = done ? null : turnColumn(rules.turn(state));
    const result = done ? { ...done, coop: rules.kind !== "versus" } : null;
    const [saved] = await db
      .update(m)
      // Their move clears their notification slot: the next "your turn" to them always goes.
      .set({ state, turn, version: row.version + 1, updatedAt: now, lastBy: seat, notified: key ? sql`(${m.notified} - ${seat}) || ${JSON.stringify({ [sentSlot(seat)]: [...sentKeys(row, seat), key].slice(-KEYS_KEPT) })}::jsonb` : sql`${m.notified} - ${seat}`, expiresAt: done ? null : expiryFrom(row.game, now), remindedAt: null, ...(done ? { status: "done", result, finishedAt: now } : {}) })
      .where(and(eq(m.id, id), eq(m.version, row.version), eq(m.status, "active")))
      .returning();
    if (!saved) {
      [row] = await db.select().from(m).where(eq(m.id, id));
      if (!row) throw fail("that game isn’t here any more ♡", 404);
      // The same move landed a moment ago, from this phone's other try.
      if (key && sentKeys(row, seat).includes(key)) return shape(row, me, rules);
      if (!rules.concurrent || attempt >= 4) throw fail("the board changed, have a look ♡", 409, { match: await latest() });
      continue;
    }
    const previous = row;
    await after(async () => {
      await publish(db.spaceId, "duo", { game: previous.game, id, version: saved.version, turn: saved.turn, status: saved.status, by: seat, what: done ? "done" : "move" });
      if (done) {
        // Counted for the game's popularity, and each of them gets its reward the first time. No
        // push: the live channel says it, and the game shows the result when it's next opened.
        await finishMatch(db, peopleOfSpace(me), previous.game, result, { now });
        return;
      }
      const to = other(seat);
      const theirTurnNow = waitingOn(turn).includes(to) && !waitingOn(previous.turn).includes(to);
      // The starter's first move is the start's "your move" (start, give up, start again: once).
      const opening = previous.version === 0 && me.userId === previous.startedBy;
      if (theirTurnNow && !(opening && (await againTooSoon(db, saved, to, now)))) await tell(db, { me, to, row: saved, send, now });
    });
    return shape(saved, me, rules);
  }
}

/**
 * Ends a live match early: in a head-to-head game the one who stops gives the other the win; in a
 * team or just-for-fun game it simply stops (the rules' `end` may still score it). A match nobody
 * moved in disappears without counting.
 * lists/66 U3: a made thing is its maker's to take back while it's unopened (`withdrawn`, counted
 * for nothing, like an untouched match); once it's been opened it's theirs, and only the receiver
 * may stop it.
 */
export async function endDuo(db, me, id, { now = new Date(), send = sendToSubscribers, after = (task) => task() } = {}) {
  const seat = me.seat;
  const m = schema.duoMatches;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const [row] = await db.select().from(m).where(eq(m.id, id));
    if (!row) throw fail("that game isn’t here any more ♡", 404);
    const rules = mustRules(row.game);
    if (row.status !== "active") return shape(row, me, rules);
    const untouched = row.version === 0;
    const maker = rules.made ? row.state?.maker ?? seatOfUser(me, row.startedBy) : null;
    if (rules.made && seat === maker && !untouched) throw fail("they’ve opened it already ♡", 409);
    const withdrawn = rules.made && seat === maker && untouched;
    const scored = rules.end?.(row.state, { seat, now: now.getTime(), presence: await presenceFor(db, rules, row.game) }) ?? {};
    const result = untouched
      ? { winner: null, ended: "abandoned", coop: rules.kind !== "versus", ...(withdrawn ? { withdrawn: true } : {}) }
      : rules.kind === "versus"
        ? { winner: other(seat), ended: "resigned", coop: false, ...scored }
        : { winner: null, ended: "stopped", coop: true, won: null, ...scored };
    const [saved] = await db
      .update(m)
      .set({ status: "done", turn: null, result, finishedAt: now, updatedAt: now, version: row.version + 1 })
      .where(and(eq(m.id, id), eq(m.status, "active"), eq(m.version, row.version)))
      .returning();
    // A move landed in between: look again, with the board as it is now.
    if (!saved) continue;
    await after(async () => {
      await publish(db.spaceId, "duo", { game: row.game, id, version: saved.version, turn: null, status: "done", by: seat, what: "end" });
      // (Nor does one the rules call abandoned: nobody really played yet.) No push for an ending.
      if (untouched || result.ended === "abandoned") return;
      await finishMatch(db, peopleOfSpace(me), row.game, result, { now });
    });
    return shape(saved, me, rules);
  }
  throw fail("the board changed, have a look ♡", 409);
}

/** "I'm waiting for you ♡": a gentle push to the one whose move it is, at most every ten minutes. */
export async function nudgeDuo(db, me, id, { now = new Date(), send = sendToSubscribers, after = (task) => task() } = {}) {
  const seat = me.seat;
  const m = schema.duoMatches;
  const [row] = await db.select().from(m).where(eq(m.id, id));
  if (!row || row.status !== "active") throw fail("that game has finished ♡", 409);
  mustRules(row.game);
  const to = other(seat);
  if (!waitingOn(row.turn).includes(to) || waitingOn(row.turn).includes(seat)) throw fail("it’s your move ♡", 409);
  if (row.nudgedAt && now - row.nudgedAt < NUDGE_GAP_MS) throw fail("you nudged a moment ago ♡", 429);
  const [saved] = await db
    .update(m)
    .set({ nudgedAt: now })
    .where(and(eq(m.id, id), or(isNull(m.nudgedAt), sql`${m.nudgedAt} < ${new Date(now - NUDGE_GAP_MS)}`)))
    .returning();
  if (!saved) throw fail("you nudged a moment ago ♡", 429);
  // Its own slot, so a nudge never uses up the next real "your move".
  await after(() => tell(db, { me, to, row: saved, slot: `${to}:nudge`, gap: 0, send, now }));
  return { nudged: true, nudgedAt: now.toISOString() };
}

// ---------- the hourly sweep (decision 8) ----------

/**
 * Play together's part of the hourly sweep (lib/sweeps.js), for one space (`db`, its handle): a
 * match with no move for 7 days expires (no winner; it isn't counted for popularity and gives no
 * reward), and one quiet for 3 days tells whoever's move it is "your move", once for that quiet
 * stretch (a move starts a new one). Returns { expired, reminded }.
 */
export async function sweepMatches(db, now = new Date(), { send = sendToSubscribers } = {}) {
  const m = schema.duoMatches;
  const rows = await db.select().from(m).where(eq(m.status, "active"));
  const out = { expired: 0, reminded: 0 };
  if (!rows.length) return out;
  const members = await membersOf(db, db.spaceId);
  const [first, second] = members;
  // Someone of the space to speak as: the pushes say only "your move", to the seat it's for.
  const viewer = first ? { userId: first.userId, seat: first.seat, partnerId: second?.userId ?? null, partnerSeat: second?.seat ?? null } : null;
  for (const row of rows) {
    const expiresAt = row.expiresAt ?? expiryFrom(row.game, row.updatedAt);
    if (expiresAt && now >= expiresAt) {
      const result = { winner: null, ended: row.version === 0 ? "abandoned" : "expired", coop: DUO_RULES[row.game]?.kind !== "versus" };
      const [saved] = await db
        .update(m)
        .set({ status: "done", turn: null, result, finishedAt: now, updatedAt: now, version: row.version + 1, expiresAt: null })
        .where(and(eq(m.id, row.id), eq(m.status, "active"), eq(m.version, row.version)))
        .returning();
      if (!saved) continue;
      out.expired += 1;
      await publish(db.spaceId, "duo", { game: row.game, id: row.id, version: saved.version, turn: null, status: "done", by: null, what: "expired" });
      continue;
    }
    if (row.remindedAt || now - row.updatedAt < REMIND_MS || !viewer) continue;
    const [saved] = await db
      .update(m)
      .set({ remindedAt: now })
      .where(and(eq(m.id, row.id), eq(m.status, "active"), eq(m.version, row.version), isNull(m.remindedAt)))
      .returning();
    if (!saved) continue;
    out.reminded += 1;
    for (const seat of waitingOn(row.turn)) await tell(db, { me: viewer, to: seat, row: saved, slot: `${seat}:remind`, gap: 0, send, now });
  }
  return out;
}
