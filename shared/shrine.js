// The shrine (phase 5b; MIGRATION-MAP section 7, ENCRYPTION.md section 3 "The shrine"): the
// couple's home page, made of sealed space items that either of them sets and the other sees.
// Plain data and functions only: the page (src/lib/shrine.js) folds the core's items with
// `foldShrine`, the limits module counts them (shared/limits.js `countShrine`), and the tests read
// both. The server never sees any of it.
//
// The kinds (each body is sealed; `setAt` is the writer's clock in ms, for "the newest wins"):
//   shrine_hero    { photo: "media:<id>", frame, focus?, setAt }   the hero photo in its frame.
//                  The newest of either person's is the one shown, so a partner swaps it by
//                  setting theirs ({ cleared: true } takes the photo down).
//   shrine_look    { background, font, colour, animation, setAt }  the newest wins.
//   shrine_bio     { lines: [..], setAt }                           the newest wins.
//   pin            { type: photo | note | song | memory | drawing, text?, photo?, url?, ref?,
//                    colour?, style?, sticker?, tilt?, board?, prompt?, width?, height?, setAt }
//                  each pin its own item (its author edits or removes it). `board: false` keeps a
//                  saved doodle in the gallery without pinning it (the old `artworks`).
//   song           { url, title?, artist?, cover?, preview?, setAt }   a song on the shrine: the
//                  newest plays; more than one is the playlist.
//   shrine_notice  { part, action, ref?, type?, setAt }   "decorated for you": the one shrine kind
//                  that asks for a push (the core words it from `type`, NOTIFICATIONS.md section 1);
//                  a decorating session of 2 or more changes is one `{ part: "shrine", count }`
//                  (src/lib/shrine.js). Reactions are 4a's children of it.
//   comment        { parent, text }   a note left on a pin (the old `artwork_notes`): a child, gone
//                  with its parent.
// The names come from each person's `profile` item (phase 4c).

import { plainLetters } from "./plainLetters.js";

/** The heart reaction (shared/reactions.js HEART): a thank-you on a candle, an accepted offering. */
export const HEART_REACTION = "heart";

export const HERO = "shrine_hero";
export const SHRINE_LOOK = "shrine_look";
export const BIO = "shrine_bio";
export const PIN = "pin";
export const SONG = "song";
export const NOTICE = "shrine_notice";
export const COMMENT = "comment";
export const REACTION = "reaction";
export const MEMORY = "memory";
/** The chat's look: one per person, edited forward (src/lib/chatLook.js). */
export const LOOK = "look";

/** Everything the shrine reads from the store in one query. */
export const SHRINE_KINDS = Object.freeze([HERO, SHRINE_LOOK, BIO, PIN, SONG, NOTICE, COMMENT, REACTION]);

export const PIN_TYPES = Object.freeze(["photo", "note", "song", "memory", "drawing"]);
export const PIN_COLOURS = Object.freeze(["cream", "lilac", "pink", "mint", "butter", "sky"]);
export const PIN_STYLES = Object.freeze(["pin", "tape"]);
export const PIN_STICKERS = Object.freeze(["kitten", "sprig", "bow", "star", "cake", "brush"]);
export const PIN_TEXT_MAX = 400;
export const BIO_LINES_MAX = 6;
export const BIO_LINE_MAX = 120;
export const COMMENT_MAX = 300;

/**
 * lists/72: the pinboard is about the person in the frame. Each of these is a `pin` (type "note",
 * sealed like every pin) with `about` and its `items` (a list of short lines); a polaroid is a photo
 * pin. The core words each one's notice by the same key (NOTIFICATIONS.md 1.2), polaroids too.
 *   reasons     "reasons i love you": one at a time on a paper strip, tap for the next
 *   favourites  flower, snack, colour, place, comfort film, song… a butter note
 *   amazing     "what they're amazing at": sticker badges the designer writes
 *   says        "things they say": a quote card in their words
 *   cheer       "how to cheer them up": a paper list the designer can tick
 *   wishlist    "their little wishlist": the designer's list; the person in the frame adds wishes
 *               of their own (a `wish` pin of theirs), which the designer ticks with a ✓ reaction
 */
