// Letters, little notes and the jar beyond the source app (2l): the pure rules the screens and the
// tests share. Nothing here reads the core or React; scripts/test-letters.mjs runs it.
//
// What a letter carries, inside its sealed body (the server sees none of it; ENCRYPTION.md §7):
//   { kind: "birthday" | "open_when" | "note", title, text, openWhen?, whenKey?, paper?, seal?,
//     font?, signature?, addins?: { flower?, photo?, song?, voice? }, look?, stickers? }
//   - paper, seal, font: keys below (unknown keys read as the defaults);
//   - an open-when letter's topic: `whenKey` (one of OPEN_WHEN) and its words (`openWhen`), or only
//     words of the writer's own (never tied to a feeling: it opens when the reader chooses);
//   - add-ins: a pressed flower (a key), a photo or a voice note (`media:<item id>`, a sealed upload
//     of the letter's own; the voice with its seconds), a song ({ url, title, artist, cover }).
// A little note: { kind: "note" | "update" | "surprise", title, text, colour?, paper?, font?, look?, stickers? }
//   (colour: one of the first four papers, which every phone knows; paper: the one it's really on).
// Since round 3 both may carry `look: 2` (laid out as the writer saw it, on every phone the same: papers.css) and
// `stickers` ([{ key, x, y, size, turn }], twelve at most). A phone that doesn't know them leaves them out.

import { dateFormat } from "./dateFormat.js";
import { clockText } from "./phoneUnits.js";

// ---------- papers, seals, flowers, fonts ----------

/** Letter papers. Free ones say so (owner/FREE-AND-PLUS.md: 3); plus: every paper. */
export const PAPERS = Object.freeze([
  Object.freeze({ key: "cream", label: "cream", free: true }),
  Object.freeze({ key: "lined", label: "lined", free: true }),
  Object.freeze({ key: "grid", label: "little squares", free: true }),
  Object.freeze({ key: "deckle", label: "deckled edge" }),
  Object.freeze({ key: "gingham", label: "gingham" }),
  Object.freeze({ key: "airmail", label: "airmail" }),
  Object.freeze({ key: "petals", label: "petals" }),
  Object.freeze({ key: "dotted", label: "dotted" }),
  // round 3: more stationery (world/mail/papers/letterPapers.jsx draws it)
  Object.freeze({ key: "laid", label: "laid paper" }),
  Object.freeze({ key: "monogram", label: "monogram" }),
  Object.freeze({ key: "thread", label: "red thread" }),
  Object.freeze({ key: "fern", label: "pressed fern" }),
  Object.freeze({ key: "meadow", label: "meadow" }),
  Object.freeze({ key: "starry", label: "night sky" }),
  Object.freeze({ key: "library", label: "library" }),
  Object.freeze({ key: "sea", label: "two boats" }),
  Object.freeze({ key: "snow", label: "first snow" }),
  Object.freeze({ key: "deco", label: "gilded" }),
  Object.freeze({ key: "map", label: "old map" }),
  Object.freeze({ key: "music", label: "manuscript" }),
]);
/**
 * Wax seals: the first three are free; plus: every seal. The first seven are one round drop of ruby wax (or gold);
 * the ones since round 3 have a shape and a wax of their own (stationery.jsx SEAL_LOOK).
 */
