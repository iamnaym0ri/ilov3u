// Phase 4c (the phase 4 QC's F2): no route keeps free text about a person. Names, pictures and
// signatures live only in the sealed `profile` item (ACCOUNTS.md decision 1; a letter may carry its
// own signature in its sealed body). Every write route of the API is called, as both people, with
// a body full of the fields a name could hide in; then every table is read whole, and the marker
// must be nowhere. The old signature routes answer 404. Phase 5d (the phase 5 QC's F2): a birthday
// too: it's a field of the sealed profile item, so no route keeps one, in any field it could hide in.
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import { SEEDED_SPACE_ID, testDb } from "./test-support/db.mjs";

for (const name of ["DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY"])
  process.env[name] = "";
process.env.NODE_ENV = "production";
process.env.ILOV3U_ENV = "production";
// Production refuses to start without these (QC6 F2); a test that sets one itself keeps its own.
for (const [name, value] of Object.entries(productionBootVars())) if (!process.env[name]) process.env[name] = value;
process.env.SUB_HASH_SECRET = randomBytes(32).toString("base64url");
process.env.DATABASE_URL = "postgresql://test:test@db.example.invalid/ilov3u";
process.env.VERCEL_ENV = "production";
process.env.SITE_URL = "https://ilov3u.love";
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

const { client } = await testDb();
const { default: app } = await import("../server/app.js");
const { signIn } = await import("./test-support/session.mjs");
const { resetLimits } = await import("../server/auth/rateLimit.js");
// Errors stay answers here (a 500 is still "nothing stored"); their logs are quiet.
console.error = () => {};
console.warn = () => {};

const MARK = "Zephyrine Quillfeather";
// A birthday no test run could stamp by itself (no clock reads 1919), as a date and as "MM-DD".
const BIRTHDAY = "1919-11-23";
const BIRTHDAY_MD = "11-23-birthday";
/** Every field a person's name could be sent in, at the top and one level down. */
const nameFields = (mark) => ({
  name: mark,
  displayName: mark,
  nickname: mark,
  signature: mark,
  partnerName: mark,
  firstName: mark,
  lastName: mark,
  fullName: mark,
  petName: mark,
  label: mark,
  from: mark,
  to: mark,
  title: mark,
  profile: { name: mark, signature: mark, birthday: BIRTHDAY },
  person: { name: mark, birthday: BIRTHDAY_MD },
  birthday: BIRTHDAY,
  birthdate: BIRTHDAY,
  dateOfBirth: BIRTHDAY,
  dob: BIRTHDAY,
  birthdays: { a: BIRTHDAY_MD, b: BIRTHDAY_MD },
  publicProfile: { displayName: mark, avatarUrl: mark, birthday: BIRTHDAY },
  public_profile: { displayName: mark, avatarUrl: mark },
});

const a = await signIn("a", { platform: "ios", label: "her phone" });
const b = await signIn("b", { platform: "ios", label: "his phone" });
const call = (who, method, path, body) =>
  app.request(path, {
    method,
    headers: { "x-ilov3u": "1", authorization: who.auth, ...(body === undefined ? {} : { "content-type": "application/json" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
/** A route's path with each parameter filled in. */
const fill = (path) => path.replace(/:[A-Za-z]+(\{[^}]*\})?/g, () => randomUUID()).replace(/\/\*$/, "/x");

async function tablesHolding(mark) {
  const { rows } = await client.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'");
  const found = [];
  for (const { table_name: table } of rows) {
    const dump = await client.query(`SELECT * FROM "${table}"`);
    if (JSON.stringify(dump.rows).includes(mark)) found.push(table);
  }
  return found;
}

test("The signature routes are gone, and today's data carries no name", async () => {
  for (const who of [a, b]) {
    assert.equal((await call(who, "PUT", "/api/write/signature", { signature: MARK })).status, 404);
    assert.equal((await call(who, "GET", "/api/write/signature")).status, 404);
    const today = await (await call(who, "GET", "/api/me/today")).json();
    assert.equal(JSON.stringify(today).includes("signature"), false);
  }
});

test("Migration 0001 drops any signature rows a database kept", async () => {
  const { readFileSync } = await import("node:fs");
  const sql = readFileSync(new URL("./fixtures/migrations-0000-0005/0001_media_removing.sql", import.meta.url), "utf8"); // the old chain, a fixture since the phase 6a fold
  const statement = sql.split("--> statement-breakpoint").find((part) => part.includes("DELETE FROM"));
  assert.ok(statement, "the migration deletes them");
  await client.query(`INSERT INTO settings (space_id, key, value) VALUES ($1, $2, $3), ($1, 'together_since', '"2024-01-01"')`, [SEEDED_SPACE_ID, `signature:${randomUUID()}`, JSON.stringify(MARK)]);
  await client.query(statement.replace(/^\s*--.*$/gm, ""));
  const { rows } = await client.query(`SELECT key FROM settings WHERE key LIKE 'signature:%' OR key = 'together_since'`);
  assert.deepEqual(rows.map((row) => row.key), ["together_since"]);
  await client.query(`DELETE FROM settings WHERE key = 'together_since'`);
});

test("No route keeps free text about a person: every write route, both people, a name in every field", async () => {
  const writes = app.routes.filter((route) => ["PUT", "POST", "PATCH"].includes(route.method) && route.path.startsWith("/api/"));
  const paths = [...new Set(writes.map((route) => `${route.method} ${route.path}`))];
  assert.ok(paths.length > 60, `the API's write routes (${paths.length})`);
  let answered = 0;
  for (const entry of paths) {
    const [method, path] = entry.split(" ");
    for (const who of [a, b]) {
      resetLimits();
      const response = await call(who, method, fill(path), nameFields(MARK));
      await response.arrayBuffer();
      answered++;
    }
  }
  assert.equal(answered, paths.length * 2);
  assert.deepEqual(await tablesHolding(MARK), [], "the name is in no table");
  assert.deepEqual(await tablesHolding(BIRTHDAY), [], "the birthday is in no table");
  assert.deepEqual(await tablesHolding(BIRTHDAY_MD), [], "nor as a month and day");
  // The marker check itself works: a value stored on purpose is found.
  await client.query(`INSERT INTO settings (space_id, key, value) VALUES ($1, 'probe', $2)`, [SEEDED_SPACE_ID, JSON.stringify({ x: MARK })]);
  assert.deepEqual(await tablesHolding(MARK), ["settings"]);
  await client.query(`DELETE FROM settings WHERE key = 'probe'`);
});
