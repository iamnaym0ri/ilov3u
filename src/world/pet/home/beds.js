// The beds it can have: a basket of willow, a round soft one, a small house, a cardboard box. Each is two drawings: what lies behind
// the pet (`back`) and what it looks over (`front`). All of them are measured in the pet's own units (body/draw.js): the ground is 0,
// up is less than 0, the middle is 0; the cushion lies 20 up, the edge in front is 26 high in the middle. Pure: text in, text out.
// Nothing in here has an id or a clip: the same bed may stand in three places at once.
import { bedOr } from "../../../lib/petWear.js";
import { RAD } from "../body/bones.js";

export const INK = "#46152a";
const LINE = 2.3;
const r = (v) => Math.round(v * 10) / 10;
const P = ([x, y]) => `${r(x)} ${r(y)}`;
const ink = (width = LINE) => `stroke="${INK}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`;
const path = (d, fill, more = "") => `<path d="${d}" fill="${fill}"${more && ` ${more}`}/>`;
const stroke = (d, color, width, more = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${more && ` ${more}`}/>`;
const through = (pts, start = "M") => pts.map((p, i) => `${i ? "L" : start}${P(p)}`).join("");
/** A soft line through points. */
const soft = (pts, start = "M") => {
  let d = `${start}${P(pts[0])}`;
  for (let i = 1; i < pts.length - 1; i++) d += `Q${P(pts[i])} ${P(i === pts.length - 2 ? pts[i + 1] : [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2])}`;
  return d;
};
const range = (n, from, to) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));
const escape = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.codePointAt(0)};`);
const HEART = (x, y, k) => `M${P([x, y + 3.4 * k])}C${P([x - 7.1 * k, y - 1.2 * k])} ${P([x - 2.9 * k, y - 5.3 * k])} ${P([x, y - 1.5 * k])}C${P([x + 2.9 * k, y - 5.3 * k])} ${P([x + 7.1 * k, y - 1.2 * k])} ${P([x, y + 3.4 * k])}Z`;

// ---------- a round thing: its opening is an oval seen from a little above ----------
/** `W`, `B`: half as wide as its edge and its foot; `y`: how high the oval of the edge lies; `f`, `b`: how far it comes forward and back. */
const round = ({ W = 55, B = 46, y = -34, f = 8, b = 10, foot = -5.4, fy = 4.6 } = {}) => {
  const edge = (t, out = 0, up = 0) => [(W + out) * Math.sin(t * 90 * RAD), y + f * Math.cos(t * 90 * RAD) - up];
  const behind = (t, out = 0, up = 0) => [(W + out) * Math.sin(t * 90 * RAD), y - b * Math.cos(t * 90 * RAD) - up];
  const base = (t) => [B * Math.sin(t * 90 * RAD), foot + fy * Math.cos(t * 90 * RAD)];
  /** On its wall: `t` from its left end to its right one, `v` from the edge down to the foot, a little round. */
  const wall = (t, v, out = 0) => {
    const [a, z] = [edge(t), base(t)], belly = Math.sin(v * 180 * RAD) * 1.6;
    return [(a[0] + (z[0] - a[0]) * v) * (1 + (belly + out) / W), a[1] + (z[1] - a[1]) * v];
  };
  return { edge, behind, base, wall };
};

