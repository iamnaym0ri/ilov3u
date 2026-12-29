// Puts the bones of a moment (rig.js) on a canvas: one line, flat colours and the eyes of the little ones on the Us page
// (world/me/us/castParts.jsx). One canvas for the whole pet, so the page has one thing to move. No state in here.
//
// Turning round isn't a mirror: every point goes round the middle of the body (`turn` 1 to -1) while its thickness stays, so
// halfway it stands there round and short, looking at you. The head is a ball its face lies on, and turns by itself.
import { RAD, along, clamp, mix, outline, trace } from "./bones.js";

export const INK = "#46152a";
const LINE = 2.3;
/** Small on the screen its lines are a touch finer (drawPet's `fine`). */
export const pen = { k: 1 };
export const MIDDLE = 47; // what it turns round

// ---------- colours ----------
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (c) => `#${c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("")}`;
const dim = new Map();
/** Its coat when nobody looked after it: the same colour, greyer. */
function dulled(color, by) {
  if (!by || color[0] !== "#" || color.length !== 7) return color;
  const key = color + by;
  if (!dim.has(key)) {
    const c = rgb(color);
    const grey = c[0] * 0.35 + c[1] * 0.5 + c[2] * 0.15;
    dim.set(key, hex(c.map((v, i) => mix(v, grey * 0.94 + [6, 3, 4][i], by))));
  }
  return dim.get(key);
}

// ---------- small helpers ----------
const paint = (ctx, pts, fill) => {
  ctx.beginPath();
  trace(ctx, pts);
  ctx.fillStyle = fill;
  ctx.fill();
};
const ink = (ctx, width = LINE, color = INK) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = width * pen.k;
  ctx.stroke();
};
const oval = (ctx, x, y, rx, ry, turn = 0) => {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), turn, 0, 6.2832);
};

/** Both sides of a leg, from where the line may be seen to its end. */
function sides(line, from) {
  const n = line.length;
  const [a, b] = [[], []];
  for (let i = from; i < n; i++) {
    const p = line[Math.max(0, i - 1)], q = line[Math.min(n - 1, i + 1)];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const [dx, dy] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    const [x, y, w] = line[i];
    a.push([x + dy * w, y - dx * w]);
    b.push([x - dy * w, y + dx * w]);
  }
  return [a, b];
}

function leg(ctx, l, bone, c, { near, k, hind, roll }) {
  const w = l.w / 2;
  const s = bone.size;
  if (s < 0.12) return;
  const sx = Math.abs(k) < 0.35 ? 0.35 * (k < 0 ? -1 : 1) : k;
  const { from, joint, wrist } = bone;
  const top = hind ? l.thigh ?? w * 1.75 : w * 1.32;
  const knee = hind ? w * 1.32 : w * 1.04;
  const pts = along([[...from, top * mix(1, s, 0.4)], [...joint, knee * s], [...wrist, w * 0.86 * s]], 3);
  const skin = near ? c.leg ?? c.skin : c.far ?? c.shade;
  const sock = near ? l.sock ?? c.sock : l.sock ?? c.sockFar ?? c.sock;
  // The paw first when the leg stands on it, so its line ends under the leg's.
  const paw = () => {
    ctx.save();
    ctx.translate(wrist[0], wrist[1]);
    ctx.rotate(bone.paw * RAD * Math.sign(sx));
    const long = (hind ? mix(w * 1.62, w * 2.15, bone.heel) : w * 1.62) * s;
    const h = bone.high * s;
    const x0 = -w * 0.95 * s - (hind ? bone.heel * 1.6 : 0);
    ctx.scale(sx, 1);
    ctx.beginPath();
    ctx.moveTo(x0 + 0.5, -w * 0.3);
    ctx.bezierCurveTo(x0 - 0.7, h * 0.75, x0 + 0.3, h, x0 + 2.6, h);
    ctx.lineTo(long - 1.6, h);
    ctx.bezierCurveTo(long + 2.2, h, long + 1.9, -0.6, long - w * 0.72, -w * 0.42);
    ctx.fillStyle = sock ?? c.toe ?? skin;
    ctx.fill();
    ink(ctx, near ? LINE : LINE * 0.94);
    if (Math.abs(k) > 0.5) {
      ctx.beginPath();
      ctx.moveTo(long - 1.3, h - 0.5);
      ctx.lineTo(long - 1.3, h - 2.3);
      ctx.moveTo(long - 4, h - 0.5);
      ctx.lineTo(long - 4, h - 1.9);
      ink(ctx, 1.2);
    }
    ctx.restore();
  };
  paw();
  paint(ctx, outline(pts), skin);
  if (sock && l.high !== 0) {
    // The sock reaches up to `high` of the lower leg.
    const from2 = 6 - Math.round((l.high ?? 0.5) * 3);
    const some = pts.slice(from2);
    if (some.length > 1) paint(ctx, outline(some, { start: false }), sock);
  }
  const [a, b] = sides(pts, hind ? 1 : 2);
  ctx.beginPath();
  // (The line at its back starts later: there the leg is still one with the body.)
  trace(ctx, hind ? a : a, false);
  trace(ctx, b.slice(hind ? 3 : 0), false);
  ink(ctx, near ? LINE : LINE * 0.94);
}

