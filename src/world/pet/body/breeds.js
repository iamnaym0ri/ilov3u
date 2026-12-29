// What makes a breed: how long its bones are, how thick it is, its ears, its tail and its coat. rig.js moves it, draw.js draws it.
// All on one sheet, 100 by 92, looking right, the ground at 86.
//   hip: where the hips are; long: both parts of the back; back: their angles; round: how thick at hips, middle, chest, neck
//   legs: [from the hip or chest, where the foot stands, both bones, how thick]; stride: how far a round of steps takes it
import { INK, pen } from "./draw.js";

// ---------- shapes ----------
const ring = (f, n = 14) => Array.from({ length: n }, (_, i) => f((i / n) * 6.28319));
/** A head: wider at its cheeks by `cheek`, flatter on top by `flat`, its chin narrower by `chin`. */
const skull = ({ cheek = 0.05, flat = 0.04, chin = 0.1 } = {}) =>
  ring((a) => {
    const [x, y] = [Math.cos(a), Math.sin(a)];
    const low = Math.max(0, y);
    return [x * (1.035 + cheek * Math.exp(-((y - 0.28) ** 2) / 0.09) - chin * low * low), y * (y < 0 ? 1.035 - flat : 1.02)];
  });
const cap = { lineCap: "round", lineJoin: "round" };
const path = (ctx, d, fill, width = 2.3, color = INK) => {
  const p = (path.made[d] ??= new Path2D(d));
  if (fill) (ctx.fillStyle = fill), ctx.fill(p);
  if (width) Object.assign(ctx, cap, { strokeStyle: color, lineWidth: width * pen.k }), ctx.stroke(p);
};
path.made = {};

// ---------- ears ----------
const EARS = {
  /** A cat's. */
  cat: (ctx, e) => {
    path(ctx, "M-8 6.5C-7.6-3-4.6-11 1.6-17.4 7-12.6 9.4-3.6 8.6 7Z", e.fill);
    path(ctx, "M-3.9 3.4C-3.6-3-1.6-8 1.8-12 5-8.4 6.2-2.4 5.8 3.6Z", e.inner, 0);
    if (e.c.earTip) path(ctx, "M-3.6-10.6C-2.2-13.2-.4-15.6 1.6-17.4 3.8-15.4 5.6-12.8 6.8-9.8 3.4-12-.4-12.2-3.6-10.6Z", e.mark(e.c.earTip), 0), path(ctx, "M-8 6.5C-7.6-3-4.6-11 1.6-17.4 7-12.6 9.4-3.6 8.6 7", null);
  },
  /** A dog's that stands: thick, round at its tip. */
  up: (ctx, e) => {
    path(ctx, "M-7.6 7C-8-3-5.6-11-.6-14.6 1-15.6 2.8-15.2 4-13.6 8-8 9-1 7.8 7.4Z", e.fill);
    path(ctx, "M-3.6 4.4C-3.8-2.4-2.2-7.6.8-10.4 1.8-11 2.6-10.6 3.2-9.6 5.4-5.6 5.8-1 5 4.6Z", e.inner, 0);
  },
  /** Big and tall: a corgi's. */
  tall: (ctx, e) => {
    path(ctx, "M-8.2 7.4C-9-6-6.6-16.4-.4-20.6 1.4-21.6 3.4-21.2 4.8-19.4 9.4-12 10-2 8.6 8Z", e.fill);
    path(ctx, "M-4 4.4C-4.4-5-2.8-12.4 1-16 2-16.6 2.8-16.2 3.4-15.2 6.2-9.4 6.6-2.4 5.6 4.6Z", e.inner, 0);
  },
  /** Hanging, soft: a retriever's. */
  flop: (ctx, e) => path(ctx, "M-5.4-2.6C-1.6-7 5.4-6.4 8.2-1.6 11.6 4.4 11.8 13 8 18.4 5.4 22 1 21-.8 17.4-3.4 12-3.8 5.6-5.4-2.6Z", e.fill),
  /** Long, thin and far down: a dachshund's. */
  long: (ctx, e) => path(ctx, "M-4.6-3C-.6-7 5-6 7.6-1.4 10.6 4.6 12.4 14 9.6 21 7.4 25.600 2.400 25.200.4 20.6-2.600 13.600-3.200 5.600-4.600-3Z", e.fill),
  /** Round at the top, like a bat's: a french bulldog's. */
  bat: (ctx, e) => {
    path(ctx, "M-7.4 7.400C-9.600-4-8.600-14.400-3.800-18.400-.4-21 4-19.800 6.200-15.400 9.200-9 9.400-.4 8 7.800Z", e.fill);
    path(ctx, "M-3.600 4.600C-5-4-4.400-11.600-1.400-14.400.6-16 3-15 4.200-12.200 6-7.400 6-1.400 5 4.800Z", e.inner, 0);
  },
  /** A cloud: a poodle's. */
  cloud: (ctx, e) => {
    path(ctx, "M-4-4.500C-3-8.500 3-9 5-6 9.500-6.500 11.500-2 9.500 1 13 3 13 8 10 9.800 12 13.500 9 18 5 17.300 3 21-2.500 20-3 16-7.500 15.500-8 10-5 8-9 5.500-8-.5-4-4.500Z", e.fill);
    path(ctx, "M0 1.500c2.500-1.400 5-.4 5.200 1.800M-.5 9.500c2.400 1.400 4.800.8 5.800-1.200", null, 1.5, e.c.curl);
  },
  /** Small, set wide on a round head: a british cat's. */
  small: (ctx, e) => {
    path(ctx, "M-7.600 6C-7.600-2-5-8.600.6-12.600 6-9 8.800-2.600 8.400 6.600Z", e.fill);
    path(ctx, "M-3.700 3.200C-3.500-1.600-1.800-5.400 1-8 4-5.400 5.600-1.400 5.200 3.600Z", e.inner, 0);
  },
};

