// Picture stitch's needlework, finely drawn. Done like the real thing: linen woven in blocks of four threads with a hole at every corner,
// a stitch is two arms of twisted cotton from hole to hole, the lower one from bottom left to top right, the upper one always the same way
// over it; when all of it is there, one dark strand is sewn round the shapes and the little things are added in knots and single stitches.
// The hoop is two rings of beech, one in the other, pulled tight by a brass screw. SVG text, for paint.jsx.
import { deep, f, many, mix, pale, rand } from "../../_fine/lines.js";
import { line, oval, pen } from "../../_fine/ink.js";

const U = 20; // (a square of the picture, in the art's own units)
export const WORK = "#d9486c", WORK_NIGHT = "#ef7f9c"; // the thread it's worked in until the picture is right
const BRASS = { lit: "#fff8d6", pale: "#ffe59a", mid: "#e9b548", low: "#b97f22", deep: "#7a4a12", ink: "#4a2a0c" };
const rr = (x, y, w, h, r) => `M${f(x + r)} ${f(y)}H${f(x + w - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w)} ${f(y + r)}V${f(y + h - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w - r)} ${f(y + h)}H${f(x + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(y + h - r)}V${f(y + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(y)}Z`;

// ---------------------------------------------------------------- thread
/** One arm of a stitch, lying flat round (0, 0): `up` rises to the right (the light falls across it), the other falls (it lights one end). */
const arm = (p, c, up) => {
  const d = "M-13.900 0C-12.800-2.700-8.500-3.900 0-3.900S12.800-2.700 13.900 0C12.800 2.700 8.500 3.900 0 3.900S-12.800 2.700-13.900 0Z", [sx, sy] = up ? [-0.3, 1.5] : [1.4, 0.5];
  const twist = Array.from({ length: 7 }, (_, i) => { const x = -10.8 + i * 3.3, k = 1 - (Math.abs(x + 1.2) / 15) ** 2.4; return [f(x), f(-3.500 * k), f(x + 2.300), f(3.400 * k)]; });
  return `<path d="${d}" fill="#3a1420" fill-opacity=".3" transform="translate(${sx} ${sy})"/>
    <path d="${d}" fill="${up ? p.lin([0, -4, 0, 4], pale(c, 0.5), [0.34, pale(c, 0.12)], [0.62, c], deep(c, 0.4)) : p.lin([-14, -3, 12, 4], pale(c, 0.42), [0.3, c], [0.7, deep(c, 0.12)], deep(c, 0.36))}" stroke="${deep(c, 0.58)}" stroke-width=".6"/>
    ${line(twist.map(([x, y, u, v]) => `M${x} ${y}C${f(x + 1.900)} ${f(y * 0.3)} ${f(u - 0.300)} ${f(v * 0.2)} ${u} ${v}`).join(""), deep(c, 0.46), 0.55, 0.62)}
    ${line(twist.map(([x, y, u, v]) => `M${f(x + 1)} ${f(y * 0.86)}C${f(x + 2.700)} ${f(y * 0.3)} ${f(u + 0.600)} ${f(v * 0.1)} ${f(u + 0.900)} ${f(v * 0.5)}`).join(""), pale(c, 0.62), 0.5, 0.7)}
    ${line(up ? "M-7.500-2.100C-3.500-2.700 3-2.700 7.500-2" : "M-10-.9C-7-1.900-4-2.200-1-2.200", "#fff", up ? 1 : 0.9, up ? 0.72 : 0.55)}`;
};
export const ARM = [-15, -5, 30, 10];
export const armOf = (c, up) => { const p = pen(`ar${up ? "u" : "d"}`); return p.wrap(arm(p, c, up)); };

/** The linen, 3 by 3 squares of it (it repeats): four threads each way between two holes. */
export function linen(night = false) {
  const p = pen("li"), r = rand(41), [lit, mid, low, hole] = night ? ["#5d4a42", "#503e37", "#3f302b", "#1c1210"] : ["#fffdf6", "#f8eedd", "#ebdcc4", "#8d6d4a"];
  const threads = Array.from({ length: 144 }, (_, i) => {
    const [x, y] = [(i % 12) * 5, Math.floor(i / 12) * 5], over = (i + Math.floor(i / 12)) % 2, tone = mix(over ? lit : mid, low, r() * 0.34);
    return over ? `<path d="M${x + 0.5} ${f(y - 0.7)}H${x + 4.5}V${f(y + 5.7)}H${x + 0.5}Z" fill="${tone}"/>${line(`M${f(x + 1.300)} ${y + 0.5}V${y + 4.5}`, "#fff", 0.45, night ? 0.1 : 0.75)}${line(`M${f(x + 4.300)} ${y}V${y + 5}`, low, 0.45, 0.9)}` : `<path d="M${f(x - 0.7)} ${y + 0.5}H${f(x + 5.7)}V${y + 4.5}H${f(x - 0.7)}Z" fill="${tone}"/>${line(`M${x + 0.5} ${f(y + 4.300)}H${x + 4.5}`, low, 0.5, 0.95)}`;
  });
  const holes = Array.from({ length: 16 }, (_, i) => { const [x, y] = [(i % 4) * U, Math.floor(i / 4) * U]; return `${oval(x, y, 2.600, 2.600, low, 0.9)}${oval(x, y, 1.700, 1.700, hole, night ? 0.95 : 0.72)}${line(`M${x - 1.500} ${f(y + 1.900)}A2.300 2.300 0 0 0 ${x + 1.900} ${f(y + 1.300)}`, "#fff", 0.5, night ? 0.12 : 0.8)}`; });
  return p.wrap(`<path d="M0 0H60V60H0Z" fill="${low}"/>${threads.filter((_, i) => (i + Math.floor(i / 12)) % 2 === 0).join("")}${threads.filter((_, i) => (i + Math.floor(i / 12)) % 2).join("")}${holes.join("")}`);
}

