// The colour behind the bar of the whole road, from the morning above it to the shelf at its end (round 13). The bar has no
// ground of its own: it's a breath of the land that lies under it (RoadBar.jsx), so there's never an edge. Pure: no React.
const partsOf = (c) => (c[0] === "#" ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c.match(/[\d.]+/g).slice(0, 3).map(Number));
const bright = (c) => c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

const MELT = 30; // so far before and after the edge of a hill its colour goes over into the next one's
/**
 * [[y, [r, g, b]], …] down the page, y in its points. `sky`: [[y, colour], …] of what lies above the hills; `hills`:
 * [{ top, high, body, foot }]; `shelf`: { top, colour } at the end.
 */
export function tintsOf({ sky, hills, shelf }) {
  const list = sky.map(([y, c]) => [y, partsOf(c)]);
  for (const { top, high, body, foot } of hills) {
    const melt = Math.min(MELT, high / 4);
    list.push([top + melt, partsOf(body)], [top + Math.max(melt, high * 0.7), partsOf(body)], [top + high - melt * 0.6, partsOf(foot ?? body)]);
  }
  if (shelf) list.push([shelf.top - MELT, list.at(-1)[1]], [shelf.top + 12, partsOf(shelf.colour)]);
  // (Never two at one height, never one before the other.)
  let last = -Infinity;
  return list.map(([y, c]) => [(last = Math.max(last + 1, y)), c]);
}
/** The colour at `y`: { at: where in the list, c: [r, g, b] }. `near`: where it was the last time. */
export function tintAt(list, y, near = 0) {
  let i = Math.min(Math.max(near, 0), list.length - 1);
  while (i > 0 && list[i][0] > y) i -= 1;
  while (i + 1 < list.length && list[i + 1][0] <= y) i += 1;
  const [a, b] = [list[i], list[i + 1]];
  if (!b || y <= a[0]) return { at: i, c: a[1].map(Math.round) };
  return { at: i, c: mix(a[1], b[1], (y - a[0]) / (b[0] - a[0])).map(Math.round) };
}
const INK = { dark: bright([45, 14, 27]), light: bright([255, 250, 246]) };
const against = (c, ink) => ((a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05))(bright(c), INK[ink]);
/** Which ink reads on it: "dark" or "light". It stays with the one it has (`was`) while that one still reads well. */
export function inkFor(c, was = null) {
  const best = against(c, "dark") >= against(c, "light") ? "dark" : "light";
  return was && was !== best && against(c, was) >= 4.2 ? was : best;
}
export const reads = (c, ink) => against(c, ink);
