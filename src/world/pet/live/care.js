// What it does when somebody is good to it: a tap, a stroking finger, being carried, a bowl, "sit" and "come".
import { clamp } from "../body/bones.js";
import { catTaps } from "./catIdles.js";
import { dogTaps } from "./dogIdles.js";
import { aLittle, stepAside } from "./idle.js";

/** Up from wherever it lies, as fast as it can today. */
export function* up(l, to = "sit") {
  const asleep = l.rig.sleeps;
  l.rig.sleeps = false;
  if (asleep) yield 180;
  if (l.weak) yield 500;
  yield* l.pose(to);
}

/** A tap is a small stroke. Again and again: something else each time (dogIdles.js, catIdles.js: `taps`). */
export function* tapped(l) {
  const { rig } = l;
  if (l.how?.body === "curled") {
    // It has no strength to spare: one eye, and the tip of its tail.
    rig.sleeps = true;
    yield* l.move("peek");
    rig.s.t3.v += 160;
    yield 2600;
    return;
  }
  const slept = rig.sleeps;
  rig.sleeps = false;
  l.watchYou();
  if (rig.notice) rig.notice("tap", { zone: l.poked, hard: 1 });
  else (rig.s.ear.v += 130), (rig.s.press.v -= 0.9);
  if (l.weak) {
    yield* l.move("liftHead");
    yield 1600;
    return;
  }
  l.taps = l.time - (l.tapAt ?? -99) < 9 ? (l.taps ?? 0) + 1 : 1;
  l.tapAt = l.time;
  rig.happy = !l.low && !slept;
  l.wag(1);
  yield 420;
  if (!l.low && !slept) yield* (l.cat ? catTaps : dogTaps)(l, l.taps);
  rig.happy = false;
  yield () => !l.menu;
  yield 700;
  l.wag(0);
}

// How its head leans into a hand, by where that is.
const LEANS = { chin: -15, cheek: -11, head: 8, back: 3, belly: 4, tail: 0 };
/**
 * A finger goes over it: it knows where, and how long. (What it feels under it at that very moment, rig.under does: that's in time
 * with the finger. Here is what comes of it: its eyes close, it lies down, it rolls over, it purrs.)
 */
export function* stroked(l) {
  const { rig } = l;
  rig.sleeps = false;
  let since = 0;
  let zone = "";
  l.stroking = true;
  const s = rig.s;
  try {
    yield 0;
    while (l.finger && (l.finger.down || l.time - l.finger.at < 0.5)) {
      const f = l.finger;
      zone = l.near(f.x, f.y).zone;
      const lying = ["lie", "loaf", "chin", "curl", "side"].includes(rig.end);
      const goes = l.time - f.at < 0.3; // (a hand that only lies there is nice, too, but it isn't a stroke)
      s.leanR.to = LEANS[zone];
      s.lean.to = zone === "back" ? -0.6 : 0.5;
      s.t0.to = zone === "back" || zone === "tail" ? 24 : 0;
      rig.happy = since > 0.3 && zone !== "tail";
      if (zone === "tail" && !l.cat) rig.lookAt({ x: -0.8, y: 0.1 }); // (what's that back there?)
      else if (rig.look?.x === -0.8) rig.lookAt(null);
      if (l.cat) {
        // Its head goes up against the hand, its back comes up into it, and it purrs.
        rig.purrs = since > 0.5;
        s.bump.to = ["head", "chin", "cheek"].includes(zone) ? 0.62 + 0.38 * Math.sin(since * 5) : 0;
        s.arch.to = zone !== "back" || lying ? 0 : rig.end === "stand" ? 0.9 : 0.4;
      }
      l.wag(l.cat ? 0.25 : clamp(0.55 + since * 0.4, 0, 1));
      // (There! Right there: its back leg goes by itself.)
      if (!l.cat && goes && since > 1.1 && !l.weak && (zone === "belly" || zone === "back") && ["sit", "stand", "back"].includes(rig.end) && !rig.move && !rig.way.length) rig.doMove(rig.end === "back" ? "kickLying" : "kick");
      if (goes) since += 0.05;
      if (goes && since > 0.9 && Math.floor(since * 2) !== Math.floor((since - 0.05) * 2)) l.say("purr");
      if (l.how?.mood === "huddled" || l.how?.mood === "hiding") {
        // It comes round slowly.
        if (since > 1.6) l.turn(l.x < l.room.width / 2 ? 1 : -1);
        if (since > 2.6) (s.sad.to = 0.1), yield* l.pose("sit");
      } else if (!l.weak && since > 2.4 && (zone === "belly" || zone === "chin") && !l.cat && rig.end !== "back" && l.fits("big")) {
        yield* l.pose("lie");
        yield* l.pose("back");
      } else if (!l.weak && since > 2.6 && l.cat && rig.end !== "loaf" && rig.end !== "lie" && l.fits("lie")) yield* l.pose("lie");
      yield 50;
    }
    l.stroking = false;
    rig.under?.(null);
    if (since > 0.6) l.say("stroked", { long: since, zone });
    s.leanR.to = 0;
    s.lean.to = 0;
    if (l.cat) s.bump.to = s.arch.to = 0;
    if (l.cat && since > 2.6 && !l.weak && l.fits("lie")) yield* l.move("knead", 2);
    else yield 450;
    rig.happy = false;
    l.watchYou();
    // (Already over? It would have liked some more.)
    if (!l.cat && since > 0.8 && !l.low && Math.random() < 0.45) yield* l.move("tilt");
    yield* l.move(l.cat ? "slowBlink" : "lickNose");
    if (rig.end === "back") yield* l.pose("lie");
  } finally {
    l.stroking = false;
    rig.under?.(null);
    s.leanR.to = s.lean.to = 0;
    if (l.cat) (s.bump.to = s.arch.to = 0), (rig.purrs = false);
    rig.happy = false;
    s.t0.to = 0;
    l.wag(0);
  }
}

