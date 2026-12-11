// hush (shared/duo/hush.js): hands stay secret, the hold-ready ritual,
// lowest-first plays, a heart lost (and the lower cards shown and set aside), the bonus hearts,
// losing at no hearts, winning at level 8, full games, and a run through the real API with plays
// landing at the same moment.
//   node --test scripts/test-duo-hush.mjs
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import rules, { BONUS_AFTER, HEARTS, LEVELS, MISS_LOCK_MS, deal } from "../shared/duo/hush.js";
import { seeded } from "../shared/duo/one-in-common.js";
import { DuoMoveError } from "../shared/duo/kit.js";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";
import { bearer } from "./test-support/session.mjs";

const names = { a: "Partner A", b: "Partner B" };
const start = (seed = 3) => rules.setup({ first: "a", starter: "a", rng: seeded(seed), now: 0, options: {} });
let dice = seeded(77);
// A clock that moves on 5 s per move (well past the breath after a card too early).
let clock = 0;
const play = (state, seat, move, now = (clock += 5000), presence) => rules.move(state, { seat, move, rng: dice, now, presence });
const refused = (fn, pattern) =>
  assert.throws(fn, (error) => {
    assert.ok(error instanceof DuoMoveError, `expected a refusal, got ${error}`);
    if (pattern) assert.match(error.message, pattern);
    return true;
  });
const readyBoth = (state) => play(play(state, "a", { type: "ready", level: state.level }).state, "b", { type: "ready", level: state.level }).state;
/** A level with hands chosen by the test. */
const withHands = (state, handA, handB) => ({ ...state, private: { a: handA, b: handB } });
/** Plays the whole level perfectly (always whoever holds the lowest card). */
function clearLevel(state) {
  let outcome = { state };
  while (outcome.state.phase === "play" && outcome.state.level === state.level) {
    const s = outcome.state;
    const seat = !s.private.b.length || (s.private.a.length && s.private.a[0] < s.private.b[0]) ? "a" : "b";
    outcome = play(s, seat, { type: "play", level: s.level, card: s.private[seat][0] });
    if (outcome.done) break;
  }
  return outcome;
}

test("Dealing: level n gives each of you n different numbers from 1–100, sorted", () => {
  for (let level = 1; level <= LEVELS; level += 1) {
    const hands = deal(level, seeded(level));
    assert.equal(hands.a.length, level);
    assert.equal(hands.b.length, level);
    const all = [...hands.a, ...hands.b];
    assert.equal(new Set(all).size, level * 2);
    assert.ok(all.every((n) => Number.isInteger(n) && n >= 1 && n <= 100));
    assert.deepEqual(hands.a, [...hands.a].sort((a, b) => a - b));
  }
  const state = start();
  assert.deepEqual([state.level, state.hearts, state.cleared, state.phase], [1, HEARTS, 0, "ready"]);
  assert.deepEqual(rules.turn(state), ["a", "b"]);
});

test("Hands are secret: each view has your own numbers and only a count of theirs, until the end", () => {
  const state = withHands(readyBoth(start(9)), [12, 40, 77], [5, 63, 90]);
  for (const seat of ["a", "b"]) {
    const view = rules.view(state, seat, { done: false });
    assert.equal(view.private, undefined);
    assert.equal(view.hands, undefined);
    assert.deepEqual(view.mine, state.private[seat]);
    assert.equal(view.theirs, 3);
    const theirs = state.private[seat === "a" ? "b" : "a"];
    const text = JSON.stringify({ ...view, mine: null });
    for (const n of theirs) assert.ok(!new RegExp(`\\b${n}\\b`).test(text), `${seat} can see ${n}`);
  }
  const end = rules.view(state, "b", { done: true });
  assert.deepEqual(end.hands, { a: [12, 40, 77], b: [5, 63, 90] });
});

test("The hush: both hold ready; refusals for stale levels, double readies and plays before it starts", () => {
  const state = start();
  refused(() => play(state, "a", { type: "play", level: 1, card: state.private.a[0] }), /ready together/);
  refused(() => play(state, "a", { type: "ready", level: 2 }), /gone by/);
  refused(() => play(state, "a", { type: "ready" }), /gone by/);
  refused(() => play(state, "a", { type: "hop", level: 1 }), /didn’t make sense/);
  refused(() => play(state, "a", null), /gone by/);
  const one = play(state, "a", { type: "ready", level: 1 }).state;
  assert.equal(one.phase, "ready");
  assert.deepEqual(rules.turn(one), ["b"]);
  refused(() => play(one, "a", { type: "ready", level: 1 }), /ready/);
  const both = play(one, "b", { type: "ready", level: 1 }).state;
  assert.equal(both.phase, "play");
  assert.equal(both.last.type, "begin");
  assert.ok(both.event > one.event);
  refused(() => play(both, "b", { type: "ready", level: 1 }), /already playing/);
});

