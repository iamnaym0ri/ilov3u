// folded monsters: the rules (every move, every refusal, nobody seeing a
// part before the unfold except the strip past the fold, names shown together), the fold cutting
// (clipBand, joinMarks in shared/duo/drawing.js), a whole monster, and one through the real API.
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import rules, { LIMITS, NAME_MAX, PANEL, PARTS, STRIP, STRIP_CHARS, cleanName } from "../shared/duo/folded-monsters.js";
import { DuoMoveError } from "../shared/duo/kit.js";
import { ERASER, clipBand, decodeStroke, drawingChars, encodeStroke, fitBand, joinMarks } from "../shared/duo/drawing.js";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";
import { bearer } from "./test-support/session.mjs";

const refuses = (fn, pattern) =>
  assert.throws(fn, (error) => {
    assert.ok(error instanceof DuoMoveError, `expected a refusal, got ${error}`);
    if (pattern) assert.match(error.message, pattern);
    return true;
  });
const play = (state, seat, move) => rules.move(state, { seat, move, rng: Math.random, now: Date.now() });
const view = (state, seat, done = false) => rules.view(state, seat, { done });
const stroke = (points, ink = 0, size = 0) => encodeStroke({ ink, size, gapMs: 200, points: points.map(([x, y], i) => [x, y, i * 20]) });

/** A head: two eyes high up (secret), and a neck that runs down past the fold to the bottom edge. */
const EYES = [stroke([[300, 200], [320, 210], [340, 200]], 0, 1), stroke([[600, 200], [620, 210], [640, 200]], 1, 1)];
const NECK = [stroke([[400, 500], [400, 640], [410, 700], [420, PANEL]], 3), stroke([[600, 500], [600, 650], [590, PANEL + 20]], 3)];
const head = () => [...EYES, ...NECK];
const body = () => [stroke([[420, 0], [380, 300], [400, 600], [430, PANEL]], 2), stroke([[590, 0], [640, 300], [600, 700], [560, PANEL]], 2), stroke([[500, 300], [500, 300]], 4, 1)];
/** A part as the server keeps it (checked like a real move). */
const checkPart = (strokes) => strokes.slice(0, LIMITS.strokes);
const legs = () => [stroke([[430, 0], [420, 400], [380, 700]], 5), stroke([[560, 0], [580, 400], [620, 700]], 5)];

/** Every point of every strip sits inside the strip, and nothing of a part's secret top shows. */
function assertFolded(state) {
  for (const seat of ["a", "b"]) {
    const seen = view(state, seat);
    assert.equal(seen.parts, null, `${seat} can't see any part before the unfold`);
    assert.equal(seen.names, null);
    assert.equal(seen.secret, undefined);
    const text = JSON.stringify(seen);
    for (const part of state.secret.parts) for (const secret of part) assert.ok(!text.includes(JSON.stringify(secret)), `${seat}'s view carries a whole stroke`);
    assert.equal(seen.strips, undefined, "only the latest strip travels");
    for (const piece of seen.strip ?? []) for (const [x, y] of decodeStroke(piece).points) assert.ok(y >= 0 && y <= STRIP && Number.isInteger(x), `a strip point at y ${y}`);
  }
}

// ---------- the fold ----------

test("The strip past the fold: lines cut exactly at the fold, nothing from above it", () => {
  const top = PANEL - STRIP;
  const band = clipBand(head(), top, PANEL);
  assert.equal(band.length, 2, "the eyes are above the fold; only the neck's two lines show");
  const left = decodeStroke(band[0]).points.map(([x, y]) => [x, y]);
  // The first segment (400,500)→(400,640) crosses the fold at y = 660? No: 640 < 660, so the line
  // enters the strip on the next segment (400,640)→(410,700), at x = 400 + 10 * (20 / 60) ≈ 403.
  assert.deepEqual(left[0], [403, 0]);
  assert.deepEqual(left.at(-1), [420, STRIP]);
  const right = decodeStroke(band[1]).points.map(([x, y]) => [x, y]);
  assert.equal(right[0][1], 0);
  assert.equal(right.at(-1)[1], STRIP, "a line running off the bottom is cut at the edge");
  for (const piece of band) for (const [, , t] of decodeStroke(piece).points) assert.equal(t, 0, "no timing survives the fold");
  // A dot in the strip stays a dot; a dot above it is gone; a line along the fold stays.
  assert.equal(clipBand([stroke([[200, 700]])], top, PANEL).length, 1);
  assert.equal(clipBand([stroke([[200, 100]])], top, PANEL).length, 0);
  assert.equal(clipBand([stroke([[100, top], [900, top]])], top, PANEL).length, 1);
  // In, out and back in again: two pieces.
  const wiggle = clipBand([stroke([[100, 700], [200, 400], [300, 700]])], top, PANEL);
  assert.equal(wiggle.length, 2);
  // The eraser comes along (it rubs out in the strip too).
  assert.equal(decodeStroke(clipBand([encodeStroke({ ink: ERASER, size: 1, points: [[100, 700, 0], [200, 720, 10]] })], top, PANEL)[0]).eraser, true);
});

