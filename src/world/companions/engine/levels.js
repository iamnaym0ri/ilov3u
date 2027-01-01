// Where characters can stand: the band of screen between the home top bar and the tab bar, the
// invisible levels across it, and a cheap look at what is underneath a spot (README.md, "Levels").

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

let insetProbe = null;
/** The safe-area insets, read once from a hidden element (env() is not readable from JS). */
export function safeInsets() {
  if (typeof document === "undefined") return { top: 0, bottom: 0, left: 0, right: 0 };
  if (!insetProbe) {
    insetProbe = document.createElement("div");
    insetProbe.setAttribute("aria-hidden", "true");
    insetProbe.style.cssText =
      "position:fixed;visibility:hidden;pointer-events:none;inset:0 auto auto 0;width:0;height:0;" +
      "padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
    document.body.appendChild(insetProbe);
  }
  const css = getComputedStyle(insetProbe);
  return {
    top: parseFloat(css.paddingTop) || 0,
    right: parseFloat(css.paddingRight) || 0,
    bottom: parseFloat(css.paddingBottom) || 0,
    left: parseFloat(css.paddingLeft) || 0,
  };
}

// The app frame: fixed bars at the top (the compact bar
// that fades in once a page's title scrolls away), home's top bar and ribbon that scroll with the
// page, the tab bar, and anything floating just above it. The chat is a full-screen layer of its own:
// its header (and the "seal our messages" bar under it) is the top, and its composer (with the
// wallpaper's credit line above it) the bottom, wherever the keyboard has carried it.
const CHAT = ".chat:not(.chat--swatch):not(.chat--layer)";
const TOP_FIXED = ['[data-companion-edge="top"]', ".app-topbar", ".app-topbar-strip", `${CHAT} > .chat__head`, `${CHAT} > .chat-nudge`];
const TOP_FLOW = [".world-mast", ".birthday-ribbon"];
const BOTTOM_FIXED = ['[data-companion-edge="bottom"]', ".app-tabs"];
const BOTTOM_FLOATING = [".daily-style-corner", "[data-companion-float]"];
const BOTTOM_RIDING = [`${CHAT} > .composer`, `${CHAT} > .chat__credit`];

