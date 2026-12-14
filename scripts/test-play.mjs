// The play hub's server side (phase 7a: /me/games): stickers the server gives from a finished game's
// checked report (the phone never names one), each person's "new" marks, the old routes gone, and
// the app-wide play counts (game_stats, no space id).
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../server/db/schema.js";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";
import { bearer } from "./test-support/session.mjs";

for (const name of ["DATABASE_URL", "kData_DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "KLIPY_APP_KEY", "APP_ORIGINS"])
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
globalThis.fetch = () => { throw new Error("External network is disabled in these tests"); };

const { client, raw, db } = await testDb();
const handlers = await import("../api/index.js");
const { default: app } = await import("../server/app.js");
app.onError((error) => { throw error; });

function request(route, { method = "GET", auth, body } = {}) {
  const original = new URL(`/api/${route}`, "https://ilov3u.love");
  const rewritten = new URL("/api", original);
  rewritten.search = original.search;
  rewritten.searchParams.set("__route", original.pathname.slice(5));
  return handlers[method](new Request(rewritten, {
    method,
    headers: {
      ...(method !== "GET" ? { "x-ilov3u": "1" } : {}),
      ...(auth ? { authorization: auth } : {}),
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }));
}
const signIn = (role) => bearer(role);
const her = await signIn("partnerA");
const partnerB = await signIn("partnerB");

const finish = (auth, game, body) => request(`me/games/${game}/finish`, { method: "POST", auth, body });

await test("A finished game's stickers: the server picks them from the report, once each, into the space's collection", async () => {
  const short = await (await finish(her, "cards", { result: { streak: 3 } })).json();
  assert.deepEqual(short.rewards, [], "a streak of 3 earns nothing");
  assert.equal(short.progress.best, 3);
  const five = await finish(her, "cards", { result: { streak: 5 } });
  assert.equal(five.status, 200);
  const saved = await five.json();
  assert.deepEqual(saved.rewards.map((card) => [card.id, card.reason, card.firstOfKind]), [["st-card", "lilac cards: a streak of 5", true]]);
  assert.equal(saved.rewards[0].name, "Lilac card");
  const again = await (await finish(her, "cards", { result: { streak: 7 } })).json();
  assert.deepEqual(again.rewards, [], "each reward once");
  assert.equal(again.progress.best, 7);
  assert.equal(again.progress.finished, 3);
  const ten = await (await finish(her, "cards", { result: { streak: 10 } })).json();
  assert.deepEqual(ten.rewards.map((card) => card.id), ["st-mirror"]);

  const state = await (await request("me/games", { auth: her })).json();
  assert.deepEqual(state.collected.map((entry) => [entry.id, entry.count]), [["st-card", 1], ["st-mirror", 1]]);
  assert.ok(state.catalogue.some((entry) => entry.id === "st-kitten"));
  assert.ok(!state.catalogue.some((entry) => entry.id === "st-cake"), "no birthday-only sticker: the server knows no birthday (phase 5d)");
  assert.deepEqual(state.progress.me.cards, { finished: 4, best: 10, rewards: ["five", "ten"], opened: false });
});

await test("Either of them earns into the one collection, and sees the other's progress in this space", async () => {
  const his = await (await finish(partnerB, "cards", { result: { streak: 6 } })).json();
  assert.deepEqual(his.rewards.map((card) => [card.id, card.firstOfKind]), [["st-card", false]]);
  const state = await (await request("me/games", { auth: her })).json();
  assert.equal(state.collected.find((entry) => entry.id === "st-card").count, 2, "the other one's sticker joins the same collection");
  assert.equal(state.progress.partner.cards.best, 6);
  assert.equal(state.progress.me.cards.best, 10);
});

await test("A report is checked: no sticker id, only the game's own fields, in range, signed in", async () => {
  const refused = async (game, body, status = 400) => assert.equal((await finish(her, game, body)).status, status, `${game} ${JSON.stringify(body)}`);
  // The phone never names a sticker, and nothing but `result` comes along.
  await refused("cards", { sticker: "st-cake", game: "cards", reason: "a cake" });
  await refused("cards", { result: { streak: 5 }, sticker: "st-cake" });
  await refused("cards", { result: { streak: 5, sticker: "st-cake" } });
  // Each field within the game's range (cards: a streak of 0 to 52; a level one of the game's own).
  await refused("cards", { result: { streak: 53 } });
  await refused("cards", { result: { streak: -1 } });
  await refused("cards", { result: { streak: 2.5 } });
  await refused("cards", { result: { streak: "5" } });
  await refused("three-in-a-row", { result: { level: "impossible", outcome: "win" } });
  await refused("cards", "[1,2]");
  // Games the server referees itself, two-player games and unknown games report nothing here.
  for (const game of ["secret-word", "fortune", "lanterns", "capsule"]) assert.ok([400, 404].includes((await finish(her, game, { result: {} })).status), game);
  await refused("four-in-a-row", { result: {} }, 404);
  await refused("crane-flight", { result: { score: 3 } }, 404);
  await refused("no-such-game", { result: {} }, 404);
  assert.equal((await request("me/games/cards/finish", { method: "POST", auth: her, body: { result: { streak: 1, pad: "x".repeat(3000) } } })).status, 413);
  assert.equal((await request("me/games/cards/finish", { method: "POST", body: { result: { streak: 5 } } })).status, 401);
  const three = await (await finish(her, "three-in-a-row", { result: { level: "thoughtful", outcome: "win" } })).json();
  assert.deepEqual(three.rewards.map((card) => card.id), ["st-herbal-tea"]);
});

await test("Each of them has their own 'new' marks", async () => {
  assert.deepEqual((await (await request("me/games", { auth: her })).json()).played, []);
  const marked = await (await request("me/games/memory-drawer/opened", { method: "POST", auth: her })).json();
  assert.deepEqual(marked.played, ["memory-drawer"]);
  await request("me/games/memory-drawer/opened", { method: "POST", auth: her });
  assert.deepEqual((await (await request("me/games", { auth: her })).json()).played, ["memory-drawer"]);
  assert.deepEqual((await (await request("me/games", { auth: partnerB })).json()).played, []);
  assert.equal((await request("me/games/nope-not-a-game/opened", { method: "POST", auth: her })).status, 404);
  assert.equal((await request("me/games/..%2Fetc/opened", { method: "POST", auth: her })).status, 404);
});

await test("The old routes are gone: a sticker by id, the old hub, the phone's own best, plain secret word plays", async () => {
  const gone = [
    ["me/stickers", "POST", { sticker: "st-sprig", game: "herb-match", reason: "first garden cleared" }],
    ["me/play", "GET"],
    ["me/play/played", "POST", { game: "memory-drawer" }],
    ["me/games/luck/best", "POST", { game: "cards", streak: 50 }],
    ["me/games/secret-word/play", "PUT", { day: "2026-12-10", guesses: ["pearl"] }],
  ];
  for (const [route, method, body] of gone) assert.equal((await request(route, { method, auth: her, body })).status, 404, `${method} ${route}`);
  const stored = JSON.stringify(await db.select().from(schema.kv));
  assert.ok(!stored.includes("st-sprig"), "no sticker came in by id");
});

await test("Every sticker a game can give has its picture: the server's lists or the game's own", async () => {
  const { readdir, readFile } = await import("node:fs/promises");
  const { GAMES } = await import("../shared/games/catalogue.js");
  const { stickers } = await import("../server/content/stickers.js");
  const { LUCK_STICKERS } = await import("../server/content/luck.js");
  const files = (await readdir(new URL("../src/world/play/games/", import.meta.url), { recursive: true })).filter((file) => /(^|\/)stickers\.jsx?$/.test(file));
  const art = (await Promise.all(files.map((file) => readFile(new URL(`../src/world/play/games/${file}`, import.meta.url), "utf8")))).join("\n");
  const known = new Set([...stickers, ...LUCK_STICKERS].map((sticker) => sticker.id));
  for (const game of GAMES) for (const reward of game.rewards) assert.ok(known.has(reward.sticker) || art.includes(`id: "${reward.sticker}"`), `${game.id}: ${reward.sticker}`);
});

await test("Popularity: plays per game per week across every space, with no space id anywhere", async () => {
  const columns = (await client.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'game_stats' ORDER BY column_name")).rows.map((row) => row.column_name);
  assert.deepEqual(columns, ["game", "plays", "week"], "game_stats knows a game, a week and a count");
  const popular = await (await request("me/games/popular", { auth: partnerB })).json();
  assert.equal(popular.weeks, 4);
  assert.ok(popular.plays.cards >= 2, "finished games count (quick repeats by one person count once)");
  assert.equal(popular.plays["four-in-a-row"], 0);
  assert.ok(!JSON.stringify(popular).includes(SEEDED_SPACE_ID) && !JSON.stringify(popular).includes(SEEDED_USERS.a));
  const { similarGames, gameEntry } = await import("../shared/games/catalogue.js");
  const similar = similarGames("cards", popular.plays);
  assert.ok(similar.length > 0 && !similar.includes("cards"));
  for (const id of similar) assert.ok(gameEntry(id).tags.some((tag) => gameEntry("cards").tags.includes(tag)), `${id} shares a tag with cards`);
  assert.equal(similarGames("cards", { [similar.at(-1)]: 1e6 })[0], similar.at(-1), "most played first");
});

// ---------------------------------------------------------------- partner A's gallery (pure helpers)
const { KINDS, artKind, artTitle, groupByMonth, kindsIn } = await import("../src/world/play/gallery/kinds.js");

await test("Partner A's gallery tells doodles, kaleidoscopes, paper dolls, bouquets and coloured-in pictures apart by the titles the games save", () => {
  assert.equal(artKind({ prompt: "a little kaleidoscope" }), "kaleidoscope");
  assert.equal(artKind({ prompt: "paper doll · idol stage" }), "doll");
  assert.equal(artKind({ prompt: "bouquet · roses & peony" }), "bouquet");
  assert.equal(artKind({ prompt: "A little birthday doodle" }), "doodle");
  assert.equal(artKind({ prompt: null }), "doodle");
  assert.equal(artTitle({ prompt: "paper doll · idol stage" }), "idol stage");
  assert.equal(artTitle({ prompt: "bouquet · roses & peony" }), "roses & peony");
  assert.equal(artTitle({ prompt: "  " }), "a little untitled thing");
  assert.equal(artTitle({ prompt: "my cat · sleeping" }), "my cat · sleeping", "only the games' own prefixes come off");
  const counted = kindsIn([{ prompt: "bouquet · x" }, { prompt: "doodle" }, { prompt: "a little kaleidoscope" }, { prompt: "bouquet · y" }]);
  assert.deepEqual(counted.map((kind) => [kind.id, kind.count]), [["doodle", 1], ["kaleidoscope", 1], ["bouquet", 2]], "in the gallery's order, only kinds she has");
  assert.equal(artKind({ prompt: "colour by number: tea for two" }), "colouring");
  assert.equal(artTitle({ prompt: "colour by number: tea for two" }), "tea for two");
  assert.equal(KINDS.length, 5);
});

await test("Partner A's gallery groups by month in the zone it's given (the phone's by default), newest first", () => {
  const groups = groupByMonth([{ id: "a", createdAt: "2026-12-01T00:30:00Z" }, { id: "b", createdAt: "2026-11-02T00:00:00Z" }, { id: "c", createdAt: "2026-11-01T00:30:00Z" }, { id: "d" }], "UTC");
  assert.deepEqual(groups.map((group) => [group.key, group.label, group.artworks.map((art) => art.id)]), [
    ["2026-12", "december 2026", ["a"]],
    ["2026-11", "november 2026", ["b", "c"]],
    ["undated", "a little while ago", ["d"]],
  ]);
});
