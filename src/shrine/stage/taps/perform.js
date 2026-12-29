// What a thing does when it's pressed: a little performance of its own, drawn pose by pose. This is only the stage it
// happens on; the ideas are in the files beside it (one line for each: design/round-6/taps/beats.md).
//
// A show is written down like a flip book, all of it on one clock of `ms`:
//   put    a drawn pose, on the thing's own sheet of 96 by 120, unseen until its turn
//   on     when it is seen (at once, not faded: a drawn frame)       off   when a part of the thing itself is not
//   flip   several drawn frames one after the other                  fade  the soft way
//   move   how a pose, a part (`x-…`), a sheet (`#0`, counted from the back) or the whole thing (`it`) travels
//   wisp   something small that flies off
// Poses are in the page only while the show is on. Only transform and opacity move. Pressed again in the middle, the
// show goes on and a second, shorter idea joins in on the layer above it (`again`), from wherever that one is: never a
// jump. With Reduce Motion the best pose of it fades in softly, and out.
import { haptic } from "../../../lib/native.js";
import { play, still, turns } from "../items/motion.js";
import { glint, heart } from "./pen.js";

export const EASE = {
  soft: "ease-in-out",
  out: "cubic-bezier(.22, 1, .36, 1)",
  in: "cubic-bezier(.5, 0, .9, .5)",
  go: "cubic-bezier(.45, 0, .2, 1)",
  pop: "cubic-bezier(.34, 1.5, .64, 1)",
  line: "linear",
};
const NS = "http://www.w3.org/2000/svg";
const r2 = (v) => Math.round(v * 100) / 100;
const list = (names) => (Array.isArray(names) ? names : [names]);

/** A pose as a transform. `w`, `h`: what 1 is a percentage of (0: px). `pivot`: turn round this instead, from the element's own `origin`. */
function pose({ x = 0, y = 0, r = 0, s = 1, sx = s, sy = s, k = 0 }, { w, h, pivot = null, origin = [0, 0], base = "" }) {
  const move = (a, b) => (w ? `translate(${r2((a / w) * 100)}%, ${r2((b / h) * 100)}%)` : `translate(${r2(a)}px, ${r2(b)}px)`);
  const [px, py] = pivot ? [pivot[0] - origin[0], pivot[1] - origin[1]] : [0, 0];
  return `${base}${move(x + px, y + py)} rotate(${r}deg) skewX(${k}deg) scale(${r2(sx)}, ${r2(sy)})${pivot ? ` ${move(-px, -py)}` : ""}`;
}

/**
 * One show being put together. `root`: the thing; `home`: where its sheets are; `w`, `h`: the sheet's size in its own
 * units (0: the page's px, for what hangs on the board).
 */
