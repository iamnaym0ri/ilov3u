// #354: a phone that keeps someone else's ilov3u (their session ran out, or their account is
// paused) asks before any of it goes, once the new sign-in has gone through and turned out to be
// another account. The three cases:
// - the same person signing in again: never asked, nothing lost;
// - someone else who goes back: their new session ends and its device row goes (POST /auth/signout
//   { undo: true }), so their account gains no phone; the store stays; the sign-in shows again;
// - someone else who carries on: only then the store is erased, and their sign-in goes on.
// Through the real API (its database in memory) for the server's part; the app's decision is
// lib/keptStore.js, read as it is; the wiring around it is checked in the source (the run on the
// simulator, ILOV3U_FLOW_KEPT=1, shows it working: scripts/ios-flow.mjs).
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { testDb } from "./test-support/db.mjs";

for (const name of ["DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "REPORT_ALERT_URL"])
  process.env[name] = "";
process.env.NODE_ENV = "test";
process.env.ILOV3U_ENV = "test";
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

const { raw } = await testDb();
const schema = await import("../server/db/schema.js");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const { keptForSomeoneElse, SOMEONE_ELSE } = await import("../src/lib/keptStore.js");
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
/** A sign-in on a phone (the development one: `userId` again, or a new person). */
async function signIn(userId = null, label = "iPhone") {
  const made = await answer(await call("auth/dev/sign-in", { method: "POST", body: { ...(userId ? { userId } : {}), device: { platform: "ios", label } } }), userId ? 200 : 201);
  return { ...made, auth: `Bearer ${made.accessToken}` };
}
const deviceRows = (userId) => raw.select({ id: schema.devices.id, revokedAt: schema.devices.revokedAt }).from(schema.devices).where(eq(schema.devices.userId, userId));
const sessionRows = (deviceId) => raw.select({ id: schema.sessions.id }).from(schema.sessions).where(eq(schema.sessions.deviceId, deviceId));
const refresh = (refreshToken) => call("auth/refresh", { method: "POST", body: { refreshToken } });
/** A store's owner as the core's status says it (lib/keptStore.js reads only `accountId`). */
const storeOf = (accountId) => ({ accountId, deviceId: accountId ? "a-device" : null, joined: false });

test("the same person signing in again is never asked, and nothing of theirs goes", async () => {
  const bun = await signIn();
  // Their session runs out; the phone keeps their store; they sign in again.
  const again = await signIn(bun.userId);
  assert.equal(keptForSomeoneElse(storeOf(bun.userId), again.userId), false);
  // The server keeps both of their phones' rows as they were: nothing is undone or erased.
  assert.equal((await deviceRows(bun.userId)).filter((d) => !d.revokedAt).length, 2);
});

test("asked only when the store is another account's: not without a store, a core or a person", () => {
  assert.equal(keptForSomeoneElse(storeOf("someone-else"), "me"), true);
  assert.equal(keptForSomeoneElse(storeOf("me"), "me"), false);
  // A person who signed out themselves left no store (its identity went with it): nothing to ask.
  assert.equal(keptForSomeoneElse(storeOf(null), "me"), false);
  assert.equal(keptForSomeoneElse(null, "me"), false, "no core (the website), or its status failed");
  assert.equal(keptForSomeoneElse(storeOf("someone-else"), null), false, "nobody signed in");
});

test("someone else who goes back: their new session ends, no device row is left on their account", async () => {
  const bun = await signIn();
  // mochi has their own phone already, then signs in on bun's phone by mistake.
  const mochiOwn = await signIn(null, "mochi's iPhone");
  const onBunsPhone = await signIn(mochiOwn.userId);
  assert.equal(keptForSomeoneElse(storeOf(bun.userId), onBunsPhone.userId), true);
  assert.equal((await deviceRows(mochiOwn.userId)).length, 2);

  assert.deepEqual(await answer(await call("auth/signout", { method: "POST", auth: onBunsPhone.auth, body: { undo: true } })), { ok: true, forgotten: true });
  const left = await deviceRows(mochiOwn.userId);
  assert.deepEqual(
    left.map((d) => d.id),
    [mochiOwn.deviceId],
    "the row of the sign-in they backed out of is gone, not just revoked",
  );
  assert.equal(left[0].revokedAt, null, "their own phone is untouched");
  assert.equal((await sessionRows(onBunsPhone.deviceId)).length, 0, "its sessions went with it");
  // That session can't come back: its tokens are refused, and the account's devices list is as before.
  assert.equal((await refresh(onBunsPhone.refreshToken)).status, 401);
  assert.equal((await call("session", { auth: onBunsPhone.auth })).status, 401);
  const { devices } = await answer(await call("devices", { auth: mochiOwn.auth }));
  assert.deepEqual(
    devices.map((d) => d.id),
    [mochiOwn.deviceId],
  );
  // bun's session is nobody else's business: still there for bun.
  assert.equal((await refresh(bun.refreshToken)).status, 200);
});

test("someone else who carries on: their sign-in goes on as it is", async () => {
  const bun = await signIn();
  const mochi = await signIn();
  assert.equal(keptForSomeoneElse(storeOf(bun.userId), mochi.userId), true);
  // "erase it and carry on" erases on the phone only; the server has nothing to undo.
  const session = await answer(await call("session", { auth: mochi.auth }));
  assert.equal(session.me.id, mochi.userId);
  const { devices } = await answer(await call("devices", { auth: mochi.auth }));
  assert.deepEqual(
    devices.map((d) => d.id),
    [mochi.deviceId],
  );
});

test("undo is only for a device nothing was made with; a plain sign out is as before", async () => {
  const used = await signIn();
  await raw.update(schema.devices).set({ mlsCertificate: "a-certificate" }).where(eq(schema.devices.id, used.deviceId));
  assert.deepEqual(await answer(await call("auth/signout", { method: "POST", auth: used.auth, body: { undo: true } })), { ok: true });
  const [row] = await deviceRows(used.userId);
  assert.ok(row.revokedAt, "a device in use is signed out, its row kept");

  const plain = await signIn();
  assert.deepEqual(await answer(await call("auth/signout", { method: "POST", auth: plain.auth, body: {} })), { ok: true });
  assert.ok((await deviceRows(plain.userId))[0].revokedAt);
  const bare = await signIn();
  assert.deepEqual(await answer(await call("auth/signout", { method: "POST", auth: bare.auth })), { ok: true }, "no body at all");
  assert.ok((await deviceRows(bare.userId))[0].revokedAt);
  assert.equal((await call("auth/signout", { method: "POST", body: { undo: true } })).status, 401, "signed in only");
});

test("#445 A1: the app's sign-out keeps the device: the next sign-in on the phone carries on as it", async () => {
  const first = await signIn();
  await raw.update(schema.devices).set({ mlsCertificate: "a-certificate", pushToken: "a-push-token" }).where(eq(schema.devices.id, first.deviceId));
  assert.deepEqual(await answer(await call("auth/signout", { method: "POST", auth: first.auth, body: { keep: true } })), { ok: true, kept: true });
  const [row] = await raw.select({ revokedAt: schema.devices.revokedAt, push: schema.devices.pushToken }).from(schema.devices).where(eq(schema.devices.id, first.deviceId));
  assert.equal(row.revokedAt, null, "the device stays live");
  assert.equal(row.push, null, "nothing is pushed to a signed-out phone");
  assert.equal((await call("space", { auth: first.auth })).status, 401, "the session itself ended");
  const ranOut = await answer(await refresh(first.refreshToken), 401);
  assert.equal(ranOut.expired, true, "its refresh says it ran out, so the phone keeps what it holds");
  assert.notEqual(ranOut.revoked, true);
  const again = await answer(await call("auth/dev/sign-in", { method: "POST", body: { userId: first.userId, device: { platform: "ios", label: "iPhone", previous: first.refreshToken } } }));
  assert.equal(again.deviceId, first.deviceId, "the same device, still in the space's group");
  assert.equal((await deviceRows(first.userId)).length, 1, "no new device");
  assert.equal((await call("space", { auth: `Bearer ${again.accessToken}` })).status, 200);
});

test("the app asks first: before the age step and the core, and the start never erases by itself", () => {
  const gate = read("src/world/onboarding/AccountGate.jsx");
  assert.match(gate, /const kept = useKeptForSomeoneElse\(me\?\.id, \{ enabled: native \}\);\s*const keptAnswered = !native \|\| kept\.data === false;/);
  assert.match(gate, /if \(!ageOk \|\| !me\?\.id \|\| !keptAnswered\) return undefined;/, "the core starts only once it's answered");
  const asked = gate.indexOf('if (kept.data === true || core?.state === "someone_else")');
  assert.ok(asked > 0 && asked < gate.indexOf("if (!ageOk) return step(<AgeStep"), "asked before the age step");
  assert.match(gate, /<SomeoneElsesPhone\s+onErased=\{\(\) => \{\s*queryClient\.setQueryData\(keptKeyFor\(me\.id\), false\);\s*forgetCoreStart\(\);\s*setCore\(null\);\s*setAttempt\(\(n\) => n \+ 1\);/);

  const account = read("src/lib/account.js");
  const start = account.slice(account.indexOf("export function startCore("), account.indexOf("/** The core's refusal to open a store kept for another account"));
  assert.match(start, /if \(isOtherPersonsStore\(error\)\) return \{ state: "someone_else", status: null, created: false \};/);
  assert.doesNotMatch(codeOf(start), /wipe|eraseSomeoneElsesStore/, "the start erases nothing");
  assert.match(account, /export const useKeptForSomeoneElse = \(userId, \{ enabled = true \} = \{\}\) =>\s*useQuery\(\{ queryKey: keptKeyFor\(userId\), enabled: enabled && Boolean\(userId\), meta: \{ persist: false, kinds: \[\] \}, staleTime: Infinity, queryFn: \(\) => storeKeptForSomeoneElse\(userId\) \}\);/);
  // Nothing reads (and so syncs) the core for the new person before the answer: the two reads that
  // run outside the gate (the app's settings and the check-in: DailyStyle and PlayfulWorld wrap the
  // whole app) wait for it too. The run on the simulator found them syncing with the new person's
  // token on the kept store, and the core noting the refusal there.
  assert.match(account, /export function useCoreIsTheirs\(\) \{[\s\S]*?const user = useQuery\(\{ queryKey: \["session"\], enabled: false, select: \(data\) => data\?\.me\?\.id \?\? null \}\)\.data \?\? null;\s*const kept = useKeptForSomeoneElse\(user\);\s*return !user \|\| kept\.data === false;/);
  assert.match(read("src/lib/session.js"), /export const sessionKey = \["session"\];/, "the key it watches");
  const days = read("src/lib/days.js");
  for (const hook of ["useCheckin", "usePrefs"]) {
    const body = days.slice(days.indexOf(`export function ${hook}(`), days.indexOf("staleTime", days.indexOf(`export function ${hook}(`)));
    assert.match(body, /const theirs = useCoreIsTheirs\(\);[\s\S]*enabled: enabled && coreAvailable\(\) && theirs,/, hook);
  }
  assert.match(account, /export async function storeKeptForSomeoneElse\(userId\) \{\s*if \(!coreAvailable\(\)\) return false;\s*return keptForSomeoneElse\(await core\(\)\.status\(\)\.catch\(\(\) => null\), userId\);/);
  // Only the sheet's "erase it and carry on" erases it.
  const callers = ["src/world/onboarding/SomeoneElsesPhone.jsx", "src/world/onboarding/AccountGate.jsx", "src/lib/session.js", "src/main.jsx"].filter((file) => /eraseSomeoneElsesStore\(/.test(read(file)));
  assert.deepEqual(callers, ["src/world/onboarding/SomeoneElsesPhone.jsx"]);
});

test("go back keeps the store; a refused session never erases a store that isn't its own", () => {
  const session = read("src/lib/session.js");
  const back = session.slice(session.indexOf("export async function goBackFromSignIn("), session.indexOf("/** A request the server turned away"));
  assert.match(back, /await queryClient\.cancelQueries\(\);/);
  assert.match(back, /await api\("\/auth\/signout", \{ method: "POST", body: \{ undo: true \} \}\);/);
  assert.match(back, /queryClient\.setQueryData\(sessionKey, sessionOnly\(\)\);/);
  // #359 2b: the new session goes, and the one set aside comes back (lib/api.js putBackKeptSession;
  // scripts/test-returning.mjs tests what that is).
  assert.match(back, /await putBackKeptSession\(\);/);
  assert.doesNotMatch(codeOf(back), /wipe/, "nothing this phone keeps is touched");
  // A refusal while the question is up (the new person's session revoked elsewhere, say) leaves
  // the other person's store alone.
  assert.match(session, /if \(reason === "revoked" \|\| reason === "suspended"\) await wipeThisPhone\(user, \{ coreStore: !\(await storeKeptForSomeoneElse\(user\)\) \}\);/);
  assert.match(read("src/lib/account.js"), /if \(coreAvailable\(\) && coreStore\) await core\(\)\.wipe\(/);
});

test("the sheet: the owner's words, go back first, the erase quiet and in the danger colour, nobody named", () => {
  assert.equal(SOMEONE_ELSE.title, "this phone still keeps someone else’s ilov3u");
  assert.equal(SOMEONE_ELSE.line, "if you carry on, it’s erased from this phone. without their recovery code or another phone, they may not get it back.");
  assert.equal(SOMEONE_ELSE.back, "go back");
  assert.equal(SOMEONE_ELSE.erase, "erase it and carry on");
  const sheet = read("src/world/onboarding/SomeoneElsesPhone.jsx");
  assert.match(sheet, /<EditSheet open title=\{SOMEONE_ELSE\.title\} variant="us" saving=\{working\} fixed>/, "only its own buttons answer it");
  assert.match(sheet, /<button type="button" className="notice__ok" onClick=\{goBack\} disabled=\{working\}>\s*\{SOMEONE_ELSE\.back\}/);
  assert.match(sheet, /<button type="button" className="notice__later notice__later--danger" onClick=\{erase\} disabled=\{working\}>\s*\{SOMEONE_ELSE\.erase\}/);
  assert.ok(sheet.indexOf("SOMEONE_ELSE.back") < sheet.indexOf("SOMEONE_ELSE.erase"), "go back comes first");
  assert.match(sheet, /export default function SomeoneElsesPhone\(\{ onErased \}\)/, "it's given nothing about whose it was");
  assert.doesNotMatch(codeOf(sheet), /partnerCard|readCard|useNames|deviceUser|accountId|picture|<img/, "no name, no picture");
  assert.match(read("src/world/legal/legal.css"), /\.notice__later--danger \{ color: var\(--danger\); \}/);
  // The sheet that can't be swiped away: no Cancel or Done, no swipe, no tap outside.
  const edit = read("src/shared/edit/EditPencil.jsx");
  assert.match(edit, /if \(busy \|\| fixed\) return false;/);
  assert.match(edit, /enabled: mounted && !leaving && !fixed/);
  // request 445 B1: the shrine editor (titleStart) has no Cancel either; a swipe asks first.
  assert.match(edit, /\{fixed \|\| titleStart \? null : doneOnly \? \(/);
  assert.match(edit, /\{fixed \? null : onSave \? \(/);
  // Its title is the question itself: it wraps, never trails off (the first picture cut it short).
  assert.match(read("src/shared/edit/EditPencil.css"), /\.edit-sheet__head--fixed \.edit-sheet__titles h2 \{ white-space: normal; text-wrap: balance; line-height: 1\.25; \}/);
});
