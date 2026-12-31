import { holdStill } from "./calm.js";
import { GO, bezier, during, glide, mix, together } from "../flight.js";
import { LEAN, deep, leans, partAt } from "./play.js";

// How an envelope and what's in it travel together (EnvelopeScene.jsx), as numbers only.
//
// Everything that moves follows from a handful of values, `q`: how far the envelope has come (`fly`), how far it has fallen away
// again (`fall`), the second of its act (`act`), how far the paper is out (`rise`) and grown (`grow`), … A way is a function of the
// time that gives them; the parts' places are worked out from them (`posesOf`), so whatever happens the paper and its envelope fit
// together. Hurried or turned round, the very same way is run faster or backwards, and its speed changes softly; sent somewhere
// else, the new way takes over the place and the speed the old one had.

const SOFT = bezier(0.45, 0, 0.16, 1);
const RISE = bezier(0.36, 0, 0.18, 1);
const DOWN = bezier(0.5, 0, 0.3, 1);
const FLY = bezier(0.38, 0, 0.12, 1);
const bump = (p) => Math.sin(Math.PI * Math.min(1, Math.max(0, p)));
const fallen = (p) => p * p;

/** In the envelope's own 200 x 150: its middle, where a paper's top edge is that stands out of it, and how wide that is. (Where one lies inside: kit.jsx ROOM.) */
const [MIDDLE, PEEK, PEEKS] = [75, -28, 158];
const SHOULDER = 58; // a paper whose foot is above this is clear of the pocket

export const HERE = { fly: 1, fall: 1, act: 0, rise: 1, grow: 1, lean: 0, peek: 0, press: 1, alpha: 1, ox: 0, oy: 0, ok: 1, or: 0 };

/**
 * The measures of one opening. `u`: px for one unit of the envelope; `w`, `h`: the paper where it will lie open; `from`: where the
 * envelope lies in the list, seen from the middle of the paper's place ({ x, y, k, r }), or null; `below`: how far it falls to be gone.
 */
export function stagingOf({ u, w, h, act, cut = false, room, from = null, far = false, below }) {
  const front = act.way === "front";
  const [rx, ry, rw, rh] = room;
  const k0 = front ? Math.min((rw * u) / w, (rh * u) / h) : (rw * u) / w;
  return { u, w, h, act, cut, front, k0, k1: (PEEKS * u) / w, aside: (rx + rw / 2 - 100) * u, tucked: front ? ry + rh / 2 : Math.min(ry + 58, 118), // (so low that nothing of it shows before the flap stands)
    sets: setsOut(act), from: from ?? { x: 0, y: 0, k: 1, r: 0 }, below, far, hop: Math.min(64, 30 + h * k0 * 0.14) };
}

