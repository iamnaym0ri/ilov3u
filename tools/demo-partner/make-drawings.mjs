#!/usr/bin/env node
// mochi's drawings, all our own: three cards for a lock screen, a love note, a page for the sketchbook and its wallpaper.
// Each drawing is strokes in the app's own form (src/world/draw/ink.js), made here from curves with the times a hand would
// take, so it draws itself on the reviewer's phone; and the picture that goes with it, painted from the same outlines the app
// paints with. No canvas is needed: the few lines of painting are below. Re-run after a change, anywhere node runs:
//   node tools/demo-partner/make-drawings.mjs
// Writes drawings.json and assets/drawing-*.png, assets/love-note*.png, assets/page.png, assets/wallpaper*.png.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import { INKS, PAPERS, RIBBON, SCREEN_TALL, SIZES, drawingBody, edgeOf, inkBounds, outline } from "../../src/world/draw/ink.js";
import { drawnInCard, lockInk } from "../../src/world/draw/lockFrame.js";
import { decodeStroke, encodeStroke, simplify } from "../../shared/duo/drawing.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, "assets");
mkdirSync(OUT, { recursive: true });
const [PLUM, PINK, SKY, LEAF, SUNNY, COCOA, CREAM] = [0, 1, 2, 3, 4, 5, 6];
const [FINE, SOFT] = [0, 1];

// ---------- a hand ----------

const TAU = Math.PI * 2;
/** Part of an ellipse; angles in turns, 0 at the right, going down. */
const arc = (cx, cy, rx, ry, from, to, n = 28) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (from + ((to - from) * i) / n) * TAU;
  return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
});
/** A smooth line through a few points. */
function through(points, each = 8) {
  const at = (i) => points[Math.max(0, Math.min(points.length - 1, i))];
  const out = [points[0]];
  for (let i = 0; i < points.length - 1; i += 1) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 1; k <= each; k += 1) {
      const t = k / each;
      out.push([0, 1].map((x) => 0.5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t * t * t)));
    }
  }
  return out;
}
const heart = (x, y, s) => through([[x, y + s * 0.3], [x - s * 0.24, y - s * 0.16], [x - s * 0.62, y - s * 0.2], [x - s * 0.74, y + s * 0.24], [x - s * 0.36, y + s * 0.68], [x, y + s], [x + s * 0.36, y + s * 0.68], [x + s * 0.74, y + s * 0.24], [x + s * 0.62, y - s * 0.2], [x + s * 0.24, y - s * 0.16], [x, y + s * 0.3]], 5);
/** A round, begun and ended over itself: a line gets thin at both ends, and one that only just closed would show it. */
const round = (cx, cy, rx, ry = rx, over = 0.18) => arc(cx, cy, rx, ry, 0.25, 1.25 + over, 34);
/** A small spot of colour: twice round, close together. */
const spot = (x, y, rx, ry = rx) => arc(x, y, rx, ry, 0.5, 2.6, 26);
const straight = (...points) => points.flatMap((p, i) => (i ? Array.from({ length: 6 }, (_, k) => [0, 1].map((x) => points[i - 1][x] + ((p[x] - points[i - 1][x]) * (k + 1)) / 6)) : [p]));

/** Lines [ink, size, points] as strokes: about 0.85 units a ms, a little slower at both ends, a breath between them. */
function strokesOf(lines) {
  return lines.map(([ink, size, points], n) => {
    let ms = 0;
    const timed = points.map(([x, y], i) => {
      if (i) {
        const [px, py] = points[i - 1];
        const ends = Math.min(i, points.length - i) / points.length;
        ms += Math.hypot(x - px, y - py) / (0.55 + Math.min(0.5, ends * 1.6));
      }
      return [Math.round(x), Math.round(y), Math.round(ms)];
    });
    return encodeStroke({ ink, size, gapMs: n ? 170 + ((n * 97) % 160) : 0, points: simplify(timed, 0.7) });
  });
}

// ---------- what's drawn ----------

