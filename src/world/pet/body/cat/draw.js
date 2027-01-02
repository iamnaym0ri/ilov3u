// Puts the bones of a moment (rig.js) on a canvas: the cat's body, its legs, its tail, its collar; its head is face.js, what's on
// its coat breeds.js. One canvas for the whole pet, so the page has one thing to move. No state in here.
//
// Turning round isn't a mirror: seen from above its back is a bow (turn.js), its chest is round before its hips are, and halfway it
// stands there round and short, looking at you. The head is a ball its face lies on, and turns by itself.
import { clamp, mix } from "../bones.js";
import { hangOn } from "../hangOn.js";
import { headOf } from "./face.js";
import { backTufts } from "../tufts.js";
import { INK, dot, dulled, edge, fill, inner, line, pen } from "./pen.js";
import { closed, limb, onPaw, open, pawPoints, smooth, torso, turnedTorso } from "./shapes.js";
import { MIDDLE } from "../turn.js";

export { MIDDLE }; // what it turns round

const colours = new Map();
/** Its colours, greyer by `dull`. */
function coloursOf(breed, dull) {
  let all = colours.get(breed);
  if (!all) colours.set(breed, (all = {}));
  return (all[dull] ??= Object.fromEntries(Object.entries(breed.colors).map(([key, color]) => [key, dulled(color, dull)])));
}

