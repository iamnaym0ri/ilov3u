// A dog from its neck to its tail: a body with a back, a chest and a belly of their own, legs with a thigh, a hock and a paw, and
// a tail. How it's built says breeds.js; where it is at this moment rig.js.
import { along } from "../bones.js";
import { RAD, clamp, cloud, curve, fill, hull, ink, made, mix, oval, pen, ribbon, sides, soft, tufts } from "./shapes.js";

export const MIDDLE = 47; // what it turns round
export const OUT = 4;

/**
 * The body as a line of places along the spine, 0 (its rump) to 1 (its chest) to 1.35 (its nape), each with the way to its back.
 * `at(t, out)`: a place there, `out` 1: its back, -1: its belly. Turning round only the spine gets shorter, the body stays as thick.
 */
export function trunk(breed, b, k) {
  const s = k < 0 ? -1 : 1;
  const [H, M, C, N] = b.line;
  const flat = (1 + Math.cos(clamp(b.roll, 0, 2) * 90 * RAD)) / 2; // 1: on its feet, 0: on its back
  const T = breed.trunk;
  const press = b.press ?? 1;
  const deg = [b.lowDeg, mix(b.lowDeg, b.upDeg, 0.5), mix(b.upDeg, b.neckDeg ?? b.upDeg, 0.18), mix(b.upDeg, b.neckDeg ?? b.upDeg, 0.6)];
  const knots = [H, M, C, N].map((p, i) => {
    const up = p[2] * T.back[i];
    return { x: p[0], y: p[1], belly: mix(up, p[2], flat), back: mix(p[2], up, flat), deg: deg[i] };
  });
  const at0 = (t) => {
    const f = t <= 1 ? clamp(t, -0.2, 1) * 2 : 2 + (t - 1) / 0.35;
    const i = clamp(Math.floor(f), 0, 2), u = f - i;
    const [p, q] = [knots[i], knots[i + 1]];
    // (Soft over the middle, not a corner.)
    const o = knots[Math.max(0, i - 1)], r = knots[Math.min(3, i + 2)];
    const u2 = u * u, u3 = u2 * u, m0 = (u3 - 2 * u2 + u) / (i ? 2 : 1), m1 = (u3 - u2) / (i < 2 ? 2 : 1), kq = 3 * u2 - 2 * u3, kp = 1 - kq;
    return {
      x: kp * p.x + m0 * (q.x - o.x) + kq * q.x + m1 * (r.x - p.x), y: kp * p.y + m0 * (q.y - o.y) + kq * q.y + m1 * (r.y - p.y),
      belly: mix(p.belly, q.belly, u), back: mix(p.back, q.back, u), deg: mix(p.deg, q.deg, u),
    };
  };
  /** `ahead`: further on along the spine, in units. */
  const at = (t, out, ahead = 0) => {
    const p = at0(t);
    const a = p.deg * RAD, w = out > 0 ? p.back * out : p.belly * out;
    const ox = -Math.sin(a) * w + Math.cos(a) * ahead, oy = -Math.cos(a) * w - Math.sin(a) * ahead;
    return [MIDDLE + (p.x - MIDDLE) * k + s * ox, p.y + oy];
  };
  return { at, s, k, flat, press, knots };
}

