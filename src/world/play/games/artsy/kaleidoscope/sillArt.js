// What lies on the kaleidoscope's sill, finely drawn, in 32 by 32: threads and beads of glass, a rubber in its paper, petals of glass, a
// butterfly at a mirror, the walnut box the stones come from. SVG text.
import { deep, f, mix, pale } from "../../_fine/lines.js";
import { fill, line, oval, pen } from "../../_fine/ink.js";
import { stone } from "./stones.js";

const LILAC = "#a583e0", PINK = "#f58fb2", PLUM = "#4c2f74";
const WAVE = "M4.500 22.500C9 8.500 14.500 10.500 16 16S23.500 23.500 27.500 9";
const ball = (p, x, y, r, c) => `${oval(x + r * 0.2, y + r * 1.02, r * 0.95, r * 0.34, PLUM, 0.22)}<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${p.rad([x - r * 0.35, y - r * 0.4, r * 1.5], pale(c, 0.85), [0.35, c], [0.74, deep(c, 0.4)], [1, mix(c, "#ffffff", 0.35)])}" stroke="${deep(c, 0.66)}" stroke-width=".7"/>${oval(x - r * 0.36, y - r * 0.42, r * 0.26, r * 0.2, "#fff", 0.95)}`;

export function brush(id) {
  const p = pen(`kb-${id}`);
  if (id === "beads") return p.wrap(`${line("M2.500 23.500C8 11 13 13 17 18.500S25 23 29.500 9", deep(LILAC, 0.5), 0.8)}${[[4.8, 19.3, 3], [10.4, 14.3, 3.4], [16.3, 17.7, 3.2], [22, 20.4, 3.6], [27.4, 14.4, 3]].map(([x, y, r], i) => ball(p, x, y, r, i % 2 ? "#f6b9cf" : "#b79bea")).join("")}`);
  if (id === "eraser") return p.wrap(`${p.soft(16.5, 27, 12, 2.400, PLUM, 0.4)}
    <path d="M5 21.500 11 15.400 20 24 16.500 27.300Q15.700 28 14.500 28H10.800Q9.600 28 8.800 27.200L5 23.600Q4 22.600 5 21.500Z" fill="${p.lin([6, 17, 15, 28], "#ffffff", [0.5, "#fbeef0"], "#d9bcc8")}" stroke="#7a4560" stroke-width=".9" stroke-linejoin="round"/>
    <path d="M10.300 16.100 19.400 6.600Q21 5 22.700 6.500L28 11.500Q29.500 13 28 14.700L19.200 24.300Z" fill="${p.lin([14, 8, 25, 21], "#ffc4d4", [0.45, "#f58fb0"], "#c9557f")}" stroke="#7d2148" stroke-width="1" stroke-linejoin="round"/>
    <path d="M12.800 13.500 21.700 21.700M14.600 11.600 23.500 19.700" stroke="#fff" stroke-width="1" stroke-opacity=".8"/><path d="M12.800 13.500 20 6.200" stroke="#fff" stroke-width="1.200" stroke-opacity=".7" stroke-linecap="round"/>${line("M7.500 20.800 11 17.300", "#fff", 1, 0.9)}${line("M21 27.500q1.500-.6 2.800.2M25 26.300q.9-.5 1.800 0", "#a56b86", 0.8, 0.8)}`);
  const c = id === "glow" ? PINK : LILAC;
  return p.wrap(id === "glow"
    ? `${line(WAVE, c, 12, 0.13)}${line(WAVE, c, 9, 0.2)}${line(WAVE, c, 6.4, 0.4)}${line(WAVE, "#e2487e", 4.2)}${line(WAVE, "#ffa9c6", 3.2)}${line(WAVE, "#fff", 1.6)}`
    : `${line(WAVE, PLUM, 6, 0.2, 'transform="translate(1 1.600)"')}${line(WAVE, deep(c, 0.66), 6.2)}${line(WAVE, p.lin([5, 8, 27, 24], pale(c, 0.35), [0.5, c], deep(c, 0.2)), 4.8)}${line("M5 21C9 8.200 14 9.600 15.500 14.800S22 21.500 26 10", "#fff", 1.1, 0.85)}`);
}
/** Three beads; the one that's on is glass, the others are only their places. */
export function sizes(on) {
  const p = pen(`kz-${on}`);
  return p.wrap([[5.6, 2.3], [13.4, 4], [24, 6.200]].map(([x, r], i) => (i === on ? ball(p, x, 16, r, LILAC) : `<circle cx="${x}" cy="16" r="${r}" fill="#8f7ab0" fill-opacity=".16" stroke="#8f7ab0" stroke-width=".9" stroke-opacity=".75"/>`)).join(""));
}
/** A flower of glass petals, one for each slice. */
export function slices(n) {
  const p = pen(`ks-${n}`), wide = n > 8 ? 2.5 : n > 5 ? 3.5 : 4.600, d = `M16 14.500C${f(16 - wide * 1.5)} ${f(10.500)} ${f(16 - wide * 1.050)} 2.600 16 2.200 ${f(16 + wide * 1.050)} 2.600 ${f(16 + wide * 1.5)} 10.500 16 14.500Z`;
  return p.wrap(`${p.soft(17, 18, 14, 13, PLUM, 0.2)}${Array.from({ length: n }, (_, i) => { const c = i % 2 ? PINK : LILAC; return `<g transform="rotate(${f((360 / n) * i)} 16 16)"><path d="${d}" fill="${p.lin([16, 2, 16, 15], pale(c, 0.55), [0.5, c], deep(c, 0.4))}" fill-opacity=".93" stroke="${deep(c, 0.66)}" stroke-width=".7" stroke-linejoin="round"/>${line("M16 4.500V12", "#fff", 0.7, 0.6)}</g>`; }).join("")}${ball(p, 16, 16, 2.900, "#f2c254")}`);
}
/** One wing, and in the mirror (when it's on) the other. */
export function mirror(on) {
  const p = pen(`km-${on}`), wing = "M14.300 15.500C12.500 8.500 7.500 4.300 4.400 5.700 1.800 7 3.200 13.500 6.600 15.800 3.800 17.300 3.900 23.500 7 25.300 10.200 27 13.800 21.500 14.300 15.500Z", veins = "M14 15C11 11 8.500 8.700 5.500 7.500M14 15C10.500 13.500 8 13 5.600 12.200M14 16.500C11 18.500 8.500 20.500 7.300 23.500";
  const half = (o) => `<g opacity="${o}"><path d="${wing}" fill="${p.lin([4, 5, 14, 24], pale(LILAC, 0.45), [0.5, LILAC], "#e97fa8")}" stroke="${PLUM}" stroke-width=".95" stroke-linejoin="round"/>${line(veins, PLUM, 0.5, 0.6)}${oval(6.300, 9.200, 1.200, 1, "#fff", 0.75)}${oval(7.700, 21.600, 1, 0.9, "#fff", 0.65)}</g>`;
  return p.wrap(`<path d="M16.700 3H28.500Q30 3 30 4.500V27.500Q30 29 28.500 29H16.700Z" fill="${p.lin([16, 3, 30, 29], "#eef4ff", [0.4, "#cfdcf4"], [0.55, "#eef4ff"], "#b6c5e8")}" fill-opacity="${on ? 0.8 : 0.35}"/>
    <g transform="matrix(-1 0 0 1 32 0)">${on ? half(0.8) : line(wing, "#8f7ab0", 0.8, 0.7, 'stroke-dasharray="1.600 2"')}</g>${on ? line("M20 27 28 13M23.500 28 29.300 18", "#fff", 1.100, 0.55) : ""}
    <path d="M15.200 2.200H16.800V29.800H15.200Z" fill="${p.lin([15.2, 0, 16.8, 0], "#ffe59a", "#a96d1c")}" stroke="#5b3510" stroke-width=".5"/>${half(1)}`);
}
/** The walnut box the stones come from, its lid leaning open behind it. */
export function box(colours) {
  const p = pen("kx"), wood = "#a4683f", dark = deep(wood, 0.72);
  return p.wrap(`${p.soft(16.5, 28.600, 14, 2.200, "#2a1008", 0.5)}
    <path d="M4.500 13 7 4.800Q7.300 4 8.200 4H23.800Q24.700 4 25 4.800L27.500 13Z" fill="${p.lin([0, 4, 0, 13], pale(wood, 0.2), deep(wood, 0.25))}" stroke="${dark}" stroke-width=".9" stroke-linejoin="round"/><path d="M7.300 12 9 6H23L24.700 12Z" fill="${p.lin([0, 6, 0, 13], "#8d2c52", "#5e1637")}" stroke="${dark}" stroke-width=".5"/>
    <path d="M4 13H28V17H4Z" fill="#4c102c"/>
    ${[[5.2, 1, 0], [18.5, 1.2, 4], [11.200, -0.8, 2]].map(([x, y, i]) => `<g transform="translate(${x} ${f(8 + y)}) scale(.32)">${stone(["round", "oval", "heart"][i / 2], colours[i], `kx${i}`, { shadow: false })}</g>`).join("")}
    <path d="M3 15.500H29L27.900 26.800Q27.700 28.500 26 28.500H6Q4.300 28.500 4.100 26.800Z" fill="${p.lin([3, 16, 28, 29], pale(wood, 0.35), [0.4, wood], deep(wood, 0.42))}" stroke="${dark}" stroke-width=".95" stroke-linejoin="round"/>
    ${line("M5 19.500Q12 18.800 19 19.600T27.500 19.300M5.200 23Q11 22.300 17 23.200T27.200 22.800M5.500 26Q14 25.500 26.700 26.200", dark, 0.45, 0.45)}${line("M4.200 16.500H27.800", "#ffe2b8", 0.7, 0.85)}
    <path d="M13.300 15.200H18.700V19.500Q18.700 22 16 22 13.300 22 13.300 19.500Z" fill="${p.lin([13, 15, 19, 22], "#fff3c2", [0.45, "#eab84a"], "#96601c")}" stroke="#5b3510" stroke-width=".6"/><circle cx="16" cy="18" r=".9" fill="#5b3510"/><path d="M15.700 18H16.300L16.600 20.200H15.400Z" fill="#5b3510"/>`);
}
