// How things travel in notes & letters: a note leaves the row, the jar or the tray it lies in, comes to
// the middle of the screen, and goes home the same way. The curves are the app's own (styles/motion.css);
// a path made of several of them at once is sampled into keyframes, so everything stays a transform on
// the compositor and can be stopped, hurried or turned round anywhere on its way.

export const reducedMotion = () =>
  (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) || globalThis.document?.documentElement.dataset.littleMotion === "off";

/** A CSS cubic-bezier as a function of progress. */
export function bezier(x1, y1, x2, y2) {
  const at = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i += 1) {
      const slope = 3 * x1 * (1 - t) ** 2 + 6 * (x2 - x1) * t * (1 - t) + 3 * (1 - x2) * t * t;
      if (Math.abs(slope) < 1e-6) break;
      t = Math.min(1, Math.max(0, t - (at(x1, x2, t) - x) / slope));
    }
    return at(y1, y2, t);
  };
}
export const GO = bezier(0.22, 1, 0.36, 1);
export const LEAVE = bezier(0.5, 0, 0.75, 0);
export const MOVE = bezier(0.65, 0, 0.35, 1);
/** From one place to another with weight: a short push, a long soft landing. */
export const CARRY = bezier(0.5, 0, 0.16, 1);

/** `t`'s progress (0 to 1) through the stretch from `from` to `to`, through `ease`. */
export const during = (t, from, to, ease = (p) => p) => ease(Math.min(1, Math.max(0, (t - from) / (to - from || 1))));
export const mix = (a, b, p) => a + (b - a) * p;

/** Keyframes for the `ms` that `frame(t)` describes, one about every 20 ms. */
export function sampled(ms, frame) {
  const n = Math.max(2, Math.round(ms / 20));
  return Array.from({ length: n + 1 }, (_, i) => ({ ...frame((i / n) * ms), offset: i / n }));
}

/** Where something lies on screen, and the thing itself (it's lifted away while its paper is open). */
export function rectOf(element, { x = 0, y = 0, w = 1, h = 1 } = {}) {
  const box = element?.getBoundingClientRect?.();
  if (!box || !box.width) return null;
  return { left: box.left + box.width * x, top: box.top + box.height * y, width: box.width * w, height: box.height * h, el: w === 1 && h === 1 ? element : null, part: { x, y, w, h }, from: element };
}
/** The same place now: the page may have moved a little since. */
export function again(origin) {
  if (!origin) return null;
  const from = origin.from?.isConnected ? origin.from : null;
  const now = from && rectOf(from, origin.part);
  // Out of sight (or gone from the page): there's nowhere to go home to.
  return now && now.top + now.height > 0 && now.top < innerHeight ? now : null;
}
export const lift = (origin) => origin?.el?.setAttribute("data-in-flight", "");
export const putBack = (origin) => origin?.el?.removeAttribute("data-in-flight");

/** Several animations as one: hurried, turned round, or dropped together. */
export function together(animations) {
  const all = animations.filter(Boolean);
  const finished = Promise.all(all.map((a) => a.finished));
  finished.catch(() => {}); // dropped on the way: nobody has to hear of it
  return {
    all,
    finished,
    get time() {
      return Math.max(0, ...all.map((a) => Number(a.currentTime) || 0));
    },
    hurry: (rate) => all.forEach((a) => a.playState === "running" && a.updatePlaybackRate(rate)),
    /** Back the way it came, from wherever it is; resolves when it's there. */
    back(rate = 1.7) {
      const from = this.time;
      for (const a of all) {
        a.updatePlaybackRate(-rate);
        a.play();
      }
      return from / rate;
    },
    drop: () => all.forEach((a) => a.cancel()),
  };
}
