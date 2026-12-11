// somewhere between (shared/duo/somewhere-between.js): cards, clues,
// guesses and points; every refusal; the target only ever in the clue-giver's view until the round
// is shown; six rounds to the end; and one run through the real API.
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import rules, { BANDS, CHANGES, CLUE_MAX, IN_SYNC, MAX_POINTS, PAIRS, ROUNDS, SIDE_MAX, pointsFor } from "../shared/duo/somewhere-between.js";
import { DuoMoveError } from "../shared/duo/kit.js";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";
import { bearer } from "./test-support/session.mjs";

function seeded(seed = 7) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const refused = (fn, pattern) => assert.throws(fn, (error) => error instanceof DuoMoveError && pattern.test(error.message));
const rng = seeded(11);
const play = (state, seat, move) => rules.move(state, { seat, move, rng, now: 1000 });
const view = (state, seat, done = false) => rules.view(state, seat, { done });
const fresh = (first = "a") => rules.setup({ first, starter: first, rng: seeded(2), now: 0, options: {} });

test("the pairs: about 150 of our own, no repeats, short enough for the dial", () => {
  assert.ok(PAIRS.length >= 150, `${PAIRS.length} pairs`);
  const ends = new Set();
  for (const [left, right] of PAIRS) {
    assert.equal(left, left.toLowerCase(), "lowercase");
    assert.notEqual(left, right);
    assert.ok([...left].length <= SIDE_MAX && [...right].length <= SIDE_MAX, `${left} ↔ ${right} is long`);
    const key = `${left}|${right}`;
    assert.ok(!ends.has(key), `${key} twice`);
    ends.add(key);
  }
});

test("points: bullseye 4, near 3, outer 2, else 0, either side", () => {
  assert.deepEqual(
    [0, 4, 5, 11, 12, 18, 19, 60].map((off) => pointsFor(50 + off, 50)),
    [4, 4, 3, 3, 2, 2, 0, 0],
  );
  assert.equal(pointsFor(46, 50), 4);
  assert.equal(pointsFor(39, 50), 3);
  assert.equal(pointsFor(32, 50), 2);
  assert.equal(MAX_POINTS, 24);
  assert.deepEqual(BANDS.map((band) => band.points), [4, 3, 2]);
});

test("setup: the first player gives the first clue; a target that keeps the bullseye on the dial", () => {
  const state = fresh("b");
  assert.equal(state.giver, "b");
  assert.equal(rules.turn(state), "b");
  assert.equal(state.phase, "clue");
  assert.equal(state.secret.deck.length, ROUNDS * (CHANGES + 1) - 1);
  for (let seed = 1; seed < 400; seed += 1) {
    const { secret } = rules.setup({ first: "a", starter: "a", rng: seeded(seed), now: 0, options: {} });
    assert.ok(secret.target >= BANDS[0].within && secret.target <= 100 - BANDS[0].within, `target ${secret.target}`);
  }
});

