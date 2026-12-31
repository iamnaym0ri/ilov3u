// One drawing, two places (round 3). The sketchbook's strokes live on one endless plane, 800 units across the page;
// a page of our book and the partner's phone are two windows onto it, so ink drawn in one is already in the other.
//
// What goes to a phone keeps the form it always had (world/draw/ink.js): seven inks, two pens, points with their
// times, a page 1000 wide. `toInk` turns any drawing into that: a crayon becomes a soft pen, a filled heart is
// coloured in with lines, what was rubbed out is cut away. Pure: no DOM (scripts/test-sketchbook.mjs).
import { decodeStroke, encodeStroke, simplify } from "../../../shared/duo/drawing.js";
import { INKS, PAGE, SCREEN_TALL, SIZES } from "../draw/ink.js";
import { lockInk } from "../draw/lockFrame.js";
import { formPaths, isDetailed, isForm, isWay, pointsAlong } from "../studio/forms.js";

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
/** Points no part of it goes beyond: its own, or for a form the four corners of its box, as it's turned. */
export function outerPoints(stroke) {
  const points = stroke.points ?? [];
  if (!isForm(stroke.tool) || isWay(stroke.tool) || points.length < 2) return points;
  const [[ax, ay], [bx, by]] = [points[0], points.at(-1)];
  const { turn = 0 } = stroke;
  if (!turn) return [[ax, ay], [bx, by]];
  const [cx, cy, c, s] = [(ax + bx) / 2, (ay + by) / 2, Math.cos(turn), Math.sin(turn)];
  return [[ax, ay], [bx, ay], [bx, by], [ax, by]].map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
}
export function boundsOf(strokes) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const stroke of visible(strokes)) {
    if (stroke.tool === "eraser") continue;
    const pad = stroke.tool === "fill" ? 0 : (stroke.size ?? 8) / 2;
    for (const [x, y] of outerPoints(stroke)) {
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
    const put = ([px, py, ...more]) => [x + (px - box.x) * k, y + (py - box.y) * k, ...more];
    return { ...rest, ...size, ...(mirror && still ? { mirror } : {}), points: stroke.points.map(put), ...(stroke.holes ? { holes: stroke.holes.map((ring) => ring.map(put)) } : {}) };
  });
}

/** Where ink can be in the card on their lock screen (draw/lockFrame.js), on the plane; `win`: their screen's window. */
export function cardWindow(win, tall = SCREEN_TALL) {
  const box = lockInk(tall);
  const k = win.w / PAGE;
  return { x: win.x + box.x * k, y: win.y + box.y * k, w: box.w * k, h: box.h * k };
}
/** A stroke as the page's mirror shows it. */
export function flipped({ mirror, ...stroke }) { // eslint-disable-line no-unused-vars
  const over = ([x, ...more]) => [WIDE - x, ...more];
  return { ...stroke, points: stroke.points.map(over), ...(stroke.holes ? { holes: stroke.holes.map((ring) => ring.map(over)) } : {}), ...(stroke.turn ? { turn: -stroke.turn } : {}) };
}
/** What's drawn, inside `card`; the same list if it is already. */
export function intoCard(strokes, card) {
  const flat = visible(strokes).flatMap(({ mirror, ...stroke }) => (mirror ? [stroke, flipped(stroke)] : [stroke]));
  const fitted = fitStrokes(flat, card, 0, true);
  return fitted === flat ? strokes : fitted;
}

// ---------- shapes, as lines ----------
/** A shape's edge as points on the plane: what studio/forms.js paints, its first part. */
export function shapeEdge(stroke) {
  const { filled, lines } = formPaths(stroke);
  return pointsAlong(filled[0]?.[0] ?? lines[0]);
}

/**
 * An edge coloured in by hand: lines back and forth across it, `gap` apart. `edge`: closed points, or several such rings (what lies
 * inside the inner ones stays free). `inset`: how far the pen's middle stays from the edge.
 */
