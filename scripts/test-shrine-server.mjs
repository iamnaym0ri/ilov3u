import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { testDb } from "./test-support/db.mjs";

// Phase 5b on the server: the shrine, the chat's looks, the songs and the doodles are sealed items
// (tested in the core's e2e, which also checks that no table row, push or log line carries their
// words). Here: the plain routes that held them answer 404 for both of them, their tables are gone,
// and migration 0003 drops what the old home and looks left in the settings and the prefs, and
// nothing else.
for (const name of ["DATABASE_URL", "kData_DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "KLIPY_APP_KEY", "APP_ORIGINS"])
  process.env[name] = "";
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

const { client } = await testDb();
const handlers = await import("../api/index.js");
const { default: app } = await import("../server/app.js");
const { signIn } = await import("./test-support/session.mjs");
app.onError((error) => {
  throw error;
});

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

const phones = { a: await signIn("a", { platform: "ios", label: "a's iPhone" }), b: await signIn("b", { platform: "ios", label: "b's iPhone" }) };

await test("The old home, songs and looks routes are gone for both of them", async () => {
  const id = randomUUID();
  const routes = [
    ["GET", "me/home"],
    ["POST", "me/home/seen", {}],
    ["PUT", "me/home/greeting", { text: "hello" }],
    ["PUT", "me/home/photos", { photos: [`media:${id}`] }],
    ["PUT", "me/home/captions", { captions: ["us"] }],
    ["POST", "me/home/pins", { text: "a pin" }],
    ["PATCH", `me/home/pins/${id}`, { text: "a pin" }],
    ["DELETE", `me/home/pins/${id}`],
    ["GET", "me/home/youtube?url=https%3A%2F%2Fyoutu.be%2Fabc"],
    ["GET", "me/home/covers"],
    ["GET", `me/home/covers/${id}`],
    ["GET", "embed/youtube?v=abc"],
    ["GET", "me/songs"],
    ["POST", "me/songs", { url: "https://music.apple.com/us/album/a/1?i=2" }],
    ["PATCH", `me/songs/${id}`, { featured: true }],
    ["DELETE", `me/songs/${id}`],
    ["GET", "me/looks"],
    ["PUT", "me/looks", { theme: "cream" }],
  ];
  for (const seat of ["a", "b"])
    for (const [method, route, body] of routes)
      assert.equal((await request(route, { method, auth: phones[seat].auth, body })).status, 404, `${seat}: ${method} ${route}`);
  // GIF search went to the phone in phase 6c (it asks KLIPY itself): /me/gifs is gone, and what
  // stays tells the phone how to search; without a key it says so.
  assert.equal((await request("me/gifs", { method: "POST", auth: phones.a.auth, body: { q: "hug" } })).status, 404);
  assert.notEqual((await request("me/klipy", { auth: phones.a.auth })).status, 404);
});

await test("The plain tables of the home, songs, doodles and looks are gone", async () => {
  const tables = (await client.query("select table_name from information_schema.tables where table_schema = 'public'")).rows.map((row) => row.table_name);
  for (const table of ["songs", "artworks", "artwork_notes", "chat_prefs"]) assert.ok(!tables.includes(table), `${table} is gone`);
  for (const table of ["sealed_items", "settings"]) assert.ok(tables.includes(table), `${table} stays`);
});

await test("Migration 0003 drops the old home's words, the shared look and the pinned doodles, and nothing else", async () => {
  // The old chain these steps belonged to, kept as a fixture since the phase 6a fold.
  const folder = new URL("./fixtures/migrations-0000-0005/", import.meta.url);
  const files = readdirSync(folder).filter((file) => /^\d{4}_.*\.sql$/.test(file)).sort();
  const target = files.indexOf("0003_shrine_on_items.sql");
  assert.ok(target > 0, "0003 is there");
  const statements = (file) => readFileSync(new URL(file, folder), "utf8").split("--> statement-breakpoint").map((part) => part.trim()).filter(Boolean);
  // The database as phase 5a left it, with what the old home and looks kept.
  const db = new PGlite();
  for (const file of files.slice(0, target)) for (const sql of statements(file)) await db.exec(sql);
  const space = randomUUID();
  const other = randomUUID();
  const [a, b] = [randomUUID(), randomUUID()];
  await db.query("insert into spaces (id) values ($1), ($2)", [space, other]);
  await db.query("insert into users (id) values ($1), ($2)", [a, b]);
  const setting = (spaceId, key, value) => db.query("insert into settings (space_id, key, value) values ($1, $2, $3)", [spaceId, key, JSON.stringify(value)]);
  await setting(space, "home_content", { greeting: "hello you", photos: [`media:${randomUUID()}`] });
  await setting(space, `home_seen:${a}`, { at: "2026-12-01T00:00:00Z" });
  await setting(space, `home_seen:${b}`, { at: "2026-12-02T00:00:00Z" });
  await setting(space, "chat_look", { theme: "cream" });
  await setting(space, "push_settings", { enabled: true });
  await setting(other, "push_settings", { enabled: false });
  const prefs = (userId, value) => db.query("insert into person_state (space_id, user_id, prefs) values ($1, $2, $3)", [space, userId, JSON.stringify(value)]);
  await prefs(a, { pins: [randomUUID()], sharing: { mood: true } });
  await prefs(b, { sharing: { mood: false } });
  await db.query("insert into songs (space_id, kind, url) values ($1, 'link', 'https://example.invalid/a-song')", [space]);
  await db.query("insert into chat_prefs (space_id, user_id, prefs) values ($1, $2, '{}')", [space, a]);

  for (const sql of statements(files[target])) await db.exec(sql);
  const keys = (await db.query("select space_id, key from settings order by space_id, key")).rows.map((row) => `${row.space_id === space ? "space" : "other"}:${row.key}`);
  assert.deepEqual(keys.sort(), ["other:push_settings", "space:push_settings"], "only the old home's and look's settings go");
  const left = Object.fromEntries((await db.query("select user_id, prefs from person_state")).rows.map((row) => [row.user_id, row.prefs]));
  assert.deepEqual(left[a], { sharing: { mood: true } }, "the pins go, the rest of the prefs stay");
  assert.deepEqual(left[b], { sharing: { mood: false } });
  const tables = (await db.query("select table_name from information_schema.tables where table_schema = 'public'")).rows.map((row) => row.table_name);
  for (const table of ["songs", "artworks", "artwork_notes", "chat_prefs"]) assert.ok(!tables.includes(table), `${table} is dropped`);
  await db.close();
});
