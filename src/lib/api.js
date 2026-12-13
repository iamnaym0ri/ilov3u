import { Capacitor, registerPlugin } from "@capacitor/core";
import { BRAND } from "../../shared/brand.js";
import { toPage, toServer } from "./media.js";
import { setAppRequest } from "./core.js";
// Every call to the site's own API goes through here: JSON in, JSON out, and the header the server
// requires on writes.
//
// Signing in (ACCOUNTS.md section 2) lands on a device with a session: a 1-hour access token sent as
// a bearer header, and a 60-day refresh token swapped for a new pair when the access token runs out
// (server/auth/tokens.js; using a refresh token twice signs the device out). One refresh at a time,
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
if (!keychain) {
  try {
    tokens = usable(JSON.parse(sessionStorage.getItem(TOKENS) ?? "null"));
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
          if (!tokens) tokens = usable(session);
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
// device, the account deleted, or a refresh token used twice), "suspended" (moderation paused the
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
    persist(tokens);
  }
  for (const listener of pausedListeners) listener(paused);
}

// Keychain writes, one after another, so a quick refresh and sign-out can't land out of order.
let writing = Promise.resolve();
function persist(value) {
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

/** Keeps a sign-in's or refresh's answer ({ accessToken, refreshToken, deviceId, userId }); null forgets it. */
export function setSessionTokens(value, { reason = null } = {}) {
  const before = tokens;
  paused = null;
  tokens = value?.accessToken
    ? {
        accessToken: value.accessToken,
        refreshToken: value.refreshToken,
        deviceId: value.deviceId ?? tokens?.deviceId ?? null,
        userId: value.userId ?? tokens?.userId ?? null,
        accessExpiresAt: value.accessExpiresAt ?? null,
      }
    : null;
  ended = tokens ? null : reason;
  endedFor = tokens ? null : (before?.userId ?? endedFor);
  persist(tokens);
  for (const listener of listeners) listener(tokens, ended);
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
      // A refused refresh (expired, reused, or the device signed out) ends this device's session.
      if (response.ok) setSessionTokens(data);
      // #352: paused, not ended: the token and everything this phone holds stay.
      else if (response.status === 403 && data?.error === "account_suspended") pauseSession(data);
      else if (response.status === 401 || response.status === 403) {
        // #344 B4 (finding 8): an erase (suspend --erase): the sign-in screen says so itself.
        const reason = data?.expired ? "expired" : data?.revoked && data?.suspended ? "suspended" : "revoked";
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

export async function api(path, { method = "GET", body, signal } = {}, retried = false) {
  await restoreSession();
  // #352: while paused, a request first asks whether it's lifted; it goes only once it is.
  if (tokens?.paused && !path.startsWith("/auth/") && !(await refresh())) throw new ApiError(401, { error: "signed_out", paused: Boolean(sessionPaused()) });
  const response = await fetch(apiUrl(path), {
    method,
    signal,
    credentials: "omit",
    headers: {
      Accept: "application/json",
      ...authHeaders(),
      ...(method !== "GET" ? { "Content-Type": "application/json", "x-ilov3u": "1" } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(toServer(body)),
  });

  const data = toPage(await response.json().catch(() => null));
  // The access token ran out: one refresh, then the same request again.
  if (response.status === 401 && !retried && tokens?.refreshToken && !path.startsWith("/auth/")) {
    if (await refresh()) return api(path, { method, body, signal }, true);
  }
  if (!response.ok) throw new ApiError(response.status, data);
  return data;
}

// The core's pairing and linking calls go through this same `api` (lib/core.js).
setAppRequest(api);
