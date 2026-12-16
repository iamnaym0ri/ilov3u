// #352 (the owner's answer to lists/111 fix 4): a suspension can be lifted, so it mustn't cost anyone
// their history. Through the real API with Sign in with Apple tokens (a local Apple):
// - suspend revokes nothing: devices, sessions and extension keys stay; every request, refresh and
//   extension call is refused meanwhile; the refresh answers `suspended` with our words and leaves
//   its token as it was; no push of any kind reaches the person; their live connections end at once;
// - after unsuspend the same refresh token goes on, as the same device, and the partner's message
//   sent meanwhile is waiting for it;
// - the order holds: a revoked device still answers `revoked`, a closed account too;
// - suspend --erase is the old way (every device revoked, each phone erases what it kept), also on
//   an account already suspended, and is refused for a minor's-safety report;
// - act.mjs says what --erase costs in one line and asks "yes";
// - the phone keeps its token and store while paused, hides the couple's things outside the app,
//   and a store kept for someone else goes before another person starts (static checks: the run on
//   the two simulators shows them working); #354 asks first (scripts/test-kept-store.mjs).
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createHash, generateKeyPairSync, randomBytes, sign } from "node:crypto";
import { readFileSync } from "node:fs";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { testDb } from "./test-support/db.mjs";
import { fakeApns } from "./test-support/fake-apns.mjs";

for (const name of ["DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "REPORT_ALERT_URL", "APPLE_TEAM_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY", "APPLE_CLIENT_IDS"])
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
const { env } = await import("../server/env.js");
// A stand-in for Apple's push gateway, so every kind of push really goes (or doesn't).
const gateway = await fakeApns();
after(() => gateway.close());
const PEM = generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ type: "pkcs8", format: "pem" });
Object.assign(env, { apnsKey: PEM, apnsKeyId: "KEYID12345", apnsTeamId: "TEAMID1234", apnsBundleId: "love.ilov3u.app" });
const apns = await import("../server/push/apns.js");
apns.apnsTransport.origins = { production: gateway.origin, development: gateway.origin };
const { pushNotice } = await import("../server/push/content.js");
const { pushWidgets } = await import("../server/push/widgets.js");
const { personIsActive } = await import("../server/db/members.js");
const { forSpace } = await import("../server/db/space.js");
const { readInbox, relayMessage } = await import("../server/lib/delivery.js");
// A stand-in for Ably: what was revoked, by client id (the device id).
const revoked = [];
const { setRealtimeClient } = await import("../server/lib/realtime.js");
setRealtimeClient({
  auth: {
    createTokenRequest: async ({ clientId }) => ({ clientId, test: true }),
    revokeTokens: async (targets) => {
      revoked.push(...targets.map((t) => `${t.type}:${t.value}`));
      return { successCount: targets.length, failureCount: 0, results: targets.map((t) => ({ target: `${t.type}:${t.value}`, appliesAt: Date.now(), issuedBefore: Date.now() })) };
    },
  },
  channels: { get: () => ({ publish: async () => {} }) },
});
const { APPLE_ISSUER, setAppleIo } = await import("../server/auth/apple.js");
const { newExtensionKey, verifyExtensionKey } = await import("../server/auth/tokens.js");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const { BRAND } = await import("../shared/brand.js");
const { SUSPENDED_WORDS } = await import("../server/lib/moderation.js");
const { actRequest, beforeSending, ERASE_WARNING, SUSPEND_WARNING } = await import("./moderation/act.mjs");
const { default: app } = await import("../server/app.js");
app.onError((error) => {
  throw error;
});
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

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
const ops = `Bearer ${OPS_KEY}`;
const act = (route, body = {}) => call(`admin/${route}`, { method: "POST", auth: ops, body });
const refresh = (refreshToken) => call("auth/refresh", { method: "POST", body: { refreshToken } });