// ---------------------------------------------------------------- the finished piece
const cream = "#fff3ea", gold = "#f0b93a", red = "#d9486c", pink = "#f08fb2", blue = "#9db3ee", INK = "#5c2f4c";
/**
 * What is added at the end, in squares from the top left: knots [x, y, colour], stitches [colour, line] ("ink": dark, on night linen pale
 * where it lies on the cloth, "face": always dark), seeds and eyes filled close with thread, one strand beside the other.
 */
const EXTRAS = {
  heart: { lines: [["#ffffff", "M.620 2.550C.500 1.950.700 1.450 1.350 1.300"]] },
  star: { knots: [[0.5, 0.6, gold], [4.6, 0.9, gold], [2.5, 4.6, gold]], lines: [["face", "M1.700 2.450Q1.950 2.750 2.200 2.450M2.800 2.450Q3.050 2.750 3.300 2.450"], [red, "M2.350 2.900Q2.500 3.050 2.650 2.900"], [pink, "M1.250 2.850H1.600M3.400 2.850H3.750"]] },
  mushroom: { knots: [[2.5, 0.8, cream], [1.3, 1.4, cream], [3.7, 1.35, cream], [2.5, 2.1, cream], [0.5, 2.3, cream], [4.5, 2.3, cream]], lines: [["#5f9a4f", "M.300 4.950 .5 4.200M.700 4.950 .800 4.400M4.250 4.950 4.300 4.350M4.700 4.950 4.550 4.150"], ["face", "M2.250 3.500V3.650M2.750 3.500V3.650"]] },
  kitty: { lines: [["ink", "M1.180 3.400Q1.500 3.820 1.820 3.400M3.180 3.400Q3.500 3.820 3.820 3.400"], ["face", "M2.500 4.200V4.350M2.200 4.350Q2.350 4.600 2.500 4.350 2.650 4.600 2.800 4.350"], ["ink", "M.050 4.150 .900 4.250M.150 4.750 .950 4.550M4.950 4.150 4.100 4.250M4.850 4.750 4.050 4.550"], [red, "M2.400 4.130H2.600"], [pink, "M.450.500 .600 1.200M4.550.500 4.400 1.200"]] },
  teacup: { knots: [[7.4, 0.6, "#b38bd3"], [0.4, 1.4, "#b38bd3"]], lines: [[red, "M3.500 6C2.900 5.550 2.600 5.250 2.600 4.900 2.600 4.500 3.250 4.350 3.500 4.850 3.750 4.350 4.400 4.500 4.400 4.900 4.400 5.250 4.100 5.550 3.500 6Z"], [cream, "M.500 3.500H6.500M1 7.500H7"]] },
  bow: { lines: [["#b8436f", "M2.800 3.300C2 2.700 1.500 2.500.800 2.400M2.800 4.700C2 5.100 1.500 5.300.800 5.400M5.200 3.300C6 2.700 6.500 2.500 7.200 2.400M5.200 4.700C6 5.100 6.500 5.300 7.200 5.400"], ["#ffffff", "M.450 1.550H1.450M6.550 1.550H7.550"]] },
  bunny: { lines: [["ink", "M2.150 4.350Q2.500 4.800 2.850 4.350M5.150 4.350Q5.500 4.800 5.850 4.350"], ["face", "M4 7V7.250M3.500 7.250Q3.750 7.550 4 7.250 4.250 7.550 4.500 7.250M.250 6.100 1.300 6.250M.300 6.850 1.350 6.700M7.750 6.100 6.700 6.250M7.700 6.850 6.650 6.700"], [pink, "M1.400.400 1.600 1.600M6.600.400 6.400 1.600M1.300 5.600H1.850M6.150 5.600H6.700"]] },
  moon: { knots: [[3.5, 2.6, gold], [7.4, 1.8, gold], [4.4, 5.6, blue], [6.5, 1.7, blue]], lines: [["face", "M.700 3.350Q1.050 3.750 1.400 3.350"], [red, "M1.400 4.600Q1.600 4.700 1.750 4.500"], [pink, "M.450 4.150H.900"]] },
  cat: { lines: [["face", "M5 7.050V7.350M4.300 7.350Q4.650 7.750 5 7.350 5.350 7.750 5.700 7.350M.150 6.200 1.450 6.350M.300 6.950 1.500 6.750M9.850 6.200 8.550 6.350M9.700 6.950 8.500 6.750"], ["#a96a3f", "M4.300 2.250V3.200M5 2.200V3.350M5.700 2.250V3.200"], [pink, "M1.350 1.200 1.750 2.200M8.650 1.200 8.250 2.200"]], eyes: [[2, 5], [8, 5]] },
  strawberry: { seeds: [[2.5, 4.5, 1], [7.5, 4.5, 1], [4.5, 6.5, 1], [5, 4.400, 0.62], [1.4, 3.5, 0.55], [8.6, 3.5, 0.55], [3.400, 5.5, 0.62], [6.5, 5.7, 0.62], [5.6, 8.1, 0.6], [4, 8.300, 0.5], [2.200, 6.5, 0.55], [7, 7.200, 0.55], [8.5, 5.5, 0.5], [3.4, 3.4, 0.5], [6.7, 3.5, 0.5]], lines: [["#3f7340", "M5 .200V3.300M3 1.500 4.700 1.150M7 1.500 5.300 1.150"], [cream, "M.500 5.300C.400 4.600.500 4 .800 3.500"]] },
  lilac: { knots: [[1.5, 1.6, cream], [4.4, 1.5, cream], [2.4, 0.6, cream], [2, 3.5, cream], [4.6, 3.4, cream], [3.5, 4.4, cream], [5.5, 2.4, cream], [3.5, 2.5, gold]], lines: [["#3f7340", "M7.700 4.900C6.500 5.300 5 6 3.700 7.200M5.500 6.050 5.800 6.600M6.300 5.600 6.350 5.200"]] },
  letter: { knots: [[5, 6.1, "#ffffff"]], lines: [["#8a5fa6", "M1.200 1.300 5 4.500 8.800 1.300M1.300 8.800 3.100 7.200M8.700 8.800 6.900 7.200"]] },
};
const knot = (p, [x, y, c]) => { const [u, v] = [x * U, y * U]; return `${oval(u + 0.9, v + 1.500, 4.200, 3.700, "#3a1420", 0.34)}<circle cx="${f(u)}" cy="${f(v)}" r="3.900" fill="${p.rad([u - 1.300, v - 1.500, 6], pale(c, 0.6), [0.45, c], deep(c, 0.42))}" stroke="${deep(c, 0.6)}" stroke-width=".55"/>${line(`M${f(u - 2.700)} ${f(v + 0.500)}C${f(u - 1.500)} ${f(v + 2.300)} ${f(u + 1.800)} ${f(v + 2)} ${f(u + 2.500)} ${f(v - 0.300)}M${f(u - 1.900)} ${f(v - 1.500)}C${f(u - 0.500)} ${f(v + 0.300)} ${f(u + 1.300)} ${f(v - 0.200)} ${f(u + 1.500)} ${f(v - 2)}`, deep(c, 0.5), 0.5, 0.65)}${oval(u - 1.400, v - 1.700, 0.9, 0.7, "#fff", 0.85)}`; };
const scaled = (d) => d.replace(/-?\d*\.?\d+/g, (n) => ` ${f(Number(n) * U)}`);
/** A shape filled close: strand beside strand across it, light where they lie highest. */
const satin = (p, d, [x, y, w, h], c, seed = 3) => {
  const strands = many(Math.ceil(h / 1.700) + 3, seed, (i, r) => { const v = y - 2 + i * 1.700; return line(`M${f(x - 1)} ${f(v + 1.800 + r() * 0.5)}L${f(x + w + 1)} ${f(v - 1.200 + r() * 0.5)}`, i % 2 ? deep(c, 0.34) : pale(c, 0.6), i % 2 ? 0.5 : 0.45, 0.75); }).join("");
  return `<path d="${d}" fill="#3a1420" fill-opacity=".32" transform="translate(.8 1.500)"/><path d="${d}" fill="${p.lin([x, y, x + w, y + h], pale(c, 0.5), [0.4, c], deep(c, 0.3))}"/><g ${p.clip(d)}>${strands}</g><path d="${d}" fill="none" stroke="${deep(c, 0.62)}" stroke-width=".9"/>`;
};
const drop = (x, y, s) => { const [u, v] = [x * U, y * U]; return [`M${f(u)} ${f(v - 9.500 * s)}C${f(u + 5.500 * s)} ${f(v - 3 * s)} ${f(u + 7.500 * s)} ${f(v + 1 * s)} ${f(u + 6 * s)} ${f(v + 5.500 * s)}C${f(u + 4 * s)} ${f(v + 9.800 * s)} ${f(u - 4 * s)} ${f(v + 9.800 * s)} ${f(u - 6 * s)} ${f(v + 5.500 * s)}C${f(u - 7.500 * s)} ${f(v + 1 * s)} ${f(u - 5.500 * s)} ${f(v - 3 * s)} ${f(u)} ${f(v - 9.500 * s)}Z`, [u - 8 * s, v - 10 * s, 16 * s, 20 * s]]; };
const round = (u, v, rx, ry) => [`M${f(u - rx)} ${f(v)}A${rx} ${ry} 0 1 1 ${f(u + rx)} ${f(v)}A${rx} ${ry} 0 1 1 ${f(u - rx)} ${f(v)}Z`, [u - rx, v - ry, rx * 2, ry * 2]];
const eye = (p, [x, y], night) => { const [u, v] = [x * U, y * U]; return `${satin(p, ...round(u, v, 19, 19.500), night ? "#f7e6dc" : "#fff6ee", 4)}${satin(p, ...round(u + (u > 100 ? -3 : 3), v + 1, 12, 14.500), "#4a2a48", 7)}${oval(u + (u > 100 ? -7 : -1), v - 5, 4.200, 4.600, "#fff")}${oval(u + (u > 100 ? 1 : 7), v + 6, 2, 2, "#fff", 0.9)}`; };

