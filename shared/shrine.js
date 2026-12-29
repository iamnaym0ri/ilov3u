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
//   shrine_look    { background, font, colour, animation, nameLine?, story?, storyText?, setAt }  the newest wins.
//                  (`nameLine`: what's drawn under the name; `story`, `storyText`: the words under that. Left out
//                  while they're the first ones; an older phone passes over them.)
//   shrine_bio     { lines: [..], setAt }                           the newest wins.
//   pin            { type: photo | note | song | memory | drawing, text?, photo?, url?, ref?,
//                    colour?, style?, sticker?, tilt?, board?, prompt?, width?, height?, about?, items?,
//                    date?, photos?, seed?, ink?, index?, setAt }
//                  each pin its own item (its author edits or removes it). `board: false` keeps a
//                  saved doodle in the gallery without pinning it (the old `artworks`).
//   song           { url, title?, artist?, cover?, preview?, links?, setAt }   a song on the shrine: the
//                  newest plays; more than one is the playlist.
//   shrine_notice  { part, action, ref?, type?, setAt }   "decorated for you": the one shrine kind
//                  that asks for a push (the core words it from `type`, NOTIFICATIONS.md section 1);
//                  a decorating session of 2 or more changes is one `{ part: "shrine", count }`
//                  (src/lib/shrine.js). Reactions are 4a's children of it.
//   comment        { parent, text }   a note left on a pin (the old `artwork_notes`): a child, gone
//                  with its parent.
// The names come from each person's `profile` item (phase 4c).

import { plainLetters } from "./plainLetters.js";
import { cleanSongLinks } from "./songLinks.js";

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
/** A note left with a thing on the shelf or by the frame (round 3): any gift, any candle. */
export const THING_NOTE_MAX = 280;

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
 * round 3, seven more. Their words are always in `items`, never in `text`: a phone from before shows an unknown
 * pin's `text` as a plain note, and nothing at all without one.
 *   openwhen    "open when": sealed envelopes, one per line, "when: words"
 *   countdown   "counting down": `date` (YYYY-MM-DD), and what for in one line
 *   coupons     "love coupons": one per line; the person in the frame uses one up (a `used` pin of theirs)
 *   places      "our places": two to six names on a drawn map; `seed` draws it, so it's the same on both phones
 *   scratch     "scratch card": one line under a silver heart
 *   strip       "photo booth": `photos`, two to four media refs, and one line under them
 *   drawing     "a little drawing": `ink`, the strokes themselves (the app's compact ones: shared/duo/drawing.js)
 */
export const PIN_ABOUT = Object.freeze(["reasons", "favourites", "amazing", "says", "cheer", "wishlist", "firsts", "openwhen", "countdown", "coupons", "places", "scratch", "strip", "drawing"]);
export const ABOUT_LABELS = Object.freeze({ reasons: "reasons i love you", favourites: "favourites", amazing: "amazing at", says: "things they say", cheer: "how to cheer them up", wishlist: "little wishlist", firsts: "our firsts", photo: "polaroid", openwhen: "open when", countdown: "counting down", coupons: "love coupons", places: "our places", scratch: "scratch card", strip: "photo booth", drawing: "a little drawing" });
/** A wish the person in the frame adds to their own board's wishlist. */
export const WISH = "wish";
/** A coupon they used: a small pin of theirs with `ref` (the coupons' pin), `index` and, in `items`, its words. */
export const USED = "used";
export const ABOUT_ITEMS_MAX = 24;
export const ABOUT_ITEM_MAX = 120;
/** How many lines a kind keeps and how long one may be, where that isn't the two above. */
export const PIN_LINES = Object.freeze({
  openwhen: { most: 8, max: 400 },
  countdown: { most: 1, max: 60 },
  coupons: { most: 8, max: 48 },
  places: { most: 6, max: 40 },
  scratch: { most: 1, max: 60 },
  strip: { most: 1, max: 60 },
  drawing: { most: 1, max: 60 },
  used: { most: 1, max: 48 },
});
export const linesOfKind = (about) => PIN_LINES[about] ?? { most: ABOUT_ITEMS_MAX, max: ABOUT_ITEM_MAX };
export const STRIP_PHOTOS = 4;
/** What one little drawing may hold: about 8 KB at most. */
export const PIN_INK = Object.freeze({ strokes: 60, points: 900 });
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
  { key: "tea", label: "a cup of tea", free: true },
  { key: "cake", label: "a slice of cake", free: true },
  { key: "star", label: "a little star" },
  { key: "mochi", label: "a sweet" },
  // request 445 B2 (lists/144 note 4): more to give: flowers, stickers and small charms, each drawn here.
  { key: "rose", label: "a rose" },
  { key: "tulips", label: "tulips" },
  { key: "heart", label: "a heart sticker" },
  { key: "cherry", label: "a cherry charm" },
  { key: "moon", label: "a moon charm" },
  { key: "shell", label: "a shell" },
  { key: "key", label: "a little key" },
  { key: "bow", label: "a bow" },
  // shrine v3: four keepsakes.
  { key: "crane", label: "a paper crane" },
  { key: "fireflies", label: "a jar of fireflies" },
  { key: "bunny", label: "a little bunny" },
  { key: "globe", label: "a snow globe" },
  // round 2: twelve that suit any two people.
  { key: "cat", label: "a sleeping cat" },
  { key: "birds", label: "two little birds" },
  { key: "mugs", label: "two mugs" },
  { key: "ramen", label: "a bowl of ramen" },
  { key: "mixtape", label: "a mixtape" },
  { key: "record", label: "a little gramophone" },
  { key: "snapshot", label: "a photo of a good day" },
  { key: "ticket", label: "two train tickets" },
  { key: "book", label: "a book with a ribbon" },
  { key: "boat", label: "a paper boat" },
  { key: "plant", label: "a little plant" },
  { key: "lantern", label: "a lantern" },
  { key: "snowflake", label: "a snowflake", season: "winter" },
  { key: "pumpkin", label: "a tiny pumpkin", season: "autumn" },
]);
/** Where a gift sits (request 445 B2): on the ledge, or by the frame, hung around the portrait. */
export const SPOTS = Object.freeze(["ledge", "frame"]);
/** How many sit by the frame at once (the newest; the rest go back to the ledge). */
export const FRAME_SPOTS = 6;

