// A report's files on the server (phase 6a; ACCOUNTS.md section 6, lib/reports.js): the reporter's
// phone uploads each reported file sealed again (POST /reports/files), then the report names them.
// An upload belongs to the person who started it and to one report; it must be stored, no bigger
// than declared, and named within a day; unnamed ones are swept; a named one stays with its report.
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { SEEDED_USERS, testDb } from "./test-support/db.mjs";

for (const name of ["DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY"])
  process.env[name] = "";
process.env.NODE_ENV = "test";
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
const { moderationKeyPair } = await import("./moderation/report-seal.mjs");
process.env.MODERATION_PUBLIC_KEY = moderationKeyPair().publicKey;
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

const { raw } = await testDb();
const { default: app } = await import("../server/app.js");
const { schema } = await import("../server/db/client.js");
const storageLib = await import("../server/lib/storage.js");
const reports = await import("../server/lib/reports.js");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const { signIn } = await import("./test-support/session.mjs");
app.onError((error) => {
  throw error;
});

const dir = mkdtempSync(join(tmpdir(), "ilov3u-report-files-"));
const disk = storageLib.diskStorage({ dir, secret: randomBytes(32).toString("base64url") });
storageLib.useStorage(disk);

async function phone(user) {
  const session = await signIn(user, { db: raw, platform: "ios" });
  const call = (route, { method = "GET", body } = {}) =>
    app.request(`/api/${route}`, {
      method,
      headers: { "x-ilov3u": "1", authorization: session.auth, ...(body === undefined ? {} : { "content-type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  return { ...session, call };
}
const answer = async (response, status = 200) => {
  const text = await response.text();
  assert.equal(response.status, status, text);
  return text ? JSON.parse(text) : null;
};
const a = await phone(SEEDED_USERS.a);
const b = await phone(SEEDED_USERS.b);
const sealed = () => Buffer.concat([Buffer.from([1]), randomBytes(200)]).toString("base64");

/** Starts a report upload and sends `bytes` through its link (unless `put` is false). */
async function upload(who, bytes, { size = bytes.length, put = true } = {}) {
  const started = await answer(await who.call("reports/files", { method: "POST", body: { size } }), 201);
  assert.match(started.id, /^[A-Za-z0-9_-]{22}$/);
  if (put) assert.equal((await app.request(started.upload.url, { method: "PUT", headers: started.upload.headers, body: bytes })).status, 200);
  return started.id;
}
const report = (who, files, extra = {}) => who.call("reports", { method: "POST", body: { reportedId: who === b ? a.userId : b.userId, reason: "harassment", itemIds: [], files, sealed: sealed(), ...extra } });
const rowOf = async (id) => (await raw.select().from(schema.reportFiles).where(eq(schema.reportFiles.id, id)))[0] ?? null;

try {
  await test("A reported file is uploaded to reports/<id>, named by one report, and only by its uploader", async () => {
    resetLimits();
    const photo = randomBytes(5000);
    const id = await upload(b, photo);
    assert.equal((await disk.stat(storageLib.reportPath(id)))?.size, photo.length, "stored under reports/");
    // Someone else can't name it, nor can a report about the wrong person.
    assert.equal((await report(a, [id])).status, 400);
    const filed = await answer(await report(b, [id]), 201);
    assert.equal(filed.files, 1);
    assert.equal((await rowOf(id)).reportId, filed.id);
    // Named once: a second report naming it is refused, and the first report keeps it.
    assert.equal((await report(b, [id])).status, 400);
    assert.equal((await rowOf(id)).reportId, filed.id);
    // A failed report leaves no report behind (the transaction), and its files stay free.
    const free = await upload(b, randomBytes(100));
    const before = (await raw.select().from(schema.reports)).length;
    assert.equal((await report(b, [free, id])).status, 400);
    assert.equal((await raw.select().from(schema.reports)).length, before);
    assert.equal((await rowOf(free)).reportId, null);
    // The download link isn't the media route's: a report file never opens through /media.
    assert.equal((await b.call(`media/${id}`)).status, 404);
  });

  await test("A report's files must be stored, no bigger than declared, at most 20, and named within a day", async () => {
    resetLimits();
    const never = await upload(b, Buffer.alloc(0), { size: 300, put: false });
    assert.equal((await report(b, [never])).status, 400, "an upload never sent");
    const id = await upload(b, randomBytes(400), { size: 400 });
    await raw.update(schema.reportFiles).set({ createdAt: new Date(Date.now() - 25 * 3_600_000) }).where(eq(schema.reportFiles.id, id));
    assert.equal((await report(b, [id])).status, 400, "more than a day old");
    assert.equal((await report(b, ["x".repeat(22)])).status, 400, "no such upload");
    const many = Array.from({ length: reports.REPORT_FILES_MAX + 1 }, () => storageLib.newObjectId());
    assert.equal((await report(b, many)).status, 400, "more than 20");
    assert.equal((await b.call("reports/files", { method: "POST", body: { size: 10 } })).status, 413, "too small to be sealed");
    assert.equal((await b.call("reports/files", { method: "POST", body: { size: storageLib.OBJECT_MAX_BYTES + 1 } })).status, 413);
  });

  await test("Uploads no report names are swept after a day (the daily job); named ones stay with their report", async () => {
    resetLimits();
    const named = await upload(b, randomBytes(300));
    await answer(await report(b, [named]), 201);
    const stray = await upload(b, randomBytes(300));
    const fresh = await upload(b, randomBytes(300));
    const old = new Date(Date.now() - 25 * 3_600_000);
    for (const id of [named, stray]) await raw.update(schema.reportFiles).set({ createdAt: old }).where(eq(schema.reportFiles.id, id));
    const swept = await reports.sweepReportUploads(raw);
    assert.ok(swept >= 1);
    assert.equal(await rowOf(stray), null);
    assert.equal(await disk.stat(storageLib.reportPath(stray)), null, "its bytes too");
    assert.ok(await rowOf(fresh), "a fresh upload stays");
    assert.ok((await rowOf(named)).reportId, "a named one stays");
    assert.ok(await disk.stat(storageLib.reportPath(named)));
  });

  await test("At most 60 report uploads a day per person; none while reporting isn't configured", async () => {
    resetLimits();
    const me = { userId: SEEDED_USERS.a };
    const now = new Date();
    const have = (await raw.select().from(schema.reportFiles).where(eq(schema.reportFiles.uploaderId, me.userId))).length;
    for (let i = have; i < reports.REPORT_UPLOADS_PER_DAY; i += 1) await reports.createReportUpload(raw, me, { size: 100 }, { origin: "http://local" }, now);
    await assert.rejects(reports.createReportUpload(raw, me, { size: 100 }, { origin: "http://local" }, now), (e) => e.status === 429);
    const { env } = await import("../server/env.js");
    const key = env.moderationPublicKey;
    try {
      env.moderationPublicKey = "";
      assert.equal((await b.call("reports/files", { method: "POST", body: { size: 100 } })).status, 503);
    } finally {
      env.moderationPublicKey = key;
    }
  });
} finally {
  rmSync(dir, { recursive: true, force: true });
}
