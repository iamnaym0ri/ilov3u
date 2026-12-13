// Sign in with Apple (ACCOUNTS.md section 1), with node:crypto only: no JOSE library.
//
// - The app asks for a nonce (POST /auth/apple/nonce), puts its SHA-256 (hex) into the Apple ID
//   request, and sends Apple's identity token back. The token's `nonce` claim is that hash, and
//   it must match a nonce this server issued in the last 5 minutes and hasn't seen used.
// - The identity token is an RS256 JWT, checked against Apple's published key set (cached for a
//   day, fetched again for an unknown key id at most every 5 minutes): issuer, audience (our
//   bundle id, or the web's Services ID later), expiry.
// - Server-to-server notifications (POST /auth/apple/notifications) are JWTs signed the same way.
// - Deletion revokes the person's Apple token: a fresh authorization code is swapped for a refresh
//   token and revoked at once, both with a `client_secret` JWT (ES256) made from the Sign in with
//   Apple key in config. No Apple token is stored.

import { createHash, createHmac, createPrivateKey, createPublicKey, randomBytes, sign, verify } from "node:crypto";
import { storeChallenge, useChallenge } from "./challenges.js";
import { env } from "../env.js";
import { AuthError } from "./tokens.js";

export const APPLE_ISSUER = "https://appleid.apple.com";
const KEYS_URL = "https://appleid.apple.com/auth/keys";
const TOKEN_URL = "https://appleid.apple.com/auth/token";
const REVOKE_URL = "https://appleid.apple.com/auth/revoke";
const KEYS_TTL_MS = 24 * 3600 * 1000;
const KEYS_RETRY_MS = 5 * 60 * 1000;
// Clock skew allowed on exp and iat.
const LEEWAY_SECONDS = 60;

// Swappable for the tests (a local key set and a fake Apple): { fetch, now }.
let io = { fetch: (...args) => globalThis.fetch(...args), now: () => new Date() };
export function setAppleIo(next) {
  io = { ...io, ...next };
  keyCache = { at: 0, tried: 0, keys: new Map() };
}

const b64url = (value) => Buffer.from(value).toString("base64url");
const sha256hex = (value) => createHash("sha256").update(value).digest("hex");

/** The keyed hash of an Apple `sub` that blocks keep (owner's call: it outlives the account). */
export const subHash = (sub) => createHmac("sha256", env.subHashSecret).update(`apple-sub:${sub}`).digest("base64url");

// ---------- The nonce ----------

/** A nonce for the app's Apple ID request. The app sends Apple its SHA-256 (hex). */
export async function appleNonce(db) {
  const nonce = randomBytes(32).toString("base64url");
  // Stored under the hash Apple will echo back in the token.
  await storeChallenge(db, "apple", sha256hex(nonce));
  return nonce;
}

// ---------- Apple's key set ----------

let keyCache = { at: 0, tried: 0, keys: new Map() };

async function fetchKeys() {
  const response = await io.fetch(KEYS_URL, { headers: { accept: "application/json" } });
  if (!response.ok) throw new AuthError(503, "apple_unavailable");
  const body = await response.json();
  const keys = new Map();
  for (const jwk of body?.keys ?? []) {
    if (jwk.kty !== "RSA" || !jwk.kid || (jwk.alg && jwk.alg !== "RS256") || (jwk.use && jwk.use !== "sig")) continue;
    try {
      keys.set(jwk.kid, createPublicKey({ key: { kty: jwk.kty, n: jwk.n, e: jwk.e }, format: "jwk" }));
    } catch {
      // A key we can't read is skipped.
    }
  }
  const now = io.now().getTime();
  keyCache = { at: now, tried: now, keys };
}

async function appleKey(kid) {
  const now = io.now().getTime();
  if (!keyCache.at || now - keyCache.at > KEYS_TTL_MS) await fetchKeys();
  else if (!keyCache.keys.has(kid) && now - keyCache.tried > KEYS_RETRY_MS) {
    keyCache.tried = now;
    await fetchKeys();
  }
  return keyCache.keys.get(kid) ?? null;
}

// ---------- JWTs ----------

function decode(jwt) {
  if (typeof jwt !== "string" || jwt.length > 8192) return null;
  const parts = jwt.split(".");
  if (parts.length !== 3) return null;
  try {
    const header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
    const claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    return { header, claims, signed: `${parts[0]}.${parts[1]}`, signature: Buffer.from(parts[2], "base64url") };
  } catch {
    return null;
  }
}

