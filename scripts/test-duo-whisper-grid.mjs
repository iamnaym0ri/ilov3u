// whisper grid: the deal, every move and refusal, keys staying secret,
// winning, both ways of losing, and one game through the real API.
//   node --test scripts/test-duo-whisper-grid.mjs
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import rules, { deal } from "../shared/duo/whisper-grid.js";
import { DuoMoveError } from "../shared/duo/kit.js";
import { FAIR, FORMS, NOUNS, PARTS } from "../shared/duo/_words/nouns.js";
import { everydayIn } from "../shared/duo/_words/everyday.js";
import { lexicon } from "../shared/duo/_words/lexicon.js";
import { BLOOMS, CARDS, PETALS, TOTAL_BLOOMS, cleanClue, clueClash, clueShape, stem } from "../shared/duo/_words/whisper.js";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";
import { bearer } from "./test-support/session.mjs";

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
const NAMES = { a: "Partner A", b: "Partner B" };
const begin = (seed = 1, first = "a") => rules.setup({ first, starter: first, rng: seeded(seed), now: 0, options: {} });
const play = (state, seat, move) => rules.move(state, { seat, move, rng: seeded(2), now: 0 });
const refused = (state, seat, move, pattern) => assert.throws(() => play(state, seat, move), (error) => error instanceof DuoMoveError && pattern.test(error.message));
const other = (seat) => (seat === "a" ? "b" : "a");
const marks = (state, seat, mark) => [...state.private[seat].key].flatMap((m, at) => (m === mark ? [at] : []));
/** A fair clue for this board: a word from the list that clashes with no card. */
const CHECK = { everyday: everydayIn(lexicon()), parts: PARTS, forms: FORMS, fair: FAIR };
const clueFor = (state, n = 0) => ["picnic", "sleepy", "cosy", "sparkly", "breakfast", "holiday", "winter", "pocket"].filter((word) => !clueClash(word, state.cards, CHECK))[n];

test("the nouns: about 400, short, plain, different", () => {
  assert.ok(NOUNS.length >= 380 && NOUNS.length <= 460, `${NOUNS.length}`);
  assert.equal(new Set(NOUNS).size, NOUNS.length);
  for (const noun of NOUNS) assert.match(noun, /^[a-z]{2,9}$/, noun);
});

test("the deal: 25 different cards, none inside another; 8 blooms and 2 thorns each; 13 to find", () => {
  for (let seed = 1; seed <= 200; seed += 1) {
    const { cards, keys } = deal(seeded(seed));
    assert.equal(cards.length, CARDS);
    assert.equal(new Set(cards).size, CARDS);
    for (const a of cards) for (const b of cards) if (a !== b) assert.ok(!a.includes(b) && stem(a) !== stem(b), `${a} / ${b}`);
    const count = (key, mark) => [...key].filter((m) => m === mark).length;
    for (const key of Object.values(keys)) {
      assert.equal(key.length, CARDS);
      assert.equal(count(key, "b"), BLOOMS);
      assert.equal(count(key, "t"), 2);
    }
    const blooms = [...Array(CARDS).keys()].filter((at) => keys.a[at] === "b" || keys.b[at] === "b");
    assert.equal(blooms.length, TOTAL_BLOOMS);
    const bothThorn = [...Array(CARDS).keys()].filter((at) => keys.a[at] === "t" && keys.b[at] === "t");
    assert.equal(bothThorn.length, 1);
    // Each one's other thorn is a bloom the other one needs found.
    for (const [mine, theirs] of [[keys.a, keys.b], [keys.b, keys.a]]) {
      const lone = [...Array(CARDS).keys()].find((at) => mine[at] === "t" && theirs[at] !== "t");
      assert.equal(theirs[lone], "b");
    }
  }
});

