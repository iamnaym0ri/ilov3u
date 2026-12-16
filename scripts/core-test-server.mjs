// The real API on a throwaway database, for the core's end-to-end tests (development only):
//   node scripts/core-test-server.mjs
// An in-memory PGlite with migration 0000 and nobody in it, served on 127.0.0.1 at a free port (or
// ILOV3U_TEST_PORT). It prints one JSON line, { port }. The test phones sign in with the development sign-in
// (POST /auth/dev/sign-in, which production answers 404) and pair through /invites, as the app does.
// Nothing is kept: the database lives in memory and the sealed files in a temporary folder, and
// both go when the process does.
if (process.env.DATABASE_URL) {
  console.error("core-test-server: refusing to run with DATABASE_URL set (this server is for throwaway data only)");
  process.exit(2);
}
for (const name of ["BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "MODERATION_PUBLIC_KEY"])
  process.env[name] = "";
process.env.NODE_ENV = "test";
process.env.ILOV3U_ENV = "test";
// Sealed files (POST /media, the local adapter's signed links): a folder of this run's own, gone
// when it stops.
const { mkdtempSync, rmSync } = await import("node:fs");
const { tmpdir } = await import("node:os");
const { join } = await import("node:path");
const mediaDir = mkdtempSync(join(tmpdir(), "ilov3u-core-media-"));
process.env.MEDIA_DIR = mediaDir;
process.env.MEDIA_STORAGE = "local";
process.on("exit", () => rmSync(mediaDir, { recursive: true, force: true }));
// Reports (phase 6a): a throwaway moderation key pair of this run's own. The phones seal reports to
// its public key (GET /api/reports/key); GET /__test/moderation-key gives the private key's file, for
// scripts/moderation/read.mjs. Both go when the process does.
const { moderationKeyPair } = await import("./moderation/report-seal.mjs");
const { writeFileSync } = await import("node:fs");
const moderationDir = mkdtempSync(join(tmpdir(), "ilov3u-core-moderation-"));
const moderation = moderationKeyPair();
const moderationKeyFile = join(moderationDir, "moderation.key");
writeFileSync(moderationKeyFile, moderation.privateKey, { mode: 0o600 });
process.env.MODERATION_PUBLIC_KEY = moderation.publicKey;
process.on("exit", () => rmSync(moderationDir, { recursive: true, force: true }));

const { createHash, generateKeyPairSync, randomBytes } = await import("node:crypto");
// The ops key (phase 6b: legal holds and App Review invites, /api/admin/*): a throwaway one of this
// run's own; GET /__test/ops-key gives it to the tests and the two-simulator run.
const opsKey = randomBytes(32).toString("base64url");
process.env.OPS_KEY_SHA256 = createHash("sha256").update(opsKey, "utf8").digest("hex");
const { appendFileSync } = await import("node:fs");
const { serve } = await import("@hono/node-server");
const { testDb } = await import("./test-support/db.mjs");
const { client, raw } = await testDb({ seed: false });
// Everything the server says on the console, kept for /__test/dump (and still printed).
const logged = [];
for (const method of ["log", "info", "warn", "error"]) {
  const original = console[method].bind(console);
  console[method] = (...args) => {
    logged.push(args.map((arg) => (typeof arg === "string" ? arg : (() => { try { return JSON.stringify(arg); } catch { return String(arg); } })())).join(" "));
    original(...args);
  };
}

// ILOV3U_FAKE_APNS=1: content pushes go to a stand-in for Apple's gateway in this process
// (test-support/fake-apns.mjs), signed with a key made here and thrown away; every device that
// registers its certificate gets a push token ("sim-<device id>") so the pushes have somewhere to
// go; GET /__test/pushes (outside /api) lists what was sent: { pushes: [{ at, token, deviceId, payload }] }.
// POST /__test/reset-limits (always, outside /api) clears the rate limits.
// GET /__test/dump (always, outside /api): every table's rows and everything the server logged, as
// text, for the tests that check nothing plain reaches the server (phase 5b: the shrine, looks, songs).
// POST /__test/due { item } (always, outside /api): a held item's time comes now, as if its date had
// arrived: its visible_at moves to now (with a new seq, so the phones' change feeds carry the new time,
// as they would a writer's edit). The sweep then releases it and sends its push, as on the day.
// It answers { item, visibleAt, was } (`was`: the time the writer's phone had set).
// POST /__test/age-locations { hours } (always, outside /api): stored locations read as that much older.
// POST /__test/sweep-matches { days } (always, outside /api; phase 7a): the hourly sweep of the games'
// matches (lib/duo.js sweepMatches: day 3's "your move", day 7's expiry) as if `days` days had passed.
// GET /__test/ops-key and POST /__test/daily { days } (always, outside /api; phase 6b): this run's ops
// key, and the daily job's accounts side on a fake clock.
// GET /__test/moderation-key (always, outside /api; phase 6a): { publicKey, privateKeyFile }, this
// run's throwaway moderation key pair.
// POST /__test/moderation { reportId, out } (always, outside /api; phase 6a): the moderation tool's
// own fetch (scripts/moderation/fetch.mjs fetchReport; since 6d its files through the ops route's
// short links, answered as linkCalls) over this run's database and file store, as
// `node fetch.mjs <id> --out <out>` does over Postgres and Supabase: out/report.json and out/files/.
// POST /__test/age-device { deviceId, days } (phase 6d): the device's app reads as last seen that long ago.
// POST /__test/session-runs-out { userId } (#354): that person's sessions read as run out.
// POST /__test/drop-inbox { deviceId, kind } and /__test/age-inbox { deviceId, days } (phase 6a): a
// device's lost commit, and its inbox aged past the 30-day drop, for the self-heal tests.
// POST /__test/expire-once { days } (always, outside /api): unopened view-once items expire as if
// that many days had passed.
// POST /__test/tz { tz, quietHours } (always, outside /api): the person who signed up last now
// lives in `tz` (as their phone would say), for a run whose two phones share the Mac's time zone;
// `quietHours: false` turns their quiet hours off (22:00 to 08:00 by default).
// ILOV3U_FAKE_LIVE=1 (phase 5a): what the server says on the live channels is kept here instead of
// going to Ably (GET /__test/live, outside /api: { published: [{ at, channel, name, data }], here }); the
// phones get no live token (503, as without Ably) and check every few seconds instead.
// ILOV3U_FAKE_LIVE=stream (#281 A5): the same, and the phones do get a live channel: a stand-in for
// Ably's, served here as server-sent events (GET /__test/live/stream?key=, outside /api). The token
// route answers as it does with Ably (the channel, the devices' people, and a token that names this
// device), what the server says reaches every phone on that channel, and a phone with its stream open
// is present there, as Ably's presence would say. src/lib/testLive.js is the phone's end (development
// builds only). `here` in GET /__test/live lists who is present on each channel, and `revoked` the
// devices whose tokens were revoked (#352: a suspension ends their live connection at once).
// The held-item sweep runs every second.
const fakePushes = process.env.ILOV3U_FAKE_APNS === "1";
let apnsFake = null;
if (fakePushes) {
  const { fakeApns } = await import("./test-support/fake-apns.mjs");
  apnsFake = await fakeApns();
  const { env } = await import("../server/env.js");
  const pem = generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ type: "pkcs8", format: "pem" });
  Object.assign(env, { apnsKey: pem, apnsKeyId: "TESTKEY000", apnsTeamId: "TESTTEAM00" });
  const apns = await import("../server/push/apns.js");
  apns.apnsTransport.origins = { production: apnsFake.origin, development: apnsFake.origin };
}
const streamLive = process.env.ILOV3U_FAKE_LIVE === "stream";
const fakeLive = process.env.ILOV3U_FAKE_LIVE === "1" || streamLive;
const published = [];
// The stand-in's state: each token's device and channels, each channel's open streams, and who is
// present (a device id, counted per open stream).
const liveKeys = new Map();
const liveStreams = new Map();
const livePresent = new Map();
// #352: Ably's token revocation (realtime.js endLive): the client ids revoked, and each one's open
// streams end at once, as Ably drops their connections.
const liveRevoked = [];
const liveEnders = new Map();
const sse = (event, data) => new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
const hereOn = (channel) => [...(livePresent.get(channel)?.keys() ?? [])];
const sayOn = (channel, event, data) => {
  for (const stream of liveStreams.get(channel) ?? []) {
    try {
      stream.enqueue(sse(event, data));
    } catch {
      // A stream that closed between its cancel and our loop: its cancel cleans up.
    }
  }
};
if (fakeLive) {
  const { setRealtimeClient } = await import("../server/lib/realtime.js");
  setRealtimeClient({
    auth: {
      createTokenRequest: async ({ clientId, capability } = {}) => {
        if (!streamLive) throw new Error("no live connection in this run");
        const key = randomBytes(18).toString("base64url");
        liveKeys.set(key, { clientId, channels: Object.keys(capability ?? {}) });
        return { test: "ilov3u-test-live", key, clientId };
      },
      revokeTokens: async (targets) => {
        const results = [];
        for (const { type, value } of targets) {
          liveRevoked.push({ at: new Date().toISOString(), [type]: value });
          for (const [key, token] of liveKeys) if (type === "clientId" && token.clientId === value) liveKeys.delete(key);
          for (const end of liveEnders.get(value) ?? []) end();
          results.push({ target: `${type}:${value}`, appliesAt: Date.now(), issuedBefore: Date.now() });
        }
        return { successCount: results.length, failureCount: 0, results };
      },
    },
    channels: {
      get: (channel) => ({
        publish: async (name, data) => {
          published.push({ at: new Date().toISOString(), channel, name, data });
          if (streamLive) sayOn(channel, "message", { name, data, clientId: null });
        },
      }),
    },
  });
}

