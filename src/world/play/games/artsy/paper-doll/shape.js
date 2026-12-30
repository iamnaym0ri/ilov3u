// Her measurements as numbers: where every edge of her runs, so that whatever she wears can be cut to fit exactly. Doll space is
// 240 x 400, feet on the ground at about 374. "left" and "right" are always as one sees her. She stands on her left leg (as one
// sees it), the other foot a little out; hips and shoulders lean against each other; the right arm is bent, its hand can hold things.
export const n1 = (v) => Math.round(v * 100) / 100;

/** A smooth line through points (Catmull-Rom, as curves). `move`: false goes on from where the path is. */
export function through(points, move = true) {
  let d = move ? `M${n1(points[0][0])} ${n1(points[0][1])}` : `L${n1(points[0][0])} ${n1(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i - 1] ?? points[i], b = points[i], c = points[i + 1], e = points[i + 2] ?? c;
    d += `C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (e[0] - b[0]) / 6)} ${n1(c[1] - (e[1] - b[1]) / 6)} ${n1(c[0])} ${n1(c[1])}`;
  }
  return d;
}
/** A smooth function through [at, value] pairs that never swings past them. */
export function curve(table) {
  const n = table.length, x = table.map((p) => p[0]), y = table.map((p) => p[1]);
  const s = [], m = [];
  for (let i = 0; i < n - 1; i++) s.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i]));
  return (at) => {
    const v = Math.min(x[n - 1], Math.max(x[0], at));
    let i = 0;
    while (i < n - 2 && v > x[i + 1]) i++;
    const h = x[i + 1] - x[i], t = (v - x[i]) / h, t2 = t * t, t3 = t2 * t;
    return y[i] * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t) + y[i + 1] * (3 * t2 - 2 * t3) + m[i + 1] * h * (t3 - t2);
  };
}

// ---------------------------------------------------------------- the torso: [height, x] down each side
const TORSO = {
  left: curve([[126, 114.6], [133, 114.3], [137, 112.9], [140.2, 109.4], [142.6, 104.6], [145, 99.8], [148, 97.6], [153, 98], [160, 99.4], [166, 100.8], [173, 102.8], [181, 105], [187, 103.6], [193, 98.6], [199, 94.2], [204, 92.8], [210, 92.8], [216, 93.4]]),
  right: curve([[126, 127], [131, 127.2], [135, 128.4], [137.4, 131.8], [139, 135.4], [141.2, 140], [144.4, 143], [149, 143.2], [157, 142], [164, 140.6], [172, 138], [181, 135.4], [188, 136], [195, 138.8], [203, 142], [211, 143.4], [218, 143.4]]),
};
/** Her edges at a height between the neck (126) and the crotch (216): [left, right]. */
export const torsoAt = (y) => [TORSO.left(y), TORSO.right(y)];

// ---------------------------------------------------------------- the legs
const LEGS = {
  left: {
    outer: curve([[199, 94.2], [204, 92.8], [210, 92.8], [218, 93.6], [228, 95], [244, 98], [262, 101.2], [276, 102.8], [286, 102.8], [296, 101.8], [308, 100.2], [320, 100.6], [332, 103.2], [344, 106.2], [352, 106.8], [358, 105.8]]),
    inner: curve([[199, 119.6], [215, 119.6], [226, 119.2], [242, 118], [262, 116.4], [276, 115.8], [286, 116.6], [296, 115.8], [308, 116.4], [318, 116.2], [330, 114.8], [342, 114], [352, 114.2], [358, 115.2]]),
  },
  right: {
    inner: curve([[199, 120], [215, 120.2], [226, 120.8], [242, 122.6], [262, 125.4], [276, 127], [286, 126.8], [296, 127.4], [308, 128], [320, 130], [332, 133], [344, 135.6], [352, 136.2], [358, 135.4]]),
    outer: curve([[199, 140.6], [203, 142], [211, 143.4], [218, 143.6], [230, 143.2], [246, 142.4], [262, 141.4], [276, 141], [286, 141.6], [296, 142.2], [308, 144], [320, 145], [332, 144.8], [344, 144], [352, 144.2], [358, 145.2]]),
  },
};
/** A leg's edges at a height between the hip (200) and the ankle (358): [left, right]. */
export const legAt = (side, y) => (side === "left" ? [LEGS.left.outer(y), LEGS.left.inner(y)] : [LEGS.right.inner(y), LEGS.right.outer(y)]);

const steps = (from, to, by = 4) => {
  const n = Math.max(1, Math.round(Math.abs(to - from) / by));
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
};
/** A closed piece between two heights of something with a left and a right edge. `grow`: how far from the skin (a number, or by height); `top`, `bottom`: how far these edges bow down. */
function band(at, y0, y1, { grow = 0, top = 0, bottom = 0, by = 4 } = {}) {
  const g = typeof grow === "function" ? grow : () => grow;
  const left = steps(y0, y1, by).map((y) => [at(y)[0] - g(y), y]), right = steps(y1, y0, by).map((y) => [at(y)[1] + g(y), y]);
  const [bl, br] = [left.at(-1), right[0]], [tl, tr] = [left[0], right.at(-1)];
  return `${through(left)}Q${n1((bl[0] + br[0]) / 2)} ${n1(y1 + bottom * 2)} ${n1(br[0])} ${n1(br[1])}${through(right, false)}Q${n1((tl[0] + tr[0]) / 2)} ${n1(y0 + top * 2)} ${n1(tl[0])} ${n1(tl[1])}Z`;
}
export const torsoPath = (y0, y1, options) => band(torsoAt, y0, y1, { by: 3, ...options });
export const legPath = (side, y0, y1, options) => band((y) => legAt(side, y), y0, y1, options);

// ---------------------------------------------------------------- the feet
// Seen a little from above: the left one points at us, the right one is turned out.
const FEET = {
  left: { in: [[114.8, 356], [116.2, 361], [118, 366.4], [118.4, 370.6], [116.2, 374]], out: [[111.2, 375.4], [105.8, 375], [102, 373], [101.4, 369.2], [102.8, 364.4], [104.8, 359.6], [106.2, 356]] },
  right: { in: [[144.8, 356], [147.6, 360.4], [152.2, 364.2], [157.2, 367.4], [160.6, 370.6], [160.8, 373.8]], out: [[157.2, 375.6], [151.6, 375], [145.8, 373.2], [140.2, 372.2], [136, 370.8], [134, 366.8], [134.8, 361.4], [135.7, 356]] },
};
/** The outline of a foot, open at the ankle (356). */
export function footPath(side, grow = 0) {
  const all = [...FEET[side].in, ...FEET[side].out];
  if (!grow) return through(all);
  const cx = all.reduce((sum, p) => sum + p[0], 0) / all.length, cy = 366;
  return through(all.map(([x, y]) => { const l = Math.hypot(x - cx, y - cy) || 1; return [x + ((x - cx) / l) * grow, y <= 356 ? y : y + ((y - cy) / l) * grow]; }));
}
/** Its points, from the ankle's right side round to the left. */
footPath.points = (side) => [...FEET[side].in, ...FEET[side].out];
/** Leg and foot in one (socks, tights), from `y0` down. */
export function sockPath(side, y0, { grow = 0, top = 0 } = {}) {
  const g = typeof grow === "function" ? grow : () => grow;
  const left = steps(352, y0).map((y) => [legAt(side, y)[0] - g(y), y]), right = steps(y0, 352).map((y) => [legAt(side, y)[1] + g(y), y]);
  const foot = [...FEET[side].in, ...FEET[side].out], cx = foot.reduce((sum, p) => sum + p[0], 0) / foot.length, e = g(366);
  const around = foot.map(([x, y]) => { const l = Math.hypot(x - cx, y - 366) || 1; return [x + ((x - cx) / l) * e, y + (y > 358 ? ((y - 366) / l) * e : 0)]; });
  const tl = left.at(-1), tr = right[0];
  return `${through([...right, ...around, ...left])}Q${n1((tl[0] + tr[0]) / 2)} ${n1(y0 + top * 2)} ${n1(tr[0])} ${n1(tr[1])}Z`;
}

// ---------------------------------------------------------------- the arms
// `t` runs along an arm: 0 at the shoulder, 0.5 at the elbow, 1 at the wrist.
const ARMS = {
  left: { shoulder: [102, 152.4], elbow: [89.8, 187.4], wrist: [84.6, 219], cap: [[102.8, 143.5], [98.6, 146.2]] },
  right: { shoulder: [138.8, 147.4], elbow: [153.2, 184.6], wrist: [170.6, 159.6], cap: [[137.6, 139.900], [142, 142.5]] },
};
const THICK = curve([[0, 5.5], [0.1, 5.4], [0.2, 4.95], [0.3, 4.7], [0.42, 4.1], [0.5, 3.95], [0.6, 4.35], [0.7, 4.2], [0.86, 3.3], [1, 2.95]]);
/** The middle of an arm at `t`: { x, y, r (half its width), angle (of its direction, degrees), nx, ny (across it) }. */
export function armAt(side, t) {
  const { shoulder, elbow, wrist } = ARMS[side], low = t > 0.5;
  const [a, b] = low ? [elbow, wrist] : [shoulder, elbow], u = low ? t * 2 - 1 : t * 2;
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
  return { x: a[0] + dx * u, y: a[1] + dy * u, r: THICK(t), angle: (Math.atan2(dy, dx) * 180) / Math.PI, nx: dy / l, ny: -dx / l };
}
const crossing = (p, q, r, s) => {
  const d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]);
  if (Math.abs(d) < 1e-6) return null;
  const u = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d, v = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d;
  return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u] : null;
};
/** One edge of an arm from t0 to t1 as points. `way`: 1 or -1, which side of its middle. The elbow is rounded outside and creased inside. */
function armEdge(side, way, t0, t1, g) {
  const at = (t) => { const one = armAt(side, t), r = one.r + g(t); return [one.x + one.nx * r * way, one.y + one.ny * r * way]; };
  const some = (a, b) => { const n = Math.max(1, Math.round((b - a) / 0.05)); return Array.from({ length: n + 1 }, (_, i) => at(a + ((b - a) * i) / n)); };
  if (t1 <= 0.5 || t0 > 0.5) return some(t0, t1);
  const up = some(t0, 0.4999), down = some(0.5001, t1);
  const one = armAt(side, 0.4999), two = armAt(side, 0.5001);
  const turn = one.nx * two.ny - one.ny * two.nx; // < 0: it bends towards +n
  if (turn * way < 0) {
    for (let i = up.length - 1; i > 0; i--) for (let j = 0; j < down.length - 1; j++) {
      const hit = crossing(up[i - 1], up[i], down[j], down[j + 1]);
      if (hit) return [...up.slice(0, i), hit, ...down.slice(j + 1)];
    }
    return [...up, ...down.slice(1)];
  }
  const { elbow } = ARMS[side], r = one.r + g(0.5);
  let from = Math.atan2(one.ny * way, one.nx * way), to = Math.atan2(two.ny * way, two.nx * way);
  while (to - from > Math.PI) to -= Math.PI * 2;
  while (to - from < -Math.PI) to += Math.PI * 2;
  const n = Math.max(1, Math.round(Math.abs(to - from) / 0.5));
  const round = Array.from({ length: n - 1 }, (_, i) => { const a = from + ((to - from) * (i + 1)) / n; return [elbow[0] + Math.cos(a) * r, elbow[1] + Math.sin(a) * r]; });
  return [...up, ...round, ...down];
}
const PIT = 0.15; // where the arm leaves the body, along its inner edge
/** Both edges of an arm as points: { out: from the top of the shoulder, in: from the armpit }, each from t0 to t1. */
export function armEdges(side, t0 = 0, t1 = 1, grow = 0) {
  const g = typeof grow === "function" ? grow : () => grow;
  const outWay = side === "left" ? -1 : 1, { cap } = ARMS[side], e = g(0);
  const out = armEdge(side, outWay, Math.max(t0, 0.04), t1, g);
  return { out: t0 === 0 ? [[cap[0][0] + outWay * e * 0.2, cap[0][1] - e * 0.95], [cap[1][0] + outWay * e * 0.7, cap[1][1] - e * 0.7], ...out] : out, in: armEdge(side, -outWay, Math.max(t0, PIT), t1, g) };
}
/** A closed sleeve: from t0 (0: the armhole) to t1. `grow`: how far from the skin (a number, or by t); `bow`: how far its end is rounded. */
export function armPath(side, t0 = 0, t1 = 1, { grow = 0, bow = 0 } = {}) {
  const { out, in: inner } = armEdges(side, t0, t1, grow);
  const a = out.at(-1), b = inner.at(-1), end = armAt(side, t1), dir = [-end.ny, end.nx];
  return `${through(out)}Q${n1((a[0] + b[0]) / 2 + dir[0] * bow * 2)} ${n1((a[1] + b[1]) / 2 + dir[1] * bow * 2)} ${n1(b[0])} ${n1(b[1])}${through([...inner].reverse(), false)}Z`;
}
/** A line across an arm at `t` (a hem, a cuff, a bracelet), bowed towards the hand. */
export function armAcross(side, t, { grow = 0, bow = 1.2 } = {}) {
  const one = armAt(side, t), r = one.r + grow, w = side === "left" ? -1 : 1;
  const a = [one.x + one.nx * r * w, one.y + one.ny * r * w], b = [one.x - one.nx * r * w, one.y - one.ny * r * w];
  return `M${n1(a[0])} ${n1(a[1])}Q${n1(one.x - one.ny * bow * 2)} ${n1(one.y + one.nx * bow * 2)} ${n1(b[0])} ${n1(b[1])}`;
}

/** Where everything is. (Heights on her middle line unless they say otherwise; every point is [x, y].) */
export const BODY = {
  crown: 52, brow: 85, eyes: { left: [104, 99.6], right: [137.6, 99.6] }, nose: [121.4, 111], mouth: [121.2, 118], chin: 129,
  head: { x: 120, y: 90, left: 84.5, right: 155.5 }, // (the skull without hair; hair adds 5 to 7 all round)
  hair: { left: 77.5, right: 162.5, top: 45.5, fringe: 88 }, // (the outline of every hairdo on the skull, without tails and buns: hats sit on this)
  ears: { left: [85.4, 101], right: [154.8, 101] },
  neck: 134, collar: { left: [113.4, 137.4], pit: [120.6, 144.4], right: [129.2, 136] },
  shoulders: { left: [98.6, 146.2], right: [142, 142.5] }, // (the points of the shoulders; the left one is lower)
  armholes: { left: [[102.8, 143.5], [102.6, 163.4]], right: [[137.6, 139.9], [138.8, 160.4]] }, // (top, armpit: an arm covers what's outside this line)
  bust: 162, underbust: 172, waist: 182, hips: 206, crotch: 216,
  knees: { left: [109.6, 286], right: [134.2, 286] },
  ankles: { left: [110.4, 351], right: [140.2, 351] },
  soles: { left: [110, 375], right: [148, 375] }, toes: { left: [109, 374], right: [159, 373] }, ground: 375,
  arms: ARMS,
  hands: { left: [83, 229], right: [174.4, 150.8] },
  grip: { at: [174.6, 151.2], angle: 7 }, // what she holds goes through here; angle: how far its upper end leans right
};
/** A point part-way along an arm (0 at the shoulder, 1 at the wrist). */
export const along = (side, t) => { const { x, y } = armAt(side, t); return [x, y]; };