/** mochi itself: a round little cake with a leaf. `s`: about half as wide as it is. `arm`: it waves. */
const mochi = (x, y, s, { arm = false } = {}) => [
  [PLUM, FINE, through([[x - s, y + s * 0.62], [x - s * 0.98, y + s * 0.02], [x - s * 0.62, y - s * 0.58], [x, y - s * 0.78], [x + s * 0.62, y - s * 0.58], [x + s * 0.98, y + s * 0.02], [x + s, y + s * 0.62], [x + s * 0.72, y + s * 0.9], [x, y + s * 0.95], [x - s * 0.72, y + s * 0.9], [x - s, y + s * 0.62]])],
  [LEAF, FINE, through([[x + s * 0.02, y - s * 0.78], [x + s * 0.06, y - s * 1.08], [x + s * 0.36, y - s * 1.24], [x + s * 0.34, y - s * 0.96], [x + s * 0.02, y - s * 0.78]])],
  [PLUM, FINE, arc(x - s * 0.36, y + s * 0.18, s * 0.13, s * 0.13, 0.5, 1, 10)],
  [PLUM, FINE, arc(x + s * 0.36, y + s * 0.18, s * 0.13, s * 0.13, 0.5, 1, 10)],
  [PLUM, FINE, [...arc(x - s * 0.09, y + s * 0.3, s * 0.09, s * 0.1, 0.5, 0, 8), ...arc(x + s * 0.09, y + s * 0.3, s * 0.09, s * 0.1, 0.5, 0, 8)]],
  [PINK, FINE, spot(x - s * 0.6, y + s * 0.38, s * 0.08, s * 0.045)],
  [PINK, FINE, spot(x + s * 0.6, y + s * 0.38, s * 0.08, s * 0.045)],
  ...(arm ? [[PLUM, FINE, through([[x + s * 0.93, y + s * 0.02], [x + s * 1.24, y - s * 0.24], [x + s * 1.36, y - s * 0.56], [x + s * 1.18, y - s * 0.5], [x + s * 0.88, y - s * 0.2]])]] : []),
];
/** A flower: petals from the middle out and back, and its middle. */
const daisy = (x, y, r, ink) => [...Array.from({ length: 7 }, (_, k) => {
  const a = (k / 7) * TAU - TAU / 4;
  const at = (out, side) => [x + Math.cos(a) * r * out - Math.sin(a) * r * side, y + Math.sin(a) * r * out + Math.cos(a) * r * side];
  return [ink, FINE, through([at(0.3, -0.06), at(0.62, -0.26), at(0.94, -0.22), at(1.08, 0), at(0.94, 0.22), at(0.62, 0.26), at(0.3, 0.06)], 5)];
}), [SUNNY, SOFT, spot(x, y, Math.min(17, r * 0.13))]];
const [H, tall] = [SCREEN_TALL, SCREEN_TALL];
const room = lockInk(tall);
const [L0, T0, W0, H0] = [room.x, room.y, room.w, room.h];

