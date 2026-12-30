// The poses, as angles and places of the bones (rig.js puts a body on them), and the ways from one to another. A breed may have its
// own numbers for one (breeds.js, `poses`).
//
//   hip    how far the hips are from where they stand: [x, y] on the sheet (y: down); seat: 1: its bottom is on the ground
//   back   [lower, upper] back, in degrees from how it stands (plus: chest up); more: so much on top of the pose it's made `of`
//   neck   [degrees, longer by] ; head: its tilt (plus: nose down); face: [which way: 1 ahead, 0 at you, -1 behind; plus: nose up]
//   feet   how far each stands from its own place: { fn, ff, bn, bf }; `under` 1: the front ones go along with its chest;
//          `up`: a foot off the ground, [x, y] from its own place
//   paws   how far a paw is turned in its wrist; heel: 1: the hind foot lies on its heel; arms: 1: the elbows are on the ground
//   air    1: nothing under it; beans  a paw shows its pads; tail: four angles, added to the breed's own, `wrap` 1: it comes round in front
//   flat   1: its tail lies on the ground; short: its back drawn together; front: the leg that lies before its face
//   roll   0 on its feet, 1 on its side, 2 on its back; ears: plus is back; jaw, lids: 0 to 1
export const POSES = {
  stand: {},
  sit: { hip: [3, 11], back: [30, 58], neck: [6, 0], feet: { fn: -1, ff: 0, bn: 9, bf: 13 }, under: 1, heel: 1, flat: 0.9, seat: 1 },
  // --- lying
  lie: { hip: [0, 11], back: [2, 10], neck: [6, 1], feet: { fn: 11, ff: 15, bn: 9, bf: 13 }, heel: 1, flat: 1, seat: 1, arms: 1 },
  /** Something good between its paws. */
  nibble: { of: "lie", back: [0, 2], neck: [-52, 4], head: 9, face: [1, -0.5] },
  chin: { hip: [0, 11], back: [-2, -4], neck: [-62, 3], head: 2, feet: { fn: 13, ff: 17, bn: 9, bf: 13 }, heel: 1, flat: 1, ears: 7, seat: 1, arms: 1 },
  /** Its back a bow, its nose at its own tail. */
  curl: { hip: [9, 11], back: [34, -46], neck: [-72, 0], head: 14, short: 0.8, feet: { fn: 0, ff: 3, bn: 12, bf: 12 }, heel: 1, small: { fn: 0, ff: 0, bn: 0, bf: 0 }, wrap: 1, flat: 1, seat: 1, arms: 1, ears: 5, plump: 1.2 },
  side: { hip: [-3, 11], back: [-1, -5], neck: [-50, 6], head: 38, face: [0.55, 0], roll: 1, up: { fn: [15, -3], ff: [20, -8], bn: [19, -3], bf: [24, -8] }, paws: { fn: -62, ff: -56, bn: -64, bf: -56 }, beans: { fn: 1, bn: 1 }, flat: 1, ears: 10, seat: 1 },
  back: { hip: [-3, 11], back: [-2, 1], neck: [-40, 7], head: 78, face: [-0.3, 0.1], roll: 2, up: { fn: [-3, -35], ff: [6, -32], bn: [4, -34], bf: [12, -30] }, paws: { fn: -128, ff: -142, bn: 150, bf: 164 }, beans: { fn: 1, ff: 1, bn: 1, bf: 1 }, flat: 1, ears: 24, seat: 1 },
  /** Flat on its belly, its back legs out behind it, the pads up. */
  /** On its way there: the back paws go round in the air, not through the floor. */
  splay: { hip: [1, 8.6], back: [-3, 2], neck: [-3, 1], feet: { fn: 11, ff: 15 }, up: { bn: [-9, -6.6], bf: [-11, -8.6] }, paws: { bn: 84, bf: 88 }, flat: 0.2, seat: 1, arms: 1 },
  sploot: { hip: [2, 11], back: [-1, 4], neck: [-4, 1], feet: { fn: 12, ff: 16 }, up: { bn: [-16, -2.4], bf: [-19, -4.4] }, paws: { bn: 158, bf: 160 }, beans: { bn: 1, bf: 1 }, flat: 0.4, seat: 1, arms: 1 },
  // --- on its way
  /** Up from sitting: the weight goes over the front feet, then the back comes. */
  rise: { hip: [2, 5.4], back: [6, 10], neck: [-24, 2], head: 5, feet: { fn: -4, ff: -4, bn: 3, bf: 5 }, tail: [-8, -10, 0, 0], ears: 5 },
  /** Down to sit: the hips go first, the back feet come under. */
  sink: { hip: [-1.4, 5.6], back: [15, 18], neck: [6, 0], head: -3, feet: { fn: -2, ff: -2, bn: 5, bf: 8 }, tail: [8, 0, 0, 0], ears: -4 },
  /** From sitting to lying: the elbows. */
  fold: { hip: [1, 11], back: [13, 20], neck: [-14, 2], head: 5, feet: { fn: 4, ff: 8, bn: 9, bf: 13 }, heel: 1, flat: 1, seat: 1 },
  /** Coming to a stop. */
  brake: { hip: [-3, 2.8], back: [6, 6], neck: [8, 0], head: 4, feet: { fn: 3, ff: 4, bn: 3, bf: 4 }, tail: [16, 8, 0, 0], ears: -7 },
  // --- the body at work
  bow: { hip: [-1, -3.4], back: [-26, -32], neck: [-22, 3], head: -7, feet: { fn: 11, ff: 15, bn: 0, bf: 0 }, tail: [28, 16, 10, 0], ears: -5, arms: 1 },
  /** Front paws far ahead, the back a slope. */
  stretch: { hip: [-3, -4], back: [-28, -32], neck: [-34, 5], head: -12, feet: { fn: 16, ff: 20, bn: -1, bf: -1 }, tail: [34, 22, 14, 6], ears: 8, arms: 1, lids: 1 },
  /** And then the back legs, one and the other. */
  stretch2: { hip: [5, 1.4], back: [3, 7], neck: [14, 4], head: -10, feet: { fn: 5, ff: 7, bn: -11, bf: -5 }, tail: [10, 14, 10, 0], ears: 4 },
  crouch: { hip: [-4, 8], back: [-2, 7], neck: [-18, 0], head: -8, feet: { fn: 0, ff: 1, bn: 2, bf: 4 }, tail: [-16, -10, 4, 8], ears: 4 },
  // --- in the air
  leap: { air: 1, hip: [0, 0], back: [6, 4], neck: [-22, 2], head: 2, up: { fn: [17, -13], ff: [20, -11], bn: [-15, -4], bf: [-17, -2] }, paws: { fn: 6, ff: 6, bn: 66, bf: 66 }, beans: { bn: 1, bf: 1 }, tail: [-16, -20, 0, 6], ears: 14 },
  drop: { air: 1, hip: [0, 0], back: [-9, -8], neck: [8, 1], head: 6, up: { fn: [8, 0], ff: [11, -1], bn: [2, -9], bf: [0, -9] }, paws: { fn: 12, ff: 12, bn: 30, bf: 30 }, tail: [36, 20, 0, 0], ears: -13 },
  land: { hip: [1, 5], back: [-6, -5], neck: [-18, 0], head: 7, feet: { fn: 2, ff: 4, bn: 2, bf: 3 }, tail: [16, 8, 0, 0], ears: 8 },
  /** Held round its middle: everything hangs from there. */
  held: { air: 1, hip: [2, 3], back: [18, -10], neck: [6, 0], head: -3, up: { fn: [-1, 3], ff: [3, 3], bn: [2, 4], bf: [6, 4] }, paws: { fn: 34, ff: 30, bn: 36, bf: 34 }, tail: [-62, -14, 10, 14], ears: 4 },
  // --- its mouth at something
  eat: { hip: [1.5, -0.4], back: [-20, -24], neck: [-70, 6], head: 14, feet: { fn: 4, ff: 7, bn: 0, bf: 0 }, tail: [4, 0, 0, 0], ears: -2, face: [1, -0.9] },
  /** At the water: only its tongue goes in. */
  sip: { of: "eat", more: [6, 11], head: 9, face: [1, -0.7] },
  sniff: { hip: [0, 0.8], back: [-8, -8], neck: [-82, 5], head: 9, feet: { fn: 1, ff: 3, bn: 0, bf: 0 }, tail: [8, 4, 0, 0], ears: -5, face: [1, -0.6] },
  /** Up on its back feet. */
  reach: { hip: [1, 6.4], back: [56, 56], neck: [-8, 0], head: -8, feet: { bn: 6, bf: 10 }, up: { fn: [5, -31], ff: [11, -35] }, paws: { fn: 12, ff: 2 }, tail: [-20, -26, 0, 8], ears: -4 },
  /** Sitting straight up like a little man, its paws before its chest. */
  meerkat: { of: "sit", back: [58, 82], neck: [6, 1], up: { fn: [-14, -26], ff: [-9, -28] }, paws: { fn: 58, ff: 52 }, ears: -4 },
  pin: { hip: [-1, -1], back: [-22, -26], neck: [-74, 7], head: 12, feet: { fn: 10, ff: 13, bn: 0, bf: 1 }, tail: [26, 18, 8, 0], ears: -8, arms: 1 },
  // --- sitting
  /** Its chest out, its nose up, not looking. */
  proud: { of: "sit", more: [4, 6], neck: [16, 1.6], head: -6, face: [1.1, 0.7], ears: -5 },
  scratch: { of: "sit", hip: [2, 11], back: [22, 34], neck: [-22, -1], head: 24, up: { bn: [15, -24] }, paws: { bn: -58 }, ears: 6, front: "bn" },
  paw: { of: "sit", head: -3, up: { fn: [9, -15] }, paws: { fn: -34 }, beans: { fn: 1 } },
  // --- standing
  /** One paw up, as if the ground were wet. */
  dainty: { neck: [12, 1.4], head: -4, back: [1, 4], up: { fn: [3, -8] }, paws: { fn: 38 }, ears: -3, face: [0.9, 0.35] },
  /** Its head back: it has something to say. */
  howl: { of: "sit", more: [2, 2], neck: [10, 2.4], head: -31, face: [1, 0.72], ears: 14 },
};

