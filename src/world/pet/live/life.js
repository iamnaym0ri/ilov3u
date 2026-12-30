// The pet's life on the screen: where it is, what it's doing, and what it does next. No page in here (Stage.jsx draws it and
// tells it about fingers): the room it has comes in as `room`, how it's cared for as `how` (lib/pet.js).
//
// What it does are little scripts: generators that yield how long to wait (ms) or what to wait for (a function). One runs at a
// time; a finger, a bowl or a ball simply starts another, from whatever the body is doing right then (rig.js finds the way).
import { clamp } from "../body/bones.js";
import { Rig } from "../body/rig.js";
import { TIRED } from "../../../lib/pet.js";
import { idle, roam } from "./idle.js";
import * as care from "./care.js";
import * as play from "./play.js";
import { boxesAt, fitsAt, leastOver, lowered, onLedge, over, peekFrom, shapeOf, shuffled, spotFor } from "./places.js";

const G = 1900; // px a second, each second
/** So high it jumps at once (px); higher up it goes over whatever is on the way. And so high when there's nothing on the way. */
const LEAP = 230;
const MOST = 440;
/** How often each third of the screen has its turn, from the bottom to the top, and the ground in the lowest one. */
const THIRDS = [0.36, 0.33, 0.31];
const GROUND = 0.5;
/** On top of something round or narrow it can sit, or curl up; there's no room to lie, to eat or to play. */
const PERCH = new Set(["neat", "sit", "beg", "small"]);
const narrow = (x0, x1) => x1 - x0 < 50;
/** Unwell it goes no higher than this. */
const LOW = 400;
/** What each resting pose takes up (places.js). */
const TAKES = { sit: "neat", reach: "beg", lie: "lie", chin: "lie", loaf: "small", curl: "small" };
/** Strides a second: strolling, going somewhere, running. */
const PACE = { cat: { walk: 1.15, trot: 2.2, run: 7.4 }, dog: { walk: 1.05, trot: 2.5, run: 7.6 } };