// A local Apple: its keys and identity tokens for the app.
const b64url = (value) => Buffer.from(value).toString("base64url");
const APPLE = generateKeyPairSync("rsa", { modulusLength: 2048 });
const KID = "local-apple-key";
setAppleIo({
  fetch: async (url) => {
    if (url === "https://appleid.apple.com/auth/keys") return Response.json({ keys: [{ ...APPLE.publicKey.export({ format: "jwk" }), kid: KID, alg: "RS256", use: "sig" }] });
    return new Response(null, { status: 404 });
  },
});
const seconds = () => Math.floor(Date.now() / 1000);
const jwt = (claims) => {
  const signed = `${b64url(JSON.stringify({ alg: "RS256", kid: KID }))}.${b64url(JSON.stringify(claims))}`;
  return `${signed}.${sign("RSA-SHA256", Buffer.from(signed), APPLE.privateKey).toString("base64url")}`;
};
async function apple(sub) {
  const { nonce } = await answer(await call("auth/apple/nonce", { method: "POST", body: {} }));
  const identityToken = jwt({ iss: APPLE_ISSUER, aud: BRAND.bundleId, sub, nonce: createHash("sha256").update(nonce).digest("hex"), iat: seconds(), exp: seconds() + 600 });
  return call("auth/apple", { method: "POST", body: { identityToken, device: { platform: "ios", label: "iPhone" } } });
}
async function applePerson() {
  const sub = `001234.${randomBytes(12).toString("hex")}.0101`;
  const made = await answer(await apple(sub), 201);
  const auth = `Bearer ${made.accessToken}`;
  await answer(await call("account/age", { method: "POST", auth, body: { declared: "adult" } }));
  return { sub, ...made, auth };
}
async function couple() {
  const a = await applePerson();
  const b = await applePerson();
  const id = randomBytes(16).toString("hex");
  const blob = (text) => Buffer.from(text).toString("base64");
  await answer(await call("invites", { method: "POST", auth: a.auth, body: { id, card: blob("card"), offer: blob("offer") } }), 201);
  const { spaceId } = await answer(await call(`invites/${id}/accept`, { method: "POST", auth: b.auth, body: { reply: blob("reply") } }));
  // The accept tells the inviter in the background (lists/125, push/paired.js): done before a test counts pushes.
  await (await import("../server/push/content.js")).settlePushes();
  return { a, b, spaceId };
}
const fileReport = (who, about, reason = "harassment") =>
  call("reports", { method: "POST", auth: who.auth, body: { reportedId: about.userId, reason, itemIds: [], files: [], sealed: Buffer.concat([Buffer.from([1]), randomBytes(200)]).toString("base64") } });
const userRow = async (id) => (await raw.select().from(schema.users).where(eq(schema.users.id, id)))[0] ?? null;
const sessionsOf = (deviceId) => raw.select().from(schema.sessions).where(eq(schema.sessions.deviceId, deviceId));
const deviceRow = async (id) => (await raw.select().from(schema.devices).where(eq(schema.devices.id, id)))[0];
const liveKeys = (deviceId) => raw.select().from(schema.extensionKeys).where(and(eq(schema.extensionKeys.deviceId, deviceId), isNull(schema.extensionKeys.revokedAt)));
const actions = async (userId) => (await raw.select().from(schema.moderationActions).where(eq(schema.moderationActions.userId, userId))).map((r) => r.action);
/** Push and widget tokens on a device, as the phone would have registered them. */
const withPushTokens = (deviceId) =>
  raw
    .update(schema.devices)
    .set({ pushToken: randomBytes(32).toString("hex"), pushEnv: "production", widgetPushToken: randomBytes(32).toString("hex"), widgetPushEnv: "production" })
    .where(eq(schema.devices.id, deviceId));

test("#352: a suspension revokes nothing; everything is refused meanwhile, and the refresh waits with our words", async () => {
  const { a, b } = await couple();
  const key = await newExtensionKey(raw, b.userId, b.deviceId);
  assert.ok(key);
  const report = await answer(await fileReport(a, b), 201);
  const before = await sessionsOf(b.deviceId);
  revoked.length = 0;
  const suspended = await answer(await act(`accounts/${b.userId}/suspend`, { reportId: report.id }));
  assert.equal(suspended.erased, false);
  assert.equal(suspended.devices, 0, "no device revoked");
  assert.equal(suspended.kept, 1, "its phone kept as it is");
  // Nothing revoked: the device, its session and its extension key stay.
  assert.equal((await deviceRow(b.deviceId)).revokedAt, null);
  assert.deepEqual((await sessionsOf(b.deviceId)).map((s) => [s.id, s.revokedAt, s.rotatedAt]), before.map((s) => [s.id, null, null]));
  assert.equal((await liveKeys(b.deviceId)).length, 1);
  // But nothing works: the access token, the extension key. GET /session too says 401 (not "nobody"),
  // so the phone refreshes and learns it's paused; with no token at all it's still nobody.
  await answer(await call("account", { auth: b.auth }), 401);
  assert.equal((await answer(await call("session", { auth: b.auth }), 401)).error, "signed_out");
  assert.equal((await answer(await call("session"))).me, null);
  assert.equal(await verifyExtensionKey(raw, key), null);
  // The refresh: its own reason and our words, and the token is left exactly as it was.
  for (let i = 0; i < 2; i += 1) {
    const waiting = await answer(await refresh(b.refreshToken), 403);
    assert.deepEqual([waiting.error, waiting.suspended, waiting.revoked, waiting.message, waiting.notices], ["account_suspended", true, undefined, SUSPENDED_WORDS, []]);
  }
  assert.deepEqual((await sessionsOf(b.deviceId)).map((s) => [s.revokedAt, s.rotatedAt]), [[null, null]], "neither rotated nor used up");
  // Its live connection ends at once (Ably revokes the device's tokens), not in 15 minutes.
  assert.deepEqual(revoked, [`clientId:${b.deviceId}`]);
  assert.deepEqual(suspended.live, { ended: 1, failed: 0 });
  assert.deepEqual(await actions(b.userId), ["suspend"]);
  // The partner carries on.
  await answer(await call("account", { auth: a.auth }));
});

