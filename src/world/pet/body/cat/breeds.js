// The seven cats: how long and how full each of them is, its skull, its ears, its tail, its coat and its colours, and the one small
// habit nobody else has. rig.js moves it, draw.js and face.js draw it. All on one sheet, 100 by 92, looking right, the ground at 86.
//   hip: where the hips are; long: both parts of the back; back: their angles; round: [belly, back] at hips, middle, chest, neck
//   legs: [from the hip or chest, where the foot stands, both bones, r: how thick at the top, the joint, the wrist]
//   quick: how fast it is, 1 like most; soft: how much of you it likes, 0 to 1 (feel.js)
//   stride: how far a round of steps takes it; poses: where this one lies or sits a little differently (poses.js)
import { clamp, mix } from "../bones.js";
import { dot, fill, line, still } from "./pen.js";
import { closed } from "./shapes.js";

const deepOf = (k) => Math.sqrt(Math.max(0, 1 - Math.min(1, k * k)));
const three = (a, b, c, t) => (t < 1 ? mix(a, b, t) : mix(b, c, t - 1));

// ---------- what's on a body ----------
/** A light underside: from `from` along the belly, up its chest, all the way to its throat; from the front a shirt. */
const under = (color, { from = 0.16, high = -0.55, chest = -0.05, wide = 7 } = {}) => (ctx, { at, c, roll, kc, front }) => {
  const top = three(0, 1.02, 1.95, roll), low = three(-1.6, -0.75, 0.05, roll);
  const pts = [];
  for (let i = 0; i <= 6; i++) pts.push(at(mix(from, 1, i / 6), mix(high, chest, (i / 6) ** 2) + top - 0.06 * Math.sin(i * 2.6)));
  pts.push(at(1, low), at(0.7, low), at(0.35, low), at(from - 0.03, low - 0.1));
  fill(ctx, closed(pts), c[color]);
  const deep = deepOf(kc);
  if (deep > 0.15) {
    const [x, y] = front;
    dot(ctx, x, y + 6, wide * deep * 1.05, 15 * deep, c[color]);
  }
};
/** One stripe from the back down, thick where it begins. */
const tiger = (some, color) => (ctx, { at, c, k, roll }) => {
  const path = new Path2D();
  for (const [t, long, w = 0.05, lean = 0.05] of some) {
    const [a, b, tip, m1, m2] = [at(t - w, 1.15), at(t + w, 1.15), at(t + lean, 1 - long), at(t + lean * 0.5 - w * 0.95, 1 - long * 0.5), at(t + lean * 0.5 + w * 0.95, 1 - long * 0.5)];
    path.moveTo(a[0], a[1]);
    path.quadraticCurveTo(m1[0], m1[1], tip[0], tip[1]);
    path.quadraticCurveTo(m2[0], m2[1], b[0], b[1]);
  }
  ctx.globalAlpha = clamp(Math.abs(k) * 1.7 - 0.3, 0, 1) * clamp(1.4 - roll, 0, 1);
  fill(ctx, path, c[color]);
  ctx.globalAlpha = 1;
};
/** A patch with a soft uneven edge, round `t`, `out`. */
const patch = (some, color) => (ctx, { at, c }) => fill(ctx, closed(some.map(([t, out]) => at(t, out))), c[color]);
/** A few short light strokes where its fur catches the light: [t, out, how long]. */
const nap = (some) => (ctx, { at, c, k, roll }) => {
  const path = new Path2D();
  for (const [t, out, long] of some) {
    const [a, b, m] = [at(t + long / 2, out), at(t - long / 2, out - 0.1), at(t, out + 0.07)];
    path.moveTo(a[0], a[1]);
    path.quadraticCurveTo(m[0], m[1], b[0], b[1]);
  }
  ctx.globalAlpha = clamp(Math.abs(k) * 1.7 - 0.5, 0, 1) * clamp(1 - roll, 0, 1);
  line(ctx, path, c.nap ?? c.shine, 1.1);
  ctx.globalAlpha = 1;
};
const NAP = [[0.56, 0.5, 0.1], [0.44, 0.3, 0.09]];
const all = (...some) => (ctx, q) => some.forEach((one) => one(ctx, q));
/** Bows across a thigh: [how far down the leg, how far in, where it ends]. */
const thighBars = (some, color, width = 2.2) => (ctx, { S, k, c, sit, ham }) => {
  const path = new Path2D();
  if (ham && sit > 0.3) {
    // Sitting they come over its haunch from behind.
    for (const [a, w, far] of [[-3.350, 0.15, 0.1], [-2.750, 0.17, 0.16], [-2.150, 0.16, 0.34]]) {
      path.moveTo(...ham.round(a - w, 1.05));
      path.quadraticCurveTo(...ham.round(a - w * 0.2, 0.7), ...ham.round(a + 0.5, far));
      path.quadraticCurveTo(...ham.round(a + w * 1.7, 0.75), ...ham.round(a + w, 1.05));
    }
    ctx.globalAlpha = clamp(sit * 1.5 - 0.5, 0, 1);
    fill(ctx, path, c[color]);
    ctx.globalAlpha = 1;
    return;
  }
  const s = k < 0 ? -1 : 1;
  for (const [i, a, b, down] of some) {
    const [x, y, r] = S[i];
    path.moveTo(x + a * r * s, y);
    path.quadraticCurveTo(x + ((a + b) / 2) * r * s, y + down * 0.2, x + b * r * s, y + down);
  }
  line(ctx, path, c[color], width);
};

