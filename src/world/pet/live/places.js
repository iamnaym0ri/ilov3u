// Where it keeps clear of things, and which card says whether it does: seven times in ten, or simply wherever it likes. What's
// written on the page, or to be pressed (page.js), comes in as boxes, [left, top, right, bottom] in px, and so does the animal, one box for every 22 units of its height. Pure
// (scripts/test-pet-places.mjs).
import { BAND, reachOf } from "../body/reach.js";

/** Ten cards, dealt one for each choice of a place: seven careful ones, three free ones. Never three free ones running. */
const PACK = [..."cccccccfff"];
export function shuffled(before = "") {
  while (true) {
    const pack = [...PACK];
    for (let n = pack.length - 1; n > 0; n--) {
      const k = Math.floor(Math.random() * (n + 1));
      [pack[n], pack[k]] = [pack[k], pack[n]];
    }
    if (!(before + pack.join("")).includes("fff")) return pack;
  }
}

/** What else stands around it, in units, looking right: [left, bottom, right, top] over the ground. All of it has to be in sight. */
const THINGS = {
  weak: [[48, 0, 100, 24]], // its empty bowl
  bowl: [[10, 0, 70, 30]],
  toy: [[24, 0, 84, 24]],
  cushion: [[-53, 0, 53, 26]],
  packs: [[-53, 0, 88, 26], [58, 0, 88, 36]], // (its cushion, and its bundle beside it)
  basket: [[-54, 0, 54, 40]],
};
/** What it does there, and how high it lies. */
const AS = { weak: [["lie"], 0], bowl: [["sit", "big"], 0], toy: [["sit", "big"], 0], cushion: [["small"], 9], packs: [["neat"], 9], basket: [["neat"], 11], nest: [["lie", "small"], 20] };
AS.nest.things = THINGS.basket; // (at home on its card: it lies in it)

/** The bed that stands on the page: how high it is, in units (home/beds.js: the house 122, the box 64, the others 50; its rim counts less). */
const TALL = { house: 118, box: 60 };
let beds = 0;
export function setBedTall(bed) {
  const tall = TALL[bed] ?? 46;
  if (THINGS.basket[0][3] === tall) return;
  THINGS.basket[0][3] = tall; // (the same one as AS.nest.things)
  beds++;
}
/** Another number, another bed: whoever keeps outlines (life.js) has to measure again. */
export const bedNow = () => beds;

/** An animal's outline while it does `kind` of things, looking right, in units over the ground: [left, bottom, right, top]. */
export function shapeOf(breed, kind) {
  const [as, up] = AS[kind] ?? [[kind], 0];
  const reach = reachOf(breed);
  const body = as.flatMap((one) => reach[one].map(([back, ahead], n) => [-back, n * BAND + up, ahead, (n + 1) * BAND + up]));
  return [...body, ...(AS[kind]?.things ?? THINGS[kind] ?? []).map((one) => [...one, true])];
}
/** The same on the screen, standing at `x`, `y`, looking `dir`. */
export const boxesAt = (shape, x, y, dir, u) => shape.map(([a, low, b, top, seen]) => (dir > 0 ? [x + a * u, y - top * u, x + b * u, y - low * u, seen] : [x - b * u, y - top * u, x - a * u, y - low * u, seen]));

const meet = (a, b, pad) => a[0] < b[2] + pad && a[2] > b[0] - pad && a[1] < b[3] + pad * 0.5 && a[3] > b[1] - pad * 0.5;
export const covers = (boxes, busy, pad = 0) => boxes.some((one) => busy.some((word) => meet(one, word, pad)));
const inSight = (boxes, wide) => boxes.every((one) => !one[4] || (one[0] >= 0 && one[2] <= wide));

const STEP = 4;
/** (Close to something is close enough to stay; to go somewhere new there should be a little air.) */
const AIR = 4;
/**
 * The place nearest to `near` on the ground at `y`, between `x0` and `x1`, where every one of `shapes` covers nothing:
 * `{ x, dir }`, or null. `dir`: the way it has to look there (`way` if that's possible; `only`: or not at all).
 */
