// The pet's life on the screen: where it is, what it's doing, and what it does next. No page in here (Stage.jsx draws it and
// tells it about fingers): the room it has comes in as `room`, how it's cared for as `how` (lib/pet.js).
//
// What it does are little scripts: generators that yield how long to wait (ms) or what to wait for (a function). One runs at a
// time; a finger, a bowl or a ball simply starts another, from whatever the body is doing right then (rig.js finds the way).
import { clamp } from "../body/bones.js";
import { Rig } from "../body/rig.js";
import { TIRED } from "../../../lib/pet.js";
import { idle } from "./idle.js";
import * as care from "./care.js";
import * as play from "./play.js";
import { fitsAt, lowered, onLedge, shapeOf, spotFor } from "./places.js";

const G = 1900; // px a second, each second
/** Strides a second: strolling, going somewhere, running. */
/** What each resting pose takes up (places.js). */
const TAKES = { sit: "neat", reach: "beg", lie: "lie", chin: "lie", loaf: "small", curl: "small" };
const PACE = { cat: { walk: 1.15, trot: 2.2, run: 7.4 }, dog: { walk: 1.05, trot: 2.5, run: 7.6 } };

export class Life {
  /**
   * `breed`: body/breeds.js. `say(what, more)`: tells the page what happened ("fed", "caught", "landed", …). `scale`: px a unit.
   * `hour()`: the phone's own clock; `calmly`: Reduce Motion: it sits, looks and blinks.
   */
  constructor(breed, { say = () => {}, scale = 0.72, hour = () => new Date().getHours(), calmly = false, x = 200 } = {}) {
    this.rig = new Rig(breed, "sit");
    this.breed = breed;
    this.cat = breed.species === "cat";
    this.say = say;
    this.scale = scale;
    this.hour = hour;
    this.calmly = calmly;
    this.room = { width: 390, height: 844, floor: 760, ledge: null }; // (live/room.js)
    this.shapes = {};
    this.takes = null; // what it lies in or beside, when that's more than its pose: its bed, its bowl
    this.target = null; // where it's going to stay
    this.page = null; // the layer: how it gets onto a card, and off again
    this.x = x;
    this.y = 760;
    this.v = 0;
    this.vy = 0;
    this.dir = 1;
    this.turned = 0; // the whole of it, swinging from a finger (degrees)
    this.turnedV = 0;
    this.goal = null;
    this.air = null;
    this.held = null;
    this.lift = 0; // px over the ground: in its basket
    this.nook = false; // it's at home in its basket (its card), not out on the page
    this.stays = false; // "sit": it stays here until called
    this.how = null;
    this.toys = {}; // ball, yarn, bowl, dot, feather, basket: where each is; Stage.jsx draws them
    this.holds = null;
    this.done = [];
    this.time = 0;
    this.script = null;
    this.job = "idle";
    this.tired = 0;
    this.touchedX = null;
    this.next();
  }

  // ---------- how it is ----------
  setHow(how) {
    const was = this.how;
    this.how = how;
    if (!how) return;
    const s = this.rig.s;
    this.dull = TIRED[how.body];
    const lonely = how.mood === "huddled" || how.mood === "hiding";
    s.sad.to = { well: 0, peckish: 0.06, hungry: 0.62, weak: 0.85, curled: 0.7 }[how.body] || (lonely ? 0.6 : 0);
    this.rig.low = clamp(this.dull * 1.4 + (lonely ? 0.7 : 0), 0, 1);
    this.rig.slow = how.body === "curled" || how.body === "weak";
    if (how.settled) {
      this.settled = this.time + 1.5; // (as it is when it's first seen: it lies there already)
      if (this.job === "idle") this.settle();
    } else if ((!was || was.body !== how.body || was.mood !== how.mood) && this.job === "idle") this.next();
  }
  get weak() {
    return this.how?.body === "weak" || this.how?.body === "curled";
  }
  get low() {
    return this.weak || this.how?.body === "hungry" || this.how?.mood === "huddled" || this.how?.mood === "hiding";
  }
  get night() {
    const h = this.hour();
    return h >= 22 || h < 6;
  }