export const PIN_ABOUT = Object.freeze(["reasons", "favourites", "amazing", "says", "cheer", "wishlist"]);
export const ABOUT_LABELS = Object.freeze({ reasons: "reasons i love you", favourites: "favourites", amazing: "amazing at", says: "things they say", cheer: "how to cheer them up", wishlist: "little wishlist", photo: "polaroid" });
/** A wish the person in the frame adds to their own board's wishlist. */
export const WISH = "wish";
export const ABOUT_ITEMS_MAX = 24;
export const ABOUT_ITEM_MAX = 120;
/** A wish, ticked by the designer: a reaction of theirs on it. */
export const TICK = "✓";

/**
 * lists/72 additions: the candle and offering ledge under the caption. Each is a `pin` of the
 * designer's with `ledge` ("candle" or "offering"), never on the board and never a push of its own:
 * its notice goes at once (NOTIFICATIONS.md section 1, gestures). A candle is lit for 24 hours from
 * when it was lit; the person in the frame says thank you (a candle) or accepts (an offering) with a
 * heart, a reaction of theirs on it.
 */
export const CANDLE_HOURS = 24;
export const CANDLES = Object.freeze([
  { key: "cream", label: "a cream candle", free: true },
  { key: "lavender", label: "lavender", scent: "lavender" },
  { key: "rose", label: "rose", scent: "rose" },
]);
export const OFFERINGS = Object.freeze([
  { key: "flower", label: "a flower", free: true },
  { key: "note", label: "a folded note", free: true },
  { key: "tea", label: "a cup of tea" },
  { key: "cake", label: "a slice of cake" },
  { key: "star", label: "a little star" },
  { key: "mochi", label: "a sweet" },
  { key: "snowflake", label: "a snowflake", season: "winter" },
  { key: "pumpkin", label: "a tiny pumpkin", season: "autumn" },
]);

/**
 * The portrait's frames (lists/71 section 3): the plain one is the default (a paper mat, a stitched
 * line, a tiny satin bow), and crochet and ribbon are free too, all three still; plus has the
 * elaborate animated ones (transform and opacity only, still with Reduce Motion). Every frame rests
 * at the same -2° tilt (lists/75). `animated` marks the ones that move.
 */
export const FRAMES = Object.freeze([
  { key: "plain", label: "plain", free: true },
  { key: "crochet", label: "crochet", free: true },
  { key: "ribbon", label: "ribbon", free: true },
  { key: "fairy-lights", label: "fairy lights", animated: true },
  { key: "petals", label: "drifting petals", animated: true },
  { key: "candle-lace", label: "candle-glow lace", animated: true },
  { key: "hearts", label: "floating hearts", animated: true },
  { key: "gold-foil", label: "gold foil", animated: true },
  { key: "vine", label: "blooming vine", animated: true },
  { key: "starry", label: "starry night", animated: true },
  { key: "flutter", label: "fluttering ribbon", animated: true },
]);
/** 5b's frames, each read as the nearest new one (an older phone's hero keeps a frame). */
export const OLD_FRAMES = Object.freeze({ paper: "plain", polaroid: "plain", lace: "crochet", scallop: "plain", heart: "hearts", film: "plain", gilded: "gold-foil" });
/** The portrait's resting tilt, every frame (lists/75: -1.5° barely read, -2.5° looked careless). */
export const FRAME_TILT = -2;
const frameKey = (key) => (FRAMES.some((f) => f.key === key) ? key : OLD_FRAMES[key] ?? "plain");

/** Backdrops behind the shrine (lists/72: free 2, plus more). */
export const BACKGROUNDS = Object.freeze([
  { key: "lilac", label: "blush", free: true },
  { key: "cream", label: "cream paper", free: true },
  { key: "dots", label: "sky dots" },
  { key: "gingham", label: "gingham" },
  { key: "stars", label: "starry night" },
  { key: "petals", label: "petals" },
  { key: "clouds", label: "clouds" },
  { key: "sunset", label: "sunset" },
]);

/**
 * The name's fonts (lists/71 section 2): a readable script by default and two more free; plus has the
 * long list (fonts.js FONT_LIBRARY, lazy-loaded). Each key here ships with the app.
 */
