// Free and paid limits, counted in one place (phase 4a). The app counts them from the core's items
// (the server can't tell a letter from a note, or see a letter's paper). One switch turns gating on
// (`LIMITS_ON`, phase 4b): it's off, so nothing is gated and `blocked` is always empty.
//
//   lockedLetters  letters this person sealed that haven't opened yet (a date still ahead)
//   jarNotes       notes this person has in their partner's jar
//   papers         the letter papers this person's letters use
//   openWhen       open-when letters in the space, both of theirs (2l: free 2 per couple; plus: more)
//   namedSignals   signals this person made (phase 5a, M5: a name, an emoji, a bundled sound); the
//                  seven defaults don't count. With plus only, seven each (the owner, 28 Dec).

import { ANIMATIONS, BACKGROUNDS, CANDLES, COLOURS, EFFECTS, FONTS, FRAMES, OFFERINGS, PIN_ABOUT, PIN_TYPES } from "./shrine.js";
import { LETTER_FONTS, LETTER_STICKERS, NOTE_FONTS, NOTE_PAPERS, NOTE_STICKERS, OPEN_WHEN_FREE, PAPERS, SEALS, fontOf, noteFontOf, notePaperOf } from "./letters.js";

export const FREE_LIMITS = Object.freeze({ lockedLetters: 3, jarNotes: 30, papers: 3, namedSignals: 0, openWhen: OPEN_WHEN_FREE });
/** Signals of one's own, per person: none free, seven with plus. Everybody has seven while `LIMITS_ON` is off. */
export const SIGNAL_LIMITS = Object.freeze({ free: FREE_LIMITS.namedSignals, paid: 7 });

/* global __ILOV3U_PLUS_TEST__ */
// lists/83 (request 408): both switches are off everywhere (production, TestFlight, the website, the server),
// except the simulator's plus run: a development build made with ILOV3U_PLUS_TEST=1 (vite.config.js),
// with the local StoreKit file. A production build can't turn them on.
const PLUS_TEST = typeof __ILOV3U_PLUS_TEST__ !== "undefined" && __ILOV3U_PLUS_TEST__ === true;

/** The single free/paid switch. Off: every limit is counted, none stops anything. */
export const LIMITS_ON = PLUS_TEST;

/**
 * Whether ilov3u plus is offered at all (#381). Off, the word "plus" shows nowhere in the app: no
 * badge or sparkle on a choice, no "with plus" for VoiceOver, no line about it, no settings entry.
 * Gating needs it: `LIMITS_ON` can't be on while this is off (scripts/test-no-plus.mjs).
 */
export const PLUS_ON = PLUS_TEST;

/** Mending a streak (round 7, the owner): two free ones for the two of them, ever. */
export const FREE_MENDS = 2;
/**
 * Whether a third one can be bought. Off: after the two free ones the sheet says so, with no price and no button. It must
 * never be on before selling is set up (the consumable in shared/plus.js, in the App Store and in RevenueCat).
 */
export const MENDS_FOR_SALE = PLUS_TEST;

// Storage, per space (MIGRATION-MAP decision M4; phase 4c): the sealed bytes the server stores for
// the two of them. The server counts it (server/lib/mediaObjects.js storageUse, GET /media/usage),
// since it knows each object's size; like the rest, it's counted and never gated while
// `LIMITS_ON` is off.
const GB = 1024 ** 3;
export const STORAGE_LIMITS = Object.freeze({ free: 1 * GB, paid: 20 * GB });

/** `bytes` stored against a plan's limit: `{ bytes, limit, over, blocked }` (blocked: never while the switch is off). */
export function countStorage(bytes, { paid = false, on = LIMITS_ON } = {}) {
  const limit = paid ? STORAGE_LIMITS.paid : STORAGE_LIMITS.free;
  const over = bytes > limit;
  return { bytes, limit, over, blocked: on && over };
}

