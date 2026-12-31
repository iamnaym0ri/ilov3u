import { getStroke } from "perfect-freehand";
import { phoneZone } from "../../../shared/timeZone.js";
import { PAGE, SIZES as NIBS, traceRing } from "../draw/ink.js";
import { SHAPES, formPaths, isForm, isShape, trace } from "./forms.js";

export { SHAPES, isShape };

/** The papers of our book. `mark`: what's printed on it; `line`: a second tone. Two are only ours: tiny hearts, and a page with the picnic cloth along its edge. */
export const PAPERS = {
  dots: { label: "dotty", fill: "#fffcf6", mark: "#d6b9c4", pattern: "dots" },
  ruled: { label: "lined", fill: "#fffbf4", mark: "#e2cdd3", line: "#f0a3ab", pattern: "lines" },
  hearts: { label: "tiny hearts", fill: "#fffaf3", mark: "#f4c3c4", pattern: "hearts" },
  gingham: { label: "picnic", fill: "#fffdf8", mark: "#e8919b", pattern: "gingham" },
  cream: { label: "cream", fill: "#fff1da", mark: "#e6cda6" },
  lavender: { label: "lilac", fill: "#f1e8ff", mark: "#cdb9ea" },
  night: { label: "night", fill: "#1f1238", mark: "#6d5a9c", pattern: "stars" },
  white: { label: "plain", fill: "#fffefb", mark: "#e4d9d2" },
};
export const SIZES = [4, 10, 24];
/** The sketchbook's quick inks, and every paint in its box. */
export const INKS = ["#674c87", "#d185ad", "#39968e", "#493653", "#edba69"];
export const PALETTE = [
  "#c2243f", "#e96675", "#f6b6cf", "#d185ad", "#f08a5d", "#edba69", "#ffe08a",
  "#a7bf7c", "#39968e", "#2f6b4f", "#8fd3e8", "#365dd7", "#995cf7", "#674c87",
  "#493653", "#6f6879", "#b9aab5", "#ffffff", "#8a4b32", "#f3cfae", "#1b1420",
];
export const BRUSHES = [
  { id: "pen", label: "brush" }, { id: "pencil", label: "pencil" },
  { id: "marker", label: "marker" }, { id: "crayon", label: "crayon" },
];
export function drawingHistory(strokes = [], undone = []) {
  const start = strokes.findLastIndex(stroke => stroke.tool === "clear") + 1;
  return { count: strokes.length - start, canUndo: strokes.length > 0, canRedo: undone.length > 0 };
}

// ---------- wax and graphite ----------
// Their grain is the same on every phone and every repaint: a small tile of noise that goes on without a seam, 128 units
// wide, painted once for each colour.
const TILE = 256;
const grains = {};
function grain(kind) {
  if (grains[kind]) return grains[kind];
  const hash = (x, y, n) => {
    let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(n, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h = Math.imul(h ^ (h >>> 16), 2246822519);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967295;
  };
  const noise = (x, y, cell, n) => {
    const count = TILE / cell, [gx, gy] = [x / cell, y / cell], [ix, iy] = [Math.floor(gx), Math.floor(gy)];
    const [fx, fy] = [gx - ix, gy - iy].map((f) => f * f * (3 - f * 2));
    const at = (a, b) => hash((ix + a) % count, (iy + b) % count, n);
    return (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy;
  };
  const canvas = Object.assign(document.createElement("canvas"), { width: TILE, height: TILE });
  const ctx = canvas.getContext("2d"), picture = ctx.createImageData(TILE, TILE);
  for (let y = 0; y < TILE; y += 1)
    for (let x = 0; x < TILE; x += 1) {
      // Leaning, so it isn't in rows: paper has no rows either.
      const [a, b] = [(x + y) % TILE, (y - x + TILE) % TILE];
      const deep = noise(a, b, 32, 5);
      const n = kind === "crayon" ? noise(x, y, 8, 1) * 0.3 + noise(a, b, 4, 2) * 0.42 + hash(x >> 1, y >> 1, 7) * 0.28 : noise(a, b, 4, 3) * 0.45 + hash(x, y, 4) * 0.55;
      const lit = (low, steep) => Math.min(1, Math.max(0, (n + (deep - 0.5) * 0.22 - low) * steep));
      picture.data[(y * TILE + x) * 4 + 3] = 255 * (kind === "crayon" ? 0.3 + 0.7 * lit(0.3, 5) : 0.4 + 0.52 * lit(0.22, 2.400));
    }
  ctx.putImageData(picture, 0, 0);
  return (grains[kind] = canvas);
}
const coloured = new Map();
function texture(ctx, kind, color) {
  const key = kind + color;
  if (!coloured.has(key)) {
    const tile = Object.assign(document.createElement("canvas"), { width: TILE, height: TILE });
    const paint = tile.getContext("2d");
    paint.drawImage(grain(kind), 0, 0);
    paint.globalCompositeOperation = "source-in";
    paint.fillStyle = color;
    paint.fillRect(0, 0, TILE, TILE);
    if (coloured.size > 24) coloured.delete(coloured.keys().next().value);
    const pattern = ctx.createPattern(tile, "repeat");
    pattern.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, 0, 0]));
    coloured.set(key, pattern);
  }
  return coloured.get(key);
}

