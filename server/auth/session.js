// Who a request is (docs/design/ACCOUNTS.md section 2).
//
// The app sends `Authorization: Bearer <access token>` (auth/tokens.js); there are no cookies and
// no passphrases. The notification extension and widgets send their device's extension key
// (`Bearer ilu_…`), which reaches only EXTENSION_ROUTES below.
//
// Two gates:
// - requireAccount(): a signed-in person, whether or not they're in a space (sign-in housekeeping,
//   devices, invites, the account itself). `{ adult: false }` lets in someone who hasn't answered
//   the age question yet.
// - requireMember(): a signed-in adult with a space. In the 7 days after a space closes
//   (lib/spaceLife.js) its people still read it, but every change is refused (`space_closed`).
//
// The session the routes see (`meOf(c)`): { userId, deviceId, spaceId, seat, tz, partnerId,
// partnerSeat, partnerTz, spaceStatus, readOnly, extension }.

import { eq } from "drizzle-orm";
import { getDb, schema } from "../db/client.js";
import { forSpace } from "../db/space.js";
import { currentSpaceOf } from "../db/members.js";
import { makePeople } from "../../shared/people.js";
import { verifyAccess, verifyExtensionKey } from "./tokens.js";
import { limited, tooMany } from "./rateLimit.js";

// The API's limit per device (ACCOUNTS.md section 11), in memory.
export const API_PER_MINUTE = 300;
const overLimit = (auth) => limited(`api:${auth.deviceId}`, API_PER_MINUTE, 60_000);

/** The bearer value a request carries, if any. */
export function bearerToken(c) {
  const header = c.req.header("authorization") ?? "";
  return header.startsWith("Bearer ") ? header.slice(7).trim() || null : null;
}

// What an extension key reaches (ACCOUNTS.md section 2): reading the inbox and items, sending a
// signal or a Shortcut check-in (a `mood` item, phase 5c), marking something opened (an `opened`
// item), drawing from the jar, and the widgets' push token. Since 5c the Shortcut's plain check-in
// routes (GET /widget, /widget/menu, PUT /widget/status) are gone. Its PUT /items only creates
// (lib/delivery.js putItem refuses an id that exists), and a download link only for an item it may
// read (lib/mediaObjects.js downloadLink). POST /mls/send, the one-request way (lib/send.js), only
// creates for it too. Paths are under /api. A widget's signal through the core
// (ENCRYPTION.md §6) stores its sealed item and sends its key message; commits, devices, backups,
// locations and the vault stay with the app's session.
const EXTENSION_ROUTES = [
  ["POST", /^\/api\/widget\/push-token$/],
  // "Closed", said by the app as iOS ends it (request 498).
  ["POST", /^\/api\/widget\/presence$/],
  ["POST", /^\/api\/widget\/live-start$/],
  // A sealed file's download link (thumbnails in the notification cards and widgets).
  ["GET", /^\/api\/media\/[A-Za-z0-9_-]{22}$/],
  ["GET", /^\/api\/mls\/(inbox|space)$/],
  ["POST", /^\/api\/mls\/inbox\/ack$/],
  ["POST", /^\/api\/mls\/(messages|send)$/],
  ["PUT", /^\/api\/items\/[0-9a-f-]{36}$/],
  ["GET", /^\/api\/items\/(changes|[0-9a-f-]{36})$/],
  ["POST", /^\/api\/items\/[0-9a-f-]{36}\/viewed$/],
  ["POST", /^\/api\/jars\/pulls\/[0-9a-f-]{36}$/],
];
export const extensionMayCall = (method, path) => EXTENSION_ROUTES.some(([m, re]) => m === method && re.test(path));

// What still works in a closed space's 7 days, besides reading (the delivery inbox's ack, also as
// part of a catch-up, only deletes what this device has already read).
const READ_ONLY_WRITES = [["POST", /^\/api\/mls\/(inbox\/ack|sync)$/]];
const writeAllowedWhenClosed = (method, path) => READ_ONLY_WRITES.some(([m, re]) => m === method && re.test(path));

/** The request's credential: { userId, deviceId, extension? }, or null. Checked once per request. */
export async function readAuth(c) {
  const known = c.get("auth");
  if (known !== undefined) return known;
  // The Authorization header only: an extension key in a URL's query would land in access logs (QC F7).
  const value = bearerToken(c);
  const db = await getDb();
  if (value && !value.startsWith("ilu_")) {
    // The app's session: who, whether an adult, and their space, in one trip.
    const found = await verifyAccess(db, value);
    c.set("auth", found?.auth ?? null);
    if (found) c.set("known", { adult: found.adult, space: found.space });
    return found?.auth ?? null;
  }
  const auth = value ? await verifyExtensionKey(db, value) : null;
  c.set("auth", auth);
  return auth;
}

