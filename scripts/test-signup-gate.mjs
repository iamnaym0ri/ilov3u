// The sign-up gate (lists/104, owner seq 320; server/auth/signupGate.js) through the real API: while
// the legal pages can't be read (production with a LEGAL_* value unset), a new account is made only by
// Sign in with Apple from the app itself (the token's audience is exactly the bundle id). A web
// audience and a new passkey are refused with one error, and nothing is half-made: no user, identity,
// device, session or passkey. Existing accounts sign in with every method, adding a passkey works,
// and with all seven values set everything is open again.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash, generateKeyPairSync, sign } from "node:crypto";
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
const { APPLE_ISSUER, setAppleIo } = await import("../server/auth/apple.js");
const { storeChallenge } = await import("../server/auth/challenges.js");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const { SIGNUP_CLOSED, SIGNUP_CLOSED_MESSAGE, fromTheApp, mayMakeAccount, passkeyDoorOpen, signupClosed } = await import("../server/auth/signupGate.js");
const { BRAND } = await import("../shared/brand.js");
const handlers = await import("../api/index.js");
const { default: app } = await import("../server/app.js");
app.onError((error) => {
  throw error;
});
const F = JSON.parse(await readFile(new URL("./test-support/webauthn-fixtures.json", import.meta.url), "utf8"));

