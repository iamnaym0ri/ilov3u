// letter garden: the rules on their own (every move, every refusal, the
// clock, secrets, a whole match) and one match through the real API.
//   node --test scripts/test-duo-letter-garden.mjs
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import rules from "../shared/duo/letter-garden.js";
import { DuoMoveError } from "../shared/duo/kit.js";
import blockedWords from "../shared/duo/_words/blocked.js";
import { GRACE_MS, MIN_WORDS, ROUND_MS, findPath, isTrace, points, scoreOf, seeds, solve, wordOf } from "../shared/duo/_words/garden.js";
import { decode, lexicon, makeLexicon } from "../shared/duo/_words/lexicon.js";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";
import { bearer } from "./test-support/session.mjs";

/** A seeded [0, 1) generator (mulberry32), so every run plants the same gardens. */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rot13 = (text) => text.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97));
const NAMES = { a: "Partner A", b: "Partner B" };
const T0 = Date.UTC(2026, 11, 1, 2, 0, 0);
const plant = (seed = 1, size) => rules.setup({ first: "a", starter: "a", rng: seeded(seed), now: T0, options: size ? { size } : {} });
const play = (state, seat, move, now = T0) => rules.move(state, { seat, move, rng: seeded(9), now });
const refused = (state, seat, move, pattern, now = T0) => assert.throws(() => play(state, seat, move, now), (error) => error instanceof DuoMoveError && pattern.test(error.message));
const view = (state, seat, done = false) => rules.view(state, seat, { done });

test("the word list: trimmed ENABLE, sorted, every word 3–12 plain letters, no q without u", () => {
  const lex = lexicon();
  assert.ok(lex.size > 150_000, `${lex.size} words`);
  for (const word of ["cat", "garden", "flower", "queen", "quilt", "sweetheart", "blossoming"]) assert.ok(lex.has(word), word);
  for (const word of ["ab", "qat", "faqir", "xyzzy", "flowerpotting", "Garden"]) assert.ok(!lex.has(word), word);
  assert.ok(lex.hasPrefix("blosso") && !lex.hasPrefix("blossx"));
  const list = decode("0aah3ed3ing2l3ii");
  assert.deepEqual(list, ["aah", "aahed", "aahing", "aal", "aalii"]);
});

test("offensive words are never words, and no garden spells a blocked one", () => {
  const lex = lexicon();
  const blocked = rot13(blockedWords).split(" ");
  assert.ok(blocked.length > 250);
  for (const word of blocked) assert.ok(!lex.has(word), "blocked words aren't in the list");
  // Soft ones (they hide inside sweet words, so boards may hold their letters) are never words, in
  // any form; the slurs a QC pass found blooming are gone too (rot13, so they don't read off the page).
  const never = "nff gvg encr encrq encre encref encvat fcvp fcvx fdhnj tlc tlcf xenhg jbc jbcf qntb qntbf lvq lvqf uror urorf fcvpx erqfxva rbbyvr fcnm ubaxl qnexl fnzob pbpxfhpxre zbatbybvq zbyrfgre chffvrf obbovrf wrjrq cvpxnavaal cbbsgre zhynggb bpgbebba dhnqebba fbqbzvgr tevatb yvzrl".split(" ").map(rot13);
  for (const word of never) assert.ok(!lex.has(word), rot13(word));
  for (const word of ["grape", "button", "spice", "spiced", "cocoon", "therapist", "among", "butter", "scatter", "spike", "squawk", "gypsum", "sauerkraut", "monger"]) assert.ok(lex.has(word), word);
  // Ordinary forms of soft words stay words (only a few are ugly in every form).
  for (const word of ["sucked", "sucking", "sucker", "butted", "cocked", "crippled", "damned", "snatched", "snatcher", "titer", "sexed"]) assert.ok(lex.has(word), word);
  // A few hundred seeded gardens: none spells a blocked word in any direction, none holds a "never" word.
  const blockedLex = makeLexicon([...blocked].sort());
  const neverSet = new Set(never);
  for (let seed = 1; seed <= 300; seed += 1) {
    const state = plant(seed, seed % 3 ? 4 : 5);
    assert.deepEqual(solve(state.grid, state.size, blockedLex, { min: 1 }), [], `garden ${seed} spells nothing blocked`);
    assert.ok(!state.secret.words.some((word) => neverSet.has(word)), `garden ${seed} holds no slur`);
  }
});

