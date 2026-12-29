// What it does when nothing happens. Most of the time: nothing, sitting or lying there and breathing. In between one small thing,
// chosen by how it is, by the time of day and by what it did last. Never the same twice running, and never anything that would
// cover a word where it is (`needs`: what it takes up, places.js). And now and then it goes somewhere else: the whole screen is its
// playground (`roam`). Seven times in ten to where it's in nobody's way, else wherever it likes, and there it's only visiting.
import { clamp } from "../body/bones.js";

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (list) => {
  let at = Math.random() * list.reduce((sum, [, w]) => sum + w, 0);
  for (const [one, w] of list) if ((at -= w) <= 0) return one;
  return list[0]?.[0];
};

const DOWN = new Set(["lie", "chin", "loaf", "curl", "side"]);
const down = (l) => DOWN.has(l.rig.end);
/** What a small movement takes up in the pose it's in: `sat` when it sits, a little more than its rest when it lies. */
const here = (l, sat = "sit") => (l.rig.end === "sit" ? sat : "lie");
/** How it rests where it is: sitting, else lying, else curled up small. */
const rest = (l) => (l.aside ? AT_THE_SIDE[l.peeks]?.(l) ?? "sit" : l.fits("neat") ? "sit" : l.fits("lie") ? (l.cat ? "loaf" : "lie") : l.fits("small") ? (l.cat ? "loaf" : "curl") : "sit");
/** How it looks in from the side: its head up, or low over the ground. */
const AT_THE_SIDE = { neat: () => "sit", lie: () => "chin", small: (l) => (l.cat ? "loaf" : "curl") };
/** Room for a ball: what's free round it, or null. */
function clearing(l) {
  const [lo, hi] = l.ends;
  const free = (x) => l.fits("big", x, 1, 2) && l.fits("big", x, -1, 2);
  if (!free(l.x)) return null;
  let [a, b] = [l.x, l.x];
  while (a - 8 >= lo && free(a - 8)) a -= 8;
  while (b + 8 <= hi && free(b + 8)) b += 8;
  const by = 44 * l.scale;
  return b - a < 84 ? null : [Math.max(22, a - by), Math.min(l.room.width - 22, b + by)];
}