export const SEALS = Object.freeze([
  Object.freeze({ key: "heart", label: "heart", free: true }),
  Object.freeze({ key: "initial", label: "your initial", free: true }),
  Object.freeze({ key: "flower", label: "flower", free: true }),
  Object.freeze({ key: "star", label: "star" }),
  Object.freeze({ key: "moon", label: "moon" }),
  Object.freeze({ key: "bow", label: "bow" }),
  Object.freeze({ key: "gold", label: "gold heart" }),
  // round 3
  Object.freeze({ key: "duo", label: "you two" }),
  Object.freeze({ key: "whole", label: "whole heart" }),
  Object.freeze({ key: "knot", label: "always" }),
  Object.freeze({ key: "birds", label: "two birds" }),
  Object.freeze({ key: "key", label: "little key" }),
  Object.freeze({ key: "clover", label: "clover" }),
  Object.freeze({ key: "bee", label: "bee" }),
  Object.freeze({ key: "shell", label: "shell" }),
  Object.freeze({ key: "quill", label: "quill" }),
  Object.freeze({ key: "snowflake", label: "snowflake" }),
  Object.freeze({ key: "sun", label: "sun & moon" }),
]);
/** Pressed flowers (an add-in): satin petals, a gold centre, a kraft stem. */
export const FLOWERS = Object.freeze([
  Object.freeze({ key: "daisy", label: "daisy" }),
  Object.freeze({ key: "forget", label: "forget-me-not" }),
  Object.freeze({ key: "rose", label: "little rose" }),
  Object.freeze({ key: "lavender", label: "lavender sprig" }),
]);
/** The add-ins a letter can carry, in the order the ritual offers them. */
export const ADDINS = Object.freeze(["flower", "photo", "song", "voice"]);
/** A voice note's longest length, in seconds. */
export const VOICE_MAX_SECONDS = 120;
/**
 * Handwriting-style faces for a letter (the font library, lists/71: the shrine's part 1 grows it to
 * its long list, and letters read the same registry). The default and the next two are free.
 */
export const LETTER_FONTS = Object.freeze([
  Object.freeze({ key: "hand", label: "handwritten", family: "Gaegu", free: true }),
  Object.freeze({ key: "flourish", label: "script", family: "Allura", free: true }),
  Object.freeze({ key: "rounded", label: "neat", family: "M PLUS Rounded 1c", free: true }),
  // round 3: every iPhone from iOS 17 has these; `near` stands in elsewhere (sizes: papers.css).
  Object.freeze({ key: "roundhand", label: "round hand", family: "Snell Roundhand", near: "Segoe Script" }),
  Object.freeze({ key: "finepen", label: "fine pen", family: "Savoye LET", near: "Gabriola" }),
  Object.freeze({ key: "letterpen", label: "pen & ink", family: "Bradley Hand", near: "Ink Free" }),
  Object.freeze({ key: "storybook", label: "storybook", family: "Hoefler Text", near: "Palatino Linotype" }),
  Object.freeze({ key: "novel", label: "novel", family: "Baskerville", near: "Constantia" }),
  Object.freeze({ key: "garden", label: "garden", family: "Cochin", near: "Sitka Text" }),
  Object.freeze({ key: "didone", label: "elegant", family: "Didot", near: "Sitka Banner" }),
  Object.freeze({ key: "poem", label: "poem", family: "Palatino", near: "Palatino Linotype" }),
  Object.freeze({ key: "typewriter", label: "typewriter", family: "American Typewriter", near: "Courier New" }),
  Object.freeze({ key: "engraved", label: "small capitals", family: "Copperplate", near: "Sylfaen" }),
]);
/** Older letters' keys, read as today's (#413: no Parisienne in ilov3u; its "script" is Allura now). */
const OLD_FONTS = Object.freeze({ script: "flourish" });
/** Sticky-note colours: the paper materials (CUTE-AND-CLEAN.md: butter is a sticky note's own). */
export const NOTE_COLOURS = Object.freeze(["butter", "cream", "paper", "kraft"]);
/**
 * A little note's papers (round 3; papers/notePapers.jsx cuts and draws them). The first four are the sticky notes
 * there always were. `colour`: the nearest of those four, for a phone that doesn't know the paper. Five are free.
 */
