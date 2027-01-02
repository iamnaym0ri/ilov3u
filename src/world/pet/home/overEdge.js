// A pet that lies in its bed has its body inside, behind the edge, its head on the edge and a paw over it. Head and paw are drawn
// once more, on a canvas of their own before the bed, exactly where the pet's own canvas has them (live/View.js).
import { clamp } from "../body/bones.js";
import { headOf as catHead } from "../body/cat/face.js";
import { dulled, pen as catPen } from "../body/cat/pen.js";
import { headOf as dogHead } from "../body/dog/head.js";
import { pen as dogPen } from "../body/dog/shapes.js";
import { MIDDLE } from "../body/turn.js";
import { FRAME, placed } from "../live/View.js";

const INK = "#46152a";
/** How high the edge of every bed is in the middle, and how high it lies in there (live/idle.js `toBed`), in units. */
const EDGE = 28.5;
const RESTS = new Set(["lie", "chin"]);

const coats = new Map();
function coat(breed, by) {
  const key = Math.round(by * 5) / 5;
  let all = coats.get(breed);
  if (!all) coats.set(breed, (all = {}));
  return (all[key] ??= Object.fromEntries(Object.entries(breed.colors).map(([name, color]) => [name, dulled(color, key)])));
}
/** What its paw looks like: its sock, or its coat. */
const pawOf = (breed, c) => (breed.species === "cat" ? (breed.legs.fn.sock === null ? null : c[breed.legs.fn.sock ?? "sock"]) ?? c.skin : breed.legs.fn.sock != null ? c.sock : c.paw ?? c.leg ?? c.coat);

/** One paw hanging over the edge, `y` its upper end; `much`: how far it has come up, 0 to 1. */
function paw(ctx, breed, c, x, y, much, k) {
  const wide = 5.1, long = 10.8, down = (1 - much) * 13;
  ctx.save();
  // (Until it's over the edge, what's still behind it isn't seen.)
  ctx.beginPath(), ctx.rect(x - 14, y - 16, 28, 16 + (long + 4) * much), ctx.clip();
  ctx.translate(x, y + down * 0.2);
  ctx.rotate(-0.1 * k);
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(-wide * 0.86, 1.4);
    ctx.bezierCurveTo(-wide * 0.9, -4.6, wide * 0.9, -4.6, wide * 0.86, 1.4);
    ctx.bezierCurveTo(wide * 0.9, long * 0.36, wide * 1.16, long * 0.5, wide * 1.08, long * 0.74);
    ctx.bezierCurveTo(wide * 0.98, long * 1.06, -wide * 0.98, long * 1.06, -wide * 1.08, long * 0.74);
    ctx.bezierCurveTo(-wide * 1.16, long * 0.5, -wide * 0.9, long * 0.36, -wide * 0.86, 1.4);
    ctx.closePath();
  };
  shape(), (ctx.strokeStyle = c.ink ?? INK), (ctx.lineWidth = 4), ctx.stroke();
  ctx.fillStyle = c.coat ?? c.skin;
  ctx.fill();
  const own = pawOf(breed, c);
  ctx.save(), ctx.clip();
  ctx.beginPath(), ctx.moveTo(-9, 2.4), ctx.quadraticCurveTo(0, 0.2, 9, 2.4), ctx.lineTo(9, 16), ctx.lineTo(-9, 16), ctx.closePath();
  (ctx.fillStyle = own), ctx.fill();
  // Its shady side.
  ctx.beginPath(), ctx.moveTo(wide * 1.4 * k, -4), ctx.quadraticCurveTo(wide * 0.2 * k, long * 0.5, wide * 0.5 * k, long * 1.1), ctx.lineTo(wide * 1.6 * k, long * 1.1), ctx.closePath();
  (ctx.fillStyle = "#8c3a5a"), (ctx.globalAlpha = 0.15), ctx.fill(), (ctx.globalAlpha = 1);
  ctx.restore();
  ctx.beginPath();
  for (const at of [-1.8, 1.8]) ctx.moveTo(at, long * 0.66), ctx.quadraticCurveTo(at * 1.1, long * 0.8, at * 0.9, long * 0.94);
  (ctx.strokeStyle = c.toe ?? c.line ?? INK), (ctx.lineWidth = 1.2), ctx.stroke();
  ctx.restore();
}

/** `was`: what the last call gave. Called in every frame by things.js; nothing is there while the pet isn't in its bed. */
export function overEdge(was, layer, l) {
  const inside = Boolean(l.toys.basket && l.lift && !l.air && !l.held);
  if (!inside) return void was?.canvas.remove();
  const u = l.scale, dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1)), [x0, y0, w, h] = FRAME;
  let it = was;
  if (!it) {
    const canvas = document.createElement("canvas");
    canvas.className = "pt-body";
    canvas.width = Math.round(w * u * dpr);
    canvas.height = Math.round(h * u * dpr);
    canvas.style.cssText = `width:${w * u}px;height:${h * u}px;transform-origin:${(MIDDLE - x0) * u}px ${(56 - y0) * u}px`;
    it = { canvas, ctx: canvas.getContext("2d"), paw: l.how?.settled || l.calmly ? 1 : 0, t: l.time };
  }
  // (Always the last of them: it's before its bed.)
  if (layer.lastChild !== it.canvas) layer.append(it.canvas);
  const at = placed(l);
  if (it.at !== at) it.canvas.style.transform = it.at = at;
  const { ctx, canvas } = it, { breed, rig } = l, b = rig.bones(), cat = breed.species === "cat", fine = u < 0.95;
  const since = clamp(l.time - it.t, 0, 0.1);
  it.t = l.time;
  const out = RESTS.has(rig.pose) && Math.abs(b.turn) > 0.9 && l.lift > 15 * u;
  it.paw = clamp(it.paw + (out ? since * 4.2 : -since * 6), 0, 1);
  const k = u * dpr;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
  ctx.lineCap = ctx.lineJoin = "round";
  const c = coat(breed, l.dull ?? 0), side = b.turn < 0 ? -1 : 1;
  const edge = 86 + l.lift / u - EDGE;
  if (it.paw > 0.02) paw(ctx, breed, c, MIDDLE + (breed.bedPaw ?? 1) * side, edge, it.paw, side);
  if (b.front) return it; // (it's washing: then its paw is before its face, and its head is up)
  const pen = cat ? catPen : dogPen;
  pen.k = fine ? 0.86 : 1;
  if (cat) pen.ink = c.ink ?? INK;
  Object.assign(b, { dull: Math.round((l.dull ?? 0) * 5) / 5, fine, eyes: fine ? 1.1 : 1 });
  const turn = Math.abs(b.turn) < 0.06 ? 0.06 * side : clamp(b.turn, -1.05, 1.05);
  const top = b.turned ? b.turned.bow.put(b.line[3]) : [MIDDLE + (b.line[3][0] - MIDDLE) * turn, b.line[3][1]];
  (cat ? catHead : dogHead)(ctx, breed, b, c, top);
  return it;
}
