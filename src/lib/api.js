import { Capacitor, registerPlugin } from "@capacitor/core";
import { BRAND } from "../../shared/brand.js";
import { toPage, toServer } from "./media.js";
import { setAppRequest } from "./core.js";
import { afterGoBack, cleanLast, keptAfterEnd, keptAfterSignIn, lastAfterSignIn, lastFromAccount, previousOf, readStored, refusalOf, storedShape } from "./keptSession.js";
// Every call to the site's own API goes through here: JSON in, JSON out, and the header the server
// requires on writes.
//
// Signing in (ACCOUNTS.md section 2) lands on a device with a session: a 1-hour access token sent as
// a bearer header, and a 60-day refresh token swapped for a new pair when the access token runs out
// (server/auth/tokens.js; a lost answer is given again). One refresh at a time,
// and a request that met a 401 is tried once more after it.
//
// Where the session lives: inside the iPhone app, in the Keychain (AuthPlugin: app-only, this device
// only), read back when the app starts; on the website, in sessionStorage for now (the web's
// HttpOnly cookie comes with the web version, phase 11).
//
// Inside the iPhone app the site is bundled into the app itself and runs on capacitor://localhost;
// there the API lives at https://ilov3u.love.
//
// Files (phase 4b): the server keeps a sealed file as `media:<item id>`. Every response's references
// become the address the app opens them at, and every request body's addresses go back to
// references (lib/media.js), so the features handle files as plain links, as they always did.


export class ApiError extends Error {
  constructor(status, body) {
    super(body?.message ?? `Request failed (${status})`);
    this.status = status;
    this.code = body?.error ?? "unknown";
    this.body = body;
  }
}

// VITE_API_ORIGIN lets a test build of the bundle talk to a local server from another port.
export const API_ORIGIN =
  import.meta.env.VITE_API_ORIGIN || (typeof location !== "undefined" && location.protocol === "capacitor:" ? BRAND.siteUrl : "");
/** True inside the bundled iPhone app (and test builds of it): bearer tokens, absolute API links. */
export const isBundledApp = Boolean(API_ORIGIN);

const TOKENS = "ilov3u:session";
// The app's Keychain (ios/App/App/AuthPlugin.swift). Never returned from an async function or
// awaited itself: a Capacitor plugin object answers every property, `then` included.
const keychain = typeof window !== "undefined" && Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("AppAuth") ? registerPlugin("AppAuth") : null;
/** The AppAuth plugin (registered once, here; lib/auth.js uses it too), or null off the phone. */
export const appAuthPlugin = () => keychain;

const usable = (value) => (value?.accessToken && typeof value.accessToken === "string" ? value : null);
let tokens = null;
// #359: a session set aside (lib/keptSession.js): one that ran out, kept for its person's next
// sign-in (it carries on as the same device), or a paused one someone else signed in over (#354's
// question decides). Kept in the same Keychain item as the session.
let kept = null;
// Request 559: how this phone's person last signed in (lib/keptSession.js cleanLast), in the same item.
let last = null;
if (!keychain) {
  try {
    const stored = readStored(JSON.parse(sessionStorage.getItem(TOKENS) ?? "null"));
    tokens = usable(stored.tokens);
    kept = stored.kept;
    last = stored.last;
  } catch {
    tokens = null;
  }
}

// The app reads its session from the Keychain once, before its first request.
let restoring = null;
/** Resolves once the stored session (if any) is back in memory. */
export function restoreSession() {
  restoring ??= keychain
    ? keychain
        .sessionRead()
        .then(({ session }) => {
          const stored = readStored(session);
          if (!tokens) tokens = usable(stored.tokens);
          if (!kept) kept = stored.kept;
          if (!last) last = stored.last;
        })
        .catch(() => {})
    : Promise.resolve();
  return restoring;
}
restoreSession();

/** This device's session: { accessToken, refreshToken, deviceId, userId } or null. */
export const sessionTokens = () => tokens;
/** The access token (the core and the few raw fetches need it). */
export const appToken = () => tokens?.accessToken ?? null;
/** The server's id for this device (this session's), or null when signed out. */
export const sessionDevice = () => tokens?.deviceId ?? null;

// Why the last session ended without the person signing out: "revoked" (signed out from another
// device, or the account deleted), "suspended" (moderation paused the
// account and erased its phones: act.mjs suspend --erase), "expired", or null. The sign-in
// screen words it calmly (src/shared/opening/AppSignIn.jsx).
let ended = null;
/** Why the session ended on its own, or null. */
export const sessionEndReason = () => ended;
// Whose session that was (its user id), for erasing what the phone kept for them.
let endedFor = null;
/** The person whose session ended on its own, or null. */
export const sessionEndedFor = () => endedFor;