/** On a section's page that isn't showing (shared/shelf.js): it's there, and measures as if it were seen. */
const waits = (el) => Boolean(el.closest("[data-sx-away], [data-sx-old]"));
function rects(selectors) {
  const out = [];
  for (const selector of selectors) {
    for (const el of document.querySelectorAll(selector)) {
      if (waits(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) out.push({ el, r });
    }
  }
  return out;
}

/**
 * The band characters live in, in viewport px: below everything at the top of home and above the
 * tab bar (or the home indicator). It stays put while home scrolls: the top bar and ribbon count
 * where they sit at the top of the page, so nobody slides about as partner A scrolls, and nobody ever
 * stands under them or under the compact bar. `override` ({ top, bottom }) wins when given.
 */
export function measureBand(override = {}) {
  const width = document.documentElement.clientWidth || innerWidth;
  const height = innerHeight;
  const safe = safeInsets();
  let top = safe.top;
  for (const { r } of rects(TOP_FIXED)) if (r.bottom < height * 0.3) top = Math.max(top, r.bottom);
  for (const { el, r } of rects(TOP_FLOW)) {
    const position = getComputedStyle(el).position;
    const bottom = position === "fixed" || position === "sticky" ? r.bottom : r.bottom + scrollY;
    if (bottom < height * 0.35) top = Math.max(top, bottom);
  }
  let bottom = height - safe.bottom;
  // What the bottom edge is: the tab bar (drawn above the stage, so a character can peek over it),
  // the chat's composer (drawn below the stage: nothing may go behind it) or the screen.
  let bottomEdge = "screen";
  for (const { el, r } of rects(BOTTOM_FIXED)) {
    if (r.top > height * 0.6 && r.top < height && getComputedStyle(el).visibility !== "hidden" && r.top < bottom) {
      bottom = r.top;
      bottomEdge = "tabs";
    }
  }
  for (const { el, r } of rects(BOTTOM_FLOATING)) {
    if (r.top > height * 0.6 && r.top < bottom && getComputedStyle(el).position === "fixed") {
      bottom = r.top - 4;
      bottomEdge = "floating";
    }
  }
  // The chat's composer rides the keyboard, so it can be anywhere in the lower three quarters.
  for (const { r } of rects(BOTTOM_RIDING)) {
    if (r.top > height * 0.25 && r.top < bottom) {
      bottom = r.top;
      bottomEdge = "composer";
    }
  }
  if (Number.isFinite(override.top)) top = override.top;
  if (Number.isFinite(override.bottom)) bottom = override.bottom;
  return {
    top: Math.round(top),
    bottom: Math.round(bottom),
    left: Math.round(safe.left),
    right: Math.round(width - safe.right),
    width,
    height,
    bottomEdge,
  };
}

// Alternating spans give the levels the feel of platforms at different heights rather than ruled
// lines: the bottom and top run the full width, the ones between lean left and right in turn.
const SPAN_PATTERN = [
  [0, 1],
  [0.3, 1],
  [0, 0.72],
  [0.22, 1],
  [0, 0.78],
  [0.18, 1],
];

/**
 * The invisible levels. Each is { id, y, x0, x1 }: y is the feet line, x0..x1 the range the feet
 * may stand in (already inset so the body never leaves the band). Level 0 is the lowest.
 *
 * `count` is how many (2..6, default: as many as fit about every 150 px). `custom` is an optional
 * list of { at, from, to } with `at` 0 (top) .. 1 (bottom) and `from`/`to` 0..1 across the width.
 */
export function buildLevels(band, { count, custom, bodyWidth = 96, bodyHeight = 128, platformDepth = 18, seed = 1 } = {}) {
  const margin = 8;
  const half = bodyWidth / 2;
  const xMin = band.left + margin + half;
  const xMax = band.right - margin - half;
  const feetBottom = band.bottom - platformDepth - 6;
  const feetTop = Math.min(feetBottom - 40, band.top + bodyHeight + 14);
  const range = Math.max(0, feetBottom - feetTop);
  const across = (f) => xMin + clamp(f, 0, 1) * Math.max(0, xMax - xMin);

  if (Array.isArray(custom) && custom.length) {
    return custom
      .map((level, i) => ({
        id: i,
        y: Math.round(feetTop + clamp(level.at ?? 1, 0, 1) * range),
        x0: across(level.from ?? 0),
        x1: across(level.to ?? 1),
      }))
      .sort((a, b) => b.y - a.y)
      .map((level, i) => ({ ...level, id: i }));
  }

  // About every 100 px (up to six): enough heights to find the gaps between a page's cards.
  const n = clamp(Math.round(count ?? Math.round(range / 100) + 1), 2, 6);
  // A small, stable wobble so the levels don't look ruled.
  let s = seed * 9301 + 49297;
  const rand = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const levels = [];
  for (let i = 0; i < n; i++) {
    const even = feetBottom - (i * range) / (n - 1);
    const wobble = i === 0 || i === n - 1 ? 0 : (rand() - 0.5) * Math.min(24, range / (n - 1) / 4);
    const [from, to] = i === n - 1 && n > 2 ? [0.06, 0.94] : SPAN_PATTERN[i % SPAN_PATTERN.length];
    levels.push({ id: i, y: Math.round(even + wobble), x0: across(from), x1: across(to) });
  }
  return levels;
}

// --- What is underneath --------------------------------------------------------------------------

const INTERACTIVE =
  "a[href], button, input, textarea, select, label, summary, [role=button], [role=link], [role=tab], [role=switch], [role=checkbox], [contenteditable], [data-companion-avoid]";
/** Titles, headings, names and avatars: what tells partner A what a card or a page is, and who. */
const HEADING =
  'h1, h2, h3, h4, h5, h6, [role=heading], legend, [class*="__title"], [class*="-title"], [class*="heading"], [class*="__name"], [class*="avatar"], [class*="kicker"]';
/** Weights: a title, a heading, a button or a link is never to be covered by a bubble or a body (README.md). */
export const HARD = 2;
/** How far beyond a body's box the map is checked for things it must never stand on (px). */
export const BODY_PAD = 6;
/** A place this busy or more is not "clear room" (mostly text): it perches or steps aside instead. */
export const CLEAR = 0.75;
const MEDIA = "img, video, iframe, canvas, svg:not([aria-hidden=true])";
let range = null;

function textUnder(el, x, y) {
  for (const node of el.childNodes) {
    if (node.nodeType !== 3 || !node.textContent.trim()) continue;
    range ??= document.createRange();
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      if (x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 2 && y <= r.bottom + 2) return true;
    }
  }
  return false;
}

/** The chat's newest messages (the last three rows), looked up at most every quarter second. */
let newest = { at: -1, rows: null };
function newestMessages() {
  const now = performance.now();
  if (now - newest.at > 250) {
    const rows = document.querySelectorAll(`${CHAT} .msg`);
    newest = { at: now, rows: new Set(Array.prototype.slice.call(rows, -3)) };
  }
  return newest.rows;
}

