// Serves the built app (dist/) and the API (server/app.js) from one Node process:
//   npm run build && ILOV3U_ENV=development npm run serve        (PORT defaults to 8787)
// ILOV3U_ENV says which server this is (development, test or production; server/env.js) and it
// refuses to start without it. In development, without DATABASE_URL, the API uses PGlite in
// .data/pglite with the migrations applied, so this runs with nothing else installed. Production
// (Railway) starts it with ILOV3U_ENV=production and every production variable set.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import api from "../server/app.js";
import { startHeldPushes } from "../server/push/held.js";
import { startHourlySweep } from "../server/lib/sweeps.js";
import { siteHandler } from "./site.mjs";
import { pageResponse } from "../server/pages.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");
const site = siteHandler(root);

const app = new Hono();
app.all("/api/*", (c) => api.fetch(c.req.raw));
// The privacy policy, the terms and the support page (server/pages.js, phase 6c), then the built app.
app.get("*", (c) => pageResponse(new URL(c.req.url).pathname) ?? site(c.req.raw));

const port = Number(process.env.PORT ?? 8787);
serve({ fetch: app.fetch, port }, () => console.log(`ilov3u on http://localhost:${port}`));
// Held items' pushes (server/push/held.js): whatever came due while this was down, then every 30 s.
startHeldPushes();
// The hourly sweep (server/lib/sweeps.js): locations past 24 hours, day bundles and drawers past 7 days.
startHourlySweep();