/**
 * The portrait's frames (lists/71 section 3): the plain one is the default (a paper mat, a stitched
 * line, a tiny satin bow), and crochet and ribbon are free too, all three still; plus has the
 * elaborate animated ones (transform and opacity only, still with Reduce Motion). Every frame rests
 * at the same -2° tilt (lists/75). `animated` marks the ones that move.
 */
export const FRAMES = Object.freeze([
  // request 445 B2 (lists/144 note 2): the frames are the jewellery, each with its own art and its own
  // gentle idle motion (stage/frames.css). The keys stay as they were saved; the labels say what they are.
  { key: "plain", label: "simple", free: true },
  { key: "ribbon", label: "satin ribbon", free: true },
  { key: "crochet", label: "crochet", free: true },
  { key: "cat-nap", label: "cat nap", animated: true },
  { key: "night-train", label: "night train", animated: true },
  { key: "vine", label: "wildflowers", animated: true },
  { key: "koi", label: "koi pond", animated: true },
  { key: "sun-moon", label: "sun and moon", animated: true },
  { key: "theatre", label: "paper theatre", animated: true },
  { key: "campsite", label: "campsite", animated: true },
  { key: "star-chart", label: "our stars", animated: true },
  { key: "two-birds", label: "two birds", animated: true },
  { key: "mixtape", label: "mixtape", animated: true },
  { key: "gold-foil", label: "gold locket", animated: true },
  { key: "two-boats", label: "two boats", animated: true },
  { key: "first-snow", label: "first snow", animated: true },
  { key: "player-two", label: "player two", animated: true },
  { key: "stained-glass", label: "stained glass", animated: true },
  { key: "two-foxes", label: "two foxes", animated: true },
  { key: "candle-lace", label: "candlelit lace", animated: true },
  { key: "diner", label: "late-night diner", animated: true },
  { key: "morning-tea", label: "morning tea", animated: true },
  { key: "airmail", label: "airmail", animated: true },
  { key: "petals", label: "cherry blossom", animated: true },
  { key: "pearls", label: "pearls", animated: true },
  { key: "tomatoes", label: "kitchen garden", animated: true },
  { key: "starry", label: "drifting stars", animated: true },
  { key: "fairy-lights", label: "fairy lights", animated: true },
  { key: "hearts", label: "heart balloons", animated: true },
]);
/** 5b's frames, each read as the nearest new one (an older phone's hero keeps a frame). */
export const OLD_FRAMES = Object.freeze({ paper: "plain", polaroid: "plain", lace: "crochet", scallop: "plain", heart: "hearts", film: "plain", gilded: "gold-foil", flutter: "ribbon" });
/** The portrait's resting tilt, every frame (lists/75: -1.5° barely read, -2.5° looked careless). */
export const FRAME_TILT = -2;
const frameKey = (key) => (FRAMES.some((f) => f.key === key) ? key : OLD_FRAMES[key] ?? "plain");

