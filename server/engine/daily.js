import { and, eq } from "drizzle-orm";
import { schema } from "../db/client.js";
import { getOrCreateDay } from "./day.js";

// The daily job: makes sure `userId`'s bundle for their day exists (or rebuilds it with `force`).
export async function prepareDay(db, day, { force = false } = {}, userId) {
  if (force) await db.delete(schema.days).where(and(eq(schema.days.userId, userId), eq(schema.days.day, day)));
  const bundle = await getOrCreateDay(db, day, userId);
  return {
    day,
    writer: bundle.writer,
    writerError: null,
    finds: bundle.cards.length,
    song: bundle.song?.title ?? null,
    sources: [],
  };
}
