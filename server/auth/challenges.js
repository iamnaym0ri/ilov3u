// Single-use challenges, 5 minutes (ACCOUNTS.md sections 1 and 7): the Apple sign-in nonce and
// passkey registration and login. Only a hash of each value is stored, and using one stamps it, so
// a second use finds nothing.

import { createHash } from "node:crypto";
import { and, eq, gt, isNull, lt } from "drizzle-orm";
import { schema } from "../db/client.js";

export const CHALLENGE_MINUTES = 5;
const sha256hex = (value) => createHash("sha256").update(value).digest("hex");

/** Stores a single-use challenge (its hash only) for 5 minutes. */
export async function storeChallenge(db, purpose, value, { userId = null, subject = null, now = new Date() } = {}) {
  const [row] = await db
    .insert(schema.authChallenges)
    .values({ purpose, challengeHash: sha256hex(`${purpose}:${value}`), userId, subject, expiresAt: new Date(now.getTime() + CHALLENGE_MINUTES * 60_000) })
    .returning({ id: schema.authChallenges.id });
  return row.id;
}

/** Drops any challenge of this purpose and value (a grant about to be made again). */
export async function forgetChallenge(db, purpose, value) {
  await db.delete(schema.authChallenges).where(and(eq(schema.authChallenges.purpose, purpose), eq(schema.authChallenges.challengeHash, sha256hex(`${purpose}:${value}`))));
}

/** Uses up a challenge: true once, for an unexpired one of this purpose; false ever after. */
export async function useChallenge(db, purpose, value, { userId, now = new Date() } = {}) {
  if (typeof value !== "string" || !value) return false;
  const used = await db
    .update(schema.authChallenges)
    .set({ usedAt: now })
    .where(
      and(
        eq(schema.authChallenges.challengeHash, sha256hex(`${purpose}:${value}`)),
        eq(schema.authChallenges.purpose, purpose),
        isNull(schema.authChallenges.usedAt),
        gt(schema.authChallenges.expiresAt, now),
        ...(userId === undefined ? [] : userId === null ? [isNull(schema.authChallenges.userId)] : [eq(schema.authChallenges.userId, userId)]),
      ),
    )
    .returning({ id: schema.authChallenges.id, userId: schema.authChallenges.userId, subject: schema.authChallenges.subject });
  return used.length ? used[0] : false;
}

/** Expired or used challenges (the daily job). */
export async function pruneChallenges(db, now = new Date()) {
  const gone = await db.delete(schema.authChallenges).where(lt(schema.authChallenges.expiresAt, now)).returning({ id: schema.authChallenges.id });
  return gone.length;
}