export function colouredIn(edge, gap, inset = 0) {
  const rings = Array.isArray(edge[0]?.[0]) ? edge : [edge];
  const ys = rings[0].map(([, y]) => y);
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  // As many rows as fit evenly, the first and last as far from the edge as the others are from each other.
  const rows = Math.max(1, Math.round((bottom - top - gap * 0.7) / gap));
  const each = (bottom - top - gap * 1.100) / Math.max(1, rows - 1);
  const runs = [];
  let open = [];
  for (let row = 0; row < rows; row += 1) {
    const y = rows === 1 ? (top + bottom) / 2 : top + gap * 0.55 + row * each;
    const cuts = [];
    for (const ring of rings)
      for (let i = 0; i < ring.length; i += 1) {
        const [[ax, ay], [bx, by]] = [ring[i], ring[(i + 1) % ring.length]];
        if (ay <= y !== by <= y) cuts.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
      }
    cuts.sort((a, b) => a - b);
    const next = [];
    for (let k = 0; k * 2 + 1 < cuts.length; k += 1) {
      const [from, to] = [cuts[k * 2], cuts[k * 2 + 1]];
      const air = Math.min(inset, (to - from) / 2 - 0.5);
      if (air < 0) continue;
      // It goes on with the line that ended nearest above it, if the way there stays inside; else a new one begins.
      const above = open.find((run) => !run.taken && run.from < to && run.to > from);
      const ends = [[from + air, y], [to - air, y]];
      const run = above ?? { points: [] };
      if (above) above.taken = true;
      else runs.push(run.points);
      const last = run.points.at(-1);
      if (last && Math.abs(last[0] - ends[1][0]) < Math.abs(last[0] - ends[0][0])) ends.reverse();
      run.points.push(...ends);
      next.push({ points: run.points, from, to });
    }
    open = next;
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

/** The love pen runs a little behind the finger and cuts corners short: a line that isn't a finger's waits at each corner until the pen is there. */
function steadied(points) {
  const out = [];
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  points.forEach((point, i) => {
    const [before, after] = [points[i - 1], points[i + 1]];
    if (before && near(before, point) < 1.500 && after) return;
    out.push(point);
    if (!before || !after) return;
    const bend = Math.abs(Math.atan2(Math.sin(Math.atan2(after[1] - point[1], after[0] - point[0]) - Math.atan2(point[1] - before[1], point[0] - before[0])), Math.cos(Math.atan2(after[1] - point[1], after[0] - point[0]) - Math.atan2(point[1] - before[1], point[0] - before[0]))));
    const way = near(before, point);
    if (bend < 0.35 || way < 12) return;
    const [ux, uy] = [(point[0] - before[0]) / way, (point[1] - before[1]) / way];
    for (const back of way > 60 ? [1.500, 0, 1.500] : [1.500, 0]) out.push([point[0] - ux * back, point[1] - uy * back]);
  });
  return out;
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
  const put = (points, { ink, size, gapMs, exact = false }) => points.length && lines.push({ ink, size, gapMs, points, exact });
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
    const shape = isForm(stroke.tool), poured = stroke.tool === "fill";
    if (!exact || stroke.look || (stroke.tool !== "ink" && !shape && !poured) || (stroke.opacity ?? 1) < 0.95 || (!poured && Math.abs(width - SIZES[size]) > SIZES[size] * 0.7)) simpler = true;
    for (const [i, way] of ways.entries()) {
      const gapMs = i ? 90 : (stroke.gap ?? 220);
      const timed = (points, each) => points.map(([x, y], n) => [x, y, n * each]);
      const exact = (points, how) => put(timed(steadied(points), 9), { ...how, exact: true });
      const colour = (rings) => {
        for (const run of colouredIn(rings, SIZES[1] * 0.4, SIZES[1] * 0.33)) exact(run, { ink, size: 1, gapMs: 40 });
      };
      if (poured) colour([stroke.points, ...(stroke.holes ?? [])].map((ring) => ring.map(way)));
      else if (shape) {
        // What's cut out of a stamp is finer than the pen: there it's a drawing in lines.
        const lined = stroke.fill !== false && isDetailed(stroke.tool);
        if (lined) simpler = true;
        const { filled, lines: drawn } = formPaths(lined ? { ...stroke, fill: false } : stroke);
        for (const [edge] of filled) {
          const around = pointsAlong(edge, 12).map(way);
          colour([around]);
          exact(around, { ink, size: 0, gapMs: 60 });
        }
        for (const path of drawn) exact(pointsAlong(path, 12).map(way), { ink, size: lined ? 0 : size, gapMs });
      } else put(stroke.points.map((point, n) => [...way(point), stroke.t?.[n] ?? n * 12]), { ink, size, gapMs });
    }
  }
  const strokes = lines.map(({ exact, ...line }) => {
    const points = line.points.map(([x, y, ms]) => [Math.round(x), Math.round(y), Math.max(0, Math.round(ms))]);
    return encodeStroke({ ...line, points: exact ? points : simplify(points, 0.7) });
  });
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
