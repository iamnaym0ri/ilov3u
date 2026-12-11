// The play hub's routes, under /me.
//   GET  /me/play          the space's sticker collection, the catalogue, and the games this person opened
//   POST /me/play/played   { game } — the "new" mark goes away
//   POST /me/stickers      { sticker, game, reason } — a game's reward; either of them earns, into the shared collection
import { Hono } from "hono";
import { z } from "zod";
import { meOf, spaceDb } from "../auth/session.js";
import { GAME_ID, REASON_MAX, STICKER_ID, markPlayed, playState, rewardSticker } from "../lib/playRewards.js";

export const playRoutes = new Hono();

const rewardBody = z.object({
  sticker: z.string().regex(STICKER_ID),
  game: z.string().regex(GAME_ID),
  reason: z.string().trim().min(1).max(REASON_MAX),
});

playRoutes.get("/play", async (c) => c.json(await playState(await spaceDb(c), meOf(c))));

playRoutes.post("/play/played", async (c) => {
  const parsed = z.object({ game: z.string().regex(GAME_ID) }).safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "bad_request", message: "That game wasn't recognised." }, 400);
  return c.json({ played: await markPlayed(await spaceDb(c), meOf(c), parsed.data.game) });
});

playRoutes.post("/stickers", async (c) => {
  const parsed = rewardBody.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "bad_request", message: "That sticker couldn't be saved." }, 400);
  const result = await rewardSticker(await spaceDb(c), meOf(c), parsed.data);
  if (result.refused) return c.json({ error: "bad_request", message: "That sticker isn't one a game can give." }, 400);
  return c.json(result, result.saved ? 201 : 200);
});
