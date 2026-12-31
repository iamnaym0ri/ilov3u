// The shapes and the stamps, drawn as ilov3u draws: soft corners, a little plump, nothing from a slide programme. One
// description of each, and both ways of using it: a path for the canvas, sharp at any size, and points for a phone, which
// knows only lines (sketchbook/strokes.js toInk). No DOM in here but Path2D's own words; the tests import it.
//
// A form is a stroke with two points, the corners of its box, and `turn` (radians, round its middle). Some keep their
// proportions (`ratio`: high for one wide). Filled, a form is cut like a lino stamp: its small lines are left out of the
// colour, so the paper shows through them.

// ---------- a path in words: "M x y", "L x y", "C …", "Q …", "Z", in any units ----------
function read(text) {
  const out = [];
  for (const [, letter, rest] of text.matchAll(/([MLCQZ])([^MLCQZ]*)/g)) out.push([letter, ...(rest.match(/-?\d*\.?\d+/g) ?? []).map(Number)]);
  return out;
}
const each = (path, move) => path.map(([letter, ...at]) => [letter, ...at.flatMap((_, i) => (i % 2 ? [] : move(at[i], at[i + 1])))]);
/** The path into `to`: a context or a Path2D. */
export function trace(to, path) {
  for (const [letter, ...at] of path) {
    if (letter === "M") to.moveTo(...at);
    else if (letter === "L") to.lineTo(...at);
    else if (letter === "C") to.bezierCurveTo(...at);
    else if (letter === "Q") to.quadraticCurveTo(...at);
    else to.closePath();
  }
}
/** The path as points, `steps` to each bend. */
export function pointsAlong(path, steps = 10) {
  const out = [];
  let first = null;
  for (const [letter, ...at] of path) {
    const [ax, ay] = out.at(-1) ?? [0, 0];
    if (letter === "Z") {
      if (first && Math.hypot(first[0] - ax, first[1] - ay) > 0.01) out.push([...first]);
      continue;
    }
    if (letter === "M" || letter === "L") {
      out.push([at[0], at[1]]);
      if (letter === "M") first = [at[0], at[1]];
      continue;
    }
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps, u = 1 - t;
      out.push(letter === "C"
        ? [0, 1].map((k) => u ** 3 * [ax, ay][k] + 3 * u * u * t * at[k] + 3 * u * t * t * at[2 + k] + t ** 3 * at[4 + k])
        : [0, 1].map((k) => u * u * [ax, ay][k] + 2 * u * t * at[k] + t * t * at[2 + k]));
    }
  }
  return out;
}

// ---------- corners made soft ----------
/** A closed path through `corners`, each rounded by `r` (one number, or one for each). */
function soft(corners, r) {
  const n = corners.length, out = [];
  corners.forEach(([x, y], i) => {
    const [px, py] = corners[(i + n - 1) % n], [qx, qy] = corners[(i + 1) % n];
    const [a, b] = [Math.hypot(px - x, py - y) || 1, Math.hypot(qx - x, qy - y) || 1];
    const cut = Math.min(Array.isArray(r) ? r[i % r.length] : r, a * 0.45, b * 0.45);
    const [ix, iy, ox, oy] = [x + ((px - x) * cut) / a, y + ((py - y) * cut) / a, x + ((qx - x) * cut) / b, y + ((qy - y) * cut) / b];
    out.push([i ? "L" : "M", ix, iy], ["Q", x, y, ox, oy]);
  });
  return [...out, ["Z"]];
}
const ring = (x, y, r, ry = r, turn = 0) => {
  const k = 0.5523, [c, s] = [Math.cos(turn), Math.sin(turn)];
  return each([["M", r, 0], ["C", r, ry * k, r * k, ry, 0, ry], ["C", -r * k, ry, -r, ry * k, -r, 0], ["C", -r, -ry * k, -r * k, -ry, 0, -ry], ["C", r * k, -ry, r, -ry * k, r, 0], ["Z"]], (px, py) => [x + px * c - py * s, y + px * s + py * c]);
};

// ---------- what each looks like ----------
// `part`: a closed outline that can be coloured in. `cut`: a small open line on it. `hole`: a small closed one. `line`: an open
// line beside it, always a line. A form's own box is what its parts take up.
const part = (d, more = {}) => ({ d: typeof d === "string" ? read(d) : d, ...more });
const cuts = (...list) => list.map((d) => (typeof d === "string" ? read(d) : d));
const mirrored = (d, axis = 50) => each(typeof d === "string" ? read(d) : d, (x, y) => [axis * 2 - x, y]);
const both = (d) => [typeof d === "string" ? read(d) : d, mirrored(d)];

