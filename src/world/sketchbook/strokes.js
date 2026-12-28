// One drawing, two places (round 3). The sketchbook's strokes live on one endless plane, 800 units across the page;
// a page of our book and the partner's phone are two windows onto it, so ink drawn in one is already in the other.
//
// What goes to a phone keeps the form it always had (world/draw/ink.js): seven inks, two pens, points with their
// times, a page 1000 wide. `toInk` turns any drawing into that: a crayon becomes a soft pen, a filled heart is
// coloured in with lines, what was rubbed out is cut away. Pure: no DOM (scripts/test-sketchbook.mjs).
import { decodeStroke, encodeStroke, simplify } from "../../../shared/duo/drawing.js";
import { INKS, PAGE, SCREEN_TALL, SIZES } from "../draw/ink.js";
import { lockInk } from "../draw/lockFrame.js";

export const WIDE = 800;
/** The love pen's two widths on the plane: ink.js's nine and twenty-four on a page of a thousand. */
export const PENS = SIZES.map((size) => (size * WIDE) / PAGE);
/** A page of our book, and the square paper of a love note, as tall as wide times this. */
export const BOOK_PAGE = 1.25;
export const NOTE_PAGE = 1;

export const pageWindow = (aspect = BOOK_PAGE) => ({ x: 0, y: 0, w: WIDE, h: WIDE * aspect });
/** Their screen, as wide as the page, with the page's place on it a little under the clock. */
export function phoneWindow(aspect = BOOK_PAGE, tall = SCREEN_TALL) {
  const h = (WIDE * (tall || SCREEN_TALL)) / PAGE;
  return { x: 0, y: -Math.round((h - WIDE * aspect) * 0.62), w: WIDE, h };
}
/** The square note around a page that is taller than it: the whole page, with room at both sides. */
export const noteWindow = (aspect = NOTE_PAGE) => (aspect <= 1 ? pageWindow(1) : { x: (WIDE - WIDE * aspect) / 2, y: 0, w: WIDE * aspect, h: WIDE * aspect });

/** What's on the page now: everything since the last fresh one. */
export const visible = (strokes) => strokes.slice(strokes.findLastIndex((stroke) => stroke.tool === "clear") + 1);

// ---------- where the ink is ----------
export function boundsOf(strokes) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const stroke of visible(strokes)) {
    if (stroke.tool === "eraser") continue;
    const pad = (stroke.size ?? 8) / 2;
    for (const [x, y] of stroke.points ?? []) {
      for (const at of stroke.mirror ? [x, WIDE - x] : [x]) {
        x0 = Math.min(x0, at - pad);
        x1 = Math.max(x1, at + pad);
      }
      y0 = Math.min(y0, y - pad);
      y1 = Math.max(y1, y + pad);
    }
  }
  return Number.isFinite(x0) ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}

/** The strokes moved (and made smaller, if they must be) so all of the ink is inside `win`; the same list if it is already. `pens`: made smaller, a line gets the love pen that's nearest then. */
export function fitStrokes(strokes, win, margin = 28, pens = false) {
  const box = boundsOf(strokes);
  const near = 6;
  if (!box || (box.x >= win.x - near && box.y >= win.y - near && box.x + box.w <= win.x + win.w + near && box.y + box.h <= win.y + win.h + near)) return strokes;
  const k = Math.min(1, (win.w - margin * 2) / box.w, (win.h - margin * 2) / box.h);
  const into = (at, size, low, room) => Math.min(Math.max(at, low + margin), low + room - margin - size);
  const x = into(box.x + (box.w * (1 - k)) / 2, box.w * k, win.x, win.w);
  const y = into(box.y + (box.h * (1 - k)) / 2, box.h * k, win.y, win.h);
  return strokes.map((stroke) => {
    if (!stroke.points) return stroke;
    const { mirror, ...rest } = stroke;
    // A mirrored line keeps its mirror only while the page's middle stays where it is.
    const still = k === 1 && Math.abs(x - box.x) < 0.5;
    const size = pens && k < 1 && stroke.size ? { size: stroke.tool === "eraser" ? stroke.size * k : PENS[stroke.size * k > (PENS[0] + PENS[1]) / 2 ? 1 : 0] } : null;
    return { ...rest, ...size, ...(mirror && still ? { mirror } : {}), points: stroke.points.map(([px, py, ...more]) => [x + (px - box.x) * k, y + (py - box.y) * k, ...more]) };
  });
}

/** Where ink can be in the card on their lock screen (draw/lockFrame.js), on the plane; `win`: their screen's window. */
export function cardWindow(win, tall = SCREEN_TALL) {
  const box = lockInk(tall);
  const k = win.w / PAGE;
  return { x: win.x + box.x * k, y: win.y + box.y * k, w: box.w * k, h: box.h * k };
}
/** What's drawn, inside `card`; the same list if it is already. */
export function intoCard(strokes, card) {
  const flat = visible(strokes).flatMap(({ mirror, ...stroke }) => (mirror ? [stroke, { ...stroke, points: stroke.points.map(([x, ...more]) => [WIDE - x, ...more]) }] : [stroke]));
  const fitted = fitStrokes(flat, card, 0, true);
  return fitted === flat ? strokes : fitted;
}