/** `name` as it is on its own: what it's made `of` first, then its own numbers. */
const whole = {};
export function poseOf(name) {
  if (whole[name]) return whole[name];
  const own = POSES[name] ?? POSES.stand;
  const base = own.of ? poseOf(own.of) : {};
  return (whole[name] = { ...base, ...own, feet: { ...base.feet, ...own.feet } });
}

// Nobody goes from lying to standing in one: `[how it goes, for how many ms]` between two that touch.
const EDGES = {
  "stand>sit": [["sink", 190]],
  "sit>stand": [["rise", 200]],
  "sit>lie": [["fold", 250]],
  "lie>sit": [["fold", 210]],
  /** Up in one go, all four at once. */
  "lie>stand": [["rise", 190]],
  "lie>chin": [],
  "chin>lie": [],
  "lie>curl": [["chin", 260]],
  "curl>lie": [["chin", 320]],
  "lie>side": [["chin", 260]],
  "side>lie": [["chin", 320]],
  "side>back": [],
  "back>side": [],
  "lie>sploot": [["splay", 150]],
  "sploot>lie": [["splay", 150]],
};
const NEXT = {};
for (const key of Object.keys(EDGES)) {
  const [a, b] = key.split(">");
  (NEXT[a] ??= []).push(b);
}
/** Where a pose belongs when it's left or reached: a thing done sitting starts and ends sitting. */
const HOME = { scratch: "sit", paw: "sit", proud: "sit", howl: "sit", meerkat: "sit", rise: "stand", sink: "stand", fold: "sit", nibble: "lie" };
export const homeOf = (name) => (NEXT[name] ? name : (HOME[name] ?? "stand"));

/** The way from one pose to another: `[[name, ms], …]`, the last one without an end. */
export function wayTo(from, to) {
  if (from === to) return [[to, 0]];
  const [a, b] = [homeOf(from), homeOf(to)];
  const seen = { [a]: null };
  const line = [a];
  while (line.length && !(b in seen)) {
    const at = line.shift();
    for (const next of NEXT[at] ?? []) if (!(next in seen)) (seen[next] = at), line.push(next);
  }
  const way = [];
  for (let at = b; seen[at]; at = seen[at]) way.unshift(...EDGES[`${seen[at]}>${at}`].map((one) => [...one]), [at, 240]);
  // (From its chest on the ground up onto its back feet, or down again: over standing.)
  if (a === b && [from, to].includes("reach") && [from, to].some((one) => POSES[one]?.arms)) way.push(["stand", 150]);
  if (to !== b) way.push([to, 0]);
  if (!way.length) way.push([to, 0]);
  way.at(-1)[1] = 0;
  return way;
}
