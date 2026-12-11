// The play hub's bookkeeping: stickers games give either of them, and which games each of them has
// opened (for the "new" mark). Both live in the space's kv table: the space's sticker collection
// under "stickers" (the same list the daily drawer adds to), and each
// person's played games under "play:played:<user id>".
import { eq } from "drizzle-orm";
import { schema } from "../db/client.js";
import { localDay } from "./time.js";
import { stickers as CATALOGUE } from "../content/stickers.js";
import { addToStickerBook } from "./stickerBook.js";

export const STICKER_ID = /^st-[a-z0-9-]{1,40}$/;
export const GAME_ID = /^[a-z0-9][a-z0-9-]{0,47}$/;
export const REASON_MAX = 80;
const PLAYED_MAX = 200;

const byId = new Map(CATALOGUE.map((sticker) => [sticker.id, sticker]));

async function readKv(db, key, fallback) {
  const [row] = await db.select().from(schema.kv).where(eq(schema.kv.key, key));
  return row?.value ?? fallback;
}

async function writeKv(db, key, value) {
  await db
    .insert(schema.kv)
    .values({ key, value })
    .onConflictDoUpdate({ target: schema.kv.key, set: { value, updatedAt: new Date() } });
}

/** A sticker's card for the client: catalogue details when known, just the id otherwise. */
export const stickerCard = (id) => {
  const known = byId.get(id);
  return known ? { id, art: known.art, name: known.name, line: known.line } : { id, art: null, name: null, line: null };
};

/**
 * Gives a sticker for something `me` did in a game; it joins the space's collection. Both of them
 * earn: it's idempotent per person + game + reason, so replaying the same moment never adds it twice,
 * and the partner reaching the same moment earns their own.
 */
export async function rewardSticker(db, me, { sticker, game, reason }) {
  const card = stickerCard(sticker);
  const before = await readKv(db, "stickers", []);
  // One compare-and-swap on the sticker book, as the drawer's and the capsule's (lib/stickerBook.js).
  const entry = { id: sticker, day: localDay(new Date(), me.tz), game, reason, by: me.userId, at: new Date().toISOString() };
  const saved = await addToStickerBook(db, entry, (e) => e.game === game && e.reason === reason && e.by === me.userId);
  if (!saved) return { saved: false, already: true, sticker: card };
  return { saved: true, already: false, sticker: card, firstOfKind: !before.some((e) => e.id === sticker) };
}

/** What the play hub needs: the space's collection (with details) and the games this person has opened. */
export async function playState(db, me) {
  const [collection, played] = await Promise.all([readKv(db, "stickers", []), readKv(db, `play:played:${me.userId}`, [])]);
  const seen = new Set();
  const collected = [];
  for (const entry of collection) {
    if (!entry?.id || seen.has(entry.id)) continue;
    seen.add(entry.id);
    const count = collection.filter((other) => other.id === entry.id).length;
    collected.push({ ...stickerCard(entry.id), day: entry.day ?? null, game: entry.game ?? null, count });
  }
  const catalogue = CATALOGUE.map((sticker) => stickerCard(sticker.id));
  return { played: Array.isArray(played) ? played : [], collected, catalogue };
}

/** Marks a game opened by this person (the hub's "new" mark goes away). */
export async function markPlayed(db, me, game) {
  const played = await readKv(db, `play:played:${me.userId}`, []);
  if (played.includes(game)) return played;
  const next = [...played, game].slice(-PLAYED_MAX);
  await writeKv(db, `play:played:${me.userId}`, next);
  return next;
}