test("clue and card changes: every refusal", () => {
  let state = fresh("a");
  refused(() => play(state, "b", { type: "clue", text: "hi" }), /their turn to give the clue/);
  refused(() => play(state, "a", { type: "clue", text: "   " }), /write a little clue/);
  refused(() => play(state, "a", { type: "clue" }), /write a little clue/);
  refused(() => play(state, "a", { type: "clue", text: { evil: true } }), /write a little clue/);
  refused(() => play(state, "a", { type: "card", left: ["a"], right: "b" }), /both ends/);
  refused(() => play(state, "a", { type: "clue", text: "x".repeat(CLUE_MAX + 1) }), /40 letters at most/);
  refused(() => play(state, "a", { type: "clue", text: "73" }), /not numbers/);
  refused(() => play(state, "a", { type: "clue", text: " 40 % " }), /not numbers/);
  for (const text of ["50!", "~50", "#50", "50 ♡", "½"]) refused(() => play(state, "a", { type: "clue", text }), /not numbers/);
  // An emoji clue is a fine clue.
  for (const text of ["🥵", "😴💤", "🍝", "❤️", "★"]) assert.equal(play(state, "a", { type: "clue", text }).state.clue, text);
  // Exactly 40 letters is fine, and iOS's "…" counts as the one letter it was typed as.
  assert.equal(play(state, "a", { type: "clue", text: "x".repeat(CLUE_MAX) }).state.clue.length, CLUE_MAX);
  assert.equal(play(state, "a", { type: "clue", text: `${"y".repeat(CLUE_MAX - 1)}…` }).state.clue, `${"y".repeat(CLUE_MAX - 1)}…`);
  refused(() => play(state, "a", { type: "guess", value: 50 }), /write your clue first/);
  refused(() => play(state, "b", { type: "guess", value: 50 }), /wait for their clue/);
  refused(() => play(state, "b", { type: "swap" }), /choosing the card/);
  refused(() => play(state, "b", { type: "card", left: "a", right: "b" }), /choosing the card/);
  refused(() => play(state, "a", { type: "card", left: "", right: "b" }), /both ends/);
  refused(() => play(state, "a", { type: "card", left: "Cosy", right: " cosy " }), /different/);
  refused(() => play(state, "a", { type: "card", left: "x".repeat(SIDE_MAX + 1), right: "b" }), /24 letters at most/);
  refused(() => play(state, "a", { type: "wiggle" }), /isn’t part/);
  refused(() => play(state, "someone", { type: "clue", text: "hi" }), /who/);

  // Two changes a round: another card, then one of their own.
  const before = state.card;
  state = play(state, "a", { type: "swap" }).state;
  assert.notDeepEqual(state.card, before);
  assert.equal(state.changes, 1);
  state = play(state, "a", { type: "card", left: "  my  cooking ", right: "your cooking" }).state;
  assert.deepEqual(state.card, { left: "my cooking", right: "your cooking", own: "a" });
  refused(() => play(state, "a", { type: "swap" }), /all the new cards/);
  refused(() => play(state, "a", { type: "card", left: "a", right: "b" }), /all the new cards/);

  // A clue with numbers in it is fine; only numbers aren't.
  state = play(state, "a", { type: "clue", text: "  7 dwarfs   singing " }).state;
  assert.equal(state.clue, "7 dwarfs singing");
  assert.equal(state.phase, "guess");
  assert.equal(rules.turn(state), "b");
  refused(() => play(state, "a", { type: "clue", text: "again" }), /already sent/);
  refused(() => play(state, "a", { type: "swap" }), /already sent/);
  refused(() => play(state, "a", { type: "guess", value: 10 }), /they’re the one guessing/);
  refused(() => play(state, "b", { type: "guess", value: 101 }), /move the dial/);
  refused(() => play(state, "b", { type: "guess", value: -1 }), /move the dial/);
  refused(() => play(state, "b", { type: "guess", value: "far" }), /move the dial/);
  refused(() => play(state, "b", { type: "guess" }), /move the dial/);
  refused(() => play(state, "b", { type: "guess", value: null }), /move the dial/);
  refused(() => play(state, "b", { type: "guess", value: "50" }), /move the dial/);
  refused(() => play(state, "b", { type: "guess", value: [50] }), /move the dial/);
});

test("the target shows only to the clue-giver, until the round is shown", () => {
  let state = fresh("a");
  const target = state.secret.target;
  const leaks = (seen) => {
    const text = JSON.stringify(seen);
    assert.ok(!("secret" in seen), "no secret in a view");
    assert.ok(!text.includes("deck"), "the deck never shows");
    return seen.target;
  };
  assert.equal(leaks(view(state, "a")), target);
  assert.equal(leaks(view(state, "b")), null);
  state = play(state, "a", { type: "clue", text: "a nap" }).state;
  assert.equal(leaks(view(state, "a")), target);
  assert.equal(leaks(view(state, "b")), null);
  assert.ok(!JSON.stringify(view(state, "b")).includes(`"target":${target}`));
  state = play(state, "b", { type: "guess", value: 50 }).state;
  // Round two: Partner B gives; the old target is in the history for both, the new one only partner B's.
  const next = state.secret.target;
  assert.equal(view(state, "a").history[0].target, target);
  assert.equal(leaks(view(state, "a")), null);
  assert.equal(leaks(view(state, "b")), next);
  assert.equal(view(state, "b", true).target, null, "nothing live once it's over");
});

