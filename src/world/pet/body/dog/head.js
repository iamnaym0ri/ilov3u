// A dog's head. Everything on it has a place in depth: [x, y, z], z towards you when it looks at you. So a snout really comes out of
// a face, goes round with it and shows in the outline, and a nose that goes up takes its chin along.
//
// What a breed says (breeds.js, `head`):
//   skull  half its outline as seen from the front, from the top to the chin: [x, y, depth on the far side, on the near side, 1: sharp]
//   ball   [half width, half height, depth] of what its markings and its eyes lie on
//   snout  { base: [y, z, r]: where it grows out of the face; pads: [x, y, z, r]: its two round cheeks; tip: [y, z, r]: under the nose;
//            chin: [y, z, r], nose: how big, grin: how far its mouth is open when it's only content }
//   eyes   { at: [x, y], shape, size, iris, glow, lash }, marks: what's painted on it, brows, blush
import { RAD, clamp, cloud, curve, fill, hull, ink, made, mix, oval, path, pen, ribbon, soft, tufts } from "./shapes.js";
import { crownTuft } from "../tufts.js";

const EYES = {
  round: "M-4.3.2C-4.300-3.300-2.300-5.200 0-5.200 2.500-5.200 4.400-3.200 4.400.1 4.400 3.300 2.500 5.100 0 5.100-2.500 5.100-4.300 3.400-4.300.2Z",
  // (Its outer corner is the right one: up it's sharp, down it's kind.)
  keen: "M-4.4.7C-4.200-2.500-2.100-4.900.8-4.900 3.300-4.900 4.700-3.600 5-1.600 5.100 2.200 3 5 .1 5-2.300 5-4.200 3.400-4.400.7Z",
  kind: "M-4.200-.8C-3.800-3.600-1.900-5.100.4-5 3-4.900 4.700-2.500 4.900.9 4.300 3.700 2.600 5 .2 5-2.600 5-4.400 2.600-4.200-.8Z",
};
const NOSE = "M-3.500-1.500C-2.200-2.700 2.200-2.700 3.500-1.500 4.400-.4 2.600 2.500 0 2.700-2.600 2.500-4.400-.4-3.500-1.500Z";

/** How the head is turned: a place on it on the page. */
function lens(b, H) {
  const h = b.head;
  const deg = clamp(h.yaw, -1.3, 1.3) * b.turnHead * (H.turn ?? 38);
  const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD);
  const up = clamp(h.pitch, -1.5, 1.5) * 13 * RAD;
  const pc = Math.cos(up), ps = Math.sin(up);
  const at = (x, y, z) => {
    const deep = z * c - x * s;
    return [x * c + z * s, y * pc - deep * ps, deep];
  };
  return { c, s, at, dir: s < 0 ? -1 : 1, side: Math.abs(s), deg };
}

/** The outline of the skull at that angle. */
function skullOf(H, L) {
  const half = H.skull;
  const [w, , d] = H.ball;
  const k = Math.sqrt(L.c * L.c + ((d / w) * L.s) ** 2);
  const one = ([x, y, far = 0, near = 0, sharp], side) => {
    const z = side * L.s > 0 ? far : near;
    return [side * x * k + z * L.s, y, sharp];
  };
  const pts = half.map((p) => one(p, 1));
  for (let i = half.length - 2; i > 0; i--) pts.push(one(half[i], -1));
  return pts;
}

/** A place on the ball of its face, given as seen from the front. */
const onBall = (H, L) => (x, y) => {
  const [w, h, d] = H.ball;
  const deep = d * Math.sqrt(Math.max(0, 1 - (x / w) ** 2 - (y / h) ** 2));
  return L.at(x, y, deep - 1);
};

// ---------- ears ----------
/**
 * One ear as a ribbon that bends: `E.line` [[how far along, outer, inner], …]. `turn`: how it lies, `lag`: how far its tip stays behind.
 */
function earLine(E, x, y, turn, lag, wide, long) {
  const out = [];
  let px = x, py = y, was = 0;
  const n = E.line.length - 1;
  for (let i = 0; i <= n; i++) {
    const [t, a, b] = E.line[i];
    const deg = turn + (E.curl ?? 0) * t + lag * t * (0.5 + 0.5 * t);
    const step = (t - was) * E.long * long;
    px += Math.sin(deg * RAD) * step;
    py -= Math.cos(deg * RAD) * step;
    was = t;
    out.push([px, py, a * wide, b * wide]);
  }
  return out;
}

