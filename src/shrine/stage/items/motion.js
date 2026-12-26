// The one-off moments of a whole thing: it's set down, answers a tap, makes room, is taken back. (What moves
// inside it is in stories.js.) Played with the Web Animations API on the element as it is, transform and
// opacity only; one that is interrupted goes on from where it is. With Reduce Motion nothing here moves; what
// it means still happens.
export const still = () =>
  Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) || globalThis.document?.documentElement.dataset.littleMotion === "off";

const GO = "cubic-bezier(.22, 1, .36, 1)";
const BOTH = "cubic-bezier(.45, 0, .4, 1)";

/** Plays `frames` on `node`, taking over from the last one where it is; resolves when it's done. */
export function play(node, frames, options = {}) {
  if (!node || still() || typeof node.animate !== "function") return Promise.resolve();
  const last = node.itemPlays;
  let list = frames;
  if (last?.playState === "running") {
    const { transform, opacity } = getComputedStyle(node);
    list = [{ ...frames[0], transform, opacity }, ...frames.slice(1)];
  }
  last?.cancel();
  const run = node.animate(list, { duration: 500, easing: BOTH, ...options });
  node.itemPlays = run;
  return run.finished.then(
    () => {
      if (node.itemPlays === run && options.fill !== "forwards") node.itemPlays = null;
    },
    () => {},
  );
}

/** Swings that die out, as frames: `turns([0, 6, -4, 2, 0])` in degrees. */
export const turns = (degrees, more = "") => degrees.map((deg, i) => ({ transform: `${more}rotate(${deg}deg)`, offset: i / (degrees.length - 1), easing: "ease-in-out" }));

/**
 * Placed by a soft hand: it comes down slowly from just above, touches, gives a little under its own weight,
 * and stands. Its shadow is there first. `held`: it hung over its place in the hand a moment ago (Placing.jsx),
 * and goes on from there.
 */
export function land(node, held = false) {
  const shadow = node?.querySelector(".it-contact")?.closest("svg");
  if (shadow && !still()) shadow.querySelector(".it-contact").animate?.([{ opacity: 0.2, transform: "scale(.6)" }, { opacity: 1, transform: "none" }], { duration: 620, easing: GO });
  return play(
    node,
    [
      ...(held
        ? [{ transform: "translateY(-18px)", opacity: 1, easing: "cubic-bezier(.45, 0, .6, .9)" }]
        : [
            { transform: "translateY(-30px) rotate(-3deg)", opacity: 0, easing: "cubic-bezier(.2, .6, .4, 1)" },
            { transform: "translateY(-14px) rotate(-2deg)", opacity: 1, offset: 0.3, easing: "cubic-bezier(.45, 0, .6, .9)" },
          ]),
      { transform: "translateY(0) rotate(0deg) scale(1.03, .955)", opacity: 1, offset: held ? 0.5 : 0.62, easing: "ease-out" },
      { transform: "translateY(0) scale(.99, 1.015)", offset: 0.78, easing: "ease-in-out" },
      { transform: "none", opacity: 1 },
    ],
    { duration: held ? 620 : 860, easing: "linear" },
  );
}

/** Hung by the frame: it swings wide, then less and less. `side` -1 comes from the left. */
export const hang = (node, side = 1) => play(node, turns([12, -9, 6.6, -4.6, 3, -1.8, 0.8, 0].map((d) => d * side)).map((f) => ({ ...f, opacity: 1 })), { duration: 2300, easing: "linear" });
/** Pressed onto the mat: a sticker, a taped flower. */
export const press = (node) =>
  play(node, [{ transform: "scale(1.16) rotate(4deg)", opacity: 0 }, { transform: "scale(.955)", opacity: 1, offset: 0.55 }, { transform: "scale(1.02)", offset: 0.78 }, { transform: "none", opacity: 1 }], { duration: 460, easing: GO });