test("six rounds, taking turns, to the shared score; won at 12 or more", () => {
  let state = fresh("b");
  const names = { a: "Partner A", b: "Partner B" };
  const expected = [];
  let done = null;
  for (let round = 0; round < ROUNDS; round += 1) {
    const giver = state.giver;
    assert.equal(giver, round % 2 === 0 ? "b" : "a", "givers alternate");
    state = play(state, giver, { type: "clue", text: `clue ${round + 1}` }).state;
    const line = rules.notify({ state, by: giver, to: "x", names, what: "move" });
    // fresh("b") was started by Partner B, so partner B's opening clue carries the invite.
    assert.match(line.title, round === 0 ? /Partner B wants to play somewhere between/ : /a clue from/);
    assert.match(line.body, new RegExp(`clue ${round + 1}`));
    const target = state.secret.target;
    // Bullseye, near, outer, miss, bullseye, near: 4 + 3 + 2 + 0 + 4 + 3.
    const off = [0, 7, 15, 30, 2, 9][round];
    const guess = target + (target + off <= 100 ? off : -off);
    expected.push(pointsFor(guess, target));
    const out = play(state, giver === "b" ? "a" : "b", { type: "guess", value: guess + 0.4 });
    state = out.state;
    done = out.done ?? null;
    if (!done) assert.equal(rules.notify({ state, by: state.giver, to: "x", names, what: "move" }), null, "a guess is quiet: the guesser writes the next clue");
    assert.equal(state.history.at(-1).guess, guess, "the dial is rounded");
    if (round < ROUNDS - 1) assert.equal(done, null);
  }
  assert.deepEqual(expected, [4, 3, 2, 0, 4, 3]);
  assert.deepEqual(done, { won: true, score: 16, of: 24 });
  assert.equal(state.phase, "done");
  assert.equal(rules.turn(state), null);
  assert.equal(new Set(state.history.map((entry) => `${entry.card.left}|${entry.card.right}`)).size, ROUNDS, "no card twice");
  assert.match(rules.notify({ state, by: "a", to: "b", names, what: "done", done }).body, /16 of 24 together, so in sync/);
  assert.match(rules.notify({ state, by: "a", to: "b", names, what: "done", done: { won: false, score: 9 } }).body, /9 of 24 together/);
  assert.deepEqual(rules.end(state), { score: 16, of: 24 });
  assert.ok(IN_SYNC === 12);
});

test("notifications: card changes are quiet; the clue is the news (one push, not two)", () => {
  const names = { a: "Partner A", b: "Partner B" };
  const say = (state, by, what = "move") => rules.notify({ state, by, to: by === "a" ? "b" : "a", names, what });
  // Partner A starts and gives first: swapping the card is quiet; partner A's clue will be the news.
  let state = rules.setup({ first: "a", starter: "a", rng: seeded(4), now: 0, options: {} });
  state = play(state, "a", { type: "swap" }).state;
  assert.equal(say(state, "a"), null);
  state = play(state, "a", { type: "card", left: "tea", right: "coffee" }).state;
  assert.equal(say(state, "a"), null);
  state = play(state, "a", { type: "clue", text: "matcha latte" }).state;
  assert.deepEqual(say(state, "a"), { title: "a clue from Partner A ♡", body: "“matcha latte” · tea ↔ coffee" });
  // Partner B starts but Partner A gives first: the invite went at the start, saying partner A is first.
  const his = rules.setup({ first: "a", starter: "b", rng: seeded(4), now: 0, options: {} });
  assert.match(say(his, "b", "start").body, /you give the first clue/);
  const clued = play(his, "a", { type: "clue", text: "boba" }).state;
  assert.match(say(clued, "a").title, /a clue from Partner A/);
});