test("clues: one word, not a card, its plural, another form, or a compound's part", () => {
  const cards = ["cupcake", "fish", "rose", "sun", "pig", "kitten", "cat", "chick", "duckling", "pony", "owl"];
  const isWord = lexicon().has;
  const clash = (clue, list = cards) => clueClash(cleanClue(clue), list, CHECK);
  for (const [clue, card] of [["cupcake", "cupcake"], ["Cupcakes", "cupcake"], ["cup", "cupcake"], ["cake", "cupcake"], ["cakes", "cupcake"], ["goldfish", "fish"], ["fishes", "fish"], ["roses", "rose"], ["rosy", "rose"], ["sunny", "sun"], ["piglet", "pig"], ["kittens", "kitten"], ["cats", "cat"], ["duck", "duckling"], ["ponies", "pony"], ["sun-hat", "sun"], ["piggy-back", "pig"], ["owlet", "owl"]])
    assert.equal(clash(clue), card, `${clue} gives away ${card}`);
  // Plurals that don't just add an s.
  for (const [clue, card] of [["mice", "mouse"], ["geese", "goose"], ["leaves", "leaf"], ["wolves", "wolf"], ["scarves", "scarf"], ["cacti", "cactus"], ["octopi", "octopus"], ["snowmen", "snowman"]])
    assert.equal(clash(clue, [card]), card, `${clue} gives away ${card}`);
  // The plural (or a form) of a compound card's part.
  for (const [clue, card] of [["cones", "pinecone"], ["cakes", "cupcake"], ["cups", "teacup"], ["shells", "seashell"], ["stars", "starfish"], ["flowers", "sunflower"], ["pots", "teapot"], ["snowy", "snowman"]])
    assert.equal(clash(clue, [card]), card, `${clue} gives away ${card}`);
  // A card that only spells two words by chance keeps every clue fair (the screen can say so too).
  for (const [clue, card] of [["key", "monkey"], ["win", "window"], ["her", "feather"], ["den", "garden"], ["kit", "kitten"], ["ten", "kitten"], ["net", "magnet"], ["ace", "palace"], ["pal", "palace"], ["car", "carrot"], ["rot", "carrot"]])
    assert.equal(clash(clue, [card]), null, `${clue} is fair with ${card}`);
  for (const clue of ["prose", "scatter", "chicken", "category", "sparkly", "summer", "hide-and-seek", "café", "naïve"]) assert.equal(clash(clue), null, `${clue} is fair`);
  // Every compound card's parts are real words, and the parts list only names cards that exist.
  for (const [card, parts] of Object.entries(PARTS)) {
    assert.ok(NOUNS.includes(card), card);
    for (const part of parts) assert.ok(isWord(part) || part === "coco", `${card}: ${part}`);
  }
  assert.equal(clueClash("goldfish", ["fish"], { parts: PARTS }), null, "without the word list, compounds of a card can't be told");
  assert.equal(clueClash("cups", ["teacup"], { parts: PARTS }), "teacup", "a card's own parts need no word list");
  assert.equal(clueShape(cleanClue("  Picnic ")), null);
  assert.equal(cleanClue("S’more"), "s'more");
  assert.equal(cleanClue("Café"), "cafe");
  assert.equal(cleanClue("naïve"), "naive");
  assert.equal(clueShape("s'more"), null);
  for (const [raw, why] of [["", /one word/], ["two words", /one word/], ["picnic2", /letters only/], ["☆", /letters only/], ["a", /longer/], ["x".repeat(21), /shorter/]]) assert.match(clueShape(cleanClue(raw)), why, raw);
});

