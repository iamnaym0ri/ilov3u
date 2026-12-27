import { Hono } from "hono";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "../db/client.js";
import { env } from "../env.js";
import { appleNonce, readNotification, verifyIdentityToken } from "../auth/apple.js";
import { authenticationOptions, registrationOptions, verifyAuthentication, verifyRegistration } from "../auth/passkeys.js";
import { AuthError, deviceForSignIn, endSessionKeepDevice, forgetUnusedDevice, refreshSession, renewDevice, revokeAllDevices, revokeDevices, startSession } from "../auth/tokens.js";
import { readAuth } from "../auth/session.js";
import { clientIpHash, limited, tooMany } from "../auth/rateLimit.js";
import { agreedTerms, findOrCreateAppleUser, userForAppleSub } from "../lib/account.js";
import { mayMakeAccount, signupClosedError } from "../auth/signupGate.js";
import { deleteAccount } from "../lib/account.js";
import { sayPresence } from "../lib/presence.js";
import { suspendedNotices, suspensionWords } from "../lib/moderation.js";
import { SEEDED_USERS } from "../db/seed.js";

// Signing in (ACCOUNTS.md sections 1 and 2). Every sign-in lands on a device and opens its session
// (auth/tokens.js): the answer is { userId, newAccount, needsAge, deviceId, accessToken,
// accessExpiresAt, refreshToken, refreshExpiresAt }. The app keeps the tokens in the Keychain.
//
//   POST /auth/apple/nonce                        a nonce for the Apple ID request
//   POST /auth/apple                              { identityToken, device }
//   POST /auth/apple/notifications                Apple's server-to-server events
//   POST /auth/passkey/register/options|verify    make a passkey (sign-up, or add to a session)
//   POST /auth/passkey/login/options|verify       sign in with one
//   POST /auth/refresh                            { refreshToken }: rotate
//   (every sign-in's `device` may carry `previous`: the phone's session that ran out, #359 2b)
//   POST /auth/renew-device                       { refreshToken }: an emptied phone becomes a new device before it restores (#559)
//   POST /auth/signout                            this device ({ undo }: a sign-in backed out of, #354; { keep }: the session only, #445)
//   POST /auth/dev/sign-in                        development and tests only (404 in production)
export const authRoutes = new Hono();

const SIGN_IN_PER_MINUTE = 10;
const deviceInput = z
  .object({
    platform: z.enum(["ios", "web"]).optional(),
    label: z.string().trim().max(40).optional(),
    appVersion: z.string().max(40).optional(),
    osVersion: z.string().max(40).optional(),
    // At the 5-device cap: the device this sign-in replaces (one of the person's own).
    replace: z.string().uuid().optional(),
    // #359 2b: the refresh token of this phone's session that ran out (or was set aside): the same
    // person carries on as that device (auth/tokens.js deviceForSignIn).
    previous: z.string().max(100).optional(),
  })
  .strict()
  .default({});

const fail = (c, error) => {
  if (error instanceof AuthError) return c.json({ error: error.code, ...error.extra }, error.status);
  throw error;
};

authRoutes.use("*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");
  // Apple's notifications come from Apple, not from a person, and aren't counted.
  if (c.req.method === "POST" && !c.req.path.endsWith("/apple/notifications") && limited(`signin:${clientIpHash(c)}`, SIGN_IN_PER_MINUTE, 60_000)) return tooMany(c);
  await next();
});

const body = async (c, shape) => {
  const parsed = shape.safeParse(await c.req.json().catch(() => null));
  return parsed.success ? parsed.data : null;
};
const bad = (c) => c.json({ error: "bad_request", message: "That didn’t look right." }, 400);

