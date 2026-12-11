// The space's sticker book: the kv row `stickers`, an array of { id, day, game?, reason? }. Both the
// daily drawers (routes/me.js) and the capsule (lib/gamesLuck.js) add to it, so every write is one
// compare-and-swap (phase 5d, QC F5: the drawer's was a blind upsert, so a drawer and a capsule pull,
// or both people's drawers, at the same moment could lose a sticker).
import { and, eq, sql } from "drizzle-orm";
import { schema } from "../db/client.js";

const TRIES = 5;

/** The sticker book's entries (`db` is the space's handle). */
export async function readStickerBook(db) {
  const [row] = await db.select().from(schema.kv).where(eq(schema.kv.key, "stickers"));
  return Array.isArray(row?.value) ? row.value : [];
}

/**
 * Adds `entry` unless `already(entry)` finds it there: true when added, false when it was there.
 * The row changes only if it still has as many entries as were read (entries are only ever added),
 * else it reads again; a book busy five times over throws a 409.
 */
export async function addToStickerBook(db, entry, already) {
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const [row] = await db.select().from(schema.kv).where(eq(schema.kv.key, "stickers"));
    const collection = Array.isArray(row?.value) ? row.value : [];
    if (collection.some(already)) return false;
    const next = [...collection, entry];
    const [saved] = row
      ? await db
          .update(schema.kv)
          .set({ value: next, updatedAt: new Date() })
          .where(and(eq(schema.kv.key, "stickers"), sql`jsonb_array_length(${schema.kv.value}) = ${collection.length}`))
          .returning()
      : await db.insert(schema.kv).values({ key: "stickers", value: next }).onConflictDoNothing().returning();
    if (saved) return true;
  }
  throw Object.assign(new Error("Your sticker book is busy. Try again."), { status: 409 });
}
