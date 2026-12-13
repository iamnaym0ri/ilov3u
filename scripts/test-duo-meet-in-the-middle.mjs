// meet in the middle (shared/duo/meet-in-the-middle.js): picking and
// taking back words, matching (case, spaces, accents, simple plurals), every refusal, the other
// one's word never in a view before both are in, a match to the end (and "so close" after ten), and
// one run through the real API with both playing at the same moment. Phase 7a: each word is a
// sealed item the move names, with its tags under the match's key; the server compares tags only.
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import rules, { MAX_ROUNDS, REVEAL_MS, WORD_MAX, sameTags, sameWord, tidyWord, wordForms, wordKey, wordProblem } from "../shared/duo/meet-in-the-middle.js";
import { DuoMoveError } from "../shared/duo/kit.js";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";
import { bearer } from "./test-support/session.mjs";
import { matchKey, sealedPart, tagOf } from "./test-support/sealed-parts.mjs";

const refused = (fn, pattern, status) =>
  assert.throws(fn, (error) => error instanceof DuoMoveError && pattern.test(error.message) && (status == null || error.status === status));
const play = (state, seat, move, now = 5000) => rules.move(state, { seat, move, rng: Math.random, now });
const view = (state, seat) => rules.view(state, seat, { done: false });
const KEY = matchKey();
const fresh = () => rules.setup({ first: "a", starter: "a", rng: Math.random, now: 0, options: { key: randomUUID() } });
/** A word as a phone sends it: a sealed item's id and the word's tags (the server never sees it). */
const sealedWord = (word, { key = KEY, item = randomUUID() } = {}) => {
  const { key: base, forms, plural } = wordForms(tidyWord(word));
  return { item, tag: tagOf(key, base), forms: forms.map((form) => tagOf(key, form)), plural };
};
const pick = (state, seat, word, now) => play(state, seat, { type: "pick", round: state.round, ...sealedWord(word) }, now);

test("same word: case, spaces, dashes, accents, a/the and simple plurals don't matter", () => {
  for (const [a, b] of [
    ["Cat", "cats"],
    ["ice cream", "Ice-Cream"],
    ["icecream", "ice cream"],
    ["box", "boxes"],
    ["berry", "berries"],
    ["leaf", "leaves"],
    ["knife", "knives"],
    ["potato", "potatoes"],
    ["café", "cafe"],
    ["the moon", "moon"],
    ["a  hug", "hugs"],
    ["rock’n’roll", "rock'n'roll"],
    ["glass", "glasses"],
    ["bus", "buses"],
    ["wife", "wives"],
    ["wolf", "wolves"],
    ["fly", "flies"],
    ["hero", "heroes"],
    ["We’ll", "we'll"],
    ["church", "churches"],
    ["stomach", "stomachs"],
    ["monarch", "monarchs"],
    ["epoch", "epochs"],
    ["thief", "thieves"],
    ["scarf", "scarves"],
    ["quiz", "quizzes"],
  ])
    assert.ok(sameWord(a, b), `${a} = ${b}`);
  // Things that only look like plurals: none of these are the same word.
  for (const [a, b] of [
    ["car", "cares"],
    ["hat", "hates"],
    ["cat", "cut"],
    ["sun", "sunny"],
    ["", ""],
    ["bus", "bu"],
    ["glass", "glas"],
    ["news", "new"],
    ["café", "caves"],
    ["safe", "saves"],
    ["to", "toes"],
    ["hi", "his"],
    ["u", "us"],
    ["i", "is"],
    ["a", "as"],
    ["we'll", "well"],
    ["she'll", "shell"],
    ["gas", "ga"],
    ["yes", "ye"],
    ["this", "thi"],
    ["plus", "plu"],
    ["lens", "len"],
    ["cliff", "clives"],
    ["her", "hers"],
    ["our", "ours"],
    ["your", "yours"],
    ["sometime", "sometimes"],
    ["beside", "besides"],
    ["physic", "physics"],
    ["serf", "serves"],
  ])
    assert.ok(!sameWord(a, b), `${a} ≠ ${b}`);
  assert.equal(tidyWord("  Big   HUG "), "big hug");
  assert.equal(wordKey("The Sea-Side"), "seaside");
});

test("the tags say 'the same word' exactly when the words do (the server compares tags only)", () => {
  const pairs = [["Cat", "cats"], ["ice cream", "Ice-Cream"], ["box", "boxes"], ["berry", "berries"], ["leaf", "leaves"], ["the moon", "moon"], ["bus", "buses"], ["quiz", "quizzes"],
    ["car", "cares"], ["cat", "cut"], ["news", "new"], ["to", "toes"], ["we'll", "well"], ["sometime", "sometimes"], ["serf", "serves"], ["her", "hers"], ["glass", "glas"]];
  for (const [a, b] of pairs) assert.equal(sameTags(sealedWord(a), sealedWord(b)), sameWord(a, b), `${a} / ${b}`);
  // Under another match's key, the same word's tag is different: tags don't carry from match to match.
  assert.notEqual(sealedWord("moon").tag, sealedWord("moon", { key: matchKey() }).tag);
});

