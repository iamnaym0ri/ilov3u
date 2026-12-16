// Games kept on the phone (request 481 A): every move is written down first and sent afterwards,
// once, whatever happens in between. The phone's side (outbox.js, preview.js) plays here against the
// real referee (server/lib/duo.js) and the real rules: closed mid-game, offline and back, the same
// move twice, both at once. What the phone shows before the answer is what the server then says, and
// what only the server knows is never worked out or kept.
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { randomBytes, randomUUID } from "node:crypto";
import * as schema from "../server/db/schema.js";
import { seatPeople, testDb } from "./test-support/db.mjs";

for (const name of ["BLOB_READ_WRITE_TOKEN", "ABLY_API_KEY", "APNS_KEY", "KLIPY_APP_KEY"]) process.env[name] = "";
process.env.NODE_ENV = "production";
process.env.ILOV3U_ENV = "production";
for (const [name, value] of Object.entries(productionBootVars())) if (!process.env[name]) process.env[name] = value;
process.env.SUB_HASH_SECRET ||= randomBytes(32).toString("base64url");
process.env.DATABASE_URL = "postgresql://test:test@db.example.invalid/ilov3u";
process.env.SITE_URL = "https://ilov3u.love";
process.env.SESSION_SECRET ||= randomBytes(32).toString("base64url");

const { db } = await testDb();
const duo = await import("../server/lib/duo.js");
const games = await import("../server/lib/games.js");
const { createOutbox } = await import("../src/world/play/together/outbox.js");
const { previewMove, withQueued } = await import("../src/world/play/together/preview.js");
const ME = seatPeople();
const other = (seat) => (seat === "a" ? "b" : "a");
const quiet = { send: async () => null, after: async () => {} };

/** A phone: its storage outlives it (`store`); `net.up` is the connection, `net.lose` loses answers. */
function phone(seat, store = new Map(), net = { up: true, lose: 0, calls: 0 }) {
  const boards = new Map();
  const box = createOutbox({
    store: { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: (key) => store.delete(key) },
    wait: async () => {},
    later: () => 0,
    stopLater: () => {},
  });
  const take = (match) => boards.set(match.game, match);
  box.use({
    async send(entry) {
      if (!net.up) throw new TypeError("Load failed");
      net.calls += 1;
      let answer;
      try {
        answer = entry.kind === "finish" ? await games.finishGame(db, ME[seat], entry.game, entry.result, { key: entry.key }) : await duo.moveDuo(db, ME[seat], entry.match, { version: entry.version, move: entry.move, key: entry.key }, quiet);
      } catch (error) {
        throw Object.assign(new Error(error.message), { status: error.status ?? 500, body: { match: error.match } });
      }
      if (net.lose > 0) {
        net.lose -= 1;
        throw new TypeError("The network connection was lost.");
      }
      return answer;
    },
    sent: (entry, answer) => entry.kind === "move" && take(answer),
    refused: (entry, failure) => failure?.body?.match && take(failure.body.match),
  });
  return {
    box,
    net,
    store,
    take,
    async read(game) {
      take((await duo.duoGame(db, ME[seat], game)).match);
      return boards.get(game);
    },
    shown: (game) => withQueued(boards.get(game), box.list(), seat),
    move(game, move) {
      const now = this.shown(game).match;
      return box.add({ kind: "move", game, match: now.id, version: boards.get(game).version, move, both: now.turn === "both" });
    },
  };
}
const start = async (game, seat, options) => (await duo.startDuo(db, ME[seat], game, { options }, quiet)).match;
const finishUp = (id, seat = "a") => duo.endDuo(db, ME[seat], id, quiet);

async function sealedItem(seat) {
  const id = randomUUID();
  await db.insert(schema.sealedItems).values({ id, version: 1, authorUserId: ME[seat].userId, authorDeviceId: randomUUID(), ciphertext: "AAAA", commitment: "AAAA", paddedSize: 64 });
  return id;
}