export const FONTS = Object.freeze([
  // Request 417: Allura is the default and takes the free script's place (Parisienne is nobody's
  // default in ilov3u). A shrine that has "script" saved keeps Parisienne, and it stays in the list.
  { key: "flourish", label: "flourish", free: true },
  { key: "script", label: "script" },
  { key: "handwritten", label: "handwritten", free: true },
  { key: "rounded", label: "rounded", free: true },
  { key: "pixel", label: "pixel" },
  { key: "blackletter", label: "blackletter" },
]);
/** 5b's name fonts, read as the new ones ("default" was the plain sans: now the default script, Allura). */
const OLD_FONTS = Object.freeze({ default: "flourish" });

/** Accent colours; the first is free. */
export const COLOURS = Object.freeze([
  { key: "plum", label: "plum", free: true },
  { key: "rose", label: "rose" },
  { key: "sage", label: "sage" },
  { key: "ocean", label: "ocean" },
  { key: "honey", label: "honey" },
]);

/** The shrine's animations: none is free; the rest are paid (counted, not gated). */
export const ANIMATIONS = Object.freeze([
  { key: "none", label: "still", free: true },
  { key: "hearts", label: "floating hearts" },
  { key: "sparkles", label: "sparkles" },
  { key: "petals", label: "falling petals" },
  { key: "bubbles", label: "bubbles" },
]);

export const SHRINE_DEFAULTS = Object.freeze({ frame: "plain", background: "lilac", font: "flourish", colour: "plum", animation: "none" });

const known = (list, key, fallback) => (list.some((item) => item.key === key) ? key : fallback);
const bodyOf = (item) => (item?.body && typeof item.body === "object" ? item.body : {});
const alive = (item) => item && item.state === "open";
/** Newest first: the writer's clock (`setAt`), then when this phone learned it. */
const newer = (a, b) => (Number(bodyOf(b).setAt) || 0) - (Number(bodyOf(a).setAt) || 0) || (b.updatedAt ?? 0) - (a.updatedAt ?? 0) || (b.place ?? 0) - (a.place ?? 0);
const newest = (items, kind) => items.filter((item) => item.kind === kind).sort(newer)[0] ?? null;

/** A pin's body made safe to draw: its type, words and look kept to the lists above. */
export function cleanPin(body = {}) {
  const type = PIN_TYPES.includes(body.type) ? body.type : "note";
  return {
    type,
    text: typeof body.text === "string" ? body.text.slice(0, PIN_TEXT_MAX) : "",
    photo: typeof body.photo === "string" ? body.photo : null,
    url: typeof body.url === "string" ? body.url : null,
    ref: typeof body.ref === "string" ? body.ref : null,
    colour: PIN_COLOURS.includes(body.colour) ? body.colour : "cream",
    style: PIN_STYLES.includes(body.style) ? body.style : "pin",
    sticker: PIN_STICKERS.includes(body.sticker) ? body.sticker : null,
    tilt: Number.isFinite(body.tilt) ? Math.max(-6, Math.min(6, body.tilt)) : 0,
    board: body.board !== false,
    prompt: typeof body.prompt === "string" ? body.prompt.slice(0, 300) : null,
    width: Number.isFinite(body.width) ? body.width : null,
    height: Number.isFinite(body.height) ? body.height : null,
    about: PIN_ABOUT.includes(body.about) || body.about === WISH ? body.about : null,
    items: Array.isArray(body.items)
      ? body.items.filter((line) => typeof line === "string" && line.trim()).slice(0, ABOUT_ITEMS_MAX).map((line) => line.trim().slice(0, ABOUT_ITEM_MAX))
      : [],
    done: Array.isArray(body.done) ? [...new Set(body.done.filter((i) => Number.isInteger(i) && i >= 0 && i < ABOUT_ITEMS_MAX))].sort((a, b) => a - b) : [],
    ledge: body.ledge === "candle" || body.ledge === "offering" ? body.ledge : null,
    offering: OFFERINGS.some((o) => o.key === body.offering) ? body.offering : body.ledge === "offering" ? "flower" : null,
    candle: CANDLES.some((c) => c.key === body.candle) ? body.candle : body.ledge === "candle" ? "cream" : null,
  };
}

