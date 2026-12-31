// A line held still at its end becomes what it was meant to be: a straight line, a circle, a box, a triangle or a heart
// (round 11). Works on the points alone; whatever isn't clearly one of them stays as it was drawn.
import { formPaths, pointsAlong } from "../studio/forms.js";

const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lengthOf = (points) => points.reduce((sum, point, i) => (i ? sum + far(points[i - 1], point) : 0), 0);
/** `n` points, evenly along the line. */
function evenly(points, n) {
  const all = lengthOf(points), out = [points[0]];
  let [gone, i] = [0, 1];
  for (let k = 1; k < n; k += 1) {
    const want = (all * k) / (n - 1);
    while (i < points.length - 1 && gone + far(points[i - 1], points[i]) < want) {
      gone += far(points[i - 1], points[i]);
      i += 1;
    }
    const step = far(points[i - 1], points[i]) || 1, t = Math.min(1, (want - gone) / step);
    out.push([0, 1].map((a) => points[i - 1][a] + (points[i][a] - points[i - 1][a]) * t));
  }
  return out;
}
const toSegment = ([px, py], [ax, ay], [bx, by]) => {
  const [dx, dy] = [bx - ax, by - ay], long = dx * dx + dy * dy;
  const t = long ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / long)) : 0;
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
};
/** How far each point of `a` lies from the closed line `b`: added up, and the worst. (Plain numbers: it's asked some forty times a guess.) */
function off(a, b) {
  let [sum, most] = [0, 0];
  for (let i = 0; i < a.length; i += 1) {
    const px = a[i][0], py = a[i][1];
    let least = Infinity;
    for (let j = 1; j < b.length; j += 1) {
      const ax = b[j - 1][0], ay = b[j - 1][1], dx = b[j][0] - ax, dy = b[j][1] - ay, long = dx * dx + dy * dy;
      let t = long ? ((px - ax) * dx + (py - ay) * dy) / long : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const x = px - ax - dx * t, y = py - ay - dy * t, d = x * x + y * y;
      if (d < least) least = d;
    }
    least = Math.sqrt(least);
    sum += least;
    if (least > most) most = least;
  }
  return [sum / a.length, most];
}
/** How far two closed lines lie apart, both ways, on average and at the worst place. */
function apart(a, b) {
  const [ab, abMost] = off(a, b), [ba, baMost] = off(b, a);
  return (ab + ba) / 2 + Math.max(abMost, baMost) * 0.12;
}
const turned = (points, a, [cx, cy]) => points.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const frame = (points) => {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};
/** The corners that matter most, `n` of them, of a closed line. */
function corners(points, n) {
  let keep = points.slice();
  while (keep.length > n) {
    let [least, which] = [Infinity, 0];
    keep.forEach((point, i) => {
      const [a, b] = [keep[(i + keep.length - 1) % keep.length], keep[(i + 1) % keep.length]];
      const area = Math.abs((a[0] - point[0]) * (b[1] - point[1]) - (b[0] - point[0]) * (a[1] - point[1]));
      if (area < least) [least, which] = [area, i];
    });
    keep = keep.filter((_, i) => i !== which);
  }
  return keep;
}