/** Opens a session for `userId` on a new device and answers the sign-in. */
async function signedIn(c, db, userId, device, { newAccount }) {
  const [user] = await db.select({ ageConfirmedAt: schema.users.ageConfirmedAt, status: schema.users.status }).from(schema.users).where(eq(schema.users.id, userId));
  // Suspended by moderation (lists/100 A4, lib/moderation.js): the words it left, until it's lifted,
  // and any breach notice since (#344 B4, finding 7: their records are in it too).
  if (user?.status === "suspended") throw new AuthError(403, "account_suspended", { message: await suspensionWords(db, userId), notices: await suspendedNotices(db, userId) });
  if (!user || user.status !== "active") throw new AuthError(403, "account_closed");
  const deviceId = await deviceForSignIn(db, userId, device);
  const session = await startSession(db, userId, deviceId);
  return c.json({ userId, newAccount, needsAge: !user.ageConfirmedAt, ...session }, newAccount ? 201 : 200);
}

// ---------- Sign in with Apple ----------

authRoutes.post("/apple/nonce", async (c) => c.json({ nonce: await appleNonce(await getDb()) }));

authRoutes.post("/apple", async (c) => {
  const input = await body(c, z.object({ identityToken: z.string().min(20).max(8192), authorizationCode: z.string().max(1024).optional(), device: deviceInput }).strict());
  if (!input) return bad(c);
  try {
    const db = await getDb();
    const { sub, aud } = await verifyIdentityToken(db, input.identityToken);
    // While the legal pages are unpublished, only the app's own Apple sign-in makes an account.
    const { userId, newAccount } = await findOrCreateAppleUser(db, sub, { mayCreate: mayMakeAccount("apple", { aud }) });
    return await signedIn(c, db, userId, input.device, { newAccount });
  } catch (error) {
    return fail(c, error);
  }
});

// Apple's server-to-server notifications: consent revoked signs the person out everywhere; an
// Apple account deleted deletes theirs. Email events are ignored (we keep no email).
authRoutes.post("/apple/notifications", async (c) => {
  const input = await body(c, z.object({ payload: z.string().min(20).max(16384) }).passthrough());
  if (!input) return bad(c);
  try {
    const db = await getDb();
    const event = await readNotification(input.payload);
    const userId = await userForAppleSub(db, event.sub);
    if (userId && event.type === "consent-revoked") await revokeAllDevices(db, userId);
    if (userId && event.type === "account-delete") await deleteAccount(db, userId, { appleRevoked: "apple-deleted" });
    return c.json({ ok: true });
  } catch (error) {
    return fail(c, error);
  }
});

// ---------- Passkeys ----------

authRoutes.post("/passkey/register/options", async (c) => {
  // Signed in: the passkey is added to this account. Not signed in: it starts a new one.
  const auth = await readAuth(c);
  if (auth?.extension) return c.json({ error: "signed_out" }, 401);
  // The sign-up gate: no new account by passkey while the legal pages are unpublished. Refused here,
  // so the phone never makes a passkey for it and no challenge is stored.
  if (!auth?.userId && !mayMakeAccount("passkey")) return fail(c, signupClosedError());
  return c.json(await registrationOptions(await getDb(), { userId: auth?.userId ?? null }));
});

authRoutes.post("/passkey/register/verify", async (c) => {
  const input = await body(c, z.object({ response: z.object({}).passthrough(), device: deviceInput }).strict());
  if (!input) return bad(c);
  try {
    const auth = await readAuth(c);
    if (auth?.extension) return c.json({ error: "signed_out" }, 401);
    if (!auth?.userId && !mayMakeAccount("passkey")) return fail(c, signupClosedError());
    const db = await getDb();
    const { userId, newAccount } = await verifyRegistration(db, input.response, { userId: auth?.userId ?? null });
    // Adding a passkey keeps the session; a sign-up opens one.
    if (!newAccount) return c.json({ ok: true, userId });
    return await signedIn(c, db, userId, input.device, { newAccount });
  } catch (error) {
    return fail(c, error);
  }
});

authRoutes.post("/passkey/login/options", async (c) => c.json(await authenticationOptions(await getDb())));

authRoutes.post("/passkey/login/verify", async (c) => {
  const input = await body(c, z.object({ response: z.object({}).passthrough(), device: deviceInput }).strict());
  if (!input) return bad(c);
  try {
    const db = await getDb();
    const { userId } = await verifyAuthentication(db, input.response);
    return await signedIn(c, db, userId, input.device, { newAccount: false });
  } catch (error) {
    return fail(c, error);
  }
});

