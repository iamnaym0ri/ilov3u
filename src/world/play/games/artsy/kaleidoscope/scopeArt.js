// The kaleidoscope itself, finely drawn. Built like the real one: a brass ring turned on a lathe (a milled edge to grip, a polished
// swell with leaves engraved into it and six stones set in it, a row of beads, a lip that holds the glass), hung by two brass screws
// in a cradle of walnut on a moulded foot. SVG text, for paint.jsx.
import { crescent, deep, f, many, mix, pale, rand } from "../../_fine/lines.js";
import { fill, line, pen } from "../../_fine/ink.js";
import { stone } from "./stones.js";

const BRASS = { lit: "#fff8d6", pale: "#ffe59a", mid: "#e9b548", low: "#b97f22", deep: "#7a4a12", ink: "#46270a" };
const circle = (r, c, w, more = "") => `<circle cx="200" cy="200" r="${f(r)}" fill="none" stroke="${c}" stroke-width="${f(w)}" ${more}/>`;
/** A band between two circles whose tone changes from its outer to its inner edge. */
const band = (p, outer, inner, stops) => `<path d="M${200 - outer} 200A${outer} ${outer} 0 1 1 ${200 + outer} 200A${outer} ${outer} 0 1 1 ${200 - outer} 200ZM${200 - inner} 200A${inner} ${inner} 0 1 0 ${200 + inner} 200A${inner} ${inner} 0 1 0 ${200 - inner} 200Z" fill="${p.rad([200, 200, outer], ...stops.map(([t, c]) => [(inner + (outer - inner) * t) / outer, c]))}"/>`;