test("lists/113 fix 6: a notice goes in groups of 1,000, and one group that fails doesn't stop the rest", async () => {
  const { NOTICE_PUSH_BATCH } = await import("../server/push/content.js");
  assert.equal(NOTICE_PUSH_BATCH, 1000);
  const { a, b } = await couple();
  await withPushTokens(a.deviceId);
  await withPushTokens(b.deviceId);
  // The first group's query fails (as a dropped connection would); the second still goes.
  let failedOnce = false;
  const flaky = new Proxy(raw, {
    get(target, key) {
      if (key === "select" && !failedOnce) {
        failedOnce = true;
        return () => {
          throw new Error("connection reset");
        };
      }
      const value = Reflect.get(target, key);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  gateway.requests.length = 0;
  const said = [];
  const error = console.error;
  console.error = (...line) => said.push(line.join(" "));
  try {
    const total = await pushNotice(flaky, [a.userId, b.userId], { batch: 1 });
    assert.equal(total.groupsFailed, 1);
    assert.equal(total.targets, 1, "the second group went");
    assert.equal(total.sent, 1);
  } finally {
    console.error = error;
  }
  assert.equal(gateway.requests.length, 1);
  assert.ok(said.some((line) => /\[notice-push\] a group failed; the rest go on/.test(line)), said.join("\n"));
});

test("#352: no push of any kind reaches a suspended person: app, widget, notice; it all comes back after", async () => {
  const { a, b } = await couple();
  await withPushTokens(b.deviceId);
  await withPushTokens(a.deviceId);
  await answer(await act(`accounts/${b.userId}/suspend`, {}));
  gateway.requests.length = 0;
  assert.equal((await apns.sendNative(raw, { title: "t", body: "b", kind: "chat" }, { userIds: [b.userId] })).targets, 0);
  assert.equal((await pushWidgets(raw, [b.userId])).targets, 0);
  assert.equal((await pushNotice(raw, [b.userId])).targets, 0);
  assert.equal(gateway.requests.length, 0, "nothing reached Apple for them");
  // The partner still hears.
  assert.equal((await apns.sendNative(raw, { title: "t", body: "b", kind: "chat" }, { userIds: [a.userId, b.userId] })).targets, 1);
  // Every push's targets carry the same condition (content pushes to the partner and the author,
  // notices, widgets, the web's subscriptions and its check for the app).
  const devices = (cond) => raw.select({ id: schema.devices.id }).from(schema.devices).where(and(eq(schema.devices.userId, b.userId), cond));
  assert.equal((await devices(personIsActive(schema.devices.userId))).length, 0);
  const content = read("server/push/content.js");
  assert.equal(content.match(/personIsActive\(devices\.userId\)/g)?.length, 3);
  assert.match(read("server/push/apns.js"), /inArray\(schema\.devices\.userId, userIds\), personIsActive\(schema\.devices\.userId\)\]/);
  assert.match(read("server/push/widgets.js"), /isNotNull\(schema\.devices\.widgetPushToken\), personIsActive\(schema\.devices\.userId\)\)/);
  const web = read("server/push/webpush.js");
  assert.match(web, /inArray\(schema\.pushSubscriptions\.userId, userIds\), personIsActive\(schema\.pushSubscriptions\.userId\)/);
  assert.match(web, /isNull\(schema\.devices\.revokedAt\), personIsActive\(schema\.devices\.userId\)\)/);
  // Lifted: they hear again, on the same device.
  await answer(await act(`accounts/${b.userId}/unsuspend`, {}));
  gateway.requests.length = 0;
  assert.equal((await apns.sendNative(raw, { title: "t", body: "b", kind: "chat" }, { userIds: [b.userId] })).targets, 1);
  assert.equal((await pushWidgets(raw, [b.userId])).targets, 1);
});

