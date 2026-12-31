// How the letter envelopes open.
// As noteActs.js; the seal is the writer's own wax and breaks in two (half-a, half-b), the same for all. Everything over by 1.3.

/** The wax: pressed, cracked, and both halves fall. */
const wax = {
  "half-a": { scale: [[0, 1], [0.1, 0.93, "out"], [0.18, 1.04, "out"], [0.3, 1, "out"]], x: [[0.12, 0], [0.24, -4, "out"], [0.62, -22, "line"]], y: [[0.24, 0], [0.62, 39, "in"]], rotate: [[0.12, 0], [0.24, -9, "out"], [0.62, -52, "line"]], opacity: [[0.44, 1], [0.62, 0, "line"]] },
  "half-b": { scale: [[0, 1], [0.1, 0.93, "out"], [0.18, 1.04, "out"], [0.3, 1, "out"]], x: [[0.12, 0], [0.24, 4, "out"], [0.62, 24, "line"]], y: [[0.26, 0], [0.64, 39, "in"]], rotate: [[0.12, 0], [0.24, 8, "out"], [0.64, 46, "line"]], opacity: [[0.46, 1], [0.64, 0, "line"]] },
};
/** The flap turns over from `from` on, and its lining comes up behind it. */
const turn = (from = 0.32) => ({
  flap: { scaleY: [[from, 1], [from + 0.16, 0, "in"]] },
  lining: { scaleY: [[from + 0.16, 0], [from + 0.36, 1, "pop"]] },
});