/** What turns, in 400 by 400: lit the same all round, the light itself stands still over it (`shine`). */
export function ring() {
  const p = pen("kr"), edge = (r, n, share) => `stroke-dasharray="${f((2 * Math.PI * r * share) / n)} ${f((2 * Math.PI * r * (1 - share)) / n)}"`;
  const leaf = p.stamp(`${line("M-7.500 0C-4-3.600 3-3.800 7.500 0 3 3.800-4 3.600-7.500 0ZM-6 0H6M-2.500 0-.5-2M-2.500 0-.5 2M1.500 0 3.300-1.600M1.500 0 3.300 1.600", BRASS.lit, 0.7, 0.9, 'transform="translate(.5 .6)"')}${line("M-7.500 0C-4-3.600 3-3.800 7.500 0 3 3.800-4 3.600-7.500 0ZM-6 0H6M-2.500 0-.5-2M-2.500 0-.5 2M1.500 0 3.300-1.600M1.500 0 3.300 1.600", BRASS.deep, 0.75, 0.9)}`);
  const dot = p.stamp(`<circle r="1.300" fill="${BRASS.deep}"/><circle cx="-.2" cy="-.3" r=".6" fill="${BRASS.lit}"/>`);
  const at = (a, r) => [200 + Math.sin(a) * r, 200 - Math.cos(a) * r];
  const around = Array.from({ length: 48 }, (_, i) => { const a = ((i + 0.5) / 48) * Math.PI * 2, [x, y] = at(a, 185.6), near = Math.min((i + 0.5) % 8, 8 - ((i + 0.5) % 8)); return near < 1 ? "" : i % 2 ? leaf(x, y, { r: (a * 180) / Math.PI, s: 0.95 }) : dot(x, y); }).join("");
  const set = [1, 2, 3, 4, 5].map((i) => { const c = ["#f7a3c0", "#a886ea", "#7fd3c4"][(i - 1) % 3]; return `<g transform="rotate(${i * 60} 200 200)"><circle cx="200" cy="14.400" r="8.400" fill="${BRASS.ink}"/><circle cx="200" cy="14.400" r="7.500" fill="${p.lin([194, 8, 206, 21], BRASS.lit, [0.45, BRASS.mid], BRASS.deep)}"/><g transform="translate(192.700 7.100) scale(.456)">${stone("round", c, `k${i}`, { shadow: false })}</g>${[45, 135, 225, 315].map((a) => `<circle cx="200" cy="7.700" r="1.300" fill="${BRASS.pale}" stroke="${BRASS.ink}" stroke-width=".4" transform="rotate(${a} 200 14.400)"/>`).join("")}</g>`; }).join("");
  const heart = "M200 30C189.500 22.800 183.500 17 183.500 10.400 183.500 5.800 187 2.500 191.300 2.500 195 2.500 198.300 4.500 200 7.800 201.700 4.500 205 2.500 208.700 2.500 213 2.500 216.500 5.800 216.500 10.400 216.500 17 210.500 22.800 200 30Z";
  const cut = [[200, 26.600], [190.800, 19.200], [186.700, 11.600], [188.300, 6.800], [192, 5.600], [197, 8], [200, 12.400], [203, 8], [208, 5.600], [211.700, 6.800], [213.300, 11.600], [209.200, 19.200]], table = cut.map(([x, y]) => [200 + (x - 200) * 0.5, 14 + (y - 14) * 0.5]);
  const ruby = cut.map((a, i) => { const j = (i + 1) % cut.length, b = cut[j], l = Math.cos(Math.atan2((a[1] + b[1]) / 2 - 14, (a[0] + b[0]) / 2 - 200) + 2.2); return fill(`M${a}L${b}L${table[j]}L${table[i]}Z`.replace(/,/g, " "), l > 0 ? mix("#e8305a", "#ffffff", 0.1 + l * 0.55) : mix("#e8305a", "#5a0626", -l * 0.7)); }).join("");
  return p.wrap(`
    ${circle(199, BRASS.ink, 2)}
    ${band(p, 199.4, 192.4, [[0, BRASS.deep], [0.3, BRASS.low], [0.7, BRASS.mid], [1, BRASS.deep]])}
    ${circle(196, BRASS.deep, 6.4, edge(196, 150, 0.42))}${circle(196, BRASS.pale, 5.6, `${edge(196, 150, 0.2)} stroke-dashoffset="${f(-(2 * Math.PI * 196 * 0.56) / 150)}"`)}
    ${circle(192.2, BRASS.ink, 1.3)}
    ${band(p, 191.6, 178.6, [[0, BRASS.deep], [0.12, BRASS.low], [0.34, BRASS.mid], [0.56, BRASS.pale], [0.72, BRASS.mid], [0.9, BRASS.low], [1, BRASS.deep]])}
    ${around}
    ${circle(178.2, BRASS.ink, 1.2)}
    ${band(p, 177.6, 170.6, [[0, BRASS.low], [0.5, BRASS.deep], [1, BRASS.ink]])}
    ${circle(174.4, BRASS.ink, 5, `stroke-linecap="round" stroke-dasharray="0 ${f((2 * Math.PI * 174.4) / 170)}"`)}${circle(174.4, BRASS.mid, 4.4, `stroke-linecap="round" stroke-dasharray="0 ${f((2 * Math.PI * 174.4) / 170)}"`)}${circle(174.7, BRASS.lit, 1.7, `stroke-linecap="round" stroke-dasharray="0 ${f((2 * Math.PI * 174.7) / 170)}"`)}
    ${circle(170.6, BRASS.mid, 1.8)}${circle(169.8, BRASS.ink, 1)}
    ${set}
    <path d="${heart}" fill="${BRASS.ink}" stroke="${BRASS.ink}" stroke-width="1.600" stroke-linejoin="round"/><path d="${heart}" fill="${p.lin([186, 3, 214, 28], BRASS.lit, [0.3, BRASS.pale], [0.55, BRASS.mid], [0.8, BRASS.low], BRASS.pale)}"/>
    <path d="M${cut.map((q) => q.join(" ")).join("L")}Z" fill="#8a0f38" stroke="${BRASS.ink}" stroke-width=".9" stroke-linejoin="round"/>${ruby}<path d="M${table.map((q) => q.map(f).join(" ")).join("L")}Z" fill="${p.lin([192, 8, 206, 21], "#ff9fb4", [0.5, "#ec3a62"], "#ff7f9c")}" stroke="#ffd3dc" stroke-width=".35"/>
    <path d="M192.500 6.300Q192.700 9 195.400 9.200 192.700 9.400 192.500 12.100 192.300 9.400 189.600 9.200 192.300 9 192.500 6.300Z" fill="#fff"/>`);
}

