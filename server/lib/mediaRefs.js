// Files in the features that aren't sealed items yet (phase 4b): the home stage's photos, songs'
// covers and sounds, doodles and the gallery, quiz pictures, a game's photo, the chat until phase 5.
// Each file is a sealed `media` item in the space (its key travels only inside MLS, ENCRYPTION.md
// section 3), and the feature's own row keeps just `media:<item id>`. The server can't open it. It
// checks that a reference names one of the writer's own file items (requireOwnMedia: written by
// them, with stored objects), and when a feature lets go of a file, deletes that item and its
// stored objects (lib/delivery.js dropItem), only ever the author's own.
import { and, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { schema } from "../db/client.js";
import { dropItem } from "./delivery.js";
import { errorLabel } from "./logSafe.js";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
export const MEDIA_REF = new RegExp(`^media:(${UUID})$`);

/** True for `media:<item id>`. */
export const isMediaRef = (value) => typeof value === "string" && MEDIA_REF.test(value);
/** The zod check every feature uses for a file it keeps. */
export const mediaRef = z.string().regex(MEDIA_REF, "That file isn’t one of ours.");
/** The item id in a reference, or null. */
export const itemOfRef = (ref) => (typeof ref === "string" ? (MEDIA_REF.exec(ref)?.[1] ?? null) : null);
/** Every reference anywhere in a value (a row's JSON, a message's media). */
export function refsIn(value) {
  const text = typeof value === "string" ? value : JSON.stringify(value ?? null);
  return [...new Set([...text.matchAll(new RegExp(`media:${UUID}`, "g"))].map((m) => m[0]))];
}

/** A feature write that names a file which isn't the writer's own file item. */
export class MediaRefError extends Error {
  constructor() {
    super("That file isn’t one of yours.");
    this.status = 403;
    this.code = "not_your_file";
  }
}

/**
 * Every `media:` reference in `value` (a row, a message's media) must name an item `userId` wrote in
 * this space, not deleted or viewed, that has stored objects (a file item: other kinds have none).
 * `except`: references the row already held (an edit keeping its files). Throws MediaRefError.
 */
export async function requireOwnMedia(db, value, userId, { except = [] } = {}) {
  const kept = new Set(except);
  const ids = [...new Set(refsIn(value).filter((ref) => !kept.has(ref)).map(itemOfRef))];
  if (!ids.length) return;
  if (!userId) throw new MediaRefError();
  const own = await db
    .select({ id: schema.sealedItems.id })
    .from(schema.sealedItems)
    .where(and(inArray(schema.sealedItems.id, ids), eq(schema.sealedItems.authorUserId, userId), isNull(schema.sealedItems.deletedAt), isNull(schema.sealedItems.viewedAt)));
  if (own.length !== ids.length) throw new MediaRefError();
  const files = await db.selectDistinct({ itemId: schema.mediaObjects.itemId }).from(schema.mediaObjects).where(inArray(schema.mediaObjects.itemId, ids));
  if (files.length !== ids.length) throw new MediaRefError();
}

/** For a route: null when every new reference is `userId`'s own file item, else the 403 answer. */
export async function othersMediaAnswer(c, db, value, userId, options) {
  try {
    await requireOwnMedia(db, value, userId, options);
    return null;
  } catch (error) {
    if (error instanceof MediaRefError) return c.json({ error: error.code, message: error.message }, 403);
    throw error;
  }
}

/**
 * A feature let go of these files (`db` is the space's): their items are deleted, with their stored
 * objects. `authorId` is required: only items that person wrote (a feature row's owner, a chat
 * message's sender) and only file items (lib/delivery.js dropItem). Never throws.
 */
export async function dropMediaRefs(db, refs, { authorId } = {}) {
  const ids = [...new Set(refs.map(itemOfRef).filter(Boolean))];
  if (!ids.length || !authorId) return 0;
  let dropped = 0;
  try {
    const rows = await db
      .select({ id: schema.sealedItems.id })
      .from(schema.sealedItems)
      .where(and(inArray(schema.sealedItems.id, ids), eq(schema.sealedItems.authorUserId, authorId)));
    for (const { id } of rows) dropped += (await dropItem(db, id, { authorId })) > 0 ? 1 : 0;
  } catch (error) {
    console.warn("[media] a file couldn't be let go of", errorLabel(error));
  }
  return dropped;
}