// ---------- strokes ----------
const smooth = (points) => {
  const path = new Path2D();
  path.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length - 1; i += 1) path.quadraticCurveTo(points[i][0], points[i][1], (points[i][0] + points[i + 1][0]) / 2, (points[i][1] + points[i + 1][1]) / 2);
  const last = points.at(-1);
  path.lineTo(last[0] + (points.length === 1 ? 0.1 : 0), last[1]);
  return path;
};
const ringOf = (points) => {
  const path = new Path2D();
  traceRing(path, points);
  return path;
};
const NIB = 800 / PAGE;

/**
 * What a stroke is, as paths on the plane: { fills: [path] (coloured in, even-odd), lines: path (drawn `wide`) }. A finished one never
 * changes, so its paths are kept: undo, zooming and moving only paint them again.
 */
function build(stroke) {
  const { tool, points, size } = stroke;
  if (tool === "fill") {
    const path = new Path2D();
    for (const ring of [points, ...(stroke.holes ?? [])]) {
      ring.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
      path.closePath();
    }
    return { fills: [path] };
  }
  if (isForm(tool)) {
    const { filled, lines, wide } = formPaths(stroke);
    const fills = filled.map((some) => {
      const path = new Path2D();
      for (const one of some) trace(path, one);
      return path;
    });
    const drawn = new Path2D();
    for (const one of lines) trace(drawn, one);
    return { fills, lines: lines.length ? drawn : null, wide };
  }
  if (tool === "ink") {
    // The love pen, as a phone paints it too (draw/ink.js), or with a pencil's own pressure.
    const nib = NIBS[size > 13 ? 1 : 0] * NIB, soft = size > 13;
    if (points.length === 1) {
      const dot = new Path2D();
      dot.arc(points[0][0], points[0][1], nib * 0.42 * (stroke.pen ? 0.6 + points[0][2] : 1), 0, Math.PI * 2);
      return { fills: [dot] };
    }
    return { fills: [ringOf(getStroke(points, { size: nib * (stroke.pen ? 1.250 : 1), thinning: stroke.pen ? 0.75 : soft ? 0.5 : 0.62, smoothing: 0.62, streamline: 0.42, simulatePressure: !stroke.pen, start: { taper: nib * 2.2 * (stroke.pen ? 0.5 : 1), cap: true }, end: { taper: nib * 3 * (stroke.pen ? 0.5 : 1), cap: true }, last: stroke.done !== false }))] };
  }
  if (tool === "marker") return { lines: smooth(points), wide: size * 1.6 };
  if (tool === "eraser" && stroke.even) return { lines: smooth(points), wide: size };
  const pencil = tool === "pencil";
  // "round" (the emoji maker's): one even width the whole way, extra smooth, the speed changes nothing.
  const round = tool === "round" || stroke.even;
  const ring = getStroke(points, {
    size: size * (pencil ? 0.38 : 1), thinning: round ? 0 : pencil ? 0.25 : stroke.pen ? 0.7 : 0.5,
    smoothing: round ? 0.7 : pencil ? 0.2 : 0.55, streamline: round ? 0.6 : pencil ? 0.15 : 0.45,
    simulatePressure: round ? false : !stroke.pen, last: stroke.done !== false,
  });
  return { fills: ring.length > 3 ? [ringOf(ring)] : [] };
}
const built = new WeakMap();
const pathsOf = (stroke) => {
  if (!stroke.done) return build(stroke);
  if (!built.has(stroke)) built.set(stroke, build(stroke));
  return built.get(stroke);
};

