// What goes on inside a thing. Each has one small story it tells now and then (`tell`), and its own answer to
// a tap (`reply`): the bunny's ear twitches, two mugs lean over and clink, the evening goes on in a photo.
// Between stories nothing moves at all: the ledge (Life, below) picks whose turn it is, one at a time, with
// long rests, and sometimes the one beside it looks over, or a breath of air goes along the whole shelf.
// Parts are found by their name (`x-…` in the drawings). Transform and opacity only.
import { performing } from "../taps/perform.js";
import { lookOver, play, still, turns } from "./motion.js";

const SOFT = "ease-in-out";
const OUT = "cubic-bezier(.22, 1, .36, 1)";

/** Moves every part called `name` in `root`. `wait` before the first, `apart` between them. */
function part(root, name, frames, duration, { wait = 0, apart = 0, easing = SOFT, ...more } = {}) {
  root.querySelectorAll(`.${name}`).forEach((node, i) => play(node, frames, { duration, easing, delay: wait + i * apart, ...more }));
}
/** Something that shows for a moment and floats off. */
const float = (root, name, { up = 16, side = 0, ms = 1500, wait = 0 } = {}) =>
  part(root, name, [{ opacity: 0, transform: "translateY(5%) scale(.4)" }, { opacity: 1, transform: `translate(${side * 0.3}%, ${-up * 0.3}%) scale(1.12)`, offset: 0.24 }, { opacity: 1, transform: `translate(${side * 0.6}%, ${-up * 0.66}%) scale(1)`, offset: 0.6 }, { opacity: 0, transform: `translate(${side}%, ${-up}%) scale(.86)` }], ms, { wait });
const spark = (root, name = "x-glint", wait = 0) => part(root, name, [{ opacity: 0, transform: "scale(.2) rotate(-20deg)" }, { opacity: 1, transform: "scale(1.1) rotate(10deg)", offset: 0.4 }, { opacity: 0, transform: "scale(.3) rotate(40deg)" }], 900, { wait });
const blink = (root, wait = 0) => part(root, "x-eyes", [{ transform: "none" }, { transform: "scaleY(.1)", offset: 0.4 }, { transform: "scaleY(.1)", offset: 0.55 }, { transform: "none" }], 240, { wait });
/** Steam: a curl goes up and thins out, and a new one is there. */
const steam = (root, ms = 3600) =>
  part(root, "x-steam", [{ opacity: 0.8, transform: "none" }, { opacity: 0, transform: "translateY(-8%) scale(1.2, 1.16)", offset: 0.42, easing: "linear" }, { opacity: 0, transform: "translateY(5%) scale(.7, .5)", offset: 0.5 }, { opacity: 0.8, transform: "none" }], ms, { apart: 520 });