  // ---------- scripts ----------
  run(job, script) {
    this.script?.return?.();
    this.job = job;
    this.script = script;
    this.until = null;
    this.goal = this.target = this.takes = null;
    this.aside = false; // looking in from the side, because there's no room (idle.js)
    this.rig.lookAt(null);
    this.rig.happy = false;
    if (this.rig.move && this.rig.move.one.pose == null) this.rig.dropMove();
    else if (this.rig.move) this.rig.endMove();
  }
  /** Nothing in particular: idle.js. */
  next() {
    this.run("idle", idle(this));
  }
  think(dt) {
    for (let n = 0; n < 6; n++) {
      if (typeof this.until === "number") {
        this.until -= dt * 1000;
        if (this.until > 0) return;
        dt = 0;
      } else if (this.until && !this.until()) return;
      const { value, done } = this.script.next();
      if (done) return this.next();
      this.until = value ?? 0;
    }
  }

  // --- the words of the scripts
  *pose(name) {
    if (this.rig.end !== name) this.rig.go(name);
    yield () => !this.rig.way.length && !(this.rig.wait > 0);
  }
  *move(name, again = 1) {
    this.rig.doMove(name, { again });
    yield () => this.rig.move?.name !== name;
  }
  /** Turns its face, then itself, to `x`. */
  *face(x) {
    const dir = x < this.x ? -1 : 1;
    if (Math.abs(x - this.x) > 5 && dir !== this.dir) {
      this.turn(dir);
      yield () => this.rig.turning < 0.2;
    }
  }
  turn(dir) {
    if (dir === this.dir) return;
    this.dir = dir;
    this.rig.turnTo(dir);
  }
  /** Goes to `x` on its feet. `how`: walk, trot, run or creep. */
  *walk(x, { how = "walk", stop = "stand", pace: more = 1 } = {}) {
    const to = this.inside(x);
    if (this.lift) yield* this.hopOut();
    if (Math.abs(to - this.x) < 5) return;
    if (this.calmly) {
      this.x = to;
      return;
    }
    if (this.rig.end !== (stop === "stalk" ? "stalk" : "stand")) yield* this.pose(stop === "stalk" ? "stalk" : "stand");
    yield* this.face(to);
    const tired = this.rig.low ?? 0;
    const pace = PACE[this.breed.species][how] * more * (1 - tired * 0.42);
    this.goal = { x: to, max: pace * this.breed.stride * this.scale, fast: how === "run" || how === "trot" };
    this.rig.s.lean.to = how === "run" ? 1.4 : 0.8;
    yield 170;
    this.rig.s.lean.to = how === "run" ? 0.5 : 0;
    yield () => !this.goal;
    this.rig.s.lean.to = 0;
  }
  /** `x` as a place it can walk to. */
  inside(x) {
    const [a, b] = this.ends;
    return clamp(x, a, b);
  }
  get ends() {
    return this.room.ledge ?? this.room.within ?? [26, this.room.width - 26];
  }