test("a word is checked on the phone before it's sealed", () => {
  assert.equal(wordProblem(""), "type a word ♡");
  assert.match(wordProblem("x".repeat(WORD_MAX + 1)), /shorter/);
  assert.match(wordProblem("1234"), /with letters/);
  assert.match(wordProblem("hi!!"), /just letters/);
  assert.match(wordProblem("<b>sea</b>"), /just letters/);
  assert.match(wordProblem("a b c d"), /three words at most/);
  assert.match(wordProblem("pancake", ["pancakes", "ocean"]), /“pancakes” was already said/);
  assert.equal(wordProblem("news", ["new", "hi"]), "");
});

test("round one: both pick secretly; the round shows when the second word is in", () => {
  let state = fresh();
  assert.deepEqual(rules.turn(state), ["a", "b"]);
  const hers = sealedWord("  Pancakes ");
  state = play(state, "a", { type: "pick", round: 1, ...hers }).state;
  assert.deepEqual(state.picked, { a: true, b: false });
  assert.deepEqual(rules.turn(state), ["b"]);
  assert.equal(view(state, "a").mine.word.item, hers.item);
  const his = view(state, "b");
  assert.equal(his.mine.word, null);
  assert.ok(!JSON.stringify(his).includes(hers.item) && !JSON.stringify(his).includes(hers.tag), "her pick isn't in his view");
  assert.equal(his.picked.a, true, "he sees that she picked");
  const out = pick(state, "b", "Ocean", 9000);
  state = out.state;
  assert.equal(out.done, undefined);
  assert.equal(state.chain.length, 1);
  assert.deepEqual([state.chain[0].a.item, state.chain[0].match], [hers.item, false]);
  assert.ok(!JSON.stringify(state).includes("pancake") && !JSON.stringify(state).includes("ocean"), "no word in the server's state");
  assert.equal(state.round, 2);
  assert.equal(state.revealAt, 9000 + REVEAL_MS);
  assert.deepEqual(state.picked, { a: false, b: false });
  assert.deepEqual(state.private, { a: { word: null }, b: { word: null } });
});

test("every refusal, and taking a word back before theirs is in", () => {
  let state = pick(pick(fresh(), "a", "pancakes").state, "b", "ocean").state;
  refused(() => play(state, "a", { type: "pick", round: 1, ...sealedWord("waffle") }), /already showed/, 409);
  refused(() => play(state, "a", { type: "pick", ...sealedWord("waffle") }), /already showed/, 409);
  refused(() => play(state, "a", { type: "pick", round: 2, word: "waffle" }), /sealed/);
  refused(() => play(state, "a", { type: "pick", round: 2, ...sealedWord("waffle"), item: "not-an-id" }), /sealed/);
  refused(() => play(state, "a", { type: "pick", round: 2, ...sealedWord("waffle"), tag: "short" }), /sealed/);
  refused(() => play(state, "a", { type: "pick", round: 2, ...sealedWord("waffle"), forms: Array(7).fill(sealedWord("x").tag) }), /sealed/);
  refused(() => play(state, "a", { type: "pick", round: "2", ...sealedWord("boo") }), /already showed/);
  refused(() => pick(state, "a", "Pancake"), /already said/);
  refused(() => pick(state, "a", "the oceans"), /already said/);
  // A look-alike isn't a repeat: after "new" and "hi", "news" and "his" are fair words.
  const fair = pick(pick(fresh(), "a", "new").state, "b", "hi").state;
  assert.equal(pick(fair, "a", "news").state.picked.a, true);
  assert.equal(pick(fair, "b", "his").state.picked.b, true);
  refused(() => play(state, "a", { type: "unpick", round: 2 }), /haven’t picked/);
  refused(() => play(state, "a", { type: "guess" }), /isn’t part/);
  refused(() => play(state, "ghost", { type: "pick", round: 2, ...sealedWord("boo") }), /who/);
  assert.throws(() => rules.setup({ first: "a", starter: "a", rng: Math.random, now: 0, options: {} }), /key/, "a match needs its sealed key");

  state = pick(state, "a", "sea salt").state;
  refused(() => pick(state, "a", "waffle"), /your word is in/);
  state = play(state, "a", { type: "unpick", round: 2 }).state;
  assert.deepEqual(state.picked, { a: false, b: false });
  assert.equal(state.private.a.word, null);
  state = pick(state, "a", "beach brunch").state;
  state = pick(state, "b", "Beach-Brunch").state;
  // The engine marks the match done; the chain shows the match.
  assert.equal(state.chain.at(-1).match, true);
  refused(() => pick(state, "a", "more"), /already showed/);
});

