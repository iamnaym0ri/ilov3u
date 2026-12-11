import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import { SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";

// Phase 6c (6b Unresolved 1): planned surprise pushes go out.
// - The daily job (04:00 UTC) plans what's left of each person's today and their whole next local
//   day, in their own time zone (routes/jobs.js planSpaceDays), so no zone misses a day.
// - The server's 30-second timer (push/held.js) sends each one when its time comes
//   (push/planner.js sendDuePlannedPushes): inside the person's hours, on their own day, never in
//   their quiet hours (moved past them when planned, and again if they changed since).
// Three zones on a fake clock: UTC+14 (Kiritimati), UTC-8 (Los Angeles, quiet 12:00 to 15:00) and
// UTC+9 (Seoul, whose quiet hours change after the plan is made).
for (const name of ["DATABASE_URL", "kData_DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "APP_ORIGINS"])
  process.env[name] = "";
process.env.NODE_ENV = "production";
process.env.ILOV3U_ENV = "production";
// Production refuses to start without these (QC6 F2); a test that sets one itself keeps its own.
for (const [name, value] of Object.entries(productionBootVars())) if (!process.env[name]) process.env[name] = value;
process.env.SUB_HASH_SECRET = randomBytes(32).toString("base64url");
process.env.DATABASE_URL = "postgresql://test:test@db.example.invalid/ilov3u";
process.env.SITE_URL = "https://ilov3u.love";
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

const { client, db, seedSpace, forSpace } = await testDb();
const { planSpaceDays } = await import("../server/routes/jobs.js");
const { sendDuePlannedPushes } = await import("../server/push/planner.js");
const { sweepHeldItems } = await import("../server/push/held.js");
const { DAY_VERSION, composeDay } = await import("../server/engine/day.js");
const { PUSH_LINES } = await import("../server/content/pushLines.js");
const { addDays, localDay, zonedParts } = await import("../server/lib/time.js");
const { inQuietHours } = await import("../shared/quietHours.js");
const { schema } = await import("../server/db/client.js");

const SECOND_SPACE = randomUUID();
const seoul = { a: randomUUID(), b: randomUUID() };
await seedSpace({ spaceId: SECOND_SPACE, users: seoul, tz: { a: "Asia/Seoul", b: "Asia/Seoul" } });
const people = {
  kiritimati: { userId: SEEDED_USERS.a, tz: "Pacific/Kiritimati", quietStart: "22:00", quietEnd: "08:00", space: SEEDED_SPACE_ID },
  losAngeles: { userId: SEEDED_USERS.b, tz: "America/Los_Angeles", quietStart: "12:00", quietEnd: "15:00", space: SEEDED_SPACE_ID },
  seoul: { userId: seoul.a, tz: "Asia/Seoul", quietStart: "22:00", quietEnd: "08:00", space: SECOND_SPACE },
};
for (const p of Object.values(people)) await client.query("update users set tz = $1, quiet_start = $2, quiet_end = $3 where id = $4", [p.tz, p.quietStart, p.quietEnd, p.userId]);
// Seoul's partner gets no surprises in this test (their own notifications are off).
await client.query("update users set tz = 'Asia/Seoul' where id = $1", [seoul.b]);

const spaces = { [SEEDED_SPACE_ID]: db, [SECOND_SPACE]: forSpace(SECOND_SPACE) };
await spaces[SECOND_SPACE].insert(schema.settings).values({ key: "notifications", value: { enabled: true, perDay: 3, startHour: 10, endHour: 22 } }).onConflictDoNothing();

// The day bundle's own three lines (phase 6d, content/pushLines.js); before 6d it had none.
const surprise = (n) => ({ version: DAY_VERSION, category: "note", navigate: "/world/letters", title: "a little something", body: `surprise ${n}` });
async function seedBundle(space, userId, day) {
  const bundle = composeDay(day);
  assert.equal(bundle.pushes.length, 3, "the day carries three lines of its own");
  await spaces[space].insert(schema.days).values({ userId, day, bundle, writer: bundle.writer }).onConflictDoUpdate({ target: [schema.days.spaceId, schema.days.userId, schema.days.day], set: { bundle } });
}

const NOW = new Date("2027-01-05T04:00:00.000Z"); // the daily job's time
const STEP = 5 * 60_000;
const quietOf = (p) => ({ tz: p.tz, quietStart: p.quietStart, quietEnd: p.quietEnd });
const rowsOf = async (p) => (await client.query("select id, day::text as day, slot, status, send_at as \"sendAt\", sent_at as \"sentAt\" from planned_pushes where user_id = $1 order by send_at", [p.userId])).rows;

test("The 04:00 UTC job plans each person's next local day in full, and what's left of today, in their own zone (phase 6c)", async () => {
  for (const p of Object.values(people)) {
    const today = localDay(NOW, p.tz);
    for (const day of [today, addDays(today, 1)]) await seedBundle(p.space, p.userId, day);
  }
  await seedBundle(SECOND_SPACE, seoul.b, localDay(NOW, "Asia/Seoul"));
  await seedBundle(SECOND_SPACE, seoul.b, addDays(localDay(NOW, "Asia/Seoul"), 1));
  for (const space of Object.values(spaces)) await planSpaceDays(space, { now: NOW });

  // Local time at 04:00 UTC: Kiritimati 18:00 on the 5th, Los Angeles 20:00 on the 4th, Seoul 13:00 on the 5th.
  const expected = { kiritimati: ["2027-01-05", "2027-01-06"], losAngeles: ["2027-01-04", "2027-01-05"], seoul: ["2027-01-05", "2027-01-06"] };
  for (const [name, p] of Object.entries(people)) {
    const rows = await rowsOf(p);
    const [today, next] = expected[name];
    const ofNext = rows.filter((r) => r.day === next);
    assert.equal(ofNext.length, 3, `${name}: the whole next day is planned`);
    for (const r of rows) {
      const local = zonedParts(r.sendAt, p.tz);
      assert.ok([today, next].includes(r.day), `${name}: ${r.day}`);
      assert.equal(localDay(r.sendAt, p.tz), r.day, `${name}: on its own day`);
      assert.ok(local.hour >= 10 && local.hour < 22, `${name}: inside their hours (${local.hour})`);
      assert.ok(r.sendAt > NOW, `${name}: never before now`);
      assert.ok(!inQuietHours(quietOf(p), r.sendAt), `${name}: never in quiet hours`);
    }
  }
});

test("The timer sends each one when its time comes, on the person's own day, never in their quiet hours, even ones set after the plan (phase 6c)", async () => {
  // Seoul's person moves their quiet hours over their first push of the 6th after it was planned.
  const firstSeoul = (await rowsOf(people.seoul)).find((r) => r.day === "2027-01-06");
  const at = zonedParts(firstSeoul.sendAt, "Asia/Seoul");
  const pad = (n) => String(n).padStart(2, "0");
  people.seoul.quietStart = `${pad(at.hour)}:00`;
  people.seoul.quietEnd = `${pad((at.hour + 2) % 24)}:00`;
  await client.query("update users set quiet_start = $1, quiet_end = $2 where id = $3", [people.seoul.quietStart, people.seoul.quietEnd, people.seoul.userId]);

  const sent = [];
  const send = async (_db, message, { userId }) => {
    sent.push({ userId, at: clock, body: message.body });
    return { sent: 1, failed: 0, targets: 1 };
  };
  let clock = NOW;
  for (let t = NOW.getTime(); t <= NOW.getTime() + 48 * 3_600_000; t += STEP) {
    clock = new Date(t);
    for (const space of Object.values(spaces)) await sendDuePlannedPushes(space, { now: clock, send });
  }
  // What went out are the day's lines (phase 6d).
  assert.ok(sent.length > 0 && sent.every((s) => PUSH_LINES.some((line) => line.body === s.body)), JSON.stringify(sent.slice(0, 3)));
  for (const [name, p] of Object.entries(people)) {
    const rows = await rowsOf(p);
    assert.ok(rows.length >= 3, name);
    for (const r of rows) assert.equal(r.status, "sent", `${name}: ${JSON.stringify(r)}`);
    const mine = sent.filter((s) => s.userId === p.userId);
    assert.equal(mine.length, rows.length, `${name}: each sent once`);
    for (const s of mine) {
      const local = zonedParts(s.at, p.tz);
      assert.ok(local.hour >= 10 && local.hour < 22, `${name}: sent inside their hours (${local.hour})`);
      assert.ok(!inQuietHours(quietOf(p), s.at), `${name}: never in quiet hours (${local.hour}:${local.minute})`);
    }
    for (const r of rows) assert.ok(r.sentAt.getTime() - r.sendAt.getTime() < STEP, `${name}: sent on the tick after its time`);
  }
  // Seoul's moved push waited for the end of the new quiet hours.
  const moved = (await rowsOf(people.seoul)).find((r) => r.id === firstSeoul.id);
  assert.ok(moved.sendAt > firstSeoul.sendAt);
  assert.equal(zonedParts(moved.sentAt, "Asia/Seoul").hour, (at.hour + 2) % 24);
  // Seoul's partner's days were planned too, and sent (three a day at most).
  const partner = (await client.query("select day::text as day, status from planned_pushes where user_id = $1", [seoul.b])).rows;
  assert.ok(partner.length >= 3 && partner.every((r) => r.status === "sent"));
  for (const day of new Set(partner.map((r) => r.day))) assert.ok(partner.filter((r) => r.day === day).length <= 3);
});

test("The server's 30-second timer is what sends them (push/held.js)", async () => {
  const later = new Date(NOW.getTime() + 3 * 24 * 3_600_000);
  const day = localDay(later, people.kiritimati.tz);
  // 14:00 in Kiritimati on that day; nobody has a device here, so it's tried and recorded as failed.
  const noon = new Date(`${day}T00:00:00.000Z`);
  await client.query("insert into planned_pushes (space_id, user_id, day, slot, kind, send_at, status, payload) values ($1, $2, $3, 0, 'surprise', $4, 'planned', $5)", [
    SEEDED_SPACE_ID,
    people.kiritimati.userId,
    day,
    new Date(noon.getTime() - 60_000),
    JSON.stringify({ ...surprise(9), schedule: "true:3:10:22" }),
  ]);
  await sweepHeldItems(noon);
  const [row] = (await client.query("select status from planned_pushes where user_id = $1 and day = $2 and slot = 0 and send_at < $3", [people.kiritimati.userId, day, noon])).rows;
  assert.ok(["sent", "failed"].includes(row?.status), JSON.stringify(row));
});
