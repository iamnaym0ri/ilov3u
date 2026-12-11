import { Hono } from "hono";
import { meOf, spaceDb } from "../auth/session.js";
import { ID } from "../lib/ids.js";
import { JarError, addJarNote, markPulled } from "../lib/jars.js";

// The jar's few plain routes (mounted at /jars, members only; lib/jars.js). The notes themselves
// are sealed items (/items); these only say which items are jar notes and when each was first drawn.
// When a new note joins the jar is GET /release/jar (routes/release.js).
//
//   PUT  /jars/notes/:id    the writer's sealed item goes in the partner's jar (the core sends it)
//   POST /jars/pulls/:id    the owner first drew that note (the core sends it)
export const jarRoutes = new Hono();

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function run(c, task) {
  try {
    return c.json(await task());
  } catch (error) {
    if (error instanceof JarError) return c.json({ error: error.code }, error.status);
    throw error;
  }
}

jarRoutes.put(`/notes/${ID}`, async (c) => {
  const id = c.req.param("id");
  if (!UUID.test(id)) return c.json({ error: "not_found" }, 404);
  return run(c, async () => addJarNote(await spaceDb(c), meOf(c), id));
});

jarRoutes.post(`/pulls/${ID}`, async (c) => {
  const id = c.req.param("id");
  if (!UUID.test(id)) return c.json({ error: "not_found" }, 404);
  return run(c, async () => markPulled(await spaceDb(c), meOf(c), id));
});
