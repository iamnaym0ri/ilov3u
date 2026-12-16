import { Hono } from "hono";
import { z } from "zod";
import { getDb } from "../db/client.js";
import { forSpace } from "../db/space.js";
import { currentSpaceOf } from "../db/members.js";
import { accountOf, meOf, spaceDb } from "../auth/session.js";
import * as ds from "../lib/delivery.js";
import { MediaError } from "../lib/mediaObjects.js";
import { claimForPush, later, pushItem } from "../push/content.js";
import { SEALED_LIVE, publish } from "../lib/realtime.js";
import { catchUp, liveOf, removeItem, sendItem } from "../lib/send.js";
import { comingBack } from "../lib/comingBack.js";
import { ID } from "../lib/ids.js";
import { useChallenge } from "../auth/challenges.js";
import { START_OVER } from "../auth/reauth.js";

// The delivery service's routes (lib/delivery.js; ENCRYPTION.md sections 2-4). The device is the
// session's own (a sign-in is a device, auth/tokens.js); x-ilov3u-device, if sent, must name it.
// A device's own setup works before pairing (ACCOUNT_LEVEL below, behind requireAccount); the
// rest needs a space (requireMember, db.forSpace). app.js picks the gate with `mlsGate`.
//
//   /api/mls    devices, account key, space state, key packages, commits, messages, inbox, vault
//   /api/items  sealed items, key backups, locations
//
// The live connection (phase 5a, lib/realtime.js): after a commit, a message, a delete or a view,
// the space's channel hears "sync". From /mls/send it says what changed (lib/send.js liveOf), and the
// other phones take it as it is; from the rest it's nearly empty, and they catch up once. Chat, cards,
// widgets and the shrine all read from the core.

/**
 * Wakes the space's phones; never fails the request (a missed one is caught by the next catch-up).
 * `from` is the device that did it, which already knows.
 */
const wake = (c, event = { v: 1, from: deviceOf(c) ?? null }) => later(publish(meOf(c)?.spaceId, "sync", event));

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KIB = 1024;
const b64 = (max) => z.string().min(1).max(Math.ceil((max * 4) / 3) + 4).regex(/^[A-Za-z0-9+/]*={0,2}$/);
const uuid = z.string().regex(UUID);
const bad = (c) => c.json({ error: "bad_request", message: "That didn’t look right." }, 400);

async function run(c, task) {
  try {
    return c.json(await task());
  } catch (error) {
    if (error instanceof ds.DeliveryError) return c.json({ error: error.code, ...error.extra }, error.status);
    if (error instanceof MediaError) return c.json({ error: error.code }, error.status);
    throw error;
  }
}

const parse = async (c, schema) => {
  const parsed = schema.safeParse(await c.req.json().catch(() => null));
  return parsed.success ? parsed.data : null;
};

/** The acting device: the session's, which x-ilov3u-device (when sent) must name. */
function requireDevice() {
  return async (c, next) => {
    const id = accountOf(c)?.deviceId;
    const named = c.req.header("x-ilov3u-device");
    if (!id) return c.json({ error: "device_required" }, 400);
    if (named && named !== id) return c.json({ error: "wrong_device" }, 403);
    c.set("coreDevice", id);
    await next();
  };
}
const deviceOf = (c) => c.get("coreDevice");

// What a device does for itself, before or without a space (behind requireAccount).
const ACCOUNT_LEVEL = [
  ["POST", /^\/api\/mls\/devices$/],
  ["DELETE", /^\/api\/mls\/devices\/[^/]+$/],
  ["PUT", /^\/api\/mls\/account-key$/],
  ["GET", /^\/api\/mls\/vault$/],
  ["PUT", /^\/api\/mls\/vault$/],
  ["POST", /^\/api\/mls\/key-packages$/],
  ["GET", /^\/api\/mls\/key-packages\/count$/],
];
export const isAccountLevel = (method, path) => ACCOUNT_LEVEL.some(([m, re]) => m === method && re.test(path));

/** The signed-in person as the account-level routes see them ({ userId, deviceId }), on the raw db. */
const meAsAccount = (c) => ({ ...(meOf(c) ?? {}), ...accountOf(c) });
const accountDb = () => getDb();

// ---------- /api/mls ----------

export const mlsRoutes = new Hono();

