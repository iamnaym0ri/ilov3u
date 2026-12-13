import { Hono } from "hono";
import { z } from "zod";
import { meOf, spaceDb } from "../auth/session.js";
import { localDay } from "../lib/time.js";
import {
  claimLanternCoin, drawFortune, luckBests, luckSummary, pullCapsule, readLuck,
} from "../lib/gamesLuck.js";

// The luck shelf's server side (src/world/play/games/luck/): mounted at /me/games/luck, behind the
// /me sign-in check. Each person has their own state; "today" is their own local day.
export const gamesLuckRoutes = new Hono();
const today = (c) => localDay(new Date(), meOf(c).tz);
const pullBody = z.object({ pullId: z.string().uuid() }).strict();

gamesLuckRoutes.use("*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");
  await next();
});

function busy(c, error) {
  if (error.status === 409) return c.json({ error: "busy", message: error.message }, 409);
  throw error;
}

// Each person's luck is their own: their charms, pulls and fortunes. Bests come from the cups' and
// cards' finished games (POST /me/games/:game/finish); POST /best is gone (phase 7a).
gamesLuckRoutes.get("/", async (c) => {
  const db = await spaceDb(c);
  const { state } = await readLuck(db, meOf(c).userId);
  const day = today(c);
  return c.json(luckSummary(state, day, await luckBests(db, meOf(c).userId)));
});

gamesLuckRoutes.post("/capsule", async (c) => {
  const parsed = pullBody.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "bad_pull", message: "The crank slipped. Try again." }, 400);
  try {
    return c.json(await pullCapsule(await spaceDb(c), meOf(c), { pullId: parsed.data.pullId, day: today(c) }));
  } catch (error) {
    if (error.code === "no_turns") return c.json({ error: "no_turns", message: error.message }, 429);
    return busy(c, error);
  }
});

gamesLuckRoutes.post("/fortune", async (c) => {
  try {
    return c.json(await drawFortune(await spaceDb(c), meOf(c), { day: today(c) }));
  } catch (error) {
    return busy(c, error);
  }
});

gamesLuckRoutes.post("/lantern-coin", async (c) => {
  try {
    return c.json(await claimLanternCoin(await spaceDb(c), meOf(c), { day: today(c) }));
  } catch (error) {
    return busy(c, error);
  }
});
