// Where it may stay. Walking past words is fine; sitting, lying or sleeping on them isn't. What's written on the page (page.js) comes
// in as boxes, [left, top, right, bottom] in px, and so does the animal, one box for every 22 units of its height. Pure
// (scripts/test-pet-places.mjs).
import { BAND, reachOf } from "../body/reach.js";

/** What else stands around it, in units, looking right: [left, bottom, right, top] over the ground. All of it has to be in sight. */
const THINGS = {
  weak: [[50, 0, 100, 24]], // its empty bowl
  bowl: [[10, 0, 70, 24]],
  toy: [[24, 0, 84, 24]],
  cushion: [[-47, 0, 47, 22]],
  basket: [[-49, 0, 49, 37]],
};
/** What it does there, and how high it lies. */
const AS = { weak: [["lie"], 0], bowl: [["sit", "big"], 0], toy: [["sit", "big"], 0], cushion: [["small"], 9], basket: [["neat"], 11], nest: [["lie", "small"], 20] };
AS.nest.things = THINGS.basket; // (at home on its card: it lies in it)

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
 * `{ x, dir }`, or null. `dir`: the way it has to look there (`way` if that's possible).
 */
export function spotFor(shapes, { y, x0, x1, busy, near, way = 1, u, wide = Infinity, pad = AIR }) {
  const high = Math.max(...shapes.flat().map((one) => one[3])) * u;
  const here = busy.filter((word) => word[3] > y - high - pad && word[1] < y + pad);
  let best = null;
  const from = Math.min(x1, Math.max(x0, near));
  const most = Math.max(from - x0, x1 - from);
  for (let far = 0; far <= most && !best; far += STEP)
    for (const x of far ? [from - far, from + far] : [from]) {
      if (best || x < x0 || x > x1) continue;
      const dir = [way, -way].find((d) => shapes.every((shape) => fitsAt(shape, { x, y, dir: d, u, busy: here, wide, pad })));
      if (dir) best = { x, dir };
    }
  return best;
}
/** One shape at one place covers nothing, and its bowl, its toy, its bed are all in the picture. */
export function fitsAt(shape, { x, y, dir, u, busy, wide = Infinity, pad = 0 }) {
  const boxes = boxesAt(shape, x, y, dir, u);
  return inSight(boxes, wide) && !covers(boxes, busy, pad);
}

/** The same room, `by` px further down: on a card everything counts from the top of the page, not of the screen. */
export const lowered = (room, by) => ({
  ...room,
  base: room.base + by,
  floor: room.floor + by,
  busy: (room.busy ?? []).map(([a, b, c, d]) => [a, b + by, c, d + by]),
  ledges: (room.ledges ?? []).map((one) => ({ ...one, y: one.y + by })),
});
/** And on that edge of it. */
export const onLedge = (room, ledge) => ({ ...room, floor: ledge.y, ledge: [ledge.x0, ledge.x1], el: ledge.el });
