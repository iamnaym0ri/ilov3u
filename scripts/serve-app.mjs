// The one Hono app scripts/serve.mjs runs, kept apart so the tests can ask it without starting a
// server (setup 2g): the API under /api, the privacy, terms and support pages (server/pages.js),
// then the built site (scripts/site.mjs). Every response leaves with the security headers
// (scripts/site.mjs, securityHeaders), filled in only where the response has none of its own.
import { Hono } from "hono";
import api from "../server/app.js";
import { pageResponse } from "../server/pages.js";
import { securityHeaders, siteHandler } from "./site.mjs";

/** The app for the built site in `root`; `production` adds Strict-Transport-Security. */
export function serveApp({ root, production = false }) {
  const site = siteHandler(root);
  const app = new Hono();
  app.use("*", async (c, next) => {
    await next();
    const missing = Object.entries(securityHeaders(c.req.path, { production })).filter(([name]) => !c.res.headers.has(name));
    try {
      for (const [name, value] of missing) c.res.headers.set(name, value);
    } catch {
      // A response with read-only headers (one straight from fetch, say): the same response, copied.
      const copy = new Response(c.res.body, c.res);
      for (const [name, value] of missing) copy.headers.set(name, value);
      c.res = copy;
    }
  });
  app.all("/api/*", (c) => api.fetch(c.req.raw));
  app.get("*", (c) => pageResponse(new URL(c.req.url).pathname) ?? site(c.req.raw));
  return app;
}