test("Join marks: where ink reaches the fold, merged when close, in the ink's colour", () => {
  const band = clipBand(head(), PANEL - STRIP, PANEL);
  const marks = joinMarks(band, STRIP);
  assert.equal(marks.length, 2);
  assert.ok(marks[0].x >= 410 && marks[0].x <= 425);
  assert.equal(marks[0].ink, 3);
  assert.ok(marks[1].x > 560);
  assert.deepEqual(joinMarks(clipBand([stroke([[100, 700], [300, 720]])], PANEL - STRIP, PANEL), STRIP), [], "lines that stop short of the edge get no mark");
  assert.equal(joinMarks([stroke([[100, 90], [130, 90]]), stroke([[140, 88], [150, 90]])], STRIP).length, 1, "touches close together are one mark");
});

test("Names are tidied, kept short, well-formed and visible", () => {
  assert.equal(cleanName("  sir   wobbles \n"), "sir wobbles");
  assert.equal(cleanName("x".repeat(40)).length, NAME_MAX);
  assert.equal([...cleanName("🐙".repeat(30))].length, NAME_MAX, "emoji count as one");
  assert.equal(cleanName(42), "");
  assert.equal(cleanName("\u0000\u0007"), "");
  // A lone surrogate (jsonb refuses it) goes; so do invisible characters.
  assert.equal(cleanName("\ud83d"), "");
  assert.equal(cleanName("mo\ud83dchi"), "mochi");
  assert.equal(cleanName("\u200b\u200b"), "", "zero-width spaces aren't a name");
  assert.equal(cleanName("\u202egloop"), "gloop", "no direction override");
  assert.equal(cleanName("bis\u00adcuit"), "biscuit", "no soft hyphen");
  assert.equal(cleanName("   \u3000 "), "", "only spaces isn't a name");
  // A joiner inside an emoji stays (a family emoji is still one creature-namer's choice).
  assert.equal(cleanName("👩\u200d🍳 chef"), "👩\u200d🍳 chef");
  assert.equal(cleanName("a\u200db"), "ab");
  assert.equal(cleanName("\u3164\u3164"), "", "Hangul fillers draw nothing");
  assert.equal(cleanName("\u2800 \u2800"), "", "nor does the braille blank");
  assert.equal(cleanName("mo\u3164chi"), "mo chi");
  for (const name of ["\ud83d", "🐙".repeat(30), "\u202e\u200dok"]) assert.doesNotThrow(() => JSON.parse(JSON.stringify(cleanName(name))));
});

test("A zig-zag across the fold: the strip stays small, the join lines come first", () => {
  const top = PANEL - STRIP;
  // Two lines down to the edge (the joins), then a zig-zag across the fold, hundreds of times.
  const zig = [stroke([[400, 600], [400, PANEL]], 3), stroke([[600, 600], [600, PANEL]], 3)];
  for (let i = 0; i < 40; i += 1)
    zig.push(stroke(Array.from({ length: 60 }, (_, j) => [20 + ((j * 16 + i * 3) % 960), j % 2 ? top - 40 : top + 60 + (i % 20)]), i % 6));
  const part = checkPart(zig);
  const raw = clipBand(part, top, PANEL);
  assert.ok(drawingChars(raw) > STRIP_CHARS, `the raw band is ${drawingChars(raw)} characters`);
  const strip = fitBand(raw, STRIP, STRIP_CHARS);
  assert.ok(drawingChars(strip) <= STRIP_CHARS, `the strip is ${drawingChars(strip)} characters`);
  assert.equal(joinMarks(strip, STRIP).length >= 2, true, "the lines to join survive");
  let state = rules.setup({ first: "a" });
  state = play(state, "a", { type: "draw", part: 0, strokes: part }).state;
  assert.ok(drawingChars(state.strip) <= STRIP_CHARS);
  state = play(state, "b", { type: "draw", part: 1, strokes: part }).state;
  const size = JSON.stringify(state).length;
  assert.ok(size < 70_000, `two zig-zag parts and the strip: ${size} characters`);
  const seen = JSON.stringify(view(state, "a")).length;
  assert.ok(seen < 10_000, `what a phone gets while folded: ${seen} characters`);
});

