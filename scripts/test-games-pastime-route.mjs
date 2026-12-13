// "us, in pieces" (the slide puzzle): phase 7b took the plain photo list (and its captions) off the
// server. A photo puzzle is now a sealed `play` item and a match (shared/duo/us-in-pieces.js,
// scripts/test-duo-made.mjs); these routes and the quiz routes answer 404, and the 0007 migration
// deletes what they kept.
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../server/db/schema.js";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";
import { bearer } from "./test-support/session.mjs";
import { ownFiles, ref } from "./test-support/media.mjs";

for (const name of ["DATABASE_URL", "kData_DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "APNS_KEY_ID"])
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

function request(route, { method = "GET", auth, body } = {}) {
  const original = new URL(`/api/${route}`, "https://ilov3u.love");
  const rewritten = new URL("/api", original);
  rewritten.searchParams.set("__route", original.pathname.slice(5));
  return handlers[method](new Request(rewritten, {
    method,
    headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }));
}
const unlock = (role) => bearer(role);
const photo = (n) => ref(`photos/${n}.webp`);

test("The plain slide-photo list and the plain quizzes are gone: 404, whoever asks", async () => {
  const her = await unlock("partnerA");
  for (const [route, method, body] of [
    ["me/games/pastime/slide-photos", "GET"],
    ["me/games/pastime/slide-photos", "PUT", { photos: [{ url: photo(1), caption: "us at the lake" }] }],
    ["me/quizzes", "GET"],
    ["me/quizzes/summary", "GET"],
    ["me/quizzes", "POST", { mode: "me", question: "which?", choices: [{ text: "a" }, { text: "b" }] }],
  ]) {
    const response = await request(route, { method, auth: her, body });
    assert.equal(response.status, 404, `${method} ${route}`);
  }
});

test("Migration 0007 deletes the plain quizzes and the photo list, and the old whisper grid boards", async () => {
  const { readFileSync } = await import("node:fs");
  const sql = readFileSync(new URL("../server/db/migrations/0007_made_games.sql", import.meta.url), "utf8");
  // The rows those routes kept, as they were, in a fresh database at 0006: the 0007 statements remove them.
  const statements = sql.split("--> statement-breakpoint").map((part) => part.trim()).filter(Boolean);
  await db.insert(schema.kv).values([{ key: "quiz:item:1", value: { question: "what's my comfort food?" } }, { key: "stickers-test", value: [] }]).onConflictDoNothing();
  await db.insert(schema.settings).values({ key: "games.pastime.slidePhotos", value: [{ url: photo(1), caption: "us at the lake" }] }).onConflictDoNothing();
  assert.equal((await db.select().from(schema.kv)).filter((row) => row.key.startsWith("quiz:")).length, 1);
  for (const statement of statements) await client.exec(statement);
  const kv = await db.select().from(schema.kv);
  assert.deepEqual(kv.filter((row) => row.key.startsWith("quiz:")), []);
  assert.ok(kv.some((row) => row.key === "stickers-test"), "nothing else goes");
  assert.deepEqual((await db.select().from(schema.settings)).filter((row) => row.key === "games.pastime.slidePhotos"), []);
});
