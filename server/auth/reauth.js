// A fresh sign-in (ACCOUNTS.md section 7): the same Apple ID or one of this account's passkeys,
// just now. Deletion asks for one, and so does starting over (owner's call, phase 3e). Freshness is
// the challenge's: the Apple nonce and the passkey challenge are this server's, single use, and
// live 5 minutes (auth/challenges.js).

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { schema } from "../db/client.js";
import { env } from "../env.js";
import { verifyIdentityToken } from "./apple.js";
import { verifyAuthentication } from "./passkeys.js";
import { AuthError } from "./tokens.js";
import { forgetChallenge, storeChallenge } from "./challenges.js";

/** The challenge a fresh sign-in leaves for this device's start over (routes/account.js, routes/delivery.js). */
export const START_OVER = "start-over";

/**
 * Lets `deviceId` start over once within 5 minutes (replacing an earlier grant of its own). The core's
 * PUT /mls/account-key { startOver } uses it up (useChallenge(db, START_OVER, deviceId, { userId })).
 */
export async function grantStartOver(db, userId, deviceId, { now = new Date() } = {}) {
  await forgetChallenge(db, START_OVER, deviceId);
  await storeChallenge(db, START_OVER, deviceId, { userId, now });
}

/** The body that carries the proof: an Apple sign-in, a passkey assertion, or (development and the tests) `dev`. */
export const freshSignInBody = z
  .object({
    apple: z.object({ identityToken: z.string().min(20).max(8192), authorizationCode: z.string().min(1).max(1024) }).strict().optional(),
    passkey: z.object({}).passthrough().optional(),
    // Development and the tests only: accounts made by the dev sign-in have no Apple ID or passkey.
    dev: z.literal(true).optional(),
  })
  .strict();

/**
 * Checks the proof for `userId`. Returns { appleCode } (Apple's authorization code, for deletion's
 * revoke; null otherwise). Throws AuthError: 401 reauth_required without a proof, 403 wrong_account
 * for another Apple ID, 401 bad_nonce / bad_challenge / bad_passkey for a stale or foreign one.
 */
export async function freshSignIn(db, userId, proof) {
  if (proof.apple) {
    const { sub } = await verifyIdentityToken(db, proof.apple.identityToken);
    const [mine] = await db.select({ id: schema.userIdentities.id }).from(schema.userIdentities).where(and(eq(schema.userIdentities.userId, userId), eq(schema.userIdentities.appleSub, sub)));
    if (!mine) throw new AuthError(403, "wrong_account");
    return { appleCode: proof.apple.authorizationCode };
  }
  if (proof.passkey) {
    await verifyAuthentication(db, proof.passkey, { userId });
    return { appleCode: null };
  }
  if (proof.dev && env.devTools) return { appleCode: null };
  throw new AuthError(401, "reauth_required");
}
