// The geometry under the pet: points, two-boned legs, and outlines round a line of bones. No page, no canvas, no time.
export const RAD = Math.PI / 180;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (t) => t * t * (3 - 2 * t);
/** `len` from `from`, at `deg` (0: ahead, 90: up; the page's y goes down). */
export const reach = (from, len, deg) => [from[0] + Math.cos(deg * RAD) * len, from[1] - Math.sin(deg * RAD) * len];

/**
 * A leg of two bones from `hip` to `foot`: where its joint is. `side` 1: it bends ahead (a hind knee), -1: back (an elbow). A foot
 * further off than the bones are long stretches them a little: `long` says by how much.
 */
export function bend(hip, foot, a, b, side) {
  const dx = foot[0] - hip[0], dy = foot[1] - hip[1];
  const far = Math.max(0.001, Math.hypot(dx, dy));
  const long = Math.max(1, far / (a + b) + 0.0005);
  const [u, l] = [a * long, b * long];
  const d = Math.max(Math.abs(u - l) + 0.01, Math.min(far, u + l));
  const along = (u * u - l * l + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, u * u - along * along)) * side;
  const [ux, uy] = [dx / far, dy / far];
  return { joint: [hip[0] + ux * along + uy * out, hip[1] + uy * along - ux * out], long };
}

/** Points along a soft line through `pts` ([x, y, r]), `per` between each two. */
export function along(pts, per = 3) {
  const out = [];
  const at = (i) => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < per; j++) {
      const t = j / per, t2 = t * t, t3 = t2 * t;
      const v = (k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3);
      out.push([v(0), v(1), v(2)]);
    }
  }
  out.push([...pts.at(-1)]);
  return out;
}

const CAP = [70, 35, 0, -35, -70];
/**
 * The outline round a line of points with a thickness each: up one side, round the end, back on the other, round the start.
 * `fur(i, n)`: how much further out at that point (curls, tufts).
 */
export function outline(line, { start = true, end = true, fur = null } = {}) {
  const n = line.length;
  const [left, right] = [[], []];
  for (let i = 0; i < n; i++) {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const [x, y, w] = line[i];
    left.push([x + (dy / l) * w, y - (dx / l) * w]);
    right.push([x - (dy / l) * w, y + (dx / l) * w]);
  }
  const cap = (at, from) => {
    const dir = Math.atan2(at[1] - from[1], at[0] - from[0]);
    return CAP.map((deg) => [at[0] + Math.cos(dir - deg * RAD) * at[2], at[1] + Math.sin(dir - deg * RAD) * at[2]]);
  };
  const pts = [...left, ...(end ? cap(line[n - 1], line[n - 2]) : []), ...right.reverse(), ...(start ? cap(line[0], line[1]) : [])];
  if (!fur) return pts;
  const [cx, cy] = [line[n >> 1][0], line[n >> 1][1]];
  return pts.map(([x, y], i) => {
    const l = Math.hypot(x - cx, y - cy) || 1, f = fur(i, pts.length);
    return [x + ((x - cx) / l) * f, y + ((y - cy) / l) * f];
  });
}

/** A closed soft path through the middles of `pts`, on a canvas or a Path2D. */
export function trace(ctx, pts, closed = true) {
  const n = pts.length;
  const m = (i) => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
  if (closed) {
    const first = m(0);
    ctx.moveTo(first[0], first[1]);
    for (let i = 1; i <= n; i++) {
      const to = m(i);
      ctx.quadraticCurveTo(pts[i % n][0], pts[i % n][1], to[0], to[1]);
    }
    ctx.closePath();
  } else {
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n - 1; i++) {
      const to = i === n - 2 ? pts[n - 1] : m(i);
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], to[0], to[1]);
    }
  }
}
