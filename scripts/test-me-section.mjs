import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import { drizzle } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import * as schema from "../server/db/schema.js";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, seatPeople, testDb } from "./test-support/db.mjs";
const ME = seatPeople();

// The app's last tab: each person's glance card and companion pick, the same for both; since phase 5c
// the dates, meeting and check-in are sealed items (shared/checkin.js, src/world/me/widgetValues.js).
for (const name of ["DATABASE_URL", "kData_DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "QSTASH_CURRENT_SIGNING_KEY", "QSTASH_NEXT_SIGNING_KEY", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "APNS_KEY_ID"])
  process.env[name] = "";
process.env.NODE_ENV = "production";
process.env.ILOV3U_ENV = "production";
// Production refuses to start without these (QC6 F2); a test that sets one itself keeps its own.
for (const [name, value] of Object.entries(productionBootVars())) if (!process.env[name]) process.env[name] = value;
process.env.SUB_HASH_SECRET = randomBytes(32).toString("base64url");
// Production needs a database address to start (server/env.js); never connected: testDb() hands the server its own.
process.env.DATABASE_URL = "postgresql://test:test@db.example.invalid/ilov3u";
process.env.VERCEL_ENV = "production";
process.env.SITE_URL = "https://ilov3u.love";
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

const { client, raw, db } = await testDb({ tz: "UTC" });
const handlers = await import("../api/index.js");
const { default: app } = await import("../server/app.js");
const { bearer } = await import("./test-support/session.mjs");
app.onError((error) => {
  throw error;
});

function request(route, { method = "GET", auth, body, headers = {} } = {}) {
  const original = new URL(`/api/${route}`, "https://ilov3u.love");
  const rewritten = new URL("/api", original);
  rewritten.searchParams.set("__route", original.pathname.slice(5));
  return handlers[method](
    new Request(rewritten, {
      method,
      headers: {
        "x-ilov3u": "1",
        ...(auth ? { authorization: auth } : {}),
        ...headers,
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );
}
const json = async (response, status = 200) => {
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
};
// Seat a and seat b; every route here is the same for both.
const partnerA = await bearer("a");
const admin = await bearer("b");

await test("A companion pick lives in the person's sealed status (phase 5c): checked, kept, and each person has their own", async () => {
  const { patchStatus, resolvePrefs, CheckinError } = await import("../shared/checkin.js");
  assert.equal(resolvePrefs(null).companion, "_placeholder", "the placeholder companion until they pick");
  let mine = patchStatus(null, { companion: "_placeholder" });
  assert.equal(resolvePrefs(mine).companion, "_placeholder");
  mine = patchStatus(mine, { companion: "none" });
  assert.equal(resolvePrefs(mine).companion, "none");
  assert.throws(() => patchStatus(mine, { companion: "someone-else" }), CheckinError);
  assert.throws(() => patchStatus(mine, { motion: "loud" }), CheckinError);
  // Another setting saved later doesn't drop the pick.
  mine = patchStatus(mine, { motion: "quiet" });
  assert.deepEqual([resolvePrefs(mine).companion, resolvePrefs(mine).motion], ["none", "quiet"]);
  // The partner's status is theirs: an unknown pick there reads as the placeholder.
  assert.equal(resolvePrefs({ companion: "gone" }).companion, "_placeholder");
  // The plain routes are gone for both of them.
  for (const auth of [partnerA, admin]) {
    for (const [route, method, body] of [["me/prefs", "GET"], ["me/prefs", "PATCH", { companion: "none" }], ["me/mood", "PUT", { mood: "rose", energy: 2 }], ["me/address", "PUT", { mood: "rose", address: "she/her" }]])
      assert.equal((await request(route, { method, auth, body })).status, 404, `${method} ${route}`);
  }
});

await test("A glance counts what its person has, and the plain dates and their routes are gone", async () => {
  await db.insert(schema.kv).values({ key: "stickers", value: [{ id: "st-kitten", day: "2026-11-01" }, { id: "st-kitten", day: "2026-11-02" }, { id: "st-bow", day: "2026-11-03" }] });

  const glance = await json(await request("me/glance", { auth: partnerA }));
  assert.equal(glance.counts.stickers, 2, "stickers count once each");
  // Doodles are drawing pins since phase 5b: the phone counts them from the core.
  assert.equal(glance.counts.doodles, undefined);
  // Letters and little notes are sealed items since phase 4a: the phone counts them from the core.
  assert.equal(glance.counts.letters, undefined);
  assert.equal(glance.counts.notes, undefined);
  assert.equal(glance.together, undefined, "together since is the space's sealed item since 4b; the plain copy went in 5c");
  assert.equal((await request("me/glance")).status, 401);
  for (const [route, method, body] of [["write/hub/together", "PUT", { since: "2024-02-14" }], ["write/hub/meet", "PUT", { at: new Date(Date.now() + 86_400_000).toISOString(), zone: "UTC" }], ["write/hub/meet", "DELETE"], ["me/meet", "GET"]])
    assert.equal((await request(route, { method, auth: partnerA, body })).status, 404, `${method} ${route}`);
  const settings = await db.select().from(schema.settings);
  assert.ok(!settings.some((row) => ["together_since", "next_meeting", "address_overrides"].includes(row.key) || row.key.startsWith("daily_feeling:")), "no plain dates in settings");
});

await test("The mascot's own letter is app content, in ilov3u's own neutral words", async () => {
  const { mascotLetter } = await import("../server/content/mascotLetter.js");
  for (const auth of [partnerA, admin]) {
    const letters = await json(await request("me/mascot-letter", { auth }));
    assert.deepEqual(letters, { mascot: mascotLetter });
    assert.equal((await request("me/letters", { auth })).status, 404, "the plain letters are gone (phase 4a)");
  }
  assert.ok(mascotLetter.title && mascotLetter.signoff && mascotLetter.body.length > 0);
  assert.ok(mascotLetter.body.every((paragraph) => typeof paragraph === "string" && paragraph.trim()));
  const words = [mascotLetter.title, ...mascotLetter.body, mascotLetter.signoff].join("\n");
  assert.doesNotMatch(words, /fan writing|inspired|birthday|herb/i, "no fan-writing framing, birthday or herbalist touch");
  assert.equal((await request("me/mascot-letter")).status, 401);
});

await test("The plain widgets snapshot is gone: each phone's widgets read its own core", async () => {
  for (const auth of [partnerA, admin]) assert.equal((await request("me/widgets", { auth })).status, 404);
  assert.equal((await request("admin/hub/widgets", { auth: admin })).status, 404, "the one-sided route is gone");
});

await test("The widgets screen reads this phone's core snapshot, and tries a signal only where test mode exists", async () => {
  const { readFile } = await import("node:fs/promises");
  const screen = await readFile(new URL("../src/world/me/WidgetsScreen.jsx", import.meta.url), "utf8");
  assert.match(screen, /core\.widgetSnapshot\(\)/, "the core's snapshot, the one the widgets read");
  assert.doesNotMatch(screen, /api\("\/me\/widgets"\)|api\("\/widget/, "no plain widget route");
  assert.match(screen, /useSpaceValue\(TOGETHER\)/, "together since, sealed");
  assert.match(screen, /useSpaceValue\(MEETING\)/, "the next meeting, sealed");
  assert.match(screen, /api\("\/app\/test\/try", \{ method: "POST", body \}\)/);
  assert.match(screen, /tryOne\.mutate\(\{ kind: "tap", tap: tap\.key \}\)/, "try a signal");
  assert.match(screen, /testing\.isSuccess && \(/, "the test rows show only when /app/test answers (development)");
  assert.doesNotMatch(screen, /useIsAdmin|\/admin\//, "the same screen for both of us");
});

await test("A test signal can be any of the seven taps (and production has no test routes)", async () => {
  assert.equal((await request("app/test/try", { method: "POST", auth: admin, body: { kind: "tap", tap: "hug" } })).status, 404);
  const { tryNotification } = await import("../server/lib/appTestMode.js");
  const sent = [];
  await tryNotification(db, ME.b, "tap", { a: "Partner A", b: "Partner B" }, { tap: "eat", send: async (_db, message, options) => (sent.push({ message, options }), { app: { sent: 0, targets: 0 } }) });
  assert.equal(sent[0].message.tap, "eat");
  assert.match(sent[0].message.title, /eat something/);
  assert.equal(sent[0].options.userId, PEOPLE.partnerB, "only the sender's own phones");
});

await test("Until we meet (phase 5c, a sealed meeting item): the card's rules, the bar's start and together since", async () => {
  const { countdownBody, togetherBody, daysTogether } = await import("../src/world/me/widgetValues.js");
  const hour = 3_600_000;
  const now = Date.parse("2026-12-09T12:00:00Z");
  const at = now + 40 * 24 * hour;
  for (const args of [
    { atMs: now - hour, zone: "Europe/London" },
    { atMs: Number.NaN, zone: "Europe/London" },
    { atMs: at, zone: "" },
    { atMs: at, zone: "America/New_York", sinceMs: now + hour },
    { atMs: at, zone: "America/New_York", sinceMs: at + hour },
  ])
    assert.equal(countdownBody({ ...args, now }), null, JSON.stringify(args));

  const set = countdownBody({ atMs: at, zone: "America/New_York", now });
  assert.deepEqual(set, { at: new Date(at).toISOString(), zone: "America/New_York", start: new Date(now).toISOString(), setAt: now / 1000 }, "without a last time, the bar starts when it was set");
  const again = countdownBody({ atMs: at, zone: "America/New_York", previous: { ...set, place: "the station" }, now: now + hour });
  assert.equal(again.start, set.start, "saving the same moment again keeps where the bar starts");
  assert.equal(again.place, "the station", "a place set on the widgets screen stays");
  const since = now - 20 * 24 * hour;
  const withSince = countdownBody({ atMs: at, zone: "America/New_York", sinceMs: since, previous: set, now });
  assert.equal(withSince.start, new Date(since).toISOString(), "the last time they were together starts the bar");
  assert.equal(withSince.since, withSince.start);
  const moved = countdownBody({ atMs: at + hour, zone: "America/New_York", previous: set, now: now + hour });
  assert.equal(moved.start, new Date(now + hour).toISOString(), "a new moment starts the bar again");

  // "Together since": a real day; counted from day 1 on the card.
  assert.deepEqual(togetherBody("2024-02-14", { now }), { since: "2024-02-14", setAt: now / 1000 });
  assert.equal(togetherBody("14 Feb", { now }), null);
  assert.equal(daysTogether("2026-12-09", { now }), 1);
});
