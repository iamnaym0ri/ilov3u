// What only a cat does when nothing happens (idle.js says what an entry is). The helpers come from there.
import { clamp } from "../body/bones.js";

const rnd = (a, b) => a + Math.random() * (b - a);
/** So often it likes to be tapped in a row; one that isn't so soft has soon had enough (breeds.js, and feel.js: what its body says at once). */
const enoughOf = (l) => 3 + Math.round((l.breed.soft ?? 0.6) * 4);

/** Tapped for the `n`th time in a row (the first one has only made it glad). */
export function* catTaps(l, n) {
  const { rig, breed } = l;
  const enough = enoughOf(l), sits = rig.end === "sit";
  if (n === 1) return void (yield 480);
  if (n < enough) {
    // It likes that: its head against you, a paw, and one that can't get enough of it lies down for it.
    if (n === 2) return yield* l.move("slowBlink");
    if (n === 3 && !l.stays && (breed.soft ?? 0.6) > 0.55) return yield* l.move("nuzzle");
    if (n === 4 && sits) return yield* l.move("beg");
    if (n >= 5 && !l.stays && l.fits(["lie", "big"]) && rig.end !== "back") {
      yield* l.pose("lie");
      yield* l.pose("back");
      return yield* l.move("air");
    }
    return yield* l.move(n % 2 ? "tilt" : "slowBlink");
  }
  rig.happy = false;
  if (rig.end === "back") yield* l.pose("lie");
  if (n === enough) {
    // Do you want to play, or what?
    if (sits) (rig.hunt = true), yield* l.move(Math.random() < 0.5 ? "swat" : "bat"), (rig.hunt = false);
    else yield* l.move("doubt");
    return;
  }
  if (n === enough + 1 || l.stays || l.low) return yield* l.move("noMore");
  // It goes. A few steps away it sits down, and has to wash.
  l.taps = 0;
  const dir = l.x > l.room.width / 2 ? -1 : 1;
  const to = l.spot(l.x + dir * rnd(70, 120));
  if (!to || Math.abs(to.x - l.x) < 24) return yield* l.move("noMore");
  l.wag(0.8);
  yield* l.goTo(to, { how: "walk" });
  l.wag(0);
  yield* l.pose("sit");
  yield* l.move("bib");
  l.watchYou();
  yield 700;
}

/** Somebody's finger comes down beside it, low on the ground, again and again: that's no finger, that's a mouse. */
export function catSees(l, px, py) {
  const u = l.scale, far = Math.abs(px - l.x), high = l.room.floor - py;
  const was = l.beside ?? { n: 0, at: -9 };
  const here = far > 26 * u && far < 170 * u && high < 60 * u && high > -20;
  l.beside = { n: here ? (l.time - was.at < 2.4 ? was.n + 1 : 1) : 0, at: l.time };
  if (l.beside.n < 2 || !["idle", "rest"].includes(l.job) || l.rig.hunt || l.careful || l.night) return;
  l.beside.n = 0;
  l.run("rest", l.room.ledge || !l.fits("big") ? swats(l, px) : mouse(l, px));
}
/** No room to creep up on it (a ledge, a shelf full of things): from where it is, it goes for the finger with a paw. */
function* swats(l, px) {
  const { rig, scale: u } = l;
  rig.sleeps = false;
  l.watch(px, l.y - 6 * u);
  const dir = px < l.x ? -1 : 1;
  if (dir !== l.dir && l.fits("neat", l.x, dir)) l.turn(dir), (yield 260);
  if (l.fits("sit")) yield* l.pose("sit");
  yield 140;
  rig.hunt = true;
  yield* l.move("swat");
  yield 180;
  yield* l.move(Math.random() < 0.5 ? "bat" : "swat");
  rig.hunt = false;
  l.watchYou();
  yield 700;
}
function* mouse(l, px) {
  const { rig, scale: u } = l;
  const at = () => l.saw?.x ?? px;
  rig.sleeps = false;
  rig.hunt = true;
  l.watch(px, l.y - 4);
  if (Math.abs(px - l.x) > 12 * u) l.turn(px < l.x ? -1 : 1);
  yield* l.pose("crouch");
  if (Math.abs(at() - l.x) > 88 * u) yield* l.walk(at() - Math.sign(at() - l.x) * 64 * u, { how: "walk", stop: "stalk" });
  yield* l.pose("crouch");
  yield* l.move("wiggle", Math.random() < 0.4 ? 2 : 1);
  const x = at(), dir = x < l.x ? -1 : 1, to = l.inside(x - dir * 25 * u);
  // (Not onto anything somebody may want.)
  if (!l.fits("big", to, dir)) (rig.hunt = false), yield* l.move("doubt");
  else {
    l.turn(dir);
    l.jump(to, 15 + Math.abs(to - l.x) * 0.1);
    yield () => !l.air;
    rig.go("pin", { quick: true });
    yield 360;
    yield* l.move("peekPaw");
    rig.hunt = false;
    l.watchYou();
    yield 500;
  }
  rig.lookAt(null);
  yield* l.pose("sit");
}