/** Each: how likely (0: not now), what it takes up there, and what it is. */
export const IDLES = {
  // ---------- both ----------
  look: { w: () => 5, needs: (l) => here(l), *run(l) { yield* l.move("look"); } },
  you: { w: () => 6, needs: (l) => here(l, "neat"), *run(l) { yield* l.move("atYou"); if (l.cat ? Math.random() < 0.4 : Math.random() < 0.6) { l.wag(0.5); yield 1100; l.wag(0); } } },
  twitch: { w: () => 4, needs: (l) => (["loaf", "curl"].includes(l.rig.end) ? "small" : here(l, "neat")), *run(l) { yield* l.move("twitch"); } },
  yawn: { w: (l) => (l.night ? 6 : 3), needs: (l) => here(l), *run(l) { yield* l.move("yawn"); } },
  scratch: { w: () => 2, needs: () => "sit", *run(l) { yield* l.pose("sit"); yield* l.move("scratch"); yield 500; } },
  stretch: { w: (l) => (down(l) ? 5 : 1.4), needs: () => "big", *run(l) { yield* l.pose("stand"); yield 160; yield* l.pose("stretch"); yield 1050; yield* l.pose("stretch2"); yield 720; yield* l.pose("stand"); yield 260; if (Math.random() < 0.5) yield* l.move("shake"); } },
  lie: { w: (l) => (down(l) ? 0 : 5), needs: () => "lie", *run(l) { yield* l.pose(l.cat && Math.random() < 0.5 ? "loaf" : "lie"); yield rnd(3000, 9000); } },
  up: { w: (l) => (down(l) ? 3 : 0), needs: () => "neat", *run(l) { yield* l.pose("sit"); } },
  chin: { w: (l) => (down(l) ? 4 : 0), needs: () => "lie", *run(l) { yield* l.pose("chin"); yield rnd(4000, 9000); yield* l.move("sigh"); } },
  sniff: {
    w: (l) => (l.stays ? 0 : 3),
    needs: () => "big",
    *run(l) {
      yield* l.pose("stand");
      yield* l.move("sniff");
      const to = l.spot(l.x + l.dir * rnd(24, 60), [["sit", "big"]]);
      if (to && Math.abs(to.x - l.x) < 90) yield* l.goTo(to);
      yield* l.move("sniff");
      yield* l.move("look");
      yield* l.pose("sit");
    },
  },
  nap: {
    w: (l) => (l.night ? 40 : 2.4),
    needs: () => "small", *run(l) {
      yield* l.pose(down(l) ? l.rig.end : l.fits("lie") ? "lie" : l.cat ? "loaf" : "curl");
      yield 700;
      if (l.fits("lie") && (l.night || Math.random() < 0.5)) yield* l.move("yawn");
      yield* sleep(l, l.night ? rnd(120000, 300000) : rnd(20000, 60000));
    },
  },
  // ---------- a cat ----------
  wash: { cat: true, w: () => 6, needs: () => "sit", *run(l) { yield* l.pose("sit"); yield* l.move("wash", Math.random() < 0.5 ? 2 : 1); yield 400; yield* l.move("slowBlink"); } },
  flank: { cat: true, w: () => 3, needs: () => "sit", *run(l) { yield* l.pose("sit"); yield* l.move("flank"); yield 300; } },
  knead: { cat: true, w: (l) => (l.how?.mood === "fine" ? 3 : 0), needs: () => "lie", *run(l) { yield* l.pose("lie"); yield* l.move("knead", 2); yield* l.pose("loaf"); yield 3000; } },
  loaf: { cat: true, w: (l) => (l.rig.end === "loaf" ? 0 : 4), needs: () => "small", *run(l) { yield* l.pose("loaf"); yield rnd(5000, 12000); yield* l.move("slowBlink"); } },
  stare: { cat: true, w: () => 3, needs: (l) => here(l), *run(l) { yield* l.move("stare"); if (Math.random() < 0.4) yield* l.move("stare"); } },
  slowBlink: { cat: true, w: () => 5, needs: (l) => here(l, "neat"), *run(l) { l.watchYou(); yield 500; yield* l.move("slowBlink"); yield 600; l.rig.lookAt(null); } },
  tail: {
    cat: true,
    w: (l) => (l.stays || l.low || !l.fits("big", l.x, -l.dir) ? 0 : 1.4),
    needs: () => ["sit", "big"],
    *run(l) {
      // It sees its own tail. Twice round, and then nothing has happened.
      yield* l.pose("stand");
      l.rig.lookAt({ x: -1, y: -0.2 });
      l.rig.s.t2.v += 260;
      yield 650;
      l.rig.go("stalk");
      yield 300;
      for (let i = 0; i < 4; i++) {
        l.turn(-l.dir);
        l.rig.lookAt({ x: -1, y: -0.4 });
        yield () => l.rig.turning < 0.3;
      }
      l.rig.lookAt(null);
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
      yield* l.move("tilt");
      // It rolls itself up again.
      l.toys.yarn.home = true;
      yield () => !l.toys.yarn || Math.abs(l.toys.yarn.long) < 3;
      if (l.toys.yarn) l.toys.yarn.want = 0;
      yield 500;
      yield* l.move("atYou");
    },
  },
  // ---------- a dog ----------
  nose: { dog: true, w: () => 5, needs: (l) => here(l, "neat"), *run(l) { yield* l.move("lickNose"); if (Math.random() < 0.4) yield* l.move("lickNose"); } },
  tilt: { dog: true, w: () => 5, needs: (l) => here(l), *run(l) { l.watchYou(); yield 420; yield* l.move("tilt"); l.rig.lookAt(null); } },
  wagDown: { dog: true, w: (l) => (l.how?.mood === "fine" ? 4 : 1), needs: () => "lie", *run(l) { yield* l.pose("lie"); l.watchYou(); l.wag(0.9); yield* l.move("wagLying"); yield 700; l.wag(0); yield 500; } },
  roll: { dog: true, w: (l) => (l.stays || l.low ? 0 : 1.8), needs: () => ["lie", "big"], *run(l) { yield* l.pose("lie"); yield* l.pose("side"); yield 320; yield* l.move("wriggle", 2); yield* l.pose("lie"); yield 500; yield* l.pose("stand"); yield* l.move("shake"); } },
  dig: { dog: true, w: (l) => (l.stays || l.low ? 0 : 1.6), needs: () => ["sit", "big"], *run(l) { yield* l.pose("stand"); yield* l.move("sniff"); yield* l.move("dig", 2); yield* l.pose("stand"); l.rig.lookAt({ x: 0.7, y: -0.9 }); yield 700; yield* l.move("tilt"); yield* l.pose("sit"); } },
  ball: {
    dog: true,
    w: (l) => (l.stays || l.low || !clearing(l) ? 0 : 3.2),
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
      yield* l.move("chew");
      l.toys.ball.want = 0;
      yield 500;
    },
  },
  bring: {
    dog: true,
    w: (l) => (l.stays || l.low ? 0 : 1.4),
    *run(l) {
      // Off to fetch something, and there you are.
      const to = l.spot(l.touchedX ?? l.room.width / 2, [["toy"]]);
      if (to) yield* bringToy(l, to);
    },
  },
};