/**
 * A file up to this size always goes up, however full it is: thumbnails, voice notes (two minutes are under 3 MB),
 * stickers, drawings, faces, a photo on the shrine. The server only sees a size, never what a file is, so this is its
 * whole rule for "small": it holds films and very big pictures, and the app asks before every other photo (src/world/plus/room.jsx).
 */
export const SMALL_FILE = 3 * 1024 * 1024;
/** What went up this lately doesn't count against the next file: the rest of an album, a letter's second film. */
export const UNDER_WAY_MS = 10 * 60 * 1000;
/** …but no further past the limit than this. */
export const UNDER_WAY_ROOM = 1 * GB;

/**
 * May a file of `size` sealed bytes start going up? `settled`: what is stored for the two of them from before the last
 * ten minutes; `all`: everything. Reading, showing and deleting never ask this.
 */
export function mayStore(size, { settled, all = settled, paid = false, on = LIMITS_ON }) {
  if (!on || size <= SMALL_FILE) return true;
  const { limit } = countStorage(all, { paid, on });
  return settled <= limit && all <= limit + UNDER_WAY_ROOM;
}

/** From this share on, settings say how full it is. */
export const NEARLY_FULL = 0.8;
/** "8.2 MB", "860 MB", "1.4 GB": always rounded down, so it never says full too early. */
export function sizeWords(bytes) {
  const mb = Math.max(0, Number(bytes) || 0) / 1024 ** 2;
  if (mb < 1024) return `${mb >= 10 ? Math.floor(mb) : Math.floor(mb * 10) / 10} MB`;
  return `${Math.floor((mb / 1024) * 10) / 10} GB`;
}

const alive = (item) => item && item.state !== "deleted" && item.state !== "viewed";
const bodyOf = (item) => (item?.body && typeof item.body === "object" ? item.body : {});

/**
 * Counts `items` (the core's, `{ kind, mine, state, visibleAt (seconds), body }`) against `limits`:
 * `{ counts, limits, over, blocked }`, `over[key]` true once a count passes its limit, and `blocked`
 * the keys that would stop a send: none while the switch (`on`, default `LIMITS_ON`) is off.
 */
export function countLimits(items = [], { now = Date.now(), limits = FREE_LIMITS, on = LIMITS_ON } = {}) {
  const mine = items.filter((item) => alive(item) && item.mine);
  const letters = mine.filter((item) => item.kind === "letter");
  const seconds = now / 1000;
  const counts = {
    lockedLetters: letters.filter((item) => item.visibleAt && item.visibleAt > seconds).length,
    jarNotes: mine.filter((item) => item.kind === "jar").length,
    papers: new Set(letters.map((item) => bodyOf(item).paper ?? "plain")).size,
    namedSignals: mine.filter((item) => item.kind === "signal_kind").length,
    // Per couple: the partner's open-when letters count too (the reader's phone holds them open).
    openWhen: items.filter((item) => alive(item) && item.kind === "letter" && bodyOf(item).kind === "open_when").length,
  };
  const over = Object.fromEntries(Object.keys(limits).map((key) => [key, (counts[key] ?? 0) > limits[key]]));
  const blocked = on ? Object.keys(over).filter((key) => over[key]) : [];
  return { counts, limits, over, blocked };
}

// ---------- The shrine and chat looks (phase 5b, MIGRATION-MAP section 4) ----------
// Counted from what the page folds out of the core's items (shared/shrine.js `foldShrine`, the chat's
// `look` item); like everything here, counted and never gated while `LIMITS_ON` is off.
//
//   Shrine, free: names, one hero photo in 3 frames, 8 pins of any kind, one song, 3 backgrounds, the
//                 bio, reactions and notices. Paid: every frame and background, animations, fonts and
//                 colours, 40 pins, every gift.
//   Chat looks, free (owner/FREE-AND-PLUS.md): 4 themes, 3 bubble designs, 2 typing styles, 3
//                 backgrounds, 3 fonts and the default sound. Paid: every other theme, bubble,
//                 typing style and background (the ported ones and the new handmade ones), the full theme
//                 editor, photo wallpapers, fonts and sounds. LOOK_LIMITS below is the one config:
//                 the chat's lists (src/world/chat/theme/list.js) take their `free` marks from it.

