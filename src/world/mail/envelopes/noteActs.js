// How the note envelopes open.
// Second 0 is the tap. paper: when the note sets out; out: when it's clear of the envelope; way: up (it rises out of the pocket) or front (the envelope opens towards you and the note lies in it). parts: back, lining, pocket, flap, closer and an envelope's own; tracks: x, y, rotate, scale, scaleX, scaleY, opacity, z; pivot: where a part turns, unless the envelope says so. Units of the 200 x 150 box. Everything over by 1.0.
// Each act: a small breath in, the one thing this envelope does, the opening, one small settle.

const n = (at) => Math.round(at * 1000) / 1000;
/** Edge-on a part is a thin line: it isn't there from `at` on, or only then. */
const until = (at) => ({ opacity: [[0, 1], [n(at), 0]] });
const from = (at) => ({ opacity: [[0, 0], [n(at), 1]] });
/** The flap gives a hair, turns over on its hinge from `at` on, and stands up with its lining towards you. */
const over = (at, up = 1) => ({
  flap: { scaleY: [[n(at - 0.1), 1], [n(at - 0.02), 1.03, "out"], [n(at + 0.13), 0, "in"]], ...until(at + 0.13) },
  lining: { scaleY: [[n(at + 0.13), 0], [n(at + 0.33), up, "pop"]], ...from(at + 0.13) },
});

/** The ghost on its way: up, and out of sight. */
const UP = [[0.12, 0], [0.46, -38, "soft"]], GONE = [[0.24, 1], [0.44, 0, "line"]];
/** One of the bubble's dots hops at `at`, then it's gone. */
const hop = (at) => ({ y: [[n(at), 0], [n(at + 0.07), -9, "out"], [n(at + 0.14), 0, "in"]], scaleY: [[n(at + 0.12), 1], [n(at + 0.15), 0.86, "line"], [n(at + 0.2), 1, "out"]], scale: [[n(at + 0.14), 1], [n(at + 0.24), 1.5, "out"]], opacity: [[n(at + 0.15), 1], [n(at + 0.24), 0, "line"]] });
/** A strip of tape comes off from its foot: the strip gets shorter, its rolled end goes up with it. `turn` its lean, `long` its length. */
const off = (at, turn, long) => {
  const a = (turn * Math.PI) / 180, to = n(at + 0.2), x = n(Math.sin(a) * long), y = n(-Math.cos(a) * long);
  return [
    { rotate: [[0, turn]], scaleY: [[at, 1], [to, 0, "even"]], ...until(to) },
    { rotate: [[0, turn], [to, turn], [n(to + 0.12), turn - 30, "out"]], x: [[at, 0], [to, x, "even"], [n(to + 0.12), x * 1.3, "out"]], y: [[at, 0], [to, y, "even"], [n(to + 0.12), y - 16, "out"]], scaleY: [[at, 0.2], [n(at + 0.05), 0.7, "out"], [to, 1.3, "line"]], opacity: [[0, 0], [at, 1], [to, 1], [n(to + 0.12), 0, "line"]] },
  ];
};
const [mint, mintRoll] = off(0.02, 9, 50), [honey, honeyRoll] = off(0.09, -8, 42);
const [strip, stripRoll] = off(0.03, 0, 46);