test("#352: after unsuspend the same phone goes on as the same device; what the partner sent meanwhile waits for it", async () => {
  const { a, b, spaceId } = await couple();
  await answer(await act(`accounts/${b.userId}/suspend`, {}));
  await answer(await refresh(b.refreshToken), 403);
  // The partner writes meanwhile: the group's message goes to every live device of the space, the
  // suspended one's too (it was never revoked), and waits in its inbox.
  await raw.update(schema.devices).set({ mlsCertificate: "certificate" }).where(inArray(schema.devices.id, [a.deviceId, b.deviceId]));
  const scoped = forSpace(raw, spaceId);
  await relayMessage(scoped, a.deviceId, "sealed for the group while b was paused");
  await answer(await act(`accounts/${b.userId}/unsuspend`, {}));
  const back = await answer(await refresh(b.refreshToken));
  assert.equal(back.deviceId, b.deviceId, "the same device");
  const { devices } = await answer(await call("devices", { auth: `Bearer ${back.accessToken}` }));
  assert.deepEqual(devices.map((d) => d.id), [b.deviceId], "no second device made");
  const { messages } = await readInbox(scoped, b.deviceId);
  assert.deepEqual(messages.map((m) => [m.kind, m.body]), [["message", "sealed for the group while b was paused"]], "what the partner sent meanwhile arrives");
  assert.deepEqual(await actions(b.userId), ["suspend", "unsuspend"]);
});

test("#352: the order holds: a revoked device still answers revoked, a closed account too", async () => {
  const p = await applePerson();
  await answer(await call("auth/signout", { method: "POST", auth: p.auth, body: {} }));
  await answer(await act(`accounts/${p.userId}/suspend`, {}));
  const signedOut = await answer(await refresh(p.refreshToken), 401);
  assert.deepEqual([signedOut.error, signedOut.revoked], ["signed_out", true], "a signed-out device of a suspended account: revoked");
  const q = await applePerson();
  await answer(await act(`accounts/${q.userId}/suspend`, {}));
  await answer(await act(`accounts/${q.userId}/close`, {}));
  const closed = await answer(await refresh(q.refreshToken), 401);
  assert.equal(closed.error, "signed_out");
  assert.equal(closed.suspended, undefined, "never the waiting answer");
  assert.equal(closed.expired, undefined, "so the phone reads it as revoked and erases (lib/api.js)");
});

test("#352: suspend --erase revokes every device and each phone erases; also when already suspended", async () => {
  const { a, b } = await couple();
  revoked.length = 0;
  const erased = await answer(await act(`accounts/${b.userId}/suspend`, { erase: true }));
  assert.deepEqual([erased.erased, erased.devices, erased.kept], [true, 1, 0]);
  assert.ok((await deviceRow(b.deviceId)).revokedAt);
  const answerNow = await answer(await refresh(b.refreshToken), 401);
  assert.deepEqual([answerNow.error, answerNow.revoked, answerNow.suspended], ["signed_out", true, true], "the phone erases, in the pause's own words");
  assert.deepEqual(revoked, [`clientId:${b.deviceId}`]);
  assert.deepEqual(await actions(b.userId), ["suspend_erase"]);
  // Already suspended, then erased: its words stay; a second plain suspend is still refused.
  const c = await applePerson();
  await answer(await act(`accounts/${c.userId}/suspend`, { text: "paused while we look into a report about you." }));
  assert.equal((await answer(await act(`accounts/${c.userId}/suspend`, {}), 409)).error, "already_suspended");
  const again = await answer(await act(`accounts/${c.userId}/suspend`, { erase: true }));
  assert.deepEqual([again.erased, again.devices, again.notice], [true, 1, null]);
  assert.equal((await answer(await apple(c.sub), 403)).message, "paused while we look into a report about you.");
  assert.deepEqual(await actions(c.userId), ["suspend", "erase"]);
  assert.equal((await userRow(a.userId)).status, "active");
});

