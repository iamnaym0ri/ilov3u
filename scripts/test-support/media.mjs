// Since phase 4b a feature keeps a file as a sealed media item's reference, `media:<item id>`
// (server/lib/mediaRefs.js). The tests name theirs: the same name, the same reference.
import { createHash, randomUUID } from "node:crypto";

/** `media:<a uuid made from name>`. */
export function ref(name) {
  const h = createHash("sha256").update(String(name)).digest("hex");
  return `media:${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/**
 * Makes each reference a file item `userId` wrote in the space, the way the phone's sendMedia leaves
 * one: a sealed `media` item with a stored object (phase 4c: a feature takes only the writer's own
 * file items, server/lib/mediaRefs.js requireOwnMedia). `db` is the space's handle (forSpace).
 * Returns the references.
 */
export async function ownFiles(db, userId, refs) {
  const { schema } = await import("../../server/db/client.js");
  for (const reference of [refs].flat()) {
    const id = reference.slice("media:".length);
    const object = createHash("sha256").update(reference).digest("base64url").slice(0, 22);
    await db
      .insert(schema.sealedItems)
      .values({ id, version: 1, authorUserId: userId, authorDeviceId: randomUUID(), ciphertext: "AAAA", commitment: "AAAA", paddedSize: 64 })
      .onConflictDoNothing();
    await db.insert(schema.mediaObjects).values({ id: object, uploaderId: userId, size: 64, itemId: id, attachedAt: new Date() }).onConflictDoNothing();
  }
  return refs;
}

/** Every `media:` reference anywhere in a value (a message's media, a row). */
export function refsOf(value) {
  return [...new Set(JSON.stringify(value ?? null).match(/media:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g) ?? [])];
}