const deviceBody = z
  .object({ deviceId: uuid, certificate: b64(2 * KIB), signatureKey: b64(64), platform: z.enum(["ios", "web"]).optional(), label: z.string().min(1).max(40).optional() })
  .strict();
mlsRoutes.post("/devices", async (c) => {
  const body = await parse(c, deviceBody);
  if (!body) return bad(c);
  return run(c, async () => ds.registerDevice(await accountDb(), meAsAccount(c), body));
});

mlsRoutes.put("/account-key", async (c) => {
  const body = await parse(c, z.object({ accountKey: b64(32), startOver: z.literal(true).optional() }).strict());
  if (!body) return bad(c);
  return run(c, async () => {
    const me = meAsAccount(c);
    if (!body.startOver) return ds.setAccountKey(await accountDb(), me, body.accountKey);
    // Starting over (ENCRYPTION.md §4) needs this device's fresh sign-in from the last 5 minutes
    // (POST /account/start-over), used up here. A retry of one that went through changes nothing.
    const raw = await getDb();
    if (!(await ds.isAccountKey(raw, me, body.accountKey)) && !(await useChallenge(raw, START_OVER, me.deviceId ?? "", { userId: me.userId }))) {
      throw new ds.DeliveryError(401, "reauth_required", { message: "Sign in again, then start over within 5 minutes." });
    }
    // The key backups it deletes are space data.
    const space = await currentSpaceOf(raw, me.userId);
    const db = space && !space.readOnly ? forSpace(raw, space.spaceId) : raw;
    return ds.startOver(db, me, body.accountKey);
  });
});

mlsRoutes.get("/space", async (c) => run(c, async () => ds.spaceState(await spaceDb(c), meOf(c))));

mlsRoutes.get("/vault", async (c) => run(c, async () => ds.getVault(await accountDb(), meAsAccount(c))));
mlsRoutes.put("/vault", async (c) => {
  const body = await parse(c, z.object({ sealed: b64(512) }).strict());
  if (!body) return bad(c);
  return run(c, async () => ds.putVault(await accountDb(), meAsAccount(c), body.sealed));
});

// Everything below acts as one device.
mlsRoutes.use("/key-packages", requireDevice());
mlsRoutes.use("/key-packages/*", requireDevice());
mlsRoutes.use("/commits", requireDevice());
mlsRoutes.use("/messages", requireDevice());
mlsRoutes.use("/send", requireDevice());
mlsRoutes.use("/sync", requireDevice());
mlsRoutes.use("/inbox", requireDevice());
mlsRoutes.use("/inbox/*", requireDevice());
mlsRoutes.use("/group-info", requireDevice());
mlsRoutes.use(`/devices/${ID}`, requireDevice());

mlsRoutes.delete(`/devices/${ID}`, async (c) => {
  const id = c.req.param("id");
  if (!UUID.test(id)) return bad(c);
  return run(c, async () => {
    // In a space, its inboxes and locations go too (db.forSpace); without one, just the device.
    const me = meAsAccount(c);
    const space = await currentSpaceOf(await getDb(), me.userId);
    const db = space && !space.readOnly ? forSpace(await getDb(), space.spaceId) : await getDb();
    return ds.removeOwnDevice(db, me, id);
  });
});

const keyPackagesBody = z.object({ keyPackages: z.array(b64(8 * KIB)).max(ds.ONE_TIME_KEY_PACKAGES), lastResort: b64(8 * KIB).optional() }).strict();
mlsRoutes.post("/key-packages", async (c) => {
  const body = await parse(c, keyPackagesBody);
  if (!body) return bad(c);
  return run(c, async () => ds.uploadKeyPackages(await accountDb(), deviceOf(c), body));
});
mlsRoutes.get("/key-packages/count", async (c) => run(c, async () => ds.keyPackageCount(await accountDb(), deviceOf(c))));
mlsRoutes.post("/key-packages/claim", async (c) => {
  const body = await parse(c, z.object({ deviceId: uuid }).strict());
  if (!body) return bad(c);
  return run(c, async () => ds.claimKeyPackage(await spaceDb(c), body.deviceId));
});

const commitBody = z
  .object({
    epoch: z.number().int().min(0),
    commit: b64(256 * KIB),
    groupInfo: b64(256 * KIB),
    groupId: b64(32).optional(),
    welcome: b64(512 * KIB).optional(),
    welcomeFor: z.array(uuid).max(10).optional(),
    removed: z.array(uuid).max(10).optional(),
    // Phase 6c: devices the commit removes for being away (they stay signed in and rejoin).
    away: z.array(uuid).max(10).optional(),
  })
  .strict();
