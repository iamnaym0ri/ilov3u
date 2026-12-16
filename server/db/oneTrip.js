// Several statements in one trip to the database (request 470: a chat message's server time was
// its trips, about 28 ms each to Supabase through the pooler).
//
// `oneTrip(db, statements)` sends them as one simple query. Postgres runs a simple query's
// statements in one transaction of its own, each with a fresh snapshot (READ COMMITTED), so a
// statement after `pg_advisory_xact_lock` sees everything that was committed while it waited, and
// an error anywhere undoes them all. That's the same transaction `db.transaction` makes, without a
// trip for each statement, the BEGIN and the COMMIT. There are no bound parameters in a simple
// query, so values go in as literals through the `stmt` tag, which takes only what can't end a
// literal: numbers, booleans, dates, null, and strings of the characters ids, base64 and ISO dates
// are made of. Anything else throws; nobody's words ever go through here.
//
// `db` is the plain database (getDb()), not a forSpace handle: every statement names `space_id`
// itself, and development and the tests check that with the same guard (server/db/space.js).
import { env } from "../env.js";
import { UnscopedQueryError, unscopedTables } from "./space.js";

const PLAIN = /^[A-Za-z0-9+/=_:.-]*$/;

/** A value as an SQL literal, or an error for one that isn't an id, base64, a date or a number. */
export function literal(value) {
  if (value == null) return "null";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value)) throw new Error("oneTrip: only whole numbers");
    return String(value);
  }
  if (value instanceof Date) return `'${value.toISOString()}'::timestamptz`;
  if (Array.isArray(value)) {
    if (!value.length) throw new Error("oneTrip: an empty list");
    return value.map(literal).join(", ");
  }
  if (value instanceof Part) return value.text;
  if (typeof value !== "string" || !PLAIN.test(value)) throw new Error("oneTrip: only ids, base64, dates and numbers");
  return `'${value}'`;
}

class Part {
  constructor(text) {
    this.text = text;
  }
}

/** A statement (or a part of one): its `${values}` become literals; an array becomes a list of them. */
export const stmt = (strings, ...values) => new Part(strings.reduce((text, piece, i) => text + piece + (i < values.length ? literal(values[i]) : ""), ""));

/** Parts side by side, with commas (a VALUES list). */
export const joined = (parts) => new Part(parts.map((part) => part.text).join(", "));

/** A timestamptz column as ISO text in UTC (the two drivers parse dates differently). */
export const iso = (column) => {
  if (!/^[a-z_.]+$/.test(column)) throw new Error("oneTrip: a column's name");
  return new Part(`to_char(${column} at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`);
};

/** Runs the statements in one trip and one transaction: an array of their rows, in order. */
export async function oneTrip(db, statements) {
  const texts = statements.map((statement) => {
    if (!(statement instanceof Part)) throw new Error("oneTrip: use the stmt tag");
    return statement.text.trim();
  });
  if (env.devTools) {
    for (const text of texts) {
      const missing = unscopedTables(text);
      if (missing.length) throw new UnscopedQueryError(missing, text);
    }
  }
  const client = db.$client;
  const text = texts.join(";\n");
  // PGlite (development, the tests) and postgres-js (production) each have their own name for it.
  if (typeof client.exec === "function") return (await client.exec(text)).map((result) => result.rows);
  const results = await client.unsafe(text);
  return (texts.length === 1 ? [results] : results).map((rows) => [...rows]);
}
