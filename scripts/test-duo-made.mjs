// Phase 7b, made for each other (shared/duo/gift.js and the seven games): one makes, the other opens
// or plays, both see how it went. What was made is a sealed `play` item the match points to; the
// server keeps only what it needs to referee and to give the reward. Covers each game's rules, then
// the server: make → send → receive → open or play → finished, "something new ♡" as the only push,
// rewards only from finished matches, and none of the made things' words in the server's tables.
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { and, eq } from "drizzle-orm";
import * as schema from "../server/db/schema.js";
import { DUO_RULES, duoRules } from "../shared/duo/index.js";
import { DuoMoveError } from "../shared/duo/kit.js";
import { MADE_GAMES } from "../shared/duo/gift.js";
import { PLAY_PARTS } from "../shared/duo/sealed.js";
import { PLAY_PARTS as PHONE_PARTS } from "../src/lib/gameSeal.js";
import colourClub, { PAINTS, PERFECT, TRIES, closeness, mixDrops } from "../shared/duo/colour-club.js";
import teacup, { charmAfter } from "../shared/duo/teacup-shuffle.js";
import usInPieces from "../shared/duo/us-in-pieces.js";
import quizzes, { answerMessage } from "../shared/duo/quizzes.js";
import { gapOf, slide } from "../shared/games/slidePuzzle.js";
import { GAME_LIMITS, countGame } from "../shared/limits.js";
import { gameEntry } from "../shared/games/catalogue.js";
import { SEEDED_USERS, seatPeople, testDb } from "./test-support/db.mjs";
import { matchKey, sealedPart, tagOf } from "./test-support/sealed-parts.mjs";

const id = () => randomUUID();
let seed = 7;
const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const refused = (fn, pattern) => assert.throws(fn, (error) => error instanceof DuoMoveError && (!pattern || pattern.test(error.message)));
const view = (rules, state, seat, done = false) => (rules.view ?? ((s) => s))(state, seat, { done });

/** Solves a slide puzzle by brute force breadth-first search over the gap (3×3 boards only). */
function solveSlides(tiles, n) {
  const key = (t) => t.join(",");
  const start = { n, tiles, moves: 0 };
  const seen = new Map([[key(tiles), null]]);
  const queue = [start];
  while (queue.length) {
    const puzzle = queue.shift();
    if (puzzle.tiles.every((tile, i) => tile === i)) {
      const path = [];
      let at = key(puzzle.tiles);
      while (seen.get(at)) {
        const [from, tap] = seen.get(at);
        path.unshift(tap);
        at = from;
      }
      return path;
    }
    const gap = gapOf(puzzle);
    for (const tap of [gap - n, gap + n, gap % n ? gap - 1 : -1, gap % n < n - 1 ? gap + 1 : -1]) {
      if (tap < 0 || tap >= n * n) continue;
      const next = slide(puzzle, tap);
      if (next === puzzle || seen.has(key(next.tiles))) continue;
      seen.set(key(next.tiles), [key(puzzle.tiles), tap]);
      queue.push(next);
    }
  }
  return null;
}

test("The seven made games: registered, made: true, the starter makes and the other receives, each with its reward", () => {
  assert.deepEqual(Object.values(DUO_RULES).filter((rules) => rules.made).map((rules) => rules.id).sort(), [...MADE_GAMES].sort());
  for (const game of MADE_GAMES) {
    const rules = duoRules(game);
    assert.equal(rules.kind, "fun", game);
    const entry = gameEntry(game);
    assert.equal(entry?.kind, "duo", game);
    assert.deepEqual(entry.rewards.map((r) => r.when), [{ finished: 1 }], `${game}: a reward only from a finished match`);
  }
  // The core's parts and both mirrors agree, and every made thing has its part.
  const core = readFileSync(new URL("../core/crates/ilov3u-core/src/items.rs", import.meta.url), "utf8");
  const listed = /pub const PLAY_PARTS: \[&str; (\d+)\] = \[([^\]]+)\]/.exec(core);
  const parts = [...listed[2].matchAll(/"([a-z]+)"/g)].map((m) => m[1]);
  assert.equal(parts.length, Number(listed[1]));
  assert.deepEqual([...PLAY_PARTS], parts);
  assert.deepEqual([...PHONE_PARTS], parts);
  for (const part of ["bouquet", "outfit", "colour", "photo", "fortune", "quiz", "answers"]) assert(parts.includes(part), part);
  // The extras are counted, never gated.
  assert.equal(countGame("us-in-pieces", { options: { n: 5 } }).over.mode, true);
  assert.equal(countGame("us-in-pieces", { options: { n: 3 } }).over.mode, false);
  assert.equal(countGame("teacup-shuffle", { options: { pace: "quick" } }).over.mode, true);
  assert.deepEqual(countGame("teacup-shuffle", { options: { pace: "quick" } }).blocked, []);
  assert.ok(GAME_LIMITS.modes["us-in-pieces"] && GAME_LIMITS.modes["teacup-shuffle"]);
});

