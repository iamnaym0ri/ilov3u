// The small things it does: a yawn, a paw over the ear, a wag. Each is a pure function of time that lies on top of a pose
// (rig.js adds it to the bones), begins and ends at nothing, and so never has to be faded in or out.
//
//   ms: how long; pose: what it has to sit or lie in for it (rig.js goes there first); back: the pose after it (null: it stays)
//   hip, back2, neck, head, eyes, ears, tail, fn, ff, bn, bf: [[when 0 to 1, value], …], from rest and back to rest
//   lids, jaw, tongue, wink, snout: 0 to 1; yaw, pitch: where its face goes; happy: its eyes are bows
import { clamp } from "./bones.js";

/** Between the stops of one channel: soft in and out, from rest at 0 to rest at 1. */
export function between(stops, p, size) {
  let [at, from] = [0, null];
  let [next, to] = [1, null];
  for (const [when, what] of stops) {
    if (when <= p) [at, from] = [when, what];
    else {
      [next, to] = [when, what];
      break;
    }
  }
  const t = next > at ? clamp((p - at) / (next - at), 0, 1) : 1;
  const e = 0.5 - Math.cos(Math.PI * t) / 2;
  if (!size) return (from ?? 0) + ((to ?? 0) - (from ?? 0)) * e;
  const out = [];
  for (let i = 0; i < size; i++) out.push((from?.[i] ?? 0) + ((to?.[i] ?? 0) - (from?.[i] ?? 0)) * e);
  return out;
}

const SIZES = { hip: 2, back: 2, neck: 2, eyes: 2, ears: 2, tail: 4, fn: 3, ff: 3, bn: 3, bf: 3 };
const PLAIN = ["head", "lids", "jaw", "tongue", "wink", "snout"];
/** What `one` adds at `p` (0 to 1) of its time. */
export function moveAt(one, p) {
  const out = { happy: one.happy && p > one.happy[0] && p < one.happy[1], front: one.front, awake: one.awake };
  for (const key in SIZES) if (one[key]) out[key] = between(one[key], p, SIZES[key]);
  for (const key of PLAIN) if (one[key]) out[key] = between(one[key], p);
  // (Its face: only while it has somewhere to look.)
  if (one.yaw) for (const [from, to, yaw, pitch] of one.yaw) if (p >= from && p < to) (out.yaw = yaw), (out.pitch = pitch ?? 0);
  return out;
}

/** To and fro `n` times between two moments, swelling and dying away. `f(s)`: the value for -1 to 1. */
const zig = (n, from, to, f) => Array.from({ length: n }, (_, i) => [from + ((to - from) * i) / (n - 1), f((i % 2 ? -1 : 1) * Math.min(1, 0.55 + Math.sin((Math.PI * (i + 0.5)) / n) * 0.6))]);
/** The same two values `n` times. */
const beat = (n, from, to, a, b) => Array.from({ length: n * 2 }, (_, i) => [from + ((to - from) * i) / (n * 2 - 1), i % 2 ? b : a]);