/** In your hand: it looks at you, its legs hang. A dog paddles now and then: it could be water down there. */
export function* carried(l) {
  yield 60;
  l.watchYou();
  yield 700;
  while (l.held) {
    const way = l.cat ? "twitch" : Math.random() < 0.6 && !l.weak ? "paddle" : "lickNose";
    yield* l.move(way);
    l.rig.blinkAt = l.rig.t;
    yield 1300 + Math.random() * 1500;
  }
}
/** `hand`: somebody has put it there. Then it stays for a while, or, on something somebody may want, for as long as a visitor. */
export function* landed(l, hand) {
  yield () => !l.air;
  const { ran = 0, rig } = l;
  l.ran = 0;
  if (l.misplaced && !hand && l.careful) return;
  if (Math.abs(ran) > 110 && !l.weak && !l.calmly) {
    // It came with a swing: that has to go somewhere, a few quick steps.
    yield 70;
    rig.go("stand");
    l.turn(Math.sign(ran));
    l.v = Math.abs(ran) * 0.5;
    l.goal = { x: l.inside(l.x + ran * 0.22), max: Math.max(l.breed.stride * l.scale * 2.4, Math.abs(ran) * 0.7), fast: true };
    yield () => !l.goal;
    yield 120;
  } else yield 150;
  if (l.misplaced) {
    if (l.careful) return;
    if (hand) l.visit = aLittle(l);
  } else if (hand) l.rests = l.time + 30 + Math.random() * 30;
  yield* l.pose("stand");
  // (Hop, down. After a long way or a throw it has to shake itself first.)
  if (hand && (Math.abs(ran) > 110 || Math.random() < 0.6)) yield* l.move("shake");
  else yield 200;
  if (l.weak) return;
  yield* l.pose("sit");
  l.watchYou();
  l.wag(0.5);
  yield 1300;
  l.wag(0);
}

/** A bowl is put down beside it: it goes there, eats, licks its mouth. A full one has a sniff and thanks you. */
export function* eat(l, kind, full) {
  const { rig, scale: u } = l;
  const near = l.weak || l.stays;
  const room = (dir) => (dir > 0 ? l.room.width - l.x : l.x);
  // Where neither the bowl nor its back is in the way: here, on the ground, on some edge. If there's no such place, where it's the
  // least (somebody has just asked for it).
  let to = l.spot(l.x + l.dir * (near ? 0 : 58), [["bowl"]]);
  if (!to && !l.lift) {
    to = l.find([["bowl"]], { jump: !near && !l.low }) ?? l.least("bowl");
    if (to && to.on.el !== (l.room.el ?? null)) {
      rig.s.ear.v += 150;
      rig.sleeps = false;
      l.watchYou();
      l.wag(0.7);
      yield* l.goTo(to, { how: l.low ? "walk" : "trot" });
    }
  }
  const dir = to ? to.dir : room(l.dir) > 96 ? l.dir : -l.dir;
  const far = near ? 40 * u : Math.min(104, room(dir) - 34);
  const at = to ? to.x + dir * 43 * u : clamp(l.x + dir * Math.max(40 * u, far), 30, l.room.width - 30);
  l.toys.bowl = { x: at, size: 0, want: 1, full: 1, kind };
  l.say("tick");
  rig.s.ear.v += 150;
  l.watch(at, l.y);
  const lying = l.how?.body === "curled" || l.how?.body === "weak";
  rig.notice?.("call");
  yield lying ? 900 : 90;
  rig.sleeps = false;
  if (lying) {
    // Its head up first, and then the few steps.
    yield* l.move("liftHead");
    yield 300;
  }
  yield* l.outOfBed();
  l.wag(0.7);
  yield* l.pose("stand");
  yield* l.walk(at - dir * 43 * u, { how: l.low ? "walk" : "trot" });
  yield* l.face(at);
  if (full) {
    yield* l.move("sniff");
    yield* l.pose("sit");
    l.watchYou();
    rig.happy = true;
    yield 1300;
    rig.happy = false;
    l.toys.bowl.want = 0;
    l.wag(0);
    yield 700;
    return;
  }
  l.wag(l.cat ? 0.15 : 0.4);
  const mouth = kind === "water" ? "sip" : "eat";
  yield* l.pose(mouth);
  const bites = kind === "water" ? 9 : 6;
  for (let i = 0; i < bites; i++) {
    yield* l.move(kind === "water" ? "drink" : "eat");
    l.toys.bowl.full = 1 - (i + 1) / bites;
    if (i % 2 === 0) l.say("tick");
    if (i === Math.floor(bites / 2)) (yield* l.pose("stand"), yield* l.move(kind !== "water" ? "chew" : l.cat ? "lickNose" : "gulp"), yield* l.pose(mouth));
  }
  yield* l.pose("stand");
  yield* l.move("lickMouth", 2);
  l.wag(1);
  l.watchYou();
  rig.happy = true;
  l.say("ate", { kind });
  yield 1100;
  rig.happy = false;
  l.toys.bowl.want = 0;
  yield* l.pose("sit");
  l.wag(0);
  if (l.cat) yield* l.move("wash");
}

