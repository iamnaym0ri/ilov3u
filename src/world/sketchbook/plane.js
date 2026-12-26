// Painting the plane the strokes live on (strokes.js): any window of it, at any size.
import { paintStroke } from "../studio/drawingTools.js";
import { WIDE } from "./strokes.js";

/** Strokes on top of what's there: `win` of the plane, `k` pixels to a unit. */
export function paintPlane(ctx, strokes, win, k) {
  ctx.save();
  ctx.setTransform(k, 0, 0, k, -win.x * k, -win.y * k);
  for (const stroke of strokes) {
    if (stroke.tool === "clear") {
      ctx.clearRect(win.x - 1, win.y - 1, win.w + 2, win.h + 2);
      continue;
    }
    paintStroke(ctx, stroke);
    if (stroke.mirror) {
      ctx.save();
      ctx.translate(WIDE, 0);
      ctx.scale(-1, 1);
      paintStroke(ctx, stroke);
      ctx.restore();
    }
  }
  ctx.restore();
}