test("Lowest first: a tap plays your own lowest card (and only that one); in order costs nothing", () => {
  let state = withHands(readyBoth(start()), [10, 30], [20, 40]);
  state = { ...state, level: 2 };
  refused(() => play(state, "a", { type: "play", level: 2, card: 30 }), /already down/);
  refused(() => play(state, "a", { type: "play", level: 2 }), /already down/);
  refused(() => play(state, "a", { type: "play", level: 1, card: 10 }), /gone by/);
  state = play(state, "a", { type: "play", level: 2, card: 10 }).state;
  assert.deepEqual(state.private.a, [30]);
  assert.deepEqual(state.pile, [{ card: 10, by: "a" }]);
  assert.equal(state.hearts, HEARTS);
  assert.equal(state.last.type, "play");
  // A double tap (the same card again) is turned away.
  refused(() => play(state, "a", { type: "play", level: 2, card: 10 }), /already down/);
  state = play(state, "b", { type: "play", level: 2, card: 20 }).state;
  state = play(state, "a", { type: "play", level: 2, card: 30 }).state;
  assert.deepEqual(rules.turn(state), ["b"]);
  refused(() => play(state, "a", { type: "play", level: 2, card: 30 }), /empty/);
});

test("Too early: a heart drifts away, and every lower card the other was holding is shown and set aside", () => {
  let state = { ...withHands(readyBoth(start()), [50, 60, 95], [12, 33, 70]), level: 3 };
  state = play(state, "a", { type: "play", level: 3, card: 50 }).state;
  assert.equal(state.hearts, HEARTS - 1);
  assert.deepEqual(state.private.b, [70], "his 12 and 33 were set aside");
  assert.deepEqual(state.missed, [
    { card: 12, by: "b", under: 50 },
    { card: 33, by: "b", under: 50 },
  ]);
  assert.deepEqual(state.last, { type: "miss", level: 3, card: 50, by: "a", lower: [12, 33], event: state.event, at: state.last.at });
  assert.equal(state.lockUntil, state.last.at + MISS_LOCK_MS);
  // Shown on both sides (the set-aside cards are no secret now).
  assert.deepEqual(rules.view(state, "a", { done: false }).missed.map((m) => m.card), [12, 33]);
  assert.equal(rules.view(state, "a", { done: false }).theirs, 1);
});

test("Live: no play into a hand that's paused away, and a breath for both after a card too early", () => {
  const T = 1_000_000;
  let state = { ...withHands(readyBoth(start()), [50, 60], [12, 70]), level: 2 };
  const here = { a: T - 1000, b: T - 1000 };
  // Partner B hasn't beaten for 21 s (partner B's phone went to sleep): partner A's play waits.
  refused(() => play(state, "a", { type: "play", level: 2, card: 50 }, T, { a: T, b: T - 21_000 }), /paused/);
  refused(() => play(state, "a", { type: "play", level: 2, card: 50 }, T, { a: T, b: null }), /paused/);
  // Partner A's own phone gone quiet for 20 s counts too (no play from a phone the other one sees as paused).
  refused(() => play(state, "a", { type: "play", level: 2, card: 50 }, T, { a: T - 21_000, b: T }), /paused/);
  // Both here: partner A's 50 goes down over partner B's 12 (a heart, and a breath for both, stamped by the server).
  state = play(state, "a", { type: "play", level: 2, card: 50 }, T, here).state;
  assert.equal(state.last.type, "miss");
  assert.equal(state.last.at, T);
  assert.equal(state.lockUntil, T + MISS_LOCK_MS);
  refused(() => play(state, "a", { type: "play", level: 2, card: 60 }, T + MISS_LOCK_MS - 1, here), /breath/);
  refused(() => play(state, "b", { type: "play", level: 2, card: 70 }, T + 100, here), /breath/);
  state = play(state, "a", { type: "play", level: 2, card: 60 }, T + MISS_LOCK_MS, here).state;
  assert.equal(state.last.type, "play");
  // The next level's hush clears any breath left over.
  state = play(state, "b", { type: "play", level: 2, card: 70 }, T + MISS_LOCK_MS + 10, here).state;
  assert.equal(state.level, 3);
  const begun = readyBoth(state);
  assert.equal(begun.lockUntil, null);
});

