// The chat's look: whole-chat themes, bubble designs, backgrounds, fonts and sounds, each person's
// own (their sealed `look` item, src/lib/chatLook.js; phase 5b). Plain data and functions only, so
// tests can read it (scripts/test-chat-themes.mjs); ./index.js adds the stylesheets. `free` marks
// what the free plan has, taken from the one config (shared/limits.js LOOK_LIMITS, lists/68); the
// limits module counts the rest, and nothing is stopped while LIMITS_ON is off. `fresh` marks the
// handmade looks ilov3u added (lists/68): seven themes, six bubbles, three typing styles.
import { WALLPAPERS, wallpaperUrl } from "../wallpapers.js";
import { freeLook } from "../../../../shared/limits.js";

/** Each item's `free`, from LOOK_LIMITS. */
const priced = (kind, list) => Object.freeze(list.map((item) => Object.freeze({ ...item, free: freeLook(kind, item.key) })));

/** Whole-chat themes: [key, name, what it's like, three colours for its chip]. The first one's key stays
 *  "lilac" (people's saved looks name it), though since setup 2j it is the pink v3 palette. */
export const THEMES = priced("themes", [
  { key: "lilac", label: "ilov3u", note: "the original", swatch: ["#fff8f3", "#c32344", "#ffffff"] },
  { key: "white", label: "pure white", note: "clean & bright", swatch: ["#ffffff", "#6e46a0", "#f1f0f4"] },
  { key: "cream", label: "cream", note: "warm paper", swatch: ["#faf3e6", "#ecd5b5", "#95583a"] },
  { key: "dark", label: "dark", note: "easy at night", swatch: ["#15121a", "#6a478c", "#27222f"] },
  { key: "love", label: "love", note: "all heart", swatch: ["#fff0f4", "#c42a60", "#ffd9e5"] },
  { key: "sky", label: "cloudy sky", note: "soft blue", swatch: ["#eef4fd", "#376aae", "#ffffff"] },
  { key: "gingham", label: "picnic gingham", note: "a soft red check", swatch: ["#fff6f6", "#b3283f", "#ffffff"], fresh: true },
  { key: "letter", label: "letter paper", note: "ruled lines, blue ink", swatch: ["#f9f7f1", "#2f5a8f", "#fffdf8"], fresh: true },
  { key: "crochet", label: "crochet blanket", note: "rose wool & little dots", swatch: ["#fbf5ec", "#a8456a", "#fffaf3"], fresh: true },
  { key: "linen", label: "linen & thread", note: "oat weave, terracotta", swatch: ["#f4efe6", "#a24f34", "#fbf8f2"], fresh: true },
  { key: "pressed", label: "pressed flowers", note: "petals in a book", swatch: ["#faf6f1", "#8c3f5e", "#fffcf8"], fresh: true },
  { key: "denim", label: "denim & stitches", note: "soft blue, orange thread", swatch: ["#edf1f7", "#2e4a78", "#ffffff"], fresh: true },
  { key: "quilt", label: "night quilt", note: "stitched stars, for late", swatch: ["#171e2c", "#f1b4c9", "#252d40"], fresh: true },
]);

/** Bubble designs: each person's own (their messages look this way on both phones). */
export const BUBBLES = priced("bubbles", [
  { key: "lilac", label: "soft & round" },
  { key: "paper", label: "paper notes" },
  { key: "pixel", label: "pixel retro" },
  { key: "kawaii", label: "sparkly kawaii" },
  { key: "cat", label: "kitty" },
  { key: "flowers", label: "flowers" },
  { key: "fairy", label: "fairy dust" },
  { key: "gothic", label: "dark & gothic" },
  { key: "lovey", label: "lovey-dovey" },
  { key: "cloud", label: "fluffy cloud" },
  { key: "stamp", label: "love stamp" },
  { key: "ribbon", label: "ribbon bow" },
  { key: "melody", label: "melody" },
  { key: "jelly", label: "glossy jelly" },
  { key: "stitched", label: "stitched felt", fresh: true },
  { key: "crochet", label: "crochet trim", fresh: true },
  { key: "airmail", label: "airmail", fresh: true },
  { key: "lace", label: "lace doily", fresh: true },
  { key: "buttons", label: "sewn buttons", fresh: true },
  { key: "gingham", label: "gingham", fresh: true },
]);

/** Backgrounds. "theme" follows whichever theme is on. */
export const BACKGROUNDS = priced("backgrounds", [
  { key: "theme", label: "the theme's own" },
  { key: "plain", label: "plain" },
  { key: "petals", label: "pink petals" },
  { key: "hearts", label: "little hearts" },
  { key: "clouds", label: "clouds" },
  { key: "notebook", label: "notebook" },
  { key: "night", label: "night sky" },
  ...Object.entries(WALLPAPERS).map(([key, wallpaper]) => ({ key, label: wallpaper.label, wallpaper: true })),
]);

export const TYPING = priced("typing", [
  { key: "hearts", label: "hearts" },
  { key: "pencil", label: "pencil scribble" },
  { key: "dots", label: "classic dots" },
  { key: "bunny", label: "bunny hop" },
  { key: "paws", label: "kitty paws" },
  { key: "notes", label: "humming" },
  { key: "stars", label: "twinkle stars" },
  { key: "boba", label: "bubble tea" },
  { key: "yarn", label: "ball of yarn", fresh: true },
  { key: "envelope", label: "a little letter", fresh: true },
  { key: "stitch", label: "running stitch", fresh: true },
]);