export default {
  flap: { way: "up", paper: 0.48, out: 1.04, parts: { ...wax, ...turn() } },
  // the cord slips away round both sides
  cord: {
    way: "up", paper: 0.52, out: 1.08,
    parts: {
      ...wax, ...turn(0.38),
      "cord-a": { scaleX: [[0.2, 1], [0.28, 0.96, "out"], [0.54, 0, "in"]], rotate: [[0.2, 0], [0.28, 2, "out"], [0.54, 9, "in"]], opacity: [[0.48, 1], [0.55, 0, "line"]] },
      "cord-b": { scaleX: [[0.22, 1], [0.3, 0.96, "out"], [0.56, 0, "in"]], rotate: [[0.22, 0], [0.3, -2, "out"], [0.56, -9, "in"]], opacity: [[0.5, 1], [0.57, 0, "line"]] },
    },
  },
  // the stars come out one after the other
  stars: {
    way: "up", paper: 0.58, out: 1.14,
    parts: {
      ...wax, ...turn(),
      "stars-a": { scale: [[0.56, 0], [0.74, 1, "pop"]], rotate: [[0.56, -30], [0.8, 0, "out"]], opacity: [[0.55, 0], [0.6, 1, "line"]] },
      "stars-b": { scale: [[0.66, 0], [0.84, 1, "pop"]], rotate: [[0.66, 24], [0.9, 0, "out"]], opacity: [[0.65, 0], [0.7, 1, "line"]] },
    },
  },
  // the thread lets go of the upper button, one winding after the other, and falls to either side
  thread: {
    way: "up", paper: 0.6, out: 1.16,
    parts: {
      ...wax, ...turn(0.44),
      "wind-b": { scaleY: [[0.16, 1], [0.26, 1.03, "out"], [0.52, 0.34, "in"]], scaleX: [[0.22, 1], [0.52, 1.7, "in"]], rotate: [[0.2, 0], [0.52, 24, "in"]], opacity: [[0.42, 1], [0.56, 0, "line"]] },
      "wind-a": { scaleY: [[0.26, 1], [0.34, 1.03, "out"], [0.62, 0.32, "in"]], scaleX: [[0.32, 1], [0.62, 1.8, "in"]], rotate: [[0.3, 0], [0.62, -30, "in"]], opacity: [[0.52, 1], [0.66, 0, "line"]] },
    },
  },
  // cloth: it swings over softly and sways a little
  cloth: {
    way: "up", paper: 0.5, out: 1.06,
    parts: {
      ...wax,
      flap: { scaleY: [[0.32, 1], [0.49, 0, "in"]], rotate: [[0.3, 0], [0.49, -1.6, "in"]] },
      lining: { scaleY: [[0.49, 0], [0.66, 1.05, "out"], [0.82, 0.97, "even"], [0.98, 1, "even"]], rotate: [[0.49, -1.6], [0.7, 1.4, "out"], [0.86, -0.6, "even"], [1.02, 0, "even"]] },
    },
  },
  // two petals come loose from under the flap and drift down
  petals: {
    way: "up", paper: 0.5, out: 1.06,
    parts: {
      ...wax, ...turn(0.34),
      "petal-a": { y: [[0.36, 0], [0.6, -15, "out"], [1.22, 34, "even"]], x: [[0.36, 0], [0.8, -13, "soft"], [1.22, -4, "even"]], rotate: [[0.36, 0], [0.76, -58, "soft"], [1.22, 12, "even"]], opacity: [[1, 1], [1.22, 0, "line"]] },
      "petal-b": { y: [[0.42, 0], [0.68, -19, "out"], [1.28, 30, "even"]], x: [[0.42, 0], [0.86, 14, "soft"], [1.28, 5, "even"]], rotate: [[0.42, 0], [0.82, 64, "soft"], [1.28, -8, "even"]], opacity: [[1.06, 1], [1.28, 0, "line"]] },
    },
  },
  // the sprig the wax held slips down and stays lying at the pocket's foot
  sprig: {
    way: "up", paper: 0.52, out: 1.08,
    parts: {
      ...wax, ...turn(0.36),
      closer: { y: [[0.16, 0], [0.26, -3, "out"], [0.62, 31, "in"], [0.74, 29, "out"]], x: [[0.16, 0], [0.62, -4, "in"]], rotate: [[0.16, 0], [0.26, -4, "out"], [0.62, 38, "in"], [0.78, 35, "out"]] },
    },
  },
  // the butterfly on the flap flies up
  butterfly: {
    way: "up", paper: 0.5, out: 1.06,
    parts: {
      ...wax, ...turn(0.36),
      closer: {
        scaleX: [[0.08, 1], [0.17, 0.4, "even"], [0.27, 1, "even"], [0.36, 0.34, "even"], [0.46, 1, "even"], [0.55, 0.34, "even"], [0.65, 1, "even"], [0.75, 0.36, "even"], [0.86, 1, "even"], [0.97, 0.4, "even"], [1.1, 0.9, "even"], [1.24, 0.5, "even"]],
        x: [[0.2, 0], [0.6, 17, "even"], [1.24, 30, "even"]], y: [[0.2, 0], [0.56, -34, "rise"], [1.24, -98, "even"]], rotate: [[0.2, 0], [0.6, 16, "even"], [0.95, -8, "even"], [1.24, 10, "even"]], opacity: [[1.02, 1], [1.24, 0, "line"]],
      },
    },
  },
  // the library's card looks out first
  card: {
    way: "up", paper: 0.6, out: 1.16,
    parts: { ...wax, ...turn(), card: { y: [[0.5, 0], [0.8, -47, "pop"]], rotate: [[0.5, 0], [0.8, -4, "out"]] } },
  },
  // two boats, one after the other, over the wave the flap makes
  boats: {
    way: "up", paper: 0.5, out: 1.06,
    parts: {
      ...wax, ...turn(0.34),
      "boat-a": { rotate: [[0.14, 0], [0.32, -9, "even"], [0.56, 8, "even"], [0.8, -5, "even"], [1.02, 2, "even"], [1.24, 0, "even"]], y: [[0.14, 0], [0.34, -4, "even"], [0.58, 1.5, "even"], [0.82, -2, "even"], [1.1, 0, "even"]] },
      "boat-b": { rotate: [[0.24, 0], [0.42, -8, "even"], [0.66, 9, "even"], [0.9, -5, "even"], [1.1, 2, "even"], [1.28, 0, "even"]], y: [[0.24, 0], [0.44, -4.5, "even"], [0.68, 1.5, "even"], [0.92, -2, "even"], [1.2, 0, "even"]] },
    },
  },
  // the snow on the envelope's edge lets go as the flap moves
  snow: {
    way: "up", paper: 0.54, out: 1.1,
    parts: {
      ...wax, ...turn(0.38),
      "snow-a": { y: [[0.22, 0], [0.32, 2.5, "in"], [0.72, 92, "in"]], x: [[0.22, 0], [0.72, -9, "line"]], rotate: [[0.24, 0], [0.72, -13, "in"]], scaleY: [[0.32, 1], [0.72, 0.8, "line"]], opacity: [[0.48, 1], [0.66, 0, "line"]] },
      "snow-b": { y: [[0.28, 0], [0.38, 2.5, "in"], [0.8, 92, "in"]], x: [[0.28, 0], [0.8, 10, "line"]], rotate: [[0.3, 0], [0.8, 12, "in"]], scaleY: [[0.38, 1], [0.8, 0.8, "line"]], opacity: [[0.55, 1], [0.73, 0, "line"]] },
    },
  },
  // two doors
  doors: {
    way: "front", paper: 0.58, out: 1.14,
    parts: {
      ...wax,
      flap: { scaleX: [[0.28, 1], [0.36, 0.95, "in"], [0.74, 0.07, "soft"]] },
      door: { scaleX: [[0.28, 1], [0.36, 0.95, "in"], [0.74, 0.07, "soft"]] },
      lining: { scale: [[0.4, 0.86], [0.8, 1, "out"]] },
    },
  },
  // unfolded: the upper half back, the lower one down
  map: {
    way: "front", paper: 0.66, out: 1.2,
    parts: { ...wax, ...turn(0.3), pocket: { scaleY: [[0.44, 1], [0.8, 0.08, "soft"]] } },
  },
  // two notes hop off their lines
  notes: {
    way: "up", paper: 0.5, out: 1.06,
    parts: {
      ...wax, ...turn(0.34),
      "note-a": { y: [[0.2, 0], [0.28, 2, "out"], [0.62, -26, "out"], [1.12, -44, "line"]], x: [[0.28, 0], [0.7, 7, "even"], [1.12, 0, "even"]], rotate: [[0.28, 0], [0.62, 14, "out"], [1.12, -10, "even"]], opacity: [[0.8, 1], [1.12, 0, "line"]] },
      "note-b": { y: [[0.34, 0], [0.42, 2, "out"], [0.76, -30, "out"], [1.26, -50, "line"]], x: [[0.42, 0], [0.84, -6, "even"], [1.26, 3, "even"]], rotate: [[0.42, 0], [0.76, -12, "out"], [1.26, 12, "even"]], opacity: [[0.94, 1], [1.26, 0, "line"]] },
    },
  },
};