/** (`deepOf`: how deep in the ground a place would be: hanging ears lie on it.) */
function earsOf(H, E, L, b, deepOf) {
  const h = b.head;
  return [-1, 1].map((side) => {
    const near = side !== L.dir;
    const [x, y, deep] = L.at(E.at[0] * side, E.at[1], E.at[2]);
    // (Which one is the near one changes over softly.)
    const n = soft(-0.3, 0.3, -side * L.s);
    const back = mix(h.ear2, h.ear, n);
    const lag = mix(h.earTip2 ?? 0, h.earTip ?? 0, n);
    const face = clamp(L.s * 3, -1, 1);
    // Standing ones go back and out, hanging ones swing with the head and hang straight down when it's tilted.
    // (On its back they fall away from its face: the upper one along its crown, the lower one out on the ground.)
    const flat = h.flop ? side * mix(48, E.curls ? -14 : -42, soft(-24, 24, -side * h.tilt * L.sign)) + back * 0.06 : 0;
    const turn = E.hangs
      ? mix(side * (180 - E.lean) - L.dir * L.side * (back * 0.55 + (E.fore ?? 0)) + side * L.c * back * 0.5 - clamp(h.tilt, -34, 34) * L.sign * 0.7, flat, h.flop ?? 0)
      : side * (E.lean * mix(1, 0.8, L.side) + (h.droop ?? 0)) - L.dir * L.side * (back * 0.8 + (E.back ?? 0)) + side * L.c * back * 0.75;
    const wide = E.hangs ? mix(1, near ? 1.06 : 0.78, L.side) : mix(1, near ? 1 : 0.86, L.side);
    const long = E.hangs ? 1 - Math.abs(back) * 0.0016 : 1 - clamp(back, 0, 70) * 0.0036;
    const line = earLine(E, x, y, turn, side * lag * (E.hangs ? 1 : 0.8) + (E.hangs ? -face * lag * 0.6 : 0), wide, long);
    // (On the ground they lie on it, and slide out a little.)
    const { s, c } = deepOf;
    for (let i = E.hangs ? 0 : 1; i < line.length; i++) {
      const p = line[i], deep = deepOf(p[0], p[1]) + p[2] * (E.hangs ? 0.7 : 0.5);
      if (deep > 0) (p[0] += (side * c * 0.5 - s) * deep), (p[1] -= (c + side * s * 0.5) * deep);
    }
    // (On a hanging ear the outer edge is the other hand's.)
    const shape = line.map(([px, py, a, c]) => (side > 0 === !E.hangs ? [px, py, c, a] : [px, py, a, c]));
    const over = E.hangs && side * L.s < 0.2;
    return { side, near, over, line: shape, x, y, deep, turn };
  });
}
const earShape = (E, one) => made((ctx) => {
  if (E.curls) for (const [t, r, dx, n] of E.curls) {
    const [x, y] = atOf(one.line, t);
    cloud(ctx, x + dx * one.side, y, r, r, n, t * 70);
  }
  else {
    const pts = ribbon(one.line, { start: E.hangs });
    if (E.fur) furry(pts, E.fur, one);
    curve(ctx, pts, { open: !E.hangs });
    ctx.closePath();
  }
});
const atOf = (line, t) => {
  const f = clamp(t, 0, 1) * (line.length - 1), i = Math.min(line.length - 2, Math.floor(f));
  return [mix(line[i][0], line[i + 1][0], f - i), mix(line[i][1], line[i + 1][1], f - i)];
};
/** Longer hair at the end of a hanging ear. */
function furry(pts, fur, one) {
  const n = one.line.length;
  const [a, tip, b] = [pts[n - 1], pts[n], pts[n + 1]];
  const s = one.side;
  pts.splice(n - 1, 3, a, ...(s > 0 ? tufts(a, tip, 1, fur, 0.1) : tufts(a, tip, 2, fur, 0.2)), [tip[0], tip[1], 1], ...(s > 0 ? tufts(tip, b, 2, fur, -0.2) : tufts(tip, b, 1, fur, -0.1)), b);
}

/** How deep in the ground a place on its head is. */
const groundOf = (H, L, b, top) => {
  const a = b.head.tilt * RAD * L.sign, [c, s] = [Math.cos(a), Math.sin(a)];
  return Object.assign((x, y) => top[1] + (x + H.at[0] * b.turnHead) * s + (y + H.at[1]) * c - 86, { s, c });
};

