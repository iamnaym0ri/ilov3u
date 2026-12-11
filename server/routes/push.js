import { Hono } from "hono";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "../db/client.js";
import { meOf, peopleIds, spaceDb } from "../auth/session.js";
import { pushConfigured, sendToSubscribers, webPushConfigured } from "../push/webpush.js";
import { DEFAULT_NOTIFICATION_SETTINGS, planDay } from "../push/planner.js";
import { getOrCreateDay } from "../engine/day.js";
import { localDay } from "../lib/time.js";

export const pushRoutes = new Hono();

const subscriptionBody = z.object({
  endpoint: z.string().url().max(1000),
  keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }),
});

// Browser subscriptions belong to a person (push_subscriptions.user_id), not to a space; only the
// two people of the caller's space are ever listed or touched here.
pushRoutes.get("/status", async (c) => {
  const db = await spaceDb(c);
  const me = meOf(c);
  const [settingsRow] = await db
    .select()
    .from(schema.settings)
    .where(eq(schema.settings.key, "notifications"));
  const subs = await (await getDb()).select().from(schema.pushSubscriptions).where(inArray(schema.pushSubscriptions.userId, peopleIds(me)));
  return c.json({
    // Browser push only: the iPhone app registers through /api/app instead.
    configured: webPushConfigured(),
    settings: {
      ...DEFAULT_NOTIFICATION_SETTINGS,
      ...(settingsRow?.value ?? {}),
    },
    devices: subs.map((s) => ({
      id: s.id,
      who: s.userId === me.userId ? "me" : "partner",
      lastSuccessAt: s.lastSuccessAt,
      lastError: s.lastError,
      createdAt: s.createdAt,
    })),
  });
});

// Called when notifications are switched on, and again every time the app opens (iOS can silently
// drop a subscription, and there's no event for it).
pushRoutes.post("/subscribe", async (c) => {
  const parsed = subscriptionBody.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success)
    return c.json(
      {
        error: "bad_subscription",
        message: "That notification subscription looks incomplete.",
      },
      400,
    );
  const db = await getDb();
  const userId = meOf(c).userId;
  const { endpoint, keys } = parsed.data;
  await db
    .insert(schema.pushSubscriptions)
    .values({
      endpoint,
      keys,
      userId,
      userAgent: c.req.header("user-agent")?.slice(0, 300),
    })
    .onConflictDoUpdate({
      target: schema.pushSubscriptions.endpoint,
      set: { keys, userId, lastSeenAt: new Date() },
    });
  return c.json({ ok: true });
});

pushRoutes.post("/unsubscribe", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  if (typeof body.endpoint !== "string")
    return c.json({ error: "bad_request", message: "Missing endpoint." }, 400);
  const db = await getDb();
  await db
    .delete(schema.pushSubscriptions)
    .where(and(eq(schema.pushSubscriptions.endpoint, body.endpoint), inArray(schema.pushSubscriptions.userId, peopleIds(meOf(c)))));
  return c.json({ ok: true });
});

pushRoutes.post("/test", async (c) => {
  if (!pushConfigured())
    return c.json(
      {
        error: "not_configured",
        message: "Notifications aren't set up on the server yet.",
      },
      503,
    );
  const db = await spaceDb(c);
  const result = await sendToSubscribers(
    db,
    {
      title: "Testing, testing ✦",
      body: "If you can read this, notifications work.",
      navigate: "/world",
    },
    { userId: meOf(c).userId, ttlSeconds: 600 },
  );
  if (!result.targets)
    return c.json(
      {
        error: "no_devices",
        message: "This device isn't subscribed yet. Turn on surprises first.",
      },
      409,
    );
  return c.json(result);
});

const settingsBody = z.object({
  enabled: z.boolean(),
  perDay: z.number().int().min(1).max(3),
  startHour: z.number().int().min(6).max(20),
  endHour: z.number().int().min(12).max(24),
});

pushRoutes.put("/settings", async (c) => {
  // The space's hours for the day's planned surprises (both people get them, each in their own time
  // zone and quiet hours); either of them may change them.
  const me = meOf(c);
  const parsed = settingsBody.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success || parsed.data.endHour - parsed.data.startHour < 4) {
    return c.json(
      {
        error: "bad_settings",
        message: "Choose a window of at least four hours.",
      },
      400,
    );
  }
  const db = await spaceDb(c);
  await db
    .insert(schema.settings)
    .values({ key: "notifications", value: parsed.data })
    .onConflictDoUpdate({
      target: schema.settings.key,
      set: { value: parsed.data, updatedAt: new Date() },
    });
  for (const person of [{ userId: me.userId, tz: me.tz }, ...(me.partnerId ? [{ userId: me.partnerId, tz: me.partnerTz }] : [])]) {
    const day = localDay(new Date(), person.tz);
    await planDay(db, day, await getOrCreateDay(db, day, person.userId), parsed.data, person);
  }
  return c.json(parsed.data);
});
