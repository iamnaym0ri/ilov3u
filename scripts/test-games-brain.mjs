// The brain-power shelf (src/world/play/games/brain): pure game logic, and the secret word's API
// through the real Hono app against an in-memory database. Network off.
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createHmac, randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../server/db/schema.js";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, seatPeople, testDb } from "./test-support/db.mjs";
import { bearer } from "./test-support/session.mjs";
import { matchKey, sealedPart } from "./test-support/sealed-parts.mjs";

for (const name of ["DATABASE_URL", "kData_DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "KLIPY_APP_KEY"])
  process.env[name] = "";
const phrases = { partnerA: randomBytes(12).toString("hex"), partnerB: randomBytes(12).toString("hex") };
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
after(() => client.close());

const BRAIN = "../src/world/play/games/brain";
const words = await import(`${BRAIN}/secret-word/words.js`);
const secretWord = await import("../server/lib/secretWord.js");
const sealedWord = await import("../shared/games/secretWord.js");

function request(route, { method = "GET", auth, body } = {}) {
  const original = new URL(`/api/${route}`, "https://ilov3u.love");
  const rewritten = new URL("/api", original);
  rewritten.search = original.search;
  rewritten.searchParams.set("__route", original.pathname.slice(5));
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
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
};
const unlock = (role) => bearer(role);

// ---------------------------------------------------------------- secret word

test("secret word, ours (7b): a plant per guess (blooms, seeds) and one bee; no colour per letter", () => {
  const { plainPlant } = words;
  assert.deepEqual(plainPlant("lilac", "lilac"), { blooms: 5, seeds: 0, bee: 0 });
  assert.deepEqual(plainPlant("pearl", "lilac"), { blooms: 0, seeds: 2, bee: null });
  // Two l's guessed, the answer has two: one bloom (the third place), one seed.
  assert.deepEqual(plainPlant("allot", "lilac"), { blooms: 1, seeds: 2, bee: 2 });
  // Three e's guessed, the answer has two: the placed one blooms, the first of the rest is a seed.
  assert.deepEqual(plainPlant("eerie", "crepe"), { blooms: 1, seeds: 2, bee: 4 });
  // The bee settles on the leftmost right place it hasn't shown yet, at most one per guess.
  assert.deepEqual(plainPlant("lilts", "lilac"), { blooms: 3, seeds: 0, bee: 0 });
  assert.deepEqual(plainPlant("lilts", "lilac", [0]), { blooms: 3, seeds: 0, bee: 1 });
  assert.deepEqual(plainPlant("lilts", "lilac", [0, 1, 2]), { blooms: 3, seeds: 0, bee: null });
  // Any length from 4 to 7, with length + 4 tries.
  assert.deepEqual(words.LENGTHS, [4, 5, 6, 7]);
  assert.deepEqual(words.LENGTHS.map(words.triesFor), [8, 9, 10, 11]);
  assert.deepEqual(plainPlant("moon", "noon"), { blooms: 3, seeds: 0, bee: 1 });
  assert.deepEqual(plainPlant("cupcake", "pancake"), { blooms: 4, seeds: 1, bee: 3 });
  for (const word of ["moon", "lilac", "sweets", "cupcake"]) assert.ok(words.isWordShape(word), word);
  for (const word of ["cat", "blossoms", "lil4c", "Lilac"]) assert.ok(!words.isWordShape(word), word);
  assert.equal(words.wordStatus([plainPlant("pearl", "lilac")], 5), "playing");
  assert.equal(words.wordStatus([plainPlant("lilac", "lilac")], 5), "won");
  assert.equal(words.wordStatus(Array(9).fill(plainPlant("pearl", "lilac")), 5), "lost");
  assert.equal(words.wordStatus(Array(8).fill(plainPlant("pearl", "lilac")), 5), "playing", "nine tries for five letters");
  assert.deepEqual(words.pinnedLetters(["allot", "lilts"], [plainPlant("allot", "lilac"), plainPlant("lilts", "lilac", [2])]), { 2: "l", 0: "l" });
  // No tin, no keyboard colours, no 5-letter-only list.
  assert.equal(words.WORD_TIN, undefined, "phase 7a: no built-in answers (their words went to the phone in plain)");
  assert.equal(words.letterStates, undefined, "7b: the keyboard shows no colours");
  assert.equal(words.scoreGuess, undefined, "7b: no colour per letter");
  assert.ok(!existsSync(new URL(`${BRAIN}/secret-word/dictionary.js`, import.meta.url)), "the guesses come from the shared word list, 4 to 7 letters");
});

test("secret word, ours (7b): the screen has no colour tiles, no grid of tiles, and no coloured keyboard", () => {
  const screen = readFileSync(new URL(`${BRAIN}/secret-word/Game.jsx`, import.meta.url), "utf8");
  const css = readFileSync(new URL(`${BRAIN}/secret-word/secret-word.css`, import.meta.url), "utf8");
  for (const text of [screen, css]) {
    assert.doesNotMatch(text, /\b(?:green|yellow)\b/i);
    assert.doesNotMatch(text, /data-state=|letterStates|"hit"|"near"|"miss"/);
  }
  assert.doesNotMatch(css, /grid-template-columns:\s*repeat\(5/);
  assert.match(screen, /blooms/);
  assert.match(screen, /bee/);
});

// Tags the way the phones make them: HMAC-SHA-256 under the word's key, unpadded base64url.
const tag = (key, text) => createHmac("sha256", key).update(text).digest("base64url");
const answerTags = (key, word) => {
  const { pos, has } = sealedWord.answerMessages(word);
  return { pos: pos.map((m) => tag(key, m)), has: has.map((m) => tag(key, m)).sort() };
};
const guessTags = (key, guess) => {
  const { pos, has, cls } = sealedWord.guessMessages(guess);
  return { pos: pos.map((m) => tag(key, m)), has: has.map((m) => tag(key, m)), cls };
};

test("secret word, sealed: plants from tags alone are exactly the plain plants, at every length", () => {
  const key = randomBytes(32);
  const pairs = [["lilac", "lilac"], ["pearl", "lilac"], ["allot", "lilac"], ["eerie", "crepe"], ["speed", "abide"], ["llama", "hello"], ["sassy", "asses"], ["geese", "eerie"], ["moon", "noon"], ["cupcake", "pancake"]];
  // And thousands of random pairs over four letters, each length, so repeats of every kind come up.
  let seed = 7;
  const random = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  const word = (n) => Array.from({ length: n }, () => "abcd"[Math.floor(random() * 4)]).join("");
  for (let n = 0; n < 3000; n += 1) {
    const length = 4 + (n % 4);
    pairs.push([word(length), word(length)]);
  }
  for (const [guess, answer] of pairs) {
    const pinned = guess.length > 4 ? [0] : [];
    assert.deepEqual(sealedWord.plant(answerTags(key, answer), guessTags(key, guess), pinned), words.plainPlant(guess, answer, pinned), `${guess} against ${answer}`);
  }
  // Another key's tags never match: a word set under one key can't be tested with another.
  assert.deepEqual(sealedWord.plant(answerTags(key, "lilac"), guessTags(randomBytes(32), "lilac")), { blooms: 0, seeds: 0, bee: null });
  for (const length of [4, 5, 6, 7]) assert.equal(sealedWord.isTagList(answerTags(key, "abcdefg".slice(0, length)).pos, length), true);
  assert.equal(sealedWord.isTagList(answerTags(key, "abc").pos, 3), false);
  assert.equal(sealedWord.isTagList(answerTags(key, "abcdefgh").pos, 8), false);
  assert.equal(sealedWord.isTagList(answerTags(key, "lilac").pos, 6), false, "the length must match");
  assert.equal(sealedWord.isTagList(["lilac"], 1), false);
  assert.equal(sealedWord.isClassList([0, 1, 0, 2, 3], 5), true);
  assert.equal(sealedWord.isClassList([0, 1, 0, 2], 4), true);
  assert.equal(sealedWord.isClassList([1, 0, 0, 0, 0], 5), false, "numbered in order of first showing");
  assert.deepEqual(sealedWord.pinnedBy([{ bee: 2 }, { bee: null }, { bee: 0 }]), [2, 0]);
});

test("secret word: local's calendar and the streak", () => {
  assert.equal(words.localDay(new Date("2026-11-26T23:59:00Z")), "2026-11-26");
  assert.equal(words.localDay(new Date("2026-11-27T00:00:00Z")), "2026-11-27");
  const results = { "2026-11-25": { status: "won" }, "2026-11-26": { status: "won" }, "2026-11-24": { status: "lost" } };
  assert.equal(words.solvedStreak(results, "2026-11-27"), 2, "today not played yet: the streak still counts");
  assert.equal(words.solvedStreak({ ...results, "2026-11-27": { status: "won" } }, "2026-11-27"), 3);
  assert.equal(words.solvedStreak(results, "2026-11-28"), 0);
});

test("secret word API: the partner sets the word sealed, the guesser gets colours, the server never a letter", async () => {
  const her = await unlock("partnerA");
  const partnerB = await unlock("partnerB");
  assert.equal((await request("me/games/secret-word")).status, 401);
  assert.equal((await request("write/games/secret-word")).status, 401);

  // No tin: a day nobody set a word for has no puzzle.
  const first = await json(await request("me/games/secret-word", { auth: her }));
  assert.equal(first.puzzle, null);
  assert.equal(first.play, null);
  await json(await request("me/games/secret-word/guess", { method: "POST", auth: her, body: { day: first.day, ...guessTags(randomBytes(32), "pearl") } }), 404);

  // Partner B sets today's word for her: the key sealed (his own item), the tags; never the word.
  const key = matchKey();
  const keyItem = await sealedPart(db, SEEDED_USERS.b);
  const set = (body, status) => request("write/games/secret-word", { method: "POST", auth: partnerB, body }).then((r) => json(r, status));
  await set({ word: "lilac", day: first.day }, 400);
  await set({ day: first.day, key: keyItem, pos: ["lilac", "x", "x", "x", "x"], has: answerTags(key, "lilac").has }, 400);
  await set({ day: first.day, key: await sealedPart(db, SEEDED_USERS.a), ...answerTags(key, "lilac") }, 409);
  await set({ day: "2020-01-01", key: keyItem, ...answerTags(key, "lilac") }, 400);
  const today = await set({ day: first.day, key: keyItem, ...answerTags(key, "lilac") }, 201);
  await set({ day: first.day, key: keyItem, ...answerTags(key, "peach") }, 409);
  const laterKey = matchKey();
  const later = await set({ day: words.addDays(first.day, 1), key: await sealedPart(db, SEEDED_USERS.b), ...answerTags(laterKey, "honey") }, 201);

  // Her phone gets the key's id, never the answer's tags.
  const mine = await json(await request("me/games/secret-word", { auth: her }));
  assert.deepEqual(mine.puzzle, { id: today.id, key: keyItem, length: 5, by: "partner" });
  assert.equal(mine.maxTries, 9);
  for (const t of [...answerTags(key, "lilac").pos, ...answerTags(key, "lilac").has]) assert.ok(!JSON.stringify(mine).includes(t), "an answer tag reached the guesser");

  // She guesses as tags (with her sealed list of guesses); the server answers with colours.
  const guess = (word, extra = {}, status = 200) => request("me/games/secret-word/guess", { method: "POST", auth: her, body: { day: mine.day, ...guessTags(key, word), ...extra } }).then((r) => json(r, status));
  await guess("pearl", { day: "2026-01-01" }, 400);
  await guess("pearl", { cls: [1, 0, 0, 0, 0] }, 400);
  await guess("pearl", { word: "pearl" }, 400);
  await guess("pearl", { guesses: await sealedPart(db, SEEDED_USERS.b) }, 409);
  const list = await sealedPart(db, SEEDED_USERS.a);
  // A guess of another length is refused (the word's length is known; its letters aren't).
  await json(await request("me/games/secret-word/guess", { method: "POST", auth: her, body: { day: mine.day, ...guessTags(key, "pear") } }), 400);
  const one = await guess("pearl", { guesses: list });
  assert.deepEqual(one.row, words.plainPlant("pearl", "lilac"));
  assert.deepEqual(one.rewards, []);
  const two = await guess("allot");
  assert.deepEqual(two.row, { blooms: 1, seeds: 2, bee: 2 });
  // Her other phone sees the plants, the bee's places and her sealed list.
  const resumed = await json(await request("me/games/secret-word", { auth: her }));
  assert.deepEqual(resumed.play, { rows: [one.row, two.row], tries: 2, solved: false, done: false, pinned: [2], guesses: list });
  const won = await guess("lilac");
  assert.deepEqual(won.row, { blooms: 5, seeds: 0, bee: 0 }, "the bee settles where it hasn't been");
  assert.equal(won.play.solved, true);
  assert.equal(won.streak, 1);
  assert.deepEqual(won.rewards.map((r) => r.sticker ?? r.id).length, 2, "the first word found, and found in three tries");
  await guess("lilac", {}, 409);

  // The setter's own game is his own: nothing set for him.
  const his = await json(await request("me/games/secret-word", { auth: partnerB }));
  assert.equal(his.puzzle, null);
  // Her desk is his queue: she sees none of the words set for her.
  const hers = await json(await request("write/games/secret-word", { auth: her }));
  assert.deepEqual(hers.queue, []);
  assert.ok(hers.recent.every((entry) => !entry.set));
  // He sees how she did (colours), and his set days (ids and keys; his phone remembers the words).
  const box = await json(await request("write/games/secret-word", { auth: partnerB }));
  assert.equal(box.recent[0].theirs.tries, 3);
  assert.equal(box.recent[0].theirs.solved, true);
  assert.deepEqual(box.queue.map((item) => item.id), [today.id, later.id]);
  for (const item of box.queue) assert.deepEqual(Object.keys(item).sort(), ["day", "id", "key"]);

  // Today's can't change once she's started; a later one can move or be replaced, then go.
  await json(await request(`write/games/secret-word/${today.id}`, { method: "PATCH", auth: partnerB, body: { key: keyItem, ...answerTags(key, "plums") } }), 409);
  await json(await request(`write/games/secret-word/${later.id}`, { method: "PATCH", auth: partnerB, body: { day: mine.day } }), 409);
  await json(await request(`write/games/secret-word/${later.id}`, { method: "PATCH", auth: partnerB, body: { key: await sealedPart(db, SEEDED_USERS.a) } }), 409);
  await json(await request(`write/games/secret-word/${later.id}`, { method: "PATCH", auth: partnerB, body: { key: await sealedPart(db, SEEDED_USERS.b), ...answerTags(laterKey, "plums") } }));
  await json(await request(`write/games/secret-word/${later.id}`, { method: "DELETE", auth: partnerB }));
  await json(await request(`write/games/secret-word/${later.id}`, { method: "DELETE", auth: partnerB }), 404);

  // Any length from 4 to 7 (phase 7b): she sets him seven letters for today and four for tomorrow;
  // his guesses are seven letters too (a guess of another length is refused, as one of five was).
  const hisKey = matchKey();
  const hisToday = await json(await request("write/games/secret-word", { method: "POST", auth: her, body: { day: his.day, key: await sealedPart(db, SEEDED_USERS.a), ...answerTags(hisKey, "pancake") } }), 201);
  await json(await request("write/games/secret-word", { method: "POST", auth: her, body: { day: words.addDays(his.day, 1), key: await sealedPart(db, SEEDED_USERS.a), ...answerTags(matchKey(), "moon") } }), 201);
  const seven = await json(await request("me/games/secret-word", { auth: partnerB }));
  assert.deepEqual([seven.puzzle.id, seven.puzzle.length, seven.maxTries], [hisToday.id, 7, 11]);
  const hisGuess = (word, status = 200) => request("me/games/secret-word/guess", { method: "POST", auth: partnerB, body: { day: seven.day, ...guessTags(hisKey, word) } }).then((r) => json(r, status));
  await hisGuess("lilac", 400);
  assert.deepEqual((await hisGuess("cupcake")).row, { blooms: 4, seeds: 1, bee: 3 });
  const found = await hisGuess("pancake");
  assert.deepEqual([found.row.blooms, found.play.solved, found.play.pinned], [7, true, [3, 0]]);

  // The old routes are gone, and no word is anywhere on the server.
  assert.equal((await request("me/games/secret-word/play", { method: "PUT", auth: her, body: { day: mine.day, guesses: ["pearl"] } })).status, 404);
  const stored = JSON.stringify([await db.select().from(schema.gameProgress), await db.select().from(schema.kv), await db.select().from(schema.sealedItems)]);
  for (const word of ["lilac", "pearl", "honey", "plums", "allot", "pancake", "cupcake", "moon"]) assert.ok(!stored.includes(word), `${word} is on the server`);
  // Only plants are kept: no colour per place.
  assert.ok(!/"hit"|"near"|"miss"/.test(stored), "no colours on the server");
});

test("secret word: a guess is only for today; old days are gone", async () => {
  const now = new Date("2026-11-27T12:00:00Z");
  const key = matchKey();
  const keyItem = await sealedPart(db, SEEDED_USERS.a);
  await secretWord.addWord(db, SEEDED_USERS.b, { day: "2026-11-27", key: keyItem, ...answerTags(key, "peach") }, { now });
  await assert.rejects(secretWord.addWord(db, SEEDED_USERS.b, { day: "2026-11-26", key: keyItem, ...answerTags(key, "peach") }, { now }), /today or a day ahead/);
  const me = seatPeople().b;
  await assert.rejects(secretWord.guessWord(db, me, { day: "2026-11-26", ...guessTags(key, "peach") }, { now }), /has gone/);
  const right = await secretWord.guessWord(db, me, { day: "2026-11-27", ...guessTags(key, "peach") }, { now });
  assert.equal(right.play.solved, true);
  // The next day, yesterday's word can't be played any more.
  await assert.rejects(secretWord.guessWord(db, me, { day: "2026-11-27", ...guessTags(key, "peach") }, { now: new Date("2026-11-28T12:00:00Z") }), /has gone/);
});

// ---------------------------------------------------------------- three in a row

const ttt = await import(`${BRAIN}/three-in-a-row/logic.js`);
const { seeded } = await import(`${BRAIN}/common/hooks.js`);
const board = (text) => [...text].map((c) => (c === "y" ? "you" : c === "m" ? "buddy" : null));

test("three in a row: focused Buddy never loses, whatever partner A tries and whoever starts", () => {
  let games = 0;
  const explore = (b, turn) => {
    const result = ttt.outcome(b);
    if (result) {
      assert.notEqual(result, "you", b.join(","));
      games += 1;
      return;
    }
    const moves = turn === "you" ? ttt.emptyCells(b) : ttt.bestMoves(b, "buddy");
    for (const i of moves) {
      const next = [...b];
      next[i] = turn;
      explore(next, ttt.other(turn));
    }
  };
  explore(ttt.emptyBoard(), "you");
  explore(ttt.emptyBoard(), "buddy");
  assert.ok(games > 1000);
});

test("three in a row: thoughtful Buddy always takes a win and always blocks, but a fork can catch partner A", () => {
  const random = seeded(7);
  for (let k = 0; k < 200; k++) {
    assert.equal(ttt.buddyMove(board("mm-yy----"), "thoughtful", random), 2, "takes the win over the block");
    assert.equal(ttt.buddyMove(board("yy--m----"), "thoughtful", random), 2, "blocks");
  }
  // Partner A's hunch (no calculation), then a corner: the classic fork wins.
  const script = [0.9, 0.9, 0.1, 0.0];
  const scripted = () => script.shift() ?? 0;
  let b = board("y--------");
  b[ttt.buddyMove(b, "thoughtful", scripted)] = "buddy";
  assert.equal(b[4], "buddy");
  b[8] = "you";
  b[ttt.buddyMove(b, "thoughtful", scripted)] = "buddy";
  assert.equal(b[2], "buddy", "a corner instead of the edge she needed");
  const before = [...b];
  b[6] = "you";
  assert.equal(ttt.describeMove(before, b, "you"), "fork");
  b[ttt.buddyMove(b, "thoughtful", scripted)] = "buddy";
  const win = ttt.threats(b, "you")[0];
  b[win] = "you";
  assert.equal(ttt.outcome(b), "you");
});

test("three in a row: sleepy Buddy really is sleepy", () => {
  const random = seeded(11);
  let missed = 0;
  for (let k = 0; k < 300; k++) if (ttt.buddyMove(board("yy--m----"), "sleepy", random) !== 2) missed += 1;
  assert.ok(missed > 60 && missed < 260, `missed ${missed} blocks`);
  assert.equal(ttt.describeMove(board("yy--m----"), board("yym-m----"), "buddy"), "block");
  assert.equal(ttt.outcome(board("ymyymmmyy")), "draw");
});

// ---------------------------------------------------------------- shy shade

const shade = await import(`${BRAIN}/shy-shade/logic.js`);
const colour = await import(`${BRAIN}/shy-shade/colour.js`);

test("shy shade: the grid grows and the shy shade gets shyer, measured in Oklab", () => {
  for (let level = 2; level < 40; level++) {
    assert.ok(shade.gridSize(level) >= shade.gridSize(level - 1));
    assert.ok(shade.difference(level) <= shade.difference(level - 1));
  }
  assert.equal(shade.difference(60), shade.MIN_DIFFERENCE);
  const random = seeded(3);
  for (let level = 1; level <= 30; level++)
    for (let k = 0; k < 20; k++) {
      const round = shade.newRound(level, random);
      assert.match(round.swatch, /^#[0-9a-f]{6}$/);
      assert.notEqual(round.swatch, round.shy);
      assert.ok(round.odd >= 0 && round.odd < round.size ** 2);
      const target = shade.difference(level);
      assert.ok(Math.abs(colour.hexDistance(round.swatch, round.shy) - target) <= Math.max(0.004, target * 0.2), `level ${level}`);
      if (level <= shade.CUE_LEVELS) {
        assert.ok(["lighter", "darker"].includes(round.kind));
        assert.ok(colour.contrast(round.swatch, round.shy) >= 1.3, "the cue levels read without colour vision");
      }
    }
  const [L, a, b] = colour.rgbToOklab(colour.fromHex("#b48fd0"));
  assert.equal(colour.toHex(colour.oklabToRgb([L, a, b])), "#b48fd0", "the conversion round-trips");
});

test("shy shade: wrong taps cost hearts, a squint never hides the shy one, a find moves on", () => {
  const random = seeded(5);
  let run = shade.newRun(random);
  const wrong = run.round.odd === 0 ? 1 : 0;
  run = shade.shadeTurn(run, { type: "tap", index: wrong }, random);
  assert.equal(run.hearts, 2);
  assert.equal(shade.shadeTurn(run, { type: "tap", index: wrong }, random), run, "the same wrong swatch twice costs nothing");
  run = shade.shadeTurn(run, { type: "squint" }, random);
  assert.equal(run.squints, 0);
  assert.equal(run.dimmed.length, 2);
  assert.ok(!run.dimmed.includes(run.round.odd));
  run = shade.shadeTurn(run, { type: "tap", index: run.round.odd }, random);
  assert.equal(run.phase, "found");
  run = shade.shadeTurn(run, { type: "next" }, random);
  assert.deepEqual([run.level, run.phase, run.missed.length, run.dimmed.length], [2, "play", 0, 0]);
  for (let level = 2; level < 11; level++) {
    run = shade.shadeTurn(shade.shadeTurn(run, { type: "tap", index: run.round.odd }, random), { type: "next" }, random);
  }
  assert.equal(run.level, 11);
  assert.equal(run.squints, 1, "another squint every ten levels");
  const cells = run.round.size ** 2;
  for (let i = 0, misses = 0; i < cells && misses < 3; i++) if (i !== run.round.odd) { run = shade.shadeTurn(run, { type: "tap", index: i }, random); misses++; }
  assert.equal(run.phase, "over");
});

// ---------------------------------------------------------------- charm grid

const charms = await import(`${BRAIN}/charm-grid/logic.js`);

test("charm grid: every puzzle has exactly one answer and can be finished without guessing", () => {
  const random = seeded(2026);
  for (const tier of Object.keys(charms.TIERS))
    for (let k = 0; k < 25; k++) {
      const p = charms.generate(tier, random);
      const { n } = p;
      assert.equal(charms.countSolutions(p.puzzle, n, 3), 1, `${tier} #${k}`);
      assert.ok(charms.solvableBySingles(p.puzzle, n));
      assert.ok(p.puzzle.every((v, i) => !v || v === p.solution[i]));
      assert.equal(charms.clashes(p.solution, n).size, 0);
      for (const unit of charms.units(n)) assert.equal(new Set(unit.map((i) => p.solution[i])).size, n);
      assert.ok(p.givens >= charms.TIERS[tier].targetGivens && p.givens <= charms.TIERS[tier].targetGivens + 4, `${tier} givens ${p.givens}`);
    }
});

test("charm grid: clashes and nudges", () => {
  const grid = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1];
  assert.equal(charms.clashes(grid, 4).size, 0);
  const broken = [...grid];
  broken[1] = 1;
  // A second heart in row 1 repeats in that row, in column 2 (with the heart below) and in the box.
  assert.deepEqual([...charms.clashes(broken, 4)].sort((a, b) => a - b), [0, 1, 9]);
  const missing = [...grid];
  missing[5] = 0;
  assert.deepEqual(charms.nextSingle(missing, 4), { cell: 5, value: 4, why: "only" });
});

// ---------------------------------------------------------------- picture stitch

const stitch = await import(`${BRAIN}/picture-stitch/puzzles.js`);
const lines = await import(`${BRAIN}/picture-stitch/lineSolver.js`);

test("picture stitch: every picture has one answer, reached by line logic alone", () => {
  assert.equal(stitch.PUZZLES.length, 12);
  for (const p of stitch.PUZZLES) {
    const { grid, solved } = lines.solveByLines(p.rows, p.cols);
    assert.ok(solved, `${p.id} needs a guess`);
    assert.deepEqual(grid.map((v) => (v === 1 ? 1 : 0)), p.solution, p.id);
    assert.ok(p.solution.some(Boolean) && p.colours.every((c, i) => Boolean(c) === Boolean(p.solution[i])));
  }
});

test("picture stitch: clue numbers and single-line logic", () => {
  assert.deepEqual(stitch.hintsFor([1, 1, 0, 1, 0, 0, 1, 1, 1]), [2, 1, 3]);
  assert.deepEqual(stitch.hintsFor([0, 0]), []);
  // A 3 in 5 cells always covers the middle; the quick overlap rule and the full one agree.
  assert.deepEqual(lines.pushSolve([0, 0, 0, 0, 0], [3]), [0, 0, 1, 0, 0]);
  assert.deepEqual(lines.settleLine([0, 0, 0, 0, 0], [3]), [0, 0, 1, 0, 0]);
  // With the first cell stitched, the 3 is pinned to the left: the full rule finishes the line.
  assert.deepEqual(lines.settleLine([1, 0, 0, 0, 0], [3]), [1, 1, 1, -1, -1]);
  assert.deepEqual(lines.settleLine([0, 0, 0, 0], []), [-1, -1, -1, -1]);
  assert.equal(lines.settleLine([1, -1, 1, 0], [3]), null, "a contradiction");
});

test("lantern corridor: every corridor can be lit, and its par is the true fewest taps", async () => {
  const L = await import(`${BRAIN}/lantern-puzzle/logic.js`);
  // Brute force on 3×3 agrees with the GF(2) solver.
  for (let mask = 0; mask < 1 << 9; mask++) {
    let board = L.allLit(3);
    for (let i = 0; i < 9; i++) if (mask & (1 << i)) board = L.press(board, 3, i);
    let best = Infinity;
    for (let taps = 0; taps < 1 << 9; taps++) {
      let b = board;
      for (let i = 0; i < 9; i++) if (taps & (1 << i)) b = L.press(b, 3, i);
      if (L.isLit(b)) best = Math.min(best, (taps.toString(2).match(/1/g) ?? []).length);
    }
    assert.equal(L.bestTaps(board, 3).length, best);
  }
  for (let level = 1; level <= 14; level++) {
    for (let k = 0; k < 20; k++) {
      const corridor = L.newCorridor(level);
      assert.equal(corridor.size, L.levelPlan(level).size);
      const route = L.bestTaps(corridor.board, corridor.size);
      assert.equal(route.length, corridor.par);
      assert.ok(!L.isLit(corridor.board), "a corridor never starts lit");
      let b = corridor.board;
      for (const i of route) b = L.press(b, corridor.size, i);
      assert.ok(L.isLit(b));
    }
  }
  const dark = L.allLit(5);
  dark[0] = false;
  assert.equal(L.bestTaps(dark, 5), null, "one dark corner on 5×5 can't be lit, and is never dealt");
  assert.deepEqual([L.starsFor(4, 4), L.starsFor(6, 4), L.starsFor(7, 4)], [3, 2, 1]);
});

test("odd jar: exactly one jar differs, in exactly one detail partner A has met", async () => {
  const J = await import(`${BRAIN}/odd-jar/logic.js`);
  for (let level = 1; level <= 16; level++) {
    for (let k = 0; k < 40; k++) {
      const shelf = J.newShelf(level);
      assert.equal(shelf.count, J.jarCount(level));
      assert.ok(shelf.at >= 0 && shelf.at < shelf.count);
      const differs = Object.keys(J.DETAILS).filter((name) => shelf.base[name] !== shelf.odd[name]);
      assert.deepEqual(differs, [shelf.kind]);
      assert.ok(level >= J.DETAILS[shelf.kind].from, `${shelf.kind} shows up from level ${J.DETAILS[shelf.kind].from}`);
      if (shelf.kind === "flip") assert.equal(shelf.base.label, "leaf", "a flipped label is always a leaf");
      assert.equal(shelf.wobble.some(Boolean), J.wobbles(level) && shelf.wobble.some(Boolean));
      if (!J.wobbles(level)) assert.ok(shelf.wobble.every((w) => w === 0));
    }
  }
  let run = J.newRun();
  const wrong = run.shelf.at === 0 ? 1 : 0;
  run = J.inspect(run, wrong);
  assert.equal(run.hearts, J.HEARTS - 1);
  assert.equal(J.inspect(run, wrong), run, "the same wrong jar can't cost twice");
  run = J.clue(run);
  assert.ok(run.shelf.hint);
  run = J.inspect(run, run.shelf.at);
  assert.equal(run.shelf.phase, "found");
  run = J.nextShelf(run);
  assert.equal(run.level, 2);
  for (let i = 0; i < run.shelf.count && run.shelf.phase !== "over"; i++) if (i !== run.shelf.at) run = J.inspect(run, i);
  assert.equal(run.shelf.phase, "over");
  assert.equal(run.hearts, 0);
});