function earInside(ctx, E, one, c) {
  if (!E.inner) return;
  const line = one.line.map(([x, y, a, b], i) => {
    const t = E.line[i][0];
    const k = E.inner * (t > 0.95 ? 0.4 : 1);
    return [x, y + 1.2, a * k, b * k];
  }).slice(0, -1);
  const [tx, ty] = atOf(one.line, 0.86);
  line.push([tx, ty + 0.6, 0.9, 0.9]);
  ctx.beginPath();
  curve(ctx, ribbon(line), { open: true });
  ctx.closePath();
  fill(ctx, c.inner);
  // It's deep in there: darker where it goes into the head.
  const [bx, by] = one.line[0], [mx, my] = atOf(one.line, 0.42);
  oval(ctx, mix(bx, mx, 0.35), mix(by, my, 0.35), E.line[1][1] * 0.5 * E.inner, E.long * 0.26, one.turn * RAD);
  fill(ctx, c.innerShade ?? c.inner);
}

// ---------- eyes ----------
function eyeOf(ctx, H, x, y, sx, side, b, c, lids) {
  const E = H.eyes, h = b.head;
  const r = (E.size ?? 1) * b.eyes;
  const joy = h.joy ?? 0;
  const shut = clamp(lids, 0, 1);
  const wide = 1 + clamp(-lids, 0, 1) * 0.12; // (wider than wide: it's surprised)
  const ex = side * (E.slant ?? 0) * RAD;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ex);
  ctx.scale(sx * r * side, r * wide);
  const line = c.lash ?? c.ink;
  if (joy > 0.9 || shut > 0.97) {
    // Two bows: up when it's happy, down when it sleeps.
    ctx.beginPath();
    if (joy > 0.9) ctx.moveTo(-4.700, 1.900), ctx.quadraticCurveTo(0.1, -5.900, 4.900, 1.700);
    else ctx.moveTo(-4.500, 0.700), ctx.quadraticCurveTo(0.1, 5, 4.700, 0.500);
    ctx.lineCap = "round";
    ink(ctx, 2.300, line);
    if (E.lash) {
      ctx.beginPath();
      if (joy > 0.9) ctx.moveTo(4.500, 1.200), ctx.lineTo(6.900, 0.200), ctx.moveTo(3.200, -0.900), ctx.lineTo(5.300, -2.600);
      else ctx.moveTo(4.300, 1), ctx.lineTo(6.600, 2.300), ctx.moveTo(2.600, 2.300), ctx.lineTo(4.300, 4.500);
      ink(ctx, 1.500, line);
    }
    ctx.restore();
    return;
  }
  const shape = path(EYES[E.shape ?? "round"]);
  if (E.rim) (ctx.strokeStyle = E.rimColor ?? c.ink), (ctx.lineWidth = E.rim), ctx.stroke(shape);
  ctx.save();
  // What the lids leave of it: the upper one comes down in a soft bow, the lower one goes up when it's glad.
  const cut = mix(-6.4, 4.2, shut), nearly = soft(0.62, 0.97, shut);
  // (Its outer corner hangs a little lower: sleepy or content, never cross. Nearly shut it's the bow of a closed eye already.)
  const hang = 2.6 * Math.sin(Math.PI * Math.min(1, shut * 1.1));
  const a0 = mix(cut + 0.4 - hang * 0.6, -0.2, nearly), a1 = mix(cut + 0.4 + hang, -0.4, nearly), bow = mix(cut - 3 + 4 * soft(0.45, 0.8, shut), 6, nearly);
  if (shut > 0.03 || joy > 0.03) {
    ctx.beginPath();
    ctx.moveTo(-7, shut > 0.03 ? a0 : -8);
    if (shut > 0.03) ctx.quadraticCurveTo(0, bow, 7, a1);
    else ctx.lineTo(7, -8);
    const low = mix(6.600, -3.600, joy);
    if (nearly > 0) ctx.lineTo(7, a1 + 9 * (1 - nearly)), ctx.quadraticCurveTo(0, bow + 9 * (1 - nearly), -7, a0 + 9 * (1 - nearly));
    else if (joy > 0.03) ctx.lineTo(7, low + 4.500 * joy + 1), ctx.quadraticCurveTo(0, low - 2.500 * joy, -7, low + 4.500 * joy + 1);
    else ctx.lineTo(7, 8), ctx.lineTo(-7, 8);
    ctx.clip();
  }
  ctx.clip(shape);
  ctx.fillStyle = E.white ?? "#2b0f1a";
  ctx.fillRect(-7, -7, 14, 14);
  const gx = (h.gx * side) / sx, gy = h.gy;
  // The iris: dark above, where the lid throws its shadow, a glow below.
  if (E.edge) oval(ctx, gx * 0.9 - 0.1, gy * 0.8 + 0.1, 4.300, 4.900), fill(ctx, E.edge);
  oval(ctx, gx * 0.9 - 0.1, gy * 0.8 + 0.900, 3.500, 3.900);
  fill(ctx, E.iris);
  oval(ctx, gx * 0.9 - 0.1, gy * 0.8 + 2.600, 2.700, 2.100);
  fill(ctx, E.glow);
  const pupil = E.pupil ?? 1;
  oval(ctx, gx * 1.05 - 0.1, gy * 0.9 + 0.1, 2.500 * pupil, 3.100 * pupil);
  fill(ctx, "#220a13");
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.ellipse(gx * 0.55 - 1.350 * side, gy * 0.5 - 1.900, 1.750, 1.850, 0, 0, 6.28319);
  ctx.ellipse(gx * 0.55 + 1.700 * side, gy * 0.5 + 1.900, 0.800, 0.800, 0, 0, 6.28319);
  ctx.fill();
  ctx.restore();
  // The upper lid is the thickest line of the face.
  ctx.beginPath();
  if (shut > 0.03) {
    // (From one corner of the eye to the other, as far as it's open there.)
    const at = (x) => { const u = (x + 7) / 14; return a0 * (1 - u) * (1 - u) + 2 * u * (1 - u) * bow + a1 * u * u; };
    const x = 4.500 * Math.max(mix(0.8, 1, nearly), Math.sqrt(Math.max(0, 1 - (clamp(cut, -5, 5) / 5.200) ** 2)));
    ctx.moveTo(-x, Math.max(at(-x), -3.600));
    ctx.quadraticCurveTo(0, 2 * at(0) - Math.max(at(x), -3.600), x + 0.3, Math.max(at(x), -3.600));
  } else if ((E.shape ?? "round") === "keen") ctx.moveTo(-4, -1.500), ctx.bezierCurveTo(-3, -3.900, -1.300, -4.900, 0.800, -4.900), ctx.bezierCurveTo(3.100, -4.900, 4.600, -3.900, 5.500, -2.100);
  else ctx.moveTo(-3.900, -2.100), ctx.bezierCurveTo(-2.900, -4.500, -1.500, -5.200, 0.100, -5.200), ctx.bezierCurveTo(2.100, -5.200, 3.700, -4.100, 4.500, -1.700);
  ctx.lineCap = "round";
  ink(ctx, mix(1.400, 2.300, nearly), line);
  if (E.lash) {
    ctx.beginPath();
    const y0 = mix(-2.600, 3, shut);
    ctx.moveTo(4.200, y0);
    ctx.lineTo(6.700, y0 - mix(1.900, -1.200, shut));
    ctx.moveTo(3.200, y0 - 1.500 * (1 - shut));
    ctx.lineTo(5.200, y0 - mix(4.200, -2.300, shut));
    ink(ctx, 1.400, line);
  }
  ctx.restore();
}