/** The cushion in it, and how it's lain on: a dent, a fold or two. */
const cushion = (o, { c, light, deep, seam }, { dent = true, top = -35.4, wide = 47 } = {}) => {
  const d = `M${P([-wide, top + 5])}C${P([-wide + 2, top - 3.6])} ${P([-24, top - 5.6])} ${P([0, top - 5.4])}S${P([wide - 2, top - 3.6])} ${P([wide, top + 5])}C${P([wide, top + 13])} ${P([22, top + 16])} ${P([0, top + 16])}S${P([-wide, top + 13])} ${P([-wide, top + 5])}Z`;
  return (
    path(d, c, `stroke="${INK}" stroke-width="1.8"`) +
    path(`M${P([-wide + 3, top + 3.4])}C${P([-34, top - 3.4])} ${P([-18, top - 4])} ${P([0, top - 3.9])}S${P([34, top - 3.4])} ${P([wide - 3, top + 3.4])}C${P([30, top - 0.6])} ${P([14, top - 1.4])} ${P([0, top - 1.4])}S${P([-30, top - 0.6])} ${P([-wide + 3, top + 3.4])}Z`, light) +
    stroke(`M${P([-wide + 3.4, top + 5.6])}C${P([-30, top + 1])} ${P([-14, top + 0.4])} ${P([0, top + 0.4])}S${P([30, top + 1])} ${P([wide - 3.4, top + 5.6])}`, seam, 0.9, `stroke-dasharray="1.9 1.7"`) +
    (dent
      ? path(`M${P([-31, top + 7.6])}C${P([-27, top + 2.6])} ${P([-13, top + 1.8])} ${P([1, top + 2])}S${P([27, top + 3])} ${P([30, top + 7.6])}C${P([26, top + 12])} ${P([-26, top + 12])} ${P([-31, top + 7.6])}Z`, deep) +
        path(`M${P([-24, top + 7.8])}C${P([-19, top + 5])} ${P([-8, top + 4.4])} ${P([2, top + 4.5])}S${P([20, top + 5.3])} ${P([23, top + 8])}C${P([16, top + 11])} ${P([-18, top + 11])} ${P([-24, top + 7.8])}Z`, seam, `opacity=".55"`) +
        stroke(`M${P([-34, top + 4.4])}l${P([-4.6, -2.6])}M${P([-30, top + 2.4])}l${P([-2.8, -2.6])}M${P([33.6, top + 4.6])}l${P([4.4, -2.4])}M${P([29.6, top + 2.6])}l${P([2.6, -2.8])}`, deep, 1.1)
      : "")
  );
};

/** Its name on a small label, sewn or tied on. `y`: its middle. */
const label = (name, { x = 0, y = -10, wide = null, paper = "#fff6e6", edge = "#e6cfa8", color = "#8d2440", tilt = 0, holes = true } = {}) => {
  const n = Array.from(String(name ?? "")).length;
  if (!n) return "";
  const w = wide ?? Math.max(21, Math.min(41, 9 + n * 4.3)), h = 11.4, size = Math.min(8.4, (w - 7.4) / (n * 0.53));
  return (
    `<g transform="translate(${r(x)} ${r(y)}) rotate(${tilt})">` +
    `<rect x="${r(-w / 2)}" y="${-h / 2}" width="${r(w)}" height="${h}" rx="2.6" fill="${edge}" ${ink(1.9)}/>` +
    `<rect x="${r(-w / 2)}" y="${-h / 2}" width="${r(w)}" height="${h - 1.3}" rx="2.5" fill="${paper}"/>` +
    (holes ? stroke(`M${P([-w / 2 + 1.7, -1.9])}v3.400M${P([w / 2 - 1.7, -1.9])}v3.400`, "#db2f51", 1) : "") +
    `<text x="0" y="${r(size * 0.31 - 0.3)}" text-anchor="middle" font-size="${r(size)}" font-weight="700" fill="${color}" style="font-family:var(--font-hand)">${escape(name)}</text></g>`
  );
};

