// App test mode ("Try the app on my phone"): development only, and a flag on one signed-in iPhone
// (devices.test_until), so anyone can try their own phone's buttons and nothing of a production
// phone is ever held back:
// - `tryNotification` sends a sample of each kind of notification to the person's own devices only;
// - phase 5a: every send is a sealed item through the core (the server can't tell a test from a
//   real one), so nothing is held back any more; the old hold-back lived in the plain chat, now gone.
// The install is the device the session or extension key belongs to (auth/session.js meOnDevice); a
// browser is a device too, but not an install.
import { and, eq, isNull } from "drizzle-orm";
import { schema } from "../db/client.js";
import { env } from "../env.js";
import { tapByKey, tapCategory, tapWords } from "../../shared/taps.js";
import { sendToSubscribers } from "../push/webpush.js";

const LOG_KEY = (userId) => `app_test_log:${userId}`;
// A safety net: test mode switches itself off, so real hearts never stay swallowed for long.
export const TEST_MODE_HOURS = 12;

async function readSetting(db, key) {
  const [row] = await db.select({ value: schema.settings.value }).from(schema.settings).where(eq(schema.settings.key, key));
  return row?.value ?? null;
}

/** Test mode exists in development and the tests only: a production phone's sends are never held back. */
export const testModeAvailable = () => env.devTools;

const ownInstall = (me) => and(eq(schema.devices.id, me.deviceId), eq(schema.devices.userId, me.userId), eq(schema.devices.platform, "ios"), isNull(schema.devices.revokedAt));

/** Is `me` asking from one of their own signed-in iPhones? */
export async function onInstall(db, me) {
  if (!me?.deviceId) return false;
  const [row] = await db.select({ id: schema.devices.id }).from(schema.devices).where(ownInstall(me));
  return Boolean(row);
}

/** `me`'s install (me.deviceId) in test mode? */
export async function testMode(db, me, now = new Date()) {
  if (!testModeAvailable() || !me?.deviceId) return { on: false, until: null };
  const [row] = await db.select({ until: schema.devices.testUntil }).from(schema.devices).where(ownInstall(me));
  const on = Boolean(row?.until && row.until > now);
  return { on, until: on ? row.until.toISOString() : null };
}

/** Switches test mode on (for TEST_MODE_HOURS) or off for `me`'s install; null without one. */
export async function setTestMode(db, me, on, now = new Date()) {
  if (!testModeAvailable() || !me?.deviceId) return null;
  const until = on ? new Date(now.getTime() + TEST_MODE_HOURS * 3600_000) : null;
  const [row] = await db.update(schema.devices).set({ testUntil: until }).where(ownInstall(me)).returning({ id: schema.devices.id });
  return row ? testMode(db, me, now) : null;
}

export async function testLog(db, me) {
  return (await readSetting(db, LOG_KEY(me.userId)))?.entries ?? [];
}

/** One sample of each kind, as it would look on the partner's phone. `names` is by seat. */
// Little notes, letters and the jar send content pushes only since phase 4a (never words): there's
// no worded sample of them to try; sending one to the partner shows the real thing.
export const SAMPLE_KINDS = ["chat", "tap"];

function sample(kind, names, { tap = "thinking", from = "a" } = {}) {
  const her = names?.a ?? "your partner";
  const him = names?.b ?? "your partner";
  switch (kind) {
    case "chat":
      return { title: her, body: "test: how’s your day going? ♡", navigate: "/world/chat", kind: "chat", threadId: "chat" };
    case "tap": {
      // Any of the seven signals (shared/taps.js), so each one's sound and buttons can be tried: as seat a's
      // arrive on seat b's phone, or (from: "b") as seat b's own words and buttons will arrive on seat a's.
      const signal = tapByKey[tap] ?? tapByKey.thinking;
      const words = tapWords(signal, from === "b" ? him : her);
      return { title: words.title, body: `${signal.kaomoji}  ${words.note}`, navigate: "/world/chat", kind: "tap", tap: signal.key, category: tapCategory(signal.key), threadId: "chat" };
    }
    default:
      return null;
  }
}

/**
 * Sends one sample to the person's own devices only, switching their install's test mode on so its
 * buttons can't reach the partner.
 */
export async function tryNotification(db, me, kind, names, { now = new Date(), send = sendToSubscribers, tap, from } = {}) {
  const message = sample(kind, names, { tap, from });
  if (!message) return null;
  const current = await testMode(db, me, now);
  const mode = current.on ? current : ((await setTestMode(db, me, true, now)) ?? current);
  const push = await send(db, message, { userId: me.userId, ttlSeconds: 600 });
  return { mode, push };
}