/** Fonts for the messages (each ships with the app: src/styles/fonts.css, japanese-fonts.css). */
export const CHAT_FONTS = priced("font", [
  { key: "default", label: "classic" },
  { key: "rounded", label: "rounded" },
  { key: "handwritten", label: "handwritten" },
  { key: "pixel", label: "pixel" },
]);

/**
 * request 445 A6: the name at the top of the chat. "roundhand" (iOS's own Snell Roundhand, heavier: a
 * cursive that's easy to read) unless they choose another; Allura is the fancy one it used to be.
 */
export const HEADER_FONTS = Object.freeze([
  { key: "roundhand", label: "soft cursive" },
  { key: "swirly", label: "swirly" },
  { key: "handwritten", label: "handwritten" },
  { key: "notes", label: "notebook" },
  { key: "rounded", label: "rounded" },
]);

/** The little sound a message from them makes while the chat is open (drawn by ./sounds.js). */
export const SOUNDS = priced("sound", [
  { key: "default", label: "soft pop" },
  { key: "chime", label: "chime" },
  { key: "bubble", label: "bubble" },
  { key: "kiss", label: "kiss" },
  { key: "bell", label: "little bell" },
  { key: "none", label: "quiet" },
]);

/** A theme of their own colours (the paid theme editor): the chat's paper, their bubbles and the other's. */
export const CUSTOM_DEFAULTS = { paper: "#fff8f3", mine: "#ffe1e1", theirs: "#ffffff" };
const HEX = /^#[0-9a-f]{6}$/i;
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** Ink that reads on `hex`: the palette's plum on light colours, its pink-white on dark ones. */
export const inkOn = (hex) => (luminance(hex) > 0.36 ? "#4e1b38" : "#fff2f8");
/** The custom colours, kept to six-digit hex. */
export function customColours(custom) {
  const out = { ...CUSTOM_DEFAULTS };
  for (const key of Object.keys(CUSTOM_DEFAULTS)) if (HEX.test(custom?.[key] ?? "")) out[key] = custom[key].toLowerCase();
  return out;
}
/** The --chat-* colours a custom theme sets over the first (palette) one. */
export function customStyle(custom) {
  const { paper, mine, theirs } = customColours(custom);
  const ink = inkOn(paper);
  return {
    "--chat-bg": paper,
    "--chat-backdrop": paper,
    "--chat-ink": ink,
    "--chat-meta": ink,
    "--chat-accent": mine,
    "--chat-accent-ink": inkOn(mine),
    "--chat-mine": mine,
    "--chat-mine-ink": inkOn(mine),
    "--chat-theirs": theirs,
    "--chat-theirs-ink": inkOn(theirs),
    "--chat-field-ink": "#4e1b38",
  };
}

export const PHOTO_DEFAULTS = { x: 50, y: 50, zoom: 1, dim: 0.35, blur: 0 };
const known = (list, key, fallback) => (list.some((item) => item.key === key) ? key : fallback);

/** The photo's placement, clamped to what the sliders allow. */
export function photoSettings(prefs) {
  const photo = { ...PHOTO_DEFAULTS, ...(prefs?.photo ?? {}) };
  const clamp = (value, min, max, fallback) => (Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback);
  return {
    x: clamp(photo.x, 0, 100, 50),
    y: clamp(photo.y, 0, 100, 50),
    zoom: clamp(photo.zoom, 1, 3, 1),
    dim: clamp(photo.dim, 0, 0.85, 0.35),
    blur: clamp(photo.blur, 0, 16, 0),
  };
}

/**
 * What the .chat root (or a preview of it) carries for someone's prefs: data-theme and
 * data-background (theirs together), data-bubble / data-bubble-theirs (each person's own; the
 * bubbles themselves are drawn per message, .msg[data-design]), and the background's variables.
 */
export function chatLook(prefs = {}) {
  const custom = prefs.theme === "custom";
  const theme = custom ? "lilac" : known(THEMES, prefs.theme, "lilac");
  const bubble = known(BUBBLES, prefs.bubble, "lilac");
  const background = prefs.background === "photo" ? (prefs.backgroundUrl ? "photo" : "theme") : known(BACKGROUNDS, prefs.background, "theme");
  const style = custom ? customStyle(prefs.custom) : {};
  if (background === "photo") {
    const photo = photoSettings(prefs);
    style["--chat-photo"] = `url("${prefs.backgroundUrl}")`;
    style["--photo-x"] = `${photo.x}%`;
    style["--photo-y"] = `${photo.y}%`;
    style["--photo-zoom"] = String(photo.zoom);
    style["--photo-dim"] = String(photo.dim);
    style["--photo-blur"] = `${photo.blur}px`;
  }
  if (WALLPAPERS[background]) style["--chat-wallpaper"] = `url("${wallpaperUrl(background, prefs)}")`;
  const theirs = known(BUBBLES, prefs.theirs?.bubble, "lilac");
  const font = known(CHAT_FONTS, prefs.font, "default");
  const theirFont = known(CHAT_FONTS, prefs.theirs?.font, "default");
  return {
    "data-theme": theme,
    ...(custom ? { "data-custom": "" } : {}),
    "data-bubble": bubble,
    "data-bubble-theirs": theirs,
    "data-font": font,
    "data-header": known(HEADER_FONTS, prefs.header, "roundhand"),
    "data-font-theirs": theirFont,
    "data-background": background,
    style,
  };
}