/** Crosses for the squares that have a colour, each a little different. */
function crosses(p, puzzle, colours) {
  const kinds = new Map(), r = rand(puzzle.w * 31 + puzzle.h + puzzle.id.length);
  return colours.map((c, i) => {
    if (!c) return "";
    if (!kinds.has(c)) kinds.set(c, [p.stamp(arm(p, c, true)), p.stamp(arm(p, c, false))]);
    const [up, down] = kinds.get(c), x = (i % puzzle.w) * U + 10 + (r() - 0.5) * 0.7, y = Math.floor(i / puzzle.w) * U + 10 + (r() - 0.5) * 0.7, s = 0.98 + r() * 0.05;
    return `${up(x, y, { r: -45 + (r() - 0.5) * 5, s })}${down(x, y, { r: 45 + (r() - 0.5) * 5, s })}`;
  }).join("");
}
/** A picture as far as it's stitched. */
export function begun(puzzle, marks, thread = WORK) {
  const p = pen("pb");
  return p.wrap(crosses(p, puzzle, marks.map((v) => (v === 1 ? thread : null))));
}
/** All of it in its own colours. (Under the stitches the linen shows a little: a thin wash of their colour keeps the shapes together from afar.) */
export function coloured(puzzle) {
  const p = pen("pc"), { w, colours } = puzzle;
  const wash = colours.map((c, i) => (c ? `<path d="M${(i % w) * U - 0.3} ${Math.floor(i / w) * U - 0.3}h20.600v20.600h-20.600Z" fill="${deep(c, 0.3)}"/>` : "")).join("");
  return p.wrap(`<g opacity=".55">${wash}</g>${crosses(p, puzzle, colours)}`);
}
/** What's sewn over it at the end: the dark strand from hole to hole wherever a colour ends, and the little things. */
export function sewn(puzzle, night = false) {
  const p = pen("ps"), { w, h, colours, id } = puzzle, edges = [], r = rand(5), at = (y, x) => (y < 0 || x < 0 || y >= h || x >= w ? null : colours[y * w + x]), m = () => (r() - 0.5) * 0.9;
  const side = (a, b, x, y, u, v) => {
    if (a === b) return;
    const c = deep(!a || !b ? a ?? b : mix(a, b, 0.5), 0.8), [k, j] = [Math.sign(u - x) * 0.9, Math.sign(v - y) * 0.9];
    edges.push([`M${f(x + k + m())} ${f(y + j + m())}L${f(u - k + m())} ${f(v - j + m())}`, c]);
  };
  for (let i = 0; i <= h; i++) for (let j = 0; j <= w; j++) { if (j < w) side(at(i - 1, j), at(i, j), j * U, i * U, (j + 1) * U, i * U); if (i < h) side(at(i, j - 1), at(i, j), j * U, i * U, j * U, (i + 1) * U); }
  const { knots = [], lines = [], eyes = [], seeds = [] } = EXTRAS[id] ?? {}, tone = (c) => (c === "ink" ? (night ? "#f0d5dd" : INK) : c === "face" ? INK : c);
  return p.wrap(`<g transform="translate(.6 1.100)">${line(edges.map(([d]) => d).join(""), "#3a1420", 2.300, 0.28)}</g>${edges.map(([d, c]) => line(d, c, 2.300)).join("")}${line(edges.map(([d]) => d).join(""), "#fff", 0.5, 0.22, 'transform="translate(-.4 -.5)"')}
    ${eyes.map((one) => eye(p, one, night)).join("")}${seeds.map(([x, y, s], i) => satin(p, ...drop(x, y, s), gold, i)).join("")}
    ${lines.map(([c, d]) => `${line(scaled(d), "#3a1420", 2.600, 0.25, 'transform="translate(.7 1.200)"')}${line(scaled(d), tone(c), 2.300)}${line(scaled(d), pale(tone(c), 0.6), 0.6, 0.6, 'transform="translate(-.4 -.5)"')}`).join("")}${knots.map((one) => knot(p, one)).join("")}`);
}
/** Room round a picture, for the stitches' ends: its box. */
export const pieceBox = ({ w, h }) => [-6, -6, w * U + 12, h * U + 12];