export function* bringToy(l, to) {
  yield* l.pose("stand");
  l.holds = l.cat ? "mouse" : "ball";
  l.wag(0.8);
  yield* l.goTo(to, { how: "trot" });
  l.watchYou();
  yield 380;
  yield* l.pose("bow");
  l.holds = null;
  const toy = (l.toys.ball = { x: l.x + l.dir * 42 * l.scale, y: l.y - 12, vx: l.dir * 16, vy: 0, spin: 0, size: 1, want: 1, kind: l.cat ? "mouse" : "ball" });
  l.say("tick");
  yield 300;
  yield* l.pose("sit");
  l.watchYou();
  yield* l.move("tilt");
  yield 4200;
  l.wag(0);
  toy.want = 0;
  yield 400;
}

/** Asleep for `ms`: a cat curled up, a dog on its side, its paws running after something. */
export function* sleep(l, ms) {
  const { rig } = l;
  yield* l.pose(l.cat || !l.fits("lie") ? "curl" : l.fits("big") && Math.random() < 0.65 ? "side" : "chin");
  yield 900;
  rig.sleeps = true;
  const until = l.time + ms / 1000;
  while (l.time < until) {
    yield rnd(4000, 11000);
    if (Math.random() < 0.5) yield* l.move(rig.end === "side" ? "dream" : "twitch");
  }
  rig.sleeps = false;
  yield 900;
  if (!l.fits("lie")) return;
  yield* l.pose("lie");
  yield* l.move("yawn");
  if (l.fits("big")) yield* IDLES.stretch.run(l);
}

// ---------- the whole screen ----------
/** How long it stays where it's in the way of something: until when. */
export const aLittle = (l) => l.time + rnd(5, 11);
/** Somewhere else, because it wants to: along, up onto a card, down again. `card`: "c" careful, "f" free (life.js: `draw`). */
export function* roam(l, card = l.draw(), to = null) {
  const how = to || (!l.cat && Math.random() < 0.7) ? "trot" : "walk"; // (out of the way it's a little quicker)
  to ??= l.somewhere(card === "f");
  l.visit = null;
  if (!to) {
    // Nothing free but where it is; or not even that: then it looks in from the side for a while.
    if (!l.aside && l.misplaced) yield* stepAside(l);
    l.rests = l.time + rnd(8, 18);
    return;
  }
  l.aside = false;
  if (["lie", "chin", "loaf", "curl", "side"].includes(l.rig.end)) yield* l.pose("sit");
  yield* l.goTo(to, { how });
  l.been = [l.room.el ?? null, ...l.been].slice(0, 3);
  l.rests = l.time + (l.night ? rnd(50, 140) : rnd(12, 34));
  if (card === "f" && l.misplaced) l.visit = aLittle(l);
  yield rnd(200, 700);
  if (to.want || !l.misplaced) yield* l.pose(rest(l));
}
/**
 * It's on something somebody may want to read or to press. If it went there itself (or was put there), it stays for a little: sits,
 * looks about, and goes on. If something has come to lie under it, a card says whether it does, or looks up and goes at its ease.
 */
