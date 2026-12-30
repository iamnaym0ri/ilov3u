// A sheet that turns about one of its folds. The hinge turns, its front and its back change over when it stands on edge (by opacity:
// not every WebKit honours backface-visibility alone), and it gets darker the steeper it stands to the light.
const FRAME = 1000 / 60;

/** `angle(t)`: degrees at 0 to 1 of `ms`; 0 lies open, 180 is folded over. Answers with a function that ends it at once. */
export function turn({ hinge, front, back, shade }, angle, ms, { delay = 0 } = {}) {
  const steps = Math.max(2, Math.round(ms / FRAME));
  const at = Array.from({ length: steps + 1 }, (_, i) => angle(i / steps));
  const over = (deg) => Math.abs(deg) > 90;
  const run = (node, frame) => node?.animate(at.map(frame), { duration: ms, delay, fill: "backwards" });
  const all = [
    run(hinge, (deg) => ({ transform: `translateZ(${over(deg) ? 1 : 0}px) rotateX(${deg.toFixed(2)}deg)` })),
    run(front, (deg) => ({ opacity: over(deg) ? 0 : 1 })),
    run(back, (deg) => ({ opacity: over(deg) ? 1 : 0 })),
    run(shade, (deg) => ({ opacity: (0.42 * Math.abs(Math.sin((deg * Math.PI) / 180))).toFixed(3) })),
  ].filter(Boolean);
  return () => all.forEach((one) => one.cancel());
}

const HIT = 0.62;
/** Comes over faster and faster, lies down, and springs up from the fold once. */
export const comesOver = (t) => (t < HIT ? 180 * (1 - (t / HIT) ** 2.1) : 11 * Math.sin((Math.PI * (t - HIT)) / (1 - HIT)) * (1 - 0.5 * ((t - HIT) / (1 - HIT))));
comesOver.hit = HIT;
/** The first time a finger seems to try the edge before it lifts. */
const TRY = 0.26;
export const triedFirst = (t) => (t < TRY ? 180 - 17 * Math.sin((Math.PI * t) / TRY) : comesOver((t - TRY) / (1 - TRY)));
triedFirst.hit = TRY + (1 - TRY) * HIT;
/** Folded away to the back: tips over its fold and is gone. */
export const goesBack = (t) => 92 * t ** 1.7;