export const NOTE_PAPERS = Object.freeze([
  Object.freeze({ key: "butter", label: "butter sticky", colour: "butter", free: true }),
  Object.freeze({ key: "heart", label: "heart", colour: "cream", free: true }),
  Object.freeze({ key: "cat", label: "cat", colour: "cream" }),
  Object.freeze({ key: "bubble", label: "speech bubble", colour: "paper" }),
  Object.freeze({ key: "cloud", label: "cloud", colour: "paper", free: true }),
  Object.freeze({ key: "torn", label: "torn & taped", colour: "kraft" }),
  Object.freeze({ key: "spiral", label: "notebook", colour: "paper" }),
  Object.freeze({ key: "frog", label: "frog", colour: "butter" }),
  Object.freeze({ key: "ticket", label: "ticket for two", colour: "butter", free: true }),
  Object.freeze({ key: "toast", label: "toast", colour: "kraft", free: true }),
  Object.freeze({ key: "scallop", label: "scalloped", colour: "paper" }),
  Object.freeze({ key: "picnic", label: "picnic", colour: "cream" }),
  Object.freeze({ key: "ghost", label: "ghost", colour: "paper" }),
  Object.freeze({ key: "napkin", label: "napkin", colour: "cream" }),
  Object.freeze({ key: "receipt", label: "receipt", colour: "paper" }),
  Object.freeze({ key: "pixel", label: "pocket game", colour: "butter" }),
  Object.freeze({ key: "chalkboard", label: "chalkboard", colour: "kraft" }),
  Object.freeze({ key: "cream", label: "cream sticky", colour: "cream" }),
  Object.freeze({ key: "paper", label: "white sticky", colour: "paper" }),
  Object.freeze({ key: "kraft", label: "brown sticky", colour: "kraft" }),
]);
/** A little note's hands: loud, round and drawn. None of them is a letter's. The first three are free. */
export const NOTE_FONTS = Object.freeze([
  Object.freeze({ key: "tidy", label: "tidy", family: "M PLUS Rounded 1c", free: true }),
  Object.freeze({ key: "doodle", label: "doodle", family: "Gaegu", free: true }),
  Object.freeze({ key: "marker", label: "marker", family: "Marker Felt", near: "Segoe Print", free: true }),
  Object.freeze({ key: "crayon", label: "crayon", family: "Chalkduster", near: "MV Boli" }),
  Object.freeze({ key: "bubbly", label: "bubble", family: "ui-rounded", near: "M PLUS Rounded 1c" }),
  Object.freeze({ key: "chalk", label: "school", family: "Chalkboard SE", near: "Comic Sans MS" }),
  Object.freeze({ key: "scribble", label: "scribble", family: "Noteworthy", near: "Ink Free" }),
  Object.freeze({ key: "arcade", label: "arcade", family: "DotGothic16" }),
  Object.freeze({ key: "shout", label: "shout", family: "Avenir Next Condensed", near: "Bahnschrift Condensed" }),
  Object.freeze({ key: "party", label: "party", family: "Party LET", near: "Gabriola" }),
  Object.freeze({ key: "comic", label: "chunky", family: "Arial Rounded MT Bold", near: "Segoe UI Black" }),
  Object.freeze({ key: "spell", label: "spell book", family: "Jacquard 24" }),
]);

const keyIn = (list, key, fallback = list[0].key) => (list.some((entry) => entry.key === key) ? key : fallback);
export const paperOf = (key) => keyIn(PAPERS, key);
export const sealOf = (key) => keyIn(SEALS, key);
export const fontOf = (key) => keyIn(LETTER_FONTS, OLD_FONTS[key] ?? key);
export const noteColourOf = (key) => (NOTE_COLOURS.includes(key) ? key : NOTE_COLOURS[0]);
export const fontFamily = (key) => LETTER_FONTS.find((f) => f.key === fontOf(key)).family;
/** The paper a note is on: its own, else its colour (every note before round 3). */
export const notePaperOf = (paper, colour) => (NOTE_PAPERS.some((entry) => entry.key === paper) ? paper : noteColourOf(colour));
export const noteFontOf = (key) => keyIn(NOTE_FONTS, key);

// ---------- stickers (round 3) ----------

/**
 * What can be stuck on a letter and on a note, in small groups (world/mail/stickers/ draws them): two worlds, a
 * letter's quiet and real, a note's loud. Never rename a key: it's saved in letters. The first group of each is free.
 */
