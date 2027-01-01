// Everything one sees moves, all of it, together and all the time (round 13; the turns of round 11 were for an old iPad and
// made an iPhone look half asleep). Nothing here holds anything back on a phone that keeps up: what's off the screen rests by
// itself (rest.js, resting.js), what's cheap costs nothing.
//
// This is the net under it. Now and then, while nobody touches the page, it watches a second and a half of frames. Only when the page
// itself can't finish them in time, again and again, do the dear ornaments (those that move inside an <svg>, which iOS draws anew
// each frame) go by turns, on that page: first half of them at once, then two. Each stops where it rests anyway, never halfway.

/** One ornament each: it moves or stands as a whole. (Anything else inside an <svg>: the svg.) */
const ORNAMENT = ".app-tabs__icon, .jar, .wscene, .flame, .us-face, .us-mbat, .us-link__kn, .cr, .it-tag";
/** Never held while they're like this. */
const NOT_NOW = '[data-pose="walk"], [data-pose="happy"], [data-pose="wave"], [data-act], [data-acts]';
const LOOK = 900; // while there are turns: how often it looks whose it is
const FIRST = 9000; // the first watch, and …
const EVERY = 20_000; // … from one to the next
const LASTING = 3; // so many watches in a row, before anything is done
const LONGEST = 6000; // a turn

const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1] ?? 0;
/** Can't the page keep up? `gaps`: ms from frame to frame, `work`: ms the page itself needed for each. Pure.
 * (Late frames alone say nothing: iOS shows thirty a second when it saves the battery, and then the page has time left.) */
export const tooMuch = (gaps, work) => gaps.length > 8 && gaps.filter((gap) => gap > 27).length > gaps.length / 3 && middle(work) > 11;
/** How many of `n` move at once. Pure. */
export const atOnce = (level, n) => (level <= 0 ? n : level === 1 ? Math.ceil(n / 2) : 2);

const same = (a, b) => Object.keys({ ...a, ...b }).every((key) => /^(offset|computedOffset|easing|composite)$/.test(key) || a[key] === b[key]);

/** When it moves within one round, as parts of it: [[from, to], …]; all of it if it never holds still. Pure. */
export function movesOf(frames) {
  const parts = [];
  for (let i = 1; i < frames.length; i += 1) {
    const [a, b] = [frames[i - 1], frames[i]];
    if (same(a, b)) continue;
    const [from, to] = [a.computedOffset ?? a.offset, b.computedOffset ?? b.offset];
    if (parts.length && from - parts.at(-1)[1] < 0.02) parts.at(-1)[1] = to;
    else parts.push([from, to]);
  }
  return parts.length ? parts : [[0, 1]];
}

/** How long until it stands still by itself, `at` (0–1) of a round of `ms`. Pure. */
export function untilRest(parts, at, ms) {
  const now = parts.find(([from, to]) => at > from + 0.002 && at < to - 0.002);
  return now ? (now[1] - at) * ms : 0;
}

const known = new WeakMap(); // an animation → { parts, ms, delay }, or null when it isn't an endless one
function factsOf(motion) {
  if (known.has(motion)) return known.get(motion);
  const time = motion.effect?.getComputedTiming?.();
  // (There and back is one round.)
  const twice = /alternate/.test(time?.direction);
  const facts = time?.iterations === Infinity && time.duration > 0 ? { ms: time.duration * (twice ? 2 : 1), parts: twice ? [[0, 1]] : movesOf(motion.effect.getKeyframes()), delay: time.delay || 0 } : null;
  known.set(motion, facts);
  return facts;
}
const placeOf = (motion, { ms, delay }) => {
  const on = (motion.currentTime ?? 0) - delay;
  return on < 0 ? 0 : (on % ms) / ms;
};

