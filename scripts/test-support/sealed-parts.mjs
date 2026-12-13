// Sealed parts for the two-player games' tests (phase 7a): a `sealed_items` row authored by a person,
// as the core makes for a typed word or a drawing (the server only ever sees its id and size), and
// the tags the phones make (HMAC-SHA-256 under the match's key, base64url; src/lib/gameSeal.js).
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import * as schema from "../../server/db/schema.js";

/** A sealed item of `userId`'s in the space `db` reaches: its id. `ciphertext` defaults to random. */
export async function sealedPart(db, userId, { ciphertext = randomBytes(48).toString("base64") } = {}) {
  const id = randomUUID();
  await db.insert(schema.sealedItems).values({ id, version: 1, authorUserId: userId, authorDeviceId: randomUUID(), ciphertext, paddedSize: 256 });
  return id;
}

/** A tag as the phones make it: HMAC-SHA-256(key, text), unpadded base64url. */
export const tagOf = (key, text) => createHmac("sha256", key).update(text).digest("base64url");

/** A fresh match key (what the starter's phone seals as the match's `key` part). */
export const matchKey = () => randomBytes(32);
