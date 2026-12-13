// Play together: the engine through the real API, with four in a row
// as the game. Turns, stale boards, wins and scores, rematches alternating, ending early, nudges,
// presence, and only one live match per game.
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../server/db/schema.js";
import { eq } from "drizzle-orm";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, seatPeople, testDb } from "./test-support/db.mjs";
import { bearer } from "./test-support/session.mjs";
const ME = seatPeople();
const SEAT_OF = { [SEEDED_USERS.a]: "a", [SEEDED_USERS.b]: "b" };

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
globalThis.fetch = () => { throw new Error("External network is disabled in these tests"); };

const { client, raw, db } = await testDb();
const handlers = await import("../api/index.js");
const { default: app } = await import("../server/app.js");
const duo = await import("../server/lib/duo.js");
app.onError((error) => { throw error; });

function request(route, { method = "GET", auth, body } = {}) {
  const original = new URL(`/api/${route}`, "https://ilov3u.love");
  const rewritten = new URL("/api", original);
  rewritten.search = original.search;
  rewritten.searchParams.set("__route", original.pathname.slice(5));
  rewritten.searchParams.set("route", original.pathname.slice(5));
  return handlers[method](new Request(rewritten, {
    method,
    headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }));
}
const json = async (response, status = 200) => {
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
};
const unlock = (seat) => bearer(seat);
function handlersRequest(route, auth, headers = {}) {
  const original = new URL(`/api/${route}`, "https://ilov3u.love");
  const rewritten = new URL("/api", original);
  rewritten.searchParams.set("__route", original.pathname.slice(5));
  rewritten.searchParams.set("route", original.pathname.slice(5));
  return handlers.GET(new Request(rewritten, { headers: { authorization: auth, ...headers } }));
}
const her = await unlock("a");
const him = await unlock("b");
const GAME = "four-in-a-row";
const start = (auth, status = 201) => request(`me/duo/games/${GAME}/start`, { method: "POST", auth, body: {} }).then((r) => json(r, status));
const look = (auth) => request(`me/duo/games/${GAME}`, { auth }).then((r) => json(r));
const move = (auth, match, col, status = 200) => request(`me/duo/matches/${match.id}/move`, { method: "POST", auth, body: { version: match.version, move: { col } } }).then((r) => json(r, status));

test("A match starts with the starter's move, and each side sees whose turn it is", async () => {
  const started = await start(her);
  assert.equal(started.match.first, "a");
  assert.equal(started.match.turn, "a");
  assert.equal(started.match.yourTurn, true);
  assert.equal(started.match.view.board.length, 42);
  const his = await look(him);
  assert.equal(his.match.id, started.match.id);
  assert.equal(his.match.yourTurn, false);
  assert.deepEqual(his.names, { b: "your partner", a: "your partner" }, "no names on the server: each is the other's partner");
  // Starting again answers with the live match.
  const again = await start(him, 200);
  assert.equal(again.existing, true);
  assert.equal(again.match.id, started.match.id);
});

test("Out-of-turn moves and moves against an old board are turned away with the latest board", async () => {
  const { match } = await look(him);
  const wrong = await move(him, match, 3, 400);
  assert.match(wrong.message, /turn/);
  const first = await move(her, match, 0);
  assert.equal(first.version, 1);
  assert.equal(first.turn, "b");
  const stale = await move(him, match, 1, 409);
  assert.equal(stale.match.version, 1);
  const full = await request(`me/duo/matches/${match.id}/move`, { method: "POST", auth: him, body: { version: 1, move: { col: 9 } } }).then((r) => json(r, 400));
  assert.match(full.message, /column/);
});

test("Four in a column wins; the score counts it; the next match starts with the other one", async () => {
  let { match } = await look(him);
  for (const [auth, col] of [[him, 1], [her, 0], [him, 1], [her, 0], [him, 1]]) match = await move(auth, match, col);
  const won = await move(her, match, 0);
  assert.equal(won.status, "done");
  assert.equal(won.result.winner, "a");
  assert.equal(won.view.line.length, 4);
  const after = await look(him);
  assert.equal(after.match.status, "done");
  assert.equal(after.stats.a, 1);
  assert.equal(after.stats.played, 1);
  assert.equal(after.stats.streakBy, "a");
  const rematch = await start(him);
  assert.equal(rematch.match.first, "b", "turns alternate between matches");
  assert.equal(rematch.match.yourTurn, true);
});

