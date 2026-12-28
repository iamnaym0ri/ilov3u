// The Notes widget's push registration (4a's open item, on in 4b): the widget extension gives its
// WidgetKit push token with the device's extension key (POST /api/widget/push-token), and a content
// item the partner sends wakes their widgets with a `widgets` push that carries nothing but
// "content changed" (server/push/widgets.js), notifications on or off. Pushes go to a local
// stand-in for Apple (test-support/fake-apns.mjs).
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { generateKeyPairSync, randomBytes, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { SEEDED_USERS, testDb } from "./test-support/db.mjs";
import { fakeApns } from "./test-support/fake-apns.mjs";

for (const name of ["DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY"])
  process.env[name] = "";
process.env.NODE_ENV = "production";
process.env.ILOV3U_ENV = "production";
// Production refuses to start without these (QC6 F2); a test that sets one itself keeps its own.
for (const [name, value] of Object.entries(productionBootVars())) if (!process.env[name]) process.env[name] = value;
process.env.SUB_HASH_SECRET = randomBytes(32).toString("base64url");
process.env.DATABASE_URL = "postgresql://test:test@db.example.invalid/ilov3u";
process.env.VERCEL_ENV = "production";
process.env.SITE_URL = "https://ilov3u.love";
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

const PEM = generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ type: "pkcs8", format: "pem" });
const { raw, db } = await testDb();
const { env } = await import("../server/env.js");
Object.assign(env, { apnsKey: PEM.replace(/\n/g, "\\n"), apnsKeyId: "KEYID12345", apnsTeamId: "TEAMID1234", apnsBundleId: "love.ilov3u.app" });
const { default: app } = await import("../server/app.js");
const { schema } = await import("../server/db/client.js");
const apns = await import("../server/push/apns.js");
const content = await import("../server/push/content.js");
const { signIn } = await import("./test-support/session.mjs");
app.onError((error) => {
  throw error;
});
const gateway = await fakeApns({ answer: (token) => (token === "f".repeat(64) ? [410, "Unregistered"] : [200]) });
apns.apnsTransport.origins = { production: gateway.origin, development: gateway.origin };

