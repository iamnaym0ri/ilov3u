// What of the whole road is drawn, and when (round 13). There may be sixty hills, each a few hundred little shapes: drawn in one
// go the page would stand still, and all of them laid out at once is more than a phone likes to carry along while it scrolls. So
//   · it opens with what can be seen, and nothing else;
//   · the rest is drawn in the quiet: nearest first, one after another, a few thousandths of a second in each picture of the
//     screen, and never while a film plays, the road moves or a finger is on it;
//   · only what's about to come into sight is drawn while it moves, well before it's there: nobody sees a hill appear;
//   · what's drawn and far away takes no room (`data-far`, roadPage.css): it's there again long before it's seen, already moving.
// A new light goes the same way: first where one looks, then hill by hill.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { viewerOpen } from "../../chat/viewer.js";
import { nextOf } from "./roadNext.js";

export { firstOnes } from "./roadNext.js";

const CLOSE = 160; // points off the screen: this one can't wait for another picture
const SLOT = 5; // so long at most in one picture of the screen (ms)
const STILL = 200; // the road has stood still so long

/** What's drawn, by name, and in which light. */
export function roadParts() {
  const [drawn, ears] = [new Map(), new Map()];
  const tell = (key) => ears.get(key)?.(drawn.get(key));
  return {
    look: null,
    has: (key) => drawn.has(key),
    of: (key) => drawn.get(key) ?? null,
    old(key) { return drawn.has(key) && drawn.get(key) !== this.look; },
    draw(key) { drawn.set(key, this.look), tell(key); },
    listen: (key, fn) => (ears.set(key, fn), () => ears.get(key) === fn && ears.delete(key)),
  };
}
/** The light a part of the road is drawn in; null: it isn't drawn yet. */
export function useDrawn(parts, key) {
  const [look, set] = useState(() => parts.of(key));
  useLayoutEffect(() => (set(parts.of(key)), parts.listen(key, set)), [parts, key]);
  return look;
}
/**
 * Draws the road as it's needed. `rows`: asked again when these change; `on`: it's open and its film is over. Returns
 * { hold(ms): nothing in the background for so long, show(key): this one has to be there now }.
 */
export function useRoadDraw({ parts, scroll, stage, rows, look, on }) {
  const now = useRef(null);
  now.current ??= { all: null, moved: 0, speed: 0, was: [0, 0], finger: false, until: 0, on: false, ask: () => {} };
  now.current.on = on;

  /** Where everything is, asked only when it may have changed. */
  const find = () => {
    const [node, state] = [scroll.current, now.current];
    if (state.all) return state.all;
    const by = node.scrollTop - node.getBoundingClientRect().top;
    return (state.all = [...stage.current.querySelectorAll("[data-key], [data-part]")].map((one) => {
      const box = one.getBoundingClientRect();
      return { node: one, key: one.dataset.key ?? one.dataset.part, top: box.top + by, foot: box.bottom + by, get drawn() { return parts.has(this.key); }, get old() { return parts.old(this.key); }, get far() { return this.node.hasAttribute("data-far"); } };
    }));
  };
  const seen = () => [scroll.current.scrollTop, scroll.current.scrollTop + scroll.current.offsetHeight];
  /** One thing. `at`: what's seen, asked before anything is changed (an answer after it costs the page's layout). */
  const step = (at, quiet) => {
    const all = find();
    const one = nextOf(all, ...at, quiet ? 0 : now.current.speed, quiet);
    if (!one) return null;
    const part = all.find((it) => it.key === one.key);
    // (Drawn while it takes no room: that's one half of the work. It's laid out in the next picture, the other half.)
    if (one.what === "draw") {
      if (!one.now && !part.drawn) part.node.toggleAttribute("data-far", true);
      flushSync(() => parts.draw(one.key));
      if (one.now) part.node.removeAttribute("data-far");
    } else part.node.toggleAttribute("data-far", one.what === "away");
    return one;
  };
  const urgent = () => {
    const [all, at] = [find(), seen()];
    now.current.speed = 0;
    for (let n = 0; n < 12 && nextOf(all, ...at, 0, false)?.now; n += 1) step(at, false);
  };

  // Another road, or another light: what's seen has it at once, before anybody sees the page.
  useLayoutEffect(() => {
    now.current.all = null;
    if (!now.current.on) return;
    urgent();
    now.current.ask();
  }, [rows, look]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!on) return undefined;
    const [node, state] = [scroll.current, now.current];
    let [frame, timer, open] = [0, 0, true];
    const pipe = new MessageChannel();
    const quiet = () => !state.finger && !document.hidden && performance.now() - state.moved > STILL && performance.now() > state.until && !viewerOpen();
    /** Right after a picture of the screen was made: what fits before the next one. */
    pipe.port1.onmessage = () => {
      if (!open) return;
      const [began, calm] = [performance.now(), quiet()];
      find();
      const at = seen();
      let one = null;
      // (The browser still lays out what came in: that's done before the next question.)
      // (What's nearly in sight, all of it; anything else as long as there's time.)
      do one = step(at, calm); while (one && (one.now && one.far < CLOSE || (one.what !== "lay" && performance.now() - began < SLOT / 2)));
      if (one) ask();
      else if (!calm) later();
    };
    const ask = () => (frame ||= requestAnimationFrame(() => ((frame = 0), pipe.port2.postMessage(0))));
    const later = () => (clearTimeout(timer), (timer = setTimeout(ask, 160)));
    state.ask = ask;
    const scrolled = () => {
      const [at, y] = [performance.now(), node.scrollTop];
      const [then, from] = state.was;
      if (at - then > 4) (state.speed = at - then > 120 ? 0 : (y - from) / (at - then)), (state.was = [at, y]);
      state.moved = at;
      ask();
    };
    const down = () => (state.finger = true);
    const up = (event) => event.touches.length || ((state.finger = false), later());
    node.addEventListener("scroll", scrolled, { passive: true });
    node.addEventListener("touchstart", down, { passive: true });
    for (const name of ["touchend", "touchcancel"]) node.addEventListener(name, up, { passive: true });
    const size = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => ((state.all = null), ask()));
    size?.observe(stage.current);
    timer = setTimeout(ask, 60);
    return () => {
      open = false;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      pipe.port1.close();
      size?.disconnect();
      state.ask = () => {};
      state.finger = false;
      node.removeEventListener("scroll", scrolled);
      node.removeEventListener("touchstart", down);
      for (const name of ["touchend", "touchcancel"]) node.removeEventListener(name, up);
    };
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps

  const hold = useCallback((ms) => (now.current.until = performance.now() + ms), []);
  const show = useCallback((key) => {
    if (!parts.has(key)) parts.draw(key);
    stage.current?.querySelector(`[data-key="${CSS.escape(key)}"]`)?.removeAttribute("data-far");
  }, [parts, stage]);
  return { hold, show };
}
