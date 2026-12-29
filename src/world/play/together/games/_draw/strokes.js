// Little drawings made in code, for the shows on the start pages (Demo.jsx): the same compact strokes a
// finger makes (shared/duo/drawing.js), so they replay with the real pen. Units: 1000 across the page.

/** A line through `points` ([x, y]…), drawn in `ms`, `gap` ms after the one before. kit = ink * 2 + size. */
export function line(kit, points, ms = 260, gap = 90) {
  const [first, ...rest] = points.map(([x, y]) => [Math.round(x), Math.round(y)]);
  let [x, y] = first;
  const dt = Math.max(1, Math.round(ms / 10 / Math.max(1, rest.length)));
  return [kit, Math.round(gap / 10), x, y, ...rest.flatMap((point) => [point[0] - x, point[1] - y, dt].map((n, i) => ((i === 0 ? (x = point[0]) : i === 1 ? (y = point[1]) : 0), n)))];
}
/** The points round an oval, from one angle to another (in turns, 0 to the right, clockwise). */
export const oval = (cx, cy, rx, ry, from = 0, to = 1.02, steps = 22) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = (from + ((to - from) * i) / steps) * Math.PI * 2;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