// ---------- shapes, as lines ----------
const isShape = (tool) => ["line", "rectangle", "ellipse", "heart", "star", "sparkle"].includes(tool);
const bezier = ([ax, ay], [bx, by], [cx, cy], [dx, dy], steps = 10) =>
  Array.from({ length: steps }, (_, i) => {
    const t = (i + 1) / steps, u = 1 - t;
    return [u ** 3 * ax + 3 * u * u * t * bx + 3 * u * t * t * cx + t ** 3 * dx, u ** 3 * ay + 3 * u * u * t * by + 3 * u * t * t * cy + t ** 3 * dy];
  });

/** A shape's edge as points on the plane (studio/drawingTools.js shapePath draws the same one). */
export function shapeEdge(stroke) {
  const [a, b] = [stroke.points[0], stroke.points.at(-1)];
  const tap = Math.hypot(b[0] - a[0], b[1] - a[1]) < 4;
  const across = Math.max(28, stroke.size * 3);
  const x = tap ? a[0] - across / 2 : Math.min(a[0], b[0]);
  const y = tap ? a[1] - across / 2 : Math.min(a[1], b[1]);
  const w = tap ? across : Math.max(1, Math.abs(a[0] - b[0]));
  const h = tap ? across : Math.max(1, Math.abs(a[1] - b[1]));
  if (stroke.tool === "line") return tap ? [[x, y + h], [x + w, y]] : [[a[0], a[1]], [b[0], b[1]]];
  if (stroke.tool === "rectangle") return [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
  if (stroke.tool === "ellipse") return Array.from({ length: 41 }, (_, i) => [x + w / 2 + (Math.cos((i / 40) * Math.PI * 2) * w) / 2, y + h / 2 + (Math.sin((i / 40) * Math.PI * 2) * h) / 2]);
  if (stroke.tool === "heart") {
    const p = (fx, fy) => [x + w * fx, y + h * fy];
    return [p(0.5, 1), ...bezier(p(0.5, 1), p(0.4, 0.82), p(-0.15, 0.45), p(0.04, 0.15)), ...bezier(p(0.04, 0.15), p(0.18, -0.08), p(0.44, 0), p(0.5, 0.23)), ...bezier(p(0.5, 0.23), p(0.56, 0), p(0.82, -0.08), p(0.96, 0.15)), ...bezier(p(0.96, 0.15), p(1.15, 0.45), p(0.6, 0.82), p(0.5, 1))];
  }
  const sides = stroke.tool === "sparkle" ? 4 : 5;
  return Array.from({ length: sides * 2 + 1 }, (_, i) => {
    const angle = (Math.PI * i) / sides - Math.PI / 2, radius = i % 2 ? (sides === 4 ? 0.19 : 0.43) : 1;
    return [x + w / 2 + ((Math.cos(angle) * w) / 2) * radius, y + h / 2 + ((Math.sin(angle) * h) / 2) * radius];
  });
}

/** An edge coloured in by hand: lines back and forth across it, `gap` apart. */
export function colouredIn(edge, gap) {
  const ys = edge.map(([, y]) => y);
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const runs = [];
  const open = [];
  for (let y = top + gap * 0.7, row = 0; y < bottom - gap * 0.4; y += gap, row += 1) {
    const cuts = [];
    for (let i = 1; i < edge.length; i += 1) {
      const [[ax, ay], [bx, by]] = [edge[i - 1], edge[i]];
      if (ay <= y !== by <= y) cuts.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
    }
    cuts.sort((a, b) => a - b);
    for (let k = 0; k * 2 + 1 < cuts.length; k += 1) {
      const pair = [[cuts[k * 2], y], [cuts[k * 2 + 1], y]];
      if (row % 2) pair.reverse();
      if (open[k]) open[k].push(...pair);
      else runs.push((open[k] = pair));
    }
    open.length = Math.min(open.length, Math.floor(cuts.length / 2));
  }
  return runs;
}

// ---------- to the form a phone knows ----------
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** The nearest of the seven inks to any colour: its number, and whether it's that very one. */
export function nearestInk(colour) {
  const exact = INKS.findIndex((ink) => ink.toLowerCase() === String(colour).toLowerCase());
  if (exact >= 0) return { ink: exact, exact: true };
  if (!/^#[0-9a-f]{6}$/i.test(colour ?? "")) return { ink: 0, exact: false };
  const [r, g, b] = rgb(colour);
  let best = 0, least = Infinity;
  INKS.forEach((ink, i) => {
    const [x, y, z] = rgb(ink);
    const far = 2 * (r - x) ** 2 + 4 * (g - y) ** 2 + 3 * (b - z) ** 2;
    if (far < least) [best, least] = [i, far];
  });
  return { ink: best, exact: false };
}

const STEP = 5; // how closely a line is looked at for what was rubbed out, in page units
/** `line` ({ points: [[x, y, ms]] }) without what's within `reach` of the rubber's way. */
function rubbed(line, way, reach) {
  const near = (x, y) => {
    for (let i = 0; i < way.length; i += 1) {
      const [ax, ay] = way[Math.max(0, i - 1)], [bx, by] = way[i];
      const [dx, dy] = [bx - ax, by - ay];
      const t = dx || dy ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))) : 0;
      if (Math.hypot(x - ax - dx * t, y - ay - dy * t) <= reach) return true;
    }
    return false;
  };
  const fine = [];
  line.points.forEach((point, i) => {
    if (i) {
      const from = line.points[i - 1];
      const steps = Math.ceil(Math.hypot(point[0] - from[0], point[1] - from[1]) / STEP);
      for (let s = 1; s < steps; s += 1) fine.push(from.map((value, k) => value + ((point[k] - value) * s) / steps));
    }
    fine.push(point);
  });
  if (!fine.some(([x, y]) => near(x, y))) return [line];
  const runs = [];
  let run = null;
  for (const point of fine) {
    if (near(point[0], point[1])) run = null;
    else if (run) run.push(point);
    else runs.push((run = [point]));
  }
  // A crumb that's left isn't a line any more.
  return runs.filter((points) => points.length > 1).map((points, i) => ({ ...line, gapMs: i ? 60 : line.gapMs, points: points.map(([x, y, ms]) => [x, y, ms - points[0][2]]) }));
}