export function startTurns(root = document) {
  if (typeof root.getAnimations !== "function" || typeof requestAnimationFrame !== "function") return () => {};
  const levels = new Map(); // a page's address → how many steps down
  const held = new Set(); // animations that stand because of us
  const ending = new WeakSet(); // … and those that stand as soon as their movement is over
  const moving = new Map(); // an ornament → when its turn is over
  const last = new WeakMap(); // … and when its last one was
  const timers = new Set();
  let [bad, touched, every, stopped] = [0, 0, 0, false];
  const later = (go, ms) => {
    const timer = setTimeout(() => (timers.delete(timer), go()), ms);
    timers.add(timer);
  };
  const quiet = () => !document.hidden && performance.now() - touched > 1500 && !("glide" in document.documentElement.dataset);
  const here = () => location.pathname;

  // ---------- the watch ----------
  function watch() {
    if (stopped) return;
    if (!quiet()) return later(watch, 3000);
    const [gaps, work, page, from] = [[], [], here(), performance.now()];
    let before = 0;
    const bell = new MessageChannel(); // (it rings when the frame is drawn: what lies between is the page's own work)
    let began = 0;
    bell.port1.onmessage = () => work.push(performance.now() - began);
    const frame = () => {
      began = performance.now();
      if (before) gaps.push(began - before);
      before = began;
      if (began - from < 1500 && !stopped) {
        bell.port2.postMessage(0);
        return requestAnimationFrame(frame);
      }
      bell.port1.close();
      if (quiet() && page === here()) judge(tooMuch(gaps, work), page);
      later(watch, EVERY);
    };
    requestAnimationFrame(frame);
  }
  function judge(late, page) {
    bad = late ? bad + 1 : 0;
    if (bad < LASTING) return;
    bad = 0;
    levels.set(page, Math.min(2, (levels.get(page) ?? 0) + 1));
    every ||= setInterval(turns, LOOK);
  }

  // ---------- the turns ----------
  const letGo = () => {
    const back = [...held].filter((motion) => motion.playState === "paused" && motion.effect?.target?.isConnected && !motion.effect.target.closest("[data-resting]"));
    held.clear();
    moving.clear();
    back.forEach((motion) => motion.play());
  };
  function turns() {
    if (document.hidden) return;
    const level = levels.get(here()) ?? 0;
    if (!level) return void (held.size && letGo());
    const now = performance.now();
    const there = new Map(); // ornament → its endless animations
    for (const motion of root.getAnimations()) {
      const node = motion.effect?.target;
      if (!motion.animationName || !(node instanceof SVGElement) || node.tagName === "svg" || !factsOf(motion)) continue;
      const one = node.closest(ORNAMENT) ?? node.ownerSVGElement;
      if (one.matches(NOT_NOW) || one.closest("[data-resting], [data-covered]")) continue;
      if (there.has(one)) there.get(one).push(motion);
      else there.set(one, [motion]);
    }
    // Every question first, then every change: an answer after a change costs the whole page's styles.
    const jobs = [];
    for (const [one, until] of moving) if (!there.has(one) || now > until) (moving.delete(one), last.set(one, now));
    const next = [...there.keys()].filter((one) => !moving.has(one)).sort((a, b) => (last.get(a) ?? 0) - (last.get(b) ?? 0));
    for (const one of next.slice(0, Math.max(0, atOnce(level, there.size) - moving.size))) {
      moving.set(one, now + Math.min(LONGEST, Math.max(2600, ...there.get(one).map((motion) => factsOf(motion).ms))));
      for (const motion of there.get(one)) if (held.delete(motion)) jobs.push(() => motion.play());
    }
    for (const [one, motions] of there) if (!moving.has(one)) for (const motion of motions) if (motion.playState === "running" && !ending.has(motion)) jobs.push(() => settle(one, motion));
    jobs.forEach((job) => job());
  }
  /** It goes on to where it rests, and stands there. */
  function settle(one, motion) {
    const facts = factsOf(motion);
    ending.add(motion);
    later(() => {
      ending.delete(motion);
      if (moving.has(one) || motion.playState !== "running" || one.matches(NOT_NOW)) return;
      held.add(motion);
      motion.pause();
    }, untilRest(facts.parts, placeOf(motion, facts), facts.ms));
  }

  const touch = () => (touched = performance.now());
  addEventListener("pointerdown", touch, { capture: true, passive: true });
  addEventListener("scroll", touch, { capture: true, passive: true });
  later(watch, FIRST);
  return () => {
    stopped = true;
    clearInterval(every);
    timers.forEach(clearTimeout);
    letGo();
    removeEventListener("pointerdown", touch, { capture: true });
    removeEventListener("scroll", touch, { capture: true });
  };
}
