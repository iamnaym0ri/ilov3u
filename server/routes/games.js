// The games' routes (phase 7a), mounted at /me/games behind a signed-in member:
//   GET  /me/games                  the sticker collection, the catalogue, the games opened, progress
//   GET  /me/games/popular          plays per game over the last weeks, across every space (no space id)
//   POST /me/games/cards            { decks: { ml: { n, far } } }: question cards answered in a sitting, for the week's totals
//   POST /me/games/:game/opened     the hub's "new" mark goes away
//   POST /me/games/:game/finish     { result, key? }: a finished solo game; the server counts it (once per
//                                   `key`), keeps the best (per space, in range) and gives the
//                                   stickers it earns
// Gone (answer 404): POST /me/stickers (it took a sticker id), GET /me/play, POST /me/play/played and
// POST /me/games/luck/best (a best the phone reported, unchecked).
import { Hono } from "hono";
import { z } from "zod";
import { meOf, spaceDb } from "../auth/session.js";
import { countCards, finishGame, gamesState, markOpened, popularGames } from "../lib/games.js";
import { GAME } from "../lib/ids.js";
import { keyOfMove } from "../lib/duo.js";
import { rateLimiter } from "../lib/realtime.js";

export const gamesRoutes = new Hono();
const GAME_ID = /^[a-z0-9][a-z0-9-]{0,47}$/;
const RESULT_MAX_BYTES = 2048;

gamesRoutes.use("*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");
  await next();
});

const answer = (c, error) => {
  if (!error?.status) throw error;
  return c.json({ error: error.status === 404 ? "not_found" : error.status === 409 ? "busy" : "bad_request", message: error.message }, error.status);
};
const gameParam = (c) => {
  const game = c.req.param("game");
  if (!GAME_ID.test(game ?? "")) throw Object.assign(new Error("that game isn’t here ♡"), { status: 404 });
  return game;
};

gamesRoutes.get("/", async (c) => c.json(await gamesState(await spaceDb(c), meOf(c))));

gamesRoutes.get("/popular", async (c) => c.json(await popularGames(await spaceDb(c))));

// How many question cards were answered, by deck. Who asks is only checked, never written down (lib/games.js countCards).
const cardsAllowed = rateLimiter({ per: 6, ms: 60_000 });
const cardsBody = z.object({ decks: z.record(z.string().regex(/^[a-z]{2}$/), z.object({ n: z.number().int().min(1).max(60), far: z.number().int().min(0).max(10) }).strict()) }).strict();
gamesRoutes.post("/cards", async (c) => {
  const body = cardsBody.safeParse(await c.req.json().catch(() => null));
  if (!body.success || Object.keys(body.data.decks).length > 12) return c.json({ error: "bad_request", message: "That didn’t look right." }, 400);
  if (!cardsAllowed(meOf(c).userId)) return c.json({ error: "slow_down", message: "One moment ♡" }, 429);
  await countCards(await spaceDb(c), body.data.decks);
  return c.json({ ok: true });
});

gamesRoutes.post(`/${GAME}/opened`, async (c) => {
  try {
    return c.json({ played: await markOpened(await spaceDb(c), meOf(c), gameParam(c)) });
  } catch (error) {
    return answer(c, error);
  }
});

gamesRoutes.post(`/${GAME}/finish`, async (c) => {
  try {
    const game = gameParam(c);
    const text = await c.req.text().catch(() => "");
    if (Buffer.byteLength(text, "utf8") > RESULT_MAX_BYTES) return c.json({ error: "bad_request", message: "That result couldn’t be saved." }, 413);
    let body = null;
    try {
      body = text ? JSON.parse(text) : {};
    } catch {
      return c.json({ error: "bad_request", message: "That result couldn’t be saved." }, 400);
    }
    if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some((key) => key !== "result" && key !== "key")) return c.json({ error: "bad_request", message: "That result couldn’t be saved." }, 400);
    return c.json(await finishGame(await spaceDb(c), meOf(c), game, body.result ?? {}, { key: keyOfMove(body.key) }));
  } catch (error) {
    return answer(c, error);
  }
});
