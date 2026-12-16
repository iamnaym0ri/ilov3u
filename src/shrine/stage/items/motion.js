// The one-off moments: something lands, answers a tap, makes room, is taken back. Played with the Web
// Animations API on the element as it is (transform and opacity), so nothing is drawn anew and a second
// tap simply starts over. With Reduce Motion nothing here moves; what it means still happens.
export const still = () =>
  Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) || globalThis.document?.documentElement.dataset.littleMotion === "off";

const OUT = "cubic-bezier(.22, .9, .3, 1)";
const BOTH = "cubic-bezier(.45, 0, .4, 1)";

/** Plays `frames` on `node`, taking over from the last one; resolves when it's done (or at once when still). */
export function play(node, frames, options = {}) {
  if (!node || still() || typeof node.animate !== "function") return Promise.resolve();
  node.itemPlays?.cancel();
  const run = node.animate(frames, { duration: 500, easing: BOTH, ...options });
  node.itemPlays = run;
  return run.finished.catch(() => {});
}

/** Set down on the ledge: it drops the last bit, gives a little, and stands. */
export const land = (node) =>
  play(
    node,
    [
      { transform: "translateY(-26px) scale(1.06)", opacity: 0, easing: "cubic-bezier(.5, 0, .9, .6)" },
      { transform: "translateY(-18px) scale(1.05)", opacity: 1, offset: 0.16, easing: "cubic-bezier(.5, 0, .9, .6)" },
      { transform: "translateY(0) scale(1.07, .9)", offset: 0.46, easing: OUT },
      { transform: "translateY(-2.5px) scale(.975, 1.03)", offset: 0.66 },
      { transform: "translateY(0) scale(1.012, .988)", offset: 0.84 },
      { transform: "none" },
    ],
    { duration: 560, easing: "linear" },
  );

/** Hung by the frame: it swings wide, then less and less. `side` -1 comes from the left. */
export const hang = (node, side = 1) =>
  play(
    node,
    [13, -10, 7.4, -5.2, 3.4, -2, 1, 0].map((deg, i) => ({ transform: `rotate(${deg * side}deg)`, opacity: 1, easing: "ease-in-out", offset: i / 7 })),
    { duration: 2300, easing: "linear" },
  );
/** Pressed onto the mat: a sticker, a taped flower. */
export const press = (node) =>
  play(node, [{ transform: "scale(1.22) rotate(5deg)", opacity: 0 }, { transform: "scale(.94)", opacity: 1, offset: 0.55 }, { transform: "scale(1.03)", offset: 0.78 }, { transform: "none" }], { duration: 420, easing: OUT });

/** The one beside it makes room: leans away and comes back. */
export const makeRoom = (node, side = 1) =>
  play(node, [{ transform: "none" }, { transform: `translateX(${3.5 * side}px) rotate(${2.4 * side}deg)`, offset: 0.3 }, { transform: `translateX(${-0.8 * side}px) rotate(${-0.6 * side}deg)`, offset: 0.65 }, { transform: "none" }], { duration: 620 });

/** Taken back: lifted off and gone. */
export const liftAway = (node) =>
  play(node, [{ transform: "none", opacity: 1 }, { transform: "translateY(3px) scale(.97)", opacity: 1, offset: 0.22 }, { transform: "translateY(-30px) scale(1.06)", opacity: 0 }], { duration: 380, easing: OUT, fill: "forwards" });

/** The moving parts inside an item go faster for a moment (wings, snow, steam, fireflies), then calm down. */
function quicken(node, name, rate, ms) {
  if (still() || !node?.getAnimations) return;
  const runs = node.getAnimations({ subtree: true }).filter((a) => a.animationName?.startsWith(name));
  for (const run of runs) run.updatePlaybackRate?.(rate);
  clearTimeout(node.itemCalm);
  node.itemCalm = setTimeout(() => {
    for (const run of runs) run.updatePlaybackRate?.(1 + (rate - 1) * 0.3);
    node.itemCalm = setTimeout(() => runs.forEach((run) => run.updatePlaybackRate?.(1)), ms * 0.7);
  }, ms);
}