/** When a paper sets out (ms): so that it comes into sight as the flap stands (the act only says when it could). */
function setsOut(act) {
  const keys = act.way === "front" ? null : act.parts.lining?.scaleY;
  return 1000 * (keys ? Math.max(act.paper, Math.min(act.paper + 0.14, keys.at(-1)[0] - 0.16)) : act.paper);
}
/** Where everything is for the values `q`: the scene (the envelope and all in it), and the paper seen from it. */
export function posesOf(g, q) {
  const { u, from, k0, h } = g;
  const away = 1 - q.fly;
  // It comes up off the table: a low arc, a hair of a turn, and there it is.
  const arc = bump(q.fly) * Math.min(46, Math.abs(from.y) * 0.1 + 14);
  const [x, y, r, k] = [from.x * away + q.ox, from.y * away - arc + q.oy, from.r * away - bump(q.fly) * 2.6 + q.or, mix(from.k, 1, q.fly) * q.ok];
  const S = { x: x + 10 * q.fall, y: y + g.below * q.fall, r: r + 5 * q.fall, k: k * (1 - 0.1 * q.fall) };
  // In the envelope, the paper goes wherever that goes; what it does on its own is mixed in.
  const small = mix(k0, g.k1, q.peek);
  const lies = mix((g.tucked - MIDDLE) * u + (g.front ? 0 : (h * k0) / 2), (PEEK - MIDDLE) * u + (h * g.k1) / 2, q.peek);
  const turn = (r * Math.PI) / 180;
  const inside = { x: x + (Math.cos(turn) * g.aside - Math.sin(turn) * lies) * k, y: y + (Math.sin(turn) * g.aside + Math.cos(turn) * lies) * k };
  const out = 1 - q.rise;
  const P = { x: inside.x * out + q.ox * q.rise, y: inside.y * out + q.oy * q.rise - g.hop * Math.sin((Math.PI / 2) * Math.min(1, q.rise / 0.8)) * (1 - q.grow), r: r * out + q.or * q.rise + bump(q.rise) * 1.6, k: mix(small * k, q.ok, q.grow) };
  const back = (-S.r * Math.PI) / 180;
  const [dx, dy] = [P.x - S.x, P.y - S.y];
  return {
    scene: S,
    paper: { x: (dx * Math.cos(back) - dy * Math.sin(back)) / S.k, y: (dx * Math.sin(back) + dy * Math.cos(back)) / S.k, r: P.r - S.r, k: P.k / S.k, bend: bump(q.rise) * 7 },
    P,
  };
}
/** When a paper that stays as small as it lies in there is clear of the pocket, on the way `q(t)`. */
function clearOf(g, q, ms) {
  if (g.front && !q(0).peek) return g.sets + 120;
  for (let t = q(0).peek ? 0 : g.sets; t < ms; t += 8) {
    const { scene, P } = posesOf(g, { ...q(t), grow: 0 });
    if (P.y + (g.h * P.k) / 2 < scene.y + (SHOULDER - MIDDLE) * g.u) return t;
  }
  return ms;
}

// ---------- the ways ----------

/** A closed one opens: from the list (or from below) to the paper in their hands. `ms` how long, `free` when the paper is clear of the pocket, `gone` when the envelope is out of sight. */
export function opening(g) {
  const { act, sets } = g;
  const clear = Math.max(act.out * 1000, sets + 360);
  const base = (t) => ({
    ...HERE,
    fly: during(t, 0, 460, FLY),
    alpha: g.far ? during(t, 0, 180) : 1,
    act: t / 1000,
    rise: during(t, sets, clear + 40, RISE),
    fall: fallen(during(t, sets + 40, clear + 50)),
  });
  const free = clearOf(g, base, clear + 40);
  const grown = Math.max(free - 70, sets + 60);
  const ms = Math.max(clear + 50, grown + 420);
  return { ms, free, gone: clear + 50, q: (t) => ({ ...base(t), grow: during(t, grown, ms, LAND_SOFT) }) };
}
const LAND_SOFT = bezier(0.4, 0, 0.14, 1);