test("planting: 4×4 cosy by default, 5×5 big on request, rich enough, qu always one plot", () => {
  const cosy = plant(3);
  assert.equal(cosy.size, 4);
  assert.equal(cosy.grid.length, 16);
  assert.ok(cosy.secret.words.length >= MIN_WORDS[4]);
  const big = plant(4, 5);
  assert.equal(big.size, 5);
  assert.equal(big.grid.length, 25);
  assert.ok(big.secret.words.length >= MIN_WORDS[5]);
  assert.equal(plant(5, 9).size, 4, "an unknown size falls back to cosy");
  // Every word the solver lists can be traced, and is in the word list.
  const lex = lexicon();
  for (const word of big.secret.words) {
    const path = findPath(big.grid, 5, word);
    assert.ok(path && isTrace(5, path) && wordOf(big.grid, path) === word && lex.has(word), word);
  }
  // Seeds: only "qu", never a lone q; a sensible number of vowels.
  let qu = 0;
  for (let seed = 1; seed <= 400; seed += 1) {
    const grid = seeds(seed % 2 ? 4 : 5, seeded(seed));
    assert.ok(!grid.includes("q"));
    qu += grid.filter((tile) => tile === "qu").length;
    const vowels = grid.filter((tile) => "aeiou".includes(tile)).length;
    assert.ok(seed % 2 ? vowels >= 5 && vowels <= 7 : vowels >= 8 && vowels <= 11, `vowels ${vowels}`);
  }
  assert.ok(qu > 0, "qu turns up now and then");
});

test("points by length, and tracing helpers", () => {
  assert.deepEqual(["cat", "cats", "catch", "garden", "gardens", "gardener", "gardenerish"].map(points), [1, 2, 4, 6, 9, 12, 12]);
  assert.equal(scoreOf(["cat", "garden"]), 7);
  assert.ok(isTrace(4, [0, 5, 10, 15]));
  assert.ok(!isTrace(4, [0, 2]), "plots must touch");
  assert.ok(!isTrace(4, [0, 1, 0]), "no plot twice");
  assert.ok(!isTrace(4, [3, 4]), "the end of a row doesn't touch the next row's start");
  assert.equal(wordOf(["qu", "i", "t", "e"], [0, 1, 2, 3]), "quite");
});

test("a round: the letters stay covered until you begin; the clock starts on the server", () => {
  let state = plant(7);
  assert.deepEqual(rules.turn(state), ["a", "b"]);
  assert.equal(view(state, "a").grid, null, "no peeking before your round");
  state = play(state, "a", { type: "begin" }, T0 + 1000).state;
  assert.equal(state.rounds.a.began, T0 + 1000);
  assert.deepEqual(view(state, "a").grid, state.grid);
  assert.equal(view(state, "b").grid, null, "her round doesn't uncover his letters");
  assert.deepEqual(rules.turn(state), ["a"], "the garden waits on whoever is mid-round");
  refused(state, "a", { type: "begin" }, /already started/);
  const word = state.secret.words[0];
  state = play(state, "a", { type: "words", words: [word, word.toUpperCase(), ` ${word} `] }, T0 + 5000).state;
  assert.deepEqual(state.rounds.a.words, [word], "repeats (and a resend) are ignored");
  state = play(state, "a", { type: "words", words: [word] }, T0 + 6000).state;
  assert.deepEqual(state.rounds.a.words, [word]);
  const { state: after, done } = play(state, "a", { type: "done" }, T0 + 20_000);
  assert.equal(done, undefined);
  assert.equal(after.rounds.a.ended, T0 + 20_000);
  assert.deepEqual(rules.turn(after), ["b"]);
  refused(after, "a", { type: "done" }, /played this garden/);
  refused(after, "a", { type: "begin" }, /played this garden/);
  refused(after, "a", { type: "words", words: [state.secret.words[1]] }, /round is over/);
});