// ---------- a basket of willow ----------
const WILLOW = { dark: "#7a4a28", shade: "#a66b3a", c: "#cf9052", light: "#eab67c", high: "#ffdda9" };
/** Strands going over and under, row by row: each that comes out is a small swelling. */
const weave = (at, { cols, rows, c = WILLOW, from = -0.97, to = 0.97, grow = 1 }) => {
  const over = [], low = [], high = [], stakes = [];
  const step = (to - from) / cols;
  for (let j = 0; j < rows; j++)
    for (let i = -1; i <= cols; i++) {
      const mid = from + (i + 0.5 + (j % 2 ? 0.5 : 0)) * step;
      const [a, b] = [Math.max(from, mid - step * 0.62 * grow), Math.min(to, mid + step * 0.62 * grow)];
      if (b - a < step * 0.25) continue;
      const v = (j + 0.5) / rows, q = 0.56 / rows;
      const [l, t, m, z] = [at(a, v), at((a + b) / 2, v - q), at(b, v), at((a + b) / 2, v + q)];
      over.push(`M${P(l)}Q${P([t[0], t[1] * 2 - (l[1] + m[1]) / 2])} ${P(m)}Q${P([z[0], z[1] * 2 - (l[1] + m[1]) / 2])} ${P(l)}Z`);
      const k = 0.46;
      low.push(`M${P([l[0] + (m[0] - l[0]) * 0.1, l[1] + 0.5])}Q${P([z[0], z[1] * 1.9 - (l[1] + m[1]) * 0.45])} ${P([m[0] - (m[0] - l[0]) * 0.1, m[1] + 0.5])}Q${P([z[0], z[1] + k])} ${P([l[0] + (m[0] - l[0]) * 0.1, l[1] + 0.5])}Z`);
      high.push(`M${P([l[0] + (m[0] - l[0]) * 0.28, l[1] - 1])}Q${P([t[0], t[1] * 1.5 - (l[1] + m[1]) * 0.25])} ${P([m[0] - (m[0] - l[0]) * 0.34, m[1] - 1.1])}`);
      if (j === 0) stakes.push(`M${P(at(from + (i + 1) * step, 0))}L${P(at(from + (i + 1) * step, 1))}`);
    }
  return stroke(stakes.join(""), c.dark, 1.5) + path(over.join(""), c.c, `stroke="${c.dark}" stroke-width=".8" stroke-linejoin="round"`) + path(low.join(""), c.shade) + stroke(high.join(""), c.light, 1);
};
/** A rope laid of two strands along a line `at(t)`. */
const rope = (at, { n, from = -1, to = 1, thick = 3.5, lean = 1.1, line = LINE * 1.5, c = WILLOW }) => {
  const step = (to - from) / n, all = [], shade = [], high = [];
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(from + (i - 0.1) * step), at(from + (i + 1.1) * step)];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, [ux, uy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], [nx, ny] = [-uy * thick * lean, ux * thick * lean];
    const put = (u, v) => [a[0] + ux * long * u + nx * v, a[1] + uy * long * u + ny * v];
    all.push(`M${P(put(-0.1, 0.95))}C${P(put(-0.25, 0.1))} ${P(put(0.3, -1.05))} ${P(put(1.1, -0.95))}C${P(put(1.25, -0.1))} ${P(put(0.7, 1.05))} ${P(put(-0.1, 0.95))}Z`);
    shade.push(`M${P(put(0.04, 0.86))}C${P(put(0.6, 0.92))} ${P(put(1.02, 0.1))} ${P(put(1.08, -0.5))}C${P(put(0.9, 0.06))} ${P(put(0.55, 0.52))} ${P(put(0.04, 0.86))}Z`);
    high.push(`M${P(put(0.14, 0.02))}Q${P(put(0.36, -0.58))} ${P(put(0.78, -0.66))}`);
  }
  return stroke(through(range(40, from, to).map((t) => at(t))), INK, thick * 2 + line) + path(all.join(""), c.c, `stroke="${c.dark}" stroke-width=".9" stroke-linejoin="round"`) + path(shade.join(""), c.shade) + stroke(high.join(""), c.high, 1.1);
};

/** A woollen blanket over the edge, `from` and `to`: where along it; it ends in a fringe. */
const blanket = (o, { from = -0.78, to = -0.34, long = 15, c = "#db4a63", light = "#f58ca0", deep = "#b02c48", two = "#fff1e6", tilt = 0, up = 4.6 } = {}) => {
  const ts = range(9, from, to);
  const wave = (i) => Math.sin(i * 1.55) * 0.7;
  const head = ts.map((t, i) => { const [x, y] = o.edge(t, 1.2); return [x, y - up + wave(i) * 0.3]; });
  const end = ts.map((t, i) => { const [x, y] = o.edge(t, 2.2); return [x + tilt * long * 0.5, y + long + wave(i) + (i / 8 - 0.5) * tilt * 9]; });
  const line = (v, off = 0) => ts.map((t, i) => [head[i][0] + (end[i][0] - head[i][0]) * v, head[i][1] + (end[i][1] - head[i][1]) * v + off]);
  const body = `${soft(head)}${soft([...end].reverse(), "L")}Z`;
  const fringe = range(8, 0.03, 0.97).map((k) => { const i = Math.min(7, Math.floor(k * 8)), e = k * 8 - i; const [x, y] = [end[i][0] + (end[i + 1][0] - end[i][0]) * e, end[i][1] + (end[i + 1][1] - end[i][1]) * e]; return `M${P([x, y - 0.4])}l${P([tilt * 1.6 + Math.sin(k * 21) * 0.4, 3.1])}`; }).join("");
  const stripes = [0.5, 0.86].map((v) => stroke(soft(line(v)), two, 1.9)).join("") + stroke(soft(line(0.68)), light, 1.1);
  const k = (v, i) => line(v)[i];
  const folds = stroke(`M${P(k(0.34, 2))}L${P(k(0.98, 2))}M${P(k(0.42, 6))}L${P(k(0.98, 6))}`, deep, 1.2, `opacity=".8"`);
  const roll = path(`${soft(line(0))}${soft(line(0.24).reverse(), "L")}Z`, light);
  return stroke(fringe, INK, 3.3) + path(body, c, ink(LINE * 1.6)) + stroke(fringe, two, 1.2) + path(body, c) + folds + stripes + roll + stroke(soft(line(0.25)), deep, 0.9);
};

