// The little drawings of the show "stickers": lines as the emoji pad keeps them (chat/emoji/ink.js, a page of 800), so what somebody draws
// on top is the same ink, and they're cut out the same way. `BUNNY` has no mouth yet: that's for whoever holds it.
const INK = "#3a1b2c", RED = "#e23b57", PINK = "#ffb3c1", BUTTER = "#ffd157", GREEN = "#58b368", BROWN = "#c98a4e", CREAM = "#fff0cf";

/** A soft line through a few points (Catmull-Rom), as many points as a finger would leave. */
export function curve(points, closed = false) {
  const n = points.length, out = [], at = (i) => points[closed ? (i + n) % n : Math.min(n - 1, Math.max(0, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < 8; s++) {
      const t = s / 8, x = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      out.push([x(0), x(1)]);
    }
  }
  out.push(closed ? out[0] : points[n - 1]);
  return out;
}
const round = (x, y, rx, ry = rx, turn = 0) => curve(Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2, px = Math.cos(a) * rx, py = Math.sin(a) * ry;
  return [x + px * Math.cos(turn) - py * Math.sin(turn), y + px * Math.sin(turn) + py * Math.cos(turn)];
}), true);
const line = (points, color = INK, size = 24) => ({ points, color, size });
const dot = (x, y, color = INK, size = 34) => line([[x, y], [x + 1, y + 1], [x, y + 2]], color, size);
/** Coloured in, the way one does it: round and round, towards the middle. */
function inside(points, color, size = 70) {
  const mx = points.reduce((sum, p) => sum + p[0], 0) / points.length, my = points.reduce((sum, p) => sum + p[1], 0) / points.length;
  return [0.9, 0.7, 0.5, 0.3, 0.1].map((k) => line(points.map(([x, y]) => [mx + (x - mx) * k, my + (y - my) * k]), color, size));
}
const shape = (points, color, size) => [...inside(points, color, size), line(points)];

const earLeft = curve([[262, 372], [196, 250], [196, 112], [262, 84], [326, 170], [346, 330]]), earRight = curve([[454, 330], [474, 170], [538, 84], [604, 112], [604, 250], [538, 372]]);
const head = curve([[262, 372], [176, 470], [172, 590], [262, 690], [400, 712], [538, 690], [628, 590], [624, 470], [538, 372], [400, 332]], true);
export const BUNNY = [line(curve([[262, 296], [238, 210], [256, 146]]), PINK, 52), line(curve([[538, 296], [562, 210], [544, 146]]), PINK, 52), line(earLeft), line(earRight), line(head), dot(302, 516), dot(498, 516), dot(246, 588, PINK, 64), dot(554, 588, PINK, 64), line(curve([[386, 560], [400, 572], [414, 560]]), INK, 20)];
/** The mouth it gets when the show plays by itself. */
export const SMILE = line(curve([[334, 594], [356, 630], [400, 648], [444, 630], [466, 594]]), RED, 24);

const berry = curve([[400, 700], [236, 560], [176, 380], [262, 276], [400, 300], [538, 276], [624, 380], [564, 560]], true);
const STRAWBERRY = [...shape(berry, RED, 96), ...[[300, 400], [400, 380], [500, 400], [344, 500], [456, 500], [400, 600]].map(([x, y]) => dot(x, y, BUTTER, 28)), line(curve([[268, 272], [330, 250], [400, 300], [470, 250], [532, 272]]), GREEN, 62), line(curve([[400, 262], [404, 190], [446, 144]]), GREEN, 40)];
const loaf = curve([[214, 690], [206, 440], [140, 360], [170, 206], [330, 156], [470, 156], [630, 206], [660, 360], [594, 440], [586, 690], [400, 704]], true);
const TOAST = [...inside(loaf, CREAM, 120), line(loaf, BROWN, 44), dot(318, 440), dot(482, 440), line(curve([[356, 498], [400, 530], [444, 498]]), INK, 22), dot(262, 508, PINK, 56), dot(538, 508, PINK, 56), line(curve([[340, 268], [460, 268], [460, 330], [340, 330]], true), BUTTER, 56)];
const beat = curve([[400, 690], [190, 520], [112, 330], [208, 182], [340, 190], [400, 270], [460, 190], [592, 182], [688, 330], [610, 520]], true);
const HEART = [...shape(beat, "#ff8fa6", 110), dot(310, 392), dot(490, 392), line(curve([[350, 452], [400, 492], [450, 452]]), INK, 22), line(curve([[206, 340], [218, 286], [256, 258]]), "#ffffff", 30)];
export const READY = [["strawberry", STRAWBERRY], ["toast", TOAST], ["a heart", HEART]];