export function spotFor(shapes, { y, x0, x1, busy, near, way = 1, only = false, u, wide = Infinity, pad = AIR }) {
  const high = Math.max(...shapes.flat().map((one) => one[3])) * u;
  const here = busy.filter((word) => word[3] > y - high - pad && word[1] < y + pad);
  let best = null;
  const from = Math.min(x1, Math.max(x0, near));
  const most = Math.max(from - x0, x1 - from);
  for (let far = 0; far <= most && !best; far += STEP)
    for (const x of far ? [from - far, from + far] : [from]) {
      if (best || x < x0 || x > x1) continue;
      const dir = (only ? [way] : [way, -way]).find((d) => shapes.every((shape) => fitsAt(shape, { x, y, dir: d, u, busy: here, wide, pad })));
      if (dir) best = { x, dir };
    }
  return best;
}
/** One shape at one place covers nothing, and its bowl, its toy, its bed are all in the picture. */
export function fitsAt(shape, { x, y, dir, u, busy, wide = Infinity, pad = 0 }) {
  const boxes = boxesAt(shape, x, y, dir, u);
  return inSight(boxes, wide) && !covers(boxes, busy, pad);
}

/** How much of what's to be seen it covers there (px²; the empty rim of a button isn't seen, and beside it a finger still finds it). */
export const over = (boxes, busy) => boxes.reduce((sum, one) => busy.reduce((all, word) => all + (word[4] ? 0 : 1) * Math.max(0, Math.min(one[2], word[2]) - Math.max(one[0], word[0])) * Math.max(0, Math.min(one[3], word[3]) - Math.max(one[1], word[1])), sum), 0);

/** Nothing's free for it, and it has to be somewhere all the same (somebody has just put a bowl down): where it covers the least. */
export function leastOver(shape, { y, x0, x1, busy, near, u, wide }) {
  let best = null;
  for (let x = x0; x <= x1; x += STEP * 2)
    for (const dir of [1, -1]) {
      const boxes = boxesAt(shape, x, y, dir, u);
      if (!inSight(boxes, wide)) continue;
      const much = over(boxes, busy) + Math.abs(x - near) * 0.2;
      if (!best || much < best.much) best = { x, dir, much };
    }
  return best;
}

/** Looking in from the side: so much of its head (units) shows an eye, and so much is as little as it can be. */
const EYE = 29;
const LEAST = 19;
/**
 * Where it looks in from: `{ x, dir, kind, over }`. `shapes`: `{ kind: shape }`, what it can do there, the best first. At the nearer side
 * as much of it as covers nothing, down to one eye; else at the other side; else as little as it can be, where that covers the least.
 */
export function peekFrom(shapes, { y, width, busy, left, u }) {
  const here = busy.filter((word) => word[3] > y - 6 * BAND * u).map(([a, b, c, d, ...more]) => [a - 3, b - 3, c + 3, d + 3, ...more]);
  const ways = Object.entries(shapes).map(([kind, shape]) => ({ kind, shape: shape.map((one) => one.slice(0, 4)), ahead: Math.max(...shape.filter((one) => !one[4]).map((one) => one[2])) }));
  const at = ({ kind, shape }, side, out) => {
    const [x, dir] = side ? [-out * u, 1] : [width + out * u, -1];
    return { x, dir, kind, over: over(boxesAt(shape, x, y, dir, u), here) };
  };
  const most = Math.max(...ways.map((one) => one.ahead));
  for (const side of [left, !left])
    for (let out = 3; out <= most - EYE; out += 3)
      for (const way of ways) {
        const to = out <= way.ahead - EYE ? at(way, side, out) : null;
        if (to && !to.over) return to;
      }
  let best = null;
  for (let see = EYE - 2; see >= LEAST; see -= 2)
    for (const side of [left, !left])
      for (const way of ways) {
        const to = at(way, side, way.ahead - see); // (so much of its face: its bundle alone is nobody)
        if (!to.over) return to;
        if (!best || to.over < best.over) best = to;
      }
  return best;
}

/** The same room, `by` px further down: on a card everything counts from the top of the page, not of the screen. */
export const lowered = (room, by) => ({
  ...room,
  base: room.base + by,
  floor: room.floor + by,
  busy: (room.busy ?? []).map(([a, b, c, d, ...more]) => [a, b + by, c, d + by, ...more]),
  ledges: (room.ledges ?? []).map((one) => ({ ...one, y: one.y + by })),
});
/** And on that edge of it. */
export const onLedge = (room, ledge) => ({ ...room, floor: ledge.y, ledge: [ledge.x0, ledge.x1], el: ledge.el });