  // ---------- where it stays (places.js) ----------
  shape(kind) {
    return (this.shapes[kind] ??= shapeOf(this.breed, kind));
  }
  /** All of `kinds` cover nothing there. */
  fits(kinds, x = this.x, dir = this.dir, pad = 0) {
    const { busy, floor, width } = this.room;
    const [a, b] = this.ends;
    if (x < a - 2 || x > b + 2) return false;
    if (!busy?.length) return true;
    return [kinds].flat().every((kind) => fitsAt(this.shape(kind), { x, y: floor, dir, u: this.scale, busy, wide: width, pad }));
  }
  /** What it needs room for, the best first. */
  get wants() {
    const { body, mood } = this.how ?? {};
    if (this.nook) return [["nest"]];
    if (body === "curled") return [["cushion"]];
    if (body === "weak") return [["weak"], ["lie"], ["small"]];
    if (mood === "hiding") return [["basket"]];
    if (body !== "hungry" && mood === "huddled") return [["small"]];
    return [["sit", "lie"], ["neat"], ["lie"], ["small"]];
  }
  /** The nearest place on this level: `{ x, dir, want, y, el }`, or null. */
  spot(near = this.x, wants = this.wants, { way = this.dir, on = this.levels(false)[0] } = {}) {
    const { busy = [], width } = this.room;
    for (const want of wants) {
      const at = spotFor(want.map((kind) => this.shape(kind)), { ...on, busy, near, way, u: this.scale, wide: width });
      if (at) return { ...at, want, on };
    }
    return null;
  }
  /** Where it is, the ground, and with `jump` the edges of the cards, the lowest first. */
  levels(jump) {
    const { room } = this;
    const [x0, x1] = room.within ?? [30, room.width - 30];
    const ground = { y: room.base ?? room.floor, x0, x1, el: null };
    const here = room.ledge ? { y: room.floor, x0: room.ledge[0], x1: room.ledge[1], el: room.el } : ground;
    const edges = jump ? (room.ledges ?? []).filter((one) => one.el !== here.el) : [];
    return here === ground ? [ground, ...edges] : [here, ground, ...edges];
  }
  /** The best place anywhere: with room for everything it does, here, on the ground or on an edge; else for the little it needs. */
  find(wants = this.wants, { near = this.x, way = this.dir, jump = !this.low } = {}) {
    const levels = this.levels(jump);
    for (const some of [wants.slice(0, 1), wants.slice(1)])
      for (const on of levels) {
        const at = some.length ? this.spot(near, some, { way, on }) : null;
        if (at) return at;
      }
    return null;
  }
  /** A place on an edge that has moved a little since it was found (a card that was still sliding in); null: it's gone. */
  still(to) {
    if (!to.on.el) return to;
    const on = this.levels(true).find((one) => one.el === to.on.el);
    return on && (on.y === to.on.y ? to : this.spot(to.x, [to.want], { on, way: to.dir }));
  }
  /** It's in the way of something where it is, or where it's going. */
  get misplaced() {
    if (this.aside || this.air || this.held) return false;
    if (this.target) return this.target.on.el === (this.room.el ?? null) ? !this.fits(this.target.want, this.target.x, this.target.dir) : !this.still(this.target);
    if (this.goal) return false;
    return !this.fits(this.takes ?? TAKES[this.rig.end] ?? "neat", this.bed && this.lift ? this.bed.x : this.x);
  }
  get bed() {
    return this.toys.basket?.want ? this.toys.basket : this.toys.cushion?.want ? this.toys.cushion : null;
  }
  /** The side it keeps to when it isn't well. */
  get side() {
    const half = 52 * this.scale;
    return this.x < this.room.width / 2 ? half + 2 : this.room.width - half - 2;
  }
  /** Where it looks in from the side: the side, and the distance, that cover the least. `kind`: what it does there. */
  edge(kind = "neat", outs = [3, 12, 22]) {
    const { width, floor, base = floor, busy = [] } = this.room;
    const left = this.x < width / 2;
    for (const out of outs)
      for (const at of [left, !left]) {
        const [x, dir] = at ? [-out * this.scale, 1] : [width + out * this.scale, -1];
        if (fitsAt(this.shape(kind).map((one) => one.slice(0, 4)), { x, y: base, dir, u: this.scale, busy })) return { x, dir };
      }
    return { x: left ? -outs[0] * this.scale : width + outs[0] * this.scale, dir: left ? 1 : -1 };
  }
  /** It's simply where there's room, its bed too, before anybody looks: on a new page, or without any motion. */
  put() {
    if (this.held) return;
    if (this.air) (this.rig.airborne = false), this.rig.go("land", { quick: true });
    this.goal = this.air = this.target = null;
    const { wants } = this;
    const bed = this.lift ? this.bed : null;
    const at = this.find(wants, { near: this.nook || (!bed && !["cushion", "basket", "small"].includes(wants[0][0])) ? this.x : this.side, jump: true });
    if (at?.on.el && at.on.el !== this.room.el) this.mount(at.on);
    else if (at?.on.el !== this.room.el && this.room.ledge) this.unmount();
    const to = at ?? this.edge(wants[0][0], bed ? [4] : undefined);
    this.x = to.x;
    if (bed) bed.x = to.x;
    this.y = this.room.floor - this.lift;
    this.turn(to.dir);
    this.aside = !at;
  }
  settle() {
    this.put();
    const { aside } = this;
    if (this.job === "idle") this.next();
    this.aside = aside;
  }