// ---------- what a head wears ----------
const on = (color, ...shapes) => (ctx, { on: put, c }) => {
  for (const pts of shapes) fill(ctx, put(pts), c[color]);
};
/** Tapered strokes on the ball of the head: [x, y, x2, y2, how thick where it begins]. */
const strokes = (color, some) => (ctx, { spot, c }) => {
  const path = new Path2D();
  for (const [x, y, x2, y2, w = 1.5, bow = 0] of some) {
    const [a, b] = [spot(x, y), spot(x2, y2)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    const [mx, my] = [(a[0] + b[0]) / 2 + nx * bow, (a[1] + b[1]) / 2 + ny * bow];
    path.moveTo(a[0] + nx * w, a[1] + ny * w);
    path.quadraticCurveTo(mx + nx * w * 0.9, my + ny * w * 0.9, b[0], b[1]);
    path.quadraticCurveTo(mx - nx * w * 0.9, my - ny * w * 0.9, a[0] - nx * w, a[1] - ny * w);
    path.closePath();
  }
  fill(ctx, path, c[color]);
};
/** Its muzzle: two soft pads and a chin. `up`: how far the light goes up between its eyes. */
const pads = (color, { w = 6.6, h = 5, up = 0, wide = 3, chin = 1 } = {}) => (ctx, q) => {
  const { spot, c, yaw } = q;
  const [x, y, s] = spot(0, 7.6);
  const lead = yaw * 1.4;
  if (up) fill(ctx, q.on([[-wide * 0.6, up], [0, up - 1.6], [wide * 0.6, up], [wide, 0], [wide * 2.1, 6], [0, 9], [-wide * 2.1, 6], [-wide, 0]]), c[color]);
  dot(ctx, x + lead - w * 0.62 * s, y + 3.6, w * s, h, c[color]);
  dot(ctx, x + lead + w * 0.62 * s, y + 3.6, w * s, h, c[color]);
  if (chin) dot(ctx, x + lead, y + 8.6, w * 0.95 * s, 4.4, c[color]);
};
/** Three dots where its whiskers begin. */
const freckles = (color) => (ctx, { spot, c, yaw }) => {
  const path = new Path2D();
  for (const s of [-1, 1]) for (const [x, y] of [[4.6, 9.6], [6.6, 10.6], [5, 11.8]]) {
    const [px, py] = spot(x * s, y);
    path.rect(px + yaw * 1.1 - 0.38, py - 0.38, 0.76, 0.76);
  }
  fill(ctx, path, c[color]);
};

// ---------- ears ----------
// The right one from the front, its outer edge on the right; its foot is round and stands in the skull. d: the ear, in: its inside,
// deep: the shade in there, tuft: the fur that grows out of it, fold: the little pocket at its outer edge.
const CAT_EAR = {
  x: 11.8, y: -13.2, lean: 13, size: 1.08, far: 0.94,
  d: "M-7.600 2.400C-7-3.800-4.400-9.800-.6-13.900.500-15.100 2-15 2.800-13.700 6-8.600 8.100-3.400 7.900.8 7.700 4.800 4.200 7 0 7-4.400 7-7.900 5.600-7.600 2.400Z",
  in: "M-4.600 3C-4.100-2-2.200-6.700.6-10.100 1.300-10.900 1.900-10.700 2.300-9.900 4.500-5.900 5.900-2 5.700 1.200 5.500 4.800 2.900 6 .4 6-2.600 6-4.900 5.400-4.600 3Z",
  deep: "M.200 6C-.6 1.600.7-3.800 2.500-7.900 4.500-4.200 5.500-1 5.300 1.600 5.100 4.800 2.700 6 .2 6Z",
  tuft: "M-5 6.600C-5 3-3.900-.6-2.300-3-2.200-.8-1.700.8-.9 2-.5.2.3-1.400 1.400-2.600 1.300.4 2.200 3 3.800 6.600Z",
  fold: "M7.300-1.600C6.200-1.100 5.900.2 6.500 1.700",
};
const TALL_EAR = {
  x: 13, y: -9.6, lean: 27, size: 1.12, far: 0.95,
  d: "M-8.400 3C-7.900-4.600-4.900-12.600-.5-17.900.700-19.300 2.300-19.100 3-17.500 6.800-10.200 9-3.800 8.700 1.400 8.400 5.600 4.600 7.600 0 7.600-4.800 7.600-8.700 6.400-8.400 3Z",
  in: "M-5.300 3.400C-4.700-3-2.500-9.200.600-13.500 1.300-14.400 2-14.200 2.400-13.300 5-7.900 6.600-2.600 6.400 1.600 6.200 5.400 3.200 6.600.4 6.600-3 6.600-5.600 6-5.300 3.400Z",
  deep: "M.200 6.600C-.8 1.200.6-5.600 2.500-10.900 4.900-5.800 6.200-1.400 6 1.800 5.800 5.400 3 6.600.2 6.600Z",
  tuft: "M-5.400 6.800C-5.200 4-4.300 1.400-3-.6-2.900 1.200-2.400 2.600-1.600 3.600-1.200 2.400-.6 1.400.2.600.2 2.800 1 4.600 2.400 6.800Z",
  fold: "M8-1.200C6.800-.7 6.500.8 7.100 2.400",
};
const SMALL_EAR = {
  x: 13.200, y: -14, lean: 20, size: 1, far: 0.94,
  d: "M-7.400 2.400C-7-2.400-5.200-6.900-1.900-9.700-.1-11.300 2.500-11 3.800-9 6.400-5 8-1.400 7.800 1.600 7.600 5 4.200 6.600 0 6.600-4.200 6.600-7.700 5.400-7.400 2.400Z",
  in: "M-4.200 2.800C-3.900-.8-2.400-4.200.2-6.500 1.200-7.300 2.200-7.100 2.900-6.100 4.700-3.400 5.700-.8 5.600 1.400 5.400 4.600 2.900 5.700.4 5.700-2.400 5.700-4.500 5-4.200 2.800Z",
  deep: "M.400 5.700C-.2 2.400.9-1.700 2.500-4.800 4.400-2.300 5.300-.2 5.200 1.700 5 4.600 2.600 5.700.4 5.700Z",
  tuft: "M-4.800 6.200C-4.800 3.400-3.800.8-2.400-1-2.300.7-1.800 1.900-1 2.900-.6 1.600.1.4 1 -.4 1 2 1.900 4 3.300 6.200Z",
  fold: "M7.200-.8C6.200-.4 5.900.8 6.500 2",
};

// ---------- bodies ----------
/**
 * The fur on its chest, before the collar: [bow x, y, tip x, y, bow x, y, foot x, y] a lock, from its near side forward, from where
 * its neck begins. `big`: how much of it there is. Lying down it lies on the ground, and it swings a little late.
 */
const chest = (locks, { big = 1, from = [-7, -4], to = [8.500, -5], lines: some = [], on: [ox, oy] = [2.600, 8] } = {}) => (b, [x0, y0], k) => {
  const h = big * (1 + 0.16 * b.puff) * clamp(1.900 - b.roll, 0, 1);
  if (h < 0.05) return null; // (on its back its head lies on it)
  const s = k < 0 ? -1 : 1, flat = mix(0.9, 1, Math.abs(k)), way = mix(-1.500, 0, Math.abs(k));
  const y = (v) => Math.min(y0 + oy + v * h, 85.500 + v * 0.03), x = (v, low = 0) => x0 + ((v + way) * flat * h + ox * Math.abs(k) - b.sway * low * 0.8) * s;
  const path = new Path2D(), lines = new Path2D(), shade = new Path2D();
  path.moveTo(x(from[0]), y(from[1]));
  for (const [cx, cy, tx, ty, dx, dy, nx, ny] of locks) {
    path.quadraticCurveTo(x(cx, 0.6), y(cy), x(tx, 1), y(ty));
    path.quadraticCurveTo(x(dx, 0.8), y(dy), x(nx, 0.5), y(ny));
  }
  path.lineTo(x(to[0]), y(to[1]));
  path.closePath();
  for (const [ax, ay, cx, cy, tx, ty] of some) lines.moveTo(x(ax), y(ay)), lines.quadraticCurveTo(x(cx, 0.4), y(cy), x(tx, 0.7), y(ty));
  // What its chin throws on it.
  shade.moveTo(x(from[0]), y(from[1]));
  shade.quadraticCurveTo(x(-5), y(3.500), x(1), y(5.200));
  shade.quadraticCurveTo(x(8), y(6), x(11.500), y(1.500));
  shade.lineTo(x(to[0]), y(to[1]));
  shade.closePath();
  return { path, lines, shade };
};
const SHIRT = [[-6, 3, -3.400, 8.200, -1.600, 9.600, 0.600, 9.900], [1.900, 11, 3.900, 11.500, 4.300, 10.300, 4.600, 9.300], [5.600, 9.300, 6.900, 8.700, 7.300, 7.500, 8, 6.200], [9.400, 4, 9.900, 1.600, 9.900, -0.600, 9.200, -2.500]];
const SLEEK = [[-6, 3, -3, 8.200, -1.200, 9.600, 1.200, 10.200], [2.800, 11.400, 5, 11, 5.500, 9.600, 5.800, 8.400], [8.600, 7.200, 10.700, 4, 10.700, 1, 9.400, -2]];
const CAT = {
  species: "cat", hip: [30.5, 62], long: [13.2, 13.2], back: [2, 2], round: [[11.6, 11.6], [11.2, 10.6], [12.2, 10.8], [9.6, 9]], stride: 31, blade: 1, paw: 1,
  neck: { from: [2.4, -4.8], at: 62, long: 8 },
  legs: {
    bn: { hip: [-1.4, 2.6], x: 27, bones: [9, 8.8], r: [9.8, 6.3, 3.5] },
    bf: { hip: [4.6, 2.6], x: 36, bones: [9, 8.8], r: [8.8, 5.6, 3.4] },
    fn: { hip: [-1.6, 4.4], x: 57, bones: [8.4, 8.8], r: [6, 4.4, 3.4] },
    ff: { hip: [5.2, 4.4], x: 65, bones: [8.4, 8.8], r: [5.4, 4.1, 3.3] },
  },
  tail: {
    on: 24, long: [7.4, 7.2, 6.800, 6.400, 6, 5.400], round: [4.700, 4.200, 3.800, 3.500, 3.200, 2.800, 2.100],
    stand: [40, 62, 80, 88, 74, 38], walk: [56, 78, 92, 92, 62, 12], run: [20, 10, 5, 8, 16, 26],
  },
  ears: CAT_EAR,
  head: { at: [2.6, -10.600], turn: 17, r: 24 },
  face: { eyes: [10.400, 2.200], size: 1, slant: -3, nose: 8.600, cheek: [15.600, 8.600] },
  band: { at: 0.4, down: 2.4, w: 13 },
  ruff: chest(SHIRT, { lines: [[1.500, 6.200, 1, 8.500, 2.200, 10.600]] }),
  // (Every shade is a warm violet, never grey: dusk below and under its chin, far on the legs behind.)
  colors: { line: "#b98a7a", dusk: "rgba(138,52,96,.17)", far: "rgba(126,46,104,.2)", toe: "rgba(120,60,70,.75)", bean: "#f2919a", inner: "#ffc0b2", innerDeep: "#f59f9b", nose: "#ee7f8b", whisk: "rgba(90,45,65,.62)" },
};
const make = (more) => ({
  ...CAT, ...more,
  legs: Object.fromEntries(Object.entries(CAT.legs).map(([k, l]) => [k, { ...l, ...more.legs?.all, ...more.legs?.[k[0] === "b" ? "hind" : "front"], ...more.legs?.[k] }])),
  ears: { ...(more.ears?.of ?? CAT.ears), ...more.ears },
  ...Object.fromEntries(["neck", "tail", "head", "face", "band", "colors"].map((k) => [k, { ...CAT[k], ...more[k] }])),
});

export const BREEDS = {
  // Cheeky and greedy: broad tomcat cheeks, a round belly, a tiger's coat with an M on its forehead.
  tabby: make({
    habit: "blep", quick: 1, soft: 0.65,
    round: [[12, 11.700], [12.800, 10.700], [12.800, 11], [10.200, 9.600]],
    colors: { ink: "#4c1d1f", skin: "#f7a850", light: "#fff2dc", sock: "#fff2dc", mark: "#dc7a2b", line: "#c56a2e", dusk: "rgba(188,54,56,.19)", far: "rgba(150,40,80,.22)", shine: "#fcc57f", toe: "#c98f62", tuft: "#ffe6bf" },
    tail: { rings: [3, 5, 7, 9], tip: "light", tipFrom: 10 },
    coat: all(under("light", { from: 0.2, high: -0.58, chest: -0.06 }), tiger([[0.08, 0.8, 0.04, 0.02], [0.25, 1.1, 0.05, 0.03], [0.43, 1.2, 0.05, 0.04], [0.61, 1.05, 0.045, 0.05], [0.78, 0.8, 0.04, 0.05]], "mark"), nap(NAP)),
    thigh: thighBars([[1, -1.15, 0.1, 1.700], [3, -1.200, 0.2, 1.200], [5, -1.300, 0.15, 0.500]], "mark"),
    head: {
      top: -19.4,
      half: [[8, -19.400, 15, -16.600, 18.600, -10.600], [21, -6.600, 22, -2.200, 22.200, 2], [22.600, 4.800, 23.800, 7, 25.600, 8.800], [24, 9.800, 23, 10.400, 22.400, 11.400], [19.400, 16, 13, 18.800, 7, 19.200], [4.800, 20, 2.400, 20.200, 0, 20.200]],
      marks: strokes("mark", [[0, -20.500, 0, -10, 1.800], [-5, -20, -3.600, -11, 1.700, 0.6], [5, -20, 3.600, -11, 1.700, -0.6], [-10, -18, -7.800, -10.800, 1.500, 0.8], [10, -18, 7.800, -10.800, 1.500, -0.8], [-22.700, 1.600, -15.800, 2.900, 1.500, -0.8], [-23.400, 7, -16.200, 6.700, 1.500, -0.9], [22.700, 1.600, 15.800, 2.900, 1.500, 0.8], [23.400, 7, 16.200, 6.700, 1.500, 0.9]]),
      muzzle: all(pads("light", { w: 6.800, h: 5, up: -1.500, wide: 2 }), freckles("mark")),
    },
    face: { iris: { deep: "#4c7a36", main: "#86b84c", light: "#dff08f" } },
  }),
  // A gentleman: slim, upright, a white shirt, four gloves, the tip of his tail dipped in milk.
  tuxedo: make({
    habit: "nod", quick: 0.92, soft: 0.5,
    hip: [30.5, 61], round: [[11, 11], [10.4, 10.200], [11.800, 10.300], [9.200, 8.800]],
    colors: { ink: "#241532", skin: "#483c58", light: "#fffaf6", sock: "#fffaf6", line: "#8a7898", dusk: "rgba(44,6,58,.25)", far: "rgba(52,12,70,.27)", shine: "#66597a", toe: "#b3a0b8", inner: "#f0a7a6", innerDeep: "#cf7f88", tuft: "#dccfe4", lip: "#46152a", whisk: "#a99bb4", brow: "#cfc2dc", shut: "#c3b2d2", nose: "#ee8590" },
    tail: { tip: "light", tipFrom: 9, stand: [44, 68, 86, 94, 82, 44] },
    coat: all(under("light", { from: 0.44, high: -0.7, chest: 0.12, wide: 8 }), nap(NAP)),
    head: {
      top: -19.2,
      half: [[7.600, -19.200, 14.200, -16.600, 17.600, -11], [20.200, -6.800, 21.400, -2.200, 21.400, 2.400], [21.600, 5.200, 22.200, 7.200, 23.200, 9], [21.600, 10, 20.800, 10.800, 20, 12], [17, 16, 11.800, 18.400, 6.200, 18.800], [4.200, 19.600, 2.200, 19.800, 0, 19.800]],
      muzzle: all(pads("light", { w: 7.200, h: 5.400, up: -10, wide: 2.600 }), on("light", [[-10, 12], [0, 9], [10, 12], [8, 21], [-8, 21]])),
    },
    face: { iris: { deep: "#1f7a63", main: "#58c0a0", light: "#c8f5df" }, slant: -4, blush: 0.34 },
  }),
  // Slim and talkative: a wedge of a face on a long neck, ears like sails, legs like a dancer, sapphire eyes in a dark mask.
  siamese: make({
    poses: { sip: { neck: [-66, 11] } },
    habit: "chat", quick: 1.18, soft: 0.85,
    hip: [31, 58.500], long: [14, 14], round: [[9.400, 9.400], [8.400, 8.400], [9.800, 8.800], [7, 6.800]], stride: 33, blade: 1.3, paw: 0.88, apart: 5.4,
    neck: { long: 12.4, at: 68, from: [2, -4.400] },
    colors: { ink: "#3d1d24", skin: "#fdf3e4", light: "#fffaf0", sock: "#70504e", half: "#c9a593", mark: "#70504e", ear: "#70504e", tail: "#70504e", line: "#c3a08d", dusk: "rgba(150,72,100,.16)", far: "rgba(110,40,84,.2)", toe: "#3f2529", inner: "#d99f94", innerDeep: "#b57a72", mask: "#7a5752", veil: "#c9a594", saddle: "#f1dcc6", shine: "#fffcf6", nose: "#4a2a2e", lip: "#341a22", whisk: "#a48c86", bean: "#a8706c", brow: "#4a2a2e", tuft: "#c9a593", nap: "#fffdf8", chest: "#fffaf2" },
    legs: { all: { from: 5 }, hind: { bones: [10.600, 10.400], r: [8, 4.700, 2.700] }, front: { bones: [10, 10.200], r: [4.700, 3.300, 2.700] } },
    tail: { long: [7.800, 7.800, 7.600, 7.300, 6.900, 6.200], round: [3.400, 2.900, 2.500, 2.200, 2, 1.800, 1.300], stand: [44, 70, 90, 98, 86, 40], walk: [62, 84, 96, 96, 60, -2] },
    coat: all(patch([[-0.1, 1.4], [0, 0.2], [0.3, 0.1], [0.62, 0.35], [0.95, 0.5], [1, 1.4]], "saddle"), nap(NAP)),
    ears: { of: TALL_EAR },
    head: {
      at: [2.800, -11.400], top: -17, r: 21,
      half: [[6.600, -17, 12.600, -15.200, 16.200, -10.800], [19, -7.200, 20, -3, 19.400, 1], [18.800, 5.400, 16.600, 9.800, 13.200, 13.400], [10.600, 16.400, 8, 18.600, 4.800, 19.400], [3.200, 20, 1.600, 20.200, 0, 20.200]],
      marks: all(
        on("veil", [[-14, 0], [-10, -6.500], [-4, -7.500], [0, -12.500], [4, -7.500], [10, -6.500], [14, 0], [12, 8], [8.500, 15], [0, 22], [-8.500, 15], [-12, 8]]),
        on("mask", [[-12.400, 1.500], [-9, -4], [-4, -3.600], [0, -7.500], [4, -3.600], [9, -4], [12.400, 1.500], [10, 7.500], [7, 13], [0, 21], [-7, 13], [-10, 7.500]])),
    },
    face: { eyes: [9.2, 1.4], size: 1, slant: -9, nose: 9.2, out: 2.200, cheek: [13.400, 7.600], blush: 0.18, iris: { deep: "#1f5fae", main: "#4d9bee", light: "#c4e8ff" }, whiskers: 0.95 },
    band: { w: 10.4, down: 1, at: 0.4 },
    ruff: chest(SLEEK, { big: 0.8 }),
  }),
  // Moody and sweet: small and fine, a heart of a face, one orange ear, one dark one, and a heart on her thigh.
  calico: make({
    habit: "sulk", quick: 1.05, soft: 0.2,
    hip: [30.5, 62.500], long: [12.600, 12.600], round: [[11, 11.200], [10.600, 10.200], [11.400, 10.200], [9.200, 8.800]],
    colors: { ink: "#4f2433", skin: "#fffaf4", light: "#fffaf4", sock: null, mark: "#f5a552", dark: "#5a4a60", line: "#d3aba6", dusk: "rgba(168,76,124,.15)", far: "rgba(146,62,128,.19)", toe: "#cba3a4", earLeft: "#f5a552", earRight: "#5a4a60", tuft: "#fff3e8", whisk: "rgba(120,84,96,.7)", nap: "rgba(255,255,255,.7)" },
    tail: { tip: "dark", tipFrom: 8 },
    coat: all(
      patch([[0.1, 1.4], [0.06, 0.7], [0.14, 0.2], [0.24, -0.02], [0.33, 0.22], [0.42, 0.14], [0.5, 0.42], [0.53, 1.4]], "mark"),
      patch([[0.6, 1.4], [0.575, 0.75], [0.64, 0.36], [0.72, 0.46], [0.8, 0.24], [0.9, 0.5], [0.95, 1.4]], "dark"), nap([[0.24, 0.6, 0.1], [0.74, 0.7, 0.1]])),
    thigh: (ctx, { S, k, c, sit }) => {
      const [x, y] = S[mix(1, 2, sit) | 0];
      ctx.save();
      ctx.translate(x - 1.500 * k, y + mix(1, 0, sit));
      ctx.rotate(-0.22 * k);
      ctx.scale(Math.max(0.3, Math.abs(k)) * 1.05, 1.05);
      fill(ctx, still("M0 5.400C-4.600 2-6.600-.6-6.200-3.200-5.800-6-2.400-6.600 0-3.800 2.200-6.600 5.800-6.200 6.200-3.200 6.500-.4 4.400 2.200 0 5.400Z"), c.mark);
      ctx.restore();
    },
    head: {
      top: -18.8,
      half: [[7.200, -18.800, 14, -16.400, 17.800, -11], [20.600, -7, 22, -2.400, 22, 2.200], [22, 5.200, 23, 7.200, 24.200, 8.800], [22.200, 10, 21, 11, 19.800, 12.400], [16.400, 16.200, 10.600, 18.200, 5.600, 18.600], [3.800, 19.200, 1.800, 19.600, 0, 19.600]],
      marks: all(
        on("mark", [[-27, -22], [-6, -23], [-1.600, -18], [-3, -13.500], [-1.800, -9.500], [-4, -4.500], [-3.800, 0], [-6, 4.500], [-10.500, 5.500], [-13.500, 8.500], [-18, 6.500], [-27, 7]]),
        on("dark", [[4.400, -22], [27, -22], [27, 2], [21.500, 1], [18.500, -3.500], [15.500, -4], [13, -8.500], [8.600, -9.500], [7.600, -14], [4.600, -16.500]])),
    },
    face: { eyes: [10.3, 2.4], slant: 2, lids: 0.1, iris: { deep: "#a5701f", main: "#eab548", light: "#fff0ad" }, cheek: [15.200, 9], blush: 0.5 },
  }),
  // A cloud, and she knows it: a flat round face, tiny ears deep in her fur, a ruff, trousers, a plume, one eye of ice, one of honey.
  longhair: make({
    habit: "fluff", quick: 0.88, soft: 0.6,
    hip: [30.500, 63], long: [12.800, 12.800], round: [[13.600, 13.400], [14.200, 12.400], [15.400, 13], [13, 11.500]], stride: 28, apart: 7,
    neck: { long: 8.6 },
    colors: { ink: "#4a2a55", skin: "#fffdfb", light: "#ffffff", sock: null, line: "#c9b4d6", dusk: "rgba(156,96,190,.17)", far: "rgba(146,84,180,.2)", toe: "#c8aecb", toe2: "#c8aecb", inner: "#ffcabf", innerDeep: "#f7a9a6", tuft: "#ffffff", whisk: "rgba(130,96,144,.75)", curl: "#d9c6e2" },
    legs: { all: { sock: null }, hind: { bones: [8.200, 8], r: [11.400, 7.600, 4.500] }, front: { bones: [7.600, 7.800], r: [6.800, 5.500, 4.500] } },
    tail: { per: 1, round: [4.400, 6.800, 8.600, 9, 8, 5.600, 1.800], long: [7, 7, 7, 6.800, 6.400, 6], fur: [2.300, 3, 2.600, 3.200, 2.400], end: 1.5, stand: [44, 66, 84, 92, 78, 50], walk: [54, 76, 90, 88, 60, 20] },
    keep: [0, 2, 4, 6, 8, 10, 11, 13, 15, 17, 19, 21, 22, 23, 24, 25],
    locks: (b) => {
      const h = 1 + 0.3 * b.puff, s = b.sway * 0.3;
      return [-1.700 * h, 0, -1.500 * h, 0, 0, 0, (2.600 + s) * h, (2.800 + s) * h, 2.300 * h, 2.400 * h, 0, 0, 0, -1.300 * h, -1.500 * h, 0];
    },
    // Her ruff: five long locks, and they swing when she stops.
    ruff: chest([[-15, 4, -12.500, 11, -9.500, 10.800, -8, 8.600], [-8.200, 13, -5.600, 17, -3.400, 15.400, -2.600, 12.200], [-1.800, 17, 1.600, 20.600, 3, 17, 3.200, 13], [5, 16.600, 8.800, 16.600, 8.800, 13.600, 8.600, 10.400], [11.600, 11.600, 15, 9.600, 13.400, 6.600, 11.800, 0]],
      { big: 1.12, on: [1.500, 2.500], from: [-13, -5], to: [9.500, -6], lines: [[-6, 6, -6.500, 9, -5.300, 11.600], [0.6, 8.600, 0, 11.500, 1.200, 14.600], [6.600, 6.200, 6.200, 9, 7.200, 11.400]] }),
    head: {
      at: [2.400, -9.600], top: -17.600, r: 24.500,
      half: [[1.200, -20.600, 3.400, -20.800, 4.600, -17.700], [10.400, -17.600, 15.800, -14.800, 18.800, -9.800], [21, -6, 22, -2.600, 22.400, -0.200], [24.200, 1.600, 26.200, 2.800, 28.400, 3], [26.800, 4.600, 25.800, 6, 25.400, 7.400], [26, 9.400, 26.800, 10.800, 27.800, 11.800], [25.200, 12.400, 23, 12.800, 21.200, 13.400], [20.400, 15.200, 19, 16.800, 17, 18], [13.800, 17.800, 9.600, 19.400, 5.800, 19.900], [3.800, 20.500, 1.800, 20.700, 0, 20.700]],
      marks: strokes("curl", [[-1.800, -15.500, -3.400, -11, 0.7, 0.8], [2.400, -15.500, 3.200, -10, 0.7, -0.8], [-20, 2, -16, 4.600, 0.7, 0.6], [20, 2, 16, 4.600, 0.7, -0.6]]),
    },
    face: { eyes: [10.8, 2.6], size: 1.04, slant: -2, nose: 8, big: 0.92, iris: { deep: "#b8791e", main: "#f3ba4c", light: "#fff0ae" }, irisLeft: { deep: "#3b86bf", main: "#7cc3f0", light: "#dff5ff" }, blush: 0.5, cheek: [16.400, 9.200] },
    // (Long hair grows out of them and hides half of the pink.)
    ears: { of: SMALL_EAR, x: 13.400, y: -13, lean: 21, size: 0.96, tuft: "M-6 6.200C-5.800 2.600-4.600-.6-2.800-3-2.600-1.200-2 .200-1 1.200-.9-1 .200-3 1.600-4.600 1.700-2 2.600.2 4.400 1.600 4.600 3.200 4.800 4.600 4.600 6.200Z" },
    band: { w: 15, down: 3 },
  }),
  // Round, slow and content: hardly a neck, cheeks like a bun, copper eyes that are never quite open.
  british: make({
    habit: "nodOff", quick: 0.8, soft: 1,
    hip: [30.5, 63], long: [12.600, 12.600], round: [[13.400, 13.200], [14, 12.500], [14.400, 12.800], [13, 12]], stride: 28, blade: 0.5, paw: 1.14, apart: 7.4,
    neck: { long: 7.4 },
    colors: { ink: "#2a2348", skin: "#9cadc9", light: "#bccae0", sock: null, line: "#687597", dusk: "rgba(84,38,130,.19)", far: "rgba(74,34,120,.23)", shine: "#b7c5dd", toe: "#606c8e", toe2: "#606c8e", inner: "#eeb4b8", innerDeep: "#cf8f9c", tuft: "#cbd6e8", nose: "#6c6180", lip: "#46152a", whisk: "rgba(70,62,108,.7)", bean: "#a07f97", brow: "#606c8e" },
    legs: { all: { sock: null }, hind: { bones: [8.400, 8.200], r: [11.200, 7.400, 4.600] }, front: { bones: [7.800, 8], r: [7, 5.500, 4.600] } },
    tail: { long: [6.600, 6.400, 6, 5.600, 5.200, 4.600], round: [5.200, 5.200, 5, 4.800, 4.600, 4.200, 3.400], stand: [30, 48, 64, 74, 66, 44], walk: [44, 64, 80, 84, 66, 34] },
    coat: all(under("light", { from: 0.24, high: -0.62, chest: -0.16 }), nap(NAP)),
    ears: { of: SMALL_EAR, x: 14.200, y: -13.800, lean: 22 },
    head: {
      at: [2.200, -9.600], top: -19, r: 25.500,
      half: [[8.500, -19, 15.500, -16.200, 19.600, -10.400], [22.800, -5.800, 24.400, -0.800, 24.800, 4], [25.200, 9.400, 23, 14, 18.400, 17], [14, 19.700, 9, 20.500, 5.600, 20.500], [3.800, 20.900, 1.800, 21, 0, 21]],
      muzzle: pads("light", { w: 7.600, h: 5.800, chin: 1 }),
    },
    face: { eyes: [11.2, 2], size: 1.06, slant: 0, lids: 0.15, nose: 8.4, big: 1.1, lip: 4.200, iris: { deep: "#a8480f", main: "#f08a2c", light: "#ffd891" }, cheek: [17.400, 9.200], blush: 0.46, whiskers: 0.95 },
    band: { w: 15.500, down: 3.4 },
    ruff: chest(SLEEK, { big: 0.92 }),
  }),
  // Velvet: long and sleek, a line of moonlight down its back, and two full moons for eyes.
  black: make({
    poses: { sip: { neck: [-60, 10] } },
    habit: "moon", quick: 1.12, soft: 0.45,
    hip: [30.5, 60], long: [14, 14], round: [[10.400, 10.400], [9.200, 9.400], [11, 9.600], [8.200, 7.800]], stride: 32, blade: 1.4, paw: 0.96, apart: 5.8,
    neck: { long: 10, at: 64 },
    colors: { ink: "#170d24", skin: "#3e3452", light: "#4b4064", sock: null, line: "#22172f", dusk: "rgba(28,2,48,.34)", far: "rgba(32,4,56,.34)", shine: "#5b4f78", rim: "rgba(160,142,214,.55)", toe: "#8070a0", toe2: "#8070a0", inner: "#c58f9f", innerDeep: "#935f78", tuft: "#594b72", nose: "#1f1430", lip: "#c0aed8", whisk: "#a598bf", bean: "#b07f9e", brow: "#a598bf", shut: "#b3a2d0", blush: "#a45a86", nap: "rgba(150,130,200,.5)" },
    legs: { all: { sock: null }, hind: { bones: [9.600, 9.400], r: [8.900, 5.300, 3.100] }, front: { bones: [9, 9.400], r: [5.200, 3.800, 3] } },
    tail: { long: [7.900, 7.900, 7.700, 7.400, 7, 6.400], round: [3.900, 3.400, 3, 2.700, 2.400, 2.100, 1.500], stand: [34, 56, 80, 96, 92, 52], walk: [40, 60, 84, 100, 78, 14] },
    coat: all(under("light", { from: 0.3, high: -0.7, chest: -0.3 }), nap(NAP)),
    ears: { of: CAT_EAR, x: 12, y: -12, lean: 15, size: 1.18 },
    head: {
      at: [2.700, -10.800], top: -17.600, r: 22,
      half: [[7, -18.400, 13.400, -16.200, 17, -11.400], [19.800, -7.400, 21.200, -2.800, 21.200, 1.600], [21.200, 5.400, 20, 8.800, 17.800, 11.800], [15, 15.400, 10.200, 17.800, 5.600, 18.600], [3.800, 19.400, 1.800, 19.600, 0, 19.600]],
      muzzle: pads("light", { w: 6.200, h: 4.600 }),
    },
    face: { size: 1.08, slant: -5, iris: { deep: "#d39a1c", main: "#ffd94f", light: "#fffbc4" }, blush: 0.3, eyes: [10, 1.8] },
    band: { w: 11.8, down: 1.8 },
    ruff: chest(SLEEK, { big: 0.9 }),
  }),
};
