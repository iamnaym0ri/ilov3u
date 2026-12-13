import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import { SEEDED_SPACE_ID, seatPeople, testDb } from "./test-support/db.mjs";

// Phase 5d (the phase 5 QC's F3 and F5) on the server:
// - the server's own hourly sweep (server/lib/sweeps.js, on its timer like push/held.js) deletes a
//   location once it's 24 hours old, so none outlives about 25 hours even if no phone reads it
//   (on a fake clock the test moves an hour at a time);
// - each person's day bundle and drawer open go after 7 days; the sticker book keeps its stickers;
// - the drawer's sticker write is a compare-and-swap (lib/stickerBook.js), so a drawer and a capsule
//   pull at the same moment, or both people's drawers, keep every sticker.
for (const name of ["DATABASE_URL", "kData_DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "KLIPY_APP_KEY", "APP_ORIGINS"])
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

const { client, db } = await testDb({ tz: "UTC" });
const { default: app } = await import("../server/app.js");
const { signIn } = await import("./test-support/session.mjs");
const sweeps = await import("../server/lib/sweeps.js");
const { putLocation } = await import("../server/lib/delivery.js");
const { saveCapsuleSticker } = await import("../server/lib/gamesLuck.js");
const { readStickerBook } = await import("../server/lib/stickerBook.js");
app.onError((error) => {
  throw error;
});
const people = seatPeople("UTC");
const HOUR = 3_600_000;

const call = (who, method, path, body) =>
  app.request(`/api/${path}`, {
    method,
    headers: { "x-ilov3u": "1", authorization: who.auth, ...(body === undefined ? {} : { "content-type": "application/json" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
const sealed = (n) => ({ ciphertext: Buffer.alloc(96, n).toString("base64"), commitment: Buffer.alloc(32, n).toString("base64"), paddedSize: 80 });
const locationRows = async () => (await client.query("select device_id from locations")).rows.map((row) => row.device_id);

/** A fake clock for the sweep: `advance(ms)` runs every job that falls due, in order, and waits for it. */
function fakeClock(start) {
  let now = start;
  const jobs = new Set();
  return {
    now: () => new Date(now),
    every(run, ms) {
      const job = { run, ms, next: now + ms };
      jobs.add(job);
      return () => jobs.delete(job);
    },
    async advance(ms) {
      const until = now + ms;
      for (;;) {
        const due = [...jobs].filter((job) => job.next <= until).sort((x, y) => x.next - y.next)[0];
        if (!due) break;
        now = due.next;
        due.next += due.ms;
        due.run();
        await sweeps.sweepInFlight();
      }
      now = until;
    },
  };
}

test("The server's own hourly sweep deletes a location once it's 24 hours old: none outlives about 25 hours", async () => {
  const { deviceId: device } = await signIn("a", { platform: "ios" });
  const clock = fakeClock(Date.now());
  const sweep = sweeps.startHourlySweep({ clock });
  try {
    await sweep.first;
    // Written now (the real clock, a moment after the fake one started), and nobody reads it.
    await putLocation(db, people.a, device, sealed(1));
    // Hour by hour, the sweep keeps it while it's 24 hours old or less.
    for (let hour = 1; hour <= 24; hour++) {
      await clock.advance(HOUR);
      assert.deepEqual(await locationRows(), [device], `still there after ${hour} h`);
    }
    // The next hour's sweep: gone, 25 hours after it was written.
    await clock.advance(HOUR);
    assert.deepEqual(await locationRows(), [], "gone by 25 h");
    // It's the server's own timer, hourly: not the daily cron's.
    assert.equal(sweeps.SWEEP_MS, HOUR);
  } finally {
    sweep.stop();
  }
});

test("A planned push goes 7 days after its day once sent (or failed or skipped); one still planned or sending stays (phase 6a)", async () => {
  const a = await signIn("a", { platform: "ios" });
  const now = new Date(Date.UTC(2026, 11, 10, 12));
  const day = (back) => new Date(now.getTime() - back * 86_400_000).toISOString().slice(0, 10);
  await client.query("delete from planned_pushes");
  let slot = 0;
  for (const back of [0, 6, 7, 8, 30])
    for (const status of ["planned", "sending", "sent", "failed", "skipped"])
      await client.query("insert into planned_pushes (space_id, user_id, day, slot, kind, send_at, status) values ($1, $2, $3, $4, 'surprise', $5, $6)", [SEEDED_SPACE_ID, a.userId, day(back), slot++, now, status]);
  const out = await sweeps.sweepSpace(db, now);
  assert.equal(out.pushes, 6, "8 and 30 days back: sent, failed and skipped");
  const left = (await client.query("select day::text as day, status from planned_pushes order by day, status")).rows;
  assert.equal(left.length, 19);
  for (const row of left.filter((r) => r.day < day(7))) assert.ok(["planned", "sending"].includes(row.status), JSON.stringify(row));
  for (const back of [0, 6, 7]) assert.equal(left.filter((r) => r.day === day(back)).length, 5, `all of day -${back} stay`);
  assert.equal((await sweeps.sweepAll(now)).pushes, 0, "the timer's sweep finds nothing more");
  await client.query("delete from planned_pushes");
});

test("Each person's day bundle and drawer open go after 7 days; the sticker book keeps what was collected", async () => {
  const a = await signIn("a", { platform: "ios" });
  const b = await signIn("b", { platform: "ios" });
  const now = new Date(Date.UTC(2026, 11, 10, 12));
  const day = (back) => new Date(now.getTime() - back * 86_400_000).toISOString().slice(0, 10);
  for (const back of [0, 6, 7, 8, 30])
    for (const who of [a, b]) {
      await client.query("insert into days (space_id, user_id, day, bundle, writer) values ($1, $2, $3, '{}', 'template')", [SEEDED_SPACE_ID, who.userId, day(back)]);
      await client.query("insert into drawers (space_id, user_id, day, reward) values ($1, $2, $3, '{}')", [SEEDED_SPACE_ID, who.userId, day(back)]);
    }
  await client.query("insert into kv (space_id, key, value) values ($1, 'stickers', $2) on conflict (space_id, key) do update set value = excluded.value", [SEEDED_SPACE_ID, JSON.stringify([{ id: "st-bow", day: day(30) }])]);
  const out = await sweeps.sweepSpace(db, now);
  assert.deepEqual(out, { locations: 0, days: 4, drawers: 4, pushes: 0, expired: 0, reminded: 0 });
  const left = async (table) => [...new Set((await client.query(`select day::text as day from ${table}`)).rows.map((row) => row.day))].sort();
  assert.deepEqual(await left("days"), [day(7), day(6), day(0)]);
  assert.deepEqual(await left("drawers"), [day(7), day(6), day(0)]);
  assert.deepEqual(await readStickerBook(db), [{ id: "st-bow", day: day(30) }], "collected stickers stay");
  // Every space's, from the timer's sweepAll too.
  const later = await sweeps.sweepAll(new Date(now.getTime() + 2 * 86_400_000));
  assert.equal(later.days, 4, "day 7 and day 6 back, both people's");
  assert.equal(later.drawers, 4);
  await client.query("delete from days");
  await client.query("delete from drawers");
});

/**
 * The server's database, with a hook: `afterNextBookRead(run)` runs `run` (and waits for it) right
 * after the next read of the sticker book returns, before the reader goes on: another write landing
 * between a read and its write, every time.
 */
const plainDb = (await globalThis.__appDb).db;
let interleave = null;
const afterNextBookRead = (run) => (interleave = run);
const passThrough = (target, wrap) =>
  new Proxy(target, {
    get(t, prop) {
      const special = wrap(t, prop);
      if (special !== undefined) return special;
      const value = Reflect.get(t, prop, t);
      return typeof value === "function" ? (...args) => ((out) => (out === t ? proxyOf(t) : out))(value.apply(t, args)) : value;
    },
  });
const proxies = new WeakMap();
function proxyOf(query) {
  if (!proxies.has(query))
    proxies.set(
      query,
      passThrough(query, (t, prop) =>
        prop === "then"
          ? (resolve, reject) =>
              t
                .then(async (rows) => {
                  const run = interleave;
                  interleave = null;
                  if (run) await run();
                  return rows;
                })
                .then(resolve, reject)
          : undefined,
      ),
    );
  return proxies.get(query);
}
const { schema } = await import("../server/db/client.js");
const hookedDb = passThrough(plainDb, (t, prop) =>
  prop === "select" ? (...args) => passThrough(t.select(...args), (b, p) => (p === "from" ? (table) => (table === schema.kv && interleave ? proxyOf(b.from(table)) : b.from(table)) : undefined)) : undefined,
);

test("A capsule pull landing between the drawer's read and write: both stickers stay (compare-and-swap)", async () => {
  const a = await signIn("a", { platform: "ios" });
  const real = globalThis.__appDb;
  globalThis.__appDb = Promise.resolve({ db: hookedDb, driver: "pglite" });
  try {
    for (const already of [false, true]) {
      await client.query("delete from drawers");
      await client.query("delete from kv where key = 'stickers'");
      // A book with one sticker already (an update), or none yet (the first insert).
      if (already) await client.query("insert into kv (space_id, key, value) values ($1, 'stickers', $2)", [SEEDED_SPACE_ID, JSON.stringify([{ id: "st-star", day: "2026-11-01" }])]);
      const pullId = randomUUID();
      // The drawer reads the book; the capsule's sticker is saved; then the drawer writes.
      afterNextBookRead(() => saveCapsuleSticker(db, { stickerId: "lk-clover", day: "2026-12-10", pullId }));
      const drawer = await (await call(a, "POST", "me/drawer", {})).json();
      assert.equal(interleave, null, "the capsule pull ran in between");
      const book = await readStickerBook(db);
      assert.ok(book.some((entry) => entry.id === drawer.reward.sticker.id && !entry.game), `the drawer's sticker is there (${JSON.stringify(book)})`);
      assert.ok(book.some((entry) => entry.reason === `capsule ${pullId}`), `the capsule's sticker is there (${JSON.stringify(book)})`);
      assert.equal(book.length, already ? 3 : 2);
    }
  } finally {
    globalThis.__appDb = real;
    interleave = null;
  }
});

test("Both people's drawers on their own days at the same moment keep both stickers", async () => {
  const a = await signIn("a", { platform: "ios" });
  const b = await signIn("b", { platform: "ios" });
  await client.query("delete from drawers");
  await client.query("delete from kv where key = 'stickers'");
  // B lives 14 hours ahead: their day is already tomorrow for most of A's day, so a different sticker day.
  await client.query("update users set tz = 'Pacific/Kiritimati' where id = $1", [b.userId]);
  await client.query("update users set tz = 'Pacific/Pago_Pago' where id = $1", [a.userId]);
  try {
    const [one, two] = await Promise.all([call(a, "POST", "me/drawer", {}).then((r) => r.json()), call(b, "POST", "me/drawer", {}).then((r) => r.json())]);
    const book = await readStickerBook(db);
    const days = (await client.query("select user_id, day::text as day from drawers")).rows;
    assert.equal(days.length, 2);
    assert.notEqual(days[0].day, days[1].day, "each in their own day");
    for (const opened of [one, two]) assert.ok(book.some((entry) => entry.id === opened.reward.sticker.id), JSON.stringify(book));
    assert.equal(book.length, 2, JSON.stringify(book));
  } finally {
    await client.query("update users set tz = 'UTC'");
  }
});
