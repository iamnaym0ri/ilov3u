// Couple-made emoji (request 409): each couple makes their own, and only the two of them see or use
// them. The rules here are plain functions, the same on the phone and in the tests.
//
// Where they live: each emoji is a sealed item in the space, a `media` item (the core's sealed
// upload, quiet: no push) whose body is `{ for: "emoji", name }` and whose file is the picture, a
// square PNG of 192 px (128 px before round 3; every phone draws whatever size it finds). Its author renames it by editing that body and deletes it as any item. The
// partner can do both too: they leave a `comment` on it (`{ parent, text: "✧", emoji: "rename",
// name }` or `{ …, emoji: "gone" }`), the newest change wins, and the author's phone then deletes a
// gone one for real (its file goes from the server).
//
// How a message uses one: its words keep `:name:` as typed, and its sealed body adds
// `emoji: { name: item id }` for the ones it means. So a notification, a preview or an old phone
// reads `:name:`, and a deleted one, or one whose picture hasn't arrived, shows as `:name:` too.
// A reaction is one emoji to the core (`"heart"` or one emoji, nothing with letters): a couple-made
// one goes as "✧" and the item's 128-bit id written in nine characters of Unicode's private use
// plane, which only this app reads.

export const EMOJI_FOR = "emoji";
export const EMOJI_NAME = /^[a-z0-9_]{2,20}$/;
/** `:name:` in a message's words. */
export const EMOJI_TOKEN = /:([a-z0-9_]{2,20}):/g;
/** Sharp at 3x where it's biggest in a chat, alone in a message. */
export const EMOJI_SIZE = 192;
export const EMOJI_BYTES_MAX = 60 * 1024;
/** request 409's limits: 6 free, 50 with plus; with the limits off, 50 for everyone. */
export const EMOJI_FREE = 6;
export const EMOJI_PLUS = 50;
/** A message of only this many (or fewer) of them shows them big. */
export const EMOJI_BIG_MAX = 3;
const MAP_MAX = 40;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** What someone typed as a name, as one could be: lowercase, spaces as _, nothing else. */
export function emojiName(input) {
  return String(input ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, "_")
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 20);
}

/** Why a name can't be used (`taken`: the space's other names), in words; null when it can. */
export function nameProblem(name, taken = []) {
  const value = String(name ?? "");
  if (value.length < 2) return "a name needs 2 letters at least";
  if (value.length > 20) return "20 letters at most";
  if (!EMOJI_NAME.test(value)) return "letters, numbers and _ only";
  if (taken.includes(value)) return "you two already have one called that";
  return null;
}

/** How many the space may have. */
export function emojiLimit({ on = false, paid = false } = {}) {
  return on && !paid ? EMOJI_FREE : EMOJI_PLUS;
}

/** Whether one more fits (`count`: the space's emoji now). */
export function emojiAllowed(count, { on = false, paid = false } = {}) {
  return count < emojiLimit({ on, paid });
}

const changeOf = (body) => (body?.emoji === "gone" ? { gone: true } : body?.emoji === "rename" && EMOJI_NAME.test(body?.name ?? "") ? { name: body.name } : null);

/**
 * The space's emoji from its items (`media` and `comment` items, in any order): [{ id, name,
 * mine, createdAt }], oldest first, without the gone ones. The newest change wins, the author's
 * own edit or a comment from either of them.
 */
export function foldEmoji(items) {
  const list = (items ?? []).filter((item) => item && item.state === "open");
  const changes = new Map();
  for (const item of list) {
    if (item.kind !== "comment") continue;
    const change = changeOf(item.body);
    if (!change || typeof item.body?.parent !== "string") continue;
    (changes.get(item.body.parent) ?? changes.set(item.body.parent, []).get(item.body.parent)).push({ ...change, at: Number(item.createdAt) || 0, id: item.id });
  }
  const out = [];
  for (const item of list) {
    if (item.kind !== "media" || item.body?.for !== EMOJI_FOR || !EMOJI_NAME.test(item.body?.name ?? "")) continue;
    let name = item.body.name;
    let at = Number(item.updatedAt ?? item.createdAt) || 0;
    let gone = false;
    for (const change of (changes.get(item.id) ?? []).sort((a, b) => a.at - b.at)) {
      if (change.at < at) continue;
      at = change.at;
      if (change.gone) gone = true;
      else name = change.name;
    }
    if (!gone) out.push({ id: item.id, name, mine: Boolean(item.mine), createdAt: Number(item.createdAt) || 0 });
  }
  // Two with one name (a rename on each phone at once): the older keeps it, the newer reads with its id's start.
  out.sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1));
  const seen = new Set();
  for (const emoji of out) {
    if (seen.has(emoji.name)) emoji.name = `${emoji.name.slice(0, 15)}_${emoji.id.slice(0, 4)}`;
    seen.add(emoji.name);
  }
  return out;
}