export const MOVES = {
  // --- the face
  yawn: {
    ms: 2300,
    jaw: [[0.14, 0.1], [0.36, 1.25], [0.6, 1.3], [0.76, 0]],
    lids: [[0.12, 0.2], [0.3, 1], [0.68, 1], [0.8, 0.4], [0.9, 0]],
    head: [[0.14, 3], [0.38, -13], [0.6, -14], [0.78, 3], [0.88, 0]],
    neck: [[0.14, [-4, 0]], [0.4, [5, 1.4]], [0.6, [5, 1.4]], [0.8, [-3, 0]]],
    ears: [[0.36, [16, 16]], [0.6, [17, 17]], [0.8, [-3, -3]]],
    tongue: [[0.34, 0.2], [0.56, 0.7], [0.72, 0]],
  },
  slowBlink: { ms: 2600, lids: [[0.26, 0.96], [0.54, 1], [0.82, 0.1]], head: [[0.4, 2]] },
  sigh: { ms: 2200, back: [[0.26, [1.5, 3]], [0.62, [-1.5, -3]]], neck: [[0.28, [5, 1]], [0.62, [-9, -0.6]]], head: [[0.28, -3], [0.62, 4]], lids: [[0.3, 0.2], [0.55, 0.9], [0.86, 0.2]], ears: [[0.3, [-2, -2]], [0.62, [8, 8]]] },
  lickMouth: { ms: 760, tongue: [[0.3, 0.9], [0.55, 0.5], [0.72, 0.9], [0.9, 0]], jaw: [[0.25, 0.28], [0.8, 0.2]], head: [[0.3, -2], [0.7, 1]] },
  lickNose: { ms: 620, tongue: [[0.35, 1.3], [0.65, 1.2]], jaw: [[0.3, 0.2], [0.7, 0.2]], head: [[0.4, -4]] },
  twitch: { ms: 420, ears: [[0.2, [15, 0]], [0.42, [-4, 0]], [0.62, [9, 0]]] },
  tilt: { ms: 1900, head: [[0.14, -13], [0.74, -14], [0.92, 1]], ears: [[0.12, [-9, -9]], [0.74, [-7, -7]], [0.88, [4, 4]]], neck: [[0.16, [4, 0.5]], [0.74, [4, 0.5]]] },
  // --- looking
  /** Is that …? One side, then the other. */
  doubt: { ms: 1250, head: [[0.16, -15], [0.42, -15], [0.6, 12], [0.84, 11]], ears: [[0.14, [-6, -6]], [0.44, [-6, -6]], [0.58, [3, 3]], [0.84, [-4, -4]]], neck: [[0.18, [4, 0.8]], [0.84, [3, 0.8]]] },
  look: { ms: 2600, yaw: [[0.05, 0.42, -1, 0.1], [0.46, 0.86, 1, 0.3]], eyes: [[0.04, [-1.6, 0]], [0.42, [-1.6, 0]], [0.5, [1.4, -0.6]], [0.84, [1.4, -0.6]]] },
  /** Its head against you, one side and the other. */
  nuzzle: { ms: 2100, happy: [0.1, 0.94], lids: [[0.12, 1], [0.9, 1]], head: [[0.2, 15], [0.42, -13], [0.64, 14], [0.86, -6]], neck: [[0.2, [-9, 3.4]], [0.42, [3, 2.6]], [0.64, [-8, 3.4]], [0.88, [0, 1]]], hip: [[0.2, [3.4, 0]], [0.42, [1, 0.6]], [0.64, [3.4, 0]]], ears: [[0.2, [13, 13]], [0.42, [6, 6]], [0.64, [13, 13]]] },
  /** Over its shoulder, a long look, then at you. */
  lookBack: { ms: 1600, yaw: [[0.08, 0.94, -1, 0.1], [0.52, 0.94, -0.95, 0.1], [0.72, 0.8, 0, -0.3]], eyes: [[0.08, [-1.4, 0.2]], [0.52, [-1.4, 0.2]], [0.66, [0, -0.5]], [0.88, [0, -0.5]]], ears: [[0.2, [8, 8]], [0.6, [11, 11]], [0.9, [6, 6]]] },
  atYou: { ms: 3000, yaw: [[0.04, 0.9, 0, -0.35]], eyes: [[0.05, [0, -0.7]], [0.88, [0, -0.7]]] },
  stare: { ms: 4200, yaw: [[0.02, 0.96, 0.7, -0.9]], eyes: [[0.05, [0.9, -1.2]], [0.94, [0.9, -1.2]]], ears: [[0.05, [-6, -6]], [0.94, [-6, -6]]] },
  sniff: { ms: 1500, pose: "sniff", back2: null, snout: beat(6, 0.16, 0.86, 1, 0.1), head: beat(3, 0.2, 0.8, 2.4, -1.4) },
  // --- the whole body
  shake: {
    ms: 900,
    head: zig(8, 0.12, 0.88, (s) => s * 13),
    back: zig(8, 0.16, 0.92, (s) => [s * 2.4, s * 3]),
    ears: zig(9, 0.1, 0.94, (s) => [s * 30, s * -30]),
    tail: zig(9, 0.2, 0.96, (s) => [s * 6, s * 13, s * 15, s * 15]),
    lids: [[0.1, 1], [0.86, 1]],
  },
  wiggle: {
    ms: 780,
    hip: zig(6, 0.05, 0.92, (s) => [s * 1.7, 0]),
    back: zig(6, 0.05, 0.92, (s) => [s * 1.3, 0]),
    tail: zig(6, 0.08, 0.95, (s) => [s * 4, s * 11, s * 15, s * 12]),
  },
  bounce: { ms: 520, hip: [[0.25, [0, 2.4]], [0.6, [0, -2]]], back: [[0.25, [-2, -2]], [0.6, [3, 5]]], head: [[0.3, 4], [0.65, -5]] },
  // --- sitting
  scratch: {
    ms: 2100,
    pose: "scratch",
    bn: beat(8, 0.1, 0.86, [0, -1.4, -6], [-1.4, 3.6, 12]),
    head: beat(8, 0.11, 0.87, 2.6, -2),
    lids: [[0.08, 0.9], [0.8, 1], [0.94, 0]],
    ears: beat(8, 0.1, 0.88, [-10, 0], [12, 0]),
    jaw: [[0.2, 0.25], [0.8, 0.25]],
  },
  wash: {
    ms: 3400,
    pose: "wash",
    fn: [...beat(3, 0.05, 0.4, [0, 1.6, 4], [0.6, -2.4, -6]), [0.52, [-2.6, -18, -30]], [0.6, [2, -4, -4]], [0.68, [-2.6, -19, -30]], [0.76, [2, -4, -4]], [0.88, [0, 0, 0]]],
    head: [...beat(3, 0.05, 0.4, 3, -4), [0.52, 17], [0.6, 6], [0.68, 17], [0.76, 6], [0.88, 0]],
    tongue: [...beat(3, 0.05, 0.4, 0.9, 0.1), [0.46, 0]],
    jaw: [...beat(3, 0.05, 0.4, 0.3, 0.1), [0.46, 0]],
    lids: [[0.06, 0.95], [0.86, 1], [0.95, 0]],
    ears: [[0.45, [0, 0]], [0.53, [26, 0]], [0.61, [2, 0]], [0.69, [27, 0]], [0.78, [2, 0]]],
  },
  flank: {
    ms: 3000,
    pose: "flank",
    neck: beat(5, 0.1, 0.88, [-9, 1.6], [5, -0.6]),
    head: beat(5, 0.1, 0.88, 5, -7),
    tongue: beat(5, 0.1, 0.88, 1, 0.1),
    jaw: beat(5, 0.1, 0.88, 0.34, 0.1),
    lids: [[0.08, 0.95], [0.9, 1]],
  },
  /** It asks: one paw, twice. */
  beg: { ms: 1300, pose: "paw", fn: beat(2, 0.1, 0.8, [2.4, -3.4, -10], [0, 1.6, 6]), head: [[0.2, -5], [0.8, -4]], eyes: [[0.1, [0.4, -1]], [0.9, [0.4, -1]]] },
  bat: { ms: 640, pose: "paw", fn: [[0.2, [-3, -4, -16]], [0.45, [10, 7, 12]], [0.72, [-1, -1, -4]]], head: [[0.42, 6]], eyes: [[0.1, [1.2, 1]], [0.9, [1.2, 1]]], ears: [[0.2, [-7, -7]], [0.8, [-5, -5]]] },
  // --- lying
  knead: {
    ms: 3200,
    fn: beat(6, 0.04, 0.96, [0, -3.2, 14], [0, 0, 0]),
    ff: beat(6, 0.04, 0.96, [0, 0, 0], [0, -3.2, 14]),
    back: beat(6, 0.05, 0.97, [0, 1.6], [0, -0.6]),
    lids: [[0.1, 0.9], [0.9, 0.95]],
    head: [[0.1, 4], [0.9, 4]],
  },
  wagLying: { ms: 1500, head: [[0.2, -4], [0.8, -3]], ears: [[0.2, [-5, -5]], [0.8, [-4, -4]]] },
  dream: { ms: 1300, awake: false, fn: beat(4, 0.08, 0.9, [2.4, -1.6, -14], [-1, 0.6, 5]), bn: beat(4, 0.14, 0.96, [-2.4, -1.4, 12], [1, 0.6, -5]), ears: beat(2, 0.2, 0.8, [8, 0], [-3, 0]), snout: beat(4, 0.1, 0.9, 0.7, 0) },
  wriggle: {
    ms: 1900,
    pose: "back",
    hip: zig(8, 0.08, 0.92, (s) => [s * 2, 0]),
    back: zig(8, 0.1, 0.94, (s) => [s * -7, s * 8]),
    fn: zig(7, 0.1, 0.92, (s) => [s * 4, s * 3, s * 22]),
    ff: zig(7, 0.14, 0.94, (s) => [s * -3, s * 3, s * -20]),
    bn: zig(7, 0.1, 0.92, (s) => [s * -5, s * 3, s * 20]),
    bf: zig(7, 0.15, 0.95, (s) => [s * 4, s * 3, s * -18]),
    head: zig(6, 0.12, 0.9, (s) => s * 10),
    tail: zig(9, 0.08, 0.95, (s) => [s * 10, s * 12, s * 8, 0]),
    jaw: [[0.12, 0.8], [0.88, 0.7]],
    happy: [0.06, 0.94],
  },
  /** One eye, for you. */
  peek: { ms: 2600, awake: true, lids: [[0.24, -1], [0.7, -1]], wink: [[0.24, 1], [0.7, 1]], ears: [[0.2, [-7, 0]], [0.7, [-5, 0]]] },
  liftHead: { ms: 2400, awake: true, neck: [[0.22, [34, 1]], [0.66, [32, 1]]], head: [[0.2, -8], [0.66, -5]], ears: [[0.2, [-6, -6]], [0.7, [2, 2]]] },
  chew: { ms: 2600, jaw: beat(9, 0.04, 0.96, 0.5, 0.08), head: beat(5, 0.06, 0.95, 3, -2), snout: beat(9, 0.04, 0.96, 0.5, 0) },
  // --- standing
  dig: {
    ms: 1500,
    pose: "bow",
    fn: beat(5, 0.12, 0.88, [4, -5, -22], [-7, 0, 22]),
    ff: beat(5, 0.12, 0.88, [-9, 0, 22], [3, -5, -22]),
    back: beat(5, 0.12, 0.9, [1, 3], [-1, -2]),
    head: beat(5, 0.12, 0.9, 12, 7),
    eyes: [[0.1, [0.8, 1.4]], [0.9, [0.8, 1.4]]],
  },
  eat: { ms: 620, head: [[0.3, 4.6], [0.7, -2]], neck: [[0.3, [-2, 0.8]], [0.7, [1.5, -0.4]]], jaw: [[0.25, 0.55], [0.55, 0.1], [0.8, 0.4]], ears: [[0.3, [4, 4]], [0.7, [-2, -2]]] },
  drink: { ms: 420, tongue: [[0.35, 1.2], [0.75, 0.2]], jaw: [[0.3, 0.3], [0.8, 0.15]], head: [[0.35, 1.6], [0.8, -0.6]] },
  /** Where is it? Under this paw? */
  peekPaw: { ms: 1500, fn: [[0.34, [1, -7, -20]], [0.66, [0, -7.5, -24]], [0.9, [0, 0, 0]]], head: [[0.3, 9], [0.64, 12], [0.86, -6]], eyes: [[0.2, [0.6, 1.5]], [0.7, [0.6, 1.5]]], ears: [[0.3, [-6, -6]], [0.7, [-9, -9]]] },
};
// (`back` is the spine in a move and the pose after it in poses: here the pose after has its own name.)
for (const one of Object.values(MOVES)) if ("back2" in one) (one.then = one.back2 ?? undefined), delete one.back2;
