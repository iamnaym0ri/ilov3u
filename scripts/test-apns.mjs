// The in-house APNs sender (server/push/apns.js) and the content pushes (push/content.js,
// push/held.js), against a local http2 server standing in for Apple (test-support/fake-apns.mjs):
// the provider token and its refresh, a 410 clearing a token, the sandbox fallback, content pushes
// that carry no words (the fallback, the ids, the messages and the small sealed item while they
// fit in 4 KB), quiet hours, the per-device cap, and held items pushed at their visible_at, also
// after the server restarts. No network beyond 127.0.0.1.
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawn } from "node:child_process";
import { createCipheriv, createPublicKey, generateKeyPairSync, randomBytes, randomUUID, verify } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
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
// Production needs a database address to start (server/env.js); never connected: testDb() hands the server its own.
process.env.DATABASE_URL = "postgresql://test:test@db.example.invalid/ilov3u";
process.env.VERCEL_ENV = "production";
process.env.SITE_URL = "https://ilov3u.love";
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
globalThis.fetch = () => { throw new Error("External network is disabled in these tests"); };

// A throwaway signing key, made here: the tests never see a real one.
const signing = generateKeyPairSync("ec", { namedCurve: "P-256" });
const PEM = signing.privateKey.export({ type: "pkcs8", format: "pem" });

const { raw, db } = await testDb();
const { env } = await import("../server/env.js");
Object.assign(env, { apnsKey: PEM.replace(/\n/g, "\\n"), apnsKeyId: "KEYID12345", apnsTeamId: "TEAMID1234", apnsBundleId: "love.ilov3u.app" });
const { default: app } = await import("../server/app.js");
const { schema } = await import("../server/db/client.js");
const apns = await import("../server/push/apns.js");
const content = await import("../server/push/content.js");
const held = await import("../server/push/held.js");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const { signIn } = await import("./test-support/session.mjs");
const { account } = await import("./test-support/certificates.mjs");
app.onError((error) => { throw error; });

const production = await fakeApns({ name: "production", answer: (token) => (token.startsWith("gone") ? [410, "Unregistered"] : token.startsWith("sandbox") || token.startsWith("nowhere") ? [400, "BadDeviceToken"] : token.startsWith("busy") ? [429, "TooManyRequests"] : [200]) });
const sandbox = await fakeApns({ name: "development", answer: (token) => (token.startsWith("nowhere") ? [400, "BadDeviceToken"] : [200]) });
apns.apnsTransport.origins = { production: production.origin, development: sandbox.origin };
const clear = () => {
  production.requests.length = 0;
  sandbox.requests.length = 0;
};

