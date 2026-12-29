import { Hono } from "hono";
import { z } from "zod";
import { Readable } from "node:stream";
import { meOf, spaceDb } from "../auth/session.js";
import { limited, tooMany } from "../auth/rateLimit.js";
import { MediaError, createUpload, deleteUpload, downloadLink, storageUse } from "../lib/mediaObjects.js";
import { isObjectId, storage } from "../lib/storage.js";
import { getDb } from "../db/client.js";
import { plusOf } from "../lib/plus.js";
import { LIMITS_ON } from "../../shared/limits.js";

// Sealed files (phase 4b; ENCRYPTION.md section 3, "Media"; lib/mediaObjects.js, lib/storage.js).
// The phone seals a file with its own key (the core's seal_file), then:
//   POST   /api/media          { size }  → { id, upload: { url, method, headers, expiresAt } }
//   (PUT the sealed bytes to upload.url; the item that carries the file names `id` in PUT /items)
//   GET    /api/media/:id                → { id, size, url, expiresAt }: a five-minute download link
//   DELETE /api/media/:id                → takes back an upload no item has claimed
//                                           With LIMITS_ON: 402 { error: "no_room" } for a big file when
//                                           the two of them are over their room (lib/mediaObjects.js)
//   GET    /api/media/usage              → { bytes, limit, over, blocked }: the space's stored bytes
//                                           against its plan (`blocked`: never while LIMITS_ON is off)
// Members of the space only: another space's file looks like no file at all. The widgets and
// notification extensions (their extension key) may fetch download links, for thumbnails.
//
// The local adapter's links come back here (/api/media/local?op=…&s=…), signed, with no session:
// development and the tests only (production keeps files in Supabase Storage).
export const mediaRoutes = new Hono();
export const mediaLocalRoutes = new Hono();

mediaRoutes.use("*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");
  await next();
});

const run = async (c, task) => {
  try {
    return c.json(await task());
  } catch (error) {
    if (error instanceof MediaError) return c.json({ error: error.code }, error.status);
    if (error?.status === 503) return c.json({ error: "not_configured", message: "File storage isn't connected yet." }, 503);
    throw error;
  }
};

const origin = (c) => new URL(c.req.url).origin;
/** Whether this space has plus, whoever of the two pays. Asked only while the limits are on. */
const hasPlus = async (c) => LIMITS_ON && (await plusOf(await getDb(), meOf(c).userId)).on;
// Hono reads `{…}` as the pattern, so no counted braces inside; the length is checked below.
const OBJECT_ID = "{[A-Za-z0-9_-]+}";

mediaRoutes.post("/", async (c) => {
  const me = meOf(c);
  if (me.extension) return c.json({ error: "forbidden" }, 403);
  if (me.readOnly) return c.json({ error: "space_closed", message: "This space is closed. You can still read it for a few days." }, 409);
  const parsed = z.object({ size: z.number().int() }).strict().safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "bad_request" }, 400);
  if (limited(`media:${me.userId}`, 120, 10 * 60 * 1000)) return tooMany(c);
  return run(c, async () => createUpload(await spaceDb(c), me, parsed.data, { origin: origin(c), paid: () => hasPlus(c) }));
});

// Before the id routes: "usage" isn't an object id.
mediaRoutes.get("/usage", async (c) => c.json(await storageUse(await spaceDb(c), { paid: await hasPlus(c) })));

// A malformed id is the plain 404 before anything else (scripts/test-route-ids.mjs).
mediaRoutes.use(`/:id${OBJECT_ID}`, async (c, next) => {
  if (!isObjectId(c.req.param("id"))) return c.json({ error: "not_found" }, 404);
  await next();
});

mediaRoutes.get(`/:id${OBJECT_ID}`, (c) => run(c, async () => downloadLink(await spaceDb(c), meOf(c), c.req.param("id"), { origin: origin(c) })));

mediaRoutes.delete(`/:id${OBJECT_ID}`, async (c) => {
  if (meOf(c).extension) return c.json({ error: "forbidden" }, 403);
  return run(c, async () => deleteUpload(await spaceDb(c), meOf(c), c.req.param("id")));
});

// ---------- the local adapter's signed links ----------

const notHere = (c) => c.json({ error: "not_found", message: "Nothing lives at this address." }, 404);
const local = () => {
  try {
    const store = storage();
    return store.name === "local" ? store : null;
  } catch {
    return null;
  }
};

mediaLocalRoutes.use("*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");
  c.header("X-Content-Type-Options", "nosniff");
  await next();
});

mediaLocalRoutes.put("/", async (c) => {
  const store = local();
  if (!store) return notHere(c);
  const link = store.verify(c.req.query(), "put");
  if (!link) return c.json({ error: "link_expired" }, 403);
  const length = Number(c.req.header("content-length") ?? NaN);
  if (Number.isFinite(length) && length > link.maxBytes) return c.json({ error: "too_big" }, 413);
  const outcome = await store.put(link.path, c.req.raw.body, link.maxBytes);
  if (outcome === "exists") return c.json({ error: "exists" }, 409);
  if (outcome === "too_big") return c.json({ error: "too_big" }, 413);
  return c.body(null, 200);
});

mediaLocalRoutes.get("/", async (c) => {
  const store = local();
  if (!store) return notHere(c);
  const link = store.verify(c.req.query(), "get");
  // A session doesn't open a file here: only a link the API signed.
  if (!link) return c.json({ error: "link_expired" }, 403);
  const file = await store.read(link.path);
  if (!file) return notHere(c);
  const headers = { "Content-Type": "application/octet-stream", "Accept-Ranges": "bytes" };
  const range = c.req.header("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (!range || (!range[1] && !range[2])) {
    return new Response(file.size ? Readable.toWeb(file.stream(0, file.size - 1)) : "", { headers: { ...headers, "Content-Length": String(file.size) } });
  }
  const start = range[1] ? Number(range[1]) : Math.max(0, file.size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(file.size - 1, Number(range[2])) : file.size - 1;
  if (start > end || start >= file.size) return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${file.size}` } });
  return new Response(Readable.toWeb(file.stream(start, end)), {
    status: 206,
    headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${file.size}`, "Content-Length": String(end - start + 1) },
  });
});