/** GET /__test/live/stream?key=: one phone's stream (server-sent events) on its token's channels. */
function liveStream(key, { rewind = false } = {}) {
  const token = liveKeys.get(key);
  if (!token) return Response.json({ error: "unknown key" }, { status: 403, headers: { "Access-Control-Allow-Origin": "*" } });
  let controller = null;
  let ping = 0;
  let gone = false;
  const leave = () => {
    if (gone) return;
    gone = true;
    clearInterval(ping);
    liveEnders.get(token.clientId)?.delete(end);
    for (const channel of token.channels) {
      liveStreams.get(channel)?.delete(controller);
      const present = livePresent.get(channel);
      if (present?.has(token.clientId)) {
        const left = present.get(token.clientId) - 1;
        if (left > 0) present.set(token.clientId, left);
        else present.delete(token.clientId);
        sayOn(channel, "presence", { members: hereOn(channel) });
      }
    }
  };
  // Revoked (liveRevoked): the stream closes, and its phone is no longer present.
  const end = () => {
    try {
      controller?.close();
    } catch {
      // Closed already.
    }
    leave();
  };
  if (!liveEnders.has(token.clientId)) liveEnders.set(token.clientId, new Set());
  liveEnders.get(token.clientId).add(end);
  const body = new ReadableStream({
    start(stream) {
      controller = stream;
      for (const channel of token.channels) {
        if (!liveStreams.has(channel)) liveStreams.set(channel, new Set());
        liveStreams.get(channel).add(stream);
        if (!livePresent.has(channel)) livePresent.set(channel, new Map());
        const present = livePresent.get(channel);
        present.set(token.clientId, (present.get(token.clientId) ?? 0) + 1);
        sayOn(channel, "presence", { members: hereOn(channel) });
        // As Ably's `rewind: "2m"`: what was said in the last 2 minutes, to this phone only.
        if (rewind) for (const said of published) if (said.channel === channel && Date.now() - Date.parse(said.at) < 120_000) stream.enqueue(sse("message", { name: said.name, data: said.data, clientId: null }));
      }
      ping = setInterval(() => {
        try {
          stream.enqueue(new TextEncoder().encode(": ping\n\n"));
        } catch {
          leave();
        }
      }, 15_000);
    },
    cancel: leave,
  });
  return new Response(body, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive", "Access-Control-Allow-Origin": "*" },
  });
}
const { default: app } = await import("../server/app.js");
const { schema } = await import("../server/db/client.js");
const { and, eq, isNull } = await import("drizzle-orm");
const { startHeldPushes } = await import("../server/push/held.js");
const { settlePushes } = await import("../server/push/content.js");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const { makeDue } = await import("./test-support/due.mjs");
const { pageResponse } = await import("../server/pages.js");
startHeldPushes({ intervalMs: 1000 });