function tailOf(ctx, breed, b, c, map) {
  const T = breed.tail;
  const pts = along(b.tail.map((p, i) => [...map(p), T.round[i]]), 3);
  const fur = T.fur ? (i) => (i % 2 ? T.fur : 0) : null;
  const shape = outline(pts, { fur });
  ctx.beginPath();
  trace(ctx, shape);
  ctx.fillStyle = c.tail ?? c.skin;
  ctx.fill();
  if (T.tip) paint(ctx, outline(pts.slice(T.tipFrom ?? 7), { fur }), dulled(T.tip, b.dull));
  if (T.under) {
    // A light underside.
    const low = pts.map(([x, y, r]) => [x, y, r * 0.5]).slice(3);
    paint(ctx, outline(low.map(([x, y, r], i) => [x + (pts[i + 3][2] - r) * 0.55 * -Math.sign(b.turn), y + (pts[i + 3][2] - r) * 0.5, r])), dulled(T.under, b.dull));
  }
  if (T.rings) {
    ctx.beginPath();
    for (const i of T.rings) {
      const p = pts[i], q = pts[i + 1] ?? pts[i - 1];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const [nx, ny] = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
      ctx.moveTo(p[0] + nx * p[2] * 0.86, p[1] + ny * p[2] * 0.86);
      ctx.lineTo(p[0] - nx * p[2] * 0.86, p[1] - ny * p[2] * 0.86);
    }
    ink(ctx, T.ringWide ?? 2.4, dulled(T.ringFill, b.dull));
  }
  ctx.beginPath();
  trace(ctx, shape);
  ink(ctx);
  if (T.pom) {
    // A ball of curls at its end.
    const [x, y] = pts.at(-1);
    const ball = Array.from({ length: 14 }, (_, i) => [x + Math.cos(i * 0.4488) * T.pom * (i % 2 ? 1.14 : 0.94), y + Math.sin(i * 0.4488) * T.pom * (i % 2 ? 1.14 : 0.94)]);
    paint(ctx, ball, c.skin);
    ink(ctx);
  }
}

/** Places along the back: `at` 0 (hips) to 1 (chest), `out` 1 (back) to -1 (belly). */
const onBody = (line, dir) => (at, out) => {
  const f = clamp(at, 0, 1) * 2;
  const i = Math.min(1, Math.floor(f));
  const [p, q] = [line[i], line[i + 1]];
  const t = f - i;
  const [x, y, r] = [mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t)];
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  const s = dir < 0 ? -1 : 1;
  return [x + ((q[1] - p[1]) / l) * r * out * s, y - ((q[0] - p[0]) / l) * r * out * s];
};