// ---------- coats ----------
/** A light chest and belly. */
const belly = (from = 0.1, wide = 0.62) => (ctx, { at, c, paint, roll }) => {
  const up = roll > 0.4 ? 0.7 : -0.46;
  const pts = [];
  for (let i = 0; i <= 5; i++) pts.push(at(mix2(from, 1.02, i / 5), up - 0.1 * Math.sin((i / 5) * 3.1)));
  pts.push(at(1.05, 0.5), at(1.2, -0.4), at(1.02, -1.5));
  for (let i = 4; i >= 0; i--) pts.push(at(mix2(from, 1, i / 5), -1.4));
  paint(ctx, pts, c.light);
  void wide;
};
const mix2 = (a, b, t) => a + (b - a) * t;
const stripes = (where, color, width = 2.6) => (ctx, { at, c, ink, k }) => {
  ctx.beginPath();
  for (const [x, long] of where) {
    const [a, b, m] = [at(x, 1.05), at(x + 0.02, 1 - long), at(x + 0.05, 1 - long * 0.5)];
    ctx.moveTo(a[0], a[1]);
    ctx.quadraticCurveTo(m[0], m[1], b[0], b[1]);
  }
  ctx.globalAlpha = Math.min(1, Math.abs(k) * 1.6);
  ink(ctx, width, c[color]);
  ctx.globalAlpha = 1;
};
const patch = (x, out, rx, ry, color) => (ctx, { at, c, oval, k }) => {
  const [px, py] = at(x, out);
  oval(ctx, px, py, rx * Math.max(0.3, Math.abs(k)), ry);
  ctx.fillStyle = c[color];
  ctx.fill();
};
const all = (...some) => (ctx, how) => some.forEach((one) => one(ctx, how));

// ---------- what a head wears ----------
/** Something on the ball of the head, `x, y` from its middle, moving with where it looks. */
const dab = (x, y, rx, ry, color, turn = 0) => (ctx, { spot, c, oval }) => {
  const [px, py, cos] = spot(x, y);
  oval(ctx, px, py, rx * cos, ry, turn);
  ctx.fillStyle = c[color];
  ctx.fill();
};
const lines = (some, color, width = 2.7) => (ctx, { spot, c, ink }) => {
  ctx.beginPath();
  for (const [x, y, x2, y2] of some) {
    const [a, b] = [spot(x, y), spot(x2, y2)];
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
  }
  ink(ctx, width, c[color]);
};
/** Light round the snout and up between the eyes. */
const blaze = (color, { w = 11, y = 9.5, h = 9, up = 0, top = -20 } = {}) => (ctx, { spot, c, oval, paint }) => {
  const [px, py, cos] = spot(0, y);
  oval(ctx, px, py, w * cos, h);
  ctx.fillStyle = c[color];
  ctx.fill();
  if (up) paint(ctx, [[-up * 0.7, top], [up * 0.7, top], [up, -4], [up * 1.9, 6], [-up * 1.9, 6], [-up, -4]].map(([x, yy]) => spot(x, yy).slice(0, 2)), c[color]);
};