/**
 * Backdrops behind the shrine: places and papers, each drawn in layers with a small life of its own
 * (src/shrine/stage/scenes/*.js). The keys stay as they were saved; the labels say what they are now.
 */
export const BACKGROUNDS = Object.freeze([
  { key: "lilac", label: "morning light", free: true },
  { key: "cream", label: "writing desk", free: true },
  { key: "city", label: "city lights", free: true },
  { key: "harbour", label: "harbour" },
  { key: "cabin", label: "forest cabin" },
  { key: "clouds", label: "clouds" },
  { key: "library", label: "library" },
  { key: "sunset", label: "sunset" },
  { key: "rain", label: "rainy window" },
  { key: "kitchen", label: "our kitchen" },
  { key: "train", label: "night train" },
  { key: "meadow", label: "meadow" },
  { key: "snow", label: "first snow" },
  { key: "camp", label: "campfire" },
  { key: "nap", label: "cat nap" },
  { key: "waves", label: "paper boats" },
  { key: "stars", label: "starry night" },
  { key: "diner", label: "late diner" },
  { key: "peaks", label: "mountains" },
  { key: "lanterns", label: "paper lanterns" },
  { key: "gingham", label: "picnic cloth" },
  { key: "desert", label: "desert stars" },
  { key: "reef", label: "under the sea" },
  { key: "aurora", label: "aurora" },
  { key: "orbit", label: "two planets" },
  { key: "candy", label: "sweet shop" },
  { key: "bubbles", label: "bath time" },
  { key: "petals", label: "cherry branch" },
  { key: "moon", label: "moonlit" },
  { key: "mint", label: "mint milk" },
  { key: "peach", label: "peach fizz" },
  { key: "hearts", label: "paper hearts" },
  { key: "confetti", label: "party" },
  { key: "dots", label: "sky dots" },
  { key: "custom", label: "your own" },
]);
/** A backdrop of their own (request 445 B1): a photo, or a video of at most 15 s (muted, looped). */
export const BACKDROP_VIDEO_SECONDS = 15;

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
  // request 445 B1: iPhone's own faces (every iPhone has them; elsewhere a near one stands in).
  { key: "roundhand", label: "soft cursive" },
  { key: "notebook", label: "notebook" },
  { key: "chalk", label: "chalk" },
  { key: "elegant", label: "elegant" },
  // round 2: more of iPhone's own faces (stage/nameArt.css sets each one's size, weight and place on the line).
  { key: "pen", label: "fine pen" },
  { key: "felt", label: "felt pen" },
  { key: "storybook", label: "storybook" },
  { key: "novel", label: "novel" },
  { key: "typewriter", label: "typewriter" },
  { key: "magazine", label: "magazine" },
  { key: "bubble", label: "bubble" },
  { key: "marker", label: "marker" },
  { key: "blackboard", label: "blackboard" },
  { key: "modern", label: "modern" },
  { key: "poster", label: "poster" },
  { key: "engraved", label: "engraved" },
  { key: "diploma", label: "diploma" },
  { key: "party", label: "party" },
]);
/** What the name is made of (stage/NameArt.jsx); it works with every font and every ink. */
export const EFFECTS = Object.freeze([
  { key: "plain", label: "ink", free: true },
  { key: "duo", label: "two inks" },
  { key: "outline", label: "drawn line" },
  { key: "foil", label: "gold foil" },
  { key: "stitch", label: "stitched" },
  { key: "neon", label: "neon" },
  { key: "press", label: "letterpress" },
  { key: "sticker", label: "sticker" },
  { key: "starlight", label: "starlight" },
  { key: "tide", label: "high tide" },
  { key: "print", label: "two prints" },
]);
/** The line drawn under the name (stage/NameLine.jsx). The first is the one every shrine has had. */
export const NAME_LINES = Object.freeze([
  { key: "thread", label: "red thread" },
  { key: "ribbon", label: "ribbon" },
  { key: "pearls", label: "pearls" },
  { key: "lace", label: "lace" },
  { key: "stitches", label: "stitches" },
  { key: "vine", label: "vine" },
  { key: "garland", label: "garland" },
  { key: "cat", label: "long cat" },
  { key: "plane", label: "paper plane" },
  { key: "waves", label: "waves" },
  { key: "stave", label: "a little tune" },
  { key: "heartbeat", label: "heartbeat" },
  { key: "brush", label: "brush stroke" },
  { key: "stars", label: "tiny stars" },
  { key: "moons", label: "moon phases" },
  { key: "constellation", label: "constellation" },
  { key: "none", label: "no line" },
]);

