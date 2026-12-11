// Signing in for the tests. A device and a session go straight into the database, the way every
// sign-in route ends (server/auth/tokens.js), so a test in production mode (where the dev test
// sign-in answers 404) still signs in the way the server checks: a bearer access token.
//
// The server's modules load on first use, after a test file has set its environment.

import "./test-env.mjs";
const SEATS = { a: "a", b: "b", partnerA: "a", partnerB: "b" };

/**
 * Signs `who` in on a new device of `platform`: a seat of the development space ("a" or "b"; the
 * tests' "partnerA" and "partnerB" are the same two) or a user id. Returns the Authorization
 * header's value (`auth`), plus the user, the device and the tokens.
 */
export async function signIn(who, { platform = "web", label = "test", db = null } = {}) {
  const [{ deviceForSignIn, startSession }, { SEEDED_USERS }, { getDb }] = await Promise.all([
    import("../../server/auth/tokens.js"),
    import("../../server/db/seed.js"),
    import("../../server/db/client.js"),
  ]);
  const handle = db ?? (await getDb());
  const userId = SEATS[who] ? SEEDED_USERS[SEATS[who]] : who;
  const deviceId = await deviceForSignIn(handle, userId, { platform, label });
  const session = await startSession(handle, userId, deviceId);
  return { userId, deviceId, auth: `Bearer ${session.accessToken}`, accessToken: session.accessToken, refreshToken: session.refreshToken };
}

/** Just the Authorization header's value for `who` (see signIn). */
export const bearer = async (who, options) => (await signIn(who, options)).auth;
