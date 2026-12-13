// Passkeys (ACCOUNTS.md section 1), with @simplewebauthn/server (MIT). The relying party is
// ilov3u.love; user verification is required; every challenge is stored for 5 minutes and used
// once (auth/challenges.js). Passkeys are discoverable (resident), so login needs no user name:
// the response names its credential, and the credential its person.
//
// A passkey can start an account (sign-up, no session) or be added to one (with a session). The
// user handle a passkey carries is the account's user id.

import { randomUUID } from "node:crypto";
import { generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse } from "@simplewebauthn/server";
import { and, eq } from "drizzle-orm";
import { schema } from "../db/client.js";
import { env } from "../env.js";
import { BRAND } from "../../shared/brand.js";
import { storeChallenge, useChallenge } from "./challenges.js";
import { AuthError } from "./tokens.js";
import { agreedTerms } from "../lib/account.js";

const { userIdentities } = schema;
const ALGORITHMS = [-7, -257]; // ES256 (what Apple's passkeys use), RS256
const uuidBytes = (id) => Buffer.from(id.replace(/-/g, ""), "hex");

/** The challenge a WebAuthn response answers (from its clientDataJSON), or null. */
function challengeOf(response) {
  try {
    const client = JSON.parse(Buffer.from(response?.response?.clientDataJSON ?? "", "base64url").toString("utf8"));
    return typeof client.challenge === "string" ? client.challenge : null;
  } catch {
    return null;
  }
}

/** A person's passkeys, as @simplewebauthn wants them. */
async function passkeysOf(db, userId) {
  return db
    .select({ id: userIdentities.credentialId, transports: userIdentities.transports })
    .from(userIdentities)
    .where(and(eq(userIdentities.userId, userId), eq(userIdentities.method, "passkey")));
}

/**
 * Options for making a passkey: for a signed-in person (`userId`) it's added to their account; with
 * none it starts a new one, whose id is chosen now and becomes the passkey's user handle.
 */
export async function registrationOptions(db, { userId = null } = {}) {
  const subject = userId ?? randomUUID();
  const existing = userId ? await passkeysOf(db, userId) : [];
  const options = await generateRegistrationOptions({
    rpName: BRAND.name,
    rpID: env.passkeyRpId,
    userID: uuidBytes(subject),
    // No name is stored (decision 1): the passkey's label in iCloud Keychain is the app's name.
    userName: BRAND.name,
    userDisplayName: BRAND.name,
    attestationType: "none",
    excludeCredentials: existing.map((p) => ({ id: p.id, transports: p.transports ?? undefined })),
    authenticatorSelection: { residentKey: "required", userVerification: "required" },
    supportedAlgorithmIDs: ALGORITHMS,
  });
  await storeChallenge(db, "passkey-register", options.challenge, { userId, subject: userId ? null : subject });
  return options;
}

/**
 * Checks a new passkey. Returns { userId, newAccount } once it is stored: on the signed-in
 * person's account, or on the new account the options promised.
 */
export async function verifyRegistration(db, response, { userId = null } = {}) {
  const challenge = challengeOf(response);
  const used = challenge ? await useChallenge(db, "passkey-register", challenge, { userId }) : false;
  if (!used) throw new AuthError(401, "bad_challenge");
  let result;
  try {
    result = await verifyRegistrationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: env.passkeyOrigins,
      expectedRPID: env.passkeyRpId,
      requireUserVerification: true,
      supportedAlgorithmIDs: ALGORITHMS,
    });
  } catch {
    throw new AuthError(401, "bad_passkey");
  }
  if (!result.verified || !result.registrationInfo) throw new AuthError(401, "bad_passkey");
  const { credential } = result.registrationInfo;
  const [taken] = await db.select({ id: userIdentities.id }).from(userIdentities).where(eq(userIdentities.credentialId, credential.id));
  if (taken) throw new AuthError(409, "passkey_exists");
  const owner = userId ?? used.subject;
  const newAccount = !userId;
  if (newAccount) await db.insert(schema.users).values({ id: owner, ...agreedTerms() });
  await db.insert(userIdentities).values({
    userId: owner,
    method: "passkey",
    credentialId: credential.id,
    publicKey: Buffer.from(credential.publicKey).toString("base64url"),
    counter: credential.counter,
    transports: credential.transports ?? response?.response?.transports ?? null,
    lastUsedAt: new Date(),
  });
  return { userId: owner, newAccount };
}

/** Options for signing in with a passkey (any of the device's, discoverable). */
export async function authenticationOptions(db, { userId = null } = {}) {
  const allow = userId ? await passkeysOf(db, userId) : [];
  const options = await generateAuthenticationOptions({
    rpID: env.passkeyRpId,
    userVerification: "required",
    allowCredentials: allow.map((p) => ({ id: p.id, transports: p.transports ?? undefined })),
  });
  await storeChallenge(db, "passkey-login", options.challenge, { userId });
  return options;
}

/**
 * Checks a passkey sign-in. Returns the account's { userId }. With `userId` (deletion's fresh
 * sign-in) the passkey must be that person's.
 */
export async function verifyAuthentication(db, response, { userId = null } = {}) {
  const challenge = challengeOf(response);
  if (!challenge || !(await useChallenge(db, "passkey-login", challenge, { userId }))) throw new AuthError(401, "bad_challenge");
  const credentialId = typeof response?.id === "string" ? response.id : null;
  const [identity] = credentialId
    ? await db.select().from(userIdentities).where(and(eq(userIdentities.credentialId, credentialId), eq(userIdentities.method, "passkey")))
    : [];
  if (!identity || (userId && identity.userId !== userId)) throw new AuthError(401, "bad_passkey");
  let result;
  try {
    result = await verifyAuthenticationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: env.passkeyOrigins,
      expectedRPID: env.passkeyRpId,
      requireUserVerification: true,
      credential: { id: identity.credentialId, publicKey: Buffer.from(identity.publicKey, "base64url"), counter: identity.counter ?? 0, transports: identity.transports ?? undefined },
    });
  } catch {
    throw new AuthError(401, "bad_passkey");
  }
  if (!result.verified) throw new AuthError(401, "bad_passkey");
  await db
    .update(userIdentities)
    .set({ counter: result.authenticationInfo.newCounter, lastUsedAt: new Date() })
    .where(eq(userIdentities.id, identity.id));
  return { userId: identity.userId };
}
