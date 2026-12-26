// A love note drawn by hand (request 491): the strokes, their timing, and how they're painted.
//
// A drawing travels inside a chat photo (lib/chatItems.js), as `body.drawing`:
//   { v: 1, w: 1000, h: 1000, paper, strokes, under?, back? }
// - strokes: the doodle post's compact strokes (shared/duo/drawing.js encodeStroke): [kit, gap, x0,
//   y0, dx, dy, dt, ...], on a page 1000 wide, with the centiseconds between points, so the other
//   phone replays it at the speed it was drawn. kit = ink * 2 + size; ink 0–6 is a colour of INKS.
// - under: a draw-back's bottom layer, the drawing it answers (its strokes, painted first, no replay).
// - back: the id of the drawing it answers.
// Drawn over the partner's screen (request 503) it's { v: 1, w: 1000, h, on: "lock" | "home", strokes,
// back? }: the page as tall as their screen, and only the ink, no paper; its picture is the ink alone.
// The picture that goes with it (the photo the chat shows, the notification's and the widgets'
// thumbnail) is painted from the same strokes on the same paper, with a little ribbon.
//
// No DOM is needed for the recording and timing helpers (the tests import them); painting takes a
// 2D context.
import { getStroke } from "perfect-freehand";
import { INKS as DUO_INKS, INK_NAMES as DUO_NAMES, decodeStroke, encodeStroke, simplify } from "../../../shared/duo/drawing.js";

export const PAGE = 1000;
export const VERSION = 1;
/** The doodle post's six inks and a cream one for the night paper. */
export const INKS = [...DUO_INKS, "#fff3e2"];
export const INK_NAMES = [...DUO_NAMES, "cream"];
/** Line widths in page units: a fine pen and a soft brush. */
export const SIZES = [9, 24];
export const SIZE_NAMES = ["fine", "soft"];
/** The papers, each with its colours (the picture and the widgets use the same). */
export const PAPERS = {
  cream: { label: "cream", fill: "#fff6ea", mark: "#efdcc8", ink: 0 },
  blush: { label: "blush", fill: "#ffeef1", mark: "#f6cfd8", ink: 0 },
  lined: { label: "lined", fill: "#fffaf4", mark: "#ead9cb", margin: "#f4bccb", ink: 0 },
  dots: { label: "dotty", fill: "#fffbfd", mark: "#ecd0dd", ink: 0 },
  night: { label: "night", fill: "#2e1c26", mark: "#5a3e4d", ink: 6 },
};
/** The screens a drawing can lie on, and how tall one is when they gave no picture of theirs. */
export const SCREENS = ["lock", "home"];
export const SCREEN_TALL = 2174;
const tall = (h) => (Number.isFinite(h) ? Math.round(clamp(h, 1000, 3000)) : SCREEN_TALL);
export const PAPER_KEYS = Object.keys(PAPERS);
/** The ribbon across the top of every note: washi tape in the brand's pink. */
export const RIBBON = { fill: "#f6b6cf", edge: "#ee98bb" };

/** What one love note may hold (the core takes 96 KB of strokes; this keeps well under it). */
export const LIMITS = { strokes: 400, points: 9000, chars: 88_000 };

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

/** A fresh recorder: `begin`, `add` and `end` a stroke as the finger moves (times in ms). */
export function recorder() {
  const strokes = [];
  let active = null;
  let lastEnd = null;
  let points = 0;
  return {
    get strokes() {
      return strokes;
    },
    get active() {
      return active;
    },
    /** How full the page is, 0–1. */
    fullness() {
      return Math.max(strokes.length / LIMITS.strokes, points / LIMITS.points, chars(strokes) / LIMITS.chars);
    },
    begin(x, y, at, { ink, size }) {
      if (strokes.length >= LIMITS.strokes || points >= LIMITS.points) return false;
      active = { ink, size, start: at, gapMs: lastEnd == null ? 0 : Math.max(0, at - lastEnd), points: [[Math.round(x), Math.round(y), 0]] };
      return true;
    },
    add(x, y, at) {
      if (!active) return;
      const point = [Math.round(x), Math.round(y), Math.max(0, Math.round(at - active.start))];
      const last = active.points.at(-1);
      if (last[0] === point[0] && last[1] === point[1]) return;
      active.points.push(point);
    },
    end(at) {
      if (!active) return null;
      const kept = simplify(active.points, 0.7);
      const stroke = encodeStroke({ ink: active.ink, size: active.size, gapMs: active.gapMs, points: kept });
      strokes.push(stroke);
      points += kept.length;
      lastEnd = at;
      active = null;
      return stroke;
    },
    cancel() {
      active = null;
    },
    undo() {
      const gone = strokes.pop();
      if (gone) points -= 1 + (gone.length - 4) / 3;
      return gone ?? null;
    },
    redo(stroke) {
      strokes.push(stroke);
      points += 1 + (stroke.length - 4) / 3;
    },
  };
}