test("Opening games (bouquet, look, fortune): a sealed item to start; only the receiver opens it; then it's finished", () => {
  for (const game of ["bouquet-gift", "doll-gift", "fortune-send"]) {
    const rules = duoRules(game);
    refused(() => rules.setup({ starter: "a", options: {} }), /sealed/);
    refused(() => rules.setup({ starter: "a", options: { item: "a bouquet of roses" } }), /sealed/);
    const item = id();
    const state = rules.setup({ starter: "a", options: { item } });
    assert.deepEqual(rules.sealedOptions({ item }), [item]);
    assert.equal(rules.turn(state), "b");
    assert.equal(view(rules, state, "a").making, true);
    assert.equal(view(rules, state, "b").item, item, "the match points to the item");
    refused(() => rules.move(state, { seat: "a", move: { type: "open" } }), /theirs/);
    refused(() => rules.move(state, { seat: "b", move: { type: "peek" } }));
    const opened = rules.move(state, { seat: "b", move: { type: "open" }, now: 5 });
    assert.deepEqual(opened.done, { opened: true, won: true });
    assert.equal(rules.turn(opened.state), null);
    refused(() => rules.move(opened.state, { seat: "b", move: { type: "open" } }), /finished/);
  }
});

test("Colour club: the server keeps the drops to score; three tries at most; the drops show only at the end", () => {
  assert.equal(PAINTS.length, 6);
  assert.equal(closeness("#336699", "#336699"), 100);
  assert(closeness("#ffffff", "#000000") === 0);
  assert.equal(mixDrops([0, 0, 0, 0, 2, 0]), PAINTS[4].hex);
  refused(() => colourClub.setup({ starter: "a", options: { item: id(), drops: [0, 0, 0, 0, 0, 0] } }), /drops/);
  refused(() => colourClub.setup({ starter: "a", options: { item: id(), drops: [7, 0, 0, 0, 0, 0] } }), /drops/);
  const drops = [2, 0, 1, 0, 3, 0];
  const state = colourClub.setup({ starter: "b", options: { item: id(), drops } });
  assert.equal(state.target, mixDrops(drops));
  assert.equal(colourClub.turn(state), "a");
  assert.equal(JSON.stringify(view(colourClub, state, "a")).includes("drops"), false, "the drops stay on the server while it's played");
  let now = state;
  const tries = [[0, 0, 0, 0, 0, 6], [0, 3, 0, 3, 0, 0], [1, 0, 1, 0, 3, 1]];
  for (const [i, guess] of tries.entries()) {
    const out = colourClub.move(now, { seat: "a", move: { type: "mix", drops: guess } });
    now = out.state;
    assert.equal(now.tries[i].score, closeness(mixDrops(guess), state.target));
    if (i < TRIES - 1) assert.equal(out.done, undefined);
    else assert.deepEqual(out.done, { score: Math.max(...now.tries.map((t) => t.score)), won: Math.max(...now.tries.map((t) => t.score)) >= 80, tries: 3 });
  }
  assert.deepEqual(view(colourClub, now, "a", true).revealed, { drops });
  // The same colour at once: finished on the first try.
  const exact = colourClub.move(state, { seat: "a", move: { type: "mix", drops: [4, 0, 2, 0, 6, 0] } });
  assert(exact.done && exact.done.score >= PERFECT && exact.done.tries === 1);
});

