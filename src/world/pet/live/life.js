// The pet's life on the screen: where it is, what it's doing, and what it does next. No page in here (Stage.jsx draws it and
// tells it about fingers): the room it has comes in as `room`, how it's cared for as `how` (lib/pet.js).
//
// What it does are little scripts: generators that yield how long to wait (ms) or what to wait for (a function). One runs at a
// time; a finger, a bowl or a ball simply starts another, from whatever the body is doing right then (rig.js finds the way).
import { clamp } from "../body/bones.js";
import { Rig } from "../body/rig.js";
import { comesOver, crosses, dragsOver, goesAlong, listens } from "./visit.js";
import { longAlone, packsNow, wornBy } from "./worn.js";
import { idle, roam } from "./idle.js";
import { catSees } from "./catIdles.js";
import { dogSees } from "./dogIdles.js";
import { besides, called, planned } from "./call.js";
import * as care from "./care.js";
import { cheers } from "./cheer.js";
import { flies, goes, hangs, leap } from "./going.js";
import * as play from "./play.js";
import { stroked } from "./stroke.js";
import { bedNow, boxesAt, fitsAt, leastOver, lowered, onLedge, over, peekFrom, shapeOf, shuffled, spotFor } from "./places.js";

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
/** Lying in one way or another: a finger finds its parts lower down. */
const LYING = new Set(["lie", "loaf", "chin", "curl", "side", "back"]);
/** What each resting pose takes up (places.js). */
const TAKES = { sit: "neat", reach: "beg", lie: "lie", chin: "lie", loaf: "small", curl: "small" };
/** Strides a second: strolling, going somewhere, running. */
const PACE = { cat: { walk: 1.2, trot: 2.3, run: 7.6 }, dog: { walk: 1.15, trot: 2.7, run: 7.8 } };
/** So long it looks after a finger that has touched the page somewhere (seconds), and so long it waits under one. */
const SEES = 1.5;
const SINKS = 13; // px it gives when it's held down onto the ground
const HOLDS = 0.33;

function* after(l, card, to) {
  yield 500;
  yield* roam(l, card, to);
}