test("clues: everyday words that only look like a card's form or a compound stay fair", () => {
  const fair = (clue, card) => assert.equal(clueClash(cleanClue(clue), [card], CHECK), null, `${clue} is fair with ${card}`);
  const gives = (clue, card) => assert.equal(clueClash(cleanClue(clue), [card], CHECK), card, `${clue} gives away ${card}`);
  // No "-et" ending any more (owlet is listed on its own).
  for (const [clue, card] of [["rock", "rocket"], ["plan", "planet"], ["jack", "jacket"], ["blank", "blanket"], ["tick", "ticket"], ["trump", "trumpet"], ["buck", "bucket"], ["bask", "basket"], ["helm", "helmet"], ["lock", "locket"], ["socket", "sock"], ["ballet", "ball"], ["cabinet", "cabin"], ["cornet", "corn"], ["plummet", "plum"]]) fair(clue, card);
  gives("owlet", "owl");
  gives("owlets", "owl");
  // Short words: no silent-e or -y guesses (seed and seer aren't "see", poppy isn't "pop", lad isn't "lady").
  for (const [clue, card] of [["seed", "seesaw"], ["seer", "seesaw"], ["poppy", "popcorn"], ["lad", "ladybug"], ["busy", "bus"], ["carry", "car"], ["beer", "bee"], ["pier", "pie"], ["pantry", "pancake"], ["pop", "poppy"]]) fair(clue, card);
  // Compounds need an everyday leftover, and a longer one next to a short card.
  for (const [clue, card] of [["cartoon", "car"], ["started", "star"], ["pigeon", "pig"], ["important", "ant"], ["pleasant", "ant"], ["carpet", "car"], ["belly", "bell"], ["corner", "corn"]]) fair(clue, card);
  for (const [clue, card] of [["goldfish", "fish"], ["bedroom", "bed"], ["catfish", "cat"], ["beehive", "bee"], ["anteater", "ant"], ["honeybee", "honey"], ["sunny", "sun"], ["piglet", "pig"], ["pig", "piglet"], ["doggy", "dog"], ["pup", "puppy"], ["rosy", "rose"], ["snowy", "snow"], ["cloudy", "cloud"]]) gives(clue, card);
});

test("a clue: only the whisperer, only when it's time, a fair word and a sensible number", () => {
  const state = begin(3, "a");
  assert.equal(rules.turn(state), "a");
  const fair = clueFor(state);
  refused(state, "b", { type: "clue", word: fair, count: 1 }, /their turn to whisper/);
  refused(state, "a", { type: "clue", word: state.cards[4], count: 1 }, /too close/);
  refused(state, "a", { type: "clue", word: `${state.cards[4]}s`, count: 1 }, /too close/);
  refused(state, "a", { type: "clue", word: "two words", count: 1 }, /one word/);
  refused(state, "a", { type: "clue", word: "", count: 1 }, /one word/);
  refused(state, "a", { type: "clue", word: fair, count: 0 }, /1 to 8/);
  refused(state, "a", { type: "clue", word: fair, count: 9 }, /1 to 8/);
  refused(state, "a", { type: "clue", word: fair, count: 1.5 }, /1 to 8/);
  refused(state, "a", { type: "clue", word: fair }, /1 to 8/);
  refused(state, "a", { type: "clue", word: fair, count: "2" }, /1 to 8/);
  refused(state, "a", { type: "clue", word: fair, count: [2] }, /1 to 8/);
  refused(state, "a", { type: "guess", at: 0 }, /wait for a whisper/);
  refused(state, "a", { type: "stop" }, /wait for a whisper/);
  refused(state, "a", { type: "wink" }, /isn’t a whisper grid move/);
  refused(state, "a", null, /isn’t a whisper grid move/);
  const { state: next } = play(state, "a", { type: "clue", word: ` ${fair.toUpperCase()} `, count: 2 });
  assert.deepEqual(next.clue, { word: fair, count: 2 });
  assert.equal(next.phase, "guess");
  assert.equal(rules.turn(next), "b");
  refused(next, "a", { type: "clue", word: fair, count: 1 }, /waiting to be guessed/);
});