/** For a moment another face: one part goes, the other comes, and back. */
const instead = (root, off, on, ms, wait = 0) => {
  const [a, b] = [[1, 0], [0, 1]].map(([rest, then]) => [{ opacity: rest }, { opacity: rest, offset: 0.02 }, { opacity: then, offset: 0.05 }, { opacity: then, offset: 0.95 }, { opacity: rest, offset: 0.98 }, { opacity: rest }]);
  if (off) part(root, off, a, ms, { wait, easing: "linear" });
  part(root, on, b, ms, { wait, easing: "linear" });
};
const heartbeat = (size) => [{ transform: "none" }, { transform: `scale(${size})`, offset: 0.14, easing: "ease-in" }, { transform: "scale(.985)", offset: 0.3 }, { transform: `scale(${1 + (size - 1) * 0.66})`, offset: 0.44, easing: "ease-in" }, { transform: "none", offset: 0.68 }, { transform: "none" }];
/** Two that hang side by side: one swings out, comes back, and knocks the other. */
const cradle = (root, far) => {
  const at = (list) => list.map(([deg, offset]) => ({ transform: `rotate(${deg}deg)`, offset, easing: SOFT }));
  part(root, "x-cherry-b", at([[0, 0], [-far, 0.18], [0, 0.32], [0, 0.6], [-far * 0.45, 0.72], [0, 0.84], [0, 1]]), 2300);
  part(root, "x-cherry-a", at([[0, 0], [0, 0.31], [far * 0.8, 0.46], [0, 0.6], [0, 0.84], [far * 0.2, 0.91], [0, 1]]), 2300);
  part(root, "x-leaf", turns([0, -5, 4, -2, 0]), 1700, { wait: 200 });
};
const snow = (root, ms, wait = 0) => {
  part(root, "x-snow-a", [{ transform: "translateY(0)" }, { transform: "translateY(50%)" }], ms, { easing: "cubic-bezier(.2, .5, .5, 1)", wait });
  part(root, "x-snow-b", [{ transform: "translateY(0)" }, { transform: "translateY(50%)" }], ms * 1.3, { easing: "cubic-bezier(.2, .5, .5, 1)", wait });
};
const flap = (root, times, ms) => {
  const beat = Array.from({ length: times * 2 + 1 }, (_, i) => (i % 2 ? 1 : 0));
  part(root, "x-wing-a", beat.map((on, i) => ({ transform: on ? "rotate(-8deg) scale(.96, .8)" : "none", offset: i / (beat.length - 1), easing: SOFT })), ms);
  part(root, "x-wing-b", beat.map((on, i) => ({ transform: on ? "rotate(9deg) scale(.96, .84)" : "none", offset: i / (beat.length - 1), easing: SOFT })), ms, { wait: 40 });
};
const tails = (root, by, ms) => {
  part(root, "x-tail-a", turns([0, by, -by * 0.6, by * 0.4, -by * 0.15, 0]), ms);
  part(root, "x-tail-b", turns([0, -by * 0.8, by * 0.7, -by * 0.35, by * 0.15, 0]), ms, { wait: 130 });
};
const leaves = (root, by, ms) => ["x-leaf-a", "x-leaf-c", "x-leaf-b"].forEach((name, i) => part(root, name, turns([0, by, -by * 0.7, by * 0.35, 0].map((d) => d * (i === 1 ? -0.7 : 1))), ms, { wait: i * 110 }));
const petal = (root) =>
  part(root, "x-petal", [{ opacity: 0, transform: "none" }, { opacity: 1, transform: "translate(2%, 1%) rotate(12deg)", offset: 0.08 }, { transform: "translate(12%, 16%) rotate(-30deg)", offset: 0.32 }, { transform: "translate(4%, 34%) rotate(28deg)", offset: 0.58 }, { opacity: 1, transform: "translate(15%, 60%) rotate(-24deg)", offset: 0.86 }, { opacity: 0, transform: "translate(15%, 61%) rotate(-24deg)" }], 3000);
const leap = (root, high) => part(root, "it-fire", [{ transform: "none" }, { transform: `scale(${1 + (high - 1) * 0.25}, ${high})`, offset: 0.24 }, { transform: "scale(.92, .88)", offset: 0.48 }, { transform: "scale(1.05, 1.1)", offset: 0.7 }, { transform: "none" }], 1000);

