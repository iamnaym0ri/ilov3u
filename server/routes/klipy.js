import { Hono } from "hono";
import { z } from "zod";
import { env } from "../env.js";

// GIFs come from KLIPY in direct mode (phase 6c): the phone searches KLIPY itself with the app's
// key (src/lib/gifs.js), so the words never reach this server, and a GIF message holds the item's
// slug and its KLIPY address; the partner's phone loads it from KLIPY. The old search route
// (POST /api/me/gifs, which asked GIPHY for the phone) is gone.
//
// GET /api/me/klipy tells a signed-in phone how to search:
// - `{ key, privateMode }` once KLIPY_APP_KEY is set. privateMode (GIF_PRIVATE_MODE=1, off at
//   launch) turns on the sealed-copy path instead: the sender's phone fetches the chosen GIF and
//   seals it into the message as its own file, so the partner's phone never contacts KLIPY. It
//   waits for KLIPY's written OK to keep copies.
// - `{ fixture: true, privateMode }` on a development or test server with no key: the picker asks
//   POST /api/me/klipy/fixture instead, which answers from scripts/fixtures/klipy-search.json (our
//   own drawn GIFs as data: URLs, nothing fetched). Never in production (env.devTools).
// - 503 otherwise: GIFs aren't switched on yet.
// Nothing here logs or keeps what anyone searched for.
export const klipyRoutes = new Hono();

const GIF_PAGE = 24;
const klipyKey = () => (process.env.KLIPY_APP_KEY ?? "").trim();
export const gifPrivateMode = () => process.env.GIF_PRIVATE_MODE === "1";

klipyRoutes.use("*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");
  await next();
});

klipyRoutes.get("/", (c) => {
  const privateMode = gifPrivateMode();
  if (klipyKey()) return c.json({ key: klipyKey(), privateMode });
  if (env.devTools) return c.json({ fixture: true, privateMode });
  return c.json({ error: "not_configured", message: "GIFs aren’t switched on yet." }, 503);
});

let fixtureData = null;
async function fixturePage(q, page) {
  if (!fixtureData) {
    const { readFile } = await import("node:fs/promises");
    fixtureData = JSON.parse(await readFile(new URL("../../scripts/fixtures/klipy-search.json", import.meta.url), "utf8")).data.data;
  }
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const found = words.length ? fixtureData.filter((gif) => words.some((word) => gif.title.toLowerCase().includes(word))) : fixtureData;
  const all = found.length ? found : fixtureData;
  const data = all.slice((page - 1) * GIF_PAGE, page * GIF_PAGE);
  return { result: true, data: { data, current_page: page, per_page: GIF_PAGE, has_next: page * GIF_PAGE < all.length } };
}

klipyRoutes.post("/fixture", async (c) => {
  if (!env.devTools || klipyKey()) return c.json({ error: "not_found", message: "Nothing lives at this address." }, 404);
  const body = await c.req.json().catch(() => null);
  const query = z.object({ q: z.string().trim().max(60).optional(), page: z.number().int().min(1).max(20).optional() }).strict().safeParse(body);
  if (!query.success) return c.json({ error: "bad_search", message: "That search didn’t work." }, 400);
  return c.json(await fixturePage(query.data.q ?? "", query.data.page ?? 1));
});