function request(route, { method = "GET", auth, body } = {}) {
  const original = new URL(`/api/${route}`, "https://ilov3u.love");
  const rewritten = new URL("/api", original);
  rewritten.searchParams.set("__route", original.pathname.slice(5));
  resetLimits();
  return handlers[method](
    new Request(rewritten, {
      method,
      headers: { "x-ilov3u": "1", "x-forwarded-for": "203.0.113.9", ...(auth ? { authorization: auth } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );
}
const json = async (response, status = 200) => {
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
};
const PHONE = { platform: "ios", label: "iPhone" };
const WEB_AUDIENCE = "love.ilov3u.web";

// A local Apple.
const b64url = (value) => Buffer.from(value).toString("base64url");
const sha256hex = (value) => createHash("sha256").update(value).digest("hex");
const APPLE = generateKeyPairSync("rsa", { modulusLength: 2048 });
const KID = "local-apple-key";
setAppleIo({
  fetch: async (url) => {
    if (url === "https://appleid.apple.com/auth/keys") return Response.json({ keys: [{ ...APPLE.publicKey.export({ format: "jwk" }), kid: KID, alg: "RS256", use: "sig" }] });
    return new Response(null, { status: 404 });
  },
});
const now = () => Math.floor(Date.now() / 1000);
async function apple(sub, aud) {
  const { nonce } = await json(await request("auth/apple/nonce", { method: "POST", body: {} }));
  const claims = { iss: APPLE_ISSUER, aud, sub, nonce: sha256hex(nonce), iat: now(), exp: now() + 600 };
  const signed = `${b64url(JSON.stringify({ alg: "RS256", kid: KID }))}.${b64url(JSON.stringify(claims))}`;
  const identityToken = `${signed}.${sign("RSA-SHA256", Buffer.from(signed), APPLE.privateKey).toString("base64url")}`;
  return request("auth/apple", { method: "POST", body: { identityToken, device: PHONE } });
}

/** Every row a sign-up could leave behind. */
async function counts() {
  const n = async (table) => (await raw.select().from(table)).length;
  return {
    users: await n(schema.users),
    identities: await n(schema.userIdentities),
    devices: await n(schema.devices),
    sessions: await n(schema.sessions),
    passkeys: (await raw.select().from(schema.userIdentities).where(eq(schema.userIdentities.method, "passkey"))).length,
  };
}

const SEVEN = { ownerName: "Rowan Example", postalAddress: "1 Test Lane, Springfield", contactEmail: "hello@example.invalid", contactPhone: "+1 555 0100", usState: "Oregon", effectiveDate: "1 March 2027", backupRetention: "7 days" };
const closed = () => {
  env.mode = "production";
  env.legal = { ...SEVEN, contactPhone: "" };
};
const open = () => {
  env.mode = "production";
  env.legal = { ...SEVEN };
};
const restore = ((mode, legal) => () => {
  env.mode = mode;
  env.legal = legal;
})(env.mode, env.legal);
// The web's Services ID is a client id the server accepts (an existing account signs in with it),
// for this whole file.
env.appleClientIds = [BRAND.bundleId, WEB_AUDIENCE];

test("the gate is shut only in production with a legal value unset; then only the app's own Apple audience makes an account", () => {
  assert.equal(BRAND.bundleId, "love.ilov3u.app");
  const config = (mode, legal) => ({ mode, legal, get isProd() { return this.mode === "production"; } });
  assert.equal(signupClosed(config("production", {})), true);
  assert.equal(signupClosed(config("production", { ...SEVEN, usState: "" })), true);
  assert.equal(signupClosed(config("production", { ...SEVEN, contactEmail: "not an email" })), true, "a value that keeps a page unpublished");
  assert.equal(signupClosed(config("production", SEVEN)), false, "all seven set: open, with no new build");
  assert.equal(signupClosed(config("development", {})), false, "development skips it");
  assert.equal(signupClosed(config("test", {})), false, "the tests skip it");
  assert.equal(fromTheApp("love.ilov3u.app"), true);
  for (const aud of [WEB_AUDIENCE, ["love.ilov3u.app"], "love.ilov3u.app ", "LOVE.ILOV3U.APP", null, undefined]) assert.equal(fromTheApp(aud), false, String(aud));
  const shut = config("production", {});
  assert.equal(mayMakeAccount("apple", { aud: "love.ilov3u.app", config: shut }), true);
  assert.equal(mayMakeAccount("apple", { aud: WEB_AUDIENCE, config: shut }), false);
  assert.equal(mayMakeAccount("passkey", { config: shut }), false);
  assert.equal(mayMakeAccount("passkey", { config: config("production", SEVEN) }), true);
});

test("while the pages are unpublished: the app's Apple sign-up works; a web audience and a new passkey are refused, with nothing half-made", async (t) => {
  t.after(restore);
  closed();
  // The app's own Apple sign-in makes the account.
  const made = await json(await apple("000500.app-person.0001", BRAND.bundleId), 201);
  assert.equal(made.newAccount, true);

  // A web audience: refused, and nothing is left behind.
  let before = await counts();
  const web = await json(await apple("000500.web-person.0002", WEB_AUDIENCE), 403);
  assert.deepEqual(web, { error: SIGNUP_CLOSED, message: SIGNUP_CLOSED_MESSAGE });
  assert.deepEqual(await counts(), before, "no user, identity, device or session");

  // A new passkey: refused at the options, so the phone never makes one, and no challenge is stored.
  const challenges = (await raw.select().from(schema.authChallenges)).length;
  assert.deepEqual(await json(await request("auth/passkey/register/options", { method: "POST", body: {} }), 403), { error: SIGNUP_CLOSED, message: SIGNUP_CLOSED_MESSAGE });
  assert.equal((await raw.select().from(schema.authChallenges)).length, challenges, "no challenge stored");
  // And at the verify, even with a challenge the options would have stored: no passkey kept.
  await storeChallenge(raw, "passkey-register", F.signUp.challenge, { subject: F.userId });
  before = await counts();
  assert.deepEqual(await json(await request("auth/passkey/register/verify", { method: "POST", body: { response: F.signUp.response, device: PHONE } }), 403), { error: SIGNUP_CLOSED, message: SIGNUP_CLOSED_MESSAGE });
  assert.deepEqual(await counts(), before, "no user, identity, device, session or passkey");
  assert.equal((await raw.select().from(schema.users).where(eq(schema.users.id, F.userId))).length, 0);
});

test("all seven set: everything is open again, with no new build", async (t) => {
  t.after(restore);
  open();
  const web = await json(await apple("000500.web-person.0003", WEB_AUDIENCE), 201);
  assert.equal(web.newAccount, true, "a web audience makes an account");
  await json(await request("auth/passkey/register/options", { method: "POST", body: {} }));
  // The sign-up passkey the closed gate refused (its challenge is still unused).
  const made = await json(await request("auth/passkey/register/verify", { method: "POST", body: { response: F.signUp.response, device: PHONE } }), 201);
  assert.equal(made.userId, F.userId);
});

test("while the pages are unpublished, existing accounts sign in with each method, and adding a passkey works", async (t) => {
  t.after(restore);
  closed();
  const before = await counts();
  // Apple, with the app's audience and with the web's (an account the web made while it was open).
  const viaApp = await json(await apple("000500.app-person.0001", BRAND.bundleId));
  assert.equal(viaApp.newAccount, false);
  const viaWeb = await json(await apple("000500.web-person.0003", WEB_AUDIENCE));
  assert.equal(viaWeb.newAccount, false);
  // A passkey sign-in.
  await storeChallenge(raw, "passkey-login", F.signIn.challenge);
  const back = await json(await request("auth/passkey/login/verify", { method: "POST", body: { response: F.signIn.response, device: PHONE } }));
  assert.equal(back.userId, F.userId);
  // Adding a passkey to a signed-in account: its options and its verify.
  const auth = `Bearer ${back.accessToken}`;
  await json(await request("auth/passkey/register/options", { method: "POST", auth, body: {} }));
  await storeChallenge(raw, "passkey-register", F.addLaptop.challenge, { userId: F.userId });
  assert.deepEqual(await json(await request("auth/passkey/register/verify", { method: "POST", auth, body: { response: F.addLaptop.response, device: PHONE } })), { ok: true, userId: F.userId });
  const after = await counts();
  assert.equal(after.users, before.users, "no account made");
  assert.equal(after.passkeys, before.passkeys + 1, "the added passkey");
});

test("the app says it warmly: 'sign-up opens soon ♡', and for a new passkey in the app 'for now, start with Sign in with Apple ♡'", async () => {
  const signIn = await readFile(new URL("../src/shared/opening/AppSignIn.jsx", import.meta.url), "utf8");
  assert.match(signIn, new RegExp(`export const SIGNUP_SOON = "${SIGNUP_CLOSED_MESSAGE}";`), "the server's words");
  assert.match(signIn, /export const SIGNUP_WITH_APPLE = "for now, start with Sign in with Apple ♡";/);
  // The one error code, before any other answer; the passkey words only in the app (where Apple works).
  assert.match(signIn, /export function unlockErrorMessage\(error, method = null\) \{\s*if \(!error\) return null;\s*if \(error\.code === "signup_closed"\) return method === "new-passkey" && canSignInNatively\(\) \? SIGNUP_WITH_APPLE : SIGNUP_SOON;/);
  assert.match(signIn, /else \{\s*setError\(unlockErrorMessage\(problem, method\)\);/);
  assert.match(signIn, /run\("new-passkey", \(\) => signUpWithPasskey\(\)\)/);
  // It shows in the card's own alert line, as any sign-in problem does (not a crash).
  assert.match(signIn, /<p className="app-signin__error" role="alert" aria-atomic="true">/);
});

test("#408 2: SIGNUP_PASSKEY_UNTIL opens the door for a passkey account, at most 24 hours ahead", () => {
  const now = Date.parse("2026-12-14T12:00:00Z");
  const closed = (until) => ({ mode: "production", legal: {}, signupPasskeyUntil: until, get isProd() { return true; } });
  const at = (ms) => new Date(now + ms).toISOString();
  assert.equal(passkeyDoorOpen(closed(at(60 * 60 * 1000)), now), true, "an hour ahead: open");
  assert.equal(mayMakeAccount("passkey", { config: closed(at(60 * 60 * 1000)), now }), true);
  assert.equal(mayMakeAccount("passkey", { config: closed(at(24 * 60 * 60 * 1000)), now }), true, "exactly 24 hours: open");
  for (const until of [undefined, "", "soon", at(-1000), at(24 * 60 * 60 * 1000 + 1000)]) {
    assert.equal(mayMakeAccount("passkey", { config: closed(until), now }), false, `closed for ${until}`);
  }
  // Apple's rule doesn't change with the door.
  assert.equal(mayMakeAccount("apple", { aud: "com.example.web", config: closed(at(60 * 60 * 1000)), now }), false);
});
