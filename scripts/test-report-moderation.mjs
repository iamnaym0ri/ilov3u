// Moderation's reach (phase 6d): a report's files reach the laptop only through the ops route's
// short links, so the storage key stays on the server (QC6 F7); a report is closed through the ops
// route, and the daily job deletes it, its files' rows and its stored files 2 years after closing,
// unless a legal hold still names it (QC6 F8).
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
const { opsLinks } = await import("./moderation/fetch.mjs");
const { closeRequest } = await import("./moderation/close.mjs");
const { opsCall } = await import("./moderation/ops.mjs");
const { default: app } = await import("../server/app.js");
app.onError((error) => {
  throw error;
});

const dir = mkdtempSync(join(tmpdir(), "ilov3u-report-moderation-"));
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
const reportRow = async (id) => (await raw.select().from(schema.reports).where(eq(schema.reports.id, id)))[0] ?? null;
/** A report from A about B, with `files` stored report files (as the phone's uploads leave them). */
async function reportWithFiles(n = 1) {
  const { a, b, spaceId } = await couple();
  const filed = await answer(await report(a, b, []), 201);
  const files = [];
  for (let i = 0; i < n; i++) {
    const id = storageLib.newObjectId();
    const bytes = randomBytes(3000 + i);
    await raw.insert(schema.reportFiles).values({ id, reportId: filed.id, uploaderId: a.userId, size: bytes.length });
    mkdirSync(join(dir, "reports"), { recursive: true });
    writeFileSync(join(dir, "reports", id), bytes);
    files.push({ id, bytes });
  }
  return { a, b, spaceId, id: filed.id, files };
}
const opsEnv = { ILOV3U_OPS_KEY: OPS_KEY, ILOV3U_API: "http://localhost/api" };
const viaApp = (url, init) => app.request(url, init);