/** Where the number of days goes in a story: "412 days", its number the small sticker. */
export const STORY_DAYS = "{n}";
export const STORY_TEXT_MAX = 60;
/**
 * The words under the name. `text` is with the days in it, `bare` is for two who haven't said since when. The first
 * is the one every shrine has had; "own" is what somebody wrote (`storyText`).
 */
export const STORIES = Object.freeze([
  { key: "favourite", bare: "my favourite person", text: "my favourite person for {n}" },
  { key: "own", bare: "", text: "" },
  { key: "loved", bare: "so very loved", text: "loved for {n}" },
  { key: "home", bare: "my home", text: "my home for {n}" },
  { key: "crush", bare: "still my crush", text: "still my crush after {n}" },
  { key: "hoodies", bare: "stealing my hoodies", text: "stealing my hoodies for {n}" },
  { key: "best", bare: "the best part of my day", text: "the best part of my day, {n} in a row" },
  { key: "again", bare: "i’d pick you again", text: "{n} in, and i’d pick you again" },
  { key: "butterflies", bare: "still butterflies", text: "{n} later, still butterflies" },
  { key: "crime", bare: "my partner in crime", text: "my partner in crime for {n}" },
  { key: "blanket", bare: "hogging the blanket", text: "hogging the blanket for {n}" },
  { key: "safe", bare: "my safe place", text: "my safe place for {n}" },
  { key: "jokes", bare: "laughing at my jokes", text: "laughing at my jokes for {n}" },
  { key: "bite", bare: "always gets the last bite", text: "getting the last bite for {n}" },
  { key: "lucky", bare: "i’m the lucky one", text: "{n} of me being the lucky one" },
  { key: "dishes", bare: "us against the dishes", text: "us against the dishes for {n}" },
  { key: "days", bare: "", text: "{n}" },
  { key: "none", bare: "", text: "" },
]);

