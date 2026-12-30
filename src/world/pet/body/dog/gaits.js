// Three ways of going. Everything is a pure function of how far on in its round of steps a body is (0 to 1). How much of it a breed
// does says its `goes` (breeds.js): { bob: up and down, roll: its hips from side to side, reach: how its back bends in a run, nod,
// far: { walk, trot, run }: how long a round is, in its strides }.


/** beat: when each foot sets down; stands: for how much of the round it does; far: how long a round is, in the breed's strides. */
export const GAITS = {
  walk: { beat: { bn: 0, fn: 0.25, bf: 0.5, ff: 0.75 }, stands: 0.62, far: 1, up: 1 },
  trot: { beat: { bn: 0, ff: 0.03, bf: 0.5, fn: 0.53 }, stands: 0.5, far: 1.35, up: 1.35 },
  run: { beat: { bn: 0, bf: 0.13, fn: 0.5, ff: 0.63 }, stands: 0.26, far: 2.6, up: 1.8 },
};
export const farOf = (breed, gait) => breed.goes?.far?.[gait] ?? GAITS[gait].far;

// A foot's way in the air: [when, how much of the way, how high, its paw]. It leaves heel first, hangs, reaches a little too
// far with the toes up, and is put down flat.
const SWING = [[0, 0, 0.3, 14], [0.15, 0.03, 2.4, 38], [0.36, 0.32, 4.8, 34], [0.58, 0.74, 4.7, 8], [0.77, 1, 2.9, -9], [0.9, 1.04, 1, -9], [1, 1, 0, 0]];
/** (Through all of them in one soft line: no corner in its speed.) */
export function swing(u) {
  let i = 1;
  while (i < SWING.length - 1 && u > SWING[i][0]) i++;
  const [o, a, b, r] = [SWING[Math.max(0, i - 2)], SWING[i - 1], SWING[i], SWING[Math.min(SWING.length - 1, i + 1)]];
  const w = b[0] - a[0], t = (u - a[0]) / w, t2 = t * t, t3 = t2 * t;
  const at = (k) => {
    const m0 = i === 1 ? 0 : ((b[k] - o[k]) / (b[0] - o[0])) * w, m1 = i === SWING.length - 1 ? 0 : ((r[k] - a[k]) / (r[0] - a[0])) * w;
    return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * m1;
  };
  return [at(1), -Math.max(0, at(2)), at(3)];
}

const wave = (p, by = 0) => Math.cos(6.28319 * (p - by));

/**
 * What the body does over its feet at `p`: { x, y } of the hips, `low` and `up`: its back in degrees, neck, head, ears, tail, sway:
 * its hips to you and away. It bounces; running, the whole back bends and opens.
 */
export function carried(gait, p, breed) {
  const { bob = 1, roll = 0.35, reach = 1, nod = 1, high = 0 } = breed.goes ?? {};
  if (gait === "run") {
    // Two leaps a round: all four gathered under it, off the back legs, stretched out long and in the air, down on the front ones.
    const shut = wave(p, 0.96) * reach;
    const nose = wave(p, 0.24);
    return { x: 0.6 * wave(p, 0.4), y: -2 - 2.3 * wave(2 * p, 0.92) * bob, low: 15 * shut + 7 * nose * bob, up: -19 * shut + 6 * nose * bob, neck: -15 + 12 * shut - 7 * nose + high, head: 2 - 4.5 * nose * nod + 3 * shut, ears: 14 + 16 * wave(p, 0.36), tail: 16 * wave(p, 0.62), sway: 0, long: -0.06 * shut };
  }
  if (gait === "trot") {
    const b = wave(2 * p, 0.95) * bob; // (up in the moment between two pairs)
    return { x: 0, y: -0.8 - 1.5 * b, low: 1.1 * wave(2 * p, 0.2), up: -0.9 * wave(2 * p, 0.2), neck: -3 + 3.8 * wave(2 * p, 0.14) * nod + high, head: 2.4 * wave(2 * p, 0.28) * nod, ears: 2 + 11 * wave(2 * p, 0.4) * bob, tail: 0, sway: roll * 1.2 * wave(p, 0.12), long: 0 };
  }
  // The hips are up as a back foot passes under them, the shoulders as a front one does: a quarter of a round later.
  const hips = wave(2 * p, 0.62) * bob;
  const chest = wave(2 * p, 0.12) * bob;
  return { x: 0.4 * hips, y: -0.95 * hips, low: 1.8 * (hips + chest), up: 1.5 * (chest - hips), neck: 4.6 * wave(2 * p, 0.3) * nod + high, head: 2.6 * wave(2 * p, 0.44) * nod, ears: 5.5 * wave(2 * p, 0.36) * bob, tail: 5 * wave(p, 0.2), sway: roll * 2 * wave(p, 0.12), long: 0 };
}

/** Which way of going for this speed (in strides a second). `was`: it doesn't change its mind at the border. */
export function gaitFor(strides, was) {
  const [trot, run] = [1.25, 3.7];
  if (strides > (was === "run" ? run * 0.86 : run)) return "run";
  return strides > (was === "walk" ? trot : trot * 0.86) ? "trot" : "walk";
}