/** A mask: light cheeks and snout, a dark point down the forehead, light over the eyes. */
const mask = (color) => (ctx, { spot, c, paint }) => {
  const at = (some) => some.map(([x, y]) => spot(x, y).slice(0, 2));
  paint(ctx, at([[-22, 2], [-17, -5.500], [-11, -9.500], [-5.600, -8.500], [-2.600, -2], [0, 3], [2.600, -2], [5.600, -8.500], [11, -9.500], [17, -5.500], [22, 2], [21, 14], [10, 21], [0, 22], [-10, 21], [-21, 14]]), c[color]);
};
/** Curls: a few short bows. */
const curls = (some, color = "curl") => (ctx, { spot, at, c, ink }) => {
  ctx.beginPath();
  for (const [x, y, s = 3.200] of some) {
    const [px, py] = (spot ?? at)(x, y);
    ctx.moveTo(px - s, py + 0.6);
    ctx.quadraticCurveTo(px, py - s * 1.100, px + s, py + 0.6);
  }
  ink(ctx, 1.600, c[color]);
};

// ---------- bodies ----------
const CAT = {
  species: "cat", hip: [31, 61], long: [13.5, 13.5], back: [3, 1], round: [12.8, 11.8, 12.4, 10], stride: 31,
  neck: { from: [2.6, -4.6], at: 62, long: 6 },
  legs: {
    bn: { hip: [-2.4, 2.6], x: 28, bones: [9.6, 10.6], w: 8, thigh: 8.6 },
    bf: { hip: [4.6, 2.6], x: 37, bones: [9.6, 10.6], w: 7.6, thigh: 8 },
    fn: { hip: [-1.6, 4], x: 57, bones: [8.8, 9.4], w: 8 },
    ff: { hip: [5.6, 4], x: 65, bones: [8.8, 9.4], w: 7.6 },
  },
  tail: { on: 26, deg: [28, 72, 96, 60], long: [9.5, 9.5, 9, 8.5], round: [3.6, 3.4, 3.2, 3.1, 2.9], stiff: 0 },
  ears: { x: 14, y: -13.5, lean: 7, draw: EARS.cat },
  head: { at: [2.6, -10.6], w: 22.6, h: 18.8, turn: 17, shape: skull({ cheek: 0.05, chin: 0.08 }) },
  face: { eyes: [10.4, 0.6], nose: [0, 7.2], mouth: 3, lip: 4.1, cheek: [17, 7.6], whiskers: true },
  band: { at: 0.42, down: 1.5, w: 13.4 },
  colors: {},
};
const DOG = {
  species: "dog", hip: [30, 60], long: [14, 14], back: [2, 4], round: [12.6, 12, 13.4, 10.6], stride: 32,
  neck: { from: [3, -5], at: 58, long: 6.6 },
  legs: {
    bn: { hip: [-2.4, 3], x: 27, bones: [10, 11], w: 8.4, thigh: 9 },
    bf: { hip: [4.6, 3], x: 36, bones: [10, 11], w: 8, thigh: 8.4 },
    fn: { hip: [-1.4, 4.6], x: 57.5, bones: [9.4, 9.8], w: 8.4 },
    ff: { hip: [6, 4.6], x: 66, bones: [9.4, 9.8], w: 8 },
  },
  tail: { on: 42, deg: [64, 40, 20, 4], long: [7.5, 7.5, 7, 6.5], round: [4.4, 4.8, 4.8, 4, 2.6], stiff: 0.3 },
  ears: { x: 13.5, y: -13, lean: 10, draw: EARS.up },
  head: { at: [2.8, -10.4], w: 22.4, h: 18.8, turn: 21, lead: 2.6, shape: skull({ cheek: 0.06, chin: 0.06 }) },
  face: { eyes: [10.2, -1], nose: [0, 5.2], mouth: 5, lip: 4.6, big: 1.4, out: 2.6, cheek: [16.6, 7], snout: [10.4, 8, 4.4] },
  band: { at: 0.44, down: 1.5, w: 14 },
  colors: {},
};
const make = (base, more) => ({
  ...base, ...more,
  legs: Object.fromEntries(Object.entries(base.legs).map(([k, l]) => [k, { ...l, ...more.legs?.all, ...more.legs?.[k] }])),
  ...Object.fromEntries(["neck", "tail", "ears", "head", "face", "band", "colors"].map((k) => [k, { ...base[k], ...more[k] }])),
});