/** The running stitch at every fifth square: over two threads, under two. 20 by 6, round the line in its middle. */
export const basting = () => [[1.200, 6.600], [11.200, 16.800]].map(([a, b]) => `${line(`M${a + 0.4} 3.900H${b + 0.4}`, "#22345e", 2.200, 0.22)}${line(`M${a} 3H${b}`, "#4f6db0", 2.300)}${line(`M${a} 3H${b}`, "#86a2df", 1.500)}${line(`M${a + 0.6} 2.500H${b - 1}`, "#dbe6ff", 0.6, 0.9)}`).join("");
/** One stitch by itself, for the button. -12 -12 24 24. */
export const cross = (c) => { const p = pen("pk"); return p.wrap(`<g transform="rotate(-45) scale(.82)">${arm(p, c, true)}</g><g transform="rotate(45) scale(.82)">${arm(p, c, false)}</g>`); };
/** A satin bow for the piece that's done. -40 -14 80 62. */
export function bow(c = "#d9486c") {
  const p = pen("pw"), edge = deep(c, 0.62), side = (s) => `<g transform="scale(${s} 1)">
      <path d="M2 4C8 14 12 26 10 42L17 36.500 24 43C25 28 17 12 6 2Z" fill="${p.lin([4, 4, 22, 40], deep(c, 0.4), [0.35, c], [0.55, pale(c, 0.35)], deep(c, 0.18))}" stroke="${edge}" stroke-width="1"/>${line("M8 9C14 18 17 27 17.500 34", deep(c, 0.5), 0.6, 0.6)}
      <path d="M3 0C10-11 25-15 33-9 39-4 37 9 29 11.500 20 14 9 8 3 3Z" fill="${p.lin([8, -12, 30, 12], pale(c, s > 0 ? 0.35 : 0.55), [0.45, c], deep(c, 0.34))}" stroke="${edge}" stroke-width="1"/><path d="M3 1C11-4 20-6 27-3 30 0 28 6 23 7 15 8 8 5 3 2Z" fill="${deep(c, 0.42)}" stroke="${edge}" stroke-width=".7"/>
      ${line("M4 .500C10-1.500 15-2 20-1M4 2C9 4 13 5 17 5", deep(c, 0.7), 0.6, 0.7)}${line("M12-7.500C18-10.800 25-11.500 30-8.500", "#fff", 1.300, 0.6)}${line("M7-1.500C11-6 15-8 19-9.500M30 9.500C33 7 34.500 3 34-1", pale(c, 0.5), 0.6, 0.6)}</g>`;
  return p.wrap(`${side(-1)}${side(1)}<path d="M-5.500-3C-3-5.500 3-5.500 5.500-3 6.800 0 6.800 4 5.500 6.500 3 8.500-3 8.500-5.500 6.500-6.800 4-6.800 0-5.500-3Z" fill="${p.lin([-6, -5, 6, 8], pale(c, 0.55), [0.45, c], deep(c, 0.4))}" stroke="${edge}" stroke-width="1"/>${line("M-2-3.500C-1 0-1 4-2 7M2.500-3.500C3.500 0 3.500 4 2.500 7", deep(c, 0.5), 0.6, 0.7)}${line("M-4-2.500C-4.600-.500-4.600 1.500-4.300 3", "#fff", 1.100, 0.7)}`);
}