export const SHRINE_LIMITS = Object.freeze({
  // Every kind of pin is free (29 Dec); plus has more room for them.
  pins: 8,
  paidPins: 40,
  pinTypes: Object.freeze([...new Set(["reasons", "favourites", "cheer", "photo", ...PIN_ABOUT, ...PIN_TYPES])]),
  songs: 1,
  frames: 3,
  backgrounds: 3,
  // lists/71: the default font and 2 more.
  fonts: 3,
  // lists/72: one candle a day (plus: colours and scents), a flower and a note (plus: the rest).
  candlesPerDay: 1,
});
const isFree = (list, key) => Boolean(list.find((item) => item.key === key)?.free);
/** A pin's type for the free list: its `about`, or "photo" for a polaroid. */
const pinKind = (pin) => pin?.about ?? (pin?.type === "photo" ? "photo" : pin?.type);

/**
 * One shrine (`foldShrine`'s result, a person's: lists/72) against the free plan: `{ counts, limits,
 * over, blocked }`. `over.pins` past the free slots, `over.pinTypes` with a plus pin type on the
 * board, `over.songs` past 1, `over.candles` past one candle today, `over.offerings` with a plus
 * offering out; `over.frame`, `over.background`, `over.font`, `over.colour`, `over.animation` when a
 * paid one is in use. `blocked` stays empty while off.
 */
export function countShrine(shrine, { on = LIMITS_ON, paid = false } = {}) {
  const pins = shrine?.pins ?? [];
  const counts = {
    pins: pins.length,
    songs: shrine?.songs?.length ?? 0,
    candlesToday: shrine?.ledge?.litToday ?? 0,
    offerings: shrine?.ledge?.offerings?.length ?? 0,
  };
  const look = shrine?.look ?? {};
  const over = paid
    ? { pins: counts.pins > SHRINE_LIMITS.paidPins, pinTypes: false, songs: false, candles: false, offerings: false, frame: false, background: false, font: false, colour: false, animation: false }
    : {
        pins: counts.pins > SHRINE_LIMITS.pins,
        pinTypes: pins.some((pin) => !SHRINE_LIMITS.pinTypes.includes(pinKind(pin))),
        songs: counts.songs > SHRINE_LIMITS.songs,
        candles: counts.candlesToday > SHRINE_LIMITS.candlesPerDay || (shrine?.ledge?.candles ?? []).some((c) => !isFree(CANDLES, c.candle)),
        offerings: (shrine?.ledge?.offerings ?? []).some((o) => !isFree(OFFERINGS, o.offering)),
        frame: Boolean(shrine?.hero) && !isFree(FRAMES, shrine.hero.frame),
        background: Boolean(look.background) && !isFree(BACKGROUNDS, look.background),
        font: Boolean(look.font) && !isFree(FONTS, look.font),
        colour: Boolean(look.colour) && !isFree(COLOURS, look.colour),
        animation: Boolean(look.animation) && !isFree(ANIMATIONS, look.animation),
      };
  const blocked = on ? Object.keys(over).filter((key) => over[key]) : [];
  return { counts, limits: SHRINE_LIMITS, over, blocked };
}

/**
 * Whether one more of `what` fits the free plan on this shrine (the editor's plus badge): a pin of
 * `type`, a candle (`candle` colour) or an offering (`offering`), a frame, a font or a backdrop. True
 * for everything while `on` is false, as everywhere here: the badge shows, nothing stops.
 */