/** When an item was made, in ms: the writer's clock (`setAt`), else when the space took it. */
const madeAt = (item) => Number(bodyOf(item).setAt) || (item.createdAt ?? 0) * 1000;
const startOfDay = (ms) => {
  const day = new Date(ms);
  day.setHours(0, 0, 0, 0);
  return day.getTime();
};

/**
 * The shrine from the space's items (the core's, `{ id, kind, body, mine, state, createdAt,
 * updatedAt, place }`): what shows and who set it.
 *
 *   hero      { id, photo, frame, focus, mine } or null (the newest; cleared shows none)
 *   look      { background, font, colour, animation, by }
 *   bio       { lines, mine } or null
 *   pins      [{ id, mine, ...cleanPin, reactions, comments }]  on the board, oldest first
 *   gallery   [the same, every drawing pin, newest first]       the doodle gallery
 *   songs     [{ id, url, title, artist, cover, preview, mine }] newest first (the first plays)
 *   notices   [{ id, part, action, ref, mine, at, reactions }]  newest first
 *   reactionsOf(id), commentsOf(id)
 */
export function foldShrine(items = [], { whose = null, now = Date.now() } = {}) {
  const everyone = items.filter(alive);
  // lists/72: each person has a shrine made for them by their partner. "theirs" is the partner's
  // (the one this phone designs: this person's own items); "mine" is this person's (a gift: the
  // partner's items). Without `whose`, both together (5b, and the doodle gallery).
  const designer = (item) => (whose === "theirs" ? item.mine : whose === "mine" ? !item.mine : true);
  const subject = (item) => (whose === "theirs" ? !item.mine : whose === "mine" ? item.mine : true);
  const open = everyone.filter((item) => item.kind === REACTION || item.kind === COMMENT || designer(item) || (item.kind === PIN && bodyOf(item).about === WISH && subject(item)));
  const children = new Map();
  for (const item of open) {
    if (item.kind !== REACTION && item.kind !== COMMENT) continue;
    const parent = bodyOf(item).parent;
    if (typeof parent !== "string") continue;
    if (!children.has(parent)) children.set(parent, []);
    children.get(parent).push(item);
  }
  const reactionsOf = (id) =>
    (children.get(id) ?? []).filter((c) => c.kind === REACTION && bodyOf(c).reaction).map((c) => ({ id: c.id, reaction: bodyOf(c).reaction, mine: c.mine }));
  const commentsOf = (id) =>
    (children.get(id) ?? [])
      .filter((c) => c.kind === COMMENT && typeof bodyOf(c).text === "string")
      .sort((a, b) => (a.place ?? 0) - (b.place ?? 0))
      .map((c) => ({ id: c.id, text: bodyOf(c).text.slice(0, COMMENT_MAX), mine: c.mine, at: c.createdAt }));

  const heroItem = newest(open, HERO);
  const heroBody = bodyOf(heroItem);
  const hero =
    heroItem && !heroBody.cleared && typeof heroBody.photo === "string"
      ? { id: heroItem.id, photo: heroBody.photo, frame: frameKey(heroBody.frame), focus: ["top", "center", "bottom"].includes(heroBody.focus) ? heroBody.focus : "center", mine: heroItem.mine }
      : null;

  const lookItem = newest(open, SHRINE_LOOK);
  const lookBody = bodyOf(lookItem);
  const look = {
    background: known(BACKGROUNDS, lookBody.background, SHRINE_DEFAULTS.background),
    font: known(FONTS, OLD_FONTS[lookBody.font] ?? lookBody.font, SHRINE_DEFAULTS.font),
    // The name as the designer wrote it (a nickname), plain letters only; else the person's own.
    name: typeof lookBody.name === "string" && plainLetters(lookBody.name).trim() ? plainLetters(lookBody.name).trim().slice(0, 40) : null,
    colour: known(COLOURS, lookBody.colour, SHRINE_DEFAULTS.colour),
    animation: known(ANIMATIONS, lookBody.animation, SHRINE_DEFAULTS.animation),
    by: lookItem ? (lookItem.mine ? "me" : "partner") : null,
  };

  const bioItem = newest(open, BIO);
  const lines = Array.isArray(bodyOf(bioItem).lines) ? bodyOf(bioItem).lines.filter((l) => typeof l === "string" && l.trim()).slice(0, BIO_LINES_MAX).map((l) => l.slice(0, BIO_LINE_MAX)) : [];
  const bioBody = bodyOf(bioItem);
  const place = typeof bioBody.place === "string" && bioBody.place.trim() ? plainLetters(bioBody.place).trim().slice(0, 60) : null;
  const date = typeof bioBody.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(bioBody.date) ? bioBody.date : null;
  const bio = bioItem ? { id: bioItem.id, lines, place, date, mine: bioItem.mine } : null;

  const allPins = open
    .filter((item) => item.kind === PIN)
    .map((item) => ({ id: item.id, mine: item.mine, at: item.createdAt, place: item.place ?? 0, ...cleanPin(bodyOf(item)), reactions: reactionsOf(item.id), comments: commentsOf(item.id) }));
  const pins = allPins.filter((pin) => pin.board && !pin.ledge && pin.about !== WISH).sort((a, b) => a.place - b.place);
  const gallery = allPins.filter((pin) => pin.type === "drawing").sort((a, b) => b.place - a.place);
  // The wishes the person in the frame added (oldest first), each ticked or not by the designer.
  const wishes = allPins
    .filter((pin) => pin.about === WISH && pin.text)
    .sort((a, b) => a.place - b.place)
    .map((pin) => ({ id: pin.id, text: pin.text, mine: pin.mine, ticked: pin.reactions.some((r) => r.reaction === TICK && r.mine !== pin.mine) }));
  // The ledge: candles lit for 24 hours, offerings until taken down; newest last (left to right).
  const ledgeItems = allPins.filter((pin) => pin.ledge).map((pin) => ({ ...pin, at: madeAt(everyone.find((item) => item.id === pin.id)) }));
  const thanked = (pin) => pin.reactions.some((r) => r.reaction === HEART_REACTION && r.mine !== pin.mine);
  const candles = ledgeItems
    .filter((pin) => pin.ledge === "candle")
    .sort((a, b) => a.at - b.at)
    .map((pin) => ({ id: pin.id, candle: pin.candle, at: pin.at, mine: pin.mine, lit: now - pin.at < CANDLE_HOURS * 3_600_000 && pin.at <= now + 60_000, thanked: thanked(pin) }));
  const offerings = ledgeItems
    .filter((pin) => pin.ledge === "offering")
    .sort((a, b) => a.at - b.at)
    .map((pin) => ({ id: pin.id, offering: pin.offering, text: pin.offering === "note" ? pin.text : "", at: pin.at, mine: pin.mine, accepted: thanked(pin) }));
  const today = startOfDay(now);
  const ledge = { candles, offerings, lit: candles.filter((c) => c.lit).length, litToday: candles.filter((c) => c.at >= today).length };

  const songs = open
    .filter((item) => item.kind === SONG && typeof bodyOf(item).url === "string")
    .sort(newer)
    .map((item) => {
      const b = bodyOf(item);
      return { id: item.id, url: b.url, title: b.title ?? null, artist: b.artist ?? null, cover: b.cover ?? null, preview: b.preview ?? null, mine: item.mine };
    });

  const notices = open
    .filter((item) => item.kind === NOTICE)
    .sort(newer)
    .map((item) => {
      const b = bodyOf(item);
      return { id: item.id, part: b.part ?? "shrine", action: b.action ?? "changed", ref: b.ref ?? null, mine: item.mine, at: Number(b.setAt) || (item.createdAt ?? 0) * 1000, reactions: reactionsOf(item.id) };
    });

  return { whose, hero, look, bio, pins, wishes, ledge, gallery, songs, notices, reactionsOf, commentsOf };
}

/** What a notice says, from the side of the one reading it ("you" wrote it, or the partner did). */
export function noticeWords(notice, partnerName = "your partner") {
  const who = notice.mine ? "You" : partnerName;
  const what =
    {
      hero: notice.action === "cleared" ? "took down the hero photo" : notice.action === "framed" ? "reframed the hero photo" : "swapped the hero photo",
      pin: notice.action === "removed" ? "took a pin off the board" : "pinned something new",
      song: "changed the song",
      look: "redecorated",
      bio: "rewrote the bio",
    }[notice.part] ?? "decorated the shrine";
  return `${who} ${what}`;
}