const wicker = ({ name, warm = true, mess = false }) => {
  const o = round();
  const back =
    path(`${through(range(25, -1, 1).map((t) => o.behind(t, 1)))}${through(range(25, 1, -1).map((t) => o.edge(t)), "L")}Z`, WILLOW.dark, ink(LINE)) +
    weave((t, v) => { const [x, y] = o.behind(t * 0.98); return [x * (1 - v * 0.05), y + 2 + v * 15 * Math.cos(t * 78 * RAD)]; }, { cols: 11, rows: 3, c: { dark: "#5f3719", c: "#94602f", shade: "#7c4c26", light: "#b57d49" } }) +
    cushion(o, { c: "#f6cfc4", light: "#ffeade", deep: "#e7aca6", seam: "#d78f90" }, { dent: warm }) +
    rope((t) => o.behind(t, 0.4), { n: 20, thick: 2.9, from: -0.95, to: 0.95 });
  const front =
    path(`${through(range(25, -1, 1).map((t) => o.edge(t)))}${through(range(25, 1, -1).map((t) => o.base(t)), "L")}Z`, WILLOW.dark, ink(LINE * 1.6)) +
    weave((t, v) => o.wall(t, 0.1 + v * 0.84), { cols: 13, rows: 5 }) +
    path(`${through(range(25, -0.97, 0.97).map((t) => o.wall(t, 0.13)))}${through(range(25, 0.97, -0.97).map((t) => o.wall(t, 0.27)), "L")}Z`, INK, `opacity=".22"`) +
    stroke(through(range(25, -0.97, 0.97).map((t) => o.wall(t, 0.965))), WILLOW.shade, 2.6) + stroke(through(range(25, -0.94, 0.94).map((t) => o.wall(t, 0.94))), WILLOW.light, 0.9) +
    rope((t) => o.edge(t), { n: 24, thick: 3.5 }) +
    [-1, 1].map((k) => path(`M${P([k * 51.6, -38.6])}C${P([k * 56, -40.4])} ${P([k * 59.4, -37])} ${P([k * 58.6, -32.6])}C${P([k * 58, -29.4])} ${P([k * 54.4, -28.4])} ${P([k * 52.6, -30])}C${P([k * 55.6, -31.6])} ${P([k * 55.4, -36.6])} ${P([k * 51.6, -38.6])}Z`, WILLOW.c, `stroke="${WILLOW.dark}" stroke-width=".9" stroke-linejoin="round"`) + stroke(`M${P([k * 54.6, -38])}Q${P([k * 58, -36.6])} ${P([k * 57.4, -33])}`, WILLOW.high, 1.1)).join("") +
    (mess ? blanket(o, { from: 0.4, to: 0.86, long: 27, tilt: 0.5 }) : blanket(o, { from: -0.84, to: -0.42, long: 14 })) +
    label(name, { x: 3, y: -10.2, tilt: -1.5 });
  return { back, front, tall: 50 };
};