// #352: moderation paused the account (a suspension without --erase). Nothing ends: the phone keeps
// its tokens and everything it holds, shows our words (AppSignIn.jsx) and nothing of the couple's
// (lib/native.js hides the widgets and the rest), and every request first asks again whether it's
// lifted, at most every PAUSED_ASK_MS. Once it is, the refresh goes through and the phone carries
// on as the same device. `tokens.paused` keeps it across launches; the words come with each answer.
let paused = null;
let pausedAskedAt = 0;
export const PAUSED_ASK_MS = 15_000;
/** While the account is paused: { message, notices } (empty until the server has answered). */
export const sessionPaused = () => paused ?? (tokens?.paused ? { message: null, notices: [] } : null);
const pausedListeners = new Set();
/** Called with { message, notices } each time the server says the account is still paused. */
export function onSessionPaused(listener) {
  pausedListeners.add(listener);
  return () => pausedListeners.delete(listener);
}
function pauseSession(data) {
  paused = { message: typeof data?.message === "string" ? data.message : null, notices: Array.isArray(data?.notices) ? data.notices : [] };
  if (tokens && !tokens.paused) {
    tokens = { ...tokens, paused: true };
    persist();
  }
  for (const listener of pausedListeners) listener(paused);
}

// Keychain writes, one after another, so a quick refresh and sign-out can't land out of order. What's
// written is the session and what's set aside with it (keptSession.js storedShape).
let writing = Promise.resolve();
function persist(session = tokens, aside = kept) {
  const value = storedShape(session, aside, last);
  if (keychain) {
    writing = writing.then(() => (value ? keychain.sessionWrite({ session: value }) : keychain.sessionClear())).catch(() => {});
    return;
  }
  try {
    if (value) sessionStorage.setItem(TOKENS, JSON.stringify(value));
    else sessionStorage.removeItem(TOKENS);
  } catch {
    // Storage unavailable: the tokens still live in memory until the app closes.
  }
}

const sessionOf = (value) =>
  value?.accessToken
    ? {
        accessToken: value.accessToken,
        refreshToken: value.refreshToken,
        deviceId: value.deviceId ?? tokens?.deviceId ?? null,
        userId: value.userId ?? tokens?.userId ?? null,
        accessExpiresAt: value.accessExpiresAt ?? null,
      }
    : null;

/** Keeps a sign-in's or refresh's answer ({ accessToken, refreshToken, deviceId, userId }); null forgets it. */
export function setSessionTokens(value, { reason = null } = {}) {
  const before = tokens;
  paused = null;
  tokens = sessionOf(value);
  ended = tokens ? null : reason;
  endedFor = tokens ? null : (before?.userId ?? endedFor);
  kept = tokens ? keptAfterSignIn(kept, before, tokens) : keptAfterEnd(kept, before, reason);
  persist();
  for (const listener of listeners) listener(tokens, ended);
  return writing;
}

/** How this phone's person last signed in ({ method, userId, passkey?, safety? }), or null; known once restoreSession is done. */
export const lastSignIn = () => last;
function keepLast(next) {
  const clean = cleanLast(next);
  if (JSON.stringify(clean) !== JSON.stringify(last)) {
    last = clean;
    persist();
  }
  return writing;
}
/** Request 559: a sign-in that worked, for "welcome back" next time. */
export const rememberSignIn = (how) => keepLast(lastAfterSignIn(last, how));
/** The same for a phone signed in before this was kept: from GET /account's `signIn`. */
export const rememberWayIn = (userId, signIn) => keepLast(lastFromAccount(last, userId, signIn) ?? last);
/** The safety code's digits as this phone knows them (lib/ownCard.js safetySettled). */
export const rememberSafety = (userId, safety) => (last?.userId === userId ? keepLast({ ...last, safety }) : writing);
/** A deleted account's goes. */
export const forgetLastSignIn = () => keepLast(null);

/** #359 2b: the refresh token of the session set aside, sent back with a sign-in (lib/auth.js). */
export const previousSession = () => previousOf(kept);

/**
 * #354 "go back" (lib/session.js goBackFromSignIn): the new sign-in's session is forgotten and what
 * was set aside comes back: a paused session is the phone's again; one that ran out stays set aside
 * for its person's next sign-in.
 */
export function putBackKeptSession() {
  const back = afterGoBack(kept);
  paused = null;
  tokens = usable(back.tokens);
  kept = back.kept;
  ended = null;
  persist();
  for (const listener of listeners) listener(tokens, ended);
  return writing;
}