// ---------- the snout ----------
/** Short and soft: two round cheeks, a nose on top, a small chin under them. */
function snoutOf(H, L, b) {
  const S = H.snout, h = b.head;
  const open = b.holds ? 0.5 : clamp(Math.max(h.jaw, (S.grin ?? 0) * (h.grin ?? 1)), 0, 1.4);
  const up = (h.snout ?? 0) * 0.8 + open * 0.9; // (sniffing and yawning its nose goes up)
  const ball = (x, y, z, r) => {
    const q = L.at(x, y, z);
    return [q[0], q[1], r];
  };
  const base = ball(0, ...S.base), tip = ball(0, S.tip[0] - up, S.tip[1], S.tip[2]);
  const puff = 1 + (h.puff ?? 0) * 0.14;
  const [px, py, pz, pr] = S.pads;
  const pads = [-1, 1].map((side) => ball(px * side, py - up * 0.8 + (h.flap ?? 0) * side * 1.4, pz, pr * puff));
  // The jaw turns round its joint, far back under the eyes.
  const C = S.chin;
  const swing = open * 34 * RAD;
  const joint = [py - 1, pz - 13];
  const jaw = (y, z) => {
    const [dy, dz] = [y - joint[0], z - joint[1]];
    return L.at(0, joint[0] + dy * Math.cos(swing) + dz * Math.sin(swing), joint[1] + dz * Math.cos(swing) - dy * Math.sin(swing));
  };
  const [jb, jt] = [jaw(C[0] - 1, C[1] - 7), jaw(C[0], C[1])];
  return { base, tip, pads, open, up, jaw: { from: [jb[0], jb[1], C[2] * 1.05], to: [jt[0], jt[1], C[2]] }, nose: L.at(0, S.tip[0] - up - S.tip[2] * 0.3, S.tip[1] + S.tip[2] * 0.75), S };
}
/** Their outlines. */
function snoutShape(m) {
  m.shape = made((p) => {
    hull(p, m.base, m.tip);
    for (const pad of m.pads) hull(p, pad, m.tip), hull(p, pad, m.base);
  });
  m.jaw.shape = made((p) => hull(p, m.jaw.from, m.jaw.to));
  return m;
}

