// A dog's skeleton at work: where its bones are at this moment, and how they get from one pose to the next.
//
// A pose (poses.js) is only where the bones want to be. Each angle goes there on a spring of its own, from wherever it is: the hips
// first, the back, the neck and the head after them, ears, tail and the tag on its collar last. So nothing ever jumps, and
// everything follows a moment later. Between two poses lies a way (wayTo): nobody goes from lying to standing in one.
// A foot that stands on the ground stays on that very spot while the body moves over it; one that has to be elsewhere is
// lifted, carried and set down there, also while it turns round (turn.js, ground.js). Walking (gaits.js), breath, its ears that listen by themselves, and what it does now and
// then (moves.js) lie on top.
//
// Units are the drawing's own (one sheet with the little ones of the Us page: the ground at 86, looking right). No page in here.
import { RAD, bend, clamp, ease, mix, reach } from "../bones.js";
import { GAITS, carried, farOf, gaitFor, swing } from "./gaits.js";
import { headEnds } from "./head.js";
import { POSES, homeOf, poseOf, wayTo } from "./poses.js";
import { MOVES, moveAt } from "./moves.js";
import { LEGS, ORDER, aheadNow, apart, fromGround, landed, onGround, plan, plant, toGround } from "../ground.js";
import { Bow, FROM_ABOVE, MIDDLE, Turn, asSpring } from "../turn.js";
import { Rests } from "../rests.js";
import { Wag } from "./wag.js";

export const GROUND = 86;
export { LEGS };
// (Round in front of it, along the ground, to its nose.)
const WRAPPED = [-64, -150, -178, -192];
const LIES = [-44, -24, 0, 12];
// What can fly: from where, how fast (at least, up to so much more), how big.
const BITS = {
  crumb: { at: "mouth", vx: [-9, 26], vy: [-40, 26], r: [0.8, 0.7] },
  drop: { at: "mouth", vx: [-8, 20], vy: [-20, 26], r: [0.8, 0.5] },
  snot: { at: "nose", vx: [30, 34], vy: [-14, 30], r: [0.7, 0.5] },
  earth: { at: "paw", vx: [-96, 50], vy: [-74, 44], r: [1.3, 1.5] },
};
// In the air, from taking off (-1) over the top (0) to coming down (1): where its feet are and how its back bends.
const AIR = [
  { fn: [7, -11], ff: [11, -9], bn: [-15, 0], bf: [-18, 2], paws: [46, 40, 62, 58], back: [2, 6], neck: -14 },
  { fn: [11, -12], ff: [15, -10], bn: [-9, -8], bf: [-12, -7], paws: [30, 24, 56, 50], back: [11, -9], neck: -10 },
  { fn: [12, 1], ff: [16, -1], bn: [-3, -10], bf: [-6, -10], paws: [6, 4, 34, 30], back: [-7, -4], neck: 9 },
];
// Where along its back (0: its tail, 1: its nose) its hips, its middle, its chest and its head are, for a hand that goes over it.
const PARTS = [0.2, 0.44, 0.68, 0.92];
const TAU = 6.28319;

const feetUp = (rig, k) => rig.feet[k].up;
/** The springs of one foot, one step on. True: it's off the ground. */
function loose(r, f, dt, h, n) {
  f.free = clamp((f.free ?? 0) + (f.up ? dt * 4.5 : -dt * 6), 0, 1);
  for (let i = 0; i < n; i++) f.turn.step(h), f.size.step(h), f.beans.step(h);
  if (!f.up) return false;
  for (let i = 0; i < n; i++) f.ux.step(h), f.uy.step(h);
  f.paw = 0;
  return true;
}
/** What's a dog's own in ground.js. */
const OWN = {
  springs: ["ux", "uy", "turn", "size", "beans"],
  ahead: (r) => [r.b.reachOut ?? 0, r.b.reachOut ?? 0],
  beats: (r) => GAITS[r.gait].beat,
  loose,
  swing: (r, k, w, u) => {
    const [x, y, paw] = swing(u);
    return [x, 0, y * r.pace.up * (r.b.lift ?? 1) * (k[0] === "f" ? r.b.prance ?? 1 : 1) + w.high * (1 - u), paw + (w.paw - 14) * (1 - u) ** 3];
  },
};

class Spring {
  constructor(at, beats, still) {
    this.at = this.to = at;
    this.v = 0;
    this.k = (beats * TAU) ** 2;
    this.c = 2 * still * beats * TAU;
  }
  step(dt) {
    this.v += ((this.to - this.at) * this.k - this.v * this.c) * dt;
    this.at += this.v * dt;
  }
  get calm() {
    return Math.abs(this.to - this.at) < 0.04 && Math.abs(this.v) < 0.2;
  }
}

/** `breed`: breeds.js. */
export class Rig {
  constructor(breed, pose = "sit") {
    this.b = breed;
    this.cat = false;
    this.own = OWN;
    // How heavy it is: a small one is there at once, a big one swings on.
    const q = breed.quick ?? 1;
    const flow = 0.74;
    const s = (beats, still = flow, at = 0) => new Spring(at, beats * q, still);
    const far = Math.min(1, 34 / (breed.long[0] + breed.long[1])); // (a long back swings slower)
    const ear = breed.ears.hangs ? [1.9, 0.34] : [3.4, 0.42];
    this.s = {
      hx: s(2.4, 0.86), hy: s(2.5, 0.8), low: s(2.3 * far), up: s(2.15 * far),
      neck: s(2), long: s(2), head: s(2.1, 0.66), yaw: s(2.3, 0.86, 1), pitch: s(2.4, 0.82),
      roll: s(1.5, 0.9), flop: s(1.5, 0.78), plump: s(1.6, 0.9, 1), short: s(1.8, 0.9, 1), flat: s(1.9, 0.76), heel: s(3, 1), arms: s(3, 1), wrap: s(1.3, 0.96),
      t0: s(1.9, 0.62), t1: s(1.55, 0.58), t2: s(1.25, 0.54), t3: s(1.05, 0.52),
      ear: s(ear[0], ear[1]), ear2: s(ear[0] * 0.92, ear[1]), tip: s(ear[0] * 0.8, 0.26), tip2: s(ear[0] * 0.74, 0.26),
      lids: s(5, 1), joy: s(4.4, 0.9), jaw: s(4.4, 0.86), gx: s(6, 0.95), gy: s(6, 0.95), brow: s(3, 0.9),
      tag: s(1.8, 0.15), wag: s(1.5, 1), lean: s(1.8, 0.66), skid: s(3.2, 0.72), load: s(4.2, 0.9), hand: s(4.6, 0.9), press: s(3.2, 0.42, 1), sad: s(1, 1), leanR: s(2.6, 0.7), tongue: s(3.4, 0.9),
    };
    // Turning round is no spring (turn.js), but the engine reads and sets it like one.
    this.turner = new Turn();
    this.bow = new Bow();
    this.bent = false;
    this.sides = { b: 1, f: 1 };
    this.turnK = 1;
    Object.defineProperty(this.s, "turn", { value: asSpring(this.turner, false) });
    Object.defineProperty(this.s, "turnHead", { value: asSpring(this.turner, true) });
    this.dt = 1 / 60;
    this.feet = {};
    for (const k of LEGS) this.feet[k] = { x: 0, y: 0, paw: 0, up: 0, ux: s(3.2, 0.82), uy: s(3.2, 0.78), turn: s(3.4, 0.74), size: s(2.4, 1, 1), beans: s(3, 1), step: null, swing: null };
    this.t = Math.random() * 9;
    this.breath = Math.random();
    this.round = Math.random();
    this.gait = "walk";
    this.pace = { beat: { ...GAITS.walk.beat }, stands: GAITS.walk.stands, up: 1, far: farOf(breed, "walk") };
    this.left = null; // what the way of going before this one still does to its body
    this.going = 0; // 0: it stands, 1: it walks
    this.walking = false;
    this.wags = new Wag(breed);
    this.rests = new Rests(this.t);
    this.pose = pose;
    this.way = [];
    this.move = null;
    this.look = null;
    this.lid = 0;
    this.blinkAt = this.t + 1 + Math.random() * 3;
    this.hears = { at: this.t + 2 + Math.random() * 4, near: 0, far: 0, until: 0 };
    this.front = 0;
    this.cheek = Math.max(...breed.head.skull.map(([x]) => Math.abs(x))); // how wide its head is
    this.bits = [];
    this.sleeps = false;
    this.happy = false; // its eyes are two bows
    this.panting = 0;
    this.aim(pose);
    this.rest();
  }