try {
  await test("QC6 F7: a report's files come only through the ops route's short links", async () => {
    const { a, id, files } = await reportWithFiles(2);
    await answer(await call(`admin/reports/${id}/files`, { method: "POST", body: {} }), 401);
    await answer(await call(`admin/reports/${id}/files`, { method: "POST", auth: a.auth, body: {} }), 401);
    await answer(await call(`admin/reports/${randomUUID()}/files`, { method: "POST", auth: ops, body: {} }), 404);
    const links = await answer(await call(`admin/reports/${id}/files`, { method: "POST", auth: ops, body: {} }));
    assert.deepEqual(links.files.map((f) => [f.id, f.size, f.expiresIn]), files.map((f) => [f.id, f.bytes.length, 300]));
    for (const [i, link] of links.files.entries()) {
      const url = new URL(link.url);
      assert.equal(url.pathname, "/api/media/local");
      assert(Number(url.searchParams.get("e")) - Date.now() / 1000 <= 301, "5 minutes");
      const got = await app.request(link.url);
      assert.equal(got.status, 200);
      assert.deepEqual(Buffer.from(await got.arrayBuffer()), files[i].bytes);
    }
    // A link is for its file only, and for reading only.
    const tampered = new URL(links.files[0].url);
    tampered.searchParams.set("p", `reports/${files[1].id}`);
    assert.notEqual((await app.request(tampered.href)).status, 200);

    // The laptop's tool: the report from the database, the files through the route.
    const out = mkdtempSync(join(tmpdir(), "ilov3u-report-out-"));
    try {
      const db = { query: async (text) => (await client.query(text)).rows };
      const routes = [];
      const fetched = await fetchReport(db, id, {
        outDir: out,
        fetchObject: opsLinks({ reportId: id, call: (route, body) => (routes.push(route), opsCall(route, body, { env: opsEnv, fetchImpl: viaApp })), fetchImpl: viaApp }),
      });
      assert.equal(fetched.files.length, 2);
      assert.deepEqual(routes, [`reports/${id}/files`], "one call for the links");
      for (const f of files) assert.deepEqual(readFileSync(join(out, "files", f.id)), f.bytes);
      // A link that ran out is asked for again once; a refusal after that stops.
      let served = 0;
      const flaky = opsLinks({ reportId: id, call: (route, body) => opsCall(route, body, { env: opsEnv, fetchImpl: viaApp }), fetchImpl: async (url) => (served++ === 0 ? new Response("expired", { status: 400 }) : app.request(url)) });
      await flaky(`reports/${files[0].id}`, join(out, "again"));
      assert.deepEqual(readFileSync(join(out, "again")), files[0].bytes);
      const refusing = opsLinks({ reportId: id, call: async () => ({ status: 401, data: null }) });
      await assert.rejects(refusing(`reports/${files[0].id}`, join(out, "never")), /answered 401/);
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
    // No storage key in the tool any more.
    const tool = readFileSync(new URL("./moderation/fetch.mjs", import.meta.url), "utf8");
    assert.doesNotMatch(tool, /SUPABASE_SERVICE_ROLE_KEY|supabaseStore|--media-dir/);
  });

  await test("QC6 F8: the ops route closes a report once; a session can't", async () => {
    const { a, id } = await reportWithFiles(0);
    await answer(await call(`admin/reports/${id}/close`, { method: "POST", auth: a.auth, body: {} }), 401);
    await answer(await call(`admin/reports/${randomUUID()}/close`, { method: "POST", auth: ops, body: {} }), 404);
    const closed = await answer(await call(`admin/reports/${id}/close`, { method: "POST", auth: ops, body: {} }));
    assert.equal(closed.already, false);
    const row = await reportRow(id);
    assert.equal(row.status, "closed");
    assert.equal(row.closedAt.toISOString(), closed.closedAt);
    const again = await answer(await call(`admin/reports/${id}/close`, { method: "POST", auth: ops, body: {} }));
    assert.deepEqual([again.already, again.closedAt], [true, closed.closedAt], "the first date stays");
    // The tool's command line.
    assert.deepEqual(closeRequest([id]), { route: `reports/${id}/close`, body: {} });
    assert.throws(() => closeRequest(["not-an-id"]), /usage/);
    assert.throws(() => closeRequest([]), /usage/);
  });

  await test("QC6 F8: the daily job deletes a report 2 years after closing, with its files' rows and files, unless a hold names it", async () => {
    const now = new Date();
    const closedDaysAgo = async (id, days) => {
      await answer(await call(`admin/reports/${id}/close`, { method: "POST", auth: ops, body: {} }));
      await raw.update(schema.reports).set({ closedAt: new Date(now.getTime() - days * DAY) }).where(eq(schema.reports.id, id));
    };
    const old = await reportWithFiles(2);
    await closedDaysAgo(old.id, 731);
    const recent = await reportWithFiles(1);
    await closedDaysAgo(recent.id, 729);
    const open = await reportWithFiles(1);
    await raw.update(schema.reports).set({ createdAt: new Date(now.getTime() - 1100 * DAY) }).where(eq(schema.reports.id, open.id));
    const held = await reportWithFiles(1);
    await closedDaysAgo(held.id, 800);
    const hold = await answer(await call("admin/holds", { method: "POST", auth: ops, body: { reportId: held.id, reason: "law_enforcement" } }), 201);

    const result = await runAccountsDaily(raw, now);
    assert.equal(result.reportsPurged, 1);
    assert.equal(await reportRow(old.id), null, "2 years after closing: gone");
    assert.equal((await raw.select().from(schema.reportFiles).where(eq(schema.reportFiles.reportId, old.id))).length, 0);
    for (const f of old.files) assert.equal(existsSync(join(dir, "reports", f.id)), false, "its stored files too");
    for (const kept of [recent, open, held]) {
      assert.ok(await reportRow(kept.id));
      for (const f of kept.files) assert.ok(existsSync(join(dir, "reports", f.id)));
    }
    // Lifted: the next daily job deletes the held one.
    await answer(await call(`admin/holds/${hold.id}/release`, { method: "POST", auth: ops, body: {} }));
    assert.equal((await runAccountsDaily(raw, new Date(now.getTime() + DAY))).reportsPurged, 1);
    assert.equal(await reportRow(held.id), null);
    assert.equal(existsSync(join(dir, "reports", held.files[0].id)), false);
    // A store that refuses keeps the report for tomorrow.
    const stubborn = await reportWithFiles(1);
    await closedDaysAgo(stubborn.id, 740);
    const { purgeClosedReports } = await import("../server/lib/reports.js");
    storageLib.useStorage({ ...disk, remove: async () => { throw new Error("store down"); } });
    try {
      assert.equal(await purgeClosedReports(raw, now), 0);
    } finally {
      storageLib.useStorage(disk);
    }
    assert.ok(await reportRow(stubborn.id));
    assert.equal(await purgeClosedReports(raw, now), 1);
  });
} finally {
  rmSync(dir, { recursive: true, force: true });
}
