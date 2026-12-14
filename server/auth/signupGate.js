// The sign-up gate (lists/104, owner seq 320): while the legal pages can't be read (production with
// any of the seven LEGAL_* values unset, so /privacy and /terms answer 503), a stranger can't make an
// account. Until the App Store release the only way to get the app is TestFlight, and the release
// can't happen without the pages, so the gate only has to stop everyone who isn't in our app: the
// website and direct calls to the server.
//
// - Existing accounts sign in as before, with any method; adding a passkey to one still works.
// - A new account with Apple: only when the identity token's audience is exactly the app's bundle id.
//   Apple issues that only to an app signed by our team; a web Services ID in APPLE_CLIENT_IDS isn't
//   enough.
// - A new account with a passkey: refused. The website can make one too, and the server can't tell
//   the two apart. Except through the door below: SIGNUP_PASSKEY_UNTIL (#408), for a second test
//   account, open at most 24 hours at a time.
// - Refused: 403 { error: "signup_closed", message: "sign-up opens soon ♡" }, before anything is
//   stored (no user, identity, device, session, challenge or passkey).
// - All seven values set: the pages publish and the gate opens by itself, with no new build.
//   Development and the tests skip it (only production has it).

import { env } from "../env.js";
import { legalIssues } from "../configuration.js";
import { BRAND } from "../../shared/brand.js";
import { AuthError } from "./tokens.js";

export const SIGNUP_CLOSED = "signup_closed";
export const SIGNUP_CLOSED_MESSAGE = "sign-up opens soon ♡";

/** Whether new accounts are limited right now (production, and a legal page can't be read). */
export const signupClosed = (config = env) => Boolean(config.isProd && legalIssues(config).length);

/** The identity token's audience is the app's own bundle id, exactly (one string, no list). */
export const fromTheApp = (aud) => typeof aud === "string" && aud === BRAND.bundleId;

/** The longest the passkey door may stand open ahead of now. */
export const PASSKEY_DOOR_MAX_MS = 24 * 60 * 60 * 1000;

/**
 * #408 2: the door for a second test account (SIGNUP_PASSKEY_UNTIL, an ISO time). Open while now is
 * before it and it is at most 24 hours ahead; missing, unreadable, past or further ahead = closed.
 */
export function passkeyDoorOpen(config = env, now = Date.now()) {
  const until = Date.parse(config.signupPasskeyUntil ?? "");
  return Number.isFinite(until) && until > now && until - now <= PASSKEY_DOOR_MAX_MS;
}

/** May this sign-in make a new account? `method` is "apple" (with the token's `aud`) or "passkey". */
export function mayMakeAccount(method, { aud = null, config = env, now = Date.now() } = {}) {
  if (!signupClosed(config)) return true;
  if (method === "passkey") return passkeyDoorOpen(config, now);
  return method === "apple" && fromTheApp(aud);
}

/** The one refusal. */
export const signupClosedError = () => new AuthError(403, SIGNUP_CLOSED, { message: SIGNUP_CLOSED_MESSAGE });
