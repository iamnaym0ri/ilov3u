import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { testDb } from "./test-support/db.mjs";

// Phase 5c on the server. Moods, statuses, "together since", the meeting and distance are sealed
// items (the core's e2e sends them between two phones and checks that no table row, push or log
// line carries their words, days, zones or coordinates). Here:
// - each person's day bundle and drawer are their own rows, in their own day and zone, and the
//   bundle is app-written (the same for everyone on the same day); the drawer opens once a day each;
// - the plain routes and tables that held moods, statuses and dates answer 404 or are gone, and no
//   column could hold a mood or a coordinate;
// - a location is one replaceable row per device, kept 24 hours, ciphertext only; turning distance
//   off deletes every row of that person's;
// - migration 0004 empties what 5b left and nothing else;
// - no server code is keyed to the 5c item kinds (an item's kind is sealed; 4 QC F3).
// Phase 5d (the phase 5 QC's F2 and F5): no plain birthday or name is read or kept (the dormant
// `birthdays` and `public_profile` settings), and the day and drawer rows keep no time of day.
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

const { client } = await testDb();
const handlers = await import("../api/index.js");
const { default: app } = await import("../server/app.js");
const { signIn } = await import("./test-support/session.mjs");
app.onError((error) => {
  throw error;
});

function request(route, { method = "GET", auth, body } = {}) {
  const original = new URL(`/api/${route}`, "https://ilov3u.love");
  const rewritten = new URL("/api", original);
  rewritten.search = original.search;
  rewritten.searchParams.set("__route", original.pathname.slice(5));
  return handlers[method](
    new Request(rewritten, {
      method,
      headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );
}
const json = async (response, status = 200) => {
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
};

const phones = { a: await signIn("a", { platform: "ios", label: "a's iPhone" }), b: await signIn("b", { platform: "ios", label: "b's iPhone" }) };
const zone = (seat, tz) => client.query("update users set tz = $1 where id = $2", [tz, phones[seat].userId]);

await test("Each person's day and drawer are their own rows, in their own day and zone", async () => {
  // A day apart: UTC+14 and UTC-11.
  await zone("a", "Pacific/Kiritimati");
  await zone("b", "Pacific/Pago_Pago");
  const a = await json(await request("me/today", { auth: phones.a.auth }));
  const b = await json(await request("me/today", { auth: phones.b.auth }));
  assert.ok(a.day > b.day, `A's day (${a.day}) is ahead of B's (${b.day})`);
  const days = (await client.query("select user_id, to_char(day, 'YYYY-MM-DD') as day from days order by day")).rows;
  assert.deepEqual(days.map((row) => [row.user_id, row.day]), [[phones.b.userId, b.day], [phones.a.userId, a.day]], "one row each, keyed by person and their own day");
  // Read again: the same rows, no more.
  await json(await request("me/today", { auth: phones.a.auth }));
  assert.equal((await client.query("select 1 from days")).rows.length, 2);

  // The drawer opens once a day for each of them.
  assert.equal(a.drawer.opened, false);
  const first = await json(await request("me/drawer", { method: "POST", auth: phones.a.auth }));
  assert.equal(first.firstTime, true);
  const again = await json(await request("me/drawer", { method: "POST", auth: phones.a.auth }));
  assert.equal(again.firstTime, false, "once a day");
  assert.deepEqual(again.reward, first.reward);
  assert.equal((await json(await request("me/today", { auth: phones.b.auth }))).drawer.opened, false, "A's drawer isn't B's");
  const theirs = await json(await request("me/drawer", { method: "POST", auth: phones.b.auth }));
  assert.equal(theirs.firstTime, true);
  const drawers = (await client.query("select user_id, to_char(day, 'YYYY-MM-DD') as day from drawers order by day")).rows;
  assert.deepEqual(drawers.map((row) => [row.user_id, row.day]), [[phones.b.userId, b.day], [phones.a.userId, a.day]]);
  assert.equal((await json(await request("me/today", { auth: phones.a.auth }))).drawer.opened, true);

  // App-written: on the same day, the same bundle for both of them.
  await zone("b", "Pacific/Kiritimati");
  const same = await json(await request("me/today", { auth: phones.b.auth }));
  assert.equal(same.day, a.day);
  assert.deepEqual([same.cards, same.song, same.writer], [a.cards, a.song, a.writer], "the same content for everyone on that day");
  const rows = (await client.query("select user_id, bundle, writer from days where day = $1 order by user_id", [a.day])).rows;
  assert.equal(rows.length, 2, "still one row per person");
  assert.deepEqual([rows[0].bundle, rows[0].writer], [rows[1].bundle, rows[1].writer]);

  await zone("a", "UTC");
  await zone("b", "UTC");
});

await test("The plain moods, statuses, dates and Shortcut routes are gone for both of them", async () => {
  const routes = [
    ["GET", "me/mood"],
    ["PUT", "me/mood", { mood: "rose", energy: 2, feeling: "happy", note: "a plain note" }],
    ["PUT", "me/address", { mood: "rose", address: "she/her" }],
    ["GET", "me/prefs"],
    ["PATCH", "me/prefs", { companion: "none" }],
    ["GET", "me/meet"],
    ["PUT", "write/hub/meet", { at: "2027-01-10T18:00:00Z", zone: "Europe/London" }],
    ["DELETE", "write/hub/meet"],
    ["PUT", "write/hub/together", { since: "2024-02-14" }],
    ["GET", "widget"],
    ["GET", "widget/menu"],
    ["PUT", "widget/status", { choice: "rose" }],
    ["GET", "me/stats"],
    ["GET", "space/stats"],
  ];
  for (const seat of ["a", "b"])
    for (const [method, route, body] of routes)
      assert.equal((await request(route, { method, auth: phones[seat].auth, body })).status, 404, `${seat}: ${method} ${route}`);
  // The widgets' push token stays.
  assert.notEqual((await request("widget/push-token", { method: "POST", auth: phones.a.auth, body: {} })).status, 404);
  const glance = await json(await request("me/glance", { auth: phones.a.auth }));
  assert.equal(glance.together, undefined, "no plain together-since on the glance");
});

await test("A birthday and a public profile are never read: today and the glance carry neither, even when old rows are there", async () => {
  // Nothing writes them since phase 4c; a database from before could still have them (migration 0005
  // deletes them). Put them back by hand: the server must not read them.
  const space = (await client.query("select space_id from space_members where user_id = $1", [phones.a.userId])).rows[0].space_id;
  const now = new Date();
  const todayMd = `${String(now.getUTCMonth() + 1).padStart(2, "0")}-${String(now.getUTCDate()).padStart(2, "0")}`;
  await client.query("insert into settings (space_id, key, value) values ($1, 'birthdays', $2), ($1, 'public_profile', $3)", [space, JSON.stringify({ [phones.a.userId]: todayMd, [phones.b.userId]: todayMd }), JSON.stringify({ displayName: "Zephyrine Quillfeather", avatarUrl: "https://example.invalid/a.png" })]);
  try {
    for (const seat of ["a", "b"]) {
      const today = await json(await request("me/today", { auth: phones[seat].auth }));
      assert.equal(today.birthday, undefined, "no birthday on today");
      assert.equal(today.birthdayNote, undefined, "no birthday note");
      assert.doesNotMatch(JSON.stringify(today), /birthday|Zephyrine/i);
      const glance = await json(await request("me/glance", { auth: phones[seat].auth }));
      assert.deepEqual(Object.keys(glance).sort(), ["counts", "today"], "the glance is counts and the day");
      assert.doesNotMatch(JSON.stringify(glance), /birthday|Zephyrine|example\.invalid/i);
    }
    // No birthday-only reward is left to unlock.
    const { stickers } = await import("../server/content/stickers.js");
    assert.ok(stickers.every((sticker) => !("birthdayOnly" in sticker)), "no birthday-only sticker");
  } finally {
    await client.query("delete from settings where key in ('birthdays', 'public_profile')");
  }
});

await test("No table or column could hold a mood, a status, a date of theirs or a coordinate", async () => {
  const tables = (await client.query("select table_name from information_schema.tables where table_schema = 'public'")).rows.map((row) => row.table_name);
  for (const table of ["moods", "person_state"]) assert.ok(!tables.includes(table), `${table} is gone`);
  for (const table of ["days", "drawers", "locations", "settings", "kv"]) assert.ok(tables.includes(table), `${table} stays`);
  const columns = (await client.query("select table_name, column_name from information_schema.columns where table_schema = 'public'")).rows;
  const plain = columns.filter((c) => /^(mood|energy|feeling|note|lat|lon|lng|latitude|longitude|accuracy|address|prefs|status_text|together_since|next_meeting)$/.test(c.column_name));
  assert.deepEqual(plain, [], "no plain column for any of it");
  const locationColumns = columns.filter((c) => c.table_name === "locations").map((c) => c.column_name).sort();
  assert.deepEqual(locationColumns, ["ciphertext", "commitment", "device_id", "padded_size", "space_id", "updated_at", "user_id"]);
  const settings = (await client.query("select key from settings")).rows.map((row) => row.key);
  assert.ok(!settings.some((key) => ["together_since", "next_meeting", "address_overrides", "birthdays", "public_profile"].includes(key) || key.startsWith("daily_feeling:")), settings.join());
  // No column for a birthday or a name, and none for the time a day was made or a drawer opened.
  const personal = columns.filter((c) => /^(birthday|birthdays|birth_date|birthdate|date_of_birth|dob|display_name|avatar_url|public_profile)$/.test(c.column_name));
  assert.deepEqual(personal, [], "no plain birthday or name column");
  const timeOfDay = columns.filter((c) => ["days", "drawers"].includes(c.table_name) && !["space_id", "user_id", "day", "bundle", "writer", "reward"].includes(c.column_name));
  assert.deepEqual(timeOfDay, [], "a day and a drawer keep their day only");
  const kv = (await client.query("select key from kv")).rows.map((row) => row.key);
  assert.ok(!kv.some((key) => key.startsWith("daily_feeling:")), kv.join());
});

await test("A location is one replaceable row per device, ciphertext only, gone after 24 hours or when its person turns distance off", async () => {
  const sealed = (n) => ({ ciphertext: Buffer.alloc(96, n).toString("base64"), commitment: Buffer.alloc(32, n).toString("base64"), paddedSize: 80 });
  // Coordinates are no part of what the server takes.
  for (const body of [{ lat: 51.5, lon: -0.1 }, { ...sealed(1), lat: 51.5 }, { ...sealed(1), kind: "location" }])
    assert.equal((await request("items/locations", { method: "PUT", auth: phones.a.auth, body })).status, 400, JSON.stringify(body));
  await json(await request("items/locations", { method: "PUT", auth: phones.a.auth, body: sealed(1) }));
  await json(await request("items/locations", { method: "PUT", auth: phones.a.auth, body: sealed(2) }));
  await json(await request("items/locations", { method: "PUT", auth: phones.b.auth, body: sealed(3) }));
  const a2 = await signIn("a", { platform: "ios", label: "a's iPad" });
  await json(await request("items/locations", { method: "PUT", auth: a2.auth, body: sealed(4) }));
  assert.equal((await client.query("select 1 from locations")).rows.length, 3, "one row per device: the second replaced the first");
  // Each device lists the others' rows, not its own.
  const seen = await json(await request("items/locations", { auth: phones.b.auth }));
  assert.deepEqual(seen.locations.map((row) => row.deviceId).sort(), [phones.a.deviceId, a2.deviceId].sort());
  assert.equal(seen.locations.find((row) => row.deviceId === phones.a.deviceId).ciphertext, sealed(2).ciphertext, "the latest");
  for (const row of seen.locations) assert.deepEqual(Object.keys(row).sort(), ["ciphertext", "commitment", "deviceId", "paddedSize", "updatedAt", "userId"]);
  // 24 hours on, a list drops them first.
  await client.query("update locations set updated_at = updated_at - interval '25 hours' where device_id = $1", [a2.deviceId]);
  assert.deepEqual((await json(await request("items/locations", { auth: phones.b.auth }))).locations.map((row) => row.deviceId), [phones.a.deviceId]);
  assert.equal((await client.query("select 1 from locations where device_id = $1", [a2.deviceId])).rows.length, 0, "deleted, not hidden");
  // So does the daily sweep.
  const { pruneDelivery } = await import("../server/lib/delivery.js");
  const { forSpace } = await import("../server/db/space.js");
  const { SEEDED_SPACE_ID } = await import("./test-support/db.mjs");
  const { getDb } = await import("../server/db/client.js");
  const swept = await pruneDelivery(forSpace(await getDb(), SEEDED_SPACE_ID), new Date(Date.now() + 25 * 3_600_000));
  assert.equal(swept.locations, 2);
  // Turning distance off deletes every row of that person's, from all their devices.
  await json(await request("items/locations", { method: "PUT", auth: phones.a.auth, body: sealed(5) }));
  await json(await request("items/locations", { method: "PUT", auth: a2.auth, body: sealed(6) }));
  await json(await request("items/locations", { method: "PUT", auth: phones.b.auth, body: sealed(7) }));
  const forgotten = await json(await request("items/locations", { method: "DELETE", auth: phones.a.auth }));
  assert.equal(forgotten.deleted, 2);
  assert.deepEqual((await client.query("select user_id from locations")).rows.map((row) => row.user_id), [phones.b.userId], "only B's stays");
  assert.deepEqual((await json(await request("items/locations", { auth: a2.auth }))).locations.map((row) => row.userId), [phones.b.userId]);
  assert.equal((await request("items/locations", { method: "DELETE" })).status, 401);
});

await test("Migration 0004 empties what 5b left of moods, statuses and dates, and nothing else", async () => {
  // The old chain these steps belonged to, kept as a fixture since the phase 6a fold.
  const folder = new URL("./fixtures/migrations-0000-0005/", import.meta.url);
  const files = readdirSync(folder).filter((file) => /^\d{4}_.*\.sql$/.test(file)).sort();
  const target = files.indexOf("0004_days_on_items.sql");
  assert.ok(target > 0, "0004 is there");
  const statements = (file) => readFileSync(new URL(file, folder), "utf8").split("--> statement-breakpoint").map((part) => part.trim()).filter(Boolean);
  const db = new PGlite();
  for (const file of files.slice(0, target)) for (const sql of statements(file)) await db.exec(sql);
  const [space, other, a, b] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
  await db.query("insert into spaces (id) values ($1), ($2)", [space, other]);
  await db.query("insert into users (id) values ($1), ($2)", [a, b]);
  await db.query("insert into moods (space_id, user_id, day, mood, energy) values ($1, $2, '2026-12-01', 'rose', 3)", [space, a]);
  await db.query("insert into person_state (space_id, user_id, prefs) values ($1, $2, $3)", [space, a, JSON.stringify({ companion: "none", address: { rose: "she/her" } })]);
  await db.query("insert into days (space_id, day, bundle, writer) values ($1, '2026-12-01', '{}', 'w'), ($2, '2026-12-01', '{}', 'w')", [space, other]);
  const setting = (spaceId, key, value) => db.query("insert into settings (space_id, key, value) values ($1, $2, $3)", [spaceId, key, JSON.stringify(value)]);
  await setting(space, "together_since", "2024-02-14");
  await setting(space, "next_meeting", { at: "2027-01-10T18:00:00Z", zone: "Europe/London" });
  await setting(space, "address_overrides", { rose: "she/her" });
  await setting(space, "daily_feeling:2026-12-01", { key: "happy" });
  await setting(space, "push_settings", { enabled: true });
  await setting(other, "push_settings", { enabled: false });
  await db.query("insert into kv (space_id, key, value) values ($1, 'daily_feeling:2026-12-01', '{}'), ($1, 'stickers', '[]')", [space]);

  for (const sql of statements(files[target])) await db.exec(sql);
  const tables = (await db.query("select table_name from information_schema.tables where table_schema = 'public'")).rows.map((row) => row.table_name);
  for (const table of ["moods", "person_state"]) assert.ok(!tables.includes(table), `${table} is dropped`);
  const keys = (await db.query("select space_id, key from settings")).rows.map((row) => `${row.space_id === space ? "space" : "other"}:${row.key}`);
  assert.deepEqual(keys.sort(), ["other:push_settings", "space:push_settings"], "only the dates and check-in settings go");
  assert.deepEqual((await db.query("select key from kv")).rows.map((row) => row.key), ["stickers"]);
  assert.equal((await db.query("select 1 from days")).rows.length, 0, "the shared day rows go; each person's are made again");
  // A day row is now a person's.
  await db.query("insert into days (space_id, user_id, day, bundle, writer) values ($1, $2, '2026-12-02', '{}', 'w'), ($1, $3, '2026-12-02', '{}', 'w')", [space, a, b]);
  await assert.rejects(db.query("insert into days (space_id, user_id, day, bundle, writer) values ($1, $2, '2026-12-02', '{}', 'w')", [space, a]), "one per person per day");
  await assert.rejects(db.query("insert into days (space_id, day, bundle, writer) values ($1, '2026-12-03', '{}', 'w')", [space]), "a day row needs its person");
  await db.close();
});

await test("Migration 0005 drops the day's and drawer's time of day and the old birthday and name settings, nothing else", async () => {
  // The old chain these steps belonged to, kept as a fixture since the phase 6a fold.
  const folder = new URL("./fixtures/migrations-0000-0005/", import.meta.url);
  const files = readdirSync(folder).filter((file) => /^\d{4}_.*\.sql$/.test(file)).sort();
  const target = files.indexOf("0005_qc5_retention.sql");
  assert.ok(target > 0, "0005 is there");
  const statements = (file) => readFileSync(new URL(file, folder), "utf8").split("--> statement-breakpoint").map((part) => part.trim()).filter(Boolean);
  const db = new PGlite();
  for (const file of files.slice(0, target)) for (const sql of statements(file)) await db.exec(sql);
  const [space, other, a] = [randomUUID(), randomUUID(), randomUUID()];
  await db.query("insert into spaces (id) values ($1), ($2)", [space, other]);
  await db.query("insert into users (id) values ($1)", [a]);
  await db.query("insert into days (space_id, user_id, day, bundle, writer) values ($1, $2, '2026-12-01', '{}', 'w')", [space, a]);
  await db.query("insert into drawers (space_id, user_id, day, reward) values ($1, $2, '2026-12-01', '{}')", [space, a]);
  const setting = (spaceId, key, value) => db.query("insert into settings (space_id, key, value) values ($1, $2, $3)", [spaceId, key, JSON.stringify(value)]);
  await setting(space, "birthdays", { [a]: "11-23" });
  await setting(space, "public_profile", { displayName: "x", avatarUrl: null });
  await setting(other, "birthdays", { [a]: "11-23" });
  await setting(space, "push_settings", { enabled: true });

  for (const sql of statements(files[target])) await db.exec(sql);
  const columns = (await db.query("select table_name, column_name from information_schema.columns where table_name in ('days', 'drawers')")).rows.map((row) => `${row.table_name}.${row.column_name}`).sort();
  assert.deepEqual(columns, ["days.bundle", "days.day", "days.space_id", "days.user_id", "days.writer", "drawers.day", "drawers.reward", "drawers.space_id", "drawers.user_id"]);
  assert.equal((await db.query("select 1 from days")).rows.length, 1, "the day row stays");
  assert.equal((await db.query("select 1 from drawers")).rows.length, 1, "the drawer row stays");
  const keys = (await db.query("select space_id, key from settings")).rows.map((row) => `${row.space_id === space ? "space" : "other"}:${row.key}`);
  assert.deepEqual(keys.sort(), ["space:push_settings"], "only the birthday and name settings go");
  await db.close();
});

await test("No server code is keyed to the 5c item kinds or works out stats", () => {
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(new URL(dir, import.meta.url), { withFileTypes: true })) {
      if (entry.isDirectory()) walk(`${dir}${entry.name}/`);
      else if (/\.js$/.test(entry.name)) files.push(`${dir}${entry.name}`);
    }
  };
  walk("../server/");
  assert.ok(files.length > 40);
  for (const file of files) {
    if (file.includes("/migrations/")) continue;
    const text = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.doesNotMatch(text, /kind\W{1,6}["'`](mood|status|distance|location|together|meeting)["'`]/, `${file} names a sealed kind`);
    // (The duo games' own plain scores and streaks are phase 7's: games aren't items yet.)
    assert.doesNotMatch(text, /\b(daysTogether|bySignal|thisWeek|allTime|streakToday)\b/, `${file} works out stats`);
  }
  const routes = app.routes.map((route) => route.path);
  const plain = /stats|analytics|\/mood|\/widget\/status|\/meet\b|\/hub\b|\/prefs|\/address/;
  assert.deepEqual(routes.filter((path) => plain.test(path)), [], "no stats, check-in or date route");
});
