// What comes to see it when nothing else happens: a butterfly, with hearts for wings. It flutters in from the side, all round its
// head, sits down on its nose (nobody breathes now), or on top of its head, where it can't see it, or gets away just in time.
// And what it dreams of, in a small cloud over its head. Both obey nothing but themselves; things.js draws them.
import { clamp } from "../body/bones.js";
import { MIDDLE } from "../body/turn.js";
import { headEnds } from "../body/dog/head.js";

const GROUND = 86.9;
/** A place on its head, on the screen: the tip of its "nose", its "crown". */
export function onHead(l, place) {
  const b = l.rig.bones(), H = l.breed.head, way = b.turnHead;
  const [hx, y] = b.head.at, x = b.turned ? b.turned.bow.put([hx, y])[0] : MIDDLE + (hx - MIDDLE) * b.turn;
  let at;
  if (place === "crown") at = [x + (H.at[0] - b.head.tilt * 0.3) * way, y + H.at[1] - (H.ball?.[1] ?? H.r * 0.84) - 0.6];
  else if (l.cat) at = [x + (H.at[0] + 12) * way, y + H.at[1] + 5];
  else at = headEnds(l.breed, b, [x, y]).nose.map((v, i) => v + (i ? -0.6 : 2 * way));
  return { x: l.x + (at[0] - MIDDLE) * l.scale, y: l.y - (GROUND - at[1]) * l.scale };
}

/** Every frame: it flies where it wants to go, a little up with every stroke, never straight. */
export function flutters(l, dt) {
  const f = l.toys.fly;
  if (!f) return;
  f.t += dt;
  f.size += ((f.on === "nose" ? 0.8 : 1) - f.size) * (1 - Math.exp(-dt * 9));
  if (f.on) {
    const at = onHead(l, f.on), k = 1 - Math.exp(-dt * 26);
    (f.x += (at.x - f.x) * k), (f.y += (at.y - f.y) * k), (f.lean += (0 - f.lean) * k);
    f.vx = f.vy = 0;
    return;
  }
  if (!f.want) f.to = { x: f.x + f.off * 160, y: -90 };
  const [dx, dy] = [f.to.x - f.x, f.to.y - f.y], far = Math.hypot(dx, dy) || 1;
  const pace = Math.min(f.want ? 120 : 190, far * 3.4);
  const k = 1 - Math.exp(-dt * 4.2);
  f.vx += ((dx / far) * pace - f.vx) * k;
  f.vy += ((dy / far) * pace - f.vy) * k;
  const loose = clamp(far / 26, 0.12, 1);
  f.x += (f.vx + Math.sin(f.t * 5.1) * 34 * loose) * dt;
  f.y += (f.vy + (Math.sin(f.t * 8.7) * 58 + Math.sin(f.t * 3.3) * 22) * loose) * dt;
  f.lean += (clamp(f.vx * 0.16, -24, 24) - f.lean) * k;
  if (!f.want && (f.y < -30 || f.x < -30 || f.x > l.room.width + 30)) delete l.toys.fly;
}

