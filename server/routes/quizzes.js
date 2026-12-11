import { Hono } from "hono";
import { z } from "zod";
import { meOf, meOnDevice, spaceDb } from "../auth/session.js";
import { background } from "../lib/background.js";
import { answerQuiz, createQuiz, deleteQuiz, getQuiz, listHistory, markSeen, overview, summary } from "../lib/quizzes.js";
import { ID } from "../lib/ids.js";

// Quizzes for each other, mounted at /api/me/quizzes behind a
// signed-in person. The rules live in lib/quizzes.js; notifications go out after the response.
export const quizRoutes = new Hono();

const fail = (c, error, fallback) =>
  c.json(
    { error: error.code ?? (error.status === 429 ? "slow_down" : error.status === 404 ? "not_found" : error.status === 409 ? "conflict" : "bad_request"), message: error.status ? error.message : fallback },
    error.status ?? 400,
  );

quizRoutes.use("*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");
  await next();
});

quizRoutes.get("/", async (c) => c.json(await overview(await spaceDb(c), await meOnDevice(c))));

quizRoutes.get("/summary", async (c) => c.json(await summary(await spaceDb(c), meOf(c))));

quizRoutes.get("/history", async (c) => {
  const query = z.object({ before: z.string().datetime({ offset: true }).optional() }).strict().safeParse(c.req.query());
  if (!query.success) return c.json({ error: "bad_page", message: "That page couldn’t open." }, 400);
  return c.json(await listHistory(await spaceDb(c), meOf(c), query.data));
});

quizRoutes.get(`/${ID}`, async (c) => {
  const quiz = await getQuiz(await spaceDb(c), meOf(c), c.req.param("id"));
  return quiz ? c.json(quiz) : c.json({ error: "not_found", message: "That quiz isn’t here any more." }, 404);
});

quizRoutes.post("/", async (c) => {
  try {
    const quiz = await createQuiz(await spaceDb(c), await meOnDevice(c), await c.req.json().catch(() => null), { after: background });
    return c.json(quiz, 201);
  } catch (error) {
    return fail(c, error, "That quiz couldn’t be sent.");
  }
});

quizRoutes.post(`/${ID}/answer`, async (c) => {
  try {
    const quiz = await answerQuiz(await spaceDb(c), await meOnDevice(c), c.req.param("id"), await c.req.json().catch(() => null), { after: background });
    return c.json(quiz);
  } catch (error) {
    return fail(c, error, "That answer didn’t go through. Try again?");
  }
});

quizRoutes.post(`/${ID}/seen`, async (c) => {
  const ok = await markSeen(await spaceDb(c), meOf(c), c.req.param("id"));
  return c.json({ ok });
});

quizRoutes.delete(`/${ID}`, async (c) => {
  try {
    const ok = await deleteQuiz(await spaceDb(c), meOf(c), c.req.param("id"));
    return ok ? c.json({ ok }) : c.json({ error: "not_found", message: "That quiz isn’t here any more." }, 404);
  } catch (error) {
    return fail(c, error, "That didn’t work. Try again?");
  }
});
