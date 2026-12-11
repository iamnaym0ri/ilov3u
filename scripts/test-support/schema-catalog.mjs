// The database schema as data, for comparing two migration histories (phase 6a: the folded 0000 and
// the old chain 0000-0005 it replaced; scripts/test-migrations-fold.mjs). On a fresh PGlite each:
// every table's columns (in order, with type, nullability and default), every constraint and index
// (as PostgreSQL prints them), sequences, enums and functions in the public schema.
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

/** Runs these migration files, in order, on a new in-memory PGlite (after `before`, SQL run first); returns the open database. */
export async function migrated(files, { before = null } = {}) {
  const db = new PGlite();
  if (before) await db.exec(before);
  for (const file of files) {
    for (const statement of readFileSync(file, "utf8").split("--> statement-breakpoint")) {
      if (statement.trim()) await db.exec(statement);
    }
  }
  return db;
}

/** The public schema of `db`, as sorted plain data. */
export async function catalog(db) {
  const rows = async (sql) => (await db.query(sql)).rows;
  return {
    // A column's place is its rank in the table: a column dropped by a later migration leaves a gap
    // in the numbers (ordinal_position) that a fresh table can't have, and isn't a difference.
    columns: await rows(`select table_name, row_number() over (partition by table_name order by ordinal_position)::int as place, column_name, data_type, udt_name, is_nullable,
      column_default, character_maximum_length, numeric_precision from information_schema.columns where table_schema = 'public' order by table_name, ordinal_position`),
    constraints: await rows(`select c.conrelid::regclass::text as table_name, c.conname, c.contype, pg_get_constraintdef(c.oid) as definition
      from pg_constraint c join pg_namespace n on n.oid = c.connamespace where n.nspname = 'public' order by 1, 2`),
    indexes: await rows(`select tablename, indexname, indexdef from pg_indexes where schemaname = 'public' order by tablename, indexname`),
    sequences: await rows(`select sequence_name, data_type, start_value, increment from information_schema.sequences where sequence_schema = 'public' order by sequence_name`),
    enums: await rows(`select t.typname, e.enumlabel from pg_type t join pg_enum e on e.enumtypid = t.oid join pg_namespace n on n.oid = t.typnamespace where n.nspname = 'public' order by 1, e.enumsortorder`),
    functions: await rows(`select p.proname, pg_get_function_identity_arguments(p.oid) as args from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' order by 1, 2`),
  };
}
