import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { catalog, migrated } from "./test-support/schema-catalog.mjs";
import { checkModeratorPolicy } from "./test-support/moderator-policy.mjs";

// Phase 6a: no production database exists yet, so the migrations 0000-0005 of phases 2-5 were folded
// into one 0000. The folded file must give exactly the schema the old chain gave (kept as a fixture):
// the same tables, the same columns in the same order with the same types, nullability and defaults,
// the same constraints, indexes and sequences. New migrations come after it.
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const migrations = path.join(root, "server", "db", "migrations");
const oldChain = path.join(root, "scripts", "fixtures", "migrations-0000-0005");
const OLD_TAGS = ["0000_init", "0001_media_removing", "0002_chat_on_items", "0003_shrine_on_items", "0004_days_on_items", "0005_qc5_retention"];

test("The migrations start from one folded 0000; the old chain's 0001-0005 are gone from the folder", () => {
  const journal = JSON.parse(readFileSync(path.join(migrations, "meta", "_journal.json"), "utf8"));
  assert.equal(journal.entries[0].tag, "0000_init");
  for (const tag of OLD_TAGS.slice(1)) {
    assert.ok(!journal.entries.some((e) => e.tag === tag), `${tag} isn't in the journal`);
    assert.ok(!existsSync(path.join(migrations, `${tag}.sql`)), `${tag}.sql is gone`);
  }
  // Every migration in the journal has its file and snapshot, in order, and nothing else is there.
  const files = readdirSync(migrations).filter((f) => f.endsWith(".sql")).sort();
  assert.deepEqual(files, journal.entries.map((e) => `${e.tag}.sql`));
  journal.entries.forEach((e, i) => assert.equal(e.idx, i));
  for (const e of journal.entries) assert.ok(existsSync(path.join(migrations, "meta", `${e.tag.slice(0, 4)}_snapshot.json`)), `${e.tag}'s snapshot`);
});

test("The folded 0000 gives exactly the old chain's schema", async () => {
  const old = OLD_TAGS.map((tag) => path.join(oldChain, `${tag}.sql`));
  const before = await catalog(await migrated(old));
  const after = await catalog(await migrated([path.join(migrations, "0000_init.sql")]));
  assert.ok(before.columns.length > 200 && before.indexes.length > 50, "the old chain built the whole schema");
  for (const part of Object.keys(before)) assert.deepEqual(after[part], before[part], `${part} differ`);
});

test("Every table refuses Supabase's Data API roles: RLS on, their grants gone, the server's role unaffected (phase 6a)", async () => {
  const journal = JSON.parse(readFileSync(path.join(migrations, "meta", "_journal.json"), "utf8"));
  // Supabase as the migrations meet it: anon and authenticated exist, and get every new table by default.
  const supabase = `
    create role anon nologin; create role authenticated nologin;
    grant usage on schema public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on sequences to anon, authenticated;`;
  const db = await migrated(journal.entries.map((e) => path.join(migrations, `${e.tag}.sql`)), { before: supabase });
  const rows = async (sql) => (await db.query(sql)).rows;
  const tables = await rows("select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' order by 1");
  assert.ok(tables.length > 30);
  assert.deepEqual(tables.filter((t) => !t.relrowsecurity).map((t) => t.relname), [], "every table has RLS on");
  const granted = await rows("select table_name, grantee, privilege_type from information_schema.role_table_grants where table_schema = 'public' and grantee in ('anon', 'authenticated')");
  assert.deepEqual(granted, [], "anon and authenticated hold nothing");
  // A table made after the migrations, by the same owner: no grant to them either.
  await db.exec("create table public.later (id int)");
  assert.deepEqual(await rows("select grantee from information_schema.role_table_grants where table_name = 'later' and grantee in ('anon', 'authenticated')"), []);
  // As the API role: refused. As the owner (the server): reads and writes as before.
  await db.exec("set role anon");
  await assert.rejects(db.query("select * from public.reports"), /permission denied/);
  await db.exec("reset role");
  await db.exec("insert into public.users (id) values ('00000000-0000-4000-8000-000000000001')");
  assert.equal((await rows("select count(*)::int as n from public.users"))[0].n, 1);
});

test("The moderation tool's role reads reports, their files, sealed items and held copies, and nothing else (server/db/roles/moderator.sql)", async () => {
  const journal = JSON.parse(readFileSync(path.join(migrations, "meta", "_journal.json"), "utf8"));
  const db = await migrated(journal.entries.map((e) => path.join(migrations, `${e.tag}.sql`)));
  await db.exec(readFileSync(path.join(root, "server", "db", "roles", "moderator.sql"), "utf8"));
  await db.exec("insert into public.users (id) values ('00000000-0000-4000-8000-000000000002')");
  await db.exec("set role ilov3u_moderator");
  try {
    for (const table of ["reports", "report_files", "sealed_items", "legal_holds", "held_items"]) await db.query(`select * from public.${table} limit 1`);
    for (const table of ["users", "sessions", "devices", "key_backups", "mls_inbox", "vaults"])
      await assert.rejects(db.query(`select * from public.${table} limit 1`), /permission denied/, table);
    await assert.rejects(db.query("delete from public.reports"), /permission denied/);
    await assert.rejects(db.query("update public.report_files set size = 0"), /permission denied/);
    // Holds are the ops key's (POST /api/admin/holds): the tool's role can't place or lift one (phase 6b).
    await assert.rejects(db.query("insert into public.legal_holds (user_id, reason, keep_until) values ('00000000-0000-4000-8000-000000000002', 'other', now())"), /permission denied/);
    await assert.rejects(db.query("update public.legal_holds set released_at = now()"), /permission denied/);
    await assert.rejects(db.query("delete from public.held_items"), /permission denied/);
  } finally {
    await db.exec("reset role");
  }
  // QC6 F7: of the sealed items, only the ones a report names.
  await checkModeratorPolicy(async (text) => (await db.query(text)).rows);
});
