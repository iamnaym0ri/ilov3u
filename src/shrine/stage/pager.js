// Turning from one shrine to the other. Both are on the page, side by side, each with its own backdrop; a
// finger moves them one to one, and when it lets go they settle with a spring, by how fast and how far it
// went. The switch at the top moves in step. Everything is written straight to the nodes (transform and
// opacity), and the way home is worked out ahead and handed to the browser, so nothing React does on the way
// can hold it up. Caught in the air, it goes on from under the finger.
//
// The direction is decided once, early (8 px): sideways turns the page, anything else is the page's own scroll.
// A strip that can still scroll sideways keeps its finger, and so does a portrait that is held (Stage.jsx).
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { haptic } from "../../lib/native.js";

/** Left to right: the one you make, then your own. */
export const SHRINES = ["theirs", "mine"];
const indexOf = (which) => Math.max(0, SHRINES.indexOf(which));

const DECIDE = 8; // px before the direction counts
const READY = 3; // px sideways, and the other shrine is made ready
const STIFF = 15; // the spring's pace, per second (it never swings past more than the hand's own speed takes it)
const FLICK = 0.32; // px per ms: faster than this, and the direction decides alone
const STEP = 16;

const still = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.littleMotion === "off";
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

/** A pull past the end: it gives, less and less. `over` and the answer in shares of the width. */
export const rubber = (over) => Math.sign(over) * (1 - 1 / (Math.abs(over) * 0.55 + 1));

/** A critically damped spring from `from` (moving at `speed` a second) to `to`: where it is after `t` seconds. */
export function springAt({ from, to, speed }, t) {
  const c1 = from - to;
  const c2 = speed + STIFF * c1;
  return to + (c1 + c2 * t) * Math.exp(-STIFF * t);
}
/** How long until it stands, in ms. */
export function springTime(spring) {
  let ms = 160;
  while (ms < 1100 && Math.abs(springAt(spring, ms / 1000) - spring.to) > 0.0012) ms += STEP;
  return ms + STEP;
}

/** Can this node, or one it's in, still scroll sideways the way the finger goes? */
function stripUnder(target, root, dx) {
  for (let node = target; node && node !== root; node = node.parentElement) {
    if (node.scrollWidth <= node.clientWidth + 2) continue;
    if (!/auto|scroll/.test(getComputedStyle(node).overflowX)) continue;
    if (dx < 0 ? node.scrollLeft + node.clientWidth < node.scrollWidth - 1 : node.scrollLeft > 1) return true;
  }
  return false;
}

/**
 * `root`: the node with both shrines in it. `whose`: the one the page scrolls by. `onFront(which)`: the middle is
 * passed, this one is in front now (its song, its colours on the bars). `onSettle(which, y)`: it stands: draw it as
 * the page's own at once, scrolled to `y`. Returns `go(which)`: the same move from a tap on the switch.
 */
