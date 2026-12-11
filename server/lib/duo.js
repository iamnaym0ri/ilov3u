// Play together: two-player games for the two people of a space, the server as referee. The games
// see the players as seats "a" and "b" (shared/people.js: stable order, who moves first, colours);
// a match's `started_by` is a user id, the answers here speak in seats (`me` is the caller's seat). Each game's rules live in shared/duo/<game>.js and decide what a move
// does; this file keeps the matches (one live match per game), turns moves made against an old board
// away, tells the other phone something changed (Ably, the space's channel), and sends "your turn"
// notifications. Scores and streaks are worked out from the finished matches each time, so they
// can't drift.
import { randomInt } from "node:crypto";
import { and, asc, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { schema } from "../db/client.js";
import { DUO_RULES, duoRules } from "../../shared/duo/index.js";
import { DuoMoveError, SEATS, other, plainView } from "../../shared/duo/kit.js";
import { sendToSubscribers } from "../push/webpush.js";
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
/** The largest move a game may send (a drawing's strokes are the big ones). */
export const MOVE_MAX_BYTES = 64 * 1024;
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

// ---------- notifications ----------

function link(game, id) {
  return `/world/play?duo=${encodeURIComponent(game)}${id ? `&match=${id}` : ""}`;
}

/**
 * Tells `to` about a match. Notifications don't depend on whether they're looking at the game: the
 * app shows nothing while it's open anyway (ios AppNotifications willPresent), and a heartbeat
 * can't tell a locked phone from an open one. `gap` (ms, keyed by `slot`) keeps quick live play from
 * buzzing over and over; a move by `to` clears their slot, so a real "your turn" always goes.
 */
async function tell(db, { me, to, row, title, body, slot = to, gap = NOTIFY_GAP_MS, send, now }) {
  const last = Date.parse(row.notified?.[slot] ?? 0);
  if (gap && now - last < gap) return false;
  await db
    .update(schema.duoMatches)
    .set({ notified: sql`${schema.duoMatches.notified} || ${JSON.stringify({ [slot]: now.toISOString() })}::jsonb` })
    .where(eq(schema.duoMatches.id, row.id));
  await deliver(db, { me, to, row, title, body, send });
  return true;
}
const deliver = (db, { me, to, row, title, body, send }) => {
  const userId = userInSeat(me, to);
  if (!userId) return Promise.resolve(null);
  return send(db, { title, body, navigate: link(row.game, row.id), kind: "duo", threadId: `duo-${row.game}` }, { userId, ttlSeconds: 24 * 3600, appOnly: true }).catch(() => null);
};

/**
 * "Wants to play": at most every INVITE_GAP_MS per game and person, across matches (start, cancel,
 * start again shouldn't buzz three times). Kept in kv, since each start is a new match row.
 */
async function invite(db, { me, to, row, title, body, send, now, slot = "invite", gap = INVITE_GAP_MS }) {
  const key = `duo:${slot}:${row.game}:${to}`;
  const [seen] = await db.select({ value: schema.kv.value }).from(schema.kv).where(eq(schema.kv.key, key));
  if (seen?.value?.at && now - Date.parse(seen.value.at) < gap) return false;
  const value = { at: now.toISOString() };
  await db.insert(schema.kv).values({ key, value, updatedAt: now }).onConflictDoUpdate({ target: schema.kv.key, set: { value, updatedAt: now } });
  await deliver(db, { me, to, row, title, body, send });
  return true;
}

/** Whether the match before this one was cancelled before anyone moved (start, cancel, start again). */
async function lastWasCancelled(db, row) {
  const m = schema.duoMatches;
  const [before] = await db
    .select({ result: m.result, startedBy: m.startedBy })
    .from(m)
    .where(and(eq(m.game, row.game), sql`${m.id} <> ${row.id}`, sql`${m.createdAt} <= ${row.createdAt}`))
    .orderBy(desc(m.createdAt))
    .limit(1);
  // Start, cancel, start again by the same one: the first invite was enough. Anything else is news.
  return before?.result?.ended === "abandoned" && before.startedBy === row.startedBy;
}

function endingLine(result, to, byName, toName) {
  if (result.ended === "unplayed") return `${byName} closed this one ♡ you hadn’t played your part yet`;
  if (result.coop || result.won != null) {
    if (result.ended === "stopped") return `${byName} stopped this one here ♡`;
    const score = typeof result.score === "number" ? ` · ${result.score}` : "";
    return result.won ? `you did it together ♡${score}` : `so close, try again together?${score}`;
  }
  if (result.ended === "resigned") return result.winner === to ? `${byName} gave you this one ♡` : `${toName} won`;
  if (result.winner === "draw") return "a perfect tie ♡ again?";
  return result.winner === to ? "you won ✨ again?" : `${byName} got this one ♡ again?`;
}

// ---------- changing ----------

/**
 * Starts a new match of `game` (or answers with the live one, if there is one). The other one hears
 * "wants to play" now, unless the starter moves first: then the invite rides on that first move
 * ("…wants to play · your move"), so one notification arrives instead of two.
 */
export async function startDuo(db, me, game, input = {}, { now = new Date(), rng = secureRng, send = sendToSubscribers, after = (task) => task() } = {}) {
  const seat = me.seat;
  const rules = mustRules(game);
  const m = schema.duoMatches;
  const [live] = await db.select({ id: m.id }).from(m).where(and(eq(m.game, game), eq(m.status, "active")));
  if (live) return { ...(await duoGame(db, me, game, { now })), existing: true };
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
    state = rules.setup({ first, starter: seat, rng, now: now.getTime(), options: input?.options ?? {}, previous: previous && previous.status === "done" ? { first: previous.first, state: previous.state, result: previous.result } : null });
  } catch (error) {
    if (error instanceof DuoMoveError) throw fail(error.message, error.status ?? 400);
    throw error;
  }
  const turn = turnColumn(rules.turn(state));
  // Whoever really moves first (a game's setup may decide differently), so the next match alternates from it.
  const movesFirst = turn === "a" || turn === "b" ? turn : first;
  const [row] = await db.insert(m).values({ game, status: "active", startedBy: me.userId, lastBy: seat, first: movesFirst, state, turn, version: 0, createdAt: now, updatedAt: now }).onConflictDoNothing().returning();
  // The other phone started one in the same moment: theirs it is.
  if (!row) return { ...(await duoGame(db, me, game, { now })), existing: true };
  const to = other(seat);
  const waiting = waitingOn(turn);
  await after(async () => {
    await publish(db.spaceId, "duo", { game, id: row.id, version: row.version, turn: row.turn, status: row.status, by: seat, what: "start" });
    if (waiting.length === 1 && waiting[0] === seat) return; // told with the first move
    const who = await seatNames(db, me);
    const custom = rules.notify?.({ state, by: seat, to, names: who, what: "start" });
    if (custom === null) return;
    const invited = await invite(db, {
      me,
      to,
      row,
      title: custom?.title ?? `${who[seat]} wants to play ${rules.title} ♡`,
      body: custom?.body ?? (waiting.includes(to) && waiting.length === 1 ? "your move, come play" : "come play ♡"),
      send,
      now,
    });
    // Invited moments ago (a quick rematch): still say it's their move, in plain words.
    // Invited moments ago: after a real game (a quick rematch) it's still their move, so say so in the
    // game's own words; after a cancelled one (start, cancel, start again) the one invite is enough.
    if (!invited && waiting.includes(to) && !(await lastWasCancelled(db, row))) await tell(db, { me, to, row, title: `${rules.title} ♡`, body: custom?.body ?? "a new game! your move ♡", send, now });
  });
  return duoGame(db, me, game, { now });
}