test("Us in pieces: the server deals the tiles' order only and replays the receiver's slides; a puzzle not put back is refused", () => {
  refused(() => usInPieces.setup({ starter: "a", options: { item: id(), n: 7 }, rng }), /pieces/);
  const state = usInPieces.setup({ starter: "a", options: { item: id(), n: 3 }, rng });
  assert.equal(state.tiles.length, 9);
  assert.equal(JSON.stringify(state).includes("media"), false, "no photo in the match: it's in the sealed item");
  const path = solveSlides(state.tiles, 3);
  assert(path && path.length > 0);
  refused(() => usInPieces.move(state, { seat: "b", move: { type: "solve", slides: path.slice(0, -1) } }), /not quite/);
  refused(() => usInPieces.move(state, { seat: "b", move: { type: "solve", slides: [0, 0, 0] } }));
  refused(() => usInPieces.move(state, { seat: "a", move: { type: "solve", slides: path } }), /theirs/);
  const done = usInPieces.move(state, { seat: "b", move: { type: "solve", slides: path } });
  assert.deepEqual(done.done, { won: true, moves: path.length, size: 3 });
});

test("Teacup shuffle: the shuffle stays on the server until the receiver watches; the pick is checked there", () => {
  refused(() => teacup.setup({ starter: "a", options: { cup: 1, swaps: [[0, 1]] } }), /3 to 12/);
  refused(() => teacup.setup({ starter: "a", options: { cup: 1, swaps: [[0, 0], [1, 2], [0, 2]] } }), /different/);
  const swaps = [[0, 1], [1, 2], [0, 2], [0, 1]];
  const state = teacup.setup({ starter: "a", options: { cup: 1, swaps, pace: "brisk" } });
  assert.equal(view(teacup, state, "b").shuffle, undefined, "not before watching");
  assert.deepEqual(view(teacup, state, "a").shuffle, { cup: 1, swaps }, "the maker sees their own");
  refused(() => teacup.move(state, { seat: "b", move: { type: "pick", cup: 0 } }), /watch/);
  const watched = teacup.move(state, { seat: "b", move: { type: "watch" } }).state;
  assert.deepEqual(view(teacup, watched, "b").shuffle, { cup: 1, swaps });
  refused(() => teacup.move(watched, { seat: "b", move: { type: "watch" } }), /once/);
  const right = charmAfter(1, swaps);
  assert.deepEqual(teacup.move(watched, { seat: "b", move: { type: "pick", cup: right } }).done, { won: true, found: true });
  assert.deepEqual(teacup.move(watched, { seat: "b", move: { type: "pick", cup: (right + 1) % 3 } }).done, { won: false, found: false });
});

test("Quizzes: questions and both sets of answers sealed; the server compares tags and keeps only which matched", () => {
  const key = matchKey();
  const mine = [2, 0, 1];
  const options = { item: id(), answers: id(), choices: [4, 2, 3], tags: mine.map((c, i) => tagOf(key, answerMessage(i, c))) };
  refused(() => quizzes.setup({ starter: "a", options: { ...options, choices: [] } }), /questions/);
  refused(() => quizzes.setup({ starter: "a", options: { ...options, tags: ["0"] } }), /sealed/);
  refused(() => quizzes.setup({ starter: "a", options: { ...options, answers: "b, a, c" } }), /sealed/);
  const state = quizzes.setup({ starter: "a", options });
  assert.deepEqual(quizzes.sealedOptions(options).sort(), [options.item, options.answers].sort());
  const theirs = view(quizzes, state, "b");
  assert.equal(JSON.stringify(theirs).includes(options.answers), false, "the maker's answers wait for the end");
  assert.equal(JSON.stringify(theirs).includes(options.tags[0]), false, "and so do their tags");
  const picks = [2, 1, 1];
  const answers = id();
  const move = { type: "answer", answers, tags: picks.map((c, i) => tagOf(key, answerMessage(i, c))) };
  assert.deepEqual(quizzes.sealed(move), [answers]);
  const out = quizzes.move(state, { seat: "b", move });
  assert.deepEqual(out.done, { score: 2, total: 3, won: true });
  assert.deepEqual(out.state.matches, [true, false, true]);
  assert.equal(JSON.stringify(out.state).includes(options.tags[0]), false, "no tag is kept once compared");
  assert.deepEqual(view(quizzes, out.state, "b", true).revealed, { answers: options.answers });
  assert.equal(out.state.answered, answers);
});

