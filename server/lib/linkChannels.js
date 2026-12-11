// Linking a new device with an old one to hand (ENCRYPTION.md section 2, Appendix A "link"): the
// short-lived channel the server relays under the QR code's offer id. Both ends are devices of the
// same account, signed in. The old device opens the channel; the new one leaves its reply; the old
// one leaves the account's keys sealed to that reply; the new one takes them. The server can open
// neither the reply nor the keys. A channel lasts 10 minutes and is gone once used.

import { and, eq, gt, isNull, lt } from "drizzle-orm";
import { schema } from "../db/client.js";

const { linkChannels } = schema;
export const LINK_MINUTES = 10;
export const OFFER_ID = /^[0-9a-f]{32}$/;

export class LinkError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}
const gone = () => {
  throw new LinkError(404, "link_gone");
};

async function channel(db, userId, id, now) {
  if (!OFFER_ID.test(String(id))) gone();
  const [row] = await db.select().from(linkChannels).where(and(eq(linkChannels.id, id), eq(linkChannels.userId, userId), gt(linkChannels.expiresAt, now)));
  if (!row) gone();
  return row;
}

/** The old device opens a channel under its QR code's offer id. */
export async function openLink(db, userId, id, now = new Date()) {
  if (!OFFER_ID.test(String(id))) throw new LinkError(400, "bad_link");
  const expiresAt = new Date(now.getTime() + LINK_MINUTES * 60_000);
  const made = await db.insert(linkChannels).values({ id, userId, expiresAt }).onConflictDoNothing().returning({ id: linkChannels.id });
  if (!made.length) throw new LinkError(409, "link_exists");
  return { id, expiresAt: expiresAt.toISOString() };
}

/** The new device's reply (once). */
export async function putReply(db, userId, id, reply, now = new Date()) {
  await channel(db, userId, id, now);
  const done = await db.update(linkChannels).set({ reply }).where(and(eq(linkChannels.id, id), isNull(linkChannels.reply))).returning({ id: linkChannels.id });
  if (!done.length) throw new LinkError(409, "already_replied");
  return { ok: true };
}

/** The old device's sealed keys (once, after the reply). */
export async function putKeys(db, userId, id, sealedKeys, now = new Date()) {
  const row = await channel(db, userId, id, now);
  if (!row.reply) throw new LinkError(409, "no_reply");
  const done = await db.update(linkChannels).set({ sealedKeys }).where(and(eq(linkChannels.id, id), isNull(linkChannels.sealedKeys))).returning({ id: linkChannels.id });
  if (!done.length) throw new LinkError(409, "already_sent");
  return { ok: true };
}

/** What's on the channel so far: { reply, sealedKeys } (either may be null). */
export async function readLink(db, userId, id, now = new Date()) {
  const row = await channel(db, userId, id, now);
  return { reply: row.reply, sealedKeys: row.sealedKeys, expiresAt: row.expiresAt.toISOString() };
}

/** Closes a channel (either end, once done). */
export async function closeLink(db, userId, id) {
  await db.delete(linkChannels).where(and(eq(linkChannels.id, String(id)), eq(linkChannels.userId, userId)));
  return { ok: true };
}

/** Expired channels (the daily job). */
export async function pruneLinks(db, now = new Date()) {
  const gone = await db.delete(linkChannels).where(lt(linkChannels.expiresAt, now)).returning({ id: linkChannels.id });
  return gone.length;
}
