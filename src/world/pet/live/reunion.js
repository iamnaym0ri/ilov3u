// The day it comes home. Far away at the end of their road a small dot with a bag; it stops, it can't believe it, and then it runs.
// Only what happens and when, in the measure of the drawing (414 by 896, Reunion.jsx puts it on the screen): no page in here, so
// any moment of it can be asked for by itself (`at`), as the still pictures of Reduce Motion do.
import { clamp, ease, mix } from "../body/bones.js";
import { Rig } from "../body/rig.js";

// ---------- the road ----------
export const [WIDE, TALL] = [414, 896];
export const HORIZON = 366;
const DOWN = 372; // from the horizon to the ground one step away
const SIZE = 2.12; // px a unit of the pet's sheet, one step away
const DEEP = 150; // px a step (steps: how far away, 1 is right before you)
const MIDST = WIDE / 2;
/** How far the road swings to the side, `z` steps away. */
const swing = (z) => 330 * Math.sin((z - 1) * 0.62) * clamp((z - 1) / 1.4, 0, 1);
/** A place on the ground: `side` px to the right of the middle of the road (one step away), `z` steps away. */
export const spot = (z, side = 0) => ({ x: MIDST + (swing(z) + side) / z, y: HORIZON + DOWN / z, k: SIZE / z });
/** And one that has nothing to do with the road. */
export const land = (z, side) => ({ x: MIDST + side / z, y: HORIZON + DOWN / z, k: 1 / z });
/** The outline of the road. */
export function road(half = 128, more = 0) {
  const far = [];
  for (let z = 16; z > 0.6; z *= 0.93) far.push(z);
  const n = (v) => Math.round(v * 10) / 10;
  const edge = (side) => far.map((z) => [n(spot(z, side).x), n(spot(z).y)]);
  return `M${edge(-half - more).map((p) => p.join(" ")).join("L")}L${edge(half + more).reverse().map((p) => p.join(" ")).join("L")}Z`;
}

/** How close one looks as it stops. */
export const CLOSE = 5;

// ---------- the film ----------
const BAG = { side: 98, z: 0.99 };

export class Film {
  /** `say(what)`: "step", "stop", "land", "hug", "purr", "open", "home". */
  constructor(breed, { say = () => {} } = {}) {
    this.b = breed;
    this.cat = breed.species === "cat";
    this.say = say;
    this.rig = new Rig(breed, "stand");
    this.t = 0;
    this.z = 9.4;
    this.side = 0;
    this.up = 0; // px off the ground (one step away)
    this.dull = 0.3;
    this.clean = 0; // its coat gets its colours back with every step
    this.holds = "bag";
    this.bag = null; // { side, z, h, spin, open: 0 to 1 } once it flew out of its mouth
    this.bits = null; // what was in it: { ball, treat, photo }: { side, h, spin, size }
    this.cam = { k: 1, x: 0, y: 0 };
    this.near = 0; // 0: the whole road, 1: close to it
    this.v = 0;
    this.goal = null;
    this.until = 0;
    this.over = false;
    const s = this.rig.s;
    s.sad.at = s.sad.to = 0.7;
    this.rig.low = 0.75;
    this.heading(true);
    this.script = this.story();
  }

  // --- how it goes along the road
  /** Which way it looks: along the road, mostly at you. */
  heading(now = false) {
    const ahead = spot(Math.max(0.9, this.z - 0.3)).x - spot(this.z).x;
    const down = spot(Math.max(0.9, this.z - 0.3)).y - spot(this.z).y;
    const lean = clamp(ahead / Math.max(1, down), -1.2, 1.2);
    const dir = Math.abs(lean) < 0.12 ? Math.sign(this.rig.s.turn.to || 1) : Math.sign(lean);
    this.face(dir * (0.55 + Math.min(0.35, Math.abs(lean) * 0.4)), now);
  }
  face(turn, now = false) {
    const s = this.rig.s;
    s.turn.to = s.turnHead.to = turn;
    if (now) (s.turn.at = s.turnHead.at = turn), (s.turn.v = s.turnHead.v = 0);
  }
  /** To `z` steps away (or `side`ways), `strides` a second. */
  go(to, strides, { sideways = false, along = !sideways } = {}) {
    this.goal = { to, max: strides, sideways, along };
  }
  *walk(to, strides, more) {
    this.go(to, strides, more);
    yield () => !this.goal;
  }
  *pose(name) {
    if (this.rig.end !== name) this.rig.go(name);
    yield () => !this.rig.way.length && !(this.rig.wait > 0);
  }
  *move(name) {
    this.rig.doMove(name);
    yield () => this.rig.move?.name !== name;
  }
  /** `f(0 to 1)` over `ms`. */
  *over_(ms, f) {
    const from = this.t;
    yield () => {
      const p = Math.min(1, ((this.t - from) * 1000) / ms);
      f(p);
      return p >= 1;
    };
  }
  /** Up on its back feet, against the glass. */
  *hug(up) {
    const { rig } = this;
    rig.go("reach");
    this.say("hug");
    yield* this.over_(420, (p) => (this.up = Math.sin(p * Math.PI) * up));
    this.up = 0;
    rig.s.press.v -= 1.3;
  }

