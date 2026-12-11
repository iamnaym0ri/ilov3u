// Legal holds (phase 6b; server/lib/holds.js, routes/admin.js, scripts/moderation/hold.mjs): placed
// and lifted only with the ops key. A hold from a report copies the reported items and their files;
// while it's active the space outlives its 7 days and the reported account's row outlives its
// deletion; the copies stay a year from the placing, whatever happens, and then go.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { and, eq } from "drizzle-orm";
import { testDb } from "./test-support/db.mjs";

for (const name of ["DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "REPORT_ALERT_URL"])
  process.env[name] = "";
process.env.NODE_ENV = "test";
process.env.ILOV3U_ENV = "test";
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
const OPS_KEY = randomBytes(32).toString("base64url");
process.env.OPS_KEY_SHA256 = createHash("sha256").update(OPS_KEY, "utf8").digest("hex");
const { moderationKeyPair } = await import("./moderation/report-seal.mjs");
process.env.MODERATION_PUBLIC_KEY = moderationKeyPair().publicKey;
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

const { raw, client } = await testDb();
const schema = await import("../server/db/schema.js");
const storageLib = await import("../server/lib/storage.js");
const { runAccountsDaily } = await import("../server/routes/jobs.js");
const { leaveSpace } = await import("../server/lib/spaceLife.js");
const { deleteAccount } = await import("../server/lib/account.js");
const { membershipOf } = await import("../server/db/members.js");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const { fetchReport } = await import("./moderation/fetch.mjs");
const { holdRequest } = await import("./moderation/hold.mjs");
const { opsCall } = await import("./moderation/ops.mjs");
const { default: app } = await import("../server/app.js");
app.onError((error) => {
  throw error;
});

const dir = mkdtempSync(join(tmpdir(), "ilov3u-holds-"));
const disk = storageLib.diskStorage({ dir, secret: randomBytes(32).toString("base64url") });
storageLib.useStorage(disk);
const DAY = 86_400_000;

const call = (route, { method = "GET", auth, body } = {}) =>
  app.request(`/api/${route}`, {
    method,
    headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
const answer = async (response, status = 200) => {
  const text = await response.text();
  assert.equal(response.status, status, text);
  return text ? JSON.parse(text) : null;
};
const ops = `Bearer ${OPS_KEY}`;
async function person(label) {
  resetLimits();
  const made = await answer(await call("auth/dev/sign-in", { method: "POST", body: { device: { platform: "ios", label } } }), 201);
  return { ...made, auth: `Bearer ${made.accessToken}` };
}
async function couple() {
  const a = await person("A's phone");
  const b = await person("B's phone");
  const id = randomBytes(16).toString("hex");
  const blob = (text) => Buffer.from(text).toString("base64");
  await answer(await call("invites", { method: "POST", auth: a.auth, body: { id, card: blob("card"), offer: blob("offer") } }), 201);
  const { spaceId } = await answer(await call(`invites/${id}/accept`, { method: "POST", auth: b.auth, body: { reply: blob("reply") } }));
  return { a, b, spaceId };
}
/** A sealed item B wrote in the space, with one stored file. */
async function itemWithFile(spaceId, author) {
  const id = randomUUID();
  const object = storageLib.newObjectId();
  const bytes = randomBytes(4000);
  await raw.insert(schema.sealedItems).values({ spaceId, id, version: 1, authorUserId: author.userId, authorDeviceId: author.deviceId ?? randomUUID(), paddedSize: 512, ciphertext: randomBytes(300).toString("base64"), commitment: randomBytes(32).toString("base64") });
  await raw.insert(schema.mediaObjects).values({ spaceId, id: object, uploaderId: author.userId, size: bytes.length, itemId: id, attachedAt: new Date() });
  const file = join(dir, "spaces", spaceId, object);
  mkdirSync(join(dir, "spaces", spaceId), { recursive: true });
  writeFileSync(file, bytes);
  return { id, object, bytes };
}
const report = (who, about, itemIds) =>
  call("reports", { method: "POST", auth: who.auth, body: { reportedId: about.userId, reason: "minor_safety", itemIds, files: [], sealed: Buffer.concat([Buffer.from([1]), randomBytes(200)]).toString("base64") } });
const spaceRow = async (id) => (await raw.select().from(schema.spaces).where(eq(schema.spaces.id, id)))[0] ?? null;
const userRow = async (id) => (await raw.select().from(schema.users).where(eq(schema.users.id, id)))[0] ?? null;
const heldRows = async (holdId) => raw.select().from(schema.heldItems).where(eq(schema.heldItems.holdId, holdId));

try {
  await test("Only the ops key places, lists or lifts a hold; a person's session gets the same 401 as no key", async () => {
    const { a, b, spaceId } = await couple();
    const body = { spaceId, reason: "other" };
    await answer(await call("admin/holds", { method: "POST", body }), 401);
    await answer(await call("admin/holds", { method: "POST", auth: a.auth, body }), 401);
    await answer(await call("admin/holds", { auth: b.auth }), 401);
    await answer(await call("admin/holds", { method: "POST", auth: ops, body: { spaceId, reason: "because" } }), 400);
    await answer(await call("admin/holds", { method: "POST", auth: ops, body: { reason: "other" } }), 400);
    await answer(await call("admin/holds", { method: "POST", auth: ops, body: { reportId: randomUUID(), reason: "other" } }), 404);
    const hold = await answer(await call("admin/holds", { method: "POST", auth: ops, body }), 201);
    assert.equal(hold.active, true);
    assert(Math.abs(new Date(hold.keepUntil) - new Date(hold.placedAt) - 365 * DAY) < 1000, "a year");
    assert((await answer(await call("admin/holds", { auth: ops }))).holds.some((h) => h.id === hold.id));
    await answer(await call(`admin/holds/${hold.id}/release`, { method: "POST", auth: a.auth, body: {} }), 401);
    const released = await answer(await call(`admin/holds/${hold.id}/release`, { method: "POST", auth: ops, body: {} }));
    assert.equal(released.active, false);
    await answer(await call(`admin/holds/${hold.id}/release`, { method: "POST", auth: ops, body: {} }), 404);
  });

  await test("A hold from a report keeps the space past its 7 days, the reported account's row past its deletion, and copies of the reported items for a year", async () => {
    const { a, b, spaceId } = await couple();
    const reported = await itemWithFile(spaceId, b);
    const other = await itemWithFile(spaceId, b);
    const filed = await answer(await report(a, b, [reported.id]), 201);
    const hold = await answer(await call("admin/holds", { method: "POST", auth: ops, body: { reportId: filed.id, reason: "ncmec" } }), 201);
    assert.deepEqual([hold.spaceId, hold.userId, hold.reportId], [spaceId, b.userId, filed.id]);
    assert.deepEqual(hold.copied, { items: 1, files: 1, missing: [] });
    const [copy] = await heldRows(hold.id);
    assert.equal(copy.id, reported.id);
    assert.deepEqual(copy.files, [{ object: reported.object, path: storageLib.holdPath(hold.id, reported.object) }]);
    assert.deepEqual(readFileSync(join(dir, "holds", hold.id, reported.object)), reported.bytes, "the file, copied byte for byte");

    // B deletes the reported item, then A leaves; B deletes the account. Eight days on, the daily job:
    await raw.update(schema.sealedItems).set({ ciphertext: null, deletedAt: new Date() }).where(and(eq(schema.sealedItems.spaceId, spaceId), eq(schema.sealedItems.id, reported.id)));
    rmSync(join(dir, "spaces", spaceId, reported.object));
    const now = new Date();
    await leaveSpace(raw, await membershipOf(raw, a.userId), { now });
    await deleteAccount(raw, b.userId, { now });
    const later = new Date(now.getTime() + 8 * DAY);
    const held = await runAccountsDaily(raw, later);
    assert.equal((await spaceRow(spaceId))?.status, "closing", "the held space outlived its 7 days");
    // The job's count says so too: a held space isn't counted as deleted (the two-simulator run found it was).
    assert.equal(held.spacesDeleted, 0);
    assert.ok(await userRow(b.userId), "the reported account's row waits");
    assert.ok(existsSync(join(dir, "spaces", spaceId, other.object)), "the space's other files wait with it");
    // The owner's tool reads the reported item from the hold's copy (the sealed item itself is gone).
    const db = { query: async (text) => (await client.query(text)).rows };
    const fetched = await fetchReport(db, filed.id);
    assert.deepEqual(fetched.items.map((i) => [i.id, i.held, i.ciphertext === copy.ciphertext]), [[reported.id, true, true]]);

    // Lifted: the next daily job deletes the space and finishes the account's deletion.
    await answer(await call(`admin/holds/${hold.id}/release`, { method: "POST", auth: ops, body: {} }));
    const lifted = await runAccountsDaily(raw, new Date(later.getTime() + DAY));
    assert.equal(await spaceRow(spaceId), null, "deleted once lifted");
    assert.equal(lifted.spacesDeleted, 1);
    assert.equal(await userRow(b.userId), null);
    assert.ok(!existsSync(join(dir, "spaces", spaceId)), "the space's files went with it");
    // The copies stay their year, lifted or not, and go after it.
    assert.equal((await heldRows(hold.id)).length, 1);
    assert.ok(existsSync(join(dir, "holds", hold.id, reported.object)));
    await runAccountsDaily(raw, new Date(now.getTime() + 364 * DAY));
    assert.equal((await heldRows(hold.id)).length, 1, "still there within the year");
    const end = await runAccountsDaily(raw, new Date(now.getTime() + 366 * DAY));
    assert.ok(end.holdsPurged >= 1, "this hold and any other past its year");
    assert.equal((await heldRows(hold.id)).length, 0);
    assert.ok(!existsSync(join(dir, "holds", hold.id)), "the copied files went too");
    const [row] = await raw.select().from(schema.legalHolds).where(eq(schema.legalHolds.id, hold.id));
    assert.ok(row.purgedAt, "the hold's record stays, without its copies");
  });

  await test("Without a hold the same space goes on day 7 (the check fails before holds)", async () => {
    const { a, b, spaceId } = await couple();
    await itemWithFile(spaceId, b);
    const now = new Date();
    await leaveSpace(raw, await membershipOf(raw, a.userId), { now });
    await runAccountsDaily(raw, new Date(now.getTime() + 8 * DAY));
    assert.equal(await spaceRow(spaceId), null);
  });

  await test("A hold on an account keeps every space it was in, and its row, until it's lifted", async () => {
    const { a, b, spaceId } = await couple();
    const hold = await answer(await call("admin/holds", { method: "POST", auth: ops, body: { userId: a.userId, reason: "law_enforcement" } }), 201);
    assert.equal(hold.copied.items, 0, "no report, nothing copied");
    const now = new Date();
    await deleteAccount(raw, a.userId, { now });
    assert.ok(await userRow(a.userId), "the row waits at once, not just at the daily job");
    await runAccountsDaily(raw, new Date(now.getTime() + 8 * DAY));
    assert.ok(await spaceRow(spaceId), "the space a held account was in waits");
    assert.ok(await userRow(a.userId));
    assert.ok(await userRow(b.userId), "the partner is untouched");
    await answer(await call(`admin/holds/${hold.id}/release`, { method: "POST", auth: ops, body: {} }));
    await runAccountsDaily(raw, new Date(now.getTime() + 9 * DAY));
    assert.equal(await spaceRow(spaceId), null);
    assert.equal(await userRow(a.userId), null);
  });

  await test("hold.mjs turns a command line into one admin call, and sends the ops key only from the terminal's setting", async () => {
    const id = randomUUID();
    assert.deepEqual(holdRequest(["--list"]), { route: "holds", body: undefined });
    assert.deepEqual(holdRequest(["--report", id, "--reason", "ncmec"]), { route: "holds", body: { reason: "ncmec", reportId: id } });
    assert.deepEqual(holdRequest(["--account", id, "--reason", "other"]), { route: "holds", body: { reason: "other", userId: id } });
    assert.deepEqual(holdRequest(["--release", id]), { route: `holds/${id}/release`, body: {} });
    assert.throws(() => holdRequest(["--space", id]), /reason/);
    assert.throws(() => holdRequest(["--reason", "ncmec"]), /Name a/);
    assert.throws(() => holdRequest(["--space", "x", "--reason", "other"]), /id/);
    await assert.rejects(opsCall("holds", undefined, { env: {} }), /ILOV3U_OPS_KEY/);
    const seen = [];
    const fake = async (url, init) => (seen.push({ url, init }), new Response(JSON.stringify({ holds: [] }), { status: 200 }));
    const done = await opsCall("holds", undefined, { env: { ILOV3U_OPS_KEY: "k".repeat(40), ILOV3U_API: "http://127.0.0.1:9/api/" }, fetchImpl: fake });
    assert.deepEqual(done, { status: 200, data: { holds: [] } });
    assert.equal(seen[0].url, "http://127.0.0.1:9/api/admin/holds");
    assert.equal(seen[0].init.headers.authorization, `Bearer ${"k".repeat(40)}`);
  });

  await test("Supabase's adapter copies an object with its copy call, and says false for a missing one", async () => {
    const calls = [];
    const fake = async (url, init) => {
      calls.push({ url, body: JSON.parse(init.body) });
      return new Response(JSON.stringify(calls.length === 1 ? { Key: "media/holds/x" } : { error: "not_found" }), { status: calls.length === 1 ? 200 : 400 });
    };
    const s = storageLib.supabaseStorage({ url: "https://project.supabase.co", key: "service-role-key-xxxxxxxx", bucket: "media", fetch: fake });
    const space = randomUUID();
    const hold = randomUUID();
    const object = storageLib.newObjectId();
    assert.equal(await s.copy(storageLib.objectPath(space, object), storageLib.holdPath(hold, object)), true);
    assert.deepEqual(calls[0], { url: "https://project.supabase.co/storage/v1/object/copy", body: { bucketId: "media", sourceKey: `spaces/${space}/${object}`, destinationKey: `holds/${hold}/${object}` } });
    assert.equal(await s.copy(storageLib.objectPath(space, object), storageLib.holdPath(hold, object)), false);
    await assert.rejects(s.copy("elsewhere/x", "holds/y"), /not an object path/);
  });
} finally {
  rmSync(dir, { recursive: true, force: true });
}
