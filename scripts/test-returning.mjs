// #359: a returning person loses nothing.
// 2a: a phone away longer than 60 days still hears "expired" (the daily prune keeps a live device's
//     current session), only our own answer may erase, and after a restore from a backup
//     (RESTORED_FROM_BACKUP) unknown and reused tokens read as run out and nothing is revoked.
// 2b: the same person signing in again carries on as the same device (the sign-in sends back the
//     session that ran out, `previous`); never for another person or a revoked device. Request 559:
//     a rotated token names the device too, a lost refresh answer heals, and real reuse keeps the device. After someone else's "go back", the first person's session is set aside again.
// Through the real API (its database in memory) for the server's part; the app's decisions are
// lib/keptSession.js, read as it is; the wiring around them is checked in the source. The core's
// part (mochi's message and its push reach bun, bun's answer opens at mochi's) is the end-to-end
// test core/crates/ilov3u-core/tests/e2e.rs signing_in_again_after_the_session_ran_out_carries_on_as_the_same_device.
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { testDb } from "./test-support/db.mjs";

for (const name of ["DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "REPORT_ALERT_URL", "RESTORED_FROM_BACKUP"])
  process.env[name] = "";
process.env.NODE_ENV = "test";
process.env.ILOV3U_ENV = "test";
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

const { raw } = await testDb();
const schema = await import("../server/db/schema.js");
const { env } = await import("../server/env.js");
const { readEnv } = await import("../server/configuration.js");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const { pruneSessions } = await import("../server/auth/tokens.js");
const kept = await import("../src/lib/keptSession.js");
const { default: app } = await import("../server/app.js");
app.onError((error) => {
  throw error;
});
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
/** The code alone, without its comments (they name what the code mustn't do). */
const codeOf = (source) => source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const call = (route, { method = "GET", auth, body } = {}) => {
  resetLimits();
  return app.request(`/api/${route}`, {
    method,
    headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
};
const answer = async (response, status = 200) => {
  const text = await response.text();
  assert.equal(response.status, status, text);
  return text ? JSON.parse(text) : null;
};
/** A sign-in on a phone (the development one): `userId` again, or a new person; `previous` sent back. */
async function signIn(userId = null, { previous } = {}) {
  const device = { platform: "ios", label: "iPhone", ...(previous ? { previous } : {}) };
  const made = await answer(await call("auth/dev/sign-in", { method: "POST", body: { ...(userId ? { userId } : {}), device } }), userId ? 200 : 201);
  return { ...made, auth: `Bearer ${made.accessToken}` };
}
const refresh = (refreshToken) => call("auth/refresh", { method: "POST", body: { refreshToken } });
/** The phone got its answer: one request with the new token. */
const used = async (session) => {
  await answer(await call("account", { auth: `Bearer ${session.accessToken}` }));
  return session;
};
const liveDeviceIds = async (userId) =>
  (await raw.select({ id: schema.devices.id, revokedAt: schema.devices.revokedAt }).from(schema.devices).where(eq(schema.devices.userId, userId))).filter((d) => !d.revokedAt).map((d) => d.id);
/** 60 days away: every session of `userId` past its time (as the test server's /__test/session-runs-out). */
const runsOut = (userId) =>
  raw
    .update(schema.sessions)
    .set({ accessExpiresAt: new Date(Date.now() - 60_000), refreshExpiresAt: new Date(Date.now() - 60_000) })
    .where(eq(schema.sessions.userId, userId));
const unknownToken = () => `r1.${randomBytes(32).toString("base64url")}`;

// ---------- 2a: the daily prune, our own answer, a restore ----------

test("2a: a phone away longer than 60 days still hears expired after the daily prune", async () => {
  const bun = await signIn();
  await runsOut(bun.userId);
  await pruneSessions(raw);
  const refused = await answer(await refresh(bun.refreshToken), 401);
  assert.deepEqual(refused, { error: "signed_out", expired: true }, "expired, so the phone keeps its store (it erased itself before)");
  assert.deepEqual(await liveDeviceIds(bun.userId), [bun.deviceId], "and its device is untouched");
});

test("2a: the prune still clears rotated and revoked sessions past their time", async () => {
  const bun = await signIn();
  const turned = await answer(await refresh(bun.refreshToken));
  // A second phone of bun's, signed out: its session is revoked with it.
  const other = await signIn(bun.userId);
  await answer(await call("auth/signout", { method: "POST", auth: other.auth, body: {} }));
  await runsOut(bun.userId);
  const before = await raw.select({ id: schema.sessions.id }).from(schema.sessions).where(eq(schema.sessions.userId, bun.userId));
  assert.equal(before.length, 3);
  assert.equal(await pruneSessions(raw) >= 2, true);
  const left = await raw.select({ deviceId: schema.sessions.deviceId, rotatedAt: schema.sessions.rotatedAt, revokedAt: schema.sessions.revokedAt }).from(schema.sessions).where(eq(schema.sessions.userId, bun.userId));
  assert.deepEqual(left, [{ deviceId: bun.deviceId, rotatedAt: null, revokedAt: null }], "only the live device's current one stays");
  assert.deepEqual(await answer(await refresh(turned.refreshToken), 401), { error: "signed_out", expired: true });
  // The revoked phone's rows are gone: an unknown token, which still means signed out.
  assert.deepEqual(await answer(await refresh(other.refreshToken), 401), { error: "signed_out" });
});

test("2a: after a restore from a backup, unknown and reused tokens read as run out and nothing is revoked", async () => {
  assert.equal(readEnv({ ILOV3U_ENV: "test" }).restoredFromBackup, false, "off by default");
  assert.equal(readEnv({ ILOV3U_ENV: "test", RESTORED_FROM_BACKUP: "1" }).restoredFromBackup, true);
  assert.equal(readEnv({ ILOV3U_ENV: "test", RESTORED_FROM_BACKUP: "yes" }).restoredFromBackup, false, "only 1 turns it on");
  const bun = await signIn();
  const turned = await answer(await refresh(bun.refreshToken));
  env.restoredFromBackup = true;
  try {
    assert.deepEqual(await answer(await refresh(unknownToken()), 401), { error: "signed_out", expired: true }, "a token newer than the backup");
    assert.deepEqual(await answer(await refresh(bun.refreshToken), 401), { error: "signed_out", expired: true }, "a reused one");
    assert.deepEqual(await liveDeviceIds(bun.userId), [bun.deviceId], "nothing revoked");
    assert.equal((await refresh(turned.refreshToken)).status, 200, "the newest token still works");
  } finally {
    env.restoredFromBackup = false;
  }
  // Off again: unknown is signed out, and a token reused after the newer one was used ends the session.
  assert.deepEqual(await answer(await refresh(unknownToken()), 401), { error: "signed_out" });
  const carol = await signIn();
  await used(await answer(await refresh(carol.refreshToken)));
  assert.deepEqual(await answer(await refresh(carol.refreshToken), 401), { error: "signed_out", expired: true, reuse: true });
  assert.deepEqual(await liveDeviceIds(carol.userId), [carol.deviceId], "the device stays");
});

test("2a: in the app, only our own answer erases; anything else is no connection", () => {
  const { refusalOf } = kept;
  assert.equal(refusalOf(401, { error: "signed_out", expired: true }), "expired");
  assert.equal(refusalOf(401, { error: "signed_out", revoked: true }), "revoked");
  assert.equal(refusalOf(401, { error: "signed_out", reuse: true }), "revoked");
  assert.equal(refusalOf(401, { error: "signed_out" }), "revoked", "unknown to us: deleted, or revoked long ago");
  assert.equal(refusalOf(401, { error: "signed_out", revoked: true, suspended: true }), "suspended");
  assert.equal(refusalOf(403, { error: "account_suspended", suspended: true }), "paused");
  for (const [status, data] of [
    [401, null],
    [403, null],
    [401, { error: "unauthorized" }],
    [403, { message: "Forbidden" }],
    [401, "<html>"],
    [500, { error: "signed_out" }],
    [429, { error: "too_many" }],
    [503, null],
  ])
    assert.equal(refusalOf(status, data), null, `${status} ${JSON.stringify(data)}`);
});

// ---------- 2b: the same person carries on as the same device ----------

test("2b: the same person signing in again after their session ran out is the same device", async () => {
  const bun = await signIn();
  await runsOut(bun.userId);
  await pruneSessions(raw);
  const again = await signIn(bun.userId, { previous: bun.refreshToken });
  assert.equal(again.deviceId, bun.deviceId, "the same device: the store's certificate and inbox still match");
  assert.deepEqual(await liveDeviceIds(bun.userId), [bun.deviceId], "no second device on the account");
  assert.notEqual(again.refreshToken, bun.refreshToken);
  assert.equal((await refresh(again.refreshToken)).status, 200, "a new session");
  assert.equal((await refresh(bun.refreshToken)).status, 401, "the one that ran out can't open another");
  // Sent back twice (the first sign-in's answer was lost): still the same device (request 559).
  const twice = await signIn(bun.userId, { previous: bun.refreshToken });
  assert.equal(twice.deviceId, bun.deviceId);
  assert.deepEqual(await liveDeviceIds(bun.userId), [bun.deviceId]);
});

test("2b: never for another person or a revoked device", async () => {
  // Another person signing in on bun's phone sends bun's session back: it isn't theirs.
  const bun = await signIn();
  await runsOut(bun.userId);
  const mochi = await signIn();
  const onBunsPhone = await signIn(mochi.userId, { previous: bun.refreshToken });
  assert.notEqual(onBunsPhone.deviceId, bun.deviceId);
  assert.deepEqual(await liveDeviceIds(bun.userId), [bun.deviceId], "bun's device is untouched");
  assert.deepEqual(await answer(await refresh(bun.refreshToken), 401), { error: "signed_out", expired: true }, "and bun's session is still theirs");
  const bunBack = await signIn(bun.userId, { previous: bun.refreshToken });
  assert.equal(bunBack.deviceId, bun.deviceId);

  // A revoked device: signed out from another of their phones.
  const carol = await signIn();
  const carolOther = await signIn(carol.userId);
  await answer(await call("devices/signout-others", { method: "POST", auth: carolOther.auth, body: {} }));
  const carolAgain = await signIn(carol.userId, { previous: carol.refreshToken });
  assert.notEqual(carolAgain.deviceId, carol.deviceId);
  assert.ok(!(await liveDeviceIds(carol.userId)).includes(carol.deviceId));

  // Not a token at all.
  const eve = await signIn();
  const eveAgain = await signIn(eve.userId, { previous: "r1.not-a-token" });
  assert.notEqual(eveAgain.deviceId, eve.deviceId);
});

// ---------- request 559: a phone never falls out by mistake ----------

test("559: a lost refresh answer heals, once and again and again; the newest pair is the one that works", async () => {
  const bun = await signIn();
  await used(bun);
  const lost = await answer(await refresh(bun.refreshToken));
  const lostToo = await answer(await refresh(bun.refreshToken));
  const got = await answer(await refresh(bun.refreshToken));
  assert.equal(got.deviceId, bun.deviceId);
  for (const gone of [lost, lostToo]) assert.equal((await call("account", { auth: `Bearer ${gone.accessToken}` })).status, 401);
  await used(got);
  assert.deepEqual(await liveDeviceIds(bun.userId), [bun.deviceId]);
  // It arrived and was used: the old one is a copy from now on, and so is a lost one.
  assert.deepEqual(await answer(await refresh(lost.refreshToken), 401), { error: "signed_out", expired: true, reuse: true });
});

test("559: a copy can't slip in between a refresh and its first use", async () => {
  const bun = await signIn();
  const second = await used(await answer(await refresh(bun.refreshToken)));
  await answer(await refresh(second.refreshToken)); // the phone's newest, not used yet
  assert.deepEqual(await answer(await refresh(bun.refreshToken), 401), { error: "signed_out", expired: true, reuse: true }, "an older one than the last was used");
});

test("559: two refreshes at once both get an answer, and either phone copy carries on", async () => {
  const bun = await signIn();
  const both = await Promise.all([refresh(bun.refreshToken), refresh(bun.refreshToken)]);
  const [one, two] = await Promise.all(both.map((r) => answer(r)));
  assert.notEqual(one.refreshToken, two.refreshToken);
  // Whichever the phone kept: its token renews.
  assert.equal((await refresh(one.refreshToken)).status, 200);
  assert.deepEqual(await liveDeviceIds(bun.userId), [bun.deviceId]);
});

test("559: after real reuse the same person signs in as the same device, with any of its old tokens; nobody else, and not on a revoked one", async () => {
  const bun = await signIn();
  const next = await used(await answer(await refresh(bun.refreshToken)));
  await answer(await refresh(bun.refreshToken), 401);
  assert.equal((await call("account", { auth: `Bearer ${next.accessToken}` })).status, 401);
  const mochi = await signIn();
  assert.notEqual((await signIn(mochi.userId, { previous: bun.refreshToken })).deviceId, bun.deviceId);
  const back = await signIn(bun.userId, { previous: bun.refreshToken });
  assert.equal(back.deviceId, bun.deviceId);
  // An old copy after that opens nothing and ends nothing, even before the new session's first use.
  assert.deepEqual(await answer(await refresh(bun.refreshToken), 401), { error: "signed_out", expired: true });
  await used(back);
  // Signed out from another device: rotated tokens don't bring it back, and the phone still erases.
  const other = await signIn(bun.userId);
  await answer(await call("devices/signout-others", { method: "POST", auth: other.auth, body: {} }));
  assert.deepEqual(await answer(await refresh(bun.refreshToken), 401), { error: "signed_out", revoked: true });
  assert.notEqual((await signIn(bun.userId, { previous: bun.refreshToken })).deviceId, bun.deviceId);
});

test("559: a phone installed again becomes a new device before it restores, only with its own two tokens", async () => {
  const bun = await signIn();
  const renew = (auth, refreshToken) => call("auth/renew-device", { method: "POST", auth, body: { refreshToken } });
  assert.deepEqual(await answer(await renew(bun.auth, bun.refreshToken)), { same: true }, "no keys yet: a new phone's sign-in");
  await raw.update(schema.devices).set({ mlsCertificate: "cert", mlsSignatureKey: "key" }).where(eq(schema.devices.id, bun.deviceId));
  const mochi = await signIn();
  await answer(await renew(bun.auth, mochi.refreshToken), 401);
  await answer(await renew(undefined, bun.refreshToken), 401);
  assert.deepEqual(await liveDeviceIds(bun.userId), [bun.deviceId]);
  const fresh = await answer(await renew(bun.auth, bun.refreshToken));
  assert.equal(fresh.userId, bun.userId);
  assert.notEqual(fresh.deviceId, bun.deviceId);
  await used(fresh);
  assert.deepEqual(await liveDeviceIds(bun.userId), [fresh.deviceId], "in its place, not one more");
  assert.equal((await call("account", { auth: bun.auth })).status, 401);
});

test("2b: on the phone, a session that ran out is set aside and sent back; the same person takes it", () => {
  const bun = { accessToken: "a1.bun", refreshToken: "r1.bun", deviceId: "d-bun", userId: "u-bun", accessExpiresAt: null };
  const ranOut = kept.keptAfterEnd(null, bun, "expired");
  assert.deepEqual(ranOut, { ...bun, ranOut: true });
  assert.equal(kept.previousOf(ranOut), "r1.bun");
  // Nothing is set aside by an erase or a sign-out on purpose.
  assert.equal(kept.keptAfterEnd(null, bun, "revoked"), null);
  assert.equal(kept.keptAfterEnd(null, bun, null), null);
  // bun signs in again: theirs, so it's taken (and not sent again).
  assert.equal(kept.keptAfterSignIn(ranOut, null, { ...bun, refreshToken: "r1.new" }), null);
  // The Keychain item: the session with what's set aside; with no session, an empty access token
  // (AuthPlugin's SessionVault keeps only an object with one).
  const stored = kept.storedShape(null, ranOut);
  assert.equal(stored.accessToken, "");
  assert.deepEqual(kept.readStored(JSON.parse(JSON.stringify(stored))), { tokens: null, kept: ranOut, last: null });
  assert.equal(kept.storedShape(null, null), null, "nothing at all: the item is cleared");
  const both = kept.storedShape(bun, ranOut);
  assert.deepEqual(kept.readStored(both), { tokens: bun, kept: ranOut, last: null });
  assert.deepEqual(kept.readStored({ ...bun }), { tokens: bun, kept: null, last: null }, "a build 7 item reads as before");
});

test("2b: someone else's sign-in keeps the first person's session aside; go back puts it back", () => {
  const bun = { accessToken: "a1.bun", refreshToken: "r1.bun", deviceId: "d-bun", userId: "u-bun", accessExpiresAt: null };
  const mochi = { accessToken: "a1.mochi", refreshToken: "r1.mochi", deviceId: "d-mochi", userId: "u-mochi", accessExpiresAt: null };
  // Ran out: mochi signs in over it, it stays aside (the question decides), and go back keeps it
  // aside for bun's next sign-in.
  const ranOut = kept.keptAfterEnd(null, bun, "expired");
  const during = kept.keptAfterSignIn(ranOut, null, mochi);
  assert.deepEqual(during, ranOut);
  assert.deepEqual(kept.afterGoBack(during), { tokens: null, kept: ranOut });
  // Paused (#352): mochi signs in over bun's paused session; go back makes it the phone's again.
  const paused = { ...bun, paused: true };
  const aside = kept.keptAfterSignIn(null, paused, mochi);
  assert.deepEqual(aside, paused);
  assert.equal(kept.keptAfterSignIn(aside, mochi, { ...mochi, accessToken: "a1.mochi2" }), aside, "mochi's refresh keeps it aside");
  assert.deepEqual(kept.afterGoBack(aside), { tokens: paused, kept: null });
  // A refresh of the same person sets nothing aside.
  assert.equal(kept.keptAfterSignIn(null, bun, { ...bun, accessToken: "a1.bun2" }), null);
  // An erase of mochi doesn't take bun's.
  assert.deepEqual(kept.keptAfterEnd(ranOut, mochi, "revoked"), ranOut);
  assert.equal(kept.keptAfterEnd(ranOut, bun, "revoked"), null);
  assert.deepEqual(kept.afterGoBack(null), { tokens: null, kept: null });
});

test("the wiring: the app keeps, sends back and puts back the session; only our answer ends one", () => {
  const api = codeOf(read("src/lib/api.js"));
  assert.match(api, /const refusal = response\.ok \? null : refusalOf\(response\.status, data\);/);
  assert.match(api, /else if \(refusal === "paused"\) pauseSession\(data\);\s*else if \(refusal\) \{/);
  assert.doesNotMatch(api, /response\.status === 401 \|\| response\.status === 403\) \{/, "no erase on a status alone");
  assert.match(api, /kept = tokens \? keptAfterSignIn\(kept, before, tokens\) : keptAfterEnd\(kept, before, reason\);/);
  assert.match(api, /const value = storedShape\(session, aside, last\);/);
  assert.match(api, /const stored = readStored\(session\);/);
  assert.match(api, /export function putBackKeptSession\(\)/);
  assert.match(api, /export const previousSession = \(\) => previousOf\(kept\);/);
  const auth = codeOf(read("src/lib/auth.js"));
  assert.match(auth, /const previous = previousSession\(\);[\s\S]*\.\.\.\(previous \? \{ previous \} : \{\}\)/);
  const session = codeOf(read("src/lib/session.js"));
  assert.match(session, /await clearPersistedCache\(\);\s*await putBackKeptSession\(\);\s*\}/, "go back puts the set-aside session back");
  assert.match(session, /export const sessionReallyEnded = \(error\) => isSessionEnded\(error\) && \(!sessionTokens\(\) \|\| Boolean\(sessionPaused\(\)\)\);/);
  assert.match(codeOf(read("src/main.jsx")), /if \(sessionReallyEnded\(error\) && queryClient\.getQueryData\(sessionKey\)\?\.me\) forgetSession\(queryClient\);/);
  assert.match(codeOf(read("src/lib/account.js")), /await core\(\)\.wipe\(\{\}\)\.catch\(\(\) => \{\}\);\s*await forgetKeptSession\(\);/, "erase it and carry on lets it go");
  // keptSession.js imports nothing (the tests read it as it is).
  assert.doesNotMatch(read("src/lib/keptSession.js"), /^import /m);
  // The restore step is the checklist's.
  assert.match(read("docs/LAUNCH-CHECKLIST.md"), /## Restoring the database from a backup[\s\S]*1\. \*\*Set `RESTORED_FROM_BACKUP=1`\*\*/);
});
