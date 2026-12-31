// The hand on the paper (round 3): what the finger draws, kept as strokes on the plane (strokes.js) with their times.
// The first ink is painted in the same moment as the touch. The finished ink lies on a layer of its own; while a finger
// draws, only the patch round the end of its line is taken from there again and painted anew, from every point the screen
// saw, plus where it's heading: the rest of a line doesn't change any more (round 11; before it was the whole page each time).
//
// A shape or a stamp stays in the hand once it's drawn (`held`): it can be moved, pulled and turned until something else
// begins. It's among the strokes already, so keeping, sending and undo know it. A line that became a clean shape remembers
// how it was (`was`): one step back is the line itself.
import { drawingHistory } from "../studio/drawingTools.js";
import { boxOf, isForm, isStamp, isWay, naturalOf, ratioOf } from "../studio/forms.js";
import { WIDE, outerPoints } from "./strokes.js";
import { boxAround, paintPlane } from "./plane.js";

const CLOSE = 0.6; // two points nearer than this (plane units, on the whole page) are one
const TAP = 150; // how large a form is that was only tapped

export function createPen({ strokes = [], undone = [], onChange } = {}) {
  let all = strokes.slice();
  let back = undone.slice();
  let active = null;
  let ahead = [];
  let held = null;
  let lastEnd = null;
  let canvas = null;
  let layer = null;
  let painted = -1; // how many strokes the layer has
  let wet = []; // the patches of the canvas that aren't as they should be: [x0, y0, x1, y1], in dots
  let view = { win: { x: 0, y: 0, w: 800, h: 1000 }, k: 1, edge: false, inked: false, fence: null };
  let frame = 0;
  const watching = new Set();

  const EVERY = [-Infinity, -Infinity, Infinity, Infinity];
  /** Where `stroke` is on the canvas; its like in the mirror is a patch of its own. */
  const patches = (stroke) => {
    const { win, k } = view;
    const inDots = ([x0, y0, x1, y1]) => [Math.floor((x0 - win.x) * k) - 2, Math.floor((y0 - win.y) * k) - 2, Math.ceil((x1 - win.x) * k) + 2, Math.ceil((y1 - win.y) * k) + 2];
    const box = boxAround({ ...stroke, mirror: false });
    return stroke.mirror ? [box, [WIDE - box[2], box[1], WIDE - box[0], box[3]]].map(inDots) : [inDots(box)];
  };
  /** The end of a line that's being drawn: as far back as it still changes (it gets thinner there, and is smoothed). */
  const endOf = (stroke) => {
    const { points, size, tool, clean } = stroke;
    if (clean || isForm(tool) || points.length < 16) return stroke;
    let [i, way] = [points.length - 1, 0];
    while (i > 0 && (way < size * 4 + 40 || points.length - i < 12)) {
      way += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
      i -= 1;
    }
    return i < 4 ? stroke : { ...stroke, points: points.slice(i) };
  };
  function draw() {
    if (!canvas?.width) return;
    cancelAnimationFrame(frame);
    frame = 0;
    const { width, height } = canvas;
    layer ??= document.createElement("canvas");
    if (layer.width !== width || layer.height !== height) {
      Object.assign(layer, { width, height });
      painted = -1;
    }
    const under = layer.getContext("2d");
    const dry = held ? all.length - 1 : all.length;
    if (painted < 0 || painted > dry) {
      under.setTransform(1, 0, 0, 1, 0, 0);
      under.clearRect(0, 0, width, height);
      painted = Math.max(0, all.findLastIndex((stroke) => stroke.tool === "clear"));
      wet = [EVERY];
    }
    if (painted < dry) {
      const next = all.slice(painted, dry);
      wet.push(...next.flatMap(patches));
      paintPlane(under, next, view.win, view.k, view.edge, view.inked);
    }
    painted = dry;
    const ctx = canvas.getContext("2d");
    const now = active ? (ahead.length ? { ...active, points: [...active.points, ...ahead] } : active) : held;
    const end = now ? patches(active ? endOf(now) : now) : [];
    // (Where it was and where it is lie nearly on each other: one patch.)
    const anew = wet.length === end.length ? wet.map((was, i) => [Math.min(was[0], end[i][0]), Math.min(was[1], end[i][1]), Math.max(was[2], end[i][2]), Math.max(was[3], end[i][3])]) : [...wet, ...end];
    for (const [x0, y0, x1, y1] of anew) {
      const [x, y] = [Math.max(0, x0), Math.max(0, y0)];
      const [w, h] = [Math.min(width, x1) - x, Math.min(height, y1) - y];
      if (w <= 0 || h <= 0) continue;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.clearRect(x, y, w, h);
      ctx.drawImage(layer, x, y, w, h, x, y, w, h);
      if (now) paintPlane(ctx, [now], view.win, view.k, view.edge, view.inked);
      ctx.restore();
    }
    wet = end;
  }
  const soon = () => {
    if (canvas) frame ||= requestAnimationFrame(draw);
  };
  const tell = () => watching.forEach((fn) => fn(held));
  const changed = () => {
    draw();
    tell();
    onChange?.(drawingHistory(all, back));
  };
  /** In the card a form stays inside it: made smaller if it must be, then moved in. */
  const fenced = (stroke) => {
    const { fence } = view;
    if (!fence || !isForm(stroke.tool)) return stroke;
    const pad = isWay(stroke.tool) || stroke.fill === false ? stroke.size / 2 : 2;
    const size = (one) => {
      const outer = outerPoints(one);
      const [xs, ys] = [outer.map(([x]) => x), outer.map(([, y]) => y)];
      return [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
    };
    let [x0, y0, x1, y1] = size(stroke);
    const k = Math.min(1, fence.w / (x1 - x0), fence.h / (y1 - y0));
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    let next = k < 1 ? { ...stroke, points: stroke.points.map(([x, y, ...more]) => [cx + (x - cx) * k, cy + (y - cy) * k, ...more]) } : stroke;
    if (k < 1) [x0, y0, x1, y1] = size(next);
    const [dx, dy] = [Math.max(0, fence.x - x0) - Math.max(0, x1 - fence.x - fence.w), Math.max(0, fence.y - y0) - Math.max(0, y1 - fence.y - fence.h)];
    if (dx || dy) next = { ...next, points: next.points.map(([x, y, ...more]) => [x + dx, y + dy, ...more]) };
    return next;
  };
  /** The other corner, so that a form that has proportions keeps them. */
  const corner = (tool, [ax, ay], [x, y]) => {
    const ratio = ratioOf(tool);
    if (!ratio) return [x, y, 0.5];
    const wide = Math.max(Math.abs(x - ax), Math.abs(y - ay) / ratio);
    return [ax + (x < ax ? -wide : wide), ay + (y < ay ? -wide : wide) * ratio, 0.5];
  };
  const around = ([x, y], tool, wide) => {
    const high = isWay(tool) ? 0 : wide * naturalOf(tool);
    return [[x - wide / 2, y - high / 2, 0.5], [x + wide / 2, y + high / 2, 0.5]];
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
    get active() {
      return active;
    },
    /** The form that can still be moved, or null. */
    get held() {
      return held;
    },
    history: () => drawingHistory(all, back),
    /** `fn(held)`, whenever what's held changes. Answers how to stop. */
    watch(fn) {
      watching.add(fn);
      return () => watching.delete(fn);
    },
    mount(node) {
      canvas = node;
    },
    /** What the canvas shows: `win` of the plane, `k` of its dots to a unit; `edge`: over a photo; `inked`: as lines (plane.js); `fence`: where a form can be. */
    look(next) {
      const fresh = next.k !== view.k || next.edge !== view.edge || ["x", "y", "w", "h"].some((key) => next.win[key] !== view.win[key]);
      view = next;
      if (fresh) painted = -1;
      wet = [EVERY];
      draw();
    },
    /** `point`: [x, y, ms, pressure]. `kit.pen`: an Apple Pencil, whose pressure counts. `kit.zoom`: how close one is. */
    begin([x, y, , press = 0.5], at, kit) {
      if (active) return false;
      if (held) {
        held = null;
        tell();
      }
      const form = isForm(kit.tool);
      active = {
        tool: kit.tool, color: kit.color, size: kit.size, opacity: kit.opacity ?? 1, mirror: Boolean(kit.mirror), fill: kit.fill !== false,
        ...(kit.tool === "eraser" ? { even: true } : {}), ...(kit.pen && !form ? { pen: true } : {}), ...(form && kit.look ? { look: kit.look } : {}), ...(kit.zoom > 1.500 ? { z: Math.round(kit.zoom * 10) / 10 } : {}),
        points: [[x, y, kit.pen ? press : 0.5]], t: [0], gap: lastEnd == null ? 0 : Math.max(0, Math.min(6000, at - lastEnd)), done: false, at, close: CLOSE / Math.max(1, kit.zoom ?? 1),
      };
      if (isStamp(kit.tool)) active = fenced({ ...active, points: around([x, y], kit.tool, TAP / (kit.zoom ?? 1)), t: [0, 0] });
      ahead = [];
      draw();
      return true;
    },
    /** `points`: [[x, y, ms, pressure]], every one the screen saw; `predicted`: where it's heading. */
    move(points, predicted = []) {
      if (!active) return;
      const [x, y, at] = points.at(-1);
      const t = Math.max(0, Math.round(at - active.at));
      if (active.clean) {
        // A line that has become a straight one still follows the finger; the others stand.
        if (active.clean !== "line") return;
        active.points = [active.points[0], [x, y, 0.5]];
        active.t = [0, t];
        ahead = [];
      } else if (isStamp(active.tool)) {
        const box = boxOf(active);
        active = fenced({ ...active, points: around([x, y], active.tool, box.w) });
      } else if (isForm(active.tool)) {
        active = fenced({ ...active, points: [active.points[0], isWay(active.tool) ? [x, y, 0.5] : corner(active.tool, active.points[0], [x, y])], t: [0, t] });
      } else {
        for (const [px, py, when, press = 0.5] of points) {
          const [lx, ly] = active.points.at(-1);
          if (Math.hypot(px - lx, py - ly) < active.close) continue;
          active.points.push([px, py, active.pen ? press : 0.5]);
          active.t.push(Math.max(0, Math.round(when - active.at)));
        }
        ahead = active.tool === "eraser" ? [] : predicted.map(([px, py, , press = 0.5]) => [px, py, active.pen ? press : 0.5]);
      }
      soon();
    },
    /** `keep` false: a form that was only tapped isn't one (the tap let go of another). */
    end(at, { zoom = 1, hold = true, tapped = true } = {}) {
      if (!active) return;
      let { at: _at, close, clean, ...stroke } = active; // eslint-disable-line no-unused-vars
      active = null;
      ahead = [];
      if (isForm(stroke.tool) && !isStamp(stroke.tool)) {
        const [a, b] = [stroke.points[0], stroke.points.at(-1)];
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 14 / zoom) {
          if (!tapped) return void changed();
          stroke = fenced({ ...stroke, points: around(a, stroke.tool, TAP / zoom), t: [0, 60] });
        }
      }
      stroke = { ...stroke, done: true };
      all = [...all, stroke];
      if (hold && isForm(stroke.tool)) held = stroke;
      back = [];
      lastEnd = at;
      changed();
    },
    cancel() {
      if (!active) return;
      active = null;
      ahead = [];
      draw();
    },
    /** The line under the finger as a clean one: `points`, and what it is. One step back is the line as it was. */
    clean(points, kind) {
      if (!active || active.clean) return;
      const last = active.t.at(-1);
      if (kind !== "line") {
        // Round once more for a little way: the pen begins and ends thin, so there it's closed.
        let more = 0;
        for (let i = 1; i < points.length && more < active.size * 3.200; i += 1) {
          more += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
          points = [...points, points[i]];
        }
      }
      const { at: _at, close: _close, ...was } = active; // eslint-disable-line no-unused-vars
      active = { ...active, points: points.map(([x, y]) => [x, y, 0.5]), t: points.map((_, i) => Math.round((last * i) / Math.max(1, points.length - 1))), pen: undefined, clean: kind, was: { ...was, done: true } };
      ahead = [];
      draw();
    },
    /** Something finished, in one step (a colour poured in). */
    add(stroke) {
      held = null;
      all = [...all, { ...stroke, done: true }];
      back = [];
      lastEnd = performance.now();
      changed();
    },
    /** The form in the hand, changed: its points, `turn`, colour. */
    adjust(change) {
      if (!held) return;
      held = fenced({ ...held, ...change });
      all = [...all.slice(0, -1), held];
      soon();
      tell();
    },
    /** It's where it should be: written down. */
    settle: () => held && changed(),
    letGo() {
      if (!held) return;
      held = null;
      draw();
      tell();
    },
    undo() {
      if (active || !all.length) return;
      const last = all.at(-1);
      held = null;
      back = [...back, last];
      all = last.was ? [...all.slice(0, -1), last.was] : all.slice(0, -1);
      painted = -1;
      changed();
    },
    redo() {
      if (active || !back.length) return;
      const next = back.at(-1);
      held = null;
      if (next.was) painted = -1;
      all = [...(next.was ? all.slice(0, -1) : all), next];
      back = back.slice(0, -1);
      changed();
    },
    /** A fresh page; undo brings the old one back. */
    clear() {
      if (active || !all.length) return;
      held = null;
      all = [...all, { tool: "clear" }];
      back = [];
      changed();
    },
    /** Other strokes in their place (moved to fit another window). */
    replace(next) {
      if (next === all) return;
      held = null;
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