const HEART = "M50 91C41 84 7 62 3.500 35C1 15 14 3 28 3C38 3 46 9 50 18C54 9 62 3 72 3C86 3 99 15 96.500 35C93 62 59 84 50 91Z";
const petals = (n, inner, outer, wide) => {
  const at = (r, a) => [50 + r * Math.sin(a), 50 - r * Math.cos(a)];
  const step = (Math.PI * 2) / n;
  const out = [["M", ...at(inner, -step / 2)]];
  for (let i = 0; i < n; i += 1) out.push(["C", ...at(outer, i * step - step * wide), ...at(outer, i * step + step * wide), ...at(inner, (i + 0.5) * step)]);
  return [...out, ["Z"]];
};
const starry = (n, inner, r) => soft(Array.from({ length: n * 2 }, (_, i) => { const a = (Math.PI * i) / n - Math.PI / 2, far = i % 2 ? inner : 50; return [50 + Math.cos(a) * far, 50 + Math.sin(a) * far]; }), r);

const ART = {
  heart: { parts: [part(HEART)], ratio: true },
  star: { parts: [part(starry(5, 25, [9, 5]))], ratio: true },
  sparkle: { parts: [part("M50 0C52 31 69 48 100 50C69 52 52 69 50 100C48 69 31 52 0 50C31 48 48 31 50 0Z")], ratio: true },
  flower: { parts: [part(petals(5, 21, 64, 0.62), { holes: [ring(50, 50, 9.500)] })], ratio: true },
  cloud: { parts: [part("M21 74C8 74 0 65 0.500 54C1 44 9 36.500 19 37C20 24 30 14 43 14C54 14 63 20 67 29.500C82 26 98 36 99 53C100 66 90 74 77 74Z")] },
  moon: { parts: [part("M57 2C33 6 14 26 14 51C14 78 35 98 61 98C74 98 85 93 92.500 84.500C94 82.500 92 80 89.500 80.500C65 85 45 67 45 44C45 28 52 15 62 6.500C64 4.500 61 1.300 57 2Z")], ratio: true },
  bow: {
    parts: [
      ...both("M41 41C33 24 16 12 7 17C-3 23 -3 62 7 68C16 73 33 60 41 48C42.500 46 42.500 43 41 41Z").map((d, i) => part(d, { cuts: cuts(i ? mirrored("M37 42C30 36 24 34 17 34.500") : "M37 42C30 36 24 34 17 34.500", i ? mirrored("M36.500 48C30 52 25 55 19 56") : "M36.500 48C30 52 25 55 19 56") })),
      ...both("M43 57C39 69 31 80 19 88C17.500 89 18 91 20 90.800L29 89.500L32.500 97.500C33.300 99.300 35 99.300 36 97.500C42 88 47 75 48 60.500C46 60 44.500 58.800 43 57Z").map((d) => part(d)),
      part("M50 33.500C55 33.500 58 36 58 44.500C58 53 55 56 50 56C45 56 42 53 42 44.500C42 36 45 33.500 50 33.500Z"),
    ],
    ratio: true,
  },
  bubble: { parts: [part("M50 5C78 5 98 19 98 40.500C98 62 78 76 50 76C45.500 76 41 75.600 37 74.800C30 83.500 20 90.500 9.500 92.500C7.500 92.800 7 91 8.500 89.700C14 84.500 17 77.500 17.500 69C7.500 62 2 52 2 40.500C2 19 22 5 50 5Z")] },

  // ---------- the stamps ----------
  hearts: {
    parts: [part(each(read(HEART), (x, y) => [(x - 50) * 0.62 * 0.97 + (y - 47) * 0.62 * 0.24 + 32, (y - 47) * 0.62 * 0.97 - (x - 50) * 0.62 * 0.24 + 32])), part(each(read(HEART), (x, y) => [(x - 50) * 0.44 * 0.95 - (y - 47) * 0.44 * 0.31 + 76, (y - 47) * 0.44 * 0.95 + (x - 50) * 0.44 * 0.31 + 55]))],
    lines: cuts("M41 60C44 74 30 80 26 74C23 69 32 65 40 73C50 83 62 85 69 75"),
    ratio: true,
  },
  kitten: {
    parts: [part("M13 33C11 20 13 6 18 4C23 2 32 11 38 18.500C46 16 54 16 62 18.500C68 11 77 2 82 4C87 6 89 20 87 33C93 41 96 50 96 59C96 80 76 93 50 93C24 93 4 80 4 59C4 50 7 41 13 33Z", {
      cuts: cuts("M25 55C27.500 49 35.500 49 38 55", "M62 55C64.500 49 72.500 49 75 55", "M50 69C48.500 75.500 41 76.500 38 71.500", "M50 69C51.500 75.500 59 76.500 62 71.500", "M9 62.500L20.500 64", "M11 71.500L21.500 70", "M91 62.500L79.500 64", "M89 71.500L78.500 70", "M20 25C19.500 20 20 16 21 13", "M80 25C80.500 20 80 16 79 13"),
      holes: [read("M50 68C47 65.800 45 64.200 45 62.200C45 59.800 48.500 59.500 50 61.500C51.500 59.500 55 59.800 55 62.200C55 64.200 53 65.800 50 68Z")],
    })],
    ratio: true,
  },
  paw: { parts: [part("M50 45C62 45 79 60 79 74.500C79 86 69 90 60 87C54 85 46 85 40 87C31 90 21 86 21 74.500C21 60 38 45 50 45Z"), part(ring(13, 42, 9, 12.500, -0.42)), part(ring(36, 20, 10, 14, -0.12)), part(ring(64, 20, 10, 14, 0.12)), part(ring(87, 42, 9, 12.500, 0.42))], ratio: true },
  strawberry: {
    parts: [
      part("M50 97C35 93 9 63 9 43C9 30 22 25 33 27.500C39 32 44 33 50 30C56 33 61 32 67 27.500C78 25 91 30 91 43C91 63 65 93 50 97Z", { holes: [[27, 42], [45, 43], [64, 41], [79, 46], [34, 56], [54, 57], [71, 59], [43, 71], [61, 73], [51, 84]].map(([x, y]) => ring(x, y, 1.700, 2.900, (x - 50) * -0.008)) }),
      part("M50 26C45 30 38 28 34 23.500C28 24.500 22 22 19 17C25 13 33 12.500 39 15C38 9 41 4 47 2C49 1.300 51 2.500 51 5C51 9 52.500 12 55 14C62 11.500 74 12 81 17C78 22 72 24.500 66 23.500C62 28 55 30 50 26Z"),
    ],
    ratio: true,
  },
  tulip: {
    parts: [
      part("M50 50C36 50 27 41 27 27C27 18 29 9 33 3C38 5.500 42 9 45 13C46 8 48 4 50 1C52 4 54 8 55 13C58 9 62 5.500 67 3C71 9 73 18 73 27C73 41 64 50 50 50Z", { cuts: cuts("M45 15C40 24 40 35 44 43", "M55 15C60 24 60 35 56 43") }),
      part("M46 97C28 95 14 82 12 62C11.800 60 13.500 59.500 15 60.500C30 68 42 80 46 97Z", { cuts: cuts("M39 88C33 79 27 73 20 69") }),
      part(mirrored("M46 97C28 95 14 82 12 62C11.800 60 13.500 59.500 15 60.500C30 68 42 80 46 97Z"), { cuts: cuts(mirrored("M39 88C33 79 27 73 20 69")) }),
    ],
    lines: cuts("M50 51L50 99"),
    ratio: true,
  },
  letter: {
    parts: [part("M8 14L92 14C96 14 98 16 98 20L98 78C98 82 96 84 92 84L8 84C4 84 2 82 2 78L2 20C2 16 4 14 8 14Z", { cuts: cuts("M7 20.500L40 46", "M93 20.500L60 46", "M7 78.500L33 52.500", "M93 78.500L67 52.500"), holes: [read("M50 65C41 58.500 36 54 36 47.500C36 39 46.500 37.500 50 44.500C53.500 37.500 64 39 64 47.500C64 54 59 58.500 50 65Z")] })],
    ratio: true,
  },
  butterfly: {
    parts: [
      ...both("M47 44C42 22 24 4 9 9C-2 13 0 37 11 46C22 54 38 53 47 49Z").map((d, i) => part(d, { holes: [ring(i ? 78 : 22, 27, 6, 8, i ? 0.6 : -0.6)] })),
      ...both("M47 53C34 54 18 59 15 71C12 84 24 93 33 87C42 81 47 68 47.500 57Z").map((d, i) => part(d, { holes: [ring(i ? 71 : 29, 73, 4.200, 5, 0)] })),
      part("M50 32C52.500 32 53.300 36 53.300 48C53.300 62 52 74 50 78C48 74 46.700 62 46.700 48C46.700 36 47.500 32 50 32Z", { gap: true }),
    ],
    lines: cuts("M49 32C47 22 42 16 36 14", "M51 32C53 22 58 16 64 14"),
    ratio: true,
  },
  teacup: {
    parts: [
      part("M8 44L78 44C80 44 81 45 81 47C80 66 71 82 55 84L31 84C15 82 6 66 5 47C5 45 6 44 8 44Z", { holes: [read("M43 76C33 69.500 28 65 28 59C28 51 38.500 49.500 43 56.500C47.500 49.500 58 51 58 59C58 65 53 69.500 43 76Z")] }),
      part("M10 90L76 90C79 90 79 97 73 97L13 97C7 97 7 90 10 90Z"),
    ],
    lines: cuts("M82 51C96 48 100 58 95 66C91 72 83 74 76 74", "M30 34C25 27 35 22 30 14", "M43 34C38 25 49 19 43 8", "M56 34C51 27 61 22 56 14"),
    ratio: true,
  },
};
// Each in a box of its own, one wide: `parts`, `lines` moved there, `ratio` high for one wide.
for (const art of Object.values(ART)) {
  art.lines ??= [];
  const all = [...art.parts.map((one) => one.d), ...art.lines].flatMap((d) => pointsAlong(d, 24));
  const [xs, ys] = [all.map(([x]) => x), all.map(([, y]) => y)];
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)], [w, h] = [Math.max(...xs) - x0, Math.max(...ys) - y0];
  const into = (d) => each(d, (x, y) => [(x - x0) / w, (y - y0) / h]);
  art.parts = art.parts.map((one) => ({ d: into(one.d), cuts: (one.cuts ?? []).map(into), holes: (one.holes ?? []).map(into) }));
  art.lines = art.lines.map(into);
  art.natural = h / w;
  art.ratio = art.ratio ? h / w : null;
}

