import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { schema } from "../db/client.js";
import { meOf, spaceDb } from "../auth/session.js";
import { localDay } from "../lib/time.js";
import { stickers as stickerCatalogue } from "../content/stickers.js";

// The app's last tab. Mounted at /api/me/glance behind a signed-in person. "Together since" and the
// next meeting are sealed `together` and `meeting` items since phase 4b, and the Me page reads them
// from the phone since 5c: the plain settings, PUT /write/hub/together, /write/hub/meet and
// GET /me/meet are gone. A person's name, picture and birthday are fields of their sealed profile
// item (phase 4c; the birthday since 5d, QC F2): the old `public_profile` and `birthdays` settings
// are never read (migration 0005 deleted any).

/** `me`'s little world at a glance, for the top of their tab: the sticker book's count, and today. */
export async function glance(db, me, now = new Date()) {
  const today = localDay(now, me.tz);
  // Letters, little notes and the jar are sealed items since phase 4a: the phone adds their counts
  // (src/world/mail/mailItems.js mailCounts). Memories are items (phase 5a) and doodles drawing
  // pins (5b): the phone counts those too.
  const [stickerRow] = await db.select({ value: schema.kv.value }).from(schema.kv).where(eq(schema.kv.key, "stickers"));
  const collected = Array.isArray(stickerRow?.value) ? stickerRow.value : [];
  return {
    counts: {
      stickers: new Set(collected.map((item) => item?.id).filter(Boolean)).size,
      stickersTotal: stickerCatalogue.length,
    },
    today,
  };
}

export const glanceRoutes = new Hono();
glanceRoutes.get("/", async (c) => c.json(await glance(await spaceDb(c), meOf(c))));
