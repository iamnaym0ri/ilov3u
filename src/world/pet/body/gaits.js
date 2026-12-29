// Three ways of going. Everything is a pure function of how far on in its round of steps a body is (0 to 1).
import { mix } from "./bones.js";

/** beat: when each foot sets down; stands: for how much of the round it does; far: how long a round is, in the breed's strides. */
export const GAITS = {
  walk: { beat: { bn: 0, fn: 0.25, bf: 0.5, ff: 0.75 }, stands: 0.62, far: 1, up: 1 },
  trot: { beat: { bn: 0, ff: 0.03, bf: 0.5, fn: 0.53 }, stands: 0.5, far: 1.35, up: 1.35 },
  run: { beat: { bn: 0, bf: 0.13, fn: 0.5, ff: 0.63 }, stands: 0.3, far: 2.5, up: 1.6 },
};

// A foot's way in the air: [when, how much of the way, how high, its paw]. It leaves heel first, hangs, reaches a little too
// far with the toes up, and is put down flat.
const SWING = [[0, 0, 0.3, 14], [0.15, 0.01, 2.8, 40], [0.36, 0.3, 5, 36], [0.58, 0.76, 4.7, 10], [0.76, 1.02, 2.9, -8], [0.9, 1.05, 1, -10], [1, 1, 0, 0]];
export function swing(u) {
  let i = 1;
  while (i < SWING.length - 1 && u > SWING[i][0]) i++;
  const [a, b] = [SWING[i - 1], SWING[i]];
  const t = (u - a[0]) / (b[0] - a[0]);
  const e = t * t * (3 - 2 * t) * 0.5 + t * 0.5;
  return [mix(a[1], b[1], e), -mix(a[2], b[2], e), mix(a[3], b[3], e)];
}

const wave = (p, by = 0) => Math.cos(6.28319 * (p - by));

/**
 * What the body does over its feet at `p`: { x, y } of the hips, `low` and `up`: its back in degrees, neck, head, ears. A cat's
 * shoulders roll and its head stays level; a dog bounces; running, the whole back bends and opens.
 */
export function carried(gait, p, cat) {
  if (gait === "run") {
    const shut = wave(p, 0.98); // (all four gathered under it; half a round later it's stretched out)
    const nose = wave(p, 0.26);
    return { x: 0, y: -1.4 - 1.5 * wave(2 * p, 0.95), low: 12 * shut + 6 * nose, up: -15 * shut + 5 * nose, neck: -14 + 8 * shut - 5 * nose, head: 2 - 3 * nose, ears: 10 + 11 * wave(p, 0.4), tail: 12 * wave(p, 0.6) };
  }
  if (gait === "trot") {
    const b = wave(2 * p, 0.95); // (up in the moment between two pairs)
    return { x: 0, y: -0.8 - 1.5 * b, low: 1.1 * wave(2 * p, 0.2), up: -0.9 * wave(2 * p, 0.2), neck: -3 + 3 * wave(2 * p, 0.14), head: 1.8 * wave(2 * p, 0.28), ears: 2 + 9 * wave(2 * p, 0.4), tail: 0 };
  }
  // The hips are up as a back foot passes under them, the shoulders as a front one does: a quarter of a round later.
  const hips = wave(2 * p, 0.62);
  const chest = wave(2 * p, 0.12);
  const s = cat ? 1 : 0.8;
  return { x: 0.25 * hips, y: -0.75 * hips * s, low: 1.7 * (hips + chest) * s, up: 1.3 * (chest - hips) * s, neck: cat ? -2 * chest : 3.2 * wave(2 * p, 0.3), head: cat ? 0.4 * chest : 1.2 * wave(2 * p, 0.42), ears: 3 * wave(2 * p, 0.3), tail: 0 };
}

/** Which way of going for this speed (in strides a second). `was`: it doesn't change its mind at the border. */
export function gaitFor(strides, was, cat) {
  const trot = cat ? 1.9 : 1.25;
  const run = cat ? 3.4 : 3.7;
  if (strides > (was === "run" ? run * 0.86 : run)) return "run";
  return strides > (was === "walk" ? trot : trot * 0.86) ? "trot" : "walk";
}