/** Its outline, from the root of the tail over the back, the neck, down the chest and along the belly. */
function trunkPath(breed, tr, b) {
  const T = breed.trunk, { at } = tr;
  const p = new Path2D();
  const puff = b.fluff ?? 0;
  if (T.curls) {
    // Curls all round: one soft line in bows.
    const line = [];
    for (const [t, out, ahead = 0] of T.ring) line.push(at(t, out, ahead));
    bows(p, line, T.curls + puff);
    return p;
  }
  const chest = tr.flat > 0.5 ? 1 : 0.4;
  const rump = T.rump ?? [0.98, 1];
  const pts = [
    at(0, 1), at(0.26, 1), at(0.52, 1), at(0.78, 1), at(1, 1), at(1.22, 1),
    at(1.35, 0.7, 3), at(1.35, -0.7, 3),
  ];
  // The front of its chest: smooth, or fur that hangs down in tufts.
  const keel = (T.keel ?? 3) * chest;
  if (T.ruff) {
    const l = (T.ruff + puff) * chest;
    pts.push(at(1.2, -0.95, 1), at(1.09, -0.86, keel + l * 0.3), [...at(1, -0.94, keel + l * 0.7), 1], [...at(0.985, -0.82, keel - 0.6), 1], [...at(0.92, -1.02 - l * 0.03, keel + l * 0.1), 1], [...at(0.92, -0.92, keel * 0.2), 1]);
  } else pts.push(at(1.2, -0.95, 1), at(1.06, -0.8, keel), at(0.98, -1, 1));
  const tuck = T.tuck ?? 0.9;
  if (T.belly && tr.flat > 0.5) {
    const [n, long] = T.belly;
    const [a, z] = [at(0.86, -1), at(0.3, -tuck)];
    pts.push([...a, 1], ...tufts(a, z, n, tr.s * (long + puff), 0.25), [...z, 1]);
  } else pts.push(at(0.76, -1), at(0.5, -(1 + tuck) / 2), at(0.28, -tuck));
  pts.push(at(0.02, -0.94));
  // Round its bottom.
  const back = (deg, k2) => {
    const q = tr.knots[0], a = (q.deg + deg) * RAD, r = mix(q.belly, q.back, (deg - 90) / 180 < 0.5 ? 1 : 0) * k2;
    return [MIDDLE + (q.x - MIDDLE) * tr.k + tr.s * Math.cos(a) * r, q.y - Math.sin(a) * r];
  };
  if (T.breeches) {
    const [n, long] = T.breeches;
    const [a, z] = [back(232, rump[0]), back(150, rump[1])];
    pts.push([...a, 1], ...tufts(a, z, n, tr.s * (long + puff), 0.1), [...z, 1]);
  } else pts.push(back(226, rump[0]), back(180, rump[1]));
  pts.push(back(128, rump[1]));
  for (const q of pts) q[1] = Math.min(q[1], 86.4); // (nothing of it is under the ground)
  curve(p, pts);
  return p;
}
/** Round bows along a closed line of points. */
function bows(p, line, out) {
  const n = line.length;
  let cx = 0, cy = 0;
  for (const [x, y] of line) (cx += x / n), (cy += y / n);
  p.moveTo(line[0][0], line[0][1]);
  for (let i = 0; i < n; i++) {
    const a = line[i], b = line[(i + 1) % n];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    let nx = dy / l, ny = -dx / l;
    const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (nx * (mx - cx) + ny * (my - cy) < 0) (nx = -nx), (ny = -ny);
    p.quadraticCurveTo(mx + nx * out * 2, my + ny * out * 2, b[0], b[1]);
  }
  p.closePath();
}

// ---------- legs ----------
const paws = new Map();
/** A paw seen from the side, its wrist at 0 0: as long as `long`, `high` down to the ground. */
function pawPath(w, long, high, round) {
  const key = `${w.toFixed(1)} ${long.toFixed(1)} ${high.toFixed(1)}`;
  let p = paws.get(key);
  if (p) return p;
  p = new Path2D();
  const x0 = -w * 0.98, x1 = long;
  p.moveTo(x0 + 0.3, -w * 0.5);
  p.bezierCurveTo(x0 - 0.7, high * 0.45, x0 - 0.500, high, x0 + 2.300, high);
  p.lineTo(x1 - 2.200, high);
  p.bezierCurveTo(x1 + 1.700, high, x1 + 1.500, high - round * 1.500, x1 - 1.300, high - round * 1.720);
  p.bezierCurveTo(x1 - 3, high - round * 1.900, w * 0.95, -w * 0.300, w * 0.900, -w * 0.700);
  p.closePath();
  if (paws.size > 400) paws.clear();
  paws.set(key, p);
  return p;
}

