// Phase 5a: the chat is sealed items, and the app's one live connection is the space's channel
// (server/lib/realtime.js, src/lib/live.js). Here: each side's own Ably package; a phone's token
// listens and is present on its own space's channel only and can't publish; typing reaches only the
// typist's space; the server wakes the space ("sync", with nothing in it) when items change; the old
// plain chat, its keyring and the server's unread count answer 404; and no words reach a push, the
// channel or a log. Through the real API on PGlite, with a stand-in for Ably's REST client. No network.
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { format } from "node:util";
import path from "node:path";
import { test } from "node:test";
import { SEEDED_SPACE_ID, SEEDED_USERS, seatPeople, testDb } from "./test-support/db.mjs";
import { signIn } from "./test-support/session.mjs";

const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const read = (file) => readFile(path.join(repo, file), "utf8");
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

async function sources(dir) {
  const out = [];
  for (const entry of await readdir(path.join(repo, dir), { withFileTypes: true, recursive: true })) {
    if (entry.isFile() && /\.(m?js|jsx)$/.test(entry.name)) out.push(path.join(entry.parentPath ?? entry.path, entry.name));
  }
  return out;
}

const OTHER = "0e7e0000-0000-4000-8000-000000000000";
const OTHER_USERS = { a: "0e7e0000-0000-4000-8000-00000000000a", b: "0e7e0000-0000-4000-8000-00000000000b" };
const { client, raw, db, seedSpace, forSpace } = await testDb();
await seedSpace({ spaceId: OTHER, users: OTHER_USERS });
const { default: app } = await import("../server/app.js");
const realtime = await import("../server/lib/realtime.js");
const { settlePushes } = await import("../server/push/content.js");

// Ably's REST client, stood in: every publish, by channel.
const said = [];
realtime.setRealtimeClient({
  auth: { createTokenRequest: async (options) => ({ keyName: "appTest.keyTest", ...options, capability: JSON.stringify(options.capability) }) },
  channels: { get: (channel) => ({ publish: async (name, data) => said.push({ channel, name, data }) }) },
});

