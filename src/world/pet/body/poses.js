// The poses, as angles and places of the bones (rig.js puts a body on them), and the ways from one to another.
//
//   hip    how far the hips are from where they stand: [x, y] on the sheet (y: down)
//   back   [lower, upper] back, in degrees from how it stands (plus: chest up)
//   neck   [degrees, longer by] ; head: its tilt (plus: nose down); face: [which way: 1 ahead, 0 at you, -1 behind; up or down]
//   feet   how far each stands from its own place: { fn, ff, bn, bf }; `up`: a foot off the ground, [x, y] from its own place
//   paws   how far a paw is turned in its wrist; heel: 1: the hind foot lies on its heel
//   tail   four angles, added to the breed's own, `wrap` 1: it comes round in front
//   flat   1: its tail lies on the ground; short: its back drawn together; front: the leg that lies before its face
//   roll   0 on its feet, 1 on its side, 2 on its back; ears: plus is back; jaw, lids: 0 to 1
export const POSES = {
  stand: {},
  sit: { hip: [1.5, 10.6], back: [41, 45], neck: [2, 0], feet: { fn: -10.5, ff: -10, bn: 8, bf: 11.5 }, heel: 1, flat: 0.85, tail: [0, 0, 0, 0], seat: 1 },
  // --- lying
  lie: { hip: [-1, 11], back: [-1, 4], neck: [-2, 1], feet: { fn: 11, ff: 16, bn: 7, bf: 9 }, heel: 1, flat: 1, seat: 1, arms: 1 },
  chin: { hip: [-1, 11], back: [-3, -5], neck: [-74, 4], head: 3, feet: { fn: 12, ff: 17, bn: 7, bf: 9 }, heel: 1, flat: 1, ears: 9, seat: 1, arms: 1 },
  loaf: { hip: [3, 11], back: [6, 6], neck: [2, -1], head: 1, feet: { fn: -4, ff: -2, bn: 9, bf: 10 }, heel: 1, small: { fn: 0, ff: 0, bn: 0, bf: 0 }, wrap: 1, flat: 1, plump: 1.12, seat: 1, arms: 1 },
  /** Its back a bow, its nose at its own tail. */
  curl: { hip: [8, 11.4], back: [38, -44], neck: [-80, 1], head: 13, short: 0.8, feet: { fn: 0, ff: 3, bn: 12, bf: 12 }, heel: 1, small: { fn: 0, ff: 0, bn: 0, bf: 0 }, wrap: 1, flat: 1, seat: 1, arms: 1, ears: 5, plump: 1.26 },
  side: { hip: [-3, 12], back: [-2, -3], neck: [-46, 7], head: 26, roll: 1, up: { fn: [19, -2.6], ff: [23, -8], bn: [25, -2.6], bf: [28, -8] }, paws: { fn: -74, ff: -70, bn: -76, bf: -70 }, flat: 1, ears: 12, seat: 1 },
  back: { hip: [-4, 12.2], back: [-2, 0], neck: [-24, 9], head: -156, roll: 2, up: { fn: [-3, -36], ff: [5, -33], bn: [4, -35], bf: [12, -31] }, paws: { fn: -128, ff: -142, bn: 150, bf: 164 }, flat: 1, ears: 24, seat: 1 },
  // --- on its way
  /** Up from sitting: the weight goes over the front feet, then the back comes. */
  rise: { hip: [2, 5.4], back: [6, 10], neck: [-26, 2], head: 5, feet: { fn: -4, ff: -4, bn: 3, bf: 5 }, tail: [-8, -10, 0, 0], ears: 5 },
  /** Down to sit: the hips go first, the back feet come under. */
  sink: { hip: [-3.4, 5], back: [13, 12], neck: [6, 0], head: -3, feet: { fn: -1, ff: -1, bn: 4, bf: 7 }, tail: [8, 0, 0, 0], ears: -4 },
  /** From sitting to lying: the elbows. */
  fold: { hip: [-1, 10.8], back: [12, 12], neck: [-16, 2], head: 5, feet: { fn: 5, ff: 9, bn: 6, bf: 9 }, heel: 1, flat: 1, seat: 1 },
  /** Setting off, and coming to a stop. */
  lean: { hip: [1.6, 1.4], back: [-3, -4], neck: [-16, 1.5], head: 1, tail: [6, 0, 0, 0] },
  brake: { hip: [-3, 2.6], back: [5, 5], neck: [8, 0], head: 4, feet: { fn: 2, ff: 3, bn: 2, bf: 3 }, tail: [16, 8, 0, 0], ears: -7 },
  // --- the body at work
  bow: { hip: [1, -1.6], back: [-17, -17], neck: [16, 1], head: -8, feet: { fn: 10, ff: 14, bn: 0, bf: 0 }, tail: [28, 16, 10, 0], ears: -5, arms: 1 },
  /** Front paws far ahead, the back a slope. */
  stretch: { hip: [-1.5, -2.6], back: [-24, -20], neck: [-2, 3], head: -14, feet: { fn: 15, ff: 19, bn: -1, bf: -1 }, tail: [34, 22, 14, 6], ears: 8, arms: 1, lids: 1 },
  /** And then the back legs, one and the other. */
  stretch2: { hip: [5, 1.4], back: [3, 7], neck: [12, 4], head: -10, feet: { fn: 5, ff: 7, bn: -11, bf: -5 }, tail: [10, 14, 10, 0], ears: 4 },
  /** A cat's hump. */
  hump: { hip: [4, -3.4], back: [36, -40], neck: [-52, -1], head: 14, feet: { fn: -4, ff: -4, bn: 4, bf: 4 }, tail: [24, 26, 0, 0], ears: 9 },
  stalk: { hip: [0, 8.6], back: [-3, -5], neck: [-62, 7], head: -3, feet: { fn: 3, ff: 6, bn: 2, bf: 4 }, tail: [-24, -14, 6, 10], ears: -6 },
  crouch: { hip: [-4, 8], back: [-2, 7], neck: [-20, 0], head: -8, feet: { fn: 0, ff: 1, bn: 2, bf: 4 }, tail: [-16, -10, 4, 8], ears: 4 },
  // --- in the air
  leap: { hip: [0, 0], back: [6, 4], neck: [-26, 2], head: 2, up: { fn: [17, -13], ff: [20, -11], bn: [-15, -4], bf: [-17, -2] }, paws: { fn: 6, ff: 6, bn: 66, bf: 66 }, tail: [-16, -20, 0, 6], ears: 14 },
  drop: { hip: [0, 0], back: [-9, -8], neck: [6, 1], head: 6, up: { fn: [8, 0], ff: [11, -1], bn: [2, -9], bf: [0, -9] }, paws: { fn: 12, ff: 12, bn: 30, bf: 30 }, tail: [36, 20, 0, 0], ears: -13 },
  land: { hip: [1, 5], back: [-6, -5], neck: [-20, 0], head: 7, feet: { fn: 2, ff: 4, bn: 2, bf: 3 }, tail: [16, 8, 0, 0], ears: 8 },
  /** Held round its middle: everything hangs from there. */
  held: { hip: [2, 3], back: [16, -12], neck: [6, 0], head: -3, up: { fn: [-1, 3], ff: [3, 3], bn: [2, 4], bf: [6, 4] }, paws: { fn: 34, ff: 30, bn: 36, bf: 34 }, tail: [-62, -14, 10, 14], ears: 4 },
  // --- its mouth at something
  eat: { hip: [-1, -0.4], back: [-15, -14], neck: [-94, 7], head: 13, feet: { fn: 3, ff: 6, bn: 0, bf: 0 }, tail: [4, 0, 0, 0], ears: -2 },
  sniff: { hip: [0, 0.8], back: [-8, -8], neck: [-88, 6], head: 7, feet: { fn: 1, ff: 3, bn: 0, bf: 0 }, tail: [8, 4, 0, 0], ears: -5 },
  /** Up on its back feet. */
  reach: { hip: [1, 6.4], back: [56, 54], neck: [-8, 0], head: -10, feet: { bn: 6, bf: 10 }, up: { fn: [5, -31], ff: [11, -35] }, paws: { fn: 12, ff: 2 }, tail: [-20, -26, 0, 8], ears: -4 },
  pin: { hip: [-2, 1], back: [-13, -11], neck: [-60, 4], head: 10, feet: { fn: 10, ff: 13, bn: 0, bf: 1 }, tail: [26, 18, 8, 0], ears: -8, arms: 1 },
  // --- one leg does something, sitting
  wash: { of: "sit", neck: [-18, 0], head: 10, up: { fn: [13, -23] }, paws: { fn: -64 }, front: "fn" },
  washEar: { of: "sit", neck: [-22, 0], head: 17, up: { fn: [12, -33] }, paws: { fn: -80 }, front: "fn" },
  scratch: { of: "sit", hip: [2, 11], back: [24, 14], neck: [-30, -2], head: 30, up: { bn: [17, -24] }, paws: { bn: -64 }, ears: 6, front: "bn" },
  flank: { of: "sit", back: [21, 16], neck: [30, 2], head: 26, face: [-1, 0.6] },
  paw: { of: "sit", head: -3, up: { fn: [13, -13] }, paws: { fn: -26 } },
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
  "stand>sit": [["sink", 170]],
  "sit>stand": [["rise", 190]],
  "sit>lie": [["fold", 230]],
  "lie>sit": [["fold", 190]],
  "lie>chin": [],
  "chin>lie": [],
  "lie>loaf": [],
  "loaf>lie": [],
  "lie>curl": [["chin", 260]],
  "curl>lie": [["chin", 320]],
  "lie>side": [["chin", 260]],
  "side>lie": [["chin", 300]],
  "side>back": [],
  "back>side": [],
};
const NEXT = {};
for (const key of Object.keys(EDGES)) {
  const [a, b] = key.split(">");
  (NEXT[a] ??= []).push(b);
}
/** Where a pose belongs when it's left or reached: a thing done sitting starts and ends sitting. */
const HOME = { wash: "sit", washEar: "sit", scratch: "sit", flank: "sit", paw: "sit", rise: "stand", sink: "stand", fold: "sit" };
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
  for (let at = b; seen[at]; at = seen[at]) way.unshift(...EDGES[`${seen[at]}>${at}`].map((one) => [...one]), [at, 230]);
  if (to !== b) way.push([to, 0]);
  if (!way.length) way.push([to, 0]);
  way.at(-1)[1] = 0;
  return way;
}