export const chars = (strokes) => JSON.stringify(strokes).length;

/** A drawing as it's sent: mine on top, a draw-back's bottom layer under it, made to fit. */
export function drawingBody({ strokes, paper, under = null, back = null, on = null, h = null }) {
  const body = SCREENS.includes(on) ? { v: VERSION, w: PAGE, h: tall(h), on, strokes } : { v: VERSION, w: PAGE, h: PAGE, paper: PAPERS[paper] ? paper : "cream", strokes };
  if (under?.length) body.under = under;
  if (back) body.back = back;
  return fitDrawing(body);
}

/** Simpler and simpler lines (the bottom layer first) until the drawing fits the core's limit. */
export function fitDrawing(body, maxChars = LIMITS.chars) {
  let fitted = body;
  for (const tolerance of [1.5, 3, 5, 8]) {
    if (JSON.stringify(fitted).length <= maxChars) return fitted;
    const simpler = (list) => list.map((stroke) => {
      const { ink, size, gap, points } = decodeStroke(stroke);
      return encodeStroke({ ink, size, gapMs: gap * 10, points: simplify(points.map(([x, y, cs]) => [x, y, cs * 10]), tolerance) });
    });
    fitted = { ...fitted, ...(fitted.under ? { under: simpler(fitted.under) } : {}) };
    if (JSON.stringify(fitted).length > maxChars) fitted = { ...fitted, strokes: simpler(fitted.strokes) };
  }
  return JSON.stringify(fitted).length <= maxChars ? fitted : null;
}

/** A drawing read back from an item, checked: { paper, on, h, strokes, under, back } or null. */
export function readDrawing(drawing) {
  if (!drawing || typeof drawing !== "object" || !Array.isArray(drawing.strokes)) return null;
  const good = (list) => (Array.isArray(list) ? list.filter((s) => Array.isArray(s) && s.length >= 4 && (s.length - 4) % 3 === 0 && s.every(Number.isFinite)) : []);
  const strokes = good(drawing.strokes);
  if (!strokes.length) return null;
  const on = SCREENS.includes(drawing.on) ? drawing.on : null;
  return { paper: PAPERS[drawing.paper] ? drawing.paper : "cream", on, h: on ? tall(drawing.h) : PAGE, strokes, under: good(drawing.under), back: typeof drawing.back === "string" ? drawing.back : null };
}

/**
 * The replay's timeline: each stroke with its start and end (ms) and its points' times, at the
 * speed it was drawn. Long pauses are shortened (a thought between strokes isn't worth waiting
 * for), and a whole replay is never longer than `most` ms (a long drawing plays faster).
 */
export function timeline(strokes, { gapMost = 900, dtMost = 400, most = 14_000 } = {}) {
  let at = 0;
  const entries = strokes.map((stroke, index) => {
    const decoded = decodeStroke(stroke);
    at += index === 0 ? 0 : clamp(decoded.gap * 10, 90, gapMost);
    const times = [];
    let t = at;
    decoded.points.forEach(([, , cs], i) => {
      if (i > 0) t += Math.min(dtMost, Math.max(0, (cs - decoded.points[i - 1][2]) * 10));
      times.push(t);
    });
    const entry = { stroke: decoded, start: at, end: Math.max(t, at + 16), times };
    at = entry.end;
    return entry;
  });
  const total = at;
  const speed = total > most ? total / most : 1;
  if (speed > 1) for (const entry of entries) {
    entry.start /= speed;
    entry.end /= speed;
    entry.times = entry.times.map((t) => t / speed);
  }
  return { entries, total: total / speed };
}

