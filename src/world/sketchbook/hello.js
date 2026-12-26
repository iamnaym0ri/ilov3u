// What the phone's little film shows before either of them has drawn on the other's phone: a heart with a face, two sparks.
// Drawn here, nobody's; on a screen 1000 wide.
import { encodeStroke } from "../../../shared/duo/drawing.js";

/** A soft line through a few points. */
function through(points, each = 26, per = 7) {
  const at = (i) => points[Math.max(0, Math.min(points.length - 1, i))];
  const out = [];
  for (let i = 0; i < points.length - 1; i += 1)
    for (let s = 0; s < per; s += 1) {
      const t = s / per;
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      out.push([0, 1].map((k) => Math.round(0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))));
    }
  return [...out, points.at(-1)].map(([x, y], i) => [x, y, i * each]);
}
const heart = (x, y, r) =>
  Array.from({ length: 41 }, (_, i) => {
    const t = (i / 40) * Math.PI * 2;
    return [Math.round(x + 16 * Math.sin(t) ** 3 * r), Math.round(y - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * r), i * 24];
  });
const [pink, sunny, cream] = [1, 4, 6];

export const HELLO = [
  { ink: pink, size: 1, gapMs: 0, points: heart(500, 1010, 23) },
  { ink: cream, size: 1, gapMs: 260, points: through([[392, 900], [398, 940], [394, 972]]) },
  { ink: cream, size: 1, gapMs: 90, points: through([[602, 900], [608, 940], [604, 972]]) },
  { ink: cream, size: 1, gapMs: 140, points: through([[412, 1046], [452, 1102], [502, 1118], [554, 1100], [590, 1042]]) },
  { ink: sunny, size: 1, gapMs: 220, points: through([[846, 640], [850, 712], [848, 782]]) },
  { ink: sunny, size: 1, gapMs: 40, points: through([[776, 712], [848, 708], [920, 712]]) },
  { ink: sunny, size: 1, gapMs: 120, points: through([[158, 1290], [160, 1344], [158, 1396]]) },
  { ink: sunny, size: 1, gapMs: 40, points: through([[106, 1344], [158, 1342], [212, 1344]]) },
].map(encodeStroke);