  // ---------- up onto a card, and down again ----------
  /** From here on it belongs to that edge (and to the page it scrolls with). False: the edge isn't there any more. */
  mount(on) {
    const by = this.page ? this.page.on(on) : 0;
    if (by == null) return false;
    const room = lowered({ base: this.room.floor, ...this.room }, by);
    this.y += by;
    this.room = onLedge(room, { ...on, y: on.y + by });
    return true;
  }
  unmount(measured) {
    this.byHand = false;
    const { by, room } = this.page?.off(measured) ?? { by: 0, room: { ...this.room, floor: this.room.base, ledge: null, el: null } };
    this.y -= by;
    this.room = room;
  }
  /** To a place it has found (`find`), on whichever level, and turned the way it fits there. */
  *goTo(to, { how = "walk" } = {}) {
    this.target = to;
    const el = this.room.el ?? null;
    if (to.on.el === el) yield* this.walk(to.x, { how });
    else {
      // A few steps, a look up (or down), and there.
      const high = this.y - to.on.y;
      const from = this.inside(high > 0 ? to.x + (this.x < to.x ? -1 : 1) * clamp(high * 0.35, 34, 90) : to.x);
      if (this.lift || Math.abs(from - this.x) > 12) yield* this.walk(from, { how });
      yield* this.face(to.x);
      this.watch(to.x, to.on.y);
      yield* this.pose("crouch");
      yield 420;
      this.rig.lookAt(null);
      to = this.still(to);
      if (to?.on.el ? !this.mount(to.on) : !to) return void (this.target = null);
      if (!to.on.el) this.unmount();
      this.jump(to.x, high > 0 ? high + 26 : 16);
      yield () => !this.air;
      yield 240;
    }
    if (this.dir !== to.dir) {
      this.turn(to.dir);
      yield () => this.rig.turning < 0.2;
    }
    this.target = null;
  }
  /** Looks at a point of the screen. */
  watch(px, py) {
    const u = this.scale;
    const [dx, dy] = [(px - this.x) * this.dir - 14 * u, this.y - 48 * u - py];
    const far = Math.max(40, Math.hypot(dx, dy));
    this.rig.lookAt({ x: clamp((dx / far) * 1.2, -1, 1), y: clamp((dy / far) * 1.2, -1, 1) });
  }
  watchYou() {
    this.rig.lookAt({ x: -0.55, y: 0.3 });
  }
  wag(much) {
    this.rig.s.wag.to = clamp(much * (this.how ? 1 - this.dull * 0.6 : 1), 0, 1);
  }

  // ---------- in the air ----------
  jump(x, up, { flat = 1 } = {}) {
    const high = this.y - (this.room.floor - this.lift); // (how much higher, or lower, it comes down)
    const rise = Math.max(10, up, high + 10);
    const vy = -Math.sqrt(2 * G * rise);
    const time = Math.sqrt((2 * rise) / G) + Math.sqrt((2 * (rise - high)) / G);
    this.air = { vx: ((x - this.x) / time) * flat, from: this.y, to: x };
    this.vy = vy;
    this.goal = null;
    this.rig.halt();
    this.rig.airborne = true;
    this.rig.go("leap", { quick: true });
  }

