// Sealed files and their rows (phase 4b): `media_objects` says which space each stored object is
// in, who uploaded it, its declared sealed size, and which item names it. The bytes are in the
// storage adapter (lib/storage.js) at spaces/<space id>/<object id>.
//
// - An upload starts with POST /media (createUpload): a row, and a short signed upload link.
// - An item names its files when it's stored (PUT /items/:id with `media: [object ids]`,
//   attachObjects): only its author's own uploads in the same space, each claimed by one item.
// - The files go with the item: deleted (item deletion), viewed (view-once), replaced by an edit
//   that names others, the space deleted after its 7 days (deleteClosedSpaces), and an account's
//   unclaimed uploads at its deletion. Uploads no item claims within a day are swept daily.
// Every removal goes through the adapter. A row is first marked `removing` (removing_at, no item),
// in the same transaction that lets go of it, and is deleted only once the adapter has removed the
// bytes; a removal that fails leaves the row marked, and the daily job tries it again
// (retryRemovals). An account's last objects also go with its space's folder (deleteClosedSpaces).
// The bytes each space stores are counted (storageUse; shared/limits.js). With LIMITS_ON, a space over its plan's room
// starts no new big file (createUpload: 402 "no_room"). Nothing stored ever goes for it, and everything stays readable.
import { and, eq, inArray, isNotNull, isNull, lt, sum } from "drizzle-orm";
import { schema } from "../db/client.js";
import { forSpace } from "../db/space.js";
import { errorLabel } from "./logSafe.js";
import { LINK_SECONDS, OBJECT_MAX_BYTES, isObjectId, newObjectId, objectPath, storage } from "./storage.js";
import { LIMITS_ON, SMALL_FILE, UNDER_WAY_MS, countStorage, mayStore } from "../../shared/limits.js";

const { mediaObjects } = schema;

export class MediaError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

const fail = (status, code) => {
  throw new MediaError(status, code);
};

/** Unclaimed uploads older than this are swept. */
export const UNCLAIMED_HOURS = 24;
/** The most files one item may name. */
export const ITEM_FILES_MAX = 20;

/** The bytes stored for this space (not those being removed); `before`: only what went up before then. */
async function bytesOf(db, before = null) {
  const [{ bytes }] = await db.select({ bytes: sum(mediaObjects.size) }).from(mediaObjects).where(and(isNull(mediaObjects.removingAt), before ? lt(mediaObjects.createdAt, before) : undefined));
  return Number(bytes ?? 0);
}

/**
 * Starts an upload of `size` sealed bytes in this space: its id and a signed upload link. With the limits on, a big file
 * is refused (402 "no_room") once the two of them are over; small ones always go, and what is under way may finish
 * (shared/limits.js mayStore). `paid()`: whether this space has plus, asked only when the free room is used up.
 */
export async function createUpload(db, me, { size }, { origin, paid = async () => false, on = LIMITS_ON, now = new Date() }) {
  if (!Number.isInteger(size) || size < 17 || size > OBJECT_MAX_BYTES) fail(413, "too_big");
  if (on && size > SMALL_FILE) {
    const use = { settled: await bytesOf(db, new Date(now.getTime() - UNDER_WAY_MS)), all: await bytesOf(db), on };
    if (!mayStore(size, use) && !mayStore(size, { ...use, paid: await paid() })) fail(402, "no_room");
  }
  const id = newObjectId();
  await db.insert(mediaObjects).values({ id, uploaderId: me.userId, size });
  const upload = await storage().signUpload(objectPath(db.spaceId, id), { bytes: size, origin, seconds: LINK_SECONDS });
  return { id, upload };
}

async function row(db, id) {
  if (!isObjectId(id)) return null;
  const [found] = await db.select().from(mediaObjects).where(eq(mediaObjects.id, id));
  return found ?? null;
}

/**
 * A five-minute download link for one of this space's objects (another space's id is "not found").
 * Only while its item may be read (phase 4c, QC F9): not for an object being removed, nor one of an
 * item that's deleted or viewed (not found), nor one still held from `me` (held); an upload no item
 * has claimed yet, only for its uploader.
 */
export async function downloadLink(db, me, id, { origin }) {
  const found = await row(db, id);
  if (!found || found.removingAt) fail(404, "not_found");
  if (!found.itemId && found.uploaderId !== me.userId) fail(404, "not_found");
  if (found.itemId) {
    const [item] = await db.select().from(schema.sealedItems).where(eq(schema.sealedItems.id, found.itemId));
    if (!item || item.deletedAt || item.viewedAt) fail(404, "not_found");
    if (item.authorUserId !== me.userId && item.visibleAt && item.visibleAt > new Date()) fail(403, "held");
  }
  const link = await storage().signDownload(objectPath(db.spaceId, id), { origin, seconds: LINK_SECONDS });
  return { id, size: found.size, ...link };
}

/** Marks rows `removing` (inside the transaction that lets go of them): their ids, to remove after commit. */
async function markRemoving(tx, where) {
  const marked = await tx.update(mediaObjects).set({ itemId: null, removingAt: new Date() }).where(where).returning({ id: mediaObjects.id });
  return marked.map((r) => r.id);
}

/**
 * Removes the stored bytes of rows marked `removing` (`db` is their space's), then the rows. Never
 * throws: when the adapter fails, the rows stay marked and the daily job retries them. Returns
 * how many went.
 */
