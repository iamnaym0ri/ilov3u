// The pastime games' little bit of shared state on the server.
// Today: the photos either of them puts in "us, in pieces" (the slide puzzle). Both of them read
// and change the list, from the game's own screen. Stored in the space's `settings` key-value table.
import { randomUUID } from "node:crypto";
import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { schema } from "../db/client.js";
import { meOf, spaceDb } from "../auth/session.js";
import { isMediaRef, othersMediaAnswer, refsIn } from "../lib/mediaRefs.js";

export const SLIDE_PHOTOS_KEY = "games.pastime.slidePhotos";
export const MAX_SLIDE_PHOTOS = 40;

const photoSchema = z.object({
  id: z.string().uuid().optional(),
  url: z.string().max(600).refine((url) => isMediaRef(url), "Add the photo from your phone first."),
  caption: z.string().trim().max(80).optional().default(""),
  addedAt: z.string().datetime().optional(),
});
const listSchema = z.object({ photos: z.array(photoSchema).max(MAX_SLIDE_PHOTOS, `Up to ${MAX_SLIDE_PHOTOS} photos.`) });

export async function readSlidePhotos(db) {
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, SLIDE_PHOTOS_KEY));
  return Array.isArray(row?.value) ? row.value : [];
}

export const pastimeRoutes = new Hono();

pastimeRoutes.get("/slide-photos", async (c) => {
  const db = await spaceDb(c);
  return c.json({ photos: await readSlidePhotos(db) });
});

pastimeRoutes.put("/slide-photos", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = listSchema.safeParse(body);
  if (!parsed.success)
    return c.json({ error: "bad_photos", message: parsed.error.issues[0]?.message ?? "Those photos can't be saved." }, 400);
  const now = new Date().toISOString();
  const photos = parsed.data.photos.map((photo) => ({
    id: photo.id ?? randomUUID(),
    url: photo.url,
    caption: photo.caption,
    addedAt: photo.addedAt ?? now,
  }));
  const db = await spaceDb(c);
  // A photo added now is the adder's own file item; the ones already on the list stay as they were.
  const refused = await othersMediaAnswer(c, db, photos, meOf(c).userId, { except: refsIn(await readSlidePhotos(db)) });
  if (refused) return refused;
  await db
    .insert(schema.settings)
    .values({ key: SLIDE_PHOTOS_KEY, value: photos })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value: photos, updatedAt: new Date() } });
  return c.json({ photos });
});