/** `story(root)` and `tap(root)` for each thing; `ms`: how long its story lasts. */
export const STORIES = {
  candle: { ms: 1800, story: (n) => part(n, "it-fire", [{ transform: "none" }, { transform: "rotate(9deg) scale(1, .92)", offset: 0.28 }, { transform: "rotate(-5deg) scale(1, 1.08)", offset: 0.56 }, { transform: "rotate(2deg)", offset: 0.8 }, { transform: "none" }], 1800), tap: (n) => leap(n, 1.46) },
  tea: {
    ms: 4200,
    story: (n) => (steam(n), part(n, "x-tag", turns([0, 9, -6, 3, 0]), 2200, { wait: 500 })),
    tap: (n) => (steam(n, 3000), float(n, "x-steamheart", { up: 18, ms: 2200, wait: 160 }), part(n, "x-tag", turns([0, -16, 12, -7, 3, 0]), 1700)),
  },
  mugs: {
    ms: 4200,
    story: (n) => {
      steam(n);
      part(n, "x-mug-a", [{ transform: "none" }, { transform: "rotate(-3deg)", offset: 0.3 }, { transform: "rotate(3.4deg)", offset: 0.5, easing: "ease-out" }, { transform: "rotate(-1.4deg)", offset: 0.68 }, { transform: "none" }], 1500, { wait: 700 });
      part(n, "x-mug-b", [{ transform: "none" }, { transform: "rotate(3deg)", offset: 0.3 }, { transform: "rotate(-3.4deg)", offset: 0.5, easing: "ease-out" }, { transform: "rotate(1.4deg)", offset: 0.68 }, { transform: "none" }], 1500, { wait: 700 });
    },
    tap: (n) => {
      part(n, "x-mug-a", [{ transform: "none" }, { transform: "rotate(-6deg)", offset: 0.26 }, { transform: "rotate(5deg)", offset: 0.44, easing: "ease-out" }, { transform: "rotate(-2deg)", offset: 0.66 }, { transform: "none" }], 1100);
      part(n, "x-mug-b", [{ transform: "none" }, { transform: "rotate(6deg)", offset: 0.26 }, { transform: "rotate(-5deg)", offset: 0.44, easing: "ease-out" }, { transform: "rotate(2deg)", offset: 0.66 }, { transform: "none" }], 1100);
      float(n, "x-heart", { up: 20, wait: 420 });
    },
  },
  ramen: {
    ms: 4200,
    story: (n) => (steam(n), part(n, "x-naruto", [{ transform: "none" }, { transform: "translateY(-1.6%) rotate(200deg)", offset: 0.6 }, { transform: "rotate(360deg)" }], 2600, { wait: 400 })),
    tap: (n) => (steam(n, 2800), part(n, "x-sticks", [{ transform: "none" }, { transform: "translateY(-7%) rotate(-5deg)", offset: 0.24 }, { transform: "translateY(0) rotate(0deg)", offset: 0.4 }, { transform: "translateY(-5%) rotate(-4deg)", offset: 0.56 }, { transform: "none", offset: 0.72 }, { transform: "none" }], 1000), part(n, "x-naruto", [{ transform: "none" }, { transform: "translateY(-3%)", offset: 0.5 }, { transform: "none" }], 420, { wait: 380 })),
  },
  cake: {
    ms: 1500,
    story: (n) => (part(n, "x-berry", turns([0, -5, 4, -2, 0]), 1300), spark(n, "x-glint", 260)),
    tap: (n) => (part(n, "x-berry", [{ transform: "none" }, { transform: "translateY(2%) scale(1.08, .9)", offset: 0.12 }, { transform: "translateY(-17%) rotate(-14deg)", offset: 0.4, easing: "ease-in" }, { transform: "translateY(0) scale(1.1, .88)", offset: 0.68 }, { transform: "none" }], 900), spark(n, "x-glint", 560)),
  },
  mochi: {
    ms: 1900,
    story: (n) => {
      blink(n);
      blink(n, 420);
      part(n, "x-mochi-c", [{ transform: "none" }, { transform: "translateY(1.6%) scale(1.03, .96)", offset: 0.5 }, { transform: "none" }], 1700, { wait: 200 });
      part(n, "x-mochi-a", [{ transform: "none" }, { transform: "scale(1.03, .955)", offset: 0.5 }, { transform: "none" }], 1700, { wait: 230 });
      part(n, "x-mochi-b", [{ transform: "none" }, { transform: "scale(1.03, .955)", offset: 0.5 }, { transform: "none" }], 1700, { wait: 260 });
    },
    tap: (n) => {
      part(n, "x-mochi-c", [{ transform: "none" }, { transform: "scale(1.1, .86)", offset: 0.16 }, { transform: "translateY(-15%) scale(.96, 1.05)", offset: 0.42, easing: "ease-in" }, { transform: "scale(1.1, .86)", offset: 0.66 }, { transform: "scale(.98, 1.03)", offset: 0.84 }, { transform: "none" }], 900);
      for (const [name, wait] of [["x-mochi-a", 570], ["x-mochi-b", 600]]) part(n, name, [{ transform: "none" }, { transform: "scale(1.09, .84)", offset: 0.25 }, { transform: "scale(.97, 1.05)", offset: 0.55 }, { transform: "none" }], 620, { wait });
    },
  },
  star: {
    ms: 1700,
    story: (n) => (part(n, "x-star", turns([0, -7, 4, -2, 0]), 1500), blink(n, 500), spark(n, "x-glint", 700)),
    tap: (n) => (part(n, "x-star", [{ transform: "none" }, { transform: "rotate(-16deg)", offset: 0.14 }, { transform: "rotate(372deg)", offset: 0.76 }, { transform: "rotate(360deg)" }], 900), spark(n, "x-glint", 640)),
  },
  heart: { ms: 1700, story: (n) => part(n, "x-beat", heartbeat(1.075), 1700), tap: (n) => (part(n, "x-beat", heartbeat(1.17), 1200), float(n, "x-heart", { up: 20, side: 6, wait: 180 })) },
  cherry: { ms: 2300, story: (n) => cradle(n, 6), tap: (n) => cradle(n, 13) },
  moon: {
    ms: 3000,
    story: (n) => (part(n, "x-moon", [{ transform: "none" }, { transform: "scale(1.012, .985)", offset: 0.5 }, { transform: "none" }], 2800), part(n, "x-bob", turns([0, 12, -9, 6, -3, 0]), 2800, { wait: 200 })),
    tap: (n) => (instead(n, "x-shut", "x-open", 1500, 120), part(n, "x-bob", turns([0, -26, 20, -13, 7, -3, 0]), 2200)),
  },
  shell: {
    ms: 2200,
    story: (n) => (part(n, "x-valve", [{ transform: "none" }, { transform: "scaleY(1.05)", offset: 0.4 }, { transform: "scaleY(1.05)", offset: 0.6 }, { transform: "none" }], 2200), part(n, "x-pearl", [{ transform: "none" }, { transform: "translateY(-2.4%)", offset: 0.4 }, { transform: "none" }], 1500, { wait: 260 }), spark(n, "x-glint", 620)),
    tap: (n) => (part(n, "x-valve", [{ transform: "none" }, { transform: "scaleY(.24)", offset: 0.24 }, { transform: "scaleY(.24)", offset: 0.42 }, { transform: "scaleY(1.07)", offset: 0.76 }, { transform: "none" }], 1300), part(n, "x-pearl", [{ transform: "none" }, { transform: "translateY(4%) scale(.7)", offset: 0.22 }, { transform: "translateY(4%) scale(.7)", offset: 0.46 }, { transform: "translateY(-5%) scale(1.08)", offset: 0.76 }, { transform: "none" }], 1300), spark(n, "x-glint", 900)),
  },
  key: {
    ms: 2000,
    story: (n) => (part(n, "x-key", turns([0, 8, 6, -2, 0]), 1900), part(n, "x-shackle", [{ transform: "none" }, { transform: "translateY(-3%)", offset: 0.4 }, { transform: "none", offset: 0.62 }, { transform: "none" }], 1500, { wait: 460 })),
    tap: (n) => (part(n, "x-key", turns([0, 14, 12, -3, 0]), 1500), part(n, "x-shackle", [{ transform: "none" }, { transform: "translateY(-7%)", offset: 0.2 }, { transform: "translateY(-7%) rotate(26deg)", offset: 0.36 }, { transform: "translateY(-7%) rotate(24deg)", offset: 0.72 }, { transform: "translateY(-6%)", offset: 0.88, easing: "ease-in" }, { transform: "none" }], 1700, { wait: 260 }), float(n, "x-heart", { up: 20, wait: 720 })),
  },
  bow: {
    ms: 2200,
    story: (n) => tails(n, 6, 2000),
    tap: (n) => (part(n, "x-loop-a", [{ transform: "none" }, { transform: "scale(.84, .96) rotate(5deg)", offset: 0.24 }, { transform: "scale(1.07, 1.03) rotate(-3deg)", offset: 0.56 }, { transform: "none" }], 760), part(n, "x-loop-b", [{ transform: "none" }, { transform: "scale(.84, .96) rotate(-5deg)", offset: 0.24 }, { transform: "scale(1.07, 1.03) rotate(3deg)", offset: 0.56 }, { transform: "none" }], 760, { wait: 40 }), tails(n, 14, 1500)),
  },
  note: {
    ms: 2200,
    story: (n) => part(n, "x-letter", [{ transform: "none" }, { transform: "translateY(-6%) rotate(-1.4deg)", offset: 0.28, easing: OUT }, { transform: "translateY(-5.4%) rotate(1deg)", offset: 0.7 }, { transform: "none" }], 2200),
    tap: (n) => (part(n, "x-seal", [{ transform: "none" }, { transform: "scale(.86)", offset: 0.22 }, { transform: "scale(1.14)", offset: 0.52 }, { transform: "none" }], 520), part(n, "x-letter", [{ transform: "none" }, { transform: "translateY(-15%) rotate(-2.4deg)", offset: 0.34 }, { transform: "translateY(-13.6%) rotate(1.6deg)", offset: 0.68 }, { transform: "none" }], 1500, { wait: 120 })),
  },
  mixtape: { ms: 2600, story: (n) => part(n, "x-reel", [{ transform: "rotate(0deg)" }, { transform: "rotate(180deg)" }], 2600), tap: (n) => part(n, "x-reel", [{ transform: "rotate(0deg)" }, { transform: "rotate(-30deg)", offset: 0.12 }, { transform: "rotate(900deg)" }], 1700, { easing: "cubic-bezier(.4, 0, .2, 1)" }) },
  record: {
    ms: 2600,
    story: (n) => (part(n, "x-horn", [{ transform: "none" }, { transform: "scale(1.025, 1.012)", offset: 0.3 }, { transform: "none", offset: 0.6 }, { transform: "scale(1.015, 1.008)", offset: 0.75 }, { transform: "none" }], 1800), part(n, "x-gleam", [{ transform: "none", opacity: 1 }, { transform: "translateX(26%)", opacity: 0.4, offset: 0.7 }, { transform: "none", opacity: 1 }], 2400), float(n, "x-note-a", { up: 14, side: -9, ms: 2100, wait: 300 })),
    tap: (n) => (part(n, "x-horn", turns([0, -5, 4, -3, 2, 0]), 1200), float(n, "x-note-a", { up: 16, side: -10, ms: 1700 }), float(n, "x-note-b", { up: 13, side: -2, ms: 1700, wait: 190 }), float(n, "x-note-c", { up: 11, side: 7, ms: 1700, wait: 380 })),
  },
  snapshot: {
    ms: 7000,
    story: (n) => (part(n, "x-sun", [{ transform: "none" }, { transform: "translateY(30%)", offset: 0.4 }, { transform: "translateY(30%)", offset: 0.55 }, { transform: "none" }], 7000), part(n, "x-gulls", [{ transform: "none", opacity: 1 }, { transform: "translate(62%, -14%)", opacity: 1, offset: 0.46 }, { transform: "translate(-52%, 6%)", opacity: 0, offset: 0.47 }, { transform: "translate(-52%, 6%)", opacity: 1, offset: 0.52 }, { transform: "none", opacity: 1 }], 6000, { easing: "linear" })),
    tap: (n) => part(n, "x-gulls", [{ transform: "none", opacity: 1 }, { transform: "translate(70%, -34%)", opacity: 1, offset: 0.4, easing: "steps(1)" }, { transform: "translate(-56%, 10%)", opacity: 1, offset: 0.44 }, { transform: "none", opacity: 1 }], 2200),
  },
  ticket: {
    ms: 1900,
    story: (n) => (part(n, "x-ticket-b", turns([0, -5, -3.6, 0]), 1800), part(n, "x-ticket-a", turns([0, 2.4, -1.2, 0]), 1600, { wait: 160 })),
    tap: (n) => (part(n, "x-ticket-b", turns([0, -13, -9, 2, 0]), 1200), part(n, "x-ticket-a", turns([0, 8, 5, -2, 0]), 1200), float(n, "x-heart", { up: 18, wait: 260 })),
  },
  book: {
    ms: 2200,
    story: (n) => (part(n, "x-ribbon", turns([0, 12, -9, 5, 0]), 2000), part(n, "x-cover", [{ transform: "none" }, { transform: "scaleX(.965) skewY(-1.6deg)", offset: 0.4 }, { transform: "none" }], 1500, { wait: 200 })),
    tap: (n) => (part(n, "x-cover", [{ transform: "none" }, { transform: "scaleX(.62) skewY(-9deg)", offset: 0.36 }, { transform: "scaleX(.68) skewY(-7deg)", offset: 0.6 }, { transform: "scaleX(1.01)", offset: 0.88 }, { transform: "none" }], 1300), part(n, "x-ribbon", turns([0, -20, 14, -8, 3, 0]), 1500)),
  },
  boat: {
    ms: 3400,
    story: (n) => (part(n, "x-boat", [0, -3.4, 2.6, -1.6, 0].map((d, i) => ({ transform: `translateY(${i % 2 ? -0.8 : 0}%) rotate(${d}deg)`, offset: i / 4, easing: SOFT })), 3400), part(n, "x-wave", [{ transform: "none" }, { transform: "translateX(2.4%)", offset: 0.3 }, { transform: "translateX(-1.8%)", offset: 0.7 }, { transform: "none" }], 3400), part(n, "x-flag", [{ transform: "none" }, { transform: "scaleX(.8) skewY(8deg)", offset: 0.3 }, { transform: "scaleX(1.04) skewY(-5deg)", offset: 0.6 }, { transform: "none" }], 1500)),
    tap: (n) => (part(n, "x-boat", [0, 9, -7.4, 5, -3, 1.2, 0].map((d, i) => ({ transform: `translateY(${i % 2 ? -1.6 : 0}%) rotate(${d}deg)`, offset: i / 6, easing: SOFT })), 2200), part(n, "x-wave", [{ transform: "none" }, { transform: "translateX(-3%)", offset: 0.25 }, { transform: "translateX(2.6%)", offset: 0.55 }, { transform: "none" }], 1900), part(n, "x-flag", [{ transform: "none" }, { transform: "scaleX(.7) skewY(12deg)", offset: 0.25 }, { transform: "scaleX(1.05) skewY(-8deg)", offset: 0.5 }, { transform: "scaleX(.9) skewY(4deg)", offset: 0.75 }, { transform: "none" }], 1300)),
  },
  globe: { ms: 8400, story: (n) => snow(n, 6400), tap: (n) => snow(n, 4200, 240) },
  plant: { ms: 1900, story: (n) => (leaves(n, 2.4, 1500), part(n, "x-sprout", [{ transform: "none" }, { transform: "scale(1.09) rotate(3deg)", offset: 0.5 }, { transform: "none" }], 1500, { wait: 260 })), tap: (n) => (leaves(n, 6, 1300), part(n, "x-sprout", [{ transform: "none" }, { transform: "scale(.34) rotate(-12deg)", offset: 0.22 }, { transform: "scale(1.14) rotate(5deg)", offset: 0.64 }, { transform: "scale(.97)", offset: 0.82 }, { transform: "none" }], 1200)) },
  flower: { ms: 3000, story: (n) => (part(n, "x-stem", turns([0, 4, -1.6, 0.6, 0]), 2400), petal(n)), tap: (n) => part(n, "x-stem", turns([0, -8, 6, -4, 2, 0]), 1500) },
  rose: { ms: 2600, story: (n) => part(n, "x-stem", turns([0, 3, 2.2, -0.8, 0]), 2600), tap: (n) => part(n, "x-stem", turns([0, 6, -4.6, 3, -1.4, 0]), 1500) },
  tulips: {
    ms: 3000,
    // the red one leans over to the lilac one, which leans back; the yellow one looks on
    story: (n) => (part(n, "x-tulip-b", turns([0, 5.4, 4.6, 0]), 2600), part(n, "x-tulip-c", turns([0, -4.6, -3.6, 0]), 2300, { wait: 420 }), part(n, "x-tulip-a", turns([0, 3, 0]), 1700, { wait: 1000 })),
    tap: (n) => ["x-tulip-a", "x-tulip-b", "x-tulip-c"].forEach((name, i) => part(n, name, turns([0, 9, -7, 4, -2, 0]), 1400, { wait: i * 70 })),
  },
  pumpkin: { ms: 2400, story: (n) => (part(n, "x-tendril", turns([0, 9, -5, 0]), 1800), instead(n, null, "x-face", 1900, 300)), tap: (n) => (part(n, "x-tendril", turns([0, 24, -16, 8, 0]), 1300), instead(n, null, "x-face", 1800, 60)) },
  snowflake: { ms: 2600, story: (n) => (part(n, "x-turn", [{ transform: "rotate(0deg)" }, { transform: "rotate(60deg)" }], 2400), spark(n, "x-glint", 1500)), tap: (n) => (part(n, "x-turn", [{ transform: "rotate(0deg)" }, { transform: "rotate(-14deg)", offset: 0.12 }, { transform: "rotate(240deg)" }], 1500, { easing: OUT }), spark(n, "x-glint", 700)) },
  fireflies: {
    ms: 3600,
    // one lights up, and the other answers
    story: (n) => (part(n, "x-fly-a", [{ opacity: 1, transform: "none" }, { opacity: 0.3, transform: "translate(4%, -5%)", offset: 0.3 }, { opacity: 1, transform: "translate(8%, -2%)", offset: 0.5 }, { opacity: 1, transform: "none" }], 3400), part(n, "x-fly-b", [{ opacity: 0.45, transform: "none" }, { opacity: 1, transform: "translate(-3%, 4%)", offset: 0.4 }, { opacity: 0.5, transform: "translate(-7%, 8%)", offset: 0.7 }, { opacity: 0.45, transform: "none" }], 3200, { wait: 300 })),
    tap: (n) => (part(n, "x-fly-a", [{ opacity: 1, transform: "none" }, { opacity: 1, transform: "translate(16%, -7%)", offset: 0.25 }, { opacity: 1, transform: "translate(12%, 12%)", offset: 0.5 }, { opacity: 1, transform: "translate(-3%, 8%)", offset: 0.75 }, { opacity: 1, transform: "none" }], 1700), part(n, "x-fly-b", [{ opacity: 0.45, transform: "none" }, { opacity: 1, transform: "translate(-15%, 7%)", offset: 0.25 }, { opacity: 1, transform: "translate(-10%, 18%)", offset: 0.5 }, { opacity: 1, transform: "translate(4%, 7%)", offset: 0.75 }, { opacity: 0.45, transform: "none" }], 1800, { wait: 60 })),
  },
  lantern: { ms: 2200, story: (n) => (leap(n, 1.12), part(n, "x-bail", turns([0, 3, -2, 1, 0]), 2100)), tap: (n) => (leap(n, 1.3), part(n, "x-bail", turns([0, -9, 7, -4, 2, 0]), 1500)) },
  bunny: {
    ms: 1500,
    story: (n) => (part(n, "x-ear-b", turns([0, 11, -3, 8, 0]), 780), part(n, "x-ear-a", turns([0, -4, 1, 0]), 700, { wait: 620 }), blink(n, 900)),
    tap: (n) => (part(n, "x-ear-a", turns([0, -8, 16, -7, 3, 0]), 1000), part(n, "x-ear-b", turns([0, 8, -16, 7, -3, 0]), 1000, { wait: 40 }), blink(n, 80), float(n, "x-heart", { up: 18, side: 4, wait: 200 })),
  },
  cat: {
    ms: 3400,
    story: (n) => (part(n, "x-tail", turns([0, 3, -7, 2, -3, 0]), 1500), part(n, "x-ear-a", turns([0, -9, 3, -5, 0]), 520, { wait: 900 }), part(n, "x-body", [{ transform: "none" }, { transform: "scale(1.01, .975)", offset: 0.5 }, { transform: "none" }], 3200), float(n, "x-z-a", { up: 12, side: 6, ms: 2100, wait: 500 }), float(n, "x-z-b", { up: 13, side: 8, ms: 2100, wait: 1100 })),
    tap: (n) => (instead(n, "x-shut", "x-open", 1900, 60), part(n, "x-ear-a", turns([0, -14, 5, -4, 0]), 700), part(n, "x-ear-b", turns([0, 12, -5, 4, 0]), 700, { wait: 60 }), part(n, "x-tail", turns([0, -12, 5, -9, 4, 0]), 1500), float(n, "x-heart", { up: 18, wait: 300 })),
  },
  birds: {
    ms: 2200,
    story: (n) => (part(n, "x-bird-a", turns([0, 6, 5, -1, 0]), 2000), part(n, "x-bird-b", [{ transform: "none" }, { transform: "translateY(-5%) rotate(3deg)", offset: 0.24 }, { transform: "none", offset: 0.42 }, { transform: "translateY(-2.4%)", offset: 0.56 }, { transform: "none", offset: 0.7 }, { transform: "none" }], 1300, { wait: 700 })),
    tap: (n) => (part(n, "x-bird-a", turns([0, -5, 8, 7, 0]), 1500), part(n, "x-bird-b", turns([0, 5, -8, -7, 0]), 1500), part(n, "x-wing", turns([0, 16, 0, 16, 0]), 700), float(n, "x-heart", { up: 20, wait: 520 })),
  },
  crane: { ms: 2000, story: (n) => flap(n, 1, 2000), tap: (n) => flap(n, 3, 1000) },
};

