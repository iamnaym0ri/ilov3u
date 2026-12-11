import { Hono } from "hono";
import { z } from "zod";
import { meOf, spaceDb } from "../auth/session.js";
import { NOTE_MAX } from "../../src/world/play/games/brain/secret-word/words.js";
import { SecretWordError, addWord, pickerView, deleteWord, editWord, savePlay, todayFor } from "../lib/secretWord.js";
import { ID } from "../lib/ids.js";

// The secret word game (src/world/play/games/brain/secret-word). Mounted at /me/games/secret-word
// (both of them play, each with their own streak and their own words) and /write/games/secret-word
// (each picks the other's words and sees how they did; never their own).

const fail = (c, error) => {
  if (error instanceof SecretWordError) return c.json({ error: error.code, message: error.message }, error.status);
  throw error;
};

export const secretWordRoutes = new Hono();
secretWordRoutes.get("/", async (c) => {
  const me = meOf(c);
  return c.json(await todayFor(await spaceDb(c), me.userId, { tz: me.tz }));
});

const playBody = z.object({ day: z.string().max(10), guesses: z.array(z.string().max(12)).max(6) }).strict();
secretWordRoutes.put("/play", async (c) => {
  const parsed = playBody.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "bad_guesses", message: "Those guesses couldn’t be saved." }, 400);
  try {
    return c.json({ play: await savePlay(await spaceDb(c), meOf(c).userId, parsed.data, { tz: meOf(c).tz }) });
  } catch (error) {
    return fail(c, error);
  }
});

export const secretWordPickRoutes = new Hono();
const word = z.string().max(20);
const day = z.string().max(10);
const note = z.string().max(NOTE_MAX + 20);
const addBody = z.object({ word, day: day.optional(), note: note.optional() }).strict();
const editBody = z
  .object({ word: word.optional(), day: day.optional(), note: note.optional() })
  .strict()
  .refine((body) => Object.keys(body).length > 0);

/** The person the desk picks words for: the caller's partner. */
const partnerOf = (me) => ({ userId: me.partnerId ?? null, tz: me.partnerTz ?? me.tz });
secretWordPickRoutes.use("*", async (c, next) => {
  if (!meOf(c).partnerId) return c.json({ error: "no_partner", message: "Your partner hasn’t joined yet." }, 404);
  await next();
});
secretWordPickRoutes.get("/", async (c) => c.json(await pickerView(await spaceDb(c), partnerOf(meOf(c)))));

secretWordPickRoutes.post("/", async (c) => {
  const parsed = addBody.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "bad_word", message: "A secret word is five letters, a to z." }, 400);
  try {
    return c.json(await addWord(await spaceDb(c), meOf(c).partnerId, parsed.data, { tz: partnerOf(meOf(c)).tz }), 201);
  } catch (error) {
    return fail(c, error);
  }
});

secretWordPickRoutes.patch(`/${ID}`, async (c) => {
  const parsed = editBody.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "bad_word", message: "That change couldn’t be saved." }, 400);
  try {
    return c.json(await editWord(await spaceDb(c), meOf(c).partnerId, c.req.param("id"), parsed.data, { tz: partnerOf(meOf(c)).tz }));
  } catch (error) {
    return fail(c, error);
  }
});

secretWordPickRoutes.delete(`/${ID}`, async (c) => {
  try {
    await deleteWord(await spaceDb(c), meOf(c).partnerId, c.req.param("id"), { tz: partnerOf(meOf(c)).tz });
    return c.json({ ok: true });
  } catch (error) {
    return fail(c, error);
  }
});