// ---------------------------------------------------------------- the hoop, for a board of w by h
export const hoopBox = (w, h) => [-52, -46, w + 104, h + 104];
/** Beech, turned and waxed; round it the cloth's pleats and its frayed edge (`cloth`: how far that reaches: sides, above, below). */
export function hoop(w, h, { night = false, cloth = [32, 27, 42] } = {}) {
  const p = pen("ho"), wood = night ? "#a8764a" : "#dca56a", ink = deep(wood, 0.78), shine = night ? "#ffe3bd" : "#fff3dc", out = [-19, -20, w + 38, h + 40], ring = (k, r) => rr(out[0] + k, out[1] + k, out[2] - k * 2, out[3] - k * 2, r), mid = w / 2;
  const shadow = [[13, 0.05], [9, 0.06], [6, 0.08], [3, 0.12]].map(([grow, o]) => `<path d="${rr(out[0] - grow * 0.5 + 2, out[1] - grow * 0.2 + 8, out[2] + grow, out[3] + grow, 44 + grow * 0.5)}${ring(8, 35)}" fill="${night ? "#120806" : "#6b2c14"}" fill-opacity="${night ? o * 2 : o}" fill-rule="evenodd"/>`).join("");
  const wall = (a, b, ra, rb, ...stops) => `<path d="${ring(a, ra)}${ring(b, rb)}" fill-rule="evenodd" fill="${p.lin([out[0], out[1], out[0] + out[2], out[1] + out[3]], ...stops)}"/>`;
  const grain = many(5, 3, (i, r) => { const k = 1.500 + i * 1.500; return `<path d="${ring(k, 44 - k)}" fill="none" stroke="${i % 2 ? pale(wood, 0.5) : deep(wood, 0.55)}" stroke-width="${f(0.45 + r() * 0.3)}" stroke-opacity=".5" stroke-dasharray="${f(50 + r() * 70)} ${f(4 + r() * 16)} ${f(16 + r() * 30)} ${f(6 + r() * 12)}" stroke-dashoffset="${f(r() * 90)}"/>`; }).join("");
  // (Its shade on the linen: deeper under the upper and the left side.)
  const inner = [[13.5, 5, 0.1], [13.5, 9, 0.07], [13.5, 14, 0.05]].map(([k, far, o]) => `<path d="${ring(k, 31)}${rr(out[0] + k + far * 0.7, out[1] + k + far, out[2] - k * 2 - far * 0.9, out[3] - k * 2 - far * 1.200, 30)}" fill="${night ? "#160a08" : "#6b3a1c"}" fill-opacity="${night ? o * 2.200 : o}" fill-rule="evenodd"/>`).join("");
  const [left, top, right, foot] = [-cloth[0], -cloth[1], w + cloth[0], h + cloth[2]], [lit, low] = night ? ["#5d4a42", "#241815"] : ["#fffdf6", "#c4a67c"];
  const frays = (n, seed, at) => many(n, seed, (i, r) => { const [x, y, ax, ay] = at(i), long = 6 + r() * 4.5, bend = (r() - 0.5) * 3; return line(`M${f(x)} ${f(y)}Q${f(x + ax * long * 0.5 + ay * bend)} ${f(y + ay * long * 0.5 + ax * bend)} ${f(x + ax * long + ay * bend * 0.4)} ${f(y + ay * long + ax * bend * 0.4)}`, mix(night ? "#5d4a42" : "#f8eedd", low, 0.1 + r() * 0.6), 1.200); }).join("");
  const step = 2.300, [nx, ny] = [Math.floor((right - left) / step), Math.floor((foot - top) / step)];
  const fringe = `${frays(nx, 5, (i) => [left + i * step + 1, foot - 1, 0, 1])}${frays(nx, 6, (i) => [left + i * step + 1, top + 1, 0, -1])}${frays(ny, 7, (i) => [left + 1, top + i * step + 1, -1, 0])}${frays(ny, 8, (i) => [right - 1, top + i * step + 1, 1, 0])}`;
  // (Pulled over the inner ring the cloth lies in small pleats: they start at the wood and run out towards the edge.)
  const pleat = (x, y, turn, long, wide) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(turn)})"><path d="M${f(-wide)} 0C${f(-wide * 0.5)} ${f(long * 0.5)}-1 ${f(long * 0.8)} 0 ${f(long)}C.500 ${f(long * 0.7)} ${f(wide * 0.3)} ${f(long * 0.4)} ${f(wide * 0.5)} 0Z" fill="${low}" fill-opacity="${night ? 0.6 : 0.42}"/>${line(`M${f(wide * 0.9)} 1C${f(wide * 0.6)} ${f(long * 0.4)} 1.800 ${f(long * 0.7)} 1.200 ${f(long * 0.9)}`, lit, 1.200, night ? 0.4 : 0.95)}</g>`;
  const [bx, by] = [out[0] + out[2] - 14, out[1] + out[3] - 14], pleats = many(Math.round(w / 34), 9, (i, r) => { const x = 14 + i * 34 + r() * 14; return x > w - 10 ? "" : pleat(x, out[1] + out[3] - 2, (r() - 0.5) * 26 - ((x - mid) / w) * 30, 15 + r() * 8, 2.500 + r() * 2.500); }).join("") + [[bx, by, -45], [bx - 14, by + 9, -28], [bx + 9, by - 14, -62], [out[0] + 14, by, 45], [out[0] + 27, by + 9, 28], [out[0] + 5, by - 14, 62], [bx, out[1] + 14, -135], [out[0] + 14, out[1] + 14, 135]].map(([x, y, turn], i) => pleat(x, y, turn, 13 + (i % 3) * 3, 3.500)).join("");
  return p.wrap(`${fringe}${pleats}${shadow}${inner}
    ${wall(8.5, 14, 35.5, 30, pale(wood, 0.1), [0.5, deep(wood, 0.22)], pale(wood, 0.34))}<path d="${ring(14, 30)}" fill="none" stroke="${ink}" stroke-width=".9" stroke-opacity=".85"/><path d="${ring(13, 31)}" fill="none" stroke="${shine}" stroke-width=".8" stroke-opacity=".55"/>
    ${wall(0, 9.5, 44, 35, pale(wood, 0.5), [0.22, pale(wood, 0.16)], [0.55, wood], [0.85, deep(wood, 0.28)], deep(wood, 0.42))}${grain}
    <path d="${ring(0, 44)}" fill="none" stroke="${ink}" stroke-width="1.200"/><path d="${ring(9.5, 35)}" fill="none" stroke="${ink}" stroke-width="1.100"/>${line(`M${f(out[0] + 1.600)} ${f(out[1] + out[3] * 0.7)}V${out[1] + 44}A42.400 42.400 0 0 1 ${out[0] + 44} ${f(out[1] + 1.600)}H${f(out[0] + out[2] * 0.8)}`, shine, 1.200, night ? 0.5 : 0.8)}
    <g transform="translate(${f(mid)} ${out[1] + 1}) scale(-1 1)">
      <path d="M-3-3H3V11H-3Z" fill="${ink}"/>
      ${[-1, 1].map((s) => `<path d="M${s * 3} -9H${s * 15}Q${s * 18} -9 ${s * 18} -6V8Q${s * 18} 10 ${s * 16} 10H${s * 3}Z" fill="${p.lin([0, -9, 0, 10], BRASS.lit, [0.25, BRASS.pale], [0.55, BRASS.mid], BRASS.deep)}" stroke="${BRASS.ink}" stroke-width="1"/><circle cx="${s * 12}" cy="4.500" r="1.900" fill="${BRASS.deep}"/><path d="M${s * 12 - 1.200} 3.700L${s * 12 + 1.200} 5.300" stroke="${BRASS.lit}" stroke-width=".6"/>`).join("")}
      <path d="M-26-7.500H30V-1.500H-26Z" fill="${p.lin([0, -7.5, 0, -1.5], BRASS.lit, [0.4, BRASS.mid], BRASS.deep)}" stroke="${BRASS.ink}" stroke-width=".9"/>${line(Array.from({ length: 6 }, (_, i) => `M${f(-24 + i * 1.400)}-7.500 ${f(-23.400 + i * 1.400)}-1.500M${f(19.500 + i * 1.400)}-7.500 ${f(20.100 + i * 1.400)}-1.500`).join(""), BRASS.ink, 0.5, 0.8)}
      <path d="M29-12.500H38Q40-12.500 40-10.500V1.500Q40 3.500 38 3.500H29Q27 3.500 27 1.500V-10.500Q27-12.500 29-12.500Z" fill="${p.lin([0, -12.5, 0, 3.5], BRASS.pale, [0.3, BRASS.lit], [0.55, BRASS.mid], BRASS.deep)}" stroke="${BRASS.ink}" stroke-width="1"/>${line("M27.500-9.500H39.500M27.500-6.500H39.500M27.500-3.500H39.500M27.500-.500H39.500", BRASS.ink, 0.6, 0.6)}${line("M-13-7H-6M6-7H12", "#fff", 1, 0.8)}
    </g>`);
}
/** A small round-cornered hoop with linen in it, for the drawer: 0 0 100 100, the opening from 9 to 91. */
export function little(night = false) {
  const p = pen("hl"), wood = night ? "#a8764a" : "#dca56a", ink = deep(wood, 0.75), [lit, low] = night ? ["#503e37", "#3a2b26"] : ["#fbf3e4", "#e2d0b2"];
  return p.wrap(`<path d="${rr(3, 6, 95, 93, 22)}" fill="${night ? "#120806" : "#6b2c14"}" fill-opacity=".2"/><path d="${rr(8, 8, 84, 84, 17)}" fill="${p.tile(4, 4, `<path d="M0 0H4V4H0Z" fill="${lit}"/><path d="M0 .500H4M.500 0V4" stroke="${low}" stroke-width=".7" stroke-opacity=".7"/>`)}"/><path d="${rr(9, 9, 82, 82, 16)}${rr(12, 14, 78, 77, 15)}" fill="#6b3a1c" fill-opacity="${night ? 0.4 : 0.16}" fill-rule="evenodd"/>
    <path d="${rr(1.5, 3, 97, 94, 24)}${rr(9, 10.5, 82, 79, 16)}" fill-rule="evenodd" fill="${p.lin([0, 0, 100, 100], pale(wood, 0.5), [0.5, wood], deep(wood, 0.4))}" stroke="${ink}" stroke-width="1.200"/><path d="${rr(5.5, 7, 89, 86, 20)}" fill="none" stroke="${ink}" stroke-width=".9" stroke-opacity=".8"/><path d="M4.500 60V27A19 19 0 0 1 24 5H70" fill="none" stroke="#fff3dc" stroke-width="1.200" stroke-opacity=".8" stroke-linecap="round"/>
    <path d="M41 .500H59V9.500H41Z" fill="${p.lin([0, 0, 0, 10], BRASS.lit, [0.5, BRASS.mid], BRASS.deep)}" stroke="${BRASS.ink}" stroke-width="1.100"/><path d="M35 2.500H67V6H35Z" fill="${p.lin([0, 2, 0, 6], BRASS.lit, BRASS.low)}" stroke="${BRASS.ink}" stroke-width=".9"/><path d="M65 0H71V8.500H65Z" fill="${BRASS.pale}" stroke="${BRASS.ink}" stroke-width="1"/>`);
}