export const LETTER_STICKERS = Object.freeze([
  Object.freeze({ key: "post", label: "stamps", free: true, items: Object.freeze(["stamp-boat", "stamp-bird", "stamp-hills", "stamp-tulip", "stamp-moon", "postmark", "airmail", "express"]) }),
  Object.freeze({ key: "pressed", label: "pressed", items: Object.freeze(["clover", "lavender", "daisy", "ginkgo", "violet", "fern-tip", "poppy", "olive"]) }),
  Object.freeze({ key: "ribbon", label: "ribbon & lace", items: Object.freeze(["bow", "doily", "corner", "photo-tape", "tag", "clip"]) }),
  Object.freeze({ key: "keepsake", label: "keepsakes", items: Object.freeze(["swans", "teacup", "locket", "candle", "moth", "gold-stars", "pocket-watch"]) }),
]);
export const NOTE_STICKERS = Object.freeze([
  Object.freeze({ key: "pals", label: "pals", free: true, items: Object.freeze(["cat-loaf", "duck", "frog-hi", "bunny", "ghostie", "bear-hug", "snail"]) }),
  Object.freeze({ key: "snacks", label: "snacks", items: Object.freeze(["boba", "strawberry", "egg", "onigiri", "pizza", "ice-pop", "cherries"]) }),
  Object.freeze({ key: "shouts", label: "shouts", items: Object.freeze(["hehe", "wow", "xoxo", "miss-u", "ok-cutie", "first-prize"]) }),
  Object.freeze({ key: "bits", label: "bits & tape", items: Object.freeze(["tape-check", "tape-dots", "smiley", "rainbow", "sparkles", "heart-eyes", "disco", "bolt"]) }),
]);
export const STICKERS_MAX = 12;
/** A sticker's size, as a part of the paper's width: smallest, largest, and as it lands. */
export const STICKER_SIZE = Object.freeze({ min: 0.09, max: 0.52, start: 0.21 });
const within = (value, low, high) => Math.min(high, Math.max(low, Number(value)));
const round = (value, n) => Math.round(value * n) / n;
/**
 * The stickers on a paper, safe to draw: `x` and `size` as parts of its width, `y` down from its top in widths too (so
 * they lie on the same words whatever the phone), `turn` in degrees. A key this phone doesn't know is kept (it may be
 * a newer one's) and simply not drawn.
 */
export function cleanStickers(list) {
  if (!Array.isArray(list)) return [];
  return list
    .slice(0, STICKERS_MAX * 2)
    .filter((s) => s && typeof s === "object" && typeof s.key === "string" && /^[a-z0-9-]{1,24}$/.test(s.key) && [s.x, s.y].every((n) => Number.isFinite(Number(n))))
    .slice(0, STICKERS_MAX)
    .map((s) => ({
      key: s.key,
      x: round(within(s.x, 0, 1), 1000),
      y: round(within(s.y, 0, 40), 1000),
      size: round(within(Number.isFinite(Number(s.size)) ? s.size : STICKER_SIZE.start, STICKER_SIZE.min, STICKER_SIZE.max), 1000),
      turn: Math.round((((Number(s.turn) || 0) % 360) + 540) % 360) - 180,
    }));
}

// ---------- open when… ----------

/**
 * "Open when…" topics. A topic with feelings surfaces on the reader's phone when they set one of
 * them as how they feel (the old eight check-in feelings and the sixteen of the Us profile both
 * map in, so it keeps working when 2k brings the sixteen). The rest open when the reader chooses.
 */
export const OPEN_WHEN = Object.freeze([
  Object.freeze({ key: "sad", words: "you’re sad", feelings: Object.freeze(["sad"]) }),
  Object.freeze({ key: "miss", words: "you miss me", feelings: Object.freeze(["missing_you", "lonely"]) }),
  Object.freeze({ key: "stressed", words: "you’re stressed", feelings: Object.freeze(["stressed", "overwhelmed"]) }),
  Object.freeze({ key: "anxious", words: "you’re anxious", feelings: Object.freeze(["anxious"]) }),
  Object.freeze({ key: "grumpy", words: "you’re grumpy", feelings: Object.freeze(["grumpy", "angry"]) }),
  Object.freeze({ key: "sick", words: "you’re not feeling well", feelings: Object.freeze(["sick"]) }),
  Object.freeze({ key: "happy", words: "you’re really happy", feelings: Object.freeze(["happy", "excited", "loved"]) }),
  Object.freeze({ key: "sleep", words: "you can’t sleep", feelings: Object.freeze([]) }),
  Object.freeze({ key: "laugh", words: "you need a laugh", feelings: Object.freeze([]) }),
  Object.freeze({ key: "proud", words: "you need to hear i’m proud of you", feelings: Object.freeze([]) }),
]);
const topicByKey = new Map(OPEN_WHEN.map((t) => [t.key, t]));
export const topicOf = (key) => topicByKey.get(key) ?? null;
/** Free plan: open-when letters per couple (both of theirs, unopened or not). Plus: unlimited. */
export const OPEN_WHEN_FREE = 2;
/** The longest open-when words of the writer's own. */
export const OPEN_WHEN_MAX = 60;