// ---------- a round soft one ----------
const PLUSH = { c: "#b9a1ea", light: "#d9c9fa", high: "#f0e7ff", deep: "#9379cf", seam: "#7a5fb8" };
/** A fat roll sewn together from pieces, each of them stuffed: `top` and `low` are its edges, `n` the pieces. */
const roll = (top, low, { n, c = PLUSH, from = -1, to = 1, full = 2.6, wool = true }) => {
  const step = (to - from) / n, body = [], lights = [], shades = [], seams = [], curls = [], tucks = [];
  const on = (t, v) => { const [a, b] = [top(t), low(t)]; return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]; };
  for (let i = 0; i < n; i++) {
    const a = from + i * step, b = a + step, m = (a + b) / 2, side = m * 1.1;
    const [A, B, C, D, T, L] = [on(a, 0), on(b, 0), on(b, 1), on(a, 1), on(m, 0), on(m, 1)];
    const out = (p, by) => [p[0] + by * side, p[1]];
    const way = `M${P(A)}Q${P([T[0], T[1] - full])} ${P(B)}Q${P(out(on(b, 0.5), i === n - 1 ? 3.4 : 1.8))} ${P(C)}Q${P([L[0], L[1] + full * 0.5])} ${P(D)}Q${P(out(on(a, 0.5), i ? 1.8 : 3.4))} ${P(A)}Z`;
    body.push(way);
    const put = (u, v) => on(a + (b - a) * u, v);
    shades.push(`M${P(put(0.03, 0.62))}Q${P(put(0.5, 0.92))} ${P(put(0.97, 0.56))}L${P(put(0.99, 0.985))}Q${P([L[0], L[1] + full * 0.3])} ${P(put(0.01, 0.985))}Z`);
    lights.push(`M${P(put(0.14, 0.34))}C${P(put(0.16, 0.02))} ${P(put(0.42, -0.04))} ${P(put(0.84, 0.13))}C${P(put(0.56, 0.13))} ${P(put(0.3, 0.16))} ${P(put(0.14, 0.34))}Z`);
    if (i) (seams.push(`M${P(A)}Q${P(out(on(a, 0.5), 1.8))} ${P(D)}`), tucks.push(`M${P(on(a + step * 0.05, 0.2))}l${P([2.4, 0.9])}M${P(on(a - step * 0.05, 0.2))}l${P([-2.4, 0.9])}M${P(on(a + step * 0.05, 0.8))}l${P([2.2, -0.8])}M${P(on(a - step * 0.05, 0.8))}l${P([-2.2, -0.8])}`));
    const wide = Math.abs(B[0] - A[0]);
    if (wool) for (const [u, v] of wide > 12 ? [[0.3, 0.46], [0.56, 0.34], [0.78, 0.5], [0.46, 0.66], [0.7, 0.76], [0.2, 0.72]] : wide > 6 ? [[0.5, 0.4], [0.4, 0.7]] : []) { const [x, y] = put(u, v); curls.push(`M${P([x - 1.2, y + 0.4])}c.2-1.500 2.300-1.500 2.300 0c0 1-1.300 1.100-1.400.2`); }
  }
  const all = body.join("");
  return path(all, c.c, ink(LINE * 1.7)) + path(all, c.c) + path(shades.join(""), c.deep, `opacity=".6"`) + path(lights.join(""), c.light) + stroke(curls.join(""), c.high, 0.9, `opacity=".85"`) + stroke(seams.join(""), c.seam, 1.6) + stroke(tucks.join(""), c.seam, 0.9);
};
const plush = ({ name, warm = true, mess = false }) => {
  const o = round({ W: 52, B: 47, y: -31, f: 9, b: 10 });
  const back =
    roll((t) => { const [x, y] = o.behind(t); return [x, y - 6.5 * Math.cos(t * 80 * RAD) - 0.6]; }, (t) => { const [x, y] = o.behind(t); return [x * 0.95, y + 10 * Math.cos(t * 80 * RAD) + 3]; }, { n: 6, full: 2.2 }) +
    cushion(o, { c: "#fdf0e0", light: "#fffaf2", deep: "#f0d8c8", seam: "#dcb7a6" }, { dent: warm, top: -33.4, wide: 44 });
  const top = (t) => { const c = Math.cos(t * 90 * RAD); return [52.5 * Math.sin(t * 90 * RAD), -32.5 + 7 * c]; };
  const low = (t) => { const c = Math.cos(t * 90 * RAD); return [50 * Math.sin(t * 90 * RAD), -9.5 + 8.4 * c]; };
  const front =
    roll(top, low, { n: 7, full: 2.8 }) +
    (mess ? blanket(o, { from: 0.36, to: 0.8, long: 27, tilt: 0.45, c: "#f2b45e", light: "#ffd894", deep: "#c98330", two: "#fff6e0" }) : "") +
    path(HEART(-27.4, -15.4, 1.5), "#e0475b", ink(1.5)) + stroke(HEART(-27.4, -15.4, 1.05), "#ffc3ca", 0.8, `stroke-dasharray="1.400 1.200"`) +
    label(name, { x: 7.400, y: -11.600, tilt: 1 });
  return { back, front, tall: 50 };
};

