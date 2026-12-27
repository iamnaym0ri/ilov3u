// The iPhone app: its devices and native push.
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import { drizzle } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import * as schema from "../server/db/schema.js";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";
import { signIn } from "./test-support/session.mjs";

for (const name of ["DATABASE_URL", "kData_DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "APNS_KEY_ID"])
  process.env[name] = "";
// These tests check delivery to partner A's phone, which is paused while the website is closed (shared/siteClosed.js).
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
const { apnsNotification, sendNative } = await import("../server/push/apns.js");
const { sendToSubscribers, pushConfigured } = await import("../server/push/webpush.js");
app.onError((error) => { throw error; });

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
const json = async (response, status = 200) => {
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
};
const TOKEN = "ab".repeat(32);

try {
  await test("Each phone is a signed-in device; its push token is checked, its own, and moves with the phone", async () => {
    const her = await signIn("a", { platform: "ios", label: "partner A’s iPhone" });
    const listed = await json(await request("devices", { auth: her.auth }));
    assert.deepEqual(listed.devices.map((d) => [d.id, d.platform, d.thisDevice, d.push]), [[her.deviceId, "ios", true, false]]);
    assert.equal((await request(`devices/${her.deviceId}/push`, { method: "PUT", auth: her.auth, body: { token: "not-hex" } })).status, 400);
    await json(await request(`devices/${her.deviceId}/push`, { method: "PUT", auth: her.auth, body: { token: TOKEN.toUpperCase() } }));
    const [row] = await db.select().from(schema.devices).where(eq(schema.devices.id, her.deviceId));
    assert.deepEqual([row.userId, row.pushToken, row.pushEnv], [PEOPLE.partnerA, TOKEN, "production"]);

    const his = await signIn("b", { platform: "ios", label: "partner B’s iPhone" });
    assert.equal((await request(`devices/${her.deviceId}/push`, { method: "PUT", auth: his.auth, body: { token: TOKEN } })).status, 404, "nobody claims another person's device");
    // The same phone, signed in by partner B now: its token leaves partner A's old device.
    await json(await request(`devices/${his.deviceId}/push`, { method: "PUT", auth: his.auth, body: { token: TOKEN, env: "development" } }));
    const rows = await db.select().from(schema.devices).where(eq(schema.devices.pushToken, TOKEN));
    assert.deepEqual(rows.map((r) => [r.id, r.pushEnv]), [[his.deviceId, "development"]]);
    await json(await request(`devices/${his.deviceId}/push`, { method: "DELETE", auth: his.auth }));
    assert.equal((await db.select().from(schema.devices).where(eq(schema.devices.pushToken, TOKEN))).length, 0);
  });

  await test("Signing a phone out ends its sessions, extension key and notifications", async () => {
    const phone = await signIn("a", { platform: "ios", label: "phone" });
    const laptop = await signIn("a", { platform: "web", label: "laptop" });
    await json(await request(`devices/${phone.deviceId}/push`, { method: "PUT", auth: phone.auth, body: { token: "cd".repeat(32) } }));
    const key = (await json(await request(`devices/${phone.deviceId}/extension-key`, { method: "POST", auth: phone.auth }), 201)).key;
    await json(await request(`devices/${phone.deviceId}`, { method: "DELETE", auth: laptop.auth }));
    assert.equal((await request("devices", { auth: phone.auth })).status, 401);
    assert.equal((await request("widget", { auth: `Bearer ${key}` })).status, 401);
    const [row] = await db.select().from(schema.devices).where(eq(schema.devices.id, phone.deviceId));
    assert.ok(row.revokedAt);
    assert.equal(row.pushToken, null);
    assert.equal((await request(`devices/${phone.deviceId}`, { method: "DELETE", auth: laptop.auth })).status, 404, "once is enough");
  });

  await test("Notifications reach the app as APNs alerts carrying where to go; nothing is sent unconfigured", async () => {
    const note = apnsNotification({ title: "a new little note in your jar ♡", body: "Pull it whenever you like.", navigate: "/world#note-jar" }, { now: Date.parse("2026-11-25T00:00:00Z") });
    const payload = JSON.parse(note.compile());
    assert.equal(payload.aps.alert.title, "a new little note in your jar ♡");
    assert.equal(payload.navigate, "/world#note-jar");
    assert.equal(note.topic, "love.ilov3u.app");
    assert.equal(pushConfigured(), false);
    assert.deepEqual(await sendNative(db, { title: "t", body: "b" }, { userIds: [PEOPLE.partnerA] }), { sent: 0, failed: 0, targets: 0, skipped: "apns_not_configured" });
    assert.deepEqual(await sendToSubscribers(db, { title: "t", body: "b" }, { userId: PEOPLE.partnerA }), { sent: 0, failed: 0, targets: 0 });
  });
  await test("The iPhone project bundles the site, asks for Face ID properly and can receive pushes", async () => {
    const { readFile } = await import("node:fs/promises");
    const file = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
    const config = JSON.parse(await file("capacitor.config.json"));
    assert.equal(config.appId, "love.ilov3u.app");
    assert.equal(config.appName, "ilov3u");
    // The site is built into the app (dist-app) and updated over the air, never the live URL.
    assert.equal(config.webDir, "dist-app");
    assert.equal(config.server?.url, undefined);
    assert.equal(config.plugins.CapacitorUpdater.statsUrl, "", "the updater must not report to Capgo's cloud");
    assert.equal(config.plugins.CapacitorUpdater.autoUpdate, false);
    assert.equal(config.plugins.Badge.persist, false, "the badge comes from the server's pushes");
    const info = await file("ios/App/App/Info.plist");
    assert.match(info, /<key>CFBundleDisplayName<\/key>\s*<string>ilov3u<\/string>/);
    assert.match(info, /<key>NSFaceIDUsageDescription<\/key>\s*<string>[^<]{10,}<\/string>/, "Face ID crashes the app without a usage description");
    assert.match(await file("ios/App/App/App.entitlements"), /<key>aps-environment<\/key>/);
    const delegate = await file("ios/App/App/AppDelegate.swift");
    assert.match(delegate, /capacitorDidRegisterForRemoteNotifications/);
    assert.match(delegate, /capacitorDidFailToRegisterForRemoteNotifications/);
    const project = await file("ios/App/App.xcodeproj/project.pbxproj");
    assert.equal(project.match(/CODE_SIGN_ENTITLEMENTS = "App\/App\$\(ILOV3U_WEATHERKIT\)\.entitlements";/g)?.length, 2);
    // The app plus its three extensions (widgets, notification pictures, the in-place note card), Debug and Release
    // each. The Team ID comes from an uncommitted xcconfig (ios/App/Config), never the project.
    assert.equal(project.match(/DEVELOPMENT_TEAM = /g), null);
    for (const id of ["love.ilov3u.app.widgets", "love.ilov3u.app.notifications", "love.ilov3u.app.notecard"])
      assert.equal(project.match(new RegExp(`PRODUCT_BUNDLE_IDENTIFIER = ${id.replaceAll(".", "\\.")};`, "g"))?.length, 2, id);
    assert.match(project, /Widgets\.appex in Embed Foundation Extensions/);
    assert.match(project, /NotificationService\.appex in Embed Foundation Extensions/);
    assert.match(project, /NotificationContent\.appex in Embed Foundation Extensions/);
    // The PNG header: 1024 × 1024, colour type 2 (RGB, no alpha channel) and no tRNS chunk.
    const png = await readFile(new URL("../ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png", import.meta.url));
    const icon = { width: png.readUInt32BE(16), height: png.readUInt32BE(20), hasAlpha: [4, 6].includes(png[25]) || png.includes("tRNS") };
    assert.deepEqual([icon.width, icon.height, icon.hasAlpha], [1024, 1024, false], "Apple rejects icons with transparency");
    const sw = await file("src/sw.js");
    assert.match(sw, /denylist: \[[^\]]*\\\/install/, "the install page must not be swallowed by the app shell");
  });
} finally {
  await client.close();
}