export function shrineAllows(shrine, what, key = null, { on = LIMITS_ON, paid = false } = {}) {
  if (!on || paid) return true;
  const counts = countShrine(shrine, { on: false }).counts;
  if (what === "pin") return counts.pins < SHRINE_LIMITS.pins && (key == null || SHRINE_LIMITS.pinTypes.includes(key));
  if (what === "candle") return counts.candlesToday < SHRINE_LIMITS.candlesPerDay && (key == null || isFree(CANDLES, key));
  if (what === "offering") return isFree(OFFERINGS, key);
  if (what === "frame") return isFree(FRAMES, key);
  if (what === "font") return isFree(FONTS, key);
  if (what === "background") return isFree(BACKGROUNDS, key);
  if (what === "colour" || what === "effect" || what === "animation") return shrineFree(what, key);
  return true;
}

/** The plus badge's question without the switch: is `key` in `what`'s free list? */
export function shrineFree(what, key) {
  if (what === "pin") return SHRINE_LIMITS.pinTypes.includes(key);
  const list = { candle: CANDLES, offering: OFFERINGS, frame: FRAMES, font: FONTS, background: BACKGROUNDS, colour: COLOURS, effect: EFFECTS, animation: ANIMATIONS }[what];
  return list ? isFree(list, key) : true;
}

/**
 * Chat looks: what the free plan has, by key (lists/68; the counts are final once the owner
 * confirms them). "plain" (no background at all) and "quiet" (no sound) are never paid, and aren't
 * counted among the free ones.
 */
export const LOOK_LIMITS = Object.freeze({
  themes: Object.freeze(["lilac", "white", "cream", "dark"]),
  bubbles: Object.freeze(["lilac", "paper", "cloud"]),
  typing: Object.freeze(["hearts", "dots"]),
  backgrounds: Object.freeze(["theme", "hearts", "clouds"]),
  font: Object.freeze(["default", "rounded", "handwritten"]),
  sound: "default",
});
/** Whether a chat look's choice is in the free plan: `kind` is "themes", "bubbles", "typing", "backgrounds", "font" or "sound". */
export function freeLook(kind, key) {
  if ((kind === "backgrounds" && key === "plain") || (kind === "sound" && key === "none")) return true;
  const free = LOOK_LIMITS[kind];
  return Array.isArray(free) ? free.includes(key) : free === key;
}

/**
 * One person's chat look (`{ theme, bubble, typing, font, sound, background, wallpaper, custom }`)
 * against the free plan: `{ over, blocked }`, `over.theme` for a theme past the free four,
 * `over.editor` for the full theme editor's own colours, `over.bubble` and `over.typing` past the
 * free three and two, `over.background` for a paid pattern, `over.wallpaper` for a photo wallpaper,
 * `over.font`, `over.sound`.
 */
export function countLook(look = {}, { on = LIMITS_ON, paid = false } = {}) {
  const over = paid
    ? { theme: false, editor: false, bubble: false, typing: false, background: false, wallpaper: false, font: false, sound: false }
    : {
        theme: Boolean(look.theme) && look.theme !== "custom" && !freeLook("themes", look.theme),
        editor: look.theme === "custom",
        bubble: Boolean(look.bubble) && !freeLook("bubbles", look.bubble),
        typing: Boolean(look.typing) && !freeLook("typing", look.typing),
        background: Boolean(look.background) && look.background !== "photo" && !freeLook("backgrounds", look.background),
        wallpaper: look.background === "photo" && Boolean(look.wallpaper),
        font: Boolean(look.font) && !freeLook("font", look.font),
        sound: Boolean(look.sound) && !freeLook("sound", look.sound),
      };
  const blocked = on ? Object.keys(over).filter((key) => over[key]) : [];
  return { over, blocked };
}

/** May this chat-look change be saved? Off, or with plus, every one; else only the free plan's. */
const LOOK_KINDS = Object.freeze({ theme: "themes", bubble: "bubbles", typing: "typing", background: "backgrounds", font: "font", sound: "sound" });
export function lookAllowed(change = {}, { on = LIMITS_ON, paid = false } = {}) {
  if (!on || paid) return true;
  if (change.theme === "custom" || change.background === "photo") return false;
  return Object.entries(LOOK_KINDS).every(([field, kind]) => change[field] == null || freeLook(kind, change[field]));
}