function* visiting(l) {
  let card;
  if (l.visit == null) {
    card = l.draw();
    l.visit = card === "f" ? aLittle(l) : l.time + (l.leafing ? rnd(1.4, 2.6) : rnd(0.5, 1.4));
  }
  if (!["sit", "lie", "loaf"].includes(l.rig.end)) yield* l.pose("sit");
  while (l.time < l.visit - 0.1) {
    yield Math.min(rnd(900, 2600), (l.visit - l.time) * 1000);
    if (l.visit - l.time > 2.2) yield* l.move(pick([["atYou", 4], ["look", 4], ["twitch", 3], ["tilt", 2], [l.cat ? "slowBlink" : "lickNose", 3]]));
  }
  l.rig.lookAt(null);
  l.visit = null;
  // (Out of the way is a few steps, not a journey.)
  if (l.misplaced) yield* card === "c" ? roam(l, card, l.find()) : roam(l);
}

/** Goes where it isn't in the way, for one of `wants`: what there's room for, or null when it only looks in from the side. */
function* makeRoom(l, wants = l.wants, more = {}) {
  // (What it was going to can be gone when it gets there: then it looks again.)
  for (let n = 0; n < 3; n++) {
    if (l.fits(wants[0])) return wants[0];
    const to = l.find(wants, more);
    if (!to) break;
    yield* l.goTo(to, { how: Math.abs(to.x - l.x) > 80 && !l.low ? "trot" : "walk" });
    if (l.fits(to.want)) return to.want;
  }
  if (!l.aside) yield* stepAside(l);
  return null;
}

/** Where it lies when it isn't well: its basket, or a flat cushion where you see all of it. `way`: 1 looks into the room. */
function* toBed(l, kind = "basket", up = 20, way = 1) {
  const other = l.toys[kind === "basket" ? "cushion" : "basket"];
  if (other?.want) yield* l.outOfBed();
  const takes = l.wants[0];
  const now = l.toys[kind]?.want ? l.toys[kind].x : null;
  const inward = (x) => (x < l.room.width / 2 ? 1 : -1);
  let to = null;
  if (now != null && l.aside) to = { x: now, dir: inward(now) };
  else if (now != null) to = [way, -way].map((d) => ({ x: now, dir: d * inward(now) })).find((one) => l.fits(takes, now, one.dir)) ?? null;
  const out = Boolean(now != null && l.aside);
  if (!to) to = l.find([takes], { near: now ?? l.side, way: way * inward(l.x), jump: false });
  if (to?.on?.el === null && l.room.ledge) {
    // (No room for it up here.)
    yield* l.outOfBed();
    yield* l.goTo(to);
  }
  const at = to ?? l.edge();
  if (l.toys[kind] && Math.abs(l.toys[kind].x - at.x) > 2) {
    // Something to read is there now: it takes its bed somewhere else.
    yield* l.outOfBed();
    yield () => !l.toys[kind];
  }
  l.toys[kind] ??= { x: at.x, size: l.how?.settled ? 1 : 0, want: 1 };
  l.toys[kind].want = 1;
  yield* l.hopIn(at.x, up);
  l.aside = out || !to;
  l.peeks = takes[0];
  l.takes = takes;
  l.turn(at.dir);
}