/**
 * What is at (x, y) under the stage, as a weight: 0 paper; 0.7 a picture; 1 text; 1.5 a chat
 * bubble; 2 (HARD) a title, a heading, a name, an avatar, a button or a link (a card that is one
 * whole link or button too); 3 the chat's newest messages (row and all: what partner A is reading right
 * now); 4 something marked `data-companion-never` (home's greeting and partner A's name). `onCard(button)`: is something written
 * here on a card that is one whole button?
 */
export function busyPoint(x, y, onCard = null) {
  if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return 0;
  // The topmost thing that isn't the stage itself. (elementsFromPoint, not switching the bodies'
  // pointer-events off and on: that restyled the stage for every probe, a forced style and layout
  // pass each time, and a decision makes dozens of probes.)
  // The cheap single hit first; only where a character itself is in the way, the whole stack.
  let el = document.elementFromPoint(x, y);
  if (el?.closest("[data-companion-stage]")) {
    el = null;
    for (const hit of document.elementsFromPoint(x, y)) {
      if (hit.closest("[data-companion-stage]")) continue;
      el = hit;
      break;
    }
  }
  if (!el || el === document.body || el === document.documentElement) return 0;
  // The page's centrepiece (home's greeting and partner A's name): never stand or talk over it. Weighed
  // well above ordinary text, so even a screen that is busy everywhere keeps it clear.
  if (el.closest("[data-companion-never]")) return 4;
  if (el.closest("[data-companion-ok]")) return 0;
  const row = el.closest(".msg");
  if (row && newestMessages().has(row)) return 3;
  // Any other message: its bubble is what partner A reads in the chat, a little more than ordinary text.
  if (row && el.closest(".bubble")) return 1.5;
  // A title, a heading, a name, an avatar, a button or a link (a whole card that is one, too).
  if (el.closest(HEADING)) return HARD;
  // (A card that is one whole button is a surface like any other: a tap beside the pet still reaches it.)
  const press = el.closest(INTERACTIVE);
  if (press && (press.offsetWidth ?? 0) < innerWidth * 0.55) return HARD;
  if (press && onCard?.(press)) return 1;
  if (el.closest(MEDIA)) return 0.7;
  return textUnder(el, x, y) ? 1 : 0;
}

/** Everything a body must never stand on (and a bubble never cover), as one selector. */
export const HARD_SELECTOR = `${HEADING}, ${INTERACTIVE}, [data-companion-never]`;

/**
 * Everything on screen a character must never stand on (README.md, "Every page"): titles,
 * headings, names, avatars, kickers, buttons, links, `data-companion-avoid` and `-never` areas, as
 * their exact boxes (viewport px) where they reach into the band. Not samples, so nothing slips
 * between them; one pass, well under a millisecond on a dense page. The same exceptions as the busy
 * map: the stage itself, anything inside `data-companion-ok`, and a chat message's own bubble (the
 * chat weighs those its own way).
 */
export function hardRects(band, pad = 0, els = hardElements()) {
  const out = [];
  if (!band) return out;
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    if (r.bottom < band.top - pad || r.top > band.bottom + pad || r.right < band.left - pad || r.left > band.right + pad) continue;
    out.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
  }
  return out;
}

/**
 * The elements hardRects measures: matching the selector is the costly part, so the stage keeps
 * this list until the page changes, and only measures their boxes again in between.
 */
export function hardElements() {
  const out = [];
  if (typeof document === "undefined") return out;
  // The page itself (the bars around it are outside the band; sheets hide the stage anyway).
  const root = document.getElementById("world-main") ?? document;
  for (const el of root.querySelectorAll(HARD_SELECTOR)) {
    if (waits(el) || el.closest("[data-companion-stage]")) continue;
    if (!el.closest("[data-companion-never]")) {
      if (el.closest("[data-companion-ok]")) continue;
      if (el.closest(".bubble") && el.closest(".msg")) continue;
    }
    out.push(el);
  }
  return out;
}

/**
 * How much of a rect ({ left, top, right, bottom }, viewport px) covers things partner A might want to
 * read or tap: the average weight of seven samples (busyPoint). Used only until the stage's busy
 * map (busymap.js) has surveyed the screen; never per frame.
 */
export function busyScore(rect, stage) {
  void stage;
  const xs = [rect.left + (rect.right - rect.left) * 0.25, rect.left + (rect.right - rect.left) * 0.75];
  const ys = [rect.top + (rect.bottom - rect.top) * 0.2, rect.top + (rect.bottom - rect.top) * 0.55, rect.top + (rect.bottom - rect.top) * 0.9];
  let sum = busyPoint((rect.left + rect.right) / 2, (rect.top + rect.bottom) / 2);
  for (const x of xs) for (const y of ys) sum += busyPoint(x, y);
  return sum / 7;
}
