// Colour by number, the paintings: for every field of every picture who paints it (paints.js), what shadow it throws once all of it is
// there, and what comes last (steam, light, a cord with its thread). The order is the order of the fields in pictures.js: what somebody
// has painted is kept by that number. Text only, so tests read it in Node; painted through paint.jsx.
import { blob, crescent, deep, f, many, mix, pale, rand, taper, through } from "../../_fine/lines.js";
import { pen, put } from "../../_fine/ink.js";
import { TAU, baked, base, boards, box, cloth, cloudy, cork, crown, drape, fill, foil, fringe, fur, glass, glazed, glint, gloss, grass, icing, leaf, line, liquid, little, oval, paper, poly, reach, rim, saucer, spot, strokes, turned, vapour } from "./paints.js";

const SHADE = "#4a1c3c", PAPER = "#fffdfd", INK = "#5b4569";
// ---------------------------------------------------------------- shadows
/** The field's own shape, a little lower right, soft at its edge. */
const drop = (x = 3, y = 5, soft = 6, o = 0.2) => (k) => [[1, soft, o * 0.2], [0.94, soft * 0.72, o * 0.22], [0.86, soft * 0.46, o * 0.24], [0.76, soft * 0.22, o * 0.26], [0.64, 0, o * 0.3]].map(([q, w, a]) => `<path d="${k.d}" transform="translate(${f(x * q)} ${f(y * q)})" fill="${SHADE}" fill-opacity="${f(a)}"${w ? ` stroke="${SHADE}" stroke-width="${f(w)}" stroke-opacity="${f(a)}" stroke-linejoin="round"` : ""}/>`).join("");
/** A pool of shade on what it stands on. */
const pool = (x, y, rx, ry, o = 0.5) => (k) => k.p.soft(x, y, rx, ry, SHADE, o);
const both = (...all) => (k) => all.map((one) => one(k)).join("");
const more = (first, art) => (k) => first(k) + art(k); // (one hand, then another over it)
const times = (n, one) => Array.from({ length: n }, () => one);