test("a whole match: meeting in round 3 scores 3; ten rounds without is so close", () => {
  let state = fresh();
  const rounds = [
    ["pancakes", "ocean"],
    ["syrup", "waves"],
    ["honey", "Honey"],
  ];
  let done = null;
  for (const [hers, his] of rounds) {
    state = pick(state, "a", hers).state;
    const out = pick(state, "b", his);
    state = out.state;
    done = out.done ?? null;
  }
  assert.deepEqual(done, { won: true, score: 3 }, "the result names no word");
  assert.equal(state.chain.length, 3);
  assert.deepEqual(rules.turn(state), [], "nobody's move once you've met");

  state = fresh();
  for (let round = 1; round <= MAX_ROUNDS; round += 1) {
    state = pick(state, "a", `pink${"a".repeat(round)}`).state;
    const out = pick(state, "b", `blue${"a".repeat(round)}`);
    state = out.state;
    done = out.done ?? null;
    if (round < MAX_ROUNDS) assert.equal(done, null);
  }
  assert.deepEqual(done, { won: false, score: MAX_ROUNDS });
  assert.equal(state.chain.length, MAX_ROUNDS);
});

for (const name of ["DATABASE_URL", "kData_DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "KLIPY_APP_KEY"])
  process.env[name] = "";
const phrases = { a: randomBytes(12).toString("hex"), b: randomBytes(12).toString("hex") };

test("through the API: words at the same moment, hidden until both are in, the best is the fewest rounds", async () => {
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
  const GAME = "meet-in-the-middle";
  const look = (seat) => request(`me/duo/games/${GAME}`, { auth: cookies[seat] }).then((r) => json(r));
  // Concurrent: any version is fine, the move names its round.
  const send = (seat, body, status = 200) => request(`me/duo/matches/${match.id}/move`, { method: "POST", auth: cookies[seat], body: { version: 0, move: body } }).then((r) => json(r, status));

  // Each phone seals its word as an item of its own; the move names it, with the word's tags.
  const sealed = async (seat, word) => ({ ...sealedWord(word), item: await sealedPart(db, SEEDED_USERS[seat]) });
  const keyItem = await sealedPart(db, SEEDED_USERS.a);
  // A match needs its key, sealed by the starter: someone else's item, or none, won't do.
  await request(`me/duo/games/${GAME}/start`, { method: "POST", auth: cookies.a, body: {} }).then((r) => json(r, 400));
  await request(`me/duo/games/${GAME}/start`, { method: "POST", auth: cookies.b, body: { options: { key: keyItem } } }).then((r) => json(r, 409));
  let match = (await request(`me/duo/games/${GAME}/start`, { method: "POST", auth: cookies.a, body: { options: { key: keyItem } } }).then((r) => json(r, 201))).match;
  assert.equal(match.turn, "both");
  // A move can't name the partner's item as its own word, nor an item that isn't there.
  await send("a", { type: "pick", round: 1, ...(await sealed("b", "strawberry")) }, 409);
  await send("a", { type: "pick", round: 1, ...sealedWord("strawberry") }, 409);
  const hers = await sealed("a", "strawberry");
  const mine = await send("a", { type: "pick", round: 1, ...hers });
  assert.equal(mine.turn, "b");
  assert.equal(mine.view.mine.word.item, hers.item);
  const his = await look("b");
  assert.equal(his.match.view.picked.a, true);
  assert.ok(!JSON.stringify(his).includes(hers.item), "her pick isn't on his wire");
  await send("b", { type: "pick", round: 2, ...(await sealed("b", "early")) }, 409);
  const rainbow = await sealed("b", "rainbow");
  const shown = await send("b", { type: "pick", round: 1, ...rainbow });
  assert.deepEqual([shown.view.chain[0].a.item, shown.view.chain[0].b.item, shown.view.chain[0].match], [hers.item, rainbow.item, false]);
  assert.equal(shown.turn, "both");

  // Round two, both at the same moment: the server keeps them in order, and the round shows once.
  const [a, b] = await Promise.all([send("a", { type: "pick", round: 2, ...(await sealed("a", "Sorbet")) }), send("b", { type: "pick", round: 2, ...(await sealed("b", "sorbets")) })]);
  const last = a.version > b.version ? a : b;
  assert.equal(last.status, "done");
  assert.deepEqual([last.result.won, last.result.score, last.result.word], [true, 2, undefined]);
  const after = await look("a");
  assert.equal(after.stats.best, 2);
  assert.equal(after.match.view.chain.length, 2);
  // None of the words is anywhere in the server's tables.
  const tables = JSON.stringify(await db.select().from(schema.duoMatches)) + JSON.stringify(await db.select().from(schema.sealedItems));
  for (const word of ["strawberry", "rainbow", "sorbet"]) assert.ok(!tables.toLowerCase().includes(word), `${word} isn't on the server`);

  // An unfinished one that's ended doesn't count as a best.
  match = (await request(`me/duo/games/${GAME}/start`, { method: "POST", auth: cookies.b, body: { options: { key: await sealedPart(db, SEEDED_USERS.b) } } }).then((r) => json(r, 201))).match;
  await send("b", { type: "pick", round: 1, ...(await sealed("b", "x-ray")) });
  await send("a", { type: "pick", round: 1, ...(await sealed("a", "yo-yo")) });
  const ended = await request(`me/duo/matches/${match.id}/end`, { method: "POST", auth: cookies.a, body: {} }).then((r) => json(r));
  assert.equal(ended.result.ended, "stopped");
  assert.equal(ended.result.won, null);
  assert.equal((await look("b")).stats.best, 2);
});
