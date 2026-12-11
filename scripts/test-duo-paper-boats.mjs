// paper boats (shared/duo/paper-boats.js): placing, every refusal, the
// other one's boats never in a view before they sink (or the match ends), a whole match, and one run
// through the real API.
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import rules, { PONDS, boatCells, fleetProblem, randomFleet } from "../shared/duo/paper-boats.js";
import { DuoMoveError } from "../shared/duo/kit.js";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";
import { bearer } from "./test-support/session.mjs";

/** A seeded [0, 1) (mulberry32), so every run deals the same. */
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
const play = (state, seat, move) => rules.move(state, { seat, move, rng: seeded(1), now: 0 });
const view = (state, seat, done = false) => rules.view(state, seat, { done });

// A known layout on the big pond (8×8): rows 0, 2, 4, 6 and 7, all from the left edge.
const FLEET_A = [
  { at: 0, dir: "h" },
  { at: 16, dir: "h" },
  { at: 32, dir: "h" },
  { at: 48, dir: "h" },
  { at: 56, dir: "h" },
];
// The other fleet stands up in columns 7, 5, 3, 1 and row 7 on the right.
const FLEET_B = [
  { at: 7, dir: "v" },
  { at: 5, dir: "v" },
  { at: 3, dir: "v" },
  { at: 1, dir: "v" },
  { at: 61, dir: "h" },
];
const cellsOf = (fleet, size = 8, lens = PONDS.big.fleet) => fleet.flatMap((boat, i) => boatCells(boat, lens[i], size));

function placed(first = "a") {
  let state = rules.setup({ first, starter: first, rng: seeded(3), now: 0, options: {} });
  state = play(state, "a", { type: "ready", boats: FLEET_A }).state;
  state = play(state, "b", { type: "ready", boats: FLEET_B }).state;
  return state;
}

test("setup: the big pond by default, both placing, a tidy random fleet each, nothing shot", () => {
  const state = rules.setup({ first: "b", starter: "a", rng: seeded(5), now: 0, options: {} });
  assert.equal(state.size, 8);
  assert.deepEqual(state.fleet, [4, 3, 3, 2, 2]);
  assert.equal(state.phase, "place");
  assert.deepEqual(rules.turn(state), ["a", "b"]);
  for (const seat of ["a", "b"]) assert.equal(fleetProblem(state.private[seat].boats, state.fleet, state.size), "");
  const little = rules.setup({ first: "b", starter: "a", rng: seeded(5), now: 0, options: { pond: "little" } });
  assert.equal(little.size, 6);
  assert.deepEqual(little.fleet, [3, 3, 2]);
  const odd = rules.setup({ first: "b", starter: "a", rng: seeded(5), now: 0, options: { pond: "ocean" } });
  assert.equal(odd.pond, "big", "an unknown pond falls back to the big one");
});

test("random fleets always fit, never overlap, and keep apart when there's room", () => {
  for (const { size, fleet } of Object.values(PONDS)) {
    for (let seed = 1; seed <= 300; seed += 1) {
      const boats = randomFleet(seeded(seed), fleet, size);
      assert.equal(fleetProblem(boats, fleet, size), "");
      const cells = boats.map((boat, i) => boatCells(boat, fleet[i], size));
      for (let i = 0; i < cells.length; i += 1)
        for (let j = i + 1; j < cells.length; j += 1)
          for (const a of cells[i])
            for (const b of cells[j]) assert.ok(Math.abs(Math.floor(a / size) - Math.floor(b / size)) > 1 || Math.abs((a % size) - (b % size)) > 1, `boats ${i} and ${j} touch (seed ${seed})`);
    }
  }
});