export default {
  flap: {
    way: "up", paper: 0.32, out: 0.82,
    parts: {
      closer: { scale: [[0, 1], [0.08, 0.88, "out"], [0.18, 1.16, "out"], [0.29, 0.8, "in"]], y: [[0.08, 0], [0.29, -30, "out"]], rotate: [[0.08, 0], [0.29, -24, "out"]], opacity: [[0.17, 1], [0.27, 0, "line"]] },
      ...over(0.18),
    },
  },
  wake: {
    way: "up", paper: 0.36, out: 0.86,
    parts: {
      "ear-r": { rotate: [[0, 0], [0.07, 7, "out"], [0.15, -3, "even"], [0.24, 0, "out"], [0.52, 0], [0.62, 3.5, "out"], [0.78, 0, "even"]] },
      "ear-l": { rotate: [[0.08, 0], [0.15, -6, "out"], [0.23, 2.5, "even"], [0.32, 0, "out"], [0.52, 0], [0.64, -3.5, "out"], [0.8, 0, "even"]] },
      asleep: { opacity: [[0, 1], [0.13, 1], [0.14, 0]], y: [[0, 0], [0.1, 1.2, "out"]] },
      awake: { opacity: [[0, 0], [0.13, 0], [0.14, 1]], scaleY: [[0.13, 0.12], [0.26, 1.12, "out"], [0.36, 1, "even"], [0.86, 1], [0.91, 0.1, "in"], [0.98, 1, "out"]], y: [[0.36, 0], [0.6, -1.8, "soft"]] },
      ...over(0.24),
    },
  },
  tear: {
    way: "up", paper: 0.36, out: 0.84,
    parts: {
      flap: {
        rotate: [[0, 0], [0.07, 1.1, "out"], [0.11, 1.1], [0.17, 2.6, "out"], [0.2, 2.6], [0.3, 7, "in"], [0.52, 26, "out"]],
        x: [[0.26, 0], [0.52, 9, "out"]], y: [[0.26, 0], [0.52, -20, "out"]], opacity: [[0.36, 1], [0.52, 0, "line"]],
      },
      lining: { y: [[0.1, 2], [0.24, 0, "out"]] },
    },
  },
  locket: {
    way: "front", paper: 0.42, out: 0.9,
    parts: {
      closer: { scale: [[0, 1], [0.08, 0.78, "out"], [0.16, 1.1, "out"], [0.24, 1, "out"]], opacity: [[0.16, 1], [0.26, 0, "line"]] },
      flap: { scaleX: [[0.08, 1], [0.13, 0.97, "out"], [0.32, 0, "in"]], scaleY: [[0.1, 1], [0.32, 1.07, "in"]], ...until(0.32) },
      lining: { scaleX: [[0.32, 0], [0.56, 0.28, "pop"]], scaleY: [[0.32, 1.07], [0.56, 1.02, "out"]], ...from(0.32) },
    },
  },
  // a frog: it swallows its tongue, then the mouth opens and the eyes ride up on it
  gulp: {
    way: "up", paper: 0.36, out: 0.86,
    parts: {
      closer: { scaleY: [[0, 1], [0.07, 1.22, "out"], [0.17, 0, "in"]], ...until(0.17) },
      eyes: { scaleY: [[0.06, 1], [0.16, 0.84, "out"], [0.3, 1.05, "out"], [0.44, 1, "even"], [0.84, 1], [0.89, 0.8, "in"], [0.96, 1, "out"]], y: [[0.2, 0], [0.33, -10, "in"], [0.5, -27, "pop"]], z: [[0, 6.2], [0.33, 1.5]] },
      ...over(0.2, 0.62),
    },
  },
  // a ghost: a squeeze of the heart, arms up, and it floats away; what's left is the note
  boo: {
    way: "front", paper: 0.38, out: 0.9,
    parts: {
      closer: { scale: [[0, 1], [0.08, 0.84, "out"], [0.18, 1.2, "out"], [0.3, 0.6, "in"]], y: [[0.1, 0], [0.3, -14, "out"]], opacity: [[0.18, 1], [0.3, 0, "line"]] },
      flap: { scaleY: [[0, 1], [0.1, 0.97, "out"], [0.24, 1.05, "out"], [0.44, 1.02, "even"]], y: UP, opacity: GONE },
      "arm-l": { rotate: [[0.06, 0], [0.24, -58, "pop"]], y: UP, opacity: GONE },
      "arm-r": { rotate: [[0.06, 0], [0.24, 58, "pop"]], y: UP, opacity: GONE },
      lining: { scale: [[0.36, 0.5], [0.6, 1, "pop"]], opacity: [[0.36, 0], [0.5, 1, "line"]] },
    },
  },
  clip: {
    way: "up", paper: 0.34, out: 0.84,
    parts: {
      closer: { y: [[0, 0], [0.08, 2.4, "out"], [0.28, -36, "in"]], rotate: [[0.1, 0], [0.28, 7, "in"]], opacity: [[0.2, 1], [0.28, 0, "line"]] },
      ...over(0.2),
    },
  },
  peel: {
    way: "up", paper: 0.4, out: 0.88,
    parts: {
      closer: strip, curl: stripRoll,
      ...over(0.27),
    },
  },
  unwind: {
    way: "up", paper: 0.38, out: 0.87,
    parts: {
      closer: { rotate: [[0, 0], [0.07, -5, "out"], [0.19, 24, "even"], [0.33, 62, "in"]], scaleY: [[0.07, 1], [0.19, 0.74, "even"], [0.33, 0.5, "in"]], y: [[0.16, 0], [0.33, 22, "in"]], opacity: [[0.21, 1], [0.33, 0, "line"]] },
      ...over(0.25),
    },
  },
  // tape in two places: one strip after the other rolls off
  unstick: { way: "up", paper: 0.42, out: 0.9, parts: { closer: mint, curl: mintRoll, "tape-b": honey, "curl-b": honeyRoll, ...over(0.3) } },
  talk: { way: "up", paper: 0.42, out: 0.9, parts: { "dot-a": hop(0), closer: hop(0.05), "dot-c": hop(0.1), ...over(0.29) } },
  // a cloud: first a breath in, then its two banks give way to the sides and the sun is up
  drift: {
    way: "front", paper: 0.38, out: 0.9,
    parts: {
      flap: { scaleX: [[0, 1], [0.1, 1.02, "out"], [0.5, 0.46, "soft"], [0.7, 0.5, "even"]], y: [[0.1, 0], [0.5, 3, "soft"]] },
      right: { scaleX: [[0.03, 1], [0.13, 1.02, "out"], [0.54, 0.42, "soft"], [0.74, 0.46, "even"]], y: [[0.13, 0], [0.54, 2, "soft"]] },
      sun: { y: [[0.1, 0], [0.62, -15, "pop"]], x: [[0.1, 0], [0.62, -8, "out"]], rotate: [[0, 0], [0.9, 48, "glide"]] },
      lining: { opacity: [[0.12, 0], [0.5, 1, "line"]] },
    },
  },
  leaf: {
    way: "front", paper: 0.44, out: 0.92,
    parts: {
      closer: { x: [[0, 0], [0.07, -2, "out"], [0.26, 30, "in"]], rotate: [[0.07, 0], [0.26, 7, "in"]], opacity: [[0.18, 1], [0.26, 0, "line"]] },
      flap: { scaleY: [[0.14, 1], [0.36, 0, "in"]], ...until(0.36) },
      lining: { scaleY: [[0.36, 0], [0.58, 0.54, "pop"]], ...from(0.36) },
      rings: { scaleY: [[0.3, 1], [0.38, 0.94, "out"], [0.5, 1, "pop"]] },
    },
  },
  melt: {
    way: "up", paper: 0.42, out: 0.9,
    parts: {
      closer: { scaleX: [[0, 1], [0.1, 1.08, "out"], [0.3, 1.5, "in"]], scaleY: [[0, 1], [0.1, 0.86, "out"], [0.3, 0.12, "in"]], y: [[0.08, 0], [0.3, 7, "in"]], opacity: [[0.22, 1], [0.31, 0, "line"]] },
      ...over(0.27, 0.86),
    },
  },
  // a bow: one pull and its loops slip through the knot, the ribbon drops
  bow: {
    way: "up", paper: 0.42, out: 0.9,
    parts: {
      closer: { scaleX: [[0, 1], [0.08, 1.05, "out"], [0.22, 0.16, "in"]], scaleY: [[0, 1], [0.08, 0.95, "out"], [0.22, 0.6, "in"]], opacity: [[0.17, 1], [0.24, 0, "line"]] },
      tails: { scaleY: [[0.05, 1], [0.22, 1.24, "in"], [0.34, 1.1, "out"]], y: [[0.18, 0], [0.38, 26, "in"]], opacity: [[0.24, 1], [0.36, 0, "line"]] },
      band: { y: [[0.18, 0], [0.38, 30, "in"]], rotate: [[0.18, 0], [0.38, 2.4, "in"]], opacity: [[0.26, 1], [0.38, 0, "line"]] },
      ...over(0.29),
    },
  },
  // a knot in cloth: the two ends let go and fall to the sides
  untie: {
    way: "up", paper: 0.42, out: 0.9,
    parts: {
      closer: { scale: [[0, 1], [0.08, 0.9, "out"], [0.17, 1.08, "out"], [0.28, 0.4, "in"]], opacity: [[0.2, 1], [0.28, 0, "line"]] },
      "ear-l": { rotate: [[0, 0], [0.08, 6, "out"], [0.3, -58, "in"]], scale: [[0.08, 1], [0.3, 0.72, "in"]], y: [[0.12, 0], [0.3, 8, "in"]], opacity: [[0.22, 1], [0.31, 0, "line"]] },
      "ear-r": { rotate: [[0.02, 0], [0.1, -6, "out"], [0.32, 58, "in"]], scale: [[0.1, 1], [0.32, 0.72, "in"]], y: [[0.14, 0], [0.32, 8, "in"]], opacity: [[0.24, 1], [0.33, 0, "line"]] },
      ants: { x: [[0, 0], [0.95, 13, "even"]] },
      ...over(0.29),
    },
  },
  // a paper band slides down and off
  band: {
    way: "up", paper: 0.38, out: 0.87,
    parts: {
      closer: { y: [[0, 0], [0.08, -3, "out"], [0.3, 46, "in"]], rotate: [[0.08, 0], [0.3, -2.4, "in"]], opacity: [[0.2, 1], [0.3, 0, "line"]] },
      ...over(0.25),
    },
  },
  // till paper rolls itself up, and the roll drops behind
  roll: {
    way: "up", paper: 0.4, out: 0.88,
    parts: {
      closer: { y: [[0, 0], [0.07, 2, "out"], [0.27, -44, "even"], [0.36, -52, "out"], [0.46, -30, "in"]], scaleY: [[0.07, 1], [0.27, 1.22, "line"]], z: [[0, 6], [0.36, 1.5]], opacity: [[0.44, 1], [0.46, 0, "line"]] },
      flap: { scaleY: [[0, 1], [0.07, 1.03, "out"], [0.27, 0, "even"]], ...until(0.27) },
      lining: { scaleY: [[0.36, 0], [0.56, 1, "pop"]], ...from(0.36) },
    },
  },
  // the pocket game: press the key, a heart fills, the letter on the glass opens, and out comes the cartridge (in jumps, as such games do)
  play: {
    way: "up", paper: 0.38, out: 0.84,
    parts: {
      key: { y: [[0, 0], [0.06, 1.8, "out"], [0.12, 1.8], [0.2, 0, "pop"]], scale: [[0, 1], [0.06, 0.9, "out"], [0.12, 0.9], [0.2, 1, "pop"]] },
      life: { opacity: [[0, 0], [0.08, 1]], scale: [[0, 1], [0.08, 1.5], [0.14, 1.25], [0.2, 1]] },
      closer: { opacity: [[0, 1], [0.2, 0]], y: [[0, 0], [0.12, 2], [0.16, 0]] },
      opened: { opacity: [[0, 0], [0.2, 1]], y: [[0, 0], [0.2, -4], [0.26, -2], [0.32, 0]] },
      ...over(0.22),
    },
  },
  // the slate: the duster wipes the chalk heart away, then the slate opens
  wipe: {
    way: "up", paper: 0.44, out: 0.92,
    parts: {
      duster: { x: [[0, 0], [0.1, -36, "out"], [0.18, -68, "even"], [0.26, -34, "even"], [0.42, 0, "soft"]], y: [[0, 0], [0.1, -40, "out"], [0.18, -30, "even"], [0.26, -34, "even"], [0.42, 0, "soft"]], rotate: [[0, 0], [0.1, -16, "out"], [0.18, -6, "even"], [0.26, -14, "even"], [0.42, 0, "soft"]] },
      closer: { opacity: [[0.09, 1], [0.18, 0.4, "line"], [0.26, 0, "line"]], scaleX: [[0.1, 1], [0.26, 1.12, "line"]] },
      ...over(0.31),
    },
  },
};
