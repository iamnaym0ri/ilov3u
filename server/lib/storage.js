// Where sealed files live (phase 4b; ENCRYPTION.md section 3, "Media", and decision 12). One
// adapter, two implementations:
// - local: a folder on this machine (MEDIA_DIR, default .data/media), for development and the
//   tests. Its signed links point back at this server (routes/media.js, /api/media/local).
// - supabase: Supabase Storage in ilov3u's own project (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
//   MEDIA_BUCKET, a private bucket), over its REST API with fetch: no client library. Configured
//   here, exercised once the owner has made the project (docs/phase-4.md, "The owner's Supabase step").
//
// Every object is ciphertext, stored at `spaces/<space id>/<object id>`, and only ever moves through
// short signed links: an upload link for one new path, a download link for five minutes. Nothing
// here ever sees a key. A report's files (phase 6a) are at `reports/<object id>`: uploaded the same
// way, never downloaded through this server (the owner's moderation tool reads them).
//
//   const s = storage();
//   const { url, method, headers, expiresAt } = await s.signUpload(path, { bytes, origin });
//   const { url } = await s.signDownload(path, { origin });
//   await s.stat(path);           // { size } or null
//   await s.remove([path, ...]);  // how many went
//   await s.removePrefix(`spaces/${spaceId}/`);
//   await s.copy(from, to);       // a legal hold's copy (phase 6b): `holds/<hold id>/<object id>`
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { createReadStream } from "node:fs";
import { copyFile, mkdir, open, readdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { env } from "../env.js";

/** How long a download link works, and how long an upload link may be used to start an upload. */
export const LINK_SECONDS = 5 * 60;
/** The largest sealed file: a 200 MB file and its padding and tags. */
export const OBJECT_MAX_BYTES = 256 * 1024 * 1024;
/** This server's route for the local adapter's links. */
export const LOCAL_ROUTE = "/api/media/local";

const SPACE = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const OBJECT = "[A-Za-z0-9_-]{22}"; // 128 random bits, base64url
const PATH = new RegExp(`^spaces/(${SPACE})/(${OBJECT})$`);
const REPORT_PATH = new RegExp(`^reports/(${OBJECT})$`);
const HOLD_PATH = new RegExp(`^holds/(${SPACE})/(${OBJECT})$`);
const PREFIX = new RegExp(`^(spaces|holds)/${SPACE}/$`);

/** A new object's id: 128 random bits, base64url. */
export const newObjectId = () => randomBytes(16).toString("base64url");
export const isObjectId = (id) => typeof id === "string" && new RegExp(`^${OBJECT}$`).test(id);
/** Where an object lives. */
export const objectPath = (spaceId, id) => `spaces/${spaceId}/${id}`;
/** { spaceId, id } for an object's path, or null. */
export function parseObjectPath(p) {
  const match = typeof p === "string" ? PATH.exec(p) : null;
  return match ? { spaceId: match[1], id: match[2] } : null;
}
export const spacePrefix = (spaceId) => `spaces/${spaceId}/`;
/** Where a report's file lives (phase 6a). */
export const reportPath = (id) => `reports/${id}`;
/** Where a legal hold keeps its copy of a held item's file (phase 6b), and the hold's folder. */
export const holdPath = (holdId, id) => `holds/${holdId}/${id}`;
export const holdPrefix = (holdId) => `holds/${holdId}/`;

/** { folder, id } for a space's object or a report's file, or null. */
function pathParts(p) {
  const object = parseObjectPath(p);
  if (object) return { folder: `spaces/${object.spaceId}`, id: object.id };
  const report = typeof p === "string" ? REPORT_PATH.exec(p) : null;
  if (report) return { folder: "reports", id: report[1] };
  const held = typeof p === "string" ? HOLD_PATH.exec(p) : null;
  return held ? { folder: `holds/${held[1]}`, id: held[2] } : null;
}

function checkPath(p) {
  if (!pathParts(p)) throw new Error("not an object path");
}

function checkPrefix(prefix) {
  if (!PREFIX.test(prefix)) throw new Error("not a space's or a hold's prefix");
}

const expiryOf = (now, seconds) => Math.floor(now / 1000) + seconds;

// ---------- local disk ----------

/**
 * Files under `dir`, by path. Its links are this server's own (`origin` + /api/media/local),
 * signed with HMAC-SHA256 under `secret`: the operation, the path, the expiry and (for an upload)
 * the most bytes it may carry.
 */
export function diskStorage({ dir, secret, now = () => Date.now() }) {
  if (!secret) throw new Error("the local media store needs SESSION_SECRET");
  const root = path.resolve(dir);
  const fileOf = (p) => {
    checkPath(p);
    return path.join(root, ...p.split("/"));
  };
  const signature = (op, p, e, n) => createHmac("sha256", secret).update(`ilov3u-media-local-v1|${op}|${p}|${e}|${n}`).digest("base64url");
  const link = (op, p, origin, seconds, n) => {
    const e = expiryOf(now(), seconds);
    const query = new URLSearchParams({ op, p, e: String(e), n: String(n), s: signature(op, p, e, n) });
    return { url: `${origin}${LOCAL_ROUTE}?${query}`, expiresAt: new Date(e * 1000).toISOString() };
  };
  return {
    name: "local",
    async signUpload(p, { bytes, origin, seconds = LINK_SECONDS }) {
      checkPath(p);
      return { ...link("put", p, origin, seconds, bytes), method: "PUT", headers: { "Content-Type": "application/octet-stream" } };
    },
    async signDownload(p, { origin, seconds = LINK_SECONDS }) {
      checkPath(p);
      return link("get", p, origin, seconds, 0);
    },
    /** A link's query, checked: { path, maxBytes } when it's ours, unexpired and for `op`; else null. */
    verify(query, op) {
      const { p, e, n, s } = query;
      if (query.op !== op || !pathParts(p) || !/^\d{1,12}$/.test(e ?? "") || !/^\d{1,12}$/.test(n ?? "") || typeof s !== "string") return null;
      if (Number(e) * 1000 < now()) return null;
      const want = Buffer.from(signature(op, p, Number(e), Number(n)));
      const got = Buffer.from(s);
      if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
      return { path: p, maxBytes: Number(n) };
    },
    /**
     * Writes an upload from a web stream (at most `maxBytes`; never over an existing object).
     * Returns "ok", "exists" or "too_big".
     */
    async put(p, body, maxBytes) {
      const file = fileOf(p);
      await mkdir(path.dirname(file), { recursive: true });
      try {
        await stat(file);
        return "exists";
      } catch {
        // Not there yet: the usual case.
      }
      const temp = `${file}.${randomBytes(6).toString("hex")}.part`;
      const handle = await open(temp, "wx");
      let written = 0;
      try {
        for await (const chunk of body ?? []) {
          written += chunk.byteLength;
          if (written > maxBytes) {
            await handle.close();
            await rm(temp, { force: true });
            return "too_big";
          }
          await handle.write(chunk);
        }
        await handle.close();
        await rename(temp, file);
        return "ok";
      } catch (error) {
        await handle.close().catch(() => {});
        await rm(temp, { force: true });
        throw error;
      }
    },
    /** { size, stream(start, end) } for a stored object, or null. */
    async read(p) {
      const file = fileOf(p);
      try {
        const info = await stat(file);
        return { size: info.size, stream: (start, end) => createReadStream(file, { start, end }) };
      } catch {
        return null;
      }
    },
    async stat(p) {
      try {
        return { size: (await stat(fileOf(p))).size };
      } catch {
        return null;
      }
    },
    /** Copies one stored object to a new path (a legal hold's copy); false when there's none. */
    async copy(from, to) {
      const source = fileOf(from);
      const target = fileOf(to);
      try {
        await stat(source);
      } catch {
        return false;
      }
      await mkdir(path.dirname(target), { recursive: true });
      await copyFile(source, target);
      return true;
    },
    async remove(paths) {
      let removed = 0;
      for (const p of paths) {
        try {
          await stat(fileOf(p));
          await rm(fileOf(p), { force: true });
          removed += 1;
        } catch {
          // Already gone.
        }
      }
      return removed;
    },
    async removePrefix(prefix) {
      checkPrefix(prefix);
      const folder = path.join(root, ...prefix.split("/").filter(Boolean));
      let count = 0;
      try {
        count = (await readdir(folder)).filter((name) => !name.endsWith(".part")).length;
      } catch {
        return 0;
      }
      await rm(folder, { recursive: true, force: true });
      return count;
    },
    /** Every object path under a space (the tests' check that nothing was left). */
    async list(prefix) {
      checkPrefix(prefix);
      const folder = path.join(root, ...prefix.split("/").filter(Boolean));
      try {
        return (await readdir(folder)).filter((name) => !name.endsWith(".part")).map((name) => `${prefix}${name}`);
      } catch {
        return [];
      }
    },
  };
}

// ---------- Supabase Storage ----------

/** "storage-400-Bucket_not_found": a refusal's status and the storage's error name, for the log. */
export const storageCode = (status, data) => {
  const name = typeof data?.error === "string" ? data.error.replace(/[^A-Za-z0-9_.-]+/g, "_").replace(/^_+|_+$/g, "") : "";
  return `storage-${Number(status) || 0}${name ? `-${name}` : ""}`.slice(0, 40);
};

/**
 * Supabase Storage's REST API (storage/v1), with the project's service-role key. Upload links are
 * Supabase's own signed upload URLs (one path, upsert off); download links its signed URLs.
 * `fetch` is passed in by the tests.
 */
export function supabaseStorage({ url, key, bucket, fetch: fetchImpl = globalThis.fetch, now = () => Date.now() }) {
  if (!url || !key || !bucket) throw new Error("Supabase Storage needs SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and MEDIA_BUCKET");
  const base = `${url.replace(/\/+$/, "")}/storage/v1`;
  const call = async (method, part, body) => {
    const response = await fetchImpl(`${base}${part}`, {
      method,
      headers: { Authorization: `Bearer ${key}`, apikey: key, ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    // The status and the storage's own error name only (#445: its log said just "Error"): its
    // message may echo the request, and this goes to logs (lib/logSafe.js logs `code`, nothing else).
    if (!response.ok) throw Object.assign(new Error(`storage answered ${response.status}`), { status: response.status, code: storageCode(response.status, data) });
    return data;
  };
  const listPage = (prefix, search, offset) => call("POST", `/object/list/${bucket}`, { prefix, search, limit: 1000, offset, sortBy: { column: "name", order: "asc" } });
  return {
    name: "supabase",
    async signUpload(p) {
      checkPath(p);
      const data = await call("POST", `/object/upload/sign/${bucket}/${p}`, {});
      if (typeof data?.url !== "string" || !data.url.startsWith("/")) throw new Error("storage gave no upload link");
      // Supabase's upload links last two hours (its own fixed time); the path can be written once.
      return {
        url: `${base}${data.url}`,
        method: "PUT",
        headers: { "Content-Type": "application/octet-stream", "x-upsert": "false" },
        expiresAt: new Date(now() + 2 * 3600 * 1000).toISOString(),
      };
    },
    async signDownload(p, { seconds = LINK_SECONDS } = {}) {
      checkPath(p);
      const data = await call("POST", `/object/sign/${bucket}/${p}`, { expiresIn: seconds });
      const signed = data?.signedURL ?? data?.signedUrl;
      if (typeof signed !== "string" || !signed.startsWith("/")) throw new Error("storage gave no download link");
      return { url: `${base}${signed}`, expiresAt: new Date(now() + seconds * 1000).toISOString() };
    },
    async stat(p) {
      const parsed = pathParts(p);
      if (!parsed) throw new Error("not an object path");
      const rows = await listPage(parsed.folder, parsed.id, 0);
      const row = Array.isArray(rows) ? rows.find((r) => r?.name === parsed.id) : null;
      if (!row) return null;
      const size = Number(row.metadata?.size ?? row.metadata?.contentLength);
      return { size: Number.isFinite(size) ? size : 0 };
    },
    /** Copies one stored object within the bucket (Supabase's object copy); false when there's none. */
    async copy(from, to) {
      checkPath(from);
      checkPath(to);
      try {
        await call("POST", "/object/copy", { bucketId: bucket, sourceKey: from, destinationKey: to });
        return true;
      } catch (error) {
        if (error?.status === 404 || error?.status === 400) return false;
        throw error;
      }
    },
    async remove(paths) {
      paths.forEach(checkPath);
      let removed = 0;
      for (let i = 0; i < paths.length; i += 1000) {
        const data = await call("DELETE", `/object/${bucket}`, { prefixes: paths.slice(i, i + 1000) });
        removed += Array.isArray(data) ? data.length : 0;
      }
      return removed;
    },
    async removePrefix(prefix) {
      checkPrefix(prefix);
      const folder = prefix.replace(/\/$/, "");
      let removed = 0;
      // Delete page by page until the folder lists empty (each delete shifts what's left).
      for (let round = 0; round < 10_000; round += 1) {
        const rows = await listPage(folder, "", 0);
        const names = (Array.isArray(rows) ? rows : []).map((r) => r?.name).filter((name) => typeof name === "string" && name !== ".emptyFolderPlaceholder");
        if (!names.length) break;
        removed += await this.remove(names.map((name) => `${folder}/${name}`));
      }
      return removed;
    },
    async list(prefix) {
      checkPrefix(prefix);
      const folder = prefix.replace(/\/$/, "");
      const out = [];
      for (let offset = 0; ; offset += 1000) {
        const rows = await listPage(folder, "", offset);
        const names = (Array.isArray(rows) ? rows : []).map((r) => r?.name).filter((name) => typeof name === "string" && name !== ".emptyFolderPlaceholder");
        out.push(...names.map((name) => `${folder}/${name}`));
        if (names.length < 1000) return out;
      }
    },
  };
}

// ---------- this server's ----------

let current = null;

/** The store this server uses (from its configuration), made on first use. */
export function storage() {
  if (current) return current;
  if (env.mediaStorage === "supabase" && env.supabaseUrl && env.supabaseServiceKey) current = supabaseStorage({ url: env.supabaseUrl, key: env.supabaseServiceKey, bucket: env.mediaBucket });
  else if (env.mediaStorage === "local" && env.devTools) current = diskStorage({ dir: env.mediaDir, secret: env.sessionSecret });
  // Not connected yet (production before the owner's Supabase step): uploads answer 503.
  else throw Object.assign(new Error("media storage isn't configured"), { status: 503 });
  return current;
}

/** The tests: a store of their own (or null to go back to the configured one). */
export function useStorage(store) {
  current = store;
}
