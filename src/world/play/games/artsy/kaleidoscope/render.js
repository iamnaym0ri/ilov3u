import { getStroke } from "perfect-freehand";
import { SIZE, beadPoints, copyPoint, symmetry } from "./logic.js";
import { deep, mix, pale } from "../../_fine/lines.js";
import { whole } from "../../_solo/paint.jsx";
import { plate, ring, shine } from "./scopeArt.js";

// Paints kaleidoscope strokes onto a canvas. A stroke is a thread of glass: its shadow on the plate, its darker edge, its body lit from
// the middle of the plate, and the light along it. Between a thread and the line back to where it began lies a thin pane of the same
// glass, so a stroke and its mirrored copies close to petals. Beads are round, each with its own light. The light comes from above left
// for every copy: that's why all copies go into one path first and are lit together (it's also a tenth of the painting).

const C = SIZE / 2;

/** perfect-freehand's outline points as a smooth Path2D (the approach from its README, MIT). */
function outline(points, size, last) {
  const stroke = getStroke(points, { size, thinning: 0.45, smoothing: 0.55, streamline: 0.4, simulatePressure: true, last });
  if (stroke.length < 4) {
    const path = new Path2D();
    const [x, y] = points[0] ?? [C, C];
    path.arc(x, y, size / 2, 0, Math.PI * 2);
    return path;
  }
  const avg = (a, b) => (a + b) / 2;
  let d = `M${stroke[0][0]},${stroke[0][1]} Q${stroke[1][0]},${stroke[1][1]} ${avg(stroke[1][0], stroke[2][0])},${avg(stroke[1][1], stroke[2][1])} T`;
  for (let i = 2; i < stroke.length - 1; i++) d += `${avg(stroke[i][0], stroke[i + 1][0])},${avg(stroke[i][1], stroke[i + 1][1])} `;
  return new Path2D(`${d}Z`);
}
/** The pane between a stroke and the straight line from its end to its start. */
function pane(points) {
  const path = new Path2D();
  points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
}

/** Which copies: only those that go with the ring ("on"), only the mirrored ones ("back"), or all of them (those that go with it first). */
function kinds(stroke, side) {
  const all = symmetry(stroke.n, stroke.mirror);
  const [on, back] = [all.filter((copy) => !copy.flip), all.filter((copy) => copy.flip)];
  if (stroke.tool === "eraser") return [on, back];
  return side === "on" ? [on] : side === "back" ? [back] : [on, back];
}
/** One path with every copy in it. (Turned and mirrored ones apart: where the two cross in one path there would be holes.) */
function copied(path, copies) {
  const out = new Path2D();
  for (const { angle, flip } of copies) {
    const [c, s, m] = [Math.cos(angle), Math.sin(angle), flip ? -1 : 1];
    out.addPath(path, { a: c, b: s, c: -s * m, d: c * m, e: C - C * c + C * s * m, f: C - C * s - C * c * m });
  }
  return out;
}

const beads = new Map(); // (a bead of each colour and size, drawn once)
function bead(colour, r, scale) {
  const key = `${colour}:${r}:${scale}`;
  if (beads.has(key)) return beads.get(key);
  const half = Math.ceil(r * 1.5 * scale) + 1, canvas = Object.assign(document.createElement("canvas"), { width: half * 2, height: half * 2 }), ctx = canvas.getContext("2d");
  ctx.translate(half, half);
  ctx.scale(scale * r, scale * r);
  const round = (x, y, q, paint, o = 1) => { ctx.globalAlpha = o; ctx.fillStyle = paint; ctx.beginPath(); ctx.arc(x, y, q, 0, Math.PI * 2); ctx.fill(); };
  const soft = (x, y, q, ...stops) => { const g = ctx.createRadialGradient(x, y, 0, x, y, q); for (const [at, c] of stops) g.addColorStop(at, c); return g; };
  const dark = deep(colour, 0.85);
  round(0.16, 0.26, 1.2, soft(0.16, 0.26, 1.2, [0, `${dark}aa`], [0.7, `${dark}77`], [1, `${dark}00`]));
  round(0, 0, 1, deep(colour, 0.6));
  round(0, 0, 0.88, soft(-0.34, -0.4, 1.4, [0, pale(colour, 0.8)], [0.36, colour], [0.72, deep(colour, 0.32)], [0.9, mix(colour, "#ffffff", 0.3)]));
  round(0.3, 0.4, 0.4, soft(0.3, 0.4, 0.4, [0, "#ffffff88"], [1, "#ffffff00"]));
  round(-0.36, -0.4, 0.25, "#ffffff", 0.95);
  if (beads.size > 60) beads.clear();
  beads.set(key, canvas);
  return canvas;
}

