// Phase 4a on the server: the jar's plain side (lib/jars.js, routes/jars.js, push/held.js) and the
// legacy notes, letters and jar gone. The notes themselves are sealed items the server can't read;
// what it keeps is which items are jar notes, when each was first drawn, and when the owner last
// heard. Pushes go to a local stand-in for Apple (test-support/fake-apns.mjs).
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { createCipheriv, generateKeyPairSync, randomBytes, randomUUID } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { eq, sql } from "drizzle-orm";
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
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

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
const jars = await import("../server/lib/jars.js");
const { SAMPLE_KINDS } = await import("../server/lib/appTestMode.js");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const { signIn } = await import("./test-support/session.mjs");
const { account } = await import("./test-support/certificates.mjs");
app.onError((error) => {
  throw error;
});

const gateway = await fakeApns();
apns.apnsTransport.origins = { production: gateway.origin, development: gateway.origin };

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

const a1 = await device("a");
const b1 = await device("b");
for (const d of [a1, b1]) await ok(await d.call("mls/account-key", { method: "PUT", body: { accountKey: ACCOUNTS[d.person].accountKey } }));
for (const d of [a1, b1]) await ok(await d.call("mls/devices", { method: "POST", body: { deviceId: d.id, ...ACCOUNTS[d.person].certify(d.id) } }));
await raw.update(schema.devices).set({ pushToken: "b1-token", pushEnv: "production" }).where(eq(schema.devices.id, b1.id));
const quiet = (person, start, end, tz = "UTC") => raw.update(schema.users).set({ tz, quietStart: start, quietEnd: end }).where(eq(schema.users.id, SEEDED_USERS[person]));
await quiet("a", null, null);
await quiet("b", null, null);

const WORDS = "for the heavy days: you're doing better than you think ♡";
function sealed() {
  const cipher = createCipheriv("aes-256-gcm", randomBytes(32), randomBytes(12));
  const body = Buffer.concat([cipher.update(Buffer.from(WORDS)), cipher.final(), cipher.getAuthTag()]);
  return { ciphertext: body.toString("base64"), commitment: randomBytes(32).toString("base64"), paddedSize: body.length };
}
/** A writes a note for B's jar, as the core does: the sealed item, its key message, then the jar. */
async function fill(visibleAt) {
  const id = randomUUID();
  const put = await ok(await a1.call(`items/${id}`, { method: "PUT", body: { version: 1, ...sealed(), visibleAt: visibleAt.toISOString() } }));
  await ok(await a1.call("mls/messages", { method: "POST", body: { message: randomBytes(200).toString("base64"), itemId: id } }));
  await ok(await a1.call(`jars/notes/${id}`, { method: "PUT" }));
  await content.settlePushes();
  return { id, visibleAt: new Date(put.visibleAt) };
}
const pushesTo = (token, from = 0) => gateway.requests.slice(from).filter((r) => r.token === token);

