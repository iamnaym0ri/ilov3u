// A hand that strokes it. What it feels at that very moment rig.under does (in time with the finger); here is what comes of it: its
// eyes close, it leans into the hand, a cat purrs and comes up into it, a dog lifts a paw, and for every stroke a heart goes up. Its
// head, its back and its belly each have their own way, and whoever goes on for a while has it lying on its back. Weak it only
// closes its eyes: that's as much as it can, and it's meant just as much.
import { clamp } from "../body/bones.js";

/** How its head leans into a hand, by where that is. */
const LEANS = { chin: -15, cheek: -11, head: 8, back: 3, belly: 4, tail: 0 };
const ON_TOP = new Set(["head", "chin", "cheek"]);
const LYING = new Set(["lie", "loaf", "chin", "curl", "side", "back"]);
/** After so many seconds of it: down on its belly, and over on its back. */
const DOWN = 2.1;
const OVER = 3.1;
/** So far apart are two hearts (seconds): one by one, never a shower. */
const EVERY = 0.52;
/** A cat's purr, in and out (seconds), and how close its ticks are. */
const PURR = { in: 0.72, all: 1.12, tick: 0.1 };

/** On something narrow it can't lie down; anywhere else it may, for as long as somebody strokes it. */
const wide = (l) => l.ends[1] - l.ends[0] > 96;

/** For each stroke one heart, out of its fur beside the hand. */
function hearts(l, given) {
  const f = l.finger;
  const quiet = l.weak;
  const strokes = quiet ? Math.floor(f.strokes / 3) : f.strokes;
  if (strokes <= given.n || l.time - given.at < (quiet ? 1.8 : EVERY)) return;
  given.n = strokes;
  given.at = l.time;
  const top = (LYING.has(l.rig.end) ? 34 : 58) * l.scale;
  l.say("heart", { x: clamp(f.x, l.x - 24 * l.scale, l.x + 24 * l.scale), y: l.y - l.lift - top, n: given.count++, quiet });
}
function purrs(l, kept) {
  const at = l.time % PURR.all;
  if (at > PURR.in || l.time - kept.purr < PURR.tick) return;
  kept.purr = l.time;
  l.say("purr");
}

