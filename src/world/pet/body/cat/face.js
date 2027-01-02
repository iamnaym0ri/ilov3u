// A cat's head: skull, ears, eyes, nose, mouth, whiskers. It's a ball its face lies on: `spot(x, y)` says where a place on it is
// seen, wherever it looks. What it wears (stripes, a mask, patches) is painted by its breed (breeds.js).
import { RAD, clamp, mix } from "../bones.js";
import { dot, edge, fill, line, pen, still } from "./pen.js";
import { closed, skull } from "./shapes.js";
import { crownTuft } from "../tufts.js";

// ---------- eyes ----------
// One eye, its outer corner to the right: big, nearly round, the outer corner a little higher.
const EYE = "M-4.700 1C-4.300-3.100-2.200-5.500.5-5.500 3.300-5.500 5-3.600 5.200-.9 5.200 2.900 3 5.400.1 5.400-2.600 5.400-4.500 3.700-4.700 1Z";
/**
 * `lids` 0 open, 1 shut; `smile` 1: it's a bow, from below. Both lids hang in the corners of the eye and only their middle moves, so
 * there is no moment at which an open eye turns into a line: it closes. The upper one is one soft dark shape with its lash.
 */
function eye(ctx, F, x, y, sx, side, b, c, lids, iris, level) {
  const h = b.head;
  const r = (F.size ?? 1) * (b.fine ? 1.2 : 1.12);
  const smile = h.smile, shut = clamp(lids, 0, 1) * (1 - smile), both = Math.max(shut, smile);
  const ink = c.lid ?? pen.ink;
  ctx.save();
  ctx.translate(x, y);
  // (Half shut its outer corner sinks a little: sleepy and content, never cross.)
  ctx.rotate(((F.slant ?? 0) * (1 - 0.75 * both) + 34 * shut * (1 - shut) * (1 - smile)) * RAD * side + level * shut);
  ctx.scale(sx * side * r, r);
  // (Where the lids meet, and how high or low their middle is.)
  const inner = mix(mix(0.9, 0.5, shut), 1.5, smile), outer = mix(mix(-0.7, 0.9, shut), 1.5, smile);
  // (The upper one is round like the eye: two handles, both at the same height.)
  const up = mix(mix(-7.300, 4.300, shut), -3.700, smile), low = mix(11, -5.2, smile);
  if (both < 0.97) {
    ctx.save();
    if (both > 0.02) {
      ctx.beginPath();
      ctx.moveTo(-5.1, inner);
      ctx.bezierCurveTo(-3.900, up, 4, up, 5.500, outer);
      ctx.quadraticCurveTo(0.1, Math.max(low, up * 1.2), -5.1, inner);
      ctx.closePath();
      ctx.clip();
    }
    fill(ctx, still(EYE), "#210b17");
    // (The dark rim, the colour, the light that falls through it, the pupil: the colour goes a little with the look, the pupil more.)
    const gx = h.gx * 0.3 * side, gy = h.gy * 0.32;
    dot(ctx, 0.3 + gx, 0.2 + gy, 4.250, 4.700, iris.deep);
    dot(ctx, 0.3 + gx, 1 + gy, 3.800, 3.900, iris.main);
    dot(ctx, 0.3 + gx, 2.900 + gy, 2.800, 1.800, iris.light);
    const wide = clamp(h.pupil, 0, 1.05);
    dot(ctx, 0.3 + gx * 1.7, 0.2 + gy * 1.6, mix(0.9, 3.500, wide), mix(3.700, 4.200, wide), "#1c0a18");
    // The sky in it: on the same side in both.
    dot(ctx, -1.5 * side + gx * 0.6, -1.900 + gy * 0.6, 1.750 / Math.max(0.6, sx), 1.850, "#fff");
    dot(ctx, 1.700 * side + gx * 0.6, 2.200 + gy * 0.6, 0.85, 0.85, "rgba(255,255,255,.9)");
    ctx.restore();
  }
  // Thin where it begins, thick over the middle, and out into the lash.
  const deep = mix(1, 0.900, both);
  ctx.beginPath();
  ctx.moveTo(-5.300, inner + 0.700);
  ctx.bezierCurveTo(-4.400, up - deep, 3.700, up - deep * 1.4, 5.300, outer - 0.800);
  ctx.lineTo(7.300, outer - mix(1.900, 0.500, both));
  ctx.quadraticCurveTo(7, outer + mix(0.300, 1, both), 5.200, outer + 0.900);
  ctx.bezierCurveTo(3.600, up + deep * 1.5, -3.500, up + deep * 1.2, -5.300, inner + 0.700);
  ctx.closePath();
  ctx.fillStyle = ctx.strokeStyle = ink;
  ctx.lineWidth = 0.7 * pen.k;
  ctx.fill();
  ctx.stroke();
  if (c.shut && both > 0.75) {
    // On a dark face shut eyes are a light line.
    ctx.beginPath();
    ctx.moveTo(-4.800, inner + 0.300);
    ctx.bezierCurveTo(-3.800, up + 0.100, 3.800, up + 0.100, 5.600, outer);
    ctx.globalAlpha = clamp((both - 0.75) * 5, 0, 1);
    ctx.strokeStyle = c.shut;
    ctx.lineWidth = 1.5 * pen.k;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = ink;
  }
  if (smile > 0.1 && smile < 0.97) {
    ctx.beginPath();
    ctx.moveTo(-4.600, inner);
    ctx.quadraticCurveTo(0.1, low, 5, outer);
    ctx.lineWidth = 1.5 * pen.k;
    ctx.stroke();
  }
  ctx.restore();
}

