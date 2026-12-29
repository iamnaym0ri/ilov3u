// The little drawing that comes onto mochi's lock screen on page 1: a cat, a bunny and a heart between them, as strokes
// with their times (world/draw/ink.js), so it draws itself the way a real one does. 1000 wide, 400 high: the card.
import { recorder } from "../../draw/ink.js";

/** A soft line through a few points. */
const curve = (pts, per = 7) =>
  pts.slice(0, -1).flatMap((b, i) => {
    const a = pts[Math.max(0, i - 1)], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
    return Array.from({ length: per }, (_, s) => {
      const t = s / per;
      return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3));
    });
  }).concat([pts.at(-1)]);
const heart = (x, y, r) => Array.from({ length: 31 }, (_, i) => {
  const t = (i / 30) * Math.PI * 2;
  return [x + 16 * Math.sin(t) ** 3 * r, y - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * r];
});
const [PINK, CREAM] = [1, 6]; // of the app's inks
const [FINE, SOFT] = [0, 1];

const LINES = [
  // the cat
  [CREAM, FINE, curve([[118, 210], [112, 96], [178, 142], [270, 130], [330, 84], [342, 200], [330, 300], [232, 340], [134, 300], [118, 206]])],
  [CREAM, FINE, curve([[174, 214], [190, 198], [206, 214]])],
  [CREAM, FINE, curve([[254, 212], [270, 196], [286, 212]])],
  [CREAM, FINE, curve([[204, 252], [218, 264], [231, 246], [244, 264], [258, 250]])],
  // the bunny
  [CREAM, FINE, curve([[676, 236], [690, 180], [724, 160], [700, 60], [736, 40], [768, 146], [800, 146], [838, 42], [872, 66], [842, 164], [874, 196], [886, 262], [850, 320], [778, 342], [706, 318], [676, 240]])],
  [CREAM, FINE, curve([[726, 232], [742, 216], [758, 232]])],
  [CREAM, FINE, curve([[804, 232], [820, 216], [836, 232]])],
  [CREAM, FINE, curve([[768, 268], [780, 278], [792, 268]])],
  // and what's between them
  [PINK, SOFT, heart(504, 214, 5.6)],
];

export const DRAWING = (() => {
  const pen = recorder();
  let at = 0;
  for (const [ink, size, [first, ...rest]] of LINES) {
    pen.begin(...first, (at += 90), { ink, size });
    for (const [x, y] of rest) pen.add(x, y, (at += 14));
    pen.end(at);
  }
  return pen.strokes.slice();
})();