class Stage {
  constructor({ root, home, whole, base = "", origin = [48, 60], w = 96, h = 120, ms, hung = false }) {
    Object.assign(this, { root, home, whole, base, origin, w, h, ms, hung });
    this.sheets = [...home.children].filter((node) => node.matches(".it-layer:not(.it-tag, .it-warmth)"));
    this.end = [...home.children].find((node) => node.matches(".it-warmth")) ?? null;
    this.drawn = new Map();
    this.seen = new Map(); // node: [[from, to], …], drawn or taken away
    this.tracks = [];
    this.runs = [];
  }
  find(name) {
    if (typeof name !== "string") return [name];
    if (name === "it") return [this.whole];
    if (name[0] === "#") return [this.sheets[Number(name.slice(1))]];
    if (this.drawn.has(name)) return [this.drawn.get(name)];
    return [...this.root.querySelectorAll(name.startsWith(".") ? name : `.${name}`)];
  }
  /** `under`, `over`: beside which part; `into`: inside which element (its own sheet then: `view`). `at`: the point it turns round. `box`: its place and size in px (the board). */
  put(name, inside, { at = null, under = null, over = null, into = null, view = null, box = null, z = null } = {}) {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", box || into ? "tp-sheet" : "it-layer tp-sheet");
    svg.setAttribute("viewBox", view ?? (box ? `0 0 ${box[2]} ${box[3]}` : "0 0 96 120"));
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = inside;
    svg.style.opacity = "0";
    if (box) svg.style.cssText = `position:absolute;place-self:start;max-width:none;left:${box[0]}px;top:${box[1]}px;width:${box[2]}px;height:${box[3]}px;overflow:visible;pointer-events:none;opacity:0${z === null ? "" : `;z-index:${z}`}`;
    if (into) svg.style.cssText = "position:absolute;inset:0;width:100%;height:100%;overflow:visible;opacity:0";
    const [vw, vh] = box ? [box[2], box[3]] : view ? view.split(" ").slice(2).map(Number) : [this.w || 96, this.h || 120];
    if (view) svg.tpSize = [vw, vh];
    if (at) svg.style.transformOrigin = `${r2((at[0] / vw) * 100)}% ${r2((at[1] / vh) * 100)}%`;
    if (into) this.find(into)[0]?.append(svg);
    else if (under) this.find(under)[0]?.before(svg);
    else if (over) this.find(over).at(-1)?.after(svg);
    else this.home.insertBefore(svg, this.end);
    if (!svg.isConnected) this.home.append(svg);
    this.drawn.set(name, svg);
    return this;
  }
  on(name, ...times) {
    for (const node of this.find(name)) if (node) this.seen.set(node, [...(this.seen.get(node) ?? []), ...times.flatMap((t, i) => (i % 2 ? [] : [[t, times[i + 1] ?? this.ms, 1]]))]);
    return this;
  }
  off(names, ...times) {
    for (const node of list(names).flatMap((name) => this.find(name))) if (node) this.seen.set(node, [...(this.seen.get(node) ?? []), ...times.flatMap((t, i) => (i % 2 ? [] : [[t, times[i + 1] ?? this.ms, 0]]))]);
    return this;
  }
  /** `flip(100, "a", 180, "b", 300, null)`: from 100 the pose a, from 180 b, from 300 none. */
  flip(...frames) {
    for (let i = 0; i < frames.length; i += 2) if (frames[i + 1]) this.on(frames[i + 1], frames[i], frames[i + 2] ?? this.ms);
    return this;
  }
  /** `[[ms, opacity], …]`. Before the first and after the last it is as it rests (a drawn pose: unseen). */
  fade(names, steps) {
    for (const node of list(names).flatMap((name) => this.find(name))) if (node) this.tracks.push({ node, fade: steps });
    return this;
  }
  /** `[[ms, { x, y, r, s, sx, sy }, ease], …]` in the sheet's units; `ease` is for the way to the next one. */
  move(names, steps, more = {}) {
    for (const node of list(names).flatMap((name) => this.find(name))) if (node) this.tracks.push({ node, move: steps, ...more });
    return this;
  }
  /** Small and light: it comes out of x, y and is gone at `by` from there. */
  wisp(name, inside, { x, y, by = [0, -20], from = 0, ms = 900, r = 0, s = 1, ...where }) {
    this.put(name, inside, { at: [x, y], ...where });
    const [dx, dy] = by;
    this.move(name, [[from, { s: 0.3 * s, y: 3 }, "out"], [from + ms * 0.26, { x: dx * 0.3, y: dy * 0.36, s: 1.12 * s, r: r * 0.4 }, "soft"], [from + ms, { x: dx, y: dy, s: 0.84 * s, r }]]);
    return this.fade(name, [[from, 0], [from + ms * 0.14, 1], [from + ms * 0.66, 1], [from + ms, 0]]);
  }
  /** It leaves the ground: the shadow under it thins, and is back when it lands. */
  air(from, to) {
    const shade = this.root.querySelector(".it-contact");
    if (shade && !this.hung) this.tracks.push({ node: shade, fade: [[from, 1], [from + 140, 0.25], [to - 120, 0.25], [to, 1]] });
    return this;
  }

