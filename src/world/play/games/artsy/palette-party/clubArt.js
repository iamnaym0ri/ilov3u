// The colour club's glass, brass and paint, finely drawn. Built like the real things: a heart blown of thick glass (its wall shows as a
// band with a light and a dark edge, the window lies on it), two pulled necks with rolled lips, a pane that slides out by a brass ring,
// all of it in a turned brass foot; the paint stands in jars with a heavy bottom and has run over their rims; the droppers are glass
// with a rubber bulb. SVG text. (Light and shade in the heart are the same on both sides of the pane, so that two equal colours look equal.)
import { crescent, deep, f, many, pale, rand } from "../../_fine/lines.js";
import { fill, line, oval, pen } from "../../_fine/ink.js";

export const HEART = "M150 252C62 188 22 140 22 88C22 48 52 20 88 20C115 20 138 36 150 60C162 36 185 20 212 20C248 20 278 48 278 88C278 140 238 188 150 252Z";
const BRASS = { lit: "#fff8d6", pale: "#ffe59a", mid: "#e9b548", low: "#b97f22", deep: "#7a4a12", ink: "#4a2a0c" };
const GLASS = { ink: "#5d4b80", mid: "#a9a3cf", lit: "#f6fbff" };
const about = (k, cx = 150, cy = 132) => `transform="translate(${f(cx * (1 - k))} ${f(cy * (1 - k))}) scale(${k})"`;
/** A rod of brass along a line: its dark edge, its body, the light on it. */
const rod = (d, w) => `${line(d, BRASS.ink, w)}${line(d, BRASS.low, w - 1.6)}${line(d, BRASS.mid, w - 3)}${line(d, BRASS.lit, Math.max(0.7, w * 0.17), 0.95, 'transform="translate(-.7 -.8)"')}`;
const ball = (p, x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${BRASS.ink}"/><circle cx="${x}" cy="${y}" r="${r - 0.9}" fill="${p.rad([x - r * 0.35, y - r * 0.4, r * 1.5], BRASS.lit, [0.3, BRASS.pale], [0.62, BRASS.mid], BRASS.deep)}"/>${oval(x - r * 0.35, y - r * 0.42, r * 0.22, r * 0.17, "#fff")}`;

// ---------------------------------------------------------------- the heart, in 300 by 366 from y = -44
/** Behind the paint: the shadow on the table, the arms of the stand, the far wall of the glass. */
export function heartBack() {
  const p = pen("ghb"), arms = ["M148 292C112 286 84 258 72 216", "M152 292C188 286 216 258 228 216"];
  return p.wrap(`
    ${p.soft(156, 316, 74, 9, "#3a1420", 0.5)}${p.soft(150, 318, 44, 5, "#2a0c16", 0.5)}
    ${arms.map((d) => rod(d, 6)).join("")}${rod("M116 268C108 262 108 250 117 248 124 247 127 255 121 258", 3.800)}${rod("M184 268C192 262 192 250 183 248 176 247 173 255 179 258", 3.800)}
    ${ball(p, 71, 211, 7.200)}${ball(p, 229, 211, 7.200)}
    <path d="${HEART}" fill="${p.lin([40, 20, 240, 250], [0, "#ffffff", 0.62], [0.5, "#f2f6ff", 0.36], [1, "#cfc8ea", 0.42])}"/>
    <path d="${HEART}" fill="none" stroke="${GLASS.ink}" stroke-width="7" stroke-opacity=".13" ${about(0.93)}/>
    ${fill(crescent(212, 86, 58, 0.93, 0.18, 7), "#fff", 0.5)}${fill(crescent(88, 86, 58, 0.32, 0.56, 7), "#fff", 0.4)}`);
}
const neck = (p, x, closed) => {
  const cork = "M-11-17.500C-7-20 7-20 11-17.500L9.300 10H-9.300Z", r = rand(x);
  return `<g transform="translate(${x} 0)">
    ${closed ? `<path d="${cork}" fill="${p.lin([-11, 0, 11, 0], "#f0c999", [0.35, "#dba871"], "#a56f40")}" stroke="#6b4022" stroke-width="1.100" stroke-linejoin="round"/>${oval(0, -17.8, 10.6, 2.300, "#f3d3a8")}${line("M-10.600-17.600C-6-15.200 6-15.200 10.600-17.600", "#6b4022", 0.6, 0.6)}${Array.from({ length: 15 }, () => { const u = (r() * 2 - 1) * 8.5, v = -13 + r() * 12; return oval(u, v, 0.5 + r() * 1.100, 0.4 + r() * 0.5, "#7d4c28", 0.5); }).join("")}${line("M-7.500-13.500V-3", "#fff3dc", 1.300, 0.6)}` : ""}
    <path d="M-12 5C-12 12-13 18-17.500 24.500C-6 20.500 6 20.500 17.500 24.500C13 18 12 12 12 5Z" fill="${p.lin([-14, 0, 14, 0], [0, GLASS.ink, 0.55], [0.12, GLASS.lit, 0.85], [0.3, "#ffffff", 0.3], [0.62, "#e4e6f8", 0.24], [0.86, GLASS.mid, 0.6], [1, GLASS.ink, 0.55])}"/>
    ${line("M-12 5C-12 12-13 18-17 23M12 5C12 12 13 18 17 23", GLASS.ink, 1.100, 0.9)}${line("M-8 8C-8 13-8.700 17-10.500 20", "#fff", 2, 0.95)}${line("M8.800 9C8.800 13 9.200 16 10.500 19", "#fff", 0.9, 0.7)}
    <path d="M-16-2H16A3.800 3.800 0 0 1 16 5.800H-16A3.800 3.800 0 0 1-16-2Z" fill="${p.lin([0, -2, 0, 6], "#ffffff", [0.45, "#eaf0fb"], [0.75, "#b9b4da"], "#e9ecfb")}" fill-opacity=".94" stroke="${GLASS.ink}" stroke-width="1.100"/>
    ${closed ? "" : `${oval(0, -1.600, 13.400, 2.300, GLASS.ink, 0.42)}${oval(0, -1.200, 12, 1.600, "#f6f4ff", 0.75)}`}${line("M-14.500.3H-5.500M-2.500.3H0", "#fff", 1.500)}${line("M9 3.700H14.500", "#fff", 1, 0.8)}</g>`;
};
/** Before the paint: the wall of the glass and the window in it, the necks (`cork`: which half is closed), the brass foot. */
export function heartFront(cork) {
  const p = pen("ghf"), foot = "M145 283H155C156 293 163 299 178 302 194 304.500 206 308 206 313.500 206 318 200 319.500 194 319.500H106C100 319.500 94 318 94 313.500 94 308 106 304.500 122 302 137 299 144 293 145 283Z", cup = "M107 222C112 250 129 266 143 271V285H157V271C171 266 188 250 193 222C180 236 165 246 150 252C135 246 120 236 107 222Z";
  const pane = (d, o) => `<path d="${d}" fill="${p.lin([48, 44, 96, 110], [0, "#ffffff", o], [1, "#ffffff", o * 0.42])}"/>`;
  return p.wrap(`
    ${neck(p, 88, cork === "l")}${neck(p, 212, cork === "r")}
    <path d="${cup}" fill="${p.lin([112, 232, 188, 268], BRASS.lit, [0.22, BRASS.pale], [0.45, BRASS.mid], [0.75, BRASS.low], BRASS.deep)}" stroke="${BRASS.ink}" stroke-width="1.300" stroke-linejoin="round"/>${line("M106 229C122 243 136 252 150 260 164 252 178 243 194 229", BRASS.ink, 4, 0.4)}
    <path d="${HEART}" fill="none" stroke="${GLASS.ink}" stroke-width="11" stroke-linejoin="round"/>
    <path d="${HEART}" fill="none" stroke="${p.lin([40, 20, 250, 230], "#ffffff", [0.3, "#e9eefb"], [0.55, "#bdb7dd"], [0.8, "#9b92c6"], "#e6e2fa")}" stroke-width="8.800" stroke-linejoin="round"/>
    <path d="${HEART}" fill="none" stroke="#fff" stroke-width="2.600" stroke-opacity=".9" ${about(1.014)}/>
    <path d="${HEART}" fill="none" stroke="${GLASS.ink}" stroke-width=".9" stroke-opacity=".55" ${about(0.968)}/>
    <path d="${HEART}" fill="none" stroke="#fff" stroke-width="1.300" stroke-opacity=".55" ${about(0.95)}/>
    ${pane("M46.500 74C48.500 60 55 50 64.500 43.500L70 55C63 60.500 59.500 66.500 58.500 75.500Z", 0.95)}${pane("M67.500 41.800C73.500 38.400 80 36.900 87 36.900L86.500 48.500C81.500 48.500 77 49.800 73 52.800Z", 0.95)}${pane("M46 78C45.500 88 47 98 50.500 107.500L61 102.500C58.800 95 58 87.500 58.300 79.500Z", 0.72)}${pane("M61.500 79.800C61.300 87 62 94 64 101L73 96.500C71.500 91 71 85.500 71.200 80.500Z", 0.34)}
    ${fill("M266 104C264 124 252 146 236 164 251 143 259 124 260.500 104 261 101 266.200 101 266 104Z", "#fff", 0.62)}${fill("M36 116C42 138 60 163 82 184 63 160 50 137 43 114 41.500 111 35.300 112.500 36 116Z", "#fff", 0.34)}${line("M231 40C243 44.500 252 51 258 60", "#fff", 2.400, 0.75)}
    ${line("M128 224 146 238.500", "#fff", 2, 0.5)}
    ${[-3, -2, -1, 0, 1, 2, 3].map((i) => { const x = 150 + i * 9.2, y = 270 - Math.abs(i) * 5.4 - i * i * 0.25; return `<circle cx="${f(x)}" cy="${f(y)}" r="1.900" fill="${BRASS.deep}"/><circle cx="${f(x - 0.3)}" cy="${f(y - 0.4)}" r="1.100" fill="${BRASS.lit}"/>`; }).join("")}
    ${ball(p, 150, 279, 8.500)}
    <path d="${foot}" fill="${p.lin([96, 0, 204, 0], BRASS.low, [0.2, BRASS.pale], [0.3, BRASS.lit], [0.45, BRASS.mid], [0.75, BRASS.low], [0.92, BRASS.deep], BRASS.mid)}" stroke="${BRASS.ink}" stroke-width="1.300" stroke-linejoin="round"/>
    ${line("M137 296.500C145 298.500 155 298.500 163 296.500M121 302.500C138 306 162 306 179 302.500M95 311.500C120 316 180 316 205 311.500", BRASS.ink, 0.8, 0.7)}${line("M136.500 298C145 300 155 300 163.500 298M119 304.300C138 307.700 162 307.700 181 304.300M96 313.200C120 317.600 180 317.600 204 313.200", BRASS.lit, 0.8, 0.85)}${line("M118 308.500C126 307.500 131 308.800 138 309.200M148 288.500C147.800 293 145 296 141 298", "#fff", 1.300, 0.75)}`);
}
/** The pane between the halves, with the ring it's pulled out by: 24 by 226 from (138, 26). */
export function paneArt() {
  const p = pen("ghp");
  return p.wrap(`<path d="M147.300 57H152.700V247.500L150 249.500 147.300 247.500Z" fill="${p.lin([147, 0, 153, 0], [0, GLASS.ink, 0.9], [0.2, "#ffffff", 0.95], [0.55, "#dfe3f7", 0.8], [0.8, "#ffffff", 0.9], [1, GLASS.ink, 0.9])}"/>
    <path d="M145.500 50.500H154.500V60H145.500Z" fill="${p.lin([145, 0, 155, 0], BRASS.pale, [0.4, BRASS.mid], BRASS.deep)}" stroke="${BRASS.ink}" stroke-width=".9"/>${line("M146 53.500H154M146 57H154", BRASS.ink, 0.6, 0.6)}
    <circle cx="150" cy="40" r="8.600" fill="none" stroke="${BRASS.ink}" stroke-width="5.200"/><circle cx="150" cy="40" r="8.600" fill="none" stroke="${p.lin([142, 32, 158, 48], BRASS.lit, [0.35, BRASS.pale], [0.6, BRASS.mid], BRASS.deep)}" stroke-width="3.400"/>${fill(crescent(150, 40, 9.200, 0.56, 0.78, 1.200), "#fff")}`);
}

// ---------------------------------------------------------------- a jar of paint, in 72 by 74
const BODY = "M9.500 19C10 24.600 22 27.500 36 27.500S62 24.600 62.500 19C64.500 31 64 47 58.600 62.500 57 68 50 70.800 36 70.800S15 68 13.400 62.500C8 47 7.500 31 9.500 19Z";
/** Behind the dropper: the rim's far side and the paint in it. */
export function potBack(c, own) {
  const p = pen(`pb${own}`);
  return p.wrap(`${p.soft(38, 70, 33, 7.500, "#3a1420", 0.55)}${oval(36, 19, 27, 8.8, GLASS.ink)}${oval(36, 19, 26, 7.9, p.lin([12, 12, 60, 26], "#ffffff", [0.5, "#dde2f4"], "#ffffff"))}${oval(36, 20.4, 23, 6.300, deep(c, 0.55))}${oval(36, 21, 22.4, 5.800, p.lin([14, 15, 58, 27], deep(c, 0.36), [0.4, c], pale(c, 0.3)))}
    ${line("M20 21.500C24 18.500 32 17.800 38 18.800S50 21.500 53 19.500", pale(c, 0.65), 1.100, 0.7)}`);
}
/** Before it: the near paint, the glass full of it, what ran over the rim. */
export function potFront(c, own, seed = 1) {
  const p = pen(`pf${own}`), r = rand(seed * 7 + 3), dark = deep(c, 0.62), a = 17 + r() * 4, b = 47 + r() * 6, long = 13 + r() * 9, short = 5 + r() * 5;
  const run = `M9.700 20.500C13 25.400 23.500 27.600 36 27.600S59.500 25.400 62.400 20.500C63 24 63 27 62.700 29.500 61 32.500 57.500 31.500 56.300 ${f(31)} 55 30 ${f(b + 5)} ${f(30 + short * 0.4)} ${f(b + 4)} ${f(32 + short)} ${f(b + 3.6)} ${f(36 + short)} ${f(b - 2)} ${f(36 + short)} ${f(b - 2.6)} ${f(32 + short)} ${f(b - 3)} 32.500 ${f(b - 6)} 32.500 ${f((a + b) / 2 + 3)} 33 S${f(a + 8)} 32 ${f(a + 5.500)} 35 ${f(a + 4.6)} ${f(34 + long * 0.6)} ${f(a + 4.2)} ${f(33 + long)} ${f(a + 3.6)} ${f(38.5 + long)} ${f(a - 3)} ${f(38.5 + long)} ${f(a - 3.2)} ${f(33 + long)} ${f(a - 3)} 40 ${f(a - 3.4)} 34 ${f(a - 5)} 31.500 11.500 31.500 10 31 9.300 28.500 9.200 26 9.200 23 9.700 20.500Z`;
  return p.wrap(`
    <path d="M13.700 20.800C18 25 26.500 27 36 27S54 25 58.300 20.800C55 24 47 25.300 36 25.300S17 24 13.700 20.800Z" fill="${c}"/>
    <path d="${BODY}" fill="${p.lin([8, 0, 64, 0], "#f7fbff", [0.3, "#e3e6f6"], [0.8, "#b7b1d8"], "#e8e8fa")}" fill-opacity=".93" stroke="${GLASS.ink}" stroke-width="1.200" stroke-linejoin="round"/>
    <path d="M12.800 26.500C17 29.800 25.500 31 36 31S55 29.800 59.200 26.500C60.300 38 59.200 49.500 55.200 60.500 53.500 63.800 47 65 36 65S18.500 63.800 16.800 60.500C12.800 49.500 11.700 38 12.800 26.500Z" fill="${p.lin([12, 0, 60, 0], deep(c, 0.3), [0.16, c], [0.36, pale(c, 0.26)], [0.6, c], [0.88, deep(c, 0.42)], deep(c, 0.18))}"/>
    <path d="M16.800 60.500C18.500 63.800 25 65 36 65S53.500 63.800 55.200 60.500C49 62.200 43 62.700 36 62.700S23 62.200 16.800 60.500Z" fill="${dark}" fill-opacity=".5"/>
    ${line("M16.500 66.200C22 68.600 28 69 36 69S50 68.600 55.500 66.200", "#fff", 1.100, 0.85)}${line("M42 66.900C47 66.700 51 66 54 64.700", pale(c, 0.4), 1.200, 0.8)}
    <path d="${run}" fill="${dark}" fill-opacity=".34" transform="translate(1 1.700)"/><path d="${run}" fill="${p.lin([10, 20, 60, 50], pale(c, 0.34), [0.35, c], deep(c, 0.24))}" stroke="${dark}" stroke-width=".7" stroke-linejoin="round"/>
    ${line("M14 25.200C20 28 28 29.300 36 29.300S46 29 50 28.200", "#fff", 1.100, 0.75)}${line(`M${f(a - 1.300)} 36V${f(33 + long)}`, "#fff", 1.200, 0.7)}${line(`M${f(b - 0.8)} 32.500V${f(31.5 + short)}`, "#fff", 1, 0.6)}
    ${fill("M14.700 40C14.300 38.500 17.800 38.500 18 40 18.600 47 19.700 53 21.300 58.500 21.700 60 18.800 60.500 18.200 59 16.200 53 15.100 46.500 14.700 40Z", "#fff", 0.82)}${fill("M56.900 38C57 36.800 58.500 36.800 58.500 38 58.400 45.500 57 52 54.700 58 54.200 59 53.200 58.600 53.500 57.600 55.500 51.500 56.700 45 56.900 38Z", "#fff", 0.5)}`);
}
/** The dropper without its bulb, in 22 by 84 (its tip at the bottom), and the bulb. */
export function dropper(c, own) {
  const p = pen(`pd${own}`), tube = "M7 27H15V61C15 67 12.700 70 12 80.500H10C9.300 70 7 67 7 61Z";
  return p.wrap(`<path d="${tube}" fill="${p.lin([7, 0, 15, 0], "#ffffff", [0.4, "#e6eaf8"], "#a9a3cf")}" fill-opacity=".9" stroke="${GLASS.ink}" stroke-width=".9" stroke-linejoin="round"/>
    <path d="M8.100 44C9.500 45.200 12.500 45.200 13.900 44V61C13.900 66 12 69.500 11.500 78H10.500C10 69.500 8.100 66 8.100 61Z" fill="${p.lin([8, 0, 14, 0], pale(c, 0.3), [0.45, c], deep(c, 0.36))}"/>${oval(11, 44, 2.900, 0.9, pale(c, 0.5))}
    ${line("M9 30.500V59", "#fff", 1.100, 0.95)}${line("M13.600 31V42", "#fff", 0.6, 0.8)}
    ${line("M7.200 33.500H9.500M7.200 37H9M7.200 40.500H9.500", GLASS.ink, 0.5, 0.7)}
    <path d="M4.600 21.300H17.400A1.900 1.900 0 0 1 19.200 23.200V26.800A1.900 1.900 0 0 1 17.400 28.700H4.600A1.900 1.900 0 0 1 2.800 26.800V23.200A1.900 1.900 0 0 1 4.600 21.300Z" fill="${p.lin([3, 0, 19, 0], BRASS.low, [0.22, BRASS.lit], [0.45, BRASS.mid], [0.8, BRASS.low], BRASS.pale)}" stroke="${BRASS.ink}" stroke-width=".9"/>${line("M3.200 23.800H18.800M3.200 26.300H18.800", BRASS.ink, 0.5, 0.6)}`);
}
export function bulb() {
  const p = pen("pbu"), d = "M5.500 21.500C5.500 17 3.500 14 3.500 9.500 3.500 4.500 6.800 1.500 11 1.500S18.500 4.500 18.500 9.500C18.500 14 16.500 17 16.500 21.500Z";
  return p.wrap(`<path d="${d}" fill="${p.rad([8, 6, 15], "#ffb3bf", [0.35, "#e4506c"], [0.75, "#b32448"], "#7d1034")}" stroke="#5e0c28" stroke-width=".9" stroke-linejoin="round"/>${line("M5.300 18.500C8 19.600 14 19.600 16.700 18.500", "#5e0c28", 0.6, 0.6)}${line("M6.700 11.500C6 8 7.300 5.200 9.600 4.200", "#fff", 1.600, 0.9)}${line("M16.300 12.500C16.600 10.500 16.500 8.500 15.700 7", "#ff9fb0", 0.8, 0.8)}`);
}
/** How many drops: a drop of clear varnish with a number in it, 26 by 32. */
export function badge() {
  const p = pen("pbd"), d = "M13 1.500C18 9 24 14 24 20.500A11 9.800 0 0 1 2 20.500C2 14 8 9 13 1.500Z";
  return p.wrap(`<path d="${d}" fill="#3a1420" fill-opacity=".25" transform="translate(.8 1.400)"/><path d="${d}" fill="${p.rad([9.5, 15, 16], "#ffffff", [0.55, "#fff6ea"], "#efd2bd")}" stroke="#7a4d5c" stroke-width="1.100" stroke-linejoin="round"/>${line("M5 20C5 16.500 7.500 13.500 10 10.500", "#fff", 1.500, 0.95)}`);
}
/** A drop of a paint, 18 by 23. */
export const drop = (c, own) => { const p = pen(`dr${own}`), d = "M9 1.500C12.500 7 16.500 10.500 16.500 15A7.500 6.700 0 0 1 1.500 15C1.500 10.500 5.500 7 9 1.500Z"; return p.wrap(`<path d="${d}" fill="${p.rad([6.5, 12, 12], pale(c, 0.5), [0.45, c], deep(c, 0.42))}" stroke="${deep(c, 0.62)}" stroke-width=".9" stroke-linejoin="round"/>${line("M4 14.500C4 12 5.500 10.200 7 8.500", "#fff", 1.300, 0.9)}`); };

/** Paint put on with a brush, 90 by 26: thick at its edges, thin where the hairs went. */
export function dab(c, own) {
  const p = pen(`da${own}`), d = "M4 13.500C2 6 13 3 26 4.500 39 6 50 1.500 66 2.800 79 3.800 88 6 87 13S77 21.500 64 20.800C51 20 40 23.500 27 22.800 13 22.200 6 21.500 4 13.500Z", r = rand(own.length + 5);
  return p.wrap(`<path d="${d}" fill="${deep(c, 0.5)}" fill-opacity=".3" transform="translate(.8 1.500)"/><path d="${d}" fill="${p.lin([0, 2, 0, 23], pale(c, 0.3), [0.4, c], deep(c, 0.26))}" stroke="${deep(c, 0.5)}" stroke-width=".7"/><g ${p.clip(d)}>${Array.from({ length: 9 }, (_, i) => { const y = 5 + i * 1.9 + r(); return line(`M${f(4 + r() * 22)} ${f(y + 1)}C${f(30 + r() * 10)} ${f(y - 1.500)} ${f(50 + r() * 10)} ${f(y + 1.500)} ${f(70 + r() * 16)} ${f(y - 0.6)}`, i % 2 ? pale(c, 0.6) : deep(c, 0.36), 0.7, 0.45); }).join("")}</g>${line("M10 8.500C17 6 26 6.600 33 7.200", "#fff", 1.700, 0.75)}`);
}

// ---------------------------------------------------------------- the palette at the end, in 260 by 128
export function wood(tones, spots) {
  const p = pen("pal"), c = "#c98f58", d = "M14 68C10 28 62 4 130 4S250 30 246 66C243 92 212 92 192 88 176 85 166 92 164 102 162 114 146 118 120 116 70 116 17 102 14 68Z", hole = "M107 95A15 9.500 0 1 1 137 95A15 9.500 0 1 1 107 95Z";
  const grain = many(15, 9, (i, r) => { const y = 6 + i * 8; return `M4 ${f(y + r() * 4)}C70 ${f(y - 9 + r() * 6)} 150 ${f(y + 5 + r() * 6)} 256 ${f(y - 6 + r() * 8)}`; }).join("");
  const splat = (tone, [x, y, turn], i) => { const s = "M-26 2C-28-10-14-17-2-16S25-14 27-2 14 17 0 16-25 14-26 2Z"; return `<g transform="translate(${x} ${y}) rotate(${turn})"><g class="club-palette__dab" style="--i:${i}"><path d="${s}" fill="${deep(c, 0.7)}" fill-opacity=".45" transform="translate(2 3.500)"/><path d="${s}" fill="${p.rad([-9, -8, 40], pale(tone, 0.42), [0.35, tone], deep(tone, 0.34))}" stroke="${deep(tone, 0.55)}" stroke-width="1"/>${line("M-17 6C-10 12 6 12 16 6M-14 1C-6 7 8 6 19-1", deep(tone, 0.4), 1.100, 0.4)}${line("M-16 4.500C-9 10 6 10 15 4.500", pale(tone, 0.6), 0.9, 0.6)}${line("M-17-5C-13-10.500-5-12 3-11", "#fff", 2.800, 0.85)}${oval(10, -9.500, 1.900, 1.300, "#fff", 0.8)}</g></g>`; };
  return p.wrap(`${p.soft(134, 116, 112, 13, "#2a0f10", 0.42)}<path d="${d}" fill="${deep(c, 0.6)}" stroke="${deep(c, 0.78)}" stroke-width="1.400" transform="translate(0 5)"/><path d="${d}${hole}" fill-rule="evenodd" fill="${p.lin([20, 8, 230, 110], pale(c, 0.42), [0.4, c], deep(c, 0.24))}" stroke="${deep(c, 0.72)}" stroke-width="1.300"/>
    <g ${p.clip(d + hole, "evenodd")}>${line(grain, deep(c, 0.55), 0.9, 0.34)}${line(grain, pale(c, 0.5), 0.6, 0.5, 'transform="translate(0 1.400)"')}<path d="M40 0H92L46 128H-4Z" fill="#fff" fill-opacity=".13"/></g>
    ${line("M22 58C26 32 70 11 130 11 176 11 214 23 231 42", "#fff3dc", 1.600, 0.8)}${fill(crescent(122, 95, 15, 0.52, 0.98, 2.600), deep(c, 0.75), 0.85)}${tones.map((tone, i) => splat(tone, spots[i], i)).join("")}`);
}

// ---------------------------------------------------------------- the jar it's given in, in 340 by 400
const JAR = "M92 118H248V134C278 144 294 164 294 196V346C294 372 278 388 252 388H88C62 388 46 372 46 346V196C46 164 62 144 92 134Z", GINGHAM = "#a9bfe8";
export function jar(c) {
  const p = pen("jr"), inside = "M58 206C84 192 112 216 142 206S196 194 224 206 264 214 282 204V344C282 364 270 376 250 376H90C70 376 58 364 58 344Z";
  return p.wrap(`
    <path d="${JAR}" fill="${p.lin([46, 120, 294, 388], [0, "#ffffff", 0.94], [0.4, "#eef1fb", 0.9], [0.8, "#cbc6e6", 0.92], [1, "#e9e8fa", 0.94])}" stroke="${GLASS.ink}" stroke-width="1.700" stroke-linejoin="round"/>
    <path d="${inside}" fill="${p.lin([58, 0, 282, 0], deep(c, 0.26), [0.12, c], [0.34, pale(c, 0.22)], [0.62, c], [0.9, deep(c, 0.34)], deep(c, 0.14))}"/><path d="M58 330V344C58 364 70 376 90 376H250C270 376 282 364 282 344V330C278 352 262 362 240 362H100C78 362 62 352 58 330Z" fill="${deep(c, 0.6)}" fill-opacity=".32"/>
    ${line("M58 206C84 192 112 216 142 206S196 194 224 206 264 214 282 204", deep(c, 0.4), 1.600, 0.7)}${line("M60 211C85 198 113 222 143 212S196 200 224 212 262 219 280 210", pale(c, 0.65), 4, 0.9)}
    ${[[96, 250, 5], [238, 300, 3.600], [250, 252, 2.600], [88, 316, 3], [230, 340, 4.400]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity=".16" stroke="#fff" stroke-opacity=".7" stroke-width=".9"/>${oval(x - r * 0.3, y - r * 0.4, r * 0.25, r * 0.2, "#fff", 0.95)}`).join("")}
    <path d="${JAR}" fill="none" stroke="#fff" stroke-width="3" stroke-opacity=".85" transform="translate(5.100 7.600) scale(.97)"/>
    ${fill("M66 206C64 178 74 160 92 152 100 149 103 156 97 160 84 168 79 182 80 206V262H66Z", "#fff", 0.72)}${fill("M66 270H80V322C80 329 66 329 66 322Z", "#fff", 0.55)}${fill("M276 190C278 186 284 188 284 193V340C283 354 276 366 266 371 274 360 277 350 277 338Z", "#fff", 0.42)}${line("M92 383.500H238", "#fff", 2.200, 0.9)}
    <path d="M86 103H254A7 7 0 0 1 261 110V125A7 7 0 0 1 254 132H86A7 7 0 0 1 79 125V110A7 7 0 0 1 86 103Z" fill="${p.lin([0, 103, 0, 132], "#ffffff", [0.4, "#e6eaf8"], [0.8, "#b5afd6"], "#e9e8fa")}" stroke="${GLASS.ink}" stroke-width="1.600"/>${line("M84 113H256M84 123H256", GLASS.ink, 0.8, 0.45)}${line("M88 109H170M178 109H190", "#fff", 2.400)}`);
}
/** The cloth over its lid with its red thread. */
export function jarLid() {
  const p = pen("jl"), top = "M79 100C76 82 78 68 84 60 112 38 228 38 256 60 262 68 264 82 261 100Z", hem = "M79 98C66 118 56 131 49 149 58 142 68 145 76 153 84 143 95 143 104 155 113 143 126 143 136 155 146 143 158 143 169 157 180 143 193 143 203 155 213 143 225 143 235 155 244 143 255 143 264 153 272 145 282 142 291 149 284 131 274 118 261 98 206 110 134 110 79 98Z";
  const cloth = p.tile(18, 18, `<path d="M0 0H18V18H0Z" fill="#fbfaff"/><path d="M0 0H9V18H0ZM0 0H18V9H0Z" fill="${GINGHAM}" fill-opacity=".5"/><path d="M0 2.500H18M0 6H18M2.500 0V18M6 0V18" stroke="#fff" stroke-width=".6" stroke-opacity=".5"/>`, -4), cloth2 = p.tile(18, 18, `<path d="M0 0H18V18H0Z" fill="#fbfaff"/><path d="M0 0H9V18H0ZM0 0H18V9H0Z" fill="${GINGHAM}" fill-opacity=".5"/>`, 5);
  const folds = [66, 92, 121, 152, 186, 218, 247, 273], thread = (d, w) => `${line(d, "#5e0c28", w + 1.400)}${line(d, "#d92f52", w)}${line(d, "#ff9fb0", 0.7, 0.9, `transform="translate(-.3 -.8)" stroke-dasharray="3 2.400"`)}`;
  return p.wrap(`
    <path d="${hem}" fill="#2a1840" fill-opacity=".26" transform="translate(4 7)"/>
    <path d="${hem}" fill="${cloth2}" stroke="#4c4676" stroke-width="1.500" stroke-linejoin="round"/><g ${p.clip(hem)}>${folds.map((x) => { const u = 170 + (x - 170) * 0.8; return `<path d="M${f(u)} 104C${f(u + (x - 170) * 0.06)} 120 ${x} 138 ${f(x + (x - 170) * 0.05)} 160L${f(x + 11 + (x - 170) * 0.05)} 160C${f(x + 7)} 138 ${f(u + 5)} 120 ${f(u + 2)} 104Z" fill="#46407a" fill-opacity=".26"/><path d="M${f(u - 7)} 106C${f(u - 9 + (x - 170) * 0.05)} 122 ${f(x - 13)} 138 ${f(x - 14)} 152" fill="none" stroke="#fff" stroke-width="4" stroke-opacity=".5"/>`; }).join("")}<path d="M60 96H280V112C210 122 130 122 60 112Z" fill="#2a1840" fill-opacity=".2"/></g>
    ${line("M52 146.500C60 140 69 142.500 76 149.500 84 140 95 140 104 151.500 113 140 126 140 136 151.500 146 140 158 140 169 153.500 180 140 193 140 203 151.500 213 140 225 140 235 151.500 244 140 255 140 264 149.500 271 142 281 140 288 146", "#fff", 1.300, 0.95, 'stroke-dasharray="3 2.600"')}
    <path d="${top}" fill="${cloth}" stroke="#4c4676" stroke-width="1.500" stroke-linejoin="round"/><path d="${top}" fill="${p.lin([84, 40, 256, 104], [0, "#ffffff", 0.5], [0.4, "#ffffff", 0], [1, "#3c3670", 0.34])}"/>${fill("M88 64C116 46 176 43 214 48 176 49 124 54 96 72 90 76 84 68 88 64Z", "#fff", 0.6)}${line("M112 98C108 92 106 88 105 84M150 101C149 95 148 91 148 87M196 101C197 95 197 91 197 87M232 97C235 91 236 87 237 83", "#46407a", 1.300, 0.5)}
    ${thread("M78 98C110 108 230 108 262 98", 2.800)}${thread("M78 104C110 114 230 114 262 104", 2.800)}
    ${thread("M168 108C162 122 166 132 156 146", 2.600)}${thread("M172 108C180 120 176 134 186 144", 2.600)}
    ${["M170 107C153 89 133 92 135 104 137 115 158 114 170 107Z", "M170 107C187 89 207 92 205 104 203 115 182 114 170 107Z"].map((d, i) => `<path d="${d}" fill="${p.lin(i ? [172, 94, 204, 114] : [136, 94, 168, 114], "#ff8199", [0.4, "#d92f52"], "#8a1636")}" stroke="#5e0c28" stroke-width="1.200" stroke-linejoin="round"/>`).join("")}${line("M166 105C156 98 147 97 141 101M174 105C184 98 193 97 199 101", "#ffc1cc", 1.200, 0.8)}
    <path d="M163.500 102.500H176.500Q178.500 107 176.500 112.500H163.500Q161.500 107 163.500 102.500Z" fill="${p.lin([164, 102, 177, 113], "#ff8199", [0.4, "#c9264a"], "#7d1034")}" stroke="#5e0c28" stroke-width="1.100" stroke-linejoin="round"/>`);
}
/** A try: a paper heart with the colour on it, 44 by 40. */
export function paperHeart(c, own) {
  const p = pen(`ph${own}`), d = "M22 37C9 28 3 21 3 13.500C3 7.500 7.500 3 13 3C16.900 3 20.200 5.200 22 8.600C23.800 5.200 27.100 3 31 3C36.500 3 41 7.500 41 13.500C41 21 35 28 22 37Z", tone = c ?? "#fff8ee";
  return p.wrap(`<path d="${d}" fill="#3a1420" fill-opacity=".22" transform="translate(1 1.800)"/><path d="${d}" fill="${p.lin([4, 3, 38, 36], "#ffffff", "#f3e2d2")}" stroke="#a5785f" stroke-width=".9" stroke-linejoin="round"${c ? "" : ' stroke-dasharray="3 2.400"'}/>${c ? `<g transform="translate(2.200 1.900) scale(.9)"><path d="${d}" fill="${p.lin([6, 3, 34, 34], pale(tone, 0.34), [0.4, tone], deep(tone, 0.24))}" stroke="${deep(tone, 0.45)}" stroke-width=".7"/>${line("M7.500 13C7.500 9.500 9.500 7.300 12.500 7", "#fff", 1.800, 0.75)}</g>` : ""}`);
}
