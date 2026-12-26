// From where a thing is to where it goes (round 3): every move of the sketchbook starts at what's on the screen that
// moment, so it can be turned round in the middle. Only transform and opacity.
import { prefersLessMotion } from "../../shared/effects.js";

export const GO = "cubic-bezier(.22, 1, .36, 1)";
export const LEAVE = "cubic-bezier(.5, 0, .75, 0)";
export const MOVE = "cubic-bezier(.65, 0, .35, 1)";

const runs = new WeakMap(); // node → its running moves
const REST = { transform: "none", opacity: "1" };
const stop = (node) => {
  runs.get(node)?.forEach((run) => run.cancel());
  runs.delete(node);
};

/** Puts it there at once. */
export function place(node, look) {
  if (!node) return;
  stop(node);
  Object.assign(node.style, REST, look);
}

/**
 * Moves `node` to `look` ({ transform, opacity }) and leaves it there. `fade`: [ms, delay], when it comes or goes in a
 * time of its own. Resolves when it's there, or to false if another move took over.
 */
export function glide(node, look, { ms = 460, ease = GO, delay = 0, fade = null } = {}) {
  if (!node) return Promise.resolve(true);
  if (!ms) return place(node, look), Promise.resolve(true);
  const to = { ...REST, ...look };
  const now = getComputedStyle(node);
  const from = { transform: now.transform, opacity: now.opacity };
  place(node, to);
  // Less motion: nothing travels, what comes and goes fades.
  const calm = prefersLessMotion();
  const moves = calm
    ? from.opacity !== to.opacity && [node.animate([{ opacity: from.opacity }, { opacity: to.opacity }], { duration: 140, easing: "linear" })]
    : [
        node.animate([{ transform: from.transform }, { transform: to.transform }], { duration: ms, easing: ease, delay, fill: "backwards" }),
        from.opacity !== to.opacity && node.animate([{ opacity: from.opacity }, { opacity: to.opacity }], { duration: fade?.[0] ?? ms, easing: fade ? "linear" : ease, delay: fade?.[1] ?? delay, fill: "backwards" }),
      ].filter(Boolean);
  if (!moves || !moves.length) return Promise.resolve(true);
  runs.set(node, moves);
  return Promise.all(moves.map((run) => run.finished)).then(
    () => {
      if (runs.get(node) === moves) runs.delete(node);
      return true;
    },
    () => false,
  );
}

/** An element's middle, size and tilt on the screen, whatever turned it: { x, y, w, h, turn }. */
export function spotOf(node) {
  if (!node?.isConnected) return null;
  const box = node.getBoundingClientRect();
  if (!box.width || !box.height) return null;
  let turn = 0;
  for (let at = node; at && at !== document.body; at = at.parentElement) {
    const { transform } = getComputedStyle(at);
    if (transform && transform !== "none") {
      const m = new DOMMatrix(transform);
      turn += Math.atan2(m.b, m.a);
    }
  }
  // The box around a turned thing is bigger than the thing: take it back to its own size.
  const [c, s] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))];
  const w = Math.abs(c * c - s * s) > 0.2 ? (box.width * c - box.height * s) / (c * c - s * s) : node.offsetWidth;
  const h = Math.abs(c * c - s * s) > 0.2 ? (box.height * c - box.width * s) / (c * c - s * s) : node.offsetHeight;
  return { x: box.left + box.width / 2, y: box.top + box.height / 2, w, h, turn };
}
/** The transform that lays a thing at `rest` ({ x, y, w }: its middle and width) over `spot`; its own middle is the origin. */
export const onto = (spot, rest) => `translate(${spot.x - rest.x}px, ${spot.y - rest.y}px) rotate(${spot.turn ?? 0}rad) scale(${spot.w / rest.w})`;