// ---------------------------------------------------------------- tea for two
function teaForTwo() {
  const flags = ["dots", "hearts", "stripes", "dots", "hearts", "stripes"].map((print, i) => [cloth({ print, folds: 2 + (i % 2) }), drop(4, 7, 7, 0.2)]);
  const star = [foil(4, 0.36), drop(2, 4, 4, 0.16)], heart = [vapour, null];
  const sag = (x) => 26 + 34 * Math.sin((Math.PI * x) / 360);
  const lace = (k) => {
    const ring = (q, n, make, turn = 0) => Array.from({ length: n }, (_, i) => { const a = ((i + turn) / n) * TAU; return make(180 + Math.cos(a) * 158 * q, 398 + Math.sin(a) * 40 * q, a); }).join(""), hole = deep("#d9a9bb", 0.12), thread = "#c9a184";
    return `${fill(k.d, k.p.lin([22, 358, 338, 438], "#fffdf6", [0.5, k.c], "#f0d9c6"))}
    ${ring(0.93, 60, (x, y) => oval(x, y, 1.7, 1.05, hole, 0.9), 0.5)}${ring(0.845, 30, (x, y, a) => `<g transform="translate(${f(x)} ${f(y)}) scale(1 .5) rotate(${f((a * 180) / Math.PI)})">${oval(0, 0, 4.6, 5.6, hole, 0.9)}${line("M-4.600 0H4.600M0-5.600V5.600", "#fff8ea", 0.9)}</g>`)}
    ${ring(0.76, 60, (x, y) => oval(x, y, 1.2, 0.8, hole, 0.8))}
    ${[0.97, 0.885, 0.8, 0.72].map((q) => `<ellipse cx="180" cy="398" rx="${f(158 * q)}" ry="${f(40 * q)}" fill="none" stroke="${thread}" stroke-width=".6" stroke-opacity=".6"/><ellipse cx="180" cy="397.300" rx="${f(158 * q)}" ry="${f(40 * q)}" fill="none" stroke="#fff" stroke-width=".7" stroke-opacity=".9"/>`).join("")}
    ${line(ring(0.985, 120, (x, y, a) => `M${f(x)} ${f(y)}l${f(Math.cos(a) * 5)} ${f(Math.sin(a) * 2.4)}`), thread, 0.45, 0.55)}${rim(k, { w: 1.6, hi: 0.9, lo: 0.4 })}`;
  };
  const handle = (k) => `${base(k, 0.2, 0.3)}<ellipse cx="287.500" cy="301.500" rx="27" ry="23.500" fill="none" stroke="${deep(k.c, 0.5)}" stroke-width="9" stroke-opacity=".28"/><ellipse cx="285" cy="298.500" rx="27.500" ry="24" fill="none" stroke="${k.c}" stroke-width="9"/><ellipse cx="284" cy="297.500" rx="28.500" ry="25" fill="none" stroke="${pale(k.c, 0.6)}" stroke-width="4" stroke-opacity=".7"/>${line(crescent(284, 299, 31, 0.6, 0.86, 2.6), "#fff", 0.6, 0.95)}${fill(crescent(284, 299, 31, 0.6, 0.86, 2.6), "#fff", 0.9)}${fill(crescent(288, 302, 21, 0.02, 0.3, 2.2), "#fff", 0.55)}${rim(k, { w: 1.6, hi: 0.4, lo: 0.6 })}`;
  const cup = (k) => {
    const band = (y, bend, c, w, o = 1) => line(`M80 ${y}Q180 ${y + bend} 280 ${y}`, c, w, o);
    return `${turned({ hi: 0.95, lo: 0.3, dark: "#d2a68f" })(k)}
    ${fill("M88 250Q180 296 272 250V262Q180 308 88 262Z", "#8a4a5c", 0.2)}
    ${band(270, 37, "#a8741f", 3.2, 0.5)}${band(269.2, 37, "#f2c45c", 2.4)}${band(268.6, 37, "#fff3c0", 0.7, 0.9)}${band(276, 36, "#e0a35a", 0.8, 0.8)}
    ${many(13, 3, (i) => { const x = 100 + i * 13.4, y = 274 + 18.500 * (1 - ((x - 180) / 92) ** 2) + 8; return `<g transform="translate(${f(x)} ${f(y)})">${line("M0 0q2.500 4 0 8", "#7fb79f", 0.7, 0.75)}${oval(1.9, 3.2, 1.7, 0.9, "#8fcdb2", 0.8, 'transform="rotate(-30 1.900 3.200)"')}${oval(-0.6, 5.6, 1.7, 0.9, "#8fcdb2", 0.8, 'transform="rotate(35 -.6 5.600)"')}${spot(0, 0, 1.5, "#ef8fb2")}${spot(-0.4, -0.4, 0.5, "#fff")}</g>`; }).join("")}
    ${band(334, 34, "#e0a35a", 0.8, 0.8)}${k.p.soft(150, 372, 60, 14, "#b79be0", 0.6)}${k.p.soft(238, 350, 34, 16, "#c9b3ec", 0.5)}
    ${fill(taper([[108, 268], [112, 296], [126, 326], [140, 340]], 9, 3), "#fff", 0.72)}${fill(taper([[119, 274], [122, 292], [130, 312]], 3, 1), "#fff", 0.6)}
    ${line("M262 288C256 312 240 338 214 356", "#ffe9d8", 2.4, 0.7)}`;
  };
  // (it stands on a ring of china in the hollow of its saucer)
  const foot = (k) => `${k.p.soft(196, 379, 104, 19, SHADE, 0.5)}${k.p.soft(190, 377, 62, 11, SHADE, 0.6)}<path d="M138 362C140 372 143 377 146 379C164 385.500 200 385.500 217 379C220 376 222 370 224 362Z" fill="${k.p.lin([138, 0, 224, 0], "#e6cdbf", [0.3, "#fffaf0"], [0.7, "#dcb9a6"], "#b98a80")}" stroke="#8a5a5e" stroke-width=".8"/>${line("M146.500 377.600C164 384 199 384 216.500 377.600", "#a8741f", 1.8, 0.5)}${line("M146.500 377C164 383.400 199 383.400 216.500 377", "#f2c45c", 1.200)}`;
  const mouth = (k) => `${fill(k.d, k.p.lin([88, 236, 272, 262], "#d9b7a6", [0.28, "#efd8c6"], [0.6, "#fff9ec"], "#fffdf6"))}<ellipse cx="180" cy="250" rx="89.500" ry="18" fill="none" stroke="#a8741f" stroke-width="2.600" stroke-opacity=".5"/><ellipse cx="180" cy="249.600" rx="89.500" ry="18" fill="none" stroke="#f2c45c" stroke-width="1.900"/><ellipse cx="180" cy="249" rx="89.800" ry="18" fill="none" stroke="#fff6cf" stroke-width=".7"/>`;
  const tea = (k) => `${fill(k.d, k.p.rad([168, 248, 88], "#dba57b", [0.45, k.c], [0.86, "#9a5a3c"], "#6e3626"))}
    ${fill("M100 243Q180 232 262 245V238H100Z", "#5a2718", 0.32)}${k.p.soft(222, 259, 44, 6, "#f7cb95", 0.8)}
    ${line("M128 252C142 246 170 246 176 251S158 259 150 255 160 249 172 250", "#ffe9cf", 1.6, 0.55)}${line("M196 247C214 244 232 247 236 251", "#ffe9cf", 1.2, 0.45)}
    ${[[116, 254, 2.2], [121, 257, 1.5], [113, 250, 1.3], [241, 256, 1.7], [246, 253, 1.2], [210, 261, 1.4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#e8b98f" fill-opacity=".6" stroke="#fff0dc" stroke-width=".5"/>`).join("")}${fill(crescent(180, 253, 74, 0.55, 0.62, 2), "#fff", 0.5)}${line("M112 247Q134 242.500 158 242", "#fff", 1.6, 0.75)}`;
  const painted = [glazed({ shade: 0.36 }), (k) => `<path d="${k.d}" fill="none" stroke="#b97a63" stroke-width="2.200" stroke-opacity=".3" transform="translate(.8 1.200)"/>`];
  const jam = (k) => `${glazed({ shade: 0.5, speck: true })(k)}${many(9, 4, (i, r) => oval(k.x + k.w * (0.2 + r() * 0.6), k.y + k.h * (0.25 + r() * 0.5), 1.2, 0.8, "#eafff6", 0.75, `transform="rotate(${f(r() * 90)} ${f(k.cx)} ${f(k.cy)})"`)).join("")}`;
  return {
    fields: [
      paper({ light: [80, 90, 260] }),
      more(boards({ at: [330, 346, 372, 408, 452, 480], gloss: 0.42 }), (k) => `${fill(box(0, 330, 360, 5), "#fff1e2", 0.4)}${k.p.soft(200, 352, 130, 14, "#fff6ea", 0.4)}`),
      [lace, drop(3, 5, 7, 0.24)],
      ...flags, star, star, [foil(4, 0.36), drop(2, 4, 4, 0.14)], heart, heart, heart,
      [saucer({ hollow: 0.66 }), both(pool(196, 402, 138, 24, 0.5), drop(3, 6, 6, 0.2))],
      [handle, pool(300, 366, 44, 9, 0.24)],
      [cup, foot],
      mouth, tea, painted, painted, painted,
      [baked({ holes: [[44, 404], [96, 396], [52, 432], [84, 436], [70, 452]], sugar: 30 }), drop(4, 6, 8, 0.36)],
      [icing({ sprinkles: 9 }), drop(1, 2, 3, 0.3)],
      [baked({ holes: [], sugar: 26 }), drop(4, 6, 8, 0.36)],
      [jam, drop(-0.6, -0.8, 2, 0.3)],
    ],
    over: (p) => {
      const cord = through(Array.from({ length: 25 }, (_, i) => [i * 15, sag(i * 15)]));
      return `<path d="${cord}" transform="translate(3 5)" fill="none" stroke="${SHADE}" stroke-width="2.600" stroke-opacity=".16"/>${line(cord, "#8d2f55", 3.4)}${line(cord, "#e2719f", 2.2)}<path d="${cord}" fill="none" stroke="#ffd3e2" stroke-width="1.300" stroke-dasharray="1.500 2.100" stroke-opacity=".95"/>
      ${[[[[160, 238], [151, 226], [161, 213], [153, 199], [158, 184]], 7], [[[200, 238], [209, 223], [199, 208], [207, 192], [201, 178]], 6], [[[180, 236], [185, 218], [176, 200], [182, 182]], 4]].map(([l, w]) => `${fill(taper(l, w, 0.6), "#fff", 0.42)}${fill(taper(l.map(([x, y]) => [x - 1, y]), w * 0.4, 0.3), "#fff", 0.7)}`).join("")}
      ${p.soft(180, 214, 60, 40, "#fff", 0.32)}
      ${many(16, 6, (i, r) => { const a = r() * TAU, s = 34 + r() * 14, x = 300 + Math.cos(a) * s, y = 430 + Math.sin(a) * s * 0.7; return i % 2 ? "" : `${oval(x + 0.8, y + 0.9, 1.7, 1.1, SHADE, 0.3)}${oval(x, y, 1.6, 1.1, "#edc684")}${oval(x - 0.3, y - 0.3, 0.7, 0.4, "#fff3d0")}`; }).join("")}
      ${glint(112, 262, 6)}${glint(256, 283, 4.5)}${glint(94, 372, 4, 0.8)}`;
    },
  };
}

// ---------------------------------------------------------------- calico nap
function calicoNap() {
  /** A stuffed cushion: domed, creases running in from its piped edge. */
  const pillow = (cx, cy, rx, ry, seed) => (k) => {
    const dark = deep(k.c, 0.5), cord = `M${cx - rx * 0.965} ${cy}A${f(rx * 0.965)} ${f(ry * 0.93)} 0 1 1 ${f(cx + rx * 0.965)} ${cy}A${f(rx * 0.965)} ${f(ry * 0.93)} 0 1 1 ${f(cx - rx * 0.965)} ${cy}Z`;
    return `${fill(k.d, k.p.rad([cx - rx * 0.24, cy - ry * 0.5, rx * 1.08], pale(k.c, 0.42), [0.45, k.c], deep(k.c, 0.42)))}
    ${many(26, seed, (i, r) => { const t = (i / 26) * TAU + r() * 0.1, q = 0.62 + r() * 0.16, x = cx + Math.cos(t) * rx, y = cy + Math.sin(t) * ry, u = cx + Math.cos(t + 0.05) * rx * q, v = cy + Math.sin(t + 0.05) * ry * q; return `${fill(taper([[x, y], [(x + u) / 2 + r() * 3, (y + v) / 2], [u, v]], 7, 0.4), dark, 0.22)}${line(`M${f(x + 3)} ${f(y - 1)}Q${f((x + u) / 2 + 4)} ${f((y + v) / 2 - 1)} ${f(u + 2)} ${f(v)}`, pale(k.c, 0.8), 0.9, 0.4)}`; }).join("")}
    ${strokes(k, 16, { a: 0, long: 70, w: 8, o: 0.12 })}<path d="${cord}" fill="none" stroke="${dark}" stroke-width="4.600" stroke-opacity=".5"/><path d="${cord}" fill="none" stroke="${pale(k.c, 0.35)}" stroke-width="3.200"/><path d="${cord}" fill="none" stroke="${dark}" stroke-width="3" stroke-dasharray=".7 2.300" stroke-opacity=".5"/>`;
  };
  const tuft = (k) => `${glazed({ shade: 0.4, shine: 0.4 })(k)}${line(many(18, k.n, (i) => { const t = (i / 18) * TAU; return `M${f(k.cx + Math.cos(t) * 3)} ${f(k.cy + Math.sin(t) * 2)}L${f(k.cx + Math.cos(t) * k.w * 0.48)} ${f(k.cy + Math.sin(t) * k.h * 0.46)}`; }).join(""), deep(k.c, 0.45), 0.7, 0.55)}${spot(k.cx, k.cy, 3, "#ffd98a")}${spot(k.cx - 0.8, k.cy - 0.8, 1, "#fff")}`;
  const back = (x, y) => 0.25 + (x - 186) * 0.006 + (y - 330) * 0.008, face = (x, y) => Math.atan2(y - 316, x - 120), down = () => 0.5;
  const ear = (k) => fur(() => -1.2, { n: 46, long: 5 })(k);
  const inner = (k) => `${fill(k.d, k.p.lin([k.x, k.y, k.x, k.y + k.h], deep(k.c, 0.14), [0.6, k.c], pale(k.c, 0.4)))}${line(many(9, k.n, (i, r) => { const x = k.x + k.w * (0.1 + r() * 0.8); return `M${f(x)} ${f(k.y + k.h)}q${f((r() - 0.5) * 4)} -7 ${f((r() - 0.5) * 5)} -${f(9 + r() * 7)}`; }).join(""), "#fffaf3", 0.9, 0.85)}`;
  const blush = (k) => k.p.soft(k.cx, k.cy, k.w * 0.62, k.h * 0.66, "#ff9dbb", 0.9) + line(`M${f(k.cx - 3)} ${f(k.cy + 1.6)}l2-3.200M${f(k.cx + 1)} ${f(k.cy + 1.6)}l2-3.200`, "#e2719f", 0.7, 0.6);
  const paw = (k) => `${fur(down, { n: 34, long: 4 })(k)}${k.p.soft(k.cx + 2, k.y + k.h, k.w * 0.5, 6, "#b18ad9", 0.45)}`;
  const tail = (k) => `${fur(() => 0.12, { n: 190, long: 7, hi: 0.4, lo: 0.3 })(k)}${[[122, 372, 70], [148, 381, 82], [176, 385, 90], [205, 383, 98], [232, 379, 108], [254, 367, 122]].map(([x, y, a], i) => fill(taper([[x - Math.cos((a * Math.PI) / 180) * 9, y - Math.sin((a * Math.PI) / 180) * 9], [x + 1.6, y], [x + Math.cos((a * Math.PI) / 180) * 9, y + Math.sin((a * Math.PI) / 180) * 9]], 5.6, 3.6 - i * 0.2), "#c46f33", 0.55)).join("")}${rim(k, { w: 1.8, hi: 0.5, lo: 0.6 })}`;
  const yarn = (k) => {
    const wind = (turn, n, c, w, o) => `<g transform="translate(${f(k.cx)} ${f(k.cy)}) rotate(${turn})">${line(Array.from({ length: n }, (_, i) => { const y = -30 + (60 * i) / (n - 1), x = Math.sqrt(Math.max(0, 34 * 34 - y * y)); return `M${f(-x)} ${f(y)}Q0 ${f(y + 9)} ${f(x)} ${f(y)}`; }).join(""), c, w, o)}</g>`;
    const cut = k.p.clip(blob(k.cx - 5, k.cy - 6, 25, 23, 4, 0.05)), low = k.p.clip(blob(k.cx + 14, k.cy + 12, 21, 18, 5, 0.05));
    return `${fill(k.d, k.p.rad([k.cx - 10, k.cy - 12, 46], pale(k.c, 0.5), [0.45, k.c], deep(k.c, 0.5)))}${wind(-24, 15, deep(k.c, 0.42), 0.9, 0.65)}${wind(-24.8, 15, pale(k.c, 0.55), 0.8, 0.7)}
    <g ${cut}>${fill(k.d, k.c, 0.75)}${wind(38, 17, deep(k.c, 0.42), 0.9, 0.7)}${wind(37, 17, pale(k.c, 0.7), 0.9, 0.85)}</g><g ${low}>${fill(k.d, deep(k.c, 0.2), 0.75)}${wind(96, 17, deep(k.c, 0.55), 0.9, 0.7)}${wind(95, 17, pale(k.c, 0.3), 0.7, 0.7)}</g>${k.p.soft(k.cx - 12, k.cy - 14, 15, 11, "#fff", 0.6)}<path d="${k.d}" fill="none" stroke="${deep(k.c, 0.6)}" stroke-width="7" stroke-opacity=".2"/>`;
  };
  const view = (k) => `${fill(k.d, k.p.lin([0, 58, 0, 160], "#7fc4c0", [0.5, k.c], "#dff3da"))}${k.p.soft(110, 96, 46, 40, "#fffbe0", 0.7)}${many(12, 8, (i, r) => spot(46 + r() * 78, 62 + r() * 50, 0.5 + r() * 0.7, "#fff", 0.9)).join("")}${fill("M40 146C56 132 74 136 88 142S116 132 130 138V164H40Z", "#6db39f")}${fill("M40 154C60 146 84 150 100 150S122 146 130 148V164H40Z", "#4f9a86")}${many(9, 2, (i, r) => { const x = 46 + i * 9.6, y = 151 + r() * 3, h = 8 + r() * 7; return fill(poly([[x - 3, y], [x, y - h], [x + 3, y]]), "#3b8374", 0.85); }).join("")}`;
  const frame = (k) => `${boards({ rows: 1, seams: false })(k)}${rim(k, { w: 3, hi: 0.7, lo: 0.8 })}<path d="M42 160V102A43 43 0 0 1 128 102V160Z" fill="none" stroke="${deep(k.c, 0.6)}" stroke-width="5" stroke-opacity=".4"/>`;
  const zed = [glazed({ shade: 0.36 }), drop(2, 3, 4, 0.18)];
  return {
    fields: [
      paper({ step: 36, light: [120, 80, 240] }),
      more(boards({ at: [290, 304, 326, 358, 402, 480], gloss: 0.3 }), (k) => fill(box(0, 290, 360, 4), "#fff4ea", 0.5) + fill(box(0, 294, 360, 3), deep(k.c, 0.5), 0.25)),
      [frame, drop(4, 6, 8, 0.26)], [view, null], [foil(4, 0.36), null],
      vapour, vapour,
      [pillow(180, 404, 172, 56, 3), both(pool(190, 452, 176, 22, 0.55))],
      [pillow(180, 372, 144, 52, 9), both(pool(184, 408, 146, 34, 0.5))],
      [tuft, drop(2, 3, 4, 0.3)], [tuft, drop(2, 3, 4, 0.3)],
      [more(fur(back, { n: 420, long: 8, hi: 0.5, lo: 0.24 }), (k) => `${fill(crescent(244, 354, 42, 0.42, 0.78, 12), "#c9a3b4", 0.3)}${line(crescent(243, 353, 44, 0.46, 0.74, 0.8), "#a5839a", 0.6, 0.6)}${k.p.soft(168, 336, 40, 44, "#b48aa8", 0.5)}`), both(pool(192, 372, 116, 22, 0.55), drop(2, 4, 6, 0.2))],
      [fur(back, { n: 130, long: 7, hi: 0.2, lo: 0.3, lift: 0.34 }), null, 0], [fur(back, { n: 60, long: 6, hi: 0.3, lift: 0.5 }), null, 0],
      [tail, drop(2, 4, 5, 0.3)],
      ear, ear, [inner, null, 0.35], [inner, null, 0.35],
      [fur(face, { n: 230, long: 6, hi: 0.6, lo: 0.16 }), drop(3, 5, 6, 0.24)], [fur(face, { n: 70, long: 5, hi: 0.3, lift: 0.5 }), null, 0],
      [glazed({ shade: 0.3 }), null], [blush, null, 0], [blush, null, 0],
      [paw, drop(2, 3, 4, 0.26)], [paw, drop(2, 3, 4, 0.26)],
      [yarn, both(pool(312, 458, 40, 9, 0.6), drop(2, 3, 5, 0.2))], zed, zed, zed,
    ],
    over: (p) => {
      const wood = "#b18ad9", dark = "#4b3560", bar = (d) => `<path d="${d}" fill="none" stroke="${deep(wood, 0.62)}" stroke-width="5.400"/><path d="${d}" fill="none" stroke="${wood}" stroke-width="4"/><path d="${d}" fill="none" stroke="${pale(wood, 0.6)}" stroke-width="1" transform="translate(-.9 -.9)"/>`;
      const eye = (x) => `${line(`M${x - 8.500} 305.500C${x - 4} 311 ${x + 4} 311 ${x + 8.500} 305.500`, dark, 1.9)}${line(`M${x - 8.500} 305.500l-2.600-1.300M${x - 7} 307.600l-2.300.2M${x + 8.500} 305.500l2.600-1.300M${x + 7} 307.600l2.300.2`, dark, 0.9)}`;
      const loose = through([[276, 446], [262, 452], [246, 446], [228, 440], [212, 446], [200, 454], [186, 450]]);
      const milk = "#fffaf3";
      return `${fringe(226, 312, 34, 24, "#6a5478", milk, back, 78, 7)}${fringe(142, 290, 24, 19, "#f2b27a", milk, face, 56, 5)}${fringe(256, 340, 19, 12, "#f2b27a", milk, back, 26, 5)}
      ${bar("M42 131H128")}${bar("M85 60V160")}<path d="M24 168H146L142 178H28Z" fill="${p.lin([0, 168, 0, 178], pale(wood, 0.5), deep(wood, 0.2))}" stroke="${deep(wood, 0.6)}" stroke-width=".9"/>${fill("M28 179H142L138 186H32Z", SHADE, 0.16)}
      ${fill("M50 156L78 66L70 62L44 128Z", "#fff", 0.2)}
      ${eye(102)}${eye(138)}${line("M120 324v3.500M120 327.500C117.500 332 112.500 331.500 111 328.500M120 327.500C122.500 332 127.500 331.500 129 328.500", dark, 1.2)}
      ${line("M88 319C78 315 70 314 62 315M88 323.500C78 322.500 70 324 63 327M89 328C81 330 75 333 70 337M152 319C162 315 170 314 178 315M152 323.500C162 322.500 170 324 177 327M151 328C159 330 165 333 170 337", "#fff", 1, 0.95)}${line("M88 320C78 316 70 315 62 316M88 324.500C78 323.500 70 325 63 328M152 320C162 316 170 315 178 316M152 324.500C162 323.500 170 325 177 328", "#a88f9c", 0.4, 0.8)}
      ${line("M92 351v6M104 351v6M128 355.500v6M140 355.500v6", "#a5839a", 1)}
      ${line(loose, deep("#9ed9c5", 0.6), 3)}${line(loose, "#9ed9c5", 2)}<path d="${loose}" fill="none" stroke="#e8fff6" stroke-width="1" stroke-dasharray="1.200 1.800"/>
      ${p.soft(112, 340, 60, 50, "#fff3d6", 0.16)}`;
    },
  };
}

// ---------------------------------------------------------------- pointe shoes
function pointeShoes() {
  const edge = (y) => { const l = [[0, 124], [64, 108], [150, 84], [250, 62], [330, 44]], i = Math.max(1, l.findIndex(([v]) => v >= y)), [a, b] = [l[i - 1], l[i]]; return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]); };
  const folds = (side) => [0.14, 0.34, 0.54, 0.74, 0.92].map((t, i) => [0, 70, 140, 190, 260, 332].map((y) => { const pinch = 1 - 0.16 * Math.exp(-(((y - 190) / 34) ** 2)), x = edge(y) * t * pinch + Math.sin(y / 60 + i) * 1.5; return [side < 0 ? 360 - x - (i ? 0 : 3) : x, y]; }));
  const velvet = (side) => more(drape(folds(side), { sheen: 0.42, w: 15 }), (k) => `${fill(box(k.x, 0, k.w, 90), k.p.lin([0, 30, 0, 90], [0, "#2f1250", 0.5], [1, "#2f1250", 0]))}${rim(k, { w: 2.2, hi: 0.5, lo: 0.6 })}`);
  const swags = (k) => `${fill(k.d, k.p.lin([0, 0, 0, 52], deep(k.c, 0.3), [0.4, k.c], deep(k.c, 0.12)))}
    ${Array.from({ length: 7 }, (_, i) => { const x = i * 60 - 30 + 0, m = x + 30; return `${[10, 19, 28, 36].map((h, j) => `${line(`M${f(x + 3)} ${f(h - 10)}Q${f(m)} ${f(h + 12 + j * 2)} ${f(x + 57)} ${f(h - 10)}`, deep(k.c, 0.5), 2.6, 0.3)}${line(`M${f(x + 5)} ${f(h - 8)}Q${f(m)} ${f(h + 14 + j * 2)} ${f(x + 55)} ${f(h - 8)}`, pale(k.c, 0.7), 1.3, 0.6)}`).join("")}${fill(taper([[x, 0], [x + 1, 18], [x, 36]], 9, 3), deep(k.c, 0.55), 0.42)}${line(`M${f(x - 1.500)} 0V34`, pale(k.c, 0.7), 1, 0.5)}`; }).join("")}
    <path d="${k.d}" fill="none" stroke="#8d5310" stroke-width="6.400" stroke-opacity=".5"/><path d="${k.d}" fill="none" stroke="#f3c969" stroke-width="5"/><path d="${k.d}" fill="none" stroke="#a86f1c" stroke-width="5" stroke-dasharray=".7 1.500" stroke-opacity=".6"/><path d="${k.d}" fill="none" stroke="#fff3c4" stroke-width=".8" transform="translate(0 -2.200)"/>`;
  const gold = (k) => `${fill(k.d, k.p.lin([k.x, k.y, k.x + k.w, k.y + k.h], "#ffe795", [0.2, "#fffbe2"], [0.48, k.c], [0.7, "#cf8a1f"], [0.88, "#ffd873"], "#b8761a"))}${line(many(9, 2, (i) => `M${f(k.x + (i + 0.5) * (k.w / 9))} ${f(k.y)}q2.200 ${f(k.h / 2)} 0 ${f(k.h)}`).join(""), "#8d5310", 0.7, 0.55)}${rim(k, { w: 1.2, hi: 0.9, lo: 0.7 })}${gloss(k.cx - 5, k.cy - 4, 3.4, 1.6, -30, 0.9)}`;
  /** Satin ribbon: light runs along it in a narrow band. */
  const silk = (points, w = 10) => (k) => `${fill(k.d, k.c)}${line(through(points.map(([x, y]) => [x + w * 0.26, y + w * 0.1])), deep(k.c, 0.42), w * 0.42, 0.5)}${line(through(points.map(([x, y]) => [x - w * 0.2, y - w * 0.06])), "#fff", w * 0.24, 0.8)}${line(through(points.map(([x, y]) => [x - w * 0.34, y])), pale(k.c, 0.6), w * 0.2, 0.6)}${line(points.slice(0, -1).map(([x, y], i) => { const [u, v] = points[i + 1]; return [0.2, 0.5, 0.8].map((t) => `M${f(x + (u - x) * t - 4)} ${f(y + (v - y) * t + 1)}l6-2`).join(""); }).join(""), deep(k.c, 0.5), 0.5, 0.35)}`;
  const shoe = (cx, cy, rot) => {
    const local = (art) => `<g transform="translate(${cx} ${cy}) rotate(${rot})">${art}</g>`, turn = (rot * Math.PI) / 180, at = (x, y) => [cx + x * Math.cos(turn) - y * Math.sin(turn), cy + x * Math.sin(turn) + y * Math.cos(turn)];
    return {
      at,
      body: (k) => local(`${fill(box(-60, -120, 120, 240), k.p.lin([-40, 0, 40, 0], deep(k.c, 0.2), [0.14, k.c], [0.32, pale(k.c, 0.85)], [0.46, pale(k.c, 0.3)], [0.7, deep(k.c, 0.1)], [0.9, deep(k.c, 0.38)], deep(k.c, 0.22)))}
        ${many(11, k.n + 3, (i, r) => { const y = -50 + i * 11 + r() * 4, s = 30 - Math.max(0, y - 14) * 0.22; return `${line(`M${f(-s)} ${f(y)}Q${f(-4 + r() * 8)} ${f(y + 5 + r() * 5)} ${f(s)} ${f(y - 3)}`, deep(k.c, 0.42), 0.8, f(0.16 + r() * 0.16))}${line(`M${f(-s)} ${f(y + 1.4)}Q${f(-4 + r() * 8)} ${f(y + 7 + r() * 5)} ${f(s * 0.4)} ${f(y + 1)}`, "#fff", 0.9, f(0.2 + r() * 0.2))}`; }).join("")}
        ${fill(taper([[-16, -70], [-18, -20], [-13, 34], [-5, 84]], 7, 2), "#fff", 0.62)}${fill(taper([[24, -66], [27, -20], [20, 24], [11, 74]], 4, 1), "#ffeaf1", 0.45)}
        ${line("M-34 -74C-22 -67 22 -65 36 -72", deep(k.c, 0.5), 1, 0.7)}${line("M-34 -72C-22 -65 22 -63 36 -70", "#fff", 0.8, 0.8)}${line("M-3 -66C-2 -30 2 40 0 92", deep(k.c, 0.45), 0.7, 0.55)}<path d="M-1.500 -66C-.5 -30 3.500 40 1.500 92" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.800 1.600" stroke-opacity=".8"/>
        ${line(many(9, 4, (i) => `M${-8 + i * 2} 96L${-15 + i * 3.8} ${72 - Math.abs(i - 4)}`).join(""), deep(k.c, 0.5), 0.6, 0.45)}`),
      mouth: (k) => `${fill(k.d, k.p.lin([k.x, k.y, k.x + k.w * 0.3, k.y + k.h], deep(k.c, 0.55), [0.55, deep(k.c, 0.2)], pale(k.c, 0.3)))}${line(crescent(k.cx, k.cy + 1, k.w * 0.42, 0.08, 0.42, 1), "#fff0dc", 0.7, 0.7)}${line(`M${f(k.x + 4)} ${f(k.cy + 2)}Q${f(k.cx)} ${f(k.y + k.h + 1)} ${f(k.x + k.w - 4)} ${f(k.cy + 1)}`, "#ffe3ec", 1.5, 0.8)}`,
      wrap: (k) => local(`${fill(box(-60, -120, 120, 240), k.p.lin([-40, 0, -8, 0], pale(k.c, 0.5), [0.5, k.c], deep(k.c, 0.36)))}${line("M-36 -36C-33 -4 -24 50 -15 86", "#fff", 1.4, 0.65)}${line(many(14, 6, (i) => `M${f(-42 + i * 2.1)} ${-34 + i * 8.8}l12-2`).join(""), deep(k.c, 0.5), 0.6, 0.4)}`),
      toe: (k) => local(`${fill(box(-20, 88, 40, 24), k.p.lin([-9, 0, 9, 0], pale(k.c, 0.5), [0.5, k.c], deep(k.c, 0.4)))}${line("M-6 95V106M-3 95V107M0 95V107M3 95V107M6 95V106", deep(k.c, 0.5), 0.5, 0.5)}${line("M-7 95.500H5", "#fff", 0.9, 0.7)}`),
    };
  };
  const [a, b] = [shoe(136, 300, 9), shoe(224, 316, -7)];
  const run = ([x, y], [u, v], bend) => silk([[x, y], [(x + u) / 2 + bend, (y + v) / 2], [u, v]]);
  const loop = (side) => (k) => `${fill(k.d, k.p.lin([k.x, k.y, k.x + k.w * 0.5, k.y + k.h], pale(k.c, 0.7), [0.4, k.c], deep(k.c, 0.36)))}${fill(blob(k.cx + side * 5, k.cy + 1, 13, 7, 3, 0.05), deep(k.c, 0.6), 0.45)}${line(crescent(k.cx + side * 5, k.cy + 1, 13, side < 0 ? 0.3 : 0.05, side < 0 ? 0.6 : 0.3, 1), "#fff", 0.5, 0.5)}${line([[-8, 2], [-3, -1], [3, -4], [8, -6]].map(([v, w]) => `M${180 + side * 4} ${108 + v * 0.4}Q${180 + side * 16} ${106 + v + w * 0.4} ${180 + side * 30} ${104 + v * 1.5}`).join(""), deep(k.c, 0.5), 0.9, 0.42)}${line(`M${180 + side * 10} 97Q${180 + side * 26} 87 ${180 + side * 44} 93`, "#fff", 1.6, 0.8)}`;
  const tails = (k) => `${fill(k.d, k.p.lin([k.x, 0, k.x + k.w, 0], pale(k.c, 0.55), [0.45, k.c], deep(k.c, 0.3)))}${line(`M178 118Q${f(k.cx)} 138 ${f(k.cx < 180 ? 158 : 202)} 160M182 118Q${f(k.cx + 3)} 140 ${f(k.cx < 180 ? 165 : 196)} 162`, deep(k.c, 0.45), 1, 0.45)}${line(`M176 120Q${f(k.cx - 3)} 138 ${f(k.cx < 180 ? 154 : 206)} 158`, "#fff", 1.1, 0.7)}`;
  const star = [foil(4, 0.36), drop(2, 4, 4, 0.18)], tie = [gold, (k) => { const side = k.cx < 180 ? 1 : -1, x = (v) => (side > 0 ? v : 360 - v), rope = `M${x(-4)} 178Q${x(34)} 200 ${x(76)} 190`; return `${line(rope, SHADE, 7, 0.24)}${line(rope, "#8d5310", 5.4)}${line(rope, "#f3c969", 4)}<path d="${rope}" fill="none" stroke="#a86f1c" stroke-width="4" stroke-dasharray=".8 1.900" stroke-opacity=".7"/>${line(rope, "#fff3c4", 0.8, 0.8)}${drop(2, 4, 4, 0.36)(k)}`; }], band = drop(3, 4, 4, 0.2);
  const hook = (k) => `${k.p.soft(186, 74, 9, 34, SHADE, 0.24)}${line("M180 40V100", "#8d5310", 2.6)}${line("M180 40V100", "#f3c969", 1.7)}<path d="M180 40V100" stroke="#fff3c4" stroke-width="1" stroke-dasharray="1.300 1.900" fill="none"/>`;
  return {
    fields: [
      (k) => `${drape([22, 60, 104, 150, 198, 246, 292, 336].map((x, i) => [[x, 0], [x + 2 + (i % 3), 120], [x - 2, 230], [x + (i % 2 ? 3 : -3), 332]]), { sheen: 0.6, w: 17 })(k)}${fill(k.d, k.c, 0.42)}${k.p.soft(180, 170, 150, 190, "#fffdf2", 0.7)}${fill(box(0, 280, 360, 50), k.p.lin([0, 280, 0, 330], [0, "#4b2a78", 0], [1, "#4b2a78", 0.26]))}`,
      boards({ at: [320, 360, 404, 452, 480], gloss: 0.2 }),
      [(k) => `${fill(k.d, k.p.rad([180, 416, 150], "#fffdf0", [0.6, k.c], mix(k.c, "#e7c7a6", 0.55)))}${line("M0 404.500H360M0 452H360", "#c99f75", 1, 0.6)}${line(many(16, 5, (i, r) => { const x = 40 + r() * 200, y = 384 + r() * 72; return `M${f(x)} ${f(y)}h${f(30 + r() * 60)}`; }).join(""), "#c99f75", 0.5, 0.4)}`, null, 0],
      [velvet(1), drop(7, 3, 9, 0.26)], [velvet(-1), drop(-3, 3, 9, 0.26)], [swags, drop(1, 9, 8, 0.34)], tie, tie,
      [run(a.at(-26, -88), [170, 114], -10), band], [run(a.at(26, -90), [176, 118], 4), band], [run(b.at(-26, -88), [184, 118], -4), band], [run(b.at(26, -90), [190, 114], 10), band],
      [a.body, drop(9, 10, 12, 0.24)], [a.mouth, null], [a.wrap, drop(1.5, 1, 2, 0.24)], a.toe,
      [b.body, drop(9, 10, 12, 0.24)], [b.mouth, null], [b.wrap, drop(1.5, 1, 2, 0.24)], b.toe,
      [tails, both(hook, band)], [tails, band], [loop(-1), drop(2, 5, 4, 0.26)], [loop(1), drop(2, 5, 4, 0.26)],
      [(k) => `${glazed({ shade: 0.4 })(k)}${line("M174 100Q178 108 175 117M181 97V119M186 100Q183 108 186 117", deep(k.c, 0.55), 0.8, 0.5)}`, drop(1, 3, 3, 0.3)],
      star, star, star, star,
    ],
    over: (p) => `${[0, 10, 20, 30].map((q) => `<path d="M${148 + q * 0.5} 44H${212 - q * 0.5}L${334 - q} 424H${26 + q}Z" fill="${p.lin([0, 44, 0, 424], [0, "#fffbe4", 0], [0.12, "#fffbe4", 0.09], [0.7, "#fffbe4", 0.05], [1, "#fffbe4", 0])}"/>`).join("")}${pool(150, 424, 34, 7, 0.36)({ p })}${pool(214, 436, 32, 7, 0.36)({ p })}
      ${many(26, 5, (i, r) => spot(70 + r() * 220, 60 + r() * 330, 0.5 + r() * 1.1, "#fffbe0", f(0.35 + r() * 0.5))).join("")}${glint(118, 236, 5)}${glint(208, 262, 4)}`,
  };
}

// ---------------------------------------------------------------- lilac moon
function lilacMoon() {
  const sky = (k) => `${fill(k.d, k.p.lin([0, 0, 0, 340], "#2a1c55", [0.4, k.c], [0.75, "#7a56a8"], "#c18bbd"))}${strokes(k, 30, { a: -0.5, long: 170, w: 26, o: 0.09 })}
    ${[[60, 60], [120, 110], [190, 70], [250, 210], [320, 60], [40, 230]].map(([x, y], i) => k.p.soft(x, y, 80, 34, i % 2 ? "#a37bdc" : "#5a7bd0", 0.2)).join("")}
    ${many(130, 9, (i, r) => { const x = r() * 360, y = r() ** 1.3 * 290, s = 0.35 + r() * 0.8; return `${spot(x, y, s, r() < 0.7 ? "#fff" : "#ffe6a8", f(0.4 + r() * 0.6))}`; }).join("")}`;
  const moon = (k) => `${fill(k.d, k.p.rad([230, 86, 92], "#fffdf0", [0.5, k.c], [0.82, "#f3cf86"], "#d9a56c"))}${many(34, 3, (i, r) => { const a = r() * TAU, q = Math.sqrt(r()) * 52, x = 250 + Math.cos(a) * q, y = 108 + Math.sin(a) * q, s = 1 + r() * 4; return `${oval(x, y, s, s * 0.85, "#d9a560", f(0.1 + r() * 0.16))}${line(crescent(x, y, s, 0.02, 0.45, 0.5), "#fffbe6", 0.4, 0.6)}`; }).join("")}${strokes(k, 12, { a: 0.6, long: 40, w: 9, o: 0.18 })}${fill(crescent(246, 104, 60, 0, 0.32, 12), "#c98a6c", 0.26)}`;
  const crater = (k) => `${fill(k.d, k.p.lin([k.x, k.y, k.x + k.w, k.y + k.h], "#c7a2c4", [0.5, "#e2c9d4"], "#f8e8d2"))}${fill(crescent(k.cx, k.cy, k.w * 0.45, 0.5, 0.85, k.w * 0.16), "#9a6f9e", 0.5)}${fill(crescent(k.cx, k.cy, k.w * 0.5, 0.02, 0.35, 1.2), "#fffbe6", 0.9)}`;
  const hills = (k) => `${fill(k.d, k.p.lin([0, 290, 0, 420], pale(k.c, 0.32), [0.3, k.c], deep(k.c, 0.45)))}${strokes(k, 20, { a: 0.1, long: 120, w: 12, o: 0.16 })}
    ${many(64, 4, (i, r) => { const x = i * 5.8 + r() * 3, y = 312 + Math.sin(x / 36 + 1.9) * 9 + r() * 40, h = 8 + r() * 12; return `${fill(poly([[x - h * 0.28, y], [x, y - h], [x + h * 0.28, y]]), mix(k.c, "#3a2468", 0.45 + r() * 0.3), 0.75)}${line(`M${f(x - 0.6)} ${f(y - h * 0.9)}L${f(x - h * 0.2)} ${f(y - 1)}`, "#d9c6f2", 0.5, 0.5)}`; }).join("")}${k.p.soft(90, 372, 150, 16, "#e9dcff", 0.5)}${k.p.soft(290, 356, 120, 14, "#e9dcff", 0.42)}`;
  const trunk = more(turned({ hi: 0.5, lo: 0.5 }), (k) => line(many(6, k.n, (i, r) => `M${f(k.x + 1 + r() * (k.w - 2))} ${f(k.y)}v${f(6 + r() * 14)}`).join(""), "#8a5a6e", 0.7, 0.6));
  const road = (k) => `${fill(k.d, k.p.lin([290, 392, 214, 486], pale(k.c, 0.3), [0.5, k.c], deep(k.c, 0.2)))}${many(70, 7, (i, r) => { const t = r(), x = 290 - t * 76 + (r() - 0.5) * (14 + t * 26), y = 392 + t * 92, s = 0.8 + t * 2.6; return `${oval(x + 0.4, y + 0.6, s * 1.3, s * 0.75, "#8a5a7e", 0.4)}${oval(x, y, s * 1.3, s * 0.75, mix("#e8c4d2", "#fff4f0", r()), 0.95)}`; }).join("")}${rim(k, { w: 2, hi: 0.4, lo: 0.6 })}`;
  const bricks = (k) => `${turned({ hi: 0.35, lo: 0.4 })(k)}${line(Array.from({ length: 6 }, (_, i) => `M${k.x} ${k.y + 4 + i * 5}h12M${k.x + (i % 2 ? 4 : 8)} ${k.y - 1 + i * 5}v5`).join(""), pale(k.c, 0.6), 0.6, 0.75)}`;
  const wall = (k) => `${fill(k.d, k.p.lin([236, 0, 306, 0], pale(k.c, 0.5), [0.5, k.c], deep(k.c, 0.26)))}${strokes(k, 20, { a: 0.1, long: 26, w: 5, o: 0.2 })}${fill(box(236, 330, 70, 10), "#5a2f66", 0.34)}${many(16, 3, (i, r) => `<path d="${blob(238 + r() * 66, 384 + r() * 7, 3 + r() * 2.5, 2 + r(), i, 0.15, 7)}" fill="${mix("#c7a2c4", "#e9cfdc", r())}" stroke="#7a4a7e" stroke-width=".4"/>`).join("")}`;
  const roof = (k) => { const rows = 6; return `${fill(k.d, k.p.lin([240, 290, 306, 336], pale(k.c, 0.3), [0.5, k.c], deep(k.c, 0.34)))}${Array.from({ length: rows }, (_, i) => { const y = 336 - i * 8.4, half = 47 - i * 7.6, n = 11 - i; return Array.from({ length: n + 1 }, (_, j) => { const x = 271 - half + (j + (i % 2) * 0.5) * ((half * 2) / n); return `<path d="M${f(x - 4.4)} ${f(y - 8.4)}V${f(y - 2)}A4.400 3.400 0 0 0 ${f(x + 4.4)} ${f(y - 2)}V${f(y - 8.4)}Z" fill="${mix(pale(k.c, 0.2), deep(k.c, 0.3), ((i * 7 + j * 5) % 9) / 9 * 0.6 + (j / n) * 0.35)}" stroke="${deep(k.c, 0.6)}" stroke-width=".55"/>`; }).join(""); }).join("")}${line("M224 336L271 286", "#ffe0ec", 1.6, 0.8)}`; };
  const lamp = (k) => `${fill(k.d, k.p.rad([k.cx, k.cy, Math.max(k.w, k.h) * 0.6], "#fffbe0", [0.6, k.c], "#f0a94e"))}`;
  const door = (k) => `${turned({ hi: 0.25, lo: 0.4 })(k)}${line("M284.500 358V392M288.500 357V392M292.500 358V392", deep(k.c, 0.6), 0.7, 0.7)}${rim(k, { w: 1.2, hi: 0.5, lo: 0.6 })}${spot(293.4, 376, 1.5, "#ffd98a")}${spot(293, 375.6, 0.5, "#fff")}`;
  const tuft = (x, y) => (k) => `${k.p.soft(x + 4, y, 22, 5, "#2a1c55", 0.5)}${fill(blob(x, y + 2, 17, 5, 3, 0.1), "#7f9f8a")}${line(Array.from({ length: 11 }, (_, i) => `M${x - 14 + i * 2.8} ${y + 1}l${(i - 5) * 0.5} -${4 + ((i * 3) % 4)}`).join(""), "#b9d6ab", 0.9, 0.9)}`;
  const bloom = (k) => `${fill(k.d, deep(k.c, 0.2))}${[0, 1].map((ring) => Array.from({ length: 9 }, (_, i) => `<ellipse cy="${f(-k.w * (ring ? 0.2 : 0.32))}" rx="${f(k.w * 0.13)}" ry="${f(k.w * 0.24)}" transform="translate(${f(k.cx)} ${f(k.cy)}) rotate(${i * 40 + ring * 20})" fill="${pale(k.c, ring ? 0.7 : 0.35)}" stroke="#c98a3e" stroke-width=".4"/>`).join("")).join("")}${spot(k.cx, k.cy, k.w * 0.15, "#f0a94e")}${spot(k.cx - 0.7, k.cy - 0.7, k.w * 0.06, "#fff6cf")}`;
  const glow = (r, o = 0.7) => (k) => k.p.soft(k.cx, k.cy, r, r, k.c, o);
  const star5 = [foil(5, 0.5), glow(30, 0.5)], star4 = [foil(4, 0.36), glow(30, 0.5)], puff = [cloudy, drop(2, 6, 8, 0.12)], tree = drop(3, 4, 5, 0.26);
  return {
    fields: [
      sky, star5, star5, star4, star4, star5,
      [moon, both(glow(150, 0.5), glow(92, 0.7))], [crater, null, 0.25], [crater, null, 0.25], [crater, null, 0.25],
      puff, hills, [trunk, tuft(61, 340)], [crown, tree], [trunk, tuft(151, 344)], [crown, tree], puff, puff,
      [grass({ n: 300, flowers: 34 }), (k) => `<path d="${k.d}" fill="none" stroke="#2a1c55" stroke-width="12" stroke-opacity=".16"/>`],
      [road, null, 0.5], [bricks, null], [wall, pool(276, 394, 56, 9, 0.6)], [roof, drop(0, 4, 3, 0.4)], [lamp, null], [door, null], [lamp, null],
      ...times(4, [bloom, (k) => `${line(`M${f(k.cx)} ${f(k.cy)}q2 9 0 18`, "#5d8a5e", 1.6)}${oval(k.cx + 3.4, k.cy + 13, 3.6, 1.6, "#7fb07a", 1, `transform="rotate(-28 ${f(k.cx + 3)} ${f(k.cy + 13)})"`)}`]),
    ],
    over: (p) => `<path d="M0 285H360V480H0Z" fill="${p.lin([0, 285, 0, 480], [0, "#2f1a66", 0], [0.35, "#2b2272", 0.14], [1, "#1f1d62", 0.36])}"/>${p.soft(120, 400, 170, 40, "#d9e9ff", 0.22)}
      ${line("M260 348V368M250 358H270", "#a5607e", 1.6)}<rect x="249.500" y="347.500" width="21" height="21" rx="3" fill="none" stroke="#a5607e" stroke-width="1.900"/><circle cx="271" cy="318" r="8" fill="none" stroke="#a5607e" stroke-width="1.700"/>${line("M263 318H279M271 310V326", "#a5607e", 1.1)}
      ${p.soft(260, 358, 34, 34, "#ffd27a", 0.6)}${p.soft(271, 318, 20, 20, "#ffd27a", 0.5)}${p.soft(254, 408, 46, 14, "#ffdc8c", 0.5)}${fill("M247 370H273L286 402H226Z", "#ffe6a0", 0.13)}
      ${[[296, 284, 7, 0.5], [300, 272, 9, 0.4], [308, 258, 11, 0.3], [305, 243, 13, 0.2]].map(([x, y, s, o]) => p.soft(x, y, s * 1.3, s, "#e9dcff", o)).join("")}
      ${[[40, 432], [92, 452], [160, 424], [330, 446]].map(([x, y]) => p.soft(x, y, 26, 26, "#ffd88a", 0.55)).join("")}${many(18, 12, (i, r) => { const x = 14 + r() * 330, y = 340 + r() * 120; return `${p.soft(x, y, 5, 5, "#fff0a8", 0.8)}${spot(x, y, 0.9, "#fffbe0")}`; }).join("")}${glint(70, 70, 9, 0.8)}${glint(140, 40, 7, 0.8)}`,
  };
}

// ---------------------------------------------------------------- birthday cake
function birthdayCake() {
  const flags = ["dots", "stripes", "hearts", "dots", "stripes"].map((print, i) => [cloth({ print, folds: 2 + (i % 2) }), drop(4, 7, 7, 0.2)]);
  const sag = (x) => 22 + 28 * Math.sin((Math.PI * x) / 360);
  const sponge = (jam) => (k) => `${turned({ hi: 0.6, lo: 0.34, dark: "#dba86c" })(k)}${many(Math.round((k.w * k.h) / 52), k.n + 4, (i, r) => { const x = k.x + r() * k.w, y = k.y + r() * k.h, s = 0.5 + r() * 1.3; return `${oval(x, y, s * 1.2, s * 0.8, "#c98d4c", f(0.18 + r() * 0.24))}${r() < 0.5 ? oval(x + 0.5, y + 0.8, s, s * 0.4, "#fff", 0.4) : ""}`; }).join("")}
    ${jam.map((y) => { const wave = (o) => through(Array.from({ length: Math.round(k.w / 12) + 2 }, (_, i) => [k.x + i * 12, y + o + Math.sin(i * 1.9) * 0.9])); return `${line(wave(3.4), "#b98250", 2.4, 0.4)}${line(wave(0), "#fffdf4", 5.4)}${line(wave(1.8), "#d8486f", 3)}${line(wave(1), "#ff9cb4", 0.9, 0.9)}`; }).join("")}${fill(box(k.x, k.y, 9, k.h), "#a8693a", 0.16)}`;
  const poured = (sprinkles) => (k) => `${icing({ sprinkles })(k)}${line(`M${f(k.x + 8)} ${f(k.y + 5)}H${f(k.x + k.w * 0.62)}`, "#fff", 2.2, 0.85)}${line(`M${f(k.x + k.w * 0.67)} ${f(k.y + 5)}h${f(k.w * 0.1)}`, "#fff", 2.2, 0.7)}`;
  const candle = (k) => `${turned({ hi: 0.7, lo: 0.36 })(k)}${[-10, 2, 14, 26, 38, 50, 62].map((y) => `<path d="M${k.x - 1} ${k.y + y + 8}L${k.x + 13} ${k.y + y}V${k.y + y + 5}L${k.x - 1} ${k.y + y + 13}Z" fill="#fff" fill-opacity=".72"/>`).join("")}${fill(box(k.x + 8, k.y, 5, k.h), deep(k.c, 0.5), 0.22)}${line(`M${k.x + 3.2} ${k.y + 4}V${k.y + k.h - 6}`, "#fff", 1.3, 0.8)}${oval(k.cx, k.y + 1.8, 5.4, 1.8, "#fff6ff", 0.95)}`;
  const flame = (k) => `${fill(k.d, k.p.lin([0, k.y, 0, k.y + k.h], "#ff8a3c", [0.4, k.c], "#fff3b8"))}${fill(taper([[k.cx, k.y + 7], [k.cx + 0.6, k.y + 14], [k.cx, k.y + 22]], 1.5, 5.4), "#fffbe4", 0.95)}${fill(taper([[k.cx, k.y + 18], [k.cx, k.y + 24]], 2, 5), "#8fb4f0", 0.55)}`;
  const lit = (k) => `${k.p.soft(k.cx, 128, 64, 64, "#ffd98a", 0.55)}${k.p.soft(k.cx, 126, 26, 32, "#fff3bf", 0.95)}${line(`M${f(k.cx)} 147V135`, "#5a2f3c", 1.5)}`;
  const berry = (k) => `${fill(k.d, k.p.rad([k.cx - 5, k.cy - 7, 26], "#ff8d9b", [0.4, k.c], [0.8, "#b9264f"], "#8a1440"))}${many(17, 3, (i, r) => { const row = Math.floor(i / 5), x = k.cx + ((i % 5) - 2 + (row % 2) * 0.5) * 5.4, y = k.cy - 5 + row * 6.2 + r(); return `${oval(x + 0.3, y + 0.4, 1, 1.5, "#8a1440", 0.6)}${oval(x, y, 0.7, 1.15, "#ffe08a")}`; }).join("")}${gloss(k.cx - 6.5, k.cy - 4, 2.2, 4.6, 24, 0.75)}${line(crescent(k.cx, k.cy - 1, 12, 0.04, 0.2, 1), "#ffc0cc", 0.5, 0.7)}`;
  const sepals = (k) => `${base(k, 0.35, 0.35)}${line(Array.from({ length: 5 }, (_, i) => { const a = ((-90 + i * 72) * Math.PI) / 180; return `M${f(k.cx)} ${f(k.cy)}l${f(Math.cos(a) * 9)} ${f(Math.sin(a) * 9)}`; }).join(""), "#eaffdf", 0.8, 0.85)}${rim(k, { w: 1, hi: 0.5, lo: 0.5 })}`;
  const plate = (k) => { const el = (q, up = 0) => `M${f(180 - 152 * q)} ${394 - up}A${f(152 * q)} ${f(28 * q)} 0 1 1 ${f(180 + 152 * q)} ${394 - up}A${f(152 * q)} ${f(28 * q)} 0 1 1 ${f(180 - 152 * q)} ${394 - up}Z`; return `${fill(k.d, k.p.lin([30, 366, 330, 422], "#ffffff", [0.4, k.c], "#a9c0dd"))}${Array.from({ length: 52 }, (_, i) => { const a = (i / 52) * TAU; return `${spot(180 + Math.cos(a) * 141, 394 + Math.sin(a) * 25.600, 1.5, "#7f9ed0", 0.85)}${i % 2 ? "" : line(`M${f(180 + Math.cos(a) * 135)} ${f(394 + Math.sin(a) * 24.4)}L${f(180 + Math.cos(a) * 124)} ${f(394 + Math.sin(a) * 22.2)}`, "#7f9ed0", 0.8, 0.6)}`; }).join("")}${line(el(0.8), "#e0b45c", 1.4)}${line(el(0.8, 0.6), "#fff3c0", 0.6)}${fill(el(0.77), "#c6d7ea", 0.55)}${rim(k, { w: 2.2, hi: 1, lo: 0.6, dark: "#5f7fb8" })}`; };
  const table = (k) => `${fill(k.d, k.p.lin([0, 350, 0, 480], pale(k.c, 0.26), [0.4, k.c], deep(k.c, 0.26)))}${many(8, 3, (i, r) => { const x = 180 + (i - 3.5) * 40, u = 180 + (i - 3.5) * 74 + r() * 8; return `${fill(taper([[x, 352], [(x + u) / 2 + 2, 414], [u, 482]], 5, 22), deep(k.c, 0.4), 0.18)}${fill(taper([[x + 7, 352], [(x + u) / 2 + 15, 414], [u + 22, 482]], 3, 15), "#fff", 0.16)}`; }).join("")}${many(90, 6, (i) => { const row = Math.floor(i / 15), t = row / 6, y = 360 + (t ** 1.2) * 122, sp = 26 + t * 14, x = 180 + ((i % 15) - 7 + (row % 2) * 0.5) * sp; return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(1 + t * 0.6)} ${f(0.6 + t * 0.4)})">${spot(0, 0, 1.7, "#fff", 0.62)}</g>`; }).join("")}${fill(box(0, 350, 360, 4), "#fff", 0.35)}`;
  const ball = [glazed({ shade: 0.4 }), drop(2, 4, 4, 0.18)], heart = [icing(), drop(1.5, 2.5, 3, 0.26)];
  /** Cream from a piping bag, one shell after the other. */
  const piped = (p, x0, x1, y, n, s) => Array.from({ length: n }, (_, i) => { const x = x0 + ((x1 - x0) * (i + 0.5)) / n; return `${p.soft(x + 1.6, y + s * 0.7, s * 1.1, s * 0.5, SHADE, 0.32)}<path d="M${f(x - s)} ${f(y + s * 0.4)}C${f(x - s * 1.1)} ${f(y - s * 0.5)} ${f(x - s * 0.4)} ${f(y - s * 0.95)} ${f(x)} ${f(y - s * 0.95)}S${f(x + s * 1.15)} ${f(y - s * 0.4)} ${f(x + s)} ${f(y + s * 0.4)}C${f(x + s * 0.6)} ${f(y + s * 0.85)} ${f(x - s * 0.6)} ${f(y + s * 0.85)} ${f(x - s)} ${f(y + s * 0.4)}Z" fill="#fff8ee" stroke="#c39a94" stroke-width=".6"/>${line(`M${f(x - s * 0.5)} ${f(y - s * 0.6)}Q${f(x - s * 0.65)} ${f(y)} ${f(x - s * 0.4)} ${f(y + s * 0.6)}M${f(x + s * 0.1)} ${f(y - s * 0.85)}Q${f(x + s * 0.1)} ${f(y)} ${f(x + s * 0.1)} ${f(y + s * 0.65)}M${f(x + s * 0.6)} ${f(y - s * 0.6)}Q${f(x + s * 0.75)} ${f(y)} ${f(x + s * 0.5)} ${f(y + s * 0.6)}`, "#d9aeb0", 0.6, 0.75)}${gloss(x - s * 0.35, y - s * 0.45, s * 0.26, s * 0.14, -30, 0.95)}`; }).join("");
  return {
    fields: [
      paper({ step: 36, light: [180, 130, 230] }), table, ...flags,
      [foil(4, 0.36), drop(2, 4, 4, 0.16)], ball, [foil(4, 0.36), drop(2, 4, 4, 0.16)], ball, [foil(5, 0.5), drop(2, 4, 4, 0.16)],
      [plate, both(pool(190, 416, 160, 20, 0.6), drop(1, 4, 5, 0.22))],
      [sponge([342]), pool(188, 392, 128, 14, 0.55)], [poured(26), drop(0.5, 3, 3, 0.3)], heart, heart, heart,
      [sponge([264]), pool(186, 294, 82, 9, 0.5)], [poured(14), drop(0.5, 3, 3, 0.3)],
      [candle, pool(153, 209, 12, 3, 0.5)], [candle, pool(213, 209, 12, 3, 0.5)], [flame, lit, 0.5], [flame, lit, 0.5],
      ...times(3, [berry, (k) => k.p.soft(k.cx + 3, 209, 16, 4, SHADE, 0.5)]), ...times(3, [sepals, drop(0.5, 1.5, 2, 0.4)]),
    ],
    over: (p) => {
      const cord = through(Array.from({ length: 25 }, (_, i) => [i * 15, sag(i * 15)]));
      return `${piped(p, 112, 248, 291, 12, 5.6)}${piped(p, 74, 286, 389, 17, 6.6)}
      <path d="${cord}" transform="translate(3 5)" fill="none" stroke="${SHADE}" stroke-width="2.600" stroke-opacity=".16"/>${line(cord, "#6a3f92", 3.4)}${line(cord, "#b79be0", 2.2)}<path d="${cord}" fill="none" stroke="#f3e6fb" stroke-width="1.300" stroke-dasharray="1.500 2.100"/>
      ${p.soft(180, 214, 90, 24, "#ffe2a0", 0.4)}
      ${many(22, 7, (i, r) => { const x = 20 + r() * 320, y = 432 + r() * 40, c = ["#f7a8c8", "#ffcf6b", "#8fcf9c", "#fff"][i % 4]; return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r() * 180)})"><rect x="-2.400" y="-.6" width="5" height="2.600" fill="${SHADE}" fill-opacity=".2"/><rect x="-2.600" y="-1.300" width="5" height="2.600" rx=".5" fill="${c}"/></g>`; }).join("")}${glint(96, 300, 5)}${glint(134, 222, 4)}`;
    },
  };
}

// ---------------------------------------------------------------- potion shelf
function potionShelf() {
  const turns = [-60, 50, -40, 60, -50], sizes = [1, 1, 1.1, 1, 1];
  const shelf = [boards({ rows: 1, seams: false, gloss: 0.4 }), drop(0, 11, 10, 0.34)], arm = [more(boards({ rows: 1, seams: false, gloss: 0 }), (k) => rim(k, { w: 2, hi: 0.5, lo: 0.7 })), drop(4, 6, 6, 0.24)];
  const stands = (x, y, r, o = 0.6) => pool(x, y, r, 4, o), stopper = [cork, null];
  const writing = (k) => `${fill(k.d, k.p.lin([k.x, 0, k.x + k.w, 0], deep(k.c, 0.1), [0.3, "#fffdf4"], [0.7, k.c], deep(k.c, 0.18)))}<rect x="${k.x + 2}" y="${k.y + 2}" width="${k.w - 4}" height="${k.h - 4}" rx="1.500" fill="none" stroke="#b98a5c" stroke-width=".6"/>${line(`M${k.x + 7} ${k.y + 7.5}c2-3 3 2 5-.5s3 2 5-.5 3 2 5 0 2 1 4 0M${k.x + 9} ${k.y + 12}h15`, "#7a4a66", 0.8, 0.85)}${little(k.x + k.w - 8, k.y + 9, 6, "#e2719f", 1)}`;
  const heartLabel = (k) => `${fill(k.d, k.p.lin([k.x, k.y, k.x + k.w, k.y + k.h], "#fffdf4", [0.5, k.c], deep(k.c, 0.2)))}<path d="${k.d}" fill="none" stroke="#b98a5c" stroke-width=".7" transform="translate(${f(k.cx * 0.18)} ${f(k.cy * 0.18)}) scale(.82)"/>${line("M175 159q2.500-2.500 5 0t5 0M176.500 164h7", "#7a4a66", 0.8, 0.85)}`;
  const neck = (k) => `${glass({ window: false })(k)}${fill(box(k.x, k.y, k.w * 0.3, k.h), "#fff", 0.5)}${line(`M${k.x + k.w - 3} ${k.y + 2}V${k.y + k.h}`, "#8fb4dc", 1.6, 0.6)}<ellipse cx="${k.cx}" cy="${k.y + 5}" rx="${k.w / 2 + 1}" ry="2.600" fill="none" stroke="#fff" stroke-width="1.600"/><ellipse cx="${k.cx}" cy="${k.y + 6}" rx="${k.w / 2 + 1}" ry="2.600" fill="none" stroke="#7f9ec8" stroke-width=".7" stroke-opacity=".8"/>`;
  const book = (gold) => (k) => `${fill(k.d, k.p.lin([0, k.y, 0, k.y + k.h], deep(k.c, 0.1), [0.22, pale(k.c, 0.5)], [0.45, k.c], deep(k.c, 0.42)))}${strokes(k, 12, { a: 0, long: 50, w: 3, o: 0.2 })}${[[k.x + 12, 5], [k.x + k.w - 17, 5]].map(([x, w]) => `<path d="${box(x, k.y, w, k.h)}" fill="${k.p.lin([0, k.y, 0, k.y + k.h], "#c98a2a", [0.25, "#fff3c0"], [0.5, "#f0bd4c"], "#8d5310")}"/>`).join("")}${gold}`;
  const clay = (k) => `${turned({ hi: 0.45, lo: 0.45 })(k)}${many(30, k.n, (i, r) => oval(k.x + r() * k.w, k.y + r() * k.h, 0.5 + r(), 0.4 + r() * 0.5, r() < 0.5 ? "#7a4a26" : "#f0d0a4", 0.35)).join("")}${rim(k, { w: 1.6, hi: 0.5, lo: 0.6 })}`;
  const grown = (turn, size) => [leaf(turn, size), drop(2, 3, 4, 0.24)];
  const orb = (k) => `${fill(k.d, k.p.rad([190, 274, 34], "#fbf6ff", [0.45, "#d6d0f6"], [0.8, "#8f9ade"], "#5f5bb0"))}${fill("M176 290C184 282 192 292 200 284S214 284 218 276V306H172Z", "#b98ae6", 0.55)}${fill("M176 296C186 288 194 298 204 290S214 292 220 286V306H172Z", "#f2a6cf", 0.45)}${many(14, 3, (i, r) => spot(180 + r() * 32, 266 + r() * 32, 0.4 + r() * 0.8, "#fff", 0.9)).join("")}${fill(crescent(196, 282, 20, 0.54, 0.74, 3.4), "#fff", 0.9)}${fill(crescent(196, 282, 21, 0.03, 0.24, 1.6), "#fff", 0.6)}`;
  const seat = (k) => `${k.p.soft(200, 307, 26, 4, SHADE, 0.5)}<path d="M178 306.500L183 298H209L214 306.500Z" fill="${k.p.lin([178, 0, 214, 0], "#c98a2a", [0.3, "#fff3c0"], [0.55, "#f0bd4c"], "#8d5310")}" stroke="#6e4010" stroke-width=".8"/>`;
  return {
    fields: [
      paper({ step: 30, light: [150, 90, 260] }), ...turns.map((t, i) => grown(t, sizes[i])), arm, arm, shelf,
      neck, [glass(), stands(94, 199, 36)], [liquid({ top: 166 }), null, 0.4], [writing, drop(0.8, 1.6, 2, 0.24)], stopper,
      neck, [glass(), stands(184, 200, 28)], [liquid({ top: 140, bubbles: 7 }), null, 0.4], [heartLabel, drop(0.8, 1.6, 2, 0.24)], stopper,
      neck, [glass(), stands(274, 200, 20)], [more(liquid({ top: 154, bubbles: 8, flat: 0.1 }), (k) => gloss(256, 161, 5, 2.6, -40, 0.7)), null, 0.4], stopper,
      arm, arm, shelf, grown(-30, 1.6), grown(28, 1.6), grown(-4, 1.5), grown(58, 1.3),
      [clay, stands(89, 384, 32)], [clay, drop(0, 3, 2, 0.4)],
      [book(line("M176 370h40", "#f6dfa0", 0.9, 0.9)), stands(200, 384, 52)], [book(little(197, 343, 10, "#f6dfa0", 0.95)), drop(0, 2, 2, 0.3)], [book(line("M174 318h42M174 321h42", "#f6dfa0", 0.7, 0.9)), drop(0, 2, 2, 0.3)],
      [orb, seat], [foil(4, 0.36), glowing("#e2c6ff")],
      neck, [glass(), stands(298, 385, 34)], [liquid({ top: 352, bubbles: 8 }), null, 0.4], [foil(5, 0.5), drop(1, 2, 2, 0.3)], stopper,
    ],
    over: (p) => {
      const twine = through([[0, 26], [60, 46], [120, 54], [180, 56], [240, 54], [300, 46], [360, 26]]);
      const stems = "M88 324C87 312 80 304 73 296M89 324C91 312 100 304 108 294M88 324C89 306 91 292 90 280M90 324C96 318 108 316 121 313";
      return `<path d="${twine}" transform="translate(2 5)" fill="none" stroke="${SHADE}" stroke-width="2" stroke-opacity=".16"/>${line(twine, "#7a5230", 2.4)}<path d="${twine}" fill="none" stroke="#e8c99a" stroke-width="1.500" stroke-dasharray="2.400 1.300"/>
      ${line(stems, "#4a7a4c", 1.6, 0.85)}${line("M46 322H124", "#ffe6c0", 0.9, 0.7)}
      ${line("M80 105.500c6 3 14 3 20 0M172 86.500c5 3 11 3 16 0M262 116c5 3 11 3 16 0M284 297c5 3 11 3 16 0", "#b5653f", 1.6)}
      ${[[90, 160, 42], [182, 160, 40], [270, 166, 42], [292, 346, 40]].map(([x, y, r], i) => p.soft(x, y, r * 1.5, r * 1.5, ["#c9a0ff", "#a8f0da", "#ffb0d0", "#a8f0da"][i], 0.24)).join("")}
      ${glint(68, 140, 6)}${glint(163, 122, 5)}${glint(242, 146, 6)}${glint(270, 326, 5)}${glint(186, 270, 5)}`;
    },
  };
}
const glowing = (c, r = 22) => (k) => k.p.soft(k.cx, k.cy, r, r, c, 0.9);

