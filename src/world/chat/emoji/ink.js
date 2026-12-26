// The ink of the emoji pad (from the sketchbook's drawingTools.js, only what a tiny picture needs): bold even lines, an
// eraser, and a fresh page that undo brings back. A stroke keeps its points on a page of 800, so the same drawing is
// sharp on the pad, as the big sticker and at the size it's sent.
import { getStroke } from "perfect-freehand";

export const PAGE = 800;

function outline(points) {
  if (points.length < 4) return new Path2D();
  const mid = (a, b) => (a + b) / 2;
  let d = `M${points[0][0]},${points[0][1]} Q${points[1][0]},${points[1][1]} ${mid(points[1][0], points[2][0])},${mid(points[1][1], points[2][1])} T`;
  for (let i = 2; i < points.length - 1; i++) d += `${mid(points[i][0], points[i + 1][0])},${mid(points[i][1], points[i + 1][1])} `;
  return new Path2D(`${d}Z`);
}

/** Draws strokes on what's there; `ctx` is already set to the page's 800 (or anywhere else). */
export function paintInk(ctx, strokes) {
  const from = strokes.findLastIndex((stroke) => stroke.clear) + 1;
  for (const stroke of strokes.slice(from)) {
    ctx.save();
    ctx.globalCompositeOperation = stroke.rub ? "destination-out" : "source-over";
    ctx.fillStyle = stroke.color ?? "#000";
    ctx.fill(outline(getStroke(stroke.points, { size: stroke.size, thinning: 0, smoothing: 0.7, streamline: stroke.points.length > 2 ? 0.42 : 0, simulatePressure: false, last: stroke.done !== false })));
    ctx.restore();
  }
}

/** Whether there's anything drawn on the page as it is. */
export const hasInk = (strokes) => strokes.slice(strokes.findLastIndex((stroke) => stroke.clear) + 1).some((stroke) => !stroke.rub);