const call = async (route, method, auth, body) => {
  const response = await app.fetch(
    new Request(`https://ilov3u.love/api/${route}`, { method, headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), ...(body ? { "content-type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }),
  );
  return { status: response.status, body: await response.json().catch(() => null) };
};
const people = {
  a: await signIn("a", { platform: "ios" }),
  b: await signIn("b", { platform: "ios" }),
  otherA: await signIn(OTHER_USERS.a, { platform: "ios" }),
};

try {
  await test("Each side uses its own Ably package, and the old one is gone", async () => {
    const pkg = JSON.parse(await read("package.json"));
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    assert.equal(deps.ably, undefined, "the old ably package is refused by Ably (40168)");
    assert.match(deps["@ably/pubsub-device"], /^3\.\d+\.\d+$/);
    assert.match(deps["@ably/pubsub-server"], /^3\.\d+\.\d+$/);
    // Only the import lines count (comments may name the other package).
    const IMPORT = /(?:from\s+|import\()\s*["'](?:ably|@ably\/[\w-]+)["']/g;
    const importsOf = async (dir) =>
      (await Promise.all((await sources(dir)).map(async (file) => ({ file, text: ((await readFile(file, "utf8")).match(IMPORT) ?? []).join("\n") })))).filter(({ text }) => text);
    for (const { file, text } of await importsOf("src")) {
      assert.doesNotMatch(text, /["']ably["']/, `${file}: old package`);
      assert.doesNotMatch(text, /@ably\/pubsub-server/, `${file}: server package on a phone`);
    }
    for (const { file, text } of await importsOf("server")) {
      assert.doesNotMatch(text, /["']ably["']/, `${file}: old package`);
      assert.doesNotMatch(text, /@ably\/pubsub-device/, `${file}: device package on the server`);
    }
    assert.match(await read("src/lib/realtime.js"), /import\("@ably\/pubsub-device"\)/);
    assert.match(await read("server/lib/realtime.js"), /from "@ably\/pubsub-server"/);
  });

  await test("A phone's token: its own device, its own space's channel only, listen and presence, 15 minutes: it can't publish", async () => {
    const channels = new Set();
    for (const [who, spaceId] of [["a", SEEDED_SPACE_ID], ["b", SEEDED_SPACE_ID], ["otherA", OTHER]]) {
      const { status, body } = await call("realtime/token", "GET", people[who].auth);
      assert.equal(status, 200, JSON.stringify(body));
      assert.equal(body.channel, `space:${spaceId}`);
      channels.add(body.channel);
      const request = body.tokenRequest;
      assert.equal(request.clientId, people[who].deviceId, "presence is per device; `people` maps it to its person");
      assert.equal(body.people[people[who].deviceId], people[who].userId);
      assert.equal(Number(request.ttl), 15 * 60 * 1000, "a revoked device loses it soon (QC F7)");
      const capability = JSON.parse(request.capability);
      assert.deepEqual(Object.keys(capability), [body.channel], "its own space's channel only");
      assert.deepEqual(capability[body.channel].slice().sort(), ["presence", "subscribe"], "no publish: everything said there comes from the server");
      assert.ok(!capability[body.channel].includes("publish") && !capability[body.channel].includes("*"));
    }
    assert.equal(channels.size, 2, "each space has its own channel");
    // The real signer, with a stand-in key: the same capability, signed.
    realtime.setRealtimeClient(null);
    process.env.ABLY_API_KEY = "appTest.keyTest:c2VjcmV0LXNlY3JldC1zZWNyZXQ";
    try {
      const me = seatPeople().a;
      const { tokenRequest } = await realtime.realtimeToken({ ...me, deviceId: people.a.deviceId });
      const signed = JSON.parse(tokenRequest.capability);
      assert.deepEqual(Object.keys(signed), [`space:${SEEDED_SPACE_ID}`]);
      assert.deepEqual(signed[`space:${SEEDED_SPACE_ID}`].slice().sort(), ["presence", "subscribe"]);
      assert.ok(tokenRequest.mac && tokenRequest.nonce, "signed");
      assert.doesNotMatch(JSON.stringify(tokenRequest), /clientType|"server"/, "devices are counted as devices");
    } finally {
      delete process.env.ABLY_API_KEY;
      realtime.setRealtimeClient({
        auth: { createTokenRequest: async (options) => ({ keyName: "appTest.keyTest", ...options, capability: JSON.stringify(options.capability) }) },
        channels: { get: (channel) => ({ publish: async (name, data) => said.push({ channel, name, data }) }) },
      });
    }
  });

  await test("Typing reaches only the typist's space, said by the server with their id; nothing is stored", async () => {
    said.length = 0;
    assert.equal((await call("space/typing", "POST", people.a.auth, {})).status, 200);
    assert.equal((await call("space/typing", "POST", people.otherA.auth, {})).status, 200);
    assert.equal((await call("space/typing", "POST", people.a.auth, { stop: true })).status, 200);
    assert.deepEqual(said, [
      { channel: `space:${SEEDED_SPACE_ID}`, name: "typing", data: { from: SEEDED_USERS.a } },
      { channel: `space:${OTHER}`, name: "typing", data: { from: OTHER_USERS.a } },
      { channel: `space:${SEEDED_SPACE_ID}`, name: "typing", data: { from: SEEDED_USERS.a, stop: true } },
    ]);
    // A body that names someone else, or anything more, is refused: the speaker is the session's.
    assert.equal((await call("space/typing", "POST", people.a.auth, { from: SEEDED_USERS.b })).status, 400);
    assert.equal((await call("space/typing", "POST", people.a.auth, { text: "hi" })).status, 400);
    for (const spaceDb of [db, forSpace(OTHER)]) {
      const { schema } = await import("../server/db/client.js");
      const keys = (await spaceDb.select({ key: schema.kv.key }).from(schema.kv)).map((row) => row.key);
      assert.deepEqual(keys.filter((key) => /^(chat:|duo:here)/.test(key)), [], "no typing or presence documents");
    }
  });

  await test("The server wakes the space when its items change: \"sync\", with no more in it than the phone that did it", async () => {
    const { schema } = await import("../server/db/client.js");
    const { expireViewOnce } = await import("../server/lib/delivery.js");
    const old = new Date(Date.now() - 20 * 86_400_000);
    const ids = { mine: randomUUID(), once: randomUUID() };
    await db.insert(schema.sealedItems).values([
      { id: ids.mine, version: 1, authorUserId: SEEDED_USERS.a, authorDeviceId: people.a.deviceId, ciphertext: "AAAA", commitment: "AAAA", paddedSize: 3 },
      { id: ids.once, version: 1, authorUserId: SEEDED_USERS.a, authorDeviceId: people.a.deviceId, ciphertext: "AAAA", commitment: "AAAA", paddedSize: 3, viewOnce: true, createdAt: old },
    ]);
    said.length = 0;
    const gone = await call(`items/${ids.mine}`, "DELETE", people.a.auth);
    assert.equal(gone.status, 200, JSON.stringify(gone.body));
    await settlePushes();
    assert.equal(await expireViewOnce(db), 1, "an unopened view-once photo goes after 14 days");
    assert.deepEqual(said, [
      { channel: `space:${SEEDED_SPACE_ID}`, name: "sync", data: { v: 1, from: people.a.deviceId } },
      { channel: `space:${SEEDED_SPACE_ID}`, name: "sync", data: {} },
    ]);
    const [row] = await db.select().from(schema.sealedItems).where((await import("drizzle-orm")).eq(schema.sealedItems.id, ids.once));
    assert.equal(row.ciphertext, null);
    assert.ok(row.viewedAt, "gone as if viewed: the phones drop the key, the words and the file");
    assert.equal((await call(`items/${ids.once}`, "GET", people.b.auth)).status, 410);
  });

  await test("The old plain chat, its keyring, memories and the server's unread count answer 404", async () => {
    const id = randomUUID();
    const routes = [
      ["GET", "me/chat/messages"],
      ["POST", "me/chat/messages", { clientId: randomUUID(), kind: "text", body: "hello" }],
      ["PATCH", `me/chat/messages/${id}`, { body: "x" }],
      ["DELETE", `me/chat/messages/${id}`],
      ["POST", `me/chat/messages/${id}/open`],
      ["PUT", `me/chat/messages/${id}/reaction`, { emoji: "❤️" }],
      ["GET", "me/chat/summary"],
      ["POST", "me/chat/read"],
      ["GET", "me/chat/prefs"],
      ["GET", "me/chat/taps"],
      ["GET", "me/chat/stickers"],
      ["POST", "me/chat/stickers", { url: "x" }],
      ["GET", "me/chat/gifs"],
      ["GET", "me/chat/keys"],
      ["PUT", "me/chat/keys", {}],
      ["GET", "me/chat/keys/pending"],
      ["POST", "me/chat/keys/claim", {}],
      ["POST", "me/chat/keys/sealed", {}],
      ["GET", "me/memories"],
      ["GET", "me/memories/ids"],
      ["POST", "me/memories", { kind: "message", sourceId: id }],
      ["DELETE", `me/memories/${id}`],
      ["GET", "app/unread"],
    ];
    for (const [method, route, body] of routes) assert.equal((await call(route, method, people.a.auth, body)).status, 404, `${method} /api/${route}`);
    // GIF search went to the phone in phase 6c (it asks KLIPY itself): both of the old routes are
    // gone, and what stays tells the phone how to search. The look is each person's sealed item
    // since phase 5b.
    assert.equal((await call("me/gifs", "POST", people.a.auth, {})).status, 404);
    assert.equal((await call("me/gifs", "GET", people.a.auth)).status, 404);
    assert.notEqual((await call("me/klipy", "GET", people.a.auth)).status, 404);
    assert.equal((await call("me/looks", "GET", people.a.auth)).status, 404);
    const tables = (await client.query("select table_name from information_schema.tables where table_schema = 'public'")).rows.map((row) => row.table_name);
    for (const table of ["chat_messages", "chat_reactions", "chat_reads", "chat_stickers", "memories"]) assert.ok(!tables.includes(table), `${table} is gone`);
    assert.ok(!tables.includes("chat_prefs"), "the look's table went in phase 5b");
  });

  await test("No words reach a push, the live channel or a log", async () => {
    const words = `a private sentence ${randomUUID()}`;
    const lines = [];
    const original = { error: console.error, warn: console.warn, log: console.log, info: console.info };
    for (const method of Object.keys(original)) console[method] = (...args) => lines.push(format(...args));
    said.length = 0;
    try {
      await call("space/typing", "POST", people.b.auth, {});
      await call(`me/gifs?q=${encodeURIComponent(words.slice(0, 50))}`, "GET", people.b.auth);
      await call("space/live", "POST", people.b.auth, { game: "doodle", kind: "stroke", data: { points: [1, 2] } });
      await settlePushes();
    } finally {
      Object.assign(console, original);
    }
    const everything = JSON.stringify(said) + lines.join("\n");
    assert.ok(!everything.includes(words) && !everything.includes(words.slice(0, 50)), "no words anywhere");
    assert.ok(!said.some((s) => s.name === "look"), "no look event: a look is an item, and its change is a sync");
    // The server's own source: no worded chat push is left (the chat's pushes are content pushes,
    // push/content.js, opened by the phone's notification extension).
    for (const file of await sources("server")) {
      const text = await readFile(file, "utf8");
      if (file.endsWith("lib/appTestMode.js")) continue; // development-only samples on the person's own phone
      assert.doesNotMatch(text, /kind:\s*"chat"|chatNotification|sealedNotification|previewText/, path.relative(repo, file));
    }
  });
} finally {
  await client.close();
}