/** The light on the ring and on the glass, and the ring's shade on it: this doesn't turn. In 400 by 400. */
export function shine({ shade: [dark, much] } = { shade: ["#0d0420", 1] }) {
  const p = pen("ks"), arc = (r, from, to, w, c, o) => fill(crescent(200, 200, r, from, to, w), c, o);
  return p.wrap(`
    <path d="M31 200A169 169 0 1 1 369 200A169 169 0 1 1 31 200Z" fill="${p.rad([206, 212, 178], [0, dark, 0], [0.8, dark, 0], [0.9, dark, 0.2 * much], [0.97, dark, 0.46 * much], [1, dark, 0.62 * much])}"/>
    <circle cx="200" cy="196" r="130" fill="${p.rad([200, 196, 130], [0, "#fff", 0.15], [0.45, "#fff", 0.06], [1, "#fff", 0])}"/>
    ${arc(160, 0.02, 0.26, 7, "#fff", 0.16)}${arc(163, 0.05, 0.22, 2.4, "#fff", 0.42)}
    ${[[150, 26, 0.05], [148, 20, 0.05], [147, 13, 0.07], [146, 7, 0.14]].map(([r, w, o]) => arc(r, 0.535, 0.72, w, "#fff", o)).join("")}${arc(152, 0.505, 0.525, 6, "#fff", 0.26)}
    ${arc(185, 0.02, 0.3, 26, "#3d1c06", 0.24)}${arc(185, 0.06, 0.26, 18, "#3d1c06", 0.2)}
    ${[[185.6, 12, 0.2, 0.5, 0.8], [185.9, 7, 0.34, 0.53, 0.76], [186.300, 3, 0.95, 0.56, 0.73]].map(([r, w, o, a, b]) => arc(r, a, b, w, "#fffbe4", o)).join("")}${arc(186.200, 0.775, 0.8, 2.6, "#fffbe4", 0.8)}
    ${arc(196.400, 0.54, 0.76, 4, "#fffbe4", 0.6)}${arc(174.400, 0.54, 0.76, 3.6, "#fffbe4", 0.5)}
    ${arc(181.4, 0.08, 0.24, 2.4, "#ffe9b0", 0.6)}${arc(190.4, 0.1, 0.2, 1.4, "#ffe9b0", 0.7)}
    <path d="M71 47Q72 62 87 63 72 64 71 79 70 64 55 63 70 62 71 47Z" fill="#fff" fill-opacity=".95"/><path d="M331 326Q331.600 334 339 334.600 331.600 335.200 331 343 330.400 335.200 323 334.600 330.400 334 331 326Z" fill="#fff" fill-opacity=".7"/>`);
}

