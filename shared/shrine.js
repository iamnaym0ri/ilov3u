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

/** The frames we drew for the hero photo; the first three are free. */
export const FRAMES = Object.freeze([
  { key: "paper", label: "paper mat", free: true },
  { key: "polaroid", label: "instant photo", free: true },
  { key: "lace", label: "lace doily", free: true },
  { key: "scallop", label: "scalloped edge" },
  { key: "heart", label: "heart locket" },
  { key: "film", label: "film strip" },
  { key: "ribbon", label: "ribbon bow" },
  { key: "gilded", label: "gilded oval" },
]);

/** Backgrounds; the first three are free. */
export const BACKGROUNDS = Object.freeze([
  { key: "lilac", label: "lilac", free: true },
  { key: "cream", label: "cream paper", free: true },
  { key: "dots", label: "sky dots", free: true },
  { key: "gingham", label: "gingham" },
  { key: "stars", label: "starry night" },
  { key: "petals", label: "petals" },
  { key: "clouds", label: "clouds" },
  { key: "sunset", label: "sunset" },
]);

/** Fonts for the names and the bio; the first is free. Each ships with the app (styles/fonts.css). */
export const FONTS = Object.freeze([
  { key: "default", label: "classic", free: true },
  { key: "handwritten", label: "handwritten" },
  { key: "pixel", label: "pixel" },
  { key: "blackletter", label: "blackletter" },
]);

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

export const SHRINE_DEFAULTS = Object.freeze({ frame: "paper", background: "lilac", font: "default", colour: "plum", animation: "none" });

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
  };
}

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
export function foldShrine(items = []) {
  const open = items.filter(alive);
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
      ? { id: heroItem.id, photo: heroBody.photo, frame: known(FRAMES, heroBody.frame, SHRINE_DEFAULTS.frame), focus: ["top", "center", "bottom"].includes(heroBody.focus) ? heroBody.focus : "center", mine: heroItem.mine }
      : null;

  const lookItem = newest(open, SHRINE_LOOK);
  const lookBody = bodyOf(lookItem);
  const look = {
    background: known(BACKGROUNDS, lookBody.background, SHRINE_DEFAULTS.background),
    font: known(FONTS, lookBody.font, SHRINE_DEFAULTS.font),
    colour: known(COLOURS, lookBody.colour, SHRINE_DEFAULTS.colour),
    animation: known(ANIMATIONS, lookBody.animation, SHRINE_DEFAULTS.animation),
    by: lookItem ? (lookItem.mine ? "me" : "partner") : null,
  };

  const bioItem = newest(open, BIO);
  const lines = Array.isArray(bodyOf(bioItem).lines) ? bodyOf(bioItem).lines.filter((l) => typeof l === "string" && l.trim()).slice(0, BIO_LINES_MAX).map((l) => l.slice(0, BIO_LINE_MAX)) : [];
  const bio = bioItem ? { id: bioItem.id, lines, mine: bioItem.mine } : null;

  const allPins = open
    .filter((item) => item.kind === PIN)
    .map((item) => ({ id: item.id, mine: item.mine, at: item.createdAt, place: item.place ?? 0, ...cleanPin(bodyOf(item)), reactions: reactionsOf(item.id), comments: commentsOf(item.id) }));
  const pins = allPins.filter((pin) => pin.board).sort((a, b) => a.place - b.place);
  const gallery = allPins.filter((pin) => pin.type === "drawing").sort((a, b) => b.place - a.place);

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

  return { hero, look, bio, pins, gallery, songs, notices, reactionsOf, commentsOf };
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