/** With the other one: nothing happens here. */
function* stays() {
  while (true) yield 60000;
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
    if (this.rig) this.rig.calmly = calmly;
    this.room = { width: 390, height: 844, floor: 760, ledge: null }; // (live/room.js)
    this.shapes = {};
    this.takes = null; // what it lies in or beside, when that's more than its pose: its bed, its bowl
    this.target = null; // where it's going to stay
    this.page = null; // the layer: how it gets onto a card, and off again
    this.x = x;
    this.y = 760;
    this.v = 0; // how fast it goes, the way it looks (going.js), `a`: how that changes
    this.a = 0;
    this.vy = 0;
    this.dir = 1;
    this.tip = this.tipV = this.tipTo = 0; // in the air its whole body lies along its way (degrees)
    this.grown = 1; // in a hand it's a little nearer
    this.give = this.giveV = 0; // how flat it is just now: under a finger, as it lands; below zero: longer
    this.pressed = 0; // since when a finger lies on it
    this.saw = null; // a finger somewhere on the page
    this.called = null; // where somebody tapped twice, as the room counts
    this.turned = 0; // the whole of it, swinging from a finger (degrees)
    this.turnedV = 0;
    this.goal = null;
    this.air = null;
    this.held = null;
    this.lift = 0; // px over the ground: in its basket
    this.nook = false; // it's at home in its basket (its card), not out on the page
    this.stays = false; // "sit": it stays here until called
    this.how = null;
    this.worn = wornBy(0);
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
    this.elsewhere = false; // with the other one; `two`: on both screens at once, `led`: the other phone says where it strolls (visit.js)
    this.off = null; // it belongs over there by now: { way }
    this.two = this.led = false;
    this.down = false; // both look since it got onto that card: after this it comes down
    this.told = null; // where it was last said to be, on both: { x, done }
    this.strokedFor = 0; // (the other one goes on stroking it: until then)
    this.same = false; // it only does what it does over there: a stroke, a bowl
    this.rests = 0; // until when it doesn't want to go anywhere
    this.leaf = -99; // when somebody last scrolled, `leaves`: until when they're taken to be leafing through the page
    this.leaves = 0;
    this.next();
  }

  // ---------- how it is ----------
  setHow(how) {
    const was = this.how, packed = Boolean(this.packs);
    this.how = how;
    if (!how) return;
    const s = this.rig.s;
    // (How far on it is, not only which stage: worn.js.)
    const worn = (this.worn = wornBy(longAlone(how)));
    this.packs = packsNow(how);
    this.dull = worn.grey;
    this.rough = worn.rough;
    const lonely = how.mood === "huddled" || how.mood === "hiding";
    s.sad.to = Math.max(worn.sad, lonely ? 0.6 : 0);
    this.rig.low = clamp(Math.max(worn.low * 0.84, lonely ? 0.7 : 0), 0, 1);
    this.rig.slow = how.body === "curled" || how.body === "weak";
    if (how.settled) {
      s.sad.at = s.sad.to; // (and looks it from the first moment)
      this.settled = this.time + 1.5; // (as it is when it's first seen: it lies there already)
      if (this.job === "idle") this.settle();
    } else if ((!was || was.body !== how.body || was.mood !== how.mood || packed !== this.packs) && this.job === "idle") this.next();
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
    if (job !== "stroke") this.finger = null, this.rig.under?.(null);
    this.aside = false; // looking in from the side, because there's no room (idle.js); `peeks`: what it does there
    this.same = false;
    this.rig.lookAt(null);
    this.rig.happy = false;
    this.rig.brisk = job === "called" ? 1.6 : 0;
    if (this.cat) (this.rig.hunt = this.rig.purrs = false), (this.rig.dark = this.night); // (how wide its pupils are)
    if (this.rig.move && this.rig.move.one.pose == null) this.rig.dropMove();
    else if (this.rig.move) this.rig.endMove();
  }
  /** Nothing in particular: idle.js. */
  next() {
    if (this.elsewhere) return this.run("over", stays());
    // (Something kept it here, a hand, a bowl: now it hurries.)
    if (this.off) return this.goesOver(this.off.way, true);
    const { down } = this;
    this.down = false;
    if (down && this.two && !this.led && this.room.ledge) return this.run("idle", goesAlong(this, this.x, "sit"));
    if (this.two) this.keepsStep();
    if (this.led && this.told && !this.told.done && this.goesAlong(this.told.x, this.told.act)) return undefined;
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
  /** Goes to `x` on its feet. `how`: walk, trot, run or creep; `on`: it doesn't stop there. Getting up it already turns. */
  *walk(x, { how = "walk", stop = "stand", pace: more = 1, through = false } = {}) {
    const to = this.inside(x);
    if (this.lift) yield* this.hopOut();
    if (Math.abs(to - this.x) < 5) return;
    if (this.calmly) {
      this.x = to;
      return;
    }
    const feet = stop === "stalk" ? "stalk" : "stand";
    if (this.rig.end !== feet) {
      if (!this.v) this.turn(to < this.x ? -1 : 1);
      yield* this.pose(feet);
    }
    const tired = this.rig.low ?? 0;
    const pace = (PACE[this.breed.species][how] ?? PACE.dog.walk) * more * (1 - tired * 0.42);
    this.goal = { x: to, max: pace * this.breed.stride * this.scale, fast: how === "run" || how === "trot", through };
    yield () => !this.goal;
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
    if (this.measured !== bedNow()) (this.measured = bedNow()), (this.shapes = {}); // (another bed, higher or lower)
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
    if (body === "curled") return this.packs ? [["packs"], ["cushion"]] : [["cushion"]];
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
      const out = want[0] === "packs"; // (packed, it looks out at the side, never into the room)
      const at = spotFor(want.map((kind) => this.shape(kind)), { ...on, busy, near, way: out ? (near < width / 2 ? -1 : 1) : way, only: out, u: this.scale, wide: width, pad });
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
  find(wants = this.wants, { near = this.x, way = this.dir, jump = !this.low && !this.two } = {}) {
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
    const all = this.levels(!this.two); // (on two screens at once it stays on the ground: that's the same on both)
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
    const half = (this.packs ? 90 : 55) * this.scale; // (its bundle stands between it and the edge)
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
    const at = this.find(wants, { near: this.nook || (!bed && !["cushion", "packs", "basket", "small"].includes(wants[0][0])) ? this.x : this.side, jump: true });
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
    if (this.elsewhere || this.job === "over") return;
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
    if (this.called) this.called.y += by;
    this.room = onLedge(room, { ...on, y: on.y + by });
    return true;
  }
  unmount(measured) {
    const { by, room } = this.page?.off(measured) ?? { by: 0, room: { ...this.room, floor: this.room.base, ledge: null, el: null } };
    this.y -= by;
    if (this.called) this.called.y -= by;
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
    this.watch(to.x, to.on.y);
    yield* this.face(to.x);
    this.watch(to.x, to.on.y);
    yield* this.loads(Math.abs(high));
    this.rig.lookAt(null);
    to = this.still(to);
    if (to?.on.el ? !this.mount(to.on) : !to) return false;
    if (!to.on.el) this.unmount();
    this.jump(to.x, high > 0 ? high + 26 : 16);
    yield () => !this.air;
    yield 130;
    return true;
  }
  /** The same when it's called: straight to where it takes off, and up with the swing it has. */
  *bound(to, how) {
    const high = this.y - to.on.y;
    const far = clamp(Math.abs(high) * 0.34, 30, 104) * (high > 0 ? 1 : 0.5);
    const from = this.inside(clamp(this.x, to.x - far, to.x + far)); // (near enough already? Then from right here)
    if (this.lift || Math.abs(from - this.x) > 26) yield* this.walk(from, { how, pace: how === "run" ? 1.3 : 1, through: how === "run" });
    yield* this.face(to.x);
    this.watch(to.x, to.on.y);
    yield* this.loads(Math.abs(high), how === "run" ? 0.55 : 1);
    this.rig.lookAt(null);
    const now = this.still({ ...to, dir: this.dir, want: null });
    if (!now || (now.on.el && !this.mount(now.on))) return false;
    if (!now.on.el) this.unmount();
    this.jump(now.x, high > 0 ? high + 24 : 20);
    yield () => !this.air;
    yield how === "run" ? 60 : 160;
    return true;
  }
  /** Weak, and up on something: down it goes, carefully. */
  *climbs() {
    yield* this.pose("sit");
    yield 500;
    yield* this.toGround();
    yield 600;
  }
  /** Without any motion it's simply there. */
  *appears(to) {
    const on = to.way.at(-1);
    if (on && !this.low) {
      if (on.el) this.mount(on);
      else this.unmount();
    }
    this.x = this.inside(to.x);
    this.y = this.room.floor - this.lift;
    this.aside = false;
    this.visit = this.time + 10;
    yield* this.pose("sit");
    this.watchYou();
    yield 4000;
  }
  /** Where it goes for that tap, and how (call.js). */
  plan() {
    const reach = this.weak ? "ground" : this.low ? "low" : "well";
    return planned(this.called, { levels: this.levels(true), x: this.x, reach });
  }
  nextTo(x, on) {
    return besides(this, x, on);
  }
  /** Down on its back legs, its eyes where it wants to go: the longer, the further that is. */
  *loads(high = 60, slow = 1) {
    yield* this.pose("crouch");
    const from = this.time;
    const long = (0.15 + Math.min(0.2, high * 0.0007)) * slow + (this.low ? 0.15 : 0);
    while (this.time - from < long) {
      this.rig.setOff?.(Math.min(1, (this.time - from) / (long * 0.8)));
      yield 15;
    }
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
    leap(this, x, Math.max(10, up, high + 10), high, flat);
    this.goal = null;
    this.v = this.a = 0;
    this.rig.halt();
    this.rig.setOff?.(0);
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
    if (this.low && up < 10) return yield* this.steps(x, lift, side);
    yield* this.walk(x + side * 62 * this.scale, { how: "walk" });
    yield* this.face(x);
    yield* this.loads();
    this.lift = lift;
    this.jump(x, 30 * this.scale + lift, { flat: 1 });
    yield () => !this.air;
    yield 180;
  }
  /** It has no strength to leap: one foot after the other it steps onto its cushion at `x`, or down from it. */
  *steps(x, lift, side) {
    const [rim, top] = [58 * this.scale, 34 * this.scale];
    const bed = lift ? x : this.x;
    const high = lift || this.lift;
    if (lift) yield* this.walk(x + side * rim, { how: "walk", through: true });
    yield* this.face(x);
    yield* this.pose("stand");
    this.goal = { x: lift ? x : this.inside(x), max: 2.1 * this.breed.stride * this.scale, fast: false };
    const stands = (to) => ((this.y += this.lift - to), (this.lift = to)); // (its feet on it all the way)
    yield () => {
      const t = clamp((rim - Math.abs(this.x - bed)) / (rim - top), 0, 1);
      stands(high * t * t * (3 - 2 * t));
      return !this.goal;
    };
    for (let n = 0; n < 9 && Math.abs(this.lift - lift) > 0.05; n++) (stands(this.lift + (lift - this.lift) * 0.45), yield 16);
    stands(lift);
    yield 260;
  }
  /** And out again. */
  *hopOut() {
    if (!this.lift) return;
    const dir = this.x < this.room.width / 2 ? 1 : -1;
    if (this.low && !this.calmly && this.toys.cushion && this.lift < 10 * this.scale) return yield* this.steps(this.x + dir * 64 * this.scale, 0, dir);
    if (!this.calmly) {
      yield* this.pose("sit");
      yield* this.face(this.x + dir * 60);
      yield* this.loads(20);
      this.lift = 0;
      this.jump(this.inside(this.x + dir * 60 * this.scale), 12);
      yield () => !this.air;
      yield 120;
    }
    this.lift = 0;
  }

  /** Up and out, and the basket or the cushion goes. */
  *outOfBed() {
    yield* this.hopOut();
    for (const key of ["basket", "cushion", "pack"]) if (this.toys[key]) this.toys[key].want = 0;
  }

  // ---------- a finger ----------
  /** A point of the screen as it sees it: `x` ahead or behind, `y` up or down (1: far), and where on its body that is, in units. */
  near(px, py) {
    const u = this.scale;
    const [dx, dy] = [((px - this.x) * this.dir) / u, (this.y - py) / u];
    const far = Math.max(56, Math.hypot(dx - 14, dy - 48));
    return { x: clamp(((dx - 14) / far) * 1.2, -1, 1), y: clamp(((dy - 48) / far) * 1.2, -1, 1), ahead: dx, high: dy, along: clamp((dx + 29) / 58, 0, 1), zone: this.zone(dx, dy) };
  }
  /** Which part of it that is. */
  zone(dx, dy) {
    const { end } = this.rig;
    const lying = LYING.has(end);
    if (end === "back") return "belly";
    if (dx > 4) return dy < (lying ? 22 : 38) ? "chin" : dx > 20 && dy < (lying ? 34 : 54) ? "cheek" : "head";
    if (dx < -27) return "tail";
    return dy < 20 && !lying ? "belly" : "back";
  }
  /** One has come down on it. Before anybody knows what it wants, it feels it, and stays where it is. */
  touch(px, py) {
    this.pressed = this.time || 0.001;
    if (!this.calmly) this.giveV += this.rig.sleeps ? 0.6 : 1.3;
    const at = this.near(px, py);
    this.poked = at.zone;
    if (this.rig.notice) this.rig.notice("touch", { ...at, hard: 1 });
    else (this.rig.s.press.v -= 1.2), (this.rig.s.ear.v += 150);
    this.saw = { x: px, y: py, until: this.time + 0.9, on: true };
  }
  /** And it's gone again, or has turned into something else (a stroke, a hold, a scroll). */
  untouch() {
    this.pressed = 0;
    this.rig.s.press.to = 1;
    if (this.finger) this.finger.down = false;
  }
  /** One has come down somewhere on the page, or moves there: it looks where, unless it has something better to do. */
  sees(px, py, first = false, twice = false) {
    if (first && !this.held && !this.air) this.rig.notice?.(this.rig.sleeps ? "sound" : "finger", { ...this.near(px, py), hard: 1 });
    if (first && !twice) (this.cat ? catSees : dogSees)(this, px, py); // (`twice`: that's a call, call.js)
    if (first ? !this.watchful : !this.saw) return;
    this.saw = { x: px, y: py, until: this.time + SEES, since: first ? this.time : this.saw.since };
  }
  /** Awake, with nothing to do that needs its eyes. */
  get watchful() {
    return !this.rig.sleeps && !this.held && !this.air && !this.stroking && !this.calmly && !this.weak && ["idle", "sit", "tap", "rest", "falling"].includes(this.job) && (!this.cat || Math.random() < 0.8);
  }
  pickUp(px, py) {
    this.stays = false;
    this.lift = 0;
    // (It's still where it was: from there it comes into the hand.)
    this.held = { px: this.x, py: this.y - 27 * this.scale, x: px, y: py, vx: 0, vy: 0 };
    this.goal = this.air = this.saw = null;
    this.v = this.a = this.pressed = 0;
    this.tipTo = 0;
    this.rig.s.press.to = 1;
    this.rig.halt();
    this.rig.airborne = true;
    this.run("held", care.carried(this));
    this.rig.sleeps = false;
    this.rig.go("held", { quick: true });
  }
  carry(px, py) {
    if (!this.held) return;
    // (The ground is the ground: under it no hand can take it, it only gives a little.)
    const low = (this.room.base ?? this.room.floor) - 27 * this.scale;
    this.held.x = px;
    this.held.y = py > low ? low + SINKS * (1 - Math.exp((low - py) / 46)) : py;
  }
  /** How fast it goes when it's let go now: a good part of the hand's speed, or simply down. */
  get swing() {
    const { vx = 0, vy = 0 } = this.held ?? {};
    const thrown = !this.calmly && Math.hypot(vx, vy) > 260;
    return thrown ? { vx: clamp(vx * 0.62, -620, 620), vy: clamp(vy * 0.62, -780, 420), thrown } : { vx: clamp(vx * 0.14, -46, 46), vy: 20, thrown };
  }
  /** Let go: down on its feet, on `ground` (px), with the swing it had. */
  putDown(ground) {
    if (!this.held) return;
    const { vx, vy, thrown } = this.swing;
    this.held = null;
    this.vy = vy;
    this.air = { vx, from: this.y, ground, t: 0, up: Math.max(420, -vy), thrown, sunk: this.y > ground };
    if (thrown && Math.abs(vx) > 120) this.turn(Math.sign(vx));
    this.rig.go(vy < -200 ? "leap" : "drop", { quick: true });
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
    const ground = this.air?.ground ?? this.room.floor - this.lift;
    this.grown += ((this.held ? 1.08 : 1) - this.grown) * (1 - Math.exp(-dt * 16));
    if (Math.abs(this.grown - 1) < 0.002 && !this.held) this.grown = 1;
    const flat = this.calmly ? 0 : this.pressed && !this.stroking ? 0.055 + 0.035 * clamp((this.time - this.pressed) / HOLDS, 0, 1) : this.held ? -0.035 + 0.1 * clamp((this.y - (this.room.base ?? this.room.floor)) / SINKS, 0, 1) : this.air ? -0.05 * Math.min(1, Math.abs(this.vy) / 700) : 0;
    for (let i = 0, h = dt / 3; i < 3; i++) (this.giveV += ((flat - this.give) * 900 - this.giveV * 25) * h), (this.give += this.giveV * h);
    if (!flat && Math.abs(this.give) < 0.0008 && Math.abs(this.giveV) < 0.02) this.give = this.giveV = 0;
    if (this.held) hangs(this, dt);
    else {
      this.turnedV += (-this.turned * 220 - this.turnedV * 22) * dt;
      this.turned += this.turnedV * dt;
      if (Math.abs(this.turned) < 0.05 && Math.abs(this.turnedV) < 0.5) this.turned = this.turnedV = 0;
      if (this.air) {
        if (flies(this, dt, ground)) this.comesDown(ground, dt);
        else if (this.vy > 0 && this.rig.end === "leap") this.rig.go("drop", { quick: true });
      } else {
        // (The ground can move a little under it, as when the writing row grows: it goes along, softly.)
        const off = this.room.floor - this.lift - this.y;
        this.y += Math.abs(off) < 0.4 ? off : off * (1 - Math.exp(-dt * 20));
        goes(this, dt);
      }
    }
    if (!this.air) this.tipTo = 0;
    this.tipV += ((this.tipTo - this.tip) * (this.air ? 420 : 620) - this.tipV * (this.air ? 38 : 40)) * dt;
    this.tip += this.tipV * dt;
    if (!this.air && Math.abs(this.tip) < 0.1 && Math.abs(this.tipV) < 1) this.tip = this.tipV = 0;
    this.feels(dt);
    this.rig.step(dt);
    play.toys(this, dt);
  }
  comesDown(ground, dt) {
    const { air: a, rig } = this;
    const hard = clamp(this.vy / 900, 0.2, 1.2);
    // (Pressed into the ground by the hand: it comes up by itself, softly.)
    if (!a.sunk) this.y = ground;
    this.vy = 0;
    // (Where it meant to come down, not the part of a frame before it: beside its bed a word begins.)
    if (a.to != null && Math.abs(a.to - this.x) < Math.abs(a.vx) * dt * 1.6) this.x = a.to;
    this.air = null;
    this.ran = a.thrown ? a.vx : 0;
    rig.airborne = false;
    rig.go("land", { quick: true });
    rig.s.press.v -= 1.6 * hard;
    if (!this.calmly) this.giveV = 2.3 * hard;
    rig.touchDown?.(hard, (Math.abs(a.vx) / this.scale) * (Math.sign(a.vx) === this.dir ? 1 : -1));
    this.say("landed", { hard });
  }
  /** What fingers do to it, between two frames: what it looks at, what lies on it, the hand that goes over it. */
  feels(dt) {
    const { rig, saw, pressed } = this;
    if (pressed && !this.held) {
      // The longer it lies there the more it gives, and looks who that is.
      const k = clamp((this.time - pressed - 0.08) / (HOLDS - 0.08), 0, 1);
      rig.s.press.to = this.stroking ? 1 : 1 - 0.075 * k;
    }
    if (saw && this.time < saw.until && !this.held && !this.air) {
      const { x, y } = this.near(saw.x, saw.y);
      rig.glance = { x, y };
      this.turnsTo(saw);
    } else if (saw) (this.saw = null), (rig.glance = null);
    else rig.glance = null;
    const f = this.finger;
    if (!f || !this.stroking || !rig.under) return;
    if (!f.down && this.time - f.at > 0.12) return f.on && ((f.on = false), rig.under(null));
    const at = this.near(f.x, f.y);
    const speed = f.on ? ((at.ahead - f.ahead) / Math.max(dt, 0.001)) : 0;
    f.v = (f.v ?? 0) + (speed - (f.v ?? 0)) * Math.min(1, dt * 14);
    (f.ahead = at.ahead), (f.on = true);
    rig.under(at.zone, at.along, f.v);
  }
  /** What it looks at goes on behind its back: then it turns round, if it covers nothing that way. */
  turnsTo(saw) {
    if (saw.on || saw.since == null || this.time - saw.since < 0.45 || this.job !== "idle" || this.goal || this.careful || this.rig.move || this.turnedAt > saw.since) return;
    if ((saw.x - this.x) * this.dir > -46 || !["sit", "stand"].includes(this.rig.end) || !this.fits("neat", this.x, -this.dir)) return;
    this.turnedAt = this.time;
    this.turn(-this.dir);
  }
  /** Nothing moves but its breath. */
  get calm() {
    return !this.held && !this.air && !this.goal && this.y === this.room.floor - this.lift && !this.v && !this.turned && !this.tip && this.grown === 1 && !this.give && !this.saw && !this.pressed && this.rig.calm && !play.moving(this);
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
  /** Two taps somewhere (callTap.js), as the room counts: the last one is the one it comes to. */
  call(px, py) {
    if (this.held) return;
    this.stays = false;
    this.called = { x: px, y: py };
    this.saw = null;
    this.run("called", called(this));
  }
  tapped() {
    this.run("tap", care.tapped(this));
  }
  stroke(px, py) {
    if (this.job !== "stroke") this.run("stroke", stroked(this)), (this.finger = null);
    this.strokes(px, py);
  }
  /** Where the hand is now. A stroke is one way over its fur: till it turns, or a good hand's width (stroke.js counts them). */
  strokes(px, py) {
    const f = (this.finger ??= { x: px, y: py, strokes: 0, way: 0, far: 0 });
    const by = (px - f.x) / this.scale, far = Math.hypot(by, (py - f.y) / this.scale);
    const way = Math.abs(by) > 0.6 ? Math.sign(by) : f.way;
    if ((f.way && way !== f.way && f.far > 9) || f.far > 46) f.strokes++, (f.far = 0);
    Object.assign(f, { x: px, y: py, way, far: f.far + far, at: this.time, down: Boolean(this.pressed) });
  }
  /** Nobody's finger (its card, VoiceOver): stroked all the same. */
  caress(seconds = 2.6) {
    this.run("stroke", stroked(this, seconds));
    this.finger = null;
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
    if (this.job !== "away" && this.job !== "over") this.run("away", care.away(this));
  }
  /** Down from a card, onto the ground below it. */
  hopDown() {
    this.run("falling", care.landed(this));
    // (In its bed it stays there, also where that is half outside.)
    this.jump(this.lift ? this.x : clamp(this.x, 30, this.room.width - 30), 16);
  }
  /** What it sits on has moved: one hop, and it's on it again. (Not well, it's only carried along, its bed too.) */
  hopAlong() {
    if (this.low) return;
    const { job } = this;
    if (job === "idle" || job === "falling") this.run("falling", care.landed(this));
    this.jump(this.lift ? this.x : this.inside(this.x), 18);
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
  /**
   * Its card has gone from the screen: it comes in from the side, and straight to where it wants to be now. `way`: the card has gone
   * with its page, to the left (1) or to the right (-1): from there it comes after it, along the ground.
   */
  comeIn(way = 0) {
    this.y = this.room.floor;
    const { width } = this.room;
    const was = way ? width * (0.5 - way * 0.2) : clamp(this.x, 60, width - 60);
    if (!way) this.leafed(true);
    this.x = was;
    const card = way ? "c" : this.draw();
    const to = card === "f" ? this.somewhere(true) : this.find(this.wants, { near: was, jump: !way && !this.low });
    const left = way ? way > 0 : (to?.x ?? was) < width / 2;
    this.x = left ? -60 : width + 60;
    this.rig.go("stand", { quick: true });
    this.rig.rest();
    this.dir = left ? 1 : -1;
    this.rig.turnTo(this.dir, { now: true });
    this.run("idle", after(this, card, to));
  }
  /** Something good has happened to the two (cheer.js). `x`: where, on the screen. In the middle of a bowl, or in a hand, it goes on with that. */
  cheer(x) {
    if (this.elsewhere || this.held || this.stroking || !["idle", "called", "come", "sit", "cheer"].includes(this.job)) return false;
    if (this.job === "cheer") return true;
    this.run("cheer", cheers(this, x));
    return true;
  }

  // ---------- with the other one (visit.js) ----------
  /** Somebody over there calls it. `at`: the bubble with its name. */
  hearsFrom(at, { goes, dear }) {
    if (this.held || this.calmly || this.elsewhere) return;
    this.run("listens", listens(this, { at, goes, dear }));
  }
  /** It goes over to them, out at the side `way`. */
  goesOver(way, hurries) {
    if (this.elsewhere || this.job === "over") return;
    for (const key of Object.keys(this.toys)) if (key !== "cushion" && key !== "basket") delete this.toys[key];
    this.holds = null;
    if (this.calmly) return void (this.run("over", stays()), this.say("crossed", { way }));
    this.run("over", crosses(this, way || (this.x > this.room.width / 2 ? 1 : -1), hurries));
  }
  /** It's with them: nothing of it is on this screen. */
  isElsewhere() {
    if (this.room.ledge) this.unmount();
    if (this.air) (this.air = null), (this.rig.airborne = false);
    this.elsewhere = true;
    this.goal = this.target = null;
    this.v = this.a = this.lift = 0;
    this.toys = {};
    this.run("over", stays());
  }
  /** And back in from there. `at`: where somebody has called it to, on the screen; `to`: where it is on the other phone (x). */
  comesBack(way, at = null, to = null) {
    const on = way || (at ? (at.x > this.room.width / 2 ? 1 : -1) : this.x > this.room.width / 2 ? 1 : -1);
    if (!this.elsewhere) {
      // (Still on its way out: it turns round.)
      return void (at ? this.call(at.x, at.y) : this.run("come", comesOver(this, on, to)));
    }
    this.elsewhere = false;
    this.y = this.room.floor;
    if (this.calmly) return void (at ? this.call(at.x, at.y) : this.settle());
    this.x = on > 0 ? this.room.width + 62 * this.scale : -62 * this.scale;
    this.rig.go("stand", { quick: true });
    this.rig.rest();
    this.dir = -on;
    this.rig.turnTo(this.dir, { now: true });
    if (at && !this.low) return void this.call(at.x, at.y);
    // (Nobody has called: it says goodbye over there first.)
    this.run("come", at ? dragsOver(this, at.x) : comesOver(this, on, to, 700));
  }
  /** Both look at the same page, and this phone leads: where it sets off for now. */
  tells(x, act) {
    if (!this.two || this.led) return;
    this.told = { x, done: true };
    this.say("goes", { x, act });
  }
  /** Both look at the same page, and it's somewhere else than it last said (called, stroked, played with): then it says where. */
  keepsStep() {
    if (this.led || this.held || this.air || Math.abs(this.x - (this.told?.x ?? -999)) < 40) return;
    this.told = { x: this.x, done: true };
    this.say("goes", { x: this.x, act: "sit" });
  }
  /** Both look at the same page from now on: on the ground, that's the same place on both. */
  meets() {
    this.down = false;
    if (!this.room.ledge || this.low || this.calmly) return;
    // (In somebody's hand, or in the middle of something: right after that.)
    if (this.job !== "idle" || this.held || this.air) this.down = true;
    else this.run("idle", goesAlong(this, this.x, "sit"));
  }
  /** What it does on the other phone. */
  follows(x, act) {
    if (this.elsewhere || this.held || this.calmly) return;
    if (this.job === "come") {
      // (Just on its way in: then right to where it is over there. That needn't be said back.)
      if (!this.led) this.told = { x, done: true };
      if (Math.abs(x - this.x) > 40) this.run("come", comesOver(this, this.dir < 0 ? 1 : -1, x));
      return;
    }
    if (["stroke", "eat", "drink"].includes(act)) {
      if (act === "stroke" && this.job === "stroke" && this.same) return void (this.strokedFor = this.time + 2.6);
      if (this.pressed || this.air || !["idle", "sit", "rest"].includes(this.job)) return;
      if (act === "stroke") this.caress(2.6);
      else this.run("eat", care.eat(this, act === "eat" ? "food" : "water", false));
      this.same = true;
      return;
    }
    if (!this.led) return;
    this.told = { x, act, done: false };
    if (this.job === "idle") this.goesAlong(x, act);
  }
  /** It walks somewhere on the other phone, and here too. True: it does. */
  goesAlong(x, act) {
    if (this.held || this.air || this.calmly || this.low || this.elsewhere || Math.abs(x - this.x) < 30) return false;
    this.run("idle", goesAlong(this, x, act));
    return true;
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