/** The one beside it makes room: leans away and comes back. `side`: 1 to the right, -1 to the left. */
export const makeRoom = (node, side = 1) =>
  play(node, [{ transform: "none" }, { transform: `translateX(${3.4 * side}px) rotate(${2.6 * side}deg)`, offset: 0.3 }, { transform: `translateX(${-0.6 * side}px) rotate(${-0.7 * side}deg)`, offset: 0.66 }, { transform: "none" }], { duration: 760 });
/** It noticed something beside it: leans over to look, stays a moment, stands again. */
export const lookOver = (node, side = 1) =>
  play(node, [{ transform: "none" }, { transform: `rotate(${3.2 * side}deg)`, offset: 0.24 }, { transform: `rotate(${2.6 * side}deg)`, offset: 0.66 }, { transform: `rotate(${-0.6 * side}deg)`, offset: 0.86 }, { transform: "none" }], { duration: 1500 });

/** A heart that has just come back: it drops in beside the thing, once. */
export const heartOn = (node) =>
  node?.animate && !still() && node.animate([{ transform: "translateY(-16px) scale(.2)", opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: "none", opacity: 1 }], { duration: 600, easing: "cubic-bezier(.34, 1.45, .64, 1)" });

/** Taken back: lifted off and gone. */
export const liftAway = (node) =>
  play(node, [{ transform: "none", opacity: 1 }, { transform: "translateY(2px) scale(1.02, .97)", opacity: 1, offset: 0.24 }, { transform: "translateY(-26px) rotate(3deg)", opacity: 0 }], { duration: 400, easing: BOTH, fill: "forwards" });

const squish = [{ transform: "none" }, { transform: "scale(1.08, .89)", offset: 0.18 }, { transform: "scale(.955, 1.06)", offset: 0.42 }, { transform: "scale(1.025, .975)", offset: 0.66 }, { transform: "none" }];
const hop = [{ transform: "none" }, { transform: "scale(1.06, .92)", offset: 0.14 }, { transform: "translateY(-12%) scale(.97, 1.04)", offset: 0.4, easing: "ease-in" }, { transform: "scale(1.05, .93)", offset: 0.64 }, { transform: "translateY(-1.6%)", offset: 0.8 }, { transform: "none" }];
const MOVES = {
  sway: [turns([0, -4.4, 3.6, -2.4, 1.4, 0]), 1300],
  clink: [turns([0, 3, -2.2, 1.4, -0.6, 0]), 760],
  shake: [turns([0, -7, 7, -6, 5, -3, 1.6, 0]), 780],
  squish: [squish, 720],
  hop: [hop, 700],
  nudge: [[{ transform: "none" }, { transform: "scale(.965)", offset: 0.2 }, { transform: "scale(1.02)", offset: 0.6 }, { transform: "none" }], 480],
};
const HOW = { candle: "nudge", flower: "sway", rose: "sway", tulips: "clink", tea: "clink", mugs: "nudge", ramen: "nudge", cake: "squish", mochi: "nudge", star: "hop", heart: "nudge", cherry: "nudge", moon: "clink", shell: "nudge", key: "clink", bow: "nudge", note: "nudge", mixtape: "clink", record: "clink", snapshot: "shake", ticket: "nudge", book: "nudge", boat: "nudge", globe: "shake", plant: "clink", pumpkin: "squish", snowflake: "nudge", fireflies: "clink", lantern: "sway", bunny: "hop", cat: "nudge", birds: "nudge", crane: "hop" };

/** How a whole thing answers a tap, on the ledge. */
export function answer(node, what) {
  const [frames, duration] = MOVES[HOW[what] ?? "hop"];
  return play(node, frames, { duration });
}
/** By the frame: a charm swings from its pin; a sticker or a taped flower is pressed flat again. */
export function answerHung(node, how) {
  if (how === "stick") return play(node, squish, { duration: 640 });
  return play(node, turns([0, 11, -8.5, 6, -4, 2.2, -1, 0].map((d) => d * (how === "tape" ? 0.45 : 1))), { duration: 1900, easing: "linear" });
}