/** `by`: nobody's finger (its card, VoiceOver, the other phone): it's stroked all the same, so many seconds, or until `l.strokedFor`. */
export function* stroked(l, by = 0) {
  const { rig } = l;
  const s = rig.s;
  const began = l.time;
  const given = { n: 0, at: -9, count: l.hearts ?? 0, purr: -9 };
  let since = 0;
  let zone = "";
  let paw = false;
  const curled = l.how?.body === "curled";
  const soft = l.breed.soft ?? 0.6;
  rig.sleeps = false;
  l.stroking = true;
  const hand = () => {
    if (!by) return Boolean(l.finger && (l.finger.down || l.time - l.finger.at < 0.5));
    if (l.time > Math.max(began + by, l.strokedFor)) return false;
    l.strokes(l.x + l.dir * (6 + 17 * Math.sin((l.time - began) * 5.2)), l.y - l.lift - (LYING.has(rig.end) ? 24 : 44) * l.scale);
    return true;
  };
  try {
    yield 0;
    while (hand()) {
      const f = l.finger;
      const on = l.near(f.x, f.y).zone;
      if (on !== zone) (zone = on), (paw = false);
      const head = ON_TOP.has(zone);
      const lying = LYING.has(rig.end);
      const goes = l.time - f.at < 0.3; // (a hand that only lies there is nice, too, but it isn't a stroke)
      if (goes) since += 0.05;
      const glad = since > 0.25 && zone !== "tail";
      rig.happy = glad && !l.weak;
      rig.dozes = l.weak && glad ? 0.94 : 0;
      // Into the hand, wherever that is.
      s.leanR.to = LEANS[zone] * (glad ? 1.25 : 1);
      s.lean.to = zone === "back" ? -0.8 : head ? 0.9 : 0.4;
      s.t0.to = (zone === "back" || zone === "tail") && !l.weak ? 26 : 0;
      if (zone === "tail" && !l.cat) rig.lookAt({ x: -0.8, y: 0.1 }); // (what's that back there?)
      else if (rig.look?.x === -0.8) rig.lookAt(null);
      if (l.cat) {
        rig.purrs = since > 0.45;
        if (rig.purrs && goes) purrs(l, given);
        s.bump.to = head && !l.weak ? 0.66 + 0.34 * Math.sin(since * 5) : 0;
        s.arch.to = zone !== "back" || lying || l.weak ? 0 : rig.end === "stand" ? 1 : 0.5;
      }
      l.wag(l.weak ? 0.3 : l.cat ? 0.25 : clamp(0.6 + since * 0.4, 0, 1));
      if (goes && glad) hearts(l, given);

      if (curled || rig.way.length) {
        // (Curled up it stays that way. And what it's just doing it does to its end.)
      } else if (l.how?.mood === "huddled" || l.how?.mood === "hiding") {
        // It comes round slowly.
        if (since > 1.6) l.turn(l.x < l.room.width / 2 ? 1 : -1);
        if (since > 2.6) (s.sad.to = 0.1), yield* l.pose("sit");
      } else if (l.weak) {
        if (since > 1.2 && rig.end === "sit") yield* l.pose(l.fits("lie") ? "chin" : "sit");
      } else if (rig.end === "back") {
        // There! Its legs go by themselves.
        if (goes && !rig.move && since > OVER + 0.9) rig.doMove(l.cat ? (soft < 0.35 ? "air" : "wriggle") : "kickLying");
      } else if (since > (zone === "belly" ? 0.75 : OVER) && wide(l)) {
        // Over it goes, and lies there with all four in the air.
        if (!LYING.has(rig.end)) yield* l.pose("lie");
        yield* l.pose("back");
      } else if (since > DOWN && !LYING.has(rig.end) && wide(l)) yield* l.pose("lie");
      else if (!rig.move && !paw && goes) {
        if (l.cat && zone === "back" && since > 0.7 && rig.end === "sit") (paw = true), yield* l.pose("stand"); // (up into the hand, its back like a bridge)
        else if (!l.cat && head && since > 0.9 && rig.end === "sit") (paw = true), rig.doMove("beg");
        else if (!l.cat && zone === "back" && since > 0.9 && ["sit", "stand"].includes(rig.end)) (paw = true), rig.doMove("kick");
      }
      yield 50;
    }
    l.stroking = false;
    l.hearts = given.count;
    rig.under?.(null);
    if (since > 0.4) l.say("stroked", { long: since, zone });
    s.leanR.to = s.lean.to = 0;
    if (l.cat) s.bump.to = s.arch.to = 0;
    rig.dozes = 0;
    if (l.off) return; // (it's the other one's turn: it was only waiting for the end of this)
    if (l.weak) return yield* restsAfter(l, curled);
    if (rig.end === "back") {
      // (Already over? It stays like that for a moment: there's still some belly left.)
      l.watchYou();
      yield 700;
      if (rig.move) yield () => !rig.move;
      yield* l.move(l.cat ? "air" : "wriggle");
      yield 500;
      rig.happy = false;
      yield* l.pose("lie");
      l.watchYou();
      yield 1200;
      return;
    }
    if (l.cat && since > 1.6 && LYING.has(rig.end)) yield* l.move("knead", 2);
    else yield 450;
    rig.happy = false;
    l.watchYou();
    if (!l.cat && since > 0.8 && !l.low && Math.random() < 0.6) yield* l.move("tilt"); // (it would have liked some more)
    yield* l.move(l.cat ? "slowBlink" : "lickNose");
  } finally {
    l.stroking = false;
    rig.under?.(null);
    s.leanR.to = s.lean.to = 0;
    if (l.cat) (s.bump.to = s.arch.to = 0), (rig.purrs = false);
    rig.happy = false;
    rig.dozes = 0;
    s.t0.to = 0;
    l.wag(0);
  }
}
/** Too weak for more: a long breath, and its eyes stay with you. */
function* restsAfter(l, curled) {
  yield 300;
  yield* l.move("sigh");
  l.watchYou();
  yield 1800;
  if (curled) l.rig.sleeps = true;
}