/** What somebody wrote for the line, as it's kept: one line, plain letters, the days in it once at most. */
export function cleanStory(text) {
  const [before, ...rest] = plainLetters(text).replace(/\s+/g, " ").trim().slice(0, STORY_TEXT_MAX).replace(/\{n?$/, "").split(STORY_DAYS);
  return (rest.length ? `${before}${STORY_DAYS}${rest.join("")}` : before).trim();
}
const daysWords = (count) => `${count.toLocaleString("en-GB")} ${count === 1 ? "day" : "days"}`;
/** Their own words without the days: neither a gap nor the "for" that led up to them is left standing. */
const withoutDays = (text) => {
  if (!text.includes(STORY_DAYS)) return text;
  const [before, after] = text.split(STORY_DAYS).map((part) => part.trim());
  const start = after && !/^[,.!?]/.test(after) ? before : before.replace(/(^|\s)(for|after|since|in|of|on|with|and|,)$/i, "").replace(/,$/, "");
  return `${start.trim()} ${after}`.replace(/ ([,.!?])/g, "$1").replace(/^[,.\s]+/, "").trim();
};

/**
 * The words under the name today: `{ lead, count, tail }`, `count` the days (null: no number in it), or null when
 * there's nothing to say. `days`: since "together since", or null.
 */
export function storyOf(look, days) {
  const count = Number.isFinite(days) && days > 0 ? days : null;
  const story = STORIES.find((one) => one.key === look?.story) ?? STORIES[0];
  const text = story.key === "own" ? cleanStory(look?.storyText) : count ? story.text : story.bare;
  if (!count || !text.includes(STORY_DAYS)) {
    const lead = withoutDays(text);
    return lead ? { lead, count: null, tail: "" } : null;
  }
  const [lead, tail] = text.split(STORY_DAYS);
  return { lead, count, tail: `${count === 1 ? " day" : " days"}${tail}` };
}

/** For the field they're written in: the days as they'd be read ("412 days")… */
export const storyShown = (text, count) => (count ? text.replace(STORY_DAYS, daysWords(count)) : withoutDays(text));
/** …and back: those same words, typed or put in with the button, are the days again. */
export function storyTyped(raw, count) {
  if (!count || raw.includes(STORY_DAYS)) return raw;
  const words = daysWords(count);
  const at = raw.search(new RegExp(`(?<![\\d,.])${words}(?![\\p{L}\\d])`, "u"));
  return at < 0 ? raw : raw.slice(0, at) + STORY_DAYS + raw.slice(at + words.length);
}
/** What of a look's line and words is written down: nothing while they're the first ones. */
export function nameWords({ nameLine, story, storyText } = {}) {
  const own = story === "own" ? cleanStory(storyText) : "";
  const told = story === "own" && !own ? "none" : story;
  return {
    ...(nameLine && nameLine !== SHRINE_DEFAULTS.nameLine ? { nameLine } : {}),
    ...(told && told !== SHRINE_DEFAULTS.story ? { story: told } : {}),
    ...(own ? { storyText: own } : {}),
  };
}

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

/**
 * What drifts through the page (stage/Air.jsx). "none", as every shrine so far has it, is the backdrop's own
 * air (snow in the snow, embers over the fire); "still" is none at all.
 */
export const ANIMATIONS = Object.freeze([
  { key: "none", label: "its own", free: true },
  { key: "still", label: "still air", free: true },
  { key: "hearts", label: "rising hearts" },
  { key: "sparkles", label: "sparkles" },
  { key: "petals", label: "falling petals" },
  { key: "bubbles", label: "bubbles" },
  { key: "snow", label: "snow" },
  { key: "leaves", label: "leaves" },
  { key: "fireflies", label: "fireflies" },
]);

/** The named inks as colours, for the full picker's quick row (request 445 B1). */
export const COLOUR_HEX = Object.freeze({ plum: "#6b2a57", rose: "#c43c6a", sage: "#5c8a6e", ocean: "#3f6f9c", honey: "#b98a2e" });
export const isHexColour = (value) => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);

/**
 * Where the photo sits in its frame (request 445 B1: dragged and pinched in the editor): `x` and `y`
 * from 0 to 100 (the CSS object-position, so 50 50 is the middle), `zoom` from 1 to 3 around that
 * point. A hero from before has only its `focus` (top, middle, bottom).
 */
