// #359: a returning person loses nothing. lib/api.js keeps the session; these are its decisions,
// with no imports, so the tests read this file as it is (scripts/test-returning.mjs).
//
// 2a: only our own answer may erase. A refused refresh erases what the phone keeps only when the
// server itself said so, in its own JSON ({ error: "signed_out" }, server/auth/tokens.js): a 401 or
// 403 from anything in between (a proxy's page, an outage, a captive network) is no connection, and
// nothing ends.
//
// 2b: the same person carries on as the same device. When a session runs out (60 days away), the
// phone keeps it, set aside: the next sign-in sends its refresh token back (`previous`), and the
// server lets the sign-in carry on as that device when it's the same person's own live one
// (deviceForSignIn). When someone else signs in over a paused session (#352) or one that ran out,
// that one stays set aside too, until the gate's question is answered (#354): "go back" puts it back,
// "erase it and carry on" lets it go with the store.

/**
 * What a refused refresh means: "paused" (#352: the account is suspended; nothing ends), "expired"
 * (ran out: the phone keeps its store), "suspended" (suspend --erase) or "revoked" (signed out from
 * elsewhere, the account deleted): both erase. A token used twice reads as "expired" (request 559). null: not our answer, so it's
 * treated as no connection.
 */
export function refusalOf(status, data) {
  if (status === 403 && data?.error === "account_suspended") return "paused";
  if ((status === 401 || status === 403) && data?.error === "signed_out") return data.expired ? "expired" : data.revoked && data.suspended ? "suspended" : "revoked";
  return null;
}

const isSession = (value) => Boolean(value && typeof value.refreshToken === "string" && value.refreshToken && typeof value.userId === "string" && value.userId);

/** The session as it's set aside: the fields a later sign-in or "go back" needs, nothing else. */
function setAside(session, { ranOut = false } = {}) {
  if (!isSession(session)) return null;
  const { accessToken = "", refreshToken, deviceId = null, userId, accessExpiresAt = null, paused = false } = session;
  return { accessToken, refreshToken, deviceId, userId, accessExpiresAt, ...(paused ? { paused: true } : {}), ...(ranOut ? { ranOut: true } : {}) };
}

/** What stays set aside when the session ends with `reason` ("expired" and "signout" keep it; nothing else does). */
export function keptAfterEnd(kept, before, reason) {
  // request 445 A1: signing out on purpose ("signout") sets the session aside as one that ran out: the
  // next sign-in on this phone carries on as the same device, in the same space.
  if (reason === "expired" || reason === "signout") return setAside(before, { ranOut: true }) ?? kept;
  // An erase (revoked, suspended) of the person whose session this was takes what was set aside for
  // them too; one set aside for somebody else stays for the question.
  if ((reason === "revoked" || reason === "suspended") && kept?.userId && kept.userId === before?.userId) return null;
  return kept;
}

/**
 * What stays set aside after a sign-in or a refresh lands `after` over `before`: the same person's
 * goes (they're back; the server carried on as the device when it could); somebody else's stays,
 * and a paused or live session of another person is set aside now.
 */
export function keptAfterSignIn(kept, before, after) {
  const who = after?.userId ?? null;
  if (kept && kept.userId === who) return null;
  if (kept) return kept;
  if (isSession(before) && who && before.userId !== who) return setAside(before);
  return null;
}

/** The refresh token a sign-in sends back as `previous` (null when nothing is set aside). */
export const previousOf = (kept) => (isSession(kept) ? kept.refreshToken : null);

/**
 * #354 "go back": a paused session that was set aside is the phone's session again (it keeps asking
 * whether it's lifted); one that ran out stays set aside for its person's next sign-in.
 */
export function afterGoBack(kept) {
  if (!isSession(kept)) return { tokens: null, kept: null };
  if (kept.ranOut) return { tokens: null, kept };
  const { ranOut, ...tokens } = kept;
  return { tokens, kept: null };
}

/**
 * Request 559: how this phone's person last signed in, so coming back is one button: { method: "apple" |
 * "passkey" | "dev", userId, passkey (that passkey's id), safety (the safety code's digits as last shown
 * here: the same again after a restore means nobody's key changed) }. Beside what's set aside in the
 * Keychain: it survives an erase and a reinstall, and goes with a deleted account. Nothing in it is secret.
 */
export function cleanLast(last) {
  if (!last || typeof last !== "object" || !["apple", "passkey", "dev"].includes(last.method) || typeof last.userId !== "string" || !last.userId) return null;
  const { method, userId, passkey, safety } = last;
  return {
    method,
    userId,
    ...(method === "passkey" && typeof passkey === "string" && /^[A-Za-z0-9_-]{8,1400}$/.test(passkey) ? { passkey } : {}),
    ...(typeof safety === "string" && safety && safety.length <= 200 ? { safety } : {}),
  };
}

/** `last` after a sign-in: the same person keeps the digits; somebody else starts over. */
export const lastAfterSignIn = (last, { method, userId, passkey = null }) => cleanLast({ method, userId, passkey, ...(last?.userId === userId ? { safety: last.safety } : {}) });

/**
 * A phone signed in before this was remembered learns it from the account (GET /account `signIn`), when
 * there's only one way in. null: nothing new to keep.
 */
export function lastFromAccount(last, userId, signIn) {
  if (last?.userId === userId && (last.method !== "passkey" || last.passkey)) return null;
  const method = signIn?.apple && !signIn.passkeys ? "apple" : signIn?.passkeys && !signIn.apple ? "passkey" : null;
  if (!method || (last?.userId === userId && last.method === method && !signIn.passkey)) return null;
  return lastAfterSignIn(last, { method, userId, passkey: signIn.passkey });
}

/**
 * What the Keychain item holds: the session, and what's set aside with it. AuthPlugin's SessionVault
 * keeps only an object with an access token string (on every native build an over-the-air bundle may
 * run on), so with no session the access token is "".
 */
export function storedShape(tokens, kept, last = null) {
  const aside = setAside(kept, { ranOut: Boolean(kept?.ranOut) });
  const before = cleanLast(last);
  const beside = { ...(aside ? { kept: aside } : {}), ...(before ? { last: before } : {}) };
  if (tokens) return { ...tokens, ...beside };
  return aside || before ? { accessToken: "", ...beside } : null;
}

/** The Keychain item read back: { tokens (or null: no usable session), kept (or null), last (or null) }. */
export function readStored(stored) {
  if (!stored || typeof stored !== "object") return { tokens: null, kept: null, last: null };
  const { kept, last, ...session } = stored;
  const tokens = session.accessToken && typeof session.accessToken === "string" ? session : null;
  return { tokens, kept: setAside(kept, { ranOut: Boolean(kept?.ranOut) }), last: cleanLast(last) };
}
