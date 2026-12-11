import { Hono } from "hono";
import { z } from "zod";
import { meOnDevice, spaceDb } from "../auth/session.js";
import { and, eq, isNotNull, isNull } from "drizzle-orm";
import { getDb, schema } from "../db/client.js";
import { SAMPLE_KINDS, TEST_MODE_HOURS, onInstall, setTestMode, testLog, testMode, testModeAvailable, tryNotification } from "../lib/appTestMode.js";
import { DISPLAY } from "../content/names.js";
import { pushConfigured } from "../push/webpush.js";
import { TAPS } from "../../shared/taps.js";

// The ilov3u iPhone app's own corner, behind a signed-in person in a space: the development-only
// test mode. The icon's badge is counted on the phone (phase 5a: the core's unread items). Its devices, sessions and push tokens are /devices and /auth.
export const appRoutes = new Hono();

const id = z.string().uuid();

appRoutes.use("*", async (c, next) => { c.header("Cache-Control", "private, no-store"); await next(); });

// ---------- Try the app on my phone (lib/appTestMode.js): development only ----------

const devOnly = (handler) => (c) =>
  testModeAvailable() ? handler(c) : c.json({ error: "not_found", message: "Test mode is only in development." }, 404);

appRoutes.get(
  "/test",
  devOnly(async (c) => {
    const db = await spaceDb(c);
    const me = await meOnDevice(c);
    const phones = await db
      .select({ id: schema.devices.id })
      .from(schema.devices)
      .where(and(eq(schema.devices.userId, me.userId), isNotNull(schema.devices.pushToken), isNull(schema.devices.revokedAt)));
    return c.json({
      mode: await testMode(db, me),
      // Test mode belongs to one install of the iPhone app; a browser can only send samples.
      onThisPhone: await onInstall(db, me),
      hours: TEST_MODE_HOURS,
      kinds: SAMPLE_KINDS,
      phones: phones.length,
      log: await testLog(db, me),
    });
  }),
);

appRoutes.post(
  "/test/mode",
  devOnly(async (c) => {
    const parsed = z.object({ on: z.boolean() }).strict().safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: "bad_request", message: "Choose on or off." }, 400);
    const mode = await setTestMode(await spaceDb(c), await meOnDevice(c), parsed.data.on);
    return mode ? c.json({ mode }) : c.json({ error: "not_on_phone", message: "Test mode is for the iPhone app." }, 409);
  }),
);

appRoutes.post(
  "/test/try",
  devOnly(async (c) => {
    const parsed = z
      .object({ kind: z.enum(SAMPLE_KINDS), tap: z.enum(TAPS.map((tap) => tap.key)).optional(), from: z.enum(["a", "b"]).optional() })
      .strict()
      .safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: "bad_request", message: "Pick one of the notification kinds." }, 400);
    if (!pushConfigured()) return c.json({ error: "not_configured", message: "Notifications aren’t set up on the server yet." }, 503);
    const db = await spaceDb(c);
    const me = await meOnDevice(c);
    // The server holds no name: the samples say "your partner" for both seats.
    return c.json(await tryNotification(db, me, parsed.data.kind, { a: DISPLAY.partner, b: DISPLAY.partner }, { tap: parsed.data.tap, from: parsed.data.from }));
  }),
);
