// The play hub's server side: game rewards into partner A's sticker
// collection (once per game + reason, never from Partner B's sign-in), and the per-person "new" marks.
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

await test("A game's sticker lands in partner A's collection once per game and reason", async () => {
  const first = await request("me/stickers", { method: "POST", auth: her, body: { sticker: "st-sprig", game: "herb-match", reason: "first garden cleared" } });
  assert.equal(first.status, 201);
  const saved = await first.json();
  assert.equal(saved.saved, true);
  assert.equal(saved.sticker.name, "Herb sprig");
  assert.equal(saved.firstOfKind, true);

  const again = await (await request("me/stickers", { method: "POST", auth: her, body: { sticker: "st-sprig", game: "herb-match", reason: "first garden cleared" } })).json();
  assert.deepEqual([again.saved, again.already], [false, true]);

  const other = await (await request("me/stickers", { method: "POST", auth: her, body: { sticker: "st-sprig", game: "herb-match", reason: "ten gardens" } })).json();
  assert.deepEqual([other.saved, other.firstOfKind], [true, false]);

  // The drawer's list and the play hub read the same collection.
  const drawerView = await (await request("me/stickers", { auth: her })).json();
  assert.equal(drawerView.collected.filter((entry) => entry.id === "st-sprig").length, 2);
  const state = await (await request("me/play", { auth: her })).json();
  assert.deepEqual(state.collected.map((entry) => [entry.id, entry.count]), [["st-sprig", 2]]);
  assert.ok(state.catalogue.some((entry) => entry.id === "st-kitten"));
  assert.ok(!state.catalogue.some((entry) => entry.id === "st-cake"), "no birthday-only sticker: the server knows no birthday (phase 5d)");
});

await test("Either of them earns stickers into the space's collection", async () => {
  const earned = await request("me/stickers", { method: "POST", auth: partnerB, body: { sticker: "st-star", game: "petal-catch", reason: "hundred petals" } });
  assert.equal(earned.status, 201);
  const body = await earned.json();
  assert.equal(body.saved, true);
  assert.equal(body.preview, undefined, "no preview-only side");
  const state = await (await request("me/play", { auth: her })).json();
  assert.ok(state.collected.some((entry) => entry.id === "st-star"), "the other one sees it in the collection too");
});

await test("Rewards are checked: well-formed ids only, signed in", async () => {
  assert.equal((await request("me/stickers", { method: "POST", auth: her, body: { sticker: "kitten", game: "x", reason: "y" } })).status, 400);
  assert.equal((await request("me/stickers", { method: "POST", auth: her, body: { sticker: "st-kitten", game: "Bad Id!", reason: "y" } })).status, 400);
  assert.equal((await request("me/stickers", { method: "POST", auth: her, body: { sticker: "st-kitten", game: "x", reason: "" } })).status, 400);
  assert.equal((await request("me/stickers", { method: "POST", body: { sticker: "st-kitten", game: "x", reason: "y" } })).status, 401);
});

await test("Each of them has their own 'new' marks", async () => {
  assert.deepEqual((await (await request("me/play", { auth: her })).json()).played, []);
  const marked = await (await request("me/play/played", { method: "POST", auth: her, body: { game: "memory-drawer" } })).json();
  assert.deepEqual(marked.played, ["memory-drawer"]);
  await request("me/play/played", { method: "POST", auth: her, body: { game: "memory-drawer" } });
  assert.deepEqual((await (await request("me/play", { auth: her })).json()).played, ["memory-drawer"]);
  assert.deepEqual((await (await request("me/play", { auth: partnerB })).json()).played, []);
  assert.equal((await request("me/play/played", { method: "POST", auth: her, body: { game: "../etc" } })).status, 400);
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

await test("Partner A's gallery groups by month in the app's zone (UTC for now), newest first", () => {
  const groups = groupByMonth([{ id: "a", createdAt: "2026-12-01T00:30:00Z" }, { id: "b", createdAt: "2026-11-02T00:00:00Z" }, { id: "c", createdAt: "2026-11-01T00:30:00Z" }, { id: "d" }]);
  assert.deepEqual(groups.map((group) => [group.key, group.label, group.artworks.map((art) => art.id)]), [
    ["2026-12", "december 2026", ["a"]],
    ["2026-11", "november 2026", ["b", "c"]],
    ["undated", "a little while ago", ["d"]],
  ]);
});