export const CROP_DEFAULT = Object.freeze({ x: 50, y: 50, zoom: 1 });
const FOCUS_Y = { top: 18, center: 50, bottom: 82 };
export function cleanCrop(crop, focus = "center") {
  const n = (value, low, high, fallback) => (Number.isFinite(Number(value)) ? Math.min(high, Math.max(low, Number(value))) : fallback);
  if (!crop || typeof crop !== "object") return { ...CROP_DEFAULT, y: FOCUS_Y[focus] ?? 50 };
  return { x: Math.round(n(crop.x, 0, 100, 50) * 10) / 10, y: Math.round(n(crop.y, 0, 100, 50) * 10) / 10, zoom: Math.round(n(crop.zoom, 1, 3, 1) * 100) / 100 };
}
/** The crop as the photo's style, the same on the shrine and in the editor. */
export function cropStyle(crop = CROP_DEFAULT) {
  const at = `${crop.x}% ${crop.y}%`;
  return { objectPosition: at, transformOrigin: at, transform: crop.zoom > 1 ? `scale(${crop.zoom})` : "none" };
}
/** The nearest old focus, for a phone that only knows that. */
export const focusOf = (crop) => (crop.y < 34 ? "top" : crop.y > 66 ? "bottom" : "center");

export const SHRINE_DEFAULTS = Object.freeze({ frame: "plain", background: "lilac", font: "flourish", colour: "plum", animation: "none", effect: "plain", nameLine: "thread", story: "favourite" });

const known = (list, key, fallback) => (list.some((item) => item.key === key) ? key : fallback);
const bodyOf = (item) => (item?.body && typeof item.body === "object" ? item.body : {});
const alive = (item) => item && item.state === "open";
/** Newest first: the writer's clock (`setAt`), then when this phone learned it. */
const newer = (a, b) => (Number(bodyOf(b).setAt) || 0) - (Number(bodyOf(a).setAt) || 0) || (b.updatedAt ?? 0) - (a.updatedAt ?? 0) || (b.place ?? 0) - (a.place ?? 0);
const newest = (items, kind) => items.filter((item) => item.kind === kind).sort(newer)[0] ?? null;

/** A real day, written YYYY-MM-DD, within a lifetime or two. */
export function isDay(day) {
  if (typeof day !== "string" || !/^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(day)) return false;
  const at = new Date(`${day}T12:00:00Z`);
  return Number.isFinite(at.getTime()) && at.toISOString().slice(0, 10) === day;
}
/** A drawing's strokes made safe to draw: whole numbers, on the page (1000 by 1000, a line may just leave it), never too many. */
export function cleanInk(ink) {
  if (!Array.isArray(ink)) return [];
  const kept = [];
  let points = 0;
  for (const stroke of ink.slice(0, PIN_INK.strokes)) {
    if (!Array.isArray(stroke) || stroke.length < 4 || stroke.length > PIN_INK.points * 3 + 4 || (stroke.length - 4) % 3 || !stroke.every(Number.isInteger)) continue;
    let [kit, , x, y] = stroke;
    const on = () => x >= -60 && x <= 1060 && y >= -60 && y <= 1060;
    let fine = kit >= 0 && kit < 14 && on();
    for (let i = 4; fine && i < stroke.length; i += 3) {
      x += stroke[i];
      y += stroke[i + 1];
      fine = on() && stroke[i + 2] >= 0;
    }
    if (!fine) continue;
    points += 1 + (stroke.length - 4) / 3;
    if (points > PIN_INK.points) break;
    kept.push(stroke);
  }
  return kept;
}
/** Lines made safe: only words, no empty ones, `most` of them, none longer than `max`. (A list of thousands is never read whole.) */
const wordsIn = (items, { most, max }) =>
  Array.isArray(items)
    ? items.slice(0, 240).filter((line) => typeof line === "string" && line.trim()).slice(0, most).map((line) => line.trim().slice(0, max))
    : [];