export async function removeObjects(db, ids) {
  if (!ids.length) return 0;
  try {
    await storage().remove(ids.map((id) => objectPath(db.spaceId, id)));
  } catch (error) {
    console.warn("[media] remove failed, kept for the daily retry", errorLabel(error));
    return 0;
  }
  await db.delete(mediaObjects).where(and(inArray(mediaObjects.id, ids), isNotNull(mediaObjects.removingAt)));
  return ids.length;
}

/** The uploader takes back an upload no item has claimed. */
export async function deleteUpload(db, me, id) {
  const found = await row(db, id);
  if (!found) return { ok: true };
  if (found.uploaderId !== me.userId) fail(403, "not_yours");
  if (found.itemId) fail(409, "attached");
  await removeObjects(db, await markRemoving(db, and(eq(mediaObjects.id, id), isNull(mediaObjects.itemId))));
  return { ok: true };
}

/** The bytes this space stores (every object not being removed), against its plan. */
export async function storageUse(db, { paid = false } = {}) {
  return countStorage(await bytesOf(db), { paid });
}

/**
 * Inside PUT /items' transaction: the item `itemId` (by `me`) names `ids`. Each must be one of `me`'s
 * uploads in this space, stored, no bigger than declared, and not claimed by another item. Objects
 * the item named before and doesn't now are released. Returns the paths to remove once the
 * transaction has committed.
 */
export async function attachObjects(tx, me, itemId, ids = []) {
  const wanted = [...new Set(ids)];
  if (wanted.length > ITEM_FILES_MAX) fail(400, "too_many_files");
  if (wanted.some((id) => !isObjectId(id))) fail(400, "bad_media");
  const rows = wanted.length ? await tx.select().from(mediaObjects).where(inArray(mediaObjects.id, wanted)) : [];
  if (rows.length !== wanted.length) fail(400, "media_missing");
  const now = new Date();
  for (const found of rows) {
    if (found.uploaderId !== me.userId) fail(403, "not_yours");
    if (found.itemId && found.itemId !== itemId) fail(409, "attached");
    if (!found.itemId) {
      // First claim: the bytes must be there, and no more of them than the upload said.
      const stored = await storage().stat(objectPath(tx.spaceId, found.id));
      if (!stored) fail(400, "media_missing");
      if (stored.size > found.size) fail(400, "media_too_big");
    }
  }
  if (wanted.length) await tx.update(mediaObjects).set({ itemId, attachedAt: now }).where(and(inArray(mediaObjects.id, wanted), isNull(mediaObjects.itemId)));
  const before = await tx.select({ id: mediaObjects.id }).from(mediaObjects).where(eq(mediaObjects.itemId, itemId));
  const dropped = before.map((r) => r.id).filter((id) => !wanted.includes(id));
  return dropped.length ? markRemoving(tx, inArray(mediaObjects.id, dropped)) : [];
}

/** Inside an item's deletion (or its view): its objects are marked `removing`; their ids, to remove after commit. */
export async function releaseItemObjects(tx, itemId) {
  return markRemoving(tx, eq(mediaObjects.itemId, itemId));
}

/** The daily sweep, space by space (`db` unscoped): uploads no item claimed within a day. */
export async function sweepUnclaimed(db, now = new Date()) {
  const before = new Date(now.getTime() - UNCLAIMED_HOURS * 3600 * 1000);
  let swept = 0;
  for (const { id: spaceId } of await db.select({ id: schema.spaces.id }).from(schema.spaces)) {
    const space = forSpace(db, spaceId);
    const ids = await markRemoving(space, and(isNull(mediaObjects.itemId), isNull(mediaObjects.removingAt), lt(mediaObjects.createdAt, before)));
    swept += await removeObjects(space, ids);
  }
  return swept;
}

/** Removals that failed before are tried again after this long (one in flight may still finish). */
export const RETRY_AFTER_MINUTES = 10;

/** The daily job (`db` unscoped): every row still marked `removing`, tried again. Returns how many went. */
export async function retryRemovals(db, now = new Date()) {
  const before = new Date(now.getTime() - RETRY_AFTER_MINUTES * 60 * 1000);
  let removed = 0;
  for (const { id: spaceId } of await db.select({ id: schema.spaces.id }).from(schema.spaces)) {
    const space = forSpace(db, spaceId);
    const rows = await space.select({ id: mediaObjects.id }).from(mediaObjects).where(and(isNotNull(mediaObjects.removingAt), lt(mediaObjects.removingAt, before)));
    removed += await removeObjects(space, rows.map((r) => r.id));
  }
  return removed;
}

/**
 * Account deletion (`db` unscoped): this person's uploads no item claims go at once, in every space
 * they were in. `all` (the last step, the account row itself) takes every object of theirs still
 * stored anywhere.
 */
export async function forgetUploadsOf(db, userId, { all = false } = {}) {
  const spaces = await db.select({ id: schema.spaceMembers.spaceId }).from(schema.spaceMembers).where(eq(schema.spaceMembers.userId, userId));
  let removed = 0;
  for (const { id: spaceId } of spaces) {
    const space = forSpace(db, spaceId);
    const mine = eq(mediaObjects.uploaderId, userId);
    const ids = await markRemoving(space, all ? mine : and(mine, isNull(mediaObjects.itemId)));
    removed += await removeObjects(space, ids);
  }
  return removed;
}