mlsRoutes.post("/commits", async (c) => {
  const body = await parse(c, commitBody);
  if (!body) return bad(c);
  return run(c, async () => {
    const out = await ds.acceptCommit(await spaceDb(c), meOf(c), deviceOf(c), body);
    wake(c);
    return out;
  });
});

// `itemId`: the message carries a new item's key (the core says so), and the partner's devices get
// its content push (push/content.js): now, or at its visible_at (push/held.js).
mlsRoutes.post("/messages", async (c) => {
  const body = await parse(c, z.object({ message: b64(256 * KIB), itemId: uuid.optional() }).strict());
  if (!body) return bad(c);
  return run(c, async () => {
    const db = await spaceDb(c);
    const out = await ds.relayMessage(db, deviceOf(c), body.message);
    if (body.itemId && (await claimForPush(db, meOf(c), body.itemId))) later(pushItem(db, { itemId: body.itemId }));
    wake(c);
    return out;
  });
});

const itemBody = z
  .object({
    version: z.number().int().min(1),
    ciphertext: b64(512 * KIB),
    commitment: b64(32),
    paddedSize: z.number().int().min(0),
    visibleAt: z.string().datetime({ offset: true }).optional(),
    viewOnce: z.boolean().optional(),
    // The sealed files (media objects) the item carries; their keys are inside the ciphertext.
    media: z.array(z.string().regex(/^[A-Za-z0-9_-]{22}$/)).max(20).optional(),
  })
  .strict();

// One message, one request (request 470; lib/send.js): an item version and the MLS message with its key,
// or a delete and the message that says so. The old way (PUT /items/:id, then POST /mls/messages,
// then PUT /items/backups) stays for build 16 and the sends its outbox still holds.
const sendBody = z.union([
  z.object({ id: uuid, item: itemBody, message: b64(256 * KIB), push: z.boolean().optional(), inline: z.boolean().optional(), backup: b64(128).optional() }).strict(),
  z.object({ remove: uuid, message: b64(256 * KIB) }).strict(),
]);
mlsRoutes.post("/send", async (c) => {
  const body = await parse(c, sendBody);
  if (!body) return bad(c);
  return run(c, async () => {
    const [db, me, device] = [await spaceDb(c), meOf(c), deviceOf(c)];
    if (body.remove) {
      // An extension key only creates (QC F9).
      if (me.extension) throw new ds.DeliveryError(403, "create_only");
      const out = await removeItem(db, me, device, { id: body.remove, message: body.message });
      if (out.live) wake(c, liveOf(device, out.live, { sealed: SEALED_LIVE }));
      return out.result;
    }
    const out = await sendItem(db, me, device, { item: { id: body.id, ...body.item }, message: body.message, push: body.push, backup: body.backup });
    if (out.live) wake(c, liveOf(device, out.live, { sealed: SEALED_LIVE, inline: Boolean(body.inline) }));
    if (out.push) later(pushItem(db, { itemId: body.id }));
    return out.result;
  });
});

// One request for opening, coming back and a gap (lib/send.js catchUp). `app`: also what the page
// asks when it opens or comes back (the session, the space's life, the games: lib/comingBack.js).
const syncBody = z
  .object({
    since: z.number().int().min(0).nullable().optional(),
    acks: z.array(z.number().int().min(1)).max(1000).optional(),
    backups: z.array(z.object({ id: uuid, version: z.number().int().min(1), record: b64(128) }).strict()).max(ds.BACKUP_BATCH).optional(),
  })
  .strict();
mlsRoutes.post("/sync", async (c) => {
  const body = await parse(c, syncBody);
  if (!body) return bad(c);
  return run(c, async () => {
    const db = await spaceDb(c);
    const [core, app] = await Promise.all([catchUp(db, meOf(c), deviceOf(c), body), c.req.query("app") === "1" ? comingBack(await getDb(), meOf(c)) : null]);
    return app ? { ...core, app } : core;
  });
});

mlsRoutes.get("/group-info", async (c) => run(c, async () => ds.groupInfo(await spaceDb(c))));

