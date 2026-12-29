// The chat on the core (phase 5a; docs/design/ENCRYPTION.md section 3, MIGRATION-MAP §1-2): every
// message, signal, reaction, read receipt and memory is a sealed item, and this module turns the
// core's items into the messages the chat screen has always drawn (src/world/chat), and back.
// Pure functions only (no core, no React), so the tests run them as they are.
//
// The kinds and their JSON (inside the seal; the server sees none of it):
//   chat        { type: "text"|"image"|"gif"|"sticker"|"voice"|"song", text?, replyTo?, spoiler?,
//                 spoilerCaption?, album?: [{ type: "image"|"video", part, width, height, duration?,
//                 alt?, mime? }], gif?: { slug, url, mime, still?, width?, height?, alt? } (phase 6c,
//                 KLIPY's direct mode: the item's slug and its address on KLIPY's media host, which
//                 the partner's phone loads; nothing else is ever loaded) | { part, mime, width?,
//                 height?, alt? } (private mode, GIF_PRIVATE_MODE: the GIF's own sealed file,
//                 fetched by the sender's phone, so the partner's phone never contacts KLIPY),
//                 sticker?: { builtin } | { part, width, height, alt?, mime? },
//                 voice?: { part, duration, peaks?, mime? }, song?: { url }, clientId?,
//                 emoji?: { name: item id } (request 409: the couple-made emoji its `:name:`s mean) }
//               Its own files ride in the item's media ({ files: [{ object, ref, role, part, … }] },
//               claimed by the item itself on the server). View-once is the item's flag (photos and
//               videos only). A song card holds the link only: the phone fetches the preview.
//   signal      { signal: one of the seven | a named signal's id, answers?, answering?, name?, emoji?,
//                 sound?, clientId? }: `answers` the key it answers, `answering` that signal's id
//   signal_kind { name, emoji, sound }: a signal the two of them named (the catalogue)
//   reaction    { parent, reaction }: a child (4a); deleted with its parent. A couple-made emoji
//               reacts as "✧" and its id in private-use characters (shared/emoji.js emojiReaction)
//   read        { through, at }: each person's one read receipt, edited forward
//   memory      { parent }: kept in our memories; a child, so it goes with its parent
import { isOldWish } from "./screenWish.js";
import { TAPS, tapByKey } from "../../shared/taps.js";
import { COMFORT } from "../../shared/feelings.js";
import { isGifSlug, isGifSource } from "./gifUrls.js";
import { builtinSticker } from "../../shared/stickers.js";
import { parseSongUrl } from "../../shared/songLinks.js";
import { cleanEmojiMap, reactionEmojiId } from "../../shared/emoji.js";

export const CHAT_KINDS = Object.freeze(["chat", "signal"]);
/** What the chat screen reads: messages and signals, their reactions and memories, and the read receipts. */
export const CHAT_SCREEN_KINDS = Object.freeze(["chat", "signal", "reaction", "memory", "read", "signal_kind"]);
export const SIGNAL_SOUNDS = Object.freeze(["thinking", "morning", "hug", "kiss", "miss", "night", "water"]);
export const PAGE = 50;
export const TEXT_MAX = 4000;
export const ALBUM_MAX = 10;
/** A drawing for the other one's lock screen (`drawing.on`) travels as a chat item, but it isn't one of their messages (the owner, 28 Dec): it lands on the card and in the sketchbook. */
export const isCardDrawing = (item) => item?.kind === "chat" && typeof item.body?.drawing?.on === "string";
/** What never shows in the chat, and counts for nothing there. */
export const outOfChat = (item) => isCardDrawing(item) || isOldWish(item);
const iso = (seconds) => new Date((Number(seconds) || 0) * 1000).toISOString();
const str = (value, max) => (typeof value === "string" ? value.slice(0, max) : "");
const num = (value) => (Number.isFinite(value) && value > 0 && value < 10_000 ? Math.round(value) : null);

