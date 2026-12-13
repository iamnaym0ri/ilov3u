// Moderation's actions (lists/100 A3-A6 and A9; the legal audit's gaps 1, 3, 6, 9 and 13): removing
// reported items, warning, suspending, closing a space or an account, "a message from ilov3u", the
// terms version at sign-up and how long the records stay (server/lib/moderation.js,
// routes/admin.js, routes/account.js, lib/account.js pruneRecords; scripts/moderation/act.mjs,
// remove.mjs). Every action needs the ops key and is written down with its time and its report.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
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

const { raw } = await testDb();
const schema = await import("../server/db/schema.js");
const storageLib = await import("../server/lib/storage.js");
const realtime = await import("../server/lib/realtime.js");
const { runAccountsDaily } = await import("../server/routes/jobs.js");
const { termsVersion } = await import("../server/pages.js");
const { pruneRecords, REMOVED_DEVICE_KEEP_DAYS, DELETION_NOTE_KEEP_DAYS } = await import("../server/lib/account.js");
const { pruneModeration, SUSPENDED_WORDS } = await import("../server/lib/moderation.js");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const { removeRequest } = await import("./moderation/remove.mjs");
const { actRequest } = await import("./moderation/act.mjs");
const { default: app } = await import("../server/app.js");
app.onError((error) => {
  throw error;
});

const dir = mkdtempSync(join(tmpdir(), "ilov3u-moderation-"));
storageLib.useStorage(storageLib.diskStorage({ dir, secret: randomBytes(32).toString("base64url") }));
const DAY = 86_400_000;