// ---------- legs ----------
/** A leg's outline and its paw's, with everything the painting needs. */
function legOf(breed, key, bone, k) {
  const l = breed.legs[key];
  const [from, joint, wrist, foot] = bone.on ?? [bone.from, bone.joint, bone.wrist, bone.foot].map(([x, y]) => [MIDDLE + (x - MIDDLE) * k, y]);
  const s = bone.size;
  if (s < 0.1) return null;
  const hind = key[0] === "b";
  const seated = hind ? clamp(bone.heel, 0, 1) : 0;
  const [a, b, c] = seated ? l.r.map((v, i) => mix(v, (l.seat ?? [v * 1.08, v * 1.34, v * 1.2])[i], seated)) : l.r;
  const thin = mix(1, s, 0.6);
  const S = smooth([[...from, a * thin], [...joint, b * s], [...wrist, c * s]], 4, 3);
  const shape = limb(S, { end: 0.5, start: 0.8 });
  const paw = { at: foot, deg: bone.paw, k, size: (breed.paw ?? 1) * s, long: hind ? Math.max(0.3, bone.heel) : 0 };
  const paws = pawPoints(paw);
  return { l, S, ...shape, hind, k, bone, on: onPaw(paw), path: closed(shape.pts), paw: closed(paws), paws, size: s };
}
/** The lower end of a leg from sample `f` on (between two is fine), its upper edge a soft bow. */
function sock(leg, f, bow = 0.9) {
  const { left, right, S, pts } = leg;
  const n = left.length, at = clamp(f, 0, n - 1.001), i = Math.floor(at), e = at - i;
  const part = (some) => [mix(some[i][0], some[i + 1][0], e), mix(some[i][1], some[i + 1][1], e)];
  const [l, r, [x, y]] = [part(left), part(right), part(S)];
  const [, , , dx, dy] = S[i + 1];
  const path = new Path2D();
  path.moveTo(l[0], l[1]);
  for (let j = i + 1; j < n; j++) path.lineTo(left[j][0], left[j][1]);
  for (let j = n; j < n + 3; j++) path.lineTo(pts[j][0], pts[j][1]);
  for (let j = n - 1; j > i; j--) path.lineTo(right[j][0], right[j][1]);
  path.lineTo(r[0], r[1]);
  path.quadraticCurveTo(x - dx * bow * 2, y - dy * bow * 2, l[0], l[1]);
  path.closePath();
  return path;
}
/** The round of a folded hind leg: its middle, its size, the line over it, the light on it. */
function haunchOf(leg) {
  const s = leg.k < 0 ? -1 : 1, flat = mix(0.72, 1, Math.abs(leg.k));
  const a = leg.S[0], b = leg.S[4]; // (hip and knee, where they are on the page)
  const x = mix(a[0], b[0], 0.55), y = mix(a[1], b[1], 0.5), r = leg.l.r[0] * 1.02;
  const round = (angle, far) => [x + Math.cos(angle) * r * far * flat * s, y + Math.sin(angle) * r * far];
  const ring = (from2, to, far = 1, path = new Path2D()) => {
    for (let i = 0; i <= 10; i++) path[i ? "lineTo" : "moveTo"](...round(mix(from2, to, i / 10), far));
    return path;
  };
  const light = ring(-2.35, -1.25, 0.84);
  for (let i = 0; i <= 8; i++) light.lineTo(...round(mix(-1.25, -2.35, i / 8), 0.84 - 0.13 * Math.sin((i / 8) * 3.1416)));
  const path = new Path2D();
  path.ellipse(x, y, r * flat, r, 0, 0, 6.2832);
  return { x, y, r, round, path, edge: ring(-2.5, 0.75), light };
}
function legInk(ctx, leg) {
  edge(ctx, leg.path);
  edge(ctx, leg.paw);
}
function legFill(ctx, breed, leg, c, near, sit) {
  const { l, hind, on, bone } = leg;
  const all = ctx.globalAlpha; // (it may be on its way behind the body)
  if (near) {
    // Where it lies over the body: a thin line that begins below its shoulder.
    const lines = new Path2D();
    open(lines, leg.k < 0 ? leg.right : leg.left, 2);
    open(lines, leg.k < 0 ? leg.left : leg.right, hind ? 4 : 3);
    if (hind) ctx.globalAlpha = all * (1 - sit); // (sitting it's the haunch that has the line)
    if (!hind || sit < 1) inner(ctx, lines, c.line);
    ctx.globalAlpha = all;
    inner(ctx, leg.paw, c.line);
  }
  fill(ctx, leg.path, l.skin ? c[l.skin] : c.skin);
  // (Folded under it, a hind leg is one big round haunch.)
  const ham = near && hind && sit > 0.02 ? haunchOf(leg) : null;
  if (near && hind && breed.thigh) {
    ctx.save();
    ctx.clip(ham && sit > 0.3 ? ham.path : leg.path);
    breed.thigh(ctx, { S: leg.S, k: leg.k, c, sit, ham });
    ctx.restore();
  }
  if (ham) {
    ctx.globalAlpha = all * sit;
    line(ctx, ham.edge, c.line, 1.3);
    if (c.shine && !breed.thigh) fill(ctx, ham.light, c.shine);
    ctx.globalAlpha = all;
  }
  const own = l.sock === null ? null : c[l.sock ?? "sock"];
  if (own) {
    // (Sitting on its heels, only the foot is seen of a hind leg.)
    const low = hind ? clamp(bone.heel, 0, 1) : 0;
    if (c.half) fill(ctx, sock(leg, mix(4, 7.2, low)), c.half);
    fill(ctx, sock(leg, mix(l.from ?? 6, 7.9, low)), own);
  }
  fill(ctx, leg.paw, own ?? c.skin);
  // Its shady side, a line along its back.
  const back = leg.k < 0 ? leg.left : leg.right;
  if (near) {
    if (!hind) {
      const n = back.length - 1, dark = new Path2D();
      open(dark, back, 2);
      for (let i = n; i >= 2; i--) {
        const part = 0.62 * Math.sin(((i - 2) / (n - 2)) * 1.5708);
        dark.lineTo(mix(back[i][0], leg.S[i][0], part), mix(back[i][1], leg.S[i][1], part));
      }
      fill(ctx, dark, c.dusk);
    }
  } else {
    // (Turning, the one behind comes into the light, and the other one leaves it.)
    if (bone.on) ctx.globalAlpha = all * clamp(Math.abs(leg.k) * 1.5 - 0.2, 0, 1);
    for (const path of [leg.path, leg.paw]) fill(ctx, path, c.far);
    ctx.globalAlpha = all;
  }
  if (Math.abs(leg.size) < 0.5) return;
  // Toes.
  const f = clamp(1.3 - Math.abs(leg.k) * 1.6, 0, 1);
  const long = hind ? Math.max(0.3, bone.heel) * 1.5 : 0;
  const toes = new Path2D();
  for (const [x, x2, h] of [[mix(4 + long, 1.5, f), mix(4.5 + long, 1.6, f), 2.5], [mix(1.4 + long, -1.5, f), mix(1.8 + long, -1.6, f), 2.1]]) {
    const [a, b] = [on(x, -0.3), on(x2, -h)];
    toes.moveTo(a[0], a[1]);
    toes.lineTo(b[0], b[1]);
  }
  line(ctx, toes, own ? c.toe : c.toe2 ?? c.toe, 1.05);
  // And from below, when it comes up: pink.
  const seen = clamp((Math.abs(bone.paw) - 24) / 22, 0, 1) * clamp((86 - bone.foot[1] - 5) / 5, 0, 1);
  if (seen > 0.05) {
    ctx.globalAlpha = all * seen;
    const put = (x, y, rx, ry) => {
      const [px, py] = on(x, y);
      dot(ctx, px, py, rx, ry, c.bean, (bone.paw * 0.0174533) * (leg.k < 0 ? -1 : 1));
    };
    put(-0.2 + long * 0.4, -1.5, 2.1, 1.25);
    put(3.2 + long, -1.1, 1, 0.8);
    put(5.1 + long, -2.2, 0.95, 0.85);
    ctx.globalAlpha = all;
  }
}

