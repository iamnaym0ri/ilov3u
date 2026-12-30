// What only a dog does when nothing happens (idle.js says what an entry is). The helpers come from there. Some of it every dog does,
// and each breed has something of its own: `loves` in dog/breeds.js says how much more likely that is.
import { clamp } from "../body/bones.js";

const loves = (l, key, rest = 0) => l.breed.loves?.[key] ?? rest;
const free = (l) => !l.stays && !l.low;
/** There's room for it to turn round where it is. */
const roundabout = (l) => l.fits("big", l.x, 1) && l.fits("big", l.x, -1);

/** Once round itself, its nose on the ground, before it lies down. Nobody knows why. */
export function* circle(l) {
  if (l.rig.end !== "stand") yield* l.pose("stand");
  l.rig.lookAt({ x: 0.2, y: -1 });
  yield 260;
  for (let i = 0; i < 2; i++) {
    l.turn(-l.dir);
    yield () => l.rig.turning < 0.25;
    yield 200;
  }
  l.rig.lookAt(null);
}
/** What it does in its sleep: it runs after something, it snores. */
export const asleep = (l) => {
  const side = l.rig.end === "side";
  return Math.random() < loves(l, "snore", 0.18) ? "snore" : side ? "dream" : "twitch";
};

/** Tapped for the `n`th time in a row (the first one has only made it glad): it wants to play, it gives its paw, it hops on the spot. */
export function* dogTaps(l, n) {
  const { rig } = l;
  if (n === 1) return void (l.calmly || ["lie", "side", "curl"].includes(rig.end) ? yield 480 : yield* l.move("glad"));
  const here = rig.end;
  const can = [here === "sit" && l.fits("beg") && "beg", l.fits("sit") && "tilt", l.fits("big") && free(l) && "bow", "lickNose", l.fits("big") && free(l) && "bounce"].filter(Boolean);
  const what = can[(n - 2) % can.length];
  if (what === "bow") {
    yield* l.pose("bow");
    yield 520;
    if (Math.random() < 0.5) yield* l.move("bark");
    yield* l.pose(here === "bow" ? "sit" : here);
  } else yield* l.move(what);
}

/** Somebody taps the ground somewhere near, twice: that's for it. It comes, has a sniff at the finger, and looks up. */
export function dogSees(l, px, py) {
  const u = l.scale, high = l.room.floor - py;
  const was = l.beside ?? { n: 0, at: -9 };
  const here = Math.abs(px - l.x) > 30 * u && high < 60 * u && high > -20;
  l.beside = { n: here ? (l.time - was.at < 1.6 ? was.n + 1 : 1) : 0, at: l.time };
  if (l.beside.n < 2 || !["idle", "rest"].includes(l.job) || l.careful || l.stays || l.low || l.calmly || l.weak) return;
  l.beside.n = 0;
  l.run("rest", comesOver(l, px));
}
function* comesOver(l, px) {
  const { rig, scale: u } = l;
  rig.sleeps = false;
  rig.notice?.("call");
  l.wag(1);
  const to = l.spot(px - Math.sign(px - l.x) * 34 * u);
  if (to) yield* l.goTo(to, { how: Math.abs(to.x - l.x) > 150 * u ? "run" : "trot" });
  yield* l.face(px);
  if (l.fits("neat")) yield* l.move("sniff");
  if (l.fits("sit")) yield* l.pose("sit");
  l.watchYou();
  yield 200;
  yield* l.move("tilt");
  yield 900;
  l.wag(0);
}

const bone = (l, more) => (l.toys.ball = { vx: 0, vy: 0, spin: 0, size: 0, want: 1, kind: "bone", ...more });
function* chews(l, toy, pick) {
  yield* l.pose("lie");
  l.rig.lookAt({ x: 0.8, y: -0.9 });
  l.wag(0.6);
  yield 460;
  l.rig.lookAt(null);
  for (let i = 0, n = pick([[2, 2], [3, 2], [4, 1]]); i < n; i++) {
    yield* l.move("gnaw");
    if (i === 0) l.wag(0);
    // (Is anybody coming for it?)
    if (Math.random() < 0.4) (l.watchYou(), yield 900, l.rig.lookAt(null));
  }
  yield* l.pose("lie");
  toy.want = 0;
  yield* l.move("lickMouth");
  yield 600;
}