/**
 * A move. `version` is the version of the board the player was looking at; if anything changed
 * since, the move is turned away (409) with the latest board, so nothing is ever overwritten.
 */
export async function moveDuo(db, me, id, input = {}, { now = new Date(), rng = secureRng, send = sendToSubscribers, after = (task) => task() } = {}) {
  const seat = me.seat;
  const m = schema.duoMatches;
  let [row] = await db.select().from(m).where(eq(m.id, id));
  if (!row) throw fail("that game isn’t here any more ♡", 404);
  const rules = mustRules(row.game);
  if (rules.presence) await stillHere(db, me, row.game, { now });
  const latest = async () => (await duoGame(db, me, row.game, { now })).match;
  // Games whose two players act on their own corners at the same time (`concurrent: true`, e.g.
  // each playing their own round) take a move against any board; the rules check it still fits.
  for (let attempt = 0; ; attempt += 1) {
    if (row.status !== "active") throw fail("that game has finished ♡", 409, { match: await latest() });
    if (input?.version !== row.version && !rules.concurrent) throw fail("the board changed, have a look ♡", 409, { match: await latest() });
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
      .set({ state, turn, version: row.version + 1, updatedAt: now, lastBy: seat, notified: sql`${m.notified} - ${seat}`, ...(done ? { status: "done", result, finishedAt: now } : {}) })
      .where(and(eq(m.id, id), eq(m.version, row.version), eq(m.status, "active")))
      .returning();
    if (!saved) {
      if (!rules.concurrent || attempt >= 4) throw fail("the board changed, have a look ♡", 409, { match: await latest() });
      [row] = await db.select().from(m).where(eq(m.id, id));
      continue;
    }
    const previous = row;
    await after(async () => {
      await publish(db.spaceId, "duo", { game: previous.game, id, version: saved.version, turn: saved.turn, status: saved.status, by: seat, what: done ? "done" : "move" });
      const to = other(seat);
      const who = await seatNames(db, me);
      const custom = rules.notify?.({ state, by: seat, to, names: who, what: done ? "done" : "move", done: result });
      if (custom === null) return;
      if (done) {
        await tell(db, { me, to, row: saved, gap: 0, title: custom?.title ?? rules.title, body: custom?.body ?? endingLine(result, to, who[seat], who[to]), send, now });
        return;
      }
      const theirTurnNow = waitingOn(turn).includes(to) && !waitingOn(previous.turn).includes(to);
      // The starter's first move carries the invite (startDuo held it back).
      const opening = previous.version === 0 && me.userId === previous.startedBy && previous.turn === seat;
      if (opening) {
        const invited = await invite(db, { me, to, row: saved, title: `${who[seat]} wants to play ${rules.title} ♡`, body: custom?.body ?? `${who[seat]} went first, your move ♡`, send, now });
        if (!invited && theirTurnNow && !(await lastWasCancelled(db, saved))) await tell(db, { me, to, row: saved, title: custom?.title ?? `${rules.title} ♡`, body: custom?.body ?? `${who[seat]} played, your turn`, send, now });
      } else if (custom || theirTurnNow) {
        // A game's own words (e.g. "they played their round") go out even when the turn didn't change hands.
        await tell(db, { me, to, row: saved, title: custom?.title ?? `${rules.title} ♡`, body: custom?.body ?? `${who[seat]} played, your turn`, send, now });
      }
    });
    return shape(saved, me, rules);
  }
}