/** A pin's body made safe to draw: its type, words and look kept to the lists above. */
export function cleanPin(body = {}) {
  const type = PIN_TYPES.includes(body.type) ? body.type : "note";
  const about = PIN_ABOUT.includes(body.about) || body.about === WISH || body.about === USED ? body.about : null;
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
    about,
    items: wordsIn(body.items, linesOfKind(about)),
    done: Array.isArray(body.done) ? [...new Set(body.done.filter((i) => Number.isInteger(i) && i >= 0 && i < ABOUT_ITEMS_MAX))].sort((a, b) => a - b) : [],
    ledge: body.ledge === "candle" || body.ledge === "offering" ? body.ledge : null,
    offering: OFFERINGS.some((o) => o.key === body.offering) ? body.offering : body.ledge === "offering" ? "flower" : null,
    candle: CANDLES.some((c) => c.key === body.candle) ? body.candle : body.ledge === "candle" ? "cream" : null,
    spot: body.ledge === "offering" && body.spot === "frame" ? "frame" : null,
    // shrine v3: its chosen place (0 to 6 along the ledge; by the frame 0 to 2 down the left, 3 to 5 the right).
    slot: body.ledge && Number.isInteger(body.slot) && body.slot >= 0 && body.slot < 7 ? body.slot : null,
    // round 3: only for the kinds that have them.
    ...(about === "countdown" ? { date: isDay(body.date) ? body.date : null } : {}),
    ...(about === "strip" ? { photos: Array.isArray(body.photos) ? body.photos.slice(0, 24).filter((ref) => typeof ref === "string" && ref && ref.length <= 200).slice(0, STRIP_PHOTOS) : [] } : {}),
    ...(about === "places" ? { seed: Number.isInteger(body.seed) && body.seed >= 0 && body.seed < 10_000 ? body.seed : null } : {}),
    ...(about === "drawing" ? { ink: cleanInk(body.ink) } : {}),
    ...(about === USED ? { index: Number.isInteger(body.index) && body.index >= 0 && body.index < PIN_LINES.coupons.most ? body.index : null } : {}),
  };
}

/**
 * A song's chosen part: `{ start, length, whole? }` in whole seconds. Phones from before round 2 only know lengths of
 * 15, 30, 45 and 60: a shorter one is kept as 15 for them, with its real length beside it in `seconds`.
 */
const CLIP_KEPT = [15, 30, 45, 60];
const CLIP_SHORT = [5, 10, 20];
export function clipOf(clip) {
  if (!clip || typeof clip !== "object" || !Number.isFinite(Number(clip.start)) || !CLIP_KEPT.includes(Number(clip.length))) return null;
  const length = CLIP_SHORT.includes(Number(clip.seconds)) ? Number(clip.seconds) : Number(clip.length);
  return { start: Math.max(0, Math.round(Number(clip.start))), length, ...(clip.whole === true ? { whole: true } : {}) };
}
/** The same, as it's written on the song's item. */
export const clipToKeep = (clip) => (clip && CLIP_SHORT.includes(clip.length) ? { ...clip, length: 15, seconds: clip.length } : clip);

/** When an item was made, in ms: the writer's clock (`setAt`), else when the space took it. */
const madeAt = (item) => {
  const { since, setAt } = bodyOf(item);
  const edited = Number(setAt) || (item.createdAt ?? 0) * 1000;
  // shrine v3: moving a thing to another place is an edit (a new `setAt`); `since` keeps when it was lit or left.
  return Number(since) > 0 ? Math.min(Number(since), edited) : edited;
};
/**
 * Which coupons of a book are used, and when: `{ [index]: ms }`. A use says which by its words first, so it stays
 * with its coupon when the maker moves the lines about; one whose words are gone (written over: a new coupon) is over.
 */
