// whisper grid (phase 7b's redesign: a 4×6 garden of pairs): the deal, every move and refusal,
// keys staying secret, winning, running out of dew, and one game through the real API.
//   node --test scripts/test-duo-whisper-grid.mjs
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { randomBytes, randomUUID } from "node:crypto";
import rules, { deal, whisperProblem } from "../shared/duo/whisper-grid.js";
import { sealedPart } from "./test-support/sealed-parts.mjs";
import { DuoMoveError } from "../shared/duo/kit.js";
import { FAIR, FORMS, NOUNS, PARTS } from "../shared/duo/_words/nouns.js";
import { everydayIn } from "../shared/duo/_words/everyday.js";
import { lexicon } from "../shared/duo/_words/lexicon.js";
import { CARDS, COLUMNS, DEW, PAIRS, ROWS, TOTAL_PAIRS, WEEDS, cleanClue, clueClash, clueShape, stem } from "../shared/duo/_words/whisper.js";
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
/** The two cards of `seat`'s pair `pair` (1–3). */
const pairOf = (state, seat, pair) => marks(state, seat, String(pair));
const whisper = (state) => play(state, state.giver, { type: "clue", item: randomUUID() }).state;
const clueFor = (state, n = 0) => ["picnic", "sleepy", "cosy", "sparkly", "breakfast", "holiday", "winter", "pocket"].filter((word) => !clueClash(word, state.cards, CHECK))[n];

test("the nouns: about 400, short, plain, different", () => {
  assert.ok(NOUNS.length >= 380 && NOUNS.length <= 460, `${NOUNS.length}`);
  assert.equal(new Set(NOUNS).size, NOUNS.length);
  for (const noun of NOUNS) assert.match(noun, /^[a-z]{2,9}$/, noun);
});

