// Play together, mounted at /api/me/duo behind a signed-in person (answers speak in seats, lib/duo.js).
//   GET  /me/duo                    every game's live match, scores, where the other one is
//   GET  /me/duo/games/:game        one game: its match (as this person sees it), scores, presence
//   GET  /me/duo/games/:game/history  its last finished matches
//   GET  /me/duo/results            every finished match's outcome (no boards), counted on the phone
//   POST /me/duo/games/:game/start  { options? } a new match (or the live one)
//   POST /me/duo/matches/:id/move   { version, move, key? } (`key`: the same one again plays once)
//   POST /me/duo/matches/:id/end    stop early (head to head: the other one wins)
//   POST /me/duo/matches/:id/nudge  "I'm waiting for you ♡"
//   GET  /me/duo/matches/:id        { game, status }: which game a notification's match is (U5)
//   GET  /me/duo/games/:game/pulse  { live: { id, version }, them, serverNow }: cheap "anything new?"
//   POST /me/duo/here               { game | null } heartbeat while a game is open
import { Hono } from "hono";
import { z } from "zod";
import { meOf, spaceDb } from "../auth/session.js";
import { background } from "../lib/background.js";
import { errorLabel } from "../lib/logSafe.js";
import { MOVE_MAX_BYTES, duoGame, duoHistory, duoMatchGame, duoPulse, duoResults, duoSummary, endDuo, moveDuo, nudgeDuo, setHere, startDuo } from "../lib/duo.js";
import { GAME as GAME_PARAM, ID } from "../lib/ids.js";

export const duoRoutes = new Hono();

const GAME = /^[a-z0-9-]{1,40}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODES = { 404: "not_found", 409: "conflict", 429: "slow_down" };

const fail = (c, error, fallback) => {
  if (!error?.status) console.error("duo:", errorLabel(error));
  return c.json(
    { error: CODES[error?.status] ?? "bad_request", message: error?.status ? error.message : fallback, serverNow: Date.now(), ...(error?.match !== undefined ? { match: error.match } : {}) },
    error?.status ?? 500,
  );
};
const body = (c) => c.req.json().catch(() => null);
const gameParam = (c) => {
  const game = c.req.param("game");
  if (!GAME.test(game ?? "")) throw Object.assign(new Error("that game isn’t here ♡"), { status: 404 });
  return game;
};
const idParam = (c) => {
  const id = c.req.param("id");
  if (!UUID.test(id ?? "")) throw Object.assign(new Error("that game isn’t here any more ♡"), { status: 404 });
  return id;
};

duoRoutes.use("*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");
  await next();
});

duoRoutes.get("/", async (c) => {
  try {
    return c.json(await duoSummary(await spaceDb(c), meOf(c)));
  } catch (error) {
    return fail(c, error, "couldn’t load the games ♡");
  }
});

duoRoutes.get("/results", async (c) => {
  try {
    return c.json(await duoResults(await spaceDb(c), meOf(c)));
  } catch (error) {
    return fail(c, error, "couldn’t load the games ♡");
  }
});

duoRoutes.get(`/games/${GAME_PARAM}`, async (c) => {
  try {
    return c.json(await duoGame(await spaceDb(c), meOf(c), gameParam(c)));
  } catch (error) {
    return fail(c, error, "couldn’t load that game ♡");
  }
});

duoRoutes.get(`/games/${GAME_PARAM}/pulse`, async (c) => {
  try {
    return c.json(await duoPulse(await spaceDb(c), meOf(c), gameParam(c)));
  } catch (error) {
    return fail(c, error, "couldn’t check the game ♡");
  }
});

duoRoutes.get(`/games/${GAME_PARAM}/history`, async (c) => {
  try {
    // ?limit= (1–50, default 20): a game that filters its history (unfinished monsters) asks for more.
    const limit = Math.max(1, Math.min(50, Number.parseInt(c.req.query("limit") ?? "", 10) || 20));
    return c.json({ matches: await duoHistory(await spaceDb(c), meOf(c), gameParam(c), { limit }) });
  } catch (error) {
    return fail(c, error, "couldn’t load the history ♡");
  }
});

duoRoutes.post(`/games/${GAME_PARAM}/start`, async (c) => {
  try {
    const input = z.object({ options: z.record(z.string(), z.unknown()).optional() }).nullable().catch(null).parse(await body(c)) ?? {};
    const game = await startDuo(await spaceDb(c), meOf(c), gameParam(c), input, { after: background });
    return c.json(game, game.existing ? 200 : 201);
  } catch (error) {
    return fail(c, error, "that game couldn’t start, try again? ♡");
  }
});

duoRoutes.post(`/matches/${ID}/move`, async (c) => {
  try {
    const text = await c.req.text().catch(() => "");
    if (Buffer.byteLength(text, "utf8") > MOVE_MAX_BYTES) return c.json({ error: "bad_request", message: "that’s too big to send ♡" }, 413);
    let input = null;
    try {
      input = JSON.parse(text);
    } catch {
      input = null;
    }
    if (!input || !Number.isInteger(input.version)) return c.json({ error: "bad_request", message: "that move didn’t make sense ♡" }, 400);
    return c.json({ ...(await moveDuo(await spaceDb(c), meOf(c), idParam(c), input, { after: background })), serverNow: Date.now() });
  } catch (error) {
    return fail(c, error, "that move didn’t go through, try again? ♡");
  }
});

duoRoutes.get(`/matches/${ID}`, async (c) => {
  try {
    return c.json(await duoMatchGame(await spaceDb(c), meOf(c), idParam(c)));
  } catch (error) {
    return fail(c, error, "that game isn’t here any more ♡");
  }
});

duoRoutes.post(`/matches/${ID}/end`, async (c) => {
  try {
    return c.json(await endDuo(await spaceDb(c), meOf(c), idParam(c), { after: background }));
  } catch (error) {
    return fail(c, error, "couldn’t end that game ♡");
  }
});

duoRoutes.post(`/matches/${ID}/nudge`, async (c) => {
  try {
    return c.json(await nudgeDuo(await spaceDb(c), meOf(c), idParam(c), { after: background }));
  } catch (error) {
    return fail(c, error, "that nudge didn’t go through ♡");
  }
});

duoRoutes.post("/here", async (c) => {
  try {
    const input = await body(c);
    const game = input?.game == null ? null : String(input.game);
    if (game !== null && !GAME.test(game)) return c.json({ error: "bad_request", message: "that game isn’t here ♡" }, 400);
    return c.json(await setHere(await spaceDb(c), meOf(c), game));
  } catch (error) {
    return fail(c, error, "couldn’t say hi ♡");
  }
});