/** One stroke on a context scaled to the page's 800 units. Answers its paths. */
export function paintStroke(ctx, stroke) {
  const paths = pathsOf(stroke);
  const rubber = stroke.tool === "eraser";
  const wax = stroke.look ?? stroke.tool; // a shape is drawn with what was in the hand
  ctx.save();
  ctx.globalCompositeOperation = rubber ? "destination-out" : stroke.under ? "destination-over" : "source-over";
  ctx.globalAlpha = rubber ? 1 : (stroke.opacity ?? 1) * (wax === "marker" ? 0.4 : 1);
  ctx.fillStyle = ctx.strokeStyle = wax === "crayon" || wax === "pencil" ? texture(ctx, wax, stroke.color) : (stroke.color ?? "#000");
  ctx.lineCap = ctx.lineJoin = "round";
  for (const path of paths.fills ?? []) ctx.fill(path, isForm(stroke.tool) || stroke.tool === "fill" ? "evenodd" : "nonzero");
  if (paths.lines) {
    ctx.lineWidth = paths.wide;
    ctx.stroke(paths.lines);
  }
  ctx.restore();
  return paths;
}
export function renderInk(ctx, strokes, width, height) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width, height);
  appendInk(ctx, strokes, width, height);
}
/** Paints strokes on top of what's already there (renderInk = clear + appendInk). */
export function appendInk(ctx, strokes, width, height) {
  ctx.setTransform(width / 800, 0, 0, width / 800, 0, 0);
  for (const stroke of strokes) {
    if (stroke.tool === "clear") { ctx.clearRect(0, 0, 800, height / width * 800); continue; }
    paintStroke(ctx, stroke);
    if (stroke.mirror) {
      ctx.save(); ctx.translate(800, 0); ctx.scale(-1, 1);
      paintStroke(ctx, stroke); ctx.restore();
    }
  }
}

// ---------- papers ----------
// Its tooth: short pale fibres, always the same ones, a square of them over and over.
const FIBRES = Array.from({ length: 90 }, (_, i) => [((i * 389) % 997) * 0.4012, ((i * 613 + 71) % 991) * 0.4036, ((i * 47) % 180) * 0.0349, 3 + ((i * 7) % 5)]);
/** A heart 10 wide round its own middle. */
const tiny = (ctx, x, y, k, turn) => {
  const [c, s] = [Math.cos(turn) * k, Math.sin(turn) * k], at = (a, b) => [x + a * c - b * s, y + a * s + b * c];
  ctx.moveTo(...at(0, 4.6));
  ctx.bezierCurveTo(...at(-1.500, 3.500), ...at(-5, 0.8), ...at(-5, -1.700));
  ctx.bezierCurveTo(...at(-5, -5), ...at(-1.200, -5.400), ...at(0, -2.500));
  ctx.bezierCurveTo(...at(1.200, -5.400), ...at(5, -5), ...at(5, -1.700));
  ctx.bezierCurveTo(...at(5, 0.8), ...at(1.500, 3.500), ...at(0, 4.6));
};
/**
 * A paper of the book, `width` × `height` dots. `win`: only this part of it ({ x, y, w }, in the page's 800 units), as large as that;
 * `tall`: the whole page's height then.
 */
