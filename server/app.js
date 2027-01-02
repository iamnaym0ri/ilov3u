import { demoRoutes } from "./routes/demo.js";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { requireAccount, requireMember } from "./auth/session.js";
import { env } from "./env.js";
import { errorLabel, pathLabel } from "./lib/logSafe.js";
import { requireOpsKey } from "./auth/opsKey.js";
import { clientIp } from "./auth/rateLimit.js";
import { sessionRoutes } from "./routes/session.js";
import { meRoutes } from "./routes/me.js";
import { gamesRoutes } from "./routes/games.js";
import { pictureRoutes } from "./routes/pictures.js";
import { jobRoutes } from "./routes/jobs.js";
import { pushRoutes } from "./routes/push.js";
import { mediaLocalRoutes, mediaRoutes } from "./routes/media.js";
import { jarRoutes } from "./routes/jars.js";
import { releaseRoutes } from "./routes/release.js";
import { widgetRoutes } from "./routes/widget.js";
import { appRoutes } from "./routes/app.js";
import { authRoutes } from "./routes/auth.js";
import { deviceRoutes } from "./routes/devices.js";
import { inviteRoutes } from "./routes/invites.js";
import { spaceLifeRoutes } from "./routes/spaceLife.js";
import { accountRoutes } from "./routes/account.js";
import { blockRoutes, reportRoutes } from "./routes/safety.js";
import { plusRoutes, revenuecatRoutes } from "./routes/plus.js";
import { secretWordRoutes, secretWordPickRoutes } from "./routes/secretWord.js";
import { glanceRoutes } from "./routes/meSection.js";
import { duoRoutes } from "./routes/duo.js";
import { gamesLuckRoutes } from "./routes/gamesLuck.js";
import { appBundleAdminRoutes, appBundleRoutes } from "./routes/appBundle.js";
import { accountAdminRoutes, holdAdminRoutes, noticeAdminRoutes, reportAdminRoutes, reviewInviteAdminRoutes, spaceAdminRoutes } from "./routes/admin.js";
import { realtimeRoutes, spaceRoutes } from "./routes/space.js";
import { isAccountLevel, itemRoutes, mlsRoutes } from "./routes/delivery.js";
import { pageText, pagesPublished } from "./pages.js";

const app = new Hono().basePath("/api");

// The bundled iPhone app (capacitor://localhost) calls this API cross-origin with a bearer token and
// no cookies. Registered first so preflights are answered before the header check below.
app.use(
  "*",
  cors({
    origin: (origin) => (env.appOrigins.includes(origin) ? origin : null),
    allowHeaders: ["Authorization", "Content-Type", "x-ilov3u", "x-ilov3u-device", "Range"],
    allowMethods: ["GET", "HEAD", "PUT", "POST", "PATCH", "DELETE"],
    maxAge: 86400,
    credentials: false,
  }),
);

// Every state-changing request carries a custom header a cross-site form can't send. Sessions are
// bearer tokens, never cookies, so this is belt and braces (ACCOUNTS.md section 11).
app.use("*", async (c, next) => {
  const method = c.req.method;
  // Exempt: signed job callbacks, the local file store's signed upload links (a file's bytes, sent
  // by URLSession), the phone widget API (its own extension key), and Apple's server-to-server
  // notifications (signed by Apple), and RevenueCat's webhook.
  const exempt =
    c.req.path.startsWith("/api/jobs/") ||
    c.req.path === "/api/media/local" ||
    c.req.path === "/api/widget" ||
    c.req.path.startsWith("/api/widget/") ||
    c.req.path === "/api/auth/apple/notifications" ||
    // lists/83: RevenueCat's webhook (its own secret, checked in constant time).
    c.req.path === "/api/webhooks/revenuecat";
  if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS" && !exempt) {
    if (c.req.header("x-ilov3u") !== "1") return c.json({ error: "bad_request", message: "Missing request header." }, 400);
  }
  await next();
});

app.get("/health", (c) => c.json({ ok: true }));
// Which of the website's pages are published (server/pages.js): the app links only to those.
app.get("/pages", (c) => {
  c.header("Cache-Control", "public, max-age=300");
  return c.json({ published: pagesPublished() });
});
// A page's text for the app (lists/100 B): readable before sign-in. Unpublished (a LEGAL_* value
// unset in production): 503, as the website's page answers; the app keeps its last copy.
app.get("/pages/:name{privacy|terms|support}/text", (c) => {
  const name = c.req.param("name");
  const published = pagesPublished();
  if (!Object.hasOwn(published, name)) return c.json({ error: "not_found", message: "Nothing lives at this address." }, 404);
  if (!published[name]) return c.json({ error: "unpublished", message: "This page isn’t published yet." }, 503);
  c.header("Cache-Control", "public, max-age=300");
  return c.json(pageText(name));
});
app.route("/auth", authRoutes);
// The scripted demo partner for App Review (#433): its own key, 404 without it (routes/demo.js).
app.route("/demo", demoRoutes);
app.route("/session", sessionRoutes);
// Signed web-bundle updates: public, behind APP_UPDATES (routes/appBundle.js).
app.route("/app-bundle", appBundleRoutes);
// The question cards' pictures: public, the same for everyone (routes/pictures.js).
app.route("/pictures", pictureRoutes);