test("Nudges go only to the one whose move it is, and not too often", async () => {
  const { match } = await look(her);
  await request(`me/duo/matches/${match.id}/nudge`, { method: "POST", auth: him, body: {} }).then((r) => json(r, 409));
  const nudged = await request(`me/duo/matches/${match.id}/nudge`, { method: "POST", auth: her, body: {} }).then((r) => json(r));
  assert.equal(nudged.nudged, true);
  await request(`me/duo/matches/${match.id}/nudge`, { method: "POST", auth: her, body: {} }).then((r) => json(r, 429));
});

test("Presence: a heartbeat shows the other one in that game, and leaving clears it", async () => {
  const beat = await request("me/duo/here", { method: "POST", auth: him, body: { game: GAME } }).then((r) => json(r));
  assert.equal(beat.live.version, 0);
  const seen = await look(her);
  assert.equal(seen.them.here, true);
  const summary = await request("me/duo", { auth: her }).then((r) => json(r));
  assert.equal(summary.them.game, GAME);
  assert.equal(summary.games[GAME].live.yourTurn, false);
  await request("me/duo/here", { method: "POST", auth: him, body: { game: null } }).then((r) => json(r));
  assert.equal((await look(her)).them.here, false);
});

test("Ending early: an untouched match vanishes; a played one goes to the other player", async () => {
  let { match } = await look(him);
  const vanished = await request(`me/duo/matches/${match.id}/end`, { method: "POST", auth: him, body: {} }).then((r) => json(r));
  assert.equal(vanished.result.ended, "abandoned");
  const shown = await look(her);
  assert.ok(!shown.match || shown.match.result?.ended !== "abandoned", "an abandoned match isn't shown as the last one");
  assert.equal(shown.stats.played, 1);
  match = (await start(her)).match;
  match = await move(match.turn === "a" ? her : him, match, 3);
  const resigned = await request(`me/duo/matches/${match.id}/end`, { method: "POST", auth: him, body: {} }).then((r) => json(r));
  assert.equal(resigned.result.winner, "a");
  assert.equal(resigned.result.ended, "resigned");
  assert.equal((await look(him)).stats.a, 2);
});

test("Two starts at the same moment make one match", async () => {
  const [a, b] = await Promise.all([request(`me/duo/games/${GAME}/start`, { method: "POST", auth: her, body: {} }), request(`me/duo/games/${GAME}/start`, { method: "POST", auth: him, body: {} })]);
  const ids = new Set([(await a.json()).match.id, (await b.json()).match.id]);
  assert.equal(ids.size, 1);
});

test("The pulse: the live match's version, presence and the server's clock, cheaply", async () => {
  const pulse = await request(`me/duo/games/${GAME}/pulse`, { auth: her }).then((r) => json(r));
  assert.ok(Number.isFinite(pulse.serverNow));
  assert.ok("live" in pulse && "them" in pulse);
  const game = await look(her);
  assert.ok(Number.isFinite(game.serverNow));
});

test("Stepping away keeps when you were last in the game; isGone needs real absence", async () => {
  const kit = await import("../shared/duo/kit.js");
  const t0 = new Date("2030-03-01T10:00:00Z");
  await duo.setHere(db, ME.b, GAME, { now: t0 });
  await duo.setHere(db, ME.b, null, { now: new Date(t0.getTime() + 2000) });
  // In the server's memory, never the database (phase 5a: no duo:here documents).
  const row = { value: duo.hereOf(db, "b") };
  assert.equal(row.value.game, null);
  assert.equal(row.value.was, GAME);
  assert.equal(row.value.wasAt, t0.toISOString());
  assert.equal((await db.select().from(schema.kv)).filter((r) => r.key.startsWith("duo:here")).length, 0);
  const presence = { a: null, b: null, seen: { a: null, b: t0.getTime() } };
  assert.equal(kit.isHere(presence, "b", t0.getTime() + 3000), false, "stepped away: paused at once");
  assert.equal(kit.isGone(presence, "b", t0.getTime() + 3000), false, "a glance away isn't gone");
  assert.equal(kit.isGone(presence, "b", t0.getTime() + 31_000), true, "gone after 30 s");
});