  /** Into its basket at `x`, with a small hop over the rim (or onto its cushion). `up`: how high it lies there, in units. */
  *hopIn(x, up = 20) {
    const lift = up * this.scale;
    if (this.lift === lift) return;
    if (this.lift) yield* this.hopOut();
    if (this.calmly || this.how?.settled) {
      this.x = x;
      this.lift = lift;
      return;
    }
    const side = this.x < x ? -1 : 1;
    yield* this.walk(x + side * 62 * this.scale, { how: "walk" });
    yield* this.face(x);
    yield* this.pose("crouch");
    yield 260;
    this.lift = lift;
    this.jump(x, 30 * this.scale + lift, { flat: 1 });
    yield () => !this.air;
    yield 260;
  }
  /** And out again. */
  *hopOut() {
    if (!this.lift) return;
    const dir = this.x < this.room.width / 2 ? 1 : -1;
    if (!this.calmly) {
      yield* this.pose("sit");
      yield* this.face(this.x + dir * 60);
      yield* this.pose("crouch");
      yield 160;
      this.lift = 0;
      this.jump(this.inside(this.x + dir * 60 * this.scale), 12);
      yield () => !this.air;
      yield 160;
    }
    this.lift = 0;
  }

  /** Up and out, and the basket or the cushion goes. */
  *outOfBed() {
    yield* this.hopOut();
    for (const key of ["basket", "cushion"]) if (this.toys[key]) this.toys[key].want = 0;
  }

  // ---------- a finger ----------
  pickUp(px, py) {
    this.stays = false;
    this.lift = 0;
    this.held = { px, py, x: px, y: py };
    this.goal = this.air = null;
    this.rig.halt();
    this.rig.airborne = true;
    this.run("held", care.carried(this));
    this.rig.sleeps = false;
    this.rig.go("held", { quick: true });
  }
  carry(px, py) {
    if (this.held) (this.held.x = px), (this.held.y = py);
  }
  /** Let go: down on its feet, on `ground` (px), without a throw. */
  putDown(ground) {
    if (!this.held) return;
    const vx = clamp((this.held.vx ?? 0) * 0.12, -60, 60);
    this.held = null;
    this.vy = 20;
    this.air = { vx, from: this.y, ground };
    this.rig.go("drop", { quick: true });
    this.run("falling", care.landed(this));
  }
  touched(px) {
    this.touchedX = px;
  }