/** What's in an open mouth: dark, a tongue; over it the snout is drawn. */
function insideMouth(ctx, m) {
  const { from, to } = m.jaw;
  const [a, z] = m.pads;
  ctx.save();
  ctx.beginPath();
  hull(ctx, [from[0], from[1] - 1, from[2] * 0.7], [to[0], to[1] - 1.3, to[2] * 0.78]);
  for (const pad of [a, z]) hull(ctx, [mix(pad[0], m.tip[0], 0.25), pad[1] + 0.6, pad[2] * 0.72], [to[0], to[1] - 1.3, to[2] * 0.78]);
  fill(ctx, "#7d1a33");
  ctx.clip();
  oval(ctx, to[0], to[1] - 0.2, to[2] * 0.86, to[2] * 0.74 + m.open * 1.2);
  fill(ctx, "#f4808f");
  ctx.restore();
}
const licks = (b) => (b.head.licks ?? 0) > 0.3;
function tongueOf(ctx, m, L, b) {
  const out = b.head.tongue ?? 0;
  if (out < 0.05) return;
  const [x, y, r] = m.jaw.to;
  if (!licks(b)) {
    if (m.open < 0.15) return;
    // Hanging over its lip, a little to the side it's looking to.
    const w = r * 0.62 * Math.min(1, m.open * 3), long = 1.500 + 7.500 * out, sway = b.head.tongueSway ?? 0;
    const tx = x + L.dir * 0.600, ty = y - 0.600;
    ctx.beginPath();
    ctx.moveTo(tx - w, ty - 1.500);
    ctx.bezierCurveTo(tx - w * 1.150, ty + long * 0.5, tx - w * 1.100 + sway, ty + long, tx + sway, ty + long);
    ctx.bezierCurveTo(tx + w * 1.100 + sway, ty + long, tx + w * 1.150, ty + long * 0.5, tx + w, ty - 1.500);
    ctx.closePath();
    fill(ctx, "#f58a9b");
    ink(ctx, 1.500, "#8f2440");
    ctx.beginPath();
    ctx.moveTo(tx, ty - 0.500);
    ctx.quadraticCurveTo(tx + sway * 0.3, ty + long * 0.4, tx + sway * 0.6, ty + long * 0.62);
    ink(ctx, 1.100, "#d95a74");
  } else {
    // Up and over its nose, or once round its lip.
    const [nx, ny] = m.nose, to = clamp(out, 0, 1.4);
    const side = b.head.lickTo ?? 0;
    const px = mix(m.tip[0], nx, 0.6) + side * 4 * L.dir, py = (m.pads[0][1] + m.pads[1][1]) / 2 + m.pads[0][2] * 0.5;
    // (Round at its tip, broad where it comes out, and it leans to the side it's cleaning.)
    const high = 1 + to * 6.200, w = 2.900 * Math.min(1, 0.5 + to * 0.6), tx = px + side * (1.500 + high * 0.3);
    ctx.beginPath();
    ctx.moveTo(px - w, py + 1);
    ctx.bezierCurveTo(px - w * 1.150, py - high * 0.5, tx - w * 1.150, py - high * 1.040, tx, py - high);
    ctx.bezierCurveTo(tx + w * 1.150, py - high * 0.960, px + w * 1.150, py - high * 0.4, px + w, py + 1);
    ctx.quadraticCurveTo(px, py + 2.400, px - w, py + 1);
    ctx.closePath();
    fill(ctx, "#f58a9b");
    ink(ctx, 1.200, "#a93450");
    ctx.beginPath();
    ctx.moveTo(px, py + 0.6);
    ctx.quadraticCurveTo(mix(px, tx, 0.3), py - high * 0.3, mix(px, tx, 0.6), py - high * 0.56);
    ink(ctx, 0.900, "#d95a74");
  }
}