// Signed in, with or without a space (sections 1-8). The age question comes first for everything
// but the account itself and its devices.
app.use("/account", requireAccount({ adult: false }));
app.use("/account/*", requireAccount({ adult: false }));
app.route("/account", accountRoutes);
app.use("/devices", requireAccount({ adult: false }));
app.use("/devices/*", requireAccount({ adult: false }));
app.route("/devices", deviceRoutes);
app.use("/invites", requireAccount());
app.use("/invites/*", requireAccount());
app.route("/invites", inviteRoutes);
app.use("/reports", requireAccount());
app.use("/reports/*", requireAccount());
app.route("/reports", reportRoutes);
app.use("/blocks", requireAccount());
app.use("/blocks/*", requireAccount());
app.route("/blocks", blockRoutes);
// lists/83: plus. Its status for any signed-in account; RevenueCat's webhook checks its own secret.
app.use("/plus", requireAccount({ adult: false }));
app.use("/plus/*", requireAccount({ adult: false }));
app.route("/plus", plusRoutes);
app.route("/webhooks/revenuecat", revenuecatRoutes);

// The space: its life (GET, leave, reopen) for anyone who has or just had one; the live bits for
// members only.
const SPACE_LIVE = new Set(["/api/space/typing", "/api/space/live", "/api/space/presence", "/api/space/thumb", "/api/space/pet"]);
app.use("/space", requireAccount());
app.use("/space/*", (c, next) => (SPACE_LIVE.has(c.req.path) ? requireMember() : requireAccount())(c, next));
app.route("/space", spaceRoutes);
app.route("/space", spaceLifeRoutes);

app.use("/me/*", requireMember());
app.route("/me/games/secret-word", secretWordRoutes);
app.route("/me/glance", glanceRoutes);
app.route("/me/duo", duoRoutes);
app.route("/me/games/luck", gamesLuckRoutes);
app.route("/me", meRoutes);
// Progress, finished games, popularity (phase 7a); after the games with routes of their own.
app.route("/me/games", gamesRoutes);

app.use("/realtime/*", requireMember());
app.route("/realtime", realtimeRoutes);

// The delivery service (routes/delivery.js): sealed envelopes only. A device's own setup (its
// certificate, account key, vault, key packages) works before pairing; the rest needs the space.
app.use("/mls/*", (c, next) => (isAccountLevel(c.req.method, c.req.path) ? requireAccount() : requireMember())(c, next));
app.route("/mls", mlsRoutes);
app.use("/items/*", requireMember());
app.route("/items", itemRoutes);
// The jar's plain side (lib/jars.js): which items are jar notes, and when each was first drawn.
app.use("/jars/*", requireMember());
app.route("/jars", jarRoutes);
// When a held item for the partner arrives: a jar note's morning, a surprise note's moment.
app.use("/release/*", requireMember());
app.route("/release", releaseRoutes);

app.use("/app/*", requireMember());
app.route("/app", appRoutes);

app.use("/push/*", requireMember());
app.route("/push", pushRoutes);

// Writing for each other (the secret words, the hub): both people, the same routes, each writing
// for their partner. Notes on doodles are comment items since phase 5b.
app.use("/write/*", requireMember());
app.route("/write/games/secret-word", secretWordPickRoutes);

// Operations only (auth/opsKey.js): the ops key whose SHA-256 is in OPS_KEY_SHA256, never a person's
// session. The signing Mac's signatures for app updates (scripts/sign-app-bundle.mjs) live here, and
// are off unless APP_UPDATES=1 too.
app.use("/admin/*", requireOpsKey());
app.route("/admin/app-bundle", appBundleAdminRoutes);
// Legal holds and App Review invites (phase 6b, routes/admin.js; scripts/moderation/).
app.route("/admin/holds", holdAdminRoutes);
app.route("/admin/review-invites", reviewInviteAdminRoutes);
// A report's file links and closing it (phase 6d, QC6 F7/F8; scripts/moderation/fetch.mjs, close.mjs).
app.route("/admin/reports", reportAdminRoutes);
// Moderation's actions (lists/100 A3-A5; lib/moderation.js; scripts/moderation/remove.mjs, act.mjs):
// removing reported items, warning, suspending, closing a space or an account, notices to everyone.
app.route("/admin/accounts", accountAdminRoutes);
app.route("/admin/spaces", spaceAdminRoutes);
app.route("/admin/notices", noticeAdminRoutes);
// The first deploy's check of TRUST_PROXY_HOPS (docs/deploy.md): the address the server takes as the
// caller's, and how many X-Forwarded-For entries arrived. The caller compares it with their own.
app.get("/admin/client-address", (c) =>
  c.json({ address: clientIp(c), forwardedEntries: (c.req.header("x-forwarded-for") ?? "").split(",").filter((entry) => entry.trim()).length, trustProxyHops: env.trustProxyHops }),
);

app.use("/widget", requireMember());
app.use("/widget/*", requireMember());
app.route("/jobs", jobRoutes);
// Sealed files (routes/media.js): members only, except the local store's own signed links.
app.use("/media", requireMember());
app.use("/media/*", (c, next) => (c.req.path === "/api/media/local" ? next() : requireMember()(c, next)));
app.route("/media/local", mediaLocalRoutes);
app.route("/media", mediaRoutes);
app.route("/widget", widgetRoutes);

app.notFound((c) => c.json({ error: "not_found", message: "Nothing lives at this address." }, 404));
app.onError((error, c) => {
  // Database/provider errors can contain connection strings or signed URLs.
  console.error("[api]", c.req.method, pathLabel(c.req.path), errorLabel(error));
  return c.json({ error: "server_error", message: "Something broke on our side. Try again in a moment." }, 500);
});

export default app;
