// Drawings for the play-together drawing games (doodle post, folded monsters). A drawing is kept in
// the match state (jsonb, rewritten on every move), so it is small: points are whole numbers on a
// page 1000 wide, delta-encoded, with the time between points so the other phone can replay it at
// the speed it was drawn. The server checks every drawing with `checkDrawing`; the phones use the
// same helpers to record and replay. No DOM here, so the server and the tests can import it.
//
// One stroke is a flat array of whole numbers:
//   [kit, gap, x0, y0, dx1, dy1, dt1, dx2, dy2, dt2, ...]
// - kit: ink * 2 + size. ink 0–5 is a colour from INKS, 6 is the eraser; size 0 is thin, 1 is thick.
// - gap: centiseconds since the previous stroke ended (capped at MAX_GAP).
// - x0, y0: where the stroke starts. x runs 0–1000 across the page, y 0–`height` down it (the page's
//   own height in the same units). Points may sit up to MARGIN outside, where a line leaves the page.
// - then one (dx, dy, dt) per further point: the step from the point before, and centiseconds taken.
// A stroke with no further points is a dot.
import { illegal } from "./kit.js";

export const WIDTH = 1000;
export const MARGIN = 60;
/** The six inks: plum, pink, sky, leaf, sunny, cocoa (the phones draw with these exact colours). */
export const INKS = ["#46304f", "#f0649a", "#4fa3ea", "#4cb87c", "#f7c63e", "#a66c4c"];
export const INK_NAMES = ["plum", "pink", "sky", "leaf", "sunny", "cocoa"];
export const ERASER = 6;
/** Line widths in page units: [thin, thick] for inks, and the eraser's own pair. */
export const SIZES = [9, 30];
export const ERASER_SIZES = [30, 70];
/** The longest pause kept between strokes, and inside one, in centiseconds. */
export const MAX_GAP = 600;
export const MAX_DT = 300;

export const kitOf = (ink, size) => ink * 2 + (size ? 1 : 0);
export const inkOf = (kit) => kit >> 1;
export const sizeOf = (kit) => kit & 1;
export const isEraser = (kit) => inkOf(kit) === ERASER;
/** The line width (page units) a stroke is drawn with. */
export const widthOf = (kit) => (isEraser(kit) ? ERASER_SIZES : SIZES)[sizeOf(kit)];

/**
 * Turns one recorded stroke into its compact form. `points` are [x, y, ms] with x, y already whole
 * page units and ms since the stroke began; `gapMs` is the pause before it.
 */
export function encodeStroke({ ink, size, gapMs = 0, points }) {
  const kit = kitOf(ink, size);
  const gap = Math.max(0, Math.min(MAX_GAP, Math.round(gapMs / 10)));
  const [first, ...rest] = points;
  const out = [kit, gap, first[0], first[1]];
  let [px, py] = first;
  let pcs = 0;
  for (const [x, y, ms] of rest) {
    // Whole centiseconds from the stroke's start, so rounding never adds up along a long line.
    const cs = Math.max(pcs, Math.round(ms / 10));
    out.push(x - px, y - py, Math.min(MAX_DT, cs - pcs));
    px = x;
    py = y;
    pcs = cs;
  }
  return out;
}

/** A stroke as { kit, ink, size, eraser, gap, points: [[x, y, cs since its start], ...] }. */
export function decodeStroke(stroke) {
  const [kit, gap, x0, y0] = stroke;
  const points = [[x0, y0, 0]];
  let x = x0;
  let y = y0;
  let t = 0;
  for (let i = 4; i + 2 < stroke.length; i += 3) {
    x += stroke[i];
    y += stroke[i + 1];
    t += stroke[i + 2];
    points.push([x, y, t]);
  }
  return { kit, ink: inkOf(kit), size: sizeOf(kit), eraser: isEraser(kit), gap, points };
}

/** How many points a drawing has (a dot is one). */
export const pointCount = (strokes) => strokes.reduce((sum, stroke) => sum + 1 + Math.max(0, (stroke.length - 4) / 3), 0);
/** The size the drawing takes in the match state (its JSON text), in characters. */
export const drawingChars = (strokes) => JSON.stringify(strokes).length;