export const SHAPES = [
  { id: "line", label: "line" }, { id: "arrow", label: "arrow" }, { id: "rectangle", label: "box" }, { id: "ellipse", label: "circle" }, { id: "triangle", label: "triangle" },
  { id: "heart", label: "heart" }, { id: "star", label: "star" }, { id: "sparkle", label: "sparkle" }, { id: "flower", label: "flower" }, { id: "cloud", label: "cloud" },
  { id: "moon", label: "moon" }, { id: "bow", label: "bow" }, { id: "bubble", label: "speech bubble" },
];
export const STAMPS = [
  { id: "hearts", label: "two hearts" }, { id: "kitten", label: "kitten" }, { id: "paw", label: "paw" }, { id: "strawberry", label: "strawberry" },
  { id: "tulip", label: "tulip" }, { id: "letter", label: "letter" }, { id: "butterfly", label: "butterfly" }, { id: "teacup", label: "cup of tea" },
];
const PLAIN = new Set(["line", "arrow", "rectangle", "ellipse", "triangle"]);
const FORMS = new Set([...PLAIN, ...Object.keys(ART)]), PRINTS = new Set(STAMPS.map((one) => one.id));
export const isForm = (tool) => FORMS.has(tool);
export const isStamp = (tool) => PRINTS.has(tool);
export const isShape = (tool) => isForm(tool) && !isStamp(tool);
/** A line from one end to the other: it has two ends, not a box. */
export const isWay = (tool) => tool === "line" || tool === "arrow";
/** One with something cut out of it when it's filled. */
export const isDetailed = (tool) => Boolean(ART[tool]?.parts.some((one) => one.cuts.length || one.holes.length));
/** How high for one wide, if it keeps its proportions; or null. `natural`: how it looks best. */
export const ratioOf = (tool) => ART[tool]?.ratio ?? null;
export const naturalOf = (tool) => ART[tool]?.natural ?? (tool === "triangle" ? 0.9 : tool === "rectangle" ? 0.8 : 1);