test("guessing: blooms keep going, a leaf ends the turn (a petal falls, seats swap), stop after one", () => {
  let state = begin(4, "a");
  state = play(state, "a", { type: "clue", word: clueFor(state), count: 2 }).state;
  refused(state, "a", { type: "guess", at: 0 }, /partner is guessing/);
  refused(state, "b", { type: "stop" }, /at least one/);
  refused(state, "b", { type: "guess", at: 25 }, /pick a card/);
  refused(state, "b", { type: "guess", at: -1 }, /pick a card/);
  refused(state, "b", { type: "guess", at: "x" }, /pick a card/);
  // Nothing that merely turns into 0 counts as card 0.
  for (const at of [null, "", [], "0", false, undefined]) refused(state, "b", { type: "guess", at }, /pick a card/);
  const [bloom, bloom2] = marks(state, "a", "b");
  state = play(state, "b", { type: "guess", at: bloom }).state;
  assert.equal(state.bloomed[bloom], "a");
  assert.equal(state.phase, "guess", "a bloom: keep going");
  refused(state, "b", { type: "guess", at: bloom }, /already blooming/);
  state = play(state, "b", { type: "guess", at: bloom2 }).state;
  const leaf = marks(state, "a", "n")[0];
  const after = play(state, "b", { type: "guess", at: leaf }).state;
  assert.equal(after.petals, PETALS - 1);
  assert.equal(after.phase, "clue");
  assert.equal(after.giver, "b", "seats swap");
  assert.deepEqual(after.tried.a, [leaf]);
  assert.deepEqual(after.turns[0].picks.map((pick) => pick.hit), ["bloom", "bloom", "leaf"]);
  assert.equal(after.turns[0].ended, "leaf");
  // Stopping after a pick ends the turn the same way.
  const stopped = play(state, "b", { type: "stop" }).state;
  assert.equal(stopped.petals, PETALS - 1);
  assert.equal(stopped.giver, "b");
  assert.equal(stopped.turns[0].ended, "stop");
  // A card that was a leaf on partner A's key can't be picked again for partner A's clues.
  let back = play(after, "b", { type: "clue", word: clueFor(after), count: 1 }).state;
  back = play(back, "a", { type: "guess", at: marks(back, "b", "n").find((at) => !back.bloomed[at]) }).state;
  back = play(back, "a", { type: "clue", word: clueFor(back, 1), count: 1 }).state;
  refused(back, "b", { type: "guess", at: leaf }, /a leaf on this key/);
});

test("a thorn on the whisperer's key loses at once (a thorn on the guesser's own key doesn't)", () => {
  let state = begin(5, "a");
  state = play(state, "a", { type: "clue", word: clueFor(state), count: 1 }).state;
  const herLoneThorn = marks(state, "a", "t").find((at) => state.private.b.key[at] !== "t");
  const { state: lost, done } = play(state, "b", { type: "guess", at: herLoneThorn });
  assert.deepEqual(done, { won: false, thorn: herLoneThorn, found: 0, total: TOTAL_BLOOMS });
  assert.equal(lost.phase, "over");
  assert.equal(rules.turn(lost), null);
  // Partner B's own lone thorn is one of partner A's blooms: picking it on partner A's clue is a bloom.
  const hisLoneThorn = marks(state, "b", "t").find((at) => state.private.a.key[at] !== "t");
  assert.equal(play(state, "b", { type: "guess", at: hisLoneThorn }).state.bloomed[hisLoneThorn], "a");
});

test("a whole game won: every bloom on both keys, petals left are the score", () => {
  let state = begin(6, "b");
  let turns = 0;
  for (let guard = 0; guard < 40 && state.phase !== "over"; guard += 1) {
    const giver = state.giver;
    const left = marks(state, giver, "b").filter((at) => !state.bloomed[at]);
    state = play(state, giver, { type: "clue", word: clueFor(state, turns % 3), count: left.length }).state;
    let outcome;
    for (const at of left) {
      outcome = play(state, other(giver), { type: "guess", at });
      state = outcome.state;
    }
    turns += 1;
    if (outcome.done) {
      assert.deepEqual(outcome.done, { won: true, score: PETALS - turns + 1, found: TOTAL_BLOOMS, total: TOTAL_BLOOMS });
      break;
    }
    // Clearing a key ends the turn by itself.
    assert.equal(state.phase, "clue");
    assert.equal(state.turns.at(-1).ended, "cleared");
  }
  assert.equal(state.phase, "over");
  assert.equal(turns, 2, "two careful whispers find everything");
  assert.equal(state.bloomed.filter(Boolean).length, TOTAL_BLOOMS);
  // After partner A's key is cleared partner B keeps whispering (partner A has nothing left to whisper about).
});