test("A live game only shows 'your move' when the other one is there to play with; lastBy says who moved", async () => {
  const started = await request("me/duo/games/hush/start", { method: "POST", auth: her, body: {} }).then((r) => r.json());
  await request("me/duo/here", { method: "POST", auth: him, body: { game: null } });
  let summary = await request("me/duo", { auth: her }).then((r) => json(r));
  assert.equal(summary.games.hush.live.yourTurn, false, "alone at the stone: no pink dot");
  assert.equal(summary.games.hush.live.lastBy, "a");
  await request("me/duo/here", { method: "POST", auth: him, body: { game: "hush" } });
  summary = await request("me/duo", { auth: her }).then((r) => json(r));
  assert.equal(summary.games.hush.live.yourTurn, true, "he's here: now it waits on her");
  await request(`me/duo/matches/${started.match.id}/end`, { method: "POST", auth: her, body: {} });
  await request("me/duo/here", { method: "POST", auth: him, body: { game: null } });
});

test("Unknown games and bad ids are 404s", async () => {
  await request("me/duo/games/no-such-game", { auth: her }).then((r) => json(r, 404));
  await request("me/duo/matches/not-a-uuid/move", { method: "POST", auth: her, body: { version: 0, move: {} } }).then((r) => json(r, 404));
});

test("Notifications say only 'your move' (phase 7a): the starter's first move tells the other one; turn pushes are never lost to the gap", async () => {
  // Clear the board: end whatever is live.
  const live = (await look(her)).match;
  if (live?.status === "active") await request(`me/duo/matches/${live.id}/end`, { method: "POST", auth: her, body: {} });
  const sent = [];
  const send = async (_db, message, { userId }) => sent.push({ to: SEAT_OF[userId], ...message });
  const opts = (seconds) => ({ send, after: (task) => task(), now: new Date(Date.parse("2030-01-01T10:00:00Z") + seconds * 1000) });
  const started = await duo.startDuo(db, ME.a, GAME, {}, opts(0));
  const first = started.match.first;
  const second = first === "a" ? "b" : "a";
  if (first === started.match.startedBy) assert.equal(sent.length, 0, "nothing yet: her first move tells him");
  else assert.equal(sent.at(-1).to, second === "a" ? "b" : "a");
  let match = await duo.moveDuo(db, ME[first], started.match.id, { version: 0, move: { col: 0 } }, opts(5));
  assert.equal(sent.at(-1).to, second);
  const before = sent.length;
  match = await duo.moveDuo(db, ME[second], match.id, { version: match.version, move: { col: 1 } }, opts(10));
  assert.equal(sent.length, before + 1, "a quick answer still tells the other one");
  assert.equal(sent.at(-1).to, first);
  match = await duo.moveDuo(db, ME[first], match.id, { version: match.version, move: { col: 0 } }, opts(15));
  assert.equal(sent.length, before + 2, "and back again, seconds later");
  // lists/66 U5: opened by the match's id; nothing in any push names the game.
  assert.equal(sent.at(-1).navigate, `/world/play?match=${match.id}`);
  assert.equal(sent.at(-1).kind, "duo");
  for (const push of sent) for (const [field, value] of Object.entries(push)) assert.ok(!JSON.stringify(value ?? "").includes(GAME), `the push's ${field} doesn't name the game`);
  assert.deepEqual(await duo.duoMatchGame(db, ME.a, match.id), { game: GAME, status: match.status });
  await assert.rejects(duo.duoMatchGame(db, ME.a, "00000000-0000-4000-8000-000000000000"), (e) => e.status === 404, "a match that isn't here");
  // Every push about a match is the same two words: no game, no name, no move.
  for (const push of sent) assert.deepEqual({ title: push.title, body: push.body, threadId: push.threadId }, { title: "ilov3u", body: "your move", threadId: "duo" });
});

test("Start, give up, start again: no 'your move' for a start right after one given up unplayed", async () => {
  const live = (await look(her)).match;
  if (live?.status === "active") await request(`me/duo/matches/${live.id}/end`, { method: "POST", auth: her, body: {} });
  const sent = [];
  const send = async (_db, message, options) => sent.push({ ...message, ...options, seat: SEAT_OF[options.userId] });
  const at = (seconds) => ({ send, after: (task) => task(), now: new Date(Date.parse("2030-01-02T09:00:00Z") + seconds * 1000) });
  for (let i = 0; i < 3; i += 1) {
    const started = await duo.startDuo(db, ME.b, GAME, {}, at(i * 20));
    // Whoever starts first, the opening move (or the start) is what tells her.
    if (started.match.turn === "b") await duo.moveDuo(db, ME.b, started.match.id, { version: 0, move: { col: 2 } }, at(i * 20 + 5));
    await duo.endDuo(db, ME[started.match.turn === "b" ? "a" : "b"], started.match.id, at(i * 20 + 10));
  }
  // 1st: his opening move (then she resigns: a real game); 2nd: the rematch starts on her move; the
  // 3rd start, right after he gave up the 2nd before anyone moved, stays quiet.
  const toHer = sent.filter((m) => m.seat === "a");
  assert.equal(toHer.length, 2);
  assert.equal(toHer[0].body, "your move");
  assert.equal(toHer[0].appOnly, true, "game pushes go to the app only");
});

