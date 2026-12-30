// The drawing kit shared by doodle post and folded monsters: painting compact strokes
// (shared/duo/drawing.js) onto a canvas, crisp at the phone's own pixel density (3× on an iPhone),
// and the timeline that replays a drawing at the speed it was drawn.
import { INKS, WIDTH, decodeStroke, inkOf, isEraser, widthOf } from "../../../../../../shared/duo/drawing.js";

/** Pixels per CSS pixel the canvases use: the phone's own, up to 3 (iPhone Pro screens). */
export const density = () => Math.min(3, Math.max(1, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1));

/** How wide a page is laid out, in CSS pixels (not how wide it looks right now: it may be flying in, small or turned). */
export const wideOf = (node) => (node ? Number.parseFloat(getComputedStyle(node).width) || 0 : 0);

/** Sizes a canvas's pixels to its box (× density) and returns the scale from page units to pixels. */
export function fitCanvas(canvas, cssWidth, heightUnits) {
  const width = Math.max(1, Math.round(cssWidth * density()));
  const height = Math.max(1, Math.round((width * heightUnits) / WIDTH));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  return width / WIDTH;
}

/**
 * Paints one decoded stroke: the first `count` points, plus an optional `tail` point part-way to
 * the next (replays). Lines are round-capped and smoothed through the midpoints, so the few points
 * kept per stroke still draw a soft curve. Expects the context already scaled to page units.
 */
export function paintStroke(ctx, stroke, count = stroke.points.length, tail = null) {
  const pts = count >= stroke.points.length && !tail ? stroke.points : stroke.points.slice(0, Math.max(1, count));
  if (tail) pts.push(tail);
  const eraser = isEraser(stroke.kit);
  const width = widthOf(stroke.kit);
  ctx.globalCompositeOperation = eraser ? "destination-out" : "source-over";
  const colour = eraser ? "#000" : INKS[inkOf(stroke.kit)];
  const [x0, y0] = pts[0];
  if (pts.every(([x, y]) => x === x0 && y === y0)) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x0, y0, width / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    return;
  }
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  if (pts.length === 2) ctx.lineTo(pts[1][0], pts[1][1]);
  else {
    for (let i = 1; i < pts.length - 1; i += 1) {
      const [x, y] = pts[i];
      const [nx, ny] = pts[i + 1];
      ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    }
    const [lx, ly] = pts.at(-1);
    ctx.lineTo(lx, ly);
  }
  ctx.stroke();
  ctx.globalCompositeOperation = "source-over";
}

/** Decodes strokes once per array (drawings are immutable once made). */
const decoded = new WeakMap();
export function decodeAll(strokes) {
  if (!strokes) return [];
  let out = decoded.get(strokes);
  if (!out) {
    out = strokes.map(decodeStroke);
    decoded.set(strokes, out);
  }
  return out;
}

/** Clears `ctx` and paints the whole drawing, at `scale` pixels per page unit. */
export function paintAll(ctx, strokes, scale) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  for (const stroke of decodeAll(strokes)) paintStroke(ctx, stroke);
}

/** Replay pacing: real speed, but no long waits (a pause to think, a finger resting mid-line). */
const FIRST_GAP_MS = 250;
const GAP_MS = 650;
const STEP_MS = 400;
const DOT_MS = 70;
/** A drawing that took longer than this plays a little faster, so the replay is never a chore. */
const LONGEST_MS = 30_000;

/**
 * When each stroke and point appears in a replay: { items: [{ stroke, start, end, times }], total }.
 * Times are ms from the start of the replay.
 */
export function timeline(strokes) {
  const items = [];
  let t = 0;
  decodeAll(strokes).forEach((stroke, index) => {
    const start = t + Math.min(stroke.gap * 10, index === 0 ? FIRST_GAP_MS : GAP_MS);
    let at = start;
    let previous = 0;
    const times = stroke.points.map(([, , cs]) => {
      at += Math.min((cs - previous) * 10, STEP_MS);
      previous = cs;
      return at;
    });
    const end = times.at(-1) + (stroke.points.length === 1 ? DOT_MS : 0);
    items.push({ stroke, start, end, times });
    t = end;
  });
  const speed = t > LONGEST_MS ? t / LONGEST_MS : 1;
  if (speed > 1) {
    for (const item of items) {
      item.start /= speed;
      item.end /= speed;
      item.times = item.times.map((time) => time / speed);
    }
    t = LONGEST_MS;
  }
  return { items, total: t };
}

/** Where a stroke is at time `t` in its replay: how many whole points, and the tip part-way on. */
export function strokeAt(item, t) {
  const { times, stroke } = item;
  let count = 0;
  while (count < times.length && times[count] <= t) count += 1;
  if (count === 0) return { count: 1, tail: null, tip: stroke.points[0] };
  if (count >= times.length) return { count, tail: null, tip: stroke.points.at(-1) };
  const from = times[count - 1];
  const to = times[count];
  const f = to > from ? (t - from) / (to - from) : 1;
  const [ax, ay] = stroke.points[count - 1];
  const [bx, by] = stroke.points[count];
  const tail = [ax + (bx - ax) * f, ay + (by - ay) * f];
  return { count, tail, tip: tail };
}

export const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