function body(ctx, breed, b, c, line) {
  const pts = along(line, 4);
  const fur = breed.fur ? (i) => (i % 2 ? breed.fur : 0) : null;
  const shape = outline(pts, { fur, end: false });
  ctx.save();
  ctx.beginPath();
  trace(ctx, shape);
  ctx.fillStyle = c.skin;
  ctx.fill();
  ctx.clip();
  breed.coat?.(ctx, { at: onBody(line, b.turn), line, c, k: b.turn, roll: b.roll, paint, oval, ink, mark: (hex2) => dulled(hex2, b.dull) });
  ctx.restore();
  ctx.beginPath();
  trace(ctx, shape);
  ink(ctx);
}

// ---------- the head ----------
function ear(ctx, e, x, y, squeeze, turn, c, far, dull) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn * RAD);
  ctx.scale(squeeze, 1);
  e.draw(ctx, { fill: far ? c.earFar ?? c.shade : c.ear ?? c.skin, inner: dulled(c.inner ?? "#ffc3b4", dull), c, far, mark: (hex2) => dulled(hex2, dull) });
  ctx.restore();
}

function eye(ctx, f, x, y, sx, b, c) {
  const h = b.head;
  const lid = clamp(h.lids, 0, 1);
  const r = (f.eye ?? 1) * (b.eyes ?? 1);
  if (h.happy) {
    ctx.beginPath();
    ctx.moveTo(x - 4.1 * r * sx, y + 1.5);
    ctx.quadraticCurveTo(x, y - 5.4 * r, x + 4.1 * r * sx, y + 1.5);
    ink(ctx, 2.4, f.lids ?? INK);
    return;
  }
  if (lid > 0.86) {
    ctx.beginPath();
    ctx.moveTo(x - 4 * r * sx, y + 0.8);
    ctx.quadraticCurveTo(x, y + 4.4, x + 4 * r * sx, y + 0.8);
    ink(ctx, 2.2, f.lids ?? INK);
    return;
  }
  const [rx, ry] = [3.8 * r * sx, 4.9 * r];
  const [gx, gy] = [h.gx, h.gy];
  ctx.save();
  if (f.ring) {
    oval(ctx, x + gx * 0.4, y + gy * 0.4, rx + 1.4, ry + 1.3);
    ctx.fillStyle = dulled(f.ring, b.dull);
    ctx.fill();
  }
  if (lid > 0.04) {
    // The upper lid comes down over it, a little round.
    const cut = y - ry - 2 + (ry * 2 + 1) * lid;
    ctx.beginPath();
    ctx.moveTo(x - rx - 3, cut);
    ctx.quadraticCurveTo(x, cut + 1.6, x + rx + 3, cut);
    ctx.lineTo(x + rx + 3, y + ry + 3);
    ctx.lineTo(x - rx - 3, y + ry + 3);
    ctx.closePath();
    ctx.clip();
  }
  const [ex, ey] = [x + gx * 0.75, y + gy * 0.75];
  if (f.iris) {
    oval(ctx, ex, ey, rx + 0.8, ry + 0.2);
    ctx.fillStyle = INK;
    ctx.fill();
    oval(ctx, ex, ey + 0.1, rx - 0.3, ry - 0.9);
    ctx.fillStyle = f.iris;
    ctx.fill();
    oval(ctx, ex, ey + 1.9, rx - 1.1, ry - 2.7);
    ctx.fillStyle = f.irisLight ?? "#fff";
    ctx.globalAlpha = 0.5;
    ctx.fill();
    ctx.globalAlpha = 1;
    oval(ctx, ex + gx * 0.35, ey + gy * 0.25, 2.3 * r * sx, 3.3 * r);
    ctx.fillStyle = "#2a0c1a";
    ctx.fill();
  } else {
    oval(ctx, ex, ey, rx, ry);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(ex - 2.2 * sx, ey + 2.4);
    ctx.quadraticCurveTo(ex + 0.3, ey + 5.2, ex + 2.5 * sx, ey + 1.8);
    ctx.lineCap = "round";
    ink(ctx, 1.5, f.glow ?? "#a5506c");
  }
  ctx.fillStyle = "#fff";
  oval(ctx, ex - 1.1, ey - 1.9, 1.65 * r, 1.65 * r);
  ctx.fill();
  oval(ctx, ex + 1.4, ey + 1.6, 0.75 * r, 0.75 * r);
  ctx.fill();
  ctx.restore();
  if (lid > 0.12) {
    const cut = y - ry - 2 + (ry * 2 + 1) * lid;
    ctx.beginPath();
    ctx.moveTo(x - rx - 0.9, cut + 0.6);
    ctx.quadraticCurveTo(x, cut + 1.9, x + rx + 0.9, cut + 0.6);
    ink(ctx, 1.9, f.lids ?? INK);
  }
  if (h.sad > 0.08 && f.brow !== 0) {
    // Its brows go up in the middle.
    const s = Math.sign(x - b.faceX) || 1;
    ctx.beginPath();
    ctx.moveTo(x + s * 4.6 * sx, y - ry - 0.9);
    ctx.quadraticCurveTo(x + s * 0.6 * sx, y - ry - 2.4 - 0.8 * h.sad, x - s * 3 * sx, y - ry - 2.7 - 3 * h.sad);
    ctx.globalAlpha = Math.min(1, h.sad * 1.5);
    ink(ctx, 2.5, f.lids ?? INK);
    ctx.globalAlpha = 1;
  }
}

