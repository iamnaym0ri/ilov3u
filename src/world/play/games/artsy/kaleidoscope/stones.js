// The kaleidoscope's stones: glass cut by hand, each colour its own cut. A stone is a girdle, a ring of facets rising to its table, and
// what one sees through the table: the facets underneath, turned the other way, so they're bright where the upper ones are dark.
// SVG text in 32 by 32, for paint.jsx.
import { deep, f, mix, rand } from "../../_fine/lines.js";
import { fill, line, pen } from "../../_fine/ink.js";

const TAU = Math.PI * 2, LIGHT = -2.2; // (where the light comes from: above left)
const poly = (points) => `M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}Z`;
const ring = (n, make, turn = 0) => Array.from({ length: n }, (_, i) => make(((i + turn) / n) * TAU));
const toward = (points, k, dy = 0) => points.map(([x, y]) => [16 + (x - 16) * k, 16 + dy + (y - 16 - dy) * k]);
const HEART = [[16, 27.6], [9.6, 22.6], [5, 17.4], [3.6, 12.2], [5.6, 7.4], [10, 5.4], [13.8, 6.4], [16, 9.4], [18.2, 6.4], [22, 5.4], [26.4, 7.4], [28.4, 12.2], [27, 17.4], [22.4, 22.6]];
export const CUTS = {
  round: ring(16, (a) => [16 + Math.cos(a) * 12.6, 16 + Math.sin(a) * 12.6], 0.5),
  emerald: [[9, 4.6], [23, 4.6], [27, 8.6], [27, 23.4], [23, 27.4], [9, 27.4], [5, 23.4], [5, 8.6]],
  pear: ring(16, (a) => { const k = 1 - 0.3 * Math.max(0, -Math.sin(a)) ** 1.6; return [16 + Math.cos(a) * 11 * k, 17.4 + Math.sin(a) * (Math.sin(a) < 0 ? 14 : 10.4)]; }, 0.25),
  cushion: ring(16, (a) => { const p = 0.62; return [16 + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** p * 12, 16 + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** p * 12]; }, 0.5),
  heart: HEART,
  oval: ring(16, (a) => [16 + Math.cos(a) * 10.4, 16 + Math.sin(a) * 13], 0.5),
};
const ORDER = ["round", "cushion", "heart", "emerald", "pear", "oval"];

/** `cut`: a name or a number; `colours`: one, or several that go round it. */
export function stone(cut, colours, own = "st", { shadow = true } = {}) {
  const p = pen(own), name = typeof cut === "number" ? ORDER[cut % ORDER.length] : cut, out = CUTS[name], n = out.length, r = rand(n + name.length * 3), list = [].concat(colours);
  const of = (i) => list[Math.floor((((i % n) + n) % n / n) * list.length)], c = list.length > 1 ? "#e9d8ff" : list[0], step = name === "emerald";
  const table = toward(out, step ? 0.5 : 0.56, name === "pear" ? 1 : 0), mid = toward(out, 0.78);
  const lit = (a, b, turn = 0) => Math.cos(Math.atan2((a[1] + b[1]) / 2 - 16, (a[0] + b[0]) / 2 - 16) - LIGHT + turn);
  const tone = (base, l, more = 0) => (l + more > 0 ? mix(base, "#ffffff", Math.min(0.92, 0.1 + (l + more) * 0.66)) : mix(base, deep(base, 0.85), Math.min(0.8, -(l + more) * 0.62)));
  const facets = out.map((a, i) => {
    const j = (i + 1) % n, b = out[j], k = of(i), l = lit(a, b), chance = (r() - 0.5) * 0.36;
    if (step) return `${fill(poly([a, b, mid[j], mid[i]]), tone(k, l, chance))}${fill(poly([mid[i], mid[j], table[j], table[i]]), tone(k, l * 0.8, 0.16 - chance))}`;
    const m = [(mid[i][0] + mid[j][0]) / 2, (mid[i][1] + mid[j][1]) / 2]; // (three facets for every side: two at the girdle, one star at the table)
    return `${fill(poly([a, b, m]), tone(k, l, chance))}${fill(poly([a, m, table[i]]), tone(k, l, 0.2 + chance))}${fill(poly([b, m, table[j]]), tone(k, l, -0.24 - chance))}${fill(poly([m, table[j], table[i]]), tone(k, l, 0.34))}`;
  }).join("");
  const under = table.map((a, i) => { const j = (i + 1) % n, b = table[j]; return fill(poly([[16, name === "pear" ? 17 : 16], a, b]), tone(of(i), lit(a, b, Math.PI) * 0.8, i % 2 ? 0.3 : -0.22)); }).join("");
  return p.wrap(`
    ${shadow ? `${p.soft(17.6, 27.4, 12, 3.6, "#2a0f33", 0.55)}${p.soft(20, 27, 8, 2.8, mix(c, "#ffffff", 0.35), 0.9)}` : ""}
    <path d="${poly(out)}" fill="${deep(c, 0.6)}" stroke="${deep(c, 0.72)}" stroke-width="1.500" stroke-linejoin="round"/>
    ${facets}${under}
    ${line(`${poly(table)}${table.map(([x, y], i) => `M${f(x)} ${f(y)}L${f(out[i][0])} ${f(out[i][1])}`).join("")}`, "#fff", 0.4, 0.5)}
    <path d="${poly(table)}" fill="${p.lin([9, 8, 23, 24], [0, "#fff", 0.62], [0.42, "#fff", 0.12], [0.6, "#fff", 0], [1, "#fff", 0.28])}"/>
    ${fill(poly([toward(table, 0.9)[Math.floor(n * 0.5)], toward(table, 0.92)[Math.floor(n * 0.62)], toward(table, 0.92)[Math.floor(n * 0.75)], [15, 15]]), "#fff", 0.42)}
    <path d="${poly(toward(out, 0.965))}" fill="none" stroke="#fff" stroke-width=".7" stroke-opacity=".6" stroke-dasharray="17 60" stroke-dashoffset="${name === "heart" ? -22 : -38}"/>
    <path d="M10.400 4.800Q10.700 8 13.900 8.300 10.700 8.600 10.400 11.800 10.100 8.600 6.900 8.300 10.100 8 10.400 4.800Z" fill="#fff"/><circle cx="21.500" cy="21.800" r=".9" fill="#fff" fill-opacity=".9"/>`);
}
/** All six of a palette, three over three, 48 by 32. */
export const six = (colours, own = "s") => colours.map((c, i) => `<g transform="translate(${(i % 3) * 16} ${Math.floor(i / 3) * 16}) scale(.5)">${stone(i, c, `${own}${i}`)}</g>`).join("");