test("every refusal for words, and words that aren't in the garden are left out, not the batch", () => {
  let state = plant(8);
  const words = state.secret.words;
  refused(state, "b", { type: "words", words: [words[0]] }, /start your round/);
  refused(state, "b", { type: "done" }, /start your round/);
  state = play(state, "b", { type: "begin" }).state;
  refused(state, "b", { type: "words", words: [] }, /no words/);
  refused(state, "b", { type: "words", words: "cat" }, /no words/);
  refused(state, "b", { type: "words" }, /no words/);
  refused(state, "b", { type: "words", words: Array(61).fill(words[0]) }, /a lot of words/);
  // One odd word (too short, not here, not a word at all) costs nothing: the rest count, it's named.
  const notHere = ["zzz", "garden", "quiet", "aardvark"].find((word) => !words.includes(word));
  state = play(state, "b", { type: "words", words: [words[0], notHere, "ab", 42, words[1]] }).state;
  assert.deepEqual(state.rounds.b.words, [words[0], words[1]]);
  assert.deepEqual(state.rounds.b.skipped, [notHere, "ab"]);
  const seen = rules.view(state, "b", { done: false });
  assert.deepEqual(seen.rounds.b.skipped, [notHere, "ab"], "the phone hears which words were left out");
  // A batch of only odd words is fine too (nothing added).
  state = play(state, "b", { type: "words", words: ["zzzz"] }).state;
  assert.deepEqual(state.rounds.b.words, [words[0], words[1]]);
  assert.equal(state.rounds.b.skipped.at(-1), "zzzz");
  refused(state, "b", { type: "plant" }, /isn’t a letter garden move/);
  refused(state, "b", null, /isn’t a letter garden move/);
  refused(state, "b", { type: "settle" }, /still growing/);
});

test("ending early: a day after your round, if they never started, you keep your garden", () => {
  const DAY = 24 * 3600_000;
  let state = plant(16);
  state = play(state, "a", { type: "begin" }, T0).state;
  state = play(state, "a", { type: "words", words: state.secret.words.slice(0, 5) }, T0 + 2000).state;
  // Mid-round: the usual give-up (the engine's default: partner B would get it).
  assert.deepEqual(rules.end(state, { seat: "a", now: T0 + 10_000 }), {});
  state = play(state, "a", { type: "done" }, T0 + 30_000).state;
  // Partner A's round is over, but not a day ago yet: still the usual give-up.
  assert.deepEqual(rules.end(state, { seat: "a", now: T0 + 60_000 }), {});
  assert.deepEqual(rules.end(state, { seat: "a", now: T0 + 30_000 + DAY - 1 }), {});
  const kept = rules.end(state, { seat: "a", now: T0 + 30_000 + DAY });
  assert.deepEqual(kept, { winner: "a", ended: "unplayed", scores: { a: scoreOf(state.secret.words.slice(0, 5)), b: 0 }, found: { a: 5, b: 0 }, total: state.secret.words.length });
  // Partner B ends it without having played: the usual give-up (partner A's win, the engine's default).
  assert.deepEqual(rules.end(state, { seat: "b", now: T0 + 2 * DAY }), {});
  // Both began: the usual give-up too.
  const both = play(state, "b", { type: "begin" }, T0 + 40_000).state;
  assert.deepEqual(rules.end(both, { seat: "a", now: T0 + 2 * DAY }), {});
  // Partner A's round ran out on its own (phone away): it ended at the 80 s mark, and the day counts from there.
  const away = play(plant(18), "a", { type: "begin" }, T0).state;
  assert.deepEqual(rules.end(away, { seat: "a", now: T0 + ROUND_MS + DAY - 1 }), {});
  assert.equal(rules.end(away, { seat: "a", now: T0 + ROUND_MS + DAY }).ended, "unplayed");
  // Partner A began but found nothing, partner B never began: a draw at 0, not a win.
  let empty = play(plant(17), "a", { type: "begin" }, T0).state;
  empty = play(empty, "a", { type: "done" }, T0 + 5000).state;
  assert.equal(rules.end(empty, { seat: "a", now: T0 + 5000 + DAY }).winner, "draw");
});

test("the reveal leaves out gloomy words and prefers everyday ones; names aren't everyday words", () => {
  const state = plant(19);
  assert.ok(!state.secret.everyday.some((word) => ["alaska", "berlin", "anna", "lewis"].includes(word)));
  const gloomy = { ...state, secret: { ...state.secret, words: [...state.secret.words, "cancer", "naked", "killer"].sort(), everyday: [...state.secret.everyday, "cancer", "naked", "killer"] } };
  let end = play(gloomy, "a", { type: "begin" }).state;
  end = play(end, "a", { type: "done" }).state;
  end = play(end, "b", { type: "begin" }).state;
  end = play(end, "b", { type: "done" }).state;
  const missed = rules.view(end, "a", { done: true }).missed;
  for (const word of ["cancer", "naked", "killer"]) assert.ok(!missed.includes(word), word);
});

