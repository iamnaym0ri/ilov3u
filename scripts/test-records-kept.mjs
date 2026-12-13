// How long the server's new records stay, and what a notice may say (lists/109, approved with
// migration 0008; lists/110 fix 1):
// - rule 1: an action row goes 2 years after it was made or when its report goes, whichever is later,
//   and a live legal hold on its report, its person or its space pauses it (lib/moderation.js);
// - rule 2: an account with no terms version hasn't agreed yet: once the pages are published it is
//   asked (GET /account `termsToAgree`, POST /account/terms), and until then nothing is stored, shown
//   or blocked (lib/account.js);
// - rule 3: a notice's words are readable by the server, so they never quote anyone and go out with
//   a wordless push (lib/moderation.js, push/content.js pushNotice; scripts/moderation/act.mjs);
// - fix 1: a removed device's row goes only after the server saw the commit that took it out of the
//   group; until then it stays, its details erased, so that commit is still accepted.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash, generateKeyPairSync, randomBytes, randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";
import { fakeApns } from "./test-support/fake-apns.mjs";

for (const name of ["DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "REPORT_ALERT_URL"])
  process.env[name] = "";
process.env.NODE_ENV = "test";
process.env.ILOV3U_ENV = "test";
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
const OPS_KEY = randomBytes(32).toString("base64url");
process.env.OPS_KEY_SHA256 = createHash("sha256").update(OPS_KEY, "utf8").digest("hex");
const { moderationKeyPair, sealReport } = await import("./moderation/report-seal.mjs");
const MODERATION = moderationKeyPair();
process.env.MODERATION_PUBLIC_KEY = MODERATION.publicKey;
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

const { raw } = await testDb();
const schema = await import("../server/db/schema.js");
const { env } = await import("../server/env.js");
const storageLib = await import("../server/lib/storage.js");
const { forSpace } = await import("../server/db/space.js");
const { acceptCommit } = await import("../server/lib/delivery.js");
const { pruneRecords, agreedTerms, agreeToTerms, termsDateOf, termsToAgree, REMOVED_DEVICE_KEEP_DAYS } = await import("../server/lib/account.js");
const agreeToTermsNow = (version) => agreeToTerms(raw, SEEDED_USERS.a, version);
const { pruneModeration, ACTION_KEEP_DAYS, QUOTE_MARKS } = await import("../server/lib/moderation.js");
const { termsVersion, pagesPublished } = await import("../server/pages.js");
const { runAccountsDaily } = await import("../server/routes/jobs.js");
const apns = await import("../server/push/apns.js");
const content = await import("../server/push/content.js");
const { signIn } = await import("./test-support/session.mjs");
const act = await import("./moderation/act.mjs");
const { default: app } = await import("../server/app.js");
app.onError((error) => {
  throw error;
});

const dir = mkdtempSync(join(tmpdir(), "ilov3u-records-"));
storageLib.useStorage(storageLib.diskStorage({ dir, secret: randomBytes(32).toString("base64url") }));
const DAY = 86_400_000;
const ago = (days) => new Date(Date.now() - days * DAY);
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
const deviceRow = async (id) => (await raw.select().from(schema.devices).where(eq(schema.devices.id, id)))[0] ?? null;
const actionRow = async (id) => (await raw.select().from(schema.moderationActions).where(eq(schema.moderationActions.id, id)))[0] ?? null;
const report = async (values = {}) =>
  (
    await raw
      .insert(schema.reports)
      .values({ reporterId: SEEDED_USERS.a, reportedId: SEEDED_USERS.b, spaceId: SEEDED_SPACE_ID, reason: "harassment", sealed: "x", status: "closed", ...values })
      .returning()
  )[0];
const action = async (values = {}) => (await raw.insert(schema.moderationActions).values({ action: "warn", createdAt: ago(ACTION_KEEP_DAYS + 30), ...values }).returning())[0];
const hold = async (values) => (await raw.insert(schema.legalHolds).values({ reason: "other", keepUntil: new Date(Date.now() + 300 * DAY), ...values }).returning())[0];

const gateway = await fakeApns();
const SEVEN = { ownerName: "Rowan Example", postalAddress: "1 Test Lane, Springfield", contactEmail: "hello@example.invalid", contactPhone: "+1 555 0100", usState: "Oregon", effectiveDate: "1 March 2027", backupRetention: "7 days" };
const saved = { mode: env.mode, legal: env.legal };
const unpublished = () => Object.assign(env, { mode: "production", legal: { ...SEVEN, contactPhone: "" } });
const published = () => Object.assign(env, { mode: "production", legal: { ...SEVEN } });
const restore = () => Object.assign(env, saved);

try {
  await test("Rule 1: an old action stays while its report does, and goes the day its report goes", async () => {
    const open = await report({ status: "open", closedAt: null });
    const recent = await report({ closedAt: ago(30) });
    const old = await report({ closedAt: ago(ACTION_KEEP_DAYS + 1) });
    const [withOpen, withRecent, withOld, alone, young] = [
      await action({ reportId: open.id }),
      await action({ reportId: recent.id }),
      await action({ reportId: old.id }),
      await action({ userId: randomUUID() }),
      await action({ reportId: old.id, createdAt: ago(ACTION_KEEP_DAYS - 10) }),
    ];
    // Before the report job: the old report is still there, so its action stays.
    await pruneModeration(raw);
    assert.deepEqual(await Promise.all([withOpen, withRecent, withOld, alone, young].map(async (a) => Boolean(await actionRow(a.id)))), [true, true, true, false, true]);
    // The daily job purges the report first, then its action, the same day.
    const daily = await runAccountsDaily(raw);
    assert(daily.reportsPurged >= 1, JSON.stringify(daily));
    assert.equal(await actionRow(withOld.id), null, "its report went: so does it");
    assert(await actionRow(withOpen.id), "an open case's action stays, however old");
    assert(await actionRow(withRecent.id), "a report closed 30 days ago outlives its action by 2 years less 30 days");
    assert(await actionRow(young.id), "under 2 years: stays though its report went");
  });

  await test("Rule 1: a live legal hold on the report, the person or the space pauses both", async () => {
    const heldReport = await report({ closedAt: ago(ACTION_KEEP_DAYS + 1) });
    await hold({ reportId: heldReport.id, spaceId: SEEDED_SPACE_ID });
    const onReport = await action({ reportId: heldReport.id });
    const person = randomUUID();
    const onPerson = await action({ userId: person });
    const space = randomUUID();
    const onSpace = await action({ spaceId: space });
    const personHold = await hold({ userId: person });
    await hold({ spaceId: space });
    await runAccountsDaily(raw);
    assert(await raw.select().from(schema.reports).where(eq(schema.reports.id, heldReport.id)).then((r) => r.length), "the held report stays");
    for (const a of [onReport, onPerson, onSpace]) assert(await actionRow(a.id), a.id);
    // Released: the pause ends.
    await raw.update(schema.legalHolds).set({ releasedAt: new Date() }).where(eq(schema.legalHolds.id, personHold.id));
    await pruneModeration(raw);
    assert.equal(await actionRow(onPerson.id), null);
    assert(await actionRow(onSpace.id));
  });

  await test("Rule 2: no terms version means not agreed yet: asked once the pages are published, never before", async () => {
    const person = await signIn(SEEDED_USERS.a, { db: raw, platform: "ios" });
    await raw.update(schema.users).set({ termsVersion: null, termsAcceptedAt: null }).where(eq(schema.users.id, SEEDED_USERS.a));
    // Unpublished (production, a legal value unset): nothing stored at sign-up, nothing asked, nothing blocked.
    unpublished();
    assert.equal(pagesPublished().terms, false);
    assert.deepEqual(agreedTerms(), {}, "a sign-up while the pages can't be read agrees to nothing");
    assert.equal(termsToAgree({ termsVersion: null }), null);
    restore();
    // Published: the account is asked, with the version it would agree to.
    published();
    const version = termsVersion();
    assert.match(version, /^1 March 2027 [0-9a-f]{16}$/);
    assert.deepEqual(termsToAgree({ termsVersion: null }), { version });
    assert.equal(termsToAgree({ termsVersion: version }), null, "asked once: an account that agreed isn't asked again");
    assert.deepEqual(Object.keys(agreedTerms()), ["termsVersion", "termsAcceptedAt"]);
    restore();
    // Through the API (the tests count as published: not production).
    const view = await answer(await call("account", { auth: person.auth }));
    assert.deepEqual([view.terms, view.termsToAgree], [null, { version: termsVersion() }]);
    assert.equal((await answer(await call("account/terms", { method: "POST", auth: person.auth, body: { version: "1 March 2020 0000000000000000" } }), 409)).error, "stale_version");
    assert.equal((await call("account/terms", { method: "POST", auth: person.auth, body: { version: termsVersion(), extra: 1 } })).status, 400);
    const agreed = await answer(await call("account/terms", { method: "POST", auth: person.auth, body: { version: termsVersion() } }));
    assert.equal(agreed.terms.version, termsVersion());
    assert.equal(agreed.termsToAgree, null);
    const first = agreed.terms.acceptedAt;
    const again = await answer(await call("account/terms", { method: "POST", auth: person.auth, body: { version: termsVersion() } }));
    assert.equal(again.terms.acceptedAt, first, "stored once");
    // Unpublished, the route refuses rather than store a version nobody could read.
    await raw.update(schema.users).set({ termsVersion: null, termsAcceptedAt: null }).where(eq(schema.users.id, SEEDED_USERS.a));
    unpublished();
    const { agreeToTerms } = await import("../server/lib/account.js");
    assert.deepEqual(await agreeToTerms(raw, SEEDED_USERS.a, termsVersion()), { error: "unpublished" });
    restore();
  });

  await test("lists/111 fix 1: asked again only when the effective date changes, not for a typo or a new phone number", async () => {
    await raw.update(schema.users).set({ termsVersion: null, termsAcceptedAt: null }).where(eq(schema.users.id, SEEDED_USERS.a));
    published();
    const first = termsVersion();
    assert.equal(termsDateOf(first), "1 March 2027");
    assert.deepEqual(await agreeToTermsNow(first), { ok: true });
    const stored = await raw.select().from(schema.users).where(eq(schema.users.id, SEEDED_USERS.a)).then((r) => r[0]);
    assert.equal(stored.termsVersion, first, "both parts stay stored");
    // A new phone number (the filled-in text, so the fingerprint) under the same date: not asked.
    Object.assign(env, { legal: { ...SEVEN, contactPhone: "+1 555 0199" } });
    const typo = termsVersion();
    assert.notEqual(typo, first);
    assert.equal(termsDateOf(typo), termsDateOf(first));
    assert.equal(termsToAgree(stored), null, "same date: nobody is interrupted");
    assert.deepEqual(await agreeToTermsNow(typo), { ok: true });
    assert.equal((await raw.select().from(schema.users).where(eq(schema.users.id, SEEDED_USERS.a)))[0].termsVersion, first, "the first agreement stands");
    // A new effective date: asked once more, and the new version and time are stored.
    Object.assign(env, { legal: { ...SEVEN, effectiveDate: "1 June 2027" } });
    const later = termsVersion();
    assert.deepEqual(termsToAgree(stored), { version: later });
    assert.deepEqual(await agreeToTermsNow(later), { ok: true });
    const after = (await raw.select().from(schema.users).where(eq(schema.users.id, SEEDED_USERS.a)))[0];
    assert.equal(after.termsVersion, later);
    assert.ok(after.termsAcceptedAt > stored.termsAcceptedAt);
    assert.equal(termsToAgree(after), null);
    restore();
  });

  await test("Rule 3: a notice never quotes (the server refuses quotation marks) and goes out with a wordless push", async () => {
    apns.apnsTransport.origins = { production: gateway.origin, development: gateway.origin };
    const PEM = generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ type: "pkcs8", format: "pem" });
    Object.assign(env, { apnsKey: PEM.replace(/\n/g, "\\n"), apnsKeyId: "KEYID12345", apnsTeamId: "TEAMID1234", apnsBundleId: "love.ilov3u.app" });
    const b = await signIn(SEEDED_USERS.b, { db: raw, platform: "ios" });
    const token = "cd".repeat(32);
    await raw.update(schema.devices).set({ pushToken: token, pushEnv: "production" }).where(eq(schema.devices.id, b.deviceId));
    const words = "please be kind in your messages. our rules are in the terms.";
    for (const text of ['you wrote "go away"', "you wrote “go away”", "«go away»", "「go away」"]) {
      assert(QUOTE_MARKS.test(text));
      const refused = await answer(await call(`admin/accounts/${SEEDED_USERS.b}/warn`, { method: "POST", auth: ops, body: { text } }), 400);
      assert.equal(refused.error ?? refused.code, "no_quotes", JSON.stringify(refused));
    }
    assert.equal((await answer(await call("admin/notices", { method: "POST", auth: ops, body: { kind: "update", text: 'see "your data"' } }), 400)).error, "no_quotes");
    assert(!QUOTE_MARKS.test("you can’t sign in until then"), "an apostrophe is fine");
    const before = gateway.requests.length;
    await answer(await call(`admin/accounts/${SEEDED_USERS.b}/warn`, { method: "POST", auth: ops, body: { text: words } }));
    await content.settlePushes();
    const pushes = gateway.requests.slice(before).filter((r) => r.token === token);
    assert.equal(pushes.length, 1);
    const [push] = pushes;
    assert.deepEqual(push.payload.aps.alert, { body: content.FALLBACK_WORDS }, "the same neutral words as every push, no title");
    assert.equal(push.payload.aps["mutable-content"], undefined, "nothing for the extension to open");
    assert.deepEqual([push.payload.navigate, push.payload.kind], ["/world", "notice"]);
    assert(!JSON.stringify(push.payload).includes("kind in your"), "never the notice's words");
    // One for everyone: each active account's devices, wordless too.
    const all = gateway.requests.length;
    await answer(await call("admin/notices", { method: "POST", auth: ops, body: { kind: "breach", text: "we found a problem and fixed it." } }));
    await content.settlePushes();
    const broadcast = gateway.requests.slice(all);
    assert(broadcast.length >= 1);
    for (const p of broadcast) assert.deepEqual(p.payload.aps.alert, { body: content.FALLBACK_WORDS });
    // The app still reads it in full.
    const notices = (await answer(await call("account", { auth: b.auth }))).notices;
    assert(notices.some((n) => n.text === words));
  });

  await test("Rule 3: act.mjs says the words are readable by the server, asks first, and refuses a couple's own words", async () => {
    const r = randomUUID();
    const i = randomUUID();
    assert.throws(() => act.actRequest(["warn", i, "--text", "be kind", "--report", r]), /--read/);
    assert.throws(() => act.actRequest(["warn", i, "--text", 'you said "hi"']), /quotation marks/);
    assert.throws(() => act.actRequest(["notice", "--kind", "update", "--text", "a «change»"]), /quotation marks/);
    // The report, sealed as a phone would, fetched into a folder.
    const folder = mkdtempSync(join(dir, "report-"));
    const plaintext = (value) => Buffer.from(JSON.stringify(value)).toString("base64");
    const opened = {
      v: 1,
      reason: "harassment",
      note: "this keeps happening every night",
      items: [
        { id: randomUUID(), version: 1, plaintext: plaintext({ kind: "chat", body: { text: "nobody will ever believe you about this" } }) },
        { id: randomUUID(), version: 1, plaintext: plaintext({ kind: "note", body: { text: "抱歉我不是故意的真的不是故意" } }) },
      ],
    };
    writeFileSync(join(folder, "report.json"), JSON.stringify({ report: { id: r, sealed: sealReport(MODERATION.publicKey, opened).toString("base64") }, items: [] }));
    const keyFile = join(folder, "moderation.key");
    writeFileSync(keyFile, MODERATION.privateKey);
    const request = (text, extra = []) => act.actRequest(["warn", i, "--text", text, "--report", r, "--read", folder, "--key", keyFile, ...extra]);
    const said = [];
    const say = (line) => said.push(line);
    for (const quoting of ["we saw: nobody will ever believe you. that isn't ok.", "this keeps happening, so please stop", "关于抱歉我不是故意的真的不是故意"]) {
      await assert.rejects(act.beforeSending(request(quoting, ["--yes"]), { say }), /refused: .*own words/);
    }
    assert.equal(said.length, 0, "refused before anything is said or sent");
    const theirs = act.reportWords(act.openFetched(folder, r, keyFile));
    for (const text of [opened.note, "nobody will ever believe you about this", "抱歉我不是故意的真的不是故意"]) assert(theirs.includes(text), "the note and every item's words are compared");
    // Other words: the warning first, then the question.
    const own = "after a report, please keep your messages kind. our rules are in the terms.";
    await assert.rejects(act.beforeSending(request(own), { say }), /not sent/, "no terminal and no --yes: nothing goes");
    assert.match(said.join("\n"), /readable by the ilov3u server/);
    assert.match(said.join("\n"), /no words in it/);
    await assert.rejects(act.beforeSending(request(own), { say, ask: async () => "no" }), /not sent/);
    await act.beforeSending(request(own), { say, ask: async () => "yes" });
    await act.beforeSending(request(own, ["--yes"]), { say });
    // A different report's folder can't stand in.
    await assert.rejects(act.beforeSending(act.actRequest(["warn", i, "--text", own, "--report", randomUUID(), "--read", folder, "--key", keyFile, "--yes"]), { say }), /different report/);
    // Notices to everyone have no report to compare: quotation marks are still refused, and the warning still shows.
    said.length = 0;
    await act.beforeSending(act.actRequest(["notice", "--kind", "info", "--text", "the app has a new look.", "--yes"]), { say });
    assert.match(said.join("\n"), /readable by the ilov3u server/);
  });

  await test("Rule 3 (app): a notice's push while the app is open fetches the account at once, so the sheet shows", () => {
    const source = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    const sheet = source("src/world/legal/AccountNotice.jsx");
    // The same kind the server's push carries (the Rule 3 test above: payload.kind "notice").
    assert.equal(sheet.match(/NOTICE_PUSH_KIND = "([^"]+)"/)?.[1], "notice");
    assert.match(sheet, /window\.addEventListener\("app:push", onPush\)/);
    assert.match(sheet, /event\?\.detail\?\.kind === NOTICE_PUSH_KIND\) queryClient\.invalidateQueries\(\{ queryKey: accountKey \}\)/);
    assert.match(sheet, /return \(\) => window\.removeEventListener\("app:push", onPush\)/);
    // The hook runs before the sheet's early return (no notice yet is exactly when it must listen).
    assert(sheet.indexOf('addEventListener("app:push"') < sheet.indexOf("if (!notice) return null;"));
    // A push arriving in the open app reaches the page with its kind (lib/native.js).
    assert.match(source("src/lib/native.js"), /new CustomEvent\("app:push", \{ detail: \{ kind: data\.kind \?\? null/);
  });

  await test("Fix 1: a removed device still in the group keeps its row (details erased) until the commit that removes it, then goes", async () => {
    const space = forSpace(raw, SEEDED_SPACE_ID);
    await raw.update(schema.spaces).set({ mlsGroupId: randomBytes(32).toString("base64"), epoch: 5 }).where(eq(schema.spaces.id, SEEDED_SPACE_ID));
    await raw.update(schema.spaceMembers).set({ joinedAt: ago(400) }).where(eq(schema.spaceMembers.spaceId, SEEDED_SPACE_ID));
    const committer = await signIn(SEEDED_USERS.a, { db: raw, platform: "ios" });
    const cert = randomBytes(40).toString("base64");
    await raw.update(schema.devices).set({ mlsCertificate: cert }).where(eq(schema.devices.id, committer.deviceId));
    const [inGroup, neverCertified, afterJoin] = [randomUUID(), randomUUID(), randomUUID()];
    const old = ago(REMOVED_DEVICE_KEEP_DAYS + 1);
    await raw.insert(schema.devices).values([
      { id: inGroup, userId: SEEDED_USERS.a, platform: "ios", label: "A's old phone", appVersion: "1.0 (6)", osVersion: "26.1", mlsCertificate: cert, revokedAt: old },
      { id: neverCertified, userId: SEEDED_USERS.a, platform: "ios", label: "never set up", revokedAt: old },
    ]);
    // Someone whose space began after the device was signed out: it was never in that group.
    await raw.update(schema.spaceMembers).set({ joinedAt: ago(10) }).where(eq(schema.spaceMembers.userId, SEEDED_USERS.b));
    await raw.insert(schema.devices).values({ id: afterJoin, userId: SEEDED_USERS.b, platform: "ios", label: "B's old phone", mlsCertificate: cert, revokedAt: old });
    const swept = await pruneRecords(raw);
    assert(swept.kept >= 1, JSON.stringify(swept));
    const kept = await deviceRow(inGroup);
    assert(kept, "still in the group: its row stays");
    assert.deepEqual([kept.label, kept.appVersion, kept.osVersion, kept.pushToken, kept.widgetPushToken], ["", null, null, null, null], "erased");
    assert.equal(kept.mlsCertificate, cert, "what the next commit needs stays");
    assert.equal(await deviceRow(neverCertified), null, "never in a group: goes");
    assert.equal(await deviceRow(afterJoin), null, "signed out before its person's space began: goes");
    // The next day, still no commit: still kept.
    await pruneRecords(raw, new Date(Date.now() + DAY));
    assert(await deviceRow(inGroup));
    // The partner-side commit naming it is accepted, because its row is there.
    const accepted = await acceptCommit(space, { userId: SEEDED_USERS.a }, committer.deviceId, { epoch: 5, commit: randomBytes(64).toString("base64"), groupInfo: randomBytes(64).toString("base64"), removed: [inGroup] });
    assert.equal(accepted.epoch, 6);
    assert((await deviceRow(inGroup)).awayAt, "the server saw it go");
    const after = await pruneRecords(raw);
    assert.equal(await deviceRow(inGroup), null, "and the row goes after that");
    assert(after.devices >= 1);
    // A live device is never touched.
    assert(await deviceRow(committer.deviceId));
  });
} finally {
  restore();
  await gateway.close();
  apns.resetApns();
  rmSync(dir, { recursive: true, force: true });
}