/**
 * The drawing as a phone gets it, seen through `win`: `{ strokes, simpler }`. `simpler`: something on it can't
 * travel as it is (a crayon, a paint of one's own, a big brush) and goes as the pen nearest to it.
 */
export function toInk(drawn, win) {
  const k = PAGE / win.w;
  let lines = [];
  let simpler = false;
  const put = (points, { ink, size, gapMs }) => points.length && lines.push({ ink, size, gapMs, points });
  for (const stroke of visible(drawn)) {
    const place = ([x, y]) => [(x - win.x) * k, (y - win.y) * k];
    const ways = stroke.mirror ? [(p) => place(p), ([x, y]) => place([WIDE - x, y])] : [(p) => place(p)];
    const width = (stroke.size ?? PENS[0]) * k * (stroke.tool === "marker" ? 1.6 : stroke.tool === "pencil" ? 0.5 : 1);
    if (stroke.tool === "eraser") {
      for (const way of ways) lines = lines.flatMap((line) => rubbed(line, stroke.points.map(way), width / 2 + SIZES[line.size] / 3));
      continue;
    }
    const { ink, exact } = nearestInk(stroke.color);
    const size = width < (SIZES[0] + SIZES[1]) / 2 ? 0 : 1;
    const shape = isShape(stroke.tool);
    if (!exact || (stroke.tool !== "ink" && !shape) || (stroke.opacity ?? 1) < 0.95 || Math.abs(width - SIZES[size]) > SIZES[size] * 0.7) simpler = true;
    for (const [i, way] of ways.entries()) {
      const gapMs = i ? 90 : (stroke.gap ?? 220);
      if (shape) {
        const edge = shapeEdge(stroke).map(way);
        const timed = (points, each) => points.map(([x, y], n) => [x, y, n * each]);
        put(timed(edge, 14), { ink, size, gapMs });
        if (stroke.tool !== "line" && stroke.fill !== false) for (const run of colouredIn(edge, SIZES[1] * 0.62)) put(timed(run, 26), { ink, size: 1, gapMs: 40 });
      } else put(stroke.points.map((point, n) => [...way(point), stroke.t?.[n] ?? n * 12]), { ink, size, gapMs });
    }
  }
  const strokes = lines.map((line) => encodeStroke({ ...line, points: simplify(line.points.map(([x, y, ms]) => [Math.round(x), Math.round(y), Math.max(0, Math.round(ms))]), 0.7) }));
  return { strokes, simpler };
}

/** Compact strokes moved to another page: `k` times as big, then `dx`, `dy` further (page units). */
export const moveInk = (strokes, { k = 1, dx = 0, dy = 0 } = {}) =>
  strokes.map((stroke) => {
    const { ink, size, gap, points } = decodeStroke(stroke);
    return encodeStroke({ ink, size, gapMs: gap * 10, points: points.map(([x, y, cs]) => [Math.round(x * k + dx), Math.round(y * k + dy), cs * 10]) });
  });

/** A drawing (`h`: its page's height, `on`: the screen it lies on) as compact strokes on a screen `tall` high. */
export function ontoPhone({ strokes, h = PAGE, on = null }, tall = SCREEN_TALL) {
  if (on) return h === tall ? strokes : moveInk(strokes, { dy: (tall - h) / 2 });
  return moveInk(strokes, { dy: -(phoneWindow(h / PAGE, tall).y * PAGE) / WIDE });
}