test("a move shows at once, survives the app being closed, and goes out when there's a connection", async () => {
  const match = await start("four-in-a-row", "a");
  const a = phone("a");
  await a.read("four-in-a-row");
  a.net.up = false;
  a.move("four-in-a-row", { col: 3 });
  await a.box.flush();
  assert.equal(a.shown("four-in-a-row").match.view.board[38], "a", "the piece is on the board");
  assert.equal(a.shown("four-in-a-row").match.yourTurn, false);
  assert.equal(a.box.waiting(), true, "and it's waiting for a connection");

  // The app is closed there and opened again, still in flight mode.
  const again = phone("a", a.store, { up: false, lose: 0, calls: 0 });
  again.take(match);
  await again.box.flush();
  assert.equal(again.shown("four-in-a-row").match.view.board[38], "a", "exactly where it was");
  again.net.up = true;
  await again.box.flush();
  assert.equal(again.box.list().length, 0);
  assert.equal(again.box.waiting(), false);
  const b = phone("b");
  const seen = await b.read("four-in-a-row");
  assert.equal(seen.version, 1);
  assert.equal(seen.view.board[38], "a");
  assert.equal(seen.yourTurn, true);
  await finishUp(match.id);
});

test("the same move sent twice is played once: a lost answer, a second try, two tries at once", async () => {
  const match = await start("four-in-a-row", "a");
  const a = phone("a", new Map(), { up: true, lose: 1, calls: 0 });
  a.take(match);
  const mover = match.turn;
  const p = mover === "a" ? a : phone("b", new Map(), { up: true, lose: 1, calls: 0 });
  await p.read("four-in-a-row");
  p.move("four-in-a-row", { col: 0 });
  await p.box.flush();
  assert.equal(p.box.list().length, 1, "unanswered: still kept");
  await p.box.flush();
  assert.equal(p.net.calls, 2);
  assert.equal(p.box.list().length, 0);
  const now = (await duo.duoGame(db, ME.a, "four-in-a-row")).match;
  assert.equal(now.version, 1, "one move");
  assert.equal(now.view.board.filter(Boolean).length, 1);
  // Two tries at the very same moment, and one long after the other has answered with a move of theirs.
  const key = randomUUID();
  const next = { version: 1, move: { col: 1 }, key };
  const both = await Promise.all([duo.moveDuo(db, ME[other(mover)], match.id, next, quiet), duo.moveDuo(db, ME[other(mover)], match.id, next, quiet)]);
  assert.deepEqual(both.map((each) => each.version), [2, 2]);
  await duo.moveDuo(db, ME[mover], match.id, { version: 2, move: { col: 1 }, key: randomUUID() }, quiet);
  const late = await duo.moveDuo(db, ME[other(mover)], match.id, next, quiet);
  assert.equal(late.version, 3);
  assert.equal(late.view.board.filter(Boolean).length, 3);
  // Without a key (an older app), as before: an old board is turned away.
  await assert.rejects(duo.moveDuo(db, ME[other(mover)], match.id, { version: 1, move: { col: 1 } }, quiet), { status: 409 });
  await finishUp(match.id);
});

test("both at once: two ready ponds, and two words for the same round", async () => {
  const match = await start("paper-boats", "a", { pond: "small" });
  const [a, b] = [phone("a"), phone("b")];
  await a.read("paper-boats");
  await b.read("paper-boats");
  for (const p of [a, b]) p.move("paper-boats", { type: "ready", boats: p.shown("paper-boats").match.view.mine.boats });
  assert.equal(a.shown("paper-boats").match.view.ready.a, true, "ready at once");
  await Promise.all([a.box.flush(), b.box.flush()]);
  const now = (await duo.duoGame(db, ME.a, "paper-boats")).match;
  assert.deepEqual(now.view.ready, { a: true, b: true });
  assert.equal(now.view.phase, "shoot");
  assert.equal(now.version, 2);
  await finishUp(match.id);
});