// ---------- Games (phase 7a, MIGRATION-MAP decision M3) ----------
// Every game is free to play, in full. Paid would add piece and board skins, the extra modes below
// and history beyond 30 days; like everything here, counted and never gated while `LIMITS_ON` is off.
//
//   modes    each two-player game's start option and the free choice: the bigger pond, the 4×4
//            garden and the race are free; the little pond, the 5×5 garden and the trial are extra
//   skins    none yet; a skin a game adds later is extra unless it's listed in `freeSkins`
//   history  finished matches and solo bests older than 30 days

export const GAME_LIMITS = Object.freeze({
  historyDays: 30,
  modes: Object.freeze({
    "paper-boats": Object.freeze({ option: "pond", free: "big" }),
    "letter-garden": Object.freeze({ option: "size", free: 4 }),
    "one-in-common": Object.freeze({ option: "mode", free: "race" }),
    // Phase 7b's made games: the bigger puzzle and the faster shuffles are the extras (counted, open).
    "us-in-pieces": Object.freeze({ option: "n", free: Object.freeze([3, 4]) }),
    "teacup-shuffle": Object.freeze({ option: "pace", free: "gentle" }),
  }),
  freeSkins: Object.freeze([]),
});
const DAY_MS = 86_400_000;

/**
 * One game against the free plan: `{ counts, over, blocked }`. `options` are a match's start options
 * (an extra mode is `over.mode`), `skin` the one in use (`over.skin` unless free), `history` the
 * finished matches' ISO times (`counts.pastHistory` older than 30 days, `over.history` if any).
 * `blocked` stays empty while the switch is off: every game, mode, skin and match stays open.
 */
export function countGame(game, { options = {}, skin = null, history = [] } = {}, { now = Date.now(), on = LIMITS_ON, paid = false } = {}) {
  const mode = GAME_LIMITS.modes[game];
  const chosen = mode ? options?.[mode.option] : undefined;
  const cutoff = now - GAME_LIMITS.historyDays * DAY_MS;
  const counts = { pastHistory: history.filter((at) => Date.parse(at) < cutoff).length };
  const over = paid
    ? { mode: false, skin: false, history: false }
    : {
        mode: Boolean(mode) && chosen != null && ![].concat(mode.free).some((free) => String(free) === String(chosen)),
        skin: Boolean(skin) && !GAME_LIMITS.freeSkins.includes(skin),
        history: counts.pastHistory > 0,
      };
  const blocked = on ? Object.keys(over).filter((key) => over[key]) : [];
  return { counts, over, blocked };
}


// ---------- a letter's paper, seal and handwriting (2l) ----------
// Free: three papers, three seals and the first three handwritings (their `free` flags, shared/letters.js).
// Plus: every paper, seal, handwriting and sticker. Everything can be tried on; like the rest, nothing stops
// a letter while `LIMITS_ON` is off.

const isFreeKey = (list, key) => Boolean(list.find((entry) => entry.key === key)?.free);

/**
 * A letter draft (`{ kind, paper, seal, font }`) and the space's items against the free plan:
 * `{ plus, over, blocked }`. `plus` lists the plus choices in it ("paper", "seal", "font"); `over`
 * adds `openWhen` when a new open-when letter would pass the couple's free two, and `lockedLetters`
 * when a new dated one would pass three.
 */
