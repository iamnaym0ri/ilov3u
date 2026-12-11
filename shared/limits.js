// Free and paid limits, counted in one place (phase 4a). The app counts them from the core's items
// (the server can't tell a letter from a note, or see a letter's paper). One switch turns gating on
// (`LIMITS_ON`, phase 4b): it's off, so nothing is gated and `blocked` is always empty.
//
//   lockedLetters  letters this person sealed that haven't opened yet (a date still ahead)
//   jarNotes       notes this person has in their partner's jar
//   papers         the letter papers this person's letters use
//   namedSignals   signals this person named (phase 5a, M5: a name, an emoji, a bundled sound); the
//                  seven defaults don't count. Paid: unlimited, with their own art and sounds (phase 8).

import { ANIMATIONS, BACKGROUNDS, COLOURS, FONTS, FRAMES } from "./shrine.js";

export const FREE_LIMITS = Object.freeze({ lockedLetters: 3, jarNotes: 30, papers: 2, namedSignals: 3 });
/** Named signals per person (M5): free 3, paid unlimited. Counted, not gated, while `LIMITS_ON` is off. */
export const SIGNAL_LIMITS = Object.freeze({ free: FREE_LIMITS.namedSignals, paid: Infinity });

/** The single free/paid switch. Off: every limit is counted, none stops anything. */
export const LIMITS_ON = false;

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
  };
  const over = Object.fromEntries(Object.keys(limits).map((key) => [key, (counts[key] ?? 0) > limits[key]]));
  const blocked = on ? Object.keys(over).filter((key) => over[key]) : [];
  return { counts, limits, over, blocked };
}

// ---------- The shrine and chat looks (phase 5b, MIGRATION-MAP section 4) ----------
// Counted from what the page folds out of the core's items (shared/shrine.js `foldShrine`, the chat's
// `look` item); like everything here, counted and never gated while `LIMITS_ON` is off.
//
//   Shrine, free: names, one hero photo in 3 frames, 12 pins, one song, 3 backgrounds, the bio,
//                 reactions and notices. Paid: every frame and background, animations, fonts and
//                 colours, unlimited pins, a playlist, decoration packs.
//   Chat looks, free: 4 themes and every bubble. Paid: the full theme editor, photo wallpapers,
//                 fonts and sounds.

export const SHRINE_LIMITS = Object.freeze({ pins: 12, songs: 1, frames: 3, backgrounds: 3 });
const isFree = (list, key) => Boolean(list.find((item) => item.key === key)?.free);

/**
 * The shrine (`foldShrine`'s result) against the free plan: `{ counts, limits, over, blocked }`.
 * `over.pins`/`over.songs` once past 12 and 1; `over.frame`, `over.background`, `over.font`,
 * `over.colour`, `over.animation` when a paid one is in use. `blocked` stays empty while off.
 */
export function countShrine(shrine, { on = LIMITS_ON, paid = false } = {}) {
  const counts = { pins: shrine?.pins?.length ?? 0, songs: shrine?.songs?.length ?? 0 };
  const look = shrine?.look ?? {};
  const over = paid
    ? { pins: false, songs: false, frame: false, background: false, font: false, colour: false, animation: false }
    : {
        pins: counts.pins > SHRINE_LIMITS.pins,
        songs: counts.songs > SHRINE_LIMITS.songs,
        frame: Boolean(shrine?.hero) && !isFree(FRAMES, shrine.hero.frame),
        background: Boolean(look.background) && !isFree(BACKGROUNDS, look.background),
        font: Boolean(look.font) && !isFree(FONTS, look.font),
        colour: Boolean(look.colour) && !isFree(COLOURS, look.colour),
        animation: Boolean(look.animation) && !isFree(ANIMATIONS, look.animation),
      };
  const blocked = on ? Object.keys(over).filter((key) => over[key]) : [];
  return { counts, limits: SHRINE_LIMITS, over, blocked };
}

/** Chat looks: the free themes, and the paid parts of a look. */
export const LOOK_LIMITS = Object.freeze({ themes: Object.freeze(["lilac", "white", "cream", "dark"]), font: "default", sound: "default" });

/**
 * One person's chat look (`{ theme, bubble, font, sound, background, wallpaper, custom }`) against
 * the free plan: `{ over, blocked }`, `over.theme` for a theme past the free four, `over.editor`
 * for the full theme editor's own colours, `over.wallpaper` for a photo wallpaper, `over.font`,
 * `over.sound`. Bubbles are all free.
 */
export function countLook(look = {}, { on = LIMITS_ON, paid = false } = {}) {
  const over = paid
    ? { theme: false, editor: false, wallpaper: false, font: false, sound: false }
    : {
        theme: Boolean(look.theme) && look.theme !== "custom" && !LOOK_LIMITS.themes.includes(look.theme),
        editor: look.theme === "custom",
        wallpaper: look.background === "photo" && Boolean(look.wallpaper),
        font: Boolean(look.font) && look.font !== LOOK_LIMITS.font,
        sound: Boolean(look.sound) && look.sound !== LOOK_LIMITS.sound,
      };
  const blocked = on ? Object.keys(over).filter((key) => over[key]) : [];
  return { over, blocked };
}
