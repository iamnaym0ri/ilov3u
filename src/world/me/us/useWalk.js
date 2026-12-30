// How the two of them go along (round 3, made anew in round 5). One number says where they are: how far they have walked.
// Every depth of the land (places.jsx) hangs on one long motion that is only ever a share of that number, and every step of
// theirs (critters.css) runs at the same speed; when they slow down, stop or set off, all of it slows by the same factor in the
// same frame, so no foot ever slides on the ground.
//
// They stop at the things worth stopping for, do what's done there, and go on; in between, now and then, one of them looks
// round at the other, falls behind and skips to catch up, or has to smell at something first (round 7). Out of sight all of it stands still where it was, and it goes on
// from there: also when the page was away for a while. The same walk can be shown in two places, one at a time (the card, and
// the whole road that opens out of it): the second goes on from the very step of the first.
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { still } from "../../../shared/edit/motion.js";
import { doHabit } from "./critterMoves.js";
import { BEGIN, LAP, STOPS, STRIPS, VIEW, piecesAt, rise } from "./places.jsx";

export const SPEED = 24; // units of the land a second: a stroll
export const APART = 33; // half of what's between their middles
const WHO = [70, 64.4]; // how large each of them is drawn
const EASE_MS = 620; // from standing to walking, and back
/** How far they get while they set off or slow down (the ease below, all of it added up). */
const EASED = (SPEED * EASE_MS) / 2 / 1000;
const ease = (t) => t * t * (3 - 2 * t);
const LONG = LAP * 60; // four hours of walking: nobody looks that long
const msOf = (far) => ((far + LAP) / SPEED) * 1000; // (the round before the first one is there too)
const MIDDLE = VIEW / 2;

const kept = new Map(); // where each road was left, and what they were doing: for as long as the app is open
const roadOf = (name) => kept.get(name) ?? kept.set(name, { far: null, phase: null, list: null, step: 0, last: null, doing: null, moment: null, since: 0, turns: 0 }).get(name);

/**
 * What is done at each stop, one after the other: [me, them, ms, "heart"?]. "look" and "rest" (standing, sitting) are turned
 * to what they came for; in all the others the two of them are turned to each other.
 */
const DOINGS = {
  sign: [["look", "look", 1500], ["stand", "stand", 900], ["happy", "stand", 140], ["happy", "happy", 1960, "heart"], ["stand", "stand", 500]],
  well: [["look", "look", 1900], ["stand", "stand", 700], ["stand", "wave", 2200], ["wave", "stand", 2200], ["stand", "stand", 500]],
  orchard: [["look", "look", 1500], ["wave", "look", 1900], ["stand", "stand", 700], ["happy", "stand", 1800, "heart"], ["stand", "stand", 600]],
  bridge: [["look", "look", 3800], ["stand", "stand", 2600, "heart"], ["look", "look", 1400]],
  fire: [["look", "look", 700], ["rest", "rest", 8400], ["look", "look", 700]],
  view: [["look", "look", 1100], ["rest", "rest", 7200], ["look", "look", 500], ["stand", "stand", 1900, "heart"]],
  beach: [["look", "look", 1300], ["stand", "stand", 500], ["stand", "happy", 170], ["happy", "happy", 2230, "heart"], ["stand", "stand", 700]],
};
/** Before it has all begun they stand by the gate; long rests, and small things between them. Round and round. */
const WAITING = [["stand", "stand", 4600], ["stand", "wave", 2200], ["stand", "stand", 5200], ["look", "look", 3000], ["stand", "stand", 3400, "heart"], ["wave", "stand", 2200], ["stand", "stand", 6400]];
const OFF = [["stand", "stand", 500], ["happy", "stand", 130], ["happy", "happy", 1770, "heart"], ["look", "look", 500]];
const WALK = Object.freeze(["walk", "walk"]);
const STAND = Object.freeze(["stand", "stand"]);
const SMELL = Object.freeze(["smell", "walk"]); // the one behind stands still for a moment while the other one goes on

// ---------- the small moments on the way ----------

