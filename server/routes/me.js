import { Hono } from "hono";
import { and, eq } from "drizzle-orm";
import { schema } from "../db/client.js";
import { meOf, sessionBody, spaceDb } from "../auth/session.js";
import { env } from "../env.js";
import { localDay, zonedParts } from "../lib/time.js";
import { getOrCreateDay } from "../engine/day.js";
import { mascotLetter } from "../content/mascotLetter.js";
import { klipyRoutes } from "./klipy.js";
import { KEY } from "../lib/ids.js";
import { addToStickerBook } from "../lib/stickerBook.js";

export const meRoutes = new Hono();
// The chat is sealed items since phase 5a (routes/delivery.js), and its look since 5b (each person's
// `look` item). Since phase 6c the phone searches KLIPY itself; this only tells it how (routes/klipy.js).
meRoutes.route("/klipy", klipyRoutes);

function segmentOf(hour) {
  if (hour >= 5 && hour < 11) return "morning";
  if (hour >= 11 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 22) return "evening";
  return "late";
}

meRoutes.get("/", (c) => c.json(sessionBody(meOf(c))));

// Each person's check-ins, status and preferences are sealed `mood` and `status` items since phase 5c
// (shared/checkin.js words them on the phone): /mood, /address and /prefs are gone. What stays here
// is app-written: each person's day bundle and drawer, in their own day (decision M9).
/** Today in the caller's own time zone. */
const myDay = (c) => localDay(new Date(), meOf(c).tz);

// Development only: forget today's drawer and bundle so the fresh-morning flow can be tested.
meRoutes.post("/dev/reset-today", async (c) => {
  if (!env.devTools)
    return c.json(
      { error: "not_found", message: "Nothing lives at this address." },
      404,
    );
  const db = await spaceDb(c);
  const day = myDay(c);
  const me = meOf(c).userId;
  await db.delete(schema.drawers).where(and(eq(schema.drawers.userId, me), eq(schema.drawers.day, day)));
  await db.delete(schema.days).where(and(eq(schema.days.userId, me), eq(schema.days.day, day)));
  return c.json({ ok: true, day });
});

meRoutes.get("/today", async (c) => {
  const db = await spaceDb(c);
  // The caller's own day, in their own time zone.
  const day = localDay(new Date(), meOf(c).tz);
  const bundle = await getOrCreateDay(db, day, meOf(c).userId);
  // Letters are sealed items since phase 4a: the phone counts them (src/world/mail/mailItems.js).
  // Names and signatures are in the sealed profile items: the phone words them (phase 4c).
  const [drawer] = await db.select().from(schema.drawers).where(and(eq(schema.drawers.userId, meOf(c).userId), eq(schema.drawers.day, day)));

  const segment = segmentOf(zonedParts(new Date(), meOf(c).tz).hour);
  const greeting = bundle.greetings[segment];
  // A birthday is a field of the person's sealed profile item since phase 5d (QC F2): the phone
  // greets it (src/lib/birthday.js). The server holds no birthday and no name.

  return c.json({
    day,
    segment,
    greeting: {
      ...greeting,
      // No name on the server (decision 1): "Good morning, {name}." reads "Good morning."
      text: greeting.text.replace(/,\s*\{name\}/g, "").replaceAll("{name}", "").trim(),
    },
    cards: bundle.cards,
    song: bundle.song ?? null,
    drawer: { opened: Boolean(drawer), reward: drawer?.reward ?? null },
    writer: bundle.writer,
  });
});

// ---------- small per-feature state ----------

const KV_KEYS = new Set([]);

meRoutes.get(`/kv/${KEY}`, async (c) => {
  const key = c.req.param("key");
  if (!KV_KEYS.has(key))
    return c.json({ error: "not_found", message: "Unknown setting." }, 404);
  const db = await spaceDb(c);
  const [row] = await db.select().from(schema.kv).where(eq(schema.kv.key, key));
  return c.json({ key, value: row?.value ?? null });
});

meRoutes.put(`/kv/${KEY}`, async (c) => {
  const key = c.req.param("key");
  if (!KV_KEYS.has(key))
    return c.json({ error: "not_found", message: "Unknown setting." }, 404);
  const body = await c.req.json().catch(() => null);
  if (
    !body ||
    !("value" in body) ||
    JSON.stringify(body.value).length > 50_000
  ) {
    return c.json(
      { error: "bad_value", message: "That value can't be saved." },
      400,
    );
  }
  const db = await spaceDb(c);
  await db
    .insert(schema.kv)
    .values({ key, value: body.value })
    .onConflictDoUpdate({
      target: schema.kv.key,
      set: { value: body.value, updatedAt: new Date() },
    });
  return c.json({ key, value: body.value });
});


meRoutes.post("/drawer", async (c) => {
  const db = await spaceDb(c);
  const day = myDay(c);
  const bundle = await getOrCreateDay(db, day, meOf(c).userId);
  const reward = bundle.drawer;
  // Each person opens their own drawer once a day; its sticker joins the space's collection.
  const inserted = await db
    .insert(schema.drawers)
    .values({ userId: meOf(c).userId, day, reward })
    .onConflictDoNothing()
    .returning();

  // One compare-and-swap on the sticker book (lib/stickerBook.js), as the capsule's: both people's
  // drawers and a capsule pull at the same moment all keep their stickers.
  if (inserted.length && reward.sticker) {
    const id = reward.sticker.id;
    await addToStickerBook(db, { id, day }, (entry) => entry.id === id && entry.day === day && !entry.game);
  }
  return c.json({ opened: true, reward, firstTime: inserted.length > 0 });
});

meRoutes.get("/stickers", async (c) => {
  const db = await spaceDb(c);
  const [row] = await db
    .select()
    .from(schema.kv)
    .where(eq(schema.kv.key, "stickers"));
  return c.json({ collected: row?.value ?? [] });
});

// The mascot's letter: app content, the same for everyone (letters between the two are sealed
// items since phase 4a).
meRoutes.get("/mascot-letter", (c) => c.json({ mascot: mascotLetter }));