  // ---------- the clock ----------
  roll() {
    const { ms } = this;
    const drawn = new Set(this.drawn.values());
    const run = (node, frames, more = {}) => {
      const one = node.animate(frames, { duration: ms, easing: "linear", ...more });
      this.runs.push(one);
    };
    for (const { node, move, fade, pivot = null, add = false } of this.tracks) {
      if (fade) {
        const rest = drawn.has(node) ? 0 : Number(getComputedStyle(node).opacity);
        const frames = fade.map(([t, o]) => ({ offset: Math.min(1, t / ms), opacity: o }));
        if (fade[0][0] > 0) frames.unshift({ offset: 0, opacity: rest }, { offset: fade[0][0] / ms, opacity: rest });
        if (fade.at(-1)[0] < ms) frames.push({ offset: fade.at(-1)[0] / ms, opacity: rest }, { offset: 1, opacity: rest });
        run(node, frames);
        continue;
      }
      const whole = node === this.whole;
      const sheet = node.matches("svg.it-layer") || whole;
      const [w, h] = node.tpSize ?? (this.w ? (sheet ? [this.w, this.h] : [100, 100]) : [0, 0]);
      const how = { w, h, pivot: pivot ?? (whole && this.w ? [48, 112] : null), origin: whole && this.w ? this.origin : this.originOf(node), base: whole ? this.base : "" };
      const say = (p) => pose(whole && this.hung ? { ...p, x: (p.x ?? 0) * 0.4, y: (p.y ?? 0) * 0.4 } : p, how);
      const rest = say({});
      const frames = move.map(([t, p, ease = "soft"]) => ({ offset: Math.min(1, t / ms), transform: say(p), easing: EASE[ease] ?? ease }));
      if (move[0][0] > 0) frames.unshift({ offset: 0, transform: drawn.has(node) ? frames[0].transform : rest, easing: "ease-in-out" });
      // (gone all the way round is home too: it doesn't have to go back)
      const { r = 0, ...left } = move.at(-1)[1];
      if (move.at(-1)[0] < ms) frames.push({ offset: 1, transform: drawn.has(node) || (r % 360 === 0 && !Object.keys(left).length) ? frames.at(-1).transform : rest });
      // (one of its quiet stories may be going on: from where that is)
      if (node.itemPlays?.playState === "running") {
        if (!drawn.has(node) && !whole) frames[0].transform = getComputedStyle(node).transform;
        node.itemPlays.cancel();
      }
      // (`add`: on top of how it's turning already)
      run(node, frames, add ? { composite: "add" } : {});
    }
    for (const [node, times] of this.seen) {
      const rest = drawn.has(node) ? 0 : Number(getComputedStyle(node).opacity);
      const frames = [{ offset: 0, opacity: rest }];
      for (const [from, to, o] of [...times].sort((a, b) => a[0] - b[0])) {
        const [a, b] = [Math.min(1, from / ms), Math.min(1, to / ms)];
        frames.push({ offset: a, opacity: rest }, { offset: a, opacity: o }, { offset: b, opacity: o }, { offset: b, opacity: rest });
      }
      frames.push({ offset: 1, opacity: rest });
      run(node, frames);
    }
    return this;
  }
  originOf(node) {
    if (!this.w && !node.tpSize) return getComputedStyle(node).transformOrigin.split(" ").map(parseFloat);
    const [w, h] = node.tpSize ?? [this.w, this.h];
    if (!node.style?.transformOrigin || !w) return [w / 2, h / 2];
    const [x, y] = node.style.transformOrigin.split(" ").map(parseFloat);
    return [(x * w) / 100, (y * h) / 100];
  }
  hold(t) {
    for (const run of this.runs) {
      run.pause();
      run.currentTime = Math.min(t, this.ms - 0.01);
    }
    return this;
  }
  clear() {
    this.runs.forEach((run) => run.cancel());
    this.drawn.forEach((node) => node.remove());
  }
}

// ---------- the ledge's things ----------

const SHOWS = {};
/** Every file of ideas adds its own: `{ bunny: { ms, peak, play(s, it), again } }`. */
export const add = (shows) => Object.assign(SHOWS, shows);
export const showOf = (name) => SHOWS[name] ?? null;

const thingIn = (node) => (node?.matches?.(".it") ? node : [...(node?.querySelectorAll?.(".it") ?? [])].find((it) => it.offsetParent) ?? null);
export const nameOf = (it) => (it.dataset.kind === "candle" ? `${it.dataset.lit ? "" : "out-"}candle-${it.dataset.candle ?? "cream"}` : it.dataset.kind);

const playing = new WeakMap();
/** Whether the thing in `node` is in the middle of its show (its quiet stories wait). */
export const performing = (node) => playing.has(thingIn(node) ?? node);

function stageFor(it, show) {
  const home = it.querySelector(":scope > .it-hung") ?? it;
  const hung = home !== it;
  return new Stage({ root: it, home, whole: home, base: hung ? `${home.style.transform} ` : "", origin: hung ? [0, 0] : [48, 60], ms: show.ms, hung });
}

