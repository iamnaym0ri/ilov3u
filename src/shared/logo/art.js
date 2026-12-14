// The logo, in pieces (brand/logo v5): the "<", the "3" and the six letters of "ilov3u", each as its
// own small still picture, so the opening, the page loader and the first-run screens can move them.
//
// The paths, weights, colours and the light 3D are the kit's own (brand/logo/svg/mark.svg,
// wordmark.svg, wordmark-ink.svg and icon-small.svg), put back together here: at rest the pieces are
// the logo, to the pixel. Two things differ from the files, and neither shows:
// - each blur works on its own glyph's box instead of a 1624-unit square, so a phone draws it fast;
// - the "<" also comes as two arms that meet at its point, for the moments it opens them. Closed,
//   they are the same "<".
// Nothing here redraws or recolours the logo. Don't edit a path: copy it from the kit again.

const LT = "M 406.9 352 L 230.9 512 L 406.9 672";
const LT_UP = "M 406.9 352 L 230.9 512";
const LT_LOW = "M 230.9 512 L 406.9 672";
const THREE = "M 592.19 356.08 A 100 100 0 1 1 644.19 507.11 L 638.63 517.78 A 118 118 0 1 1 572.9 689";
const ROUND = `fill="none" stroke-linecap="round" stroke-linejoin="round"`;

const WHITE = { top: "#ffffff", bottom: "#fdf2fa", shade: "#e2c0e6", shine: "#ffffff", shadow: "#7d3a78", outline: "#a982da" };
const RED = { top: "#f6587a", bottom: "#e3385f", shade: "#bf2350", shine: "#ffe6ee", shadow: "#7d2350", outline: null };
const INK = { top: "#6a2a5e", bottom: "#4e1b38", shade: "#33102e", shine: null, shadow: "#4a1a40", outline: null };

let count = 0;
const round = (n) => Math.round(n * 100) / 100;

/**
 * One stroke with the kit's light 3D: [back, front], so the arms can share one outline. `box` is the
 * path's own box {x, y, w, h}; `fade` is where its top-to-bottom shading starts and ends.
 */
function stroke(d, look, box, fade, shine) {
  const id = `lg${++count}`;
  const m = 112; // the outline's half width, plus three blurs
  const area = `x="${round(box.x - m)}" y="${round(box.y - m)}" width="${round(box.w + 2 * m)}" height="${round(box.h + 2 * m)}"`;
  const blur = (n, amount) => `<filter id="${id}b${n}" filterUnits="userSpaceOnUse" ${area}><feGaussianBlur stdDeviation="${amount}"/></filter>`;
  const back =
    `<defs>${blur(1, 12)}</defs>` +
    `<path d="${d}" stroke="${look.shadow}" stroke-opacity=".24" ${ROUND} stroke-width="116" transform="translate(0 12)" filter="url(#${id}b1)"/>` +
    (look.outline ? `<path d="${d}" stroke="${look.outline}" ${ROUND} stroke-width="144"/>` : "");
  const front =
    `<defs><linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" y1="${fade[0]}" x2="0" y2="${fade[1]}"><stop offset="0" stop-color="${look.top}"/><stop offset="1" stop-color="${look.bottom}"/></linearGradient>` +
    `${blur(2, 7)}${shine ? blur(3, 5) : ""}<mask id="${id}m" maskUnits="userSpaceOnUse" ${area}><path d="${d}" stroke="#fff" ${ROUND} stroke-width="116"/></mask></defs>` +
    `<path d="${d}" stroke="url(#${id}g)" ${ROUND} stroke-width="116"/>` +
    `<g mask="url(#${id}m)"><rect ${area} fill="${look.shade}" opacity=".4"/>` +
    `<path d="${d}" stroke="url(#${id}g)" ${ROUND} stroke-width="116" transform="translate(-3 -15)" filter="url(#${id}b2)"/>` +
    (shine ? `<path d="${d}" pathLength="100" stroke-dasharray="${shine[0]}" stroke="${look.shine}" stroke-opacity=".35" ${ROUND} stroke-width="${shine[1]}" transform="translate(-7 -24)" filter="url(#${id}b3)"/>` : "") +
    `</g>`;
  return [back, front];
}

const svg = (box, inner, extra = "") => `<svg viewBox="${box.x} ${box.y} ${box.w} ${box.h}" aria-hidden="true" focusable="false"${extra}>${inner}</svg>`;

// ---------- the mark: "<" and "3" ----------

/** The mark's own drawing is 1024 square, tilted 5° and a little bigger (mark.svg's one group). */
export const MARK = 1024;
const TILT = `translate(512 508) rotate(-5) scale(1.08) translate(-512 -512)`;
/** A point of the untilted glyphs, where the finished mark has it (in its 1024 square). */
export function markPoint(x, y) {
  const a = (-5 * Math.PI) / 180;
  const dx = (x - 512) * 1.08, dy = (y - 512) * 1.08;
  return { x: round(512 + dx * Math.cos(a) - dy * Math.sin(a)), y: round(508 + dx * Math.sin(a) + dy * Math.cos(a)) };
}
/** Each glyph's picture box, in the mark's 1024 square: its ink, its outline and its soft shadow. */
export const GLYPH_BOX = {
  lt: { x: 72, y: 212, w: 440, h: 620 },
  three: { x: 472, y: 156, w: 480, h: 720 },
};
/** Where each glyph turns and stands: its foot (the lowest ink, midway), its middle, and the "<"'s point. */
export const GLYPH_AT = {
  lt: { foot: { x: 318, y: 762 }, mid: markPoint(318.9, 512), point: markPoint(230.9, 512) },
  three: { foot: { x: 660, y: 762 }, mid: markPoint(665, 512) },
};