// ---------- the server ----------

for (const name of ["DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "APNS_KEY", "ABLY_API_KEY"]) process.env[name] = "";
process.env.NODE_ENV = "production";
process.env.ILOV3U_ENV = "production";
for (const [name, value] of Object.entries(productionBootVars())) if (!process.env[name]) process.env[name] = value;
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
process.env.SUB_HASH_SECRET = randomBytes(32).toString("base64url");
// Production needs a database address to start (server/env.js); never connected: testDb() hands the server its own.
process.env.DATABASE_URL = "postgresql://test:test@db.example.invalid/ilov3u";
process.env.VERCEL_ENV = "production";
process.env.SITE_URL = "https://ilov3u.love";
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

test("Screens (7b): each piece of us, in pieces shows its own part of the whole photo; quiz results call you “you”", () => {
  const games = new URL("../src/world/play/together/games/", import.meta.url);
  // One board for this game and the one alone.
  const board = new URL("../src/world/play/games/pastime/slide-us/", import.meta.url);
  const css = readFileSync(new URL("pieces.css", board), "utf8");
  const base = readFileSync(new URL("../src/styles/base.css", import.meta.url), "utf8");
  // base.css caps every img at its box; a piece's photo is the whole board's size, moved into place.
  assert.match(base, /img,[^{]*\{[^}]*max-width:\s*100%/);
  const tile = css.match(/\.pcs-tile__in img \{([^}]*)\}/)[1];
  assert.match(tile, /max-width:\s*none/);
  assert.match(tile, /max-height:\s*none/);
  const screen = readFileSync(new URL("Pieces.jsx", board), "utf8");
  assert.match(screen, /<img src=\{src\}[^>]*width: `\$\{n \* 100\}%`, height: `\$\{n \* 100\}%`/);
  // The server names both seats "your partner"; only the other's name is filled in on the phone.
  const quiz = readFileSync(new URL("quizzes/Game.jsx", games), "utf8");
  const results = quiz.slice(quiz.indexOf("function Results"), quiz.indexOf("export default"));
  assert.match(results, /const me = "you";/);
  assert.doesNotMatch(results, /names\?\.\[duo\.me\]/);
});

test("Server: each made game from make to finished: one push, 'something new ♡'; rewards only when finished; nothing made in its tables", async () => {
  const { db } = await testDb();
  const duo = await import("../server/lib/duo.js");
  const ME = seatPeople();
  const SEAT_OF = { [SEEDED_USERS.a]: "a", [SEEDED_USERS.b]: "b" };
  const sent = [];
  const T0 = Date.parse("2031-05-05T09:00:00Z");
  const at = (ms = 0) => ({ send: async (_db, message, { userId }) => sent.push({ to: SEAT_OF[userId], ...message }), after: (task) => task(), now: new Date(T0 + ms), rng });
  const stickers = async (game) => ((await db.select().from(schema.kv).where(eq(schema.kv.key, "stickers")))[0]?.value ?? []).filter((entry) => entry.game === game);
  const words = ["roses for a rainy day", "the sea at six", "us at the lake", "you will find a lost sock", "what's my comfort food?", "ramen"];
  const key = matchKey();

  // What each maker sends (the made thing as its sealed item; plain words never reach the server).
  const makers = {
    "bouquet-gift": async () => ({ item: await sealedPart(db, ME.a.userId) }),
    "doll-gift": async () => ({ item: await sealedPart(db, ME.a.userId) }),
    "fortune-send": async () => ({ item: await sealedPart(db, ME.a.userId) }),
    "colour-club": async () => ({ item: await sealedPart(db, ME.a.userId), drops: [1, 1, 0, 0, 2, 0] }),
    "us-in-pieces": async () => ({ item: await sealedPart(db, ME.a.userId), n: 3 }),
    "teacup-shuffle": async () => ({ cup: 2, swaps: [[0, 2], [1, 2], [0, 1]], pace: "gentle" }),
    quizzes: async () => ({ item: await sealedPart(db, ME.a.userId), answers: await sealedPart(db, ME.a.userId), choices: [3, 2], tags: [tagOf(key, answerMessage(0, 1)), tagOf(key, answerMessage(1, 0))] }),
  };
  // And how each receiver opens or plays it.
  const players = {
    "bouquet-gift": async () => [{ type: "open" }],
    "doll-gift": async () => [{ type: "open" }],
    "fortune-send": async () => [{ type: "open" }],
    "colour-club": async () => [{ type: "mix", drops: [1, 1, 0, 0, 2, 0] }],
    "us-in-pieces": async (match) => [{ type: "solve", slides: solveSlides(match.view.tiles, 3) }],
    "teacup-shuffle": async () => [{ type: "watch" }, { type: "pick", cup: charmAfter(2, [[0, 2], [1, 2], [0, 1]]) }],
    quizzes: async () => [{ type: "answer", answers: await sealedPart(db, ME.b.userId), tags: [tagOf(key, answerMessage(0, 1)), tagOf(key, answerMessage(1, 1))] }],
  };

  let clock = 0;
  for (const game of MADE_GAMES) {
    sent.length = 0;
    // An address in what's sent is refused, and so is someone else's item.
    if (game === "bouquet-gift") {
      await assert.rejects(duo.startDuo(db, ME.a, game, { options: { item: id() } }, at(clock)), (e) => e.status === 409);
      await assert.rejects(duo.startDuo(db, ME.a, game, { options: { item: await sealedPart(db, ME.b.userId) } }, at(clock)), (e) => e.status === 409);
      await assert.rejects(duo.startDuo(db, ME.a, game, { options: { item: await sealedPart(db, ME.a.userId), note: "https://example.com/x.png" } }, at(clock)), (e) => e.status === 400);
    }
    const started = await duo.startDuo(db, ME.a, game, { options: await makers[game]() }, at((clock += 1000)));
    assert.equal(started.match.status, "active", game);
    assert.equal(started.match.view.making, true, `${game}: the maker's view`);
    // The receiver hears it at once, and only "something new ♡".
    assert.deepEqual(sent.map(({ to, title, body }) => ({ to, title, body })), [{ to: "b", title: "ilov3u", body: "something new ♡" }], game);
    // lists/66 U5: the push opens the match by its id; no field of it names the game.
    assert.equal(sent[0].navigate, `/world/play?match=${started.match.id}`);
    for (const [field, value] of Object.entries(sent[0])) assert.ok(!JSON.stringify(value ?? "").includes(game), `${game}: the push's ${field} doesn't name the game`);
    assert.deepEqual(await duo.duoMatchGame(db, ME.b, started.match.id), { game, status: "active" }, `${game}: the phone finds out which game it is`);
    // Nothing given before it's finished.
    assert.deepEqual(await stickers(game), [], `${game}: nothing before the end`);
    let match = (await duo.duoGame(db, ME.b, game, at(clock))).match;
    for (const move of await players[game](match)) match = await duo.moveDuo(db, ME.b, match.id, { version: match.version, move }, at((clock += 1000)));
    assert.equal(match.status, "done", game);
    // Both of them get the reward, from the finished match only; no push for an ending.
    const given = await stickers(game);
    assert.equal(given.length, 2, `${game}: each of them, once`);
    assert.equal(sent.length, 1, `${game}: still the one push`);
    // Both see how it went.
    const seen = (await duo.duoGame(db, ME.a, game, at(clock))).match;
    assert.equal(seen.status, "done");
    assert.ok(seen.result, game);
  }

  // lists/66 U3: its maker can take an unopened one back (counted for nothing)…
  const gift = await duo.startDuo(db, ME.a, "fortune-send", { options: { item: await sealedPart(db, ME.a.userId) } }, at((clock += 1000)));
  assert.equal(gift.match.expiresAt, null, "a made thing never runs out");
  const back = await duo.endDuo(db, ME.a, gift.match.id, at((clock += 1000)));
  assert.equal(back.status, "done");
  assert.deepEqual([back.result.ended, back.result.withdrawn], ["abandoned", true], "taken back, like a match nobody moved in");
  assert.equal((await stickers("fortune-send")).length, 2, "still the first one's");
  // …but not once it's been opened (teacups: watched, not yet picked).
  const cups = await duo.startDuo(db, ME.a, "teacup-shuffle", { options: await makers["teacup-shuffle"]() }, at((clock += 1000)));
  const watched = await duo.moveDuo(db, ME.b, cups.match.id, { version: cups.match.version, move: { type: "watch" } }, at((clock += 1000)));
  await assert.rejects(duo.endDuo(db, ME.a, cups.match.id, at((clock += 1000))), (e) => e.status === 409, "theirs once it's opened");
  await duo.endDuo(db, ME.b, watched.id, at((clock += 1000)));
  // An unopened one waits: the day-3 nudge once, and no end on day 7, or 30.
  const late = await duo.startDuo(db, ME.a, "fortune-send", { options: { item: await sealedPart(db, ME.a.userId) } }, at((clock += 1000)));
  sent.length = 0;
  await duo.sweepMatches(db, new Date(T0 + clock + 3 * 24 * 3600_000 + 60_000), { send: at().send });
  assert.deepEqual(sent.map((s) => s.body), ["something new ♡"], "the day-3 reminder says only that");
  for (const days of [7, 8, 30]) assert.deepEqual(await duo.sweepMatches(db, new Date(T0 + clock + days * 24 * 3600_000 + 60_000), { send: at().send }), { expired: 0, reminded: 0 }, `day ${days}`);
  const waiting = (await db.select().from(schema.duoMatches).where(eq(schema.duoMatches.id, late.match.id)))[0];
  assert.deepEqual([waiting.status, waiting.expiresAt], ["active", null], "still waiting for them in “for you”");
  // Opened a month later: the reward comes on opening.
  clock += 30 * 24 * 3600_000;
  const opened = await duo.moveDuo(db, ME.b, late.match.id, { version: waiting.version, move: { type: "open" } }, at((clock += 1000)));
  assert.equal(opened.status, "done");
  // The reward path runs on opening: both count it finished (its sticker came with the first one).
  const finished = (await db.select().from(schema.gameProgress).where(eq(schema.gameProgress.game, "fortune-send"))).map((row) => row.data.finished);
  assert.deepEqual(finished, [2, 2], "the first one and this one; never the one taken back");
  // Two-player matches still end on day 7 (M8): test-duo-matches.mjs.

  // The server's tables: ids, numbers and tags only. No word made in any of these games is there.
  const everything = JSON.stringify(await db.select().from(schema.duoMatches)) + JSON.stringify(await db.select().from(schema.gameProgress)) + JSON.stringify(await db.select().from(schema.kv));
  for (const word of words) assert.equal(everything.includes(word), false, word);
  assert.equal(/media:|https?:\/\//.test(JSON.stringify(await db.select().from(schema.duoMatches))), false, "no picture address in a match");
  // Only one live match per game: a second gift while one waits gets that one back.
  const first = await duo.startDuo(db, ME.a, "bouquet-gift", { options: { item: await sealedPart(db, ME.a.userId) } }, at((clock += 1000)));
  const second = await duo.startDuo(db, ME.b, "bouquet-gift", { options: { item: await sealedPart(db, ME.b.userId) } }, at((clock += 1000)));
  assert.equal(second.existing, true);
  assert.equal(second.match.id, first.match.id);
  const live = await db.select().from(schema.duoMatches).where(and(eq(schema.duoMatches.game, "bouquet-gift"), eq(schema.duoMatches.status, "active")));
  assert.equal(live.length, 1);
});

test("lists/66 U3 on the phone: the maker's menu says “take it back” until it's opened, then has no end", async () => {
  const { madeCard } = await import("../src/world/play/together/games/_made/card.js");
  const card = madeCard({ title: "a bouquet for you" });
  const maker = (version) => ({ view: { making: true }, match: { version }, names: { b: "Sam" }, them: "b" });
  assert.equal(card.canEnd(maker(0)), true);
  assert.equal(card.endText(maker(0)).label, "take it back");
  assert.match(card.endText(maker(0)).confirm, /^Sam hasn’t opened it yet/);
  assert.equal(card.canEnd(maker(1)), false, "theirs once opened");
  assert.equal(card.canEnd({ view: { making: false }, match: { version: 0 } }), true, "the receiver's menu as before");
  assert.equal(card.endText({ view: { making: false } }), null);
});