/** Falls behind, slowly, then skips to catch up: how far behind `ms` after it began, and how fast it goes just then. */
const SKIP = { ms: 4600, far: 15 };
const behind = (ms) => {
  const t = ms / SKIP.ms;
  if (t <= 0 || t >= 1) return 0;
  return t < 0.62 ? -SKIP.far * ease(t / 0.62) : -SKIP.far * (1 - ease((t - 0.62) / 0.38));
};
const skipping = (ms) => 1 + ((behind(ms + 20) - behind(ms - 20)) / 40) * (1000 / SPEED);
const hopAt = (ms) => {
  const t = (ms / SKIP.ms - 0.66) / 0.28; // two little hops on the way back up
  return t > 0 && t < 1 ? -4.2 * Math.abs(Math.sin(t * Math.PI * 2)) : 0;
};
const aside = (by) => ({ transform: `translateX(${((by / WHO[0]) * 100).toFixed(3)}%)` });
const SKIPPED = Array.from({ length: 47 }, (_, i) => aside(behind((i / 46) * SKIP.ms)));
/** (Only the little one hops: its shadow stays on the ground.) */
const HOPPED = Array.from({ length: 47 }, (_, i) => ({ transform: `translateY(${((hopAt((i / 46) * SKIP.ms) / WHO[1]) * 100).toFixed(3)}%)` }));

/**
 * Something smells good: it stops there while the land goes on, puts its nose down, and then trots after the other one. How fast it
 * goes, as a share of the stroll, `ms` after it began: slower, standing, faster, and back to the stroll as it has caught up.
 */
const SNIFF = { stop: 420, stay: 1500, off: 380, fast: 1.8, ease: 450 };
SNIFF.catch = (SNIFF.stop / 2 + SNIFF.stay + SNIFF.off * (1 - SNIFF.fast / 2) - SNIFF.ease * ((SNIFF.fast - 1) / 2)) / (SNIFF.fast - 1);
SNIFF.ms = SNIFF.stop + SNIFF.stay + SNIFF.off + SNIFF.catch + SNIFF.ease;
const sniffing = (ms) => {
  let t = ms;
  if (t < SNIFF.stop) return 1 - ease(Math.max(0, t) / SNIFF.stop);
  if ((t -= SNIFF.stop) < SNIFF.stay) return 0;
  if ((t -= SNIFF.stay) < SNIFF.off) return SNIFF.fast * ease(t / SNIFF.off);
  if ((t -= SNIFF.off) < SNIFF.catch) return SNIFF.fast;
  return SNIFF.fast - (SNIFF.fast - 1) * ease(Math.min(1, (t - SNIFF.catch) / SNIFF.ease));
};
const SNIFFED = (() => {
  const frames = [aside(0)];
  let by = 0;
  for (let i = 1; i <= 80; i++) {
    for (let k = 0; k < 10; k++) by += ((sniffing(((i - 1 + (k + 0.5) / 10) / 80) * SNIFF.ms) - 1) * SPEED * SNIFF.ms) / 800_000;
    frames.push(aside(i === 80 ? 0 : by));
  }
  return frames;
})();
const GLANCE = { ms: 2700 };
/** Whose face is on their belly: turned round, it comes back so far to the middle (or an eye would be beside them). */
const ROUND = { penguin: 19, onigiri: 5, mushroom: 4, ghost: 4, boba: 2, cloud: 2, owl: 2, crab: 7, moon: -13 };
/** The head turns round like a paper figure's, stays a while, and turns back; it's never seen from its thin side. */
const glanced = (kind, by = ROUND[kind] ?? 0) => [
  { transform: "translateX(0) scaleX(1)", offset: 0, easing: "cubic-bezier(.5, 0, .9, .5)" },
  { transform: "translateX(0) scaleX(.45)", offset: 0.05, easing: "steps(1, end)" },
  { transform: `translateX(${by / 2}px) scaleX(-.45)`, offset: 0.052, easing: "cubic-bezier(.1, .6, .3, 1.25)" },
  { transform: `translateX(${by}px) scaleX(-1)`, offset: 0.11, easing: "linear" },
  { transform: `translateX(${by}px) scaleX(-1)`, offset: 0.86, easing: "cubic-bezier(.5, 0, .9, .5)" },
  { transform: `translateX(${by / 2}px) scaleX(-.45)`, offset: 0.91, easing: "steps(1, end)" },
  { transform: "translateX(0) scaleX(.45)", offset: 0.912, easing: "cubic-bezier(.1, .6, .3, 1.25)" },
  { transform: "translateX(0) scaleX(1)", offset: 1 },
];

