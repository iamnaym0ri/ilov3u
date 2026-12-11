// The core test server's POST /__test/due (development only): a held item's time comes now, as if
// its date had arrived. Its visible_at moves to now with a new seq, so the phones' change feeds carry
// the new time as they would a writer's edit; the held-item sweep then releases it.
//
// The new seq is taken under the space's seq lock (server/lib/delivery.js lockSeq), as every seq the
// server takes is (phase 6a, the 5d Unresolved 3): otherwise it could commit after a later seq and a
// phone paging by seq would skip it. scripts/pg/test-seq-order.mjs checks it waits for the lock.
import { sql } from "drizzle-orm";
import { forSpace } from "../../server/db/space.js";
import { seqTransaction } from "../../server/lib/delivery.js";

const rowsOf = (result) => result?.rows ?? result ?? [];

/** `{ item, visibleAt, was }`, or null when there's no such item (or it's deleted). */
export async function makeDue(db, item, now = new Date()) {
  // Any space's item: find its space first (the statement names space_id, as the space guard wants).
  const [found] = rowsOf(await db.execute(sql`select space_id from sealed_items where space_id is not null and id = ${item}`));
  if (!found) return null;
  const spaceId = found.space_id;
  const rows = await seqTransaction(forSpace(db, spaceId), async (tx) =>
    rowsOf(
      await tx.execute(sql`update sealed_items s set visible_at = ${now.toISOString()}, seq = nextval(pg_get_serial_sequence('sealed_items', 'seq'))
        from (select id, visible_at as was from sealed_items where space_id = ${spaceId} and id = ${item}) o
        where s.space_id = ${spaceId} and s.id = o.id and s.deleted_at is null returning o.was`),
    ),
  );
  if (!rows.length) return null;
  return { item, visibleAt: now.toISOString(), was: rows[0].was ? new Date(rows[0].was).toISOString() : null };
}