// ---------- Sessions ----------

authRoutes.post("/refresh", async (c) => {
  const input = await body(c, z.object({ refreshToken: z.string().max(100) }).strict());
  if (!input) return bad(c);
  const db = await getDb();
  try {
    return c.json(await refreshSession(db, input.refreshToken, new Date(), { fromBackup: env.restoredFromBackup }));
  } catch (error) {
    // #352: a suspended account's phone waits, its token untouched; it shows these words meanwhile.
    if (error instanceof AuthError && error.code === "account_suspended" && error.userId)
      error.extra = { ...error.extra, message: await suspensionWords(db, error.userId), notices: await suspendedNotices(db, error.userId) };
    return fail(c, error);
  }
});

// Signing this device out: its session, extension key and push token end. Its MLS leaf goes by the
// Remove another of the person's devices commits (the app asks the core first).
// `{ keep: true }` (#445 A1, the app's sign-out): only the session ends; the device stays.
// `{ undo: true }` (#354 "go back"): a sign-in backed out of before anything was made with it (the
// phone keeps someone else's ilov3u): the device row goes too (tokens.js forgetUnusedDevice), so
// their devices don't gain one; a device already in use is signed out as above.
authRoutes.post("/signout", async (c) => {
  const auth = await readAuth(c);
  if (!auth || auth.extension) return c.json({ error: "signed_out" }, 401);
  const db = await getDb();
  const asked = await c.req.json().catch(() => null);
  const undo = asked?.undo === true;
  // Signed out is closed, for the partner (request 498).
  sayPresence(auth, "inactive");
  if (undo && (await forgetUnusedDevice(db, auth.userId, auth.deviceId))) return c.json({ ok: true, forgotten: true });
  // #445 A1: the app's own sign-out keeps the device (tokens.js endSessionKeepDevice).
  if (!undo && asked?.keep === true && (await endSessionKeepDevice(db, auth.userId, auth.deviceId))) return c.json({ ok: true, kept: true });
  await revokeDevices(db, [auth.deviceId]);
  return c.json({ ok: true });
});

authRoutes.post("/renew-device", async (c) => {
  const input = await body(c, z.object({ refreshToken: z.string().max(100) }).strict());
  if (!input) return bad(c);
  const auth = await readAuth(c);
  if (!auth || auth.extension) return c.json({ error: "signed_out" }, 401);
  const renewed = await renewDevice(await getDb(), auth, input.refreshToken);
  if (!renewed) return c.json({ error: "signed_out" }, 401);
  return c.json(renewed.same ? renewed : { userId: auth.userId, ...renewed });
});

// ---------- Development only ----------

// The simulator and the tests sign in without Apple: as a seat of the development space
// (`seat`), as a given user (`userId`, made if missing), or as a brand-new person (neither).
// Only in development and the tests (ILOV3U_ENV, server/env.js); production answers 404, as if
// the route weren't there.
authRoutes.post("/dev/sign-in", async (c) => {
  if (!env.devTools) return c.json({ error: "not_found", message: "Nothing lives at this address." }, 404);
  const input = await body(c, z.object({ seat: z.enum(["a", "b"]).optional(), userId: z.string().uuid().optional(), adult: z.boolean().default(true), device: deviceInput }).strict());
  if (!input) return bad(c);
  try {
    const db = await getDb();
    const userId = input.seat ? SEEDED_USERS[input.seat] : input.userId;
    let newAccount = false;
    if (userId) {
      const made = await db.insert(schema.users).values({ id: userId, ageConfirmedAt: input.adult ? new Date() : null, ...agreedTerms() }).onConflictDoNothing().returning({ id: schema.users.id });
      newAccount = made.length > 0;
    }
    const id = userId ?? (await db.insert(schema.users).values({ ageConfirmedAt: input.adult ? new Date() : null, ...agreedTerms() }).returning({ id: schema.users.id }))[0].id;
    return await signedIn(c, db, id, input.device, { newAccount: newAccount || !userId });
  } catch (error) {
    return fail(c, error);
  }
});
