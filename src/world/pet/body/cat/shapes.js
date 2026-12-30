// The outlines a cat is made of: its body round the spine, a leg, a paw, a tail, with or without long fur. Only points and paths,
// no colours, no time. Every outline goes exactly through its points, so what the skeleton says is what's seen.
import { RAD, clamp, mix } from "../bones.js";

/** Smooth samples of a line of points with `m` numbers each, `per` between two, through every one of them. */
export function smooth(pts, per, m) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[i ? i - 1 : 0], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2 < n ? i + 2 : n - 1];
    for (let j = 0; j < per; j++) {
      const t = j / per, t2 = t * t, t3 = t2 * t;
      const a = -0.5 * t3 + t2 - 0.5 * t, b = 1.5 * t3 - 2.5 * t2 + 1, c = -1.5 * t3 + 2 * t2 + 0.5 * t, d = 0.5 * t3 - 0.5 * t2;
      const one = new Array(m + 2);
      for (let k = 0; k < m; k++) one[k] = p0[k] * a + p1[k] * b + p2[k] * c + p3[k] * d;
      out.push(one);
    }
  }
  out.push([...pts[n - 1].slice(0, m), 0, 0]);
  // (The way it goes at each of them, one unit long: the last two numbers.)
  for (let i = 0; i < out.length; i++) {
    const a = out[i ? i - 1 : 0], b = out[i + 1 < out.length ? i + 1 : i];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    out[i][m] = dx / l;
    out[i][m + 1] = dy / l;
  }
  return out;
}

/**
 * A closed path through all of `pts`. `locks[i]`: how far a lock of fur stands out between point i and the next (minus: it points
 * back), `way`: -1 when the points go round the other way (it looks left).
 */
export function closed(pts, locks = null, way = 1, path = new Path2D()) {
  const n = pts.length;
  path.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const h = locks?.[i] ?? 0;
    if (Math.abs(h) > 0.25) {
      // One lock: a round back, a tip that hangs over, and in again under it.
      const dx = p2[0] - p1[0], dy = p2[1] - p1[1], l = Math.hypot(dx, dy) || 1;
      const [tx, ty] = [dx / l, dy / l];
      const [nx, ny] = [ty * way, -tx * way];
      const up = Math.abs(h);
      // (How far the curve through the points stands out from the straight way there: the lock stands on the curve.)
      const bx = (p1[0] + p2[0] - p0[0] - p3[0]) / 8, by = (p1[1] + p2[1] - p0[1] - p3[1]) / 8;
      if (h > 0) {
        const tip = [p2[0] + nx * up + tx * up * 0.55, p2[1] + ny * up + ty * up * 0.55];
        path.quadraticCurveTo(p1[0] + dx * 0.55 + nx * up * 0.9 + bx, p1[1] + dy * 0.55 + ny * up * 0.9 + by, tip[0], tip[1]);
        path.quadraticCurveTo(p2[0] + nx * up * 0.45, p2[1] + ny * up * 0.45, p2[0], p2[1]);
      } else {
        const tip = [p1[0] + nx * up - tx * up * 0.55, p1[1] + ny * up - ty * up * 0.55];
        path.quadraticCurveTo(p1[0] + nx * up * 0.45, p1[1] + ny * up * 0.45, tip[0], tip[1]);
        path.quadraticCurveTo(p1[0] + dx * 0.45 + nx * up * 0.9 + bx, p1[1] + dy * 0.45 + ny * up * 0.9 + by, p2[0], p2[1]);
      }
    } else path.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  path.closePath();
  return path;
}
/** An open line through `pts`, from `a` to `b`. */
export function open(path, pts, a = 0, b = pts.length - 1) {
  path.moveTo(pts[a][0], pts[a][1]);
  for (let i = a; i < b; i++) {
    const p0 = pts[i > a ? i - 1 : a], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2 <= b ? i + 2 : b];
    path.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  return path;
}

const RUMP = [205, 235, 270, 305, 335].map((deg) => [Math.cos(deg * RAD), Math.sin(deg * RAD)]);
/**
 * The body round its spine. `S`: smooth samples [x, y, belly, back, …way] as if it looked right, from its hips to its neck. `k`: how
 * far it's turned (1 looks right, 0 at you), `mid`: what it turns round. Seen from the front it's an egg on its feet.
 * Gives the points of the outline (up its back, over its neck, down its front, round its rump) and `at(t, out)`: a place on its
 * coat, `t` 0 (hips) to 1 (neck), `out` 1 (back) to -1 (belly).
 */
