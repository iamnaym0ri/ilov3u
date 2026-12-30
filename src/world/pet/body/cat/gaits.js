// The ways a cat goes. Everything is a pure function of how far on in its round of steps a body is (0 to 1).
import { high, onWay, pawAt, withGround } from "../air.js";
import { clamp } from "../bones.js";

export { high, onWay, pawAt, withGround };

/**
 * beat: when each foot sets down; stands: for how much of the round it does; far: how long a round is, in the breed's strides; up: how
 * high a foot is lifted; ahead: [hind, front] feet are set down so much further on than where they stand.
 */
export const GAITS = {
  // (Left hind, left front, right hind, right front: and a hind foot comes down where the front one of its side has just been.)
  walk: { beat: { bn: 0, fn: 0.25, bf: 0.5, ff: 0.75 }, stands: 0.62, far: 1, up: 1, inPrint: true },
  creep: { beat: { bn: 0, fn: 0.25, bf: 0.5, ff: 0.75 }, stands: 0.7, far: 0.86, up: 0.95, inPrint: true },
  trot: { beat: { bn: 0, ff: 0.03, bf: 0.5, fn: 0.53 }, stands: 0.47, far: 1.4, up: 1.35 },
  run: { beat: { bn: 0, bf: 0.11, fn: 0.5, ff: 0.62 }, stands: 0.31, far: 2.55, up: 1.7, ahead: [4.6, 3.4] },
};

/** Where each foot of `breed` is set down in this gait, in units ahead of where it stands: [hind, front]. */
export function aheadOf(breed, gait) {
  const g = GAITS[gait];
  if (!g.inPrint) return g.ahead ?? NONE;
  const keep = (breed.ahead ??= {});
  if (keep[gait]) return keep[gait];
  // (From a front foot's print to where the hind one of the same side would come down by itself: both give half of it.)
  const apart = (breed.legs.fn.x - breed.legs.bn.x + breed.legs.ff.x - breed.legs.bf.x) / 2 - (1 - g.beat.fn) * g.far * breed.stride;
  const half = clamp(apart / 2, -2, 5);
  return (keep[gait] = [half, -half]);
}
const NONE = [0, 0];

const wave = (p, by = 0) => Math.cos(6.28319 * (p - by));

/**
 * What the body does over its feet at `p`: { x, y } of the hips, `low` and `up`: its back in degrees, neck, head, ears; `roll`: how
 * much a shoulder comes up over its back while its leg carries (feet.js: which one). Running, the whole back bends and opens.
 */
export function carried(gait, p) {
  if (gait === "run") {
    const shut = wave(p, 0.97); // (all four gathered under it; half a round later it's stretched out)
    const nose = wave(p, 0.27); // (its front down as the hind legs throw it, up as the front ones carry)
    return { x: 1.2 * wave(p, 0.42), y: -2.4 - 1.5 * wave(2 * p, 0.93) - 0.8 * wave(p, 0.42), low: 21 * shut + 6 * nose, up: -25 * shut + 7 * nose, neck: -17 + 12 * shut - 5 * nose, head: 2 - 3 * nose, ears: 13 + 9 * wave(p, 0.42), tail: 13 * wave(p, 0.62), roll: 0.3 };
  }
  if (gait === "trot") {
    const b = wave(2 * p, 0.95); // (up in the moment between two pairs)
    return { x: 0, y: -0.7 - 1.15 * b, low: 1.2 * wave(2 * p, 0.2), up: -1 * wave(2 * p, 0.2), neck: -5 + 2.4 * wave(2 * p, 0.14), head: 1.2 * wave(2 * p, 0.28), ears: 2 + 4 * wave(2 * p, 0.4), tail: 0, roll: 0.7 };
  }
  // The hips are up as a back foot passes under them, the shoulders as a front one does: a quarter of a round later.
  const hips = wave(2 * p, 0.62), chest = wave(2 * p, 0.12);
  if (gait === "creep") return { x: 0.5 * hips, y: -0.3 * hips, low: 0.9 * (hips + chest), up: 0.8 * (chest - hips), neck: -1.2 * chest, head: 0, ears: 0, tail: 0, roll: 1.4 };
  return { x: 0.35 * hips, y: -0.8 * hips, low: 2.1 * (hips + chest), up: 1.6 * (chest - hips), neck: -3 - 2.4 * chest, head: 0.4 * chest, ears: 1.4 * wave(2 * p, 0.3), tail: 0, roll: 1 };
}

/** Which way of going for this speed (in strides a second). `was`: it doesn't change its mind at the border. */
export function gaitFor(strides, was, creeps) {
  if (creeps && strides < 2.2) return "creep";
  const trot = 1.9;
  const run = 3.4;
  if (strides > (was === "run" ? run * 0.86 : run)) return "run";
  return strides > (was === "walk" || was === "creep" ? trot : trot * 0.86) ? "trot" : "walk";
}