/** A sealed file's page address (lib/media.js itemFileUrl), passed in so this stays pure. */
const defaultFileUrl = (itemId, role, part) => `ilov3u-media://item/${itemId}/${role}/${part}`;

/** Which seat's user id wrote it: this person's, or their partner's. */
const senderOf = (item, people) => (item.mine ? people.me : people.partner);

function albumOf(item, body, fileUrl) {
  const album = Array.isArray(body.album) ? body.album.slice(0, ALBUM_MAX) : [];
  return album.map((entry, i) => {
    const part = Number.isInteger(entry.part) ? entry.part : i;
    const out = {
      type: entry.type === "video" ? "video" : "image",
      url: fileUrl(item.id, "full", part),
      part,
      ...(entry.width ? { width: entry.width, height: entry.height } : {}),
      ...(entry.alt ? { alt: str(entry.alt, 200) } : {}),
      ...(entry.mime ? { mime: entry.mime } : {}),
    };
    if (out.type === "video") {
      out.duration = Number(entry.duration) || 0;
      out.poster = { url: fileUrl(item.id, "thumb", part) };
    } else {
      out.thumb = fileUrl(item.id, "thumb", part);
    }
    return out;
  });
}

/** The message's media, in the shape the chat has always drawn. */
function mediaOf(item, body, fileUrl) {
  switch (body.type) {
    case "image":
      return { items: albumOf(item, body, fileUrl) };
    case "gif": {
      const gif = body.gif && typeof body.gif === "object" ? body.gif : null;
      if (!gif) return null;
      // KLIPY's direct mode (phase 6c): loaded from KLIPY's media host, and from nowhere else. A GIF
      // that names any other address (GIPHY's, before phase 5d) shows an empty GIF box.
      if (!Number.isInteger(gif.part)) {
        if (!isGifSlug(gif.slug) || !isGifSource(gif.url)) return { missing: true, alt: str(gif.alt, 200) || "a GIF" };
        const video = gif.mime === "video/mp4";
        return {
          ...(video ? { mp4: gif.url } : { url: gif.url }),
          ...(isGifSource(gif.still) ? { still: gif.still } : {}),
          ...(num(gif.width) && num(gif.height) ? { width: num(gif.width), height: num(gif.height) } : {}),
          ...(gif.alt ? { alt: str(gif.alt, 200) } : {}),
          mime: video ? "video/mp4" : gif.mime === "image/webp" ? "image/webp" : "image/gif",
          slug: gif.slug,
        };
      }
      // Private mode: only the item's own sealed file is shown.
      const url = fileUrl(item.id, "full", gif.part);
      const video = String(gif.mime ?? "video/mp4").startsWith("video/");
      return {
        ...(video ? { mp4: url } : { url }),
        still: fileUrl(item.id, "thumb", gif.part),
        ...(gif.width ? { width: gif.width, height: gif.height } : {}),
        ...(gif.alt ? { alt: str(gif.alt, 200) } : {}),
        mime: video ? "video/mp4" : str(gif.mime, 40),
      };
    }
    case "sticker":
      // A built-in sticker is one of the app's own (shared/stickers.js), by its id or bundled path;
      // anything else names an address the phone would load, so it shows the empty box (QC6 F3).
      if (body.sticker?.builtin !== undefined) {
        const url = builtinSticker(body.sticker.builtin);
        return url ? { url, width: num(body.sticker.width) || 160, height: num(body.sticker.height) || 160 } : { missing: true, alt: "a sticker" };
      }
      return body.sticker ? { url: fileUrl(item.id, "full", body.sticker.part ?? 0), width: body.sticker.width, height: body.sticker.height, ...(body.sticker.alt ? { alt: body.sticker.alt } : {}) } : null;
    case "voice":
      return body.voice ? { url: fileUrl(item.id, "full", body.voice.part ?? 0), duration: Number(body.voice.duration) || 0, peaks: Array.isArray(body.voice.peaks) ? body.voice.peaks : [], mime: body.voice.mime ?? "audio/mp4" } : null;
    case "song": {
      // Only a music service's link (QC6 F3): the card fetches its cover from the service itself.
      const url = str(body.song?.url, 500);
      const parsed = url ? parseSongUrl(url) : { error: true };
      return parsed.error || parsed.provider === "audio" ? null : { url };
    }
    default:
      return null;
  }
}