/** The space's gone emoji of this person's own, to delete for real (`items` as foldEmoji's). */
export function goneOwnEmoji(items) {
  const open = new Set(foldEmoji(items).map((e) => e.id));
  return (items ?? []).filter((item) => item?.state === "open" && item.kind === "media" && item.mine && item.body?.for === EMOJI_FOR && !open.has(item.id)).map((item) => item.id);
}

/** A message's `emoji` map for its words: the names it uses that are the space's ({ name: id }). */
export function emojiMapFor(text, ours) {
  const byName = new Map((ours ?? []).map((emoji) => [emoji.name, emoji.id]));
  const map = {};
  for (const [, name] of String(text ?? "").matchAll(EMOJI_TOKEN)) {
    if (byName.has(name) && Object.keys(map).length < MAP_MAX) map[name] = byName.get(name);
  }
  return Object.keys(map).length ? map : null;
}

/** A message's `emoji` map as it arrived, kept only if it has the right shape. */
export function cleanEmojiMap(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const map = {};
  for (const [name, id] of Object.entries(value).slice(0, MAP_MAX)) if (EMOJI_NAME.test(name) && typeof id === "string" && UUID.test(id)) map[name] = id;
  return Object.keys(map).length ? map : null;
}

/**
 * A message's words in pieces: strings, and { id, name } where an emoji of the space stands
 * (`map`: the message's own; `known`: the ids this phone has, with their pictures). A token the
 * message doesn't mean, a gone emoji or one not here yet stays as its words, `:name:`.
 */
export function emojiParts(text, map, known) {
  const value = String(text ?? "");
  if (!map || !value.includes(":")) return [value];
  const parts = [];
  let last = 0;
  for (const match of value.matchAll(EMOJI_TOKEN)) {
    const id = map[match[1]];
    if (!id || !known?.has(id)) continue;
    if (match.index > last) parts.push(value.slice(last, match.index));
    parts.push({ id, name: match[1] });
    last = match.index + match[0].length;
  }
  if (last < value.length) parts.push(value.slice(last));
  return parts.length ? parts : [value];
}

/** Whether the pieces are only 1 to 3 emoji of the space (spaces between them are fine): they show big. */
export function bigEmoji(parts) {
  const emoji = parts.filter((part) => typeof part === "object");
  return emoji.length > 0 && emoji.length <= EMOJI_BIG_MAX && parts.every((part) => typeof part === "object" || !part.trim());
}

// ---------- reactions ----------

export const REACTION_MARK = "✧";
const PLANE = 0xf0000;
const BITS = 15;

/** A couple-made emoji as a reaction the core accepts: the mark and the id in nine characters. */
export function emojiReaction(id) {
  if (!UUID.test(id ?? "")) throw new Error("not an emoji's id");
  let bits = BigInt(`0x${id.replace(/-/g, "")}`);
  const out = [];
  for (let i = 0; i < 9; i++) {
    out.unshift(String.fromCodePoint(PLANE + Number(bits & 0x7fffn)));
    bits >>= BigInt(BITS);
  }
  return REACTION_MARK + out.join("");
}

/** The emoji's id in a reaction made by emojiReaction, or null for any other reaction. */
export function reactionEmojiId(reaction) {
  const points = [...String(reaction ?? "")];
  if (points.length !== 10 || points[0] !== REACTION_MARK) return null;
  let bits = 0n;
  for (const point of points.slice(1)) {
    const value = point.codePointAt(0) - PLANE;
    if (value < 0 || value > 0x7fff) return null;
    bits = (bits << BigInt(BITS)) | BigInt(value);
  }
  const hex = (bits & ((1n << 128n) - 1n)).toString(16).padStart(32, "0");
  const id = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  return UUID.test(id) ? id : null;
}

// ---------- typing `:na` ----------

/** The `:na` being typed at the end of the words (2 letters or more after the colon), or null. */
export function typedQuery(text) {
  const match = /(?:^|[\s(])(:([a-z0-9_]{1,20}))$/.exec(String(text ?? ""));
  return match && match[2].length >= 2 ? { query: match[2], start: match.index + match[0].length - match[1].length } : null;
}

/** The space's emoji matching a query: names that start with it first, then the ones holding it. */
export function suggestEmoji(query, ours, max = 6) {
  const q = String(query ?? "");
  if (!q) return [];
  const list = ours ?? [];
  const starts = list.filter((e) => e.name.startsWith(q));
  const holds = list.filter((e) => !e.name.startsWith(q) && e.name.includes(q));
  return [...starts, ...holds].slice(0, max);
}

/** The words with the typed `:na` swapped for the chosen `:name: `. */
export function completeEmoji(text, at, name) {
  return `${String(text ?? "").slice(0, at)}:${name}: `;
}