  // ---------- where it wants to be ----------
  aim(name) {
    this.pose = name;
    const p = poseOf(name);
    const own = this.b.poses?.[name] ?? (p.of ? this.b.poses?.[p.of] : null) ?? {};
    const mine = this.b.poses?.[name] ?? {};
    const s = this.s;
    const v = (key, i, rest = 0) => (mine[key] ?? (POSES[name]?.[key] ? p[key] : own[key]) ?? p[key])?.[i] ?? rest;
    s.hx.to = v("hip", 0);
    // (Down on the ground is down on the ground, however long its legs are.)
    const deep = v("hip", 1);
    const drop = GROUND - 0.4 - (this.b.hip[1] + this.b.round[0]);
    s.hy.to = p.seat ? drop + (deep - 11) * 0.6 : deep * Math.min(1, drop / 11);
    s.low.to = v("back", 0) + (p.more?.[0] ?? 0);
    s.up.to = v("back", 1) + (p.more?.[1] ?? 0);
    s.neck.to = v("neck", 0);
    s.long.to = v("neck", 1);
    const of = (key, rest) => mine[key] ?? (POSES[name]?.[key] !== undefined ? p[key] : own[key]) ?? p[key] ?? rest;
    s.head.to = of("head", 0);
    this.face = of("face", [1, 0]);
    s.roll.to = p.roll ?? 0;
    s.plump.to = of("plump", 1);
    s.heel.to = p.heel ?? 0;
    s.flat.to = p.flat ?? 0;
    s.short.to = of("short", 1);
    s.arms.to = p.arms ?? 0;
    const tail = of("tail", [0, 0, 0, 0]);
    for (let i = 0; i < 4; i++) s[`t${i}`].to = tail[i];
    s.wrap.to = p.wrap ?? 0;
    // (On its back the hanging ones fall away from its face.)
    s.flop.to = p.roll === 2 && this.b.ears.hangs ? 1 : 0;
    s.ear.to = s.ear2.to = (p.ears ?? 0) * (this.b.ears.hangs ? (p.roll === 2 ? 0 : 0.6) : 1);
    this.shut = p.lids ?? 0;
    this.jawTo = p.jaw ?? 0;
    this.front = p.front ?? 0;
    this.air = p.air ?? 0;
    // Its front feet stand under its chest, wherever that is now.
    const { back, long } = this.b;
    const over = (dx, low2, up2, k) => dx + k * (Math.cos((back[0] + low2) * RAD) * long[0] + Math.cos((back[1] + up2) * RAD) * long[1]);
    const under = p.under ? over(s.hx.to, s.low.to, s.up.to, s.short.to) - over(0, 0, 0, 1) : 0;
    for (const k of LEGS) {
      const f = this.feet[k];
      const up = own.up?.[k] ?? p.up?.[k];
      const size = p.small?.[k] ?? 1;
      f.size.to = size;
      f.turn.to = own.paws?.[k] ?? p.paws?.[k] ?? 0;
      f.beans.to = p.beans?.[k] ?? 0;
      if (up) {
        // Off the ground: from where it stood, on a spring.
        if (!f.up) (f.up = 1), (f.ux.at = aheadNow(this, k) - this.s.hx.at), (f.uy.at = f.y - this.s.hy.at * 0.4), (f.ux.v = f.uy.v = 0), (f.turn.at = f.paw + f.turn.at), (f.step = f.swing = null);
        f.ux.to = up[0];
        f.uy.to = up[1];
      } else {
        const want = (own.feet?.[k] ?? (p.feet?.[k] ?? 0) * (this.b.step ?? 1)) + (k[0] === "f" ? under : 0);
        if (f.up) (f.up = 0), plant(this, k, f.ux.at + this.s.hx.at), (f.y = Math.min(0, f.uy.at + this.s.hy.at * 0.4)), (f.lands = name === "land" && f.y > (k[0] === "f" ? -7.5 : -4.5)), f.lands && ((f.y = f.free = 0), (f.turn.at = clamp(f.turn.at, -12, 12))), (f.step = { from: f.x, high: f.y, t: 0, ms: name === "land" ? 0.07 + Math.abs(f.y) * 0.004 : 0.16 + Math.min(0.12, Math.abs(f.y) * 0.005), land: true, flat: name === "land" });
        f.want = want;
      }
    }
  }

  /** On its way to `name`. `quick`: without the way (a jump, being picked up). */
  go(name, { quick = false } = {}) {
    const last = this.way.length ? this.way.at(-1)[0] : this.pose;
    if (last === name) return;
    this.way = quick ? [[name, 0]] : wayTo(this.pose, name);
    this.next();
  }
  next() {
    const one = this.way.shift();
    if (!one) return;
    this.wait = (one[1] / 1000) / Math.sqrt(this.b.quick ?? 1) / (this.brisk && !this.slow && !this.low ? 1.7 : 1); // (`brisk`: somebody calls)
    this.kick(this.pose, one[0]);
    this.aim(one[0]);
    if (!one[1]) this.way.length = 0;
  }
  /** Where it's going to be once it's there. */
  get end() {
    return this.way.length ? this.way.at(-1)[0] : this.pose;
  }
  /** What's loose hears of it first the wrong way round. */
  kick(from, to) {
    const s = this.s;
    if (to === "land") (s.press.v -= 2.4), (s.ear.v -= 200), (s.tag.v += 240), (s.head.v += 60), (s.tip.v -= 240), (s.tip2.v -= 220);
    if (to === "sit") (s.ear.v += 60), (s.press.v -= 0.8), (s.tip.v += 60);
    if (to === "lie") s.press.v -= 0.5;
    if (to === "rise") (s.head.v += 50), (s.ear.v -= 60);
    if (to === "held") (s.tag.v += 220), (s.t0.v -= 160);
    if (to === "drop") s.ear.v -= 90;
  }

  /** Straight there: for pictures, and for the first moment. */
  rest() {
    const { s } = this;
    s.joy.to = this.happy ? 1 : 0;
    for (const one of Object.values(s)) (one.at = one.to), (one.v = 0);
    s.yaw.at = s.yaw.to = clamp(this.face?.[0] ?? 1, -1, 1);
    s.pitch.at = s.pitch.to = this.face?.[1] ?? 0;
    s.lids.at = s.lids.to = this.sleeps ? 1 : this.shut;
    for (const k of LEGS) {
      const f = this.feet[k];
      for (const key of ["ux", "uy", "turn", "size", "beans"]) (f[key].at = f[key].to), (f[key].v = 0);
      f.step = f.swing = null;
      f.free = f.up ? 1 : 0;
      f.y = f.paw = 0;
      f.hop = f.due = null;
      f.z = 0;
      if (!f.up) f.x = f.want ?? 0;
    }
    this.turnTo(this.turner.k, { now: true });
    this.deep = this.air ? 1 : 0;
    this.way.length = 0;
    this.wait = 0;
    return this;
  }