const KIND_OF_TYPE = { text: "text", image: "image", gif: "gif", sticker: "sticker", voice: "voice", song: "song" };

/**
 * One core item (`chat` or `signal`) as a chat message: { id, clientId, sender, kind, body, media,
 * replyTo, reactions, spoiler, spoilerCaption, once, openedAt, createdAt, editedAt, place }.
 * `people`: { me, partner } user ids. Hidden ones are null (they never show).
 */
export function messageOf(item, people, { fileUrl = defaultFileUrl, catalogue = new Map() } = {}) {
  if (!item || item.state === "hidden") return null;
  const body = item.body && typeof item.body === "object" ? item.body : {};
  const base = {
    id: item.id,
    clientId: str(body.clientId, 80) || item.id,
    sender: senderOf(item, people),
    createdAt: iso(item.createdAt),
    editedAt: item.version > 1 ? iso(item.updatedAt) : null,
    place: item.place ?? 0,
    reactions: {},
    spoiler: false,
    spoilerCaption: false,
    once: Boolean(item.viewOnce),
    openedAt: null,
  };
  if (item.state === "deleted") return { ...base, kind: "deleted", body: "", media: null };
  if (item.state === "viewed") return { ...base, kind: "image", body: "", media: null, openedAt: iso(item.updatedAt) };
  if (item.state !== "open") return { ...base, kind: "text", body: "", media: null, locked: true };
  if (item.kind === "signal") {
    // A comfort (the Us v2 SPEC section 7) is the free heart carrying its key; it reads as the signal
    // it stands for ("Sam says I love you"), as its notification does.
    const comfort = body.signal === "thinking" && typeof body.comfort === "string" && Object.hasOwn(COMFORT, body.comfort) ? body.comfort : null;
    const shown = comfort ? COMFORT[comfort].signal : body.signal;
    const named = catalogue.get(shown);
    const known = tapByKey[shown];
    return {
      ...base,
      kind: "tap",
      body: known ? known.key : str(shown, 80),
      media: null,
      ...(comfort ? { comfort } : {}),
      ...(known ? {} : { signal: { name: str(body.name ?? named?.name, 40), emoji: str(body.emoji ?? named?.emoji, 16), sound: SIGNAL_SOUNDS.includes(body.sound) ? body.sound : "thinking", ...tintOf(body.colour ?? named?.colour) } }),
      // What it answers: the key of the signal it answers (sent back, or responding with another).
      ...(typeof body.answers === "string" && body.answers ? { answers: str(body.answers, 80) } : {}),
      ...(body.answering ? { answering: str(body.answering, 80) } : {}),
    };
  }
  const kind = KIND_OF_TYPE[body.type] ?? "text";
  return {
    ...base,
    kind,
    body: str(body.text, TEXT_MAX),
    media: mediaOf(item, body, fileUrl),
    replyTo: typeof body.replyTo === "string" ? { id: body.replyTo } : null,
    spoiler: body.spoiler === true,
    spoilerCaption: body.spoilerCaption === true,
    emoji: cleanEmojiMap(body.emoji),
    // A love note drawn by hand (request 491): its photo shows as a note, and opens to its replay.
    ...(kind === "image" && body.drawing && typeof body.drawing === "object" && Array.isArray(body.drawing.strokes) ? { drawing: true } : {}),
  };
}

/**
 * A message the composer made, as the item it's sent as: `{ kind, body, uploads, viewOnce }`.
 * `uploads`: the upload ids of its files (in part order), sealed and uploaded already.
 */