export const dogIdles = ({ rnd, pick, down, here, clearing, bringToy }) => ({
  nose: { dog: true, w: () => 4, needs: (l) => here(l, "neat"), *run(l) { yield* l.move("lickNose"); if (Math.random() < 0.4) yield* l.move("lickNose"); } },
  tilt: { dog: true, w: () => 5, needs: (l) => here(l), *run(l) { l.watchYou(); yield 420; yield* l.move(Math.random() < 0.3 ? "doubt" : "tilt"); l.rig.lookAt(null); } },
  air: { dog: true, w: () => 2.4, needs: (l) => here(l), *run(l) { yield* l.move("air"); if (Math.random() < 0.3) yield* l.move("snort"); } },
  wagDown: { dog: true, w: (l) => (l.how?.mood === "fine" ? 3 : 1), needs: () => "lie", *run(l) { yield* l.pose("lie"); l.watchYou(); l.wag(0.9); yield* l.move("wagLying"); yield 700; l.wag(0); yield 500; } },
  paw: {
    dog: true,
    w: (l) => (l.low ? 0 : loves(l, "paw", 1.2)),
    needs: () => ["sit", "beg"],
    *run(l) {
      yield* l.pose("sit");
      l.watchYou();
      l.wag(0.6);
      yield 380;
      yield* l.move("beg");
      yield 900;
      l.wag(0);
    },
  },
  roll: {
    dog: true,
    w: (l) => (free(l) ? 1.6 : 0),
    needs: () => ["lie", "big"],
    *run(l) {
      yield* l.pose("lie");
      yield* l.pose("side");
      yield 320;
      yield* l.move("wriggle", 2);
      yield* l.pose("lie");
      yield 500;
      yield* l.pose("stand");
      yield* l.move("shake");
    },
  },
  sploot: {
    dog: true,
    w: (l) => (l.low ? 0 : loves(l, "sploot", 0.5)),
    needs: () => "lie",
    *run(l) {
      yield* l.pose("lie");
      yield 260;
      yield* l.pose("sploot");
      yield rnd(1800, 4200);
      l.watchYou();
      l.wag(0.8);
      yield 1300;
      l.wag(0);
      yield rnd(1600, 5000);
      yield* l.move("sigh");
      yield* l.pose("lie");
    },
  },
  dig: {
    dog: true,
    w: (l) => (free(l) ? loves(l, "dig", 1.2) : 0),
    needs: () => ["sit", "big"],
    *run(l) {
      yield* l.pose("stand");
      yield* l.move("sniff");
      yield* l.move("dig", 2);
      yield* l.pose("stand");
      if (Math.random() < 0.5 && l.fits(["lie", "toy"])) {
        // There! It has known it all the time.
        const toy = bone(l, { x: l.x + l.dir * 24 * l.scale, y: l.y - 4, vx: l.dir * 26, vy: -250, size: 0.7 });
        l.rig.notice?.("call");
        l.watch(toy.x, toy.y - 20);
        l.wag(1);
        yield () => !toy.vx && !toy.vy;
        yield* l.move("glad");
        yield* l.walk(toy.x - l.dir * 35 * l.scale, { how: "walk" });
        yield* chews(l, toy, pick);
        return;
      }
      // Nothing there. (It looks into the hole all the same.)
      l.rig.lookAt({ x: 0.7, y: -0.9 });
      yield 700;
      yield* l.move("tilt");
      if (Math.random() < 0.5) yield* l.move("snort");
      yield* l.pose("sit");
    },
  },
  bone: {
    dog: true,
    w: (l) => (free(l) ? loves(l, "bone", 1.8) : 0),
    needs: () => ["lie", "toy"],
    *run(l) {
      yield* l.pose("lie");
      yield* chews(l, bone(l, { x: l.x + l.dir * 35 * l.scale, y: l.y - 8 }), pick);
    },
  },
  fly: {
    dog: true,
    w: (l) => (l.low ? 0 : loves(l, "fly", 0.9)),
    needs: () => "sit",
    *run(l) {
      // Something small flies past its nose. Round, and round, and …
      yield* l.pose("sit");
      const turn = Math.random() * 6;
      for (let i = 0; i < 26; i++) {
        const a = turn + i * 0.42;
        l.rig.lookAt({ x: 0.55 + Math.cos(a) * 0.5, y: 0.35 + Math.sin(a * 1.3) * 0.6 });
        yield 75;
      }
      l.rig.lookAt({ x: 0.9, y: 0.5 });
      yield 240;
      yield* l.move("snap");
      l.rig.lookAt(null);
      yield* l.move(Math.random() < 0.5 ? "doubt" : "lickMouth");
    },
  },
  tail: {
    dog: true,
    w: (l) => (free(l) && roundabout(l) ? loves(l, "tail", 0.6) : 0),
    needs: () => ["sit", "big"],
    *run(l) {
      // Who's that behind it?
      yield* l.pose("stand");
      l.wag(0.8);
      yield* l.move("lookBack");
      for (let i = 0; i < 6; i++) {
        l.turn(-l.dir);
        l.rig.lookAt({ x: -1, y: -0.3 });
        yield () => l.rig.turning < 0.3;
      }
      l.rig.lookAt(null);
      l.wag(0);
      yield 160;
      yield* l.move("doubt");
      yield* l.pose("sit");
      yield 500;
    },
  },
  zoom: {
    dog: true,
    w: (l) => (free(l) && !l.night && clearing(l) ? loves(l, "zoom", 0.7) : 0),
    needs: () => "big",
    *run(l) {
      // It comes over it all at once: there, back, there again.
      const [lo, hi] = clearing(l);
      const by = 44 * l.scale;
      yield* l.pose("bow");
      l.wag(1);
      yield 420;
      for (let i = 0; i < 3; i++) yield* l.walk(l.x - lo > hi - l.x ? lo + by : hi - by, { how: "run", pace: 0.86 });
      yield* l.pose("bow");
      l.rig.pant = true;
      yield 1100;
      yield* l.pose("lie");
      yield 3200;
      l.rig.pant = false;
      l.wag(0);
      yield 500;
    },
  },
  ball: {
    dog: true,
    w: (l) => (l.stays || l.low || !clearing(l) ? 0 : 3),
    *run(l) {
      const [lo, hi] = clearing(l);
      const by = 44 * l.scale; // (so far the ball may roll out of the clearing, not the dog)
      const side = l.x - lo < hi - l.x ? 1 : -1;
      const at = clamp(l.x + side * 74, lo, hi);
      l.toys.ball = { x: at, y: l.y - 60, vx: side * -14, vy: 0, spin: 0, size: 0, want: 1 };
      yield* l.pose("stand");
      yield* l.face(at);
      l.rig.lookAt({ x: 1, y: 0 });
      l.wag(0.7);
      yield 420;
      yield* l.pose("bow");
      yield 700;
      for (let i = 0; i < 2 && l.toys.ball; i++) {
        yield* l.walk(clamp(l.toys.ball.x - l.dir * 40 * l.scale, lo + by, hi - by), { how: "trot" });
        yield* l.face(l.toys.ball.x);
        l.rig.go("bow");
        yield 240;
        l.toys.ball.vx = (l.dir > 0 ? Math.min(150, Math.max(0, hi - l.toys.ball.x) * 1.4) : -Math.min(150, Math.max(0, l.toys.ball.x - lo) * 1.4)) * (i ? -0.5 : 1);
        l.toys.ball.vy = -170;
        l.say("tick");
        yield () => Math.abs(l.toys.ball.vx) < 6 && Math.abs(l.toys.ball.vy) < 6;
        yield 240;
      }
      yield* l.walk(clamp(l.toys.ball.x - l.dir * 34 * l.scale, lo + by, hi - by), { how: "walk" });
      l.wag(0);
      yield* l.pose("lie");
      yield* l.move("gnaw");
      yield* l.pose("lie");
      l.toys.ball.want = 0;
      yield 500;
    },
  },
  hello: {
    dog: true,
    w: (l) => (free(l) && !l.night && (l.how?.mood ?? "fine") === "fine" ? 2 : 0),
    needs: () => ["sit", "big"],
    *run(l) {
      // Oh, it's you! (You've been there all the time.)
      yield* l.pose("stand");
      l.watchYou();
      l.wag(1);
      yield 700;
      yield* l.move("glad");
      yield 1500;
      if (Math.random() < 0.4) (yield* l.pose("bow"), yield 620, yield* l.pose("stand"), yield 500);
      yield* l.pose("sit");
      l.wag(0.5);
      yield* l.move("atYou");
      l.wag(0);
    },
  },
  bring: {
    dog: true,
    w: (l) => (l.stays || l.low ? 0 : loves(l, "bring", 1.2)),
    *run(l) {
      // Off to fetch something, and there you are.
      const to = l.spot(l.touchedX ?? l.room.width / 2, [["toy"]]);
      if (to) yield* bringToy(l, to);
    },
  },

  /** Somebody's there! (Nobody is.) */
  bark: { dog: true, w: (l) => (l.low || l.night ? 0 : loves(l, "bark", 0.5)), needs: () => "sit", *run(l) { yield* l.pose("sit"); l.rig.lookAt({ x: 1, y: 0.1 }); l.rig.s.ear.v -= 160; yield 620; yield* l.move("bark", Math.random() < 0.5 ? 2 : 1); yield 700; l.rig.lookAt(null); yield* l.move("doubt"); } },

  // ---------- of its own ----------
  /** The corgi's: its bottom has a life of its own. */
  bum: { dog: true, w: (l) => (free(l) ? loves(l, "bum") : 0), needs: () => ["sit", "big"], *run(l) { yield* l.pose("stand"); l.watchYou(); yield 260; yield* l.move("bum"); yield 260; yield* l.pose("sit"); } },
  /** The shiba's: its nose in the air. It hasn't seen you at all. */
  proud: { dog: true, w: (l) => (l.low ? 0 : loves(l, "proud")), needs: () => "sit", *run(l) { yield* l.pose("sit"); yield* l.move("proud"); yield 500; } },
  /** The dachshund's: somebody has to look out for everybody. */
  guard: { dog: true, w: (l) => (l.low ? 0 : loves(l, "guard")), needs: () => ["sit", "beg"], *run(l) { yield* l.pose("sit"); yield* l.move("guard"); yield 400; yield* l.move("look"); } },
  /** The poodle's: it knows it's pretty. */
  primp: { dog: true, w: (l) => (free(l) ? loves(l, "primp") : 0), needs: () => ["sit", "big"], *run(l) { yield* l.pose("stand"); yield* l.move("primp"); l.watchYou(); yield 700; yield* l.pose("sit"); } },
  /** The husky's: it has something to say, and then something more. */
  talk: { dog: true, w: (l) => (l.low || l.night ? 0 : loves(l, "talk")), needs: () => ["sit", "beg"], *run(l) { yield* l.pose("sit"); l.watchYou(); yield 420; yield* l.move("talk"); if (Math.random() < 0.45) (yield* l.move("tilt"), yield* l.move("talk")); yield 400; } },
  /** The frenchie's: a snort, and it wonders who that was. */
  snort: { dog: true, w: (l) => loves(l, "snort"), needs: (l) => here(l), *run(l) { yield* l.move("snort"); yield 260; yield* l.move(Math.random() < 0.5 ? "doubt" : "lickNose"); } },
  /** The golden's: so glad, for no reason at all. */
  dance: { dog: true, w: (l) => (free(l) ? loves(l, "dance") : 0), needs: () => ["sit", "big"], *run(l) { yield* l.pose("stand"); l.watchYou(); l.wag(1); yield* l.move("dance"); yield 900; l.wag(0); yield* l.pose("sit"); } },
});
