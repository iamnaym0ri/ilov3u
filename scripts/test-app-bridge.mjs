// The bundled iPhone app's bridge to the API: bearer sessions, CORS for capacitor://localhost,
// sealed files kept as `media:<item id>` (the phone opens them; phase 4b), the extension key's few
// routes, and the plain widget routes gone (the widgets read and send through the core).
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { randomBytes, randomUUID } from "node:crypto";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../server/db/schema.js";
import { eq } from "drizzle-orm";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, seatPeople, testDb } from "./test-support/db.mjs";
const ME = seatPeople();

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
globalThis.fetch = () => { throw new Error("External network is disabled in these tests"); };

const { client, raw, db } = await testDb();
const handlers = await import("../api/index.js");
const { default: app } = await import("../server/app.js");
const { signIn } = await import("./test-support/session.mjs");
app.onError((error) => { throw error; });

const APP = "capacitor://localhost";
function request(route, { method = "GET", token, auth, body, headers = {}, origin = APP } = {}) {
  const original = new URL(`/api/${route}`, "https://ilov3u.love");
  const rewritten = new URL("/api", original);
  rewritten.search = original.search;
  rewritten.searchParams.set("__route", original.pathname.slice(5));
  return handlers[method](new Request(rewritten, {
    method,
    headers: {
      ...(origin ? { origin } : {}),
      ...(method !== "GET" && method !== "OPTIONS" ? { "x-ilov3u": "1" } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(auth ? { authorization: auth } : {}),
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }));
}
const json = async (response, status = 200) => {
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
};
/** A signed-in iPhone with its extension key (what the app keeps in the shared Keychain group). */
async function phone(seat, label) {
  const session = await signIn(seat, { db: raw, platform: "ios", label });
  const { key } = await json(await request(`devices/${session.deviceId}/extension-key`, { method: "POST", token: session.accessToken }), 201);
  return { ...session, token: session.accessToken, key };
}
const signOut = (device) => request(`devices/${device.deviceId}`, { method: "DELETE", token: device.token }).then((r) => json(r));

const herPhone = await phone("a", "her iPhone");
const hisPhone = await phone("b", "his iPhone");
const her = herPhone.token;
const partnerB = hisPhone.token;

await test("A bearer access token opens the API; a forged or refresh token doesn't", async () => {
  assert.equal(typeof (await json(await request("me/glance", { token: her }))).counts, "object");
  assert.equal((await request("me/glance", { token: `a1.${"A".repeat(43)}` })).status, 401);
  assert.equal((await request("me/glance", { token: herPhone.refreshToken })).status, 401, "a refresh token only refreshes");
  assert.equal((await request("me/glance", { token: herPhone.key })).status, 401, "an extension key only opens the widgets' calls");
});

await test("Preflights from the app are answered; other origins get no CORS headers", async () => {
  const pre = await request("me/glance", { method: "OPTIONS", headers: { "access-control-request-method": "POST", "access-control-request-headers": "authorization,content-type,x-ilov3u" } });
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get("access-control-allow-origin"), APP);
  assert.match(pre.headers.get("access-control-allow-headers"), /authorization/i);
  assert.equal(pre.headers.get("access-control-allow-credentials"), null);
  const evil = await request("me/glance", { token: her, origin: "https://evil.example" });
  assert.equal(evil.headers.get("access-control-allow-origin"), null);
});

await test("The chat's look is each person's sealed item now: its plain route is gone (phase 5b)", async () => {
  for (const method of ["GET", "PUT"])
    assert.equal((await request("me/looks", { method, token: her, body: method === "PUT" ? { background: "photo", backgroundUrl: `media:${randomUUID()}` } : undefined })).status, 404, `${method} me/looks`);
  assert.equal((await db.select().from(schema.settings).where(eq(schema.settings.key, "chat_look"))).length, 0, "no shared look in the settings");
});

await test("The plain upload routes are gone, wallpapers included", async () => {
  for (const route of ["uploads/wallpapers/anything?v=1", `uploads/media?path=${encodeURIComponent(`spaces/${SEEDED_SPACE_ID}/chat/1-aaaaaaaa.jpg`)}`, "uploads/resolve?path=x", "uploads/config"])
    assert.equal((await request(route, { token: her })).status, 404, route);
});

await test("A device's extension key opens the items, file links and the jar's mark; the plain widget and check-in routes are gone", async () => {
  const device = await phone("a", "her other iPhone");
  assert.match(device.key, /^ilu_/);
  const key = device.key;
  // A Shortcut check-in is a sealed `mood` item since phase 5c: the key reads and puts items.
  assert.ok(Array.isArray((await json(await request("items/changes?since=0", { token: key }))).items));
  assert.equal((await request(`media/${"A".repeat(22)}`, { token: key })).status, 404, "past the gate: no such file");
  for (const [method, route] of [["GET", "widget"], ["GET", "widget/menu"], ["PUT", "widget/status"], ["GET", "widget/app"], ["POST", "widget/tap"], ["POST", "widget/reply"], ["GET", "me/glance"], ["DELETE", "items/locations"]])
    assert.equal((await request(route, { method, token: key, body: ["POST", "PUT"].includes(method) ? {} : undefined })).status, 401, `${route}: not the key's`);
  for (const [method, route] of [["GET", "widget"], ["GET", "widget/menu"], ["PUT", "widget/status"], ["GET", "widget/app"], ["POST", "widget/tap"], ["POST", "widget/reply"], ["GET", "me/widgets"]])
    assert.equal((await request(route, { method, token: device.token, body: ["POST", "PUT"].includes(method) ? {} : undefined })).status, 404, `${route}: gone`);

  // A signed-out phone's key stops working.
  await json(await request(`devices/${device.deviceId}`, { method: "DELETE", token: her }));
  assert.equal((await request("items/changes?since=0", { token: key })).status, 401);
});

await test("A new extension key replaces the device's old one; only the device itself asks", async () => {
  const device = await phone("b", "his other iPhone");
  const renewed = await json(await request(`devices/${device.deviceId}/extension-key`, { method: "POST", token: device.token }), 201);
  assert.match(renewed.key, /^ilu_/);
  assert.equal((await request("items/changes?since=0", { token: device.key })).status, 401, "the old key stops");
  assert.equal((await request("items/changes?since=0", { token: renewed.key })).status, 200);
  assert.equal((await request(`devices/${device.deviceId}/extension-key`, { method: "POST", token: partnerB })).status, 404, "not from another of his devices");
  assert.equal((await request(`devices/${device.deviceId}/extension-key`, { method: "POST", token: her })).status, 404, "not someone else's phone");
  await signOut(device);
});

await test("App notifications carry their sound and category; the badge is the phone's own count", async () => {
  process.env.APNS_KEY = "";
  const { apnsNotification } = await import("../server/push/apns.js");
  // A worded notice of a feature still on the server (an event): no message id, no badge from the server.
  const eventNote = apnsNotification({ title: "an event", body: "…", kind: "event", navigate: "/world" });
  assert.equal(eventNote.aps.category, "EVENT");
  assert.equal(eventNote.aps.badge, undefined, "phase 5a: the phone counts its unread items and sets the badge itself");
  assert.equal(eventNote.payload.messageId, undefined);
  // lists/66 U1: the unused QUIZ category is gone, from the server and from the app.
  assert.equal(apnsNotification({ title: "x", body: "y", kind: "quiz" }).aps.category, undefined, "no quiz kind");
  assert.doesNotMatch(await readFile(new URL("../ios/App/App/Notifications.swift", import.meta.url), "utf8"), /category\("QUIZ"/);
  // Letters, little notes and the jar have no worded pushes since phase 4a: only content pushes
  // (push/content.js), which the phone words.
  for (const kind of ["letter", "note", "jar", "reminder"]) {
    const old = apnsNotification({ title: "x", body: "y", kind });
    assert.equal(old.aps.category, undefined, kind);
    assert.equal(old.aps["mutable-content"], undefined, kind);
  }
  assert.equal((await request("app/unread", { token: her })).status, 404, "the server's unread count is gone");
});

await test("Test mode is development only: production has no switch and never holds a send back", async () => {
  for (const [route, method, body] of [["app/test", "GET"], ["app/test/mode", "POST", { on: true }], ["app/test/try", "POST", { kind: "chat" }]])
    assert.equal((await request(route, { method, token: partnerB, body })).status, 404, route);
  assert.equal((await request("admin/app-test", { token: partnerB })).status, 404, "the old admin route is gone");
  // Every send is a sealed item through the core since phase 5a: there's no plain send left to hold back.
  assert.equal((await request("me/chat/messages", { method: "POST", token: partnerB, body: { kind: "tap", body: "thinking", clientId: "n-prod1234-heart" } })).status, 404);
});

await test("Test mode (development): one install's buttons are checked but nothing reaches the partner", async () => {
  const { env } = await import("../server/env.js");
  env.mode = "test";
  try {
    const device = hisPhone;
    const other = await phone("b", "another iPhone");
    const browser = await signIn("b", { db: raw, platform: "web", label: "his laptop" });
    const onPhone = {};

    // Either of us can open it; it's a flag on one install, and it starts off.
    const start = await json(await request("app/test", { token: partnerB, headers: onPhone }));
    assert.equal(start.mode.on, false);
    assert.equal(start.onThisPhone, true);
    assert.deepEqual(start.kinds, ["chat", "tap"]);
    assert.equal(start.phones, 0, "no push token yet");
    assert.equal((await json(await request("app/test", { auth: browser.auth }))).onThisPhone, false, "a browser isn't an install");
    assert.equal((await request("app/test/mode", { method: "POST", auth: browser.auth, body: { on: true } })).status, 409, "not from a browser");

    const on = await json(await request("app/test/mode", { method: "POST", token: partnerB, headers: onPhone, body: { on: true } }));
    assert.equal(on.mode.on, true);
    assert.ok(new Date(on.mode.until) - Date.now() > 11 * 3600_000);
    // Phase 5a: the phone's buttons, widgets, Siri and quick action send sealed items through the core,
    // which the server can't tell apart: nothing is held back, and the old plain sends are gone.
    assert.equal((await request("me/chat/messages", { method: "POST", token: partnerB, headers: onPhone, body: { kind: "tap", body: "thinking", clientId: "n-test1234-heart" } })).status, 404);
    assert.deepEqual((await json(await request("app/test", { token: partnerB, headers: onPhone }))).log, []);
    assert.equal((await json(await request("app/test/mode", { method: "POST", token: partnerB, headers: onPhone, body: { on: false } }))).mode.on, false);

    // Trying a notification needs push configured; with it, the install's test mode switches itself on.
    assert.equal((await request("app/test/try", { method: "POST", token: partnerB, headers: onPhone, body: { kind: "chat" } })).status, 503);
    assert.equal((await request("app/test/try", { method: "POST", token: partnerB, headers: onPhone, body: { kind: "nope" } })).status, 400);
    const { tryNotification } = await import("../server/lib/appTestMode.js");
    const sent = [];
    const send = async (_db, message, options) => (sent.push({ message, options }), { sent: 1, targets: 1 });
    const tried = await tryNotification(db, { ...ME.b, deviceId: device.deviceId }, "tap", { a: "Partner A", b: "Partner B" }, { send });
    assert.equal(tried.mode.on, true);
    assert.equal(sent[0].options.userId, PEOPLE.partnerB);
    assert.equal(sent[0].message.kind, "tap");
    assert.equal((await tryNotification(db, ME.a, "chat", { a: "Partner A", b: "Partner B" }, { send })).mode.on, false, "from a browser: a sample, no test mode");
    assert.equal(sent[1].options.userId, PEOPLE.partnerA);
    await json(await request("app/test/mode", { method: "POST", token: partnerB, headers: onPhone, body: { on: false } }));
    // Each person has five devices at most (auth/tokens.js): give these back.
    await signOut(other);
    await signOut({ ...browser, token: browser.accessToken });
  } finally {
    env.mode = "production";
  }
});

await test("The app only takes newer over-the-air versions", async () => {
  const { isNewerVersion } = await import("../shared/appVersion.js");
  assert.equal(isNewerVersion("1.20261126.080000", "1.20261125.231608"), true);
  assert.equal(isNewerVersion("1.20261125.230433", "1.20261125.231608"), false, "an older live copy never replaces a newer build");
  assert.equal(isNewerVersion("1.20261125.231608", "1.20261125.231608"), false);
  assert.equal(isNewerVersion("1.20261125.231608", "dev"), true);
  assert.equal(isNewerVersion("garbage", "1.20261125.231608"), false);
});

await test("The extension reaches the jar's first-draw mark, and none of the old note, letter or jar routes", async () => {
  // A jar note drawn from the notification records its first draw (routes/jars.js); the note itself
  // is a sealed item the extension reads through the core.
  const missing = await request(`jars/pulls/${randomUUID()}`, { method: "POST", token: herPhone.key, body: {} });
  assert.equal(missing.status, 404, "past the extension gate; no such note");
  assert.equal((await missing.json()).error, "not_found");
  assert.equal((await request("release/jar", { token: herPhone.key })).status, 401, "the rest of the jar is the app's");
  for (const [method, route] of [["POST", "widget/jar/pull"], ["POST", `widget/notes/${randomUUID()}/open`], ["POST", `widget/letters/${randomUUID()}/open`]])
    assert.ok([401, 404].includes((await request(route, { method, token: herPhone.key, body: {} })).status), route);
  for (const route of [`widget/letters/${randomUUID()}`, "widget/note"]) {
    assert.equal((await request(route, { token: herPhone.key })).status, 401, `${route}: not the key's`);
    assert.equal((await request(route, { token: her })).status, 404, `${route}: gone`);
  }
});

await test("A signal's push plays its own sound and offers itself straight back", async () => {
  const { apnsNotification } = await import("../server/push/apns.js");
  const { TAPS } = await import("../shared/taps.js");
  for (const tap of TAPS) assert.ok(tap.kaomoji && tap.note, `${tap.key} has a kaomoji and a note`);
  const hug = apnsNotification({ title: "Partner B sent you a big hug 🫂", body: "(っ´▽`)っ  a long, warm squeeze", kind: "tap", tap: "hug" });
  assert.equal(hug.aps.sound, "SignalsWidget-hug.caf");
  assert.equal(hug.aps.category, "TAP_HUG");
  assert.equal(hug.payload.tap, "hug");
  const heart = apnsNotification({ title: "Partner B is thinking of you ♡", body: "(˘︶˘)♡  right now, and always", kind: "tap", tap: "thinking" });
  assert.equal(heart.aps.sound, "SignalsWidget-thinking.caf");
  assert.equal(heart.aps.category, "TAP");
  // Partner A's hug on partner B's phone carries its own button set; a made-up category is never passed on.
  assert.equal(apnsNotification({ title: "t", body: "b", kind: "tap", tap: "hug", category: "TAP_HUG_FOR_PARTNER_B" }).aps.category, "TAP_HUG_FOR_PARTNER_B");
  assert.equal(apnsNotification({ title: "t", body: "b", kind: "tap", tap: "hug", category: "<script>" }).aps.category, "TAP_HUG");
  assert.equal(apnsNotification({ title: "t", body: "b", kind: "tap", tap: "thinking", category: "TAP" }).aps.category, "TAP");
  const unknown = apnsNotification({ title: "t", body: "b", kind: "tap", tap: "nope" });
  assert.equal(unknown.aps.sound, "tap.caf");
  assert.equal(unknown.payload.tap, undefined);
});
