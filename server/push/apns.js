import http2 from "node:http2";
import { createPrivateKey, sign as signWith } from "node:crypto";
import { and, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import { schema } from "../db/client.js";
import { personIsActive } from "../db/members.js";
import { env } from "../env.js";
import { tapByKey, tapSound } from "../../shared/taps.js";

// Native notifications for the ilov3u iPhone app, through Apple's push service (ENCRYPTION.md §11):
// Node's own http2 and a provider token (ES256, signed with node:crypto) from the .p8 key, with no
// certificates to renew and no dependencies. A token lives 40 minutes (Apple wants a new one at
// most every 20 and refuses one older than 60). Builds from TestFlight and the App Store use the
// production gateway; a build run straight from Xcode uses the sandbox, which we learn the first
// time production calls its token a BadDeviceToken. A token Apple says is gone (410, Unregistered,
// a BadDeviceToken in both places, DeviceTokenNotForTopic) is cleared from its device.

export function apnsConfigured() {
  return Boolean(env.apnsKey && env.apnsKeyId && env.apnsTeamId && env.apnsBundleId);
}

export const APNS_ORIGINS = Object.freeze({ production: "https://api.push.apple.com", development: "https://api.sandbox.push.apple.com" });
/** The size Apple accepts for an alert's JSON. */
export const APNS_MAX_BYTES = 4096;
/** How long a provider token is used: between Apple's 20-minute floor and its 60-minute limit. */
export const TOKEN_LIFETIME_MS = 40 * 60_000;
const TOKEN_FLOOR_MS = 20 * 60_000;

// What the tests swap: the gateways (a local http2 server), the clock, and the time limits.
export const apnsTransport = { origins: { ...APNS_ORIGINS }, now: () => Date.now(), timeoutMs: 10_000, idleMs: 60_000 };

// ---------- The provider token ----------

const b64url = (value) => Buffer.from(value).toString("base64url");

/** A provider token: ES256 over { alg, kid } . { iss: team id, iat }, the signature in JOSE's r||s form. */
export function providerToken({ key, keyId, teamId, issuedAt }) {
  const head = b64url(JSON.stringify({ alg: "ES256", kid: keyId }));
  const claims = b64url(JSON.stringify({ iss: teamId, iat: Math.floor(issuedAt / 1000) }));
  const signature = signWith("sha256", Buffer.from(`${head}.${claims}`), { key, dsaEncoding: "ieee-p1363" });
  return `${head}.${claims}.${signature.toString("base64url")}`;
}

let tokenCache = null;

function signingKey() {
  return createPrivateKey({ key: env.apnsKey.replace(/\\n/g, "\n"), format: "pem" });
}

/** The token to send now: the cached one until it is 40 minutes old (or the key changes). */
export function currentToken(now = apnsTransport.now()) {
  const id = `${env.apnsTeamId}:${env.apnsKeyId}:${env.apnsKey.length}`;
  if (!tokenCache || tokenCache.id !== id || now - tokenCache.issuedAt >= TOKEN_LIFETIME_MS || now < tokenCache.issuedAt) {
    tokenCache = { id, issuedAt: now, token: providerToken({ key: signingKey(), keyId: env.apnsKeyId, teamId: env.apnsTeamId, issuedAt: now }) };
  }
  return tokenCache.token;
}

/** Apple called the token expired: a new one, unless this one is under 20 minutes old (then it's the clock). */
function renewToken(now = apnsTransport.now()) {
  if (tokenCache && now - tokenCache.issuedAt < TOKEN_FLOOR_MS) return false;
  tokenCache = null;
  return true;
}

/** Forgets the cached token and closes the connections (the tests, and a key change). */
export function resetApns() {
  tokenCache = null;
  for (const [origin, entry] of sessions) {
    clearTimeout(entry.idle);
    entry.session.close();
    sessions.delete(origin);
  }
}

// ---------- One connection per gateway ----------

const sessions = new Map();

function sessionFor(origin) {
  const known = sessions.get(origin);
  if (known && !known.session.closed && !known.session.destroyed) {
    clearTimeout(known.idle);
    known.idle = setTimeout(() => dropSession(origin), apnsTransport.idleMs).unref();
    return known.session;
  }
  const session = http2.connect(origin);
  session.on("error", () => dropSession(origin));
  session.on("goaway", () => dropSession(origin));
  session.on("close", () => sessions.get(origin)?.session === session && sessions.delete(origin));
  session.unref();
  sessions.set(origin, { session, idle: setTimeout(() => dropSession(origin), apnsTransport.idleMs).unref() });
  return session;
}

function dropSession(origin) {
  const entry = sessions.get(origin);
  if (!entry) return;
  sessions.delete(origin);
  clearTimeout(entry.idle);
  if (!entry.session.destroyed) entry.session.close();
}

/**
 * One notification to one device token. Resolves { status, reason, apnsId }; status 0 means it
 * never reached Apple (connection, timeout). An expired provider token is renewed and tried once more.
 */
export async function postToApns(environment, deviceToken, notification, { retried = false } = {}) {
  const origin = apnsTransport.origins[environment === "development" ? "development" : "production"];
  const body = notification.compile();
  const answer = await new Promise((resolve) => {
    let session;
    try {
      session = sessionFor(origin);
    } catch (error) {
      resolve({ status: 0, reason: error.code ?? "connect_failed" });
      return;
    }
    const headers = {
      ":method": "POST",
      ":path": `/3/device/${encodeURIComponent(deviceToken)}`,
      authorization: `bearer ${currentToken()}`,
      "apns-topic": notification.topic,
      "apns-push-type": notification.pushType,
      "apns-priority": String(notification.priority),
      "apns-expiration": String(notification.expiry),
      "content-type": "application/json",
      ...(notification.collapseId ? { "apns-collapse-id": notification.collapseId } : {}),
    };
    let stream;
    try {
      stream = session.request(headers);
    } catch (error) {
      dropSession(origin);
      resolve({ status: 0, reason: error.code ?? "request_failed" });
      return;
    }
    const chunks = [];
    let status = 0;
    let apnsId = null;
    const timer = setTimeout(() => {
      stream.close(http2.constants.NGHTTP2_CANCEL);
      resolve({ status: 0, reason: "timeout" });
    }, apnsTransport.timeoutMs);
    stream.on("response", (h) => {
      status = Number(h[":status"]) || 0;
      apnsId = h["apns-id"] ?? null;
    });
    stream.on("data", (chunk) => chunks.push(chunk));
    stream.on("error", (error) => {
      clearTimeout(timer);
      resolve({ status: 0, reason: error.code ?? "stream_error" });
    });
    stream.on("end", () => {
      clearTimeout(timer);
      let reason = null;
      try {
        reason = chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")).reason ?? null : null;
      } catch {
        reason = "unreadable";
      }
      resolve({ status, reason, apnsId });
    });
    stream.end(body);
  });
  if (answer.status === 403 && answer.reason === "ExpiredProviderToken" && !retried && renewToken()) {
    return postToApns(environment, deviceToken, notification, { retried: true });
  }
  return answer;
}

// ---------- The notification ----------

/** One notification: the `aps` dictionary, the app's own keys beside it, and the request's headers. */
export class ApnsNotification {
  constructor({ topic = env.apnsBundleId, pushType = "alert", priority = 10, expiry = 0, collapseId = null } = {}) {
    this.aps = {};
    this.payload = {};
    this.topic = topic;
    this.pushType = pushType;
    this.priority = priority;
    this.expiry = expiry;
    this.collapseId = collapseId;
  }

  toJSON() {
    return { ...this.payload, aps: this.aps };
  }

  /** The JSON body Apple receives. */
  compile() {
    return JSON.stringify(this.toJSON());
  }

  get bytes() {
    return Buffer.byteLength(this.compile());
  }
}

// The features still on the server (chat and signals until phase 5, games until phase 7): each
// kind looks a little different on the phone. The category picks the buttons the app registers
// (chat: Reply and ♡), the thread groups a conversation in Notification Center, and the sounds are
// short chimes in the app (ios/App/App/Sounds). These still carry their words until their phase
// moves them onto the core. Little notes, letters and the jar moved in phase 4a: they send content
// pushes only (push/content.js), which never carry words.
const KINDS = {
  chat: { category: "CHAT", thread: "chat", sound: "chat.caf" },
  tap: { category: "TAP", thread: "chat", sound: "tap.caf" },
  event: { category: "EVENT", thread: "events", sound: "default" },
  // Play together: each game is its own thread; a tap opens the game.
  duo: { thread: "games", sound: "tap.caf" },
};

/** The quiet-hours shape every alert takes (lib/quietHours.js): it still arrives, passive and silent. */
export function hush(note) {
  delete note.aps.sound;
  note.aps["interruption-level"] = "passive";
  return note;
}

/** A feature's message (the same one the web push carries) as an APNs alert. */
export function apnsNotification({ title, body, navigate = "/world", kind = null, tap = null, category = null, threadId = null }, { ttlSeconds = 6 * 60 * 60, now = Date.now(), badge = null, quiet = false } = {}) {
  const style = KINDS[kind] ?? {};
  // A "thinking of you" signal: which one (hug, kiss…), when the message says.
  const signal = kind === "tap" && tapByKey[tap] ? tap : null;
  const note = new ApnsNotification({ expiry: Math.floor(now / 1000) + ttlSeconds });
  note.aps.alert = { title: title.slice(0, 60), body: body.slice(0, 160) };
  // Each signal has its own sound in the app (ios/App/App/Sounds): the same soft heartbeat the person learns,
  // then a little tail that says which. An app build without them plays the default sound.
  note.aps.sound = signal ? tapSound(signal) : style.sound ?? "default";
  if (Number.isInteger(badge)) note.aps.badge = badge;
  if (style.category) note.aps.category = style.category;
  // Every signal but ♡ offers itself straight back ("Kiss back 😘"; ios/App/App/Notifications.swift);
  // the message names its category when the buttons depend on who sent it (shared/taps.js tapCategory).
  if (signal && /^TAP(_[A-Z_]+)?$/.test(category ?? "")) note.aps.category = category;
  else if (signal && signal !== "thinking") note.aps.category = `TAP_${signal.toUpperCase()}`;
  if (threadId ?? style.thread) note.aps["thread-id"] = threadId ?? style.thread;
  if (quiet) hush(note);
  note.payload = {
    navigate,
    ...(kind ? { kind } : {}),
    ...(signal ? { tap: signal } : {}),
  };
  return note;
}

// ---------- Sending ----------

const DEAD = new Set(["Unregistered", "BadDeviceToken", "DeviceTokenNotForTopic"]);

/**
 * Sends each device its own notification (`notificationFor(device)`, null to skip it) and keeps
 * the books: the last success, the last error, a token Apple says is gone cleared, a token that
 * only the sandbox knows moved to it. `devices` are rows of schema.devices with a push token.
 */
export async function deliverToDevices(db, devices, notificationFor) {
  const jobs = devices
    .map((device) => ({ device, note: notificationFor(device) }))
    .filter((job) => job.note && job.device.pushToken);
  const results = await Promise.all(
    jobs.map(async ({ device, note }) => {
      const environment = device.pushEnv === "development" ? "development" : "production";
      let answer = await postToApns(environment, device.pushToken, note);
      let movedToSandbox = false;
      // A token from an Xcode (sandbox) build is "BadDeviceToken" in production: try the sandbox once.
      if (environment === "production" && answer.status === 400 && answer.reason === "BadDeviceToken") {
        const sandbox = await postToApns("development", device.pushToken, note);
        if (sandbox.status === 200) movedToSandbox = true;
        answer = sandbox;
      }
      return { device, answer, movedToSandbox };
    }),
  );
  let sent = 0;
  for (const { device, answer, movedToSandbox } of results) {
    if (answer.status === 200) {
      sent++;
      await db
        .update(schema.devices)
        .set({ lastSuccessAt: new Date(), lastError: null, ...(movedToSandbox ? { pushEnv: "development" } : {}) })
        .where(eq(schema.devices.id, device.id));
      continue;
    }
    const dead = answer.status === 410 || DEAD.has(answer.reason);
    await db
      .update(schema.devices)
      .set({ lastError: `${answer.status || "error"}: ${String(answer.reason ?? "error").slice(0, 180)}`, ...(dead ? { pushToken: null } : {}) })
      .where(eq(schema.devices.id, device.id));
  }
  return {
    sent,
    failed: results.length - sent,
    targets: results.length,
    results: results.map(({ device, answer, movedToSandbox }) => ({ deviceId: device.id, status: answer.status, reason: answer.reason ?? null, ...(movedToSandbox ? { sandbox: true } : {}) })),
  };
}

/** A feature's message to every app install of these people (user ids), each in their own quiet hours. */
export async function sendNative(db, message, { userIds = [], ttlSeconds } = {}) {
  if (!apnsConfigured()) return { sent: 0, failed: 0, targets: 0, skipped: "apns_not_configured" };
  if (!userIds.length) return { sent: 0, failed: 0, targets: 0 };
  const filters = [isNotNull(schema.devices.pushToken), isNull(schema.devices.revokedAt), inArray(schema.devices.userId, userIds), personIsActive(schema.devices.userId)];
  const devices = await db.select().from(schema.devices).where(and(...filters));
  if (!devices.length) return { sent: 0, failed: 0, targets: 0 };
  // The icon's badge is the phone's own count (phase 5a: its notification extension sets it).
  const { inQuietHours, quietSettings } = await import("../lib/quietHours.js");
  const quiet = await quietSettings(db, [...new Set(devices.map((d) => d.userId))]);
  const notes = {};
  for (const who of new Set(devices.map((d) => d.userId))) {
    notes[who] = apnsNotification(message, { ttlSeconds, quiet: inQuietHours(quiet[who]) });
  }
  const { sent, failed, targets } = await deliverToDevices(db, devices, (device) => notes[device.userId]);
  return { sent, failed, targets };
}