const MADE = { "tea-for-two": teaForTwo, "calico-nap": calicoNap, "pointe-shoes": pointeShoes, "lilac-moon": lilacMoon, "birthday-cake": birthdayCake, "potion-shelf": potionShelf };
const hands = new Map();
export const handsOf = (id) => { if (!hands.has(id)) hands.set(id, MADE[id]?.()); return hands.get(id); };

// ---------------------------------------------------------------- the whole of it
/** The linen under the paint, and the varnish over it. */
const linen = (p, w, h) => `<path d="M0 0H${w}V${h}H0Z" fill="${p.tile(4.8, 4.8, '<path d="M0 1.200H1.700M2.900 1.200H4.100M4.800 3.600H3.100M1.900 3.600H.5" stroke="#fff" stroke-width=".9" stroke-opacity=".1"/><path d="M1.200 0V1.700M3.600 3.100V4.800M3.600 0V.5M1.200 2.900V4.100" stroke="#4a2340" stroke-width=".8" stroke-opacity=".06"/>')}"/>
  <path d="M0 0H${w}V${h}H0Z" fill="${p.rad([w * 0.4, h * 0.36, h * 0.78], ["0", "#4b1f4e", 0], [0.55, "#4b1f4e", 0], [1, "#3b1647", 0.24])}"/>${p.soft(w * 0.2, h * 0.1, w * 0.75, h * 0.4, "#fff8e4", 0.13)}`;