function* after(l, card, to) {
  yield 500;
  yield* roam(l, card, to);
}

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
    this.pack = []; // the cards for its next choices of a place, `dealt`: the last two
    this.dealt = "";
    this.been = []; // the edges it was on last, `lately`: when it was last in each third of the screen
    this.lately = [0, 0, 0];
    this.visit = null; // on something somebody may want: until when it stays there
    this.rests = 0; // until when it doesn't want to go anywhere
    this.leaf = -99; // when somebody last scrolled, `leaves`: until when they're taken to be leafing through the page
    this.leaves = 0;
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
  /** Always careful: not well, told to stay, without any motion, or somebody has to answer something. */
  get careful() {
    return this.calmly || this.low || this.nook || this.stays || Boolean(this.room.shut || this.room.asked);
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
    this.aside = false; // looking in from the side, because there's no room (idle.js); `peeks`: what it does there
    this.rig.lookAt(null);
    this.rig.happy = false;
    if (this.cat) (this.rig.hunt = this.rig.purrs = false), (this.rig.dark = this.night); // (how wide its pupils are)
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
    if (this.room.ledge && narrow(a, b) && [kinds].flat().some((kind) => !PERCH.has(kind))) return false;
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
  /** A card before it goes anywhere: does it keep clear of everything this time (seven in ten), or go where it likes? */
  draw() {
    if (this.careful) return "c";
    if (!this.pack.length) this.pack = shuffled(this.dealt);
    const card = this.pack.shift();
    this.dealt = (this.dealt + card).slice(-2);
    return card;
  }
  /** The nearest place on this level: `{ x, dir, want, y, el }`, or null. */
  spot(near = this.x, wants = this.wants, { way = this.dir, on = this.levels(false)[0], pad } = {}) {
    const { busy = [], width } = this.room;
    for (let want of wants) {
      if (on.el && narrow(on.x0, on.x1)) {
        if (want.length > 1) want = want.filter((kind) => kind !== "lie");
        if (want.some((kind) => !PERCH.has(kind))) continue;
      }
      const at = spotFor(want.map((kind) => this.shape(kind)), { ...on, busy, near, way, u: this.scale, wide: width, pad });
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
    const edges = jump ? (room.ledges ?? []).filter((one) => one.el !== here.el && (!this.low || ground.y - one.y < LOW)) : [];
    return here === ground ? [ground, ...edges] : [here, ground, ...edges];
  }
  /** The best place anywhere: with room for everything it does, here, on the ground or on an edge; else for the little it needs. */
  find(wants = this.wants, { near = this.x, way = this.dir, jump = !this.low } = {}) {
    const levels = this.levels(jump).filter((one) => this.short(one));
    for (const [some, pad] of [[wants.slice(0, 1)], [wants.slice(1)], [wants.slice(1), 0.5]])
      for (const on of levels) {
        const at = some.length ? this.spot(near, some, { way, on, pad }) : null;
        if (at) return at;
      }
    return null;
  }
  /**
   * Where it goes next because it wants to: anywhere on the screen, not where it has just been, and rather where it hasn't been for
   * long. `free`: on something, too. Null: careful, and nothing's free anywhere.
   */
  somewhere(free) {
    const all = this.levels(true);
    const third = (one) => this.third(one.el ? one.y : Infinity);
    this.lately[this.third(this.y)] = this.time;
    const turn = THIRDS.map((much, n) => much * Math.min(8, 1 + (this.time - this.lately[n]) / 20));
    const many = [0, 0, 0];
    for (const one of all) if (one.el) many[third(one)]++;
    const share = (one) => turn[third(one)] * (!one.el ? GROUND : (third(one) ? 1 : 1 - GROUND) / many[third(one)]) * (one === all[0] ? 0.3 : this.been.includes(one.el) ? 0.4 : 1);
    const order = all.map((one) => [one, Math.random() ** (1 / share(one))]).sort((a, b) => b[1] - a[1]).map(([one]) => one).filter((one) => this.short(one) && this.reaches(one));
    const some = (one) => (this.leafing ? clamp(this.x + (Math.random() - 0.5) * 280, one.x0, one.x1) : one.x0 + Math.random() * (one.x1 - one.x0));
    const lost = this.misplaced;
    const other = (to) => to && (to.on !== all[0] || Math.abs(to.x - this.x) > 44);
    const way = Math.random() < 0.5 ? 1 : -1;
    if (free) {
      for (const on of [...order, ...order, ...order]) {
        const to = { x: some(on), dir: way, want: null, on };
        if (other(to)) return to;
      }
      return null;
    }
    // Room for everything it does; for the little it needs; and that without any air. (Every other time a small place is as
    // good as a large one, just enough to sit neatly or to curl up: else it would never be seen where the page is full.)
    const { wants } = this;
    for (const [want, pad] of [[Math.random() < 0.5 ? wants : wants.slice(0, 1)], [wants.slice(1)], [wants.slice(1), 0.5]])
      for (const on of order) {
        const to = want.length ? this.spot(some(on), want, { on, way, pad }) : null;
        if (other(to) || (to && lost)) return to;
      }
    return null;
  }
  /** Somebody has scrolled. Again and again: they're looking for something, and until they stay it makes only short ways. */
  leafed(sure = false) {
    if (sure || this.time - this.leaf < 14) this.leaves = this.time + 9;
    this.leaf = this.time;
  }
  get leafing() {
    return this.time < this.leaves;
  }
  /** One leap at most, while the page keeps moving (a long climb would only be cut off). */
  short(on) {
    return !this.leafing || !on.el || Math.abs(this.y - on.y) <= LEAP;
  }
  /** Which third of the screen that is, from the bottom: 0, 1, 2. */
  third(y) {
    const { base, floor, tall = 600 } = this.room;
    return clamp(Math.floor((((base ?? floor) - y) / tall) * 3), 0, 2);
  }
  /** An edge on the way there, when that's too high for one leap (or too deep): as far as it gets at once. */
  between(on, y = this.y) {
    const up = y > on.y;
    if (Math.abs(y - on.y) <= LEAP) return null;
    const edges = this.levels(true).filter((one) => one.el && one.el !== on.el && Math.abs(y - one.y) <= LEAP && (up ? one.y < y - 40 && one.y > on.y + 40 : one.y > y + 40 && one.y < on.y - 40));
    return edges.sort((a, b) => (up ? a.y - b.y : b.y - a.y))[0] ?? null;
  }
  reaches(on) {
    let y = this.y;
    for (let next = this.between(on, y); next; next = this.between(on, y)) y = next.y;
    return y - on.y <= MOST;
  }
  /** The same place on an edge that has moved a little since it was found (a card that was still sliding in); null: it's gone. */
  still(to) {
    const on = this.levels(true).find((one) => one.el === to.on.el);
    if (!on || (on.y === to.on.y && on.x0 === to.on.x0)) return on ? to : null;
    return to.want ? this.spot(to.x, [to.want], { on, way: to.dir }) : { ...to, on, x: clamp(to.x, on.x0, on.x1) };
  }
  /** It's on something somebody may want, or a careful way leads onto it. */
  get misplaced() {
    if (this.aside || this.air || this.held) return false;
    const to = this.target;
    if (to) return to.on.el === (this.room.el ?? null) ? Boolean(to.want) && !this.fits(to.want, to.x, to.dir) : !this.still(to);
    if (this.goal) return false;
    return !this.fits(this.takes ?? TAKES[this.rig.end] ?? "neat", this.bed && this.lift ? this.bed.x : this.x);
  }
  get bed() {
    return this.toys.basket?.want ? this.toys.basket : this.toys.cushion?.want ? this.toys.cushion : null;
  }
  /** The side it keeps to when it isn't well. */
  get side() {
    const half = 55 * this.scale;
    return this.x < this.room.width / 2 ? half + 2 : this.room.width - half - 2;
  }
  /** Where it looks in from the side, `{ x, dir, kind }`: what covers nothing there, or the least (places.js). */
  edge() {
    const { width, floor, base = floor, busy = [] } = this.room;
    const [[first]] = this.wants;
    const kinds = first === "sit" ? ["neat", this.cat ? "small" : "lie"] : first === "weak" ? ["lie"] : [first];
    return peekFrom(Object.fromEntries(kinds.map((kind) => [kind, this.shape(kind)])), { y: base, width, busy, left: this.x < width / 2, u: this.scale });
  }
  /** Looking in, it's in the way there, and there's a side or a way that isn't, or hardly. */
  get peeksBadly() {
    if (!this.aside || this.goal || this.air || this.held) return false;
    const { floor, base = floor, busy = [] } = this.room;
    const to = this.edge();
    const now = over(boxesAt(this.shape(this.peeks ?? to.kind), this.x, base, this.dir, this.scale), busy);
    return now > 0 && to.over < now * 0.5 && (Math.abs(to.x - this.x) > 3 || to.kind !== this.peeks);
  }
  /** It's simply where there's room, its bed too, before anybody looks: on a new page, or without any motion. */
  put() {
    if (this.held) return;
    if (this.air) (this.rig.airborne = false), this.rig.go("land", { quick: true });
    this.goal = this.air = this.target = this.visit = null;
    this.rests = this.time + 5 + Math.random() * 9;
    const { wants } = this;
    const bed = this.lift ? this.bed : null;
    const at = this.find(wants, { near: this.nook || (!bed && !["cushion", "basket", "small"].includes(wants[0][0])) ? this.x : this.side, jump: true });
    if (at?.on.el && at.on.el !== this.room.el) this.mount(at.on);
    else if (at?.on.el !== this.room.el && this.room.ledge) this.unmount();
    const to = at ?? this.edge();
    this.x = to.x;
    if (bed) bed.x = to.x;
    this.y = this.room.floor - this.lift;
    this.turn(to.dir);
    this.aside = !at;
    this.peeks = to.kind;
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
    const { by, room } = this.page?.off(measured) ?? { by: 0, room: { ...this.room, floor: this.room.base, ledge: null, el: null } };
    this.y -= by;
    this.room = room;
  }
  /** To a place it has found (`find`, `somewhere`), on whichever level, and turned the way it fits there. */
  *goTo(to, { how = "walk" } = {}) {
    this.target = to;
    for (let n = 0; n < 6 && to && to.on.el !== (this.room.el ?? null); n++) {
      const on = this.between(to.on);
      const via = on && (this.spot(clamp((this.x + to.x) / 2, on.x0, on.x1), [["neat"]], { on }) ?? { x: clamp((this.x + to.x) / 2, on.x0, on.x1), dir: this.dir, want: null, on });
      if (!(yield* this.leap(via || to, how))) to = null;
      // (What it counts in has changed on the way, and the page perhaps too.)
      to = to && this.still(to);
      this.target = to;
      if (via) yield 200 + Math.random() * 500;
    }
    if (!to) return void (this.target = null);
    yield* this.walk(to.x, { how });
    if (this.dir !== to.dir) {
      this.turn(to.dir);
      yield () => this.rig.turning < 0.2;
    }
    this.target = null;
  }
  /** A few steps, a look up (or down), and there. False: that edge has gone in the meantime. */
  *leap(to, how) {
    const high = this.y - to.on.y;
    const from = this.inside(high > 0 ? to.x + (this.x < to.x ? -1 : 1) * clamp(high * 0.35, 34, 90) : to.x);
    if (this.lift || Math.abs(from - this.x) > 12) yield* this.walk(from, { how });
    yield* this.face(to.x);
    this.watch(to.x, to.on.y);
    yield* this.pose("crouch");
    yield 420;
    this.rig.lookAt(null);
    to = this.still(to);
    if (to?.on.el ? !this.mount(to.on) : !to) return false;
    if (!to.on.el) this.unmount();
    this.jump(to.x, high > 0 ? high + 26 : 16);
    yield () => !this.air;
    yield 240;
    return true;
  }
  /** Down to the ground, if it's up on something: for a bowl or a ball there's more room. */
  *toGround() {
    if (!this.room.ledge) return;
    const on = this.levels(false)[1];
    yield* this.leap({ x: clamp(this.x, on.x0, on.x1), dir: this.dir, want: null, on });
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
    this.run("falling", care.landed(this, true));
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
          // (Where it meant to come down, not the part of a frame before it: beside its bed a word begins.)
          if (this.air.to != null && Math.abs(this.air.to - this.x) < Math.abs(this.air.vx) * dt * 1.6) this.x = this.air.to;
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
    this.run("falling", care.landed(this));
    this.jump(clamp(this.x, 30, this.room.width - 30), 16);
  }
  /** What it sits on has moved: one hop, and it's on it again. */
  hopAlong() {
    const { job } = this;
    if (job === "idle" || job === "falling") this.run("falling", care.landed(this));
    this.jump(this.inside(this.x), 18);
  }
  /** Somebody has pressed what was under it (`box`, on the screen as the room counts): out of the way. */
  hopAside(box) {
    this.visit = null;
    this.room = { ...this.room, busy: [...(this.room.busy ?? []), box] };
    this.run("idle", care.hopAside(this));
  }
  /** The place on the ground where `kind` covers the least, when nothing is free. */
  least(kind, near = this.x) {
    const on = this.levels(false).at(-1);
    const { busy = [], width } = this.room;
    const at = leastOver(this.shape(kind), { ...on, busy, near, u: this.scale, wide: width });
    return at && { ...at, want: null, on };
  }
  /** Its card has gone from the screen: it comes in from the side, and straight to where it wants to be now. */
  comeIn() {
    this.y = this.room.floor;
    const was = clamp(this.x, 60, this.room.width - 60);
    this.leafed(true);
    this.x = was;
    const card = this.draw();
    const to = card === "f" ? this.somewhere(true) : this.find(this.wants, { near: was });
    const left = (to?.x ?? was) < this.room.width / 2;
    this.x = left ? -60 : this.room.width + 60;
    this.rig.go("stand", { quick: true });
    this.rig.rest();
    this.dir = left ? 1 : -1;
    this.rig.turnTo(this.dir, { now: true });
    this.run("idle", after(this, card, to));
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
