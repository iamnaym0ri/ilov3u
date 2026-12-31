// Painting the plane the strokes live on (strokes.js): any window of it, at any size. What lies outside the window isn't
// painted, so close up only the few lines that are seen cost anything.
import { paintStroke } from "../studio/drawingTools.js";
import { isForm } from "../studio/forms.js";
import { INKS, PAGE, paintEdge } from "../draw/ink.js";
import { decodeStroke } from "../../../shared/duo/drawing.js";
import { PENS, WIDE, outerPoints, pageWindow, toInk } from "./strokes.js";

const EVERYWHERE = [-Infinity, -Infinity, Infinity, Infinity];
/** [left, top, right, bottom] round everything a stroke paints, its edge over a photo and its mirror too. */
export function boxAround(stroke) {
  if (stroke.tool === "clear" || !stroke.points) return EVERYWHERE;
  let [x0, y0, x1, y1] = EVERYWHERE.map((far) => -far);
  for (const [x, y] of outerPoints(stroke)) {
    if (x < x0) x0 = x;
    if (y < y0) y0 = y;
    if (x > x1) x1 = x;
    if (y > y1) y1 = y;
  }
  // (An arrow's wings, a tap that's a point, a marker's width: a little more than half its size.)
  const pad = (stroke.size ?? 8) * (stroke.tool === "arrow" ? 3 : isForm(stroke.tool) ? 1.600 : 0.85) + (stroke.tool === "arrow" ? 60 : 12);
  if (stroke.mirror) [x0, x1] = [Math.min(x0, WIDE - x1), Math.max(x1, WIDE - x0)];
  return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
}
const boxes = new WeakMap();
const boxOfDone = (stroke) => {
  if (!stroke.done) return EVERYWHERE; // (the one under the finger is there where one looks)
  if (!boxes.has(stroke)) boxes.set(stroke, boxAround(stroke));
  return boxes.get(stroke);
};

// On the card and on a note everything is shown as it lands there: a shape and a colour poured in are lines of the love pen.
const lands = new WeakMap();
const RUN = new Set(["ink", "eraser", "clear"]);
function asInk(stroke) {
  if (lands.has(stroke)) return lands.get(stroke);
  const { mirror, ...plain } = stroke;
  const k = WIDE / PAGE;
  const lines = toInk([plain], pageWindow()).strokes.map(decodeStroke).map(({ ink, size, points }) => ({ tool: "ink", color: INKS[ink], size: PENS[size], points: points.map(([x, y]) => [x * k, y * k, 0.5]), done: true, ...(mirror ? { mirror } : {}) }));
  if (stroke.done) lands.set(stroke, lines);
  return lines;
}

/** Strokes on top of what's there: `win` of the plane, `k` pixels to a unit. `edge`: over a photo, each line with its soft edge. `inked`: all as the lines a phone gets. */
export function paintPlane(ctx, strokes, win, k, edge = false, inked = edge) {
  ctx.save();
  ctx.setTransform(k, 0, 0, k, -win.x * k, -win.y * k);
  const one = (stroke) => {
    const paths = paintStroke(ctx, stroke);
    if (edge && stroke.tool === "ink") for (const path of paths.fills) paintEdge(ctx, stroke.color, (WIDE / PAGE) * (stroke.size > 13 ? 1 : 0.7), path);
  };
  const both = (stroke) => {
    const [x0, y0, x1, y1] = boxOfDone(stroke);
    if (x1 < win.x || y1 < win.y || x0 > win.x + win.w || y0 > win.y + win.h) return;
    one(stroke);
    if (!stroke.mirror) return;
    ctx.save();
    ctx.translate(WIDE, 0);
    ctx.scale(-1, 1);
    one(stroke);
    ctx.restore();
  };
  for (const stroke of strokes) {
    if (stroke.tool === "clear") ctx.clearRect(win.x - 1, win.y - 1, win.w + 2, win.h + 2);
    else if (inked && !RUN.has(stroke.tool)) asInk(stroke).forEach(both);
    else both(stroke);
  }
  ctx.restore();
}
