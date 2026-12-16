import { Hono } from "hono";
import { getDb } from "../db/client.js";
import { bearerToken, readAuth, readSession, sessionBody } from "../auth/session.js";
import { fullSession } from "../lib/comingBack.js";

// The session as the page sees it (lib/comingBack.js fullSession). Signing in and out is /auth
// (routes/auth.js).
export const sessionRoutes = new Hono();

sessionRoutes.get("/", async (c) => {
  c.header("Cache-Control", "private, no-store");
  const auth = await readAuth(c);
  // A token that no longer works (run out, signed out, or its account paused: #352) is a 401, as on
  // every other route, so the app refreshes it and learns which (src/lib/api.js). No token at all is
  // simply nobody.
  if (!auth && bearerToken(c)) return c.json({ error: "signed_out", message: "Sign in again to open this." }, 401);
  if (!auth || auth.extension) return c.json(sessionBody(null));
  return c.json(await fullSession(await getDb(), await readSession(c), auth));
});