// POST /__test/pages { published: false | null } (always, outside /api; lists/110 fix 2): while it
// says false, GET /api/pages answers that no page is published and each page's text answers 503,
// as a production server with a LEGAL_* value unset does (server/pages.js pagesPublished); null goes
// back to the real answer. A development server always publishes them, so this is the only way to
// show the app's test-version sign-in line here. Nothing else changes.
let pagesOff = false;
// POST /__test/offline { on } (outside /api; lists/125): while on, every /api request's connection is
// dropped before an answer, as a phone with no connection sees it (the run's "no connection" step).
let offline = false;
// ILOV3U_TEST_WEB (a folder: the run's production web bundle): the website itself on this origin, for
// Safari on a Simulator (lists/125: "/", "/pair#…" and the footer); index.html for every other page.
const webRoot = process.env.ILOV3U_TEST_WEB || null;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".json": "application/json", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon", ".txt": "text/plain" };
async function webFile(pathname) {
  const { readFile, stat } = await import("node:fs/promises");
  const { extname, normalize } = await import("node:path");
  const inside = normalize(join(webRoot, decodeURIComponent(pathname))).startsWith(webRoot);
  const file = inside ? join(webRoot, decodeURIComponent(pathname)) : null;
  const found = file && (await stat(file).catch(() => null))?.isFile() ? file : join(webRoot, "index.html");
  return new Response(await readFile(found), { headers: { "content-type": TYPES[extname(found)] ?? "application/octet-stream", "cache-control": "no-store" } });
}