  // --- what happens
  *story() {
    const { rig, cat } = this;
    const s = rig.s;
    // A small dot, tired, its bag in its mouth.
    this.go(6.6, 1.6);
    yield 700;
    this.near_ = { to: 1, ms: 1500 };
    yield 1400;
    // Is that …?
    this.goal = null;
    rig.halt();
    s.lean.v -= 5;
    s.ear.v -= 420;
    rig.low = 0;
    s.ear.to = s.ear2.to = -9;
    s.sad.to = 0;
    rig.lookAt({ x: 0.1, y: 0.5 });
    this.say("stop");
    yield 620;
    rig.blinkAt = rig.t;
    yield 250;
    rig.blinkAt = rig.t;
    yield 120;
    yield* this.move("doubt");
    if (!cat) s.wag.to = 1;
    yield cat ? 60 : 260;
    // It is.
    s.ear.to = s.ear2.to = 0;
    rig.go("crouch");
    this.near_ = { to: 0, ms: 1500 };
    yield 200;
    rig.go("stand", { quick: true });
    rig.lookAt(null);
    s.lean.to = 0.6;
    this.runs = true;
    this.go(cat ? 2.3 : 1.06, 7.8);
    yield () => this.z < 4.6;
    this.throwBag();
    yield () => !this.goal;
    this.runs = false;
    s.lean.to = 0;
    yield* cat ? this.catHome() : this.dogHome();
    yield* this.unpack();
    this.over = true;
    this.say("home");
    // It stays there, breathing, until somebody has looked long enough.
    while (true) {
      yield 2600;
      yield* this.move(cat ? "slowBlink" : "wagLying");
    }
  }
  /** It can't stop: up at the glass, down, once round itself, and up again. */
  *dogHome() {
    const { rig } = this;
    const s = rig.s;
    s.wag.to = 1;
    this.face(0.5);
    rig.lookAt({ x: 0, y: 0.7 });
    rig.happy = true;
    yield* this.hug(46);
    yield* this.move("lickNose");
    rig.go("land", { quick: true });
    this.say("land");
    yield 190;
    rig.go("stand", { quick: true });
    this.face(-0.9);
    yield 260;
    this.face(0.55);
    yield 290;
    yield* this.hug(54);
    yield 620;
    rig.go("land", { quick: true });
    this.say("land");
    yield 180;
    rig.go("stand", { quick: true });
    rig.happy = false;
  }
  /** Then it remembers that it's a cat. */
  *catHome() {
    const { rig } = this;
    rig.lookAt({ x: 1, y: 0.4 });
    this.face(0.8);
    yield* this.walk(1.8, 2.5, { along: false });
    yield* this.pose("sit");
    rig.doMove("wash");
    yield 820;
    rig.endMove();
    rig.lookAt({ x: -0.5, y: 0.5 });
    yield 300;
    yield* this.pose("stand");
    this.face(0.46);
    yield* this.walk(0.94, 3.1, { along: false });
    this.say("hug");
    this.purrs = true;
    yield* this.move("nuzzle");
    this.purrs = false;
    rig.lookAt(null);
    this.go(1.04, 1);
    this.goal = null;
  }
  throwBag() {
    const from = spot(this.z, this.side);
    this.holds = null;
    // (Where it is right now, as a place on the ground `z` steps away and a height over it.)
    const start = { side: this.side + swing(this.z) + 24 * this.rig.s.turn.at * SIZE, z: this.z - 0.05, h: 32 * SIZE };
    this.bag = { ...start, spin: 0, open: 0, size: 1 };
    this.say("fly");
    const began = this.t;
    this.flight = () => {
      const p = clamp((this.t - began) / 1.45, 0, 1);
      const on = 1 - (1 - p) ** 1.7;
      // (Even steps in z would look like none at all far away: it comes nearer evenly on the screen.)
      this.bag.z = 1 / mix(1 / start.z, 1 / BAG.z, on);
      this.bag.side = mix(start.side, BAG.side, on);
      const bow = (a, b, high) => (p > a && p < b ? Math.sin(((p - a) / (b - a)) * Math.PI) * high : 0);
      this.bag.h = start.h * Math.max(0, 1 - p / 0.52) + bow(0, 0.52, 150) + bow(0.52, 0.78, 54) + bow(0.78, 0.92, 15);
      this.bag.spin = 720 * (1 - (1 - p) ** 1.8);
      for (const [when, name] of [[0.52, "a"], [0.78, "b"]]) if (p > when && !this[`thud${name}`]) (this[`thud${name}`] = true), this.say("land");
      if (p >= 1) this.flight = null;
    };
    return from;
  }
  /** Its little picture first; the ball can wait. And then right beside you. */
  *unpack() {
    const { rig, cat } = this;
    const s = rig.s;
    this.face(0.92);
    rig.lookAt({ x: 1, y: -0.5 });
    yield 160;
    yield* this.walk(-12, 2.4, { sideways: true });
    rig.go("sniff");
    yield 320;
    this.say("open");
    this.bits = {
      ball: { side: BAG.side - 22, h: 6, spin: 0, size: 0 },
      treat: { side: BAG.side + 22, h: 6, spin: 0, size: 0 },
      photo: { side: BAG.side, h: 8, spin: 0, size: 0 },
    };
    yield* this.over_(620, (p) => {
      const e = ease(Math.min(1, p * 1.5));
      const { ball, treat, photo } = this.bits;
      this.bag.open = Math.min(1, p * 4);
      ball.size = treat.size = photo.size = Math.min(1, p * 5);
      photo.side = mix(BAG.side, BAG.side + 2, e);
      photo.h = mix(8, 7, e) + Math.sin(Math.min(1, p * 1.5) * Math.PI) * 74;
      photo.spin = mix(-30, 3, e);
      ball.side = mix(BAG.side - 10, BAG.side - 52, ease(p));
      ball.h = mix(10, -8, ease(p));
      ball.spin = -300 * ease(p);
      treat.side = mix(BAG.side + 10, BAG.side + 46, ease(p));
      treat.h = mix(8, -9, ease(p)) + Math.sin(p * Math.PI) * 20;
      treat.spin = 24 * p;
    });
    this.say("land");
    yield 120;
    // Look: the two of you. It had them with it all the time.
    yield* this.pose("sit");
    rig.lookAt({ x: 1, y: -0.2 });
    yield 560;
    this.face(0.62);
    rig.lookAt({ x: 0, y: 0.6 });
    if (!cat) s.wag.to = 0.8;
    yield 640;
    rig.lookAt(null);
    s.wag.to = cat ? 0 : 0.35;
    yield* this.pose(cat ? "loaf" : "lie");
    rig.happy = true;
    yield 200;
    s.wag.to = 0;
  }