// ---------- a small house ----------
const WOOD = { c: "#fff0dc", light: "#fffaf0", deep: "#efd3b0", seam: "#d2a982" };
const ROOF = { c: "#d6455d", two: "#e25a70", light: "#f58c9a", deep: "#a02840" };
const house = ({ name, warm = true, mess = false }) => {
  const o = round({ W: 51, B: 47, y: -31, f: 7, b: 8 });
  // Its roof: rows of round shingles between two slopes, each row lying on the one below.
  const [ridge, eave] = [-115, -79], half = (y) => 7 + ((y - ridge) / (eave - ridge)) * 50;
  const rows = 4, high = (eave - ridge) / rows;
  const shingles = range(rows, rows - 1, 0).map((j) => {
    const [y0, y1] = [ridge + j * high, ridge + (j + 1) * high - 1.6], n = 3 + Math.round(j * 1.9), w = (half(y1) * 2) / n;
    const one = range(n, 0, n - 1).map((i) => {
      const [a, b] = [-half(y1) + i * w, -half(y1) + (i + 1) * w], up = (x) => Math.max(-half(y0), Math.min(half(y0), x));
      return [`M${P([up(a), y0])}L${P([a, y1 - 1.6])}Q${P([a + w * 0.06, y1 + 3.6])} ${P([(a + b) / 2, y1 + 3.6])}Q${P([b - w * 0.06, y1 + 3.6])} ${P([b, y1 - 1.6])}L${P([up(b), y0])}Z`, `M${P([a + w * 0.2, y1 - 1])}Q${P([a + w * 0.26, y1 + 1.7])} ${P([a + w * 0.5, y1 + 1.8])}`];
    });
    return path(one.filter((_, i) => i % 2 === j % 2).map((x) => x[0]).join(""), ROOF.c, `stroke="${ROOF.deep}" stroke-width="1.100" stroke-linejoin="round"`) + path(one.filter((_, i) => i % 2 !== j % 2).map((x) => x[0]).join(""), ROOF.two, `stroke="${ROOF.deep}" stroke-width="1.100" stroke-linejoin="round"`) + stroke(one.map((x) => x[1]).join(""), ROOF.light, 1.100);
  }).join("");
  const roof = `M${P([-half(ridge), ridge])}Q${P([-4.6, ridge - 3.6])} ${P([0, ridge - 3.6])}T${P([half(ridge), ridge])}L${P([half(eave) + 2, eave])}Q${P([half(eave) + 4.4, eave + 4.4])} ${P([half(eave) - 1, eave + 4.6])}H${r(-half(eave) + 1)}Q${P([-half(eave) - 4.4, eave + 4.4])} ${P([-half(eave) - 2, eave])}Z`;
  const back =
    // the room in it: planks in the shade, the light of a small lamp on them
    path("M-48-80H48V-6H-48Z", "#7f4c58", ink(LINE * 1.5)) + path("M-44-40C-38-70-14-76 0-76S38-70 44-40V-20H-44Z", "#96616a") + path("M-26-38C-22-62-10-70 0-70S22-62 26-38Z", "#ad7877") + stroke("M-28.500-78V-36M-9.500-78V-38M9.500-78V-38M28.500-78V-36", "#6b3d4a", 1.2) +
    cushion(o, { c: "#c9b6f0", light: "#e6dbff", deep: "#a88fdc", seam: "#8a70c4" }, { dent: warm, top: -34.6, wide: 43 }) +
    path(roof, ROOF.deep, ink(LINE * 1.7)) + shingles +
    path(`M${P([-half(eave) - 2.6, eave - 1])}H${r(half(eave) + 2.6)}Q${P([half(eave) + 4.6, eave + 1.7])} ${P([half(eave) + 2.6, eave + 4.4])}H${r(-half(eave) - 2.6)}Q${P([-half(eave) - 4.6, eave + 1.7])} ${P([-half(eave) - 2.6, eave - 1])}Z`, WOOD.c, ink(1.8)) + stroke(`M${r(-half(eave) + 4)} ${r(eave + 3.2)}H${r(half(eave) - 3)}`, WOOD.deep, 1.4) +
    path(`M${P([-8.6, ridge])}Q${P([0, ridge - 7.4])} ${P([8.6, ridge])}L${P([7, ridge + 4.6])}Q${P([0, ridge - 1])} ${P([-7, ridge + 4.6])}Z`, WOOD.c, ink(1.8)) +
    path(HEART(0, -95.5, 2.15), "#fff1e0", ink(1.800)) + path(HEART(0, -95.5, 1.25), "#ffcf7a");
  const post = (s) => path(`M${s * 50}-74.500H${s * 41.500}V-4H${s * 50}Z`, WOOD.c, ink(LINE)) + path(`M${s * 49.300}-73.700H${s * 46.800}V-5H${s * 49.300}Z`, WOOD.deep) + stroke(`M${s * 43.600}-66v15M${s * 44.600}-45v8`, WOOD.seam, 0.9) + `<circle cx="${s * 44.800}" cy="-70.500" r="1" fill="${WOOD.seam}"/>`;
  const front =
    post(-1) + post(1) +
    path("M-50-23.500H50V-4H-50Z", WOOD.c, ink(LINE * 1.6)) + path("M-48.800-10.400H48.800V-4.800H-48.800Z", WOOD.deep) + stroke("M-48.600-16.600H48.600M-48.600-10.400H48.600", WOOD.seam, 1) + stroke("M-40-19.800h12M30-13.400h13M-45-13.600h9M-33-7.400h15M20-7.200h17M33-20h9", WOOD.seam, 0.8) +
    path("M-53-4.800H53Q55-4.800 55-2.500T53-.2H-53Q-55-.2-55-2.500T-53-4.800Z", "#b9805a", ink(LINE)) + stroke("M-51.500-3.500H50", "#dba67c", 1.1) +
    // the edge of its cushion lies over the sill
    roll((t) => [45.500 * t, -28 - 0.8 * Math.cos(t * 90 * RAD)], (t) => [45.500 * t, -21.400], { n: 5, full: 1.6, c: { c: "#c9b6f0", light: "#e6dbff", high: "#f6f0ff", deep: "#a88fdc", seam: "#8a70c4" }, wool: false }) +
    (mess ? blanket(o, { from: 0.3, to: 0.72, long: 26, tilt: 0.4, c: "#6f9ed6", light: "#a9cdf2", deep: "#4875ad", two: "#f6fbff" }) : "") +
    label(name, { x: 0, y: -12, tilt: 0 });
  return { back, front, tall: 122 };
};