/** How many of a stroke's points show `t` ms into the replay (0 before it starts). */
export function pointsShown(entry, t) {
  if (t < entry.start) return 0;
  if (t >= entry.end) return entry.times.length;
  let low = 0;
  let high = entry.times.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (entry.times[mid] <= t) low = mid;
    else high = mid - 1;
  }
  return low + 1;
}

/** Where the ink is (page units, padded by each line's width): { x, y, w, h }, or null. */
export function inkBounds(strokes) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const stroke of strokes) {
    const { kit, points } = decodeStroke(stroke);
    const pad = SIZES[kit & 1] / 2;
    for (const [x, y] of points) {
      x0 = Math.min(x0, x - pad);
      y0 = Math.min(y0, y - pad);
      x1 = Math.max(x1, x + pad);
      y1 = Math.max(y1, y + pad);
    }
  }
  return Number.isFinite(x0) ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}

// ---------- painting ----------

/** perfect-freehand's outline for one stroke's points (page units), tapered at both ends. `bold`: a wider pen, for a very small picture. */
export function outline(points, size, done = true, bold = 1) {
  const width = (SIZES[size] ?? SIZES[0]) * bold;
  return getStroke(points, {
    size: width,
    thinning: size ? 0.5 : 0.62,
    smoothing: 0.62,
    streamline: 0.42,
    simulatePressure: true,
    start: { taper: width * 2.2, cap: true },
    end: { taper: width * 3, cap: true },
    last: done,
  });
}

function fillOutline(ctx, ring) {
  if (ring.length < 3) return;
  const mid = (a, b) => (a + b) / 2;
  ctx.beginPath();
  ctx.moveTo(ring[0][0], ring[0][1]);
  for (let i = 1; i < ring.length; i += 1) {
    const [x, y] = ring[i];
    const [nx, ny] = ring[(i + 1) % ring.length];
    ctx.quadraticCurveTo(x, y, mid(x, nx), mid(y, ny));
  }
  ctx.closePath();
  ctx.fill();
}