/** And then nothing has happened. Each time in another way, never the same twice running. */
const NOTHING = [
  function* (l) { yield* l.move("bib"); },
  function* (l) { yield* l.move("look"); yield 300; },
  function* (l) { yield* l.move("lickNose"); yield 500; l.rig.lookAt(null); },
  function* (l) { yield 260; yield* l.move("wash"); },
  function* (l) { l.watchYou(); yield 620; yield* l.move("slowBlink"); l.rig.lookAt(null); },
  function* (l) { yield* l.move("flank"); },
];
function* nothing(l) {
  let i = Math.floor(Math.random() * NOTHING.length);
  if (i === l.nothing) i = (i + 1) % NOTHING.length;
  l.nothing = i;
  yield* l.pose("sit");
  yield* NOTHING[i](l);
}

export const catIdles = ({ rnd, down, here, clearing }) => ({
  // ---------- washing ----------
  wash: { cat: true, w: () => 5, needs: () => "sit", *run(l) { yield* l.pose("sit"); yield* l.move("wash", Math.random() < 0.5 ? 2 : 1); yield 400; if (Math.random() < 0.35) yield* l.move("bib"); yield* l.move("slowBlink"); } },
  bib: { cat: true, w: () => 3, needs: () => "sit", *run(l) { yield* l.pose("sit"); yield* l.move("bib"); yield 300; if (Math.random() < 0.4) yield* l.move("lickMouth"); } },
  flank: { cat: true, w: () => 3, needs: () => "sit", *run(l) { yield* l.pose("sit"); yield* l.move("flank"); yield 300; } },
  // ---------- resting ----------
  knead: { cat: true, w: (l) => (l.how?.mood === "fine" ? 3 : 0), needs: () => "lie", *run(l) { yield* l.pose("lie"); yield* l.move("knead", 2); yield* l.pose("loaf"); yield 3000; } },
  loaf: { cat: true, w: (l) => (l.rig.end === "loaf" ? 0 : 4), needs: () => "small", *run(l) { yield* l.pose("loaf"); yield rnd(5000, 12000); yield* l.move("slowBlink"); } },
  belly: {
    cat: true,
    w: (l) => (l.low || l.night ? 0 : down(l) ? 3 : 1.2),
    needs: () => ["lie", "big"],
    *run(l) {
      // Over onto its back, all four in the air. Nobody is to touch its belly now. Or are they?
      yield* l.pose("lie");
      yield* l.pose("back");
      if (Math.random() < 0.5) yield* l.move("wriggle");
      yield* l.move("air", 2);
      yield rnd(1200, 3600);
      yield* l.pose("lie");
    },
  },
  hump: {
    cat: true,
    w: (l) => (down(l) ? 4 : 1.6),
    needs: () => "big",
    *run(l) {
      // First the hump, then long in front, then one back leg and the other.
      yield* l.pose("stand");
      yield 120;
      yield* l.pose("hump");
      yield 760;
      yield* l.pose("stretch");
      yield* l.move("yawn");
      yield* l.pose("stretch2");
      yield 640;
      yield* l.pose("stand");
      yield 260;
      yield* l.pose("sit");
    },
  },
  // ---------- looking ----------
  stare: { cat: true, w: () => 3, needs: (l) => here(l), *run(l) { yield* l.move("stare"); if (Math.random() < 0.4) yield* l.move("stare"); } },
  slowBlink: { cat: true, w: () => 5, needs: (l) => here(l, "neat"), *run(l) { l.watchYou(); yield 500; yield* l.move("slowBlink"); yield 600; l.rig.lookAt(null); } },
  passing: {
    cat: true,
    w: (l) => (l.low ? 0 : 3),
    needs: () => "sit",
    *run(l) {
      // Something very small flies by: its eyes go with it, up, down and round, and then it was nothing.
      yield* l.pose("sit");
      const { rig } = l;
      const [far, high, long, from] = [rnd(0.6, 0.95), rnd(0.35, 0.6), rnd(2.6, 4.4), l.time];
      rig.hunt = true;
      for (let p = 0; p < 1; p = (l.time - from) / long) {
        rig.lookAt({ x: 0.35 + far * Math.sin(p * 5.2) * (1 - p * 0.35), y: high + 0.34 * Math.sin(p * 13) - p * 0.3 });
        yield 15;
      }
      rig.hunt = false;
      if (Math.random() < 0.6) yield* l.move(Math.random() < 0.5 ? "bat" : "swat");
      yield* l.move("doubt");
      rig.lookAt(null);
      yield* l.pose("sit");
    },
  },
  // ---------- what only this one does (breeds.js: `habit`) ----------
  habit: {
    cat: true,
    w: (l) => (l.low ? 0 : l.breed.habit === "moon" && l.night ? 9 : 6),
    needs: () => "sit",
    *run(l) {
      const { habit } = l.breed;
      yield* l.pose("sit");
      if (habit === "nod") yield* l.move("bib"); // (first the shirt, then the bow)
      yield* l.move(habit);
      if (habit === "blep" && !l.stays && l.fits("beg") && Math.random() < 0.5) {
        // Is there anything to eat? Up like a meerkat, one lick, and down again.
        yield* l.pose("beg");
        l.watchYou();
        yield* l.move("lickMouth", 2);
        yield 500;
        yield* l.pose("sit");
        l.rig.lookAt(null);
      }
      if (habit === "nodOff" && l.fits("small")) (yield* l.pose("loaf"), yield rnd(4000, 9000));
      if (habit === "sulk") (l.watchYou(), yield 900, l.rig.lookAt(null));
      yield 400;
    },
  },
  // ---------- for no reason at all ----------
  pounce: {
    cat: true,
    w: (l) => (l.stays || l.low || l.night || !l.fits("big") || !l.fits("big", l.inside(l.x + l.dir * 40 * l.scale)) ? 0 : 2.2),
    needs: () => "big",
    *run(l) {
      const { rig, scale: u } = l;
      const x = l.x + l.dir * 66 * u;
      yield* l.pose("stand");
      rig.hunt = true;
      l.watch(x, l.y - 3);
      yield* l.pose("stalk");
      yield rnd(260, 700);
      yield* l.pose("crouch");
      yield* l.move("wiggle", Math.random() < 0.5 ? 2 : 1);
      yield* l.loads(20);
      l.jump(l.inside(l.x + l.dir * 40 * u), rnd(16, 30));
      yield () => !l.air;
      rig.go("pin", { quick: true });
      yield rnd(260, 520);
      yield* l.move("peekPaw");
      rig.hunt = false;
      rig.lookAt(null);
      yield* nothing(l);
    },
  },
  // (Not `tail`: that's what the dogs' is called, and idle.js knows each name once.)
  ownTail: {
    cat: true,
    w: (l) => (l.stays || l.low || !l.fits("big", l.x, -l.dir) ? 0 : 1.6),
    needs: () => ["sit", "big"],
    *run(l) {
      // There's something behind it, and it moves. After it, quicker and quicker, until it doesn't know any more where it is.
      const { rig } = l;
      yield* l.pose("stand");
      rig.lookAt({ x: -1, y: -0.2 });
      rig.s.t4.v += 300;
      yield rnd(480, 800);
      rig.hunt = true;
      rig.s.t5.v -= 360;
      rig.go("crouch");
      yield rnd(220, 420);
      rig.go("stand", { quick: true });
      const rounds = 2 + 2 * Math.floor(Math.random() * 2) + (Math.random() < 0.3 ? 1 : 0);
      for (let i = 0; i < rounds; i++) {
        l.turn(-l.dir);
        rig.lookAt({ x: -1, y: -0.4 });
        rig.s.t3.v += 160;
        const round = Math.max(0.12, 0.62 - i * 0.16);
        yield () => rig.turning < round;
      }
      yield () => rig.turning < 0.2;
      rig.hunt = false;
      rig.lookAt(null);
      yield 160;
      if (rounds > 3) yield* l.move("shake"); // (everything still goes round)
      else if (Math.random() < 0.5) yield* l.move("doubt");
      yield* nothing(l);
    },
  },
  yarn: {
    cat: true,
    w: (l) => (l.stays || l.low || !clearing(l) ? 0 : 3.4),
    *run(l) {
      const [lo, hi] = clearing(l);
      const side = (l.dir > 0 ? hi - l.x : l.x - lo) > 70 ? l.dir : -l.dir;
      const from = clamp(l.x + side * 44 * l.scale * 1.2, lo, hi);
      l.toys.yarn = { x: from, from, v: 0, spin: 0, size: 0, want: 1, long: 0 };
      yield 260;
      yield* l.face(from);
      l.watch(from, l.y - 8);
      l.rig.hunt = true;
      yield* l.pose("crouch");
      yield 500;
      for (let i = 0; i < 3; i++) {
        l.watch(l.toys.yarn.x, l.y - 8);
        if (Math.abs(l.toys.yarn.x - l.x) > 46 * l.scale) yield* l.walk(l.toys.yarn.x - l.dir * 36 * l.scale, { how: "walk" });
        yield* l.pose("sit");
        const how = i % 2 ? "swat" : "bat";
        l.rig.doMove(how);
        yield how === "bat" ? 330 : 180;
        const room = Math.max(0, l.dir > 0 ? hi - l.toys.yarn.x : l.toys.yarn.x - lo);
        l.toys.yarn.v = l.dir * Math.min(150 + 60 * i, room * 2);
        l.say("tick");
        yield () => l.rig.move?.name !== how;
        yield () => Math.abs(l.toys.yarn.v) < 8;
        yield 320;
      }
      l.rig.hunt = false;
      yield* l.move(Math.random() < 0.5 ? "tilt" : "slowBlink");
      // It rolls itself up again.
      l.toys.yarn.home = true;
      yield () => !l.toys.yarn || Math.abs(l.toys.yarn.long) < 3;
      if (l.toys.yarn) l.toys.yarn.want = 0;
      yield 500;
      yield* l.move("atYou");
    },
  },
});