// ---------- the tail ----------
function tailOf(breed, b, k) {
  const T = breed.tail;
  const on = b.turned?.tail ?? b.tail.map(([x, y]) => [MIDDLE + (x - MIDDLE) * k, y]);
  const S = smooth(on.map((p, i) => [...p, T.round[i] * (i ? 1 : 1 - 0.8 * b.under)]), T.per ?? 2, 3);
  const shape = limb(S, { end: T.end ?? 1, start: 0.4 });
  let locks = null;
  if (T.fur) {
    // A plume: locks on both sides, all of them towards its tip.
    const n = S.length, all = shape.pts.length;
    locks = new Array(all).fill(0);
    for (let i = 2; i < n - 1; i++) (locks[i] = T.fur[i % T.fur.length]), (locks[n + 3 + (n - 1 - i) - 1] = -T.fur[(i + 1) % T.fur.length]);
  }
  return { S, ...shape, path: closed(shape.pts, locks) };
}
function tailFill(ctx, breed, tail, c, over) {
  const T = breed.tail;
  const { S, left, right, pts } = tail;
  if (over) inner(ctx, tail.path, c.line);
  fill(ctx, tail.path, c.tail ?? c.skin);
  const n = S.length;
  if (T.rings) {
    const path = new Path2D();
    for (const i of T.rings) {
      const [a, b, p] = [left[i], right[i], S[i]];
      path.moveTo(mix(a[0], p[0], 0.06), mix(a[1], p[1], 0.06));
      path.quadraticCurveTo(p[0] + p[3] * 1.6, p[1] + p[4] * 1.6, mix(b[0], p[0], 0.06), mix(b[1], p[1], 0.06));
    }
    ctx.lineCap = "butt";
    line(ctx, path, c.mark, 2.5 / pen.k);
    ctx.lineCap = "round";
  }
  if (T.tip) {
    const i = T.tipFrom ?? n - 4;
    const path = new Path2D();
    open(path, left, i);
    for (let j = n; j < n + 3; j++) path.lineTo(pts[j][0], pts[j][1]);
    for (let j = n - 1; j >= i; j--) path.lineTo(right[j][0], right[j][1]);
    const [x, y, , dx, dy] = S[i];
    path.quadraticCurveTo(x + dx * 2.4, y + dy * 2.4, left[i][0], left[i][1]);
    if (T.fur) {
      // (Its end as it's drawn, with every lock.)
      ctx.save();
      ctx.clip(tail.path);
      line(ctx, path, c[T.tip], 8 / pen.k);
      fill(ctx, path, c[T.tip]);
      ctx.restore();
    } else fill(ctx, path, c[T.tip]);
  }
  // Shade below, a shine above.
  const low = new Path2D(), high = new Path2D();
  const sides = [left, right];
  const under = (i) => (left[i][1] > right[i][1] ? 0 : 1);
  const side = under(n >> 1);
  open(low, sides[side].map(([x, y], i) => [mix(x, S[i][0], 0.4), mix(y, S[i][1], 0.4)]), 1, n - 1);
  open(high, sides[1 - side].map(([x, y], i) => [mix(x, S[i][0], 0.36), mix(y, S[i][1], 0.36)]), 3, n - 2);
  line(ctx, low, c.dusk, (T.round[3] * 0.75) / pen.k);
  if (c.shine) line(ctx, high, c.shine, 1.1);
}