test("the clock: words count until begin + 80 s + 5 s grace, then time’s up", () => {
  let state = plant(9);
  const words = state.secret.words;
  state = play(state, "a", { type: "begin" }, T0).state;
  state = play(state, "a", { type: "words", words: [words[0]] }, T0 + ROUND_MS + GRACE_MS).state;
  assert.deepEqual(state.rounds.a.words, [words[0]], "the last moment of grace still counts");
  refused(state, "a", { type: "words", words: [words[1]] }, /time’s up/, T0 + ROUND_MS + GRACE_MS + 1);
  // Partner A's phone went to sleep: "done" afterwards still closes the round, at the 80 s mark.
  const { state: closed } = play(state, "a", { type: "done" }, T0 + 3_600_000);
  assert.equal(closed.rounds.a.ended, T0 + ROUND_MS);
  assert.equal(closed.rounds.a.ranOut, true);
  assert.deepEqual(closed.rounds.a.words, [words[0]]);
  refused(closed, "a", { type: "done" }, /played this garden/, T0 + 3_600_500);
});

test("settle: a round that ran out on its own is over, and that can finish the match", () => {
  let state = plant(10);
  state = play(state, "a", { type: "begin" }, T0).state;
  state = play(state, "a", { type: "words", words: state.secret.words.slice(0, 2) }, T0 + 1000).state;
  state = play(state, "b", { type: "begin" }, T0 + 10_000).state;
  state = play(state, "b", { type: "done" }, T0 + 30_000).state;
  assert.deepEqual(rules.turn(state), ["a"]);
  refused(state, "b", { type: "settle" }, /still growing/, T0 + ROUND_MS + GRACE_MS);
  const { state: settled, done } = play(state, "b", { type: "settle" }, T0 + ROUND_MS + GRACE_MS + 1);
  assert.equal(settled.rounds.a.ended, T0 + ROUND_MS);
  assert.equal(done.winner, "a");
  assert.deepEqual(done.scores, { a: scoreOf(state.secret.words.slice(0, 2)), b: 0 });
  // Partner A's own late arrival also settles it (partner A "begin" is refused, but a "done" finishes).
  const late = play(state, "a", { type: "done" }, T0 + 99_999_999);
  assert.equal(late.done.winner, "a");
});

test("secrets: their words, score and the garden's size stay hidden until both have played", () => {
  let state = plant(11);
  const words = state.secret.words;
  const hers = words.filter((word) => word.length >= 4).slice(0, 4);
  state = play(state, "a", { type: "begin" }).state;
  state = play(state, "a", { type: "words", words: hers }, T0 + 2000).state;
  for (const moment of ["playing", "played"]) {
    if (moment === "played") state = play(state, "a", { type: "done" }, T0 + 3000).state;
    const his = view(state, "b");
    const text = JSON.stringify(his);
    assert.equal(his.rounds.a.words, null);
    assert.equal(his.rounds.a.score, null);
    assert.equal(his.grid, null);
    for (const word of hers) assert.ok(!text.includes(`"${word}"`), `${moment}: ${word} doesn't leak`);
    assert.ok(!("secret" in his) && !("total" in his) && !("missed" in his));
    assert.equal(his.rounds.a.ended, moment === "played" ? true : null);
  }
  state = play(state, "b", { type: "begin" }, T0 + 4000).state;
  const playing = view(state, "b");
  assert.deepEqual(playing.grid, state.grid);
  assert.equal(playing.rounds.a.words, null, "still hidden during his own round");
  const herView = view(state, "a");
  assert.equal(herView.rounds.b.words, null);
  assert.ok(!JSON.stringify(herView).includes("secret"));
});

