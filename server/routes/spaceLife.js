import { Hono } from "hono";
import { z } from "zod";
import { getDb } from "../db/client.js";
import { currentSpaceOf } from "../db/members.js";
import { accountOf } from "../auth/session.js";
import { SpaceError, acceptReopen, declineReopen, leaveSpace, requestReopen, spaceView } from "../lib/spaceLife.js";
import { pendingPairing } from "../lib/invites.js";

// The space itself (lib/spaceLife.js), behind requireAccount (app.js): someone between spaces gets
// `{ space: null }`, and a closed space's people still reach it here in its 7 days.
//
//   GET  /space                  the space, and the pairing the inviter's device still has to finish
//   POST /space/leave            { block? }: closes it for both
//   POST /space/reopen           whoever left asks to undo it (within the 7 days)
//   POST /space/reopen/accept    the partner accepts: both back, with a new MLS group
//   POST /space/reopen/decline   the partner declines
//
// The app calls the core's close() first (the final "space closed" message, and this device's
// MLS state goes), then POST /space/leave.
export const spaceLifeRoutes = new Hono();

const MESSAGES = {
  not_in_space: "You’re not in a space right now.",
  not_closed: "This space isn’t closed.",
  not_yours: "Only the person who left can ask that.",
  blocked: "This space can’t be reopened.",
  no_request: "Nobody has asked to reopen it.",
  in_another_space: "One of you is in another space now.",
};
const run = async (c, task) => {
  try {
    const db = await getDb();
    const me = await currentSpaceOf(db, accountOf(c).userId);
    return c.json(await task(db, me));
  } catch (error) {
    if (error instanceof SpaceError) return c.json({ error: error.code, message: MESSAGES[error.code] ?? "That didn’t work." }, error.status);
    throw error;
  }
};
const noSpace = () => {
  throw new SpaceError(409, "not_in_space");
};

spaceLifeRoutes.get("/", (c) =>
  run(c, async (db, me) => {
    if (!me) return { space: null };
    return { space: await spaceView(db, me), pairing: me.readOnly ? null : await pendingPairing(db, me) };
  }),
);

spaceLifeRoutes.post("/leave", async (c) => {
  const body = z.object({ block: z.boolean().optional() }).strict().safeParse((await c.req.json().catch(() => null)) ?? {});
  if (!body.success) return c.json({ error: "bad_request" }, 400);
  return run(c, (db, me) => (me ? leaveSpace(db, me, { block: Boolean(body.data.block) }) : noSpace()));
});
spaceLifeRoutes.post("/reopen", (c) => run(c, (db, me) => (me ? requestReopen(db, me) : noSpace())));
spaceLifeRoutes.post("/reopen/accept", (c) => run(c, (db, me) => (me ? acceptReopen(db, me) : noSpace())));
spaceLifeRoutes.post("/reopen/decline", (c) => run(c, (db, me) => (me ? declineReopen(db, me) : noSpace())));
