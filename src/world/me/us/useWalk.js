// How the two of them go along (round 3). One number says where they are: how far they have walked. Every strip of the
// land (road.jsx) and every step of theirs (critters.css) runs at its own share of the same speed, and when they slow
// down, stop or set off, all of it slows by the same factor in the same frame, so no foot ever slides on the ground.
//
// They stop at the things worth stopping for, do what's done there, and go on. Out of sight all of it stands still where
// it was, and it goes on from there: also when the page was away for a while. Round 4: the same walk can be shown in two
// places, one at a time (the card, and the whole road that opens out of it): the second goes on from the very step of the first.
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { still } from "../../../shared/edit/motion.js";
import { STOPS, STRIPS, VIEW, viewOf } from "./road.jsx";

export const SPEED = 24; // units of the land a second: a stroll
const EASE_MS = 620; // from standing to walking, and back
const PERIOD = STRIPS.near.period;
/** How far they get while they set off or slow down (the ease below, all of it added up). */
const EASED = (SPEED * EASE_MS) / 2 / 1000;
const ease = (t) => t * t * (3 - 2 * t);

const kept = new Map(); // where each road was left, and what they were doing: for as long as the app is open
const roadOf = (name) => kept.get(name) ?? kept.set(name, { far: null, phase: null, list: null, step: 0, last: null, doing: null }).get(name);

/** What is done at each stop, one after the other: [me, them, ms]. */
const DOINGS = {
  sign: [["stand", "stand", 700], ["stand", "wave", 2300], ["wave", "stand", 2300], ["stand", "stand", 500]],
  fire: [["stand", "stand", 600], ["sit", "sit", 7600], ["stand", "stand", 700]],
  swing: [["stand", "stand", 500], ["happy", "happy", 3200], ["stand", "stand", 500]],
  phone: [["stand", "stand", 600], ["wave", "wave", 2600], ["sit", "sit", 5200], ["stand", "stand", 600]],
};
const WALK = Object.freeze(["walk", "walk"]);
const STAND = Object.freeze(["stand", "stand"]);

/**
 * `root`: the scene; `name`: which road (each keeps its own place); `ready`: something that changes when strips come or
 * go; `zoom`: how large the land is drawn (road.jsx); `on`: false while the same road is shown somewhere else. Returns
 * `{ doing: [me, them], interrupt }`: what each of them does now, and a way to stop them for a moment.
 */