test("a whole match: words you both found score for both; the reveal shows everything", () => {
  let state = plant(12, 5);
  const words = state.secret.words;
  const shared = words.slice(0, 3);
  const hers = [...shared, words[3], words[4]];
  const his = [...shared, words[5]];
  state = play(state, "a", { type: "begin" }, T0).state;
  state = play(state, "b", { type: "begin" }, T0 + 500).state;
  assert.deepEqual(rules.turn(state), ["a", "b"]);
  state = play(state, "a", { type: "words", words: hers.slice(0, 2) }, T0 + 10_000).state;
  state = play(state, "b", { type: "words", words: his }, T0 + 12_000).state;
  state = play(state, "a", { type: "words", words: hers.slice(2) }, T0 + 40_000).state;
  state = play(state, "b", { type: "done" }, T0 + 80_500).state;
  const { state: end, done } = play(state, "a", { type: "done" }, T0 + 81_000);
  assert.deepEqual(done.scores, { a: scoreOf(hers), b: scoreOf(his) });
  assert.deepEqual(done.found, { a: 5, b: 4 });
  assert.equal(done.total, words.length);
  assert.equal(done.winner, scoreOf(hers) > scoreOf(his) ? "a" : scoreOf(hers) < scoreOf(his) ? "b" : "draw");
  assert.equal(end.rounds.a.ended, T0 + ROUND_MS, "a late done closes at the 80 s mark");
  const reveal = view(end, "b", true);
  assert.deepEqual(reveal.rounds.a.words, hers);
  assert.deepEqual(reveal.rounds.b.words, his);
  assert.equal(reveal.rounds.a.score, scoreOf(hers));
  assert.equal(reveal.total, words.length);
  assert.equal(reveal.missed.length, 6);
  const found = new Set([...hers, ...his]);
  assert.ok(reveal.missed.every((word) => !found.has(word) && words.includes(word)));
  // Everyday words first (SCOWL size 50), longest first among them.
  const everydayLeft = end.secret.everyday.filter((word) => !found.has(word));
  assert.ok(end.secret.everyday.length > 10, "a garden knows its everyday words");
  const shown = reveal.missed.filter((word) => end.secret.everyday.includes(word));
  assert.equal(shown.length, Math.min(6, everydayLeft.filter((word) => !(word.endsWith("s") && words.includes(word.slice(0, -1)))).length));
  assert.ok(shown.every((word, i) => i === 0 || shown[i - 1].length >= word.length), "longest first");
  for (const odd of ["soubise", "ouphe", "enserfs"]) assert.ok(!reveal.missed.includes(odd));
  assert.ok(!("secret" in reveal));
});

test("a draw is a draw", () => {
  let state = plant(13);
  for (const seat of ["a", "b"]) state = play(state, seat, { type: "begin" }).state;
  for (const seat of ["a", "b"]) state = play(state, seat, { type: "words", words: [state.secret.words[0]] }).state;
  state = play(state, "a", { type: "done" }).state;
  assert.equal(play(state, "b", { type: "done" }).done.winner, "draw");
});

test("notifications: nothing at planting; 'played their garden' to the other; the result", () => {
  let state = plant(14);
  assert.equal(rules.notify({ state, by: "a", to: "b", names: NAMES, what: "start" }), null);
  state = play(state, "a", { type: "begin" }).state;
  assert.equal(rules.notify({ state, by: "a", to: "b", names: NAMES, what: "move" }), undefined);
  state = play(state, "a", { type: "words", words: state.secret.words.slice(0, 14) }).state;
  state = play(state, "a", { type: "done" }).state;
  assert.deepEqual(rules.notify({ state, by: "a", to: "b", names: NAMES, what: "move" }), { title: "letter garden ♡", body: "Partner A played their garden: 14 words. your turn ♡" });
  // The engine sends any text the rules give, so only the move that closed partner A's round has one.
  const again = play(state, "b", { type: "begin" }).state;
  assert.equal(rules.notify({ state: again, by: "b", to: "a", names: NAMES, what: "move" }), undefined);
  state = play(again, "b", { type: "words", words: state.secret.words.slice(0, 2) }).state;
  assert.equal(rules.notify({ state, by: "b", to: "a", names: NAMES, what: "move" }), undefined);
  const { state: end, done } = play(state, "b", { type: "done" });
  const result = { ...done, coop: false };
  assert.match(rules.notify({ state: end, by: "b", to: "a", names: NAMES, what: "done", done: result }).body, /^you won \d+ to \d+ ✨/);
  const flipped = { ...result, winner: "b", scores: { a: 3, b: 9 } };
  assert.equal(rules.notify({ state: end, by: "b", to: "a", names: NAMES, what: "done", done: flipped }).body, "Partner B won 9 to 3 ♡ come see the garden");
  const empty = play(play(plant(15), "b", { type: "begin" }).state, "b", { type: "done" }).state;
  assert.equal(rules.notify({ state: empty, by: "b", to: "a", names: NAMES, what: "move" }).body, "Partner B played their garden. your turn ♡");
});

// ---------- through the real API ----------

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
const { eq } = await import("drizzle-orm");
const { client, raw, db } = await testDb();
const handlers = await import("../api/index.js");
const { default: app } = await import("../server/app.js");
app.onError((error) => {
  throw error;
});