test("ready: every refusal, then waiting on the other, then the first thrower's turn", () => {
  let state = rules.setup({ first: "b", starter: "a", rng: seeded(3), now: 0, options: {} });
  refused(() => play(state, "a", { type: "ready", boats: FLEET_A.slice(0, 4) }), /place all/);
  refused(() => play(state, "a", { type: "ready", boats: "boats" }), /place all/);
  refused(() => play(state, "a", { type: "ready", boats: [{ at: 5, dir: "h" }, ...FLEET_A.slice(1)] }), /off the pond/);
  refused(() => play(state, "a", { type: "ready", boats: [{ at: 40, dir: "v" }, ...FLEET_A.slice(1)] }), /off the pond/);
  refused(() => play(state, "a", { type: "ready", boats: [{ at: -1, dir: "h" }, ...FLEET_A.slice(1)] }), /off the pond/);
  refused(() => play(state, "a", { type: "ready", boats: [{ at: 1.5, dir: "h" }, ...FLEET_A.slice(1)] }), /off the pond/);
  refused(() => play(state, "a", { type: "ready", boats: [{ at: "0", dir: "h" }, ...FLEET_A.slice(1)] }), /off the pond/);
  refused(() => play(state, "a", { type: "ready", boats: [{ at: 0, dir: "x" }, ...FLEET_A.slice(1)] }), /lost/);
  refused(() => play(state, "a", { type: "ready", boats: [null, ...FLEET_A.slice(1)] }), /lost/);
  refused(() => play(state, "a", { type: "ready", boats: [{ at: 1, dir: "h" }, { at: 3, dir: "v" }, ...FLEET_A.slice(2)] }), /on each other/);
  refused(() => play(state, "a", { type: "shoot", at: 0 }), /boats on the water first/);
  refused(() => play(state, "a", { type: "dance" }), /isn’t part/);
  refused(() => play(state, "nobody", { type: "ready", boats: FLEET_A }), /who/);

  // Boats may touch side by side.
  const touching = [{ at: 0, dir: "h" }, { at: 8, dir: "h" }, { at: 16, dir: "h" }, { at: 24, dir: "h" }, { at: 32, dir: "h" }];
  assert.equal(fleetProblem(touching, state.fleet, 8), "");

  const extra = FLEET_A.map((boat) => ({ ...boat, sneaky: "x" }));
  state = play(state, "a", { type: "ready", boats: extra }).state;
  assert.deepEqual(state.private.a.boats, FLEET_A, "only at and dir are kept");
  assert.deepEqual(rules.turn(state), ["b"]);
  assert.equal(state.phase, "place");
  refused(() => play(state, "a", { type: "ready", boats: FLEET_A }), /on the water/);
  state = play(state, "b", { type: "ready", boats: FLEET_B }).state;
  assert.equal(state.phase, "shoot");
  assert.equal(rules.turn(state), "b", "the first player throws first");
  refused(() => play(state, "b", { type: "ready", boats: FLEET_B }), /already flying/);
});

test("shoot: splash, hit, sunk; every refusal; turns pass after each pebble", () => {
  let state = placed("a");
  refused(() => play(state, "b", { type: "shoot", at: 0 }), /their turn/);
  refused(() => play(state, "a", { type: "shoot", at: 64 }), /aim/);
  refused(() => play(state, "a", { type: "shoot", at: -1 }), /aim/);
  refused(() => play(state, "a", { type: "shoot", at: "3" }), /aim/);
  refused(() => play(state, "a", { type: "shoot" }), /aim/);

  // Partner A throws at Partner B's pond (FLEET_B): 0 is empty water.
  let out = play(state, "a", { type: "shoot", at: 0 });
  state = out.state;
  assert.equal(out.done, undefined);
  assert.deepEqual(state.shots.a, [{ at: 0, hit: false }]);
  assert.deepEqual(state.last, { by: "a", what: "shoot", at: 0, hit: false, sunk: null, n: 1 });
  assert.equal(rules.turn(state), "b");
  refused(() => play(state, "a", { type: "shoot", at: 1 }), /their turn/);

  // Partner B hits Partner A's boat at 48 (the first 2-boat, row 6), then Partner A throws at 0 again: refused.
  state = play(state, "b", { type: "shoot", at: 48 }).state;
  assert.deepEqual(state.shots.b, [{ at: 48, hit: true }]);
  refused(() => play(state, "a", { type: "shoot", at: 0 }), /already landed/);

  // Partner A hits the 2-boat at 61–62, Partner B splashes, Partner A sinks it.
  state = play(state, "a", { type: "shoot", at: 61 }).state;
  assert.equal(state.shots.a.at(-1).hit, true);
  assert.deepEqual(state.sunk.b, []);
  state = play(state, "b", { type: "shoot", at: 63 }).state;
  out = play(state, "a", { type: "shoot", at: 62 });
  state = out.state;
  assert.deepEqual(state.shots.a.at(-1), { at: 62, hit: true, sunk: 4 });
  assert.deepEqual(state.sunk.b, [{ i: 4, at: 61, dir: "h", len: 2 }]);
  assert.equal(state.last.sunk, 4);
});