/** For the lab: `it` as it is `t` ms into its show, held still. */
export function holdAt(it, t, name = nameOf(it)) {
  const show = SHOWS[name];
  if (!show) return null;
  const stage = stageFor(it, show);
  if (it.querySelector(".it-warmth")) stage.fade(".it-warmth", [[0, 0], [show.ms, 0]]);
  show.play(stage, it);
  return stage.roll().hold(t);
}

/** With Reduce Motion: its best pose, softly there and softly gone. */
function softly(node, make, peak) {
  const twin = node.cloneNode(true);
  twin.style.cssText += ";position:absolute;inset:0;opacity:0";
  twin.removeAttribute("data-pin");
  node.after(twin);
  const stage = make(twin).roll().hold(peak);
  const by = { duration: 1700, easing: "linear" };
  node.animate([{ opacity: 1 }, { opacity: 1, offset: 0.12 }, { opacity: 0, offset: 0.24 }, { opacity: 0, offset: 0.76 }, { opacity: 1, offset: 0.88 }, { opacity: 1 }], by);
  return twin.animate([{ opacity: 0 }, { opacity: 1, offset: 0.16 }, { opacity: 1, offset: 0.84 }, { opacity: 0 }], by).finished.catch(() => {}).then(() => {
    stage.clear();
    twin.remove();
  });
}

const buzz = (times = []) => times.map((t) => setTimeout(() => haptic("light"), t));

/**
 * The thing in `node` performs. Says `{ ms, card }`: how long it takes, and when the card with its words may come
 * without covering the best of it; null when nothing here knows it. `again`: it was already at it.
 */
export function perform(node) {
  const it = thingIn(node);
  const show = it && SHOWS[nameOf(it)];
  if (!show || typeof it.animate !== "function") return null;
  const { ms, peak = ms * 0.5, card = Math.min(ms * 0.72, peak + 420) } = show;
  if (playing.has(it)) {
    if (!still()) encore(it, show);
    return { ms: 0, card: 0, again: true };
  }
  if (still()) {
    playing.set(it, true);
    softly(it, (twin) => {
      const stage = stageFor(twin, show);
      show.play(stage, twin);
      return stage;
    }, peak).then(() => playing.delete(it));
    return { ms: 1700, card: 500 };
  }
  const stage = stageFor(it, show);
  playing.set(it, stage);
  // the light of a candle beside it is drawn on its outline: while that changes it steps back
  if (it.querySelector(".it-warmth")) stage.fade(".it-warmth", [[0, 1], [130, 0], [ms - 160, 0], [ms, 1]]);
  show.play(stage, it);
  stage.roll();
  const timers = buzz(show.buzz ?? [peak]);
  Promise.all(stage.runs.map((run) => run.finished)).catch(() => timers.forEach(clearTimeout)).then(() => {
    stage.clear();
    if (playing.get(it) === stage) playing.delete(it);
  });
  return { ms, card };
}

