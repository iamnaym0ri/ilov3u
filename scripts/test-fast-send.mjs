// One message, one request, and one request to catch up (request 470; server/lib/send.js), over the
// real API on a fresh database: what's stored, what each phone hears, the numbers that show a gap,
// retries that change nothing, and the refusals the long way gives.
import "./test-support/test-env.mjs";
import { before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";
import { signIn } from "./test-support/session.mjs";

const { db, raw } = await testDb();
const { schema } = await import("../server/db/client.js");
const { createApi } = await import("./test-support/fast-api.mjs");
const { call, said, live } = await createApi();
const { settlePushes } = await import("../server/push/content.js");
const { literal, oneTrip, stmt } = await import("../server/db/oneTrip.js");
const { liveOf, LIVE_MAX } = await import("../server/lib/send.js");

const b64 = (text) => Buffer.from(text).toString("base64");
const commitment = (text = "c") => Buffer.alloc(32, text).toString("base64");
let a, a2, b;
before(async () => {
  [a, a2, b] = [await signIn("a"), await signIn("a"), await signIn("b")];
  await raw.update(schema.devices).set({ mlsCertificate: "AAAA", mlsSignatureKey: "AAAA" });
});
beforeEach(() => {
  said.length = 0;
});

const item = (over = {}) => ({ version: 1, ciphertext: b64("sealed"), commitment: commitment(), paddedSize: 32, ...over });
const send = (who, id, over = {}, more = {}) => call("mls/send", "POST", who.auth, { id, item: item(over), message: b64(`key of ${id}`), inline: true, ...more });
const sync = (who, body = {}) => call("mls/sync", "POST", who.auth, body);
const rowOf = async (id) => (await db.select().from(schema.sealedItems).where(eq(schema.sealedItems.id, id)))[0];

test("one request stores the item, hands its key to every other device, keeps the backup and asks for the push", async () => {
  const id = randomUUID();
  const sent = await send(a, id, {}, { push: true, backup: b64("wrapped key") });
  assert.equal(sent.status, 200, JSON.stringify(sent.body));
  await settlePushes();
  const row = await rowOf(id);
  assert.deepEqual([row.authorUserId, row.authorDeviceId, row.version, row.ciphertext, row.pushState], [SEEDED_USERS.a, a.deviceId, 1, b64("sealed"), "sent"]);
  const [backup] = await db.select().from(schema.keyBackups).where(and(eq(schema.keyBackups.itemId, id), eq(schema.keyBackups.userId, SEEDED_USERS.a)));
  assert.equal(backup.record, b64("wrapped key"));
  // One event, with each other device's own number, and the server's record of who wrote it.
  assert.equal(said.length, 1);
  const { name, channel, data } = said[0];
  assert.deepEqual([name, channel, data.from], ["sync", `space:${SEEDED_SPACE_ID}`, a.deviceId]);
  assert.deepEqual(Object.keys(data.to).sort(), [a2.deviceId, b.deviceId].sort(), "not the sender");
  assert.equal(data.message, b64(`key of ${id}`));
  assert.deepEqual(data.item.author, { userId: SEEDED_USERS.a, deviceId: a.deviceId });
  assert.equal(data.item.ciphertext, undefined, "its message has the ciphertext already");
  assert.deepEqual(data.change, [sent.body.seq, sent.body.after]);
  // The inbox says the same, for a phone that wasn't listening.
  const { body } = await sync(b, { since: 0 });
  const entry = body.inbox.messages.at(-1);
  assert.deepEqual([entry.seq, entry.kind, entry.body], [data.to[b.deviceId][0], "message", b64(`key of ${id}`)]);
  assert.equal(body.changes.items.at(-1).id, id);
  assert.equal(body.changes.cursor, sent.body.seq);
});

test("the same send again (its answer was lost) changes nothing: no second message, event or push", async () => {
  const id = randomUUID();
  await send(a, id, {}, { push: true });
  const before = (await sync(b)).body.inbox.messages.length;
  const row = await rowOf(id);
  said.length = 0;
  const again = await send(a, id, {}, { push: true });
  await settlePushes();
  assert.equal(again.status, 200);
  assert.equal(again.body.again, true);
  assert.equal(said.length, 0);
  assert.equal((await sync(b)).body.inbox.messages.length, before);
  assert.equal((await rowOf(id)).seq, row.seq);
});

test("each event's numbers name the one before, so a missed one shows", async () => {
  // b reads everything, then hears three.
  const first = (await sync(b)).body.inbox.messages.map((m) => m.seq);
  if (first.length) await sync(b, { acks: first });
  for (let i = 0; i < 3; i++) await send(a, randomUUID());
  const numbers = said.map((event) => event.data.to[b.deviceId]);
  assert.equal(numbers[0][1], 0, "nothing was waiting before the first");
  assert.equal(numbers[1][1], numbers[0][0]);
  assert.equal(numbers[2][1], numbers[1][0]);
  const changes = said.map((event) => event.data.change);
  assert.equal(changes[1][1], changes[0][0]);
  assert.equal(changes[2][1], changes[1][0]);
  // Both at the same moment: two senders, one order, each naming the other.
  said.length = 0;
  await Promise.all([send(a, randomUUID()), send(b, randomUUID())]);
  const [one, two] = said.map((event) => event.data.change).sort((x, y) => x[0] - y[0]);
  assert.equal(two[1], one[0]);
});

test("acks go with the next catch-up, only this device's, and key backups with them", async () => {
  const id = randomUUID();
  await send(a, id);
  const waiting = (await sync(b)).body.inbox.messages.map((m) => m.seq);
  assert(waiting.length > 0);
  const others = (await sync(a2)).body.inbox.messages.length;
  const after = await sync(b, { acks: [...waiting, 999999], backups: [{ id, version: 1, record: b64("b's record") }, { id: randomUUID(), version: 1, record: b64("nothing") }] });
  assert.deepEqual(after.body.inbox.messages, []);
  assert.equal((await sync(a2)).body.inbox.messages.length, others);
  const rows = await db.select().from(schema.keyBackups).where(eq(schema.keyBackups.userId, SEEDED_USERS.b));
  assert.deepEqual(rows.map((r) => [r.itemId, r.record]), [[id, b64("b's record")]]);
});

test("an edit, a refused older version, someone else's item, and a deleted one", async () => {
  const id = randomUUID();
  await send(a, id);
  const { seq } = await rowOf(id);
  assert.equal((await send(a, id, { version: 2, commitment: commitment("d"), ciphertext: b64("edited") })).status, 200);
  const row = await rowOf(id);
  assert(row.seq > seq);
  assert.deepEqual([row.version, row.ciphertext], [2, b64("edited")]);
  const old = await send(a, id, { version: 2, commitment: commitment("e") });
  assert.deepEqual([old.status, old.body.error, old.body.version], [409, "stale_version", 2]);
  const theirs = await send(b, id, { version: 3 });
  assert.deepEqual([theirs.status, theirs.body.error], [403, "not_author"]);
  said.length = 0;
  assert.equal((await call("mls/send", "POST", b.auth, { remove: id, message: b64("gone") })).status, 403);
  assert.equal(said.length, 0);
  const gone = await call("mls/send", "POST", a.auth, { remove: id, message: b64("gone") });
  assert.equal(gone.status, 200);
  assert.equal(said.length, 1);
  assert.equal(said[0].data.item.deleted, true);
  const after = await rowOf(id);
  assert.deepEqual([after.ciphertext, after.commitment, Boolean(after.deletedAt)], [null, null, true]);
  assert.equal((await call("mls/send", "POST", a.auth, { remove: id, message: b64("gone") })).body.again, true);
  assert.equal(said.length, 1, "told once");
  const late = await send(a, id, { version: 3 });
  assert.deepEqual([late.status, late.body.error], [410, "deleted"]);
});

test("a held item waits: its push is claimed for its time, and its event doesn't carry it", async () => {
  const id = randomUUID();
  const at = new Date(Date.now() + 3600_000).toISOString();
  await send(a, id, { visibleAt: at }, { push: true });
  const row = await rowOf(id);
  assert.deepEqual([row.pushState, row.visibleAt.toISOString()], ["waiting", at]);
  assert.equal(said[0].data.item, undefined);
  assert.equal(said[0].data.message, undefined);
  const held = (await sync(b, { since: row.seq - 1 })).body.changes.items[0];
  assert.deepEqual([held.held, held.ciphertext], [true, undefined]);
  assert.equal((await sync(a2, { since: row.seq - 1 })).body.changes.items[0].ciphertext, b64("sealed"), "the writer's own phone has it");
});

test("with files: claimed once, and an edit without them lets them go", async () => {
  const { createUpload } = await import("../server/lib/mediaObjects.js");
  const { useStorage } = await import("../server/lib/storage.js");
  const removed = [];
  useStorage({ stat: async () => ({ size: 20 }), remove: async (paths) => removed.push(...paths), signUpload: async () => ({}), signDownload: async () => ({}) });
  const { id: file } = await createUpload(db, { userId: SEEDED_USERS.a }, { size: 64 }, { origin: "http://localhost" });
  const id = randomUUID();
  const sent = await send(a, id, { media: [file] }, { push: true });
  assert.equal(sent.status, 200, JSON.stringify(sent.body));
  assert.equal(said.at(-1).data.to[b.deviceId].length, 2);
  assert.equal((await send(a, id, { media: [file] }, { push: true })).body.again, true);
  assert.equal((await send(a, id, { version: 2, commitment: commitment("f") })).status, 200);
  assert.equal(removed.length, 1);
  useStorage(null);
});

test("an extension's key creates, and only creates", async () => {
  const { newExtensionKey } = await import("../server/auth/tokens.js");
  const { key } = await newExtensionKey(raw, SEEDED_USERS.a, a.deviceId);
  const widget = { auth: `Bearer ${key}` };
  const id = randomUUID();
  assert.equal((await send(widget, id)).status, 200);
  assert.equal((await send(widget, id)).body.again, true);
  const edit = await send(widget, id, { version: 2, commitment: commitment("g") });
  assert.deepEqual([edit.status, edit.body.error], [403, "create_only"]);
  assert.equal((await call("mls/send", "POST", widget.auth, { remove: id, message: b64("x") })).status, 403);
  assert.equal((await sync(widget)).status, 401, "catching up is the app's");
});

test("coming back is one request: the core's news, the session, the space and the games", async () => {
  const { body } = await call("mls/sync?app=1", "POST", a.auth, { since: 0 });
  for (const [path, part] of [["session", "session"], ["account", "account"], ["space", "space"], ["me/duo", "duo"], ["realtime/token", "live"]]) assert.deepEqual(body.app[part], (await call(path, "GET", a.auth)).body, path);
  assert.deepEqual(Object.keys(body.space.accountKeys).sort(), [SEEDED_USERS.a, SEEDED_USERS.b].sort());
  assert.equal(typeof body.keyPackages, "number");
  assert.equal((await sync(a, { since: 0 })).body.app, undefined);
});

test("the event carries numbers only while the sealed part is off, and when it wouldn't fit", () => {
  const to = { [randomUUID()]: [2, 1] };
  const base = { to, change: [5, 4], message: b64("m"), held: false, view: { id: "x" }, ciphertext: b64("ct"), commitment: commitment() };
  assert.deepEqual(Object.keys(liveOf("d", base)), ["v", "from", "to", "change"]);
  assert.equal(liveOf("d", base, { sealed: true, inline: false }).item.ciphertext, b64("ct"));
  assert.deepEqual(Object.keys(liveOf("d", { ...base, message: "A".repeat(LIVE_MAX) }, { sealed: true })), ["v", "from", "to", "change"]);
  assert.equal(live.SEALED_LIVE, true, "on in the tests");
});

test("oneTrip takes ids, base64, dates and numbers, undoes everything on an error, and keeps the guard", async () => {
  for (const bad of ["it's", "a;b", "x\\", "a b", "\u0000", 1.5, {}]) assert.throws(() => literal(bad), /oneTrip/, String(bad));
  await assert.rejects(oneTrip(raw, [stmt`select * from sealed_items`]), /Unscoped/);
  const id = randomUUID();
  await assert.rejects(
    oneTrip(raw, [
      stmt`insert into sealed_items (space_id, id, version, author_user_id, author_device_id) values (${SEEDED_SPACE_ID}, ${id}, 1, ${SEEDED_USERS.a}, ${a.deviceId})`,
      stmt`select 1 / ${0}`,
    ]),
  );
  assert.equal(await rowOf(id), undefined);
});