const inside = (node) => (node?.matches?.(".it") ? node : [...(node?.querySelectorAll?.(".it") ?? [])].find((it) => it.offsetParent) ?? null);
const storyOf = (it) => STORIES[it?.dataset.kind];
/** A thing tells its story (`node`: it, or what it's in). Returns how long that takes. */
export function tell(node) {
  const it = inside(node);
  const story = storyOf(it);
  if (!story || still()) return 0;
  story.story(it);
  return story.ms;
}
/** What moves inside a thing when it's tapped. */
export function reply(node) {
  const it = inside(node);
  if (!still()) storyOf(it)?.tap(it);
}

// ---------- whose turn it is ----------

const pick = (list) => list[Math.floor(Math.random() * list.length)];
/**
 * The life of a shelf: every few seconds one thing tells its story; one time in three the one beside it looks
 * over; and now and then a breath of air passes from one end to the other. `things()`: what stands there now,
 * left to right, as `{ node, n }` (`n`: its place). Returns how to stop it.
 */
export function live(things, { first = 1600, every = [3600, 6400] } = {}) {
  let last = null;
  let turn = 0;
  let timer = 0;
  const timers = new Set();
  const later = (ms, fn) => {
    const id = setTimeout(() => (timers.delete(id), fn()), ms);
    timers.add(id);
  };
  const next = () => {
    let ms = 0;
    const all = document.visibilityState === "hidden" || still() ? [] : things().filter((t) => t.node?.isConnected && !performing(t.node));
    turn += 1;
    if (all.length > 2 && turn % 7 === 0) {
      // a breath of air, left to right: flames lean, stems bend, what is heavy only gives a little
      all.forEach(({ node }, i) => later(i * 130, () => performing(node) || (inside(node)?.dataset.kind === "candle" ? tell(node) : lookOver(node, 0.7))));
      ms = 1800;
    } else if (all.length) {
      const one = pick(all.length > 1 ? all.filter((t) => t.node !== last) : all);
      last = one.node;
      ms = tell(one.node);
      const beside = all.filter((t) => t !== one && Math.abs(t.n - one.n) <= 2);
      if (beside.length && turn % 3 === 0) {
        const other = pick(beside);
        later(520, () => performing(other.node) || lookOver(other.node, Math.sign(one.n - other.n)));
      }
    }
    timer = setTimeout(next, ms + every[0] + Math.random() * (every[1] - every[0]));
  };
  timer = setTimeout(next, first);
  return () => {
    clearTimeout(timer);
    timers.forEach(clearTimeout);
  };
}