export function useWalk(root, name, ready = 0, zoom = 1, on = true) {
  const middle = VIEW / zoom / 2; // of what the scene shows
  const road = roadOf(name);
  const [doing, setDoing] = useState(() => (still() ? STAND : (road.doing ?? WALK)));
  const say = (next) => setDoing((road.doing = next));
  const now = useRef({ rate: 0, runs: [], timer: 0, frame: 0, awake: false });

  /** Every step they take is a CSS animation called cw-something. */
  const steps = useCallback(() => (root.current?.getAnimations?.({ subtree: true }) ?? []).filter((a) => a.animationName?.startsWith("cw-")), [root]);
  const pace = useCallback(
    (rate, legs) => {
      const s = now.current;
      s.rate = rate;
      for (const { run } of s.runs) run.playbackRate = rate;
      for (const run of legs) run.playbackRate = rate;
    },
    [],
  );
  const walked = () => {
    const near = now.current.runs.find((one) => one.k === 1);
    return near ? (Number(near.run.currentTime ?? 0) / 1000) * SPEED : (road.far ?? 0);
  };
  // (Each strip has its own speed built in: the same time for all of them is the same walk.)
  const place = useCallback((far) => {
    for (const { run } of now.current.runs) run.currentTime = (far / SPEED) * 1000;
  }, []);

  // ---------- the strips ----------
  useLayoutEffect(() => {
    const s = now.current;
    if (still()) {
      // Nothing moves: they stand by the signpost, where it's prettiest.
      for (const node of root.current.querySelectorAll("[data-strip]")) {
        const { period, k } = STRIPS[node.dataset.strip];
        node.style.transform = `translate3d(${-(((((STOPS[0].x - middle) * k) % period) / (period + viewOf(zoom))) * 100).toFixed(3)}%, 0, 0)`;
      }
      return undefined;
    }
    // (The first time today they come up to the signpost; it's five seconds away.)
    const far = (road.far ??= PERIOD + STOPS[0].x - middle - 128);
    s.runs = [...root.current.querySelectorAll("[data-strip]")].map((node) => {
      const { period, k } = STRIPS[node.dataset.strip];
      const run = node.animate([{ transform: "translate3d(0, 0, 0)" }, { transform: `translate3d(${(-period / (period + viewOf(zoom))) * 100}%, 0, 0)` }], { duration: (period / (SPEED * k)) * 1000, iterations: Infinity });
      run.pause();
      return { run, k };
    });
    place(far);
    if (s.awake) {
      pace(s.rate, []);
      if (s.rate) for (const { run } of s.runs) run.play();
    }
    return () => {
      if (s.awake) road.far = walked();
      for (const { run } of s.runs) run.cancel();
      s.runs = [];
    };
  }, [root, name, ready, zoom, place, pace]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- what comes next ----------
  const actions = useRef(null);
  actions.current ??= (() => {
    const s = now.current;
    const later = (fn, ms) => {
      clearTimeout(s.timer);
      s.timer = setTimeout(fn, ms);
    };
    /** Slower or faster, everything at once, then `done`. */
    const turn = (to, done) => {
      cancelAnimationFrame(s.frame);
      const from = s.rate;
      const legs = steps();
      if (to > 0) for (const { run } of s.runs) run.play();
      let since = 0;
      const look = (at) => {
        since ||= at;
        const t = Math.min(1, (at - since) / EASE_MS);
        pace(Math.max(0.0001, from + (to - from) * ease(t)), legs);
        if (t < 1) return void (s.frame = requestAnimationFrame(look));
        if (!to) for (const { run } of s.runs) run.pause();
        s.rate = to;
        done?.();
      };
      s.frame = requestAnimationFrame(look);
    };
    /** Off again, as far as the next thing worth stopping for. */
    const walk = () => {
      road.phase = "walk";
      say(WALK);
      // (Their legs begin with the next drawing: the ground waits for them.)
      s.frame = requestAnimationFrame(() => requestAnimationFrame(() => turn(1)));
      arrive(EASED);
    };
    /** To the next stop that isn't the one they've just left. (Looked at again on the way: a timer is never exact.) */
    const arrive = (lost) => {
      const here = walked();
      const ways = STOPS.map((stop) => ({ stop, way: (((stop.x - middle - here) % PERIOD) + PERIOD) % PERIOD })).filter(({ stop, way }) => way > EASED && (stop !== road.last || way > PERIOD / 2));
      const { stop, way } = ways.sort((x, y) => x.way - y.way)[0];
      const goal = here + way;
      // (What moves by itself on the strips only does so near where they are: road.css.)
      if (root.current) root.current.dataset.by = `${road.last?.what ?? ""} ${stop.what}`;
      const near = (slow) => {
        const left = goal - EASED - walked();
        if (left > 1) return void later(() => near(0), ((left + slow) / SPEED) * 1000);
        road.last = stop;
        halt(DOINGS[stop.what]);
      };
      near(lost);
    };
    const halt = (list) => {
      road.phase = "halt";
      road.list = list;
      road.step = 0;
      turn(0, act);
    };
    const act = () => {
      const one = road.list[road.step];
      if (!one) return void walk();
      road.phase = "act";
      say([one[0], one[1]]);
      road.step += 1;
      later(act, one[2]);
    };
    return {
      wake() {
        if (s.awake || !s.runs.length) return;
        s.awake = true;
        // (It may have gone on somewhere else meanwhile.)
        place(road.far);
        if (road.phase === "act") return void (setDoing(road.doing), later(act, 900));
        if (road.phase === "halt") return void ((s.rate = 0), act());
        road.phase = "walk";
        say(WALK);
        const go = () => {
          for (const { run } of s.runs) run.play();
          pace(1, steps());
        };
        s.frame = requestAnimationFrame(() => requestAnimationFrame(go));
        arrive(0);
      },
      rest() {
        if (!s.awake) return;
        s.awake = false;
        clearTimeout(s.timer);
        cancelAnimationFrame(s.frame);
        for (const { run } of s.runs) run.pause();
        road.far = walked();
      },
      /** They stop where they are for something that just happened, then go on. */
      interrupt(list) {
        if (!s.awake) return;
        clearTimeout(s.timer);
        road.list = list;
        road.step = 0;
        if (road.phase === "act") return void act();
        road.phase = "halt";
        turn(0, act);
      },
    };
  })();

  // ---------- only while someone can see it ----------
  useLayoutEffect(() => {
    if (still() || !on || !root.current?.animate) return undefined;
    if (road.far != null) place(road.far); // (it may have gone on somewhere else)
    if (road.doing) setDoing(road.doing);
    let seen = false;
    const look = () => (seen && !document.hidden ? actions.current.wake() : actions.current.rest());
    const eye = new IntersectionObserver((reports) => ((seen = reports.at(-1).isIntersecting), look()));
    eye.observe(root.current);
    document.addEventListener("visibilitychange", look);
    return () => {
      eye.disconnect();
      document.removeEventListener("visibilitychange", look);
      actions.current.rest();
    };
  }, [root, on]); // eslint-disable-line react-hooks/exhaustive-deps

  return { doing, interrupt: (list) => actions.current.interrupt(list) };
}