// ---------- the whole of it ----------
/** Light on its back: a long soft leaf, just below the line. */
function sheen(ctx, at, color, much) {
  if (much < 0.3) return;
  const [a, b, d, e, f] = [at(0.02, 0.56), at(0.16, 0.86), at(0.42, 0.7), at(0.28, 0.6), at(0.12, 0.6)];
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.quadraticCurveTo(b[0], b[1], d[0], d[1]);
  ctx.bezierCurveTo(e[0], e[1], f[0], f[1], a[0], a[1]);
  ctx.globalAlpha = clamp(much * 1.6 - 0.5, 0, 1);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.globalAlpha = 1;
}
// On its side and on its back its tag slides down onto its chest: how far, and how it lies there.
const LIES = { x: -22, y: -2, tilt: -7 };
// Its chin on the ground, it lies on its tag: then that's all under it, never half a name.
const UNDER = { x: 9, y: -11, tilt: 0 };
/** Where its collar goes at this moment; what it looks like is collar.js. `part`: "band", "tag", or both. */
function collarOf(ctx, breed, b, look, map, k, part) {
  const L = b.line;
  const [cx, cy] = map(L[2]);
  const [nx, ny] = map(L[3]);
  const B = breed.band;
  const x = mix(cx, nx, B.at), y = Math.min(mix(cy, ny, B.at) + B.down, 68.8); // (its tag never hangs below the ground)
  const deg = clamp(-(b.upDeg - breed.back[1]) * 0.35 * k, -24, 24) + 8 * k;
  const under = clamp((L[3][1] - 64.8) / 2, 0, 1) * (1 - clamp(b.roll * 1.6, 0, 1));
  hangOn(ctx, { x, y, w: B.w, deg, k, swing: b.tag, pen: pen.k }, look, part, under || clamp(b.roll / 2, 0, 1), under ? UNDER : LIES);
}

/**
 * The whole cat at one moment. `ctx` stands on the sheet (100 by 92, the ground at 86). `look`: { collar: { band, light },
 * tag, dull: 0 to 1, rough: its fur, 0 to 1, holds: what's in its mouth (ctx, x, y, dir) }.
 */