test("when one key is all found, the other whispers every turn", () => {
  let state = begin(7, "a");
  // Partner A's blooms, the ones on both keys first, so the last is partner A's alone.
  const shared = (at) => state.private.b.key[at] === "b";
  const hers = marks(state, "a", "b").sort((a, b) => shared(b) - shared(a));
  state = play(state, "a", { type: "clue", word: clueFor(state), count: 8 }).state;
  for (const at of hers.slice(0, -1)) state = play(state, "b", { type: "guess", at }).state;
  // Partner B's last guess for partner A: a leaf. Now Partner B whispers…
  state = play(state, "b", { type: "guess", at: marks(state, "a", "n").find((at) => state.private.b.key[at] === "n") }).state;
  assert.equal(state.giver, "b");
  // …partner A finds all of partner B's that are left; partner B's key is cleared, the turn ends, and it's partner A's turn again.
  state = play(state, "b", { type: "clue", word: clueFor(state), count: 1 }).state;
  const hisLeft = marks(state, "b", "b").filter((at) => !state.bloomed[at]);
  for (const at of hisLeft) state = play(state, "a", { type: "guess", at }).state;
  assert.equal(state.giver, "a");
  assert.equal(state.phase, "clue");
  assert.equal(state.turns.at(-1).ended, "cleared");
  const last = hers.at(-1);
  assert.ok(!state.bloomed[last]);
  // Partner A has one left; give it, partner B finds it, and that's every bloom.
  state = play(state, "a", { type: "clue", word: clueFor(state), count: 1 }).state;
  const { done } = play(state, "b", { type: "guess", at: last });
  assert.equal(done.won, true);
  assert.equal(done.score, PETALS - 2);
});

test("out of petals: ten turns without finding everything is a gentle loss", () => {
  let state = begin(8, "a");
  let result;
  for (let turn = 0; turn < PETALS; turn += 1) {
    const giver = state.giver;
    state = play(state, giver, { type: "clue", word: clueFor(state), count: 1 }).state;
    const guess = other(giver);
    const leaf = marks(state, giver, "n").find((at) => !state.bloomed[at] && !state.tried[giver].includes(at));
    result = play(state, guess, { type: "guess", at: leaf });
    state = result.state;
  }
  assert.deepEqual(result.done, { won: false, found: 0, total: TOTAL_BLOOMS, out: true });
  assert.equal(state.petals, 0);
  assert.equal(rules.turn(state), null);
  assert.deepEqual(rules.end(state), { found: 0, total: TOTAL_BLOOMS });
});

test("secrets: only your own key until the game is over, then both", () => {
  let state = begin(9, "a");
  for (const seat of ["a", "b"]) {
    const seen = rules.view(state, seat, { done: false });
    const text = JSON.stringify(seen);
    assert.equal(seen.mine, state.private[seat].key);
    assert.equal(seen.keys, null);
    assert.ok(!("private" in seen));
    assert.ok(!text.includes(state.private[other(seat)].key), "their key never shows");
  }
  state = play(state, "a", { type: "clue", word: clueFor(state), count: 1 }).state;
  assert.ok(!JSON.stringify(rules.view(state, "b", { done: false })).includes(state.private.a.key));
  const thorn = marks(state, "a", "t")[0];
  const { state: over } = play(state, "b", { type: "guess", at: thorn });
  const end = rules.view(over, "b", { done: true });
  assert.deepEqual(end.keys, { a: state.private.a.key, b: state.private.b.key });
});