/** One that lay open in the list (a letter read before) comes up, and its letter out of it. */
export function reopening(g, { settled }) {
  const base = (t) => ({ ...HERE, fly: during(t, 0, 440, FLY), alpha: g.far ? during(t, 0, 180) : 1, act: settled, lean: 1 - during(t, 40, 420, GO), peek: 1, rise: during(t, 180, 720, SOFT), fall: fallen(during(t, 250, 780)) });
  const free = clearOf(g, base, 760);
  const grown = Math.max(230, free - 80);
  return { ms: Math.max(880, grown + 430), free, gone: 740, q: (t) => ({ ...base(t), grow: during(t, grown, grown + 430, LAND_SOFT) }) };
}
/** Home into its envelope, which lies open in the list from now on. */
export function homeOpen(g, { settled }) {
  return { ms: 660, q: (t) => ({ ...HERE, alpha: g.far ? 1 - during(t, 440, 660) : 1, act: settled, grow: 1 - during(t, 0, 270, DOWN), rise: 1 - during(t, 20, 400, DOWN), fall: fallen(1 - during(t, 50, 400)), peek: 1, lean: during(t, 300, 640, GO), fly: 1 - during(t, 230, 660, bezier(0.5, 0, 0.2, 1)) }) };
}
/** Home into its envelope, which closes again: it's still waiting to be read. `wax`: its seal is pressed on once more. */
export function homeShut(g, { wax }) {
  const { act: open, ms: swift } = closing(g, 1.8);
  const shuts = 335; // (the paper is in as the flap comes down)
  const shut = shuts + swift;
  const leaves = shut - (wax ? 50 : 130);
  const ms = leaves + 400;
  return { ms, pressed: wax ? shut - 40 : shut, q: (t) => ({ ...HERE, alpha: g.far ? 1 - during(t, ms - 220, ms) : 1, grow: 1 - during(t, 0, 280, DOWN), rise: 1 - during(t, 30, 390, DOWN), fall: fallen(1 - during(t, 50, 400)), act: open * (1 - during(t, shuts, shut)), press: wax ? during(t, shut - 170, shut - 20) : 1, fly: 1 - during(t, leaves, ms, bezier(0.5, 0, 0.2, 1)) }) };
}
/** Closing is the act backwards from where the flap stands (what comes after that, a wink or a star, isn't missed). */
function closing(g, speed) {
  const act = g.sets / 1000 + 0.16;
  return { act, ms: (act * 1000) / speed };
}
/** Just written: it comes up, slips into its envelope, that closes, and it's off. */
export function sendingOff(g, { wax }) {
  const { act: open, ms: swift } = closing(g, 1.5);
  const shuts = 440;
  const shut = shuts + swift;
  const pressed = wax ? shut - 40 : shut;
  const goes = pressed + (wax ? 110 : -30);
  const ms = goes + 470;
  const off = (t) => during(t, goes, ms, bezier(0.6, 0, 0.8, 0.45));
  const up = (t) => during(t, 0, 420, GO);
  return {
    ms,
    pressed,
    q: (t) => {
      const p = off(t);
      const breath = bump(during(t, goes - 120, goes + 130));
      return {
        ...HERE,
        grow: 1 - during(t, 30, 330, DOWN),
        rise: 1 - during(t, 150, 500, DOWN),
        fall: fallen(1 - during(t, 90, 440)) * 0.9,
        act: open * (1 - during(t, shuts, shut)),
        press: wax ? during(t, pressed - 140, pressed + 20) : 1,
        ox: innerWidth * 0.36 * p * p,
        oy: (1 - up(t)) * innerHeight * 0.4 + breath * 14 + (wax ? bump(during(t, pressed, pressed + 140)) * 4 : 0) - innerHeight * 0.92 * p,
        ok: mix(1, 0.52, p) * (1 - breath * 0.02),
        or: 13 * p - 3.4 * breath,
        alpha: Math.min(during(t, 0, 140), 1 - during(p, 0.9, 1)),
      };
    },
  };
}

// ---------- running one ----------

const KEYS = Object.keys(HERE);
/** `way.q` run at another speed from now on (`to`: its end or its beginning), its speed changing softly. */
function warped(way, at, speed, rate, to) {
  const soft = 130;
  const T = (t) => {
    const p = Math.min(1, t / soft);
    return at + speed * t + (rate - speed) * (soft * (p ** 3 - p ** 4 / 2) + Math.max(0, t - soft));
  };
  let ms = 0;
  const there = (t) => (rate < 0 ? T(t) <= to : T(t) >= to);
  while (!there(ms) && ms < 6000) ms += 4;
  const within = (t) => Math.min(way.ms, Math.max(0, T(t)));
  return { ...way, T: within, base: way.base ?? way.q, ms: Math.max(ms, 30), whole: way.whole ?? way.ms, q: (t) => (way.base ?? way.q)(t >= ms ? to : within(t)) };
}

/**
 * Moves `nodes` (`[[element, (poses, q) => style], …]`) along `way`. `slip`: px the scene must still make
 * good (a finger had it), `thrown`: and how fast.
 */
