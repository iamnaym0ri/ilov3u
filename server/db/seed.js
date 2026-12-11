// The development space: two people in one space, for the dev test sign-in (routes/auth.js
// `/auth/dev/sign-in`, which answers 404 in production) and the tests. Production never seeds.

import * as schema from "./schema.js";

export const SEEDED_SPACE_ID = "5eed0000-0000-4000-8000-000000000000";
export const SEEDED_USERS = Object.freeze({
  a: "5eed0000-0000-4000-8000-00000000000a",
  b: "5eed0000-0000-4000-8000-00000000000b",
});

/**
 * Makes a space with two people in seats a and b (idempotent). The development space uses the
 * fixed ids above; tests pass their own to make more spaces. Seeded people count as 18+.
 */
export async function seedSpace(db, { spaceId = SEEDED_SPACE_ID, users = SEEDED_USERS, tz = {} } = {}) {
  await db.insert(schema.spaces).values({ id: spaceId }).onConflictDoNothing();
  for (const seat of ["a", "b"]) {
    await db.insert(schema.users).values({ id: users[seat], tz: tz[seat] ?? null, ageConfirmedAt: new Date() }).onConflictDoNothing();
    await db.insert(schema.spaceMembers).values({ spaceId, userId: users[seat], seat }).onConflictDoNothing();
  }
  return { spaceId, users };
}

/** The development space, for development and the tests only. */
export const seedDevSpace = (db) => seedSpace(db);