export function itemOfMessage(message, { uploads = [] } = {}) {
  if (message.kind === "tap") {
    const signal = message.body;
    const named = message.signal;
    return {
      kind: "signal",
      body: {
        signal,
        ...(named ? { name: named.name, emoji: named.emoji, sound: named.sound, ...tintOf(named.colour) } : {}),
        ...(message.answers ? { answers: message.answers } : {}),
        ...(message.answering ? { answering: message.answering } : {}),
        clientId: message.clientId,
      },
      uploads: [],
      viewOnce: false,
    };
  }
  const type = Object.keys(KIND_OF_TYPE).find((key) => KIND_OF_TYPE[key] === message.kind) ?? "text";
  const body = { type, clientId: message.clientId };
  if (message.body) body.text = String(message.body).slice(0, TEXT_MAX);
  if (message.replyTo?.id ?? message.replyTo) body.replyTo = message.replyTo?.id ?? message.replyTo;
  if (message.spoiler) body.spoiler = true;
  // The couple-made emoji its words mean (request 409), only where there are words for them.
  if (body.text && message.emoji && typeof message.emoji === "object") body.emoji = message.emoji;
  if (type === "image" && message.spoilerCaption && !message.once) body.spoilerCaption = true;
  const media = message.media ?? {};
  if (type === "image") {
    // A love note's strokes ride with its picture (world/draw/ink.js drawingBody).
    if (message.drawing && typeof message.drawing === "object") body.drawing = message.drawing;
    body.album = (media.items ?? []).map((entry, part) => ({
      type: entry.type === "video" ? "video" : "image",
      part,
      ...(entry.width ? { width: Math.round(entry.width), height: Math.round(entry.height) } : {}),
      ...(entry.type === "video" ? { duration: Math.round((entry.duration || 0) * 10) / 10 } : {}),
      ...(entry.alt ? { alt: String(entry.alt).slice(0, 200) } : {}),
      ...(entry.mime ? { mime: entry.mime } : {}),
    }));
  } else if (type === "gif") {
    const { width, height, alt, mime } = media;
    const sizes = { ...(width && height ? { width: Math.round(width), height: Math.round(height) } : {}), ...(alt ? { alt: String(alt).slice(0, 200) } : {}) };
    if (uploads.length) {
      // Private mode: the GIF's own file (part 0, sealed by the sender's phone), never an address.
      body.gif = { part: 0, mime: mime ?? "video/mp4", ...sizes };
    } else {
      // KLIPY's direct mode (phase 6c): the item's slug and its KLIPY address, which the partner's
      // phone loads. Nothing from anywhere else goes.
      if (!isGifSlug(media.slug) || !isGifSource(media.url)) throw new Error("That GIF can’t be sent.");
      body.gif = { slug: media.slug, url: media.url, mime: ["video/mp4", "image/webp"].includes(mime) ? mime : "image/gif", ...(isGifSource(media.still) ? { still: media.still } : {}), ...sizes };
    }
  } else if (type === "sticker") {
    if (media.builtin || (!uploads.length && media.url)) {
      // One of the app's own stickers only (QC6 F3): never an address from anywhere else.
      const builtin = builtinSticker(media.builtin ?? media.url);
      if (!builtin) throw new Error("That sticker can’t be sent.");
      body.sticker = { builtin, width: Math.round(media.width || 160), height: Math.round(media.height || 160) };
    } else {
      body.sticker = { part: 0, width: Math.round(media.width || 0), height: Math.round(media.height || 0), ...(media.alt ? { alt: media.alt } : {}), mime: media.mime ?? "image/png" };
    }
  } else if (type === "voice") {
    body.voice = { part: 0, duration: Math.round((media.duration || 0) * 10) / 10, ...(Array.isArray(media.peaks) ? { peaks: media.peaks.slice(0, 64) } : {}), mime: media.mime ?? "audio/mp4" };
  } else if (type === "song") {
    body.song = { url: String(media.url ?? message.body ?? "").slice(0, 500) };
    delete body.text;
  }
  return { kind: "chat", body, uploads, viewOnce: type === "image" && Boolean(message.once) };
}