export function drawPet(ctx, breed, bones, look) {
  const b = bones;
  b.dull = Math.round((look.dull ?? 0) * 20) / 20;
  b.rough = look.rough ?? 0;
  b.fine = look.fine;
  pen.k = look.fine ? 0.86 : 1;
  b.holds = look.holds;
  // How far round it is: all of it, or, while it turns, its middle (k), its hips and its chest each for itself.
  const { turned } = b;
  const some = (v) => (Math.abs(v) < 0.04 ? 0.04 * (v < 0 ? -1 : 1) : clamp(v, -1, 1));
  const k = some(b.turn), kh = turned ? some(turned.hips) : k, kc = turned ? some(turned.chest) : k;
  const map = turned ? (p) => turned.bow.put(p) : ([x, y]) => [MIDDLE + (x - MIDDLE) * k, y];
  const c = coloursOf(breed, b.dull);
  pen.ink = c.ink ?? INK;
  ctx.lineCap = ctx.lineJoin = "round";

  const S = smooth(b.line, 3, 4);
  const T = turned ? turnedTorso(S, turned.bow, MIDDLE) : torso(S, k, MIDDLE);
  const body = closed(breed.keep ? breed.keep.map((i) => T.pts[i]) : T.pts, breed.locks?.(b, k) ?? null, k < 0 ? -1 : 1);
  const legs = {};
  for (const key of ["bf", "ff", "bn", "fn"]) legs[key] = legOf(breed, key, b.legs[key], key[0] === "b" ? kh : kc);
  const tail = tailOf(breed, b, k);
  const wrapped = b.wrap > 0.5 && b.roll < 0.5;
  const lying = b.roll > 0.5; // on its side: its legs lie before it, all four towards you
  const sit = b.legs.bn.heel;
  const tuck = clamp(b.tuck, 0, 1);

  // --- behind it: its tail, the legs on the far side
  if (!wrapped) edge(ctx, tail.path), tailFill(ctx, breed, tail, c);
  // (Looking at you both hind legs are behind it, and both front ones before it: from one to the other softly.)
  const hindBack = turned && !lying ? clamp((0.62 - Math.abs(kh)) / 0.3, 0, 1) : 0, farBefore = turned && !lying ? clamp((0.6 - Math.abs(kc)) / 0.3, 0, 1) : 0;
  const behind = lying ? [] : hindBack ? ["bf", "bn", "ff"] : ["bf", "ff"];
  for (const key of behind) if (legs[key]) legInk(ctx, legs[key]);
  for (const key of behind) if (legs[key]) legFill(ctx, breed, legs[key], c, false, key === "bn" ? 0 : sit);
  if (tuck > 0.02 && legs.fn && !lying) legInk(ctx, legs.fn), legFill(ctx, breed, legs.fn, c, false, sit);

  // --- one animal, one line round it
  const before = (lying ? ["bf", "ff", "bn", "fn"] : farBefore ? ["bn", "ff", "fn"] : ["bn", "fn"]).filter((key) => legs[key] && key !== b.front && !(key[0] === "f" && tuck > 0.98));
  if (b.rough) backTufts(ctx, { line: b.line, roll: b.roll, map, k, much: b.rough, color: c.skin, ink: pen.ink, width: 3.6 * pen.k });
  edge(ctx, body);
  const much = (key) => (key === "bn" ? 1 - hindBack : key === "ff" && !lying ? farBefore : 1);
  // (One that's drawn behind as well has its line from there.)
  for (const key of before) if (!(key[0] === "f" && tuck > 0.02) && !(key === "bn" && hindBack) && !(key === "ff" && !lying)) legInk(ctx, legs[key]);
  if (wrapped) edge(ctx, tail.path);
  const ruff = breed.ruff?.(b, map(b.line[3]), kc);
  if (ruff) edge(ctx, ruff.path);
  fill(ctx, body, c.skin);
  ctx.save();
  ctx.clip(body);
  breed.coat?.(ctx, { at: T.at, k, kc, front: turned ? map([MIDDLE + turned.bow.n, T.at(0.8, 0)[1]]) : [MIDDLE, T.at(0.8, 0)[1]], c, roll: b.roll, sit, S });
  const [nx, ny] = map(b.line[3]);
  ctx.translate(-1.3 * k, -2.7);
  line(ctx, body, c.dusk, 6.6 / pen.k);
  ctx.translate(2.4 * k, 4.4);
  if (c.rim) line(ctx, body, c.rim, 1.4);
  ctx.translate(-1.1 * k, -1.7);
  if (c.shine) sheen(ctx, T.at, c.shine, Math.abs(k) * (1 - clamp(b.roll, 0, 1)));
  dot(ctx, nx + 2.5 * k, ny + 5.4, (breed.band.w ?? 13) + 1.5, 7.6, c.dusk); // (under its chin)
  ctx.restore();
  for (const key of before) {
    ctx.globalAlpha = much(key) * (key[0] === "f" && tuck > 0.02 ? 1 - tuck : 1);
    if (ctx.globalAlpha > 0.01) legFill(ctx, breed, legs[key], c, true, sit);
    ctx.globalAlpha = 1;
  }
  if (ruff) inner(ctx, ruff.path, c.line), fill(ctx, ruff.path, c.chest ?? c.light), fill(ctx, ruff.shade, c.dusk), line(ctx, ruff.lines, c.curl ?? c.line, 1);
  if (wrapped) tailFill(ctx, breed, tail, c, true);

  collarOf(ctx, breed, b, look, map, turned ? clamp(turned.chest, -1, 1) : b.turn, b.front ? "band" : null);
  headOf(ctx, breed, b, c, map(b.line[3]));
  if (b.front && legs[b.front]) {
    // The paw before its face, and its name is never behind it.
    legInk(ctx, legs[b.front]);
    legFill(ctx, breed, legs[b.front], c, true, sit);
    collarOf(ctx, breed, b, look, map, turned ? clamp(turned.chest, -1, 1) : b.turn, "tag");
  }
}