export function torso(S, k, mid) {
  const n = S.length;
  const deep = Math.sqrt(Math.max(0, 1 - Math.min(1, k * k)));
  const s = k < 0 ? -1 : 1;
  const pts = [];
  let low = -1e9, wide = 0;
  if (deep > 0.02) for (const p of S) (low = Math.max(low, p[1] + p[2])), (wide = Math.max(wide, (p[2] + p[3]) / 2));
  const high = S[n - 1][1] - S[n - 1][3] * 0.4;
  // (`u`: how far round the egg, 0 at its lowest point, up its left side.)
  const add = (x, y, u) => {
    if (deep <= 0.02) return pts.push([mid + (x - mid) * k, y]);
    const a = u * 6.28319, soft = deep * deep;
    const ex = -Math.sin(a) * wide * (1 + 0.1 * Math.cos(a)), ey = mix(high, low, 0.5 + Math.cos(a) / 2);
    return pts.push([mid + (x - mid) * k + ex * s * deep, mix(y, ey, soft)]);
  };
  for (let i = 0; i < n; i++) {
    const [x, y, , b, dx, dy] = S[i];
    add(x + dy * b, y - dx * b, 0.1 + (i / (n - 1)) * 0.35);
  }
  const [hx, hy, hf, hb, hdx, hdy] = S[n - 1];
  add(hx + hdx * (hf + hb) * 0.42, hy + hdy * (hf + hb) * 0.42, 0.5);
  for (let i = n - 1; i >= 0; i--) {
    const [x, y, f, , dx, dy] = S[i];
    add(x - dy * f, y + dx * f, 0.9 - (i / (n - 1)) * 0.35);
  }
  // Round its rump: from the belly side to the back.
  const [x, y, f, b, dx, dy] = S[0];
  for (let i = 0; i < RUMP.length; i++) {
    const [c, q] = RUMP[i]; // (270: straight behind)
    const r = mix(f, b, i / (RUMP.length - 1));
    const ahead = q * r, out = c * r;
    add(x + dx * ahead + dy * out, y + dy * ahead - dx * out, 0.94 + i * 0.03);
  }
  const at = (t, out) => {
    const f = clamp(t, 0, 1) * (n - 1), i = Math.min(n - 2, Math.floor(f)), e = f - i;
    const p = S[i], q = S[i + 1];
    const w = out > 0 ? mix(p[3], q[3], e) * out : mix(p[2], q[2], e) * out;
    const px = mix(p[0], q[0], e) + mix(p[5], q[5], e) * w, py = mix(p[1], q[1], e) - mix(p[4], q[4], e) * w;
    return [mid + (px - mid) * k, py];
  };
  return { pts, at, n };
}

/**
 * The same body while it turns: `bow` (turn.js) says where every part of its back is on the page. Seen from anywhere a round body is
 * as wide as the balls it's made of, so its outline is the line round all of them; standing nearly straight it's its own again.
 */
export function turnedTorso(S, bow, mid) {
  const n = S.length;
  const flat = torso(S, 1, mid);
  const balls = new Array(n), put = new Array(n);
  let [ox, oy, fx, fy] = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    const [x, y, f, b, dx, dy] = S[i], off = (b - f) / 2;
    const c = [x + dy * off, y - dx * off];
    const [px, py] = bow.put(c);
    balls[i] = [px, py, (f + b) / 2];
    const way = bow.way(x - mid);
    put[i] = [Math.cos(way), Math.sin(way)];
    ox += px / n, oy += py / n, fx += c[0] / n, fy += c[1] / n;
  }
  const least = Math.min(Math.abs(put[0][0]), Math.abs(put[n - 1][0]));
  const soft = (() => { const t = clamp((1 - least) / 0.1, 0, 1); return t * t * (3 - 2 * t); })();
  const s = Math.cos(bow.way(0)) < 0 ? -1 : 1;
  const pts = flat.pts.map((p) => {
    const at = bow.put(p);
    const dx = (p[0] - fx) * s, dy = p[1] - fy, l = Math.hypot(dx, dy) || 1, [ux, uy] = [dx / l, dy / l];
    let far = 0;
    for (const [bx, by, r] of balls) {
      const [qx, qy] = [bx - ox, by - oy], along = qx * ux + qy * uy, in2 = r * r - qx * qx - qy * qy + along * along;
      if (in2 > 0) far = Math.max(far, along + Math.sqrt(in2));
    }
    return [mix(at[0], ox + ux * far, soft), mix(at[1], oy + uy * far, soft)];
  });
  // (A place on its coat goes round it with the side it's on.)
  const at = (t, out) => {
    const f = clamp(t, 0, 1) * (n - 1), i = Math.min(n - 2, Math.floor(f)), e = f - i;
    const p = S[i], q = S[i + 1];
    const w = out > 0 ? mix(p[3], q[3], e) * out : mix(p[2], q[2], e) * out;
    const [x, y] = bow.put([mix(p[0], q[0], e) + mix(p[5], q[5], e) * w, mix(p[1], q[1], e) - mix(p[4], q[4], e) * w]);
    const cos = mix(put[i][0], put[i + 1][0], e), sin = mix(put[i][1], put[i + 1][1], e);
    const deep = (mix(p[2], q[2], e) + mix(p[3], q[3], e)) / 2;
    return [x - (cos < 0 ? -1 : 1) * sin * deep * Math.sqrt(Math.max(0, 1 - out * out)), y];
  };
  return { pts, at, n };
}