const SHEEN = "M17.600-3.800C16.200-10 10.400-14.800 3.600-15.600 6.200-12.400 11.800-8.200 17.600-3.800Z";

// ---------- nose and mouth ----------
const NOSE = "M-2.700-1.200C-1.500-2 1.500-2 2.700-1.200 3.200-.1 1.300 1.700 0 1.900-1.300 1.700-3.200-.1-2.700-1.200Z";
function mouth(ctx, F, x, y, sx, b, c) {
  const h = b.head;
  const open = clamp(h.jaw, 0, 1.4);
  const w = (F.lip ?? 3.9) * sx;
  if (open > 0.05) {
    const deep = 1.2 + 6.2 * open;
    ctx.beginPath();
    ctx.moveTo(x - w, y + 0.5);
    ctx.quadraticCurveTo(x - w * 0.5, y + 2 - open * 0.8, x, y - 0.1);
    ctx.quadraticCurveTo(x + w * 0.5, y + 2 - open * 0.8, x + w, y + 0.5);
    ctx.bezierCurveTo(x + w * 0.95, y + deep * 0.8, x + w * 0.5, y + deep, x, y + deep);
    ctx.bezierCurveTo(x - w * 0.5, y + deep, x - w * 0.95, y + deep * 0.8, x - w, y + 0.5);
    ctx.closePath();
    ctx.fillStyle = "#8f1c36";
    ctx.fill();
    ctx.strokeStyle = c.lip ?? pen.ink;
    ctx.lineWidth = 1.4 * pen.k;
    ctx.stroke();
    if (deep > 3) {
      dot(ctx, x, y + deep * 0.72, w * 0.62, deep * 0.24, "#f2788a");
      if (open > 0.4) {
        // Two small teeth.
        ctx.beginPath();
        for (const s of [-1, 1]) ctx.moveTo(x + s * w * 0.66, y + 1.1), ctx.lineTo(x + s * w * 0.5, y + 1.1 + 2.1 * Math.min(1, open)), ctx.lineTo(x + s * w * 0.32, y + 1);
        ctx.fillStyle = "#fff";
        ctx.fill();
      }
    }
  } else {
    const sad = h.sad, up = mix(0.62, -0.42, sad);
    ctx.beginPath();
    ctx.moveTo(x - w, y + 0.2 + 1.7 * sad);
    ctx.quadraticCurveTo(x - w * 0.5, y + w * up + 0.7, x, y - 0.3);
    ctx.quadraticCurveTo(x + w * 0.5, y + w * up + 0.7, x + w, y + 0.2 + 1.7 * sad);
    ctx.strokeStyle = c.lip ?? pen.ink;
    ctx.lineWidth = 1.45 * pen.k;
    ctx.stroke();
  }
  const out = h.tongue ?? 0;
  if (out > 0.05) {
    // Small and quick, over its lip.
    const [ty, tw, tl] = open < 0.5 ? [y + 0.9, 2, 3.7 * out] : [y + 1.4 + 4.6 * open, 2.2, 3.8 * out];
    ctx.beginPath();
    ctx.moveTo(x - tw, ty - 0.8);
    ctx.bezierCurveTo(x - tw, ty + tl * 1.25, x + tw, ty + tl * 1.25, x + tw, ty - 0.8);
    ctx.closePath();
    ctx.fillStyle = "#f2788a";
    ctx.fill();
    ctx.strokeStyle = "#a83a55";
    ctx.lineWidth = 1 * pen.k;
    ctx.stroke();
  }
}