/** `points`: [[x, y], …]. `least`: how large it has to be. `{ kind, points }`, clean, beginning where the finger did; or null. */
export function guess(points, least = 40) {
  if (points.length < 4) return null;
  const [x0, y0, x1, y1] = frame(points);
  const [w, h] = [x1 - x0, y1 - y0], across = Math.hypot(w, h);
  if (across < least) return null;
  const long = lengthOf(points), [first, last] = [points[0], points.at(-1)];
  const chord = far(first, last);
  // (It wobbles a little at the end, where it was held.)
  if (chord > long * 0.9) {
    const line = evenly(points, 40);
    if (Math.max(...line.map((p) => toSegment(p, first, last))) > chord * 0.07) return null;
    // Nearly level, nearly upright: then it's meant to be.
    const angle = Math.atan2(last[1] - first[1], last[0] - first[0]), step = Math.PI / 2, near = Math.round(angle / step) * step;
    const a = Math.abs(angle - near) < 0.07 ? near : angle;
    return { kind: "line", points: [first.slice(0, 2), [first[0] + Math.cos(a) * chord, first[1] + Math.sin(a) * chord]] };
  }
  if (chord > Math.max(across * 0.28, 12) || Math.min(w, h) < least * 0.5) return null;
  const drawn = evenly([...points, first], 72);
  const middle = [(x0 + x1) / 2, (y0 + y1) / 2];
  const form = (tool, box, turn = 0) => {
    const { filled } = formPaths({ tool, points: [[box[0], box[1]], [box[2], box[3]]], size: 4, turn });
    return pointsAlong(filled[0][0], 14);
  };
  const tries = [];
  const attempt = (kind, line, more = 1) => tries.push({ kind, line, off: (apart(drawn, evenly(line, 72)) / across) * more });
  // Level ones first, then the way it leans: what a level one explains nearly as well is a level one.
  for (const lean of [0, ...Array.from({ length: 11 }, (_, i) => ((i - 5) * Math.PI) / 24).filter(Boolean)]) {
    const box = lean ? frame(turned(drawn, -lean, middle)) : [x0, y0, x1, y1];
    const at = lean ? turned([[(box[0] + box[2]) / 2, (box[1] + box[3]) / 2]], lean, middle)[0] : middle;
    const [hw, hh] = [(box[2] - box[0]) / 2, (box[3] - box[1]) / 2];
    // Almost as wide as high is as wide as high.
    const [rw, rh] = Math.abs(hw - hh) < Math.max(hw, hh) * 0.12 ? [(hw + hh) / 2, (hw + hh) / 2] : [hw, hh];
    const own = [at[0] - rw, at[1] - rh, at[0] + rw, at[1] + rh];
    const more = lean ? 1.350 : 1;
    if (!lean || rw !== rh) attempt("ellipse", form("ellipse", own, lean), more);
    attempt("rectangle", form("rectangle", own, lean), more);
  }
  attempt("heart", form("heart", [x0, y0, x1, y1]));
  const three = corners(evenly(drawn, 48).slice(0, -1), 3);
  // A side that's nearly level is level.
  three.forEach((p, i) => {
    const q = three[(i + 1) % 3];
    if (Math.abs(p[1] - q[1]) < Math.abs(p[0] - q[0]) * 0.12) p[1] = q[1] = (p[1] + q[1]) / 2;
  });
  attempt("triangle", [...three, three[0]]);
  const best = tries.sort((a, b) => a.off - b.off)[0];
  if (best.off > 0.052) return null;
  // Beginning where the finger began, going round the way it went.
  let line = best.kind === "triangle" ? three : best.line.slice(0, -1);
  // With corners: many points along the sides, so the pen (it smooths) goes right into them; and it begins on a side, not in a corner.
  const sides = best.kind === "triangle" || best.kind === "rectangle", inCorner = new Set();
  if (sides)
    line = line.flatMap((a, i) => {
      const b = line[(i + 1) % line.length], n = Math.max(1, Math.round(far(a, b) / 9));
      return Array.from({ length: n }, (_, k) => {
        const p = [0, 1].map((d) => a[d] + ((b[d] - a[d]) * k) / n);
        if (k < n * 0.3 || k > n * 0.7) inCorner.add(p);
        return p;
      });
    });
  const area = (list) => list.reduce((sum, [x, y], i) => { const [nx, ny] = list[(i + 1) % list.length]; return sum + x * ny - nx * y; }, 0);
  if (area(line) * area(drawn) < 0) line = line.reverse();
  const away = (p) => far(p, first) + (inCorner.has(p) ? 1e6 : 0);
  const from = line.reduce((near, p, i) => (away(p) < away(line[near]) ? i : near), 0);
  line = [...line.slice(from), ...line.slice(0, from)];
  return { kind: best.kind, points: [...line, line[0]].map(([x, y]) => [x, y]) };
}