test("Clearing levels: the next level deals one more card each; hearts come back after levels 3 and 6", () => {
  let state = readyBoth(start(4));
  const hearts = [];
  for (let level = 1; level <= 6; level += 1) {
    assert.equal(state.level, level);
    assert.equal(state.private.a.length, level);
    if (level === 2) {
      // Lose one on purpose here: whoever's lowest card is the higher one plays first.
      const seat = state.private.a[0] > state.private.b[0] ? "a" : "b";
      state = play(state, seat, { type: "play", level, card: state.private[seat][0] }).state;
      assert.equal(state.last.type, "miss");
    }
    const outcome = clearLevel(state);
    assert.equal(outcome.done, undefined);
    state = outcome.state;
    assert.equal(state.cleared, level);
    assert.equal(state.last.cleared, level);
    assert.equal(state.last.bonus, BONUS_AFTER.includes(level));
    assert.equal(state.phase, "ready");
    assert.deepEqual(state.ready, { a: false, b: false });
    assert.deepEqual(state.pile, []);
    hearts.push(state.hearts);
    state = readyBoth(state);
  }
  assert.deepEqual(hearts, [3, 2, 3, 3, 3, 4]);
});

test("No hearts left: the match ends, scored by the highest level cleared", () => {
  let state = { ...withHands(readyBoth(start()), [80, 90, 99], [1, 2, 3]), level: 3, cleared: 2, hearts: 1 };
  const outcome = play(state, "a", { type: "play", level: 3, card: 80 });
  assert.deepEqual(outcome.done, { won: false, score: 2, level: 3, hearts: 0 });
  assert.equal(outcome.state.phase, "over");
  assert.equal(rules.turn(outcome.state), null);
  const view = rules.view(outcome.state, "b", { done: true });
  assert.deepEqual(view.hands.a, [90, 99]);
});

test("A full game played perfectly wins at level 8", () => {
  dice = seeded(1234);
  let state = start(1234);
  let done = null;
  for (let level = 1; level <= LEVELS; level += 1) {
    state = readyBoth(state);
    const outcome = clearLevel(state);
    state = outcome.state;
    done = outcome.done ?? null;
    if (level < LEVELS) assert.equal(done, null, `level ${level}`);
  }
  assert.deepEqual(done, { won: true, score: 8, hearts: 5 });
  assert.equal(state.phase, "over");
  assert.match(rules.notify({ state, by: "b", to: "a", names, what: "done", done }).body, /all 8 levels/);
  assert.equal(rules.notify({ state, by: "b", to: "a", names, what: "done", done: { won: false, score: 1, level: 2 } }).body, "1 level cleared together ♡ again?");
});

test("Stopping early: with nothing cleared it just goes away; later it scores the levels cleared", () => {
  assert.deepEqual(rules.end(start()), { ended: "abandoned" });
  assert.deepEqual(rules.end(play(start(), "a", { type: "ready", level: 1 }).state), { ended: "abandoned" });
  assert.deepEqual(rules.end({ ...readyBoth(start()) }), { ended: "abandoned" }, "level 1 under way, nothing cleared: it won't count");
  assert.deepEqual(rules.end({ ...start(), level: 4, cleared: 3 }), { score: 3 });
  assert.equal(rules.notify({ state: start(), by: "a", to: "b", names, what: "move" }), null);
  assert.match(rules.notify({ state: start(), by: "a", to: "b", names, what: "start" }).body, /hush/);
});