  // ---------- going ----------
  /** The body has moved `by` (units, ahead) at `speed` units a second: the planted feet stay behind, the others hurry. */
  carry(by, speed) {
    const { pace: w } = this;
    if (!this.walking) {
      this.walking = true;
      // It begins with the foot that has the furthest to go.
      this.gait = "walk";
      for (const k of LEGS) (this.feet[k].step = null), (this.feet[k].swing = null), (w.beat[k] = GAITS.walk.beat[k]);
      Object.assign(w, { stands: GAITS.walk.stands, up: 1, far: farOf(this.b, "walk") });
      this.left = null;
      this.round = 0.62;
      this.late = 0;
    }
    this.speed = speed;
    const next = gaitFor(speed / this.b.stride, this.gait);
    if (next !== this.gait) {
      const was = this.carries(), to = carried(next, (this.round + (this.late ?? 0) + 1) % 1, this.b);
      this.left = Object.fromEntries(Object.keys(to).map((key) => [key, was[key] - to[key]]));
      this.gait = next;
    }
    const g = GAITS[next];
    // (Turning on the spot it steps as well, with hardly any way to go.)
    const { turner } = this, go = by / (this.b.stride * w.far);
    const on = this.bent ? Math.max(Math.abs(go), (Math.abs(turner.chest.v) + Math.abs(turner.hips.v)) * this.dt * 0.13) : go;
    this.round = (this.round + on) % 1;
    // From one way of going into the next while it goes: each foot's beat moves over, never faster than the round itself.
    if (!this.hops)
      for (const k of LEGS) {
        const off = ((g.beat[k] - w.beat[k] + 1.5) % 1) - 0.5;
        w.beat[k] = (w.beat[k] + clamp(off, -on * 0.3, on * 0.3) + 1) % 1;
      }
    w.stands += clamp(g.stands - w.stands, -on * 0.5, on * 0.5);
    w.up += (g.up - (w.up ?? 1)) * Math.min(1, Math.abs(on) * 4);
    w.far += clamp(farOf(this.b, next) - w.far, -on * 1.2, on * 1.2);
    this.late = Math.abs(this.late) < on * 0.4 ? 0 : this.late - Math.sign(this.late) * on * 0.4;
    const to = Math.acos(clamp(turner.k, -1, 1)), [cx, cz] = [Math.cos(to), Math.sin(to)];
    for (const k of LEGS) {
      const f = this.feet[k];
      if (f.up) continue;
      if (this.bent) (f.gx -= by * cx), (f.gz -= by * cz);
      else f.x -= by;
    }
  }
  /** What going does to its body now, with what's left of the way it went before. */
  carries() {
    const w = carried(this.gait, (this.round + (this.late ?? 0) + 1) % 1, this.b);
    if (this.left) for (const key in w) w[key] += this.left[key];
    return w;
  }
  halt() {
    this.walking = this.ending = false;
    this.speed = 0;
  }
  /** It turns round to face `dir` (1 or -1): its nose first, then its chest, its hips, its tail (turn.js). `quick`: in how much of its time. */
  turnTo(dir, { now = false, quick = 1 } = {}) {
    const { s, turner } = this;
    if (now) {
      turner.now(dir);
      this.turnK = dir;
      if (this.bent) {
        this.bent = false;
        for (const k of LEGS) (this.feet[k].x = this.feet[k].want ?? 0), (this.feet[k].hop = this.feet[k].due = null), (this.feet[k].y = this.feet[k].z = 0);
      }
      if (turner.bent) (this.bent = true), this.bowNow(), this.standOnBow(); // (half round, and it stays like that)
      return;
    }
    if (turner.k === dir) return;
    turner.aim(dir, quick);
    turner.aimHead(dir, quick);
    this.quick = quick;
    s.ear.v += 40;
    s.tip.v += 160;
    s.tip2.v += 160;
    s.tag.v += 160;
  }
  /** How far on in turning round: 0 at rest, 1 halfway. */
  get turning() {
    return Math.min(1, Math.abs(this.turner.k - this.s.turn.at));
  }
  /** Its turning, and its feet's: from the first moment on until everything stands again. */
  round_(dt, h, n) {
    const { turner } = this;
    if (turner.k !== this.turnK) {
      if (!this.bent && turner.done) (this.bent = true), this.bowNow(), this.standOnBow(); // (it's simply shown that way)
      else {
        if (!this.bent) toGround(this), (this.bent = true), (this.sides.b = this.sides.f = Math.cos(turner.hips.at) < 0 ? -1 : 1);
        if (Math.abs(turner.k - this.turnK) > 0.4) plan(this, this.quick ?? 1);
      }
      this.turnK = turner.k;
      this.quick = 1;
    }
    turner.step(dt);
    if (this.bent) this.bowNow(), onGround(this, dt, h, n);
    else this.stepFeet(dt, h, n);
    if (this.bent && !turner.bent && landed(this)) fromGround(this), (this.bent = false);
  }
  bowNow() {
    const { hip, chest } = this.spine();
    this.bow.set(hip[0] - MIDDLE, chest[0] - MIDDLE, this.turner.hips.at, this.turner.chest.at);
  }
  /** (Half turned for good, as in the film: its feet stand where such a body has them.) */
  standOnBow() {
    this.sides.b = this.sides.f = Math.cos(this.turner.hips.at) < 0 ? -1 : 1;
    for (const k of LEGS) if (!this.feet[k].up) plant(this, k, this.feet[k].want ?? 0);
  }

  doMove(name, { again = 1 } = {}) {
    const one = MOVES[name];
    if (!one) return 0;
    if (this.move && this.now) this.dropMove();
    this.move = { name, one, t: 0, ms: one.ms / 1000, again };
    if (one.pose) this.go(one.pose);
    return one.ms * again;
  }
  endMove() {
    if (!this.move) return;
    const { one } = this.move;
    this.dropMove();
    if (one.pose && this.end === one.pose && one.then !== null) this.go(one.then ?? homeOf(one.pose));
  }

  /** Something else comes up in the middle of it: what its body was just doing fades within a sixth of a second. */
  dropMove() {
    this.move = null;
    if (this.now) this.cut = { now: this.now, left: 1 };
  }