test("Join marks skip ink that was rubbed out", () => {
  const band = [stroke([[200, 0], [200, STRIP]], 0), stroke([[700, 0], [700, STRIP]], 1), encodeStroke({ ink: ERASER, size: 1, points: [[700, STRIP - 5, 0], [700, STRIP, 10]] })];
  const marks = joinMarks(band, STRIP);
  assert.deepEqual(marks.map((mark) => mark.x), [200]);
});

// ---------- the rules ----------

test("Setup: the starter draws the head and the legs, the partner the body", () => {
  const state = rules.setup({ first: "b", starter: "a" });
  assert.deepEqual(state.order, ["b", "a", "b"]);
  assert.equal(rules.turn(state), "b");
  assertFolded(state);
});

test("Drawing a part: only whose turn it is, only that part, only a real drawing", () => {
  let state = rules.setup({ first: "a" });
  refuses(() => play(state, "b", { type: "draw", part: 0, strokes: head() }), /drawing the head/);
  refuses(() => play(state, "a", { type: "draw", part: 1, strokes: head() }), /already drawn/);
  refuses(() => play(state, "a", { type: "draw", strokes: head() }), /already drawn/);
  refuses(() => play(state, "a", { type: "draw", part: 0, strokes: [] }), /draw something first/);
  refuses(() => play(state, "a", { type: "draw", part: 0, strokes: [[0, 0, 10, PANEL + 200]] }), /didn’t come through/, "off the bottom of a part");
  refuses(() => play(state, "a", { type: "draw", part: 0, strokes: Array.from({ length: LIMITS.strokes + 1 }, () => [0, 0, 5, 5]) }), /too big to post ♡/);
  refuses(() => play(state, "a", { type: "draw", part: 0, strokes: [stroke(Array.from({ length: LIMITS.points + 1 }, (_, i) => [i % 1000, (i * 7) % PANEL]))] }), /too big to post ♡/);
  refuses(() => play(state, "a", { type: "name", name: "bob" }), /finish the monster first/);
  refuses(() => play(state, "a", { type: "scribble" }), /isn’t a folded monsters move/);
  refuses(() => play(state, "a", undefined), /isn’t a folded monsters move/);
  const outcome = play(state, "a", { type: "draw", part: 0, strokes: head() });
  assert.equal(outcome.done, undefined);
  state = outcome.state;
  assert.equal(state.part, 1);
  assert.equal(rules.turn(state), "b");
  assert.ok(state.strip.length > 0);
  assertFolded(state);
  // The same head sent twice (a double tap, a slow network) is turned away, not drawn twice.
  refuses(() => play(state, "a", { type: "draw", part: 0, strokes: head() }), /already drawn/);
  refuses(() => play(state, "a", { type: "draw", part: 1, strokes: body() }), /drawing the body/);
});

test("A whole monster: folded until the legs, then both name it; names show together", () => {
  let state = rules.setup({ first: "b" });
  state = play(state, "b", { type: "draw", part: 0, strokes: head() }).state;
  assertFolded(state);
  state = play(state, "a", { type: "draw", part: 1, strokes: body() }).state;
  assertFolded(state);
  assert.equal(rules.turn(state), "b");
  assert.ok(state.strip.length > 0, "the body's strip, for the legs");
  const { state: drawn, done } = play(state, "b", { type: "draw", part: 2, strokes: legs() });
  assert.equal(done, undefined, "not done until it's named");
  state = drawn;
  assert.equal(state.phase, "name");
  assert.equal(state.strip, null, "no strip needed once it unfolds");
  assert.deepEqual(rules.turn(state).sort(), ["a", "b"]);
  // Unfolded for both now.
  for (const seat of ["a", "b"]) assert.deepEqual(view(state, seat).parts, [head(), body(), legs()]);
  refuses(() => play(state, "b", { type: "draw", part: 3, strokes: legs() }), /give it a name/);
  refuses(() => play(state, "a", { type: "name", name: "   " }), /give it a name/);
  refuses(() => play(state, "a", { type: "name" }), /give it a name/);
  state = play(state, "a", { type: "name", name: "  lady   noodle  " }).state;
  assert.deepEqual(rules.turn(state), ["b"]);
  assert.equal(view(state, "a").myName, "lady noodle");
  assert.equal(view(state, "b").myName, null);
  assert.ok(!JSON.stringify(view(state, "b")).includes("noodle"), "her name stays hidden until his is in");
  assert.deepEqual(view(state, "b").named, { a: true, b: false });
  // Partner A can change partner A's before partner B names it.
  state = play(state, "a", { type: "name", name: "lady mochi" }).state;
  assert.equal(view(state, "a").myName, "lady mochi");
  const finished = play(state, "b", { type: "name", name: "sir wobbles the third of his name" });
  assert.deepEqual(finished.done, { won: true, names: { a: "lady mochi", b: "sir wobbles the third of" } }, "cut at 24 characters, tidy at the end");
  assert.equal(rules.turn(finished.state), null);
  const end = view(finished.state, "a", true);
  assert.deepEqual(end.names, finished.done.names);
  assert.equal(end.parts.length, PARTS.length);
});

