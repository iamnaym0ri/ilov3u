// Ornaments take turns (round 11). A little face, a jar, a flame or an icon that lives inside an <svg> costs a whole new
// picture on every frame, for the page and for the phone: iOS can't hand such a movement to the screen as it does with a
// layer, and that is just as true for the long pauses in it, when it only looks still. With a dozen of them on a page an older iPad
// had no time left for the finger. So: one moves, the others stand, in a pose they rest in anyway, and cost nothing.
//
// It looks only at the endless CSS animations inside SMALL and WHOLE. What moves for a reason (someone walking, a ring that says
// "loading", a song's progress) isn't in there. Pages change nothing: they animate as before, this holds and lets go.

/** Who takes turns among themselves: each of these is one ornament, and moves or stands as a whole. */
const SMALL = ".app-tabs__icon, .jar, .wscene, .flame, .us-face, .us-mbat, .us-link__kn, .us-link, .air, .cr, .it-tag, [data-turns]";
/** Many layers that move together: the shrine's frame, the place behind it, what flies through the air, what stands on the ledge.
 * Each is cheap for the screen, but sixty at once are not. */
const WHOLE = ".shrine-portrait .fr, .scene__place, .shrine-air, .ledge";
/** What drifts by. It has no pose to rest in: each goes on to the end of its way, out of sight, and they come back one after another. */
const DRIFT = ".ambient-charms";
// `many` at once, `longest` a turn, `rest` before the same one's next, `lull` before anybody's next: a page takes a breath.
const TROUPES = [
  { who: SMALL, many: 1, longest: 6000, rest: 9000, lull: 2600 },
  { who: WHOLE, many: 1, longest: 16_000, rest: 12_000 },
  { who: DRIFT, many: 1, longest: 14_000, rest: 26_000, apart: 7000 },
];
/** Never while they're like this. */
const NOT_NOW = '[data-pose="walk"], [data-pose="happy"], [data-pose="wave"], [data-act], [data-turns="own"]';
const LOOK = 900; // how often it looks who's there
const FIRST = 1400; // a page that has just come stands still this long: its own arrival goes first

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

/** Where in the round the next movement begins, for things that all go round in `ms`: how far to jump ahead. Pure. */
export function toNext(moves, ms) {
  // moves: [{ parts, at }], each with its own place in the round.
  let least = Infinity;
  for (const { parts, at } of moves)
    for (const [from, to] of parts) {
      if (at > from + 0.002 && at < to - 0.002) return 0;
      least = Math.min(least, ((from - at + 1) % 1) * ms);
    }
  return Number.isFinite(least) ? Math.max(0, least - 60) : 0;
}

const known = new WeakMap(); // an animation → { parts, ms } or null
function factsOf(motion) {
  if (known.has(motion)) return known.get(motion);
  let facts = null;
  const time = motion.effect?.getComputedTiming?.();
  if (time?.iterations === Infinity && time.duration > 0) {
    // There and back is one round.
    const twice = /alternate/.test(time.direction);
    facts = { ms: time.duration * (twice ? 2 : 1), parts: twice ? [[0, 1]] : movesOf(motion.effect.getKeyframes()), delay: time.delay || 0 };
  }
  known.set(motion, facts);
  return facts;
}
const placeOf = (motion, { ms, delay }) => {
  const on = (motion.currentTime ?? 0) - delay;
  return on < 0 ? 0 : (on % ms) / ms;
};
const troupeOf = (host) => TROUPES.find(({ who }) => host.matches(who));
const hostOf = (node) => node.closest?.(SMALL) ?? node.closest?.(`${WHOLE}, ${DRIFT}`) ?? null;

