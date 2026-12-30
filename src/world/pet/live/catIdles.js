// What only a cat does when nothing happens (idle.js says what an entry is). The helpers come from there.
import { clamp } from "../body/bones.js";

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
      const [far, high, n] = [rnd(0.6, 0.95), rnd(0.35, 0.6), Math.round(rnd(38, 62))];
      rig.hunt = true;
      for (let i = 0; i <= n; i++) {
        const p = i / n;
        rig.lookAt({ x: 0.35 + far * Math.sin(p * 5.2) * (1 - p * 0.35), y: high + 0.34 * Math.sin(p * 13) - p * 0.3 });
        yield 70;
      }
      rig.hunt = false;
      if (Math.random() < 0.5) yield* l.move("bat");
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
      yield 420;
      yield* l.pose("crouch");
      yield* l.move("wiggle", 2);
      l.jump(l.inside(l.x + l.dir * 40 * u), 20);
      yield () => !l.air;
      rig.go("pin", { quick: true });
      yield 380;
      yield* l.move("peekPaw");
      rig.hunt = false;
      rig.lookAt(null);
      yield* l.pose("sit");
      yield* l.move("look");
      yield* l.move("bib");
    },
  },
  tail: {
    cat: true,
    w: (l) => (l.stays || l.low || !l.fits("big", l.x, -l.dir) ? 0 : 1.6),
    needs: () => ["sit", "big"],
    *run(l) {
      // It sees its own tail. Twice round, and then nothing has happened.
      const { rig } = l;
      yield* l.pose("stand");
      rig.lookAt({ x: -1, y: -0.2 });
      rig.s.t4.v += 300;
      yield 650;
      rig.hunt = true;
      rig.go("crouch");
      yield 260;
      rig.go("stand");
      for (let i = 0; i < 4; i++) {
        l.turn(-l.dir);
        rig.lookAt({ x: -1, y: -0.4 });
        rig.s.t3.v += 160;
        yield () => rig.turning < 0.3;
      }
      rig.hunt = false;
      rig.lookAt(null);
      yield* l.pose("sit");
      yield* l.move("look");
      yield* l.move("wash");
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
        l.rig.doMove("bat");
        yield 330;
        const room = Math.max(0, l.dir > 0 ? hi - l.toys.yarn.x : l.toys.yarn.x - lo);
        l.toys.yarn.v = l.dir * Math.min(150 + 60 * i, room * 2);
        l.say("tick");
        yield () => l.rig.move?.name !== "bat";
        yield () => Math.abs(l.toys.yarn.v) < 8;
        yield 320;
      }
      l.rig.hunt = false;
      yield* l.move("tilt");
      // It rolls itself up again.
      l.toys.yarn.home = true;
      yield () => !l.toys.yarn || Math.abs(l.toys.yarn.long) < 3;
      if (l.toys.yarn) l.toys.yarn.want = 0;
      yield 500;
      yield* l.move("atYou");
    },
  },
});