test("their boats never show before they sink; both fleets show at the end", () => {
  let state = placed("a");
  const hidden = (seen, theirs) => {
    const text = JSON.stringify(seen);
    assert.ok(!("private" in seen) && !("fleets" in seen), "no fleets in the view");
    assert.notDeepEqual(seen.mine?.boats, theirs, "only your own boats are yours");
    assert.ok(!text.includes(JSON.stringify(theirs[0])), "their boat's spot isn't anywhere in the view");
  };
  // While placing, before and after the other is ready.
  const fresh = rules.setup({ first: "a", starter: "a", rng: seeded(9), now: 0, options: {} });
  const herStart = view(fresh, "a");
  assert.deepEqual(herStart.mine.boats, fresh.private.a.boats);
  assert.ok(!JSON.stringify(herStart).includes(JSON.stringify(fresh.private.b.boats)));
  const afterHim = play(fresh, "b", { type: "ready", boats: FLEET_B }).state;
  hidden(view(afterHim, "a"), FLEET_B);
  hidden(view(afterHim, "b"), afterHim.private.a.boats);

  hidden(view(state, "a"), FLEET_B);
  hidden(view(state, "b"), FLEET_A);
  // A hit shows only that square, never the boat.
  state = play(state, "a", { type: "shoot", at: 7 }).state;
  const afterHit = view(state, "a");
  assert.deepEqual(afterHit.sunk.b, []);
  hidden(afterHit, FLEET_B);
  assert.deepEqual(afterHit.mine.boats, FLEET_A);
  // The finished match shows both fleets to both.
  const done = view(state, "b", true);
  assert.deepEqual(done.fleets.a.boats, FLEET_A);
  assert.deepEqual(done.fleets.b.boats, FLEET_B);
});

test("a whole match: the first to sink every boat wins, with a kind notification", () => {
  let state = placed("b");
  const herCells = cellsOf(FLEET_A);
  const hisCells = cellsOf(FLEET_B);
  const herMisses = Array.from({ length: 64 }, (_, i) => i).filter((i) => !hisCells.includes(i));
  let result = null;
  let turns = 0;
  const names = { a: "Partner A", b: "Partner B" };
  // Partner B hits every one of Partner A's squares; Partner A splashes about.
  while (!result) {
    const seat = rules.turn(state);
    const at = seat === "b" ? herCells.shift() : herMisses.shift();
    const out = play(state, seat, { type: "shoot", at });
    state = out.state;
    turns += 1;
    if (seat === "b" && !out.done) {
      const line = rules.notify({ state, by: "b", to: "a", names, what: "move" });
      assert.match(line.body, state.last.sunk != null ? /sank one of your boats/ : /hit your boat/);
    } else if (seat === "a") {
      assert.match(rules.notify({ state, by: "a", to: "b", names, what: "move" }).body, /went splash/);
    }
    result = out.done ?? null;
  }
  assert.equal(result.winner, "b");
  assert.equal(result.shots, 14);
  assert.equal(turns, 27);
  assert.equal(state.sunk.a.length, 5);
  assert.equal(rules.turn(state), null);
  refused(() => play(state, "a", { type: "shoot", at: 63 }), /their turn/);
  assert.match(rules.notify({ state, by: "b", to: "a", names, what: "done", done: result }).body, /Partner B found your last boat/);
  assert.match(rules.notify({ state, by: "a", to: "b", names, what: "start" }).title, /Partner A wants to play paper boats/);
});

test("notifications: who hears what, and quiet when it isn't their move", () => {
  const names = { a: "Partner A", b: "Partner B" };
  const say = (state, by, what = "move") => rules.notify({ state, by, to: by === "a" ? "b" : "a", names, what });
  let state = rules.setup({ first: "b", starter: "a", rng: seeded(3), now: 0, options: {} });
  assert.match(say(state, "a", "start").title, /Partner A wants to play paper boats/);
  // Partner A is ready, partner B is still folding: "fold yours?".
  state = play(state, "a", { type: "ready", boats: FLEET_A }).state;
  assert.match(say(state, "a").body, /Partner A’s boats are on the water ♡ fold yours/);
  // Partner B is ready too and throws first: partner A doesn't need a buzz (partner A waits for partner B's pebble).
  state = play(state, "b", { type: "ready", boats: FLEET_B }).state;
  assert.equal(say(state, "b"), null);
  // The other way round: the second one ready tells the first thrower.
  let flipped = rules.setup({ first: "b", starter: "a", rng: seeded(3), now: 0, options: {} });
  flipped = play(flipped, "b", { type: "ready", boats: FLEET_B }).state;
  flipped = play(flipped, "a", { type: "ready", boats: FLEET_A }).state;
  assert.match(say(flipped, "a").body, /Partner A’s boats are on the water. you throw first/);
  // Every pebble tells the other it's their turn.
  state = play(state, "b", { type: "shoot", at: 63 }).state;
  assert.match(say(state, "b").body, /Partner B’s pebble went splash. your turn/);
  state = play(state, "a", { type: "shoot", at: 7 }).state;
  assert.match(say(state, "a").body, /Partner A hit your boat! your turn/);
  // A state from someone else's move never speaks for this one.
  assert.equal(say(state, "b"), null);
});