test("a move turned away goes, with whatever was made on it, and the server's board shows", async () => {
  const match = await start("four-in-a-row", "a");
  const p = phone(match.turn);
  await p.read("four-in-a-row");
  p.net.up = false;
  const { done } = p.move("four-in-a-row", { col: 2 });
  await p.box.flush();
  await finishUp(match.id, other(match.turn)); // Nobody had moved: the match just goes.
  p.net.up = true;
  await p.box.flush();
  const outcome = await done;
  assert.equal(outcome.state, "no");
  assert.equal(outcome.failure.status, 409);
  assert.deepEqual(p.box.list(), []);
});

test("a move that names a sealed part waits for the part, and one that never works lets the rest go", async () => {
  let item = false;
  const calls = [];
  const box = createOutbox({ store: { getItem: () => null, setItem() {}, removeItem() {} }, wait: async () => void (calls.length === 3 && (item = true)), later: () => 0, stopLater: () => {} });
  box.use({
    async send(entry) {
      calls.push(entry.game);
      if (entry.game === "broken") throw Object.assign(new Error("no"), { status: 500 });
      if (!item) throw Object.assign(new Error("that part of your move isn’t here yet"), { status: 409, body: {} });
      return { version: 2 };
    },
  });
  const { done } = box.add({ kind: "move", game: "somewhere-between", match: "m", version: 1, move: { type: "clue" } });
  assert.equal((await done).state, "ok");
  assert.equal(calls.length, 4);
  const stuck = box.add({ kind: "move", game: "broken", match: "x", version: 1, move: {} });
  const behind = box.add({ kind: "finish", game: "fine", result: {} });
  for (let i = 0; i < 8; i += 1) await box.flush();
  assert.equal((await stuck.done).state, "no");
  assert.equal((await behind.done).state, "ok");
});

test("a solo round finished offline counts once, when it gets through", async () => {
  const p = phone("a", new Map(), { up: false, lose: 1, calls: 0 });
  p.box.add({ kind: "finish", game: "charm-merge", result: { score: 1200, crowned: false } });
  await p.box.flush();
  const closed = phone("a", p.store, p.net);
  closed.net.up = true;
  await closed.box.flush(); // Counted, but the answer was lost.
  await closed.box.flush();
  assert.equal(closed.box.list().length, 0);
  const { data } = await games.readProgress(db, ME.a.userId, "charm-merge");
  assert.equal(data.finished, 1);
});

test("what shows before the answer is what the server then says", async () => {
  const item = async (seat) => sealedItem(seat);
  const plays = [
    ["paper-boats", { pond: "small" }, async (view) => ({ type: "ready", boats: view.mine.boats })],
    ["somewhere-between", undefined, async (view, seat) => ({ type: "clue", item: await item(seat) })],
    ["whisper-grid", undefined, async (view, seat) => ({ type: "clue", item: await item(seat) })],
    ["doodle-post", undefined, async () => ({ type: "pick", choice: 1 }), async (view, seat) => ({ type: "draw", item: await item(seat), ms: 1200 })],
    ["folded-monsters", undefined, async (view, seat) => ({ type: "draw", part: 0, item: await item(seat), strip: await item(seat) })],
  ];
  for (const [game, options, ...moves] of plays) {
    const match = await start(game, "a", options);
    const seat = match.turn === "both" ? "a" : match.turn;
    let now = (await duo.duoGame(db, ME[seat], game)).match;
    for (const make of moves) {
      const at = Date.now();
      const move = await make(now.view, seat);
      const shown = previewMove(now, { version: now.version, move, at }, seat);
      assert.ok(shown, `${game}: ${move.type} shows at once`);
      const said = await duo.moveDuo(db, ME[seat], match.id, { version: now.version, move }, { ...quiet, now: new Date(at) });
      // The letters to guess with are dealt by the server: the one thing the phone waits for.
      if (game === "doodle-post" && move.type === "pick") assert.ok(said.view.bank), delete said.view.bank, delete shown.view.bank;
      assert.deepEqual(JSON.parse(JSON.stringify({ view: shown.view, turn: shown.turn, yourTurn: shown.yourTurn })), JSON.parse(JSON.stringify({ view: said.view, turn: said.turn, yourTurn: said.yourTurn })), `${game}: ${move.type}`);
      now = (await duo.duoGame(db, ME[seat], game)).match;
    }
    await finishUp(match.id, seat);
  }
});