function mouth(ctx, f, x, y, sx, b, c) {
  const h = b.head;
  const open = clamp(h.jaw, 0, 1.4);
  const w = (f.lip ?? 4.3) * sx;
  if (open > 0.06) {
    const deep = 1.6 + 6.4 * open;
    ctx.beginPath();
    ctx.moveTo(x - w, y - 0.4);
    ctx.bezierCurveTo(x - w * 0.4, y + 0.8, x + w * 0.4, y + 0.8, x + w, y - 0.4);
    ctx.bezierCurveTo(x + w * 1.05, y + deep * 0.75, x + w * 0.5, y + deep, x, y + deep);
    ctx.bezierCurveTo(x - w * 0.5, y + deep, x - w * 1.05, y + deep * 0.75, x - w, y - 0.4);
    ctx.fillStyle = "#8f1c36";
    ctx.fill();
    ctx.save();
    ctx.clip();
    oval(ctx, x, y + deep + 0.4, w * 0.72, deep * 0.52);
    ctx.fillStyle = "#f2788a";
    ctx.fill();
    ctx.restore();
    ink(ctx, 1.7);
  } else {
    const s = mix(0.62, -0.5, h.sad);
    ctx.beginPath();
    ctx.moveTo(x - w, y + 0.4 + 1.6 * h.sad);
    ctx.quadraticCurveTo(x - w * 0.45, y + w * s + 0.6, x, y - 0.2);
    ctx.quadraticCurveTo(x + w * 0.45, y + w * s + 0.6, x + w, y + 0.4 + 1.6 * h.sad);
    ink(ctx, 1.8, f.line ?? INK);
  }
  const out = h.tongue ?? 0;
  if (out > 0.05) {
    // Out, and round the lip upwards when it licks.
    const lick = open < 0.5;
    ctx.beginPath();
    const [tx, ty, tw, tl] = lick ? [x + 0.6 * sx, y + 1.2, 2.5, 4 * out] : [x + 1.1 * sx, y + 1.6 + 5.4 * open, 2.7, 4.6 * out];
    ctx.moveTo(tx - tw, ty - 1);
    ctx.bezierCurveTo(tx - tw, ty + tl * 1.2, tx + tw, ty + tl * 1.2, tx + tw, ty - 1);
    ctx.closePath();
    ctx.fillStyle = "#f2788a";
    ctx.fill();
    ink(ctx, 1.5);
  }
}