/** The road under one of them: up and down with it, and leaning a little with the slope. */
const RISES = (() => {
  const at = (x) => {
    const lean = (Math.atan((rise(x + 3) - rise(x - 3)) / 6) * 180) / Math.PI;
    return { offset: x / LAP, transform: `translateY(${((-rise(x) / WHO[1]) * 100).toFixed(3)}%) rotate(${(-lean * 0.8).toFixed(3)}deg)` };
  };
  const xs = [0];
  for (const [a, b] of [[2370, 2550], [3552, 4368]]) for (let x = a; x <= b; x += 6) xs.push(x);
  return [...xs.map(at), { ...at(0), offset: 1 }];
})();
const spot = (i) => MIDDLE + (i ? APART : -APART);
const flat = (kind, far) => `translate3d(${(((-far * STRIPS[kind].k) / VIEW) * 100).toFixed(4)}%, 0, 0)`;
const KINDS = Object.keys(STRIPS);
const listsAt = (far, was) => {
  let same = Boolean(was);
  const next = {};
  for (const kind of KINDS) {
    const list = piecesAt(kind, far);
    next[kind] = was && String(was[kind]) === String(list) ? was[kind] : ((same = false), list);
  }
  return same ? was : next;
};

/**
 * `root`: the scene; `name`: which road (each keeps its own place); `day`: today's number (each day begins somewhere else);
 * `stay`: it hasn't begun yet, they stand by the gate; `on`: false while the same road is shown somewhere else. Returns
 * `{ doing: [me, them], lists }`: what each of them does now, and which pieces of the land are there.
 */