/** Nose, lips: a small w, its corners up when all is well. */
function lipsOf(ctx, H, m, L, b, c, fine) {
  const S = m.S, h = b.head;
  const [nx, ny] = m.nose;
  const line = c.lips ?? c.ink;
  const glad = clamp((h.joy ?? 0) * 0.5 + 0.5 + (h.smile ?? 0.25) * 0.5 - h.sad * 2, -1, 1);
  const [px, py, pz, pr] = S.pads;
  const y0 = py - m.up * 0.8, n = S.nose ?? 1;
  ctx.lineCap = ctx.lineJoin = "round";
  const mid = L.at(0, y0 + pr * 0.34, pz + pr * 0.78);
  ctx.beginPath();
  ctx.moveTo(nx, ny + 1.6 * n);
  ctx.lineTo(mid[0], mid[1]);
  for (const side of [-1, 1]) {
    const flap = (h.flap ?? 0) * side * 1.4;
    // Along the lower edge of each cheek and up at its end.
    const a = L.at(side * px * 0.62, y0 + pr * 1.12 + flap, pz + pr * 0.66);
    const z = L.at(side * (px + pr * 0.34), y0 + pr * (1.02 - 0.12 * glad) + flap, pz + pr * 0.42);
    const e = L.at(side * (px + pr * (0.86 + 0.06 * glad)), y0 + pr * (0.62 - 0.52 * glad) + flap, pz + pr * 0.02);
    ctx.moveTo(mid[0], mid[1]);
    ctx.bezierCurveTo(a[0], a[1], z[0], z[1], e[0], e[1]);
  }
  ink(ctx, fine ? 1.9 : 1.6, line);
  if (S.dots && !fine) {
    ctx.beginPath();
    for (const side of [-1, 1]) {
      if (side * L.s > 0.3) continue;
      for (const [dx, dy] of [[0.1, -0.12], [0.42, 0.06], [0.16, 0.24]]) {
        const p = L.at(side * (px + pr * dx), y0 + pr * dy, pz + pr * 0.8);
        ctx.moveTo(p[0] + 0.42, p[1]);
        ctx.arc(p[0], p[1], 0.42, 0, 6.28319);
      }
    }
    fill(ctx, c.line);
  }
  // The nose: wet.
  const sx = mix(1, L.c, 0.55) * n;
  ctx.save();
  ctx.translate(nx, ny);
  ctx.rotate(L.s * 0.12);
  ctx.scale(sx * (1 + (h.flare ?? 0) * 0.1), n);
  ctx.fillStyle = c.nose;
  ctx.fill(path(NOSE));
  ctx.beginPath();
  ctx.ellipse(-1.100, -1.150, 1.350, 0.620, -0.12, 0, 6.28319);
  ctx.fillStyle = "rgba(255,255,255,.72)";
  ctx.fill();
  if (!fine) {
    ctx.beginPath();
    ctx.ellipse(1.700, 0.700, 0.600, 0.330, -0.6, 0, 6.28319);
    ctx.fillStyle = "rgba(255,255,255,.22)";
    ctx.fill();
  }
  ctx.restore();
}

/**
 * The head, on top of its neck at `top`. `c`: its colours at the moment. Gives back where its mouth is (for a ball, a bag).
 */