test("#352: --erase is refused for a minor's-safety report, given or still open about the person", async () => {
  const { a, b } = await couple();
  const report = await answer(await fileReport(a, b, "minor_safety"), 201);
  assert.equal((await answer(await act(`accounts/${b.userId}/suspend`, { reportId: report.id, erase: true }), 409)).error, "no_erase_minor_safety");
  assert.equal((await answer(await act(`accounts/${b.userId}/suspend`, { erase: true }), 409)).error, "no_erase_minor_safety", "an open one about them counts without naming it");
  assert.equal((await userRow(b.userId)).status, "active", "nothing happened");
  assert.equal((await deviceRow(b.deviceId)).revokedAt, null);
  // A plain suspension still can (with the operator's words if a hold were on it).
  await answer(await act(`accounts/${b.userId}/suspend`, { reportId: report.id }));
  assert.equal((await answer(await act(`accounts/${b.userId}/suspend`, { reportId: report.id, erase: true }), 409)).error, "no_erase_minor_safety");
  // Another reason erases.
  const c = await couple();
  const ncii = await answer(await fileReport(c.a, c.b, "non_consensual"), 201);
  assert.equal((await answer(await act(`accounts/${c.b.userId}/suspend`, { reportId: ncii.id, erase: true }))).erased, true);
});