export function gateLetter(draft = {}, items = [], { on = LIMITS_ON, paid = false, now = Date.now(), isNew = true } = {}) {
  const plus = [
    !isFreeKey(PAPERS, draft.paper ?? "cream") && "paper",
    !isFreeKey(SEALS, draft.seal ?? "heart") && "seal",
    !isFreeKey(LETTER_FONTS, fontOf(draft.font)) && "font",
  ].filter(Boolean);
  const { counts } = countLimits(items, { now, on: false });
  const adds = isNew ? 1 : 0;
  const over = paid
    ? { openWhen: false, lockedLetters: false, choices: false }
    : {
        openWhen: draft.kind === "open_when" && counts.openWhen + adds > FREE_LIMITS.openWhen,
        lockedLetters: Boolean(draft.unlockAt && Date.parse(draft.unlockAt) > now) && counts.lockedLetters + adds > FREE_LIMITS.lockedLetters,
        choices: plus.length > 0,
      };
  const blocked = on ? Object.keys(over).filter((key) => over[key]) : [];
  return { plus: paid ? [] : plus, over, blocked };
}

const freeSticker = (groups, sticker) => groups.some((group) => group.free && group.items.includes(sticker?.key ?? sticker?.k ?? sticker));
/**
 * The plus choices in a letter's or a little note's look (`what`: "letter" | "note") that weren't in it `before`: what
 * somebody already sent or saved stays theirs, also after plus. ["paper", "seal", "font", "stickers"], or [].
 */
export function newPlus(what, draft = {}, before = null) {
  const note = what === "note";
  const [papers, fonts, groups] = note ? [NOTE_PAPERS, NOTE_FONTS, NOTE_STICKERS] : [PAPERS, LETTER_FONTS, LETTER_STICKERS];
  const paper = (d) => (note ? notePaperOf(d?.paper, d?.colour) : (d?.paper ?? "cream"));
  const font = (d) => (note ? noteFontOf(d?.font) : fontOf(d?.font));
  const had = new Set((before?.stickers ?? []).map((s) => s.key ?? s.k ?? s));
  return [
    !isFreeKey(papers, paper(draft)) && !(before && paper(before) === paper(draft)) && "paper",
    !note && !isFreeKey(SEALS, draft.seal ?? "heart") && !(before && before.seal === draft.seal) && "seal",
    !isFreeKey(fonts, font(draft)) && !(before && font(before) === font(draft)) && "font",
    (draft.stickers ?? []).some((s) => !freeSticker(groups, s) && !had.has(s.key ?? s.k ?? s)) && "stickers",
  ].filter(Boolean);
}

// ---------- signals and candles (lists/83, PROPOSAL section 2) ----------

/**
 * The everyday signals, free and as often as anyone likes (the owner, 28 Dec: the neutral ones). "thinking of you" is one
 * of them: it's what the widget, the icon's quick action and a notification's button send.
 */
export const FREE_SIGNALS = Object.freeze(["thinking", "hug", "night", "eat"]);

/**
 * May this person send signal `key`? Answering in kind is always free (lists/78), so is a comfort signal (lists/77), and
 * with plus everything is. Whatever comes from the other one always shows. A signal of their own: `mayMakeSignal`.
 */
export function signalAllowed(key, { answering = false, comfort = false, on = LIMITS_ON, paid = false } = {}) {
  return !on || paid || answering || comfort || FREE_SIGNALS.includes(key);
}
/** May this person make another signal, with `mine` of their own already? "yes", "plus" (it takes plus) or "full". */
export function mayMakeSignal({ mine = 0, on = LIMITS_ON, paid = false } = {}) {
  if (on && !paid) return "plus";
  return mine >= SIGNAL_LIMITS.paid ? "full" : "yes";
}

/**
 * The candle a day (SHRINE_LIMITS.candlesPerDay), wherever it's lit: the ledge, or "light one back" on
 * the lock screen (ios/App/Shared/Core.swift reads the same day, written by the app and by itself).
 * `candleDay`: the day (YYYY-MM-DD) this person last lit one; `today`: theirs.
 */
export function candleAllowed({ candleDay = null, today, on = LIMITS_ON, paid = false } = {}) {
  return !on || paid || candleDay !== today;
}

// Request 409: the couple-made emoji's room (6 free, 50 with plus; 50 for everyone while the limits are off).
export { EMOJI_FREE, EMOJI_PLUS, emojiAllowed, emojiLimit } from "./emoji.js";
