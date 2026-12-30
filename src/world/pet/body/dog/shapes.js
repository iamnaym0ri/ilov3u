// The dogs' drawing tools: soft lines with sharp tufts in them, curls, ribbons (ears, tails, legs) and hulls (snouts). They only
// put a path on a canvas or a Path2D; what's done with it say head.js and body.js.
//
// Outer lines are never drawn on top: everything that belongs together is stroked first, thick and dark, and then filled over it.
// So what grows out of one another (an ear, a shoulder, a cheek) has one outline and no seam.
import { RAD, clamp, mix } from "../bones.js";

export { RAD, clamp, mix };
/** 0 to 1 between `a` and `b`, soft at both ends. */
export const soft = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const between = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)];

/**
 * A closed line through `pts`: [x, y] is soft, [x, y, 1] a sharp corner (the tip of a tuft, or the notch between two).
 * `open`: it isn't closed.
 */
export function curve(ctx, pts, { open = false } = {}) {
  const n = pts.length, last = open ? n - 1 : n;
  let p = pts[0], o = open ? p : pts[n - 1], q = pts[1];
  ctx.moveTo(p[0], p[1]);
  for (let i = 0; i < last; i++) {
    const r = open && i === n - 2 ? q : pts[(i + 2) % n];
    const dx = q[0] - p[0], dy = q[1] - p[1], far = Math.sqrt(dx * dx + dy * dy) * 0.42;
    let ax = dx * 0.3, ay = dy * 0.3, bx = ax, by = ay;
    // (A handle is never longer than the way itself: a short step after a long one doesn't loop.)
    if (!p[2]) {
      const tx = q[0] - o[0], ty = q[1] - o[1], k = Math.min(1 / 6, far / (Math.sqrt(tx * tx + ty * ty) || 1));
      (ax = tx * k), (ay = ty * k);
    }
    if (!q[2]) {
      const tx = r[0] - p[0], ty = r[1] - p[1], k = Math.min(1 / 6, far / (Math.sqrt(tx * tx + ty * ty) || 1));
      (bx = tx * k), (by = ty * k);
    }
    ctx.bezierCurveTo(p[0] + ax, p[1] + ay, q[0] - bx, q[1] - by, q[0], q[1]);
    (o = p), (p = q), (q = r);
  }
  if (!open) ctx.closePath();
}

/**
 * Locks of hair along the straight way from `a` to `b`: what lies between the two (without them). `n` of them, `out` long (to the
 * left of the way for plus). Each swells and runs out into a tip `lean` of a lock further on; before zero it points back.
 */
export function tufts(a, b, n, out, lean = 0.35) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  const nx = dy / l, ny = -dx / l;
  const pts = [];
  const put = (t, o, sharp) => pts.push([a[0] + dx * t + nx * o, a[1] + dy * t + ny * o, sharp]);
  for (let i = 0; i < n; i++) {
    const big = out * (n > 1 ? 0.8 + 0.2 * Math.sin(((i + 0.7) / n) * 3.1416) : 1);
    // (Its long side is round, its short one straight.)
    if (lean >= 0) put((i + 0.36) / n, big * 0.7), put((i + 0.62 + lean) / n, big, 1);
    else put((i + 0.38 + lean) / n, big, 1), put((i + 0.64) / n, big * 0.7);
    if (i < n - 1) put((i + 1) / n, 0, 1);
  }
  return pts;
}

/** A cloud of curls: `n` round bows on an oval. `turn` in degrees; `big`: how far each stands out. */
export function cloud(ctx, x, y, rx, ry, n, turn = 0, big = 1.34) {
  const at = (i) => {
    const a = (i / n) * 6.28319 + turn * RAD;
    return [Math.cos(a), Math.sin(a)];
  };
  const p = at(0);
  ctx.moveTo(x + p[0] * rx, y + p[1] * ry);
  for (let i = 0; i < n; i++) {
    const q = at(i + 1), m = at(i + 0.5);
    ctx.quadraticCurveTo(x + m[0] * rx * big, y + m[1] * ry * big, x + q[0] * rx, y + q[1] * ry);
  }
  ctx.closePath();
}

/** The skin of two balls [x, y, r]: a snout, a toe, a jaw. */
export function hull(ctx, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
  if (d <= Math.abs(a[2] - b[2]) + 0.01) {
    const c = a[2] > b[2] ? a : b;
    ctx.moveTo(c[0] + c[2], c[1]);
    ctx.arc(c[0], c[1], c[2], 0, 6.28319);
    return;
  }
  const dir = Math.atan2(dy, dx);
  const open = Math.acos(clamp((a[2] - b[2]) / d, -1, 1));
  ctx.moveTo(a[0] + Math.cos(dir + open) * a[2], a[1] + Math.sin(dir + open) * a[2]);
  ctx.arc(a[0], a[1], a[2], dir + open, dir - open + 6.28319);
  ctx.arc(b[0], b[1], b[2], dir - open, dir + open);
  ctx.closePath();
}

/**
 * Both sides of a ribbon along `line` ([x, y, left, right]): soft points, to be put together into one outline. Left is on the left
 * hand looking along it (the page's y goes down).
 */
export function sides(line) {
  const n = line.length, left = [], right = [];
  for (let i = 0; i < n; i++) {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const [x, y, w, v = w] = line[i];
    left.push([x + (dy / l) * w, y - (dx / l) * w]);
    right.push([x - (dy / l) * v, y + (dx / l) * v]);
  }
  return [left, right];
}
/** The outline of a ribbon with a round end (and a round start, when `start`). */
export function ribbon(line, { start = false } = {}) {
  const [left, right] = sides(line);
  const n = line.length;
  const cap = (at, from) => {
    const dx = at[0] - from[0], dy = at[1] - from[1], l = Math.hypot(dx, dy) || 1, r = ((at[2] + (at[3] ?? at[2])) / 2) * 0.94;
    return [at[0] + (dx / l) * r, at[1] + (dy / l) * r];
  };
  const pts = [...left, cap(line[n - 1], line[n - 2]), ...right.reverse()];
  if (start) pts.push(cap(line[0], line[1]));
  return pts;
}

/** An oval as a path of its own. */
export function oval(ctx, x, y, rx, ry, turn = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), turn, 0, 6.28319);
}
/** `p`: a path made before; without one it's what's on the canvas. */
export function fill(ctx, color, p) {
  ctx.fillStyle = color;
  if (p) ctx.fill(p);
  else ctx.fill();
}
/** Small on the screen its lines are a touch finer (drawPet's `fine`). */
export const pen = { k: 1 };
export function ink(ctx, width, color, p) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width * pen.k;
  if (p) ctx.stroke(p);
  else ctx.stroke();
}
/** A path of its own: made once a frame, drawn as often as it's needed. */
export const made = (draw) => {
  const p = new Path2D();
  draw(p);
  return p;
};
/** Kept paths: what never changes is made once. */
const kept = new Map();
export function path(d) {
  let p = kept.get(d);
  if (!p) kept.set(d, (p = new Path2D(d)));
  return p;
}