// ---------- not well ----------
/** A tight ball on its cushion, its tail over its nose, breathing slowly. */
function* curledUp(l) {
  yield* toBed(l, "cushion", 9);
  yield* l.pose("curl");
  l.rig.sleeps = true;
  while (true) {
    yield rnd(9000, 18000);
    if (Math.random() < 0.6) yield* l.move("peek");
  }
}
/** Flat on the ground beside its empty bowl, its chin down, its eyes up at you. */
function* veryWeak(l) {
  yield* l.outOfBed();
  const want = yield* makeRoom(l, l.wants, { way: l.x < l.room.width / 2 ? 1 : -1 });
  yield* l.pose(want?.[0] === "small" ? "curl" : "chin");
  l.takes = want;
  if (want?.[0] === "weak") l.toys.bowl = { x: l.x + l.dir * 74 * l.scale, size: l.how?.settled ? 1 : 0, want: 1, full: 0, kind: l.how.hours.water / 0.7 > l.how.hours.food ? "water" : "food" };
  try {
    while (true) {
      l.rig.lookAt({ x: -0.25, y: 0.9 });
      yield rnd(5000, 10000);
      const what = pick(want?.[0] === "small" ? [["sigh", 3], ["twitch", 2], ["peek", 2]] : [["liftHead", 3], ["sigh", 3], ["bowl", l.toys.bowl ? 3 : 0], ["lickMouth", 2]]);
      if (what === "bowl") (l.rig.lookAt({ x: 1, y: -0.3 }), yield 1700);
      else yield* l.move(what);
    }
  } finally {
    if (l.toys.bowl) l.toys.bowl.want = 0;
  }
}
function* isHungry(l) {
  yield* l.outOfBed();
  if (l.aside) yield* stepAside(l);
  else if (l.misplaced) yield* makeRoom(l);
  yield* l.pose(rest(l));
  while (true) {
    yield rnd(3500, 8000);
    const far = l.stays || l.aside ? 0 : 1;
    const what = pick([["you", 4], ["lick", l.fits(here(l)) ? 3 : 0], ["sigh", 3], ["go", far * 3], ["lie", l.fits(["neat", "lie"]) ? 2 : 0], ["bowl", far * 2]]);
    if (what === "you") (l.watchYou(), yield 700, yield* l.move("atYou"));
    if (what === "lick") yield* l.move("lickMouth");
    if (what === "sigh") yield* l.move("sigh");
    if (what === "lie") yield* l.pose(l.rig.end === "sit" ? "chin" : "sit");
    if (what === "bowl") yield* emptyBowl(l);
    if (what === "go") {
      // It sets off, and stops halfway.
      const to = l.spot((l.x + rnd(...l.ends)) / 2);
      if (!to || Math.abs(to.x - l.x) < 24) continue;
      yield* l.goTo(to);
      yield 900;
      yield* l.pose(rest(l));
      yield* l.move("sigh");
    }
    l.rig.lookAt(null);
  }
}
/** To where its bowl stands, a look into it, a look at you. */
function* emptyBowl(l) {
  const to = l.spot(l.x + l.dir * 20, [["bowl"]]);
  if (!to) return;
  l.toys.bowl = { x: to.x + to.dir * 38 * l.scale, size: 0, want: 1, full: 0, kind: "food" };
  yield 300;
  yield* l.goTo(to);
  yield* l.move("sniff");
  yield* l.pose("sit");
  yield* l.move("lickMouth");
  l.watchYou();
  yield 1800;
  l.rig.lookAt({ x: 0.7, y: -1 });
  yield 900;
  l.toys.bowl.want = 0;
  l.rig.lookAt(null);
  yield 300;
}
// ---------- lonely ----------
function* huddled(l) {
  yield* l.outOfBed();
  const left = l.x < l.room.width / 2;
  // Its back half turned to the room.
  const to = l.stays && l.fits("small") ? null : l.find(l.wants, { near: left ? 42 : l.room.width - 42, way: left ? -1 : 1, jump: false });
  if (to && !l.aside && (Math.abs(to.x - l.x) > 5 || to.dir !== l.dir || !l.fits("small"))) yield* l.goTo(to);
  else if (!to && !l.fits("small")) yield* stepAside(l);
  yield* l.pose(l.cat ? "loaf" : "curl");
  l.takes = ["small"];
  while (true) {
    yield rnd(6000, 12000);
    if (Math.random() < 0.5) (l.rig.lookAt({ x: -1, y: 0.1 }), yield 1900, l.rig.lookAt(null));
    else yield* l.move("sigh");
  }
}
/** In its basket, its back to the room; it looks at you over its shoulder. */
function* hiding(l) {
  yield* toBed(l, "basket", 11, -1);
  yield* l.pose("sit");
  l.wag(0);
  while (true) {
    l.rig.lookAt({ x: -1, y: 0.15 });
    yield rnd(4200, 8000);
    if (Math.random() < 0.5) (l.rig.lookAt({ x: 0.6, y: -0.7 }), yield* l.move("sigh"), yield 1800);
  }
}
/** It would like some company: it comes to where your finger was last, a paw, a toy. */
function* seeks(l) {
  const to = l.stays ? null : l.spot(l.touchedX ?? l.room.width / 2, [["sit", "beg"], ["neat"]]);
  if (to && Math.abs(to.x - l.x) > 24) yield* l.goTo(to, { how: "trot" });
  if (!l.fits("neat")) return;
  yield* l.pose("sit");
  l.watchYou();
  yield 700;
  const beg = l.fits("beg") ? 1 : 0;
  const toy = l.stays ? null : l.spot(l.x, [["toy"]]);
  const what = pick([["beg", beg * 5], ["toy", toy ? 3 : 0], ["reach", beg * 2], ["tail", 1]]);
  if (what === "beg") yield* l.move("beg", 2);
  if (what === "toy") yield* bringToy(l, toy);
  if (what === "reach") (yield* l.pose("reach"), yield 900, yield* l.pose("sit"));
  l.wag(0.6);
  yield 1500;
  l.wag(0);
  l.rig.lookAt(null);
}
function* bored(l) {
  if (!l.fits("lie")) yield* l.move("sigh");
  else if (Math.random() < 0.5) (yield* l.pose("lie"), yield* l.move("sigh"));
  else {
    yield* l.pose("lie");
    l.holds = "lead";
    yield* l.move("chew", 2);
    l.holds = null;
    yield 400;
    yield* l.move("sigh");
  }
}