test("what's hidden stays hidden: no guess at their pond, their cards or their spot, and no board with secrets", async () => {
  const at = Date.now();
  const board = (game, view, version = 4) => ({ id: "m", game, status: "active", version, view });
  assert.equal(previewMove(board("paper-boats", { phase: "shoot", turn: "a", shots: { a: [], b: [] } }), { version: 4, move: { type: "shoot", at: 3 }, at }, "a"), null);
  assert.equal(previewMove(board("somewhere-between", { phase: "guess", giver: "b" }), { version: 4, move: { type: "guess", value: 40 }, at }, "a"), null);
  assert.equal(previewMove(board("whisper-grid", { phase: "plant", giver: "b", turns: [] }), { version: 4, move: { type: "plant", at: [1, 2] }, at }, "a"), null);
  assert.equal(previewMove(board("quizzes", { phase: "sent" }), { version: 4, move: { type: "answer" }, at }, "a"), null);
  // The pebble waits on the water, across a restart too.
  const pond = board("paper-boats", { phase: "shoot", turn: "a", shots: { a: [], b: [] } });
  const { waiting } = withQueued(pond, [{ kind: "move", match: "m", version: 4, move: { type: "shoot", at: 3 }, at }], "a");
  assert.equal(waiting.move.at, 3);
  // Their word, once both have picked, comes only with the answer.
  const mid = previewMove(board("meet-in-the-middle", { round: 1, chain: [], picked: { a: false, b: true }, mine: null }), { version: 2, move: { type: "pick", round: 1, item: "i", tag: "t" }, at }, "a");
  assert.deepEqual(mid.view.picked, { a: true, b: true });
  assert.deepEqual(mid.view.chain, []);
  // The boards a phone keeps are the server's own views.
  const match = await start("paper-boats", "a", { pond: "small" });
  const kept = JSON.stringify((await duo.duoGame(db, ME.a, "paper-boats")).match);
  assert.doesNotMatch(kept, /"private"|"secret"|sent:|notified/);
  await finishUp(match.id);
});

test("signing out drops the games, and keeps what was made for keeps", async () => {
  const kept = new Map();
  globalThis.localStorage = new Proxy(
    { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value)), removeItem: (key) => kept.delete(key) },
    { ownKeys: () => [...kept.keys()], getOwnPropertyDescriptor: (_, key) => ({ value: kept.get(key), enumerable: true, configurable: true }) },
  );
  const { forgetGames } = await import("../src/lib/keptGames.js");
  const mine = ["ilov3u-games-out", "ilov3u-games-board:hush", "ilov3u-duo:paper-boats:kept:boats", "ilov3u-duo-draft:x", "ilov3u.pastime.charm-merge", "ilov3u:brain:odd-jar", "ilov3u:dex:mochi-tower:round", "ilov3u:luck-round:cups"];
  for (const key of mine) kept.set(`ilov3u@me/${key}`, "1");
  for (const key of ["ilov3u.artsy.v1.bouquet", "ilov3u.pastime.seen-help", "ilov3u:dex:sound"]) kept.set(`ilov3u@me/${key}`, "1");
  kept.set("ilov3u@them/ilov3u-games-out", "1");
  forgetGames("me");
  assert.deepEqual([...kept.keys()].sort(), ["ilov3u@me/ilov3u.artsy.v1.bouquet", "ilov3u@me/ilov3u.pastime.seen-help", "ilov3u@me/ilov3u:dex:sound", "ilov3u@them/ilov3u-games-out"]);
  delete globalThis.localStorage;
});

test("the hook's moves go to the outbox itself: nothing in it takes the name", () => {
  // A ref named `outbox` inside the hook once hid the module: every move threw, and no test opened the screen.
  const source = readFileSync(new URL("../src/world/play/together/useDuo.js", import.meta.url), "utf8");
  assert.match(source, /outbox\.add\(/);
  assert.doesNotMatch(source, /(const|let|var)\s+(\{[^}]*\boutbox\b[^}]*\}|outbox)\s*=/);
});