const squish = [{ transform: "none" }, { transform: "scale(1.09, .88)", offset: 0.18 }, { transform: "scale(.95, 1.07)", offset: 0.4 }, { transform: "scale(1.035, .965)", offset: 0.62 }, { transform: "scale(.99, 1.01)", offset: 0.82 }, { transform: "none" }];
const hop = [{ transform: "none" }, { transform: "scale(1.06, .92)", offset: 0.14 }, { transform: "translateY(-11px) scale(.97, 1.04)", offset: 0.38, easing: "ease-in" }, { transform: "scale(1.05, .93)", offset: 0.62 }, { transform: "translateY(-2px)", offset: 0.78 }, { transform: "none" }];
const sway = [0, -6, 5, -3.6, 2.4, -1, 0].map((deg, i) => ({ transform: `rotate(${deg}deg)`, offset: i / 6 }));
const shake = [0, -7, 7, -6, 6, -4, 3, -1, 0].map((deg, i) => ({ transform: `translateX(${deg * 0.35}px) rotate(${deg}deg)`, offset: i / 8 }));
const clink = [0, 2.6, -2, 1.4, -0.8, 0].map((deg, i) => ({ transform: `rotate(${deg}deg)`, offset: i / 5 }));
const twice = [...hop.slice(0, 5).map((f) => ({ ...f, offset: (f.offset ?? 0) * 0.62 })), { transform: "translateY(-5px)", offset: 0.68 }, { transform: "scale(1.03, .96)", offset: 0.84 }, { transform: "none" }];

/** How each thing on the ledge answers a tap. */
export function answer(node, what) {
  switch (what) {
    case "candle": {
      // the flame leaps up and leans back down
      const flame = node?.querySelector(".it-fire");
      return flame ? play(flame, [{ transform: "none" }, { transform: "scale(1.14, 1.5)", offset: 0.22 }, { transform: "scale(.9, .86)", offset: 0.46 }, { transform: "scale(1.07, 1.12)", offset: 0.68 }, { transform: "none" }], { duration: 900 }) : play(node, clink, { duration: 600 });
    }
    case "flower":
    case "rose":
    case "tulips":
    case "heart":
      return play(node, sway, { duration: 1300 });
    case "cherry":
    case "moon":
      quicken(node, "it-dangle", 5, 1100);
      return play(node, clink, { duration: 700 });
    case "globe":
      quicken(node, "it-snow", 9, 1300);
      return play(node, shake, { duration: 720 });
    case "crane":
      quicken(node, "it-wing", 12, 900);
      return play(node, hop, { duration: 900 });
    case "fireflies":
      quicken(node, "it-firefly", 6, 1500);
      return play(node, clink, { duration: 600 });
    case "tea":
      quicken(node, "it-steam", 3, 1400);
      return play(node, clink, { duration: 600 });
    case "bunny":
      quicken(node, "it-ear", 6, 1000);
      return play(node, twice, { duration: 900 });
    case "star":
    case "snowflake":
      return play(node, shake, { duration: 900 });
    case "mochi":
    case "pumpkin":
    case "cake":
      return play(node, squish, { duration: 720 });
    default:
      return play(node, hop, { duration: 620 });
  }
}
/** By the frame: a charm swings from its pin; a sticker or a taped flower is pressed flat again. */
export function answerHung(node, how) {
  if (how === "stick") return play(node, squish, { duration: 640 });
  return play(node, [0, 11, -8.5, 6, -4, 2.2, -1, 0].map((deg, i) => ({ transform: `rotate(${deg * (how === "tape" ? 0.45 : 1)}deg)`, easing: "ease-in-out", offset: i / 7 })), { duration: 1900, easing: "linear" });
}
