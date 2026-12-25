import { Hono } from "hono";
import { meOf, spaceDb } from "../auth/session.js";
import { releaseTime } from "../lib/jars.js";

// When a jar note for the partner should arrive (the server already knows jar notes, ENCRYPTION.md
// section 7). Members only. The phone puts the answer in the sealed item's `visible_at`.
//
//   GET /release/jar       a jar note: the partner's next 08:00, past their quiet hours (lib/jars.js)
//
// A "surprise me" note's time is the phone's own since phase 4c (shared/surprise.js, from the
// partner's zone and the notification hours in GET /session): asking here told the server which
// item was a surprise (the phase 4 QC's F3).
export const releaseRoutes = new Hono();

const answer = (c, when) => c.json({ releaseAt: when.toISOString() });

releaseRoutes.get("/jar", async (c) => {
  const me = meOf(c);
  if (!me.partnerId) return c.json({ error: "no_partner" }, 409);
  return answer(c, await releaseTime(await spaceDb(c), me.partnerId, new Date(), { writerTz: me.tz }));
});
