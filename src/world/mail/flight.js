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

/**
 * One weight on a soft spring that never bounces: let go at `from` with the speed it has (`v`, per ms), it's drawn to
 * `to` and comes to rest there after `ms`. Gives where it is and how fast at any moment, so whatever is on its way can be
 * sent somewhere else from there without a step. `wait`: it stays where it is that long first.
 */
export function glide(from, to, ms, { v = 0, wait = 0 } = {}) {
  const w = 9.5 / (ms - wait);
  const a = from - to;
  const b = v + w * a;
  return (time) => {
    const t = time - wait;
    if (t <= 0) return { at: from, v };
    if (time >= ms) return { at: to, v: 0 };
    const e = Math.exp(-w * t);
    // (The last thousandth is taken out evenly along the way, so it ends exactly there.)
    const left = (a + b * (ms - wait)) * Math.exp(-w * (ms - wait));
    return { at: to + (a + b * t) * e - left * (t / (ms - wait)) ** 3, v: (b - w * (a + b * t)) * e };
  };
}

/** A thing's whole state (`{ x: 0, … }`), resting: where each part is, and that none of it moves. */
export const resting = (state) => Object.fromEntries(Object.entries(state).map(([key, at]) => [key, { at, v: 0 }]));
/** From the state it's in `now` (resting, or `state(t)` of the way it was on) to `to`, every part on its own spring. */
export function course(now, to, ms, wait = {}) {
  const way = Object.fromEntries(Object.keys(to).map((key) => [key, glide(now[key].at, to[key], ms, { v: now[key].v, wait: wait[key] ?? 0 })]));
  return {
    is: (key, t) => way[key](t).at,
    state: (t, rate = 1) => Object.fromEntries(Object.keys(way).map((key) => [key, { at: way[key](t).at, v: way[key](t).v * rate }])),
  };
}
/** What a finger's pull still adds to a way that starts from standing: it runs out softly. */
export const thrown = (v = 0) => (t) => v * t * Math.exp(-t / 70);

/** `t`'s progress (0 to 1) through the stretch from `from` to `to`, through `ease`. */
export const during = (t, from, to, ease = (p) => p) => ease(Math.min(1, Math.max(0, (t - from) / (to - from || 1))));
export const mix = (a, b, p) => a + (b - a) * p;

/** Keyframes for the `ms` that `frame(t)` describes, one about every 20 ms (or `every`). */
export function sampled(ms, frame, every = 20) {
  const n = Math.max(2, Math.round(ms / every));
  return Array.from({ length: n + 1 }, (_, i) => ({ ...frame((i / n) * ms), offset: i / n }));
}

/** Where something lies on screen, and the thing itself (it's lifted away while its paper is open). */
export function rectOf(element, { x = 0, y = 0, w = 1, h = 1 } = {}) {
  const box = element?.getBoundingClientRect?.();
  if (!box || !box.width) return null;
  return { left: box.left + box.width * x, top: box.top + box.height * y, width: box.width * w, height: box.height * h, el: w === 1 && h === 1 ? element : null, part: { x, y, w, h }, from: element };
}
/**
 * The same place now: the page may have moved a little since. `within`: the part of the screen that's free of the bars;
 * what lies half under one is brought out first (the veil still hides the page), and what glides there has arrived.
 */
export function again(origin, within = null) {
  if (!origin) return null;
  const from = origin.from?.isConnected ? origin.from : null;
  if (from && within) {
    for (let node = from; node; node = node.parentElement)
      for (const motion of node.getAnimations?.() ?? []) if (Number.isFinite(motion.effect?.getComputedTiming().endTime)) motion.finish();
    const { top, bottom } = from.getBoundingClientRect();
    const off = top < within.top ? top - within.top : bottom > within.bottom ? Math.min(bottom - within.bottom, top - within.top) : 0;
    if (off) window.scrollBy({ top: off, behavior: "instant" });
  }
  const now = from && rectOf(from, origin.part);
  // Out of sight (or gone from the page): there's nowhere to go home to.
  return now && now.top + now.height > 0 && now.top < innerHeight ? now : null;
}
/** Where something on the stage (Reveal.jsx) lies, wherever a finger has pulled the stage meanwhile. */
export function atRest(element) {
  const box = element.getBoundingClientRect();
  const stage = element.closest(".mail-reveal__stage");
  const moved = stage ? new DOMMatrixReadOnly(getComputedStyle(stage).transform).m42 : 0;
  return { left: box.left, top: box.top - moved, bottom: box.bottom - moved, width: box.width, height: box.height };
}
/** How far the window things come through must be moved so they aren't seen where the header or the tab bar covers `el`. */
export function ajar(el) {
  const { top, bottom } = el.getBoundingClientRect();
  const head = document.querySelector("#world-main > :not([data-sx-away], [data-sx-old]) :is(.app-section__head, .app-screen__head)")?.getBoundingClientRect().bottom ?? 0;
  const tabs = document.querySelector(".app-tabs")?.getBoundingClientRect().top || innerHeight;
  if (top < head && bottom > head) return head;
  return bottom > tabs && top < tabs ? tabs - innerHeight : 0;
}
/** That window (Reveal.jsx `.nt-gate`), opening or closing over `ms` as `at(t)` says: it slides, what's in it stays. */
export function gateway(node, ms, at, every) {
  const gate = node.closest(".nt-gate");
  if (!gate) return [];
  const half = Boolean(at(0) || at(ms));
  gate.toggleAttribute("data-ajar", half);
  const slide = (it, way) => it.animate(sampled(ms, (t) => ({ transform: `translate3d(0, ${(way * at(t)).toFixed(2)}px, 0)` }), every), { duration: ms, fill: "both", easing: "linear" });
  return half ? [slide(gate, 1), slide(gate.firstElementChild, -1)] : [];
}
/** What was read further down rolls back to its beginning on the way home. */
export function rollBack(words, ms = 340) {
  const read = words?.scrollTop ?? 0;
  if (!read) return;
  const roll = glide(read, 0, ms);
  const begun = performance.now();
  const turn = () => {
    const t = performance.now() - begun;
    words.scrollTop = roll(t).at;
    if (t < ms && words.isConnected) requestAnimationFrame(turn);
  };
  requestAnimationFrame(turn);
}
/** Its place in the page, for going home: brought out from under the bars, but only while nobody can see the page move. */
export function homeOf(origin, node) {
  const veil = node.closest(".mail-reveal")?.querySelector(".mail-reveal__veil");
  const hidden = veil && Number(getComputedStyle(veil).opacity) > 0.95;
  return again(origin, hidden ? atRest(node.closest(".mail-reveal__stage")) : null);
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
    /** It was moving already: on with it at once, without standing still for the frame an animation takes to start. */
    goOn: () => all.forEach((a) => { a.currentTime = 1000 / 60; }),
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