export function renderPaper(ctx, key, width, height, win = null, tall = 0) {
  const paper = PAPERS[key] ?? PAPERS.white;
  const { x, y, w } = win ?? { x: 0, y: 0, w: 800 };
  const k = width / w, h = height / k, page = tall || h;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = paper.fill;
  ctx.fillRect(0, 0, width, height);
  ctx.setTransform(k, 0, 0, k, -x * k, -y * k);
  const [x1, y1] = [x + w, y + h];
  const steps = (each, from, to, go) => { for (let i = Math.floor(from / each); i * each <= to; i += 1) if (i > 0) go(i * each, i); };
  // Too fine for a small picture of it: left out there.
  if (k > 0.5) {
    ctx.lineCap = "round";
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = paper.mark;
    ctx.globalAlpha = key === "night" ? 0.2 : 0.34;
    ctx.beginPath();
    for (let ty = Math.floor(y / 400) * 400; ty < y1; ty += 400)
      for (let tx = Math.floor(x / 400) * 400; tx < x1; tx += 400)
        for (const [fx, fy, a, long] of FIBRES) {
          ctx.moveTo(tx + fx, ty + fy);
          ctx.lineTo(tx + fx + Math.cos(a) * long, ty + fy + Math.sin(a) * long);
        }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = ctx.strokeStyle = paper.mark;
  if (paper.pattern === "dots") {
    ctx.beginPath();
    steps(24, y, Math.min(y1, page - 4), (py) => steps(24, x, Math.min(x1, 796), (px) => { ctx.moveTo(px + 1.450, py); ctx.arc(px, py, 1.450, 0, Math.PI * 2); }));
    ctx.fill();
  } else if (paper.pattern === "lines") {
    ctx.lineWidth = 1.100;
    ctx.beginPath();
    steps(48, y, Math.min(y1, page - 10), (py, i) => { if (i > 1) { ctx.moveTo(0, py); ctx.lineTo(800, py); } });
    ctx.stroke();
    ctx.strokeStyle = paper.line;
    ctx.beginPath();
    ctx.moveTo(86, 0);
    ctx.lineTo(86, page);
    ctx.stroke();
  } else if (paper.pattern === "hearts") {
    // Every other row stands between, each a little turned.
    ctx.beginPath();
    steps(46, y - 46, Math.min(y1 + 46, page - 14), (py, row) => steps(80, x - 80, Math.min(x1 + 80, 800), (px, i) => { const at = px - (row % 2 ? 60 : 20); if (at > 12 && at < 788) tiny(ctx, at, py, 0.86, (((row * 7 + i * 5) % 7) - 3) * 0.09); }));
    ctx.fill();
  } else if (paper.pattern === "stars") {
    ctx.beginPath();
    steps(50, y, Math.min(y1, page - 8), (py, row) => steps(50, x, Math.min(x1, 790), (px, i) => { const r = (row * 5 + i * 3) % 11 ? 1.300 : 2.700; ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, Math.PI * 2); }));
    ctx.fill();
  } else if (paper.pattern === "gingham") {
    // The picnic cloth along its edge: two thin stripes over two, darker where they cross; inside it the page is free.
    const each = 20, wide = 2;
    ctx.globalAlpha = 0.36;
    for (const [bx, by, bw, bh] of [[0, 0, 800, each * wide], [0, page - each * wide, 800, each * wide], [0, each * wide, each * wide, page - each * wide * 2], [800 - each * wide, each * wide, each * wide, page - each * wide * 2]]) {
      if (bx > x1 || by > y1 || bx + bw < x || by + bh < y) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(bx, by, bw, bh);
      ctx.clip();
      for (let px = Math.floor(bx / (each * 2)) * each * 2; px < bx + bw; px += each * 2) ctx.fillRect(px, by, each, bh);
      const down = by ? page - Math.ceil((page - by) / (each * 2)) * each * 2 + each : 0;
      for (let py = by === page - each * wide ? down : Math.floor(by / (each * 2)) * each * 2; py < by + bh; py += each * 2) ctx.fillRect(bx, py, bw, each);
      ctx.restore();
    }
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 1.400;
    ctx.strokeRect(each * wide + 5, each * wide + 5, 790 - each * wide * 2, page - 10 - each * wide * 2);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** Saved pages grouped by day on the phone's own calendar (its time zone), newest first. */
export function groupArtworksByDate(artworks, timeZone = phoneZone()) {
  const key = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const label = new Intl.DateTimeFormat("en-GB", { timeZone, year: "numeric", month: "long", day: "numeric" });
  const groups = new Map();
  for (const art of [...artworks].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))) {
    const date = new Date(art.createdAt);
    const valid = !Number.isNaN(date.getTime());
    const id = valid ? key.format(date) : "undated";
    if (!groups.has(id)) groups.set(id, { key: id, label: valid ? label.format(date) : "Earlier pages", artworks: [] });
    groups.get(id).artworks.push(art);
  }
  return [...groups.values()];
}
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a"); link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