const DRAWINGS = {
  // "hi": mochi waves, with a heart.
  hi: [
    ...mochi(L0 + 230, T0 + 176, 132, { arm: true }),
    [PINK, SOFT, through([[L0 + 520, T0 + 62], [L0 + 518, T0 + 150], [L0 + 516, T0 + 246]])],
    [PINK, SOFT, through([[L0 + 520, T0 + 168], [L0 + 556, T0 + 136], [L0 + 596, T0 + 152], [L0 + 602, T0 + 246]])],
    [PINK, SOFT, through([[L0 + 672, T0 + 142], [L0 + 670, T0 + 200], [L0 + 670, T0 + 250], [L0 + 670, T0 + 200], [L0 + 672, T0 + 146]])],
    [PINK, SOFT, [[L0 + 674, T0 + 88]]],
    [SUNNY, SOFT, heart(L0 + 780, T0 + 118, 72)],
  ],
  // A cat asleep under the moon.
  cat: [
    // Its head, with the ears; then the face, the body behind it and the tail.
    [PLUM, FINE, [...through([[L0 + 196, T0 + 300], [L0 + 132, T0 + 262], [L0 + 122, T0 + 190], [L0 + 142, T0 + 150]]), ...straight([L0 + 142, T0 + 150], [L0 + 146, T0 + 82], [L0 + 200, T0 + 122]).slice(1), ...through([[L0 + 200, T0 + 122], [L0 + 236, T0 + 116], [L0 + 272, T0 + 124]]).slice(1), ...straight([L0 + 272, T0 + 124], [L0 + 328, T0 + 86], [L0 + 330, T0 + 154]).slice(1), ...through([[L0 + 330, T0 + 154], [L0 + 350, T0 + 200], [L0 + 334, T0 + 266], [L0 + 270, T0 + 300], [L0 + 190, T0 + 299]]).slice(1)]],
    [PLUM, FINE, arc(L0 + 188, T0 + 206, 20, 15, 0, 0.5, 12)],
    [PLUM, FINE, arc(L0 + 284, T0 + 206, 20, 15, 0, 0.5, 12)],
    [PINK, FINE, spot(L0 + 236, T0 + 232, 7, 5)],
    [PLUM, FINE, [...arc(L0 + 224, T0 + 242, 12, 11, 0.5, 0, 8), ...arc(L0 + 248, T0 + 242, 12, 11, 0.5, 0, 8)]],
    [COCOA, FINE, straight([L0 + 150, T0 + 232], [L0 + 74, T0 + 222])],
    [COCOA, FINE, straight([L0 + 152, T0 + 250], [L0 + 80, T0 + 260])],
    [PLUM, FINE, through([[L0 + 342, T0 + 166], [L0 + 420, T0 + 140], [L0 + 514, T0 + 156], [L0 + 574, T0 + 220], [L0 + 570, T0 + 288], [L0 + 500, T0 + 301], [L0 + 288, T0 + 301]])],
    [PLUM, FINE, through([[L0 + 572, T0 + 268], [L0 + 626, T0 + 280], [L0 + 656, T0 + 240], [L0 + 636, T0 + 196], [L0 + 610, T0 + 206]])],
    [SKY, FINE, straight([L0 + 410, T0 + 66], [L0 + 452, T0 + 64], [L0 + 412, T0 + 108], [L0 + 458, T0 + 106])],
    [SKY, FINE, straight([L0 + 492, T0 + 18], [L0 + 522, T0 + 16], [L0 + 494, T0 + 50], [L0 + 526, T0 + 48])],
    [SUNNY, SOFT, through([[L0 + 800, T0 + 40], [L0 + 730, T0 + 72], [L0 + 710, T0 + 144], [L0 + 754, T0 + 210], [L0 + 832, T0 + 216], [L0 + 780, T0 + 160], [L0 + 770, T0 + 98], [L0 + 800, T0 + 40], [L0 + 740, T0 + 66]])],
    [PINK, FINE, heart(L0 + 720, T0 + 262, 30)],
  ],
  // Two flowers, and a bee on its way to them.
  bee: [
    [LEAF, FINE, through([[L0 + 170, T0 + 312], [L0 + 178, T0 + 236], [L0 + 168, T0 + 170]])],
    ...daisy(L0 + 166, T0 + 104, 84, PINK),
    [LEAF, FINE, through([[L0 + 332, T0 + 312], [L0 + 326, T0 + 270], [L0 + 334, T0 + 224]])],
    ...daisy(L0 + 336, T0 + 174, 58, SKY),
    [LEAF, SOFT, through([[L0 + 178, T0 + 268], [L0 + 214, T0 + 240], [L0 + 246, T0 + 238]])],
    [COCOA, FINE, through([[L0 + 436, T0 + 196], [L0 + 486, T0 + 246], [L0 + 548, T0 + 224], [L0 + 536, T0 + 166], [L0 + 492, T0 + 186], [L0 + 532, T0 + 250], [L0 + 628, T0 + 222], [L0 + 676, T0 + 160]])],
    [SUNNY, SOFT, round(L0 + 762, T0 + 146, 58, 40)],
    [PLUM, FINE, straight([L0 + 746, T0 + 110], [L0 + 743, T0 + 184], [L0 + 746, T0 + 112])],
    [PLUM, FINE, straight([L0 + 776, T0 + 108], [L0 + 773, T0 + 186], [L0 + 776, T0 + 110])],
    [PLUM, FINE, [[L0 + 800, T0 + 138]]],
    [SKY, FINE, round(L0 + 738, T0 + 66, 24, 34)],
    [SKY, FINE, round(L0 + 784, T0 + 64, 22, 32)],
  ],
};
// On a page of its own: mochi with a heart on a string.
const NOTE = [
  ...mochi(420, 640, 250, { arm: true }),
  [COCOA, FINE, through([[752, 520], [776, 430], [752, 360], [770, 312]])],
  [PINK, SOFT, heart(770, 176, 136)],
  [SUNNY, SOFT, spot(196, 250, 9)],
  [SKY, SOFT, spot(300, 176, 7)],
];
const PAGE_TALL = 1250;
const PAGE = [
  [LEAF, SOFT, through([[80, 1090], [300, 1062], [560, 1086], [920, 1058]])],
  [LEAF, FINE, through([[300, 1068], [318, 860], [296, 640]])],
  ...daisy(294, 470, 190, PINK),
  [LEAF, FINE, through([[660, 1076], [644, 960], [664, 820]])],
  ...daisy(668, 690, 140, SKY),
  [LEAF, SOFT, through([[312, 900], [390, 830], [470, 822]])],
  [SUNNY, SOFT, round(800, 220, 84)],
  ...mochi(850, 1000, 74),
];