export function run(g, nodes, way, { slip = 0, thrown = 0 } = {}) {
  const q = way.q;
  holdStill(way.ms + 40);
  const slid = slip || thrown ? glide(slip, 0, 320, { v: thrown }) : null;
  const every = 14;
  const n = Math.max(2, Math.round(way.ms / every));
  const frames = nodes.map(() => []);
  const depths = new Map();
  for (let i = 0; i <= n; i += 1) {
    const t = (i / n) * way.ms;
    const now = q(t);
    if (slid) now.oy += slid(t).at;
    const poses = posesOf(g, now);
    nodes.forEach(([node, frame], j) => {
      const { zIndex, ...style } = frame(poses, now);
      frames[j].push(style);
      if (zIndex === undefined) return;
      const deep = depths.get(node) ?? depths.set(node, []).get(node);
      if (deep.at(-1)?.[0] !== zIndex) deep.push([zIndex, t]);
    });
  }
  const timing = { duration: way.ms, fill: "both", easing: "linear" };
  const all = nodes.map(([node], j) => node.animate(frames[j], timing));
  // What lies over what changes at one moment: a switch of its own there. (In the same animation it would take the others off the graphics
  // chip, and as one that lasts the phone would work it out anew for every frame.)
  for (const [node, deep] of depths) deep.forEach(([zIndex, delay], i) => all.push(node.animate([{ zIndex }, { zIndex }], { delay, duration: 1, fill: i ? "forwards" : "both" })));
  const { finished, goOn, drop } = together(all);
  const time = () => Math.min(way.ms, Number(all[0].currentTime) || 0);
  const self = {
    all,
    finished,
    goOn,
    drop,
    way,
    clock: time,
    now() {
      const t = time();
      const [a, b] = [q(t), q(Math.min(way.ms, t + 8))];
      return { q: a, v: Object.fromEntries(KEYS.map((key) => [key, (b[key] - a[key]) / 8])) };
    },
    /** How far along the way it is, and how fast it goes. */
    at() {
      const t = time();
      return way.T ? { t: way.T(t), speed: (way.T(t + 8) - way.T(t)) / 8 } : { t, speed: 1 };
    },
    /** In how many ms it comes to the moment `T` of its way. */
    until(T) {
      const t = time();
      if (!way.T) return Math.max(0, T - t);
      let ms = t;
      while (ms < way.ms && way.T(ms) < T) ms += 8;
      return ms - t;
    },
    /** On along the same way at another speed; `back`: the way it came. */
    turn(rate, { back = false, slip: still = 0, thrown: v = 0 } = {}) {
      const { t, speed } = self.at();
      const next = run(g, nodes, warped({ ...way, ms: way.whole ?? way.ms }, t, speed, back ? -rate : rate, back ? 0 : (way.whole ?? way.ms)), { slip: still, thrown: v });
      next.goOn();
      self.drop();
      return next;
    },
  };
  return self;
}

export const sceneFrame = ({ scene: { x, y, r, k } }, q) => ({ transform: `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${r.toFixed(3)}deg) scale(${k.toFixed(5)})`, opacity: +Math.min(1, Math.max(0, q.alpha)).toFixed(3) });
/** The same for a paper that turns round the middle of its top edge, `h` high. */
export function paperFrame(h) {
  return ({ paper: { x, y, r, k, bend } }) => {
    const a = (r * Math.PI) / 180;
    return { transform: `translate3d(${(x + (Math.sin(a) * k * h) / 2).toFixed(2)}px, ${(y + ((1 - Math.cos(a) * k) * h) / 2).toFixed(2)}px, 0) rotate(${r.toFixed(3)}deg) scale(${k.toFixed(5)})${bend > 0.05 ? ` perspective(1000px) rotateX(${bend.toFixed(2)}deg)` : ""}` };
  };
}
/** What each part of the envelope does at the second `q.act` of its act; `u`: px for a unit, `over`: how far below the flap's hinge its own is. */
export function partFrame(act, name, u, over = 0) {
  const back = leans(act, name);
  return (_, q) => {
    const p = partAt(act, name, Math.max(0, q.act));
    const leant = back && q.lean ? mix(1, LEAN, q.lean) : 1;
    const style = { transform: `translate3d(${(p.x * u).toFixed(2)}px, ${((p.y * leant + over * (leant - 1)) * u).toFixed(2)}px, 0) rotate(${p.rotate.toFixed(2)}deg) scale(${p.scaleX.toFixed(4)}, ${(p.scaleY * leant).toFixed(4)})`, opacity: +p.opacity.toFixed(3) };
    if (p.z !== undefined) style.zIndex = deep(p.z);
    return style;
  };
}