/** Reactions by parent: Map(parentId → { userId: emoji }). */
export function reactionsByParent(items, people) {
  const out = new Map();
  for (const item of items) {
    if (item.kind !== "reaction" || item.state !== "open" || !item.body?.parent || !item.body?.reaction) continue;
    const byPerson = out.get(item.body.parent) ?? {};
    const raw = String(item.body.reaction);
    byPerson[senderOf(item, people)] = raw === "heart" ? "❤️" : reactionEmojiId(raw) ? raw : raw.slice(0, 16);
    out.set(item.body.parent, byPerson);
  }
  return out;
}

/** This person's own reaction item on a parent (to edit or take back). */
export const ownReaction = (items, parent) => items.find((item) => item.kind === "reaction" && item.mine && item.state === "open" && item.body?.parent === parent) ?? null;

/** Memories: Map(parentId → the memory item) for what's kept. */
export function memoriesByParent(items) {
  const out = new Map();
  for (const item of items) if (item.kind === "memory" && item.state === "open" && item.body?.parent) out.set(item.body.parent, item);
  return out;
}

/**
 * Read receipts as the chat has always had them: { userId: ISO time it was read through }. `page`: the core's items
 * the messages came from, so a receipt that reaches one that isn't drawn (an old wish) has its time too.
 */
export function readsOf(items, people, messages, page = []) {
  const reads = {};
  const at = new Map([...page.map((item) => [item.id, iso(item.createdAt)]), ...messages.map((m) => [m.id, m.createdAt])]);
  for (const item of items) {
    if (item.kind !== "read" || item.state !== "open" || !item.body?.through) continue;
    const when = at.get(item.body.through) ?? (item.body.at ? new Date(item.body.at).toISOString() : null);
    if (when) reads[senderOf(item, people)] = when;
  }
  return reads;
}

/**
 * The signals the two of them named (the Signals widget's catalogue comes from the same items):
 * [{ id, name, emoji, sound, colour?, mine }], oldest first.
 */
export function namedSignals(items) {
  return items
    .filter((item) => item.kind === "signal_kind" && item.state === "open" && item.body?.name)
    .map((item) => ({ id: item.id, name: str(item.body.name, 40), emoji: str(item.body.emoji, 16), sound: SIGNAL_SOUNDS.includes(item.body.sound) ? item.body.sound : "thinking", ...tintOf(item.body.colour), mine: Boolean(item.mine) }));
}