// What the space's open phones would hear (lib/realtime.js): every publish, recorded.
const heard = [];
realtime.setRealtimeClient({
  auth: { createTokenRequest: async () => ({}) },
  channels: { get: (name) => ({ publish: async (event, data) => heard.push({ name, event, data }) }) },
});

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
const act = (route, body = {}) => call(`admin/${route}`, { method: "POST", auth: ops, body });
async function signIn(userId, label = "iPhone") {
  resetLimits();
  return call("auth/dev/sign-in", { method: "POST", body: { ...(userId ? { userId } : {}), device: { platform: "ios", label } } });
}
async function person(label) {
  const made = await answer(await signIn(null, label), 201);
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
/** A sealed item `author` wrote in the space, with one stored file. */
async function itemWithFile(spaceId, author) {
  const id = randomUUID();
  const object = storageLib.newObjectId();
  items.set(id, spaceId);
  await raw.insert(schema.sealedItems).values({ spaceId, id, version: 1, authorUserId: author.userId, authorDeviceId: author.deviceId ?? randomUUID(), paddedSize: 544, ciphertext: randomBytes(300).toString("base64"), commitment: randomBytes(32).toString("base64") });
  await raw.insert(schema.mediaObjects).values({ spaceId, id: object, uploaderId: author.userId, size: 4000, itemId: id, attachedAt: new Date() });
  mkdirSync(join(dir, "spaces", spaceId), { recursive: true });
  const file = join(dir, "spaces", spaceId, object);
  writeFileSync(file, randomBytes(4000));
  return { id, object, file };
}
const fileReport = (who, about, itemIds, reason = "harassment") =>
  call("reports", { method: "POST", auth: who.auth, body: { reportedId: about.userId, reason, itemIds, files: [], sealed: Buffer.concat([Buffer.from([1]), randomBytes(200)]).toString("base64") } });
const { forSpace } = await import("../server/db/space.js");
const items = new Map();
const itemRow = async (id) => (await forSpace(raw, items.get(id)).select().from(schema.sealedItems).where(eq(schema.sealedItems.id, id)))[0] ?? null;
const userRow = async (id) => (await raw.select().from(schema.users).where(eq(schema.users.id, id)))[0] ?? null;
const actionsFor = async (reportId) => raw.select().from(schema.moderationActions).where(eq(schema.moderationActions.reportId, reportId));

try {
  await test("Every moderation route needs the ops key: a person's own session gets 401", async () => {
    const { a, b, spaceId } = await couple();
    const routes = [`reports/${randomUUID()}/remove`, `accounts/${b.userId}/warn`, `accounts/${b.userId}/suspend`, `accounts/${b.userId}/unsuspend`, `accounts/${b.userId}/close`, `spaces/${spaceId}/close`, "notices"];
    for (const route of routes) {
      await answer(await call(`admin/${route}`, { method: "POST", body: { text: "x" } }), 401);
      await answer(await call(`admin/${route}`, { method: "POST", auth: a.auth, body: { text: "x" } }), 401);
    }
    assert.equal((await userRow(b.userId)).status, "active");
  });

  await test("Gap 1: removing reported items refuses ids the report didn't name, then each goes as its author's delete would, files too, and it's written down", async () => {
    const { a, b, spaceId } = await couple();
    const one = await itemWithFile(spaceId, b);
    const two = await itemWithFile(spaceId, b);
    const kept = await itemWithFile(spaceId, b);
    const missing = randomUUID();
    items.set(missing, spaceId);
    const report = await answer(await fileReport(a, b, [one.id, two.id, missing]), 201);
    await answer(await act(`reports/${randomUUID()}/remove`, { itemIds: [one.id] }), 404);
    await answer(await act(`reports/${report.id}/remove`, { itemIds: [] }), 400);
    await answer(await act(`reports/${report.id}/remove`, { itemIds: ["not-a-uuid"] }), 400);
    const outside = await answer(await act(`reports/${report.id}/remove`, { itemIds: [one.id, kept.id] }), 400);
    assert.deepEqual([outside.error, outside.ids], ["not_in_report", [kept.id]]);
    assert.equal((await itemRow(one.id)).deletedAt, null, "nothing removed when one id is outside the report");

    heard.length = 0;
    const done = await answer(await act(`reports/${report.id}/remove`, { itemIds: [one.id, two.id, missing] }));
    assert.deepEqual([done.removed.sort(), done.already, done.missing], [[one.id, two.id].sort(), [], [missing]]);
    for (const item of [one, two]) {
      const row = await itemRow(item.id);
      assert(row.deletedAt, "a tombstone");
      assert.equal(row.ciphertext, null);
      assert.equal(existsSync(item.file), false, "its stored file is gone");
    }
    assert(!(await itemRow(kept.id)).deletedAt, "an item the report didn't name stays");
    assert(existsSync(kept.file));
    assert(heard.some((h) => h.event === "sync"), "the open phones hear it at once");
    // The phones see the tombstone at their next sync (the core drops it, its copies and notification).
    const changes = await answer(await call("items/changes?since=0", { auth: a.auth }));
    assert(changes.items.some((i) => i.id === one.id && i.deleted), JSON.stringify(changes.items.map((i) => [i.id, i.deleted])));
    const [logged] = await actionsFor(report.id);
    assert.deepEqual([logged.action, logged.userId, logged.spaceId, logged.itemIds.sort()], ["remove", b.userId, spaceId, [one.id, two.id].sort()]);
    assert(Math.abs(new Date(done.at) - logged.createdAt) < 1000);
    const again = await answer(await act(`reports/${report.id}/remove`, { itemIds: [one.id] }));
    assert.deepEqual([again.removed, again.already], [[], [one.id]]);
  });

  await test("Gap 1: a minor_safety report's items are refused until a hold has copied them", async () => {
    const { a, b, spaceId } = await couple();
    const item = await itemWithFile(spaceId, b);
    const report = await answer(await fileReport(a, b, [item.id], "minor_safety"), 201);
    assert.equal((await answer(await act(`reports/${report.id}/remove`, { itemIds: [item.id] }), 409)).error, "hold_first");
    assert.equal((await itemRow(item.id)).deletedAt, null);
    const hold = await answer(await act("holds", { reportId: report.id, reason: "ncmec" }), 201);
    assert.equal(hold.copied.items, 1);
    const done = await answer(await act(`reports/${report.id}/remove`, { itemIds: [item.id] }));
    assert.deepEqual(done.removed, [item.id]);
    const [copy] = await raw.select().from(schema.heldItems).where(eq(schema.heldItems.holdId, hold.id));
    assert.equal(copy.id, item.id, "the hold's copy stays for the authorities");
  });

  await test("Gap 3: a warning is a notice, shown once in the app as a message from ilov3u", async () => {
    const { a, b } = await couple();
    const report = await answer(await fileReport(a, b, []), 201);
    await answer(await act(`accounts/${b.userId}/warn`, { reportId: report.id }), 400);
    await answer(await act(`accounts/${b.userId}/warn`, { text: "x".repeat(601) }), 400);
    await answer(await act(`accounts/${randomUUID()}/warn`, { text: "hello" }), 404);
    await answer(await act(`accounts/${b.userId}/warn`, { text: "hello", reportId: randomUUID() }), 404);
    const warned = await answer(await act(`accounts/${b.userId}/warn`, { text: "please be kind in your messages.", reportId: report.id }));
    const view = await answer(await call("account", { auth: b.auth }));
    assert.deepEqual(view.notices.map((n) => [n.id, n.kind, n.text]), [[warned.notice, "warning", "please be kind in your messages."]]);
    assert.deepEqual((await answer(await call("account", { auth: a.auth }))).notices, [], "the reporter has none");
    await answer(await call(`account/notices/${warned.notice}/seen`, { method: "POST", auth: a.auth, body: {} }), 404);
    await answer(await call(`account/notices/${warned.notice}/seen`, { method: "POST", auth: b.auth, body: {} }));
    assert.deepEqual((await answer(await call("account", { auth: b.auth }))).notices, [], "shown once");
    assert.deepEqual((await actionsFor(report.id)).map((r) => [r.action, r.userId]), [["warn", b.userId]]);
  });

  await test("Gap 3: suspending stops the account everywhere and sign-in shows the words until it's lifted", async () => {
    const { a, b } = await couple();
    const report = await answer(await fileReport(a, b, []), 201);
    const suspended = await answer(await act(`accounts/${b.userId}/suspend`, { reportId: report.id }));
    // #352: nothing revoked (its phone waits); every request is refused meanwhile.
    assert.deepEqual([suspended.devices, suspended.kept], [0, 1]);
    assert.equal((await userRow(b.userId)).status, "suspended");
    await answer(await call("account", { auth: b.auth }), 401);
    const refused = await answer(await signIn(b.userId), 403);
    assert.deepEqual([refused.error, refused.message], ["account_suspended", SUSPENDED_WORDS]);
    assert.equal((await answer(await act(`accounts/${b.userId}/suspend`, {}), 409)).error, "already_suspended");
    // The operator's own words replace the default.
    await answer(await act(`accounts/${b.userId}/unsuspend`, { reportId: report.id }));
    await answer(await act(`accounts/${b.userId}/suspend`, { text: "paused for a week while we look into a report." }));
    assert.equal((await answer(await signIn(b.userId), 403)).message, "paused for a week while we look into a report.");
    await answer(await act(`accounts/${b.userId}/unsuspend`, {}));
    assert.equal((await answer(await act(`accounts/${b.userId}/unsuspend`, {}), 409)).error, "not_suspended");
    const back = await answer(await signIn(b.userId));
    const view = await answer(await call("account", { auth: `Bearer ${back.accessToken}` }));
    assert.deepEqual(view.notices, [], "a suspension's words were for sign-in only");
    assert.deepEqual((await actionsFor(report.id)).map((r) => r.action).sort(), ["suspend", "unsuspend"]);
  });

  await test("Gap 3: closing a space starts its 7 days for both, says ilov3u closed it, and nobody can reopen it", async () => {
    const { a, b, spaceId } = await couple();
    const report = await answer(await fileReport(a, b, []), 201);
    const closed = await answer(await act(`spaces/${spaceId}/close`, { reportId: report.id }));
    assert(Math.abs(new Date(closed.deleteAfter) - Date.now() - 7 * DAY) < 5000);
    for (const who of [a, b]) {
      const { space } = await answer(await call("space", { auth: who.auth }));
      assert.equal(space.status, "closing");
      assert.equal(space.closedByUs, true);
      assert.equal(space.leftByMe, false);
      assert.equal(space.canReopen, false);
      await answer(await call("space/reopen", { method: "POST", auth: who.auth, body: {} }), 403);
    }
    assert.equal((await answer(await act(`spaces/${spaceId}/close`, {}), 409)).error, "not_active");
    assert.deepEqual((await actionsFor(report.id)).map((r) => [r.action, r.spaceId]), [["close_space", spaceId]]);
  });

  await test("Gap 3: closing an account starts the account's own deletion, a suspended one too", async () => {
    const { a, b } = await couple();
    await answer(await act(`accounts/${b.userId}/suspend`, {}));
    const closed = await answer(await act(`accounts/${b.userId}/close`, {}));
    assert.equal(closed.userId, b.userId);
    assert(["deleting", "deleted"].includes((await userRow(b.userId))?.status ?? "deleted"));
    assert.equal((await answer(await act(`accounts/${b.userId}/close`, {}), (await userRow(b.userId)) ? 409 : 404)).error, (await userRow(b.userId)) ? "already_deleting" : "no_user");
    assert.equal((await userRow(a.userId)).status, "active");
  });

  await test("Gap 9: one notice reaches every active account once: a change or a breach", async () => {
    const { a, b } = await couple();
    await answer(await act("notices", { kind: "warning", text: "x" }), 400);
    await answer(await act("notices", { kind: "update", text: "" }), 400);
    const sent = await answer(await act("notices", { kind: "update", text: "from 1 march: ilov3u plus is coming." }));
    assert(sent.people >= 2);
    for (const who of [a, b]) {
      const { notices } = await answer(await call("account", { auth: who.auth }));
      const mine = notices.find((n) => n.kind === "update");
      assert.equal(mine.text, "from 1 march: ilov3u plus is coming.");
      await answer(await call(`account/notices/${mine.id}/seen`, { method: "POST", auth: who.auth, body: {} }));
    }
  });

  await test("Gap 6: a new account stores the terms version and when, and its data download says so", async () => {
    const before = Date.now();
    const p = await person("new phone");
    const row = await userRow(p.userId);
    assert.equal(row.termsVersion, termsVersion());
    assert.match(row.termsVersion, /^unpublished [0-9a-f]{16}$/, "no date until LEGAL_EFFECTIVE_DATE is set");
    assert(row.termsAcceptedAt >= new Date(before - 1000));
    const view = await answer(await call("account", { auth: p.auth }));
    assert.deepEqual(view.terms, { version: row.termsVersion, acceptedAt: row.termsAcceptedAt.toISOString() });
    const exported = await answer(await call("account/export", { auth: p.auth }));
    assert.equal(exported.account.termsVersion, row.termsVersion);
    // Signing in again doesn't change what was agreed to.
    await answer(await signIn(p.userId));
    assert.deepEqual((await userRow(p.userId)).termsAcceptedAt, row.termsAcceptedAt);
  });

  await test("Gap 6: the version is the terms' date and the text's fingerprint once published", () => {
    const legal = { ownerName: "A", postalAddress: "B", contactEmail: "a@b.co", contactPhone: "+1 555 0100", usState: "Texas", effectiveDate: "1 March 2027", backupRetention: "30 days" };
    const version = termsVersion({ config: { isProd: true, legal } });
    assert.match(version, /^1 March 2027 [0-9a-f]{16}$/);
    assert.notEqual(version.split(" ").pop(), termsVersion({ config: { isProd: true, legal: { ...legal, ownerName: "C" } } }).split(" ").pop(), "the fingerprint is the filled-in text's");
    assert.match(termsVersion({ config: { isProd: true, legal: { ...legal, effectiveDate: "" } } }), /^unpublished /);
  });

  await test("Gap 13: removed devices go after 90 days, finished deletion notes after a year; blocks stay; moderation's log after 2 years", async () => {
    const { a, b } = await couple();
    const now = Date.now();
    const old = randomUUID();
    const recent = randomUUID();
    await raw.insert(schema.devices).values([
      { id: old, userId: a.userId, platform: "ios", revokedAt: new Date(now - (REMOVED_DEVICE_KEEP_DAYS + 1) * DAY) },
      { id: recent, userId: a.userId, platform: "ios", revokedAt: new Date(now - (REMOVED_DEVICE_KEEP_DAYS - 1) * DAY) },
    ]);
    const gone = randomUUID();
    const fresh = randomUUID();
    const waiting = randomUUID();
    await raw.insert(schema.deletionRequests).values([
      { userId: gone, runAfter: new Date(now - 400 * DAY), doneAt: new Date(now - (DELETION_NOTE_KEEP_DAYS + 1) * DAY) },
      { userId: fresh, runAfter: new Date(now - 30 * DAY), doneAt: new Date(now - 10 * DAY) },
      { userId: waiting, runAfter: new Date(now - 400 * DAY) },
    ]);
    await answer(await call("blocks", { method: "POST", auth: a.auth, body: { userId: b.userId } }));
    const blocksBefore = (await raw.select().from(schema.blocks)).length;
    const result = await pruneRecords(raw, new Date(now));
    assert(result.devices >= 1 && result.deletionNotes >= 1, JSON.stringify(result));
    const ids = new Set((await raw.select({ id: schema.devices.id }).from(schema.devices)).map((d) => d.id));
    assert.deepEqual([ids.has(old), ids.has(recent), ids.has(a.deviceId)], [false, true, true]);
    const notes = new Set((await raw.select({ id: schema.deletionRequests.userId }).from(schema.deletionRequests)).map((d) => d.id));
    assert.deepEqual([notes.has(gone), notes.has(fresh), notes.has(waiting)], [false, true, true], "an unfinished deletion is never pruned");
    assert.equal((await raw.select().from(schema.blocks)).length, blocksBefore, "blocks stay");
    // The daily job runs it, with moderation's own pruning.
    const daily = await runAccountsDaily(raw, new Date(now));
    assert.deepEqual(Object.keys(daily.records), ["devices", "kept", "deletionNotes"]);
    const ancient = randomUUID();
    await raw.insert(schema.moderationActions).values({ action: "warn", userId: ancient, createdAt: new Date(now - 731 * DAY) });
    const [notice] = await raw.insert(schema.accountNotices).values({ userId: a.userId, kind: "info", text: "old", createdAt: new Date(now - 400 * DAY), seenAt: new Date(now - 366 * DAY) }).returning();
    const pruned = await pruneModeration(raw, new Date(now));
    assert(pruned.actions >= 1 && pruned.notices >= 1, JSON.stringify(pruned));
    assert.equal((await raw.select().from(schema.moderationActions).where(eq(schema.moderationActions.userId, ancient))).length, 0);
    assert.equal((await raw.select().from(schema.accountNotices).where(eq(schema.accountNotices.id, notice.id))).length, 0);
  });

  await test("The tools: remove.mjs and act.mjs make exactly these requests, and refuse a typo locally", () => {
    const r = randomUUID();
    const i = randomUUID();
    assert.deepEqual(removeRequest([r, i, i]), { route: `reports/${r}/remove`, body: { itemIds: [i] } });
    assert.throws(() => removeRequest([r]), /usage/);
    assert.throws(() => removeRequest([r, "abc"]), /usage/);
    assert.deepEqual(actRequest(["warn", i, "--text", "be kind", "--report", r, "--read", "/x"]), { route: `accounts/${i}/warn`, body: { reportId: r, text: "be kind" }, read: "/x", yes: false });
    assert.deepEqual(actRequest(["warn", i, "--text", "be kind", "--yes"]), { route: `accounts/${i}/warn`, body: { text: "be kind" }, yes: true });
    assert.throws(() => actRequest(["warn", i]), /--text/);
    assert.deepEqual(actRequest(["suspend", i]), { route: `accounts/${i}/suspend`, body: {}, yes: false, suspend: true });
    assert.deepEqual(actRequest(["unsuspend", i, "--report", r]), { route: `accounts/${i}/unsuspend`, body: { reportId: r } });
    assert.deepEqual(actRequest(["close-space", i]), { route: `spaces/${i}/close`, body: {} });
    assert.deepEqual(actRequest(["close-account", i]), { route: `accounts/${i}/close`, body: {} });
    assert.deepEqual(actRequest(["notice", "--kind", "breach", "--text", "we found a problem."]), { route: "notices", body: { kind: "breach", text: "we found a problem." }, yes: false });
    assert.throws(() => actRequest(["notice", "--kind", "warning", "--text", "x"]), /usage/);
    assert.throws(() => actRequest(["warn", i, "--text", "x", "--report", "nope"]), /report id/);
  });
} finally {
  rmSync(dir, { recursive: true, force: true });
}