function request(route, { method = "GET", auth, body } = {}) {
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
}
const json = async (response, status = 200) => {
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
};
const unlock = (seat) => bearer(seat);

test("through the API: a big garden, two rounds, the reveal and the score", async () => {
  const her = await unlock("a");
  const him = await unlock("b");
  const GAME = "letter-garden";
  const move = (auth, match, value, status = 200) => request(`me/duo/matches/${match.id}/move`, { method: "POST", auth, body: { version: match.version, move: value } }).then((r) => json(r, status));
  const started = await request(`me/duo/games/${GAME}/start`, { method: "POST", auth: her, body: { options: { size: 5 } } }).then((r) => json(r, 201));
  let match = started.match;
  assert.equal(match.view.size, 5);
  assert.equal(match.view.grid, null);
  assert.equal(match.turn, "both");
  assert.ok(!JSON.stringify(match).includes("secret"));

  match = await move(her, match, { type: "begin" });
  const grid = match.view.grid;
  assert.equal(grid.length, 25);
  const words = solve(grid, 5, lexicon());
  const hers = words.filter((word) => word.length >= 4).slice(0, 6);
  match = await move(her, match, { type: "words", words: hers.slice(0, 3) });
  // Concurrent: an old version still goes through (each only touches their own round).
  match = await move(her, { ...match, version: 0 }, { type: "words", words: hers.slice(3) });
  assert.deepEqual(match.view.rounds.a.words, hers);
  // A word the server's garden doesn't have is left out and named; the round goes on.
  match = await move(her, match, { type: "words", words: ["zzzz"] });
  assert.deepEqual(match.view.rounds.a.skipped, ["zzzz"]);
  assert.deepEqual(match.view.rounds.a.words, hers);
  match = await move(her, match, { type: "done" });
  assert.equal(match.turn, "b");

  let his = (await request(`me/duo/games/${GAME}`, { auth: him }).then((r) => json(r))).match;
  assert.equal(his.yourTurn, true);
  assert.equal(his.view.grid, null);
  assert.equal(his.view.rounds.a.words, null);
  assert.equal(his.view.rounds.a.ended, true);
  his = await move(him, his, { type: "begin" });
  const short = words.find((word) => word.length === 3 && !hers.includes(word));
  his = await move(him, his, { type: "words", words: [hers[0], ...(short ? [short] : [])] });
  his = await move(him, his, { type: "done" });
  assert.equal(his.status, "done");
  assert.equal(his.result.winner, "a");
  assert.deepEqual(his.view.rounds.a.words, hers);
  assert.equal(his.view.total, words.length, "the server's garden and the screen's word list agree");

  const after = await request(`me/duo/games/${GAME}`, { auth: him }).then((r) => json(r));
  assert.equal(after.stats.a, 1);
  const again = await request(`me/duo/games/${GAME}/start`, { method: "POST", auth: him, body: {} }).then((r) => json(r, 201));
  assert.equal(again.match.view.size, 4);

  // Partner B plays, partner A never starts: partner B can end it and keep partner B's garden (no give-up, the scores stand).
  let next = again.match;
  next = await move(him, next, { type: "begin" });
  const garden = solve(next.view.grid, 4, lexicon());
  next = await move(him, next, { type: "words", words: garden.slice(0, 3) });
  next = await move(him, next, { type: "done" });
  // Right after partner B's round, ending is still the usual give-up; a day later partner B keeps partner B's garden.
  const [row] = await db.select().from(schema.duoMatches).where(eq(schema.duoMatches.id, next.id));
  const aged = { ...row.state, rounds: { ...row.state.rounds, b: { ...row.state.rounds.b, ended: row.state.rounds.b.ended - 25 * 3600_000 } } };
  await db.update(schema.duoMatches).set({ state: aged }).where(eq(schema.duoMatches.id, next.id));
  const ended = await request(`me/duo/matches/${next.id}/end`, { method: "POST", auth: him, body: {} }).then((r) => json(r));
  assert.equal(ended.result.ended, "unplayed");
  assert.equal(ended.result.winner, "b");
  assert.deepEqual(ended.result.scores, { b: scoreOf(garden.slice(0, 3)), a: 0 });
  const herLook = await request(`me/duo/games/${GAME}`, { auth: her }).then((r) => json(r));
  assert.equal(herLook.match.view.rounds.b.words.length, 3, "the reveal shows his garden");
  await client.close();
});