test("Ending early: a finished creature still counts (with any names); an unfinished one doesn't", () => {
  let state = rules.setup({ first: "a" });
  assert.deepEqual(rules.end(state, { seat: "a" }), {}, "half a monster neither counts nor breaks a streak");
  state = play(state, "a", { type: "draw", part: 0, strokes: head() }).state;
  state = play(state, "b", { type: "draw", part: 1, strokes: body() }).state;
  state = play(state, "a", { type: "draw", part: 2, strokes: legs() }).state;
  state = play(state, "b", { type: "name", name: "blob" }).state;
  assert.deepEqual(rules.end(state, { seat: "a" }), { won: true, names: { a: null, b: "blob" } });
});

test("Notifications: the invite, whose part, the finished monster, the names — never a drawing", () => {
  const names = { a: "Partner A", b: "Partner B" };
  const said = (state, by, what = "move", done) => rules.notify({ state, by, to: by === "a" ? "b" : "a", names, what, done });
  // Partner A starts and draws first: the invite waits for partner A's head.
  let state = rules.setup({ first: "a", starter: "a" });
  assert.match(rules.notify({ state, by: "b", to: "a", names, what: "start" }).body, /you draw the head first/);
  state = play(state, "a", { type: "draw", part: 0, strokes: head() }).state;
  assert.deepEqual(said(state, "a"), { title: "Partner A wants to draw a folded monster ♡", body: "Partner A drew a head ✂︎ your turn: draw the body, join the lines at the fold" });
  state = play(state, "b", { type: "draw", part: 1, strokes: body() }).state;
  assert.deepEqual(said(state, "b"), { title: "Partner B folded the paper ✂︎", body: "your turn: draw the legs, join the lines at the fold ♡" });
  state = play(state, "a", { type: "draw", part: 2, strokes: legs() }).state;
  assert.equal(said(state, "a").title, "your monster is finished ✨");
  state = play(state, "a", { type: "name", name: "puff" }).state;
  assert.equal(said(state, "a"), undefined, "the first name doesn't buzz them again");
  const { state: over, done } = play(state, "b", { type: "name", name: "gloop" });
  assert.match(said(over, "b", "done", done).body, /Partner B calls it “gloop”/);
  for (const text of [said(over, "b", "done", done)]) assert.ok(!JSON.stringify(text).includes("[["));
  // Partner B starts but it's partner A's turn to go first: "start" invites partner A; partner A's head is an ordinary turn.
  let next = rules.setup({ first: "a", starter: "b" });
  assert.match(rules.notify({ state: next, by: "b", to: "a", names, what: "start" }).body, /you draw the head first/);
  next = play(next, "a", { type: "draw", part: 0, strokes: head() }).state;
  assert.equal(said(next, "a").title, "Partner A folded the paper ✂︎");
});