  // --- every frame
  tick(dt) {
    this.t += dt;
    for (let n = 0; n < 6; n++) {
      if (typeof this.until === "number") {
        this.until -= dt * 1000;
        if (this.until > 0) break;
        dt && (this.left = 0);
      } else if (!this.until()) break;
      this.until = this.script.next().value ?? 0;
      if (typeof this.until === "number" && this.until > 0) break;
    }
    const { rig, goal } = this;
    if (goal) {
      const at = goal.sideways ? this.side : this.z;
      const left = Math.abs(goal.to - at) * (goal.sideways ? 1 : DEEP) / (SIZE * this.b.stride); // in strides
      this.v = Math.min(goal.max, this.v + goal.max * dt * 3.4, 0.35 + left * (this.runs ? 6 : 4));
      const strides = this.v * dt;
      const by = (strides * SIZE * this.b.stride) / (goal.sideways ? 1 : DEEP);
      const next = at + Math.sign(goal.to - at) * Math.min(by, Math.abs(goal.to - at));
      if (goal.sideways) this.side = next;
      else this.z = next;
      rig.carry(strides * this.b.stride, this.v * this.b.stride);
      if (goal.along) this.heading();
      if (Math.abs(goal.to - next) < 0.004) {
        this.goal = null;
        this.v = 0;
        rig.halt();
        s_(rig, this.runs ? 9 : 3);
      }
      if (this.runs) {
        this.beat = (this.beat ?? 0) + strides;
        if (this.beat > 1) (this.beat -= 1), this.say("step");
        this.dull = Math.max(0.05, this.dull - dt * 0.14);
      }
    } else this.v = 0;
    if (this.purrs && (this.hum = (this.hum ?? 0) + dt) > 0.24) (this.hum = 0), this.say("purr");
    this.flight?.();
    const c = this.near_;
    if (c) {
      c.t = Math.min(1, (c.t ?? 0) + (dt * 1000) / c.ms);
      c.from ??= this.near;
      this.near = mix(c.from, c.to, ease(c.t));
      if (c.t >= 1) this.near_ = null;
    }
    const pet = spot(this.z, this.side);
    const k = mix(1, CLOSE, this.near);
    this.cam = { k, x: mix(0, MIDST - pet.x * k, this.near), y: mix(0, 530 - pet.y * k, this.near) };
    rig.step(dt);
  }
  /** The film at `t` seconds, from its beginning. */
  at(t) {
    while (this.t < t) this.tick(1 / 60);
    return this;
  }
}
/** It sits back as it stops. */
const s_ = (rig, hard) => ((rig.s.lean.v -= hard), (rig.s.ear.v -= hard * 14));

/** When Reduce Motion shows it: four still pictures, [when, in seconds]. */
export const STILLS = { dog: [1.1, 3.9, 9, 17], cat: [1.1, 3.9, 11.6, 19] };