  // ---------- what it feels ----------
  /**
   * Something has happened at a point as it sees it (`x` ahead 1, behind -1; `y` up 1, down -1): what's quick in it answers in the
   * very next frame, whatever else it's doing. The rest (does it get up, come, wag) is up to life.js.
   */
  notice(kind, { x = 0, y = 0, hard = 1, zone = "back", rides = false } = {}) {
    const { s, hears } = this;
    const hangs = this.b.ears.hangs;
    if (kind === "touch") {
      // Its skin gives, an ear goes back, its eyes narrow for a moment.
      const k = hard * (this.sleeps ? 0.6 : 1);
      s.press.v -= 1.9 * k;
      s.ear.v += (hangs ? 150 : 260) * k;
      s.ear2.v += (hangs ? 110 : 190) * k;
      s.tag.v += 130 * k;
      if (!this.sleeps) s.lids.v += 26 * k;
      s.leanR.v += { chin: -110, cheek: -60, head: 90, back: 34, belly: 20, tail: -20 }[zone] * k;
      if (zone === "tail") (s.t0.v += 240), (s.t1.v += 120);
      if (zone === "back" || zone === "belly") s.low.v -= 22 * k;
    } else if (kind === "finger" || kind === "sound") {
      // Its ears are there first, before it has looked.
      const much = (hangs ? 13 : 20) * (x < -0.2 ? 1 : -0.8);
      hears.near = much;
      hears.far = kind === "sound" ? 0 : much * 0.8;
      hears.until = this.t + 0.45 + Math.random() * 0.3;
      hears.at = Math.max(hears.at, this.t + 2.5);
      if (kind === "finger") (s.ear.v -= 60), (s.neck.v += 16 + 20 * Math.max(0, y)), (s.head.v -= 14);
    } else if (kind === "tap") (s.press.v -= 1.2 * hard), (s.head.v += zone === "chin" ? -90 : 80), (s.ear.v += 170), (s.tag.v += 160), (s.t0.v += 130);
    else if (kind === "call") (s.ear.v -= hangs ? 130 : 210), (s.ear2.v -= hangs ? 120 : 190), (s.neck.v += 110), (s.up.v += 40), (s.head.v -= 60), (s.t0.v += 190);
    else if (kind === "scroll") {
      // What hangs hears of it: the page goes past, or takes it along.
      const k = y * (rides ? 1 : 0.5);
      (s.ear.v += 46 * k), (s.ear2.v += 42 * k), (s.tag.v += 40 * k), (s.t0.v -= 40 * k), (s.t1.v -= 34 * k);
      if (rides) s.press.v -= 0.14 * k;
    }
  }
  /** Every frame a hand goes over it: which part, how far along it (0 to 1) and how fast (units a second, ahead); null: it's gone. */
  under(zone, along = 0.5, speed = 0) {
    const { s } = this;
    if (!zone) return void ((s.hand.to = 0), (this.palm = null));
    if (!this.palm) this.handAt = along;
    this.palm = { zone, along, speed };
    s.hand.to = 1;
  }
  /** Moved from outside, in units a second, each second: what's loose stays behind (step() does it). */
  push(ax, ay) {
    this.pushed = [clamp(ax, -4200, 4200), clamp(ay, -4200, 4200)];
  }
  /** How hard it brakes, and how near it is to leaping: 0 to 1. */
  skid(k) {
    this.s.skid.to = k;
  }
  setOff(k) {
    this.s.load.to = k;
  }
  /** Every frame in the air. `k`: -1 on its way up, 0 at the top, 1 coming down; `tip`: how far its body is turned with it. */
  inAir({ k = 0, high = 99, tip = 0 } = {}) {
    if (this.pose !== "leap" && this.pose !== "drop") return;
    // (Close to the ground it reaches for it.)
    const at = clamp(k + (k > 0 ? clamp(1 - high / 40, 0, 1) * 0.5 : 0), -1, 1);
    const [a, b, t] = at < 0 ? [AIR[0], AIR[1], at + 1] : [AIR[1], AIR[2], at];
    const { s, feet } = this;
    LEGS.forEach((leg) => {
      const f = feet[leg];
      if (!f.up) return;
      f.ux.to = mix(a[leg][0], b[leg][0], t);
      f.uy.to = mix(a[leg][1], b[leg][1], t);
    });
    ["fn", "ff", "bn", "bf"].forEach((leg, i) => feet[leg].up && (feet[leg].turn.to = mix(a.paws[i], b.paws[i], t)));
    s.low.to = mix(a.back[0], b.back[0], t);
    s.up.to = mix(a.back[1], b.back[1], t);
    s.neck.to = mix(a.neck, b.neck, t);
    // (Its head stays level, whatever the rest does.)
    s.head.to = -tip * 0.45;
  }
  /** It has landed: its shoulders take it first, then its back. */
  touchDown(hard, speed = 0) {
    const { s } = this;
    s.up.v -= 70 * hard;
    s.hy.v += 26 * hard;
    s.neck.v -= 60 * hard;
    s.low.v += 30 * hard;
    if (speed > 60) s.skid.v += Math.min(9, speed * 0.03);
  }

  /** `x` ahead (1) or behind (-1), `y` up (1) or down (-1); null: at nothing. `near`: it turns its head too. */
  lookAt(at) {
    this.look = at;
  }

  /** What the last move left, on its way to nothing. */
  fading(dt) {
    if (!this.cut || (this.cut.left -= dt * 6.4) <= 0) return (this.cut = null);
    const k = ease(this.cut.left), out = {};
    for (const [key, was] of Object.entries(this.cut.now)) {
      if (typeof was === "number" && key !== "yaw" && key !== "pitch") out[key] = was * k;
      else if (Array.isArray(was)) out[key] = was.map((v) => v * k);
    }
    return out;
  }
  /** Both together: what fades and what begins. */
  static sum(a, b) {
    if (!a || !b) return a ?? b;
    const out = { ...a };
    for (const [key, v] of Object.entries(b)) out[key] = Array.isArray(v) ? v.map((x, i) => x + (a[key]?.[i] ?? 0)) : typeof v === "number" && typeof a[key] === "number" ? v + a[key] : v;
    return out;
  }

  step(dt) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    this.dt = dt;
    const { s } = this;
    if (this.wait > 0 && (this.wait -= dt) <= 0) this.next();

    // --- what it looks at: eyes, then head, then neck
    const m = this.move;
    const now = (this.now = Rig.sum(this.fading(dt), m ? moveAt(m.one, m.t / m.ms) : null) ?? null);
    const asleep = (this.shut || this.sleeps) && !now?.awake;
    const look = asleep ? null : (this.glance ?? this.look); // (a finger that has just come is looked at first)
    s.gx.to = clamp((look ? look.x * 2 : 0) + (now?.eyes?.[0] ?? 0), -2.2, 2.2);
    s.gy.to = clamp((look ? -look.y * 1.7 : 0) + (now?.eyes?.[1] ?? 0), -1.8, 1.7);
    this.lookT = look ? Math.min(1, (this.lookT ?? 0) + dt * 7) : 0;
    const late = this.lookT;
    const turned = this.face[0] !== 1;
    s.yaw.to = turned ? this.face[0] : look ? mix(1, look.x < -0.55 ? -1 : clamp(0.45 + look.x * 0.75, -0.2, 1.15), late) : 1;
    s.pitch.to = this.face[1] + (look ? look.y * 0.8 * late : 0);
    if (now?.yaw != null) (s.yaw.to = now.yaw), (s.pitch.to = now.pitch);
    s.joy.to = this.happy || now?.happy ? 1 : 0;
    s.jaw.to = this.jawTo;
    s.brow.to = look ? clamp(look.y * 0.5, 0, 0.45) : 0;

    // (It begins once it sits or lies the way it needs to.)
    if (m && !(this.wait > 0) && (!m.one.pose || (m.ready = (m.ready ?? 0.16) - dt) < 0)) {
      const was = m.t / m.ms;
      m.t += dt;
      if (m.one.bits) for (const [when, what] of m.one.bits) if (when >= was && when < m.t / m.ms) this.throwBit(what);
      if (m.t >= m.ms) {
        if (m.one.hold) m.t -= m.ms;
        else if (--m.again > 0) m.t = 0;
        else this.endMove();
      }
    }

    if (this.pushed) {
      const [ax, ay] = this.pushed;
      this.pushed = null;
      (s.t0.v += (ax * 0.42 + ay * 0.3) * dt), (s.t1.v += (ax * 0.4 + ay * 0.26) * dt), (s.t2.v += ax * 0.36 * dt), (s.t3.v += ax * 0.3 * dt);
      (s.tip.v += ax * 0.5 * dt), (s.tip2.v += ax * 0.44 * dt), (s.tag.v += ax * 0.3 * dt), (s.ear.v -= ay * 0.2 * dt);
      (s.leanR.v -= ax * 0.05 * dt), (s.neck.v += ay * 0.05 * dt);
      for (const k of LEGS) if (feetUp(this, k)) (this.feet[k].ux.v -= ax * (k[0] === "b" ? 0.5 : 0.36) * dt), (this.feet[k].uy.v -= ay * 0.2 * dt);
    }
    if (this.palm) this.handAt += (this.palm.along - this.handAt) * (1 - Math.exp(-dt * 24));
    this.fly(dt);
    if (this.left) for (const key in this.left) this.left[key] *= Math.exp(-dt * 7);
    const n = dt > 0.02 ? 3 : 2;
    const h = dt / n;
    const was = s.hy.v + s.up.v * 0.1, turned0 = s.head.v + s.leanR.v;
    for (let i = 0; i < n; i++) for (const key in s) s[key].step(h);
    // What hangs or stands loose is late: ears, their tips, the tag.
    const jolt = clamp((s.hy.v + s.up.v * 0.1 - was) / Math.max(0.001, dt), -900, 900);
    s.ear.v += jolt * 0.24 * dt * 6;
    s.ear2.v += jolt * 0.2 * dt * 6 + (s.ear.at - s.ear2.at) * 60 * dt;
    this.listen(dt, asleep);
    s.ear2.to += (s.ear.to - s.ear2.to) * Math.min(1, dt * 20);
    const headTurn = s.turnHead.v * 20 + s.yaw.v * 14 + turned0 * 0.3;
    s.tip.v += clamp(jolt * 0.5 - s.ear.v * 1.6 - headTurn, -900, 900) * dt * 5;
    s.tip2.v += clamp(jolt * 0.5 - s.ear2.v * 1.6 - headTurn, -900, 900) * dt * 5;
    s.tag.v += clamp(jolt * 0.3 - s.up.v * 0.9 - s.lean.v * 3 - s.turn.v * 9, -400, 400) * dt * 5;