test("The biggest allowed monster stays under the state's size", () => {
  // As much ink as a part may hold: strokes added until the next would be too much.
  const big = [];
  for (let i = 0; ; i += 1) {
    const next = stroke(
      Array.from({ length: 16 }, (_, j) => [(i * 37 + j * 23) % 1000, (i * 11 + j * 41) % PANEL]),
      i % 6,
    );
    if (JSON.stringify([...big, next]).length > LIMITS.chars) break;
    big.push(next);
  }
  assert.ok(JSON.stringify(big).length > LIMITS.chars - 200);
  // And the worst case for the strips: every line of a full part inside the strip.
  const low = [];
  for (let i = 0; ; i += 1) {
    const next = stroke(Array.from({ length: 16 }, (_, j) => [(i * 37 + j * 23) % 1000, PANEL - STRIP + ((i * 11 + j * 41) % STRIP)]), i % 6);
    if (JSON.stringify([...low, next]).length > LIMITS.chars) break;
    low.push(next);
  }
  for (const part of [big, low]) {
    let state = rules.setup({ first: "a" });
    state = play(state, "a", { type: "draw", part: 0, strokes: part }).state;
    state = play(state, "b", { type: "draw", part: 1, strokes: part }).state;
    const drawing = JSON.stringify(state).length;
    assert.ok(drawing < 100_000, `two parts and their strips: ${drawing} characters`);
    state = play(state, "a", { type: "draw", part: 2, strokes: part }).state;
    const size = JSON.stringify(state).length;
    assert.ok(size < 100_000, `unfolded: ${size} characters`);
  }
});

// ---------- through the API ----------

test("Through the API: a monster drawn, folded, named at the same moment, and in the book", async () => {
  const api = await openApi();
  const GAME = "folded-monsters";
  let match = (await api.json(await api.request(`me/duo/games/${GAME}/start`, { method: "POST", auth: api.him, body: {} }), 201)).match;
  assert.deepEqual(match.view.order, ["b", "a", "b"]);
  const move = (auth, m, status = 200) => api.request(`me/duo/matches/${match.id}/move`, { method: "POST", auth, body: { version: match.version, move: m } }).then((r) => api.json(r, status));
  const early = await move(api.her, { type: "draw", part: 0, strokes: head() }, 400);
  assert.match(early.message, /drawing the head/);
  match = await move(api.him, { type: "draw", part: 0, strokes: head() });
  // Partner A's: only the strip, through the real route too.
  const hers = (await api.json(await api.request(`me/duo/games/${GAME}`, { auth: api.her }))).match;
  assert.equal(hers.view.parts, null);
  assert.equal(hers.yourTurn, true);
  assert.ok(!JSON.stringify(hers).includes(JSON.stringify(EYES[0])));
  match = hers;
  match = await move(api.her, { type: "draw", part: 1, strokes: body() });
  // A stale double-send of the body is refused (the paper has moved on), not drawn twice.
  const again = await move(api.her, { type: "draw", part: 1, strokes: body() }, 400);
  assert.match(again.message, /already drawn/);
  match = await move(api.him, { type: "draw", part: 2, strokes: legs() });
  assert.equal(match.status, "active");
  assert.equal(match.turn, "both");
  assert.equal(match.view.parts.length, 3);
  // Both name it in the same instant: one finished match, both names kept.
  const [a, b] = await Promise.all([move(api.her, { type: "name", name: "lady mochi" }), move(api.him, { type: "name", name: "sir wobbles" })]);
  assert.ok(a.status === "done" || b.status === "done");
  const final = (await api.json(await api.request(`me/duo/games/${GAME}`, { auth: api.her }))).match;
  assert.equal(final.status, "done");
  assert.deepEqual(final.view.names, { a: "lady mochi", b: "sir wobbles" });
  assert.equal(final.result.won, true);
  const book = await api.json(await api.request(`me/duo/games/${GAME}/history`, { auth: api.him }));
  assert.equal(book.matches.length, 1);
  assert.equal(book.matches[0].view.parts.length, 3);
  assert.deepEqual(book.matches[0].view.names, { a: "lady mochi", b: "sir wobbles" });
  // The next monster starts with the other one drawing the head.
  const next = (await api.json(await api.request(`me/duo/games/${GAME}/start`, { method: "POST", auth: api.him, body: {} }), 201)).match;
  assert.deepEqual(next.view.order, ["a", "b", "a"]);
});

/** The real app on an in-memory database, signed in as both of them (copied from test-duo.mjs). */
async function openApi() {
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
  function request(route, { method = "GET", auth, body } = {}) {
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
  }
  const json = async (response, status = 200) => {
    const data = await response.json();
    assert.equal(response.status, status, JSON.stringify(data).slice(0, 400));
    return data;
  };
  const unlock = (seat) => bearer(seat);
  return { request, json, her: await unlock("a"), him: await unlock("b") };
}