test("Through the API: hands stay secret, ready together, plays landing at once keep the true order, a whole game", async () => {
  const api = await apiHarness();
  const her = await api.unlock("a");
  const him = await api.unlock("b");
  const auth = { a: her, b: him };
  // Both have the game open (live: plays count only while you're both here).
  const beat = () => Promise.all([api.call(her, "me/duo/here", { body: { game: "hush" } }), api.call(him, "me/duo/here", { body: { game: "hush" } })]);
  await beat();
  let match = (await api.call(her, "me/duo/games/hush/start", { body: {} }, 201)).match;
  const look = async (seat) => (await api.call(auth[seat], "me/duo/games/hush")).match;
  const herView = (await look("a")).view;
  const hisView = (await look("b")).view;
  assert.equal(herView.mine.length, 1);
  assert.equal(herView.theirs, 1);
  assert.equal(herView.private, undefined);
  assert.notDeepEqual(herView.mine, hisView.mine);
  // Both finish holding ready at the same moment.
  const readies = await Promise.all([api.move(her, match, { type: "ready", level: 1 }), api.move(him, match, { type: "ready", level: 1 })]);
  assert.deepEqual(readies.map((r) => r.status), [200, 200]);
  match = await look("a");
  assert.equal(match.view.phase, "play");
  // Both play their card in the same instant: the server serialises them; whichever way it falls,
  // the result is consistent (either fine, or the lower card shown and a heart lost).
  const mine = { a: (await look("a")).view.mine[0], b: (await look("b")).view.mine[0] };
  const plays = await Promise.all([api.move(her, match, { type: "play", level: 1, card: mine.a }), api.move(him, match, { type: "play", level: 1, card: mine.b })]);
  match = await look("b");
  const lower = mine.a < mine.b ? "a" : "b";
  if (plays.every((p) => p.status === 200)) {
    assert.equal(match.view.hearts, 3, "the lower one landed first");
    assert.equal(match.view.level, 2);
  } else {
    // The higher one landed first: a heart gone, the lower card shown, its play turned away.
    const refusedPlay = plays.find((p) => p.status !== 200);
    assert.match(refusedPlay.data.message, /gone by|already down/);
    assert.equal(match.view.hearts, 2);
    assert.equal(match.view.level, 2);
    assert.equal(match.view.last.type, "miss");
    assert.deepEqual(match.view.last.missed.map((m) => m.card), [mine[lower]]);
  }
  // Play the rest perfectly over HTTP.
  for (let guard = 0; guard < 200 && match.status === "active"; guard += 1) {
    const views = { a: (await look("a")).view, b: (await look("b")).view };
    match = await look("a");
    if (match.view.phase === "ready") {
      for (const seat of ["a", "b"]) if (!views[seat].ready[seat]) await api.move(auth[seat], match, { type: "ready", level: match.view.level });
      match = await look("a");
      continue;
    }
    const seat = !views.b.mine.length || (views.a.mine.length && views.a.mine[0] < views.b.mine[0]) ? "a" : "b";
    let result = await api.move(auth[seat], match, { type: "play", level: match.view.level, card: views[seat].mine[0] });
    // After the card too early at the start: the breath, then on.
    if (result.status === 400 && /breath/.test(result.data.message)) {
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, result.data.match.view.lockUntil - Date.now()) + 20));
      await beat();
      result = await api.move(auth[seat], match, { type: "play", level: match.view.level, card: views[seat].mine[0] });
    }
    assert.equal(result.status, 200, JSON.stringify(result.data));
    match = result.data;
  }
  assert.equal(match.status, "done");
  assert.equal(match.result.won, true);
  assert.equal(match.result.score, 8);
  assert.equal(match.result.coop, true);
  const after = await api.call(him, "me/duo/games/hush");
  assert.equal(after.stats.best, 8);
  assert.equal(after.stats.won, 1);
  assert.ok(after.match.view.hands, "the end shows everything");
  // One closes the game: a play from the other waits until they're back. The one holding the lower
  // card plays, so the play is right and nothing is cleared (a miss would clear level 1 and count).
  const next = (await api.call(her, "me/duo/games/hush/start", { body: {} }, 201)).match;
  await beat();
  await api.move(her, next, { type: "ready", level: 1 });
  await api.move(him, next, { type: "ready", level: 1 });
  const herHand = (await look("a")).view.mine;
  const hisHand = (await look("b")).view.mine;
  const [player, away, hand] = herHand[0] < hisHand[0] ? [her, him, herHand] : [him, her, hisHand];
  await api.call(away, "me/duo/here", { body: { game: null } });
  const waiting = await api.move(player, next, { type: "play", level: 1, card: hand[0] });
  assert.equal(waiting.status, 400);
  assert.match(waiting.data.message, /paused/);
  await beat();
  assert.equal((await api.move(player, next, { type: "play", level: 1, card: hand[0] })).status, 200);
  await api.call(her, `me/duo/matches/${next.id}/end`, { body: {} });
  // A new match nobody played yet ends without counting.
  const fresh = (await api.call(him, "me/duo/games/hush/start", { body: {} }, 201)).match;
  await api.move(him, fresh, { type: "ready", level: 1 });
  const ended = await api.call(him, `me/duo/matches/${fresh.id}/end`, { body: {} });
  assert.equal(ended.result.ended, "abandoned");
  assert.equal((await api.call(her, "me/duo/games/hush")).stats.played, 1, "only the won game: stopping with nothing cleared doesn't count");
});

// The real API, in memory (copied from scripts/test-duo.mjs).
async function apiHarness() {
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
  globalThis.fetch = () => {
    throw new Error("External network is disabled in these tests");
  };
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const schema = await import("../server/db/schema.js");
  const { client, raw, db } = await testDb();
  const handlers = await import("../api/index.js");
  const { default: app } = await import("../server/app.js");
  app.onError((error) => {
    throw error;
  });
  const request = (route, { method = "GET", auth, body } = {}) => {
    const original = new URL(`/api/${route}`, "https://ilov3u.love");
    const rewritten = new URL("/api", original);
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
  return {
    unlock: (seat) => bearer(seat),
    async call(auth, route, { body } = {}, status = 200) {
      const response = await request(route, { method: body === undefined ? "GET" : "POST", auth, body });
      const data = await response.json();
      assert.equal(response.status, status, JSON.stringify(data));
      return data;
    },
    async move(auth, match, move) {
      const response = await request(`me/duo/matches/${match.id}/move`, { method: "POST", auth, body: { version: match.version, move } });
      return { status: response.status, data: await response.json() };
    },
  };
}