const ACCOUNTS = { a: account(SEEDED_USERS.a), b: account(SEEDED_USERS.b) };
async function device(person) {
  const { deviceId: id, auth } = await signIn(SEEDED_USERS[person], { db: raw, platform: "ios" });
  const call = (route, { method = "GET", body } = {}) =>
    app.request(`/api/${route}`, { method, headers: { "x-ilov3u": "1", authorization: auth, ...(body === undefined ? {} : { "content-type": "application/json" }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  return { id, person, call };
}
const ok = async (response, status = 200) => {
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
};
const setToken = (id, token, pushEnv = "production") => raw.update(schema.devices).set({ pushToken: token, pushEnv }).where(eq(schema.devices.id, id));
const deviceRow = async (id) => (await raw.select().from(schema.devices).where(eq(schema.devices.id, id)))[0];

const a1 = await device("a");
const b1 = await device("b");
const b2 = await device("b");
for (const d of [a1, b1]) await ok(await d.call("mls/account-key", { method: "PUT", body: { accountKey: ACCOUNTS[d.person].accountKey } }));
for (const d of [a1, b1, b2]) await ok(await d.call("mls/devices", { method: "POST", body: { deviceId: d.id, ...ACCOUNTS[d.person].certify(d.id) } }));
// No quiet hours to start with (the default is 22:00 to 08:00); one test turns them on.
await raw.update(schema.users).set({ tz: "UTC", quietStart: null, quietEnd: null });

// The words an item holds, sealed the way a phone would (a key the server never sees).
const WORDS = "meet me by the blue door at seven ♡";
function sealedItem(text = WORDS, pad = 0) {
  const key = randomBytes(32);
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  const body = Buffer.concat([cipher.update(Buffer.from(text + " ".repeat(pad))), cipher.final(), cipher.getAuthTag()]);
  return { ciphertext: body.toString("base64"), commitment: randomBytes(32).toString("base64"), paddedSize: body.length };
}
async function sendItem(from, { visibleAt, pad = 0, message = randomBytes(300).toString("base64") } = {}) {
  const id = randomUUID();
  const item = sealedItem(WORDS, pad);
  await ok(await from.call(`items/${id}`, { method: "PUT", body: { version: 1, ...item, ...(visibleAt ? { visibleAt: visibleAt.toISOString() } : {}) } }));
  await ok(await from.call("mls/messages", { method: "POST", body: { message, itemId: id } }));
  await content.settlePushes();
  return { id, item };
}
const drain = async (d) => {
  const inbox = await ok(await d.call("mls/inbox"));
  if (inbox.messages.length) await ok(await d.call("mls/inbox/ack", { method: "POST", body: { seqs: inbox.messages.map((m) => m.seq) } }));
};

try {
  await test("The provider token: ES256 for the team and key, kept 40 minutes, then a new one", async () => {
    let now = Date.UTC(2026, 11, 9, 8, 0, 0);
    apns.apnsTransport.now = () => now;
    apns.resetApns();
    const first = apns.currentToken();
    const [head, claims, signature] = first.split(".");
    assert.deepEqual(JSON.parse(Buffer.from(head, "base64url")), { alg: "ES256", kid: "KEYID12345" });
    assert.deepEqual(JSON.parse(Buffer.from(claims, "base64url")), { iss: "TEAMID1234", iat: now / 1000 });
    const publicKey = createPublicKey(signing.privateKey);
    assert.ok(verify("sha256", Buffer.from(`${head}.${claims}`), { key: publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(signature, "base64url")), "a JOSE ES256 signature");
    assert.equal(Buffer.from(signature, "base64url").length, 64);
    now += 39 * 60_000;
    assert.equal(apns.currentToken(), first, "the same token inside 40 minutes");
    now += 2 * 60_000;
    const second = apns.currentToken();
    assert.notEqual(second, first, "a new one after 40 minutes");
    assert.equal(JSON.parse(Buffer.from(second.split(".")[1], "base64url")).iat, now / 1000);

    // The gateway sees the token as a bearer, with the topic and push type.
    clear();
    await setToken(b1.id, "ok-1");
    const sent = await apns.sendNative(db, { title: "t", body: "b", kind: "chat" }, { userIds: [SEEDED_USERS.b] });
    assert.equal(sent.sent, 1);
    const [request] = production.requests;
    assert.equal(request.headers.authorization, `bearer ${second}`);
    assert.equal(request.headers["apns-topic"], "love.ilov3u.app");
    assert.equal(request.headers["apns-push-type"], "alert");

    // Apple calls a 45-minute-old token expired (a skewed clock): renewed once, and sent again.
    now += 45 * 60_000 - 1;
    const stale = apns.currentToken();
    now += 1;
    let refusedOnce = false;
    const expiring = await fakeApns({ answer: () => (refusedOnce ? [200] : ((refusedOnce = true), [403, "ExpiredProviderToken"])) });
    apns.apnsTransport.origins = { production: expiring.origin, development: sandbox.origin };
    try {
      now += 20 * 60_000;
      const answer = await apns.postToApns("production", "ok-2", apns.apnsNotification({ title: "t", body: "b" }));
      assert.equal(answer.status, 200);
      assert.equal(expiring.requests.length, 2);
      assert.notEqual(expiring.requests[1].headers.authorization, `bearer ${stale}`);
    } finally {
      apns.apnsTransport.origins = { production: production.origin, development: sandbox.origin };
      await expiring.close();
      apns.apnsTransport.now = () => Date.now();
      apns.resetApns();
    }
  });

  await test("A 410 clears the device's token; a 429 keeps it for next time", async () => {
    clear();
    await setToken(b1.id, "gone-1");
    await setToken(b2.id, "busy-1");
    const result = await apns.sendNative(db, { title: "t", body: "b", kind: "note" }, { userIds: [SEEDED_USERS.b] });
    assert.deepEqual([result.sent, result.failed, result.targets], [0, 2, 2]);
    assert.equal((await deviceRow(b1.id)).pushToken, null, "410: gone");
    assert.match((await deviceRow(b1.id)).lastError, /^410: Unregistered/);
    assert.equal((await deviceRow(b2.id)).pushToken, "busy-1", "429: kept");
  });

  await test("BadDeviceToken in production falls back to the sandbox, and the device moves there", async () => {
    clear();
    await setToken(b1.id, "sandbox-1");
    await setToken(b2.id, "nowhere-1");
    const result = await apns.sendNative(db, { title: "t", body: "b", kind: "chat" }, { userIds: [SEEDED_USERS.b] });
    assert.equal(result.sent, 1);
    assert.deepEqual(sandbox.requests.map((r) => r.token).sort(), ["nowhere-1", "sandbox-1"]);
    const moved = await deviceRow(b1.id);
    assert.deepEqual([moved.pushToken, moved.pushEnv], ["sandbox-1", "development"]);
    assert.equal((await deviceRow(b2.id)).pushToken, null, "unknown in both places: cleared");
    // Next time it goes straight to the sandbox.
    clear();
    await apns.sendNative(db, { title: "t", body: "b", kind: "chat" }, { userIds: [SEEDED_USERS.b] });
    assert.deepEqual([production.requests.length, sandbox.requests.length], [0, 1]);
  });

  await test("A content push carries no words: the fallback, the ids, then the messages and the small sealed item while they fit in 4 KB", async () => {
    resetLimits();
    await setToken(b1.id, "ok-b1");
    await setToken(b2.id, "ok-b2");
    await setToken(a1.id, "ok-a1");
    await drain(b1);
    await drain(b2);
    clear();
    const { id, item } = await sendItem(a1);
    const sent = production.requests;
    assert.deepEqual(sent.map((r) => r.token).sort(), ["ok-b1", "ok-b2"], "the partner's devices only");
    for (const request of sent) {
      const { aps, ilov3u, ...rest } = request.payload;
      assert.deepEqual(rest, {}, "nothing but aps and ilov3u");
      assert.deepEqual(aps, { alert: { body: "something new ♡" }, sound: "default", "mutable-content": 1 });
      assert.deepEqual(Object.keys(ilov3u).sort(), ["item", "messages", "sealed", "space", "v", "version"]);
      assert.equal(ilov3u.item, id);
      assert.equal(ilov3u.messages.length, 1);
      assert.equal(ilov3u.messages[0].kind, "message");
      assert.deepEqual(ilov3u.sealed, { ciphertext: item.ciphertext, commitment: item.commitment });
      assert.ok(request.bytes <= 4096);
      const text = JSON.stringify(request.payload);
      for (const word of ["meet", "blue door", "seven", Buffer.from(WORDS).toString("base64")]) assert.ok(!text.includes(word), `no "${word}"`);
      assert.equal(request.headers["apns-push-type"], "alert");
    }
    // A big item: the messages still fit, the sealed item doesn't.
    clear();
    const big = await sendItem(a1, { pad: 3000 });
    for (const request of production.requests) {
      assert.ok(request.bytes <= 4096);
      assert.equal(request.payload.ilov3u.sealed, undefined);
      assert.equal(request.payload.ilov3u.messages.length, 2, "the waiting one and the new one, in order");
      assert.equal(request.payload.ilov3u.item, big.id);
    }
    // A message too big for a push: no messages (the phone fetches its inbox), the small item still goes.
    clear();
    await sendItem(a1, { message: randomBytes(4000).toString("base64") });
    for (const request of production.requests) assert.deepEqual(Object.keys(request.payload.ilov3u).sort(), ["item", "sealed", "space", "v", "version"]);
    // Neither fits: the ids alone.
    const only = content.contentNotification({ spaceId: randomUUID(), itemId: randomUUID(), version: 1, messages: [{ seq: 1, kind: "message", body: "A".repeat(5000) }], sealed: { ciphertext: "B".repeat(5000), commitment: "C".repeat(44) } });
    assert.deepEqual(Object.keys(only.toJSON().ilov3u).sort(), ["item", "space", "v", "version"]);
    assert.ok(only.bytes <= 4096);
    // An item that isn't the sender's, or a second key message for the same item, sends nothing more.
    clear();
    await ok(await b1.call("mls/messages", { method: "POST", body: { message: randomBytes(64).toString("base64"), itemId: id } }));
    await ok(await a1.call("mls/messages", { method: "POST", body: { message: randomBytes(64).toString("base64"), itemId: id } }));
    await ok(await a1.call("mls/messages", { method: "POST", body: { message: randomBytes(64).toString("base64") } }));
    await content.settlePushes();
    assert.equal(production.requests.length, 0);
  });

  await test("Quiet hours make it passive and silent; past the per-device cap the alert waits", async () => {
    resetLimits();
    await drain(b1);
    await drain(b2);
    await raw.update(schema.users).set({ tz: "UTC", quietStart: "00:00", quietEnd: "00:00" }).where(eq(schema.users.id, SEEDED_USERS.b));
    clear();
    await sendItem(a1);
    for (const request of production.requests) {
      assert.equal(request.payload.aps["interruption-level"], "passive");
      assert.equal(request.payload.aps.sound, undefined);
      assert.equal(request.payload.aps.alert.body, "something new ♡", "it still arrives");
    }
    // No zone saved yet (request 498): the same hours hush nothing.
    await raw.update(schema.users).set({ tz: null }).where(eq(schema.users.id, SEEDED_USERS.b));
    clear();
    await sendItem(a1);
    assert.ok(production.requests.length > 0);
    for (const request of production.requests) {
      assert.equal(request.payload.aps.sound, "default");
      assert.equal(request.payload.aps["interruption-level"], undefined);
    }
    await raw.update(schema.users).set({ tz: "UTC", quietStart: null, quietEnd: null }).where(eq(schema.users.id, SEEDED_USERS.b));
    resetLimits();
    clear();
    for (let i = 0; i < content.CONTENT_PUSH_CAP.limit + 2; i++) await sendItem(a1, { message: randomBytes(32).toString("base64") });
    const perDevice = production.requests.filter((r) => r.token === "ok-b1").length;
    assert.equal(perDevice, content.CONTENT_PUSH_CAP.limit, "the cap, per device");
    resetLimits();
    await drain(b1);
    await drain(b2);
  });

  await test("A held item is pushed when its time comes, not before; its writer hears it went (2l)", async () => {
    clear();
    const visibleAt = new Date(Date.now() + 1500);
    const { id } = await sendItem(a1, { visibleAt });
    assert.equal(production.requests.length, 0, "not while it's held");
    const [row] = await db.select({ pushState: schema.sealedItems.pushState }).from(schema.sealedItems).where(eq(schema.sealedItems.id, id));
    assert.equal(row.pushState, "waiting");
    assert.deepEqual(await held.pushDueItems(db), [], "not due yet");
    const sweeper = held.startHeldPushes({ intervalMs: 100 });
    try {
      const deadline = Date.now() + 5000;
      while (production.requests.length < 3 && Date.now() < deadline) await new Promise((r) => setTimeout(r, 50));
    } finally {
      sweeper.stop();
    }
    await content.settlePushes();
    const toPartner = production.requests.filter((r) => r.token !== "ok-a1");
    assert.deepEqual(toPartner.map((r) => r.token).sort(), ["ok-b1", "ok-b2"]);
    for (const request of toPartner) {
      assert.equal(request.payload.ilov3u.item, id);
      assert.ok(request.at >= visibleAt.getTime(), "not before its time");
      assert.ok(request.at - visibleAt.getTime() < 1500, "on time (one sweep)");
      assert.ok(request.payload.ilov3u.sealed?.ciphertext, "the ciphertext goes with it once it's visible");
      assert.equal(request.payload.ilov3u.delivered, undefined);
    }
    // The writer's own phone: "delivered", the ids, the same neutral words, nothing sealed.
    const toWriter = production.requests.filter((r) => r.token === "ok-a1");
    assert.equal(toWriter.length, 1);
    assert.equal(toWriter[0].payload.ilov3u.item, id);
    assert.equal(toWriter[0].payload.ilov3u.delivered, true);
    assert.equal(toWriter[0].payload.ilov3u.sealed, undefined);
    assert.equal(toWriter[0].payload.aps.alert.body, "something new ♡");
    assert.deepEqual(Object.keys(toWriter[0].payload.ilov3u).sort(), ["delivered", "item", "space", "v", "version"]);
    clear();
    assert.deepEqual(await held.pushDueItems(db), [], "once only");
    // An item that was never held tells its writer nothing.
    await sendItem(a1);
    await content.settlePushes();
    assert.ok(!production.requests.some((r) => r.token === "ok-a1"), "only held items are told back");
  });

  await test("A dated letter in the partner's quiet hours keeps its time and arrives silently (A7); the server moves no time", async () => {
    // The owner's call (phase 5a): a letter opens at the receiver's midnight even in their quiet
    // hours, with a silent push. Notes and surprises come already moved by the phone (shared/quietHours.js).
    resetLimits();
    await drain(b1);
    await drain(b2);
    await raw.update(schema.users).set({ tz: "UTC", quietStart: "00:00", quietEnd: "00:00" }).where(eq(schema.users.id, SEEDED_USERS.b));
    try {
      clear();
      const visibleAt = new Date(Date.now() + 1500);
      const { id } = await sendItem(a1, { visibleAt });
      const [row] = await db.select({ visibleAt: schema.sealedItems.visibleAt }).from(schema.sealedItems).where(eq(schema.sealedItems.id, id));
      assert.equal(row.visibleAt.toISOString(), visibleAt.toISOString(), "stored as the phone sent it, inside B's quiet hours");
      assert.equal(production.requests.length, 0, "held until then");
      await new Promise((r) => setTimeout(r, Math.max(0, visibleAt.getTime() - Date.now() + 50)));
      await held.pushDueItems(db);
      await content.settlePushes();
      const toB = production.requests.filter((r) => r.payload.ilov3u?.item === id && r.token !== "ok-a1");
      assert.equal(toB.length, 2, "both of B's devices, at its time");
      for (const request of toB) {
        assert.ok(request.at >= visibleAt.getTime(), "not before");
        assert.equal(request.payload.aps["interruption-level"], "passive", "silent in quiet hours");
        assert.equal(request.payload.aps.sound, undefined);
      }
      // A scheduled note's time inside the quiet hours is the phone's to move: what the phone
      // sends is what the server keeps.
      const { sendAtFor } = await import("../shared/quietHours.js");
      const night = new Date("2026-12-20T23:30:00Z");
      const moved = sendAtFor(night, { tz: "UTC", quiet: { start: "22:00", end: "08:00" } });
      assert.equal(moved.toISOString(), "2026-12-21T08:00:00.000Z");
      assert.equal(sendAtFor(night, { tz: "UTC", quiet: null }).toISOString(), night.toISOString());
    } finally {
      await raw.update(schema.users).set({ quietStart: null, quietEnd: null }).where(eq(schema.users.id, SEEDED_USERS.b));
      resetLimits();
      await drain(b1);
      await drain(b2);
    }
  });

  await test("A held item whose time came while the server was down is pushed when it boots", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "ilov3u-held-"));
    const child = (phase) =>
      new Promise((resolve, reject) => {
        const proc = spawn(process.execPath, [new URL("./test-support/held-restart-child.mjs", import.meta.url).pathname, phase, dir, production.origin], { stdio: ["ignore", "pipe", "inherit"], env: { ...process.env, APNS_KEY: PEM.replace(/\n/g, "\\n") } });
        let out = "";
        proc.stdout.on("data", (d) => (out += d));
        proc.on("exit", (code) => (code === 0 ? resolve(JSON.parse(out.trim().split("\n").at(-1))) : reject(new Error(`${phase} exited ${code}`))));
      });
    try {
      clear();
      const setup = await child("setup");
      assert.equal(production.requests.length, 0, "the first run ends before the item is due");
      await new Promise((r) => setTimeout(r, Math.max(0, setup.visibleAt - Date.now() + 200)));
      const boot = await child("boot");
      assert.equal(boot.pushed, 1);
      assert.equal(production.requests.length, 1);
      assert.equal(production.requests[0].payload.ilov3u.item, setup.itemId);
      assert.equal(production.requests[0].token, setup.token);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
  await test("An accepted invite tells the inviter's devices, and only them; a failed push doesn't fail the accept", async () => {
    const newcomer = async (token) => {
      const [user] = await raw.insert(schema.users).values({ ageConfirmedAt: new Date(), tz: "UTC", quietStart: null, quietEnd: null }).returning({ id: schema.users.id });
      const { deviceId: id, auth } = await signIn(user.id, { db: raw, platform: "ios" });
      const call = (route, { method = "GET", body } = {}) =>
        app.request(`/api/${route}`, { method, headers: { "x-ilov3u": "1", authorization: auth, ...(body === undefined ? {} : { "content-type": "application/json" }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      // With no space yet, the phone can already say where its notifications go.
      await ok(await call(`devices/${id}/push`, { method: "PUT", body: { token: "ab".repeat(32), env: "production" } }));
      await setToken(id, token);
      return { userId: user.id, call };
    };
    const join = async (inviter, joiner) => {
      const id = randomBytes(16).toString("hex");
      await ok(await inviter.call("invites", { method: "POST", body: { id, card: "Y2FyZA==", offer: "b2ZmZXI=" } }), 201);
      assert.equal((await ok(await inviter.call("invites"))).joinPush, true);
      clear();
      const joined = await ok(await joiner.call(`invites/${id}/accept`, { method: "POST", body: { reply: "cmVwbHk=" } }));
      await content.settlePushes();
      return joined;
    };
    await join(await newcomer("inviter-1"), await newcomer("joiner-1"));
    assert.deepEqual(production.requests.map((r) => r.token), ["inviter-1"]);
    assert.deepEqual(production.requests[0].payload.aps.alert, { title: "ilov3u", body: "your person is here ♡" });
    assert.equal(production.requests[0].payload.navigate, "/world");

    const locked = await newcomer("inviter-2");
    await raw.update(schema.users).set({ lockedNotifications: true }).where(eq(schema.users.id, locked.userId));
    await join(locked, await newcomer("joiner-2"));
    assert.equal(production.requests[0].payload.aps.alert.body, "something new ♡");

    const { spaceId } = await join(await newcomer("gone-3"), await newcomer("joiner-3"));
    assert.ok(spaceId, "Apple refused the push, and they're paired all the same");
  });
} finally {
  apns.resetApns();
  await production.close();
  await sandbox.close();
}