test("notifications: the whisper itself, the turn coming back, and the ending", () => {
  let state = begin(10, "a");
  assert.equal(rules.notify({ state, by: "a", to: "b", names: NAMES, what: "start" }), null, "she whispers first: no need to wake him yet");
  assert.deepEqual(rules.notify({ state, by: "b", to: "a", names: NAMES, what: "start" }), { title: "whisper grid ♡", body: "Partner B wants to play ♡ you whisper first" });
  const word = clueFor(state);
  state = play(state, "a", { type: "clue", word, count: 2 }).state;
  // Partner A's first whisper carries the invite (the engine held the "wants to play" back for it).
  assert.deepEqual(rules.notify({ state, by: "a", to: "b", names: NAMES, what: "move" }), { title: "Partner A wants to play whisper grid ♡", body: `they whispered “${word}” · 2 · your guess ♡` });
  // Picks don't buzz anyone (the engine sends whatever text the rules give, so they give none).
  const bloom = marks(state, "a", "b")[0];
  const picked = play(state, "b", { type: "guess", at: bloom }).state;
  assert.equal(rules.notify({ state: picked, by: "b", to: "a", names: NAMES, what: "move" }), undefined);
  // Partner B ends partner B's turn: now it's partner B's to whisper, and partner A has nothing to do: no text for partner A.
  let turn = play(picked, "b", { type: "stop" }).state;
  assert.equal(rules.notify({ state: turn, by: "b", to: "a", names: NAMES, what: "move" }), undefined);
  const word2 = clueFor(turn, 1);
  turn = play(turn, "b", { type: "clue", word: word2, count: 1 }).state;
  assert.deepEqual(rules.notify({ state: turn, by: "b", to: "a", names: NAMES, what: "move" }), { title: "whisper grid ♡", body: `Partner B whispered “${word2}” · 1 ♡` });
  const names = { ...NAMES };
  const won = { won: true, score: 1, found: 13, total: 13 };
  assert.equal(rules.notify({ state, by: "b", to: "a", names, what: "done", done: won }).body, "you found every bloom together ♡ 1 petal left");
  assert.match(rules.notify({ state, by: "b", to: "a", names, what: "done", done: { won: false, thorn: 3, found: 4, total: 13 } }).body, /a thorn/);
  assert.match(rules.notify({ state, by: "b", to: "a", names, what: "done", done: { won: false, out: true, found: 9, total: 13 } }).body, /out of petals: 9 of 13/);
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

test("through the API: whisper, guess, the turn swaps, a thorn ends it, both keys revealed", async () => {
  const cookies = { a: await unlock("a"), b: await unlock("b") };
  const GAME = "whisper-grid";
  const look = (seat) => request(`me/duo/games/${GAME}`, { auth: cookies[seat] }).then((r) => json(r));
  const move = (seat, match, value, status = 200) => request(`me/duo/matches/${match.id}/move`, { method: "POST", auth: cookies[seat], body: { version: match.version, move: value } }).then((r) => json(r, status));
  const started = await request(`me/duo/games/${GAME}/start`, { method: "POST", auth: cookies.a, body: {} }).then((r) => json(r, 201));
  let match = started.match;
  assert.equal(match.turn, "a");
  const herKey = match.view.mine;
  const his = await look("b");
  assert.notEqual(his.match.view.mine, herKey);
  assert.ok(!JSON.stringify(his).includes(herKey), "her key never reaches his phone");
  const clash = await move("a", match, { type: "clue", word: match.view.cards[0], count: 1 }, 400);
  assert.match(clash.message, /too close/);
  const word = clueFor({ cards: match.view.cards });
  match = await move("a", match, { type: "clue", word, count: 1 });
  assert.equal(match.turn, "b");
  const stale = await move("b", { ...match, version: 0 }, { type: "guess", at: 0 }, 409);
  assert.equal(stale.match.version, match.version);
  const bloom = [...herKey].findIndex((mark) => mark === "b");
  let seen = (await look("b")).match;
  seen = await move("b", seen, { type: "guess", at: bloom });
  assert.equal(seen.view.bloomed[bloom], "a");
  seen = await move("b", seen, { type: "stop" });
  assert.equal(seen.turn, "b", "Partner B whispers next");
  assert.equal(seen.view.petals, PETALS - 1);
  seen = await move("b", seen, { type: "clue", word: clueFor({ cards: seen.view.cards }, 1), count: 1 });
  const hisKey = seen.view.mine;
  // The thorn on both keys (partner B's other one is one of partner A's blooms, maybe already found).
  const thorn = [...hisKey].findIndex((mark, at) => mark === "t" && herKey[at] === "t");
  let hers = (await look("a")).match;
  hers = await move("a", hers, { type: "guess", at: thorn });
  assert.equal(hers.status, "done");
  assert.equal(hers.result.won, false);
  assert.equal(hers.result.coop, true);
  assert.deepEqual(hers.view.keys, { a: herKey, b: hisKey });
  const after = await look("b");
  assert.equal(after.stats.played, 1);
  assert.equal(after.stats.best, null, "a lost game sets no best");
  await client.close();
});
