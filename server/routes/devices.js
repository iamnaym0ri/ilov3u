import { Hono } from "hono";
import { z } from "zod";
import { and, eq, isNull, ne } from "drizzle-orm";
import { getDb, schema } from "../db/client.js";
import { accountOf } from "../auth/session.js";
import { liveDevices, newExtensionKey, revokeAllDevices, revokeDevices } from "../auth/tokens.js";
import { LinkError, closeLink, openLink, putKeys, putReply, readLink } from "../lib/linkChannels.js";
import { ID, OFFER } from "../lib/ids.js";

// A person's devices (ACCOUNTS.md section 2), behind requireAccount (app.js).
//
//   GET    /devices                      this person's live devices
//   DELETE /devices/:id                  sign one out (sessions, extension key, push token)
//   POST   /devices/signout-others       every device but this one
//   POST   /devices/:id/extension-key    a new key for this device's extension and widgets
//   PUT    /devices/:id/push             { token, env }: where this device's notifications go
//   DELETE /devices/:id/push             notifications off on this device
//   /devices/link/:offerId               linking a new device (lib/linkChannels.js)
//
// The MLS Remove for a signed-out device is committed by another of the person's devices (the app
// asks the core); the server stops delivering to it at once.
export const deviceRoutes = new Hono();

const id = z.string().uuid();
const notFound = (c) => c.json({ error: "not_found", message: "That device isn’t signed in." }, 404);
const b64 = (max) => z.string().min(1).max(Math.ceil((max * 4) / 3) + 4).regex(/^[A-Za-z0-9+/]*={0,2}$/);

deviceRoutes.get("/", async (c) => {
  const me = accountOf(c);
  const rows = await liveDevices(await getDb(), me.userId);
  return c.json({
    devices: rows.map((d) => ({ id: d.id, platform: d.platform, label: d.label, createdAt: d.createdAt.toISOString(), lastSeenAt: d.lastSeenAt.toISOString(), push: Boolean(d.push), certified: Boolean(d.certified), thisDevice: d.id === me.deviceId, ...(d.awayAt ? { awayAt: d.awayAt.toISOString() } : {}) })),
  });
});

deviceRoutes.post("/signout-others", async (c) => {
  const me = accountOf(c);
  const ids = await revokeAllDevices(await getDb(), me.userId, { except: me.deviceId });
  return c.json({ ok: true, signedOut: ids });
});

// ---------- Linking a new device ----------

const offerId = z.string().regex(/^[0-9a-f]{32}$/);
const linkFail = (c, error) => {
  if (error instanceof LinkError) return c.json({ error: error.code }, error.status);
  throw error;
};
const linkRun = async (c, task) => {
  try {
    return c.json(await task(await getDb(), accountOf(c).userId));
  } catch (error) {
    return linkFail(c, error);
  }
};
deviceRoutes.post("/link", async (c) => {
  const body = z.object({ id: offerId }).strict().safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "bad_request" }, 400);
  return linkRun(c, (db, userId) => openLink(db, userId, body.data.id));
});
deviceRoutes.get(`/link/${OFFER}`, (c) => linkRun(c, (db, userId) => readLink(db, userId, c.req.param("offer"))));
deviceRoutes.put(`/link/${OFFER}/reply`, async (c) => {
  const body = z.object({ reply: b64(128) }).strict().safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "bad_request" }, 400);
  return linkRun(c, (db, userId) => putReply(db, userId, c.req.param("offer"), body.data.reply));
});
deviceRoutes.put(`/link/${OFFER}/keys`, async (c) => {
  const body = z.object({ sealedKeys: b64(1024) }).strict().safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "bad_request" }, 400);
  return linkRun(c, (db, userId) => putKeys(db, userId, c.req.param("offer"), body.data.sealedKeys));
});
deviceRoutes.delete(`/link/${OFFER}`, (c) => linkRun(c, (db, userId) => closeLink(db, userId, c.req.param("offer"))));

// ---------- One device ----------

deviceRoutes.delete(`/${ID}`, async (c) => {
  const deviceId = id.safeParse(c.req.param("id"));
  if (!deviceId.success) return notFound(c);
  const db = await getDb();
  const [row] = await db.select({ id: schema.devices.id }).from(schema.devices).where(and(eq(schema.devices.id, deviceId.data), eq(schema.devices.userId, accountOf(c).userId), isNull(schema.devices.revokedAt)));
  if (!row) return notFound(c);
  await revokeDevices(db, [row.id]);
  return c.json({ ok: true });
});

deviceRoutes.post(`/${ID}/extension-key`, async (c) => {
  const deviceId = id.safeParse(c.req.param("id"));
  const me = accountOf(c);
  // Only for this device itself: the key goes into its own extensions' Keychain group.
  if (!deviceId.success || deviceId.data !== me.deviceId) return notFound(c);
  const made = await newExtensionKey(await getDb(), me.userId, deviceId.data);
  return made ? c.json(made, 201) : notFound(c);
});

// APNs device tokens are 64+ hex characters.
const pushBody = z.object({ token: z.string().regex(/^[0-9a-fA-F]{64,200}$/), env: z.enum(["production", "development"]).optional() }).strict();
deviceRoutes.put(`/${ID}/push`, async (c) => {
  const deviceId = id.safeParse(c.req.param("id"));
  const parsed = pushBody.safeParse(await c.req.json().catch(() => null));
  const me = accountOf(c);
  if (!parsed.success) return c.json({ error: "bad_token", message: "That notification token isn’t valid." }, 400);
  if (!deviceId.success || deviceId.data !== me.deviceId) return notFound(c);
  const db = await getDb();
  const token = parsed.data.token.toLowerCase();
  // A token moves with the phone: it leaves whichever device had it before.
  await db.update(schema.devices).set({ pushToken: null }).where(and(eq(schema.devices.pushToken, token), ne(schema.devices.id, me.deviceId)));
  await db
    .update(schema.devices)
    .set({ pushToken: token, pushEnv: parsed.data.env === "development" ? "development" : "production", lastError: null, lastSeenAt: new Date() })
    .where(and(eq(schema.devices.id, me.deviceId), isNull(schema.devices.revokedAt)));
  return c.json({ ok: true });
});

deviceRoutes.delete(`/${ID}/push`, async (c) => {
  const deviceId = id.safeParse(c.req.param("id"));
  const me = accountOf(c);
  if (!deviceId.success || deviceId.data !== me.deviceId) return notFound(c);
  await (await getDb()).update(schema.devices).set({ pushToken: null }).where(eq(schema.devices.id, me.deviceId));
  return c.json({ ok: true });
});