for (const name of ["DATABASE_URL", "kData_DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "KLIPY_APP_KEY"])
  process.env[name] = "";
const phrases = { a: randomBytes(12).toString("hex"), b: randomBytes(12).toString("hex") };

test("through the API: six rounds, the target kept from the guesser on the wire, a stopped match scores", async () => {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const schema = await import("../server/db/schema.js");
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
  const { client, raw, db } = await testDb();
  const handlers = await import("../api/index.js");
  const { default: app } = await import("../server/app.js");
  app.onError((error) => {
    throw error;
  });
  const request = (route, { method = "GET", auth, body } = {}) => {
    const original = new URL(`/api/${route}`, "https://ilov3u.love");
    const rewritten = new URL("/api", original);
    rewritten.search = original.search;
    rewritten.searchParams.set("__route", original.pathname.slice(5));
    rewritten.searchParams.set("route", original.pathname.slice(5));
    return handlers[method](
      new Request(rewritten, {
        method,
        headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    );
  };
  const json = async (response, status = 200) => {
    const data = await response.json();
    assert.equal(response.status, status, JSON.stringify(data));
    return data;
  };
  const unlock = (seat) => bearer(seat);
  const cookies = { a: await unlock("a"), b: await unlock("b") };
  const GAME = "somewhere-between";
  const look = (seat) => request(`me/duo/games/${GAME}`, { auth: cookies[seat] }).then((r) => json(r));
  const move = (seat, match, body, status = 200) => request(`me/duo/matches/${match.id}/move`, { method: "POST", auth: cookies[seat], body: { version: match.version, move: body } }).then((r) => json(r, status));
  const other = (seat) => (seat === "a" ? "b" : "a");

  let match = (await request(`me/duo/games/${GAME}/start`, { method: "POST", auth: cookies.b, body: {} }).then((r) => json(r, 201))).match;
  assert.equal(match.turn, "b");
  for (let round = 0; round < ROUNDS; round += 1) {
    const giver = match.turn;
    const mine = (await look(giver)).match;
    const theirs = (await look(other(giver))).match;
    assert.equal(typeof mine.view.target, "number", "the giver sees the target");
    assert.equal(theirs.view.target, null, "the guesser doesn't");
    assert.ok(!("secret" in theirs.view) && !("secret" in mine.view));
    const wrongSide = await move(other(giver), theirs, { type: "clue", text: "me first" }, 400);
    assert.match(wrongSide.message, /their turn/);
    match = await move(giver, mine, { type: "clue", text: "warm socks" });
    assert.equal(match.turn, other(giver));
    match = await move(other(giver), (await look(other(giver))).match, { type: "guess", value: mine.view.target });
    assert.equal(match.view.history.at(-1).points, 4);
  }
  assert.equal(match.status, "done");
  assert.deepEqual([match.result.won, match.result.score], [true, 24]);
  const after = await look("a");
  assert.equal(after.stats.best, 24);
  assert.equal(after.stats.won, 1);

  // A second match, ended after a round: it keeps the points so far.
  match = (await request(`me/duo/games/${GAME}/start`, { method: "POST", auth: cookies.a, body: {} }).then((r) => json(r, 201))).match;
  assert.equal(match.turn, "a", "the other one gives first this time");
  match = await move("a", match, { type: "clue", text: "cat naps" });
  const target = (await look("a")).match.view.target;
  match = await move("b", (await look("b")).match, { type: "guess", value: target > 50 ? target - 8 : target + 8 });
  const ended = await request(`me/duo/matches/${match.id}/end`, { method: "POST", auth: cookies.b, body: {} }).then((r) => json(r));
  assert.deepEqual([ended.result.ended, ended.result.won, ended.result.score], ["stopped", null, 3]);
});