/** A signal's own colour, `{ colour: "#rrggbb" }`; nothing when it has none (its sound's colour then, as before round 7). */
const tintOf = (colour) => (/^#[0-9a-f]{6}$/i.test(colour ?? "") ? { colour: colour.toLowerCase() } : {});

/** A named signal's body, checked here as the core checks it (items.rs check_signal_kind). */
export function signalKindBody({ name, emoji, sound, colour }) {
  const clean = String(name ?? "").trim().slice(0, 40);
  if (!clean) throw Object.assign(new Error("Give it a name ♡"), { code: "bad_input" });
  return { name: clean, emoji: String(emoji ?? "").trim().slice(0, 16) || "♡", sound: SIGNAL_SOUNDS.includes(sound) ? sound : "thinking", ...tintOf(colour) };
}

/** The seven defaults, then the named ones: what the chat's signal picker offers. */
export const signalChoices = (named = []) => [...TAPS.filter((tap) => !tap.retired).map((tap) => ({ key: tap.key, emoji: tap.emoji, label: tap.label })), ...named.map((s) => ({ key: s.id, emoji: s.emoji, label: s.name, named: s }))];

/**
 * A page of the chat: its messages (oldest first), each with its reactions, from the screen's items.
 * `items` holds every kind the screen reads (CHAT_SCREEN_KINDS); `page` the chat and signal items of
 * this page in the order the core gave them (oldest first).
 */
export function chatPage(page, items, people, options = {}) {
  const catalogue = new Map(namedSignals(items).map((s) => [s.id, s]));
  const reactions = reactionsByParent(items, people);
  // (The wish for a wallpaper was a message until 1.0 (24): request 568.)
  const out = new Set(page.filter(outOfChat).map((item) => item.id));
  const messages = page.filter((item) => !out.has(item.id)).map((item) => messageOf(item, people, { ...options, catalogue })).filter(Boolean);
  for (const message of messages) {
    message.reactions = reactions.get(message.id) ?? {};
    if (out.has(message.replyTo?.id)) message.replyTo = null; // (there's nothing in the chat to go back to)
  }
  return messages;
}

/**
 * The partner's newest item on a page of the core's items, drawn or not: the core counts what isn't drawn (an old
 * wish) as unread too, so the read receipt goes through to it.
 */
export const theirNewestOf = (page) => page.findLast((item) => !item.mine)?.id ?? null;

/**
 * How many of the partner's messages wait to be read, as the core counts them (items.rs unread) but without what never shows
 * in the chat. `newest`: chat and signal items, any order; `marks`: the read receipts.
 */
export function waitingIn(newest, marks) {
  const mark = marks.find((item) => item.kind === "read" && item.mine && item.state === "open");
  const through = mark ? (newest.find((item) => item.id === mark.body?.through)?.place ?? null) : null;
  let count = 0;
  for (const item of newest.slice().sort((a, b) => (b.place ?? 0) - (a.place ?? 0))) {
    if (through !== null && (item.place ?? 0) <= through) break;
    if (outOfChat(item)) continue;
    if (item.mine) break;
    if (item.state === "open") count += 1;
  }
  return Math.min(99, count);
}

/** The partner's messages after this person's read receipt: the chat's unread count (99 at most). */
export function unreadIn(messages, me, readAt) {
  let count = 0;
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.sender === me) break;
    if (readAt && m.createdAt <= readAt) break;
    if (m.kind !== "deleted" && !m.pending) count += 1;
    if (count >= 99) break;
  }
  return count;
}

/**
 * Replies quote what they answer: the item keeps only its id (`replyTo`), and the quote is filled
 * in here from what's loaded (its sender, kind, words and pictures). Deleted: shown as gone. Not
 * loaded yet (further back): "an earlier message", and tapping it scrolls back to find it.
 */
const quotes = new WeakMap();
export function withQuotes(messages) {
  const byId = new Map(messages.map((m) => [m.id, m]));
  return messages.map((m) => {
    const id = m.replyTo?.id;
    if (!id) return m;
    const quoted = byId.get(id) ?? null;
    // The same reply to the same words: the same object, so its row isn't drawn again.
    const made = quotes.get(m);
    if (made && made.quoted === quoted) return made.reply;
    const reply = quote(m, id, quoted);
    quotes.set(m, { quoted, reply });
    return reply;
  });
}

function quote(m, id, quoted) {
  if (!quoted) return { ...m, replyTo: { id, kind: "text", body: "an earlier message", sender: null, far: true } };
  const { id: qid, sender, kind, body, media, spoiler, spoilerCaption, once, createdAt, signal, emoji } = quoted;
  return { ...m, replyTo: { id: qid, sender, kind, body, media, spoiler, spoilerCaption, once, createdAt, ...(signal ? { signal } : {}), ...(emoji ? { emoji } : {}) } };
}

/** The photos and videos of a message (an album). */
export function mediaItems(message) {
  const media = message?.media;
  if (!media || (message.kind !== "image" && message.kind !== "video")) return [];
  if (Array.isArray(media.items)) return media.items;
  return [{ type: "image", ...media }];
}