/** The cradle and its foot, in 400 by 460. */
export function stand() {
  const p = pen("kw"), wood = "#a4683f", dark = deep(wood, 0.7);
  const arms = "M42 296C62 346 104 384 158 396L176 440H224L242 396C296 384 338 346 358 296L380 306C360 360 318 398 266 414L256 440H144L134 414C82 398 40 360 20 306Z", foot = "M104 437H296C306 437 312 442 312 449V461H88V449C88 442 94 437 104 437Z";
  const along = many(17, 5, (i, r) => { const q = 176 + i * 2.7, k = r() * 4; return `M${f(200 - q)} ${f(236 + k)}A${f(q)} ${f(q * (1.02 + r() * 0.02))} 0 0 0 ${f(200 + q)} ${f(236 - k)}`; }).join("");
  const screw = (x, y, turn) => `${p.soft(x + 1.5, y + 3, 14, 12, "#2a1008", 0.6)}<circle cx="${x}" cy="${y}" r="9.600" fill="${BRASS.ink}"/><circle cx="${x}" cy="${y}" r="8.700" fill="${p.rad([x - 3, y - 3.500, 12.500], BRASS.lit, [0.35, BRASS.pale], [0.65, BRASS.mid], BRASS.deep)}"/><circle cx="${x}" cy="${y}" r="6.500" fill="none" stroke="${BRASS.deep}" stroke-width=".7" stroke-opacity=".7"/><g transform="rotate(${turn} ${x} ${y})"><path d="M${x - 6} ${y - 1.100}H${x + 6}V${y + 1.300}H${x - 6}Z" fill="${BRASS.ink}"/><path d="M${x - 6} ${y + 1.800}H${x + 6}" stroke="${BRASS.lit}" stroke-width=".7"/></g><path d="M${x - 6} ${y - 3.500}A7 7 0 0 1 ${x - 1} ${y - 7}" fill="none" stroke="#fff" stroke-width="1.400" stroke-linecap="round" stroke-opacity=".9"/>`;
  return p.wrap(`
    ${p.soft(204, 456, 128, 8, "#2a1008", 0.5)}
    <path d="${foot}" fill="${p.lin([0, 437, 0, 461], pale(wood, 0.42), [0.2, wood], [0.42, deep(wood, 0.34)], [0.5, pale(wood, 0.2)], deep(wood, 0.4))}" stroke="${dark}" stroke-width="1.500"/>
    <g ${p.clip(foot)}>${line(many(12, 8, (i, r) => { const x = 88 + r() * 120, y = 439 + i * 1.8; return `M${f(x)} ${f(y)}q${f(30 + r() * 40)} ${f((r() - 0.5) * 2)} ${f(60 + r() * 80)} 0`; }).join(""), dark, 0.5, 0.4)}${line("M90 448.400H310", deep(wood, 0.55), 1.4, 0.8)}${line("M92 450H308M100 439H292", "#ffe2b8", 0.9, 0.7)}</g>
    <path d="${arms}" fill="${deep(wood, 0.3)}" stroke="${dark}" stroke-width="2" stroke-linejoin="round"/>
    <g ${p.clip(arms)}><path d="${arms}" fill="${p.lin([20, 300, 380, 420], pale(wood, 0.24), [0.4, wood], deep(wood, 0.36))}"/>
      ${line(along, dark, 0.8, 0.36)}${line(along, "#e9b98a", 0.5, 0.4, 'transform="translate(-.7 -.9)"')}${line("M150 402 168 440M160 400 176 440M232 440 246 402M240 440 254 408", dark, 0.7, 0.4)}
      <path d="${arms}" fill="none" stroke="#2a0f06" stroke-width="8" stroke-opacity=".2" transform="translate(-1.500 -2.500)"/><path d="${arms}" fill="none" stroke="#ffd9a8" stroke-width="2.600" stroke-opacity=".75" transform="translate(1.200 1.700)"/></g>
    ${line("M31 312C52 360 92 394 142 407M369 312C348 360 308 394 258 407", BRASS.ink, 2.6, 0.8)}${line("M31 312C52 360 92 394 142 407M369 312C348 360 308 394 258 407", BRASS.mid, 1.6)}${line("M33 315C54 360 92 392 128 403", BRASS.lit, 0.6, 0.9)}
    ${screw(35, 302, 24)}${screw(365, 302, -38)}`);
}
/** The plate itself without a drawing: velvet dark or pale paper, light in its middle, a little dust in it. */
export function plate(paper) {
  const p = pen("kp"), [a, b, c] = paper.lit, r = rand(7);
  return p.wrap(`<path d="M31 200A169 169 0 1 1 369 200A169 169 0 1 1 31 200Z" fill="${p.rad([200, 200, 170, 186, 178], a, [0.5, b], c)}"/>${Array.from({ length: 70 }, () => { const t = r() * 6.283, q = Math.sqrt(r()) * 164; return `<circle cx="${f(200 + Math.cos(t) * q)}" cy="${f(200 + Math.sin(t) * q)}" r="${f(0.25 + r() * 0.6)}" fill="${paper.dust}" fill-opacity="${f(0.2 + r() * 0.5)}"/>`; }).join("")}`);
}
