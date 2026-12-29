// Two spaces side by side, through the real API: nothing one couple writes reaches the other's
// home, jar, chat, play, files or widgets, and ids from one space open nothing in the other. (Notes, letters
// and jar notes are sealed items since phase 4a: the items' own isolation is test-delivery.mjs's;
// here, the jar's plain rows.)
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";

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

const { client, raw, seedSpace, forSpace } = await testDb();
const spaceOne = forSpace(SEEDED_SPACE_ID);
const OTHER = randomUUID();
const OTHER_USERS = { a: randomUUID(), b: randomUUID() };
await seedSpace({ spaceId: OTHER, users: OTHER_USERS });
const { signIn } = await import("./test-support/session.mjs");
const { schema } = await import("../server/db/client.js");
const handlers = await import("../api/index.js");
const { default: app } = await import("../server/app.js");
app.onError((error) => { throw error; });

function request(route, { method = "GET", auth, body, headers = {} } = {}) {
  const original = new URL(`/api/${route}`, "https://ilov3u.love");
  const rewritten = new URL("/api", original);
  rewritten.search = original.search;
  rewritten.searchParams.set("__route", original.pathname.slice(5));
  return handlers[method](new Request(rewritten, {
    method,
    headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), ...headers, ...(body === undefined ? {} : { "content-type": "application/json" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }));
}
const json = async (response, status = 200) => {
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
};
// Everyone signs in the same way: a device and its session (test-support/session.mjs).
const phones = {
  one: { a: await signIn(SEEDED_USERS.a, { db: raw, platform: "ios" }), b: await signIn(SEEDED_USERS.b, { db: raw, platform: "ios" }) },
  two: { a: await signIn(OTHER_USERS.a, { db: raw, platform: "ios" }), b: await signIn(OTHER_USERS.b, { db: raw, platform: "ios" }) },
};
const one = { a: phones.one.a.auth, b: phones.one.b.auth };
const two = { a: phones.two.a.auth, b: phones.two.b.auth };
/** An extension key for that phone's widgets. */
const extensionKey = async (phone) => (await json(await request(`devices/${phone.deviceId}/extension-key`, { method: "POST", auth: phone.auth }), 201)).key;

try {
  await test("Each person's session opens their own space, with their own partner", async () => {
    const me = await json(await request("session", { auth: two.a }));
    assert.equal(me.space.id, OTHER);
    assert.deepEqual([me.me.id, me.partner.id], [OTHER_USERS.a, OTHER_USERS.b]);
    assert.equal((await json(await request("session", { auth: one.b }))).space.id, SEEDED_SPACE_ID);
  });

  const written = {};
  await test("The first couple writes in every corner of their space", async () => {
    // A sealed jar note (its words are only ever ciphertext), put in partner a's jar.
    written.jar = randomUUID();
    await spaceOne.insert(schema.sealedItems).values({ id: written.jar, version: 1, authorUserId: SEEDED_USERS.b, authorDeviceId: phones.one.b.deviceId, paddedSize: 256, ciphertext: randomBytes(256).toString("base64"), commitment: randomBytes(32).toString("base64") });
    await json(await request(`jars/notes/${written.jar}`, { method: "PUT", auth: one.b }));
    // A chat message: a sealed item since phase 5a, like everything said between them.
    written.message = randomUUID();
    await spaceOne.insert(schema.sealedItems).values({ id: written.message, version: 1, authorUserId: SEEDED_USERS.b, authorDeviceId: phones.one.b.deviceId, paddedSize: 256, ciphertext: randomBytes(256).toString("base64"), commitment: randomBytes(32).toString("base64") });
    // The shrine (5b) and the dates (5c) are sealed items like the message above; the drawer's
    // sticker joins the space's own plain collection.
    await json(await request("me/drawer", { method: "POST", auth: one.b }));
    await json(await request("me/games/memory-drawer/opened", { method: "POST", auth: one.a }));
    // A finished game: progress, a best and a sticker, all the first space's (phase 7a).
    written.finished = await json(await request("me/games/cards/finish", { method: "POST", auth: one.a, body: { result: { streak: 10 } } }));
    written.key = await extensionKey(phones.one.a);
    // Two or three stickers: on some days the drawer's own is one of the game's.
    written.stickers = (await json(await request("me/glance", { auth: one.a }))).counts.stickers;
    assert.ok([2, 3].includes(written.stickers));
    // The first couple sees it all.
    assert.equal((await spaceOne.select().from(schema.jarPulls).where(eq(schema.jarPulls.itemId, written.jar))).length, 1);
  });

  await test("The second couple's glance, chat and play show none of it", async () => {
    for (const auth of [two.a, two.b]) {
      assert.equal((await json(await request("me/glance", { auth }))).counts.stickers, 0);
      const changes = await json(await request("items/changes?since=0", { auth }));
      assert.ok(!changes.items.some((item) => [written.message, written.jar].includes(item.id)), "no item of the first space");
      const games = await json(await request("me/games", { auth }));
      assert.deepEqual(games.played, []);
      assert.deepEqual(games.progress, { me: {}, partner: {} }, "no progress or best of the first space");
      assert.ok(!games.collected.some((entry) => entry.id === "st-mirror"), "no sticker of the first space");
    }
  });

  await test("Ids from the first space open, change and delete nothing in the second", async () => {
    assert.equal((await request(`items/${written.message}`, { auth: two.a })).status, 404);
    assert.equal((await request(`items/${written.message}`, { method: "DELETE", auth: two.a })).status, 404);
    // The jar's rows: neither filled nor drawn from the other space.
    assert.equal((await request(`jars/notes/${written.jar}`, { method: "PUT", auth: two.b })).status, 404);
    assert.equal((await request(`jars/pulls/${written.jar}`, { method: "POST", auth: two.a })).status, 404);
    // Still there, untouched, for the first couple.
    const [pull] = await spaceOne.select().from(schema.jarPulls).where(eq(schema.jarPulls.itemId, written.jar));
    assert.equal(pull.spaceId, SEEDED_SPACE_ID);
    assert.equal(pull.pulledAt, null, "not drawn");
    // The drawer's sticker and the finished game's two.
    assert.equal((await json(await request("me/glance", { auth: one.a }))).counts.stickers, written.stickers);
  });

  await test("Widgets: a key reads its own person's space only", async () => {
    // The widgets read the core on the phone (phase 4b) and the Shortcut check-in is a sealed item
    // (5c): what a key reads is its own space's items.
    const theirs = await extensionKey(phones.two.a);
    const changes = await json(await request("items/changes?since=0", { headers: { authorization: `Bearer ${theirs}` } }));
    assert.ok(!changes.items.some((item) => [written.message, written.jar].includes(item.id)), "nothing of the first space");
    const own = await json(await request("items/changes?since=0", { headers: { authorization: `Bearer ${written.key}` } }));
    assert.ok(own.items.some((item) => item.id === written.message), "the first space's own");
    for (const route of ["widget", "widget/app"]) assert.equal((await request(route, { headers: { authorization: `Bearer ${written.key}` } })).status, 401, `${route}: gone`);
  });

  await test("Realtime: each person's token opens their own space's channel only, and signals stay there", async () => {
    const { setRealtimeClient, spaceChannel } = await import("../server/lib/realtime.js");
    const published = [];
    setRealtimeClient({
      auth: { createTokenRequest: async (params) => ({ ...params, keyName: "test.key", mac: "test" }) },
      channels: { get: (channel) => ({ publish: async (name, data) => published.push({ channel, name, data }) }) },
    });
    try {
      const theirs = await json(await request("realtime/token", { auth: two.a }));
      assert.equal(theirs.channel, spaceChannel(OTHER));
      assert.deepEqual(Object.keys(JSON.parse(JSON.stringify(theirs.tokenRequest.capability))), [spaceChannel(OTHER)], "no other channel, no wildcard");
      assert.deepEqual(theirs.tokenRequest.capability[spaceChannel(OTHER)].toSorted(), ["presence", "subscribe"], "listen only: no publish");
      // One token per device: the client id is the device, and the people map names only this space's devices.
      assert.equal(theirs.tokenRequest.clientId, phones.two.a.deviceId);
      assert.equal(theirs.people[phones.two.a.deviceId], OTHER_USERS.a);
      assert.equal(theirs.people[phones.two.b.deviceId], OTHER_USERS.b);
      assert(!Object.values(theirs.people).some((userId) => Object.values(SEEDED_USERS).includes(userId)));
      const mine = await json(await request("realtime/token", { auth: one.a }));
      assert.equal(mine.channel, spaceChannel(SEEDED_SPACE_ID));
      assert.notEqual(mine.channel, theirs.channel);
      assert.equal((await request("realtime/token")).status, 401);

      // Typing and play signals go through the server, onto the sender's space's channel only.
      await json(await request("space/typing", { method: "POST", auth: two.b, body: {} }));
      await json(await request("space/live", { method: "POST", auth: two.b, body: { game: "four-in-a-row", kind: "aim", data: { x: 1 } } }));
      assert.deepEqual(published.map((p) => p.channel), [spaceChannel(OTHER), spaceChannel(OTHER)]);
      assert.equal(published[0].data.from, OTHER_USERS.b);
    } finally {
      setRealtimeClient(null);
    }
  });

  await test("Files: one space's sealed file is no file at all to the other", async () => {
    const storageLib = await import("../server/lib/storage.js");
    const dir = mkdtempSync(join(tmpdir(), "ilov3u-isolation-"));
    storageLib.useStorage(storageLib.diskStorage({ dir, secret: randomBytes(32).toString("base64url") }));
    try {
      const started = await json(await request("media", { method: "POST", auth: one.a, body: { size: 64 } }));
      const put = await app.request(started.upload.url, { method: "PUT", body: randomBytes(64) });
      assert.equal(put.status, 200);
      assert.equal((await json(await request(`media/${started.id}`, { auth: one.a }))).size, 64, "its uploader may read it");
      // Until an item claims it, the partner has no link either (phase 4c, QC F9).
      assert.equal((await request(`media/${started.id}`, { auth: one.b })).status, 404, "unclaimed: not even the partner");
      assert.equal((await request(`media/${started.id}`, { auth: two.a })).status, 404, "the second couple can't");
      assert.equal((await request(`media/${started.id}`)).status, 401);
      // Nor take it back, nor put it in one of their items.
      await json(await request(`media/${started.id}`, { method: "DELETE", auth: two.a }));
      assert.ok(await storageLib.storage().stat(storageLib.objectPath(SEEDED_SPACE_ID, started.id)), "still stored");
      const item = { version: 1, ciphertext: randomBytes(64).toString("base64"), commitment: randomBytes(32).toString("base64"), paddedSize: 64, media: [started.id] };
      assert.equal((await json(await request(`items/${randomUUID()}`, { method: "PUT", auth: two.a, body: item }), 400)).error, "media_missing");
      // A signed link names one path in one space: swapping in the other space opens nothing.
      const link = new URL((await json(await request(`media/${started.id}`, { auth: one.a }))).url);
      link.searchParams.set("p", storageLib.objectPath(OTHER, started.id));
      assert.equal((await app.request(`${link.pathname}${link.search}`)).status, 403);
    } finally {
      storageLib.useStorage(null);
      rmSync(dir, { recursive: true, force: true });
    }
  });

  await test("Every row the first couple wrote is tagged with their space", async () => {
    const { SPACE_TABLES } = await import("../server/db/space.js");
    for (const table of SPACE_TABLES) {
      const rows = (await raw.execute(`SELECT space_id, count(*)::int AS n FROM ${table} WHERE space_id IS NOT NULL GROUP BY space_id`)).rows;
      for (const row of rows) assert.ok([SEEDED_SPACE_ID, OTHER].includes(row.space_id), `${table} rows belong to a space`);
      const nulls = (await raw.execute(`SELECT count(*)::int AS n FROM ${table} WHERE space_id IS NULL`)).rows[0].n;
      assert.equal(nulls, 0, `${table} has no rows outside a space`);
    }
  });
} finally {
  await client.close();
}