async function phone(person) {
  const session = await signIn(SEEDED_USERS[person], { db: raw, platform: "ios" });
  const call = (route, { method = "GET", body, auth = session.auth } = {}) =>
    app.request(`/api/${route}`, { method, headers: { "x-ilov3u": "1", authorization: auth, ...(body === undefined ? {} : { "content-type": "application/json" }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  const key = (await (await call(`devices/${session.deviceId}/extension-key`, { method: "POST" })).json()).key;
  return { ...session, call, key };
}
const a = await phone("a");
const b = await phone("b");
const item = async (author) => {
  const id = randomUUID();
  await db.insert(schema.sealedItems).values({ id, version: 1, authorUserId: SEEDED_USERS[author.person ?? "a"], authorDeviceId: author.deviceId, paddedSize: 64, ciphertext: randomBytes(64).toString("base64"), commitment: randomBytes(32).toString("base64") });
  return id;
};
const TOKEN = "ab".repeat(32);

try {
  await test("The widget gives its push token with the extension key; anything else is refused", async () => {
    const register = (body, auth = `Bearer ${b.key}`) => b.call("widget/push-token", { method: "POST", body, auth });
    assert.equal((await register({ token: TOKEN, env: "production" })).status, 200);
    const [row] = await raw.select().from(schema.devices).where(eq(schema.devices.id, b.deviceId));
    assert.deepEqual([row.widgetPushToken, row.widgetPushEnv, row.pushToken], [TOKEN, "production", null], "its own column: not the app's notification token");
    for (const body of [{ token: "not-hex" }, { token: "ab" }, { token: TOKEN, env: "staging" }, { token: TOKEN, extra: 1 }, { token: TOKEN, kinds: ["NotesWidget"] }]) assert.equal((await register(body)).status, 400, JSON.stringify(body));
    assert.equal((await register({ token: TOKEN }, "")).status, 401);
  });

  await test("The partner's item wakes their widgets with nothing but 'content changed'", async () => {
    const before = gateway.requests.length;
    const sent = await content.pushItem(db, { itemId: await item({ ...a, person: "a" }) });
    assert.equal(sent.widgets.sent, 1, "b's widgets, though b has no notification token");
    const pushes = gateway.requests.slice(before);
    assert.equal(pushes.length, 1);
    const [push] = pushes;
    assert.equal(push.token, TOKEN);
    assert.equal(push.headers["apns-push-type"], "widgets");
    assert.equal(push.headers["apns-topic"], "love.ilov3u.app.push-type.widgets");
    assert.deepEqual(push.payload, { aps: { "content-changed": true } }, "no ids, no words");
    // The author's own widgets aren't woken by their own item.
    await b.call("widget/push-token", { method: "POST", body: { token: "cd".repeat(32) }, auth: `Bearer ${a.key}` });
    const again = gateway.requests.length;
    await content.pushItem(db, { itemId: await item({ ...a, person: "a" }) });
    assert.deepEqual(gateway.requests.slice(again).map((r) => r.token), [TOKEN]);
  });

  await test("A drawing on the lock screen (request 503): the phone asks for itself; Apple gets an opaque id, nothing is stored", async () => {
    const start = "12".repeat(80);
    const id = randomUUID();
    const ask = (body, auth = `Bearer ${b.key}`) => b.call("widget/live-start", { method: "POST", body, auth });
    const before = gateway.requests.length;
    const row = async () => JSON.stringify((await raw.select().from(schema.devices).where(eq(schema.devices.id, b.deviceId)))[0]);
    assert.deepEqual(await (await ask({ token: start, id })).json(), { started: true });
    const [push] = gateway.requests.slice(before);
    assert.equal(push.token, start);
    assert.deepEqual([push.headers["apns-push-type"], push.headers["apns-topic"], push.headers["apns-priority"]], ["liveactivity", "love.ilov3u.app.push-type.liveactivity", "10"]);
    const { timestamp, "stale-date": stale, ...aps } = push.payload.aps;
    assert.equal(stale - timestamp, 8 * 3600);
    assert.deepEqual(aps, { event: "start", "attributes-type": "DrawnAttributes", attributes: {}, "content-state": { id }, alert: { title: "something new ♡", body: "" } });
    assert.deepEqual(Object.keys(push.payload), ["aps"]);
    assert.doesNotMatch(await row(), new RegExp(`${start}|${id}`), "not kept");
    for (const body of [{ token: "zz", id }, { token: start }, { token: start, id: "a drawing" }, { token: start, id, item: id }]) assert.equal((await ask(body)).status, 400);
    assert.equal((await ask({ token: start, id }, "")).status, 401);
    // Quiet hours: nothing lights up.
    await raw.update(schema.users).set({ tz: "UTC", quietStart: "00:00", quietEnd: "23:59" }).where(eq(schema.users.id, SEEDED_USERS.b));
    const { startOnLockScreen } = await import("../server/push/liveStart.js");
    assert.deepEqual(await startOnLockScreen(db, { deviceId: b.deviceId, userId: SEEDED_USERS.b }, { token: start, id }, { now: new Date("2026-12-25T12:00:00Z") }), { started: false, reason: "quiet" });
    // Awake all the same (ilov3u was used in the last 30 minutes): it starts. One line says so each time, with no id and no token.
    const lines = [];
    const at = { now: new Date("2026-12-25T12:00:00Z"), log: (line) => lines.push(line) };
    const who = { deviceId: b.deviceId, userId: SEEDED_USERS.b };
    assert.deepEqual(await startOnLockScreen(db, who, { token: start, id, awake: true }, at), { started: true });
    await startOnLockScreen(db, who, { token: start, id, awake: false }, at);
    assert.deepEqual(lines, ["live-start started", "live-start quiet"]);
    // Request 579: a start token Apple knows no more (410): the phone is told, and drops it.
    const over = await startOnLockScreen(db, who, { token: "f".repeat(64), id, awake: true }, { ...at, log: () => {} });
    assert.deepEqual([over.started, over.reason, over.dead], [false, "apple", true]);
    await raw.update(schema.users).set({ quietStart: null, quietEnd: null }).where(eq(schema.users.id, SEEDED_USERS.b));
  });

  await test("A token Apple says is gone is forgotten; signing the device out forgets it too", async () => {
    await b.call("widget/push-token", { method: "POST", body: { token: "f".repeat(64) }, auth: `Bearer ${b.key}` });
    await content.pushItem(db, { itemId: await item({ ...a, person: "a" }) });
    assert.equal((await raw.select().from(schema.devices).where(eq(schema.devices.id, b.deviceId)))[0].widgetPushToken, null);
    await b.call("widget/push-token", { method: "POST", body: { token: TOKEN }, auth: `Bearer ${b.key}` });
    assert.equal((await b.call(`devices/${b.deviceId}`, { method: "DELETE" })).status, 200);
    assert.equal((await raw.select().from(schema.devices).where(eq(schema.devices.id, b.deviceId)))[0].widgetPushToken, null);
  });
} finally {
  await content.settlePushes();
  await gateway.close();
}