/** Paints one stroke (all its copies). `scale` is canvas pixels per drawing unit. */
export function paintStroke(ctx, stroke, scale, last = true, side = null) {
  if (stroke.tool === "clear") {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    return;
  }
  if (!stroke.points?.length) return;
  const { size, color, tool, points } = stroke;
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const lay = (paths, paint, o = 1, dx = 0, dy = 0) => {
    ctx.globalAlpha = o;
    ctx.fillStyle = paint;
    ctx.save();
    ctx.translate(dx, dy);
    for (const path of paths) ctx.fill(path);
    ctx.restore();
  };
  const sets = kinds(stroke, side);
  if (tool === "eraser") {
    ctx.globalCompositeOperation = "destination-out";
    const path = outline(points, size * 1.8, last);
    for (const copies of sets) lay([copied(path, copies)], "#000");
  } else if (tool === "beads") {
    const r = size * 0.62, one = bead(color, r, scale), half = one.width / 2 / scale;
    for (const at of beadPoints(points, size * 1.7)) for (const copy of sets.flat()) {
      const [x, y] = copyPoint(at, copy);
      ctx.drawImage(one, x - half, y - half, half * 2, half * 2);
    }
  } else {
    const glow = tool === "glow", every = (path) => sets.map((copies) => copied(path, copies));
    const from = (inner, middle, outer) => { const g = ctx.createRadialGradient(C, C, 0, C, C, C); g.addColorStop(0, inner); g.addColorStop(0.45, middle); g.addColorStop(1, outer); return g; };
    const dark = deep(color, 0.62), thick = outline(points, size, last);
    if (points.length > 2) {
      const glass = every(pane(points));
      lay(glass, from(pale(color, 0.5), color, deep(color, 0.2)), glow ? 0.2 : 0.17);
    }
    if (glow) {
      lay(every(outline(points, size * 4.6, last)), color, 0.07);
      lay(every(outline(points, size * 3, last)), color, 0.13);
      lay(every(outline(points, size * 1.9, last)), color, 0.26);
    } else {
      lay(every(outline(points, size * 1.7, last)), dark, 0.13, size * 0.2, size * 0.34);
      lay(every(outline(points, size * 1.25, last)), dark, 0.3, size * 0.14, size * 0.24);
    }
    lay(every(thick), glow ? color : dark);
    if (!glow) lay(every(outline(points, size * 0.8, last)), from(pale(color, 0.55), color, mix(color, deep(color, 0.3), 0.7)), 1, -size * 0.03, -size * 0.05);
    const thin = every(outline(points, Math.max(1.6, size * (glow ? 0.46 : 0.26)), last));
    lay(thin, "#ffffff", glow ? 0.92 : 0.78, glow ? 0 : -size * 0.13, glow ? 0 : -size * 0.17);
  }
  ctx.restore();
}

/** The whole drawing in its brass ring, as a square canvas `width` pixels wide (a promise of it: for the card, the gallery and the chat). */
export async function paintDrawing(strokes, paper, width = 1600) {
  const ink = Object.assign(document.createElement("canvas"), { width, height: width }), inkCtx = ink.getContext("2d");
  for (const stroke of strokes) paintStroke(inkCtx, stroke, width / SIZE);
  // On a lilac card, with the ring a little inside its edges. (The glass is .845 of the ring, see kaleidoscope.css.)
  const canvas = Object.assign(document.createElement("canvas"), { width, height: width }), ctx = canvas.getContext("2d");
  const box = [-10, -10, 420, 420], unit = width / 420, inner = 338 * unit, at = 41 * unit;
  const [under, over] = await Promise.all([whole([{ svg: plate(paper) }], box, width), whole([{ svg: ring() }, { svg: shine(paper) }], box, width)]);
  const ground = ctx.createLinearGradient(0, 0, width, width);
  ground.addColorStop(0, "#f8f3fe");
  ground.addColorStop(1, "#dfd0f5");
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, width, width);
  for (const [grow, o] of [[9, 0.05], [6.5, 0.07], [4, 0.09], [1.5, 0.12]]) {
    ctx.fillStyle = `rgb(70 34 110 / ${o})`;
    ctx.beginPath();
    ctx.arc(width / 2 + 2.5 * unit, width / 2 + 5 * unit, (198 + grow) * unit, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.drawImage(under, 0, 0);
  ctx.save();
  ctx.beginPath();
  ctx.arc(width / 2, width / 2, inner / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(ink, at, at, inner, inner);
  ctx.restore();
  ctx.drawImage(over, 0, 0);
  return canvas;
}
