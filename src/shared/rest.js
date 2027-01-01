// What nobody can see doesn't move: while `ref` is off the screen it wears data-resting, and everything in it
// stands still where it was. It goes on from there as it comes back.
//
// (Until round 11 a style rule did it, `[data-resting] * { animation-play-state: paused }`. A card is a thousand little shapes, and
// each time one came or went under the finger the browser worked out all of their styles again: the page stumbled as it
// scrolled. Now the few animations themselves are told, and no style changes.)
const stopped = new WeakMap(); // what rests → the animations that stand because of it
const waiting = new WeakMap(); // … and its ear for new ones
const ours = (motion) => Boolean(motion.animationName) && motion.playState === "running";
const quietIn = (node) => (node.getAnimations?.({ subtree: true }) ?? []).filter(ours);

/** What moves in each of them. For more than a few with one question: each walks through everything that moves on the page, and a road has sixty hills. */
function movingIn(nodes) {
  const doc = nodes.length > 2 ? nodes[0].ownerDocument : null;
  if (!doc?.getAnimations) return new Map(nodes.map((node) => [node, quietIn(node)]));
  const found = new Map(nodes.map((node) => [node, []]));
  for (const motion of doc.getAnimations()) {
    if (!motion.animationName) continue;
    const homes = [];
    for (let one = motion.effect?.target; one; one = one.parentNode) if (found.has(one)) homes.push(one);
    if (homes.length && ours(motion)) homes.forEach((home) => found.get(home).push(motion));
  }
  return found;
}

/** All of them at once: first every question, then every change (an answer after a change costs the whole page's styles). */
export function restAll(nodes, on) {
  const jobs = [];
  const those = [...new Set(nodes)].filter((node) => node && node.hasAttribute("data-resting") !== on);
  const moving = on && those.length ? movingIn(those) : null;
  for (const node of those) {
    if (on) {
      const still = stopped.get(node) ?? new Set();
      stopped.set(node, still);
      const found = moving.get(node);
      jobs.push(() => {
        node.setAttribute("data-resting", "");
        found.forEach((motion) => (still.add(motion), motion.pause()));
      });
      // What begins meanwhile stands too.
      let soon = 0;
      const began = () => (soon ||= setTimeout(() => ((soon = 0), stopped.has(node) && quietIn(node).forEach((motion) => (still.add(motion), motion.pause()))), 60));
      node.addEventListener("animationstart", began);
      waiting.set(node, () => (clearTimeout(soon), node.removeEventListener("animationstart", began)));
    } else {
      // (Only what still stands. One that ended meanwhile, with its page put away, would begin anew beside the page's own.)
      const still = [...(stopped.get(node) ?? [])].filter((motion) => motion.playState === "paused" && motion.effect?.target?.isConnected);
      stopped.delete(node);
      waiting.get(node)?.();
      waiting.delete(node);
      jobs.push(() => {
        node.removeAttribute("data-resting");
        for (const motion of still) {
          // (It may lie in something else that rests: then it's that one's now.)
          const other = motion.effect.target.closest("[data-resting]");
          if (other) stopped.get(other)?.add(motion);
          else motion.play();
        }
      });
    }
  }
  jobs.forEach((job) => job());
}
export const rest = (node, on) => restAll([node], on);

/** One that was stopped for another reason (shelf.js) may go on. Does it lie in something that rests? Then it's that one's now: true. */
export function keepsResting(motion) {
  const still = stopped.get(motion.effect?.target?.closest?.("[data-resting]"));
  still?.add(motion);
  return Boolean(still);
}

/** For an IntersectionObserver: whoever is out of sight rests, whoever is back goes on. (Its last word about each counts.) */
export const restBy = (reports) => {
  const last = [...new Map(reports.map((one) => [one.target, one.isIntersecting]))];
  for (const on of [true, false]) restAll(last.filter(([, seen]) => seen !== on).map(([one]) => one), on);
};
