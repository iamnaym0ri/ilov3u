import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { drizzle } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import * as schema from "../server/db/schema.js";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";

// The notification, surprise-time, extension-key and doodle-note flows (the source app's
// personal-world tests, minus its check-in and public-profile parts, and minus its love notes,
// letters and reactions: those are sealed items since phase 4a, tested in the core's e2e), through
// the real production API adapter with an isolated in-memory database and no external network.
for (const name of ["DATABASE_URL", "kData_DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "QSTASH_CURRENT_SIGNING_KEY", "QSTASH_NEXT_SIGNING_KEY", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT", "CRON_SECRET", "OPENAI_API_KEY"])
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
// The notification-hour instants below are written for UTC+8 (no daylight saving), the app zone here.
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

const { client, raw, db } = await testDb({ tz: "Australia/Perth" });
const { env } = await import("../server/env.js");
const handlers = await import("../api/index.js");
const { default: app } = await import("../server/app.js");
const { signIn } = await import("./test-support/session.mjs");
const { surpriseTime } = await import("../shared/surprise.js");
const { sendAtFor } = await import("../shared/quietHours.js");
const { notificationPreview } = await import("../server/lib/preview.js");
app.onError((error) => {
  throw error;
});

function request(route, { method = "GET", auth, body, headers = {}, csrf = true } = {}) {
  const original = new URL(`/api/${route}`, "https://ilov3u.love");
  const rewritten = new URL("/api", original);
  rewritten.search = original.search;
  rewritten.searchParams.set("__route", original.pathname.slice(5));
  return handlers[method](
    new Request(rewritten, {
      method,
      headers: {
        ...(csrf ? { "x-ilov3u": "1" } : {}),
        ...(auth ? { authorization: auth } : {}),
        ...headers,
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );
}
const json = async (response, status = 200) => {
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
};
// Seat a and seat b, each on a phone; every route is the same for both.
const phoneA = await signIn("a", { platform: "ios", label: "a's iPhone" });
const phoneB = await signIn("b", { platform: "ios", label: "b's iPhone" });
let partnerA = phoneA.auth;
const admin = phoneB.auth;

try {
  await test("Either of them sets the surprise hours; each phone subscribes for its own person", async () => {
    const hours = { enabled: true, perDay: 2, startHour: 9, endHour: 21 };
    assert.equal((await json(await request("push/settings", { method: "PUT", auth: admin, body: { ...hours, enabled: false } }))).enabled, false);
    assert.deepEqual(await json(await request("push/settings", { method: "PUT", auth: partnerA, body: hours })), hours);
    assert.equal((await json(await request("push/status", { auth: admin }))).settings.enabled, true);
    const subscribed = await request("push/subscribe", { method: "POST", auth: admin, body: { endpoint: "https://web.push.apple.com/test-admin-phone", keys: { p256dh: "p".repeat(20), auth: "a".repeat(16) } } });
    assert.equal(subscribed.status, 200);
    const [device] = await db.select().from(schema.pushSubscriptions).where(eq(schema.pushSubscriptions.endpoint, "https://web.push.apple.com/test-admin-phone"));
    assert.equal(device.userId, PEOPLE.partnerB, "Test notes reach this phone; partner A's notes never do");
    const iphone = { "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X)" };
    await request("push/subscribe", { method: "POST", auth: partnerA, headers: iphone, body: { endpoint: device.endpoint, keys: { p256dh: "p".repeat(20), auth: "a".repeat(16) } } });
    const owner = async () => (await db.select().from(schema.pushSubscriptions).where(eq(schema.pushSubscriptions.endpoint, device.endpoint)))[0].userId;
    assert.equal(await owner(), PEOPLE.partnerA, "Subscribing from a's session makes the phone one of a's");
    await request("push/subscribe", { method: "POST", auth: admin, headers: iphone, body: { endpoint: device.endpoint, keys: { p256dh: "p".repeat(20), auth: "a".repeat(16) } } });
    assert.equal(await owner(), PEOPLE.partnerB, "And b's session makes it b's again");
    await request("push/unsubscribe", { method: "POST", auth: admin, body: { endpoint: device.endpoint } });
  });

  await test("A surprise note's time stays inside partner A's window and out of their quiet hours; previews are lock-screen sized", async () => {
    const settings = { startHour: 10, endHour: 22 };
    const morning = new Date("2026-09-16T00:30:00Z"); // 08:30 in the app zone
    const early = surpriseTime(settings, morning, () => 0, "Australia/Perth");
    assert.equal(early.toISOString(), "2026-09-16T02:00:00.000Z");
    const late = surpriseTime(settings, new Date("2026-09-16T13:55:00Z"), () => 0.999, "Australia/Perth"); // 21:55 → tomorrow
    assert.ok(late > new Date("2026-09-17T02:00:00Z") && late < new Date("2026-09-17T13:50:01Z"));
    // Partner B's phone picks it (phase 4c, QC F3): the space's own hours (set above: 9 to 21) and
    // partner A's zone come with the session; the server never hears that it's a surprise.
    const session = await json(await request("session", { auth: admin }));
    assert.deepEqual(session.space.notificationHours, { startHour: 9, endHour: 21 });
    assert.equal(session.partner.tz, "Australia/Perth");
    const picked = surpriseTime(session.space.notificationHours, morning, () => 0, session.partner.tz);
    assert.equal(picked.toISOString(), "2026-09-16T01:00:00.000Z", "09:00 where partner A is");
    // Partner B's phone moves it past partner A's quiet hours itself (phase 5a, the owner's call A7):
    // the session carries them, and the server moves no item's time any more.
    assert.deepEqual(session.partner.quiet, { start: "22:00", end: "08:00" }, "the default");
    assert.equal(sendAtFor(picked, { tz: session.partner.tz, quiet: session.partner.quiet }).toISOString(), picked.toISOString(), "09:00 is outside them");
    await raw.update(schema.users).set({ quietStart: "09:00", quietEnd: "11:00" }).where(eq(schema.users.id, PEOPLE.partnerA));
    const quietSession = await json(await request("session", { auth: admin }));
    assert.deepEqual(quietSession.partner.quiet, { start: "09:00", end: "11:00" });
    const moved = sendAtFor(picked, { tz: quietSession.partner.tz, quiet: quietSession.partner.quiet });
    assert.equal(moved.toISOString(), "2026-09-16T03:00:00.000Z", "09:00 moved to 11:00, the end of their quiet hours, on the phone");
    await raw.update(schema.users).set({ quietStart: null, quietEnd: null }).where(eq(schema.users.id, PEOPLE.partnerA));
    assert.equal((await request("release/surprise", { auth: admin })).status, 404, "no route says a surprise is coming");
    const long = "a ".repeat(200);
    assert.ok(notificationPreview(long).length <= 150);
    assert.ok(notificationPreview(long).endsWith("…"));
  });

  await test("Extension keys are per device, stored hashed, scoped to the widgets, and end with their device", async () => {
    // What a key opens since phase 5c: the space's items (a widget's signal, a Shortcut check-in as
    // a sealed `mood` item), never a plain check-in route.
    const probe = "items/changes?since=0";
    assert.equal((await request(probe)).status, 401);
    // Only for the device asking: not another of a's, not b's.
    assert.equal((await request(`devices/${phoneB.deviceId}/extension-key`, { method: "POST", auth: partnerA })).status, 404);
    const made = await json(await request(`devices/${phoneA.deviceId}/extension-key`, { method: "POST", auth: partnerA }), 201);
    assert.match(made.key, /^ilu_[A-Za-z0-9_-]{43}$/);
    const stored = await raw.select().from(schema.extensionKeys).where(eq(schema.extensionKeys.deviceId, phoneA.deviceId));
    assert.equal(stored.length, 1);
    assert.notEqual(stored[0].keyHash, made.key);
    assert.ok(!JSON.stringify(await json(await request("devices", { auth: partnerA }))).includes(made.key), "The key isn't listed again");
    const bearer = { authorization: `Bearer ${made.key}` };

    assert.ok(Array.isArray((await json(await request(probe, { headers: bearer, csrf: false }))).items));
    assert.equal((await request(`items/changes?since=0&key=${made.key}`, { csrf: false })).status, 401, "A key in the URL is never read: it would land in access logs (QC F7)");
    assert.equal((await request("me/glance", { headers: bearer, csrf: false })).status, 401, "An extension key opens only the widgets' calls");
    for (const [method, route] of [["GET", "widget"], ["GET", "widget/menu"], ["PUT", "widget/status"], ["GET", "widget/note"], ["GET", "me/mood"], ["DELETE", "items/locations"], ["GET", "items/locations"]])
      assert.equal((await request(route, { method, headers: bearer, csrf: method !== "GET", ...(method === "PUT" ? { body: { battery: 1 } } : {}) })).status, 401, `${method} ${route}: not the key's`);
    for (const [method, route] of [["GET", "widget"], ["GET", "widget/menu"], ["PUT", "widget/status"], ["GET", "me/mood"]])
      assert.equal((await request(route, { method, auth: partnerA, ...(method === "PUT" ? { body: { battery: 1 } } : {}) })).status, 404, `${method} ${route}: the plain check-in is gone`);

    // b's own phone has its own key.
    const adminKey = await json(await request(`devices/${phoneB.deviceId}/extension-key`, { method: "POST", auth: admin }), 201);
    assert.equal((await request(probe, { headers: { authorization: `Bearer ${adminKey.key}` }, csrf: false })).status, 200);

    // A new key replaces the device's old one.
    const again = await json(await request(`devices/${phoneA.deviceId}/extension-key`, { method: "POST", auth: partnerA }), 201);
    assert.equal((await request(probe, { headers: bearer, csrf: false })).status, 401);
    // b can't sign out a's device; a signing out other devices ends a's phone and its key, not b's.
    assert.equal((await request(`devices/${phoneA.deviceId}`, { method: "DELETE", auth: admin })).status, 404);
    const desk = await signIn("a", { db: raw, platform: "web", label: "a's laptop" });
    await json(await request("devices/signout-others", { method: "POST", auth: desk.auth, body: {} }));
    assert.equal((await request(probe, { headers: { authorization: `Bearer ${again.key}` }, csrf: false })).status, 401, "signing out other devices ends their keys");
    assert.equal((await request("me/glance", { auth: partnerA })).status, 401, "and their sessions");
    assert.equal((await request(probe, { headers: { authorization: `Bearer ${adminKey.key}` }, csrf: false })).status, 200, "Only a's own devices");
    // The rest of this file goes on from a's laptop.
    partnerA = desk.auth;
  });

  await test("Doodles, their notes and reactions are sealed items since phase 5b: the plain routes and tables are gone", async () => {
    const id = "00000000-0000-4000-8000-000000000000";
    for (const [method, route, body] of [
      ["GET", "write/artworks"],
      ["POST", `write/artworks/${id}/notes`, { body: "hi" }],
      ["PUT", `write/artworks/${id}/reaction`, { reaction: "heart" }],
      ["DELETE", `write/artworks/notes/${id}`],
      ["GET", "me/artworks"],
      ["POST", "me/artworks", { url: `media:${id}` }],
      ["POST", `me/artworks/${id}/notes/seen`, {}],
      ["DELETE", `me/artworks/${id}`],
      ["PUT", `me/pins/${id}`, { pinned: true }],
    ])
      assert.equal((await request(route, { method, auth: admin, body })).status, 404, `${method} ${route}`);
    const tables = (await client.query("select table_name from information_schema.tables where table_schema = 'public'")).rows.map((row) => row.table_name);
    for (const table of ["artworks", "artwork_notes"]) assert.ok(!tables.includes(table), `${table} is gone`);
    assert.equal((await request("me/prefs", { auth: partnerA })).status, 404, "a person's prefs are their sealed status item since phase 5c");
  });
} finally {
  await client.close();
}