export function useWalk(root, name, { day = 1, stay = false, on = true } = {}) {
  const road = roadOf(name);
  // (Still before the gate, though it began long ago: the phone had only been looking for the day.)
  if (road.far == null || (!stay && road.far === BEGIN && road.list !== OFF)) {
    const firsts = STOPS.filter((stop) => stop.first);
    // (The first time today they come up to a signpost; it's five seconds away.)
    Object.assign(road, { far: stay ? BEGIN : firsts[day % firsts.length].x - MIDDLE - (still() ? 0 : 128), phase: null, list: null, doing: null });
  }
  const [doing, setDoing] = useState(() => (still() ? STAND : (road.doing ?? (stay ? STAND : WALK))));
  const [lists, setLists] = useState(() => listsAt(road.far));
  const say = (next) => setDoing((road.doing = next));
  const now = useRef({ rate: 0, runs: [], extra: [], timer: 0, frame: 0, beat: 0, awake: false, stay });
  now.current.stay = stay;

  /** Every step they take is a CSS animation called cw-something, cr2-w-something or cb-w-something. */
  const steps = useCallback((who = null) => {
    const from = who == null ? root.current : root.current?.querySelectorAll(".walk__who")[who];
    return (from?.getAnimations?.({ subtree: true }) ?? []).filter((a) => /^(cw|c\w+-w)-/.test(a.animationName ?? ""));
  }, [root]);
  const pace = useCallback((rate, legs) => {
    const s = now.current;
    s.rate = rate;
    for (const run of s.runs) run.playbackRate = rate;
    for (const run of legs) run.playbackRate = rate;
  }, []);
  const walked = () => {
    const at = now.current.runs[0]?.currentTime;
    return at == null ? road.far : (Number(at) / 1000) * SPEED - LAP;
  };
  const place = useCallback((far) => {
    if (still()) {
      for (const node of root.current.querySelectorAll("[data-strip]")) node.style.transform = flat(node.dataset.strip, far);
      root.current.querySelectorAll(".walk__rise").forEach((node, i) => (node.style.transform = `translateY(${((-rise(far + spot(i)) / WHO[1]) * 100).toFixed(3)}%)`));
    }
    for (const run of now.current.runs) run.currentTime = msOf(far);
    setLists((was) => listsAt(far, was));
  }, [root]);

  // ---------- the depths of the land ----------
  useLayoutEffect(() => {
    const s = now.current;
    if (still() || !root.current.animate) return void place(road.far);
    s.runs = [...root.current.querySelectorAll("[data-strip]")].map((node) => node.animate([{ transform: flat(node.dataset.strip, -LAP) }, { transform: flat(node.dataset.strip, LONG) }], { duration: ((LONG + LAP) / SPEED) * 1000, fill: "both" }));
    root.current.querySelectorAll(".walk__rise").forEach((node, i) => s.runs.push(node.animate(RISES, { duration: (LAP / SPEED) * 1000, iterations: Infinity, delay: (-spot(i) / SPEED) * 1000 })));
    for (const run of s.runs) run.pause();
    place(road.far);
    return () => {
      if (s.awake) road.far = walked();
      for (const run of s.runs) run.cancel();
      s.runs = [];
    };
  }, [root, name, place]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- what comes next ----------
  const actions = useRef(null);
  actions.current ??= (() => {
    const s = now.current;
    const later = (fn, ms) => {
      clearTimeout(s.timer);
      s.timer = setTimeout(fn, ms);
    };
    const go = () => {
      for (const run of s.runs) run.play();
    };
    /** Slower or faster, everything at once, then `done`. */
    const turn = (to, done) => {
      cancelAnimationFrame(s.frame);
      const from = s.rate;
      const legs = steps();
      if (to > 0) go();
      let since = 0;
      const look = (at) => {
        since ||= at;
        const t = Math.min(1, (at - since) / EASE_MS);
        pace(Math.max(0.0001, from + (to - from) * ease(t)), legs);
        if (t < 1) return void (s.frame = requestAnimationFrame(look));
        if (!to) for (const run of s.runs) run.pause();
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
      arrive();
    };
    /** To the next stop that isn't the one they've just left. (Looked at again on the way: a timer is never exact.) */
    const arrive = () => {
      const here = walked();
      const ways = STOPS.map((stop) => ({ stop, way: (((stop.x - MIDDLE - here) % LAP) + LAP) % LAP })).filter(({ stop, way }) => way > EASED * 2 && (stop !== road.last || way > LAP / 2));
      const { stop, way } = ways.sort((x, y) => x.way - y.way)[0];
      const goal = here + way;
      // One small moment on the way there, in the middle of it, if there's time for one.
      const moment = way > 320 ? here + way * (0.32 + ((road.turns * 7) % 5) * 0.05) : Infinity;
      let had = road.moment != null;
      const near = () => {
        const at = walked();
        const left = goal - EASED - at;
        if (left <= 1) {
          road.last = stop;
          return halt(DOINGS[stop.what]);
        }
        if (!had && at >= moment - 2) ((had = true), begin(["glance", "sniff", "skip"][road.turns % 3], 0));
        const next = !had && moment > at ? Math.min(left, moment - at) : left;
        later(near, Math.max(30, (next / SPEED) * 1000));
      };
      near();
    };
    /** `what` begins now, or goes on `since` ms after it began (in the other scene). */
    const begin = (what, since) => {
      road.moment = what;
      road.since = since;
      const pair = root.current?.querySelectorAll(".walk__who");
      if (!pair?.length) return;
      const done = () => {
        road.moment = null;
        road.turns += 1;
      };
      const one = (node, frames, options) => {
        const run = node?.animate(frames, options);
        if (!run) return null;
        run.currentTime = since;
        s.extra.push(run);
        run.onfinish = () => (s.extra = s.extra.filter((other) => other !== run));
        return run;
      };
      if (what === "glance") {
        const run = one(pair[1].querySelector(".cr__nod"), glanced(pair[1].querySelector(".cr")?.dataset.kind), { duration: GLANCE.ms });
        if (since < 500) heart(500 - since);
        if (run) run.finished.then(done, () => {});
        else done();
        return;
      }
      // (It's always the one behind who falls back: nobody walks through anybody.)
      const [frames, ms, rateAt] = what === "sniff" ? [SNIFFED, SNIFF.ms, sniffing] : [SKIPPED, SKIP.ms, skipping];
      const run = one(pair[0].querySelector(".walk__lag"), frames, { duration: ms, easing: "linear" });
      if (!run) return done();
      if (what === "skip") one(pair[0].querySelector(".cr"), HOPPED, { duration: ms, easing: "linear" });
      let legs = steps(0);
      let smells = false;
      const look = () => {
        if (run.playState !== "running") return;
        const at = Number(run.currentTime);
        // (Its feet are put down where it stops, and it sets off again like anybody else.)
        const stands = what === "sniff" && at >= SNIFF.stop - 30 && at < SNIFF.stop + SNIFF.stay;
        if (stands !== smells) {
          smells = stands;
          say(stands ? SMELL : WALK);
          legs = [];
          if (stands) requestAnimationFrame(() => requestAnimationFrame(() => s.extra.push(...doHabit(pair[0].querySelector(".cr"), "sniff"))));
        }
        if (!stands && !legs.length) legs = steps(0);
        const rate = Math.max(0.0001, s.rate * rateAt(at));
        for (const leg of legs) leg.playbackRate = rate;
        s.legs = requestAnimationFrame(look);
      };
      s.look = look;
      run.finished.then(() => {
        cancelAnimationFrame(s.legs);
        s.look = null;
        for (const leg of legs) leg.playbackRate = s.rate;
        done();
      }, () => cancelAnimationFrame(s.legs));
      s.legs = requestAnimationFrame(look);
    };
    /** A small heart comes up between them. */
    const heart = (wait = 0) => {
      const node = root.current?.querySelector(".walk__heart");
      if (!node) return;
      const run = node.animate(
        [
          { opacity: 0, transform: "translateY(60%) scale(.3)", easing: "cubic-bezier(.34, 1.45, .64, 1)" },
          { opacity: 1, transform: "none", offset: 0.2, easing: "ease-in-out" },
          { opacity: 1, transform: "translateY(-55%) scale(1.04) rotate(4deg)", offset: 0.66, easing: "ease-in" },
          { opacity: 0, transform: "translateY(-120%) scale(.8) rotate(-3deg)" },
        ],
        { duration: 1900, delay: wait, fill: "backwards" },
      );
      s.extra.push(run);
      run.onfinish = () => (s.extra = s.extra.filter((other) => other !== run));
    };
    const halt = (list) => {
      road.phase = "halt";
      road.list = list;
      road.step = 0;
      turn(0, act);
    };
    const act = () => {
      let one = road.list?.[road.step];
      if (!one && s.stay) one = (road.list = WAITING)[(road.step = 0)];
      if (!one) return void walk();
      road.phase = "act";
      say([one[0], one[1]]);
      if (one[3]) heart(one[0] === "happy" || one[1] === "happy" ? 200 : 700);
      road.step += 1;
      later(act, one[2]);
    };
    /** The pieces of the land come and go long before anyone could see it. */
    const beat = () => {
      const far = walked();
      setLists((was) => listsAt(far, was));
    };
    return {
      wake() {
        if (s.awake || !s.runs.length) return;
        s.awake = true;
        // (It may have gone on somewhere else meanwhile.)
        place(road.far);
        s.beat = setInterval(beat, 1500);
        for (const run of s.extra) run.play();
        if (s.stay && road.phase !== "act") {
          road.list = WAITING;
          road.step = 0;
          s.rate = 0;
          return void act();
        }
        if (road.phase === "act") return void (setDoing(road.doing), later(act, 900));
        if (road.phase === "halt") return void ((s.rate = 0), act());
        road.phase = "walk";
        say(WALK);
        s.frame = requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            go();
            pace(1, steps());
            if (road.moment && !s.extra.length) begin(road.moment, road.since);
            else s.look?.();
          }),
        );
        arrive();
      },
      rest() {
        if (!s.awake) return;
        s.awake = false;
        clearTimeout(s.timer);
        clearInterval(s.beat);
        cancelAnimationFrame(s.frame);
        cancelAnimationFrame(s.legs);
        for (const run of s.runs) run.pause();
        for (const run of s.extra) run.pause();
        const own = s.extra.find((run) => run.effect?.target?.closest?.(".walk__who"));
        if (road.moment) road.since = Number(own?.currentTime ?? 0);
        road.far = walked();
      },
      /** The other scene goes on now: what had begun here is over here. */
      drop() {
        for (const run of s.extra) run.cancel();
        s.extra = [];
        s.look = null;
      },
      /** It begins: a hop, and off they go through the gate. */
      off() {
        if (!s.awake) return void ((road.list = OFF), (road.step = 0), (road.phase = "act"));
        clearTimeout(s.timer);
        road.list = OFF;
        road.step = 0;
        act();
      },
    };
  })();

  // ---------- only while someone can see it ----------
  useLayoutEffect(() => {
    if (still() || !on || !root.current?.animate) return undefined;
    place(road.far); // (it may have gone on somewhere else)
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
      actions.current.drop();
    };
  }, [root, on]); // eslint-disable-line react-hooks/exhaustive-deps

  // Their first day has just been set, or taken off again.
  const waited = useRef(stay);
  useLayoutEffect(() => {
    if (waited.current === stay) return;
    waited.current = stay;
    if (!stay) return void (still() ? place((road.far = STOPS[0].x - MIDDLE)) : actions.current.off());
    Object.assign(road, { far: BEGIN, phase: null, list: null, step: 0, last: null, doing: STAND, moment: null });
    actions.current.rest();
    road.far = BEGIN;
    place(BEGIN);
    setDoing(STAND);
    if (on && !still()) actions.current.wake();
  }, [stay]); // eslint-disable-line react-hooks/exhaustive-deps

  return { doing, lists };
}

/** (The lab looks at one place at a time.) */
export const lookAt = (name, far, doing = null) => Object.assign(roadOf(name), { far, doing, phase: doing ? "act" : null });
