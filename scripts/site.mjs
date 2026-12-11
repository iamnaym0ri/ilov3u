// The built site (dist/) as scripts/serve.mjs serves it next to the API, from one process: in
// production that is Railway's one replica at the site's domain (docs/deploy.md). The headers that
// matter there:
//   - /.well-known/apple-app-site-association goes as JSON (Apple reads passkeys and invite links
//     from it; the file has no extension);
//   - the page and /app-bundle/latest.json are never cached (a phone must see a new release), while
//     /assets/* carry a content hash in their names and are cached for a year;
//   - nothing is served from outside the folder, and an unknown path gets the page (/pair and the
//     app's other routes).
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

export const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp",
  ".woff2": "font/woff2", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".zip": "application/zip",
};
const AASA = "/.well-known/apple-app-site-association";
const FRESH = new Set(["/index.html", "/app-bundle/latest.json", AASA]);

/** The headers one file of the site goes with (`relative`: its path from the folder, with a leading /). */
export function siteHeaders(relative) {
  const type = relative === AASA ? "application/json" : (TYPES[path.extname(relative)] ?? "application/octet-stream");
  const cache = FRESH.has(relative) ? "no-cache" : relative.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "public, max-age=300";
  return { "Content-Type": type, "Cache-Control": cache, "X-Content-Type-Options": "nosniff" };
}

/** The file at `relative` inside `root`, or null (missing, a folder, or outside the folder). */
async function file(root, relative) {
  const full = path.resolve(root, `.${relative}`);
  if (!full.startsWith(root + path.sep)) return null;
  const info = await stat(full).catch(() => null);
  if (!info?.isFile()) return null;
  return { body: await readFile(full), relative: `/${path.relative(root, full).split(path.sep).join("/")}` };
}

/** A fetch handler for the site's GETs: the file, or the page for an app route. */
export function siteHandler(root) {
  const folder = path.resolve(root);
  return async (request) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(request.url).pathname);
    } catch {
      return new Response("Bad path", { status: 400 });
    }
    const found = (await file(folder, pathname)) ?? (await file(folder, "/index.html"));
    if (!found) return new Response("Build the app first: npm run build", { status: 503 });
    return new Response(request.method === "HEAD" ? null : found.body, { status: 200, headers: siteHeaders(found.relative) });
  };
}