// ---------- the whole head ----------
export function headOf(ctx, breed, b, c, top) {
  const H = breed.head, E = breed.ears, F = breed.face;
  const h = b.head;
  const dir = b.turnHead < 0 ? -1 : 1, round = clamp(b.turnHead, -1, 1);
  // Which way its face lies on the ball: with the head's own turning, and with where it looks.
  const yaw = clamp(h.yaw, -1.3, 1.3) * b.turnHead;
  const angle = yaw * (H.turn ?? 20) * RAD;
  const R = H.r ?? 23;
  // (Its nose down or up is a tilt from the side; the more it looks at you the more it's its whole face that goes down or up.)
  const pitch = h.pitch - clamp(h.tilt / 26, -0.7, 0.9) * (1 - Math.abs(round));
  const spot = (x, y = 0) => {
    const a = Math.asin(clamp(x / R, -0.98, 0.98)) + angle;
    return [R * Math.sin(a), y - pitch * 2.2, Math.max(0.3, Math.cos(a))];
  };
  const q = { spot, yaw, dir, c, b, head: null, on: (pts) => closed(pts.map(([x, y]) => spot(x, y))) };
  ctx.save();
  ctx.translate(top[0], top[1]);
  ctx.rotate(h.tilt * RAD * (Math.abs(h.tilt) > 60 ? dir : round));
  ctx.translate(H.at[0] * b.turnHead, H.at[1]);

  // --- ears: which one is nearer, how far back it lies (flat it's lower and points outwards), what it listens to
  const outer = still(E.d), within = still(E.in);
  const ears = [-1, 1].map((side) => {
    const near = side === -dir; // (looking right, the left one is nearer to you)
    // (They stand behind its face: they go only a part of the way with it.)
    const a = Math.asin(E.x / R) * side + angle * 0.36, x = R * Math.sin(a), cos = Math.cos(a);
    const mine = (1 - side * round) / 2; // (halfway round the near ear becomes the far one)
    const back = clamp(mix(h.ear2, h.ear, mine), -30, 60), turn = clamp(mix(h.sw2, h.sw, mine), -1, 1);
    const lay = Math.max(0, back) / 60, size = mix(1, E.far, clamp((side * dir * Math.abs(yaw) + 0.2) * 1.2, 0, 1)); // (turned away it's a little shorter)
    return {
      side, near, turn, x: x + side * lay * 1.2, y: E.y + pitch * 0.8 + (1 - cos) * 2 + lay * 2.6,
      sx: side * mix(cos, 1, 0.35) * (1 - 0.2 * Math.abs(turn)) * E.size * size, sy: (1 - 0.24 * lay) * (1 - 0.03 * Math.abs(turn)) * E.size * size,
      deg: side * ((E.lean ?? 0) + back * 0.72) + turn * -5 * side,
    };
  });
  if (!ears[0].near) ears.reverse(); // the near one last
  ears.reverse();
  const put = (e, f) => {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.deg * RAD);
    ctx.scale(e.sx, e.sy);
    f(e);
    ctx.restore();
  };
  const head = (q.head = skull(H, yaw));
  if (b.rough) crownTuft(ctx, { x: spot(0)[0] * 0.5, top: H.top ?? -19, k: dir, much: b.rough, color: c.skin, ink: pen.ink, width: 3.6 * pen.k });
  for (const e of ears) put(e, () => edge(ctx, outer));
  edge(ctx, head);
  for (const e of ears)
    put(e, () => {
      fill(ctx, outer, (e.side < 0 ? c.earLeft : c.earRight) ?? c.ear ?? c.skin);
      E.marks?.(ctx, e, c);
      // Its inside, and less of it when it's turned away.
      ctx.translate(e.turn * 1.7, 0);
      ctx.scale(1 - 0.34 * Math.abs(e.turn), 1);
      fill(ctx, within, c.inner);
      if (E.deep) fill(ctx, still(E.deep), c.innerDeep);
      if (E.tuft) fill(ctx, still(E.tuft), c.tuft ?? c.light);
      ctx.globalAlpha = 0.8;
      line(ctx, still(E.fold), c.line, 1);
      ctx.globalAlpha = 1;
    });
  fill(ctx, head, c.skin);

  // --- what it wears, and the shade and the light on it
  ctx.save();
  ctx.clip(head);
  H.marks?.(ctx, q);
  ctx.translate(-yaw * 1.1, -2);
  line(ctx, head, c.dusk, 5 / pen.k);
  ctx.translate(yaw * 1.1 + 0.7, 3.5);
  if (c.rim) line(ctx, head, c.rim, 1.3);
  ctx.translate(-0.7, -1.5);
  if (c.shine) {
    // Light on its forehead, on the side that's nearer to you.
    ctx.save();
    ctx.scale(-clamp(yaw * 3, -1, 1) || 0.01, 1);
    ctx.globalAlpha = clamp(Math.abs(yaw) * 2, 0, 1);
    fill(ctx, still(SHEEN), c.shine);
    ctx.restore();
  }
  H.muzzle?.(ctx, q);
  ctx.restore();

  // --- the face
  const [mx, my, ms] = spot(0, F.nose);
  const lead = yaw * (F.out ?? 1.4);
  for (const side of [-1, 1]) {
    const [cx, cy, cs] = spot(F.cheek[0] * side, F.cheek[1]);
    ctx.globalAlpha = (F.blush ?? 0.42) * (1 - 0.7 * b.dull) + 0.18 * h.smile;
    dot(ctx, cx, cy, 3.5 * cs, 2.1, c.blush ?? "#f27d86");
    ctx.globalAlpha = 1;
  }
  const nx = mx + lead, ny = my - h.snout * 0.9;
  const w = h.whisk;
  // Whiskers: from the pads beside its nose, ahead when it's curious, down when it isn't happy, and always a little late.
  ctx.strokeStyle = c.whisk;
  ctx.lineWidth = (b.fine ? 0.95 : 0.8) * pen.k;
  ctx.beginPath();
  for (const side of [-1, 1]) {
    const [wx, wy, wc] = spot(7.4 * side, F.nose + 2.6);
    const x0 = wx + lead * 0.7;
    for (let i = 0; i < 3; i++) {
      const long = [12.4, 13.6, 11.4][i] * (F.whiskers ?? 1) * mix(wc, 1, 0.4), deg = (13 - i * 14 + w * 11 - 9 * h.sad) * RAD;
      const ex = x0 + side * Math.cos(deg) * long, ey = wy - 1.4 + i * 1.7 - Math.sin(deg) * long + 1.4;
      ctx.moveTo(x0 + side * 1.2, wy - 1.4 + i * 1.7);
      ctx.quadraticCurveTo(x0 + side * long * 0.55, wy - 2.6 + i * 1.7 - Math.sin(deg) * long * 0.75, ex, ey);
    }
  }
  ctx.stroke();
  // (Its head on one side its shut eyes hang nearly level all the same: aslant they'd look cross.)
  const level = clamp(h.tilt * round, -40, 40) * -0.55 * RAD * clamp((95 - Math.abs(h.tilt)) / 45, 0, 1);
  for (const side of [-1, 1]) {
    const [ex, ey, es] = spot(F.eyes[0] * side, F.eyes[1]);
    // (One eye open: the one nearer to you.)
    const lids = clamp(h.wink ? (side === -dir ? Math.min(h.lids, 1 - h.wink * 0.75) : 1) : Math.max(h.lids, (F.lids ?? 0) * (1 - h.pupil * 0.5)), 0, 1);
    eye(ctx, F, ex, ey, clamp(es * 1.06, 0.62, 1), side, b, c, lids, (side < 0 && F.irisLeft) || F.iris, level);
    if (h.sad > 0.08) {
      // Its brows go up in the middle.
      ctx.beginPath();
      ctx.moveTo(ex + side * 4.4 * es, ey - 6.6);
      ctx.quadraticCurveTo(ex + side * 0.6 * es, ey - 8 - 0.8 * h.sad, ex - side * 3 * es, ey - 8.200 - 2.6 * h.sad);
      ctx.globalAlpha = Math.min(1, h.sad * 1.5);
      ctx.strokeStyle = c.lid ?? c.brow ?? pen.ink;
      ctx.lineWidth = 1.7 * pen.k;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  mouth(ctx, F, nx - yaw * 0.3, ny + 3.3, clamp(ms, 0.75, 1), b, c);
  ctx.save();
  ctx.translate(nx, ny);
  ctx.scale(clamp(ms, 0.8, 1) * (F.big ?? 1), F.big ?? 1);
  fill(ctx, still(NOSE), c.nose);
  dot(ctx, -0.7, -0.8, 0.9, 0.42, "rgba(255,255,255,.6)", -0.2);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(nx, ny + 1.7);
  ctx.lineTo(nx - yaw * 0.3, ny + 3.1);
  ctx.strokeStyle = c.lip ?? pen.ink;
  ctx.lineWidth = 1.2 * pen.k;
  ctx.stroke();
  H.front?.(ctx, q);
  if (b.holds) b.holds(ctx, nx, ny + 5.4, dir, b.tag);
  ctx.restore();
}