try {
  await test("A note joins the partner's jar at their next 08:00, moved past their quiet hours when 08:00 falls inside them", async () => {
    // Perth (UTC+8, no daylight saving), 20:00 there.
    const evening = new Date("2036-12-20T12:00:00Z");
    await quiet("b", null, null, "Australia/Perth");
    assert.equal((await jars.releaseTime(db, SEEDED_USERS.b, evening)).toISOString(), "2036-12-21T00:00:00.000Z", "08:00 in Perth");
    await quiet("b", "23:00", "09:00", "Australia/Perth");
    assert.equal((await jars.releaseTime(db, SEEDED_USERS.b, evening)).toISOString(), "2036-12-21T01:00:00.000Z", "09:00, the end of their quiet hours");
    // Before 08:00 it's that same morning.
    assert.equal((await jars.releaseTime(db, SEEDED_USERS.b, new Date("2036-12-20T22:30:00Z"))).toISOString(), "2036-12-21T01:00:00.000Z");
    // The phone asks for it (B's time zone and quiet hours stay on the server)...
    const asked = await ok(await a1.call("release/jar"));
    assert.ok(new Date(asked.releaseAt) > new Date());
    // ...and the server keeps the time the phone sends (phase 5a, A7: putItem moves no time).
    const note = await fill(new Date("2036-12-21T00:00:00Z"));
    assert.equal(note.visibleAt.toISOString(), "2036-12-21T00:00:00.000Z");
    await quiet("b", null, null);
  });

  await test("A dated letter whose day falls in the partner's quiet hours opens at its midnight, with a silent push then, not before (A7)", async () => {
    resetLimits();
    // A letter for the 19th (its day starts at 00:00 UTC); B's quiet hours run 22:00–08:00 UTC. The
    // owner's call (phase 5a): it opens at B's midnight anyway, and its push is silent.
    await quiet("b", "22:00", "08:00", "UTC");
    const before = gateway.requests.length;
    const id = randomUUID();
    const put = await ok(await a1.call(`items/${id}`, { method: "PUT", body: { version: 1, ...sealed(), visibleAt: "2036-12-19T00:00:00.000Z" } }));
    assert.equal(put.visibleAt, "2036-12-19T00:00:00.000Z", "kept: the server moves no time");
    await ok(await a1.call("mls/messages", { method: "POST", body: { message: randomBytes(200).toString("base64"), itemId: id } }));
    await content.settlePushes();
    assert.equal(pushesTo("b1-token", before).length, 0, "held: no push when it's written");
    const stub = await ok(await b1.call(`items/${id}`), 403);
    assert.deepEqual([stub.error, new Date(stub.visibleAt).toISOString()], ["held", "2036-12-19T00:00:00.000Z"]);
    assert.ok(!(await held.pushDueItems(db, new Date("2036-12-18T23:59:59Z"))).some((s) => s.id === id), "not a second early");
    const swept = await held.pushDueItems(db, new Date("2036-12-19T00:00:00Z"));
    assert.ok(swept.some((s) => s.id === id));
    await content.settlePushes();
    const pushed = pushesTo("b1-token", before);
    assert.equal(pushed.length, 1);
    assert.equal(pushed[0].payload.ilov3u.item, id);
    assert.deepEqual(pushed[0].payload.aps.alert, { body: content.FALLBACK_WORDS });
    assert.equal(pushed[0].payload.aps["interruption-level"], "passive", "silent: inside B's quiet hours");
    assert.equal(pushed[0].payload.aps.sound, undefined);
    assert.ok(!JSON.stringify(pushed[0].payload).includes("heavy days"));
    assert.equal((await held.pushDueItems(db, new Date("2036-12-19T09:00:00Z"))).filter((s) => s.id === id).length, 0, "pushed once");
    await quiet("b", null, null);
  });

  await test("Notes put in the jar, and joining it in the morning, push nothing to anyone (request 519)", async () => {
    resetLimits();
    await held.pushDueItems(db, new Date("2036-12-21T01:00:00Z"));
    await raw.update(schema.devices).set({ pushToken: "a1-token", pushEnv: "production" }).where(eq(schema.devices.id, a1.id));
    const before = gateway.requests.length;
    const morning = new Date("2036-12-22T08:00:00Z");
    const notes = [await fill(morning), await fill(morning)];
    const swept = await held.pushDueItems(db, new Date("2036-12-22T08:00:30Z"));
    assert.deepEqual(swept.map((s) => [s.id, s.skipped]).sort(), notes.map((n) => [n.id, "jar"]).sort());
    await content.settlePushes();
    assert.equal(gateway.requests.slice(before).filter((r) => r.payload.aps?.alert).length, 0, "no alert, to the owner or the writer");
    assert.deepEqual(await held.pushDueItems(db, new Date("2036-12-22T08:01:00Z")), [], "each is swept once");
    await raw.update(schema.devices).set({ pushToken: null }).where(eq(schema.devices.id, a1.id));
    // Everything so far drawn, for the next test.
    await db.update(schema.jarPulls).set({ pulledAt: new Date("2036-12-22T10:00:00Z") });
  });

  await test("One soft reminder: a note over 24 hours undrawn, in the owner's evening, outside quiet hours, then not for 3 days", async () => {
    resetLimits();
    const at = (iso) => held.remindDueJars(db, new Date(iso));
    const note = await fill(new Date("2036-12-24T08:00:00Z"));
    await held.pushDueItems(db, new Date("2036-12-24T08:00:05Z"));
    const before = gateway.requests.length;
    assert.deepEqual(await at("2036-12-24T19:30:00Z"), [], "that same evening is too soon");
    assert.deepEqual(await at("2036-12-25T18:59:00Z"), [], "not before 19:00");
    assert.deepEqual(await at("2036-12-25T22:00:00Z"), [], "nor late");
    await quiet("b", "19:00", "08:00");
    assert.deepEqual(await at("2036-12-25T19:30:00Z"), [], "never in quiet hours");
    await quiet("b", null, null, "America/New_York");
    assert.deepEqual(await at("2036-12-25T19:30:00Z"), [], "14:30 where they are");
    await quiet("b", null, null);
    assert.deepEqual(await at("2036-12-25T19:30:00Z"), [{ ownerId: SEEDED_USERS.b, itemId: note.id }]);
    assert.equal(pushesTo("b1-token", before).length, 1);
    assert.equal(pushesTo("b1-token", before)[0].payload.ilov3u.item, note.id);
    for (const day of ["25T20:30", "26T19:30", "27T19:30", "28T19:29"]) assert.deepEqual(await at(`2036-12-${day}:00Z`), [], day);
    assert.equal((await at("2036-12-28T19:31:00Z")).length, 1, "3 days later, still undrawn");
    // A pull starts the wait again, with another note still in there.
    const other = await fill(new Date("2036-12-28T08:00:00Z"));
    await ok(await b1.call(`jars/pulls/${note.id}`, { method: "POST" }));
    await db.update(schema.jarPulls).set({ pulledAt: new Date("2037-01-01T12:00:00Z") }).where(eq(schema.jarPulls.itemId, note.id));
    assert.deepEqual(await at("2037-01-01T19:30:00Z"), [], "one was drawn today");
    assert.deepEqual((await at("2037-01-02T19:30:00Z")).map((r) => r.itemId), [other.id]);
    // All drawn: nothing.
    await ok(await b1.call(`jars/pulls/${other.id}`, { method: "POST" }));
    assert.deepEqual(await at("2037-01-09T19:30:00Z"), []);
  });

  await test("A first draw is the owner's to record, once; the row goes with the note (bounded)", async () => {
    const note = await fill(new Date("2036-12-27T08:00:00Z"));
    await ok(await a1.call(`jars/pulls/${note.id}`, { method: "POST" }), 403);
    const first = await ok(await b1.call(`jars/pulls/${note.id}`, { method: "POST" }));
    const again = await ok(await b1.call(`jars/pulls/${note.id}`, { method: "POST" }));
    assert.equal(again.pulledAt, first.pulledAt, "the first draw stays");
    await ok(await b1.call(`jars/pulls/${randomUUID()}`, { method: "POST" }), 404);
    // Only the writer puts their own item in the jar.
    await ok(await b1.call(`jars/notes/${note.id}`, { method: "PUT" }), 403);
    const rows = async () => (await db.select().from(schema.jarPulls).where(eq(schema.jarPulls.itemId, note.id))).length;
    assert.equal(await rows(), 1);
    await ok(await a1.call(`items/${note.id}`, { method: "DELETE" }));
    assert.equal(await rows(), 0, "deleting the note takes its row");
    await ok(await b1.call(`jars/pulls/${note.id}`, { method: "POST" }), 404);
  });

  await test("The legacy notes, letters and jar are gone: their routes answer 404 and their tables don't exist", async () => {
    const id = randomUUID();
    const routes = [
      ["GET", "me/letters"], ["POST", `me/letters/${id}/open`], ["PUT", `me/letters/${id}/reaction`],
      ["GET", "me/notes"], ["POST", `me/notes/${id}/open`], ["PUT", `me/notes/${id}/reaction`],
      ["GET", "me/note-jar"], ["POST", "me/note-jar/pull"], ["GET", "me/note-jar/history"], ["PUT", "me/note-jar/keep"], ["PUT", `me/note-jar/${id}/reaction`],
      ["GET", "write/letters"], ["POST", "write/letters"], ["PUT", `write/letters/${id}`], ["DELETE", `write/letters/${id}`], ["POST", "write/letters/test-announcement"],
      ["GET", "write/love-notes"], ["POST", "write/love-notes"], ["GET", "write/love-notes/inbox"], ["DELETE", `write/love-notes/${id}`], ["POST", "write/love-notes/sweep"],
      ["GET", "write/note-jar"], ["POST", "write/note-jar"], ["PATCH", `write/note-jar/${id}`], ["DELETE", `write/note-jar/${id}`],
      ["GET", "widget/note"], ["POST", `widget/notes/${id}/open`], ["GET", `widget/letters/${id}`], ["POST", `widget/letters/${id}/open`], ["POST", "widget/jar/pull"],
      ["POST", "jobs/love-note"], ["GET", "jobs/note-jar"], ["POST", "jobs/note-jar"], ["POST", "jobs/note-jar-reminder"],
    ];
    for (const [method, route] of routes) {
      const response = await b1.call(route, { method, ...(method === "GET" ? {} : { body: {} }) });
      assert.equal(response.status, 404, `${method} /api/${route}`);
    }
    const { rows } = await raw.execute(sql`SELECT table_name FROM information_schema.tables WHERE table_name IN ('letters', 'love_notes', 'jar_notes')`);
    assert.deepEqual(rows, []);
    // The mascot's letter is app content, and stays.
    const mascot = await ok(await b1.call("me/mascot-letter"));
    assert.ok(mascot.mascot?.title);
  });

  await test("No words in any push: the jar's pushes are content pushes, and no worded sender for notes, letters or the jar is left", async () => {
    assert.ok(gateway.requests.length >= 3, "the tests above pushed");
    for (const { payload } of gateway.requests) {
      assert.deepEqual(Object.keys(payload).sort(), ["aps", "ilov3u"]);
      assert.deepEqual(payload.aps.alert, { body: content.FALLBACK_WORDS });
      assert.equal(payload.aps["mutable-content"], 1);
      assert.ok(!JSON.stringify(payload).includes("heavy days"));
      for (const key of Object.keys(payload.ilov3u)) assert.ok(["v", "space", "item", "version", "messages", "sealed"].includes(key), key);
    }
    assert.deepEqual(SAMPLE_KINDS, ["chat", "tap"], "no worded samples of notes, letters or the jar");
    const plain = apns.apnsNotification({ title: "t", body: "b", kind: "letter" });
    assert.equal(plain.aps["mutable-content"], undefined);
    assert.equal(plain.aps.category, undefined, "letters have no worded category any more");
    // The old worded pushes' words appear nowhere in the server.
    const WORDED = /a new letter for you|waiting in your letters|little notes? in your jar|slipped (a|some) new notes?|waiting since this morning|a little note for you|on your doodle/i;
    const walk = (dir) => readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? walk(join(dir, name)) : [join(dir, name)]));
    const hits = walk(new URL("../server", import.meta.url).pathname).filter((file) => file.endsWith(".js") && WORDED.test(readFileSync(file, "utf8")));
    assert.deepEqual(hits, []);
  });

  await test("Locked notifications and the Face ID app lock: each person's own, off by default", async () => {
    const before = await ok(await b1.call("account"));
    assert.equal(before.lockedNotifications, false);
    assert.equal(before.appLock, false);
    const after = await ok(await b1.call("account", { method: "PATCH", body: { lockedNotifications: true, appLock: true } }));
    assert.deepEqual([after.lockedNotifications, after.appLock], [true, true]);
    assert.equal((await ok(await a1.call("account"))).lockedNotifications, false, "the partner's stays theirs");
    await ok(await b1.call("account", { method: "PATCH", body: { lockedNotifications: "yes" } }), 400);
  });
} finally {
  await gateway.close();
}