export function usedOf(pin, uses) {
  const used = {};
  for (const use of uses) {
    if (use.ref !== pin.id || use.mine === pin.mine || use.index === null) continue;
    const words = use.items[0] ?? pin.items[use.index];
    const free = (i) => pin.items[i] === words && used[i] === undefined;
    const at = free(use.index) ? use.index : pin.items.findIndex((_, i) => free(i));
    if (at >= 0 && words !== undefined) used[at] = use.at;
  }
  return used;
}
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
  const open = everyone.filter((item) => item.kind === REACTION || item.kind === COMMENT || designer(item) || (item.kind === PIN && [WISH, USED].includes(bodyOf(item).about) && subject(item)));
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
      ? (() => {
          const focus = ["top", "center", "bottom"].includes(heroBody.focus) ? heroBody.focus : "center";
          return { id: heroItem.id, photo: heroBody.photo, frame: frameKey(heroBody.frame), focus, crop: cleanCrop(heroBody.crop, focus), mine: heroItem.mine };
        })()
      : null;

  const lookItem = newest(open, SHRINE_LOOK);
  const lookBody = bodyOf(lookItem);
  const ownStory = cleanStory(lookBody.storyText);
  const look = {
    background: known(BACKGROUNDS, lookBody.background, SHRINE_DEFAULTS.background),
    font: known(FONTS, OLD_FONTS[lookBody.font] ?? lookBody.font, SHRINE_DEFAULTS.font),
    // The name as the designer wrote it (a nickname), plain letters only; else the person's own.
    name: typeof lookBody.name === "string" && plainLetters(lookBody.name).trim() ? plainLetters(lookBody.name).trim().slice(0, 40) : null,
    colour: isHexColour(lookBody.colour) ? lookBody.colour.toLowerCase() : known(COLOURS, lookBody.colour, SHRINE_DEFAULTS.colour),
    // Their own backdrop: a sealed photo or a short video (its media ref), shown when background is "custom".
    backdrop:
      lookBody.backdrop && typeof lookBody.backdrop.media === "string" && ["photo", "video"].includes(lookBody.backdrop.kind)
        ? { media: lookBody.backdrop.media, kind: lookBody.backdrop.kind }
        : null,
    animation: known(ANIMATIONS, lookBody.animation, SHRINE_DEFAULTS.animation),
    effect: known(EFFECTS, lookBody.effect, SHRINE_DEFAULTS.effect),
    // What's drawn under the name, and the words under that (their own: nothing written, then the first ones).
    nameLine: known(NAME_LINES, lookBody.nameLine, SHRINE_DEFAULTS.nameLine),
    story: lookBody.story === "own" && !ownStory ? SHRINE_DEFAULTS.story : known(STORIES, lookBody.story, SHRINE_DEFAULTS.story),
    storyText: lookBody.story === "own" && ownStory ? ownStory : null,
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
  // The coupons the person in the frame used, the oldest first.
  const uses = allPins.filter((pin) => pin.about === USED).map((pin) => ({ ...pin, at: madeAt(everyone.find((item) => item.id === pin.id)) })).sort((a, b) => a.at - b.at);
  const pins = allPins
    .filter((pin) => pin.board && !pin.ledge && pin.about !== WISH && pin.about !== USED)
    .sort((a, b) => a.place - b.place)
    .map((pin) => (pin.about === "coupons" ? { ...pin, used: usedOf(pin, uses) } : pin));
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
    .map((pin) => ({ id: pin.id, candle: pin.candle, at: pin.at, mine: pin.mine, lit: now - pin.at < CANDLE_HOURS * 3_600_000 && pin.at <= now + 60_000, thanked: thanked(pin), ...(pin.text ? { text: pin.text } : {}), ...(pin.slot === null ? {} : { slot: pin.slot }) }));
  const offerings = ledgeItems
    .filter((pin) => pin.ledge === "offering")
    .sort((a, b) => a.at - b.at)
    .map((pin) => ({ id: pin.id, offering: pin.offering, text: pin.text, at: pin.at, mine: pin.mine, accepted: thanked(pin), ...(pin.spot ? { spot: pin.spot } : {}), ...(pin.slot === null ? {} : { slot: pin.slot }) }));
  const today = startOfDay(now);
  const ledge = { candles, offerings, lit: candles.filter((c) => c.lit).length, litToday: candles.filter((c) => c.at >= today).length };

  const songs = open
    .filter((item) => item.kind === SONG && typeof bodyOf(item).url === "string")
    .sort(newer)
    .map((item) => {
      const b = bodyOf(item);
      const clip = clipOf(b.clip);
      // round 4: the same song in the other services (a phone from before leaves them where they are).
      const links = cleanSongLinks(b.links);
      return { id: item.id, url: b.url, title: b.title ?? null, artist: b.artist ?? null, cover: b.cover ?? null, preview: b.preview ?? null, catalogId: b.catalogId ?? null, duration: Number.isFinite(b.duration) ? b.duration : null, clip, ...(links ? { links } : {}), mine: item.mine };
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