    this.deep = clamp((this.deep ?? 0) + (this.air || this.airborne ? dt * 6 : -dt * 6), 0, 1);
    this.going = clamp(this.going + (this.walking ? dt * 6 : -dt * 5), 0, 1);
    this.round_(dt, h, n);

    // --- its breath: slow asleep, quick after a run
    this.panting += clamp((this.pant ? 1 : 0) - this.panting, -dt * 2.6, dt * 3.4);
    this.breath = (this.breath + dt / mix(this.slow ? 6 : this.sleeps ? 4.6 : 3.2, 1.5, this.panting)) % 1;

    // --- blinking, never in time with anything
    const b = (this.t - this.blinkAt) / (1 + 1.7 * s.sad.at); // (slower when it isn't well)
    if (b > 0) {
      this.lid = b < 0.07 ? ease(b / 0.07) : b < 0.11 ? 1 : 1 - ease(Math.min(1, (b - 0.11) / 0.13));
      if (b > 0.25) {
        this.blinkAt = this.t + (this.twice ? 2.2 + Math.random() * 5 : Math.random() < 0.2 ? 0.05 : 1.8 + Math.random() * 4.6);
        this.twice = !this.twice && this.blinkAt - this.t < 0.1;
      }
    } else this.lid = 0;
    s.lids.to = this.sleeps ? 1 : Math.max(this.shut, this.dozes ?? 0); // (`dozes`: a hand on it, and it has no strength to smile)
    this.wags.step(dt, clamp(s.wag.at, 0, 1));
    for (const k of ["bn", "bf"]) (this.feet[k].glad ??= 0), (this.feet[k].glad += ((this.feet[k].may ? 1 : 0) - this.feet[k].glad) * Math.min(1, dt * 12));
    this.rests.step(dt, this.t, !(this.sleeps || this.walking || this.airborne || this.calmly));
  }

  /** Something small flies: a crumb, a drop, some earth. In the measure of the sheet, and only as long as it's in the air. */
  throwBit(what) {
    if (this.sleeps || this.bits.length > 16) return;
    const one = BITS[what];
    const r = Math.random;
    this.bits.push({ what, at: one.at, x: null, y: null, vx: one.vx[0] + r() * one.vx[1], vy: one.vy[0] + r() * one.vy[1], r: one.r[0] + r() * one.r[1], t: 0, spin: r() * 6 });
  }
  fly(dt) {
    for (const one of this.bits) {
      if (one.x == null) continue; // (bones() says where its mouth or its paw is)
      one.t += dt;
      one.vy += 190 * dt;
      one.x += one.vx * dt;
      one.y += one.vy * dt;
    }
    if (this.bits.length) this.bits = this.bits.filter((one) => one.t < 1.1 && !(one.y > GROUND - one.r && one.vy > 0));
  }

  /** Its ears listen by themselves: now one, now the other goes round to something, and back. */
  listen(dt, asleep) {
    const { hears } = this;
    if (this.t > hears.at) {
      const much = (this.b.ears.hangs ? 9 : 17) * (Math.random() < 0.35 ? -0.6 : 1) * (asleep ? 0.6 : 1);
      const which = Math.random();
      hears.near = which < 0.62 ? much : 0;
      hears.far = which > 0.5 ? much * 0.8 : 0;
      hears.until = this.t + 0.16 + Math.random() * 0.9;
      hears.at = this.t + (asleep ? 6 : 3) + Math.random() * 7;
    }
    const on = this.t < hears.until && !this.walking ? 1 : 0;
    this.hearN = mix(this.hearN ?? 0, on * hears.near, Math.min(1, dt * 16));
    this.hearF = mix(this.hearF ?? 0, on * hears.far, Math.min(1, dt * 14));
    if (Math.abs(this.hearN) < 0.02) this.hearN = 0;
    if (Math.abs(this.hearF) < 0.02) this.hearF = 0;
  }

  stepFeet(dt, h, n) {
    const { feet, walking } = this;
    const { beat, stands, far } = this.pace;
    const goes = this.b.stride * far * stands;
    let lifted = 0;
    for (const k of LEGS) if (feet[k].step || feet[k].swing) lifted++;
    const free = poseOf(this.pose).up;
    for (const k of ORDER) {
      const f = feet[k];
      if (loose(this, f, dt, h, n)) continue;
      if (walking) {
        f.step = null;
        const p = (this.round + 1 - beat[k]) % 1;
        const at = (p - stands) / (1 - stands);
        // (A foot that would be nearly down already as it sets off just stays where it is.)
        if (at > 0.6 && !f.swing) f.waits = true;
        if (at < 0) f.waits = false;
        // (It's about to stop: no foot sets off any more, and those in the air come down in time, not only as far as it still goes.)
        if (this.ending && at >= 0 && !f.swing) f.waits = true;
        if (at < 0 || f.waits) {
          f.swing = null;
          // (Standing: carry() has taken it back with the ground. Its heel comes up last.)
          const u = p / stands;
          f.paw = u > 0.84 && u < 1 ? (u - 0.84) * 90 : f.paw * 0.7;
          f.y = Math.min(f.y * 0.5, f.y + 1.5);
        } else {
          f.swing ??= { from: f.x, z: f.z ?? 0, high: f.y, paw: f.paw, at, on: 0 };
          f.swing.on ??= 0;
          const on = (f.swing.on = clamp(Math.max((at - f.swing.at) / (1 - f.swing.at), f.swing.on + (this.ending ? dt * 6.5 : 0)), 0, 1));
          if (on >= 1) f.waits = true;
          const [x, , y, paw] = OWN.swing(this, k, f.swing, on);
          f.x = mix(f.swing.from, goes / 2 + (this.b.reachOut ?? 0), x);
          f.z = (f.swing.z ?? 0) * (1 - Math.min(1, x));
          f.y = y;
          f.paw = paw;
        }
        continue;
      }
      if (f.swing) (f.step = { from: f.x, z: f.z, high: f.y, paw: f.paw, t: 0, ms: 0.15, land: true }), (f.swing = null);
      const want = f.want ?? 0;
      if (!f.step) f.y *= 0.6;
      if (f.step) {
        const one = f.step;
        // (Somewhere else now? On from where it is; nearly there it's put down first.)
        one.to ??= want;
        const e = ease(clamp(one.t, 0, 1));
        if (one.to !== want && e < 0.75) (one.from = (f.x - want * e) / (1 - e)), (one.to = want);
        one.t += dt / one.ms;
        const u = clamp(one.t, 0, 1);
        f.x = mix(one.from, one.to, ease(u));
        f.z = (one.z ?? 0) * (1 - ease(u));
        f.y = one.land ? one.high * (1 - u) * (1 - u * u) - (one.flat ? 0 : Math.sin(Math.PI * u) * 0.8) : -Math.sin(Math.PI * u) * one.lift;
        f.paw = one.paw != null ? one.paw * (1 - ease(Math.min(1, u * 1.3))) : (one.flat ? 0 : one.land ? 16 : 26) * Math.sin(Math.PI * Math.min(1, u * 1.05));
        if (u >= 1) (f.x = one.to), (f.step = null), (f.y = f.paw = f.z = 0);
        continue;
      }
      const far2 = Math.abs(want - f.x) + Math.abs(f.z ?? 0) * 0.6;
      if (far2 > 0.9 && (lifted < 2 || (lifted < 3 && far2 > 9)) && !free) {
        f.step = { from: f.x, z: f.z, t: 0, ms: 0.13 + Math.min(0.14, far2 * 0.01), lift: Math.min(3.6, 1.1 + far2 * 0.2) };
        lifted++;
      } else if (far2 <= 0.9) (f.x += (want - f.x) * Math.min(1, dt * 14)), (f.z = 0), (f.paw *= 0.6);
      else f.paw *= 0.6;
    }
    // (Out of a run into a slow walk the feet can all be on their way for a moment: then it comes down with them, it doesn't fly.)
    this.sinks = walking && this.gait !== "run" && LEGS.every((k) => feet[k].y < 0) ? Math.max(...LEGS.map((k) => feet[k].y)) : 0;
  }

  /** Nothing moves but its breath: the loop may go slowly (engine/ticker.js). */
  get calm() {
    if (this.bits.length || this.move || this.cut || this.walking || this.going > 0 || this.wait > 0 || this.panting > 0 || this.t > this.blinkAt - 0.05 || this.t > this.hears.at - 0.05 || this.hearN || this.hearF) return false;
    if (!this.turner.done || (this.bent && !landed(this))) return false;
    const { s, feet } = this;
    if (s.wag.to > 0.04 || s.wag.at > 0.04 || !this.wags.still) return false;
    for (const key in s) if (!s[key].calm) return false;
    if (!this.rests.calm(this.t)) return false;
    for (const k of LEGS) if (feet[k].step || (feet[k].up && !(feet[k].ux.calm && feet[k].uy.calm)) || !feet[k].size.calm) return false;
    return true;
  }

  /** Where a ball in its mouth is, in units: so far ahead of its middle, so high over the ground. */
  mouthAt() {
    const now = this.bones();
    const { nose, chin } = headEnds(this.b, { ...now, turnHead: 1 }, now.line[3]);
    return [mix(nose[0], chin[0], 0.6) - 46, GROUND - chin[1] - 5.5];
  }

  // ---------- where its bones are ----------
  /** Its hips, its back and its chest, and what they were made of. */
  spine() {
    const { b, s } = this;
    const m = this.now ?? {};
    const g = ease(this.going);
    const w = g ? this.carries() : null;
    const go = (key) => (w ? w[key] * g : 0);
    const asleep = Boolean(this.sleeps);
    // In quicker than out, and a rest before the next one.
    const p = this.breath;
    const breath = p < 0.4 ? ease(p / 0.4) : p < 0.86 ? 1 - ease((p - 0.4) / 0.46) : 0;
    const deep = (asleep ? 1.8 : 1) * (1 - 0.6 * g) + (m.breath ?? 0);
    const pant = this.panting ? Math.sin(this.t * 21) * 0.5 * this.panting : 0;
    const sad = s.sad.at;
    const roll = s.roll.at;
    // Wagging hard it wags all of its back end: the hips swing to you and away.
    const wag = s.wag.at;
    // It gives under a hand, there where that is, and comes up again behind it: a small wave that goes along its back with it.
    const hand = s.hand.at, palm = this.handAt ?? 0.5;
    const under = (i) => (hand > 0.001 ? hand * Math.exp(-(((palm - PARTS[i]) / 0.2) ** 2)) : 0);
    const petted = under(3), rubs = petted * clamp((this.palm?.speed ?? 0) / 90, -1, 1);
    const [skid, load] = [s.skid.at, s.load.at];
    const shakes = this.wags.hips * (b.wagBody ?? 1) * (1 - clamp(roll, 0, 1)) * (1 - 0.55 * s.arms.at);
    const sway = shakes * 1.25 + (m.sway ?? 0) + go("sway");

    // (Turning quickly it goes down a little on its legs.)
    const dip = this.bent ? Math.min(1.7, (Math.abs(this.turner.chest.v) + Math.abs(this.turner.hips.v)) * 0.06) : 0;

    // --- hips, back, chest
    const hip = [b.hip[0] + s.hx.at + this.rests.x.at * (1 - s.arms.at) + go("x") + (m.hip?.[0] ?? 0) + s.lean.at * 1.2 + sway * 1.1 - skid * 2.6 - load * 1.5, b.hip[1] + s.hy.at + go("y") + (m.hip?.[1] ?? 0) + Math.abs(sway) * -0.3 + skid * 2.6 + load * 1.9 + under(0) * 1.7 + dip];
    const lowDeg = b.back[0] + s.low.at + go("low") + (m.back?.[0] ?? 0) + s.lean.at * -2 + sway * 1.2 + skid * 8 - load * 3 - under(1) * 3.4;
    const upDeg = b.back[1] + s.up.at + go("up") + (m.back?.[1] ?? 0) - sad * 4 + s.lean.at * -2 - sway * 0.8 + skid * 7 - load * 4 + under(1) * 3 - under(2) * 4;
    const long = s.short.at * (1 + go("long")); // (running it gets longer and shorter)
    const mid = reach(hip, b.long[0] * long, lowDeg);
    const chest = reach(mid, b.long[1] * long, upDeg);
    return { m, g, w, go, breath, deep, pant, sad, roll, wag, under, petted, rubs, skid, load, shakes, sway, hip, mid, chest, lowDeg, upDeg };
  }
  /** Everything draw.js needs of this moment. */
  bones() {
    const { b, s, feet, turner } = this;
    const { m, g, w, go, breath, deep, pant, sad, roll, wag, under, petted, rubs, skid, load, shakes, sway, hip, mid, chest, lowDeg, upDeg } = this.spine();
    const plump = s.plump.at;
    const press = clamp(s.press.at, 0.8, 1.2);
    const [r0, r1, r2, r3] = b.round;
    const floor = (q, r) => Math.min(q[1], GROUND + 0.4 - r);
    const wide = 1 + (m.fluff ?? 0) * 0.05;
    const body = [
      [hip[0], 0, r0 * plump * (1 + 0.008 * breath * deep) * (2 - press) * wide],
      [mid[0], 0, r1 * plump * (1 + 0.045 * breath * deep + pant * 0.03) * wide],
      [chest[0], 0, r2 * plump * (1 + 0.036 * breath * deep + pant * 0.015) * (2 - press) * wide],
    ];
    body[0][1] = floor(hip, body[0][2]);
    body[1][1] = floor(mid, body[1][2]) - 0.35 * breath * deep;
    body[2][1] = floor(chest, body[2][2]) - 0.5 * breath * deep;
    // --- neck and head
    let neckDeg = b.neck.at + s.neck.at + this.rests.neck.at + go("neck") + (m.neck?.[0] ?? 0) - sad * 26 + s.lean.at * -4 + skid * 9 - load * 7 + petted * 7;
    let neckLen = Math.max(2, b.neck.long + s.long.at + (m.neck?.[1] ?? 0) - sad * 0.8 + petted * 1.5);
    // On the page while it turns: its back is a bow, and its feet stand where they stand.
    const bent = this.bent || turner.bent;
    const bow = bent ? this.bow.set(body[0][0] - MIDDLE, body[2][0] - MIDDLE, turner.hips.at, turner.chest.at) : null;
    // (Swinging round it takes its head up and in: far out in front it would fly.)
    const round = bent ? Math.sin(turner.chest.at) ** 2 : 0;
    if (round > 1e-6) neckDeg = mix(neckDeg, Math.max(neckDeg, 10), round * 0.6), (neckLen = mix(neckLen, Math.min(neckLen, b.neck.long), round * 0.7));
    const from = [body[2][0] + b.neck.from[0], body[2][1] + b.neck.from[1]];
    const top = reach(from, neckLen, neckDeg);
    top[1] += 0.55 * breath * deep - Math.max(0, roll - 1) * (b.ears.high ?? 0) - pant * 0.4;
    const tilt = s.head.at + this.rests.head.at + go("head") + (m.head ?? 0) + sad * 7 + s.leanR.at + rubs * 6 + clamp(s.pitch.at * -4, -7, 7) + (this.look?.tilt ?? 0) - shakes * 1.6;
    // (Its chin never goes into the ground, nor what's open under it.)
    const H = b.head, t = clamp(tilt, -40, 40) * RAD;
    const chin = (H.at[1] + H.skull.at(-1)[1] + (m.jaw ?? 0) * 2.2) * Math.cos(t) + (H.at[0] + 8) * Math.sin(t);
    const low = GROUND - 0.4 - Math.max(3, chin) * (1 - clamp(roll, 0, 1)) - top[1];
    if (low < 0 && roll < 0.6) top[1] += low;
    if (roll > 0) {
      // (On its side its cheek lies on it.)
      const [sn, cs] = [Math.sin(tilt * RAD), Math.cos(tilt * RAD)];
      const lies = GROUND - 0.6 - (H.at[0] * sn + H.at[1] * cs + Math.hypot(this.cheek * sn, H.ball[1] * cs)) - top[1];
      if (lies < 0) top[1] += lies * clamp(roll, 0, 1);
    }
    const line = [...body, [top[0] - 0.5, top[1] + 1, r3]];

    // --- legs: a hip or a shoulder, a joint, a foot
    const side = Math.cos(clamp(roll, 0, 2) * 90 * RAD); // 1: legs under it, 0: towards you, -1: up
    const legs = {};
    for (const k of LEGS) {
      const l = b.legs[k];
      const f = feet[k];
      const hind = k[0] === "b";
      const at = hind ? body[0] : body[2];
      const deg = (hind ? lowDeg - b.back[0] : upDeg - b.back[1]) * (hind ? 0.35 : 0.55);
      const way = hind ? turner.hips.at : turner.chest.at, cos = Math.cos(way), sin = Math.sin(way);
      const s2 = (k[1] === "n") === cos >= 0 ? 1 : -1; // (on the side that's seen when it looks right: 1)
      // (Halfway round the two of a pair change their names, and nothing of them may move.)
      const hipX = bent ? mix(b.legs[k[0] + "f"].hip[0], b.legs[k[0] + "n"].hip[0], (1 + s2 * cos) / 2) : l.hip[0];
      const [ox, oy] = [hipX + (hind ? (k === "bn" ? 1 : -1) * sway * 0.9 * (bent ? Math.abs(cos) : 1) : 0), l.hip[1] * side];
      const c = Math.cos(deg * RAD), sn = Math.sin(deg * RAD);
      const from2 = [at[0] + ox * c + oy * sn, at[1] - ox * sn + oy * c];
      const foot = f.up ? [l.x + f.ux.at + s.hx.at, Math.min(GROUND + 24 * (this.deep ?? 0), GROUND + f.uy.at + s.hy.at * 0.4 * (1 - clamp(roll * 4, 0, 1)))] : [l.x + (bent ? clamp(aheadNow(this, k), -19, 19) : f.x), Math.min(GROUND, GROUND + f.y - (this.sinks ?? 0) + (bent ? 0 : (f.z ?? 0) * FROM_ABOVE))];
      const extra = m[k];
      if (extra) (foot[0] += extra[0]), (foot[1] = Math.min(f.up ? 1e9 : GROUND, foot[1] + extra[1]));
      // (So glad that its back feet can't stand still. It comes and goes softly: `glad`.)
      if (hind) f.may = !f.up && !bent && g < 0.1 && s.arms.at < 0.1 && s.heel.at < 0.1;
      const treads = hind ? (f.glad ?? 0) * clamp((k === "bn" ? 1 : -1) * shakes - 0.5, 0, 1) : 0;
      foot[1] -= treads * 2.2;
      const paw = f.paw + f.turn.at + (extra?.[2] ?? 0) + treads * 9;
      // The wrist is over the paw; a paw that hangs hangs from it.
      const high = hind ? mix(l.high ?? 6.6, 4.4, s.heel.at) : mix(l.high ?? 5.8, 3.8, s.arms.at);
      const back2 = hind ? mix(-1.6, -3.4, s.heel.at) : -2.6 * s.arms.at * (f.up ? 0 : 1);
      // (Heel up: it stands on its toes, so the whole paw goes up a little.)
      const tip = Math.sin(clamp(paw, -90, 90) * RAD);
      if (!f.up && tip > 0) foot[1] -= tip * 3.4;
      const [pc, ps] = [Math.cos(paw * RAD), Math.sin(paw * RAD)];
      const wrist = [foot[0] + back2 * pc + high * ps, foot[1] + back2 * ps - high * pc];
      if (f.free > 0) {
        // A leg in the air is as long as it is; one that stands stretches a little.
        const [dx, dy] = [wrist[0] - from2[0], wrist[1] - from2[1]];
        const over = Math.hypot(dx, dy) / ((l.bones[0] + l.bones[1]) * 1.12);
        const much = over > 1 ? (1 - 1 / over) * ease(f.free) : 0;
        if (much) for (const q of [wrist, foot]) (q[0] -= dx * much), (q[1] -= dy * much);
      }
      if (f.up) {
        // (It lies on the ground, not in it.)
        const under = wrist[1] + l.w * 0.4 - GROUND - 24 * (this.deep ?? 0);
        if (under > 0) (wrist[1] -= under), (foot[1] -= under);
      }
      const since = this.t - (f.seen?.t ?? -9);
      const goesOn = since > 0 && since < 0.1;
      if (since !== 0) {
        // Off the ground or onto it: from where it was seen last.
        if (!goesOn) f.shift = [0, 0];
        else if (f.seen.up !== f.up) f.shift = [f.seen.foot[0] - foot[0], f.lands ? 0 : f.seen.foot[1] - foot[1]]; // (coming down it stands at once)
        else for (const i of [0, 1]) f.shift[i] = Math.abs(f.shift[i]) < 0.02 ? 0 : f.shift[i] * Math.exp(-since * 13);
      }
      for (const q of [wrist, foot]) (q[0] += f.shift[0]), (q[1] += Math.min(f.shift[1], Math.max(0, GROUND + 24 * (this.deep ?? 0) - foot[1])));
      const bones = bend(from2, wrist, l.bones[0], l.bones[1], hind ? 1 : -1);
      const joint = [bones.joint[0], mix(Math.min(bones.joint[1], GROUND - 3.6), bones.joint[1], clamp(roll * 3, 0, 1))];
      // A knee that has to go to the other side goes there, it isn't there at once.
      if (goesOn) {
        const [dx, dy] = [f.seen.joint[0] - joint[0], f.seen.joint[1] - joint[1]];
        const far = Math.hypot(dx, dy), jump = far > 0.8 ? 1 - 0.8 / far : 0;
        const left = Math.exp(-since * 15);
        f.off = [(f.off[0] + dx * jump) * left, (f.off[1] + dy * jump) * left];
      } else if (since !== 0) f.off = [0, 0];
      f.seen = { t: this.t, up: f.up, joint: [...joint], foot: [...foot] };
      joint[0] += f.off[0], (joint[1] += f.off[1]);
      const leg = (legs[k] = { from: from2, joint, wrist, foot, paw, high, size: clamp(f.size.at, 0, 1.1), long: bones.long, heel: hind ? s.heel.at : 0, beans: clamp(Math.max(f.beans.at, (paw - 24) / 14), 0, 1) }); // (a paw that lifts shows its pads)
      if (bent) {
        // Turned with its hips or its chest, and the foot of one that stands where it stands.
        const x0 = MIDDLE + bow.x(at[0] - MIDDLE) - apart(b) * s2 * sin, z0 = bow.z(at[0] - MIDDLE);
        const put = ([x, y]) => [x0 + (x - at[0]) * cos, y + (z0 + (x - at[0]) * sin) * FROM_ABOVE];
        const on = [put(from2), put(joint), put(wrist), put(foot)];
        if (!f.up) {
          const [ex, ey] = [MIDDLE + f.gx + (extra?.[0] ?? 0) * cos - on[3][0], foot[1] + f.gz * FROM_ABOVE - on[3][1]];
          for (const [i, part] of [0.06, 0.5, 1, 1].entries()) (on[i][0] += ex * part), (on[i][1] += ey * part);
          foot[0] = MIDDLE + f.gx * (cos < 0 ? -1 : 1);
        }
        leg.on = on;
        leg.k = cos;
        leg.near = (1 + s2 * cos) / 2; // how much of the one on this side it is
      }
    }

    // --- the tail: four parts, each a little later than the one before
    const T = b.tail;
    const rootDeg = lowDeg - b.back[0];
    const out = (T.out ?? 0.82) * r0;
    const root = [body[0][0] - Math.cos((rootDeg - (T.on ?? 20)) * RAD) * out, body[0][1] + Math.sin((rootDeg - (T.on ?? 20)) * RAD) * out];
    const tail = [root];
    let deg = 0;
    const loose = 1 - (T.stiff ?? 0);
    const flat = s.flat.at * loose;
    const wrap = clamp(s.wrap.at, 0, 1);
    const down = sad * (T.sad ?? 46);
    const about = clamp(this.wags.big, 0, 1), lies = clamp(flat, 0, 1) * s.arms.at;
    for (let i = 0; i < 4; i++) {
      const own = m.tail?.[i] ?? 0;
      const wave = this.wags.part(i, lies, wrap);
      const life = wave.up + g * (3 + i * 1.5) * Math.sin(TAU * 2 * this.round - i * 0.9) + (1 - g) * (1 - about) * i * 0.9 * Math.sin(this.t * 1.3 - i * 0.8);
      let to = mix(T.deg[i] + s[`t${i}`].at * loose, LIES[i] + rootDeg * (i ? 0 : 0.2), flat);
      to += (life + own + (w ? go("tail") * (0.4 + i * 0.3) : 0)) * mix(1, loose, 0.7) - (i ? down * 0.35 : down) * mix(1, loose, 0.5) - rootDeg * (1 - flat) * (T.turns ?? 0.5) * (i ? 0.4 : 1) + under(0) * (i ? 5 : 15) * loose;
      deg = mix(to, WRAPPED[i], wrap);
      const from2 = tail[i];
      const long = T.long[i] * (1 + wrap * (T.wrapLong ?? 0.25)), seen = long * mix(wave.out, 1, wrap);
      const q = [from2[0] - Math.cos(deg * RAD) * seen, from2[1] - Math.sin(deg * RAD) * seen + long * wave.low * (1 - wrap) * (1 - 0.6 * flat)];
      const r = T.round[i + 1];
      const deepest = GROUND + 0.2 - r + (flat > 0.5 ? clamp(wave.low * 4, 0, 1.8) : 0); // (nearer to you the ground is lower)
      if (!this.airborne && q[1] > deepest) q[1] = deepest;
      tail.push(q);
    }
    let turned = null;
    if (bent) {
      // It comes round last of all, its tip after its root. (Lying round it, it's a part of its body.) From behind and from in front a
      // curled one isn't a line: it lies over to one side.
      const aside = (Math.max(...T.deg) > 120 ? -1.9 : 1) * (1 - wrap);
      const on = [bow.put(root)], tailWay = mix(turner.hips.at, turner.tail.at, 0.35);
      for (let i = 0; i < 4; i++) {
        const way = mix(tailWay + (turner.tip.at - turner.tail.at) * (i / 3) * 0.5 * loose, turner.hips.at, wrap);
        const [dx, dy] = [tail[i + 1][0] - tail[i][0], tail[i + 1][1] - tail[i][1]];
        on.push([on[i][0] + dx * Math.cos(way) + aside * Math.sin(way), on[i][1] + dy + dx * Math.sin(way) * FROM_ABOVE]);
      }
      turned = { bow, tail: on, hips: Math.cos(turner.hips.at), chest: Math.cos(turner.chest.at), tailK: Math.cos(tailWay) };
    }

    // --- the face
    // (Wagging with all of it, its mouth stands open.)
    const glee = clamp((this.wags.big - 0.62) / 0.3, 0, 1) * (1 - clamp(sad * 3, 0, 1));
    const joy = clamp(s.joy.at, 0, 1);
    const lids = clamp(Math.max(this.lid * (1 - joy), s.lids.at + (m.lids ?? 0) + petted * 0.42, (b.head.eyes.rest ?? 0) + sad * 0.26), -1, 1);
    const ears = (i) => (m.ears?.[i] ?? m.ears?.[0] ?? 0) * (b.ears.hangs ? 0.7 : 1);
    const now = {
      bits: this.bits,
      line, legs, tail, turned, wrap: wrap > 0.5 ? 1 : 0, front: this.front || m.front, lowDeg, upDeg, neckDeg, roll, press, sway, fluff: m.fluff ?? 0,
      head: {
        at: top, tilt, flop: s.flop.at, yaw: s.yaw.at + this.rests.yaw.at, pitch: clamp(s.pitch.at + (m.nod ?? 0), -1.5, 1.5), gx: s.gx.at, gy: s.gy.at, lids, wink: m.wink ?? 0, joy,
        happy: joy > 0.5, jaw: clamp(Math.max(s.jaw.at, m.jaw ?? 0, (0.6 + pant * 0.16) * this.panting, glee * 0.5), 0, 1.4), tongue: Math.max(m.tongue ?? 0, this.panting, s.tongue.at, glee * 0.5), tongueSway: pant * 1.2, lickTo: m.lickTo ?? 0, licks: m.licks ?? 0,
        grin: (1 - clamp(s.lids.at, 0, 1)) * (1 - clamp(sad * 3, 0, 1)),
        sad, droop: b.ears.hangs ? 0 : sad * (b.ears.droops ?? 40), snout: m.snout ?? 0, puff: (m.puff ?? 0), flap: m.flap ?? 0, flare: m.flare ?? 0, brow: Math.max(s.brow.at, m.brow ?? 0), smile: 0.25 + wag * 0.4 + this.panting * 0.4 + (m.smile ?? 0),
        ear: s.ear.at + go("ears") + ears(0) + petted * 13 + rubs * 7 + sad * (b.ears.hangs ? 10 : 26) + (this.hearN ?? 0), ear2: s.ear2.at + go("ears") * 0.85 + ears(1) + petted * 11 + rubs * 6 + sad * (b.ears.hangs ? 10 : 26) + (this.hearF ?? 0),
        earTip: clamp(s.tip.at + go("ears") * 0.8 + (m.earTip ?? 0) - ears(0) * 0.3, -60, 60), earTip2: clamp(s.tip2.at + go("ears") * 0.7 + (m.earTip ?? 0) - ears(1) * 0.3, -60, 60),
      },
      tag: clamp(s.tag.at + go("ears") * 0.5 + (m.tag ?? 0), -50, 50),
      turn: s.turn.at, turnHead: s.turnHead.at,
      breath,
    };
    // What flies off it starts where its mouth, its nose or its paw is.
    if (this.bits.some((one) => one.x == null)) {
      const { nose, chin } = headEnds(b, { ...now, turnHead: 1 }, top);
      for (const one of this.bits) if (one.x == null) [one.x, one.y] = one.at === "paw" ? [legs.fn.foot[0] - 2, GROUND - 2] : one.at === "nose" ? nose : [mix(nose[0], chin[0], 0.6), mix(nose[1], chin[1], 0.6)];
    }
    return now;
  }
}
export { POSES };