/** One line of the love pen in the context's own colour: its points in page units, its pen (0 fine, 1 soft). */
export function paintLine(ctx, points, size, done = true, bold = 1) {
  if (points.length === 1) {
    ctx.beginPath();
    ctx.arc(points[0][0], points[0][1], (SIZES[size] ?? SIZES[0]) * 0.42 * bold, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  fillOutline(ctx, outline(points, size, done, bold));
}

/** One stroke (decoded), its first `count` points, on a context already scaled to page units. */
export function paintStroke(ctx, stroke, count = stroke.points.length, done = count >= stroke.points.length, bold = 1) {
  ctx.fillStyle = INKS[stroke.ink] ?? INKS[0];
  paintLine(ctx, stroke.points.slice(0, Math.max(1, count)).map(([x, y]) => [x, y]), stroke.size, done, bold);
}

/** Whole strokes (compact form) onto a context `width` pixels wide (a page is PAGE units). */
export function paintStrokes(ctx, strokes, width, { alpha = 1, bold = [1, 1] } = {}) {
  ctx.save();
  ctx.setTransform(width / PAGE, 0, 0, width / PAGE, 0, 0);
  ctx.globalAlpha = alpha;
  for (const stroke of strokes.map(decodeStroke)) paintStroke(ctx, stroke, undefined, undefined, bold[stroke.size] ?? 1);
  ctx.restore();
}

// Fixed specks, so the paper's grain is the same on every phone and every repaint.
const GRAIN = Array.from({ length: 260 }, (_, i) => [((i * 389) % 997) / 997, ((i * 613 + 71) % 991) / 991, 0.6 + ((i * 7) % 5) * 0.22]);

/** The paper: its colour, a soft grain, and its lines or dots. */
export function paintPaper(ctx, key, width, height = width) {
  const paper = PAPERS[key] ?? PAPERS.cream;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = paper.fill;
  ctx.fillRect(0, 0, width, height);
  const unit = width / PAGE;
  ctx.fillStyle = paper.mark;
  ctx.globalAlpha = 0.45;
  for (const [gx, gy, r] of GRAIN) {
    ctx.beginPath();
    ctx.arc(gx * width, gy * height, r * unit * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (key === "lined") {
    ctx.strokeStyle = paper.mark;
    ctx.lineWidth = Math.max(1, 2.2 * unit);
    for (let y = 150; y < PAGE; y += 70) {
      ctx.beginPath();
      ctx.moveTo(0, y * unit);
      ctx.lineTo(width, y * unit);
      ctx.stroke();
    }
    ctx.strokeStyle = paper.margin;
    ctx.beginPath();
    ctx.moveTo(110 * unit, 0);
    ctx.lineTo(110 * unit, height);
    ctx.stroke();
  } else if (key === "dots" || key === "night") {
    for (let y = 50; y < PAGE; y += 50) for (let x = 50; x < PAGE; x += 50) {
      ctx.beginPath();
      ctx.arc(x * unit, y * unit, 3 * unit, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** The ribbon: a strip of washi tape across the top, a little crooked, its ends torn. */
export function paintRibbon(ctx, width) {
  const unit = width / PAGE;
  ctx.save();
  ctx.setTransform(unit, 0, 0, unit, 0, 0);
  ctx.translate(500, 34);
  ctx.rotate(-0.045);
  ctx.globalAlpha = 0.86;
  ctx.fillStyle = RIBBON.fill;
  ctx.beginPath();
  const half = 120;
  const tall = 30;
  ctx.moveTo(-half, -tall);
  for (let i = 0; i <= 6; i += 1) ctx.lineTo(half + (i % 2 ? 7 : 0), -tall + (i * tall * 2) / 6);
  for (let i = 0; i <= 6; i += 1) ctx.lineTo(-half - (i % 2 ? 7 : 0), tall - (i * tall * 2) / 6);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = RIBBON.edge;
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 9]);
  ctx.beginPath();
  ctx.moveTo(-half + 14, -tall + 9);
  ctx.lineTo(half - 14, -tall + 9);
  ctx.moveTo(-half + 14, tall - 9);
  ctx.lineTo(half - 14, tall - 9);
  ctx.stroke();
  ctx.restore();
}

/** The picture that goes with a love note: paper, the bottom layer, the strokes and the ribbon; only the ink for one on a screen. */
export function paintPicture(ctx, { paper, strokes, under = [], on = null }, width) {
  if (on) return paintStrokes(ctx, strokes, width);
  paintPaper(ctx, paper, width);
  if (under.length) paintStrokes(ctx, under, width);
  paintStrokes(ctx, strokes, width);
  paintRibbon(ctx, width);
}

/** The picture as a PNG file (the photo the chat shows; the app makes its thumbnail). */
export async function pictureFile(drawing, width = PAGE) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = Math.round((width * drawing.h) / PAGE);
  paintPicture(canvas.getContext("2d"), drawing, width);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  canvas.width = canvas.height = 0;
  if (!blob) throw new Error("the picture couldn’t be made, try again?");
  return new File([blob], `love-note-${Date.now()}.png`, { type: "image/png" });
}

// ---------- wiped off like a wet window (request 503) ----------

/** How far a hand wipes around where it is, in page units, and how much wiped is all of it. */
export const WIPE = { reach: 150, enough: 0.5, travel: 1500 };

/**
 * What a finger has wiped: `move(x, y)` in page units says how much of the ink is gone (0–1), told by the
 * strokes' own points; `done()` once half of it is, or the hand has gone a good way across.
 */
export function wiper(strokes, { reach = WIPE.reach, enough = WIPE.enough, travel = WIPE.travel } = {}) {
  const left = strokes.flatMap((stroke) => decodeStroke(stroke).points.map(([x, y]) => [x, y]));
  const all = Math.max(1, left.length);
  let last = null;
  let gone = 0;
  const near = (x, y) => {
    for (let i = left.length - 1; i >= 0; i -= 1) if (Math.hypot(left[i][0] - x, left[i][1] - y) <= reach) left.splice(i, 1);
  };
  return {
    lift() {
      last = null;
    },
    move(x, y) {
      const far = last ? Math.hypot(x - last[0], y - last[1]) : 0;
      gone += far;
      // A quick swipe leaves big steps: everything between them is wiped too.
      const steps = Math.max(1, Math.ceil(far / (reach / 2)));
      for (let i = 1; i <= steps; i += 1) near(last ? last[0] + ((x - last[0]) * i) / steps : x, last ? last[1] + ((y - last[1]) * i) / steps : y);
      last = [x, y];
      return 1 - left.length / all;
    },
    done: () => 1 - left.length / all >= enough || gone >= travel,
  };
}