/** The box of a form: { x, y, w, h, turn }, whatever way it was drawn. (Until round 11 a tap left two points in one place.) */
export function boxOf({ points, size = 8, turn = 0 }) {
  const [a, b] = [points[0], points.at(-1)];
  const tap = Math.hypot(b[0] - a[0], b[1] - a[1]) < 4;
  const across = Math.max(28, size * 3);
  if (tap) return { x: a[0] - across / 2, y: a[1] - across / 2, w: across, h: across, turn };
  return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.max(1, Math.abs(a[0] - b[0])), h: Math.max(1, Math.abs(a[1] - b[1])), turn };
}

/** A thin closed ribbon along a line, pointed at both ends: what a knife takes out of a stamp. */
function ribbon(points, wide) {
  const left = [], right = [];
  points.forEach(([x, y], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)], [bx, by] = points[Math.min(points.length - 1, i + 1)];
    const long = Math.hypot(bx - ax, by - ay) || 1;
    const t = i / (points.length - 1), half = (wide / 2) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.6);
    const [nx, ny] = [(-(by - ay) / long) * half, ((bx - ax) / long) * half];
    left.push([x + nx, y + ny]);
    right.push([x - nx, y - ny]);
  });
  return [["M", ...left[0]], ...left.slice(1).map((p) => ["L", ...p]), ...right.reverse().map((p) => ["L", ...p]), ["Z"]];
}

