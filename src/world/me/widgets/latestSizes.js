// The numbers of the widget "latest from them", the same ones as in the iPhone's code (ios/App/Widgets/Latest/LatestViews.swift).
// Small and wide ones are measured on a widget 158 high, the large one on 354; everything grows with it.

const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
export const sizeOf = (w, h) => (w > h * 1.4 ? "medium" : h > 220 ? "large" : "small");

/**
 * Where everything is. `thing`: "sheet" (a drawing), "photo", "note", "envelope" (the quiet cover) or "blank"; `wide`: a photo's width for a
 * height of 1; `paper`: a note's paper (papers.json: high, over, perches). They all stand on the shelf, and the birds stand by them or sit on them.
 */
export function latestPlaces(w, h, { thing = "sheet", wide = 1, paper = null } = {}) {
  const size = sizeOf(w, h), large = size === "large", u = h / (large ? 354 : 158), shelf = { small: 116, medium: 126, large: 288 }[size] * u, foot = shelf + (large ? 5 : 4) * u;
  // the room it has: beside it (small, wide) or above it (large, a note) stand or sit the birds
  const above = large || thing === "note" || thing === "envelope", most = { small: above ? [136, 90] : [105, 104], medium: thing === "note" ? [206, 100] : [152, 114], large: [306, 246] }[size].map((n) => n * u);
  let box = { w: most[1], h: most[1] };
  if (thing === "photo") {
    const shape = clamp(wide, size === "small" ? 0.9 : 0.78, size === "small" ? 1.01 : 1.34), high = Math.min(most[1], most[0] / shape);
    box = { w: high * shape, h: high };
  } else if (thing === "envelope") {
    const high = Math.min(most[1], (most[0] * 108) / 180) * (large ? 0.86 : 0.92);
    box = { w: (high * 180) / 108, h: high };
  } else if (thing === "note") {
    // a paper is 364 wide and as high as it needs; it grows towards the room's height, a patterned one in whole steps
    const all = (paper?.high ?? 210) + (paper?.over?.[0] ?? 0) + (paper?.over?.[1] ?? 0), k = Math.min(most[0] / 364, most[1] / all);
    const tall = Math.max(all, Math.min(most[1] / k, 364 * 0.86)), step = paper?.step;
    box = { w: 364 * k, h: (step ? all + Math.floor((tall - all) / step + 0.001) * step : tall) * k, k };
  } else if (above) box = { w: most[1], h: most[1] };
  const x = size === "large" || (size === "small" && above) ? (w - box.w) / 2 : size === "small" ? 11 * u + (105 * u - box.w) / 2 : 14 * u;
  const at = { ...box, x, y: foot - box.h };
  const bird = large ? { w: 41 * u, h: 27.9 * u } : { w: 27.5 * u, h: 18.7 * u }, floor = shelf + 2 * u;
  // where a paper's edge is flat enough to sit on
  const seats = thing === "note" && paper?.perches ? paper.perches.map(([px, py]) => ({ x: at.x + px * box.k, y: at.y + (py + (paper.over?.[0] ?? 0)) * box.k + 0.8 * u })) : [0.17, 0.83].map((part) => ({ x: at.x + at.w * part, y: at.y + 1.2 * u }));
  const right = at.x + at.w, side = (w - right) / 2 + right;
  const birds = above && size !== "medium" ? { you: large ? seats[0] : null, them: seats[1] } : size === "small" ? { you: null, them: { x: w - 21 * u, y: floor } } : { you: { x: side - 20 * u, y: floor }, them: { x: side + 20 * u, y: floor } };
  return { size, u, shelf: { x: w / 2 - 182 * u, y: shelf, w: 364 * u, h: 24 * u }, at, bird, ...birds, seats,
    // their picture and when: under the shelf, or over the birds
    line: size === "medium" ? { x: right + 10 * u, w: w - right - 22 * u, y: 50 * u, face: 30 * u, font: 12.5 * u } : { x: 14 * u, w: w - 28 * u, y: (large ? 331 : 147.5) * u, face: (large ? 24 : 15) * u, font: (large ? 14 : 11.5) * u } };
}

/** The piece of a drawing's page that's shown, in page units: square, its ink with some air, never nearer than a bit over half the page. `ink`: [x, y, w, h]. */
export function inkPiece([x, y, w, h], high = 1000) {
  const side = Math.min(1000, Math.max(w + 150, h + 150, 560)), all = Math.max(side, h + 150), slide = (middle, room) => clamp(middle - all / 2, Math.min(0, room - all), Math.max(0, room - all));
  return { x: all > 1000 ? 500 - all / 2 : slide(x + w / 2, 1000), y: slide(y + h / 2, high), side: all };
}