export function startTurns(root = document) {
  if (typeof root.getAnimations !== "function") return () => {};
  const stands = new WeakMap(); // a host → since when it stands
  const moving = new Map(); // a host → when its turn is over
  const ended = new Map(); // a troupe → when its last turn was over
  const danced = new WeakSet(); // hosts that have had a turn: they rest before the next
  const held = new WeakSet(); // animations that stand because of us
  const ending = new WeakSet(); // … and those that stand as soon as their movement is over
  const timers = new Set();
  const later = (go, ms) => {
    const timer = setTimeout(() => (timers.delete(timer), go()), ms);
    timers.add(timer);
  };
  // Asking an animation anything after another was paused makes the browser work out the whole page's styles again. So a
  // look first asks all of them everything, and does what's to be done at the end, all at once.
  const todo = [];
  const hold = (motion) => {
    held.add(motion);
    todo.push(() => motion.pause());
  };
  const play = (motion, jump = 0) => {
    held.delete(motion);
    const at = jump && (motion.currentTime ?? 0) + jump;
    todo.push(() => {
      if (jump) motion.currentTime = at;
      motion.play();
    });
  };
  const done = () => todo.splice(0).forEach((each) => each());
  /** It goes on to where it rests, and stands there. */
  const settle = (host, motion) => {
    const facts = factsOf(motion);
    if (!facts || held.has(motion) || ending.has(motion) || motion.playState !== "running") return;
    const ms = untilRest(facts.parts, placeOf(motion, facts), facts.ms);
    if (ms < 20) return hold(motion);
    ending.add(motion); // (on its way there: not asked again at every look)
    later(() => {
      ending.delete(motion);
      if (moving.has(host) || !host.isConnected || host.matches(NOT_NOW) || held.has(motion) || motion.playState !== "running") return;
      hold(motion);
      done();
    }, ms);
  };
  const paused = (node, pseudo) => getComputedStyle(node, pseudo || undefined).animationPlayState.includes("paused");
  const seen = (host) => {
    if (host.closest("[data-resting], [data-covered]")) return false;
    const box = host.getBoundingClientRect();
    return box.width > 0 && box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth;
  };

  function look() {
    if (document.hidden) return;
    see();
    done();
  }
  function see() {
    const now = performance.now();
    const there = new Map(); // host → its endless animations
    for (const motion of root.getAnimations()) {
      const node = motion.effect?.target;
      if (!node || !motion.animationName || motion.playState === "finished") continue;
      const host = hostOf(node);
      if (!host || !factsOf(motion)) continue;
      if (there.has(host)) there.get(host).push(motion);
      else there.set(host, [motion]);
    }
    for (const host of moving.keys()) if (!there.has(host)) moving.delete(host);
    const waiting = [];
    for (const [host, motions] of there) {
      if (host.matches(NOT_NOW)) {
        // (Walking, or in an act of its own: everything goes, now.)
        for (const motion of motions) if (held.has(motion) && !paused(motion.effect.target, motion.effect.pseudoElement)) play(motion);
        moving.delete(host);
        continue;
      }
      if (moving.has(host)) {
        if (now < moving.get(host)) continue;
        moving.delete(host);
        stands.set(host, now);
        ended.set(troupeOf(host), now);
        motions.forEach((motion) => settle(host, motion));
        continue;
      }
      if (!stands.has(host)) stands.set(host, now - LOOK - Math.random() * 4000);
      // Somebody new, or one that began again: it stands until it's its turn.
      motions.forEach((motion) => settle(host, motion));
      waiting.push([host, motions]);
    }
    if (now < quietUntil || !waiting.length) return;
    // Whoever stood longest, of those one sees.
    waiting.sort(([a], [b]) => stands.get(a) - stands.get(b));
    for (const troupe of TROUPES) {
      if ([...moving.keys()].filter((host) => troupeOf(host) === troupe).length >= troupe.many || now < (ended.get(troupe) ?? -Infinity) + (troupe.lull ?? 0)) continue;
      const next = waiting.find(([host]) => now > stands.get(host) + (danced.has(host) ? troupe.rest : 0) && troupeOf(host) === troupe && seen(host));
      if (next) go(next[0], next[1], now, troupe);
    }
  }

  function go(host, motions, now, { longest, apart = 0 }) {
    const ready = motions.filter((motion) => held.has(motion) && !paused(motion.effect.target, motion.effect.pseudoElement));
    if (!ready.length) return void stands.set(host, now);
    const facts = ready.map(factsOf);
    const round = Math.max(...facts.map(({ ms }) => ms));
    let jump = 0;
    let turn = Math.min(longest, Math.max(2600, round));
    if (facts.every(({ ms }) => Math.abs(ms - round) < 1)) {
      // All go round together: straight to where something happens, and no longer than it does.
      jump = toNext(ready.map((motion, i) => ({ parts: facts[i].parts, at: placeOf(motion, facts[i]) })), round);
      const over = Math.max(...ready.map((motion, i) => untilRest(facts[i].parts, (placeOf(motion, facts[i]) + (jump + 200) / round) % 1, round)));
      if (over > 0) turn = Math.min(longest, over + 260);
    }
    const starts = new Map(); // (what belongs to one thing starts with it)
    for (const motion of ready) {
      const thing = motion.effect.target;
      if (apart && !starts.has(thing)) starts.set(thing, Math.random() * apart);
      if (apart) later(() => moving.has(host) && held.has(motion) && motion.playState === "paused" && (play(motion), done()), starts.get(thing));
      else play(motion, jump);
    }
    danced.add(host);
    moving.set(host, now + turn);
  }

  let quietUntil = performance.now() + FIRST;
  let soon = 0;
  /** Something new began to move: is it one of ours? Then it stands before it has cost much. */
  const began = (event) => {
    if (soon || !hostOf(event.target)) return;
    // (Not while one section glides into the next.)
    soon = setTimeout(() => ((soon = 0), look()), "glide" in document.documentElement.dataset ? 460 : 60);
  };
  /** While a finger is at work nobody new begins. */
  const touched = () => (quietUntil = Math.max(quietUntil, performance.now() + 1200));
  document.addEventListener("animationstart", began, true);
  addEventListener("pointerdown", touched, { capture: true, passive: true });
  addEventListener("scroll", touched, { capture: true, passive: true });
  const every = setInterval(look, LOOK);
  look();
  return () => {
    clearInterval(every);
    clearTimeout(soon);
    timers.forEach(clearTimeout);
    document.removeEventListener("animationstart", began, true);
    removeEventListener("pointerdown", touched, { capture: true });
    removeEventListener("scroll", touched, { capture: true });
  };
}
