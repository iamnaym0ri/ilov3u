// The simulator run's own drawings (request 491; only in the UI tests' still mode, lib/still.js):
// a hand can't be scripted, so these go through the same recorder, point by point with their
// timing, after one stroke the test really draws with its finger. Drawn here, nobody's.

const heart = (cx, cy, r, steps = 46) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = (i / steps) * Math.PI * 2;
    return [cx + 16 * Math.sin(t) ** 3 * r, cy - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * r];
  });
const sparkle = (cx, cy, r) => [
  [[cx, cy - r], [cx, cy + r]],
  [[cx - r, cy], [cx + r, cy]],
];
const wave = (x0, x1, y, lift, steps = 28) => Array.from({ length: steps + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / steps, y + Math.sin((i / steps) * Math.PI * 3) * lift]);

/** { ink, size, points } strokes, in page units. */
export const DEMOS = {
  // The first phone's note: a big pink heart, two sparkles, a little wave under it.
  1: [
    { ink: 1, size: 1, points: heart(500, 470, 17) },
    ...sparkle(205, 230, 34).map((points) => ({ ink: 4, size: 0, points })),
    ...sparkle(800, 260, 26).map((points) => ({ ink: 4, size: 0, points })),
    { ink: 0, size: 0, points: wave(300, 700, 800, 18) },
  ],
  // The answer, drawn back on top: a small sky heart tucked beside it and a leafy "x x".
  2: [
    { ink: 2, size: 1, points: heart(790, 640, 6.5, 36) },
    { ink: 3, size: 0, points: [[150, 640], [230, 720]] },
    { ink: 3, size: 0, points: [[230, 640], [150, 720]] },
    { ink: 3, size: 0, points: [[260, 640], [340, 720]] },
    { ink: 3, size: 0, points: [[340, 640], [260, 720]] },
  ],
};

/** Plays a demo into the recorder as if drawn: ~14 ms between points, a short pause between strokes. */
export function playDemo(rec, which, start = 0) {
  let at = start;
  for (const { ink, size, points } of DEMOS[which] ?? []) {
    at += 260;
    rec.begin(points[0][0], points[0][1], at, { ink, size });
    for (const [x, y] of points.slice(1)) rec.add(x, y, (at += 14));
    rec.end(at);
  }
}
