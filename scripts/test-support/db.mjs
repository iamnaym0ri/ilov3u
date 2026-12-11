// A fresh in-memory database for a test file: migration 0000, the unscoped-query guard on, and the
// development space (server/db/seed.js: two people, seats a and b). Tests sign in with
// test-support/session.mjs.
//
// `db` is the seeded space's handle (db.forSpace), so a test reads and writes that space's rows the
// way the server does. `raw` is the guarded database itself, for spaces, users and other tables
// outside any space; a query on a space table through it without space_id throws.
import "./test-env.mjs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../../server/db/schema.js";
import { forSpace, spaceGuard } from "../../server/db/space.js";
import { SEEDED_SPACE_ID, SEEDED_USERS, seedSpace } from "../../server/db/seed.js";

export { SEEDED_SPACE_ID, SEEDED_USERS };
/** The seeded people: `partnerA` sits in seat a, `partnerB` in seat b (names the tests use). */
export const PEOPLE = Object.freeze({ partnerA: SEEDED_USERS.a, partnerB: SEEDED_USERS.b });

/**
 * The seeded people as the server sees a signed-in person (server/db/seed.js membershipOf), by seat:
 * what lib functions take as `me`. `tz` as testDb's.
 */
export function seatPeople(tz = null, { spaceId = SEEDED_SPACE_ID, users = SEEDED_USERS } = {}) {
  const person = (seat, other) => Object.freeze({ userId: users[seat], spaceId, seat, tz, partnerId: users[other], partnerSeat: other, partnerTz: tz });
  return Object.freeze({ a: person("a", "b"), b: person("b", "a") });
}

/**
 * `tz`: both seeded people's time zone (users.tz; unset, they live in DEFAULT_TZ). Tests that set
 * the old APP_TZ pass it here instead.
 */
export async function testDb({ seed = true, tz = null } = {}) {
  const client = new PGlite();
  const raw = drizzle({ client, schema, logger: spaceGuard() });
  await migrate(raw, { migrationsFolder: new URL("../../server/db/migrations", import.meta.url).pathname });
  if (seed) await seedSpace(raw, tz ? { tz: { a: tz, b: tz } } : {});
  globalThis.__appDb = Promise.resolve({ db: raw, driver: "pglite" });
  return { client, raw, db: forSpace(raw, SEEDED_SPACE_ID), seedSpace: (options) => seedSpace(raw, options), forSpace: (id) => forSpace(raw, id) };
}
