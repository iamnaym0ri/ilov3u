import { Hono } from "hono";
import { z } from "zod";
import { meOf, spaceDb } from "../auth/session.js";
import { SecretWordError, addWord, deleteWord, editWord, guessWord, pickerView, todayFor } from "../lib/secretWord.js";
import { MAX_LENGTH, MIN_LENGTH } from "../../shared/games/secretWord.js";
import { ID } from "../lib/ids.js";
import { checkSealedParts } from "../lib/duo.js";

// The secret word (src/world/play/games/brain/secret-word; phase 7a: sealed, lib/secretWord.js).
// Mounted at /me/games/secret-word (each plays the words their partner set):
//   GET  /                  today's puzzle: its sealed key's id, the colours so far, the streak
//   POST /guess             { day, pos, has, cls, guesses? }: a guess as tags (and the id of the
//                           guesser's sealed list of their guesses); answers with its colours
// and /write/games/secret-word (each sets the other's words, never their own):
//   GET  /                  the partner's set days and how they did (colours only)
//   POST /                  { day, key, pos, has }: a word's key item and its tags
//   PATCH /:id              { day? , key?, pos?, has? }   DELETE /:id
// Gone (404): PUT /me/games/secret-word/play (plain guesses), and the tin's words.

const fail = (c, error) => {
  if (error instanceof SecretWordError) return c.json({ error: error.code, message: error.message }, error.status);
  if (error?.status) return c.json({ error: error.status === 409 ? "not_here" : "bad_word", message: error.message }, error.status);
  throw error;
};

export const secretWordRoutes = new Hono();
secretWordRoutes.use("*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");
  await next();
});
secretWordRoutes.get("/", async (c) => c.json(await todayFor(await spaceDb(c), meOf(c))));

// A word is 4 to 7 letters (phase 7b): a tag a letter; lib/secretWord.js checks each list's length.
const tags = z.array(z.string().max(64)).min(MIN_LENGTH).max(MAX_LENGTH);
const guessBody = z.object({ day: z.string().max(10), pos: tags, has: tags, cls: z.array(z.number().int()).min(MIN_LENGTH).max(MAX_LENGTH), guesses: z.string().max(64).optional() }).strict();
secretWordRoutes.post("/guess", async (c) => {
  const parsed = guessBody.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "bad_guess", message: "That guess didn’t come through sealed, try again?" }, 400);
  try {
    const db = await spaceDb(c);
    if (parsed.data.guesses) await checkSealedParts(db, meOf(c), [parsed.data.guesses]);
    return c.json(await guessWord(db, meOf(c), parsed.data));
  } catch (error) {
    return fail(c, error);
  }
});

export const secretWordPickRoutes = new Hono();
const day = z.string().max(10);
const key = z.string().max(64);
const addBody = z.object({ day, key, pos: tags, has: tags }).strict();
const editBody = z
  .object({ day: day.optional(), key: key.optional(), pos: tags.optional(), has: tags.optional() })
  .strict()
  .refine((body) => Object.keys(body).length > 0);

/** The person the desk sets words for: the caller's partner. */
const partnerTz = (me) => me.partnerTz ?? me.tz;
secretWordPickRoutes.use("*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");
  if (!meOf(c).partnerId) return c.json({ error: "no_partner", message: "Your partner hasn’t joined yet." }, 404);
  await next();
});
secretWordPickRoutes.get("/", async (c) => c.json(await pickerView(await spaceDb(c), meOf(c).partnerId, { tz: partnerTz(meOf(c)) })));

secretWordPickRoutes.post("/", async (c) => {
  const parsed = addBody.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "bad_word", message: "That word didn’t come through sealed, try again?" }, 400);
  try {
    const db = await spaceDb(c);
    // The word's key is the setter's own sealed item in this space.
    await checkSealedParts(db, meOf(c), [parsed.data.key]);
    return c.json(await addWord(db, meOf(c).partnerId, parsed.data, { tz: partnerTz(meOf(c)) }), 201);
  } catch (error) {
    return fail(c, error);
  }
});

secretWordPickRoutes.patch(`/${ID}`, async (c) => {
  const parsed = editBody.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "bad_word", message: "That change couldn’t be saved." }, 400);
  try {
    const db = await spaceDb(c);
    if (parsed.data.key) await checkSealedParts(db, meOf(c), [parsed.data.key]);
    return c.json(await editWord(db, meOf(c).partnerId, c.req.param("id"), parsed.data, { tz: partnerTz(meOf(c)) }));
  } catch (error) {
    return fail(c, error);
  }
});

secretWordPickRoutes.delete(`/${ID}`, async (c) => {
  try {
    await deleteWord(await spaceDb(c), meOf(c).partnerId, c.req.param("id"), { tz: partnerTz(meOf(c)) });
    return c.json({ ok: true });
  } catch (error) {
    return fail(c, error);
  }
});