// ---------- painting, without a canvas ----------

const hex = (colour) => [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16));
/** A picture `w` × `h`, colours laid one over the other as a canvas does (premultiplied, 0 to 1). */
function sheet(w, h) {
  const px = new Float32Array(w * h * 4);
  const blend = (at, [r, g, b], a, under) => {
    if (a <= 0) return;
    const i = at * 4;
    const [mine, theirs] = under ? [1 - px[i + 3], 1] : [1, 1 - a];
    px[i] = (r / 255) * a * mine + px[i] * theirs;
    px[i + 1] = (g / 255) * a * mine + px[i + 1] * theirs;
    px[i + 2] = (b / 255) * a * mine + px[i + 2] * theirs;
    px[i + 3] = a * mine + px[i + 3] * theirs;
  };
  /** How much of each pixel lies inside `ring` (a closed line), and how far each is from its edge, near it. */
  function cover(ring, near) {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of ring) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    const box = { x: Math.max(0, Math.floor(x0 - near - 1)), y: Math.max(0, Math.floor(y0 - near - 1)) };
    box.w = Math.min(w, Math.ceil(x1 + near + 1)) - box.x;
    box.h = Math.min(h, Math.ceil(y1 + near + 1)) - box.y;
    if (box.w <= 0 || box.h <= 0) return null;
    const inside = new Float32Array(box.w * box.h);
    const far = new Float32Array(box.w * box.h).fill(1e6);
    const edges = ring.map((a, i) => [a, ring[(i + 1) % ring.length]]);
    const ROWS = 4;
    for (let sub = 0; sub < box.h * ROWS; sub += 1) {
      const y = box.y + (sub + 0.5) / ROWS;
      const cuts = [];
      for (const [[ax, ay], [bx, by]] of edges) if ((ay <= y) !== (by <= y)) cuts.push([ax + ((y - ay) / (by - ay)) * (bx - ax), by > ay ? 1 : -1]);
      cuts.sort((p, q) => p[0] - q[0]);
      let winding = 0;
      for (let i = 0; i < cuts.length - 1; i += 1) {
        winding += cuts[i][1];
        if (!winding) continue;
        const [from, to] = [Math.max(box.x, cuts[i][0]), Math.min(box.x + box.w, cuts[i + 1][0])];
        for (let x = Math.floor(from); x < to; x += 1) inside[Math.floor(sub / ROWS) * box.w + x - box.x] += Math.max(0, Math.min(to, x + 1) - Math.max(from, x)) / ROWS;
      }
    }
    if (near) for (const [[ax, ay], [bx, by]] of edges) {
      const [dx, dy] = [bx - ax, by - ay];
      const long = dx * dx + dy * dy || 1;
      for (let y = Math.max(box.y, Math.floor(Math.min(ay, by) - near - 1)); y < Math.min(box.y + box.h, Math.max(ay, by) + near + 1); y += 1)
        for (let x = Math.max(box.x, Math.floor(Math.min(ax, bx) - near - 1)); x < Math.min(box.x + box.w, Math.max(ax, bx) + near + 1); x += 1) {
          const t = Math.max(0, Math.min(1, ((x + 0.5 - ax) * dx + (y + 0.5 - ay) * dy) / long));
          const d = Math.hypot(x + 0.5 - ax - t * dx, y + 0.5 - ay - t * dy);
          const at = (y - box.y) * box.w + x - box.x;
          if (d < far[at]) far[at] = d;
        }
    }
    return { box, inside, far };
  }
  return {
    w,
    h,
    px,
    /** Fills a ring; `edge`: the soft edge a line wears over a photo, [half width, strength] and its colour. */
    fill(ring, colour, { alpha = 1, edge = [], tone = [0, 0, 0] } = {}) {
      const near = Math.max(0, ...edge.map(([wide]) => wide));
      const c = cover(ring, near);
      if (!c) return;
      for (let y = 0; y < c.box.h; y += 1) for (let x = 0; x < c.box.w; x += 1) {
        const from = y * c.box.w + x;
        const at = (c.box.y + y) * w + c.box.x + x;
        blend(at, colour, Math.min(1, c.inside[from]) * alpha, false);
        for (const [wide, strong] of edge) blend(at, tone, Math.max(0, Math.min(1, wide - c.far[from] + 0.5)) * strong, true);
      }
    },
    all(colourAt) {
      for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) blend(y * w + x, colourAt(x, y), 1, false);
    },
  };
}
/** The outline as the app paints it: curves through the middles (ink.js fillOutline). */
function ringOf(points, k) {
  if (points.length < 3) return null;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const out = [];
  points.forEach((p, i) => {
    const from = mid(points[(i + points.length - 1) % points.length], p);
    const to = mid(p, points[(i + 1) % points.length]);
    for (let s = 1; s <= 3; s += 1) {
      const t = s / 3;
      out.push([0, 1].map((x) => ((1 - t) ** 2 * from[x] + 2 * t * (1 - t) * p[x] + t * t * to[x]) * k));
    }
  });
  return out;
}
const circle = (x, y, r, n = 20) => arc(x, y, r, r, 0, 1 - 1 / n, n - 1);
/** Strokes on a picture whose page is 1000 wide. `edge`: over a photo, as on a lock screen (ink.js paintEdge). */
function ink(on, strokes, { edge = false } = {}) {
  const k = on.w / 1000;
  for (const stroke of strokes.map(decodeStroke)) {
    const colour = INKS[stroke.ink];
    const points = stroke.points.map(([x, y]) => [x, y]);
    const ring = points.length === 1 ? circle(points[0][0] * k, points[0][1] * k, SIZES[stroke.size] * 0.42 * k) : ringOf(outline(points, stroke.size), k);
    const wide = (stroke.size ? 1 : 0.7) * k;
    if (ring) on.fill(ring, hex(colour), edge ? { edge: [[3 * wide, 0.3], [7 * wide, 0.14]], tone: edgeOf(colour).split(",").map(Number) } : {});
  }
}
/** A love note's paper with its specks, and the ribbon over the top (ink.js paintPaper, paintRibbon). */
function paper(on, key) {
  const { fill, mark } = PAPERS[key];
  on.all(() => hex(fill));
  for (let i = 0; i < 260; i += 1) on.fill(circle((((i * 389) % 997) / 997) * on.w, (((i * 613 + 71) % 991) / 991) * on.h, (0.6 + ((i * 7) % 5) * 0.22) * 1.6 * (on.w / 1000), 8), hex(mark), { alpha: 0.45 });
}
function ribbon(on) {
  const k = on.w / 1000;
  const [c, s] = [Math.cos(-0.045), Math.sin(-0.045)];
  const put = (points) => points.map(([x, y]) => [(500 + x * c - y * s) * k, (34 + x * s + y * c) * k]);
  const teeth = (side) => Array.from({ length: 7 }, (_, i) => [side * (120 + (i % 2 ? 7 : 0)), side * (-30 + i * 10)]);
  on.fill(put([...teeth(1), ...teeth(-1)]), hex(RIBBON.fill), { alpha: 0.86 });
  for (const y of [-21, 21]) for (let x = -106; x < 100; x += 19) on.fill(put([[x, y - 1.5], [x + 10, y - 1.5], [x + 10, y + 1.5], [x, y + 1.5]]), hex(RIBBON.edge), { alpha: 0.5 });
}

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function chunk(name, data) {
  const body = Buffer.concat([Buffer.from(name), data]);
  let c = 0xffffffff;
  for (const byte of body) c = CRC[(c ^ byte) & 255] ^ (c >>> 8);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE((c ^ 0xffffffff) >>> 0, body.length + 4);
  return out;
}
/** The picture as a PNG (with its clearness, `clear`, or without). */
function png({ w, h, px }, { clear = true } = {}) {
  const n = clear ? 4 : 3;
  const rows = [];
  let above = Buffer.alloc(w * n);
  for (let y = 0; y < h; y += 1) {
    const row = Buffer.alloc(w * n);
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4;
      const a = Math.min(1, px[i + 3]);
      for (let c = 0; c < 3; c += 1) row[x * n + c] = a > 0.002 ? Math.round(Math.min(1, px[i + c] / a) * 255) : 0;
      if (clear) row[x * n + 3] = Math.round(a * 255);
    }
    // Whichever of "as it is", "less the left one" and "less the one above" is smallest.
    const tries = [row, Buffer.from(row.map((v, i) => v - (i >= n ? row[i - n] : 0))), Buffer.from(row.map((v, i) => v - above[i]))];
    const size = (line) => line.reduce((sum, v) => sum + Math.min(v, 256 - v), 0);
    const best = tries.reduce((b, line, i) => (size(line) < size(tries[b]) ? i : b), 0);
    rows.push(Buffer.from([best]), tries[best]);
    above = row;
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, clear ? 6 : 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(Buffer.concat(rows), { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
const save = (name, picture, options) => {
  const bytes = png(picture, options);
  writeFileSync(path.join(OUT, name), bytes);
  console.log(name, `${picture.w}×${picture.h}`, `${Math.round(bytes.length / 1024)} KB`);
};

// ---------- all of them ----------

const made = { cards: {}, note: null };
const small = (h, w = 1000, edge = 720) => (h > w ? [Math.round((w * edge) / h), edge] : [edge, Math.round((h * edge) / w)]);
for (const [name, lines] of Object.entries(DRAWINGS)) {
  const drawing = drawingBody({ strokes: strokesOf(lines), on: "lock", h: H });
  if (!drawing || !drawnInCard({ ...drawing, under: [] })) throw new Error(`${name} doesn't fit the card (${JSON.stringify(inkBounds(drawing.strokes))})`);
  made.cards[name] = drawing;
  // The app's sizes: a page 1000 wide, and a small copy with its longer side 720 (lib/chat.js thumbEdge).
  for (const [suffix, w, h] of [["", 1000, H], ["-small", ...small(H)]]) {
    const picture = sheet(w, h);
    ink(picture, drawing.strokes, { edge: true });
    save(`drawing-${name}${suffix}.png`, picture);
  }
}
made.note = drawingBody({ strokes: strokesOf(NOTE), paper: "blush" });
for (const [suffix, w] of [["", 1000], ["-small", 720]]) {
  const picture = sheet(w, w);
  paper(picture, "blush");
  ink(picture, made.note.strokes);
  ribbon(picture);
  save(`love-note${suffix}.png`, picture, { clear: false });
}
{
  const picture = sheet(800, (800 * PAGE_TALL) / 1000);
  paper(picture, "cream");
  ink(picture, strokesOf(PAGE));
  save("page.png", picture, { clear: false });
}
// The wallpaper: evening hills, mochi on the nearest one, and room for the clock and for a card.
for (const [suffix, w] of [["", 786], ["-small", 443]]) {
  const h = Math.round((w * SCREEN_TALL) / 1000);
  const k = w / 1000;
  const picture = sheet(w, h);
  const [top, low] = [hex("#fbe3ea"), hex("#fff4e6")];
  picture.all((_, y) => top.map((v, i) => Math.round(v + (low[i] - v) * Math.min(1, y / (h * 0.62)))));
  const hill = (points, colour) => picture.fill([...through(points, 12), [1000, SCREEN_TALL], [0, SCREEN_TALL]].map(([x, y]) => [x * k, y * k]), hex(colour));
  picture.fill(circle(760 * k, 720 * k, 92 * k, 60), hex("#ffe2a8"));
  hill([[-20, 1240], [240, 1120], [560, 1230], [1020, 1090]], "#e6dcf0");
  hill([[-20, 1370], [300, 1310], [700, 1390], [1020, 1290]], "#cfe5d6");
  hill([[-20, 1560], [420, 1420], [1020, 1540]], "#b9dcc4");
  picture.fill(ringOf([...mochi(430, 1296, 150)[0][2]], k), hex("#fffaf8"));
  ink(picture, strokesOf(mochi(430, 1296, 150)));
  save(`wallpaper${suffix}.png`, picture, { clear: false });
}
writeFileSync(path.join(HERE, "drawings.json"), `${JSON.stringify(made)}\n`);
console.log("drawings.json", `${Math.round(JSON.stringify(made).length / 1024)} KB`);