async function withTestRoutes(request, ...rest) {
  const { pathname } = new URL(request.url);
  if (request.method === "POST" && pathname === "/__test/offline") {
    const body = await request.json().catch(() => ({}));
    offline = body?.on === true;
    return Response.json({ ok: true, offline });
  }
  if (offline && pathname.startsWith("/api/")) {
    const socket = rest[0]?.incoming?.socket;
    socket?.destroy();
    return new Response(null, { status: 503 });
  }
  if (request.method === "POST" && pathname === "/__test/pages") {
    const body = await request.json().catch(() => ({}));
    pagesOff = body?.published === false;
    return Response.json({ ok: true, pagesOff });
  }
  if (pagesOff && request.method === "GET" && pathname === "/api/pages") {
    return Response.json({ published: { privacy: false, terms: false, support: false } });
  }
  if (pagesOff && request.method === "GET" && /^\/api\/pages\/(privacy|terms|support)\/text$/.test(pathname)) {
    return Response.json({ error: "unpublished", message: "This page isn’t published yet." }, { status: 503 });
  }
  // POST /__test/reset-limits (outside /api): the in-memory rate limits start again, for a test
  // run that signs in more than ten new phones a minute from one address.
  if (request.method === "POST" && pathname === "/__test/reset-limits") {
    resetLimits();
    return Response.json({ ok: true });
  }
  if (request.method === "GET" && pathname === "/__test/dump") {
    const tables = (await client.query("select table_name from information_schema.tables where table_schema = 'public' order by table_name")).rows.map((row) => row.table_name);
    const out = {};
    for (const table of tables) out[table] = (await client.query(`select * from "${table}"`)).rows;
    return new Response(JSON.stringify({ tables: out, logged }, (_key, value) => (typeof value === "bigint" ? String(value) : value)), { headers: { "content-type": "application/json" } });
  }
  if (request.method === "POST" && pathname === "/__test/due") {
    const { item } = await request.json().catch(() => ({}));
    if (typeof item !== "string" || !/^[0-9a-f-]{36}$/.test(item)) return Response.json({ error: "bad_request" }, { status: 400 });
    // Under the space's seq lock, as every seq is (test-support/due.mjs).
    const due = await makeDue(raw, item);
    return due ? Response.json(due) : Response.json({ error: "not_found" }, { status: 404 });
  }
  // POST /__test/expire-once { days } (always, outside /api): the daily sweep of unopened view-once
  // items (lib/delivery.js expireViewOnce) runs as if `days` days had passed: a fake clock.
  if (request.method === "POST" && pathname === "/__test/expire-once") {
    const { days } = await request.json().catch(() => ({}));
    if (!Number.isFinite(days) || days < 0 || days > 400) return Response.json({ error: "bad_request" }, { status: 400 });
    const { forSpace } = await import("../server/db/space.js");
    const { expireViewOnce } = await import("../server/lib/delivery.js");
    const later = new Date(Date.now() + days * 86_400_000);
    let expired = 0;
    for (const { id } of await raw.select({ id: schema.spaces.id }).from(schema.spaces)) expired += await expireViewOnce(forSpace(raw, id), later);
    return Response.json({ expired });
  }
  // POST /__test/age-locations { hours } (always, outside /api): every stored location reads as
  // `hours` older, a fake clock for the 24-hour expiry (phase 5c); the next list or sweep drops them.
  if (request.method === "POST" && pathname === "/__test/age-locations") {
    const { hours } = await request.json().catch(() => ({}));
    if (!Number.isFinite(hours) || hours < 0 || hours > 1000) return Response.json({ error: "bad_request" }, { status: 400 });
    // On the database itself, like /__test/due: any space's rows.
    const { rowCount } = await client.query("update locations set updated_at = updated_at - make_interval(secs => $1) where space_id is not null", [hours * 3600]);
    return Response.json({ aged: rowCount });
  }
  if (request.method === "POST" && pathname === "/__test/sweep-matches") {
    const { days } = await request.json().catch(() => ({}));
    if (!Number.isFinite(days) || days < 0 || days > 400) return Response.json({ error: "bad_request" }, { status: 400 });
    const { forSpace } = await import("../server/db/space.js");
    const { sweepMatches } = await import("../server/lib/duo.js");
    const later = new Date(Date.now() + days * 86_400_000);
    const total = { expired: 0, reminded: 0 };
    for (const { id } of await raw.select({ id: schema.spaces.id }).from(schema.spaces)) {
      const out = await sweepMatches(forSpace(raw, id), later);
      total.expired += out.expired;
      total.reminded += out.reminded;
    }
    return Response.json(total);
  }
  if (request.method === "GET" && pathname === "/__test/ops-key") return Response.json({ opsKey });
  // POST /__test/daily { days } (always, outside /api; phase 6b): the daily job's accounts side (closed
  // spaces past their 7 days, deletions, legal holds' years) as if `days` days had passed: a fake clock.
  if (request.method === "POST" && pathname === "/__test/daily") {
    const { days } = await request.json().catch(() => ({}));
    if (!Number.isFinite(days) || days < 0 || days > 400) return Response.json({ error: "bad_request" }, { status: 400 });
    const { runAccountsDaily } = await import("../server/routes/jobs.js");
    return Response.json(await runAccountsDaily(raw, new Date(Date.now() + days * 86_400_000)));
  }
  if (request.method === "GET" && pathname === "/__test/moderation-key") return Response.json({ publicKey: moderation.publicKey, privateKeyFile: moderationKeyFile });
  if (request.method === "POST" && pathname === "/__test/moderation") {
    const { reportId, out } = await request.json().catch(() => ({}));
    if (typeof reportId !== "string" || typeof out !== "string" || !out.startsWith("/")) return Response.json({ error: "bad_request" }, { status: 400 });
    // The files come as the laptop's tool gets them (phase 6d, QC6 F7): the ops route's short
    // links, over HTTP, with this run's ops key.
    const { fetchReport, opsLinks } = await import("./moderation/fetch.mjs");
    const { opsCall } = await import("./moderation/ops.mjs");
    const db = { query: async (text) => (await client.query(text)).rows };
    const opsEnv = { ILOV3U_OPS_KEY: opsKey, ILOV3U_API: `http://127.0.0.1:${serverPort}/api` };
    const linkCalls = [];
    const call = async (route, body) => {
      const answer = await opsCall(route, body, { env: opsEnv });
      linkCalls.push({ route, status: answer.status, files: answer.data?.files?.length ?? 0 });
      return answer;
    };
    const fetched = await fetchReport(db, reportId, { outDir: out, fetchObject: opsLinks({ reportId, call }) });
    writeFileSync(join(out, "report.json"), JSON.stringify(fetched, null, 2), { mode: 0o600 });
    return Response.json({ items: fetched.items.length, files: fetched.files.length, linkCalls });
  }
  // POST /__test/drop-inbox { deviceId, kind } (always, outside /api; phase 6a): that device's inbox
  // entries of that kind (commit, message, welcome) are lost, as a lost or refused commit leaves a
  // device behind its space (ENCRYPTION.md §12.3). Answers { dropped }.
  if (request.method === "POST" && pathname === "/__test/drop-inbox") {
    const { deviceId, kind } = await request.json().catch(() => ({}));
    if (typeof deviceId !== "string" || !/^[0-9a-f-]{36}$/.test(deviceId) || !["commit", "message", "welcome"].includes(kind)) return Response.json({ error: "bad_request" }, { status: 400 });
    const { rowCount } = await client.query("delete from mls_inbox where space_id is not null and device_id = $1 and kind = $2", [deviceId, kind]);
    return Response.json({ dropped: rowCount });
  }
  // POST /__test/age-inbox { deviceId, days } (always, outside /api; phase 6a): that device's inbox
  // entries read as `days` older, a fake clock for the 30-day drop (the next read drops them).
  if (request.method === "POST" && pathname === "/__test/age-inbox") {
    const { deviceId, days } = await request.json().catch(() => ({}));
    if (typeof deviceId !== "string" || !/^[0-9a-f-]{36}$/.test(deviceId) || !Number.isFinite(days) || days < 0 || days > 400) return Response.json({ error: "bad_request" }, { status: 400 });
    const { rowCount } = await client.query("update mls_inbox set created_at = created_at - make_interval(secs => $2) where space_id is not null and device_id = $1", [deviceId, days * 86_400]);
    return Response.json({ aged: rowCount });
  }
  // POST /__test/age-device { deviceId, days } (always, outside /api; phase 6d): that device's app
  // reads as last seen `days` ago, a fake clock for the server's 28-day away check (QC6 F10).
  if (request.method === "POST" && pathname === "/__test/age-device") {
    const { deviceId, days } = await request.json().catch(() => ({}));
    if (typeof deviceId !== "string" || !/^[0-9a-f-]{36}$/.test(deviceId) || !Number.isFinite(days) || days < 0 || days > 400) return Response.json({ error: "bad_request" }, { status: 400 });
    const { rowCount } = await client.query("update devices set last_seen_at = now() - make_interval(secs => $2) where id = $1", [deviceId, days * 86_400]);
    return Response.json({ aged: rowCount });
  }
  // POST /__test/session-runs-out { userId } (always, outside /api; #354): that person's sessions
  // read as run out (access and refresh tokens past their time), as after 60 days away: the phone's
  // next refresh is refused as "expired" and it keeps its store for their next sign-in.
  if (request.method === "POST" && pathname === "/__test/session-runs-out") {
    const { userId } = await request.json().catch(() => ({}));
    if (typeof userId !== "string" || !/^[0-9a-f-]{36}$/.test(userId)) return Response.json({ error: "bad_request" }, { status: 400 });
    const { rowCount } = await client.query("update sessions set access_expires_at = now() - interval '1 minute', refresh_expires_at = now() - interval '1 minute' where user_id = $1 and revoked_at is null", [userId]);
    return Response.json({ ranOut: rowCount });
  }
  // POST /__test/planned-push (always, outside /api; phase 6d): the daily job's planning for every
  // open space (each person's today and tomorrow, in their own zone), then a fake clock moved to the
  // first planned push's time, and the push timer's send (push/planner.js sendDuePlannedPushes) run
  // at that moment. Answers { planned, at, sent: [{ id, sent }], body }: what went to Apple (the fake).
  if (request.method === "POST" && pathname === "/__test/planned-push") {
    const { forSpace } = await import("../server/db/space.js");
    const { planSpaceDays } = await import("../server/routes/jobs.js");
    const { sendDuePlannedPushes } = await import("../server/push/planner.js");
    const spaces = await raw.select({ id: schema.spaces.id }).from(schema.spaces).where(eq(schema.spaces.status, "active"));
    for (const { id } of spaces) await planSpaceDays(forSpace(raw, id));
    const { rows } = await client.query("select id, space_id, send_at, payload from planned_pushes where status = 'planned' order by send_at limit 1");
    const [first] = rows;
    if (!first) return Response.json({ planned: 0 }, { status: 404 });
    const at = new Date(new Date(first.send_at).getTime() + 1000);
    const sent = await sendDuePlannedPushes(forSpace(raw, first.space_id), { now: at });
    await settlePushes();
    return Response.json({ planned: (await client.query("select count(*)::int as n from planned_pushes")).rows[0].n, at: at.toISOString(), sent, body: first.payload?.body ?? null });
  }
  if (request.method === "POST" && pathname === "/__test/tz") {
    const { tz, quietHours } = await request.json().catch(() => ({}));
    const known = (() => {
      try {
        return typeof tz === "string" && Boolean(new Intl.DateTimeFormat("en", { timeZone: tz }));
      } catch {
        return false;
      }
    })();
    if (!known) return Response.json({ error: "bad_request" }, { status: 400 });
    const quiet = quietHours === false ? ", quiet_start = null, quiet_end = null" : "";
    const { rows } = await client.query(`update users set tz = $1${quiet} where id = (select id from users order by created_at desc limit 1) returning id, quiet_start`, [tz]);
    return rows.length ? Response.json({ user: rows[0].id, tz, quietHours: rows[0].quiet_start !== null }) : Response.json({ error: "not_found" }, { status: 404 });
  }
  if (fakeLive && pathname === "/__test/live") return Response.json({ published, revoked: liveRevoked, here: Object.fromEntries([...livePresent.keys()].map((channel) => [channel, hereOn(channel)])) });
  if (streamLive && request.method === "GET" && pathname === "/__test/live/stream") return liveStream(new URL(request.url).searchParams.get("key") ?? "", { rewind: new URL(request.url).searchParams.get("rewind") === "1" });
  if (fakeLive && !streamLive && pathname === "/api/realtime/token")
    return Response.json({ error: "not_configured", message: "Live updates aren’t set up; the app checks every few seconds instead." }, { status: 503 });
  if (fakePushes && pathname === "/__test/pushes") {
    await settlePushes();
    const pushes = apnsFake.requests.map((r) => ({ at: r.at, token: r.token, deviceId: r.token.replace(/^sim-/, ""), payload: r.payload }));
    return Response.json({ pushes });
  }
  // The website's pages (server/pages.js, phase 6c), as scripts/serve.mjs serves them.
  const page = request.method === "GET" ? pageResponse(pathname) : null;
  if (page) return page;
  if (webRoot && request.method === "GET" && !pathname.startsWith("/api/") && !pathname.startsWith("/__test/")) return webFile(pathname);
  const response = await app.fetch(request, ...rest);
  if (fakePushes && request.method === "POST" && pathname === "/api/mls/devices" && response.status === 200) {
    const { deviceId } = await response.clone().json();
    await raw.update(schema.devices).set({ pushToken: `sim-${deviceId}`, pushEnv: "production" }).where(and(eq(schema.devices.id, deviceId), isNull(schema.devices.pushToken)));
  }
  return response;
}