/**
 * A form as paths where it stands: { filled: [[path, …holes]], lines: [path] }. `filled` is coloured in, each with its holes
 * left out; `lines` are drawn with the pen `wide`. An outline has only lines.
 */
export function formPaths(stroke) {
  const { tool, points, size } = stroke;
  const wide = size;
  if (isWay(tool)) {
    const [a, b] = [points[0], points.at(-1)];
    const tap = Math.hypot(b[0] - a[0], b[1] - a[1]) < 4;
    const box = boxOf(stroke);
    const [p, q] = tap ? [[box.x, box.y + box.h], [box.x + box.w, box.y]] : [a, b];
    const lines = [[["M", p[0], p[1]], ["L", q[0], q[1]]]];
    if (tool === "arrow") {
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, angle = Math.atan2(q[1] - p[1], q[0] - p[0]);
      const head = Math.min(long * 0.6, Math.max(size * 2.6, 26 + long * 0.07));
      const wing = (turn) => [q[0] + Math.cos(angle + Math.PI + turn) * head, q[1] + Math.sin(angle + Math.PI + turn) * head];
      const bend = (turn) => [q[0] + Math.cos(angle + Math.PI + turn) * head * 0.45, q[1] + Math.sin(angle + Math.PI + turn) * head * 0.45];
      lines.push([["M", ...wing(0.6)], ["Q", ...bend(0.42), q[0], q[1]], ["Q", ...bend(-0.42), ...wing(-0.6)]]);
    }
    return { filled: [], lines, wide };
  }
  const { x, y, w, h, turn } = boxOf(stroke);
  const [cx, cy, c, s] = [x + w / 2, y + h / 2, Math.cos(turn), Math.sin(turn)];
  const stand = (px, py) => [cx + (px - cx) * c - (py - cy) * s, cy + (px - cx) * s + (py - cy) * c];
  const put = (path) => each(path, (px, py) => stand(x + px * w, y + py * h));
  const least = Math.min(w, h);
  let art = ART[tool];
  if (tool === "rectangle") {
    // Four soft corners, and its sides bow out by a hair.
    const [r, o] = [Math.min(least * 0.3, 7 + least * 0.05), Math.min(3, least * 0.008)];
    art = { parts: [{ raw: [["M", x + r, y], ["Q", cx, y - o, x + w - r, y], ["Q", x + w, y, x + w, y + r], ["Q", x + w + o, cy, x + w, y + h - r], ["Q", x + w, y + h, x + w - r, y + h], ["Q", cx, y + h + o, x + r, y + h], ["Q", x, y + h, x, y + h - r], ["Q", x - o, cy, x, y + r], ["Q", x, y, x + r, y], ["Z"]] }], lines: [] };
  } else if (tool === "ellipse") art = { parts: [{ raw: ring(cx, cy, w / 2, h / 2) }], lines: [] };
  else if (tool === "triangle") art = { parts: [{ raw: soft([[cx, y], [x + w, y + h], [x, y + h]], 8 + least * 0.06) }], lines: [] };
  const lines = [], filled = [];
  const thin = Math.max(1.500, least * 0.04);
  for (const one of art.parts) {
    const edge = one.raw ? each(one.raw, stand) : put(one.d);
    const [holes, knife] = [(one.holes ?? []).map(put), (one.cuts ?? []).map(put)];
    if (stroke.fill === false) lines.push(edge, ...holes, ...knife);
    else filled.push([edge, ...holes, ...knife.map((path) => ribbon(pointsAlong(path, 9), thin))]);
  }
  // A filled one's own lines are as thick as suits its size, whatever is in the hand.
  return { filled, lines: [...lines, ...art.lines.map(put)], wide: stroke.fill === false ? wide : Math.max(2.500, least * 0.055) };
}