export const BREEDS = {
  // ---------- cats ----------
  tabby: make(CAT, {
    colors: { skin: "#f4a957", shade: "#de8d3d", light: "#fff1d8", sock: "#fff1d8", mark: "#cf7a2c", far: "#e2963f", sockFar: "#efd3a8" },
    tail: { tip: "#fff1d8", tipFrom: 9, rings: [3, 5, 7], ringFill: "#cf7a2c" },
    coat: all(belly(0.3), stripes([[0.2, 0.8], [0.42, 0.95], [0.64, 0.8]], "mark")),
    head: { marks: all(blaze("light", { w: 10.6, y: 11, h: 7.6 }), lines([[0, -19, 0, -11], [-6, -18, -5.4, -12.4], [6, -18, 5.4, -12.4], [-21, 1.4, -17.5, 2], [-21, 6, -17.8, 5.4], [21, 1.4, 17.5, 2], [21, 6, 17.8, 5.4]], "mark")) },
  }),
  tuxedo: make(CAT, {
    colors: { skin: "#4a4152", shade: "#3a3242", light: "#fffaf4", sock: "#fffaf4", far: "#3f3747", sockFar: "#e6dde0", inner: "#f2a5a4" },
    tail: { tip: "#fffaf4", tipFrom: 10 },
    coat: belly(0.36),
    head: { marks: blaze("light", { w: 11.4, y: 11.4, h: 9, up: 3.2, top: -13 }) },
    face: { iris: "#9ed08a", irisLight: "#e6f7c8", noseFill: "#ef8a93" },
  }),
  siamese: make(CAT, {
    round: [12, 11, 11.8, 9.4],
    colors: { skin: "#f8ecdc", shade: "#e3d1be", light: "#fff8ee", leg: "#f2e2cf", sock: "#7a5a50", far: "#dcc8b5", sockFar: "#674a42", ear: "#7a5a50", earFar: "#674a42", mask: "#8a675a", tail: "#7a5a50", inner: "#c99384" },
    legs: { all: { high: 0.7 } },
    tail: { round: [3.2, 3, 2.8, 2.6, 2.4] },
    ears: { x: 15, y: -12.4, lean: 13 },
    head: { w: 21.6, h: 18.4, marks: (ctx, how) => { const [x, y, s] = how.spot(0, 5); how.oval(ctx, x, y, 14.5 * s, 12.5); ctx.fillStyle = how.c.mask; ctx.globalAlpha = 0.35; ctx.fill(); how.oval(ctx, x, y + 1.6, 10.8 * s, 10.4); ctx.globalAlpha = 1; ctx.fill(); } },
    face: { iris: "#6fb4e8", irisLight: "#d2ecff", noseFill: "#46252a" },
  }),
  calico: make(CAT, {
    colors: { skin: "#fffaf2", shade: "#e9dcd2", light: "#fffaf2", far: "#ebdfd6", mark: "#f0a153", dark: "#57495a", ear: "#f0a153", earFar: "#57495a", inner: "#ffc3b4" },
    legs: { fn: { sock: "#fffaf2" }, bn: { sock: "#fffaf2" } },
    tail: { tip: "#57495a", tipFrom: 7 },
    coat: all(patch(0.14, 0.62, 10.500, 9, "mark"), patch(0.62, 0.86, 8.600, 7, "dark"), patch(0.4, 1, 5, 4, "mark")),
    head: { marks: all(dab(-13, -12, 12.500, 12, "mark", 0.3), dab(14, -12.500, 11, 11, "dark", -0.3), blaze("light", { w: 9.600, y: 11, h: 7.600 })) },
    face: { iris: "#a8c46a", irisLight: "#eef6cc", noseFill: "#ef8a93" },
  }),
  longhair: make(CAT, {
    round: [14.800, 14, 15.200, 13.400], fur: 2.300,
    colors: { skin: "#fdf6ee", shade: "#e6d9d0", light: "#ffffff", far: "#eadfd7", sock: "#fdf6ee", sockFar: "#eadfd7", curl: "#d9c8be", inner: "#ffc3b4" },
    tail: { round: [4, 7, 8.800, 8, 4], fur: 2.200, long: [9, 9.500, 9, 8] },
    coat: curls([[0.2, 0.2, 3], [0.5, -0.1, 3], [0.8, 0.35, 3.200], [0.72, -0.5, 3]]),
    ears: { x: 14.600, y: -12.600, lean: 9 },
    head: { w: 23.600, h: 19, 
      // Its cheeks are two tufts, and one stands up between its ears.
      shape: skull({ cheek: 0.06, chin: 0.05 }).flatMap(([x, y]) => {
        if (Math.abs(x) > 0.86 && y > 0.3) return [[x * 0.99, y - 0.12], [x * 1.3, y + 0.16], [x * 0.93, y + 0.14], [x * 1.12, y + 0.42], [x * 0.78, y + 0.3]].sort((a, b) => (x > 0 ? a[1] - b[1] : b[1] - a[1]));
        return [[x, y]];
      }),
      marks: curls([[-3, -14.500, 2.600], [4, -13.500, 2.400]]),
    },
    face: { iris: "#7fb7dd", irisLight: "#dff2ff", noseFill: "#ef8a93" },
    band: { w: 14 },
  }),
  british: make(CAT, {
    round: [14, 13.200, 13.800, 11.600],
    colors: { skin: "#97a3b8", shade: "#7d899f", light: "#a9b4c7", far: "#848fa5", sock: "#97a3b8", sockFar: "#848fa5", inner: "#e9b3b4" },
    legs: { all: { w: 8.800, high: 0 } },
    tail: { round: [4.400, 4.600, 4.600, 4.400, 3.800], long: [8.500, 8.500, 8, 7.500] },
    ears: { x: 15.600, y: -12.600, lean: 14, draw: EARS.small },
    coat: belly(0.24),
    head: { w: 24.200, h: 19.600, shape: skull({ cheek: 0.09, flat: 0.03, chin: 0.02 }), marks: blaze("light", { w: 11.600, y: 11, h: 7.600 }) },
    face: { eyes: [10.800, 0.4], iris: "#f0a53c", irisLight: "#ffe6a3", noseFill: "#5d5468", cheek: [17.600, 7.800] },
  }),
  black: make(CAT, {
    round: [12.200, 11.200, 12, 9.600],
    colors: { skin: "#463c4e", shade: "#372e3f", light: "#55495e", far: "#3a3143", sock: "#463c4e", sockFar: "#3a3143", inner: "#c98a96" },
    legs: { all: { high: 0 } },
    coat: belly(0.3),
    ears: { x: 14.600, y: -13.600, lean: 8 },
    face: { iris: "#f2c84b", irisLight: "#fff2b0", noseFill: "#2a1f30", lids: "#cbb6d2", line: "#cbb6d2" },
  }),
  // ---------- dogs ----------
  corgi: make(DOG, {
    hip: [27, 67], long: [16.5, 16.5], back: [1, 2], round: [12.6, 12, 13, 10.4], stride: 25, step: 0.8, lift: 0.7, seatFit: 0.8,
    neck: { from: [3, -5], at: 56, long: 8 },
    legs: {
      bn: { hip: [-1.6, 3], x: 25.5, bones: [6, 6.6], w: 8.4, thigh: 8.6 },
      bf: { hip: [5, 3], x: 34, bones: [6, 6.6], w: 8, thigh: 8 },
      fn: { hip: [-1, 4], x: 59, bones: [5.6, 6], w: 8.4 },
      ff: { hip: [6.4, 4], x: 67.5, bones: [5.6, 6], w: 8 },
    },
    colors: { skin: "#eda050", shade: "#d8883a", light: "#fffaf2", sock: "#fffaf2", far: "#d98c40", sockFar: "#ecdfcf" },
    tail: { on: 34, deg: [44, 60, 70, 70], long: [3, 2.6, 2.2, 1.6], round: [4.6, 4.8, 4.4, 3.6, 2.4], stiff: 0.1 },
    ears: { x: 14.5, y: -12.6, lean: 12, draw: EARS.tall, high: 9 },
    coat: belly(0.06),
    head: { marks: blaze("light", { w: 12.6, y: 10.6, h: 10, up: 3, top: -20 }) },
    face: { snout: null },
  }),
  shiba: make(DOG, {
    colors: { skin: "#e59a4f", shade: "#cf8238", light: "#fff3e2", sock: "#fff3e2", far: "#d18a42", sockFar: "#ecd8c0" },
    tail: { on: 58, deg: [96, 40, -42, -128], long: [8, 8, 7, 5.5], round: [4.6, 5.6, 5.8, 5.4, 3.8], stiff: 0.7, under: "#fff3e2" },
    ears: { x: 14, y: -13.4, lean: 9 },
    coat: belly(0.1),
    head: { w: 23, marks: all(dab(-13, 8.6, 9.4, 8.6, "light"), dab(13, 8.6, 9.4, 8.6, "light"), blaze("light", { w: 11, y: 10, h: 9.4 }), dab(-7.6, -9.4, 2.4, 1.7, "light"), dab(7.6, -9.4, 2.4, 1.7, "light")) },
    face: { snout: null },
  }),
  dachshund: make(DOG, {
    hip: [21, 69], long: [21, 21], back: [1, 1], round: [11, 10.600, 11.800, 9.600], stride: 24, step: 0.8, lift: 0.66, seatFit: 0.72,
    neck: { from: [2.600, -5], at: 54, long: 9 },
    legs: {
      bn: { hip: [-1.600, 2.600], x: 19.500, bones: [5.200, 6], w: 7.600, thigh: 7.800 },
      bf: { hip: [4.600, 2.600], x: 27.500, bones: [5.200, 6], w: 7.200, thigh: 7.200 },
      fn: { hip: [-1, 3.600], x: 62, bones: [4.800, 5.400], w: 7.600 },
      ff: { hip: [6, 3.600], x: 70, bones: [4.800, 5.400], w: 7.200 },
    },
    colors: { skin: "#8b5644", shade: "#744436", light: "#e2a468", sock: "#e2a468", far: "#774839", sockFar: "#c78b54", ear: "#6f4033", earFar: "#623629" },
    tail: { on: 30, deg: [34, 18, 4, -6], long: [7, 7, 6.500, 6], round: [3.800, 3.400, 2.900, 2.300, 1.500] },
    ears: { x: 16.600, y: -10.600, lean: 4, draw: EARS.long, flop: 1.100, over: true, both: true },
    coat: belly(0.3),
    head: { at: [3.600, -9.600], w: 20.600, h: 17.400, lead: 5, marks: all(blaze("light", { w: 10.600, y: 9.400, h: 7.800 }), dab(-7.400, -8.800, 2.500, 1.900, "light"), dab(7.400, -8.800, 2.500, 1.900, "light")) },
    face: { eyes: [9.400, -0.600], out: 4.600, big: 1.500, cheek: [15.400, 6.600], snout: [9.600, 7.200, 3.600], snoutFill: "#e2a468" },
  }),
  poodle: make(DOG, {
    round: [12.600, 11.400, 14, 11.600], fur: 1.900,
    colors: { skin: "#d9a27a", shade: "#c08a62", light: "#e8bc98", far: "#c4906a", sock: "#e8bc98", sockFar: "#d0a07c", ear: "#c98f66", earFar: "#b57e57", curl: "#a9714b" },
    legs: { all: { w: 9.400, high: 0.44 } },
    tail: { on: 48, deg: [70, 22, 0, 0], long: [8.500, 7, 2, 2], round: [3, 3, 3.200, 3.200, 3], pom: 7.400 },
    ears: { x: 17.800, y: -7.600, lean: 4, draw: EARS.cloud, flop: 0.8, over: true, both: true },
    coat: curls([[0.12, 0.3], [0.38, -0.2], [0.62, 0.4], [0.86, 0], [0.7, -0.6]]),
    head: {
      w: 20.600, h: 18, fur: 1,
      marks: blaze("light", { w: 10.400, y: 9.400, h: 8 }),
      front: (ctx, { spot, c }) => {
        const [x] = spot(0, 0);
        ctx.save();
        ctx.translate(x * 0.6, -15);
        path(ctx, "M-12.500 5C-17.500 3.500-17.500-4-12.500-5.500-13-11-6.500-14-3-11.200 0-15.500 7-14 7.500-10 13-11 16.500-5.500 13.500-1.800 16.500 1 14 6 9.500 5.500 6 8.500 1.500 7 0 5-3.500 8-9.500 8-12.500 5Z", c.head ?? c.skin);
        path(ctx, "M-8-3c1.500-2.600 5-2.600 6 0M2-5.500c2-2 5-1.500 5.500 1M-3 3c1.500-2 4.500-2 5.500 0", null, 1.500, c.curl);
        ctx.restore();
      },
    },
    face: { eyes: [9.200, 0.4], snout: null },
  }),
  husky: make(DOG, {
    round: [13, 12.600, 14.200, 11.400], fur: 0.5,
    colors: { skin: "#8790a6", shade: "#6f788e", light: "#fbfaf8", sock: "#fbfaf8", far: "#757e94", sockFar: "#dfe0e6", leg: "#fbfaf8", inner: "#f2c0b8" },
    legs: { fn: { sock: "#fbfaf8" }, bn: { sock: "#fbfaf8" } },
    tail: { on: 52, deg: [84, 46, -16, -84], long: [8.500, 8.500, 8, 6.500], round: [4.600, 6, 6.800, 6.400, 4], stiff: 0.5, fur: 0.8, under: "#fbfaf8" },
    ears: { x: 13.800, y: -13.600, lean: 8 },
    coat: belly(0.02),
    head: { w: 23, h: 19.200, marks: mask("light") },
    face: { eyes: [10, 0], iris: "#6db6ea", irisLight: "#d8f0ff", snout: null },
  }),
  frenchie: make(DOG, {
    hip: [31, 63.500], long: [12.500, 12.500], back: [2, 6], round: [12.600, 12.800, 15, 12], stride: 27, step: 0.86, lift: 0.8, seatFit: 0.9,
    neck: { from: [3, -5], at: 60, long: 4.600 },
    legs: {
      bn: { hip: [-2.400, 3], x: 28, bones: [8, 8.800], w: 8.800, thigh: 9.200 },
      bf: { hip: [4.600, 3], x: 37, bones: [8, 8.800], w: 8.400, thigh: 8.600 },
      fn: { hip: [-2, 4.400], x: 54.500, bones: [7.600, 8], w: 9.200 },
      ff: { hip: [6.400, 4.400], x: 64.500, bones: [7.600, 8], w: 8.800 },
    },
    colors: { skin: "#7c7788", shade: "#676274", light: "#f4ece6", far: "#6c6778", sock: "#7c7788", sockFar: "#6c6778", inner: "#f0b3b0" },
    legsHigh: 0,
    tail: { on: 24, deg: [30, 30, 30, 30], long: [2.400, 2, 1.600, 1.200], round: [3.600, 3.600, 3.200, 2.800, 2] },
    ears: { x: 14, y: -12, lean: 13, draw: EARS.bat, high: 8 },
    coat: belly(0.52),
    head: { at: [2, -11], w: 24, h: 18.800, lead: 1, shape: skull({ cheek: 0.1, flat: 0.08, chin: 0 }), marks: blaze("light", { w: 13.600, y: 10.600, h: 9, up: 2.200, top: -14 }) },
    face: { eyes: [11.600, -0.600], nose: [0, 4], mouth: 4.400, lip: 6, big: 1.500, out: 1, cheek: [18, 7.400], snout: null },
  }),
  golden: make(DOG, {
    hip: [30, 59], round: [13.4, 13, 14.4, 11.4], fur: 0.7,
    colors: { skin: "#f0c27c", shade: "#dba85c", light: "#fae3b6", far: "#dcae66", ear: "#d99a4c", sock: "#f7d69c", sockFar: "#e0b878" },
    tail: { on: 40, deg: [34, 44, 34, 16], long: [8.5, 8.5, 8, 7], round: [4, 5.6, 6.6, 5.8, 2.8], stiff: 0.15, fur: 1, under: "#fae3b6" },
    ears: { x: 17.4, y: -10.4, lean: 3, draw: EARS.flop, flop: 1, over: true, both: true },
    coat: belly(0.12),
    head: { w: 22, h: 19.4, marks: all(blaze("light", { w: 11.6, y: 9.4, h: 9 })) },
    face: { eyes: [9.4, -1], snout: null },
  }),
};
export const breedOf = (name) => BREEDS[name] ?? BREEDS.tabby;
