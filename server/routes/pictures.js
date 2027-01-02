// The pictures of the question cards (round 15), in packs (shared/picturePack.js): GET /pictures/012. They're ours to show anybody and the
// same for everyone, so nobody has to say who they are: the phone asks without its session, a whole pack at a time, and keeps it.
import { readFile } from "node:fs/promises";
import { Hono } from "hono";
import { PACK } from "../../shared/picturePack.js";

export const pictureRoutes = new Hono();
/** Where the packs lie (a test puts its own there). */
export const shelf = { dir: new URL("../pictures/", import.meta.url) };

pictureRoutes.get("/:pack{[0-9]{3}}", async (c) => {
  const pack = c.req.param("pack");
  const bytes = PACK.test(pack) ? await readFile(new URL(`${pack}.pack`, shelf.dir)).catch(() => null) : null;
  if (!bytes) return c.json({ error: "not_found", message: "Nothing lives at this address." }, 404);
  c.header("Cache-Control", "public, max-age=31536000, immutable");
  c.header("Content-Type", "application/octet-stream");
  return c.body(bytes);
});