test("the garden: 4×6, 24 different cards, none inside another; three pairs and two weeds on each key, no card on both", () => {
  assert.equal(ROWS * COLUMNS, CARDS);
  assert.equal(CARDS, 24);
  for (let seed = 1; seed <= 60; seed += 1) {
    const { cards, keys } = deal(seeded(seed));
    assert.equal(cards.length, 24);
    assert.equal(new Set(cards).size, 24);
    for (const card of cards) for (const other of cards) if (card !== other) assert.ok(!card.includes(other), `${card} hides ${other}`);
    for (const seat of ["a", "b"]) {
      assert.equal(keys[seat].length, 24);
      for (let pair = 1; pair <= PAIRS; pair += 1) assert.equal([...keys[seat]].filter((m) => m === String(pair)).length, 2);
      assert.equal([...keys[seat]].filter((m) => m === "w").length, WEEDS);
    }
    // The keys never share a card: 12 pair cards and 4 weeds between them, 8 cards of soil.
    const marked = (seat) => [...keys[seat]].flatMap((m, at) => (m === "." ? [] : [at]));
    assert.equal(marked("a").filter((at) => marked("b").includes(at)).length, 0);
    assert.equal([...keys.a].filter((m, at) => m === "." && keys.b[at] === ".").length, 8);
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

test("a whisper: only the whisperer, sealed, and no number (it always means two cards)", () => {
  const state = begin(3, "a");
  assert.equal(rules.turn(state), "a");
  assert.equal(state.dew, DEW);
  const fair = clueFor(state);
  refused(state, "b", { type: "clue", item: randomUUID() }, /their turn to whisper/);
  assert.match(whisperProblem(state.cards[4], state.cards), /too close/);
  assert.match(whisperProblem(`${state.cards[4]}s`, state.cards), /too close/);
  assert.match(whisperProblem("two words", state.cards), /one word/);
  assert.match(whisperProblem("", state.cards), /one word/);
  assert.equal(whisperProblem(` ${fair.toUpperCase()} `, state.cards), "");
  refused(state, "a", { type: "clue", word: fair }, /sealed/);
  refused(state, "a", { type: "plant", at: [0, 1] }, /wait for a whisper/);
  refused(state, "a", { type: "guess", at: 0 }, /isn’t a whisper grid move/);
  refused(state, "a", { type: "stop" }, /isn’t a whisper grid move/);
  refused(state, "a", null, /isn’t a whisper grid move/);
  const item = randomUUID();
  const { state: next } = play(state, "a", { type: "clue", item, count: 3 });
  assert.deepEqual(next.clue, { item }, "a number sent along is ignored: a whisper means a pair");
  assert.equal(next.phase, "plant");
  assert.equal(rules.turn(next), "b");
  refused(next, "a", { type: "clue", item: randomUUID() }, /waiting to be planted/);
});

test("planting: two cards together; a pair blooms, otherwise only how many halves; a weed takes a second drop; roles swap", () => {
  const state = whisper(begin(5, "a"));
  refused(state, "a", { type: "plant", at: [0, 1] }, /partner is planting/);
  refused(state, "b", { type: "plant", at: [0] }, /two cards/);
  refused(state, "b", { type: "plant", at: [0, 1, 2] }, /two cards/);
  refused(state, "b", { type: "plant", at: [3, 3] }, /two different/);
  refused(state, "b", { type: "plant", at: [0, 24] }, /pick a card/);
  refused(state, "b", { type: "plant", at: 4 }, /two cards/);
  // Her pair 1: both cards bloom, and it says so.
  const [p, q] = pairOf(state, "a", 1);
  const bloomed = play(state, "b", { type: "plant", at: [p, q] }).state;
  assert.equal(bloomed.bloomed[p], "a");
  assert.equal(bloomed.bloomed[q], "a");
  assert.deepEqual(bloomed.turns.at(-1), { giver: "a", item: state.clue.item, at: [p, q], bloom: true, halves: 2, weeds: 0 });
  assert.equal(bloomed.dew, DEW - 1);
  assert.equal(bloomed.giver, "b", "Partner B whispers next");
  assert.equal(bloomed.phase, "clue");
  // Two halves of different pairs: no bloom, "2 halves", and never which.
  const halves = play(state, "b", { type: "plant", at: [pairOf(state, "a", 1)[0], pairOf(state, "a", 2)[0]] }).state;
  assert.equal(halves.bloomed.filter(Boolean).length, 0);
  assert.deepEqual(halves.turns.at(-1).halves, 2);
  assert.equal(halves.turns.at(-1).bloom, false);
  // A half and a weed: one half, a weed pulled, two drops gone.
  const [weed] = marks(state, "a", "w");
  const weedy = play(state, "b", { type: "plant", at: [pairOf(state, "a", 3)[0], weed] }).state;
  assert.equal(weedy.turns.at(-1).halves, 1);
  assert.equal(weedy.turns.at(-1).weeds, 1);
  assert.equal(weedy.pulled[weed], "a");
  assert.equal(weedy.dew, DEW - 2);
  // A pulled weed and a bloomed card can't be planted again.
  const next = whisper(bloomed);
  refused(next, "a", { type: "plant", at: [p, marks(next, "b", "1")[0]] }, /already blooming/);
  const nextWeedy = whisper(weedy);
  refused(nextWeedy, "a", { type: "plant", at: [weed, marks(nextWeedy, "b", "1")[0]] }, /was a weed/);
  // Plain soil on her key (one of his pairs, say): nothing.
  const soil = play(state, "b", { type: "plant", at: pairOf(state, "b", 1) }).state;
  assert.equal(soil.turns.at(-1).halves, 0);
  assert.equal(soil.bloomed.filter(Boolean).length, 0, "his own pair, planted on her whisper, doesn't bloom");
});

test("a whole garden: all six pairs bloom; the dew left is the score", () => {
  let state = begin(11, "a");
  let whispers = 0;
  const left = { a: [1, 2, 3], b: [1, 2, 3] };
  while (state.phase !== "over") {
    const giver = state.giver;
    state = whisper(state);
    whispers += 1;
    const pair = left[giver].shift();
    const outcome = play(state, other(giver), { type: "plant", at: pairOf(state, giver, pair) });
    state = outcome.state;
    if (outcome.done) {
      assert.deepEqual(outcome.done, { won: true, score: DEW - whispers, found: TOTAL_PAIRS, total: TOTAL_PAIRS });
      assert.equal(rules.turn(state), null);
    }
  }
  assert.equal(whispers, TOTAL_PAIRS);
  assert.equal(state.bloomed.filter(Boolean).length, 12);
  assert.deepEqual(rules.end(state), { found: TOTAL_PAIRS, total: TOTAL_PAIRS });
});

test("when one key's pairs have all bloomed, the other whispers every turn", () => {
  let state = begin(12, "a");
  for (const pair of [1, 2, 3]) {
    // Partner A's pairs, each found; Partner B's whispers in between miss.
    state = whisper(state);
    state = play(state, "b", { type: "plant", at: pairOf(state, "a", pair) }).state;
    if (pair < 3) {
      assert.equal(state.giver, "b");
      state = whisper(state);
      state = play(state, "a", { type: "plant", at: marks(state, "b", ".").filter((at) => state.private.a.key[at] === ".").slice(0, 2) }).state;
      assert.equal(state.giver, "a");
    }
  }
  assert.equal(state.giver, "b");
  state = whisper(state);
  state = play(state, "a", { type: "plant", at: marks(state, "b", ".").filter((at) => state.private.a.key[at] === ".").slice(0, 2) }).state;
  assert.equal(state.giver, "b", "Partner A has nothing left to whisper");
});

test("out of dew: a gentle loss, with the pairs found counted", () => {
  let state = begin(13, "a");
  let outcome;
  for (let turn = 0; turn < DEW; turn += 1) {
    state = whisper(state);
    const soil = marks(state, state.giver, ".").filter((at) => !state.bloomed[at] && !state.pulled[at]);
    outcome = play(state, other(state.giver), { type: "plant", at: soil.slice(0, 2) });
    state = outcome.state;
    if (outcome.done) break;
  }
  assert.deepEqual(outcome.done, { won: false, found: 0, total: TOTAL_PAIRS, out: true });
  assert.equal(state.dew, 0);
  assert.deepEqual(rules.end(state), { found: 0, total: TOTAL_PAIRS });
});

test("secrets: only your own key until the game is over, then both", () => {
  let state = begin(9, "a");
  for (const seat of ["a", "b"]) {
    const seen = rules.view(state, seat, { done: false });
    assert.equal(seen.mine, state.private[seat].key);
    assert.equal(seen.keys, null);
    assert.ok(!("private" in seen));
    assert.ok(!JSON.stringify(seen).includes(state.private[other(seat)].key), "their key never shows");
  }
  state = whisper(state);
  assert.ok(!JSON.stringify(rules.view(state, "b", { done: false })).includes(state.private.a.key));
  const end = rules.view(state, "b", { done: true });
  assert.deepEqual(end.keys, { a: state.private.a.key, b: state.private.b.key });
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

test("through the API: whisper, plant, a pair blooms, the turn swaps, given up; both keys revealed", async () => {
  const cookies = { a: await unlock("a"), b: await unlock("b") };
  const GAME = "whisper-grid";
  const look = (seat) => request(`me/duo/games/${GAME}`, { auth: cookies[seat] }).then((r) => json(r));
  const move = (seat, match, value, status = 200) => request(`me/duo/matches/${match.id}/move`, { method: "POST", auth: cookies[seat], body: { version: match.version, move: value } }).then((r) => json(r, status));
  const started = await request(`me/duo/games/${GAME}/start`, { method: "POST", auth: cookies.a, body: {} }).then((r) => json(r, 201));
  let match = started.match;
  assert.equal(match.turn, "a");
  assert.equal(match.view.cards.length, 24);
  const herKey = match.view.mine;
  const his = await look("b");
  assert.notEqual(his.match.view.mine, herKey);
  assert.ok(!JSON.stringify(his).includes(herKey), "her key never reaches his phone");
  const plain = await move("a", match, { type: "clue", word: clueFor({ cards: match.view.cards }) }, 400);
  assert.match(plain.message, /sealed/);
  await move("a", match, { type: "clue", item: await sealedPart(db, SEEDED_USERS.b) }, 409);
  match = await move("a", match, { type: "clue", item: await sealedPart(db, SEEDED_USERS.a) });
  assert.equal(match.turn, "b");
  const stale = await move("b", { ...match, version: 0 }, { type: "plant", at: [0, 1] }, 409);
  assert.equal(stale.match.version, match.version);
  const pair = [...herKey].flatMap((mark, at) => (mark === "2" ? [at] : []));
  let seen = (await look("b")).match;
  seen = await move("b", seen, { type: "plant", at: pair });
  assert.equal(seen.view.bloomed[pair[0]], "a");
  assert.equal(seen.turn, "b", "Partner B whispers next");
  assert.equal(seen.view.dew, DEW - 1);
  const ended = await request(`me/duo/matches/${seen.id}/end`, { method: "POST", auth: cookies.b, body: {} }).then((r) => json(r));
  assert.equal(ended.status, "done");
  assert.equal(ended.result.ended, "stopped");
  assert.deepEqual([ended.result.found, ended.result.total], [1, TOTAL_PAIRS]);
  assert.deepEqual(Object.keys(ended.view.keys).sort(), ["a", "b"]);
  const after = await look("a");
  assert.equal(after.stats.played, 1);
  await client.close();
});

// The characters a WOFF file draws: its cmap's format 4 table (WOFF 1 tables are zlib'd).
const drawnBy = (file) => {
  const woff = readFileSync(file);
  const tables = {};
  for (let i = 0; i < woff.readUInt16BE(12); i++) {
    const at = 44 + 20 * i;
    const [offset, packed, size] = [woff.readUInt32BE(at + 4), woff.readUInt32BE(at + 8), woff.readUInt32BE(at + 12)];
    const raw = woff.subarray(offset, offset + packed);
    tables[woff.toString("latin1", at, at + 4)] = packed < size ? inflateSync(raw) : raw;
  }
  const cmap = tables.cmap;
  const drawn = new Set();
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const at = cmap.readUInt32BE(4 + 8 * i + 4);
    if (cmap.readUInt16BE(at) !== 4) continue;
    const segments = cmap.readUInt16BE(at + 6) / 2;
    for (let s = 0; s < segments; s++) {
      const end = cmap.readUInt16BE(at + 14 + 2 * s);
      const start = cmap.readUInt16BE(at + 16 + 2 * segments + 2 * s);
      if (start !== 0xffff) for (let c = start; c <= end; c++) drawn.add(c);
    }
  }
  return drawn;
};

test("the 7b screens (7b): no ✿, whole words on the cards, and story lines that wrap rather than overlap", () => {
  // Why no ✿: the bundled rounded UI font says it has U+273F and has no glyph for it, so a phone
  // draws an empty box (seen in the two-simulator run).
  const fonts = new URL("../node_modules/@fontsource/m-plus-rounded-1c/", import.meta.url);
  const claim = readFileSync(new URL("700.css", fonts), "utf8")
    .split("@font-face")
    .find((face) => /unicode-range:[^;]*U\+273f\b/i.test(face));
  assert.ok(claim, "the UI font claims ✿");
  const file = claim.match(/url\(\.\/files\/([^)]+\.woff)\)/)[1];
  assert.equal(drawnBy(new URL(`files/${file}`, fonts)).has(0x273f), false, "and draws none");

  const games = new URL("../src/world/play/together/games/", import.meta.url);
  const screens = ["whisper-grid", "bouquet-gift", "doll-gift", "colour-club", "us-in-pieces", "fortune-send", "teacup-shuffle", "quizzes", "_made"]
    .flatMap((game) => readdirSync(new URL(`${game}/`, games)).map((name) => new URL(`${game}/${name}`, games)))
    .concat(["Game.jsx", "secret-word.css", "WordPicker.jsx", "index.js"].map((name) => new URL(`../src/world/play/games/brain/secret-word/${name}`, import.meta.url)));
  for (const file of screens) assert.doesNotMatch(readFileSync(file, "utf8"), /✿/, `${file.pathname.split("/src/")[1]} has no ✿`);

  const css = readFileSync(new URL("whisper-grid/whisper.css", games), "utf8");
  const rule = (selector) => css.match(new RegExp(`${selector.replace(/[.*]/g, "\\$&")} \\{([^}]*)\\}`))[1];
  // Up to 9 letters (the longest noun), each word shrinks to its card before it would break.
  assert.ok(Math.max(...NOUNS.map((noun) => noun.length)) <= 9);
  assert.match(rule(".wg-card"), /container-type:\s*inline-size/);
  assert.match(rule(".wg-card__word"), /font-size:[^;]*100cqi \/ \(var\(--letters/);
  assert.doesNotMatch(rule(".wg-card__word"), /overflow-wrap:\s*anywhere/);
  assert.match(readFileSync(new URL("whisper-grid/Game.jsx", games), "utf8"), /"--letters": word\.length/);
  assert.match(rule(".wg-story li"), /display:\s*flex;[^}]*flex-wrap:\s*wrap/);
});
