// The stage every first-run screen shares: the logo's two characters ("<" is you, "3" is your person,
// shared/logo/duo.js) and their things (things.js). There is one stage for the whole journey. It moves
// from screen to screen (journey.js), so what stands on it is never swapped: it walks, flies or
// hops to where the next step needs it.
//
// What happens on it is written in acts.js. Here is how: where everyone stands, and one animation per
// piece through the Web Animations API (shared/logo/rig.js), transform and opacity only, so the
// compositor plays them while the app works. Anything can interrupt anything: a new move starts from
// where the piece is at that moment. Points: 390 across, (0, 0) the middle of the floor, up is negative.
import { actFace, characterMarkup } from "../../../shared/logo/duo.js";
import { GLYPH_AT, GLYPH_BOX } from "../../../shared/logo/art.js";
import { bake, io, ioSine, outQ, pop, track } from "../../../shared/logo/rig.js";
import { THINGS } from "./things.js";
import { ACTS } from "./acts.js";
import "../../../shared/logo/duo.css";
import "./stage.css";

export const SET = { w: 390 };
/** The mark's 1024 units, in points: a "<" of about 120. */
const UNIT = 250 / 1024;
const OFF = 270; // past either edge of the widest phone
const tidy = (n) => Math.round(n * 100) / 100;

const still = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Where a piece is now, whatever was moving it. */
function poseOf(node) {
  const style = getComputedStyle(node);
  const m = style.transform === "none" ? [1, 0, 0, 1, 0, 0] : style.transform.match(/-?[\d.e-]+/g).map(Number);
  const [a, b, c, d, e, f] = m.length === 16 ? [m[0], m[1], m[4], m[5], m[12], m[13]] : m;
  return { x: e, y: f, r: (Math.atan2(b, a) * 180) / Math.PI, sx: Math.hypot(a, b), sy: Math.hypot(c, d), o: Number(style.opacity) };
}

const castMarkup = (who) => {
  const box = GLYPH_BOX[who], foot = GLYPH_AT[who].foot;
  const at = `left:${tidy((box.x - foot.x) * UNIT)}px;top:${tidy((box.y - foot.y) * UNIT)}px;width:${tidy(box.w * UNIT)}px;height:${tidy(box.h * UNIT)}px;`;
  return `<div class="jy-spot jy-spot--${who}"><div class="jy-walk" data-who="${who}"><div class="jy-body" style="${at}"><div class="jy-breath" style="transform-origin:${tidy(((foot.x - box.x) / box.w) * 100)}% ${tidy(((foot.y - box.y) / box.h) * 100)}%">${characterMarkup(who)}</div></div></div></div>`;
};