test("A quick rematch still tells the one whose move it is", async () => {
  const live = (await look(her)).match;
  if (live?.status === "active") await request(`me/duo/matches/${live.id}/end`, { method: "POST", auth: her, body: {} });
  const sent = [];
  const send = async (_db, message, options) => sent.push({ ...message, to: SEAT_OF[options.userId] });
  const at = (seconds) => ({ send, after: (task) => task(), now: new Date(Date.parse("2030-01-03T09:00:00Z") + seconds * 1000) });
  // A first game, played to a resignation, then "again" twice within a few minutes.
  for (let round = 0; round < 3; round += 1) {
    const started = await duo.startDuo(db, ME.a, GAME, {}, at(round * 60));
    let match = started.match;
    const mover = match.turn;
    const before = sent.length;
    match = await duo.moveDuo(db, ME[mover], match.id, { version: match.version, move: { col: 1 } }, at(round * 60 + 5));
    const other = mover === "a" ? "b" : "a";
    assert.ok(sent.slice(before - (mover === "b" ? 1 : 0)).some((m) => m.to === other), `round ${round}: ${other} hears about the move`);
    await duo.endDuo(db, ME[other], match.id, at(round * 60 + 10));
  }
});

test("Start, cancel, start again: one ping, not one per start", async () => {
  const live = (await look(her)).match;
  if (live?.status === "active") await request(`me/duo/matches/${live.id}/end`, { method: "POST", auth: her, body: {} });
  const sent = [];
  const send = async (_db, message, options) => sent.push({ ...message, to: SEAT_OF[options.userId] });
  const at = (seconds) => ({ send, after: (task) => task(), now: new Date(Date.parse("2030-02-01T09:00:00Z") + seconds * 1000) });
  for (let i = 0; i < 3; i += 1) {
    const started = await duo.startDuo(db, ME.b, GAME, {}, at(i * 40));
    await duo.endDuo(db, ME.b, started.match.id, at(i * 40 + 20));
  }
  assert.ok(sent.filter((m) => m.to === "a").length <= 1, JSON.stringify(sent.map((m) => m.title)));
});

test("A game that stores an odd score can't break the scores", async () => {
  const { schema } = await import("../server/db/schema.js").then((m) => ({ schema: m }));
  await db.insert(schema.duoMatches).values({ game: GAME, status: "done", startedBy: SEEDED_USERS.a, first: "a", state: {}, result: { winner: "a", score: "lots", won: "yes" }, finishedAt: new Date() });
  const summary = await request("me/duo", { auth: her }).then((r) => json(r));
  assert.ok(summary.games[GAME].stats.played > 0);
});

test("Moves over the size cap are refused before the rules see them", async () => {
  const match = (await look(her)).match?.status === "active" ? (await look(her)).match : (await start(her)).match;
  const big = await request(`me/duo/matches/${match.id}/move`, { method: "POST", auth: her, body: { version: match.version, move: { col: 1, pad: "x".repeat(70 * 1024) } } });
  assert.equal(big.status, 413);
});

test("Tally: co-op streaks and bests, head-to-head runs", () => {
  const coop = duo.tally([{ won: true, score: 4 }, { won: false, score: 2 }, { won: true, score: 7 }, { won: true, score: 5 }, { won: null, ended: "stopped" }], "team");
  assert.deepEqual([coop.played, coop.won, coop.best, coop.streak], [5, 3, 7, 2], "a round stopped early doesn't break the streak");
  const versus = duo.tally([{ winner: "b" }, { winner: "a" }, { winner: "a" }], "versus");
  assert.deepEqual([versus.a, versus.b, versus.streak, versus.streakBy], [2, 1, 2, "a"]);
  const kept = duo.tally([{ winner: "a" }, { winner: "a", ended: "unplayed" }, { winner: "a" }], "versus");
  assert.deepEqual([kept.played, kept.a, kept.streak], [3, 2, 2], "a game closed because the other never played isn't a win and doesn't break a run");
  const fewer = duo.tally([{ won: true, score: 5 }, { won: false, score: 1 }, { won: true, score: 3 }], "team", { lowBest: true });
  assert.equal(fewer.best, 3, "a lost round's score never counts as the best when lower is better");
});
