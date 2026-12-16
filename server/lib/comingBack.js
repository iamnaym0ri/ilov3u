// What the page itself asks when the app opens or comes back: the session (GET /session), the
// account (GET /account), the space's life (GET /space), the games' summary (GET /me/duo) and the
// live connection's token (GET /realtime/token), answered together with the core's catch-up
// (POST /mls/sync?app=1, request 470), so coming back is one request. Each part is null when it
// couldn't be read; the page then keeps what it has and asks on its own later.
import { and, inArray, isNull } from "drizzle-orm";
import { schema } from "../db/client.js";
import { peopleIds, sessionBody } from "../auth/session.js";
import { forSpace } from "../db/space.js";
import { accountView } from "./account.js";
import { unseenNotices } from "./moderation.js";
import { ablyConfigured, realtimeToken } from "./realtime.js";
import { notificationSettings } from "../push/planner.js";
import { duoSummary } from "./duo.js";
import { pendingPairing } from "./invites.js";
import { errorLabel } from "./logSafe.js";
import { quietSettings } from "./quietHours.js";
import { spaceView } from "./spaceLife.js";

/**
 * The session as the page sees it (src/lib/session.js useSession): who "me" and "partner" are, this
 * device, and the space (null between spaces), with its notification hours (phase 4c: a "surprise
 * me" note's moment is the phone's, shared/surprise.js) and the partner's quiet hours (phase 5a, A7:
 * the phone moves a scheduled note or a surprise past them itself, shared/quietHours.js).
 */
export async function fullSession(db, session, account = null) {
  const body = sessionBody(session, account);
  if (!session?.spaceId) return body;
  const [{ startHour, endHour }, quiet] = await Promise.all([notificationSettings(forSpace(db, session.spaceId)), body.partner ? quietSettings(db, [session.partnerId]) : null]);
  body.space.notificationHours = { startHour, endHour };
  if (body.partner) {
    const person = quiet[session.partnerId];
    body.partner.quiet = person?.quietStart && person?.quietEnd ? { start: person.quietStart, end: person.quietEnd } : null;
  }
  return body;
}

/** The space's life as GET /space answers it. */
export async function spaceLife(db, me) {
  if (!me) return { space: null };
  return { space: await spaceView(db, me), pairing: me.readOnly ? null : await pendingPairing(db, me) };
}

/** GET /account: the account, and "a message from ilov3u" (lists/100 A4): the notices not seen yet. */
export async function accountNow(db, userId) {
  const [view, notices] = await Promise.all([accountView(db, userId), unseenNotices(db, userId)]);
  return { ...view, notices };
}

/** GET /realtime/token: a token for the space's channel and who each live device belongs to; null without Ably. */
export async function liveToken(db, me) {
  if (!ablyConfigured()) return null;
  // Every live device of the two (certified for MLS or not yet), so presence maps to people.
  const devices = await db
    .select({ id: schema.devices.id, userId: schema.devices.userId })
    .from(schema.devices)
    .where(and(inArray(schema.devices.userId, peopleIds(me)), isNull(schema.devices.revokedAt)));
  return realtimeToken(me, devices);
}

const part = (promise) =>
  promise.catch((error) => {
    console.warn("[coming-back]", errorLabel(error));
    return null;
  });

export async function comingBack(db, me) {
  const [session, account, space, duo, live] = await Promise.all([
    part(fullSession(db, me)),
    part(accountNow(db, me.userId)),
    part(spaceLife(db, me)),
    part(duoSummary(forSpace(db, me.spaceId), me)),
    me.readOnly ? null : part(liveToken(db, me)),
  ]);
  return { session, account, space, duo, live };
}