export function usePager({ root, whose, enabled = true, onFront, onSettle }) {
  const calls = useRef({});
  calls.current = { onFront, onSettle, enabled };
  const p = useRef({ at: indexOf(whose), home: indexOf(whose), front: indexOf(whose), scroll: [0, 0], run: null, moving: false, moved: new Set() });

  // ---------- where everything is for a given place between the two (0 to 1, a little past at the ends) ----------
  const parts = useCallback(() => {
    const box = root.current;
    if (!box) return [];
    const s = p.current;
    const w = box.clientWidth;
    const base = window.scrollY;
    const inside = (at) => clamp(at, 0, 1);
    const eased = (at) => inside(at) * inside(at) * (3 - 2 * inside(at));
    const list = [];
    SHRINES.forEach((which, i) => {
      const page = box.querySelector(`:scope > [data-page="${which}"]`);
      if (!page) return;
      const down = i === s.home ? 0 : base - s.scroll[i];
      const body = page.querySelector(":scope > .shrine-page");
      list.push([body, (at) => ({ transform: `translate3d(${((i - at) * w).toFixed(2)}px, ${down}px, 0)` })]);
      // (the walls stop at the ends: only what hangs on them gives)
      for (const layer of page.querySelectorAll(":scope > :is(.shrine-back, .shrine-front)")) list.push([layer, (at) => ({ transform: `translate3d(${((i - inside(at)) * w).toFixed(2)}px, 0, 0)` })]);
    });
    // (the row at the top comes in from just above the screen, however far down either page is)
    const [here, there] = [base, s.scroll[1 - s.home]].map((y) => Math.min(y, 60));
    const away = base > 60 ? base - 60 : 0;
    const bothUp = base < 48 && there < 48;
    const bar = box.querySelector(":scope > .shrine-top");
    const gone = (at) => Math.abs(inside(at) - s.home);
    if (bar) list.push([bar, (at) => ({ transform: `translate3d(0, ${(away + (here - there) * gone(at)).toFixed(2)}px, 0)` })]);
    const thumb = box.querySelector(".shrine-switch__thumb");
    if (thumb) list.push([thumb, (at) => ({ transform: `translate3d(${(clamp(at, -0.06, 1.06) * 100).toFixed(2)}%, 0, 0)` })]);
    box.querySelectorAll(".shrine-switch__on").forEach((label, i) => list.push([label, (at) => ({ opacity: 1 - eased(Math.abs(inside(at) - i)) })]));
    box.querySelectorAll("[data-only]").forEach((node) => {
      const i = indexOf(node.dataset.only);
      list.push([node, (at) => ({ opacity: clamp(1 - Math.abs(inside(at) - i) * 2.2, 0, 1), transform: `scale(${(1 - 0.14 * clamp(Math.abs(inside(at) - i) * 2.2, 0, 1)).toFixed(3)})` })]);
    });
    const thread = box.querySelector(":scope > .shrine-thread");
    if (thread) list.push([thread, (at) => ({ transform: `translate3d(${(-at * w).toFixed(2)}px, ${((here - there) * gone(at)).toFixed(2)}px, 0)`, opacity: bothUp ? clamp(Math.min(inside(at), 1 - inside(at)) * 9, 0, 1) : 0 })]);
    const all = list.filter(([node]) => node);
    for (const [node] of all) s.moved.add(node);
    return all;
  }, [root]);

  const front = useCallback((at) => {
    const s = p.current;
    // (a hair's breadth either side of the middle, so it can't flutter)
    const next = s.front === 0 ? (at > 0.52 ? 1 : 0) : at < 0.48 ? 0 : 1;
    if (next === s.front) return;
    s.front = next;
    calls.current.onFront?.(SHRINES[next]);
  }, []);

  const put = useCallback(
    (at) => {
      p.current.at = at;
      for (const [node, look] of parts()) Object.assign(node.style, look(at));
      front(at);
    },
    [parts, front],
  );

  /**
   * The other shrine is made ready the moment a finger goes sideways: before anything has to move. Never on the touch
   * itself: when something comes into view between a touch and its click, iOS takes the touch for a hover and there is no
   * click (round 6: the first press on a gift did nothing).
   */
  const wake = useCallback(() => root.current?.toggleAttribute("data-near", true), [root]);

  const begin = useCallback(() => {
    const s = p.current;
    if (s.moving) return;
    s.moving = true;
    const box = root.current;
    const other = box.querySelector(`:scope > [data-page="${SHRINES[1 - s.home]}"] > .shrine-page`);
    const foot = document.documentElement.scrollHeight - box.querySelector(`:scope > [data-page="${SHRINES[s.home]}"] > .shrine-page`).offsetHeight;
    if (other) s.scroll[1 - s.home] = clamp(s.scroll[1 - s.home], 0, Math.max(0, other.offsetHeight + foot - window.innerHeight));
    joinThread(box);
    box.toggleAttribute("data-near", true);
    box.toggleAttribute("data-moving", true);
    document.documentElement.toggleAttribute("data-shrine-turning", true);
  }, [root]);

  /** Everything where it belongs at rest: no transform on the one in front, so its own fixed layers are the screen's. */
  const rest = useCallback(() => {
    const s = p.current;
    s.run?.stop();
    s.run = null;
    s.moving = false;
    const box = root.current;
    if (!box) return;
    // (Only what was moved, and nothing is measured: this runs each time the shrine comes back.)
    for (const node of s.moved) {
      node.style.transform = "";
      node.style.opacity = "";
    }
    s.moved.clear();
    box.removeAttribute("data-moving");
    box.removeAttribute("data-near");
    document.documentElement.removeAttribute("data-shrine-turning");
  }, [root]);

  const settle = useCallback(
    (to, speed = 0) => {
      const s = p.current;
      begin();
      s.run?.stop();
      const spring = { from: s.at, to, speed };
      const ms = springTime(spring);
      const list = parts();
      const times = Array.from({ length: Math.ceil(ms / STEP) + 1 }, (_, i) => Math.min(ms, i * STEP));
      const places = times.map((t) => (t >= ms ? to : springAt(spring, t / 1000)));
      const runs = list.map(([node, look]) => node.animate(places.map((at, i) => ({ ...look(at), offset: times[i] / ms })), { duration: ms, fill: "both" }));
      const clock = runs[0];
      const began = performance.now();
      const now = () => Number(clock?.currentTime ?? performance.now() - began);
      let live = true;
      const pass = places.findIndex((at) => (s.front === 0 ? at > 0.52 : at < 0.48));
      const middle = pass >= 0 ? setTimeout(() => live && front(places[pass]), times[pass]) : 0;
      s.run = {
        at: () => springAt(spring, now() / 1000),
        speed: () => (springAt(spring, now() / 1000 + 0.008) - springAt(spring, now() / 1000)) / 0.008,
        stop() {
          live = false;
          clearTimeout(middle);
          runs.forEach((run) => run.cancel());
        },
      };
      clock?.finished.then(
        () => {
          if (!live) return;
          // it stands: written down before the browser's own copy lets go, then the page is the other's
          for (const [node, look] of list) Object.assign(node.style, look(to));
          s.at = to;
          s.run.stop();
          s.run = null;
          front(to);
          if (to === s.home) return rest();
          s.scroll[s.home] = window.scrollY;
          calls.current.onSettle?.(SHRINES[to], s.scroll[to]);
        },
        () => {},
      );
    },
    [begin, parts, front, rest],
  );

  // Another one stands (a settled turn, a notification's link): it's in the page's own flow now.
  useLayoutEffect(() => {
    const s = p.current;
    const i = indexOf(whose);
    s.home = i;
    s.at = i;
    if (s.front !== i) {
      s.front = i;
      calls.current.onFront?.(SHRINES[i]);
    }
    rest();
  }, [whose, rest]);
  useEffect(() => () => rest(), [rest]);

  useEffect(() => {
    const box = root.current;
    if (!box) return undefined;
    let d = null;
    const start = (event) => {
      const html = document.documentElement.classList;
      const busy = html.contains("edit-sheet-open") || html.contains("item-placing") || html.contains("leave-open");
      if (d || busy || !calls.current.enabled || event.touches.length !== 1 || event.target.closest?.("input, textarea, select, [contenteditable], [role=dialog], [data-no-turn]")) {
        if (event.touches.length > 1 && d?.on) end();
        d = null;
        return;
      }
      const { clientX: x, clientY: y } = event.touches[0];
      d = { x, y, from: 0, on: false, trail: [], target: event.target };
      const s = p.current;
      if (s.run) {
        // caught on its way
        const at = s.run.at();
        s.run.stop();
        s.run = null;
        put(at);
        Object.assign(d, { on: true, from: at });
      }
    };
    const move = (event) => {
      if (!d) return;
      const { clientX: x, clientY: y } = event.touches[0];
      if (!d.on) {
        const dx = x - d.x;
        const dy = y - d.y;
        if (Math.hypot(dx, dy) < DECIDE) {
          if (Math.abs(dx) > READY && Math.abs(dx) > Math.abs(dy) && !still()) wake();
          return;
        }
        if (Math.abs(dx) < Math.abs(dy) * 1.15 || d.target.closest?.("[data-held]") || stripUnder(d.target, box, dx)) {
          d = null;
          if (!p.current.moving) box.removeAttribute("data-near");
          return;
        }
        Object.assign(d, { on: true, x, y, from: p.current.at });
        // "pull to refresh" listens on the window: it lets go now
        window.dispatchEvent(new Event("touchcancel"));
        if (!still()) begin();
      }
      if (event.cancelable) event.preventDefault();
      event.stopPropagation();
      const w = box.clientWidth;
      const raw = d.from - (x - d.x) / w;
      const at = raw < 0 ? rubber(raw) : raw > 1 ? 1 + rubber(raw - 1) : raw;
      d.trail.push([event.timeStamp, x]);
      while (d.trail.length > 2 && event.timeStamp - d.trail[0][0] > 90) d.trail.shift();
      d.at = at;
      if (still()) return;
      if (!d.frame) {
        const hold = d;
        hold.frame = requestAnimationFrame(() => {
          hold.frame = 0;
          if (d === hold) put(hold.at);
        });
      }
    };
    const end = () => {
      const last = d;
      d = null;
      if (!last?.on) {
        if (last && !p.current.moving) box.removeAttribute("data-near");
        return;
      }
      cancelAnimationFrame(last.frame);
      const s = p.current;
      const w = box.clientWidth;
      const at = last.at ?? last.from;
      const [[t0, x0] = [0, 0], [t1, x1] = [0, 0]] = [last.trail[0], last.trail.at(-1)];
      const speed = t1 > t0 ? -(x1 - x0) / (t1 - t0) : 0; // px per ms, forward is up
      const to = Math.abs(speed) > FLICK ? (speed > 0 ? 1 : 0) : Math.round(clamp(at, 0, 1));
      if (still()) return to === s.home ? undefined : plain(to);
      put(at);
      if (to !== s.home) haptic("selection");
      settle(to, clamp((speed * 1000) / w, -9, 9));
    };
    const plain = (to) => {
      p.current.scroll[p.current.home] = window.scrollY;
      calls.current.onSettle?.(SHRINES[to], 0);
    };
    box.addEventListener("touchstart", start, { passive: true });
    box.addEventListener("touchmove", move, { passive: false });
    box.addEventListener("touchend", end);
    box.addEventListener("touchcancel", end);
    return () => {
      box.removeEventListener("touchstart", start);
      box.removeEventListener("touchmove", move);
      box.removeEventListener("touchend", end);
      box.removeEventListener("touchcancel", end);
    };
  }, [root, begin, put, settle, wake]);

  return useCallback(
    (which) => {
      const s = p.current;
      const to = indexOf(which);
      if (!s.moving && to === s.home) return;
      // From the switch, the other one opens at its top.
      if (to !== s.home) s.scroll[to] = 0;
      if (still()) {
        s.scroll[s.home] = window.scrollY;
        calls.current.onSettle?.(which, 0);
        return;
      }
      const speed = s.run ? s.run.speed() : 0;
      if (s.run) s.at = s.run.at();
      // (one frame for the other to be there, then both go)
      begin();
      requestAnimationFrame(() => settle(to, speed));
    },
    [begin, settle],
  );
}