export function headOf(ctx, breed, b, c, top) {
  const H = breed.head, E = breed.ears, h = b.head;
  const L = lens(b, H);
  L.sign = b.turnHead < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(top[0], top[1]);
  ctx.rotate(h.tilt * RAD * L.sign);
  ctx.translate(H.at[0] * b.turnHead, H.at[1]);
  ctx.lineCap = ctx.lineJoin = "round";
  const fine = pen.k < 1;
  const spot = onBall(H, L);
  const skull = new Path2D();
  curve(skull, skullOf(H, L));
  const deep = groundOf(H, L, b, top), ears = earsOf(H, E, L, b, deep);
  const m = snoutShape(snoutOf(H, L, b));
  const how = { ctx, L, b, c, spot, H, fine, pen };

  // --- one dark outline round all of it
  const OUT = 4;
  for (const one of ears) {
    one.shape = earShape(E, one);
    ink(ctx, OUT, c.ink, one.shape);
  }
  H.behind?.(how, true);
  if (b.rough && !H.top) crownTuft(ctx, { top: -H.ball[1], k: L.s || L.sign, much: b.rough, color: c.head ?? c.coat, ink: c.ink, width: OUT * 0.9 * pen.k });
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = OUT * pen.k;
  ctx.stroke(skull);
  ink(ctx, OUT, c.ink, m.jaw.shape);
  ink(ctx, OUT, c.ink, m.shape);
  H.top?.(how, "ink");

  // --- the ears that are behind it
  const earFill = (one) => {
    fill(ctx, one.near ? c.ear : c.earFar, one.shape);
    if (!E.hangs) earInside(ctx, E, one, c);
    if (one.near && !E.curls && !fine) {
      // Light on the edge that looks to the top left.
      const edge = one.line.map(([x, y, a]) => [x - a * 0.66, y]);
      ctx.beginPath();
      curve(ctx, edge.slice(E.hangs ? 1 : 0, -1), { open: true });
      ctx.globalAlpha = 0.6;
      ink(ctx, 1.5, c.earHi ?? c.hi);
      ctx.globalAlpha = 1;
    }
  };
  for (const one of ears) if (!one.over) earFill(one), E.paint?.(how, one);
  H.behind?.(how, false);

  // --- the skull and what's painted on it
  ctx.fillStyle = c.head ?? c.coat;
  ctx.fill(skull);
  ctx.save();
  ctx.clip(skull);
  H.marks?.(how);
  // Its shadow side is low and to the right; the light comes from the top left and goes round the crown.
  if (!fine) {
    const [w, h] = H.ball;
    ctx.beginPath();
    ctx.ellipse(L.s * 3, 0, w * 1.5, h * 1.6, 0, 0, 6.28319);
    ctx.ellipse(-w * 0.13 + L.s * 3, -h * 0.13, w * 1.02, h * 1.07, 0, 0, 6.28319, true);
    ctx.globalAlpha = 0.3;
    fill(ctx, c.headShade ?? c.shade);
    ctx.globalAlpha = 1;
  }
  crescent(ctx, H, L, c);
  ctx.restore();

  if (H.fur && !fine) {
    // A few strokes of fur on its cheek.
    ctx.beginPath();
    for (const side of [-1, 1])
      for (const [x, y, dx, dy] of H.fur) {
        const [a, z] = [spot(x * side, y), spot((x + dx) * side, y + dy)];
        if (a[2] < 3) continue;
        ctx.moveTo(a[0], a[1]);
        ctx.quadraticCurveTo(mix(a[0], z[0], 0.7), a[1] + dy * 0.2, z[0], z[1]);
      }
    ink(ctx, 1.1, c.furLine ?? c.line);
  }

  // --- the face
  if (H.blush !== 0)
    for (const side of [-1, 1]) {
      const [x, y, deep] = spot((H.blush ?? 14.500) * side, H.blushY ?? 6.500);
      const k = clamp(deep / 9, 0, 1);
      if (k < 0.1) continue;
      oval(ctx, x, y, 3.300 * mix(0.5, 1, k), 2);
      ctx.globalAlpha = (0.42 - 0.3 * b.dull) * k;
      fill(ctx, "#f0707c");
      ctx.globalAlpha = 1;
    }
  const lidOf = (side) => (h.wink ? (side === -L.dir ? Math.min(h.lids, 1 - h.wink) : h.lids) : h.lids);
  const looks = [-1, 1].map((side) => {
    const [ex, ey, ez] = H.eyes.at;
    const p = L.at(ex * side, ey, ez);
    // (Its face isn't flat: each eye looks a little outwards.)
    const sx = Math.cos((L.deg + side * (H.eyes.out ?? 12)) * RAD);
    return { side, p, sx: clamp(sx * 1.06, 0.3, 1) };
  });
  for (const { side, p, sx } of looks) if (sx > 0.32) eyeOf(ctx, H, p[0], p[1], sx, side, b, c, lidOf(side));
  H.brows?.(how, looks);
  browsOf(ctx, H, looks, b, c);

  // --- the snout
  fill(ctx, c.chin ?? c.muzzleShade ?? c.muzzle, m.jaw.shape);
  if (m.open > 0.1) insideMouth(ctx, m);
  if (b.holds) {
    // What it carries lies on its lower jaw, its cheeks over it.
    const [tx, ty] = m.jaw.to;
    const x = mix(m.tip[0], tx, 0.5) + L.dir * 1, y = mix(m.pads[0][1] + m.pads[0][2] * 0.7, ty, 0.5) + 1.6;
    // (What's `long` stands on the ground when its head is low.)
    const under = b.holds.long ? Math.max(0, deep(x, y + b.holds.long)) : 0;
    b.holds(ctx, x, y - under, L.dir, b.tag);
  } else if (!licks(b)) tongueOf(ctx, m, L, b);
  // (It stands out from the face: a little shade under it.)
  if (!fine) {
    ctx.translate(-0.9, 1);
    ctx.globalAlpha = 0.45;
    fill(ctx, c.muzzleShade ?? c.shade, m.shape);
    ctx.translate(0.9, -1);
    ctx.globalAlpha = 1;
  }
  fill(ctx, c.muzzle, m.shape);
  H.onSnout?.(how, m);
  lipsOf(ctx, H, m, L, b, c, fine);
  if (licks(b)) tongueOf(ctx, m, L, b);

  // --- the ears that hang over it, its topknot
  for (const one of ears) if (one.over) {
    earFill(one);
    ink(ctx, 1.700, c.line, one.shape);
    E.paint?.(how, one);
  }
  H.top?.(how, "fill");
  ctx.restore();
}