// ---------- a cardboard box ----------
const CARD = { c: "#dcae7c", light: "#f0cc9f", deep: "#b98652", dark: "#8f6138", in: "#a9774a", in2: "#8b5c37" };
const box = ({ name, warm = true, mess = false }) => {
  const back =
    path(`M-45-46H45L50-27H-50Z`, CARD.in2, ink(LINE * 1.5)) + path(`M-45-46H45L46-36H-46Z`, CARD.in) +
    // the flap behind, standing up
    path(`M-45-46L-41-58.500Q-20-60.500 0-59.600T40-59L45-46Z`, CARD.c, ink(LINE)) + path(`M-42-47.500L-39-56.800Q0-59 38-57.500L42-47.500Z`, CARD.light, `opacity=".7"`) + stroke(`M-30-57.800l-1 9M-12-58.600v10M8-58.600v10M27-58l1 9`, CARD.deep, 0.8, `opacity=".6"`) +
    path(`M-45-34C-44-43-28-42.600-20-41.600-8-44 8-43.800 20-42 32-43.400 44-42 45-34V-20H-45Z`, "#8fb9e4", `stroke="${INK}" stroke-width="1.800"`) + path(`M-43-35C-40-41-28-40.600-20-39.400-8-42 8-41.600 20-39.800 31-41 41-40 43-35 30-38.400 20-37 12-38-4-39-30-37.600-43-35Z`, "#bcd9f4") +
    (warm ? path(`M-30-28.400C-26-34.400-12-35.400 1-35.200S27-34 30-28.400C24-23-24-23-30-28.400Z`, "#6f9ccc") + path(`M-22-28.200C-16-31.800-8-32.200 2-32.200S18-31.400 22-28.200C16-25-16-25-22-28.200Z`, "#5b86b6", `opacity=".6"`) + stroke(`M-34-32.400l-4.400-2.400M33.600-32.400l4.400-2.200M-31-35l-2.600-2.400`, "#6f9ccc", 1.1) : "");
  const flap = (s) => path(`M${s * 50}-28L${s * 45}-46L${s * 57.500}-41.500Q${s * 62.500}-31 ${s * 63}-21.500Z`, CARD.light, ink(LINE)) + stroke(`M${s * 52}-29.600L${s * 48.400}-42.600M${s * 60.600}-24.600Q${s * 59.600}-32.600 ${s * 56.500}-39`, CARD.deep, 1) + stroke(`M${s * 62}-23.500Q${s * 61.300}-31.500 ${s * 57.300}-40.300`, CARD.dark, 0.8, `stroke-dasharray=".9 1.300"`);
  const front =
    flap(-1) + flap(1) +
    path(`M-50-27.500H50L47.500-1.500Q0 .6-47.500-1.500Z`, CARD.c, ink(LINE * 1.6)) + path(`M48.700-25.500H39L40-2.600L46.700-2.800Z`, CARD.deep, `opacity=".5"`) + path(`M-47.200-7.400H47.200L46.700-2.600Q0-.6-46.700-2.600Z`, CARD.deep, `opacity=".45"`) +
    // its edge: two papers and the wave between them
    path(`M-50.500-29.800H50.500V-25.600H-50.500Z`, CARD.light, ink(1.700)) + stroke(`M-48.500-27.700${Array.from({ length: 32 }, (_, i) => `q1.500 ${i % 2 ? 2 : -2} 3.030 0`).join("")}`, CARD.dark, 0.9) +
    // the blanket it dragged in, over the edge
    path(mess ? `M12-31C20-34.500 34-34 40-31L46-6C40-3.500 34-6 28-3.500 22-5.500 18-4 15.500-5.500Z` : `M17-31C24-34.600 36-34 41.500-31L42.500-15.500C38-12.800 34-15.200 30-12.800 25-15 21-13 18-14.500Z`, "#8fb9e4", ink(LINE)) +
    path(mess ? `M13-30C20-33 33-33 39-30.400L40-27C33-29.600 21-29.600 13.500-26.800Z` : `M18-30C24-33 36-33 41-30.400L41.200-27C35-29.600 24-29.600 18-26.800Z`, "#bcd9f4") + stroke(mess ? `M22-25l1 18M33-26l3.500 18` : `M25-25.500v10M33.500-26l.8 10.400`, "#6f9ccc", 1.1) + stroke(mess ? `M15-10Q22-8.500 28-9.500T44.500-11` : `M18-18.400Q24-16.800 30-17.800T42-19`, "#fff", 1.500) +
    // tape, arrows, where it was clawed, a corner somebody has chewed
    path(`M-44-25.400h11.500v9.200l-2-1.200-1.900 1.300-2-1.300-1.900 1.300-1.900-1.200-1.800 1.100Z`, "#f6e3bd", `stroke="#c9a56f" stroke-width=".8" opacity=".92"`) +
    stroke(`M-41-12.500l-1.600 7M-38.300-12.600l-1.600 7.300M-35.600-12.200l-1.400 6.200`, CARD.dark, 1) +
    (name
      ? `<text x="-8" y="-11.600" text-anchor="middle" transform="rotate(-3 -8 -12)" font-size="${r(Math.min(13, 41 / (Array.from(name).length * 0.53)))}" font-weight="700" fill="#b3213f" style="font-family:var(--font-hand)">${escape(name)}</text>` + stroke(`M-27-7.600Q-9-5.400 10.500-8.200`, "#b3213f", 1.300)
      : "") ;
  return { back, front, tall: 64 };
};

// ---------- all of them ----------
const MAKE = { wicker, round: plush, house, box };
const made = new Map();
/** `{ back, front, tall }`: what to put inside an <svg viewBox="-64 -tall 128 (tall + 2)">. `mess`: nobody has made it for days. */
export function bedArt(key, { name = "", warm = true, mess = false } = {}) {
  const id = [bedOr(key), name, warm, mess].join("|");
  if (made.size > 24) made.clear();
  if (!made.has(id)) made.set(id, MAKE[bedOr(key)]({ name, warm, mess }));
  return made.get(id);
}
/** Half as wide as the drawing, so that the flaps of the box and the eaves are in it. */
export const BED_HALF = 64;
export const bedSvg = (art, tall) => `<svg viewBox="${-BED_HALF} ${-tall} ${BED_HALF * 2} ${tall + 2}" width="${BED_HALF * 2}" height="${tall + 2}" aria-hidden="true" focusable="false">${art}</svg>`;