/**
 * Ends a live match early: in a head-to-head game the one who stops gives the other the win; in a
 * team or just-for-fun game it simply stops (the rules' `end` may still score it). A match nobody
 * moved in disappears without counting.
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
    const scored = rules.end?.(row.state, { seat, now: now.getTime(), presence: await presenceFor(db, rules, row.game) }) ?? {};
    const result = untouched
      ? { winner: null, ended: "abandoned", coop: rules.kind !== "versus" }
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
      // (Nor does one the rules call abandoned: nobody really played yet.)
      if (untouched || result.ended === "abandoned") return;
      const who = await seatNames(db, me);
      const to = other(seat);
      await tell(db, { me, to, row: saved, gap: 0, title: rules.title, body: endingLine(result, to, who[seat], who[to]), send, now });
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
  const rules = mustRules(row.game);
  const to = other(seat);
  if (!waitingOn(row.turn).includes(to) || waitingOn(row.turn).includes(seat)) throw fail("it’s your move ♡", 409);
  if (row.nudgedAt && now - row.nudgedAt < NUDGE_GAP_MS) throw fail("you nudged a moment ago ♡", 429);
  const [saved] = await db
    .update(m)
    .set({ nudgedAt: now })
    .where(and(eq(m.id, id), or(isNull(m.nudgedAt), sql`${m.nudgedAt} < ${new Date(now - NUDGE_GAP_MS)}`)))
    .returning();
  if (!saved) throw fail("you nudged a moment ago ♡", 429);
  const who = await seatNames(db, me);
  // Its own slot, so a nudge never uses up the next real "your turn" (or "they played their garden").
  await after(() => tell(db, { me, to, row: saved, slot: `${to}:nudge`, gap: 0, title: `${who[seat]} sent a little nudge ♡`, body: `${rules.title}, whenever you’re free`, send, now }));
  return { nudged: true, nudgedAt: now.toISOString() };
}