/** One thing after the other, for as long as nobody wants anything. */
export function* idle(l) {
  l.holds = null;
  for (const key of ["ball", "yarn", "bowl"]) if (l.toys[key]) l.toys[key].want = 0;
  l.wag(0);
  l.rig.sleeps = false;
  l.rig.pant = false;
  if (l.air) {
    // (Whatever has come up in the middle of a leap: first it lands.)
    yield () => !l.air;
    yield 220;
    yield* l.pose("stand");
  }
  if (l.calmly) {
    // Reduce Motion: it sits there, looks and blinks.
    if (!l.aside && l.misplaced) l.put();
    yield* l.pose(l.weak ? "curl" : rest(l));
    l.rig.sleeps = l.weak || l.night;
    while (true) yield 60000;
  }
  while (true) {
    const how = l.how;
    if (l.nook && !l.weak) {
      yield* athome(l);
      continue;
    }
    if (how) {
      if (how.body === "curled") yield* curledUp(l);
      if (how.body === "weak") yield* veryWeak(l);
      if (how.mood === "hiding") yield* hiding(l);
      if (how.body === "hungry") yield* isHungry(l);
      if (how.mood === "huddled") yield* huddled(l);
    }
    yield* l.outOfBed();
    // On something somebody may want? It's only visiting; or, when it has to be careful, it goes out of the way.
    if (!l.aside && l.misplaced) {
      if (l.careful) yield* makeRoom(l);
      else if (l.visit == null && ["neat", "lie", "small"].some((kind) => l.fits(kind))) yield* l.pose(rest(l)); // (lying down it isn't)
      else {
        yield* l.x === l.inside(l.x) ? visiting(l) : roam(l);
        continue;
      }
    }
    if (l.aside) {
      yield* peeking(l);
      continue;
    }
    if (!["sit", "lie", "loaf", "chin"].includes(l.rig.end) || !l.fits(here(l, "neat"))) yield* l.pose(rest(l));
    yield rnd(2600, 9000);
    if (l.misplaced) continue;
    if (!l.careful && !l.leafing && l.time > l.rests) {
      yield* roam(l);
      continue;
    }
    if (how?.mood === "seeks" && !l.night && Math.random() < 0.35) {
      yield* seeks(l);
      continue;
    }
    if (how?.mood === "bored" && Math.random() < 0.3) {
      yield* bored(l);
      continue;
    }
    if (how?.body === "peckish" && Math.random() < 0.3) {
      if (Math.random() < 0.5 && !l.stays) yield* emptyBowl(l);
      else if (l.fits(here(l))) yield* l.move("lickMouth", 2);
      continue;
    }
    const list = Object.entries(IDLES).filter(([key, one]) => !(l.cat ? one.dog : one.cat) && !l.done.includes(key) && (!one.needs || l.fits(one.needs(l)))).map(([key, one]) => [key, one.w(l)]).filter(([, w]) => w > 0);
    const key = pick(list);
    if (!key) continue;
    l.done = [key, ...l.done].slice(0, 4);
    yield* IDLES[key].run(l);
  }
}