/** The words after "open when": the topic's, or the writer's own. */
export function openWhenWords(letter) {
  const topic = topicOf(letter?.whenKey);
  const own = typeof letter?.openWhen === "string" ? letter.openWhen.trim() : "";
  return own || topic?.words || "";
}

/**
 * The nudge when a feeling the reader just set finds an open-when letter (on their own phone, in
 * the app; NOTIFICATIONS.md's voice: lowercase, no exclamation marks, one symbol a line). One of
 * three, steady for the letter.
 */
export const NUDGE_LINES = Object.freeze([
  Object.freeze(["a letter for this ♡", "{name} wrote you one for when {words}. it’s right here"]),
  Object.freeze(["for right now ✉", "{name} left a letter for exactly this. open it when you’re ready"]),
  Object.freeze(["there’s one for this ✧", "{name} thought ahead. a letter for when {words} is waiting"]),
]);
export function nudgeLine(letter, name = "your partner") {
  let h = 0x811c9dc5;
  for (const ch of String(letter?.id ?? "")) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  const [title, body] = NUDGE_LINES[h % NUDGE_LINES.length];
  const fill = (text) => text.replaceAll("{name}", name).replaceAll("{words}", openWhenWords(letter));
  return { title: fill(title), body: fill(body) };
}

/**
 * The open-when letters a feeling surfaces: the partner's, readable, not opened yet, whose topic
 * lists that feeling; the oldest first (it has waited longest). `letters` are mailItems' letters.
 */
export function openWhenFor(feeling, letters = []) {
  if (!feeling) return [];
  return letters
    .filter((l) => l.kind === "open_when" && l.from === "partner" && !l.locked && !l.openedAt)
    .filter((l) => topicOf(l.whenKey)?.feelings.includes(feeling))
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}

/** Every unopened open-when letter for the reader, the ones the feeling surfaces first. */
export function openWhenShelf(letters = [], feeling = null) {
  const surfaced = new Set(openWhenFor(feeling, letters).map((l) => l.id));
  return letters
    .filter((l) => l.kind === "open_when" && l.from === "partner" && !l.locked && !l.openedAt)
    .map((l) => ({ ...l, surfaced: surfaced.has(l.id) }))
    .sort((a, b) => Number(b.surfaced) - Number(a.surfaced) || String(a.createdAt).localeCompare(String(b.createdAt)));
}

/**
 * A paragraph's lines for the opening's line-by-line reveal: its own line breaks, then its
 * sentences (each keeps its closing marks and the space after them).
 */
