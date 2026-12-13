// The games' sealed parts (phase 7a; ENCRYPTION.md decision 11 and §7): what someone types or
// draws in a game (a word, a clue, a name, a drawing, the strip past a fold, a list of guesses)
// goes to the space as a quiet `play` item, sealed by the core like any other item; the server sees
// its id and size, and a move names it by id. When the server must compare words it can't read (the
// secret word's colours, meet in the middle's "same word?"), the phones send tags instead:
// HMAC-SHA-256 of each word under a key that is itself a sealed `play` item (part "key"), so only
// the two of them can make or check one.
//
//   const id = await sealPart("doodle-post", "drawing", { strokes });
//   const body = await openPart(id);          // { game, part, strokes } (null if it isn't here yet)
//   const key = newKey();                     // seal it: sealPart(game, "key", { key })
//   const [tag] = await tagsOf(key, ["p0:l"]);
import { defaultCore } from "./core.js";

/** The parts a game may seal (core/crates/ilov3u-core/src/items.rs PLAY_PARTS). */
export const PLAY_PARTS = Object.freeze(["drawing", "strip", "word", "clue", "name", "key", "guesses", "bouquet", "outfit", "colour", "photo", "fortune", "quiz", "answers"]);
/** A part's typed text, at most (the core refuses more). */
export const PLAY_TEXT_MAX = 200;

const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (text) => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** Seals a game's part to the space; resolves with the item's id (what a move names). */
export async function sealPart(game, part, fields = {}, { core = defaultCore() } = {}) {
  if (!PLAY_PARTS.includes(part)) throw new Error(`a game can't seal a "${part}"`);
  return core.send("play", { game, part, ...fields });
}

/**
 * Opens a sealed part by id: its body ({ game, part, ... }), or null when it isn't a game's part or
 * hasn't arrived yet (one sync is asked for first, so a part the partner just sent is there).
 */
export async function openPart(id, { core = defaultCore(), part } = {}) {
  if (!id) return null;
  let item = await core.open(id).catch(() => null);
  if (!item || item.state === "waiting") {
    await core.sync({ fresh: true }).catch(() => {});
    item = await core.open(id).catch(() => null);
  }
  if (!item || item.kind !== "play" || item.state !== "open") return null;
  if (part && item.body?.part !== part) return null;
  return item.body ?? null;
}

/** A fresh key for a match or a word: 32 random bytes, base64url. */
export const newKey = () => b64url(crypto.getRandomValues(new Uint8Array(32)));

/** HMAC-SHA-256 tags of `texts` under `key` (base64url, unpadded): what the server compares. */
export async function tagsOf(key, texts) {
  const material = await crypto.subtle.importKey("raw", fromB64url(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const encoder = new TextEncoder();
  return Promise.all(texts.map(async (text) => b64url(new Uint8Array(await crypto.subtle.sign("HMAC", material, encoder.encode(text))))));
}

/** A key part: sealed once, opened (and remembered for the session) by id. */
const keys = new Map();
export async function sealKey(game, { core } = {}) {
  const key = newKey();
  const id = await sealPart(game, "key", { key }, { core });
  keys.set(id, key);
  return { id, key };
}
export async function openKey(id, { core } = {}) {
  if (keys.has(id)) return keys.get(id);
  const body = await openPart(id, { core, part: "key" });
  const key = typeof body?.key === "string" ? body.key : null;
  if (key) keys.set(id, key);
  return key;
}