  // ---------- every frame ----------
  tick(dt) {
    dt = Math.min(dt, 0.05);
    this.time += dt;
    if (this.how?.settled && this.time > this.settled) this.how = { ...this.how, settled: false };
    this.think(dt);
    const u = this.scale;
    const ground = this.air?.ground ?? this.room.floor - this.lift;
    if (this.held) {
      const h = this.held;
      const k = 1 - Math.exp(-dt * 20);
      const [ox] = [h.px];
      h.px += (h.x - h.px) * k;
      h.py += (h.y - h.py) * k;
      h.vx = (h.px - ox) / Math.max(dt, 0.001);
      // It hangs from the finger by its middle and swings.
      const pull = this.calmly ? 0 : clamp(-h.vx * 0.055, -26, 26);
      this.turnedV += ((pull - this.turned) * 70 - this.turnedV * 6.4) * dt;
      this.turned += this.turnedV * dt;
      this.x = h.px;
      this.y = h.py + 27 * u;
    } else {
      this.turnedV += (-this.turned * 220 - this.turnedV * 22) * dt;
      this.turned += this.turnedV * dt;
      if (Math.abs(this.turned) < 0.05 && Math.abs(this.turnedV) < 0.5) this.turned = this.turnedV = 0;
      if (this.air) {
        this.vy += G * dt;
        this.x = clamp(this.x + this.air.vx * dt, Math.min(20, this.air.to ?? 20), Math.max(this.room.width - 20, this.air.to ?? 0));
        this.y += this.vy * dt;
        if (this.vy > 0 && this.rig.end === "leap") this.rig.go("drop", { quick: true });
        if (this.y >= ground && this.vy > 0) {
          const hard = clamp(this.vy / 900, 0.2, 1.2);
          this.y = ground;
          this.vy = 0;
          this.air = null;
          this.rig.airborne = false;
          this.rig.go("land", { quick: true });
          this.rig.s.press.v -= 1.6 * hard;
          this.say("landed", { hard });
        }
      } else {
        // (The ground can move a little under it, as when the writing row grows: it goes along, softly.)
        const off = this.room.floor - this.lift - this.y;
        this.y += Math.abs(off) < 0.4 ? off : off * (1 - Math.exp(-dt * 20));
        this.stroll(dt);
      }
    }
    this.rig.step(dt);
    play.toys(this, dt);
  }
  stroll(dt) {
    const g = this.goal;
    if (!g) {
      if (this.rig.walking) this.rig.halt();
      this.v = 0;
      return;
    }
    const left = (g.x - this.x) * this.dir;
    const speed = g.max;
    const pull = speed / 0.26;
    const stop = (this.v * this.v) / (2 * pull * 1.15);
    if (left <= stop + 0.4) this.v = Math.max(speed * 0.12, this.v - pull * 1.15 * dt);
    else this.v = Math.min(speed, this.v + pull * dt);
    const by = Math.min(this.v * dt, Math.max(0, left));
    this.x += by * this.dir;
    this.rig.carry(by / this.scale, this.v / this.scale);
    if (left <= 0.6) {
      this.goal = null;
      this.rig.halt();
      // It sits back a little as it stops.
      this.rig.s.lean.v -= g.fast ? 9 : 3.5;
      this.rig.s.ear.v -= g.fast ? 120 : 40;
      this.v = 0;
    }
  }
  /** Nothing moves but its breath. */
  get calm() {
    return !this.held && !this.air && !this.goal && this.y === this.room.floor - this.lift && !this.turned && this.rig.calm && !play.moving(this);
  }

  // ---------- what's asked of it ----------
  feed(full) {
    this.run("eat", care.eat(this, "food", full));
  }
  water(full) {
    this.run("eat", care.eat(this, "water", full));
  }
  sit() {
    this.stays = true;
    this.run("sit", care.sit(this));
  }
  come(px) {
    this.stays = false;
    this.run("come", care.come(this, px));
  }
  tapped() {
    this.run("tap", care.tapped(this));
  }
  stroke(px, py) {
    if (this.job !== "stroke") this.run("stroke", care.stroked(this));
    this.finger = { x: px, y: py, at: this.time };
  }
  startPlay(toy) {
    this.stays = false;
    this.run("play", toy === "ball" ? play.fetch(this) : toy === "feather" ? play.feather(this) : play.laser(this));
  }
  endPlay() {
    if (this.job === "play") this.run("rest", play.enough(this));
  }
  /** Out of the way, off the screen at the nearer side; `back()` brings it in again. */
  leave() {
    if (this.job !== "away") this.run("away", care.away(this));
  }
  /** Down from a card, onto the ground below it. */
  hopDown() {
    const to = this.find(this.wants, { jump: false })?.x ?? this.x;
    this.run("falling", care.landed(this));
    this.jump(to, 16);
  }
  /** In from the side it left by. */
  static *back(l, left, middle = null) {
    // (Nobody sees it yet: it's on its feet already.)
    l.rig.go("stand", { quick: true });
    l.rig.rest();
    if (middle == null) yield 500;
    l.turn(left ? 1 : -1);
    yield middle == null ? 300 : 60;
    const to = middle ?? l.spot(left ? 60 : l.room.width - 60)?.x ?? (left ? 40 : l.room.width - 40);
    l.goal = { x: to, max: l.breed.stride * l.scale * (l.weak ? 1 : 2.4), fast: !l.weak };
    yield () => !l.goal;
    yield* l.pose("sit");
    l.watchYou();
    l.wag(0.8);
    yield 1600;
    l.wag(0);
  }
}