export function* butterfly(l, { rnd, pick }) {
  const { rig, scale: u } = l, { width } = l.room;
  yield* l.pose("sit");
  const side = l.x < width / 2 ? 1 : -1;
  const f = (l.toys.fly = { x: side > 0 ? width + 18 : -18, y: l.y - rnd(120, 200) * u, vx: 0, vy: 0, t: rnd(0, 9), lean: 0, size: 0.6, off: side, want: 1, on: null, to: { x: l.x, y: l.y - 130 * u }, kind: Math.random() < 0.5 ? "rose" : "lilac" });
  /** It goes there, and the pet's eyes go with it. (`dx`, `up`: from the pet, in its own units.) */
  function* goes(dx, up, near = 16, most = 3.4) {
    const until = l.time + most;
    do {
      f.to = { x: clamp(l.x + dx * u, 12, width - 12), y: l.y - up * u };
      l.watch(f.x, f.y);
      yield 45;
    } while (Math.hypot(f.to.x - f.x, f.to.y - f.y) > near && l.time < until);
  }
  function* lands(place) {
    const until = l.time + 2.4;
    let far = 99;
    while (far > 5 && l.time < until) {
      f.to = onHead(l, place);
      far = Math.hypot(f.to.x - f.x, f.to.y - f.y);
      if (place === "nose") l.watch(f.x, f.y);
      yield 30;
    }
    f.on = place;
  }
  const off = () => ((f.on = null), (f.want = 0), (f.vy = -230), (f.vx = side * 90));
  try {
    yield* goes(side * 80, 104);
    rig.notice?.("call", { zone: "head", x: 0.6, y: 0.5 });
    if (side !== l.dir && l.fits("sit", l.x, side)) l.turn(side);
    if (!l.cat) l.wag(0.35);
    yield* goes(side * 34, 112);
    yield* goes(side * -22, 100, 20);
    yield* goes(side * 46, 78);
    l.wag(0);
    const what = pick([["nose", l.cat ? 3 : 5], ["crown", 3], ["miss", 3]]);
    if (what === "nose") {
      yield* lands("nose");
      // Don't. Move. Now.
      rig.lookAt({ x: 0.5, y: -0.5 });
      yield rnd(1300, 2100);
      rig.doMove(l.cat ? "doubt" : "snort");
      yield l.cat ? 260 : 600;
      off();
    } else if (what === "crown") {
      yield* lands("crown");
      // Where is it now?
      rig.lookAt({ x: 0.1, y: 1 });
      yield 700;
      yield* l.move("look");
      yield* l.move("doubt");
      yield 300;
      yield* l.move("twitch");
      off();
      yield 220;
    } else {
      if (l.cat) rig.hunt = true;
      for (let i = 0; i < 2; i++) {
        yield* goes(l.dir * 40, 50 + i * 12, 10, 1.6);
        rig.doMove(l.cat ? "swat" : "snap");
        yield 130;
        (f.vy = -260), (f.vx = l.dir * 70);
        f.to = { x: l.x + l.dir * 60 * u, y: l.y - 120 * u };
        for (let k = 0; k < 9; k++) (l.watch(f.x, f.y), yield 45);
      }
      rig.hunt = false;
      off();
    }
    for (let i = 0; i < 34 && l.toys.fly === f; i++) (l.watch(f.x, f.y), yield 45);
    rig.lookAt(null);
    if (l.cat) yield* l.move(what === "miss" ? "bib" : "slowBlink");
    else {
      l.wag(0.6);
      yield* l.move("tilt");
      l.wag(0);
    }
    yield 400;
  } finally {
    // (Whatever has come up: it flies off by itself.)
    f.on = null;
    f.want = 0;
    if (l.cat) rig.hunt = false;
  }
}

/** Every frame: the cloud stays over its head while it dreams. */
export function dreams(l, dt) {
  const d = l.toys.dream;
  if (!d) return;
  const at = onHead(l, "crown"), k = d.size < 0.1 ? 1 : 1 - Math.exp(-dt * 5);
  d.x += (at.x - d.x) * k;
  d.y += (at.y - d.y) * k;
  d.size += (d.want - d.size) * (1 - Math.exp(-dt * (d.want ? 7 : 11)));
  if (!d.want && d.size < 0.04) delete l.toys.dream;
}
/** What it runs after, in there. */
export function* dreaming(l, script, pick) {
  const at = onHead(l, "crown");
  // (Over the room, not out of it.)
  const d = (l.toys.dream = { ...at, size: 0, want: 1, way: at.x > l.room.width - 74 ? -1 : at.x < 74 ? 1 : l.dir, kind: pick(l.cat ? [["fish", 4], ["heart", 2], ["mouse", 3]] : [["bone", 4], ["heart", 2], ["ball", 3]]) });
  try {
    yield 700;
    yield* script;
    yield 900;
  } finally {
    d.want = 0;
  }
}