// ---------------------------------------------------------------- what lies on the table, in 380 by 86 (the hoop covers their feet)
/** (`only`: one of them by itself: "reels", "scissors", "berry".) */
export function things(only) {
  const p = pen(`th${only ?? ""}`), wood = "#d9a066";
  const reel = (x, y, c, seed) => {
    const wound = many(17, seed, (i, r) => { const v = 14 + i * 2.600; return line(`M2.200 ${f(v + r())}C11 ${f(v + 4 + r())} 27 ${f(v + 4 + r())} 35.800 ${f(v + r() - 0.5)}`, i % 3 ? deep(c, 0.4) : pale(c, 0.5), i % 3 ? 0.7 : 0.9, 0.6); }).join("");
    const disc = (v) => `<path d="M-3 ${v}C-3 ${v - 6} 41 ${v - 6} 41 ${v}V${v + 4.500}C41 ${v + 10.500}-3 ${v + 10.500}-3 ${v + 4.500}Z" fill="${p.lin([-3, 0, 41, 0], pale(wood, 0.5), [0.35, wood], deep(wood, 0.45))}" stroke="${deep(wood, 0.72)}" stroke-width="1"/>`;
    return `<g transform="translate(${x} ${y})">${p.soft(22, 70, 30, 6, "#6b2c14", 0.4)}${disc(58)}<path d="M1.800 12C0 28 0 44 1.800 60C11 65 27 65 36.200 60C38 44 38 28 36.200 12Z" fill="${p.lin([0, 0, 38, 0], deep(c, 0.22), [0.2, c], [0.36, pale(c, 0.42)], [0.55, c], deep(c, 0.5))}" stroke="${deep(c, 0.66)}" stroke-width="1"/>${wound}${line("M10 17V58", "#fff", 2.600, 0.28)}
      ${disc(7)}${oval(19, 7, 21, 4.300, p.lin([-3, 3, 41, 11], pale(wood, 0.62), [0.5, pale(wood, 0.2)], wood))}<path d="M-2 7C-2 2.700 40 2.700 40 7S-2 11.300-2 7Z" fill="none" stroke="${deep(wood, 0.6)}" stroke-width=".6"/>${oval(19, 7, 5.500, 1.700, deep(wood, 0.8))}${line("M6 5.700C11 4.700 27 4.700 32 5.500M4 8C11 9.700 27 9.700 34 8", deep(wood, 0.5), 0.45, 0.6)}${line("M-1.500 13.500C8 17 20 18 28 17.300", "#fff", 0.9, 0.6)}</g>`;
  };
  const blade = (d, a) => `<path d="${d}" fill="${p.lin(a, "#ffffff", [0.35, "#dfe6f2"], [0.6, "#a9b5cd"], "#eef2fa")}" stroke="#4e5b74" stroke-width=".9" stroke-linejoin="round"/>`;
  const bow = (d) => `${line(d, BRASS.ink, 7)}${line(d, BRASS.low, 5.400)}${line(d, BRASS.mid, 4)}${line(d, BRASS.lit, 1.100, 0.95, 'transform="translate(-.8 -.8)"')}`;
  const berry = "M36 73C14 67 1.500 47 4.500 29.500 6.500 16 21 10.500 36 15 51 10.500 65.500 16 67.500 29.500 70.500 47 58 67 36 73Z", stem = "M36 18C30 26.500 21.500 25.500 15.500 18.500 21.500 16.500 24 13 25 7.500 30.500 6.500 34 7.500 36 10.500 38 7.500 41.500 6.500 47 7.500 48 13 50.500 16.500 56.500 18.500 50.500 25.500 42 26.500 36 18Z";
  const pin = (x, y, u, v, c) => `${line(`M${x} ${y}L${u} ${v}`, "#4e5b74", 1.500)}${line(`M${x} ${y}L${u} ${v}`, "#eef2fa", 0.7)}<circle cx="${u}" cy="${v}" r="3.500" fill="${p.rad([u - 1.200, v - 1.300, 5.500], "#ffffff", [0.3, c], deep(c, 0.5))}" stroke="${deep(c, 0.65)}" stroke-width=".6"/>`;
  const parts = {
    reels: () => [reel(18, 14, "#d8476a", 3), reel(65, 24, "#a07fdc", 8), reel(109, 18, "#f0b93a", 12)].join(""),
    scissors: () => `<g transform="translate(205 5) rotate(9 40 40)">${p.soft(46, 60, 26, 16, "#6b2c14", 0.3)}${bow("M41 46C49 49 57 54 56 63 55 71 43 71 41 62 40 56 40 51 41 46Z")}${blade("M58.500 1.500C56 14 48 32 43.500 47L38.500 45C43 31 52 13 58.500 1.500Z", [44, 20, 56, 26])}${bow("M39 46C31 49 23 54 24 63 25 71 37 71 39 62 40 56 40 51 39 46Z")}${blade("M21.500 1.500C24 14 32 32 36.500 47L41.500 45C37 31 28 13 21.500 1.500Z", [22, 26, 36, 20])}<circle cx="40" cy="42" r="3.600" fill="${p.rad([39, 40.5, 5], BRASS.lit, [0.5, BRASS.mid], BRASS.deep)}" stroke="${BRASS.ink}" stroke-width=".9"/>${line("M38.200 40.500 41.800 43.500", BRASS.ink, 0.8)}</g>`,
    berry: () => `<g transform="translate(290 12)">${p.soft(40, 66, 38, 9, "#6b2c14", 0.42)}<path d="${berry}" fill="${p.rad([24, 28, 58], "#ff9fae", [0.25, "#ef5a74"], [0.6, "#d93455"], "#8f1438")}" stroke="#6d0f2b" stroke-width="1.100"/>
      ${line("M36 16C35 36 35 56 36 72M20 14C11 30 16 54 34 71.500M52 14C61 30 56 54 38 71.500", "#8f1438", 0.8, 0.5)}${line("M37 17C36.200 36 36.200 56 37 71", "#ffb3bf", 0.6, 0.6)}
      ${[[15, 38], [25, 31], [45, 32], [57, 38], [28, 48], [44, 49], [35, 40], [20, 54], [52, 55], [35, 60], [9, 30], [63, 29]].map(([x, y], i) => `<path d="M${x} ${y - 2.200}C${x + 1.700} ${y} ${x + 1.300} ${y + 2} ${x} ${y + 2.400} ${x - 1.300} ${y + 2} ${x - 1.700} ${y} ${x} ${y - 2.200}Z" fill="${i % 2 ? "#ffe0a0" : "#ffd27a"}" stroke="#8f1438" stroke-width=".5"/>`).join("")}${line("M9 39C8.500 30 12 23.500 19 20.500", "#fff", 2, 0.5)}
      <path d="${stem}" fill="#2c0d18" fill-opacity=".3" transform="translate(1 2.200)"/><path d="${stem}" fill="${p.lin([16, 6, 56, 27], "#b2dba0", [0.45, "#72b06a"], "#3d7a4c")}" stroke="#24523a" stroke-width="1" stroke-linejoin="round"/>${line("M36 17C32 20 27 21.500 21 19M36 17C40 20 45 21.500 51 19M36 16C33 13 30.500 11 27 10M36 16C39 13 41.500 11 45 10", "#24523a", 0.7, 0.55)}
      ${pin(47, 34, 58, 14, "#a07fdc")}${pin(24, 35, 13, 9, "#f0b93a")}</g>`,
  };
  return p.wrap(only ? parts[only]() : Object.values(parts).map((part) => part()).join(""));
}
/** The needle with its thread, its point at (0, 0): -6 -62 72 by 68. */
export function needle(c = WORK) {
  const p = pen("nd"), tail = "M49.500-48.500C62-60 66-40 58-30 52-22 60-14 54-5", d = "M0 0C13-12 31-31 46.500-52C50.500-56.500 55.500-52 52-46.500C34-28.500 14-12 0 0Z";
  return p.wrap(`${line(tail, deep(c, 0.55), 3)}${line(tail, c, 2)}${line(tail, pale(c, 0.6), 0.7, 0.8, 'stroke-dasharray="2 2"')}
    <path d="${d}" fill="#3a1420" fill-opacity=".2" transform="translate(2 2.500)"/><path d="${d}" fill="${p.lin([20, -26, 26, -20], "#ffffff", [0.4, "#dfe6f2"], "#8b98b4")}" stroke="#4e5b74" stroke-width=".9" stroke-linejoin="round"/>${line("M46.300-46.200 50-50.500", "#3b4660", 2)}${line("M46.300-46.200 50-50.500", c, 1.100)}${line("M8-8C18-17 30-29 40-41", "#fff", 1, 0.95)}`);
}
