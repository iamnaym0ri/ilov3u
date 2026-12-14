// The opening's set: where the logo stands, in the launch image's own units, so the first frame is
// the native launch image to the point. Both come from here: scripts/make-brand-assets.mjs draws the
// launch image with LAUNCH, and the opening places its pieces with it.
import { GLYPH_BOX, WORD } from "../logo/art.js";
import { characterMarkup, place, wordMarkup } from "../logo/duo.js";

/** The launch image is a 2732 square, shown aspect-fill: on a phone, as tall as the screen. */
export const LAUNCH = Object.freeze({
  size: 2732,
  ground: "#fbeaf5", // the palette's light header-bg, whatever the phone's mode (index.js)
  // The "<3" mark (brand/logo/svg/mark.svg, its whole 1024 square) sits a little above the middle:
  // the word comes in under it, and the two together are centred by eye.
  mark: { x: 1042, y: 919, size: 648 },
});

// Scenes are written in points on a phone 844 tall: the stage is always as tall as the screen, so a
// smaller phone shows the same picture, smaller.
export const TALL = 844;
const STAGE = { x: 0, y: 0, w: TALL, h: TALL };
const WORD_W = 141;
const WORD_BOX = { x: TALL / 2 - WORD_W / 2, y: 460, w: WORD_W, h: (WORD_W * WORD.h) / WORD.w };

/** A prop: `x` from the middle and `y` from the top, in points, `w` × `h`, with its picture. */
export const prop = (name, x, y, w, h, inner, style = "") =>
  `<i class="opening__prop opening__prop--${name}" style="${place({ x: TALL / 2 + x - w / 2, y: y - h / 2, w, h }, STAGE)}${style}">${inner}</i>`;

/** How many pixels a point is on this screen. */
export const pointOf = ({ width, height }) => Math.max(width, height) / TALL;

/**
 * A character's picture box on this screen, on whole pixels: a moving piece is its own layer, and
 * browsers round a layer to the pixel grid, which would put the first frame up to a point off the
 * launch image. So the box is whole, and the glyph is drawn inside it exactly where it belongs.
 */
function standing(who, { left, top, unit }) {
  const own = GLYPH_BOX[who];
  const x = Math.floor(left + own.x * unit), y = Math.floor(top + own.y * unit);
  const w = Math.ceil(left + (own.x + own.w) * unit) - x, h = Math.ceil(top + (own.y + own.h) * unit) - y;
  return { style: `left:${x}px;top:${y}px;width:${w}px;height:${h}px;`, box: { x: (x - left) / unit, y: (y - top) / unit, w: w / unit, h: h / unit } };
}

/**
 * The set for a scene, on a `screen` {width, height}: the two characters (`front` names who passes in
 * front), the word, and the scene's own props behind and before them.
 */
export function setMarkup({ ink, screen, arms = false, letters = false, front = "three", behind = "", before = "" }) {
  const size = Math.max(screen.width, screen.height);
  const at = { x: Math.floor((screen.width - size) / 2), y: Math.floor((screen.height - size) / 2) };
  const px = size / LAUNCH.size;
  // Where the mark's 1024 square starts on the stage, and one of its units, in pixels.
  const mark = { left: (screen.width - size) / 2 - at.x + LAUNCH.mark.x * px, top: (screen.height - size) / 2 - at.y + LAUNCH.mark.y * px, unit: (LAUNCH.mark.size * px) / 1024 };
  const one = (who) => {
    const { style, box } = standing(who, mark);
    return `<div class="opening__spot opening__spot--${who}" style="${style}"><div class="opening__breath">${characterMarkup(who, { arms: arms && who === "lt", box })}</div></div>`;
  };
  const order = front === "three" ? ["lt", "three"] : ["three", "lt"];
  return (
    `<div class="opening__stage" style="left:${at.x}px;top:${at.y}px;width:${size}px;height:${size}px;">` +
    behind +
    `<div class="opening__word" style="${place(WORD_BOX, STAGE)}">${wordMarkup({ ink, letters })}</div>` +
    `<div class="opening__mark" style="transform-origin:50% ${mark.top + 762 * mark.unit}px;">${order.map(one).join("")}</div>` +
    before +
    "</div>"
  );
}