// ILOV3U_TEST_LOG (a file): one line per request, for reading a scripted run afterwards: the time,
// method, path, status, and a short hash that tells the phones' sessions apart (never the token).
const logFile = process.env.ILOV3U_TEST_LOG;
const fetch = !logFile
  ? withTestRoutes
  : async (request, ...rest) => {
      const response = await withTestRoutes(request, ...rest);
      const auth = request.headers.get("authorization");
      const who = auth ? createHash("sha256").update(auth).digest("hex").slice(0, 8) : "-";
      const { pathname } = new URL(request.url);
      appendFileSync(logFile, `${new Date().toISOString()} ${request.method} ${pathname} ${response.status} ${who}\n`);
      return response;
    };

// ILOV3U_TEST_PORT picks the port (the scripted iPhone run builds its web bundle against it).
let serverPort = 0;
const server = serve({ fetch, port: Number(process.env.ILOV3U_TEST_PORT || 0), hostname: "127.0.0.1" }, (info) => {
  serverPort = info.port;
  console.log(JSON.stringify({ port: info.port }));
});

const stop = async () => {
  server.close();
  await apnsFake?.close();
  await client.close().catch(() => {});
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
// The test host closes stdin when it's done (or dies): stop with it.
process.stdin.on("end", stop);
process.stdin.resume();