// ---------- through the real API ----------

for (const name of ["DATABASE_URL", "kData_DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "KLIPY_APP_KEY"])
  process.env[name] = "";
const phrases = { a: randomBytes(12).toString("hex"), b: randomBytes(12).toString("hex") };

test("through the API: start, both ready, throw until someone wins, secrets kept on the wire", async () => {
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
  const GAME = "paper-boats";
  const look = (seat) => request(`me/duo/games/${GAME}`, { auth: cookies[seat] }).then((r) => json(r));
  const move = (seat, match, body, status = 200) => request(`me/duo/matches/${match.id}/move`, { method: "POST", auth: cookies[seat], body: { version: match.version, move: body } }).then((r) => json(r, status));

  const started = await request(`me/duo/games/${GAME}/start`, { method: "POST", auth: cookies.a, body: { options: { pond: "little" } } }).then((r) => json(r, 201));
  let match = started.match;
  assert.equal(match.view.size, 6);
  assert.equal(match.turn, "both");
  assert.equal(match.yourTurn, true);
  assert.ok(match.view.mine.boats.length === 3);
  assert.ok(!("private" in match.view) && !("fleets" in match.view));

  // Partner A places partner A's own fleet; a broken one is refused with the board.
  const hers = [{ at: 0, dir: "h" }, { at: 12, dir: "h" }, { at: 24, dir: "h" }];
  const bad = await move("a", match, { type: "ready", boats: [{ at: 4, dir: "h" }, ...hers.slice(1)] }, 400);
  assert.match(bad.message, /off the pond/);
  match = await move("a", match, { type: "ready", boats: hers });
  assert.equal(match.turn, "b");
  let his = (await look("b")).match;
  assert.equal(his.yourTurn, true);
  // Partner B's own fleet is random and may sit at 12 too, so look everywhere but partner B's own boats.
  assert.ok(!JSON.stringify({ ...his.view, mine: undefined }).includes('"at":12'), "her boats aren't in his view");
  const hisBoats = his.view.mine.boats;
  his = await move("b", his, { type: "ready", boats: hisBoats });
  assert.equal(his.view.phase, "shoot");
  assert.equal(his.turn, "a", "she started, so she throws first");
  const herView = (await look("a")).match;
  // Her own fleet is in her view and may sit where his first boat does, so leave hers out.
  assert.ok(!JSON.stringify({ ...herView.view, mine: undefined }).includes(JSON.stringify(hisBoats[0])), "his boats aren't in her view");

  // Partner A finds every one of partner B's squares; partner B throws into empty water.
  const hisCells = hisBoats.flatMap((boat, i) => boatCells(boat, [3, 3, 2][i], 6));
  const herCells = new Set(hers.flatMap((boat, i) => boatCells(boat, [3, 3, 2][i], 6)));
  const water = Array.from({ length: 36 }, (_, i) => i).filter((i) => !herCells.has(i));
  match = herView;
  while (match.status === "active") {
    const seat = match.turn;
    const current = (await look(seat)).match;
    match = await move(seat, current, { type: "shoot", at: seat === "a" ? hisCells.shift() : water.shift() });
  }
  const late = await move("b", herView, { type: "shoot", at: 35 }, 409);
  assert.match(late.message, /finished/);
  assert.equal(match.result.winner, "a");
  const end = await look("b");
  assert.equal(end.stats.a, 1);
  assert.deepEqual(end.match.view.fleets.a.boats, hers, "the end shows her whole fleet to him");
  assert.equal(end.match.view.sunk.b.length, 3);
});
