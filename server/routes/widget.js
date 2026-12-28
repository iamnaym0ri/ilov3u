import { Hono } from "hono";
import { z } from "zod";
import { and, eq, isNull } from "drizzle-orm";
import { meOf } from "../auth/session.js";
import { getDb, schema } from "../db/client.js";
import { presenceRoute } from "./space.js";
import { startOnLockScreen } from "../push/liveStart.js";

// The widgets' push token (POST /push-token), the app's last word as iOS closes it (POST /presence,
// request 498), and a drawing's place on the lock screen (POST /live-start, request 503) are the only
// routes left. A check-in from a Shortcut
// was a plain PUT /status with the device's extension key until phase 5c; it's the app's "Check in"
// intent now (ios/App/App/CheckInIntent.swift), which seals a `mood` item through the core like the
// app does, so GET /widget, GET /widget/menu and PUT /widget/status are gone. The widgets themselves
// (notes, signals, the jar, the Con widget, stats), the notification buttons, Siri and the quick
// actions read and send through the core on the phone
// (ios/App/Shared/Core.swift), never through plain routes; GET /widget/app, POST /widget/tap and
// POST /widget/reply are gone.
export const widgetRoutes = new Hono();

widgetRoutes.use("*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");
  await next();
});


// The widgets' own push token (iOS 26 WidgetKit push updates, push/widgets.js), from the Notes
// widget with its device's extension key: the widgets wake when the partner sends something. Which
// widgets the person has isn't sent: one push wakes them all.
const pushTokenBody = z.object({ token: z.string().regex(/^[0-9a-f]{64,200}$/), env: z.enum(["production", "development"]).optional() }).strict();

widgetRoutes.post("/push-token", async (c) => {
  const parsed = pushTokenBody.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "bad_request" }, 400);
  const me = meOf(c);
  const db = await getDb();
  await db
    .update(schema.devices)
    .set({ widgetPushToken: parsed.data.token, widgetPushEnv: parsed.data.env === "development" ? "development" : "production" })
    .where(and(eq(schema.devices.id, me.deviceId), eq(schema.devices.userId, me.userId), isNull(schema.devices.revokedAt)));
  return c.json({ ok: true });
});

// The app being closed (AppDelegate applicationWillTerminate): the page is gone by then, so the native
// side says "inactive" itself, with the device's extension key. The same word as POST /space/presence.
widgetRoutes.post("/presence", presenceRoute);

// A drawing on this phone's lock screen (request 503): the phone's notification extension, once the
// drawing is in its own store, asks for Apple's push-to-start, which only a server may send. The start
// token and the opaque id go straight on to Apple; neither is stored (push/liveStart.js).
const liveStartBody = z.object({ token: z.string().regex(/^[0-9a-f]{64,400}$/), id: z.string().uuid(), awake: z.boolean().optional() }).strict();
widgetRoutes.post("/live-start", async (c) => {
  const parsed = liveStartBody.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "bad_request" }, 400);
  return c.json(await startOnLockScreen(await getDb(), meOf(c), parsed.data));
});