/** In its basket for good: it lies there, looks about, washes, sleeps. */
function* athome(l) {
  yield* toBed(l);
  if (!DOWN.has(l.rig.end)) yield* l.pose("lie");
  yield rnd(2400, 7000);
  const what = pick([["look", 5], ["atYou", 5], ["twitch", 4], ["yawn", 3], ["chin", 3], ["lie", l.rig.end === "lie" ? 0 : 3], ["nap", l.night ? 30 : 2]]);
  if (what === "nap") {
    yield* l.pose("curl");
    l.rig.sleeps = true;
    yield l.night ? 240000 : rnd(20000, 50000);
    l.rig.sleeps = false;
    yield 700;
    yield* l.pose("lie");
    yield* l.move("yawn");
  } else if (what === "chin" || what === "lie") yield* l.pose(what);
  else yield* l.move(what);
}

/** Nowhere to stay without being in the way: it goes to the side and looks in from there. */
export function* stepAside(l) {
  if (l.room.ledge) {
    const down = l.levels(false)[1];
    yield* l.goTo({ x: clamp(l.x, down.x0, down.x1), dir: l.dir, want: null, on: down });
  }
  const to = l.edge();
  const far = Math.abs(to.x - l.x);
  const pace = l.breed.stride * l.scale * (l.low ? 1 : far > 120 ? 2.4 : 1.6);
  if (far > 1) {
    yield* l.pose("stand");
    const left = l.x < l.room.width / 2;
    const out = left ? -90 * l.scale : l.room.width + 90 * l.scale;
    if (far > l.room.width / 2 && Math.abs(out - l.x) < far) {
      // To the other side: not past everything there is to read, but out here, and in again over there.
      l.turn(left ? -1 : 1);
      yield 260;
      l.goal = { x: out, max: pace, fast: false };
      yield () => !l.goal;
      yield 700;
      l.x = l.room.width - out;
    }
    l.turn(to.x < l.x ? -1 : 1);
    yield 260;
    // (Only its face looks round the edge: whatever lies there can still be touched.)
    l.goal = { x: to.x, max: pace, fast: false };
    yield () => !l.goal;
  }
  l.turn(to.dir);
  l.aside = true;
  l.peeks = to.kind;
}
/** There it sits, its face round the edge, and looks what you're doing: until there's room, or until it draws a card that lets it. */
function* peeking(l) {
  yield* l.pose(rest(l));
  l.rests = l.time + rnd(8, 18);
  while (l.careful || l.time < l.rests) {
    yield rnd(2500, 6000);
    yield* l.move(pick([["atYou", 4], ["twitch", 3], [l.cat ? "slowBlink" : "lickNose", 3], ["sigh", 1]]));
  }
  yield* roam(l);
}
