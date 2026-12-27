// Accounts through the real API (ACCOUNTS.md sections 1, 2, 5, 7, 8 and 11): Sign in with Apple
// against a local key set, passkeys from recorded WebAuthn responses, sessions and their rotation,
// the device cap, the sign-in limit, the age question, deletion with Apple's revoke, and the export.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash, generateKeyPairSync, randomUUID, sign, verify } from "node:crypto";
import { readFile } from "node:fs/promises";
import { eq } from "drizzle-orm";
import { testDb } from "./test-support/db.mjs";

for (const name of ["DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "APPLE_TEAM_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY", "APPLE_CLIENT_IDS", "PASSKEY_RP_ID", "PASSKEY_ORIGINS"])
  process.env[name] = "";
process.env.NODE_ENV = "test";
process.env.ILOV3U_ENV = "test";
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

const { raw } = await testDb({ seed: false });
const schema = await import("../server/db/schema.js");
const { env } = await import("../server/env.js");
const { APPLE_ISSUER, setAppleIo, subHash } = await import("../server/auth/apple.js");
const { storeChallenge } = await import("../server/auth/challenges.js");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const { runAccountsDaily } = await import("../server/routes/jobs.js");
const { signIn } = await import("./test-support/session.mjs");
const handlers = await import("../api/index.js");
const { default: app } = await import("../server/app.js");
app.onError((error) => {
  throw error;
});
const F = JSON.parse(await readFile(new URL("./test-support/webauthn-fixtures.json", import.meta.url), "utf8"));

const IP = "203.0.113.7";
function request(route, { method = "GET", auth, body, headers = {}, ip = IP, appHeader = true } = {}) {
  const original = new URL(`/api/${route}`, "https://ilov3u.love");
  const rewritten = new URL("/api", original);
  rewritten.search = original.search;
  rewritten.searchParams.set("__route", original.pathname.slice(5));
  return handlers[method](
    new Request(rewritten, {
      method,
      headers: { ...(appHeader ? { "x-ilov3u": "1" } : {}), "x-forwarded-for": ip, ...(auth ? { authorization: auth } : {}), ...headers, ...(body === undefined ? {} : { "content-type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );
}
const json = async (response, status = 200) => {
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
};
const refused = async (response, status, error) => {
  const data = await json(response, status);
  if (error) assert.equal(data.error, error);
  return data;
};
const bearer = (tokens) => `Bearer ${tokens.accessToken}`;
const PHONE = { platform: "ios", label: "iPhone" };
const userRow = async (id) => (await raw.select().from(schema.users).where(eq(schema.users.id, id)))[0] ?? null;

/** A brand-new grown-up on a phone, through the development sign-in. */
async function person(label = "iPhone", { adult = true } = {}) {
  resetLimits();
  const made = await json(await request("auth/dev/sign-in", { method: "POST", body: { adult, device: { platform: "ios", label } } }), 201);
  return { ...made, auth: bearer(made) };
}

// ---------- A local Apple ----------

const b64url = (value) => Buffer.from(value).toString("base64url");
const sha256hex = (value) => createHash("sha256").update(value).digest("hex");
const APPLE = generateKeyPairSync("rsa", { modulusLength: 2048 });
const IMPOSTOR = generateKeyPairSync("rsa", { modulusLength: 2048 });
const KID = "local-apple-key";
const appleCalls = [];
setAppleIo({
  fetch: async (url, init = {}) => {
    appleCalls.push({ url: String(url), body: init.body ? new URLSearchParams(init.body) : null });
    if (url === "https://appleid.apple.com/auth/keys") return Response.json({ keys: [{ ...APPLE.publicKey.export({ format: "jwk" }), kid: KID, alg: "RS256", use: "sig" }] });
    if (url === "https://appleid.apple.com/auth/token") return Response.json({ access_token: "apple-access", refresh_token: "apple-refresh-token", token_type: "Bearer" });
    if (url === "https://appleid.apple.com/auth/revoke") return new Response(null, { status: 200 });
    return new Response(null, { status: 404 });
  },
});
const appleJwt = (claims, { key = APPLE.privateKey, kid = KID } = {}) => {
  const signed = `${b64url(JSON.stringify({ alg: "RS256", kid }))}.${b64url(JSON.stringify(claims))}`;
  return `${signed}.${sign("RSA-SHA256", Buffer.from(signed), key).toString("base64url")}`;
};
const nowSeconds = () => Math.floor(Date.now() / 1000);
/** An identity token for `sub`, from Apple, answering a nonce this server just issued. */
async function identityToken(sub, claims = {}, options = {}) {
  resetLimits();
  const { nonce } = await json(await request("auth/apple/nonce", { method: "POST", body: {} }));
  return appleJwt({ iss: APPLE_ISSUER, aud: "love.ilov3u.app", sub, nonce: sha256hex(nonce), iat: nowSeconds(), exp: nowSeconds() + 600, ...claims }, options);
}
const appleSignIn = async (identity, device = PHONE) => {
  resetLimits();
  return request("auth/apple", { method: "POST", body: { identityToken: identity, device } });
};
const notification = (events) => appleJwt({ iss: APPLE_ISSUER, aud: "love.ilov3u.app", iat: nowSeconds(), exp: nowSeconds() + 600, jti: randomUUID(), events: JSON.stringify(events) });

await test("Sign in with Apple: a checked identity token finds or makes the account by Apple's sub", async () => {
  const sub = "000123.apple-person-one.0001";
  const first = await json(await appleSignIn(await identityToken(sub)), 201);
  assert.equal(first.newAccount, true);
  assert.equal(first.needsAge, true, "a new account answers the age question first");
  assert.match(first.accessToken, /^a1\./);
  assert.match(first.refreshToken, /^r1\./);
  const again = await json(await appleSignIn(await identityToken(sub)), 200);
  assert.equal(again.userId, first.userId, "the same sub signs in to the same account");
  assert.equal(again.newAccount, false);
  assert.notEqual(again.deviceId, first.deviceId, "each sign-in lands on its own device");

  // Nothing of Apple's but the sub is kept: no email, no name, no token.
  const [identity] = await raw.select().from(schema.userIdentities).where(eq(schema.userIdentities.userId, first.userId));
  assert.equal(identity.method, "apple");
  assert.equal(identity.appleSub, sub);
  const account = await json(await request("account", { auth: bearer(again) }));
  assert.deepEqual(account.signIn, { apple: true, passkeys: 0 });
});

await test("Apple's tokens are refused with a bad signature, audience, issuer, nonce or expiry", async () => {
  const sub = "000123.apple-person-two.0002";
  await refused(await appleSignIn(await identityToken(sub, {}, { key: IMPOSTOR.privateKey })), 401, "bad_token");
  await refused(await appleSignIn(await identityToken(sub, {}, { kid: "someone-elses-key" })), 401, "bad_token");
  await refused(await appleSignIn(await identityToken(sub, { aud: "com.example.other-app" })), 401, "bad_token");
  await refused(await appleSignIn(await identityToken(sub, { iss: "https://appleid.example.com" })), 401, "bad_token");
  await refused(await appleSignIn(await identityToken(sub, { exp: nowSeconds() - 120 })), 401, "expired_token");
  await refused(await appleSignIn(await identityToken(sub, { iat: nowSeconds() + 3600 })), 401, "bad_token");
  // A nonce this server never issued, one already used, and one past its 5 minutes.
  await refused(await appleSignIn(await identityToken(sub, { nonce: sha256hex("made-up") })), 401, "bad_nonce");
  const once = await identityToken(sub);
  await json(await appleSignIn(once), 201);
  await refused(await appleSignIn(once), 401, "bad_nonce");
  const stale = "a-nonce-from-ten-minutes-ago";
  await storeChallenge(raw, "apple", sha256hex(stale), { now: new Date(Date.now() - 10 * 60_000) });
  await refused(await appleSignIn(await identityToken(sub, { nonce: sha256hex(stale) })), 401, "bad_nonce");
  // The plain nonce is never what's stored.
  const stored = await raw.select({ hash: schema.authChallenges.challengeHash }).from(schema.authChallenges).where(eq(schema.authChallenges.purpose, "apple"));
  assert(stored.every((row) => !row.hash.includes(stale)));
  await refused(await appleSignIn("not-a-token.at-all.just-some-words"), 401, "bad_token");
  await refused(await request("auth/apple", { method: "POST", body: { identityToken: once, extra: true } }), 400, "bad_request");
});

await test("Apple's notifications: consent revoked signs the person out everywhere; an Apple account deleted deletes theirs", async () => {
  const sub = "000123.apple-person-three.0003";
  const phone = await json(await appleSignIn(await identityToken(sub)), 201);
  const laptop = await json(await appleSignIn(await identityToken(sub), { platform: "web", label: "Laptop" }), 200);
  // Apple posts without our header; a forged one is refused.
  const forged = appleJwt({ iss: APPLE_ISSUER, aud: "love.ilov3u.app", exp: nowSeconds() + 600, events: JSON.stringify({ type: "account-delete", sub }) }, { key: IMPOSTOR.privateKey });
  await refused(await request("auth/apple/notifications", { method: "POST", appHeader: false, body: { payload: forged } }), 401, "bad_token");
  assert.ok(await userRow(phone.userId), "a forged event changes nothing");

  const post = (events) => request("auth/apple/notifications", { method: "POST", appHeader: false, body: { payload: notification(events) } });
  await json(await post({ type: "email-disabled", sub, email: "someone@privaterelay.appleid.com" }));
  assert.equal((await request("account", { auth: bearer(phone) })).status, 200, "email events are ignored");
  await json(await post({ type: "consent-revoked", sub }));
  assert.equal((await request("account", { auth: bearer(phone) })).status, 401);
  assert.equal((await request("account", { auth: bearer(laptop) })).status, 401);
  assert.equal((await userRow(phone.userId)).status, "active", "revoking consent only signs out");

  await json(await post({ type: "account-delete", sub }));
  assert.equal(await userRow(phone.userId), null, "the account is gone (it had no space to wait for)");
  const [done] = await raw.select().from(schema.deletionRequests).where(eq(schema.deletionRequests.userId, phone.userId));
  assert.equal(done.steps.apple, "apple-deleted");
  assert.ok(done.doneAt);
  // Signing in again with that Apple ID makes a new, empty account.
  const fresh = await json(await appleSignIn(await identityToken(sub)), 201);
  assert.notEqual(fresh.userId, phone.userId);
});

await test("Passkeys: options ask for user verification, and a sign-up, sign-in and added laptop work once each", async () => {
  resetLimits();
  const options = await json(await request("auth/passkey/register/options", { method: "POST", body: {} }));
  assert.equal(options.rp.id, F.rpId);
  assert.equal(options.authenticatorSelection.userVerification, "required");
  assert.equal(options.authenticatorSelection.residentKey, "required");
  assert.equal(options.attestation, "none");
  const login = await json(await request("auth/passkey/login/options", { method: "POST", body: {} }));
  assert.equal(login.userVerification, "required");
  assert.equal(login.rpId, F.rpId);
  const challenges = await raw.select().from(schema.authChallenges);
  assert(challenges.every((row) => row.challengeHash !== options.challenge && row.challengeHash !== login.challenge), "only hashes are stored");
  const fresh = challenges.filter((row) => row.purpose.startsWith("passkey"));
  assert(fresh.every((row) => row.expiresAt - row.createdAt <= 5 * 60_000 + 1000), "5 minutes");

  // Sign-up: the challenge the options promised a new account id with (the passkey's user handle).
  await storeChallenge(raw, "passkey-register", F.signUp.challenge, { subject: F.userId });
  resetLimits();
  const made = await json(await request("auth/passkey/register/verify", { method: "POST", body: { response: F.signUp.response, device: PHONE } }), 201);
  assert.equal(made.userId, F.userId);
  assert.equal(made.newAccount, true);
  assert.equal(made.needsAge, true);
  await refused(await request("auth/passkey/register/verify", { method: "POST", body: { response: F.signUp.response, device: PHONE } }), 401, "bad_challenge");

  // A sign-up challenge can't sign in; a sign-in challenge works once.
  await storeChallenge(raw, "passkey-register", F.signIn.challenge, { subject: randomUUID() });
  await refused(await request("auth/passkey/login/verify", { method: "POST", body: { response: F.signIn.response, device: PHONE } }), 401, "bad_challenge");
  await storeChallenge(raw, "passkey-login", F.signIn.challenge);
  resetLimits();
  const back = await json(await request("auth/passkey/login/verify", { method: "POST", body: { response: F.signIn.response, device: PHONE } }));
  assert.equal(back.userId, F.userId);
  assert.equal(back.newAccount, false);
  await refused(await request("auth/passkey/login/verify", { method: "POST", body: { response: F.signIn.response, device: PHONE } }), 401, "bad_challenge");

  // Adding a laptop's passkey needs the session its challenge was made for.
  await storeChallenge(raw, "passkey-register", F.addLaptop.challenge, { userId: F.userId });
  resetLimits();
  await refused(await request("auth/passkey/register/verify", { method: "POST", body: { response: F.addLaptop.response, device: PHONE } }), 401, "bad_challenge");
  const added = await json(await request("auth/passkey/register/verify", { method: "POST", auth: bearer(back), body: { response: F.addLaptop.response, device: PHONE } }));
  assert.deepEqual(added, { ok: true, userId: F.userId });
  await storeChallenge(raw, "passkey-login", F.laptopSignIn.challenge);
  resetLimits();
  const laptop = await json(await request("auth/passkey/login/verify", { method: "POST", body: { response: F.laptopSignIn.response, device: { platform: "web", label: "Laptop" } } }));
  assert.equal(laptop.userId, F.userId);
  const account = await json(await request("account", { auth: bearer(laptop) }));
  assert.deepEqual(account.signIn, { apple: false, passkeys: 2 });
});

await test("Passkeys are refused without user verification, from another origin or relying party, unknown, or past 5 minutes", async () => {
  const tryLogin = async (fixture, options) => {
    await storeChallenge(raw, "passkey-login", fixture.challenge, options);
    resetLimits();
    return request("auth/passkey/login/verify", { method: "POST", body: { response: fixture.response, device: PHONE } });
  };
  await refused(await tryLogin(F.noUserVerification), 401, "bad_passkey");
  await refused(await tryLogin(F.otherOrigin), 401, "bad_passkey");
  await refused(await tryLogin(F.unknownPasskey), 401, "bad_passkey");
  await refused(await tryLogin(F.signInAgain, { now: new Date(Date.now() - 6 * 60_000) }), 401, "bad_challenge");

  for (const fixture of [F.otherRp, F.noUserVerificationSignUp]) {
    const subject = randomUUID();
    await storeChallenge(raw, "passkey-register", fixture.challenge, { subject });
    resetLimits();
    await refused(await request("auth/passkey/register/verify", { method: "POST", body: { response: fixture.response, device: PHONE } }), 401, "bad_passkey");
    assert.equal(await userRow(subject), null, "no account is made");
  }
});

await test("Sessions: a 1-hour access token, a 60-day refresh token rotated on use, and a reused one ends the session, not the device", async () => {
  const me = await person("Rotation phone");
  assert(Math.abs(new Date(me.accessExpiresAt) - Date.now() - 3600_000) < 5000);
  assert(Math.abs(new Date(me.refreshExpiresAt) - Date.now() - 60 * 86_400_000) < 5000);
  await json(await request("account", { auth: me.auth }));

  resetLimits();
  const next = await json(await request("auth/refresh", { method: "POST", body: { refreshToken: me.refreshToken } }));
  assert.equal(next.deviceId, me.deviceId);
  assert.notEqual(next.refreshToken, me.refreshToken);
  assert.equal((await request("account", { auth: me.auth })).status, 401, "the old access token ends with its rotation");
  await json(await request("account", { auth: bearer(next) }));

  // The old refresh token again, after the newer one was used: someone else has it. Every session of
  // the device ends (request 559), and the device stays for its person's next sign-in.
  await raw.update(schema.devices).set({ pushToken: "aa".repeat(32) }).where(eq(schema.devices.id, me.deviceId));
  const reused = await refused(await request("auth/refresh", { method: "POST", body: { refreshToken: me.refreshToken } }), 401, "signed_out");
  assert.deepEqual([reused.expired, reused.reuse, reused.revoked], [true, true, undefined], "the phone keeps what it holds");
  assert.equal((await request("account", { auth: bearer(next) })).status, 401);
  const afterTheft = await refused(await request("auth/refresh", { method: "POST", body: { refreshToken: next.refreshToken } }), 401, "signed_out");
  assert.deepEqual([afterTheft.expired, afterTheft.revoked], [true, undefined]);
  const [device] = await raw.select().from(schema.devices).where(eq(schema.devices.id, me.deviceId));
  assert.equal(device.revokedAt, null);
  assert.equal(device.pushToken, null, "nothing is pushed to it until they sign in again");

  // Expiry: an hour-old access token is refused, a refresh still works; a 60-day-old one doesn't.
  const other = await person("Expiry phone");
  await raw.update(schema.sessions).set({ accessExpiresAt: new Date(Date.now() - 1000) }).where(eq(schema.sessions.deviceId, other.deviceId));
  assert.equal((await request("account", { auth: other.auth })).status, 401);
  resetLimits();
  const renewed = await json(await request("auth/refresh", { method: "POST", body: { refreshToken: other.refreshToken } }));
  await json(await request("account", { auth: bearer(renewed) }));
  await raw.update(schema.sessions).set({ refreshExpiresAt: new Date(Date.now() - 1000) }).where(eq(schema.sessions.deviceId, other.deviceId));
  const expired = await refused(await request("auth/refresh", { method: "POST", body: { refreshToken: renewed.refreshToken } }), 401, "signed_out");
  assert.notEqual(expired.reuse, true);
  assert.equal(expired.expired, true, "a session that ran out keeps the phone's copy");
  assert.notEqual(expired.revoked, true);

  // Signing out ends this device only; nonsense tokens are refused.
  const third = await person("Sign-out phone");
  await json(await request("auth/signout", { method: "POST", auth: third.auth, body: {} }));
  assert.equal((await request("account", { auth: third.auth })).status, 401);
  assert.equal((await refused(await request("auth/refresh", { method: "POST", body: { refreshToken: third.refreshToken } }), 401, "signed_out")).revoked, true);
  assert.equal((await request("account", { auth: "Bearer a1.nonsense" })).status, 401);
  assert.equal((await request("account", { auth: `Bearer ${third.refreshToken}` })).status, 401, "a refresh token isn't an access token");
  // Only hashes are stored.
  const rows = await raw.select().from(schema.sessions);
  assert(rows.every((row) => !JSON.stringify(row).includes(third.accessToken) && !JSON.stringify(row).includes(third.refreshToken.slice(3))));
});

await test("Five devices at most: a sixth sign-in names one to replace, and only one's own", async () => {
  const first = await person("Phone 1");
  const signInAgain = (label, extra = {}) => {
    resetLimits();
    return request("auth/dev/sign-in", { method: "POST", body: { userId: first.userId, device: { platform: "ios", label, ...extra } } });
  };
  const phones = [first];
  for (let n = 2; n <= 5; n += 1) phones.push(await json(await signInAgain(`Phone ${n}`)));
  const full = await refused(await signInAgain("Phone 6"), 409, "too_many_devices");
  assert.equal(full.devices.length, 5);
  assert.deepEqual(full.devices.map((d) => d.label), ["Phone 1", "Phone 2", "Phone 3", "Phone 4", "Phone 5"]);
  const stranger = await person("Someone else's phone");
  await refused(await signInAgain("Phone 6", { replace: stranger.deviceId }), 409, "too_many_devices");
  await json(await request("account", { auth: stranger.auth }), 200);
  const sixth = await json(await signInAgain("Phone 6", { replace: first.deviceId }));
  assert.equal((await request("account", { auth: first.auth })).status, 401, "the replaced phone is signed out");
  const listed = await json(await request("devices", { auth: bearer(sixth) }));
  assert.equal(listed.devices.length, 5);

  // "Sign out other devices" leaves just this one.
  await json(await request("devices/signout-others", { method: "POST", auth: bearer(sixth), body: {} }));
  for (const phone of phones.slice(1)) assert.equal((await request("account", { auth: phone.auth })).status, 401);
  assert.equal((await json(await request("devices", { auth: bearer(sixth) }))).devices.length, 1);
});

await test("Signing in is limited to 10 tries a minute from one address", async () => {
  resetLimits();
  for (let n = 0; n < 10; n += 1) await request("auth/refresh", { method: "POST", body: { refreshToken: "r1.nope" }, ip: "198.51.100.9" });
  const limited = await request("auth/refresh", { method: "POST", body: { refreshToken: "r1.nope" }, ip: "198.51.100.9" });
  await refused(limited, 429, "rate_limited");
  assert.equal(limited.headers.get("retry-after"), "60");
  await refused(await request("auth/refresh", { method: "POST", body: { refreshToken: "r1.nope" }, ip: "198.51.100.10" }), 401, "signed_out");
  resetLimits();
});

await test("The age question: 18 and over by birth year, only the date it was answered kept", async () => {
  const young = await person("Age phone", { adult: false });
  assert.equal(young.needsAge, true);
  await refused(await request("invites", { auth: young.auth }), 403, "age_required");
  await refused(await request("space", { auth: young.auth }), 403, "age_required");
  await json(await request("account", { auth: young.auth }), 200);
  const { ageYear } = await import("../server/lib/account.js");
  const year = ageYear();
  await refused(await request("account/age", { method: "POST", auth: young.auth, body: { birthYear: year + 1 } }), 400, "bad_year");
  await refused(await request("account/age", { method: "POST", auth: young.auth, body: { birthYear: "1990" } }), 400, "bad_request");
  const ask = await json(await request("account/age", { method: "POST", auth: young.auth, body: { birthYear: year - 18 } }), 409);
  assert.equal(ask.ask, "birthday");
  await json(await request("account/age", { method: "POST", auth: young.auth, body: { birthYear: year - 18, birthdayPassed: true } }));
  await json(await request("invites", { auth: young.auth }));
  const row = await userRow(young.userId);
  assert.ok(row.ageConfirmedAt);
  assert(!Object.keys(row).some((key) => /birth/i.test(key)), "no birth year column");

  // Under 18: told why, and the account just made is gone.
  for (const answer of [{ birthYear: year - 15 }, { birthYear: year - 18, birthdayPassed: false }]) {
    const child = await person("Too young", { adult: false });
    const said = await refused(await request("account/age", { method: "POST", auth: child.auth, body: answer }), 403, "under_age");
    assert.match(said.message, /18 and over/);
    assert.equal(await userRow(child.userId), null);
    assert.equal((await request("account", { auth: child.auth })).status, 401);
  }
});

await test("#445 A2: the invite's path answers in one tap, the same way as Apple's word", async () => {
  const adult = await person("Affirmed adult", { adult: false });
  await refused(await request("account/age", { method: "POST", auth: adult.auth, body: { affirmed: "yes" } }), 400, "bad_request");
  await refused(await request("account/age", { method: "POST", auth: adult.auth, body: { affirmed: "adult", declared: "adult" } }), 400, "bad_request");
  await json(await request("account/age", { method: "POST", auth: adult.auth, body: { affirmed: "adult" } }));
  assert.ok((await userRow(adult.userId)).ageConfirmedAt);
  const child = await person("Affirmed minor", { adult: false });
  await refused(await request("account/age", { method: "POST", auth: child.auth, body: { affirmed: "minor" } }), 403, "under_age");
  assert.equal(await userRow(child.userId), null);
});

await test("Apple's Declared Age Range answers the age question with one word, and only the date is kept (phase 6b)", async () => {
  const adult = await person("Declared adult", { adult: false });
  await refused(await request("account/age", { method: "POST", auth: adult.auth, body: { declared: "teen" } }), 400, "bad_request");
  // Nothing of Apple's answer is taken: a range, or a word with anything beside it, is refused.
  await refused(await request("account/age", { method: "POST", auth: adult.auth, body: { declared: "adult", lowerBound: 18 } }), 400, "bad_request");
  await refused(await request("account/age", { method: "POST", auth: adult.auth, body: { declared: "adult", birthYear: 1990 } }), 400, "bad_request");
  await json(await request("account/age", { method: "POST", auth: adult.auth, body: { declared: "adult" } }));
  await json(await request("invites", { auth: adult.auth }));
  const row = await userRow(adult.userId);
  assert.ok(row.ageConfirmedAt);
  assert(!Object.keys(row).some((key) => /birth|declared|range/i.test(key)), "nothing but the date");

  const minor = await person("Declared minor", { adult: false });
  const said = await refused(await request("account/age", { method: "POST", auth: minor.auth, body: { declared: "minor" } }), 403, "under_age");
  assert.match(said.message, /18 and over/);
  assert.equal(await userRow(minor.userId), null);
});

await test("The age question near New Year counts the year that has reached everyone (phase 6a)", async () => {
  const { confirmAge } = await import("../server/lib/account.js");
  // 31 December 2026, 23:30 in New York, is already 2027 in UTC. Born in 2009, this person is 17
  // there whatever their birthday: not "18 this year, birthday passed".
  const eve = new Date("2027-01-01T04:30:00Z");
  const teen = await person("New Year's Eve", { adult: false });
  assert.deepEqual(await confirmAge(raw, teen.userId, { birthYear: 2009, birthdayPassed: true }, eve), { underAge: true });
  assert.equal(await userRow(teen.userId), null);
  // Born in 2008 they are 18 in 2026 if their birthday has passed: asked, then confirmed.
  const adult = await person("New Year's Eve, 18", { adult: false });
  assert.deepEqual(await confirmAge(raw, adult.userId, { birthYear: 2008 }, eve), { ask: "birthday" });
  assert.deepEqual(await confirmAge(raw, adult.userId, { birthYear: 2008, birthdayPassed: true }, eve), { ok: true });
  // Midday on 1 January UTC, 2027 has reached every time zone.
  const later = await person("New Year's Day", { adult: false });
  assert.deepEqual(await confirmAge(raw, later.userId, { birthYear: 2009 }, new Date("2027-01-01T12:00:00Z")), { ask: "birthday" });
});

await test("Account settings: a time zone and quiet hours, which can be turned off", async () => {
  const me = await person("Settings phone");
  const view = await json(await request("account", { auth: me.auth }));
  assert.deepEqual(view.quietHours, { start: "22:00", end: "08:00" }, "on by default");
  const changed = await json(await request("account", { method: "PATCH", auth: me.auth, body: { tz: "Europe/London", quietHours: { start: "23:30", end: "07:00" } } }));
  assert.equal(changed.tz, "Europe/London");
  assert.deepEqual(changed.quietHours, { start: "23:30", end: "07:00" });
  await refused(await request("account", { method: "PATCH", auth: me.auth, body: { tz: "Mars/Olympus" } }), 400, "bad_tz");
  await refused(await request("account", { method: "PATCH", auth: me.auth, body: { quietHours: { start: "22:00", end: "22:00" } } }), 400, "bad_quiet_hours");
  await refused(await request("account", { method: "PATCH", auth: me.auth, body: { quietHours: { start: "25:00", end: "07:00" } } }), 400, "bad_request");
  assert.equal((await json(await request("account", { method: "PATCH", auth: me.auth, body: { quietHours: null } }))).quietHours, null);
});

await test("Deleting an account: a fresh sign-in, every step recorded, and Apple's token revoked with a client_secret", async () => {
  const sub = "000123.apple-person-four.0004";
  const first = await json(await appleSignIn(await identityToken(sub)), 201);
  const me = { ...first, auth: bearer(first) };
  await json(await request("account/age", { method: "POST", auth: me.auth, body: { birthYear: 1990 } }));
  await refused(await request("account/delete", { method: "POST", auth: me.auth, body: {} }), 401, "reauth_required");
  // Another Apple ID's fresh sign-in can't delete this account.
  await refused(await request("account/delete", { method: "POST", auth: me.auth, body: { apple: { identityToken: await identityToken("000999.somebody-else.0999"), authorizationCode: "code" } } }), 403, "wrong_account");

  const ec = generateKeyPairSync("ec", { namedCurve: "P-256" });
  Object.assign(env, { appleTeamId: "TEAM123456", appleKeyId: "KEY1234567", applePrivateKey: ec.privateKey.export({ format: "pem", type: "pkcs8" }) });
  try {
    appleCalls.length = 0;
    const done = await json(await request("account/delete", { method: "POST", auth: me.auth, body: { apple: { identityToken: await identityToken(sub), authorizationCode: "fresh-authorization-code" } } }));
    assert.equal(done.done, true);
    const [swap, revoke] = appleCalls.filter((call) => call.body);
    assert.equal(swap.url, "https://appleid.apple.com/auth/token");
    assert.equal(swap.body.get("code"), "fresh-authorization-code");
    assert.equal(swap.body.get("grant_type"), "authorization_code");
    assert.equal(swap.body.get("client_id"), "love.ilov3u.app");
    assert.equal(revoke.url, "https://appleid.apple.com/auth/revoke");
    assert.equal(revoke.body.get("token"), "apple-refresh-token");
    assert.equal(revoke.body.get("token_type_hint"), "refresh_token");
    // The client_secret: ES256 by the Sign in with Apple key, 5 minutes, for our client id.
    const secret = swap.body.get("client_secret");
    const [header, claims, signature] = secret.split(".");
    assert.deepEqual(JSON.parse(Buffer.from(header, "base64url")), { alg: "ES256", kid: "KEY1234567" });
    const body = JSON.parse(Buffer.from(claims, "base64url"));
    assert.equal(body.iss, "TEAM123456");
    assert.equal(body.aud, APPLE_ISSUER);
    assert.equal(body.sub, "love.ilov3u.app");
    assert.equal(body.exp - body.iat, 300);
    assert(verify("sha256", Buffer.from(`${header}.${claims}`), { key: ec.publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(signature, "base64url")));
  } finally {
    Object.assign(env, { appleTeamId: undefined, appleKeyId: undefined, applePrivateKey: undefined });
  }
  const [record] = await raw.select().from(schema.deletionRequests).where(eq(schema.deletionRequests.userId, me.userId));
  assert.ok(record.appleRevokedAt);
  for (const step of ["space_closed", "devices", "keys", "apple", "identities", "user"]) assert.ok(record.steps[step], step);
  assert.equal(await userRow(me.userId), null);
  assert.equal((await request("account", { auth: me.auth })).status, 401);
  assert.equal((await raw.select().from(schema.userIdentities).where(eq(schema.userIdentities.appleSub, sub))).length, 0);
});

await test("Starting over asks for the same fresh sign-in as deletion: once, from this device, within 5 minutes (QC 10)", async () => {
  const sub = "000124.apple-person-five.0005";
  const first = await json(await appleSignIn(await identityToken(sub)), 201);
  const me = { ...first, auth: bearer(first) };
  await json(await request("account/age", { method: "POST", auth: me.auth, body: { birthYear: 1991 } }));
  const key = (n) => Buffer.alloc(32, n).toString("base64");
  await json(await request("mls/account-key", { method: "PUT", auth: me.auth, body: { accountKey: key(1) } }));
  const startOver = (n, auth = me.auth) => request("mls/account-key", { method: "PUT", auth, body: { accountKey: key(n), startOver: true } });
  await refused(await startOver(2), 401, "reauth_required");
  await refused(await request("account/start-over", { method: "POST", auth: me.auth, body: {} }), 401, "reauth_required");
  await refused(await request("account/start-over", { method: "POST", auth: me.auth, body: { apple: { identityToken: await identityToken("000999.somebody-else.0999"), authorizationCode: "code" } } }), 403, "wrong_account");
  await refused(await startOver(2), 401, "reauth_required");
  // A passkey works too: the options are deletion's (user verification required).
  const options = await json(await request("account/start-over/options", { method: "POST", auth: me.auth, body: {} }));
  assert.equal(options.userVerification, "required");

  resetLimits();
  const laptop = await json(await appleSignIn(await identityToken(sub), { platform: "web", label: "Laptop" }));
  assert.deepEqual(await json(await request("account/start-over", { method: "POST", auth: me.auth, body: { apple: { identityToken: await identityToken(sub), authorizationCode: "code" } } })), { ok: true, minutes: 5 });
  await refused(await startOver(2, bearer(laptop)), 401, "reauth_required");
  assert.equal((await json(await startOver(2))).signedOut, 1, "the laptop is signed out");
  assert.deepEqual(await json(await startOver(2)), { ok: true }, "a retry changes nothing");
  await refused(await startOver(3), 401, "reauth_required");
  assert.equal((await userRow(me.userId)).accountKey, key(2));
  // Development and the tests keep the dev stand-in (accounts from the dev sign-in have no Apple ID).
  assert.equal((await json(await request("account/start-over", { method: "POST", auth: me.auth, body: { dev: true } }))).ok, true);
  assert.equal((await json(await startOver(3))).ok, true);
});

await test("Deleting an account in a space closes it, and the row goes once the partner's 7 days are over", async () => {
  const a = await person("A's phone");
  const b = await person("B's phone");
  const inviteId = "0123456789abcdef0123456789abcdef";
  await json(await request("invites", { method: "POST", auth: a.auth, body: { id: inviteId, card: "Y2FyZA==", offer: "b2ZmZXI=" } }), 201);
  const paired = await json(await request(`invites/${inviteId}/accept`, { method: "POST", auth: b.auth, body: { reply: "cmVwbHk=" } }));
  // A device certificate and push token for the export (and for step 3 to clear).
  await raw.update(schema.devices).set({ pushToken: "a".repeat(64), mlsCertificate: "Y2VydA==" }).where(eq(schema.devices.id, a.deviceId));
  // A key backup each: step 3 deletes A's at once (QC F5); B's stay.
  for (const who of [a, b]) await raw.insert(schema.keyBackups).values({ spaceId: paired.spaceId, userId: who.userId, itemId: randomUUID(), version: 1, record: "cmVjb3Jk" });

  const exported = await request("account/export", { auth: a.auth });
  assert.match(exported.headers.get("content-disposition"), /attachment/);
  const data = await json(exported);
  assert.equal(data.account.id, a.userId);
  assert.equal(data.devices.length, 1);
  assert.equal(data.devices[0].push, true, "whether a push token is set, never the token");
  assert.equal(data.spaces[0].spaceId, paired.spaceId);
  assert.equal(data.invites[0].id, inviteId);
  const text = JSON.stringify(data);
  for (const secret of ["a".repeat(64), a.accessToken, a.refreshToken, "Y2VydA=="]) assert(!text.includes(secret));

  const done = await json(await request("account/delete", { method: "POST", auth: a.auth, body: { dev: true } }));
  assert.equal(done.done, false);
  assert(Math.abs(new Date(done.runAfter) - Date.now() - 7 * 86_400_000) < 10_000, "waits for the closed space");
  assert.equal((await request("account", { auth: a.auth })).status, 401);
  const [device] = await raw.select().from(schema.devices).where(eq(schema.devices.id, a.deviceId));
  assert.equal(device.pushToken, null);
  assert.equal(device.mlsCertificate, null);
  const backups = await raw.select({ userId: schema.keyBackups.userId }).from(schema.keyBackups).where(eq(schema.keyBackups.spaceId, paired.spaceId));
  assert.deepEqual(backups.map((row) => row.userId), [b.userId], "A's key backups went with the keys step; B's stay");
  assert.equal((await userRow(a.userId)).status, "deleting");
  // The partner still reads the closed space.
  const theirs = await json(await request("space", { auth: b.auth }));
  assert.equal(theirs.space.status, "closing");
  assert.equal(theirs.space.readOnly, true);
  // The daily job: nothing before the 7 days, then the space and the row.
  assert.deepEqual(await runAccountsDaily(raw, new Date(Date.now() + 86_400_000)).then((r) => [r.spacesDeleted, r.deletionsFinished]), [0, 0]);
  const later = await runAccountsDaily(raw, new Date(Date.now() + 8 * 86_400_000));
  assert.equal(later.spacesDeleted, 1);
  assert.equal(later.deletionsFinished, 1);
  assert.equal(await userRow(a.userId), null);
  assert.deepEqual(await json(await request("space", { auth: b.auth })), { space: null });
});

await test("The blocked-sub hash: a block outlives the account and catches the same Apple ID signing up again", async () => {
  const blocker = await person("Blocker");
  const sub = "000123.apple-person-five.0005";
  const first = await json(await appleSignIn(await identityToken(sub)), 201);
  const blocked = { ...first, auth: bearer(first) };
  await json(await request("account/age", { method: "POST", auth: blocked.auth, body: { birthYear: 1991 } }));
  const inviteId = "fedcba9876543210fedcba9876543210";
  await json(await request("invites", { method: "POST", auth: blocker.auth, body: { id: inviteId, card: "Y2FyZA==", offer: "b2ZmZXI=" } }), 201);
  await json(await request(`invites/${inviteId}/accept`, { method: "POST", auth: blocked.auth, body: { reply: "cmVwbHk=" } }));
  await json(await request("space/leave", { method: "POST", auth: blocker.auth, body: { block: true } }));
  const [row] = await raw.select().from(schema.blocks);
  assert.deepEqual(row.blockedSubHashes, [subHash(sub)]);
  assert(!JSON.stringify(row).includes(sub), "the sub itself is never in a block");

  // The blocked person deletes their account and signs up again with the same Apple ID.
  await json(await request("account/delete", { method: "POST", auth: blocked.auth, body: { dev: true } }));
  await runAccountsDaily(raw, new Date(Date.now() + 8 * 86_400_000));
  assert.equal(await userRow(blocked.userId), null);
  const [kept] = await raw.select().from(schema.blocks).where(eq(schema.blocks.id, row.id));
  assert.equal(kept.blockedId, null, "the account is gone");
  assert.deepEqual(kept.blockedSubHashes, [subHash(sub)], "its hash stays");
  const again = await json(await appleSignIn(await identityToken(sub)), 201);
  const returning = { ...again, auth: bearer(again) };
  await json(await request("account/age", { method: "POST", auth: returning.auth, body: { birthYear: 1991 } }));
  const next = "00112233445566778899aabbccddeeff";
  await json(await request("invites", { method: "POST", auth: blocker.auth, body: { id: next, card: "Y2FyZA==", offer: "b2ZmZXI=" } }), 201);
  await refused(await request(`invites/${next}`, { auth: returning.auth }), 404, "invite_gone");
  await refused(await request(`invites/${next}/accept`, { method: "POST", auth: returning.auth, body: { reply: "cmVwbHk=" } }), 404, "invite_gone");
  // Someone else can still use it.
  const other = await person("Someone new");
  await json(await request(`invites/${next}`, { auth: other.auth }));
});

await test("CORS: the iPhone app's origin may call, with no cookies; another origin gets no grant", async () => {
  const preflight = (origin) =>
    handlers.OPTIONS(new Request("https://ilov3u.love/api?__route=account", { method: "OPTIONS", headers: { origin, "access-control-request-method": "PATCH", "access-control-request-headers": "authorization,content-type,x-ilov3u" } }));
  const app = await preflight("capacitor://localhost");
  assert.equal(app.headers.get("access-control-allow-origin"), "capacitor://localhost");
  assert.notEqual(app.headers.get("access-control-allow-credentials"), "true");
  assert.match(app.headers.get("access-control-allow-headers") ?? "", /authorization/i);
  const other = await preflight("https://evil.example");
  assert.equal(other.headers.get("access-control-allow-origin"), null);
  const me = await person("CORS phone");
  const answered = await request("account", { auth: me.auth, headers: { origin: "capacitor://localhost" } });
  assert.equal(answered.headers.get("access-control-allow-origin"), "capacitor://localhost");
  assert.equal(answered.headers.get("cache-control"), "private, no-store");
  // A state change without the app's header is refused, whatever the origin.
  await refused(await request("account", { method: "PATCH", appHeader: false, auth: me.auth, body: { quietHours: null } }), 400, "bad_request");
});

await test("QC6 F6: an account with Sign in with Apple deletes only after Sign in with Apple again, never with a passkey alone", async () => {
  // The passkey account above also signs in with Apple now.
  const sub = "000777.passkey-and-apple.0007";
  await raw.insert(schema.userIdentities).values({ userId: F.userId, method: "apple", appleSub: sub });
  await storeChallenge(raw, "passkey-login", F.signIn.challenge);
  resetLimits();
  const me = await json(await request("auth/passkey/login/verify", { method: "POST", body: { response: F.signIn.response, device: PHONE } }));
  const auth = bearer(me);
  assert.deepEqual((await json(await request("account", { auth }))).signIn, { apple: true, passkeys: 2 });
  // A valid passkey proof, made for this account's deletion: refused, and nothing was used up or deleted.
  await storeChallenge(raw, "passkey-login", F.signInAgain.challenge, { userId: F.userId });
  resetLimits();
  await refused(await request("account/delete", { method: "POST", auth, body: { passkey: F.signInAgain.response } }), 401, "apple_reauth_required");
  assert.equal((await userRow(F.userId)).status, "active");
  assert.equal((await raw.select().from(schema.deletionRequests).where(eq(schema.deletionRequests.userId, F.userId))).length, 0);
  // Sign in with Apple again: deleted, and the Apple step had Apple's code (not "skipped: no code").
  const done = await json(await request("account/delete", { method: "POST", auth, body: { apple: { identityToken: await identityToken(sub), authorizationCode: "fresh-code-f6" } } }));
  assert.equal(done.done, true);
  const [request6] = await raw.select().from(schema.deletionRequests).where(eq(schema.deletionRequests.userId, F.userId));
  // (Apple's key isn't set in this test: the step had the code, and says the key is what's missing.)
  assert.equal(request6.steps.apple, "skipped: not configured", JSON.stringify(request6.steps));
  assert.equal(await userRow(F.userId), null);
});