// ---------- pressed again ----------
const at = (frames) => frames.map(([offset, transform, easing = "ease-in-out"]) => ({ offset, transform, easing }));
/** How the whole thing gives when it's pressed in the middle of its show: on the layer around it, so nothing collides. */
const GIVES = {
  hop: [at([[0, "none"], [0.16, "scale(1.05, .93)"], [0.46, "translateY(-9%) scale(.98, 1.03)", "ease-in"], [0.74, "scale(1.04, .95)"], [1, "none"]]), 460],
  squash: [at([[0, "none"], [0.22, "scale(1.07, .9)"], [0.54, "scale(.97, 1.05)"], [0.78, "scale(1.02, .985)"], [1, "none"]]), 480],
  sway: [turns([0, 5, -3.6, 2, 0]), 620],
  shiver: [turns([0, -3, 3, -2.4, 1.6, 0]), 380],
  tip: [turns([0, -7, 3, -1, 0]), 560],
  beat: [at([[0, "none"], [0.28, "scale(1.09)"], [0.56, "scale(.98)"], [1, "none"]]), 420],
};
const WISPS = { heart: () => heart(12, 12, 15), glint: () => glint(12, 12, 9) };
/** `again: ["hop", drawing, [x, y]]`: how it gives, and what flies off, from where on its sheet. */
function encore(it, { again = ["squash"] }) {
  const [how, what = null, [x, y] = [70, 40]] = again;
  const act = it.closest(".ledge-thing__act, .frame-gift__act") ?? it.parentElement;
  play(act, ...((frames, duration) => [frames, { duration }])(...GIVES[how]));
  haptic("light");
  const up = it.tpUp ?? 0;
  if (!what || up > 2) return;
  it.tpUp = up + 1;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = typeof what === "function" ? what() : (WISPS[what]?.() ?? what);
  svg.style.cssText = `position:absolute;left:${r2(((x - 12) / 96) * 100)}%;top:${r2(((y - 12) / 120) * 100)}%;width:25%;height:20%;overflow:visible;pointer-events:none`;
  it.append(svg);
  const side = [7, -9, 14][up];
  svg
    .animate([{ opacity: 0, transform: "scale(.3)" }, { opacity: 1, transform: `translate(${side * 2}%, -40%) scale(1.1)`, offset: 0.3 }, { opacity: 1, transform: `translate(${side * 4}%, -84%) scale(1)`, offset: 0.65 }, { opacity: 0, transform: `translate(${side * 5}%, -130%) scale(.85)` }], { duration: 820, easing: "ease-out" })
    .finished.catch(() => {})
    .then(() => {
      svg.remove();
      it.tpUp -= 1;
    });
}

// ---------- what hangs on the board: the page's own px ----------
/** Pressed in the middle: something small flies off (three at most), and what goes on goes on. */
function more(root, inside, [x, y]) {
  const up = root.tpUp ?? 0;
  haptic("light");
  if (up > 2 || still()) return;
  root.tpUp = up + 1;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = inside;
  svg.style.cssText = `position:absolute;left:${x - 12}px;top:${y - 12}px;width:24px;height:24px;overflow:visible;pointer-events:none;z-index:4`;
  root.append(svg);
  const side = [9, -11, 17][up];
  svg.animate([{ opacity: 0, transform: "scale(.3)" }, { opacity: 1, transform: `translate(${side * 0.4}px, -12px) scale(1.1)`, offset: 0.3 }, { opacity: 1, transform: `translate(${side * 0.8}px, -24px)`, offset: 0.65 }, { opacity: 0, transform: `translate(${side}px, -36px) scale(.85)` }], { duration: 820, easing: "ease-out" }).finished.catch(() => {}).then(() => {
    svg.remove();
    root.tpUp -= 1;
  });
}

/** `root` performs. `calm`: the moment that fades in and out with Reduce Motion. `again`: what flies off when it's pressed in the middle, and from where. */
export function performOn(root, { ms, peak = ms * 0.5, calm = peak, buzz: times = [peak], again = [heart(12, 12, 14), [(root?.offsetWidth ?? 0) / 2, 12]], play: put }) {
  if (!root || typeof root.animate !== "function") return Promise.resolve(false);
  if (playing.has(root)) return more(root, ...again), Promise.resolve(false);
  const make = (node) => {
    const stage = new Stage({ root: node, home: node, whole: node, origin: [0, 0], w: 0, h: 0, ms });
    put(stage, node);
    return stage;
  };
  if (still()) {
    playing.set(root, true);
    const stage = make(root);
    // (only what is drawn on it comes and goes: the card itself stays)
    const mine = new Set(stage.drawn.values());
    stage.tracks = stage.tracks.filter(({ node }) => mine.has(node));
    for (const node of [...stage.seen.keys()]) if (!mine.has(node)) stage.seen.delete(node);
    stage.roll().hold(calm);
    return Promise.all([...stage.drawn.values()].map((node) => node.animate([{ opacity: 0 }, { opacity: getComputedStyle(node).opacity, offset: 0.2 }, { opacity: getComputedStyle(node).opacity, offset: 0.8 }, { opacity: 0 }], { duration: 1500 }).finished.catch(() => {}))).then(() => {
      stage.clear();
      playing.delete(root);
      return true;
    });
  }
  const stage = make(root);
  playing.set(root, stage);
  stage.roll();
  const timers = buzz(times);
  return Promise.all(stage.runs.map((run) => run.finished)).then(() => true, () => (timers.forEach(clearTimeout), false)).then((done) => {
    stage.clear();
    playing.delete(root);
    return done;
  });
}