/** A limb round its line: `S` smooth samples [x, y, r, …way]. Its outline, down one side, round its end and up the other. */
export function limb(S, { end = 1, start = 0.6 } = {}) {
  const n = S.length;
  const left = [], right = [];
  for (let i = 0; i < n; i++) {
    const [x, y, r, dx, dy] = S[i];
    left.push([x + dy * r, y - dx * r]);
    right.push([x - dy * r, y + dx * r]);
  }
  const [ex, ey, er, ex2, ey2] = S[n - 1];
  const [sx, sy, sr, sx2, sy2] = S[0];
  const cap = (x, y, r, dx, dy, long) => [[x + dy * r * 0.72 + dx * r * 0.7 * long, y - dx * r * 0.72 + dy * r * 0.7 * long], [x + dx * r * long, y + dy * r * long], [x - dy * r * 0.72 + dx * r * 0.7 * long, y + dx * r * 0.72 + dy * r * 0.7 * long]];
  const pts = [...left, ...(end ? cap(ex, ey, er, ex2, ey2, end) : []), ...right.slice().reverse(), ...(start ? cap(sx, sy, sr, -sx2, -sy2, start) : [])];
  return { pts, left, right };
}

// ---------- a paw ----------
// From the side and from the front, the same number of points: x ahead, y up from the ground (minus is up).
const SIDE = [[-4, -3.4], [-4.3, -1.3], [-2.8, 0], [0.6, 0.1], [4, 0], [6.5, -1.4], [6.4, -4.2], [3.6, -6.2], [0, -7], [-3.4, -6.4]];
const HIND = [[-4.6, -3.2], [-4.9, -1.2], [-3.2, 0], [1.4, 0.1], [5.8, 0], [8.1, -1.4], [7.8, -4], [4.6, -5.7], [0, -6.6], [-3.6, -6.2]];
const FRONT = [[-4.3, -3.6], [-4.4, -1.4], [-2.9, 0.1], [0, 0.3], [2.9, 0.1], [4.4, -1.4], [4.3, -3.6], [3.2, -6.2], [0, -7], [-3.2, -6.2]];
/** Where the paw's own `x, y` lies on the sheet. `one`: { at: its place on the ground, deg, k, size, long: 0 to 1 a hind foot on its heel }. */
export const onPaw = ({ at, deg, k, size }) => {
  const s = k < 0 ? -1 : 1, flat = mix(0.62, 1, Math.abs(k));
  const c = Math.cos(deg * RAD), q = Math.sin(deg * RAD);
  return (x, y) => {
    const u = x * size * s * flat, v = y * size;
    return [at[0] + u * c * 1 - v * q * s, at[1] + u * q * s + v * c];
  };
};
export function pawPoints(one) {
  const { k, long = 0 } = one;
  const put = onPaw(one);
  const f = clamp(1.3 - Math.abs(k) * 1.6, 0, 1);
  return SIDE.map(([x, y], i) => {
    const sx = mix(x, HIND[i][0], long), sy = mix(y, HIND[i][1], long);
    return put(mix(sx, FRONT[i][0], f), mix(sy, FRONT[i][1], f) - 0.7);
  });
}

// ---------- a head ----------
/**
 * The outline of a skull. `half`: its right side from the front, as soft curves [c1x, c1y, c2x, c2y, x, y] from the top (0, `top`) to
 * the chin. `yaw`: where it looks (1: right, 0: at you): the far cheek comes in, the near one fills out, the chin leads the way.
 */
export function skull({ top, half, lead = 0.7, far = 0.035, near = 0.015 }, yaw, path = new Path2D()) {
  const s = yaw < 0 ? -1 : 1, y0 = Math.min(1.2, Math.abs(yaw));
  const X = (x, y) => {
    const on = x * s; // (plus: the side it looks to)
    return x * (1 + (on > 0 ? -far : near) * y0) + s * y0 * lead * (y > -4 ? Math.exp(-(((y - 11) / 9) ** 2)) : 0.2);
  };
  path.moveTo(X(0, top), top);
  for (const [a, b, c, d, x, y] of half) path.bezierCurveTo(X(a, b), b, X(c, d), d, X(x, y), y);
  for (let i = half.length - 1; i >= 0; i--) {
    const [a, b, c, d] = half[i];
    const [x, y] = i ? half[i - 1].slice(4) : [0, top];
    path.bezierCurveTo(X(-c, d), d, X(-a, b), b, X(-x, y), y);
  }
  path.closePath();
  return path;
}
