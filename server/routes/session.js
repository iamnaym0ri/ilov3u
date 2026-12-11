import { Hono } from "hono";
import { getDb } from "../db/client.js";
import { readAuth, readSession, sessionBody } from "../auth/session.js";
import { forSpace } from "../db/space.js";
import { notificationSettings } from "../push/planner.js";
import { quietSettings } from "../lib/quietHours.js";

// The session as the page sees it (src/lib/session.js useSession): who "me" and "partner" are, this
// device, and the space (null between spaces), with its notification hours (phase 4c: a "surprise
// me" note's moment is the phone's, shared/surprise.js) and the partner's quiet hours (phase 5a). Signing in and out is /auth (routes/auth.js).
export const sessionRoutes = new Hono();

sessionRoutes.get("/", async (c) => {
  c.header("Cache-Control", "private, no-store");
  const auth = await readAuth(c);
  if (!auth || auth.extension) return c.json(sessionBody(null));
  const db = await getDb();
  const session = await readSession(c);
  const body = sessionBody(session, auth);
  if (session?.spaceId) {
    const { startHour, endHour } = await notificationSettings(forSpace(db, session.spaceId));
    body.space.notificationHours = { startHour, endHour };
    // The partner's quiet hours (phase 5a, A7): the phone moves a scheduled note or a surprise past
    // them itself, since the server no longer moves any item's time (shared/quietHours.js).
    if (body.partner) {
      const person = (await quietSettings(db, [session.partnerId]))[session.partnerId];
      body.partner.quiet = person?.quietStart && person?.quietEnd ? { start: person.quietStart, end: person.quietEnd } : null;
    }
  }
  return c.json(body);
});
