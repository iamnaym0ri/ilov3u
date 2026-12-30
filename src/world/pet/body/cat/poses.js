// The cat's poses, as angles and places of the bones (rig.js puts a body on them), and the ways from one to another.
//
//   hip    how far the hips are from where they stand: [x, y] on the sheet (y: down); with `seat` y counts from sitting on the ground
//   back   [lower, upper] back, in degrees from how it stands (plus: chest up)
//   fat    how full it is there, [belly, back] for hips, middle, chest and neck, times the breed's own
//   neck   [degrees, longer by] ; head: its tilt (plus: nose down); face: [which way: 1 ahead, 0 at you, -1 behind; up or down]
//   feet   how far each stands from its own place: { fn, ff, bn, bf }; `up`: a foot off the ground, [x, y] from its own place
//   paws   how far a paw is turned in its wrist; heel: 1: the hind foot lies on its heel; tuck 1: the front legs are under it
//   tail   where its six parts point, from the root to the tip, in degrees: 0 straight behind, 90 up, -180 along the ground to its paws
//   short: its back drawn together; front: the leg that lies before its face
//   roll   0 on its feet, 1 on its side, 2 on its back; ears: plus is back; lids: 0 to 1
const NONE = { fn: 0, ff: 0, bn: 0, bf: 0 };
export const POSES = {
  stand: {},
  sit: {
    hip: [1, 0], back: [60, 50], short: 0.94, fat: [[1.04, 1.04], [1.22, 1.08], [1.24, 1], [1.12, 0.94]], neck: [4, -1], feet: { fn: -8.8, ff: -11.6, bn: 11, bf: 13 }, heel: 1, seat: 1,
    tail: [-24, -4, 10, 34, 70, 112],
  },
  // --- lying
  lie: { hip: [-1, 0], back: [0, 6], fat: [[1, 1.04], [0.96, 1], [0.96, 1], [1, 1]], neck: [2, 1], feet: { fn: 9, ff: 15, bn: 8, bf: 12 }, heel: 1, seat: 1, arms: 1, tail: [-18, 0, 6, 12, 26, 52] },
  chin: { hip: [-1, 0], back: [-3, -6], fat: [[1, 1.04], [0.96, 1], [0.94, 0.96], [0.9, 0.9]], neck: [-74, 4], head: 3, feet: { fn: 11, ff: 17, bn: 8, bf: 12 }, heel: 1, ears: 9, seat: 1, arms: 1, tail: [-18, -2, 2, 6, 10, 16] },
  /** A loaf of bread: its paws under it, its tail round it. */
  loaf: { hip: [3, 0], back: [5, 8], short: 0.94, fat: [[1.06, 1.1], [1.02, 1.16], [1.06, 1.08], [1.04, 1.06]], neck: [4, -1.4], head: 1, feet: { fn: -2, ff: 1, bn: 9, bf: 11 }, heel: 1, small: { fn: 0.8, ff: 0.8, bn: 0, bf: 0 }, tuck: 1, seat: 1, arms: 1, tail: [-88, -138, -170, -180, -184, -192] },
  /** Its back a bow, its nose at its own tail. */
  curl: { hip: [9, 0], back: [34, -46], short: 0.82, fat: [[1.12, 1.24], [1.1, 1.3], [1, 1.2], [1, 1]], neck: [-86, 2], head: 14, feet: { fn: 0, ff: 3, bn: 12, bf: 12 }, heel: 1, small: NONE, tuck: 1, seat: 1, arms: 1, ears: 5, tail: [-88, -140, -170, -182, -190, -204] },
  side: { hip: [-3, 0.6], back: [-2, -3], neck: [-52, 7], head: 24, roll: 1, up: { fn: [19, -2.6], ff: [23, -8], bn: [23, -2.6], bf: [27, -8] }, paws: { fn: -52, ff: -46, bn: -40, bf: -34 }, ears: 10, seat: 1, tail: [-14, 0, 6, 12, 20, 34] },
  back: { hip: [-4, 0.8], back: [-2, 0], neck: [-20, 14], head: -128, roll: 2, up: { fn: [-17, -33], ff: [-14, -37], bn: [-3, -31], bf: [-1, -34] }, paws: { fn: -138, ff: -150, bn: -112, bf: -100 }, ears: 52, seat: 1, tail: [-14, 2, 8, 14, 24, 44] },
  // --- on its way
  /** Up from sitting: the weight goes over the front feet, then the back comes. */
  rise: { hip: [2, 5.4], back: [8, 14], neck: [-20, 2], head: 4, feet: { fn: -4, ff: -4, bn: 3, bf: 5 }, tail: [6, 24, 40, 50, 48, 40], ears: 4 },
  /** Up from lying, at once: its chest and its elbows first, its back is already coming. */
  spring: { hip: [1.4, 6.6], back: [15, 16], neck: [-6, 1.6], head: -2, feet: { fn: 3, ff: 6, bn: 4, bf: 7 }, tail: [2, 20, 38, 50, 50, 44], ears: -5 },
  /** Down to sit: the hips go first, the back feet come under. */
  sink: { hip: [-3, 5], back: [18, 20], neck: [6, 0], head: -3, feet: { fn: -2, ff: -2, bn: 5, bf: 8 }, tail: [10, 26, 34, 36, 36, 40], ears: -4 },
  /** From sitting to lying: the elbows. */
  fold: { hip: [-1, 0], back: [16, 18], neck: [-12, 2], head: 5, feet: { fn: 2, ff: 7, bn: 7, bf: 11 }, heel: 1, seat: 1, tail: [-22, -3, 4, 12, 28, 58] },
  /** Setting off, and coming to a stop. */
  lean: { hip: [1.6, 1.2], back: [-3, -4], neck: [-16, 1.5], head: 1 },
  brake: { hip: [-3, 2.4], back: [6, 6], neck: [8, 0], head: 4, feet: { fn: 2, ff: 3, bn: 2, bf: 3 }, tail: [30, 54, 74, 84, 80, 60], ears: -6 },
  // --- the body at work
  bow: { hip: [1, -1.6], back: [-17, -17], neck: [16, 1], head: -8, feet: { fn: 10, ff: 14, bn: 0, bf: 0 }, tail: [62, 80, 96, 100, 84, 50], ears: -5, arms: 1 },
  /** Front paws far ahead, the back a slope, its bottom in the air. */
  stretch: { hip: [-1, -2.8], back: [-26, -22], fat: [[1, 1.04], [0.94, 0.94], [0.92, 0.92], [0.9, 0.9]], neck: [0, 3], head: -14, feet: { fn: 15, ff: 20, bn: -1, bf: -1 }, tail: [74, 88, 96, 100, 86, 48], ears: 10, arms: 1, lids: 1 },
  /** And then the back legs, one and the other. */
  stretch2: { hip: [6, 1], back: [2, 8], fat: [[0.96, 0.98], [0.94, 0.94], [0.98, 1], [1, 1]], neck: [14, 4], head: -10, feet: { fn: 5, ff: 7, bn: -12, bf: -4 }, tail: [16, 34, 56, 76, 84, 70], ears: 4 },
  /** A cat's hump. */
  hump: { hip: [4, -3.6], back: [38, -42], short: 0.86, fat: [[1, 1.06], [0.9, 1.2], [1, 1.06], [1, 1]], neck: [-50, -1], head: 12, feet: { fn: -6, ff: -6, bn: 5, bf: 5 }, tail: [62, 84, 92, 88, 66, 24], ears: 8 },
  stalk: { hip: [0, 8.4], back: [-3, -6], neck: [-64, 7], head: -3, feet: { fn: 3, ff: 6, bn: 2, bf: 4 }, tail: [4, 0, 0, 4, 14, 34], ears: -6 },
  crouch: { hip: [-3, 8.6], back: [-1, 4], fat: [[1.02, 1.06], [1, 1.02], [1, 1], [1, 1]], neck: [-34, 1], head: -6, feet: { fn: 0, ff: 2, bn: 3, bf: 5 }, tail: [-6, 0, 2, 6, 16, 36], ears: 2 },
  /** Up on its bottom like a little bear, both paws before its chest. */
  beg: { hip: [2, 0], back: [66, 74], short: 1, fat: [[1.04, 1.02], [1, 1.02], [0.98, 0.98], [0.9, 0.9]], neck: [4, 0], head: -4, feet: { bn: 9, bf: 14 }, heel: 1, seat: 1, up: { fn: [2, -21], ff: [7, -22] }, paws: { fn: 52, ff: 46 }, tail: [-24, -5, 2, 6, 16, 34], ears: -4 },
  // --- in the air
  leap: { hip: [0, 0], back: [7, 5], fat: [[0.96, 0.96], [0.92, 0.94], [0.98, 0.98], [1, 1]], neck: [-26, 2], head: 2, up: { fn: [17, -13], ff: [20, -11], bn: [-15, -4], bf: [-17, -2] }, paws: { fn: 6, ff: 6, bn: 66, bf: 66 }, tail: [10, 4, 2, 6, 14, 24], ears: 12 },
  /** Stretched all the way up, both paws at what hangs there. */
  snatch: { hip: [2, 1], back: [40, 48], fat: [[0.96, 0.96], [0.9, 0.92], [0.94, 0.94], [0.96, 0.96]], neck: [22, 3], head: -8, front: "fn", up: { fn: [22, -42], ff: [26, -30], bn: [0, 3], bf: [-3, 5] }, paws: { fn: -34, ff: -20, bn: 40, bf: 46 }, tail: [-10, -6, 4, 16, 32, 50], ears: 8 },
  drop: { hip: [0, 0], back: [-9, -8], neck: [6, 1], head: 6, up: { fn: [8, 0], ff: [11, -1], bn: [2, -9], bf: [0, -9] }, paws: { fn: 7, ff: 7, bn: 30, bf: 30 }, tail: [60, 78, 88, 86, 70, 40], ears: -10 },
  land: { hip: [1, 5], back: [-6, -5], neck: [-20, 0], head: 7, feet: { fn: 2, ff: 4, bn: 2, bf: 3 }, tail: [40, 62, 78, 80, 66, 40], ears: 6 },
  /** Held round its middle: everything hangs from there. */
  held: { hip: [2, 3], back: [22, -14], fat: [[1, 1], [0.92, 1.02], [1, 1], [1, 1]], neck: [6, 0], head: -3, up: { fn: [-1, 3], ff: [3, 3], bn: [2, 4], bf: [6, 4] }, paws: { fn: 34, ff: 30, bn: 36, bf: 34 }, tail: [-52, -64, -58, -44, -22, 6], ears: 6 },
  // --- its mouth at something
  /** Low over the bowl, elbows out, its tail along the ground. */
  eat: { hip: [-3.4, 2.6], back: [-4, -5], neck: [-34, 5], head: 13, feet: { fn: 5, ff: 8, bn: 1, bf: 3 }, tail: [6, 18, 30, 40, 48, 40], ears: 3 },
  /** And lower, over the water. */
  sip: { of: "eat", back: [-10, -14], neck: [-46, 8], head: 12, face: [0.8, -0.5] },
  sniff: { hip: [0, 0.8], back: [-8, -8], neck: [-88, 6], head: 7, feet: { fn: 1, ff: 3, bn: 0, bf: 0 }, tail: [34, 56, 76, 84, 72, 40], ears: -5 },
  /** Up on its back feet. */
  reach: { hip: [1, 6.4], back: [58, 58], fat: [[1, 1], [0.94, 0.96], [0.96, 0.96], [0.94, 0.94]], neck: [-8, 0], head: -10, feet: { bn: 6, bf: 10 }, up: { fn: [5, -31], ff: [11, -35] }, paws: { fn: 12, ff: 2 }, tail: [-14, -6, 0, 8, 24, 46], ears: -4 },
  pin: { hip: [-2, 1], back: [-13, -11], neck: [-60, 4], head: 10, feet: { fn: 10, ff: 13, bn: 0, bf: 1 }, tail: [52, 72, 88, 90, 70, 30], ears: -8, arms: 1 },
  // --- one leg does something, sitting
  wash: { of: "sit", neck: [-14, 0], head: 10, up: { fn: [12, -23] }, paws: { fn: -64 }, front: "fn" },
  scratch: { of: "sit", hip: [2, 0.4], back: [32, 26], neck: [-30, -2], head: 30, up: { bn: [17, -26] }, paws: { bn: -64 }, ears: 6, front: "bn" },
  flank: { of: "sit", back: [46, 58], neck: [66, 1], head: -34, face: [-1, 0.6] },
  /** Its nose in its own shirt. */
  bib: { of: "sit", back: [46, 54], neck: [-54, -1], head: 26 },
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
  "stand>sit": [["sink", 190]],
  "sit>stand": [["rise", 210]],
  "sit>lie": [["fold", 260]],
  "lie>sit": [["fold", 220]],
  "lie>chin": [],
  "chin>lie": [],
  "lie>loaf": [],
  "loaf>lie": [],
  "lie>curl": [["chin", 280]],
  "curl>lie": [["chin", 340]],
  "lie>side": [["chin", 280]],
  "side>lie": [["chin", 320]],
  "side>back": [],
  "back>side": [],
};
// Somebody wants something: up without a stop, its weight over its front feet and the back after them.
const HURRY = {
  stand: { sit: [["rise", 90]], lie: [["spring", 120]], loaf: [["spring", 120]], chin: [["spring", 130]], curl: [["spring", 140]], side: [["chin", 90], ["spring", 110]], back: [["side", 90], ["spring", 110]] },
  sit: { stand: [["sink", 100]], lie: [["fold", 110]], loaf: [["fold", 110]], chin: [["fold", 120]], curl: [["fold", 130]] },
};
const LIE = new Set(["lie", "chin", "loaf", "curl", "side", "back"]);
const NEXT = {};
for (const key of Object.keys(EDGES)) {
  const [a, b] = key.split(">");
  (NEXT[a] ??= []).push(b);
}
/** Where a pose belongs when it's left or reached: a thing done sitting starts and ends sitting. */
const HOME = { wash: "sit", scratch: "sit", flank: "sit", bib: "sit", paw: "sit", beg: "sit", rise: "stand", sink: "stand", spring: "stand", fold: "sit" };
export const homeOf = (name) => (NEXT[name] ? name : (HOME[name] ?? "stand"));

/** The way from one pose to another: `[[name, ms], …]`, the last one without an end. `hurry`: the short one, if there is one. */
export function wayTo(from, to, hurry = false, straight = false) {
  if (from === to) return [[to, 0]];
  const [a, b] = [homeOf(from), homeOf(to)];
  const short = hurry && HURRY[b]?.[a];
  if (short) return [...short.map((one) => [...one]), [to, 0]];
  // (Down it goes over sitting, or straight onto all fours, like a sphinx.)
  if (straight && a === "stand" && LIE.has(b)) return [["crouch", 250], ...(b === "lie" ? [] : [["lie", 260]]), ...wayTo("lie", b)];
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
