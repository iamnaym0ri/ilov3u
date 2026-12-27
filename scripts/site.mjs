// The built site (dist/) as scripts/serve.mjs serves it next to the API, from one process: in
// production that is Railway's one replica at the site's domain (docs/deploy.md). The headers that
// matter there:
//   - /.well-known/apple-app-site-association goes as JSON (Apple reads passkeys and invite links
//     from it; the file has no extension);
//   - the page and /app-bundle/latest.json are never cached (a phone must see a new release), while
//     /assets/* carry a content hash in their names and are cached for a year;
//   - /app-bundle/latest.json may be read from any origin: the app reads it from capacitor://localhost,
//     and WebKit hands a cross-origin answer to the page only with Access-Control-Allow-Origin. It is
//     public and carries no cookies; without the header no phone ever saw an update (request 487);
//   - nothing is served from outside the folder, and an unknown path gets the page (/pair and the
//     app's other routes), unless it looks like a file that isn't ours (#366): 404 in plain text.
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
  const headers = { "Content-Type": type, "Cache-Control": cache, "X-Content-Type-Options": "nosniff" };
  if (relative === "/app-bundle/latest.json") headers["Access-Control-Allow-Origin"] = "*";
  return headers;
}

// The security headers on every response scripts/serve.mjs sends, the API's too (setup 2g; before
// it, only the site's files carried nosniff, and only /privacy, /terms and /support had a policy):
//  - a Content-Security-Policy header, because the page's meta tag can't say frame-ancestors (a
//    meta policy ignores it). The site's keeps the page out of frames and pins <base>, plugins and
//    form targets; the API's allows nothing, as its answers are never pages. The meta tag still
//    holds img-src and media-src (shared/contentPolicy.js): they depend on the build's API origin,
//    and the iPhone app's page is local, so only the meta tag reaches it;
//  - X-Frame-Options for browsers without frame-ancestors, no Referer to anyone, and only the
//    microphone (voice notes) among the features a page asks for;
//  - Strict-Transport-Security in production only (ILOV3U_ENV), where Railway's edge is HTTPS;
//    no preload, which can't be taken back quickly;
//  - a response that already names one of these keeps its own (server/pages.js sets a stricter
//    policy for its pages).
export const SITE_POLICY = "base-uri 'self'; object-src 'none'; form-action 'self'; frame-ancestors 'none'";
export const API_POLICY = "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
/** /yt.html (request 542): YouTube's player for the iPhone app, whose own page frames it. YouTube plays only for a page that says who it is. */
export const PLAYER_PAGE = "/yt.html";
export const PLAYER_POLICY = "base-uri 'self'; object-src 'none'; form-action 'none'; frame-src https://www.youtube.com https://www.youtube-nocookie.com; frame-ancestors 'self' capacitor://localhost";
export const HSTS = "max-age=31536000; includeSubDomains";
export const PERMISSIONS = "camera=(), geolocation=(), microphone=(self), payment=(), usb=(), browsing-topics=()";

/** The security headers for a response at `pathname` (with the leading /). */
export function securityHeaders(pathname, { production = false } = {}) {
  const api = pathname === "/api" || pathname.startsWith("/api/");
  const player = pathname === PLAYER_PAGE;
  return {
    "Content-Security-Policy": api ? API_POLICY : player ? PLAYER_POLICY : SITE_POLICY,
    "X-Content-Type-Options": "nosniff",
    // It can't name one framer; the player's page has only the policy's frame-ancestors.
    ...(player ? {} : { "X-Frame-Options": "DENY" }),
    "Referrer-Policy": player ? "strict-origin-when-cross-origin" : "no-referrer",
    "Permissions-Policy": PERMISSIONS,
    ...(production ? { "Strict-Transport-Security": HSTS } : {}),
  };
}

/** The file at `relative` inside `root`, or null (missing, a folder, or outside the folder). */
async function file(root, relative) {
  const full = path.resolve(root, `.${relative}`);
  if (!full.startsWith(root + path.sep)) return null;
  const info = await stat(full).catch(() => null);
  if (!info?.isFile()) return null;
  return { body: await readFile(full), relative: `/${path.relative(root, full).split(path.sep).join("/")}` };
}

/**
 * An address that looks like a file (#366): a segment starting with a dot (/.env, /.git/config,
 * /admin/.env) or a last segment with an extension (/wp-login.php, /backup.zip). Scanners try these;
 * when none is one of our files, a 404 sends them away where the page's 200 invited more. The app's
 * own routes (/pair, /world/…; an invite's secret is after the #, never sent here) have neither, and
 * the pages (/privacy, /terms, /support: server/pages.js) are answered before the site. /.well-known/
 * stays as it was: the app's links and passkeys read it.
 */
export function looksLikeAFile(pathname) {
  if (pathname === "/.well-known" || pathname.startsWith("/.well-known/")) return false;
  const segments = pathname.split("/").filter(Boolean);
  return segments.some((segment) => segment.startsWith(".")) || /\.[A-Za-z0-9]{1,10}$/.test(segments.at(-1) ?? "");
}
const NOT_FOUND_HEADERS = { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

/** A fetch handler for the site's GETs: the file, or the page for an app route (404 for a file that isn't ours). */
export function siteHandler(root) {
  const folder = path.resolve(root);
  return async (request) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(request.url).pathname);
    } catch {
      return new Response("Bad path", { status: 400 });
    }
    const own = await file(folder, pathname);
    if (!own && looksLikeAFile(pathname)) return new Response(request.method === "HEAD" ? null : "Not found\n", { status: 404, headers: NOT_FOUND_HEADERS });
    const found = own ?? (await file(folder, "/index.html"));
    if (!found) return new Response("Build the app first: npm run build", { status: 503 });
    return new Response(request.method === "HEAD" ? null : found.body, { status: 200, headers: siteHeaders(found.relative) });
  };
}