/**
 * A picture as SVG text. `filled`: a Set of the fields that are painted (none given: all of them). `lit`: all is done, so there are
 * shadows, light and linen, and the pencil lines have gone; else the plain paint, with `lines` (their width) of ink round it or none.
 */
export function painting(picture, { filled = null, lit = !filled, lines = 0, weave = lit } = {}) {
  const p = pen("cb"), hand = handsOf(picture.id);
  const fields = picture.regions.map((region, n) => {
    const c = picture.palette[region.c].hex, ink = lines ? `<path d="${region.d}" fill="none" stroke="${INK}" stroke-width="${lines}" stroke-linejoin="round"/>` : "";
    if (filled && !filled.has(n)) return `<path d="${region.d}" fill="${PAPER}"${region.rule ? ` fill-rule="${region.rule}"` : ""}/>${ink}`;
    const one = hand?.fields[n] ?? base, [art, shadow = null, edge = 0.85] = Array.isArray(one) ? one : [one];
    const k = { p, d: region.d, c, n, r: rand(n + 5), ...reach(region.d) };
    const clip = p.clip(region.d, region.rule), whole = k.w > 340 && k.h > 120;
    return `${lit && shadow ? shadow(k) : ""}<g ${clip}>${art(k)}</g>${lit || !lines ? (whole || !edge ? "" : `<path d="${region.d}" fill="none" stroke="${deep(c, 0.66)}" stroke-width=".9" stroke-linejoin="round" stroke-opacity="${edge}"/>`) : ink}`;
  }).join("");
  const last = lit ? hand?.over?.(p) ?? "" : lines ? picture.lines.map((d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${f(lines * 0.8)}" stroke-linecap="round" stroke-linejoin="round"/>`).join("") : "";
  return `<g ${p.clip(`M0 0H${picture.width}V${picture.height}H0Z`)}>${p.wrap(`${fields}${last}${weave ? linen(p, picture.width, picture.height) : ""}`)}</g>`;
}
export { reach };