/** Everything of a leg that's drawn, worked out once: the ink comes first for all, the colours after it. */
export function legOf(l, bone, hind, k) {
  const w = l.w / 2, s = bone.size;
  if (s < 0.1) return null;
  const { from, joint, wrist } = bone;
  const top = (hind ? l.thigh ?? w * 2 : l.arm ?? w * 1.42) * mix(1, s, 0.5);
  const knee = (hind ? l.knee ?? w * 1.36 : l.elbow ?? w * 1.1) * s;
  const low = (hind ? l.hock ?? w * 0.86 : l.wrist ?? w * 0.98) * s;
  const sx = Math.abs(k) < 0.4 ? 0.4 * (k < 0 ? -1 : 1) : k;
  const high = bone.high * s;
  const long = (hind ? mix(w * 1.7, w * 2.3, bone.heel) : w * 1.74) * s;
  const g = { l, s, w: w * s, a: [from[0], Math.min(from[1], 86.2 - top), top], m: [joint[0], Math.min(joint[1], 86.3 - knee), knee], z: [wrist[0], wrist[1], low], sx, high, long, turn: bone.paw * RAD * (sx < 0 ? -1 : 1), paw: pawPath(w * s, long, high, Math.min(w * 0.98, l.toe ?? 4) * s), hind, bone };
  g.shape = made((p) => (hull(p, g.a, g.m), hull(p, g.m, g.z)));
  if (l.cuff) g.cuff = made((p) => cloud(p, mix(g.m[0], g.z[0], 0.72), mix(g.m[1], g.z[1], 0.72) + 0.5, l.cuff * s, l.cuff * s * 0.92, 7, 12, 1.36));
  return g;
}
const atPaw = (ctx, g, draw) => {
  ctx.save();
  ctx.translate(g.z[0], g.z[1]);
  ctx.rotate(g.turn);
  ctx.scale(g.sx, 1);
  draw();
  ctx.restore();
};
/** Where a line that touches both balls touches them, on the side `s` (1: on the left hand going from one to the other). */
function touch(a, b, s) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  const dir = Math.atan2(dy, dx) - s * Math.acos(clamp((a[2] - b[2]) / d, -1, 1));
  return [dir, [a[0] + Math.cos(dir) * a[2], a[1] + Math.sin(dir) * a[2]], [b[0] + Math.cos(dir) * b[2], b[1] + Math.sin(dir) * b[2]]];
}
/** One edge of a leg, from `from` of the thigh down to `to` of the shank. */
function edge(ctx, g, s, from, to) {
  const [d1, p, q] = touch(g.a, g.m, s), [d2, r, t] = touch(g.m, g.z, s);
  ctx.moveTo(mix(p[0], q[0], from), mix(p[1], q[1], from));
  // (On the outside of the bend it goes round the joint, on the inside straight across.)
  let turn = d2 - d1;
  while (turn > Math.PI) turn -= 6.28319;
  while (turn < -Math.PI) turn += 6.28319;
  if (turn * s > 0) {
    // (A thigh is round.)
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) * (g.hind ? 0.14 : 0);
    ctx.quadraticCurveTo((p[0] + q[0]) / 2 + Math.cos(d1) * l, (p[1] + q[1]) / 2 + Math.sin(d1) * l, q[0], q[1]);
    ctx.arc(g.m[0], g.m[1], g.m[2], d1, d2, s < 0);
  } else ctx.quadraticCurveTo((q[0] + r[0]) / 2, (q[1] + r[1]) / 2, mix(r[0], t[0], 0.3), mix(r[1], t[1], 0.3));
  ctx.lineTo(mix(r[0], t[0], to), mix(r[1], t[1], to));
}
/** The part of a leg that lies before its face: from the knee down; the thigh stays where it was. */
export function legOver(ctx, g, c) {
  if (!g) return;
  ctx.beginPath();
  hull(ctx, g.m, g.z);
  ink(ctx, OUT, c.ink);
  atPaw(ctx, g, () => {
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = OUT * pen.k;
    ctx.stroke(g.paw);
  });
  if (g.cuff) ink(ctx, OUT, c.ink, g.cuff);
  legFill(ctx, g, c, { near: true });
}
export function legInk(ctx, g, c) {
  if (!g) return;
  ink(ctx, OUT, c.ink, g.shape);
  atPaw(ctx, g, () => {
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = OUT * pen.k;
    ctx.stroke(g.paw);
  });
  if (g.cuff) ink(ctx, OUT, c.ink, g.cuff);
}
export function legFill(ctx, g, c, { near }) {
  if (!g) return;
  const { l, m, z } = g;
  const skin = near ? c.leg ?? c.coat : c.far;
  const sock = near ? c.sock : c.sockFar;
  fill(ctx, skin, g.shape);
  if (l.sock != null) {
    // From here down it wears another colour, with a soft edge.
    const t = l.sock, p = [mix(m[0], z[0], t), mix(m[1], z[1], t), mix(m[2], z[2], t)];
    const dx = z[0] - m[0], dy = z[1] - m[1], d = Math.hypot(dx, dy) || 1, [ux, uy] = [dx / d, dy / d];
    ctx.beginPath();
    ctx.moveTo(z[0] - uy * z[2], z[1] + ux * z[2]);
    ctx.lineTo(p[0] - uy * p[2], p[1] + ux * p[2]);
    ctx.quadraticCurveTo(p[0] - ux * p[2] * 0.9, p[1] - uy * p[2] * 0.9, p[0] + uy * p[2], p[1] - ux * p[2]);
    ctx.lineTo(z[0] + uy * z[2], z[1] - ux * z[2]);
    ctx.arc(z[0], z[1], z[2], 0, 6.28319);
    fill(ctx, sock);
  }
  atPaw(ctx, g, () => {
    ctx.fillStyle = l.sock != null ? sock : near ? c.paw ?? skin : c.pawFar ?? skin;
    ctx.fill(g.paw);
    const { long, high, s } = g;
    if (Math.abs(g.sx) > 0.5 && s > 0.6) {
      // Toes.
      ctx.beginPath();
      for (const back of [1.900, 4.500]) {
        ctx.moveTo(long - back, high - 0.300);
        ctx.quadraticCurveTo(long - back - 0.500, high - 1.500, long - back + 0.100, high - 2.600);
      }
      ink(ctx, 1.100, c.toe ?? c.line);
    }
    const beans = g.bone.beans ?? 0;
    if (beans > 0.02) {
      ctx.globalAlpha = beans;
      ctx.fillStyle = c.bean;
      ctx.beginPath();
      ctx.ellipse(-0.200, high - 1.900, 2.500, 1.650, 0, 0, 6.28319);
      for (const [x, y] of [[long - 5.300, 2.200], [long - 3, 2], [long - 0.900, 2.800]]) ctx.ellipse(x, high - y, 1, 1.150, 0, 0, 6.28319);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  });
  if (g.cuff) {
    fill(ctx, near ? c.curlFill ?? c.coat : c.far, g.cuff);
    if (near && pen.k === 1) curls(ctx, [[mix(m[0], z[0], 0.72), mix(m[1], z[1], 0.72) + 0.5, l.cuff * g.s * 0.5]], c.line);
  }
  if (near) {
    // Where it lies on the body only a fine line, in the colour of its coat: the front of the thigh, the back of the arm.
    const ahead = g.sx > 0 ? 1 : -1;
    ctx.beginPath();
    if (g.hind) edge(ctx, g, ahead, 0.02, mix(0.25, 0.7, g.bone.heel));
    else edge(ctx, g, -ahead, l.back ?? 0.45, 0.35);
    ctx.lineCap = "round";
    ink(ctx, 1.500, c.line);
    if (c.fur && pen.k === 1 && g.s > 0.9) {
      // A few strokes of fur: at the back of its thigh, at its elbow.
      const back = g.hind ? 0.62 : 0.5, at = g.hind ? 0.5 : 0.86;
      const [x, y] = [mix(g.a[0], g.m[0], at) - ahead * (g.hind ? g.a[2] * back : g.m[2] * back), mix(g.a[1], g.m[1], at) + (g.hind ? g.a[2] * 0.2 : 0)];
      ctx.beginPath();
      for (const [dx, dy, l] of g.hind ? [[0, -2.6, 2.8], [1.6, 0, 3.2], [4, 1.8, 2.6]] : [[0, -1.4, 2.4], [1.4, 0.6, 2.4]]) {
        ctx.moveTo(x + ahead * dx, y + dy);
        ctx.quadraticCurveTo(x + ahead * (dx - 0.2), y + dy + l * 0.7, x + ahead * (dx - 1.4), y + dy + l);
      }
      ink(ctx, 1.1, c.fur);
    }
  }
}

// ---------- the tail ----------
export function tailOf(ctx, breed, b, c, map, part) {
  const T = breed.tail;
  const pts = along(b.tail.map((p, i) => [...map(p), T.round[i]]), 3);
  const s = b.turn < 0 ? -1 : 1;
  const shape = new Path2D();
  if (T.plume) {
    // Long hair hangs from it: `hang`: how far, at each joint; `locks`: how many show at its edge, `long`: how far they stand out.
    const { hang, locks, long, from = 2, lean = 0.3 } = T.plume;
    const n = pts.length;
    const wide = pts.map(([x, y, r], i) => {
      const f = (i / (n - 1)) * (hang.length - 1), j = Math.min(hang.length - 2, Math.floor(f));
      const h = r + mix(hang[j], hang[j + 1], f - j);
      return s > 0 ? [x, y, h, r] : [x, y, r, h];
    });
    const [left, right] = sides(wide);
    const [low, high] = s > 0 ? [left, right] : [right, left];
    const line = [...high.slice(0, n - 1)];
    const tip = pts[n - 1], was = pts[n - 3];
    const dx = tip[0] - was[0], dy = tip[1] - was[1], l = Math.hypot(dx, dy) || 1;
    line.push([tip[0] + (dx / l) * tip[2] * 2.2, tip[1] + (dy / l) * tip[2] * 2.2, 1]);
    // The locks lie along its curve, one over the other, and all point to its end: in to the notch, out to a tip, and round on.
    const step = (n - 1 - from) / locks;
    const edge = (f, more) => {
      const a = clamp(f, 0, n - 1), i = Math.min(n - 2, Math.floor(a)), t = a - i;
      const x = mix(low[i][0], low[i + 1][0], t), y = mix(low[i][1], low[i + 1][1], t);
      const ox = x - mix(pts[i][0], pts[i + 1][0], t), oy = y - mix(pts[i][1], pts[i + 1][1], t), o = Math.hypot(ox, oy) || 1;
      return [x + (ox / o) * more, y + (oy / o) * more];
    };
    line.push(edge(n - 1 - step * 0.3, long * 0.5), edge(n - 1 - step * 0.66, long * 0.3));
    for (let i = 1; i <= locks; i++) {
      const at = n - 1 - i * step, big = long * (i === locks ? 0.7 : 1);
      line.push([...edge(at, -0.2), 1], [...edge(at + step * lean, big * 1.25), 1], edge(at - step * 0.16, big * 0.85), edge(at - step * 0.56, big * 0.35));
    }
    line.push(...low.slice(0, Math.max(1, Math.floor(from - step * 0.6))).reverse());
    curve(shape, line);
  } else curve(shape, ribbon(pts, { start: true }));
  const pom = T.pom && made((p) => cloud(p, pts.at(-1)[0], pts.at(-1)[1], T.pom, T.pom * 0.96, 8, b.wagTurn ?? 0, 1.36));
  if (part !== "fill") {
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = OUT * pen.k;
    ctx.stroke(shape);
    if (pom) ink(ctx, OUT, c.ink, pom);
    if (part === "ink") return;
  }
  ctx.fillStyle = c.tail ?? c.coat;
  ctx.fill(shape);
  if (T.under || T.tip) {
    ctx.save();
    ctx.clip(shape);
    if (T.under) {
      const [left, right] = sides(pts.map(([x, y, r]) => [x, y, r * (T.underAt ?? 0.1), r * (T.underAt ?? 0.1)]));
      const low = s > 0 ? left : right;
      const out = sides(pts.map(([x, y, r]) => [x, y, r * 2.600, r * 2.600]))[s > 0 ? 0 : 1];
      ctx.beginPath();
      const from = T.underFrom ?? 3;
      curve(ctx, low.slice(from), { open: true });
      const tip = pts.at(-1);
      ctx.lineTo(tip[0] + (tip[0] - pts.at(-2)[0]) * 4, tip[1] + (tip[1] - pts.at(-2)[1]) * 4);
      for (const p of out.slice(Math.max(0, from - 1)).reverse()) ctx.lineTo(p[0], p[1]);
      ctx.closePath();
      fill(ctx, c[T.under]);
    }
    if (T.tip) {
      const [i, color] = T.tip;
      const [x, y, r] = pts[i];
      const [x2, y2] = pts.at(-1);
      ctx.beginPath();
      const dx = x2 - x, dy = y2 - y, l = Math.hypot(dx, dy) || 1;
      const nx = -dy / l, ny = dx / l;
      const a = [x + nx * r * 2.500, y + ny * r * 2.500], z = [x - nx * r * 2.500, y - ny * r * 2.500];
      ctx.moveTo(a[0], a[1]);
      for (const p of tufts(a, z, 4, -2.600, 0)) ctx.lineTo(p[0], p[1]);
      ctx.lineTo(z[0], z[1]);
      ctx.lineTo(z[0] + (dx / l) * 30, z[1] + (dy / l) * 30);
      ctx.lineTo(a[0] + (dx / l) * 30, a[1] + (dy / l) * 30);
      ctx.closePath();
      fill(ctx, c[color]);
    }
    ctx.restore();
  }
  if (pom) {
    fill(ctx, c.curlFill ?? c.coat, pom);
    const [x, y] = pts.at(-1);
    curls(ctx, [[x - 2.500, y - 1.500, 2.600], [x + 2.200, y + 1.800, 2.400]], c.line);
  }
  if (T.roll) {
    // It lies on itself: a line where it goes over.
    ctx.beginPath();
    const [left, right] = sides(pts);
    curve(ctx, (s > 0 ? left : right).slice(T.roll), { open: true });
    ctx.lineCap = "round";
    ink(ctx, 1.500, c.line);
  }
}
/** Small bows: [x, y, half as wide]. */
export function curls(ctx, some, color, width = 1.300) {
  ctx.beginPath();
  for (const [x, y, s] of some) {
    ctx.moveTo(x - s, y + s * 0.300);
    ctx.quadraticCurveTo(x, y - s * 0.950, x + s, y + s * 0.300);
  }
  ink(ctx, width, color);
}

// ---------- the trunk ----------
/**
 * The fur its head sits on: from its neck down over its chest, in locks that hang (`breed.ruff`: { color, wide, long, n: how many
 * locks, smooth: short hair instead, curl: curls }). It's part of the outline in front and lies over the shoulder.
 */
function ruffPath(p, breed, tr, b, much) {
  const R = breed.ruff, { knots, at } = tr;
  const n = at(1.35, 0), z = at(1, -0.74);
  const dx = z[0] - n[0], dy = z[1] - n[1], l = Math.hypot(dx, dy) || 1, [ux, uy] = [dx / l, dy / l];
  const w0 = knots[3].belly * 0.86 * mix(0.5, 1, much), w = knots[2].belly * (R.wide ?? 0.7) * mix(0.5, 1, much), long = (l + (R.long ?? 5) + (b.fluff ?? 0)) * mix(0.3, 1, much);
  const s = tr.s, sway = clamp(b.tag * 0.05, -2, 2);
  // (Near the ground it lies down, softly.)
  const low = (y) => (y > 78 ? 78 + 7 * (1 - Math.exp((78 - y) / 7)) : y);
  // `down`: along the neck to the chest; `out`: to its front (before zero: to its back).
  const q = (down, out, sharp) => [n[0] + ux * long * down - uy * -out * s + sway * down, low(n[1] + uy * long * down + ux * -out * s), sharp];
  if (R.curl) {
    const pts = [q(0.02, -w0), q(0, w0), q(0.3, w * 1.06), q(0.62, w * 1.02), q(0.9, w * 0.5), q(0.94, -w * 0.3), q(0.66, -w * 0.9), q(0.32, -w)];
    return bows(p, pts, R.curl);
  }
  if (R.smooth) return curve(p, [q(0.02, -w0), q(0, w0), q(0.4, w), q(0.78, w * 0.76), q(1, w * 0.1), q(0.84, -w * 0.62), q(0.4, -w * 0.94)]);
  // Three big locks in front, two behind; each hangs down and out, its outer side round.
  curve(p, [
    q(0.02, -w0), q(0, w0), q(0.2, w * 1.06), q(0.38, w * 1.2), q(0.56, w * 1.16, 1), q(0.57, w * 0.98, 1), q(0.72, w * 0.92), q(0.84, w * 0.66, 1), q(0.8, w * 0.46, 1),
    q(0.94, w * 0.22), q(1.04, -w * 0.12, 1), q(0.86, -w * 0.34, 1), q(0.86, -w * 0.62), q(0.8, -w * 0.9, 1), q(0.6, -w * 0.8, 1), q(0.5, -w), q(0.3, -w * 0.98),
  ]);
}
export function ruffInk(ctx, breed, b, c, tr) {
  // (Lying on its side it falls to the ground behind it.)
  const much = soft(0.55, 0.96, tr.flat);
  if (!breed.ruff || much < 0.02) return;
  tr.ruff = made((p) => ruffPath(p, breed, tr, b, much));
  ink(ctx, OUT * Math.min(1, much * 1.6), c.ink, tr.ruff);
}
export function ruffFill(ctx, breed, b, c, tr) {
  if (!tr.ruff) return;
  const R = breed.ruff, { at } = tr;
  ctx.fillStyle = c[R.color];
  ctx.fill(tr.ruff);
  ctx.save();
  ctx.clip(tr.ruff);
  // The shade of its head on it.
  const [x, y] = at(1.32, -0.2);
  oval(ctx, x, y + 5, tr.knots[3].belly * 1.25, 8.4, 0);
  fill(ctx, c[R.shade ?? "lightShade"]);
  if (pen.k === 1 && !R.smooth && !R.curl) {
    const [px, py] = at(1.05, -0.5);
    ctx.beginPath();
    for (const [a, z] of [[-3.4, 1.6], [1.4, 3.6], [4.6, 0.6]]) {
      ctx.moveTo(px + a, py + z);
      ctx.quadraticCurveTo(px + a - 0.2 * tr.s, py + z + 2.4, px + a - 1.3 * tr.s, py + z + 3.8);
    }
    ctx.lineCap = "round";
    ink(ctx, 1.1, c[R.line ?? "furLine"] ?? c.line);
  }
  ctx.restore();
}

export function trunkInk(ctx, breed, b, c, tr) {
  tr.path = trunkPath(breed, tr, b);
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = OUT * pen.k;
  ctx.stroke(tr.path);
}
export function trunkFill(ctx, breed, b, c, tr) {
  ctx.fillStyle = c.coat;
  ctx.fill(tr.path);
  ctx.save();
  ctx.clip(tr.path);
  const { at } = tr;
  breed.coat?.({ ctx, at, c, tr, b, k: tr.k, pen });
  if (tr.flat > 0.6) {
    // Light along its back, and the shade its head throws.
    if (breed.trunk.shine !== 0) {
      ctx.beginPath();
      curve(ctx, [at(0, 0.78), at(0.3, 0.8), at(0.62, 0.8), at(0.94, 0.76)], { open: true });
      ctx.lineCap = "round";
      ctx.globalAlpha = 0.6;
      ink(ctx, 2.300, c.hi);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}
export { soft, oval };
