// The hand on the paper (round 3): what the finger draws, kept as strokes on the plane (strokes.js) with their times.
// The first ink is painted in the same moment as the touch; after that each frame copies the finished ink from a layer
// of its own and paints only the line under the finger, from every point the screen saw, plus where it's heading.
import { drawingHistory, isShape } from "../studio/drawingTools.js";
import { paintPlane } from "./plane.js";

const CLOSE = 0.6; // two points nearer than this (plane units) are one

export function createPen({ strokes = [], undone = [], onChange } = {}) {
  let all = strokes.slice();
  let back = undone.slice();
  let active = null;
  let ahead = [];
  let lastEnd = null;
  let canvas = null;
  let layer = null;
  let painted = -1; // how many strokes the layer has
  let view = { win: { x: 0, y: 0, w: 800, h: 1000 }, k: 1, clip: null, edge: false };
  let frame = 0;

  const clipTo = (ctx, clip) => {
    if (!clip) return;
    ctx.setTransform(view.k, 0, 0, view.k, -view.win.x * view.k, -view.win.y * view.k);
    ctx.beginPath();
    ctx.rect(clip.x, clip.y, clip.w, clip.h);
    ctx.clip();
  };
  function draw() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!canvas?.width) return;
    layer ??= document.createElement("canvas");
    if (layer.width !== canvas.width || layer.height !== canvas.height) {
      Object.assign(layer, { width: canvas.width, height: canvas.height });
      painted = -1;
    }
    const under = layer.getContext("2d");
    if (painted < 0 || painted > all.length) {
      under.setTransform(1, 0, 0, 1, 0, 0);
      under.clearRect(0, 0, layer.width, layer.height);
      painted = Math.max(0, all.findLastIndex((stroke) => stroke.tool === "clear"));
    }
    if (painted < all.length) paintPlane(under, all.slice(painted), view.win, view.k, view.edge);
    painted = all.length;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    clipTo(ctx, view.clip);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(layer, 0, 0);
    if (active) paintPlane(ctx, [{ ...active, points: [...active.points, ...ahead] }], view.win, view.k, view.edge);
    ctx.restore();
  }
  const soon = () => {
    frame ||= requestAnimationFrame(draw);
  };
  const changed = () => {
    draw();
    onChange?.(drawingHistory(all, back));
  };
  return {
    get strokes() {
      return all;
    },
    get undone() {
      return back;
    },
    get busy() {
      return Boolean(active);
    },
    history: () => drawingHistory(all, back),
    mount(node) {
      canvas = node;
    },
    /** What the canvas shows: `win` of the plane, `k` of its pixels to a unit, only what's inside `clip`; `edge`: over a photo. */
    look(next) {
      const fresh = next.k !== view.k || next.edge !== view.edge || next.win.y !== view.win.y || next.win.h !== view.win.h;
      view = next;
      if (fresh) painted = -1;
      draw();
    },
    begin([x, y], at, kit) {
      if (active) return false;
      active = { tool: kit.tool, color: kit.color, size: kit.size, opacity: kit.opacity ?? 1, mirror: Boolean(kit.mirror), fill: kit.fill !== false, points: [[x, y, 0.5]], t: [0], gap: lastEnd == null ? 0 : Math.max(0, Math.min(6000, at - lastEnd)), done: false, at };
      ahead = [];
      draw();
      return true;
    },
    move(points, predicted = []) {
      if (!active) return;
      for (const [x, y, at] of points) {
        const t = Math.max(0, Math.round(at - active.at));
        if (isShape(active.tool)) {
          active.points = [active.points[0], [x, y, 0.5]];
          active.t = [0, t];
          continue;
        }
        const [px, py] = active.points.at(-1);
        if (Math.hypot(x - px, y - py) < CLOSE) continue;
        active.points.push([x, y, 0.5]);
        active.t.push(t);
      }
      ahead = isShape(active.tool) ? [] : predicted.map(([x, y]) => [x, y, 0.5]);
      soon();
    },
    end(at) {
      if (!active) return;
      const { at: _at, ...stroke } = active; // eslint-disable-line no-unused-vars
      all = [...all, { ...stroke, done: true }];
      back = [];
      active = null;
      ahead = [];
      lastEnd = at;
      changed();
    },
    cancel() {
      active = null;
      ahead = [];
      draw();
    },
    undo() {
      if (active || !all.length) return;
      back = [...back, all.at(-1)];
      all = all.slice(0, -1);
      painted = -1;
      changed();
    },
    redo() {
      if (active || !back.length) return;
      all = [...all, back.at(-1)];
      back = back.slice(0, -1);
      changed();
    },
    /** A fresh page; undo brings the old one back. */
    clear() {
      if (active || !all.length) return;
      all = [...all, { tool: "clear" }];
      back = [];
      changed();
    },
    /** Other strokes in their place (moved to fit another window). */
    replace(next) {
      if (next === all) return;
      all = next;
      back = [];
      painted = -1;
      changed();
    },
    draw,
    gone() {
      cancelAnimationFrame(frame);
      if (layer) layer.width = 0;
      canvas = null;
    },
  };
}