/** The request's session (auth plus the person's space), or null. Checked once per request. */
export async function readSession(c) {
  const known = c.get("appSession");
  if (known !== undefined) return known;
  const auth = await readAuth(c);
  const space = auth ? (c.get("known")?.space ?? (await currentSpaceOf(await getDb(), auth.userId))) : null;
  const session = auth && space ? { ...space, deviceId: auth.deviceId, extension: Boolean(auth.extension) } : null;
  c.set("appSession", session);
  return session;
}

/** What the client hears about a session: who "me" and "partner" are, this device, and the space. */
export function sessionBody(session, account = null) {
  if (!session) return { me: account ? { id: account.userId, seat: null } : null, partner: null, space: null, device: account ? { id: account.deviceId } : null };
  return {
    me: { id: session.userId, seat: session.seat },
    // The partner's zone (phase 4c): the phone works out their midnight and a surprise's moment.
    partner: session.partnerId ? { id: session.partnerId, seat: session.partnerSeat, tz: session.partnerTz ?? null } : null,
    space: { id: session.spaceId, status: session.spaceStatus, readOnly: session.readOnly },
    device: { id: session.deviceId },
  };
}

const signedOut = (c) => c.json({ error: "signed_out", message: "Sign in again to open this." }, 401);
const noSpace = (c) => c.json({ error: "no_space", message: "This opens once you and your partner are paired." }, 403);
const ageFirst = (c) => c.json({ error: "age_required", message: "Confirm your age first." }, 403);

async function isAdult(c, userId) {
  const known = c.get("known");
  if (known) return known.adult;
  const [row] = await (await getDb()).select({ at: schema.users.ageConfirmedAt }).from(schema.users).where(eq(schema.users.id, userId));
  return Boolean(row?.at);
}

/** Middleware: a signed-in person (a full session, not an extension key). Sets `account`. */
export function requireAccount({ adult = true } = {}) {
  return async (c, next) => {
    const auth = await readAuth(c);
    if (!auth || auth.extension) return signedOut(c);
    if (overLimit(auth)) return tooMany(c);
    if (adult && !(await isAdult(c, auth.userId))) return ageFirst(c);
    c.set("account", { userId: auth.userId, deviceId: auth.deviceId });
    c.header("Cache-Control", "private, no-store");
    await next();
  };
}

/** Middleware: a signed-in adult in a space (an extension key, for its own routes only). Sets `session`. */
export function requireMember() {
  return async (c, next) => {
    const auth = await readAuth(c);
    if (!auth) return signedOut(c);
    if (auth.extension && !extensionMayCall(c.req.method, c.req.path)) return signedOut(c);
    if (overLimit(auth)) return tooMany(c);
    if (!auth.extension && !(await isAdult(c, auth.userId))) return ageFirst(c);
    const session = await readSession(c);
    if (!session) return noSpace(c);
    const writing = !["GET", "HEAD", "OPTIONS"].includes(c.req.method);
    if (session.readOnly && writing && !writeAllowedWhenClosed(c.req.method, c.req.path)) {
      return c.json({ error: "space_closed", message: "This space is closed. You can still read it for a few days." }, 409);
    }
    c.set("session", session);
    c.set("account", { userId: auth.userId, deviceId: auth.deviceId });
    c.header("Cache-Control", "private, no-store");
    await next();
  };
}

/** The signed-in account ({ userId, deviceId }), behind requireAccount or requireMember. */
export const accountOf = (c) => c.get("account");

/** The signed-in person: { userId, deviceId, spaceId, seat, partnerId, partnerSeat, tz, partnerTz, … }. */
export const meOf = (c) => c.get("session");

/** The two people as `me` (a session) sees them (shared/people.js). */
export const peopleOf = (me) => makePeople({ me: { id: me.userId, seat: me.seat }, partner: me.partnerId ? { id: me.partnerId, seat: me.partnerSeat } : null });
/** Both people's user ids (one while nobody else has joined). */
export const peopleIds = (me) => [me.userId, me.partnerId].filter(Boolean);

/** The device a request comes from: its session's (or extension key's) device. */
export const deviceOf = async (c) => c.get("session")?.deviceId ?? c.get("account")?.deviceId ?? null;

/** `me` with the device it's asking from (`deviceId`), for what depends on the phone. */
export const meOnDevice = async (c) => ({ ...meOf(c), deviceId: await deviceOf(c) });

/** The signed-in person's space, as a db.forSpace handle (server/db/space.js). */
export async function spaceDb(c) {
  const session = c.get("session");
  if (!session?.spaceId) throw new Error("spaceDb needs a signed-in person");
  return forSpace(await getDb(), session.spaceId);
}