const LT_BOX = { x: 230.9, y: 352, w: 176, h: 320 };
const THREE_BOX = { x: 572.9, y: 312, w: 220.2, h: 436 };
const THREE_FADE = [312, 748];
const LT_SHINE = ["0 6 30 100", 25.52];
const THREE_SHINE = ["0 3 24 100", 23.2];
const tilted = (inner) => `<g transform="${TILT}">${inner}</g>`;

// (Each can be drawn into another box than its own: the opening uses boxes that sit on whole pixels.)
export const ltSvg = (box = GLYPH_BOX.lt) => svg(box, tilted(stroke(LT, WHITE, LT_BOX, [352, 672], LT_SHINE).join("")));
export const threeSvg = (box = GLYPH_BOX.three) => svg(box, tilted(stroke(THREE, RED, THREE_BOX, THREE_FADE, THREE_SHINE).join("")));

/** The "<" as two arms, each in a back (shadow, outline) and a front: [upBack, lowBack, upFront, lowFront]. */
export function armsSvg(box = GLYPH_BOX.lt) {
  const up = stroke(LT_UP, WHITE, LT_BOX, [352, 672], ["0 12 60 200", 25.52]);
  const low = stroke(LT_LOW, WHITE, LT_BOX, [352, 672], null);
  return [up[0], low[0], up[1], low[1]].map((part) => svg(box, tilted(part)));
}

// ---------- the wordmark: "ilov3u" ----------

/** wordmark.svg's own box. */
export const WORD = { x: -40, y: -698, w: 2284.03, h: 826 };
const FADE = [-660, 60];
const LETTERS = [
  { id: "i", d: "M 58 -380 L 58 0", dot: "M 58 -548 L 58.01 -548", x: 58, w: 0, top: -548 },
  { id: "l", d: "M 246 -600 L 246 0", x: 246, w: 0, top: -600 },
  { id: "o", d: "M 416 -190 A 190 190 0 1 1 796 -190 A 190 190 0 1 1 416 -190 Z", x: 416, w: 380, top: -380 },
  { id: "v", d: "M 946 -380 L 1096 0 L 1246 -380", x: 946, w: 300, top: -380 },
  { id: "three", d: "M 1417.28 -540.05 A 136 136 0 1 1 1488 -334.66 L 1479.35 -319.97 A 164 164 0 1 1 1388 -82", x: 1388, w: 306, top: -600, red: true },
  { id: "u", d: "M 1866.028 -380 L 1866.028 -140 A 140 140 0 0 0 2146.028 -140 M 2146.028 -380 L 2146.028 0", x: 1866, w: 280, top: -380 },
];
const letterBox = (l) => ({ x: l.x, y: l.top, w: Math.max(1, l.w), h: -l.top });
/** Each letter's picture box, in the wordmark's units (as tall as the word, so they share a baseline). */
export const LETTER_BOX = LETTERS.map((l) => ({ id: l.id, x: l.x - 98, y: WORD.y, w: l.w + 196, h: WORD.h }));

function letterArt(l, ink) {
  const look = l.red ? RED : ink ? INK : WHITE;
  const draw = (d, box) => stroke(d, look, box, FADE, l.red ? ["0 3 22 100", 23.2] : null).join("");
  return draw(l.d, letterBox(l)) + (l.dot ? draw(l.dot, { x: 58, y: -548, w: 1, h: 1 }) : "");
}
/** The whole word. `ink`: plum letters for a light page; without it, white letters with the outline. */
export const wordSvg = (ink = false) => svg(WORD, LETTERS.map((l) => letterArt(l, ink)).join(""));
/** The word as six pictures, for letters that move on their own. */
export const letterSvgs = (ink = false) => LETTERS.map((l, i) => svg(LETTER_BOX[i], letterArt(l, ink)));

// ---------- the small drawing ----------

/** The mark for 48 px and under (icon-small.svg's glyphs: flat, thicker, a deeper outline), in two pieces. */
export const SMALL_BOX = { x: 96, y: 196, w: 832, h: 632 };
const SMALL = `translate(512 512) rotate(-5) scale(.98) translate(-512 -512)`;
const SMALL_LT = "M 391.57 352 L 215.57 512 L 391.57 672";
const SMALL_THREE = "M 589.23 340.49 A 110 110 0 1 1 646.43 506.62 L 640.87 518.26 A 128 128 0 1 1 569.57 704";
export const smallLtSvg = () =>
  svg(SMALL_BOX, `<g transform="${SMALL}"><path d="${SMALL_LT}" stroke="#9461cf" ${ROUND} stroke-width="172"/><path d="${SMALL_LT}" stroke="#fff" ${ROUND} stroke-width="132"/></g>`);
export const smallThreeSvg = () => svg(SMALL_BOX, `<g transform="${SMALL}"><path d="${SMALL_THREE}" stroke="#e8406a" ${ROUND} stroke-width="132"/></g>`);