export function letterLines(paragraph) {
  return String(paragraph ?? "")
    .split(/\n/)
    .flatMap((line) => line.match(/[^.!?…]+(?:[.!?…]+["”’)]*\s*|$)|[.!?…]+\s*/g) ?? [line])
    .filter((line) => line.trim());
}

// ---------- a letter's body, cleaned ----------

const str = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const mediaRef = (value) => (typeof value === "string" && /^media:[0-9a-f-]{8,64}$/i.test(value) ? value : null);

/** Add-ins as a letter may carry them: unknown or broken ones dropped. */
export function cleanAddins(addins) {
  if (!addins || typeof addins !== "object") return {};
  const out = {};
  if (FLOWERS.some((f) => f.key === addins.flower)) out.flower = addins.flower;
  if (mediaRef(addins.photo)) out.photo = addins.photo;
  if (addins.song && typeof addins.song === "object" && /^https:\/\//.test(addins.song.url ?? "")) {
    out.song = { url: str(addins.song.url, 500), title: str(addins.song.title, 120) || null, artist: str(addins.song.artist, 120) || null, cover: /^https:\/\//.test(addins.song.cover ?? "") ? str(addins.song.cover, 500) : null };
  }
  if (addins.voice && typeof addins.voice === "object" && mediaRef(addins.voice.media)) {
    const seconds = Math.round(Number(addins.voice.seconds));
    out.voice = { media: addins.voice.media, seconds: Number.isFinite(seconds) ? Math.min(Math.max(seconds, 1), VOICE_MAX_SECONDS) : 1 };
  }
  return out;
}

/** A letter's sealed body from the writer's draft (what useSaveLetter sends). */
export function letterBody(draft = {}) {
  const kind = ["birthday", "open_when", "note"].includes(draft.kind) ? draft.kind : "note";
  const topic = kind === "open_when" ? topicOf(draft.whenKey) : null;
  const own = kind === "open_when" ? str(draft.openWhen, OPEN_WHEN_MAX) : "";
  const addins = cleanAddins(draft.addins);
  return {
    kind,
    title: str(draft.title, 80),
    text: str(draft.body ?? draft.text, 8000),
    ...(topic ? { whenKey: topic.key } : {}),
    ...(kind === "open_when" && (own || topic) ? { openWhen: own || topic.words } : {}),
    paper: paperOf(draft.paper),
    seal: sealOf(draft.seal),
    font: fontOf(draft.font),
    ...(Object.keys(addins).length ? { addins } : {}),
    ...(str(draft.signature, 40) ? { signature: str(draft.signature, 40) } : {}),
    ...dressed(draft),
  };
}
/** What only a paper since round 3 carries: how it's laid out, and its stickers. */
const dressed = (draft) => {
  const stickers = cleanStickers(draft.stickers);
  return { ...(draft.look === 2 ? { look: 2 } : {}), ...(stickers.length ? { stickers } : {}) };
};

/** A little note's sealed body from the writer's draft (what useSendNote sends). */
export function noteBody({ kind = "note", title, body, text = body, colour = null, paper = null, font = null, ...draft } = {}) {
  const own = NOTE_PAPERS.find((entry) => entry.key === paper);
  return {
    kind,
    title,
    text,
    ...(own ? { colour: own.colour, paper: own.key } : colour ? { colour: noteColourOf(colour) } : {}),
    ...(font ? { font: noteFontOf(font) } : {}),
    ...dressed(draft),
  };
}

// ---------- the sealing ritual ----------

/**
 * The writing ritual's steps: choose the paper, then the seal, write, add something small, then the
 * fold, the seal pressing down (a haptic), and the envelope flying off. `ritual(state, event)`
 * moves through them; the screen draws `state.step`. Plus papers and seals are offered to everyone
 * and counted (shared/limits.js), and only stop a send when the limits are on.
 */
export const RITUAL_STEPS = Object.freeze(["paper", "seal", "write", "addins", "fold", "press", "fly", "sent"]);
const CHOOSING = ["paper", "seal", "write", "addins"];

export function ritualStart(draft = {}) {
  return { step: "paper", draft: { kind: "note", paper: "cream", seal: "heart", font: "hand", addins: {}, ...draft }, error: null };
}

/** Whether a draft can be sealed: words in it, and an open-when letter knows when. */
export function sealable(draft) {
  if (!str(draft.title, 80) || !str(draft.body ?? draft.text, 8000)) return false;
  if (draft.kind === "open_when" && !topicOf(draft.whenKey) && !str(draft.openWhen, OPEN_WHEN_MAX)) return false;
  return true;
}

export function ritual(state, event) {
  const at = RITUAL_STEPS.indexOf(state.step);
  switch (event.type) {
    case "reset":
      // The sheet opens again: a new letter, or one to change.
      return event.state ?? ritualStart();
    case "set":
      return CHOOSING.includes(state.step) ? { ...state, draft: { ...state.draft, ...event.patch }, error: null } : state;
    case "addin": {
      if (!CHOOSING.includes(state.step)) return state;
      const addins = { ...state.draft.addins };
      if (event.value == null) delete addins[event.key];
      else addins[event.key] = event.value;
      return { ...state, draft: { ...state.draft, addins }, error: null };
    }
    case "next":
      if (state.step === "write" && !sealable(state.draft)) return { ...state, error: "words first ♡" };
      if (at < CHOOSING.length - 1) return { ...state, step: RITUAL_STEPS[at + 1], error: null };
      return state;
    case "back":
      return at > 0 && CHOOSING.includes(state.step) ? { ...state, step: RITUAL_STEPS[at - 1], error: null } : state;
    case "seal":
      // From any choosing step once it can be sealed: the fold begins.
      if (!CHOOSING.includes(state.step)) return state;
      if (!sealable(state.draft)) return { ...state, step: "write", error: "words first ♡" };
      return { ...state, step: "fold", error: null };
    case "folded":
      return state.step === "fold" ? { ...state, step: "press" } : state;
    case "pressed":
      return state.step === "press" ? { ...state, step: "fly" } : state;
    case "flown":
      return state.step === "fly" ? { ...state, step: "sent", id: event.id ?? state.id ?? null } : state;
    case "failed":
      // The send didn't go: back to the letter, nothing lost.
      return { ...state, step: "addins", error: event.message ?? "it didn’t send. try again ♡" };
    default:
      return state;
  }
}

// ---------- read receipts ----------

const dayShort = (date, tz) => dateFormat("en-GB", { weekday: "short", timeZone: tz }).format(date).toLowerCase();
// The clock as the phone has it (12 or 24 hours; shared/phoneUnits.js).
const time = (date, tz) => clockText(date, { timeZone: tz });

/**
 * The writer's receipt on a letter: "opened sat 9:02 ♡" (the day's short name within a week, else
 * "12 dec"), or "opened today 9:02 ♡". Null while it waits.
 */
export function openedLine(openedAt, { now = new Date(), tz } = {}) {
  if (!openedAt) return null;
  const at = new Date(openedAt);
  if (Number.isNaN(at.getTime())) return null;
  const sameDay = dateFormat("en-CA", { timeZone: tz }).format(at) === dateFormat("en-CA", { timeZone: tz }).format(now);
  const days = (now - at) / 86_400_000;
  const day = sameDay ? "today" : days < 6.5 ? dayShort(at, tz) : dateFormat("en-GB", { day: "numeric", month: "short", timeZone: tz }).format(at).toLowerCase();
  return `opened ${day} ${time(at, tz)} ♡`;
}

// ---------- tickets: scheduled notes ----------

/**
 * A ticket's countdown, in human units (CUTE-AND-CLEAN.md: no decimals): "in 3 min", "in 2 h",
 * "tomorrow", "in 4 days"; "any moment" in the last minute, and "sent" once it's out.
 */
export function countdown(at, now = new Date()) {
  const ms = new Date(at) - now;
  if (!Number.isFinite(ms)) return "";
  if (ms <= 0) return "sent";
  const min = Math.ceil(ms / 60_000);
  if (min <= 1) return "any moment";
  if (min < 60) return `in ${min} min`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `in ${hours} h`;
  const days = Math.round(hours / 24);
  return days === 1 ? "tomorrow" : `in ${days} days`;
}

/** A ticket's stub: the day ("today", "tomorrow", "mon") and the time ("8:00"). */
export function ticketStub(at, { now = new Date(), tz } = {}) {
  const when = new Date(at);
  const key = (d) => dateFormat("en-CA", { timeZone: tz }).format(d);
  const tomorrow = new Date(now.getTime() + 86_400_000);
  const day = key(when) === key(now) ? "today" : key(when) === key(tomorrow) ? "tomorrow" : dayShort(when, tz);
  return { day, time: time(when, tz) };
}

/** Whether a scheduled note can still be changed: it hasn't gone out yet (with a minute's margin). */
export const editable = (note, now = Date.now()) => Boolean(note?.at) && new Date(note.at).getTime() - now > 60_000;

// ---------- the keepsake letterbox ----------

const monthKey = (iso, tz) => dateFormat("en-CA", { year: "numeric", month: "2-digit", timeZone: tz }).format(new Date(iso)).slice(0, 7);
const monthName = (iso, tz) => dateFormat("en-GB", { month: "long", timeZone: tz }).format(new Date(iso)).toLowerCase();

/** A month's stamp on its envelopes: one small drawing per month of the year. */
export const STAMPS = Object.freeze(["snowflake", "heart", "tulip", "raindrop", "daisy", "sun", "shell", "peach", "leaf", "acorn", "moon", "star"]);
export const stampOf = (iso, tz) => STAMPS[Number(monthKey(iso, tz).slice(5, 7)) - 1] ?? STAMPS[0];

/**
 * Every letter kept, by year then month, newest first: `[{ year, months: [{ key, name, stamp,
 * letters }] }]`. Sealed (time-locked) letters wait until they open; the writer's own are kept too.
 */
export function letterbox(letters = [], { tz } = {}) {
  const kept = letters.filter((l) => l.createdAt && !(l.locked && l.from === "partner")).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const years = [];
  for (const letter of kept) {
    const key = monthKey(letter.createdAt, tz);
    const year = key.slice(0, 4);
    if (years.at(-1)?.year !== year) years.push({ year, months: [] });
    const months = years.at(-1).months;
    if (months.at(-1)?.key !== key) months.push({ key, name: monthName(letter.createdAt, tz), stamp: stampOf(letter.createdAt, tz), letters: [] });
    months.at(-1).letters.push(letter);
  }
  return years;
}

/** Folds a string for search: lower case, accents off, curly quotes straight, spaces squeezed. */
export const fold = (value) =>
  String(value ?? "")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[’‘]/g, "'")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/**
 * On-device search of the letterbox: every word of the query must appear in a letter's title, its
 * words, its open-when line, who wrote it or its month ("december", "2026"). The phone already holds
 * every letter open; nothing is asked of the server.
 */
export function searchLetters(letters = [], query = "", { names = {}, tz } = {}) {
  const words = fold(query).split(" ").filter(Boolean);
  if (!words.length) return [];
  return letters.filter((letter) => {
    if (letter.locked && letter.from === "partner") return false;
    const haystack = fold(
      [
        letter.title,
        letter.body,
        openWhenWords(letter),
        letter.from === "me" ? names.me : names.partner,
        letter.createdAt ? `${monthName(letter.createdAt, tz)} ${monthKey(letter.createdAt, tz).slice(0, 4)}` : "",
      ].join(" \n "),
    );
    return words.every((word) => haystack.includes(word));
  });
}

/**
 * "A year ago today, {name} wrote…": the letters written on this day of the month in an earlier
 * year, the most years ago first, each with how many years (`{ letter, years }`).
 */
export function anniversaries(letters = [], { now = new Date(), tz } = {}) {
  const day = (d) => dateFormat("en-CA", { timeZone: tz }).format(new Date(d));
  const today = day(now);
  const out = [];
  for (const letter of letters) {
    if (!letter.createdAt || (letter.locked && letter.from === "partner")) continue;
    const written = day(letter.createdAt);
    const years = Number(today.slice(0, 4)) - Number(written.slice(0, 4));
    if (years >= 1 && written.slice(5) === today.slice(5)) out.push({ letter, years });
  }
  return out.sort((a, b) => b.years - a.years);
}

/** The anniversary line: "a year ago today, mochi wrote…", "2 years ago today, you wrote…". */
export function anniversaryLine({ letter, years }, names = {}) {
  const who = letter.from === "me" ? "you" : names.partner || "your partner";
  return `${years === 1 ? "a year" : `${years} years`} ago today, ${who} wrote…`;
}

// ---------- the sticky board ----------

/**
 * The board's order on this phone: the saved order first (ids still on the board), then new notes,
 * newest first. `notes` are mailItems' notes (or sent notes), `saved` an array of ids.
 */
export function boardOrder(notes = [], saved = []) {
  const ids = new Set(notes.map((n) => n.id));
  const kept = (Array.isArray(saved) ? saved : []).filter((id) => ids.has(id));
  const placed = new Set(kept);
  const fresh = notes.filter((n) => !placed.has(n.id)).sort((a, b) => String(b.at).localeCompare(String(a.at))).map((n) => n.id);
  return [...fresh, ...kept];
}

/** Moves one id to a new place in an order (dragging a sticky note). */
export function moveTo(order = [], id, place) {
  const from = order.indexOf(id);
  if (from < 0) return order;
  const rest = order.filter((x) => x !== id);
  const to = Math.max(0, Math.min(rest.length, Math.round(place)));
  return [...rest.slice(0, to), id, ...rest.slice(to)];
}

/** A sticky note's small tilt on the board, steady for its id (±2°, CUTE-AND-CLEAN.md). */
export function tiltOf(id) {
  let h = 0;
  for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return ((Math.abs(h) % 9) - 4) / 2;
}
