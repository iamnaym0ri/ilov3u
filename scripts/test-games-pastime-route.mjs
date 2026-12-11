// "us, in pieces" (the slide puzzle): the photo list Partner B keeps from the game's own screen.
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

test("Slide puzzle photos: both read and change the list, and only with sealed photos", async () => {
  assert.equal((await request("me/games/pastime/slide-photos")).status, 401, "nothing without a session");
  const her = await unlock("partnerA");
  const partnerB = await unlock("partnerB");

  const empty = await (await request("me/games/pastime/slide-photos", { auth: her })).json();
  assert.deepEqual(empty.photos, []);

  // Each phone stored its photos' sealed items first (phase 4c: only the adder's own file items).
  await ownFiles(db, PEOPLE.partnerA, [photo(9)]);
  await ownFiles(db, PEOPLE.partnerB, [photo(1), photo(2)]);
  // Either of them may change the list.
  const hers = await request("me/games/pastime/slide-photos", { method: "PUT", auth: her, body: { photos: [{ url: photo(9) }] } });
  assert.equal(hers.status, 200);

  const outside = await request("me/games/pastime/slide-photos", { method: "PUT", auth: partnerB, body: { photos: [{ url: "https://example.com/x.jpg" }] } });
  assert.equal(outside.status, 400);
  // A plain upload link (before phase 4b) isn't a sealed item's reference.
  const wrongFolder = await request("me/games/pastime/slide-photos", {
    method: "PUT", auth: partnerB, body: { photos: [{ url: `/api/uploads/media?path=${encodeURIComponent("spaces/5eed0000-0000-4000-8000-000000000000/chat/1-abc.webp")}` }] },
  });
  assert.equal(wrongFolder.status, 400);

  // Partner A's photo can stay on the list, but partner B can't add one of partner A's other files.
  await ownFiles(db, PEOPLE.partnerA, [photo(8)]);
  const notHis = await request("me/games/pastime/slide-photos", { method: "PUT", auth: partnerB, body: { photos: [{ url: photo(9) }, { url: photo(8) }] } });
  assert.equal(notHis.status, 403);
  const saved = await request("me/games/pastime/slide-photos", { method: "PUT", auth: partnerB, body: { photos: [{ url: photo(1), caption: "  the beach  " }, { url: photo(2) }] } });
  assert.equal(saved.status, 200);
  const { photos } = await saved.json();
  assert.equal(photos.length, 2);
  assert.equal(photos[0].caption, "the beach");
  assert.match(photos[0].id, /^[0-9a-f-]{36}$/);
  assert.ok(photos[1].addedAt);

  const seen = await (await request("me/games/pastime/slide-photos", { auth: her })).json();
  assert.deepEqual(seen.photos, photos, "she sees what he saved");

  // Keeping ids and dates when partner B reorders or removes one.
  const kept = await (await request("me/games/pastime/slide-photos", { method: "PUT", auth: partnerB, body: { photos: [photos[1]] } })).json();
  assert.deepEqual(kept.photos, [photos[1]]);

  const tooMany = await request("me/games/pastime/slide-photos", { method: "PUT", auth: partnerB, body: { photos: Array.from({ length: 41 }, (_, i) => ({ url: photo(i) })) } });
  assert.equal(tooMany.status, 400);
});