test("#352: act.mjs: a suspension says nothing is lost; --erase says what is, in one line, and asks yes", async () => {
  const id = "11111111-2222-4333-8444-555555555555";
  assert.deepEqual(actRequest(["suspend", id]), { route: `accounts/${id}/suspend`, body: {}, yes: false, suspend: true });
  assert.deepEqual(actRequest(["suspend", id, "--erase"]), { route: `accounts/${id}/suspend`, body: { erase: true }, yes: false, suspend: true, erase: true });
  assert.throws(() => actRequest(["warn", id, "--text", "x", "--erase"]), /--erase goes with suspend only/);
  const said = [];
  await beforeSending(actRequest(["suspend", id]), { say: (line) => said.push(line) });
  assert.deepEqual(said, [SUSPEND_WARNING], "a plain suspension asks nothing");
  assert.match(SUSPEND_WARNING, /revokes nothing/);
  assert.match(SUSPEND_WARNING, /their phones keep what they hold/);
  assert.equal(ERASE_WARNING.includes("\n"), false, "one line");
  assert.match(ERASE_WARNING, /erases what it kept \(opened messages, photos, files, its place in the group\)/);
  said.length = 0;
  await assert.rejects(beforeSending(actRequest(["suspend", id, "--erase"]), { say: (line) => said.push(line) }), /not sent/, "no terminal and no --yes: no erase");
  await assert.rejects(beforeSending(actRequest(["suspend", id, "--erase"]), { say: () => {}, ask: async () => "no" }), /not sent/);
  const asked = [];
  await beforeSending(actRequest(["suspend", id, "--erase"]), { say: () => {}, ask: async (q) => (asked.push(q), "yes") });
  assert.deepEqual(asked, ['erase their phones? type "yes": ']);
  assert.deepEqual(said, [ERASE_WARNING]);
  await beforeSending(actRequest(["suspend", id, "--erase", "--yes"]), { say: () => {} });
  const help = read("scripts/moderation/act.mjs");
  assert.match(help, /WHAT SUSPENDING DOES TO THE PHONE \(lists\/111 fix 4, #352\): nothing is revoked/);
  const guide = read("scripts/moderation/README.md");
  assert.match(guide, /\*\*Nothing is revoked\.\*\*/);
  assert.match(guide, /It's refused for a minor's-safety report/);
});

test("#352: the phone keeps its token and store while paused, hides the couple's things, and asks again", () => {
  const api = read("src/lib/api.js");
  // Paused, not ended: the token stays (tokens.paused, kept across launches).
  // #359 2a: lib/keptSession.js refusalOf says "paused" for our own 403 account_suspended.
  assert.match(read("src/lib/keptSession.js"), /if \(status === 403 && data\?\.error === "account_suspended"\) return "paused";/);
  assert.match(api, /else if \(refusal === "paused"\) pauseSession\(data\);/);
  assert.match(api, /tokens = \{ \.\.\.tokens, paused: true \};\s*persist\(\);/);
  // Every request first asks whether it's lifted, at most every PAUSED_ASK_MS; a launch asks at once.
  assert.match(api, /if \(!open && tokens\?\.paused && !path\.startsWith\("\/auth\/"\) && !\(await refresh\(\)\)\) throw new ApiError\(401/);
  // #359 (the lists/113 run): only the site's public pages skip it (test-app-accounts.mjs runs it).
  assert.match(api, /const open = method === "GET" && isPublicPath\(path\);/);
  assert.match(api, /export const PAUSED_ASK_MS = 15_000;/);
  // An erase: revoked with suspended; the phone erases even with nothing on screen.
  // #359 2a: the reason is lib/keptSession.js refusalOf's (our own answer only).
  assert.match(read("src/lib/keptSession.js"), /return data\.expired \? "expired" : data\.revoked && data\.suspended \? "suspended" : "revoked";/);
  assert.match(api, /const reason = refusal;/);
  assert.match(api, /if \(reason !== "expired" && typeof window !== "undefined"\) window\.dispatchEvent\(new Event\("ilov3u:session-ended"\)\);/);
  assert.match(read("src/lib/session.js"), /forgetting \?\?= forgetNow\(queryClient\)\.finally/);
  assert.match(read("src/main.jsx"), /window\.addEventListener\("ilov3u:session-ended", \(\) => forgetSession\(queryClient\)\);/);
  const session = read("src/lib/session.js");
  assert.match(session, /await clearPersistedCache\(\);\s*if \(paused\) return;\s*dropAnswers\(user\);\s*await setSessionTokens\(null, \{ reason \}\);/);
  // #354: only a store that's the person's own (scripts/test-kept-store.mjs).
  assert.match(session, /if \(reason === "revoked" \|\| reason === "suspended"\) await wipeThisPhone\(user, \{ coreStore: !\(await storeKeptForSomeoneElse\(user\)\) \}\);/);
  // Nothing of the couple's outside the app: the extension key (widgets, Siri, controls), delivered
  // notifications, the badge. The device stays enrolled, so the same device gets a new key after.
  const native = read("src/lib/native.js");
  assert.match(native, /export async function hideWhilePaused\(\) \{\s*if \(!isNativeApp\(\)\) return;\s*write\(EXTENSION_KEY_FOR, null\);\s*await saveWidgetKey\(null\)\.catch\(\(\) => \{\}\);\s*const \{ PushNotifications \} = await pushModule\(\);\s*await PushNotifications\.removeAllDeliveredNotifications\(\)\.catch\(\(\) => \{\}\);\s*await setBadge\(0\)/);
  assert.match(native, /onSessionPaused\(\(\) => \{\s*hideWhilePaused\(\)/);
  assert.doesNotMatch(native.slice(native.indexOf("export async function hideWhilePaused"), native.indexOf("onSessionPaused(")), /ilov3u:app-device/);
  // Every extension opens the core only with that key.
  assert.match(read("ios/App/Shared/Core.swift"), /let key = AppKeychain\.extensionKey\(\) else \{ return nil \}/);
  // The sign-in screen: our words, and "check again".
  const signIn = read("src/shared/opening/AppSignIn.jsx");
  assert.match(signIn, /export const PAUSED = \{\s*title: "your account is paused",\s*line: "what this phone kept stays here, just as it was, and opens again once the pause is lifted\. ilov3u checks each time you open it\.",/);
  assert.match(signIn, /const ended = paused \? PAUSED : \(ENDED\[sessionEndReason\(\)\] \?\? null\);/);
  assert.match(signIn, /\{busy === "check" \? "checking…" : "check again"\}/);
});

test("#352 item 6, #354: a store kept for someone else goes only once the new person says so", () => {
  const account = read("src/lib/account.js");
  assert.match(account, /export const isOtherPersonsStore = \(error\) => error\?\.code === "not_allowed" && \/belongs to another account\//);
  // The start asks (AccountGate's sheet); it never erases by itself (scripts/test-kept-store.mjs).
  assert.match(account, /if \(isOtherPersonsStore\(error\)\) return \{ state: "someone_else", status: null, created: false \};/);
  assert.match(account, /export async function eraseSomeoneElsesStore\(\) \{[\s\S]*?const other = \(await core\(\)\.status\(\)\.catch\(\(\) => null\)\)\?\.accountId \?\? null;\s*await core\(\)\.wipe\(\{\}\)/);
  // The core's own refusal the app looks for.
  assert.match(read("core/crates/ilov3u-core/src/lib.rs"), /CoreError::NotAllowed\("this device belongs to another account"\)/);
  assert.match(read("ios/App/App/CorePlugin.swift"), /case let \.NotAllowed\(message\): return \("not_allowed", message\)/);
});