export function makeStage() {
  const node = document.createElement("div");
  node.className = "jy-stage";
  node.setAttribute("aria-hidden", "true");
  node.innerHTML = `<div class="jy-lens"><div class="jy-set"><div class="jy-layer"><div class="jy-spot" data-layer="back"></div>${castMarkup("three")}${castMarkup("lt")}<div class="jy-spot" data-layer="front"></div></div></div></div>`;
  const $ = (selector) => node.querySelector(selector);
  const layers = { back: $("[data-layer=back]"), front: $("[data-layer=front]") };
  const running = new Map(); // piece → its one animation
  const things = new Map(); // name → { node, act, pose, z }
  const cast = Object.fromEntries(["lt", "three"].map((who) => [who, { who, walk: $(`.jy-spot--${who} .jy-walk`), breath: $(`.jy-spot--${who} .jy-breath`), one: $(`.jy-spot--${who} .duo__one`), pose: { x: who === "lt" ? -OFF : OFF, y: 0, s: 1 }, look: { eyes: "open", mouth: "smile", cheeks: 1 }, faces: [] }]));
  for (const one of Object.values(cast)) {
    one.walk.style.transform = `translate(${one.pose.x}px, 0px)`;
    one.walk.style.visibility = "hidden";
  }
  let act = null;
  let detail = {};
  let timers = [];
  let calm = still();
  let last = -1;

  const after = (ms, fn) => {
    const id = setTimeout(fn, calm ? 0 : ms);
    timers.push(id);
    return id;
  };

  /** One piece, one animation: whatever moved it stops, and the new move eases out of that pose. */
  function run(piece, how, { to, loop = false, delay = 0, blend = true }) {
    if (!piece) return null;
    const before = running.get(piece);
    let move = how;
    if (before && blend && !loop && !calm) {
      const now = poseOf(piece);
      const gone = (t) => (t >= 170 ? 0 : 1 - ioSine(t / 170));
      const size = (axis) => (how.s ? how.s(0) : 1) * (how[axis] ? how[axis](0) : 1);
      const left = { x: now.x - (how.x ? how.x(0) : 0), y: now.y - (how.y ? how.y(0) : 0), r: now.r - (how.r ? how.r(0) : 0), sx: now.sx - size("sx"), sy: now.sy - size("sy") };
      const ease = (key, base) => (Math.abs(left[key]) > 0.002 ? (t) => base(t) + left[key] * gone(t) : base);
      move = { ...how, s: undefined, x: ease("x", how.x ?? (() => 0)), y: ease("y", how.y ?? (() => 0)), r: ease("r", how.r ?? (() => 0)), sx: ease("sx", (t) => (how.s ? how.s(t) : 1) * (how.sx ? how.sx(t) : 1)), sy: ease("sy", (t) => (how.s ? how.s(t) : 1) * (how.sy ? how.sy(t) : 1)) };
    }
    if (loop && calm) {
      before?.cancel();
      running.delete(piece);
      return null;
    }
    const animation = bake(piece, move, { to, fill: loop ? "none" : "both", iterations: loop ? Infinity : 1 });
    if (delay) animation.effect.updateTiming({ delay });
    before?.cancel();
    running.set(piece, animation);
    if (calm) animation.finish();
    return animation;
  }

  // ---------- the characters ----------
  /** To a place: `hops` little jumps on the way (none: it glides). Returns how long it takes. */
  function walk(who, pose, { delay = 0, ms, hops, high = 24, falls = false } = {}) {
    const one = cast[who];
    const from = running.has(one.walk) ? poseOf(one.walk) : { x: one.pose.x, y: one.pose.y, sx: one.pose.s };
    const to = { x: 0, y: 0, s: 1, ...pose };
    const far = Math.hypot(to.x - from.x, to.y - from.y);
    one.pose = to;
    if (far < 2 && Math.abs(to.s - from.sx) < 0.005) {
      run(one.walk, { x: () => to.x, y: () => to.y, s: () => to.s }, { to: 16, blend: false });
      return delay;
    }
    if (falls) {
      // Down from above, as if it had jumped off the screen before this one. (A number: the size it
      // had there. It's that big as it comes into sight, and its own size as it lands.)
      const down = 430;
      const far = Number(falls) > 1 ? 900 : 520;
      const size = (t) => (Number(falls) > 1 ? to.s + (falls - to.s) * (1 - outQ(Math.min(1, t / down))) : to.s);
      run(one.walk, { x: () => to.x, y: (t) => (t < down ? to.y - far * (1 - (t / down) ** 2) : 0 + to.y), sx: (t) => size(t) * track([0, 0.95], [down, 0.95], [down + 60, 1.1, outQ], [down + 200, 0.98], [down + 300, 1])(t), sy: (t) => size(t) * track([0, 1.06], [down, 1.06], [down + 60, 0.84, outQ], [down + 200, 1.04], [down + 300, 1])(t) }, { to: down + 320, delay, blend: false });
      return delay + down;
    }
    const steps = hops ?? Math.max(1, Math.min(3, Math.round(far / 95)));
    const span = ms ?? 200 + steps * 190;
    const each = span / steps;
    const spring = (t) => {
      // A crouch before each jump and a little give on landing, from the feet.
      const p = ((t % each) / each + (t >= span ? 1 : 0)) % 1;
      if (t >= span) return track([span, 0.09], [span + 70, 0.1], [span + 190, -0.03], [span + 290, 0])(t);
      return track([0, 0.11], [0.12, 0.08], [0.26, -0.07], [0.75, -0.03], [1, 0.1])(p);
    };
    const path = (axis) => (t) => from[axis] + (to[axis] - from[axis]) * (steps === 1 ? ioSine(Math.min(1, t / span)) : Math.min(1, t / span));
    const leap = (t) => {
      if (t >= span) return 0;
      const p = (t % each) / each;
      return -high * 4 * p * (1 - p);
    };
    run(
      one.walk,
      {
        x: path("x"),
        y: (t) => path("y")(t) + leap(t),
        sx: (t) => (from.sx + (to.s - from.sx) * Math.min(1, t / span)) * (1 + spring(t) * 0.6),
        sy: (t) => (from.sx + (to.s - from.sx) * Math.min(1, t / span)) * (1 - spring(t)),
      },
      { to: span + 300, delay, blend: false },
    );
    return delay + span;
  }

  /** A face: looks over time, carrying on from the one it has. */
  function face(who, { looks = [], gaze = {}, to }) {
    const one = cast[who];
    const start = one.look;
    one.faces.forEach((animation) => animation.cancel());
    const eyes = one.one.querySelector(".duo__face");
    const from = running.get(eyes) ? poseOf(eyes) : { x: 0, y: 0, r: 0 };
    running.get(eyes)?.cancel();
    const gone = (t) => (t >= 150 ? 0 : 1 - ioSine(t / 150));
    const glance = { x: (t) => (gaze.x ? gaze.x(t) : 0) + (from.x - (gaze.x ? gaze.x(0) : 0)) * gone(t), y: (t) => (gaze.y ? gaze.y(t) : 0) + (from.y - (gaze.y ? gaze.y(0) : 0)) * gone(t) };
    one.faces = actFace(one.one, { looks, gaze: glance, start, to, u: 1 });
    running.set(eyes, one.faces.at(-1));
    one.look = looks.reduce((look, [, next]) => ({ ...look, ...next }), start);
    if (calm) one.faces.forEach((animation) => animation.finish());
  }

  function breathe() {
    for (const [who, late] of [["lt", 0], ["three", 700]]) {
      const one = cast[who];
      run(one.breath, { sy: (t) => 1 + 0.016 * Math.sin((t / 2800) * Math.PI * 2), sx: (t) => 1 - 0.008 * Math.sin((t / 2800) * Math.PI * 2) }, { to: 2800, loop: true, delay: late });
      run(one.one.querySelector(".duo__lid"), { sy: track([2600, 1], [2665, 0.08], [2690, 0.08], [2780, 1]) }, { to: 4600, loop: true, delay: late });
    }
  }

  // ---------- the things ----------
  function makeThing(name) {
    const art = THINGS[name];
    const foot = art.foot ?? { x: art.w / 2, y: art.h };
    const outer = document.createElement("div");
    outer.className = "jy-thing";
    outer.dataset.thing = name;
    outer.innerHTML = `<div class="jy-act" style="left:${-foot.x}px;top:${-foot.y}px;width:${art.w}px;height:${art.h}px;transform-origin:${foot.x}px ${foot.y}px">${art.html}</div>`;
    return { name, node: outer, act: outer.firstChild, pose: null, z: null };
  }
  const poseHow = (p) => ({ x: () => p.x, y: () => p.y, r: () => p.r, s: () => p.s, o: () => 1 });

  function putThing(name, want, order) {
    const pose = { x: 0, y: 0, r: 0, s: 1, ...want };
    const z = want.z ?? "front";
    let thing = things.get(name);
    if (!thing) {
      thing = makeThing(name);
      things.set(name, thing);
      layers[z].append(thing.node);
      thing.pose = pose;
      thing.z = z;
      fill(thing);
      if (name === "pot") grow(grown, { quick: true });
      const at = want.at ?? 140 + order * 60;
      const way = want.from ?? { y: 14 };
      const size = way.s ?? 0.55;
      run(
        thing.node,
        {
          x: (t) => pose.x + (way.x ?? 0) * (1 - outQ(Math.min(1, t / 420))),
          y: (t) => pose.y + (way.y ?? 0) * (1 - outQ(Math.min(1, t / 420))),
          r: (t) => pose.r + (way.r ?? 0) * (1 - outQ(Math.min(1, t / 460))),
          s: (t) => pose.s * (size + (1 - size) * pop(Math.min(1, t / 400))),
          o: track([0, 0], [90, 1]),
        },
        { to: 480, delay: at },
      );
      return;
    }
    if (thing.z !== z) {
      layers[z].append(thing.node);
      thing.z = z;
    }
    const from = thing.pose;
    thing.pose = pose;
    const far = Math.hypot(pose.x - from.x, pose.y - from.y);
    if (far < 0.5 && Math.abs(pose.r - from.r) < 0.2 && Math.abs(pose.s - from.s) < 0.004) return;
    const now = poseOf(thing.node);
    const span = want.ms ?? Math.min(620, 380 + far * 0.9);
    const lift = want.lift ?? Math.min(38, far * 0.22);
    const p = (t) => io(Math.min(1, t / span));
    run(
      thing.node,
      {
        x: (t) => now.x + (pose.x - now.x) * p(t),
        y: (t) => now.y + (pose.y - now.y) * p(t) - lift * 4 * p(t) * (1 - p(t)),
        r: (t) => now.r + (pose.r - now.r) * p(t),
        s: (t) => now.sx + (pose.s - now.sx) * p(t),
        o: track([0, now.o], [120, 1]),
      },
      { to: span, delay: want.wait ?? 0, blend: false },
    );
  }

  function dropThing(name, way = {}) {
    const thing = things.get(name);
    if (!thing) return;
    things.delete(name);
    const now = poseOf(thing.node);
    const span = way.ms ?? 190;
    const into = way.into; // tucked away into someone, rather than gone
    const animation = run(
      thing.node,
      {
        x: track([0, now.x], [span, into ? into.x : now.x + (way.x ?? 0), io]),
        y: track([0, now.y], [span, into ? into.y : now.y + (way.y ?? 8), io]),
        r: track([0, now.r], [span, now.r + (way.r ?? 0)]),
        s: track([0, now.sx], [span, now.sx * (way.s ?? (into ? 0.12 : 0.72)), io]),
        o: into ? track([0, now.o], [span - 60, now.o], [span, 0]) : track([0, now.o], [span, 0]),
      },
      { to: span, blend: false },
    );
    const gone = () => {
      thing.node.remove();
      running.delete(thing.node);
      thing.node.querySelectorAll("*").forEach((piece) => running.delete(piece));
    };
    if (animation && !calm) animation.finished.then(gone, gone);
    else gone();
  }

  /** The words written on things (the name, the day, theirs): `[data-text]`, and the pictures. */
  const written = { name: "", month: "your day", day: "", says: "your person is here", picture: null, theirs: "", initial: "", theirPicture: null };
  function fill(thing) {
    thing.node.querySelectorAll("[data-text]").forEach((spot) => {
      const key = spot.dataset.text;
      if (written[key] === undefined) return;
      spot.textContent = written[key];
      if (key === "name") spot.style.setProperty("--fit", `${Math.max(11, Math.min(26, 190 / Math.max(6, [...written.name].length)))}px`);
    });
    const picture = thing.node.querySelector("[data-picture]");
    if (picture) {
      const src = written[picture.dataset.picture || "picture"];
      picture.hidden = !src;
      if (src && picture.src !== src) picture.src = src;
    }
  }
  function write(words) {
    Object.assign(written, words);
    things.forEach(fill);
  }

  /** How far the plant is: 0 nothing, 1 a sprout, 2 and 3 its leaves, 4 a bud, 5 the flower. */
  let grown = 0;
  const PARTS = [["sprout", 1, 1], ["stem", 2, 9], ["leaf-a", 2, 9], ["leaf-b", 3, 9], ["bud", 4, 4], ["bloom", 5, 9]];
  function grow(size, { at = 0, quick = false } = {}) {
    const pot = things.get("pot");
    if (!pot) {
      grown = size;
      return;
    }
    const was = pot.grown ?? 0;
    pot.grown = size;
    grown = size;
    for (const [name, first, until] of PARTS) {
      const part = pot.node.querySelector(`[data-piece="${name}"]`);
      const before = was >= first && was <= until, now = size >= first && size <= until;
      if (before === now) continue;
      if (quick) {
        part.style.opacity = now ? 1 : 0;
        continue;
      }
      const late = at + (first - Math.min(was + 1, first)) * 130;
      if (now) run(part, { s: track([0, 0.1], [460, 1, pop]), r: track([0, name.endsWith("a") ? -30 : name.endsWith("b") ? 30 : 0], [420, 0, outQ]), o: track([0, 0], [50, 1]) }, { to: 480, delay: late, blend: false });
      else run(part, { s: track([0, 1], [160, 0.5]), o: track([0, 1], [160, 0]) }, { to: 160, delay: late, blend: false });
    }
  }

  // ---------- what an act may do ----------
  const piece = (thing, name) => things.get(thing)?.node.querySelector(`[data-piece="${name}"]`);
  const director = {
    get detail() {
      return detail;
    },
    get calm() {
      return calm;
    },
    lt: (how, to = 1000) => run(cast.lt.one, how, { to }),
    three: (how, to = 1000) => run(cast.three.one, how, { to }),
    ltFace: (spec, to = 1000) => face("lt", { ...spec, to }),
    threeFace: (spec, to = 1000) => face("three", { ...spec, to }),
    walk,
    thing: (name, how, to = 1000, more = {}) => things.has(name) && run(things.get(name).act, how, { to, ...more }),
    piece: (name, part, how, to = 1000, more = {}) => run(piece(name, part), how, { to, ...more }),
    show: (name, part, on) => {
      const spot = piece(name, part);
      if (!spot) return;
      running.get(spot)?.cancel();
      running.delete(spot);
      spot.style.opacity = on ? 1 : 0;
    },
    breath: (who, how, to) => run(cast[who].breath, how, { to, loop: true }),
    put: putThing,
    drop: dropThing,
    has: (name) => things.has(name),
    write,
    written,
    grow,
    get grown() {
      return grown;
    },
    after,
    say: (event, value) => tell(event, value),
    /** A small thing that comes and goes by itself: a heart, a note, a z. */
    puff(name, how, to, { delay = 0, z = "front" } = {}) {
      if (calm) return;
      const thing = makeThing(name);
      thing.node.style.opacity = 0;
      layers[z].append(thing.node);
      const animation = bake(thing.node, how, { to, fill: "both" });
      animation.effect.updateTiming({ delay });
      const gone = () => thing.node.remove();
      animation.finished.then(gone, gone);
    },
  };

  // ---------- the acts ----------
  function rest() {
    const bits = ACTS[act]?.rest;
    if (!bits?.length || calm) return;
    const wait = (last < 0 ? 2600 : 4200) + Math.random() * 2600;
    after(wait, () => {
      if (!node.isConnected || document.hidden || detail.busy) return rest();
      last = (last + 1) % bits.length;
      bits[last](director, detail);
      rest();
    });
  }

  /**
   * Plays a step: everyone walks to their place, the things it doesn't use leave, the ones it shares
   * with the step before move over, the new ones arrive, and then the act itself. `held`: the two of
   * them are there already, carried (by hand, below).
   */
  function play(name, next = {}, { soon = 0, falls = false, held = false } = {}) {
    calm = still();
    timers.forEach(clearTimeout);
    timers = [];
    act = name;
    detail = next;
    last = -1;
    const plan = ACTS[name];
    if (next.words) write(next.words);
    const set = typeof plan.set === "function" ? plan.set(next, director) : plan.set;
    const there = {};
    for (const who of ["lt", "three"]) {
      const want = set[who];
      const { walk: spot, pose } = cast[who];
      if (want && held) there[who] = 0;
      else if (want) {
        spot.style.visibility = "visible";
        there[who] = walk(who, want, { delay: soon + (want.wait ?? 0), hops: want.hops, ms: want.ms, high: want.high, falls });
      } else if (Math.abs(pose.x) < OFF) {
        walk(who, { x: who === "lt" ? -OFF : OFF, y: 0, s: pose.s }, { hops: 2 });
        // Out of sight for good: on a small screen the edge isn't far enough away.
        const gone = () => Math.abs(cast[who].pose.x) === OFF && (spot.style.visibility = "hidden");
        if (calm) gone();
        else running.get(spot).finished.then(gone, () => {});
      }
    }
    for (const thing of [...things.keys()]) if (!set.things?.[thing]) dropThing(thing, set.away?.[thing]);
    Object.entries(set.things ?? {}).forEach(([thing, want], i) => putThing(thing, { ...want, at: (want.at ?? 140 + i * 60) + soon }, i));
    if (set.grow !== undefined) grow(set.grow, { at: soon + 420 });
    if (soon && !calm) after(soon, () => plan.play?.(director, next, there));
    else plan.play?.(director, next, there);
    breathe();
    rest();
  }

  // ---------- by hand ----------
  // The slideshow's pages (../intro/cast.js) carry the two of them, and their things, with the finger:
  // a pose for this frame, not a move. Letting go, the next act starts from there.
  function put(node, { x, y, s = 1, r = 0, sx = 1, sy = 1, o = 1 }) {
    running.get(node)?.cancel();
    running.delete(node);
    node.style.transform = `translate(${tidy(x)}px, ${tidy(y)}px) rotate(${tidy(r)}deg) scale(${tidy(s * sx * 100) / 100}, ${tidy(s * sy * 100) / 100})`;
    node.style.opacity = o === 1 ? "" : tidy(o);
  }
  function carry(who, pose) {
    const one = cast[who];
    one.walk.style.visibility = "visible";
    put(one.walk, pose);
    one.pose = { x: pose.x, y: pose.y, s: pose.s ?? 1 };
  }
  /** A thing, made if it isn't there; no pose: gone, at once. */
  function carryThing(name, pose, z = "front") {
    let thing = things.get(name);
    if (!pose) {
      if (!thing) return;
      things.delete(name);
      running.get(thing.node)?.cancel();
      running.delete(thing.node);
      thing.node.remove();
      return;
    }
    if (!thing) {
      thing = makeThing(name);
      thing.z = z;
      things.set(name, thing);
      layers[z].append(thing.node);
    }
    thing.pose = { r: 0, s: 1, ...pose };
    put(thing.node, thing.pose);
  }
  /** Where someone stands now, and nothing more happens by itself. */
  function holdStill() {
    timers.forEach(clearTimeout);
    timers = [];
    return Object.fromEntries(
      Object.entries(cast).map(([who, one]) => {
        const now = running.has(one.walk) ? poseOf(one.walk) : null;
        // (Its size now, on the way to another one: without the squash.)
        return [who, now ? { x: now.x, y: now.y, s: Math.sqrt(Math.abs(now.sx * now.sy)) } : { ...one.pose }];
      }),
    );
  }

  /** Something happened on the screen: a letter typed, a tap, an answer. */
  function tell(event, value) {
    const plan = ACTS[act];
    if (event === "busy") detail.busy = Boolean(value);
    (plan?.tell?.[event] ?? ACTS.any.tell[event])?.(director, value, detail);
  }

  return {
    node,
    lens: $(".jy-lens"),
    spots: { lt: $(".jy-spot--lt"), three: $(".jy-spot--three") },
    play,
    /** They were only held for a moment: what they do now and then goes on. */
    carryOn: () => rest(),
    tell,
    write,
    carry,
    carryThing,
    holdStill,
    get act() {
      return act;
    },
    /** Where its floor is in the slot, and its size (never more than 1, so it stays sharp). */
    place(x, y, k) {
      const lens = $(".jy-lens");
      lens.style.left = `${x}px`;
      lens.style.top = `${y}px`;
      $(".jy-set").style.transform = k === 1 ? "none" : `scale(${k})`;
    },
    stop() {
      timers.forEach(clearTimeout);
      timers = [];
      running.forEach((animation) => animation.cancel());
      running.clear();
    },
  };
}