/** Checks an Apple-signed JWT's signature, issuer, audience and times; returns its claims. */
export async function verifyAppleJwt(jwt, { audiences = env.appleClientIds } = {}) {
  const token = decode(jwt);
  if (!token || token.header.alg !== "RS256" || typeof token.header.kid !== "string") throw new AuthError(401, "bad_token");
  const key = await appleKey(token.header.kid);
  if (!key || !verify("RSA-SHA256", Buffer.from(token.signed), key, token.signature)) throw new AuthError(401, "bad_token");
  const { claims } = token;
  const now = Math.floor(io.now().getTime() / 1000);
  if (claims.iss !== APPLE_ISSUER) throw new AuthError(401, "bad_token");
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!aud.some((a) => audiences.includes(a))) throw new AuthError(401, "bad_token");
  if (typeof claims.exp !== "number" || claims.exp + LEEWAY_SECONDS < now) throw new AuthError(401, "expired_token");
  if (typeof claims.iat === "number" && claims.iat - LEEWAY_SECONDS > now) throw new AuthError(401, "bad_token");
  return claims;
}

/**
 * Checks an identity token from the app, nonce included (used up). Returns Apple's `sub` and the
 * token's audience (`aud`: the sign-up gate, auth/signupGate.js, makes a new account only for the
 * app's own bundle id while the legal pages are unpublished).
 */
export async function verifyIdentityToken(db, identityToken) {
  const claims = await verifyAppleJwt(identityToken);
  if (typeof claims.sub !== "string" || !claims.sub || claims.sub.length > 255) throw new AuthError(401, "bad_token");
  if (!(await useChallenge(db, "apple", String(claims.nonce ?? "")))) throw new AuthError(401, "bad_nonce");
  return { sub: claims.sub, aud: claims.aud };
}

/**
 * Apple's server-to-server notification: { type, sub } for consent-revoked, account-delete and the
 * email events (which we ignore: we keep no email).
 */
export async function readNotification(payload) {
  const claims = await verifyAppleJwt(payload);
  let events = claims.events;
  if (typeof events === "string") {
    try {
      events = JSON.parse(events);
    } catch {
      throw new AuthError(400, "bad_event");
    }
  }
  if (!events || typeof events.type !== "string" || typeof events.sub !== "string") throw new AuthError(400, "bad_event");
  return { type: events.type, sub: events.sub };
}

// ---------- client_secret and the revoke ----------

/** Whether the Sign in with Apple key is configured (team id, key id, the key, a client id). */
export const appleRevokeConfigured = () => Boolean(env.appleTeamId && env.appleKeyId && env.applePrivateKey && env.appleClientIds.length);

/** The `client_secret` JWT Apple's token and revoke endpoints take: ES256, 5 minutes. */
export function clientSecret({ clientId = env.appleClientIds[0], now = io.now() } = {}) {
  if (!appleRevokeConfigured()) throw new AuthError(503, "apple_not_configured");
  const iat = Math.floor(now.getTime() / 1000);
  const header = b64url(JSON.stringify({ alg: "ES256", kid: env.appleKeyId }));
  const claims = b64url(JSON.stringify({ iss: env.appleTeamId, iat, exp: iat + 300, aud: APPLE_ISSUER, sub: clientId }));
  const key = createPrivateKey(env.applePrivateKey.replace(/\\n/g, "\n"));
  const signature = sign("sha256", Buffer.from(`${header}.${claims}`), { key, dsaEncoding: "ieee-p1363" });
  return `${header}.${claims}.${signature.toString("base64url")}`;
}

async function post(url, form) {
  return io.fetch(url, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(form).toString() });
}

/**
 * Revokes the person's Apple authorization (deletion, step 4): the fresh code becomes a refresh
 * token, which is revoked at once. Throws if Apple says no.
 */
export async function revokeWithCode(authorizationCode, { clientId = env.appleClientIds[0] } = {}) {
  if (typeof authorizationCode !== "string" || !authorizationCode || authorizationCode.length > 1024) throw new AuthError(400, "bad_code");
  const secret = clientSecret({ clientId });
  const swapped = await post(TOKEN_URL, { client_id: clientId, client_secret: secret, code: authorizationCode, grant_type: "authorization_code" });
  if (!swapped.ok) throw new AuthError(502, "apple_refused");
  const { refresh_token: refreshToken, access_token: accessToken } = await swapped.json();
  const token = refreshToken ?? accessToken;
  if (!token) throw new AuthError(502, "apple_refused");
  const revoked = await post(REVOKE_URL, { client_id: clientId, client_secret: secret, token, token_type_hint: refreshToken ? "refresh_token" : "access_token" });
  if (!revoked.ok) throw new AuthError(502, "apple_refused");
  return true;
}