function headOf(ctx, breed, b, c, top) {
  const H = breed.head;
  const h = b.head;
  const dir = b.turnHead < 0 ? -1 : 1;
  // Which way its face lies on the ball: with the head's own turning, and with where it looks.
  const yaw = clamp(h.yaw, -1.3, 1.3) * b.turnHead;
  const angle = yaw * (H.turn ?? 17) * RAD;
  const R = H.w * 1.04;
  const spot = (x, y = 0) => {
    const a = Math.asin(clamp(x / R, -0.98, 0.98)) + angle;
    return [R * Math.sin(a), y - h.pitch * 2.2, Math.max(0.3, Math.cos(a))];
  };
  ctx.save();
  ctx.translate(top[0], top[1]);
  ctx.rotate(h.tilt * RAD * dir);
  ctx.translate(H.at[0] * b.turnHead, H.at[1]);
  const at = { dir, yaw, spot, c, b, mark: (hex2) => dulled(hex2, b.dull), paint, oval, ink };

  const E = breed.ears;
  const ears = [-1, 1].map((side) => {
    const near = side === -dir; // (looking right, the left one is nearer to you)
    const [x, , cos] = spot(E.x * side, 0);
    const y = E.y - h.pitch * -0.8 + (1 - cos) * 2;
    const back = near ? h.ear : h.ear2;
    const turn = side * (E.lean ?? 0) + (E.flop ? side * back * -0.5 * E.flop - (h.ear - 0) * 0.12 * dir : side * back * 0.75) ;
    return { side, near, x, y, cos: mix(cos, 1, 0.4), turn };
  });
  const drawEar = (one) => ear(ctx, E, one.x, one.y, one.cos * one.side, one.turn, c, !one.near, b.dull);
  if (!E.over) ears.sort((p) => (p.near ? 1 : -1)).forEach(drawEar);
  else ears.filter((one) => !one.near && Math.abs(yaw) > 0.3 && !E.both).forEach(drawEar);

  // --- the ball: a soft shape with cheeks, a little longer where the snout is
  const ball = H.shape.map(([x, y]) => [x * H.w + (y > 0.1 ? yaw * (H.lead ?? 0) * y : 0), y * H.h]);
  if (H.fur) ball.forEach((p, i) => i % 2 && (p[0] *= 1 + H.fur / 30, p[1] *= 1 + H.fur / 30));
  ctx.save();
  ctx.beginPath();
  trace(ctx, ball);
  ctx.fillStyle = c.head ?? c.skin;
  ctx.fill();
  ctx.clip();
  H.marks?.(ctx, at);
  ctx.restore();
  ctx.beginPath();
  trace(ctx, ball);
  ink(ctx);

  // --- the face
  const f = breed.face;
  const [mx, my, ms] = spot(0, f.nose[1]);
  b.faceX = mx;
  if (f.snout) {
    const [w, hh, up] = f.snout;
    const sx = mx + yaw * (f.out ?? 0);
    oval(ctx, sx, my + up, w, hh);
    ctx.fillStyle = dulled(f.snoutFill, b.dull);
    ctx.fill();
    if (f.snoutLine) ink(ctx, 1.4, dulled(f.snoutLine, b.dull));
  }
  for (const side of [-1, 1]) {
    const [cx, cy, cs] = spot(f.cheek[0] * side, f.cheek[1]);
    oval(ctx, cx, cy, 3.4 * cs, 2.2);
    ctx.fillStyle = f.blush ?? "#f27d86";
    ctx.globalAlpha = 0.5 - 0.3 * (b.dull ?? 0);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  const both = h.lids;
  for (const side of [-1, 1]) {
    const [ex, ey, es] = spot(f.eyes[0] * side, f.eyes[1]);
    // (One eye open: the one nearer to you.)
    h.lids = clamp(h.wink ? (side === -dir ? Math.min(both, 1 - h.wink * 0.75) : 1) : both, 0, 1);
    eye(ctx, f, ex, ey, clamp(es * 1.06, 0.6, 1), b, c);
  }
  h.lids = both;
  const nx = mx + yaw * (f.out ?? 0) * 1.25;
  const ny = my - h.snout * 0.9;
  mouth(ctx, f, nx - yaw * 0.6, ny + f.mouth, clamp(ms, 0.7, 1), b, c);
  const n = f.big ?? 1;
  ctx.beginPath();
  ctx.moveTo(nx - 2.7 * n, ny - 1.2 * n);
  ctx.bezierCurveTo(nx - 1.4 * n, ny - 2.2 * n, nx + 1.4 * n, ny - 2.2 * n, nx + 2.7 * n, ny - 1.2 * n);
  ctx.bezierCurveTo(nx + 3.3 * n, ny + 0.4 * n, nx + 1.2 * n, ny + 2.1 * n, nx, ny + 2.1 * n);
  ctx.bezierCurveTo(nx - 1.2 * n, ny + 2.1 * n, nx - 3.3 * n, ny + 0.4 * n, nx - 2.7 * n, ny - 1.2 * n);
  ctx.fillStyle = f.noseFill ?? INK;
  ctx.fill();
  if (n > 1.1) {
    oval(ctx, nx - 0.9 * n, ny - 0.8 * n, 1 * n, 0.45 * n, -0.2);
    ctx.fillStyle = "rgba(255,255,255,.55)";
    ctx.fill();
  }
  if (f.whiskers) {
    ctx.beginPath();
    for (const side of [-1, 1]) {
      const [wx, wy, wc] = spot(f.cheek[0] * side * 0.92, f.cheek[1]);
      for (const [dy, up] of [[1.6, -1.2], [4.2, 1.6]]) {
        ctx.moveTo(wx, wy + dy);
        ctx.lineTo(wx + side * 8.6 * wc, wy + dy + up + (b.head.ear ?? 0) * 0.05);
      }
    }
    ctx.globalAlpha = 0.5;
    ink(ctx, 1.1);
    ctx.globalAlpha = 1;
  }
  if (E.over) ears.filter((one) => one.near || Math.abs(yaw) <= 0.3 || E.both).forEach(drawEar);
  H.front?.(ctx, at);
  if (b.holds) b.holds(ctx, nx, ny + f.mouth + 2.2, dir, b.tag);
  ctx.restore();
}

/** The band round its neck and the tag with its name on it. */
function collarOf(ctx, breed, b, look, map, part) {
  const L = b.line;
  const [cx, cy] = map(L[2]);
  const [nx, ny] = map(L[3]);
  const col = look.collar;
  const B = breed.band;
  const x = mix(cx, nx, B.at), y = Math.min(mix(cy, ny, B.at) + B.down, 76);
  const w = B.w;
  const k = b.turn;
  const deg = clamp(-(b.upDeg - breed.back[1]) * 0.35 * k, -24, 24) + 8 * k;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(deg * RAD);
  const band = () => {
    ctx.beginPath();
    ctx.moveTo(-w, -2.6);
    ctx.bezierCurveTo(-w * 0.55, 5, w * 0.55, 5, w, -2.6);
  };
  if (part !== "tag") {
    band();
    ink(ctx, 3.5 / pen.k + LINE * 1.5);
    band();
    ink(ctx, 3.5 / pen.k, col.band);
    band();
    ctx.globalAlpha = 0.75;
    ctx.translate(0, -0.8);
    ink(ctx, 0.9, col.light);
    ctx.translate(0, 0.8);
    ctx.globalAlpha = 1;
  }
  if (part === "band") return ctx.restore();
  // The tag hangs straight down, whatever its neck does.
  ctx.translate(w * 0.22 * k, 3.5);
  ctx.rotate(-deg * RAD + b.tag * RAD * 0.8);
  const words = look.tag;
  const wide = Math.max(10, Math.min(22, 5.4 + words.length * 2.9));
  const size = Math.min(6.2, (wide - 4) / Math.max(1, words.length * 0.55));
  oval(ctx, 0, 1.4, 1.7, 1.7);
  ink(ctx, 1.4);
  ctx.beginPath();
  ctx.roundRect(-wide / 2, 2.6, wide, 7.8, 3.9);
  ctx.fillStyle = "#f7ca75";
  ctx.fill();
  ink(ctx, 1.6);
  if (look.tagShine !== false) {
    ctx.beginPath();
    ctx.moveTo(-wide / 2 + 3.2, 4.1);
    ctx.lineTo(wide / 2 - 4, 4.1);
    ink(ctx, 0.9, "#fff3cf");
  }
  ctx.fillStyle = "#673c14";
  ctx.font = `800 ${size.toFixed(2)}px ${look.font ?? "ui-rounded, system-ui, sans-serif"}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(words, 0, 6.7 + size * 0.34);
  ctx.restore();
}

/**
 * The whole pet at one moment. `ctx` stands on the sheet (100 by 92, the ground at 86). `look`: { collar: { band, light },
 * tag, dull: 0 to 1, holds: what's in its mouth (ctx, x, y, dir) }.
 */
export function drawPet(ctx, breed, bones, look) {
  const b = bones;
  b.dull = Math.round((look.dull ?? 0) * 5) / 5;
  pen.k = look.fine ? 0.84 : 1;
  b.eyes = look.fine ? 1.13 : 1;
  b.holds = look.holds;
  const k = Math.abs(b.turn) < 0.06 ? 0.06 * (b.turn < 0 ? -1 : 1) : clamp(b.turn, -1.05, 1.05);
  const deep = Math.sqrt(Math.max(0, 1 - Math.min(1, k * k)));
  const map = ([x, y]) => [MIDDLE + (x - MIDDLE) * k, y];
  const side = (near) => ([x, y]) => [MIDDLE + (x - MIDDLE) * k + (near === k > 0 ? -1 : 1) * 6.4 * deep, y];
  const c = {};
  for (const key in breed.colors) c[key] = dulled(breed.colors[key], b.dull);
  c.shade ??= c.skin;
  const line = b.line.map((p) => [...map(p), p[2]]);
  ctx.lineCap = ctx.lineJoin = "round";

  const legAt = (key) => {
    const near = key[1] === "n";
    const m = side(near);
    const one = b.legs[key];
    leg(ctx, breed.legs[key], { ...one, from: m(one.from), joint: m(one.joint), wrist: m(one.wrist), foot: m(one.foot) }, c, { near, k, hind: key[0] === "b", roll: b.roll });
  };
  const wrapped = b.wrap && b.roll < 0.5;
  if (!wrapped) tailOf(ctx, breed, b, c, map);
  const over = b.roll > 0.5; // on its side: its legs lie before it, all four towards you
  if (!over) {
    legAt("bf");
    legAt("ff");
  }
  body(ctx, breed, b, c, line);
  if (over) legAt("bf"), legAt("ff");
  if (b.front !== "bn") legAt("bn");
  if (wrapped) tailOf(ctx, breed, b, c, map);
  if (b.front !== "fn") legAt("fn");
  collarOf(ctx, breed, b, look, map, b.front ? "band" : null);
  headOf(ctx, breed, b, c, map(b.line[3]));
  if (b.front) legAt(b.front), collarOf(ctx, breed, b, look, map, "tag"); // (its name is never behind a paw)
}