/**
 * How full a drawing is against its game's limits, 0–1 (1 = full). Phones show this as the ink pot
 * and stop new strokes past 1, so the server's refusal is only ever for something odd.
 */
export function inkUsed(strokes, limits) {
  return Math.max(strokes.length / limits.strokes, pointCount(strokes) / limits.points, drawingChars(strokes) / limits.chars);
}

/**
 * Drops points that sit within `tolerance` page units of the line through their neighbours
 * (Ramer–Douglas–Peucker), keeping each kept point's own time. `points` are [x, y, ms].
 */
export function simplify(points, tolerance = 1) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a];
    const [bx, by] = points[b];
    const dx = bx - ax;
    const dy = by - ay;
    const length = Math.hypot(dx, dy);
    let far = -1;
    let farthest = tolerance;
    for (let i = a + 1; i < b; i += 1) {
      const [x, y] = points[i];
      const distance = length === 0 ? Math.hypot(x - ax, y - ay) : Math.abs(dy * x - dx * y + bx * ay - by * ax) / length;
      if (distance > farthest) {
        farthest = distance;
        far = i;
      }
    }
    if (far > 0) {
      keep[far] = 1;
      stack.push([a, far], [far, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

const TOO_BIG = "that drawing is too big to post ♡ try one with fewer scribbles";
const MUDDLED = "that drawing didn’t come through, try sending it again?";

/**
 * The server's check on a drawing from a phone: whole numbers in the documented shape, on the page
 * (plus MARGIN), within the game's `limits` ({ chars, strokes, points }). Returns a clean copy, or
 * refuses with a kind message. `height` is the page's height in units.
 */
export function checkDrawing(strokes, { height, limits }) {
  if (!Array.isArray(strokes)) illegal(MUDDLED);
  if (!strokes.length) illegal("draw something first ♡");
  if (strokes.length > limits.strokes) illegal(TOO_BIG);
  let text;
  try {
    text = JSON.stringify(strokes);
  } catch {
    illegal(MUDDLED);
  }
  if (text.length > limits.chars) illegal(TOO_BIG);
  let points = 0;
  let ink = false;
  const clean = strokes.map((stroke) => {
    if (!Array.isArray(stroke) || stroke.length < 4 || (stroke.length - 4) % 3 !== 0) illegal(MUDDLED);
    if (!stroke.every(Number.isSafeInteger)) illegal(MUDDLED);
    const [kit, gap, x0, y0] = stroke;
    if (kit < 0 || kit > kitOf(ERASER, 1) || gap < 0 || gap > MAX_GAP) illegal(MUDDLED);
    let x = x0;
    let y = y0;
    const onPage = () => x >= -MARGIN && x <= WIDTH + MARGIN && y >= -MARGIN && y <= height + MARGIN;
    if (!onPage()) illegal(MUDDLED);
    for (let i = 4; i < stroke.length; i += 3) {
      x += stroke[i];
      y += stroke[i + 1];
      if (!onPage() || stroke[i + 2] < 0 || stroke[i + 2] > MAX_DT) illegal(MUDDLED);
    }
    points += 1 + (stroke.length - 4) / 3;
    if (!isEraser(kit)) ink = true;
    return stroke.slice();
  });
  if (points > limits.points) illegal(TOO_BIG);
  if (!ink) illegal("draw something first ♡");
  return clean;
}

/**
 * The part of a drawing between y = `top` and y = `bottom`, moved up so `top` is 0: what shows
 * through a fold. Lines are cut exactly where they cross the edges (no point outside the band
 * survives), and the cut pieces keep no timing.
 */
export function clipBand(strokes, top, bottom) {
  const out = [];
  const inside = (y) => y >= top && y <= bottom;
  for (const stroke of strokes) {
    const { kit, points } = decodeStroke(stroke);
    const runs = [];
    let run = null;
    const flush = () => {
      if (run?.length) runs.push(run);
      run = null;
    };
    if (points.length === 1) {
      if (inside(points[0][1])) runs.push([points[0]]);
    } else {
      for (let i = 1; i < points.length; i += 1) {
        const [ax, ay] = points[i - 1];
        const [bx, by] = points[i];
        // The stretch of this segment (as a fraction 0–1 along it) that lies inside the band.
        let t0 = 0;
        let t1 = 1;
        if (ay === by) {
          if (!inside(ay)) {
            flush();
            continue;
          }
        } else {
          const ta = (top - ay) / (by - ay);
          const tb = (bottom - ay) / (by - ay);
          t0 = Math.max(0, Math.min(ta, tb));
          t1 = Math.min(1, Math.max(ta, tb));
          if (t0 > t1) {
            flush();
            continue;
          }
        }
        const at = (t) => [Math.round(ax + (bx - ax) * t), Math.min(bottom, Math.max(top, Math.round(ay + (by - ay) * t)))];
        const start = at(t0);
        const end = at(t1);
        if (!run || t0 > 0) {
          flush();
          run = [start];
        }
        run.push(end);
        if (t1 < 1) flush();
      }
      flush();
    }
    for (const piece of runs) out.push(encodeStroke({ ink: inkOf(kit), size: sizeOf(kit), points: piece.map(([x, y]) => [x, y - top, 0]) }));
  }
  return out;
}

/**
 * A band made to fit `maxChars`: each piece a little simpler (it's only a hint of the lines), and if
 * it's still too big, the pieces that reach the bottom edge (the ones to join) are kept first.
 * Order is kept, so an eraser still rubs out what came before it.
 */
export function fitBand(band, bandHeight, maxChars, tolerance = 2) {
  const pieces = band.map((stroke, index) => {
    const { ink, size, points } = decodeStroke(stroke);
    const simple = encodeStroke({ ink, size, points: simplify(points, tolerance) });
    return { index, stroke: simple, touches: points.some(([, y]) => y >= bandHeight - 10), chars: JSON.stringify(simple).length + 1 };
  });
  if (pieces.reduce((sum, piece) => sum + piece.chars, 2) <= maxChars) return pieces.map((piece) => piece.stroke);
  const keep = new Set();
  let used = 2;
  for (const piece of [...pieces.filter((each) => each.touches), ...pieces.filter((each) => !each.touches)]) {
    if (used + piece.chars > maxChars) continue;
    keep.add(piece.index);
    used += piece.chars;
  }
  return pieces.filter((piece) => keep.has(piece.index)).map((piece) => piece.stroke);
}

/** How far (page units) a point is from the segment a–b. */
function distanceToSegment([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/**
 * Where ink reaches the bottom edge of a band (from `clipBand`): "join here" marks for whoever
 * draws the next part. Ink an eraser later rubbed out doesn't count. Returns [{ x, ink }], left to
 * right, nearby touches merged.
 */
export function joinMarks(band, bandHeight, { near = 10, merge = 70, most = 9 } = {}) {
  const strokes = band.map(decodeStroke);
  const rubbed = (point, after) =>
    strokes.slice(after + 1).some((stroke) => {
      if (!stroke.eraser) return false;
      const reach = widthOf(stroke.kit) / 2;
      const pts = stroke.points;
      if (pts.length === 1) return Math.hypot(point[0] - pts[0][0], point[1] - pts[0][1]) <= reach;
      for (let i = 1; i < pts.length; i += 1) if (distanceToSegment(point, pts[i - 1], pts[i]) <= reach) return true;
      return false;
    });
  const touches = [];
  strokes.forEach((stroke, index) => {
    if (stroke.eraser) return;
    for (const point of stroke.points) {
      const [x, y] = point;
      if (y >= bandHeight - near && x >= 0 && x <= WIDTH && !rubbed(point, index)) touches.push({ x, ink: stroke.ink });
    }
  });
  touches.sort((a, b) => a.x - b.x);
  const marks = [];
  for (const touch of touches) {
    const last = marks.at(-1);
    if (last && touch.x - last.to <= merge) last.to = touch.x;
    else marks.push({ from: touch.x, to: touch.x, ink: touch.ink });
  }
  return marks.slice(0, most).map((mark) => ({ x: Math.round((mark.from + mark.to) / 2), ink: mark.ink }));
}
