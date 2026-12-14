// lists/125: an accepted invite tells the inviter, for an app that's closed (the space's channel only
// reaches an open one). The first run's "off it goes!" promises it, and shows only when GET /invites
// says this server sends it (`joinPush`, routes/invites.js).
import { eq } from "drizzle-orm";
import { schema } from "../db/client.js";
import { sendNative } from "./apns.js";
import { FALLBACK_WORDS } from "./content.js";

export const PAIRED_WORDS = "your person is here ♡";

/**
 * Their invite was accepted: told to the inviter's own devices, for an app that's closed. Fixed words:
 * the server can't read a name. Locked notifications say what they always say.
 */
export async function pushPaired(db, inviterId) {
  const [who] = await db.select({ locked: schema.users.lockedNotifications }).from(schema.users).where(eq(schema.users.id, inviterId));
  return sendNative(db, { title: "ilov3u", body: who?.locked ? FALLBACK_WORDS : PAIRED_WORDS, navigate: "/world" }, { userIds: [inviterId], ttlSeconds: 24 * 60 * 60 });
}