/** The red thread between the two names: from the heart that ends one to where the other begins. */
function joinThread(box) {
  const thread = box.querySelector(":scope > .shrine-thread");
  const [a, b] = SHRINES.map((which) => box.querySelector(`:scope > [data-page="${which}"] .shrine-name__swash`));
  if (!thread) return;
  if (!a || !b) return void (thread.style.display = "none");
  thread.style.display = "";
  const w = box.clientWidth;
  // Measured in the page's own flow, so it doesn't matter where either stands now.
  const put = (node) => {
    const body = node.closest(".shrine-page");
    const frame = body.getBoundingClientRect();
    const at = node.getBoundingClientRect();
    return { left: at.left - frame.left, top: at.top - frame.top, w: at.width, h: at.height };
  };
  const [from, to] = [put(a), put(b)];
  const x0 = from.left + from.w * (190 / 200);
  const y0 = from.top + from.h * (9 / 22);
  const x1 = w + to.left + to.w * (4 / 200);
  const y1 = to.top + to.h * (13 / 22);
  const wide = x1 - x0;
  const svg = thread.firstElementChild;
  thread.style.left = `${x0}px`;
  thread.style.top = `${y0 - 40}px`;
  svg.setAttribute("width", wide);
  svg.setAttribute("viewBox", `0 0 ${wide} 100`);
  // it hangs a little between them, and arrives the way the other line sets off
  svg.firstElementChild.setAttribute("d", `M0 40C${wide * 0.18} 62 ${wide * 0.34} 66 ${wide * 0.52} ${52 + (y1 - y0) * 0.6}S${wide - 38} ${40 + (y1 - y0) + 10} ${wide} ${40 + (y1 - y0)}`);
}