/** "erase it and carry on" (#354): what was set aside for whoever was here before goes with their store. */
export function forgetKeptSession() {
  if (!kept) return writing;
  kept = null;
  persist();
  return writing;
}
const listeners = new Set();
/** Called with the new tokens (and why they ended) whenever they change. */
export function onSessionTokens(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Whether the access token runs out within `withinMs` (the core refreshes before its own requests). */
export const accessExpiring = (withinMs = 120_000, now = Date.now()) => {
  const at = Date.parse(tokens?.accessExpiresAt ?? "");
  return Number.isFinite(at) && at - now < withinMs;
};

/** The full address of an API path, for the few places that can't use `api()`. */
export const apiUrl = (path) => `${API_ORIGIN}/api${path}`;

/** Headers that sign a request in: the bearer token and this device. */
export const authHeaders = () => (tokens?.accessToken ? { Authorization: `Bearer ${tokens.accessToken}`, ...(tokens.deviceId ? { "x-ilov3u-device": tokens.deviceId } : {}) } : {});

// One refresh at a time: every request that met the expired token waits for the same one.
let refreshing = null;
/** Swaps the refresh token for new tokens; false (and the session forgotten) when it's refused. */
export async function refresh() {
  await restoreSession();
  const refreshToken = tokens?.refreshToken;
  if (!refreshToken) return false;
  // A paused account is asked about again only every PAUSED_ASK_MS (a fresh launch asks at once).
  if (!refreshing && tokens?.paused && paused && Date.now() - pausedAskedAt < PAUSED_ASK_MS) return false;
  if (tokens?.paused) pausedAskedAt = Date.now();
  refreshing ??= fetch(apiUrl("/auth/refresh"), {
    method: "POST",
    credentials: "omit",
    headers: { Accept: "application/json", "Content-Type": "application/json", "x-ilov3u": "1" },
    body: JSON.stringify({ refreshToken }),
  })
    .then(async (response) => {
      const data = await response.json().catch(() => null);
      // A refused refresh (ran out, or the device signed out) ends this device's session.
      // #359 2a: only our own answer (keptSession.js refusalOf); a 401 or 403 from anything in
      // between is no connection: nothing ends and nothing is erased.
      const refusal = response.ok ? null : refusalOf(response.status, data);
      if (response.ok) {
        // Signed out, or someone else in, while it was on its way: this answer is nobody's any more.
        const stillHere = () => tokens?.refreshToken === refreshToken;
        if (!stillHere()) return Boolean(tokens);
        // Request 559: in the Keychain before anything uses them. Once a new one is used the server takes
        // the old one for a copy, so an app closed in between has to find the new ones.
        const next = sessionOf(data);
        persist(next, keptAfterSignIn(kept, tokens, next));
        await writing;
        if (!stillHere()) {
          persist();
          return Boolean(tokens);
        }
        setSessionTokens(data);
      }
      // #352: paused, not ended: the token and everything this phone holds stay.
      else if (refusal === "paused") pauseSession(data);
      else if (refusal) {
        // #344 B4 (finding 8): an erase (suspend --erase): the sign-in screen says so itself.
        const reason = refusal;
        setSessionTokens(null, { reason });
        // The erase doesn't wait for a screen to notice (main.jsx hands it to lib/session.js): a
        // paused phone shows nothing of the session, and a fresh launch may not have it yet (#352).
        if (reason !== "expired" && typeof window !== "undefined") window.dispatchEvent(new Event("ilov3u:session-ended"));
      }
      return response.ok;
    })
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

// The site's pages are anyone's to read (server/app.js: GET /pages and /pages/<name>/text). They go
// without the session and never wait for a pause (#359, the lists/113 run: a paused phone's sign-in
// said "test version" though the pages were published, and couldn't open the help page its words name).
const PUBLIC_PATH = /^\/pages(\/(privacy|terms|support)\/text)?$/;
/** Whether `path` is one of the site's public pages, read without a session. */
export const isPublicPath = (path) => PUBLIC_PATH.test(path);

export async function api(path, { method = "GET", body, signal, keepalive } = {}, retried = false) {
  await restoreSession();
  const open = method === "GET" && isPublicPath(path);
  // #352: while paused, a request first asks whether it's lifted; it goes only once it is.
  if (!open && tokens?.paused && !path.startsWith("/auth/") && !(await refresh())) throw new ApiError(401, { error: "signed_out", paused: Boolean(sessionPaused()) });
  // request 445 A1: the token this request goes with. A refresh ends it at once (the server rotates the
  // session), so a request that met a 401 after another one already refreshed only goes again with
  // the new token: refreshing once more would end that one too (the lists/142 burst: four sessions in
  // a second, and every request in flight refused).
  const sentWith = tokens?.accessToken ?? null;
  const response = await fetch(apiUrl(path), {
    method,
    signal,
    // Goes through even as the page is put away (a few words only: lib/presence.js).
    ...(keepalive ? { keepalive } : {}),
    credentials: "omit",
    headers: {
      Accept: "application/json",
      ...(open ? {} : authHeaders()),
      ...(method !== "GET" ? { "Content-Type": "application/json", "x-ilov3u": "1" } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(toServer(body)),
  });

  const data = toPage(await response.json().catch(() => null));
  // The access token ran out: one refresh, then the same request again.
  if (!open && response.status === 401 && !retried && tokens?.refreshToken && !path.startsWith("/auth/")) {
    if (refreshing) await refreshing;
    if (tokens?.accessToken && tokens.accessToken !== sentWith) return api(path, { method, body, signal, keepalive }, true);
    if (await refresh()) return api(path, { method, body, signal, keepalive }, true);
  }
  if (!response.ok) throw new ApiError(response.status, data);
  return data;
}

// The core's pairing and linking calls go through this same `api` (lib/core.js).
setAppRequest(api);