/** Where the ends of it are on the sheet at that moment: its nose, its chin, both ears (reach.js and the tests measure with it). */
export function headEnds(breed, b, top) {
  const H = breed.head, L = lens(b, H);
  L.sign = b.turnHead < 0 ? -1 : 1;
  const a = b.head.tilt * RAD * L.sign, [c, s] = [Math.cos(a), Math.sin(a)];
  const put = ([x, y]) => ((x += H.at[0] * b.turnHead), (y += H.at[1]), [top[0] + x * c - y * s, top[1] + x * s + y * c]);
  const m = snoutOf(H, L, b), ears = earsOf(H, breed.ears, L, b, groundOf(H, L, b, top));
  return { nose: put(m.nose), chin: put(m.jaw.to), eye: put(L.at(-H.eyes.at[0], H.eyes.at[1], H.eyes.at[2])), ear: put(ears[0].line.at(-1)), ear2: put(ears[1].line.at(-1)) };
}

/** The light on its crown: a crescent, top left. */
function crescent(ctx, H, L, c) {
  const [w, h] = H.ball;
  const [x, y] = [-L.s * 2.4, 0.4];
  const at = (deg, k) => [x + Math.cos(deg * RAD) * w * 0.86 * k, y - Math.sin(deg * RAD) * h * 0.86 * k];
  ctx.beginPath();
  curve(ctx, [[...at(160, 0.98), 1], at(148, 1), at(132, 1.01), at(116, 1), [...at(100, 0.98), 1], at(116, 0.87), at(132, 0.83), at(148, 0.87)]);
  ctx.globalAlpha = 0.75;
  fill(ctx, c.hi);
  ctx.globalAlpha = 1;
}

/** Its brows: hardly there, until it wants something, or is sad. */
function browsOf(ctx, H, looks, b, c) {
  const h = b.head;
  const up = clamp(Math.max(h.sad * 1.1, h.brow ?? 0), -1, 1.2);
  if (Math.abs(up) < 0.06 || H.brows === null) return;
  ctx.beginPath();
  for (const { side, p, sx } of looks) {
    const y = p[1] - 6.900 * (H.eyes.size ?? 1) * b.eyes;
    ctx.moveTo(p[0] + side * 4.200 * sx, y + 0.8 + 0.3 * up);
    ctx.quadraticCurveTo(p[0] + side * 0.600 * sx, y - 1 - 0.900 * up, p[0] - side * 3 * sx, y - 0.300 - 2.600 * up);
  }
  ctx.globalAlpha = Math.min(1, Math.abs(up) * 1.5);
  ink(ctx, 2, c.line);
  ctx.globalAlpha = 1;
}