/** A dog sits at once; a cat thinks about it first. */
export function* sit(l) {
  if (l.cat && l.rig.end !== "sit" && !l.weak) {
    l.watchYou();
    yield 700;
    yield* l.move("slowBlink");
    l.rig.lookAt({ x: 0.9, y: 0.4 });
    yield 700;
  }
  // (Asked while it sits already: it sits up, as straight as it can.)
  const there = l.rig.end === "sit" && !l.rig.sleeps;
  if (!l.cat) l.rig.notice?.("call");
  if (there && !l.cat && !l.weak) (l.giveV -= l.calmly ? 0 : 1.9), (l.rig.s.ear.v += 120), l.watchYou();
  yield* l.pose("sit");
  l.watchYou();
  l.wag(l.cat ? 0.1 : 0.8);
  l.say("sat");
  yield 1500;
  l.wag(0);
}
export function* come(l, px) {
  // A dog has heard it before you've finished; a cat has, too, and thinks about it.
  l.rig.notice?.("call");
  l.watchYou();
  if (l.rig.sleeps || l.weak) yield* up(l, "stand");
  // (A soft one hardly thinks at all.)
  if (l.cat) (yield* up(l, "stand")), yield 120 + 260 * (1 - (l.breed.soft ?? 0.6));
  l.rig.sleeps = false;
  l.rig.lookAt(null);
  // (Nowhere free? It comes all the same, says hello, and goes out of the way afterwards.)
  const near = px ?? l.room.width / 2;
  const how = l.low ? "walk" : l.cat ? "trot" : "run";
  const to = l.spot(near);
  if (to) yield* l.goTo(to, { how });
  else yield* l.walk(near, { how });
  yield* l.pose("sit");
  l.watchYou();
  l.wag(1);
  yield 1500;
  l.wag(0);
}

/** Somebody has pressed what was under it. Oh! One hop, or a few quick steps, and it isn't in the way any more. */
export function* hopAside(l) {
  const { rig } = l;
  rig.sleeps = false;
  rig.s.ear.v += 150;
  const to = l.find(l.wants);
  l.rests = l.time + 8 + Math.random() * 10;
  if (!to) return yield* stepAside(l);
  if (l.weak || to.on.el !== (l.room.el ?? null) || Math.abs(to.x - l.x) > 150) yield* l.goTo(to, { how: l.low ? "walk" : "trot" });
  else if (Math.abs(to.x - l.x) > 4) {
    l.jump(to.x, 20 + Math.abs(to.x - l.x) * 0.1);
    yield () => !l.air;
    yield 200;
  }
  l.turn(to.dir);
  yield* l.pose("sit");
  l.watchYou();
  yield 1400;
}

/** Out of the picture while somebody writes; back when there's room again. */
export function* away(l) {
  const left = l.x < l.room.width / 2;
  l.rig.sleeps = false;
  yield* l.outOfBed();
  l.turn(left ? -1 : 1);
  yield* l.pose("stand");
  const speed = l.breed.stride * l.scale * 6;
  l.goal = { x: left ? -80 : l.room.width + 80, max: speed, fast: true };
  yield () => !l.goal;
  l.gone = true;
  yield () => !l.room.shut;
  l.gone = false;
  l.turn(left ? 1 : -1);
  yield 260;
  const to = l.spot(left ? 60 : l.room.width - 60);
  l.goal = { x: to?.x ?? l.edge().x, max: speed * 0.4, fast: true };
  yield () => !l.goal;
  l.turn(to?.dir ?? (left ? 1 : -1));
  l.aside = !to;
  if (to) yield* l.pose("sit");
}
