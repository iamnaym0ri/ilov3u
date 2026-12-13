// Phase 7a's matches (MIGRATION-MAP §3, decisions E11 and M8): one live match per game per space;
// a "your move" reminder on day 3 and the match expiring on day 7 (on a fake clock, through the
// hourly sweep); pushes that say only "your move"; plays counted and stickers given only from a
// match finished together; and no picture address in any game's data.
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import * as schema from "../server/db/schema.js";
import { SEEDED_USERS, seatPeople, testDb } from "./test-support/db.mjs";
import { bearer } from "./test-support/session.mjs";

for (const name of ["DATABASE_URL", "kData_DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "KLIPY_APP_KEY"])
  process.env[name] = "";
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

const { db } = await testDb();
const handlers = await import("../api/index.js");
const { default: app } = await import("../server/app.js");
const duo = await import("../server/lib/duo.js");
const { sweepSpace } = await import("../server/lib/sweeps.js");
const { gameEntry } = await import("../shared/games/catalogue.js");
const { weekOf } = await import("../server/lib/games.js");
app.onError((error) => {
  throw error;
});

const ME = seatPeople();
const SEAT_OF = { [SEEDED_USERS.a]: "a", [SEEDED_USERS.b]: "b" };
const GAME = "four-in-a-row";
const HOUR = 3600_000;
const DAY = 24 * HOUR;
const T0 = Date.parse("2031-03-03T09:00:00Z");

function request(route, { method = "GET", auth, body } = {}) {
  const original = new URL(`/api/${route}`, "https://ilov3u.love");
  const rewritten = new URL("/api", original);
  rewritten.searchParams.set("__route", original.pathname.slice(5));
  return handlers[method](
    new Request(rewritten, {
      method,
      headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );
}

/** A fake clock and a push log: every call of the engine at `at` (ms after T0). */
const sent = [];
const send = async (_db, message, { userId }) => sent.push({ to: SEAT_OF[userId], ...message });
const at = (ms) => ({ send, after: (task) => task(), now: new Date(T0 + ms) });
const other = (seat) => (seat === "a" ? "b" : "a");
const matchRow = async (id) => (await db.select().from(schema.duoMatches).where(eq(schema.duoMatches.id, id)))[0];
const plays = async (game) => (await db.select().from(schema.gameStats).where(eq(schema.gameStats.game, game))).reduce((sum, row) => sum + row.plays, 0);
const stickersFor = async (game) => ((await db.select().from(schema.kv).where(eq(schema.kv.key, "stickers")))[0]?.value ?? []).filter((entry) => entry.game === game);
const endLive = async (game = GAME, ms = 0) => {
  const live = (await db.select().from(schema.duoMatches).where(and(eq(schema.duoMatches.game, game), eq(schema.duoMatches.status, "active"))))[0];
  if (live) await duo.endDuo(db, ME[SEAT_OF[live.startedBy]], live.id, at(ms));
};

/** Starts a four in a row and plays the first move: returns { match, first, second }. */
async function opened(ms) {
  await endLive(GAME, ms);
  const started = await duo.startDuo(db, ME.a, GAME, {}, at(ms));
  const first = started.match.first;
  const match = await duo.moveDuo(db, ME[first], started.match.id, { version: 0, move: { col: 0 } }, at(ms + 60_000));
  return { match, first, second: other(first) };
}

test("Day 3: one 'your move' to whoever's move it is; day 7: the match expires, unrewarded and uncounted", async () => {
  const { match, second } = await opened(0);
  const moved = T0 + 60_000;
  const row = await matchRow(match.id);
  assert.equal(row.expiresAt.getTime(), moved + 7 * DAY, "seven days from the last move");
  assert.equal(match.expiresAt, new Date(moved + 7 * DAY).toISOString(), "the phones see when it goes");
  const before = { plays: await plays(GAME), stickers: (await stickersFor(GAME)).length };

  sent.length = 0;
  assert.deepEqual(await duo.sweepMatches(db, new Date(moved + 2 * DAY), { send }), { expired: 0, reminded: 0 });
  assert.equal(sent.length, 0, "nothing before day 3");
  // The hourly sweep (lib/sweeps.js, per space) on day 3.
  const day3 = await sweepSpace(db, new Date(moved + 3 * DAY + HOUR), { send });
  assert.deepEqual([day3.reminded, day3.expired], [1, 0]);
  assert.deepEqual(sent, [{ to: second, title: "ilov3u", body: "your move", navigate: `/world/play?match=${match.id}`, kind: "duo", threadId: "duo" }]);
  assert.deepEqual(await duo.sweepMatches(db, new Date(moved + 4 * DAY), { send }), { expired: 0, reminded: 0 }, "once per wait");
  assert.deepEqual(await duo.sweepMatches(db, new Date(moved + 7 * DAY - HOUR), { send }), { expired: 0, reminded: 0 });
  assert.equal(sent.length, 1);

  const day7 = await sweepSpace(db, new Date(moved + 7 * DAY + HOUR), { send });
  assert.deepEqual([day7.reminded, day7.expired], [0, 1]);
  assert.equal(sent.length, 1, "an expiry buzzes nobody");
  const gone = await matchRow(match.id);
  assert.equal(gone.status, "done");
  assert.equal(gone.result.ended, "expired");
  assert.equal(gone.expiresAt, null);
  assert.equal(await plays(GAME), before.plays, "an expired match isn't a play");
  assert.equal((await stickersFor(GAME)).length, before.stickers, "nor does it earn a sticker");
  await assert.rejects(duo.moveDuo(db, ME[second], match.id, { version: gone.version, move: { col: 1 } }, at(8 * DAY)), (error) => error.status === 409);
  // A new one can start.
  const next = await duo.startDuo(db, ME.b, GAME, {}, at(8 * DAY));
  assert.equal(next.match.status, "active");
  assert.notEqual(next.match.id, match.id);
});

test("Every move restarts both clocks; a match nobody moved in goes quietly as abandoned", async () => {
  const { match, first, second } = await opened(20 * DAY);
  const moved = T0 + 20 * DAY + 60_000;
  sent.length = 0;
  await duo.sweepMatches(db, new Date(moved + 3 * DAY + HOUR), { send });
  assert.equal(sent.length, 1);
  // Day 3.5: the reminded one moves; the clocks start again from now.
  const reply = await duo.moveDuo(db, ME[second], match.id, { version: match.version, move: { col: 1 } }, at(20 * DAY + 3.5 * DAY));
  const replied = T0 + 20 * DAY + 3.5 * DAY;
  assert.equal((await matchRow(match.id)).remindedAt, null);
  assert.equal(reply.expiresAt, new Date(replied + 7 * DAY).toISOString());
  const told = sent.length;
  assert.equal(sent.at(-1).to, first, "the move told the other one");
  assert.deepEqual(await duo.sweepMatches(db, new Date(moved + 7 * DAY + HOUR), { send }), { expired: 0, reminded: 1 }, "not expired: moved since; reminded again, three days after the reply");
  assert.equal(sent.length, told + 1);
  assert.equal(sent.at(-1).to, first);

  // Started, never moved in, left for a week: gone as abandoned (not counted as played).
  await endLive(GAME, 40 * DAY);
  const idle = await duo.startDuo(db, ME.a, GAME, {}, at(40 * DAY));
  assert.deepEqual(await duo.sweepMatches(db, new Date(T0 + 47 * DAY + HOUR), { send }), { expired: 1, reminded: 0 });
  assert.equal((await matchRow(idle.match.id)).result.ended, "abandoned");
});

test("One live match per game per space: a second start answers with the live one; the database refuses two", async () => {
  await endLive(GAME, 60 * DAY);
  const one = await duo.startDuo(db, ME.a, GAME, {}, at(60 * DAY));
  const two = await duo.startDuo(db, ME.b, GAME, {}, at(60 * DAY + 1000));
  assert.equal(two.existing, true);
  assert.equal(two.match.id, one.match.id);
  // Underneath: the unique index on (space, game) for active matches.
  const live = await matchRow(one.match.id);
  await assert.rejects(
    db.insert(schema.duoMatches).values({ game: GAME, status: "active", state: live.state, version: 0, turn: live.turn, first: live.first, startedBy: SEEDED_USERS.b, expiresAt: new Date(T0 + 70 * DAY) }),
    (error) => /duplicate key|unique/i.test(String(error?.cause?.message ?? error?.message)),
  );
  // Another game is its own.
  const boats = await duo.startDuo(db, ME.b, "paper-boats", { options: { pond: "little" } }, at(60 * DAY));
  assert.notEqual(boats.match.id, one.match.id);
  await duo.endDuo(db, ME.b, boats.match.id, at(60 * DAY));
});

test("Plays and stickers come only from a match finished together, never from a phone", async () => {
  const entry = gameEntry(GAME);
  assert.deepEqual(entry.rewards.map((reward) => reward.when), [{ finished: 1 }]);
  await endLive(GAME, 80 * DAY);
  // A clean slate (the matches above given up after a move were finished ones, and counted).
  await db.delete(schema.kv).where(eq(schema.kv.key, "stickers"));
  await db.delete(schema.gameProgress);
  await db.delete(schema.gameStats);
  const week = weekOf(new Date(T0 + 80 * DAY));
  const playsBefore = await plays(GAME);

  // Given up before a move: nothing.
  const quit = await duo.startDuo(db, ME.a, GAME, {}, at(80 * DAY));
  await duo.endDuo(db, ME.a, quit.match.id, at(80 * DAY));
  assert.equal(await plays(GAME), playsBefore);

  // Played to a win: four in the first one's column.
  const started = await duo.startDuo(db, ME.a, GAME, {}, at(80 * DAY));
  const first = started.match.first;
  let match = started.match;
  for (let n = 0; n < 7; n += 1) {
    const seat = n % 2 ? other(first) : first;
    match = await duo.moveDuo(db, ME[seat], match.id, { version: match.version, move: { col: n % 2 ? 1 : 0 } }, at(80 * DAY + n * 60_000));
  }
  assert.equal(match.status, "done");
  assert.equal(match.result.winner, first);
  assert.equal(await plays(GAME), playsBefore + 1, "counted once, for the game, in this week");
  const [stat] = await db.select().from(schema.gameStats).where(and(eq(schema.gameStats.game, GAME), eq(schema.gameStats.week, week)));
  assert.ok(stat.plays >= 1);
  const given = await stickersFor(GAME);
  assert.deepEqual(given.map((entry) => [entry.id, entry.by]).sort(), [[entry.rewards[0].sticker, SEEDED_USERS.a], [entry.rewards[0].sticker, SEEDED_USERS.b]].sort(), "each of them, once");
  const progress = await db.select().from(schema.gameProgress).where(eq(schema.gameProgress.game, GAME));
  assert.deepEqual(progress.map((row) => row.data.finished), [1, 1]);

  // Another finished one (given up after a move: it was played): counted, no second sticker.
  const again = await duo.startDuo(db, ME.b, GAME, {}, at(81 * DAY));
  const moved = await duo.moveDuo(db, ME[again.match.first], again.match.id, { version: 0, move: { col: 3 } }, at(81 * DAY));
  await duo.endDuo(db, ME[other(again.match.first)], moved.id, at(81 * DAY));
  assert.equal(await plays(GAME), playsBefore + 2);
  assert.equal((await stickersFor(GAME)).length, 2);

  // No route lets a phone report a two-player game or name a sticker.
  const auth = await bearer("a");
  assert.equal((await request(`me/games/${GAME}/finish`, { method: "POST", auth, body: { result: {} } })).status, 404);
  assert.equal((await request("me/stickers", { method: "POST", auth, body: { sticker: entry.rewards[0].sticker, game: GAME, reason: "x" } })).status, 404);
});

test("No picture address in any game's data: starts and moves that carry one are refused", async () => {
  for (const value of ["https://example.com/boat.png", "HTTP://EXAMPLE.COM", "data:image/png;base64,AAAA", " blob:https://x/1", "javascript:alert(1)", "//cdn.example.com/x.png", "look: ftp://x/y", ["ok", { deep: ["https://x/y"] }]])
    assert.equal(duo.holdsAddress(value), true, JSON.stringify(value));
  for (const value of ["cat", "a/b", "10:30", "smile :)", 42, null, { col: 3 }, ["/assets/boat.png"], "c0ffee00-0000-4000-8000-000000000000"])
    assert.equal(duo.holdsAddress(value), false, JSON.stringify(value));
  await endLive("paper-boats", 90 * DAY);
  await assert.rejects(duo.startDuo(db, ME.a, "paper-boats", { options: { pond: "little", picture: "https://example.com/pond.png" } }, at(90 * DAY)), (error) => error.status === 400);
  await endLive(GAME, 90 * DAY);
  const started = await duo.startDuo(db, ME.a, GAME, {}, at(90 * DAY));
  await assert.rejects(duo.moveDuo(db, ME[started.match.first], started.match.id, { version: 0, move: { col: 0, sticker: "data:image/svg+xml;base64,AAAA" } }, at(90 * DAY)), (error) => error.status === 400 && /pictures/.test(error.message));
  assert.equal((await matchRow(started.match.id)).version, 0, "nothing was saved");
});

test("Games and wins on the stats screen: outcomes only from the server, counted on the phone", async () => {
  const { gameTotals } = await import("../src/world/play/together/gameTotals.js");
  const auth = await bearer("a");
  const response = await request("me/duo/results", { auth });
  assert.equal(response.status, 200);
  const answer = await response.json();
  assert.equal(answer.me, "a");
  assert.ok(answer.results.length >= 2);
  for (const result of answer.results) {
    assert.deepEqual(Object.keys(result).sort(), ["at", "ended", "game", "kind", "winner", "won"], "an outcome, never a board or a move");
    assert.ok(!["abandoned", "expired", "unplayed"].includes(result.ended), "only finished ones, as for plays and stickers");
  }
  const done = await db.select().from(schema.duoMatches).where(eq(schema.duoMatches.status, "done"));
  assert.ok(done.some((row) => row.result?.ended === "expired"), "the day-7 one above");
  assert.equal(answer.results.length, done.filter((row) => !["abandoned", "expired", "unplayed"].includes(row.result?.ended)).length);
  assert.ok(answer.results.every((result, n) => n === 0 || result.at >= answer.results[n - 1].at), "oldest first");
  assert.equal((await request("me/duo/results")).status, 401);

  // The phone's counting: versus wins by seat, draws, co-op wins together; never an unfinished one.
  const at = (day) => `2031-05-${String(day).padStart(2, "0")}T12:00:00.000Z`;
  const results = [
    { game: GAME, kind: "versus", at: at(1), winner: "a", won: null, ended: "won" },
    { game: GAME, kind: "versus", at: at(5), winner: "b", won: null, ended: "won" },
    { game: GAME, kind: "versus", at: at(6), winner: "draw", won: null, ended: "draw" },
    { game: "hush", kind: "coop", at: at(6), winner: null, won: true, ended: "won" },
    { game: "hush", kind: "coop", at: at(7), winner: null, won: false, ended: "lost" },
    { game: "doodle-post", kind: "coop", at: at(7), winner: null, won: null, ended: "unplayed" },
    { game: GAME, kind: "versus", at: at(7), winner: "a", won: null, ended: "abandoned" },
    { game: GAME, kind: "versus", at: at(7), winner: null, won: null, ended: "expired" },
  ];
  const fromA = gameTotals(results, "a", { weekStart: "2031-05-05", zone: "UTC" });
  assert.deepEqual(fromA.allTime, { played: 5, mine: 1, theirs: 1, draws: 1, together: 1 });
  assert.deepEqual(fromA.thisWeek, { played: 4, mine: 0, theirs: 1, draws: 1, together: 1 });
  const fromB = gameTotals(results, "b", { weekStart: "2031-05-05", zone: "UTC" });
  assert.deepEqual([fromB.allTime.mine, fromB.allTime.theirs], [1, 1]);
  assert.deepEqual([fromB.thisWeek.mine, fromB.thisWeek.theirs], [1, 0]);
  assert.deepEqual(gameTotals([], "a", { weekStart: "2031-05-05" }).allTime, { played: 0, mine: 0, theirs: 0, draws: 0, together: 0 });
});