mlsRoutes.get("/inbox", async (c) => {
  const limit = Number(c.req.query("limit") ?? 200);
  if (!Number.isInteger(limit) || limit < 1) return bad(c);
  return run(c, async () => ds.readInbox(await spaceDb(c), deviceOf(c), { limit }));
});
// The exact entries the device read and processed (phase 5d, QC F1): never "everything up to".
mlsRoutes.post("/inbox/ack", async (c) => {
  const body = await parse(c, z.object({ seqs: z.array(z.number().int().min(1)).min(1).max(ds.ACK_BATCH) }).strict());
  if (!body) return bad(c);
  return run(c, async () => ds.ackInbox(await spaceDb(c), deviceOf(c), body.seqs));
});

// ---------- /api/items ----------

export const itemRoutes = new Hono();
itemRoutes.use("*", requireDevice());

// Backups and locations first: their paths would otherwise read as item ids.
itemRoutes.get("/backups", async (c) => run(c, async () => ds.listBackups(await spaceDb(c), meOf(c))));
itemRoutes.put(`/backups/${ID}`, async (c) => {
  const id = c.req.param("id");
  const body = await parse(c, z.object({ version: z.number().int().min(1), record: b64(128) }).strict());
  if (!UUID.test(id) || !body) return bad(c);
  return run(c, async () => ds.putBackup(await spaceDb(c), meOf(c), id, body));
});

// Phase 5b: up to 100 backup records in one request (a catch-up backs up every key it learns).
itemRoutes.put("/backups", async (c) => {
  const record = z.object({ id: uuid, version: z.number().int().min(1), record: b64(128) }).strict();
  const body = await parse(c, z.object({ records: z.array(record).min(1).max(ds.BACKUP_BATCH) }).strict());
  if (!body) return bad(c);
  return run(c, async () => ds.putBackups(await spaceDb(c), meOf(c), body.records));
});

itemRoutes.get("/locations", async (c) => run(c, async () => ds.listLocations(await spaceDb(c), deviceOf(c))));
itemRoutes.put("/locations", async (c) => {
  const body = await parse(c, z.object({ ciphertext: b64(4 * KIB), commitment: b64(32), paddedSize: z.number().int().min(0).max(4 * KIB) }).strict());
  if (!body) return bad(c);
  return run(c, async () => ds.putLocation(await spaceDb(c), meOf(c), deviceOf(c), body));
});
// Phase 5c: distance turned off deletes every location row of mine (all my devices) in the space.
itemRoutes.delete("/locations", async (c) => run(c, async () => ds.forgetLocations(await spaceDb(c), meOf(c))));

itemRoutes.get("/changes", async (c) => {
  const since = Number(c.req.query("since") ?? 0);
  if (!Number.isInteger(since) || since < 0) return bad(c);
  return run(c, async () => ds.itemChanges(await spaceDb(c), meOf(c), since));
});

itemRoutes.put(`/${ID}`, async (c) => {
  const id = c.req.param("id");
  const body = await parse(c, itemBody);
  if (!UUID.test(id) || !body) return bad(c);
  return run(c, async () => ds.putItem(await spaceDb(c), meOf(c), deviceOf(c), id, body));
});
// Phase 5b: up to 100 items in one request, each answered or refused (lib/delivery.js getItems).
itemRoutes.post("/fetch", async (c) => {
  const body = await parse(c, z.object({ ids: z.array(uuid).min(1).max(ds.FETCH_BATCH) }).strict());
  if (!body) return bad(c);
  return run(c, async () => ds.getItems(await spaceDb(c), meOf(c), body.ids));
});
itemRoutes.get(`/${ID}`, async (c) => {
  const id = c.req.param("id");
  if (!UUID.test(id)) return bad(c);
  return run(c, async () => ds.getItem(await spaceDb(c), meOf(c), id));
});
itemRoutes.delete(`/${ID}`, async (c) => {
  const id = c.req.param("id");
  if (!UUID.test(id)) return bad(c);
  return run(c, async () => {
    const out = await ds.deleteItem(await spaceDb(c), meOf(c), id);
    wake(c);
    return out;
  });
});
itemRoutes.post(`/${ID}/viewed`, async (c) => {
  const id = c.req.param("id");
  if (!UUID.test(id)) return bad(c);
  return run(c, async () => {
    const out = await ds.markViewed(await spaceDb(c), meOf(c), id);
    wake(c);
    return out;
  });
});
