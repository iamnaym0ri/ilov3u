// "look twice": the four places the little things stand in, 360 by 260, each painted once by hand in one light. Everything here is a
// little softer and hazier than the things themselves (drawings.js), so the places have depth and the things still come first.
// Whatever stands in a place finds a board, a table or a thread there: scenes.js says where.
import { blob, deep, f, many, mix, pale, rand, round, taper, through } from "../../_fine/lines.js";
import { fill, line, pen, put } from "../../_fine/ink.js";

const box = (x, y, w, h) => `M${f(x)} ${f(y)}H${f(x + w)}V${f(y + h)}H${f(x)}Z`;
/** A board of wood seen from the front: its grain runs along, a light upper edge, a dark lower one. */
const board = (p, x, y, w, h, c, seed = 1, { ring = true } = {}) => `
  <path d="${box(x, y, w, h)}" fill="${p.lin([0, y, 0, y + h], pale(c, 0.2), [0.18, c], deep(c, 0.22))}"/>
  ${line(many(Math.max(2, Math.round(h / 3)), seed, (i, r) => { const at = y + 1.5 + ((h - 2) * (i + r() * 0.8)) / Math.max(2, Math.round(h / 3)), a = x + r() * w * 0.3, b = x + w * (0.6 + r() * 0.4); return `M${f(a)} ${f(at)}Q${f((a + b) / 2)} ${f(at + (r() - 0.5) * 2.4)} ${f(b)} ${f(at + (r() - 0.5) * 0.8)}`; }).join(""), deep(c, 0.42), 0.4, 0.5)}
  ${ring && w > 40 && h > 7 ? many(Math.floor(w / 90) + 1, seed + 3, (i, r) => { const cx = x + w * (0.15 + r() * 0.7), cy = y + h / 2; return `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="2.600" ry="1.100" fill="${deep(c, 0.4)}" fill-opacity=".5"/><ellipse cx="${f(cx)}" cy="${f(cy)}" rx="4.400" ry="2" fill="none" stroke="${deep(c, 0.4)}" stroke-width=".35" stroke-opacity=".5"/>`; }).join("") : ""}
  ${line(`M${f(x + 0.6)} ${f(y + 0.6)}H${f(x + w - 0.6)}`, "#fff", 0.6, 0.4)}<path d="${box(x, y, w, h)}" fill="none" stroke="${deep(c, 0.62)}" stroke-width=".7" stroke-opacity=".85"/>`;
/** Something round standing up (a post, a leg): light on the left third. */
const post = (p, x, y, w, h, c) => `<path d="${box(x, y, w, h)}" fill="${p.lin([x, 0, x + w, 0], deep(c, 0.16), [0.3, pale(c, 0.34)], [0.6, c], deep(c, 0.36))}" stroke="${deep(c, 0.62)}" stroke-width=".6"/>`;

// ---------------------------------------------------------------- the room, in the evening
// Built like the real thing: striped paper on the wall, a wooden mantel over a brick fireplace with a fire in it, boards on the
// floor going back into the room, a woven rug with a fringe on them, a little table for the lamp and a stool for the cup.
function room() {
  const p = pen("r"), wood = "#b0764a", wall = "#f2d3ae";
  const paper = `
    <path d="${box(0, 0, 360, 192)}" fill="${p.lin([0, 0, 0, 192], "#eac39c", [0.4, wall], "#ecc49c")}"/>
    ${Array.from({ length: 15 }, (_, i) => fill(box(i * 25 - 8, 0, 11, 192), "#fff3dc", 0.34)).join("")}
    ${many(60, 5, (i, r) => { const col = i % 15, row = Math.floor(i / 15), x = col * 25 + 10, y = row * 48 + (col % 2) * 24 + 4; return `<g transform="translate(${x} ${y}) rotate(${f((r() - 0.5) * 8)})">${line("M0 9C.5 4-.5 0 0-5M0 5C-3 4-4.500 2-4.500-.5M0 2.500C3 1.500 4.500-.5 4.500-3", "#c08a68", 0.55, 0.5)}<circle cy="-6" r="1.300" fill="#cf7f78" fill-opacity=".55"/><circle cx="-4.600" cy="-1.300" r=".9" fill="#cf7f78" fill-opacity=".5"/><circle cx="4.600" cy="-3.800" r=".9" fill="#cf7f78" fill-opacity=".5"/></g>`; }).join("")}`;
  const bricks = many(66, 11, (i, r) => { const row = Math.floor(i / 6), x = 172 + (i % 6) * 18 - (row % 2) * 9, y = 118 + row * 7; return `<path d="${box(x + 0.6, y + 0.6, 16.8, 5.8)}" fill="${mix("#6b3a35", "#8f4d3f", r())}" fill-opacity="${f(0.55 + r() * 0.35)}"/>`; }).join("");
  const surround = many(40, 17, (i, r) => { const left = i < 20, row = Math.floor((i % 20) / 2), k = i % 2, x = (left ? 150 : 274) + k * 11 - (row % 2) * 4, y = 108 + row * 8; const a = Math.max(x, left ? 150 : 274), b = Math.min(x + 11, left ? 170 : 294); return b - a > 2 ? `<path d="${box(a + 0.4, y + 0.4, b - a - 0.8, 7.2)}" fill="${mix("#c9806a", "#dba088", r())}" stroke="#8d4c40" stroke-width=".35"/>` : ""; }).join("");
  const flame = (x, y, h, w, seed) => { const r = rand(seed), l = [[x - w, y], [x - w * 1.05, y - h * 0.3], [x - w * 0.35, y - h * 0.62], [x + (r() - 0.5) * w, y - h], [x + w * 0.55, y - h * 0.55], [x + w, y - h * 0.24], [x + w * 0.9, y]]; return through(l) + "Z"; };
  const fire = `
    <path d="${box(172, 112, 100, 84)}" fill="${p.lin([0, 112, 0, 196], "#2b1522", "#43202a")}"/>${bricks}
    ${p.soft(222, 178, 66, 58, "#ff9a3c", 0.85)}
    <path d="${flame(208, 188, 34, 9, 3)}" fill="#f0702f" fill-opacity=".9"/><path d="${flame(224, 188, 48, 12, 5)}" fill="${p.lin([0, 140, 0, 188], "#ee6a2e", [0.5, "#ff9f3e"], "#ffc65a")}"/><path d="${flame(238, 188, 30, 8, 9)}" fill="#f58a35" fill-opacity=".95"/>
    <path d="${flame(212, 188, 20, 5, 4)}" fill="#ffc65a"/><path d="${flame(224, 188, 31, 7, 7)}" fill="${p.lin([0, 156, 0, 188], "#ffc04c", "#fff1b0")}"/><path d="${flame(237, 188, 17, 4.500, 8)}" fill="#ffd772"/>
    ${[[198, 190, 246, 184, 8], [204, 183, 250, 191, 7]].map(([a, b, c, d, w], i) => `${line(`M${a} ${b}L${c} ${d}`, "#2f1518", w + 1.200)}${line(`M${a} ${b}L${c} ${d}`, i ? "#7a452f" : "#613325", w)}${line(`M${a + 2} ${b - w * 0.3}L${c - 2} ${d - w * 0.3}`, "#d98a4e", 0.9, 0.9)}${line(`M${a + 6} ${b + 1}L${c - 14} ${d + 1}`, "#2f1518", 0.5, 0.7)}<ellipse cx="${a}" cy="${b}" rx="2" ry="${w / 2}" fill="#d9a06a" stroke="#4a231d" stroke-width=".5"/><ellipse cx="${a}" cy="${b}" rx=".9" ry="${w / 4}" fill="none" stroke="#8a5636" stroke-width=".4"/>`).join("")}
    ${many(9, 6, (i, r) => `<circle cx="${f(196 + r() * 54)}" cy="${f(134 + r() * 40)}" r="${f(0.4 + r() * 0.6)}" fill="#ffd98a" fill-opacity="${f(0.5 + r() * 0.5)}"/>`).join("")}
    ${line("M194 194V180M206 194V178M218 194V177.500M230 194V177.500M242 194V178M252 194V180M192 182C205 176.500 240 176.500 254 182M190 194H256", "#1d0f18", 1.300)}${line("M193.500 193V181M205.500 193V179M217.500 193V178.500M229.500 193V178.500M241.500 193V179", "#8b5a4c", 0.4, 0.8)}`;
  const mantel = `
    ${fill(box(150, 104, 21, 88), "#b9705c")}${fill(box(273, 104, 21, 88), "#b9705c")}${surround}
    <path d="M171 192V136C171 120 184 111 222 111S273 120 273 136V192H277V104H167V192Z" fill="${p.lin([160, 104, 290, 160], "#e0ab92", "#a85d4c")}" stroke="#7c3f36" stroke-width=".6"/>
    ${line(Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (1 + i / 10); return `M${f(222 + Math.cos(a) * 51)} ${f(136 + Math.sin(a) * 25)}L${f(222 + Math.cos(a) * 58)} ${f(136 + Math.sin(a) * 32)}`; }).join(""), "#7c3f36", 0.5, 0.7)}
    ${post(p, 143, 106, 9, 86, "#c58d5e")}${post(p, 292, 106, 9, 86, "#c58d5e")}
    ${fill("M136 105H310L304 112H142Z", "#4a1c2c", 0.35)}
    <path d="M130 90H316L320 98H126Z" fill="${p.lin([0, 90, 0, 98], "#d9a673", "#c08a5a")}" stroke="#6e4027" stroke-width=".6"/>${line("M140 92.500H250M160 95.500H306M133 96.500H190", "#8f5a38", 0.35, 0.6)}
    ${board(p, 126, 98, 194, 7.500, "#b67c4e", 4)}${line("M128 99.200H318", "#ffe2b4", 0.7, 0.8)}`;
  const boards = many(9, 21, (i, r) => { const a = 180 + (i - 4.5) * 34, b = 180 + (i - 4.5) * 84, c = 180 + (i - 3.5) * 34, d = 180 + (i - 3.5) * 84, tone = mix("#c98f5f", "#b87b4d", r()); return `<path d="M${f(a)} 191L${f(b)} 260H${f(d)}L${f(c)} 191Z" fill="${tone}"/>${line(`M${f(a)} 191L${f(b)} 260`, "#7a4a2e", 0.7, 0.75)}${line(many(3, i + 40, (k, q) => { const t = 0.2 + q() * 0.6, s = 0.15 + q() * 0.3, e = 0.55 + q() * 0.4; const at = (u) => `${f((a + (c - a) * t) * (1 - u) + (b + (d - b) * t) * u)} ${f(191 + 69 * u)}`; return `M${at(s)}L${at(e)}`; }).join(""), "#8d5a38", 0.45, 0.45)}`; }).join("");
  const rug = [[126, 24, "#b9506a"], [118, 21, "#f3d5c0"], [112, 19.500, "#c9607a"], [86, 14.500, "#f3d5c0"], [81, 13.500, "#a94663"], [50, 8, "#f3d5c0"], [46, 7.200, "#c9607a"]];
  const onRug = (rx, ry, n, make) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283; return make(160 + Math.cos(a) * rx, 232 + Math.sin(a) * ry, a); }).join("");
  return p.wrap(`
    ${paper}
    ${p.soft(324, 160, 120, 110, "#ffe6a6", 0.6)}${p.soft(222, 150, 130, 100, "#ffcf8e", 0.45)}
    ${fill("M0 0H360V260H0Z", p.rad([200, 130, 260], ["0", "#7a2f4a", 0], [0.6, "#7a2f4a", 0], [1, "#5b2346", 0.34]))}
    ${boards}<path d="${box(0, 191, 360, 9)}" fill="${p.lin([0, 191, 0, 200], ["0", "#5a2a26", 0.5], [1, "#5a2a26", 0])}"/>
    ${board(p, -2, 178, 146, 13, "#efdcc2", 9, { ring: false })}${board(p, 300, 178, 62, 13, "#efdcc2", 9, { ring: false })}${line("M0 181.500H143M301 181.500H360", "#c9a98a", 0.5, 0.8)}
    ${fire}${mantel}
    <path d="M148 192H300L306 200H142Z" fill="${p.lin([0, 192, 0, 200], "#cf9484", "#a9685a")}" stroke="#7c3f36" stroke-width=".6"/>${line("M170 192l-3 8M196 192l-1.500 8M222 192V200M248 192l1.500 8M274 192l3 8", "#7c3f36", 0.45, 0.6)}
    ${p.soft(222, 212, 96, 26, "#ffb35a", 0.5)}
    ${fill("M32 234C32 219 88 208.500 162 208.500S292 220 290 235 232 259.500 160 259.500 32 249 32 234Z", "#4a1c2c", 0.28)}
    ${onRug(128, 24.500, 90, (x, y, a) => line(`M${f(x)} ${f(y)}l${f(Math.cos(a) * 5)} ${f(Math.sin(a) * 2.2 + 0.8)}`, "#f1dcc4", 0.8, 0.95))}
    ${rug.map(([rx, ry, c]) => `<ellipse cx="160" cy="232" rx="${rx}" ry="${ry}" fill="${c}"/>`).join("")}
    ${onRug(115, 20.300, 64, (x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="1" fill="#b9506a"/>`)}${onRug(99, 17, 30, (x, y, a) => `<path d="M-3.400 0Q0-1.700 3.400 0 0 1.700-3.400 0Z" transform="translate(${f(x)} ${f(y)}) scale(1 .7)" fill="${Math.round(a * 4.77) % 2 ? "#f6c79c" : "#f3d5c0"}"/>`)}${onRug(65, 10.800, 22, (x, y) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="2.200" ry="1" fill="#f0a98e"/>`)}
    ${[[122, 22], [104, 18], [92, 15.500], [70, 11.800], [58, 9.500], [34, 5.200], [20, 3]].map(([rx, ry]) => `<ellipse cx="160" cy="232" rx="${rx}" ry="${ry}" fill="none" stroke="#7a2745" stroke-width=".5" stroke-dasharray="1.600 1.300" stroke-opacity=".38"/>`).join("")}
    ${p.soft(214, 219, 70, 13, "#ffd08a", 0.4)}
    ${p.under(258, 231, 34, 5, 0.6)}${line("M243 201 239 230M273 201 277 230M250 200 248 224M267 200 269 224", "#5a2f1d", 3.800)}${line("M243 201 239 230M273 201 277 230", "#c08a58", 2.500)}${line("M250 200 248 224M267 200 269 224", "#8a5a38", 2.500)}${line("M242.500 202 238.600 229M272.500 202 276.300 229", "#f0c793", 0.6, 0.8)}${line("M241.500 217H274.500", "#a06f45", 1.600)}
    <path d="M230 197.500V201.500C230 207 286 207 286 201.500V197.500Z" fill="${p.lin([230, 0, 286, 0], "#dba874", [0.4, "#bb8351"], "#7e4d2f")}" stroke="#5a2f1d" stroke-width=".7"/><ellipse cx="258" cy="197.500" rx="28" ry="6" fill="${p.lin([232, 192, 284, 203], "#ecc08c", "#c38d5b")}" stroke="#5a2f1d" stroke-width=".7"/>${line("M238 196C248 193.500 268 193.500 278 196M242 199C252 201 266 201 275 199M250 197.200H266", "#94603b", 0.4, 0.7)}
    ${p.under(326, 238, 36, 5, 0.6)}${post(p, 299, 196, 4.500, 42, wood)}${post(p, 349, 196, 4.500, 42, wood)}${board(p, 301, 199, 50, 14, "#b87f50", 12)}<circle cx="326" cy="206" r="1.900" fill="#e9b85a" stroke="#6b4413" stroke-width=".5"/>
    <path d="M298 187.500H354L359 195.500H293Z" fill="${p.lin([293, 188, 359, 196], "#f0c793", [0.5, "#d9a570"], "#b67c4c")}" stroke="#5a2f1d" stroke-width=".6"/>${board(p, 293, 195.500, 66, 4.500, "#c08a58", 7, { ring: false })}${line("M303 190H340M310 192.500H352", "#94603b", 0.35, 0.6)}${p.soft(325, 191.500, 24, 4, "#fff0b8", 0.6)}
    ${p.under(30, 233, 24, 4, 0.4)}`);
}

// ---------------------------------------------------------------- the herb garden, in the morning
// From the back to the front: sky, two rows of hills in the haze with a house, hedges, a painted picket fence with roses behind it,
// a bed of dark earth where the pots stand on flat stones, and the lawn.
function garden() {
  const p = pen("g"), paint = "#fbf3e6";
  const tree = (x, y, s, c, seed) => put(x, y, `${line("M0 4V-8", "#8a6a52", 2)}${blobs(c, seed)}`, { s });
  function blobs(c, seed) { return many(7, seed, (i, r) => { const a = i * 0.9, x = Math.cos(a) * 5 * (i ? 1 : 0), y = -15 + Math.sin(a) * 5 * (i ? 1 : 0); return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(4.5 + r() * 2)}" fill="${i % 3 ? c : pale(c, 0.25)}"/>`; }).join("") + many(9, seed + 2, (i, r) => `<path d="M${f(-7 + r() * 13)} ${f(-21 + r() * 12)}q1.500-1.500 3 0" fill="none" stroke="${deep(c, 0.3)}" stroke-width=".5" stroke-opacity=".6"/>`).join(""); }
  const leafy = (x, y, w, h, c, seed, n = 26) => many(n, seed, (i, r) => { const px = x + r() * w, py = y - Math.sin(((px - x) / w) * Math.PI) * h * (0.35 + r() * 0.65), a = (r() - 0.5) * 120; return `<path d="M0 0C-2.600-2-2.400-5.500 0-7.500 2.400-5.500 2.600-2 0 0Z" transform="translate(${f(px)} ${f(py)}) rotate(${f(a)})" fill="${mix(c, i % 3 ? "#ffffff" : "#1f4f3a", r() * 0.22)}"/>`; }).join("");
  const rose = (x, y, r, c) => `<g transform="translate(${f(x)} ${f(y)})"><circle r="${r}" fill="${c}"/><circle cx="${f(-r * 0.2)}" cy="${f(-r * 0.25)}" r="${f(r * 0.72)}" fill="${pale(c, 0.25)}"/><path d="M${f(-r * 0.5)} ${f(-r * 0.1)}C${f(-r * 0.4)} ${f(-r * 0.8)} ${f(r * 0.5)} ${f(-r * 0.7)} ${f(r * 0.3)} 0S${f(-r * 0.4)} ${f(r * 0.3)} ${f(-r * 0.1)} ${f(-r * 0.2)}" fill="none" stroke="${deep(c, 0.4)}" stroke-width=".5"/></g>`;
  const pickets = Array.from({ length: 16 }, (_, i) => {
    const x = i * 24 - 7, d = `M${x} 186V134.500C${x} 133 ${x + 6} 126 ${x + 8} 126S${x + 16} 133 ${x + 16} 134.500V186Z`;
    return `${fill(d, "#2f5a48", 0.22, 'transform="translate(2.200 1.200)"')}<path d="${d}" fill="${p.lin([x, 0, x + 16, 0], "#fffdf7", [0.6, paint], "#dfd6cf")}" stroke="#9b8d92" stroke-width=".7" stroke-linejoin="round"/>${line(`M${x + 4} 138V${150 + (i * 7) % 14}M${x + 11} ${152 + (i * 5) % 9}V180M${x + 8} 131V${136 + (i * 3) % 8}`, "#cfc3bd", 0.5, 0.9)}<circle cx="${x + 8}" cy="149" r=".8" fill="#a99ca0"/><circle cx="${x + 8}" cy="170.500" r=".8" fill="#a99ca0"/>`;
  }).join("");
  const rail = (y) => `<path d="${box(-2, y, 364, 7)}" fill="${p.lin([0, y, 0, y + 7], "#fffdf7", [0.6, "#efe6dc"], "#cfc4c0")}" stroke="#9b8d92" stroke-width=".6"/>${line(`M10 ${y + 2.5}H90M130 ${y + 4.5}H230M250 ${y + 2.8}H340`, "#cfc3bd", 0.45, 0.9)}`;
  const tuft = (x, y, s, c, r) => put(x, y, [-3.4, -1.6, 0, 1.7, 3.3].map((k, i) => fill(taper([[k * 0.4, 0], [k * 0.7, -4 - r() * 2], [k * (1 + r() * 0.5), -7 - r() * 4]], 1.3, 0.1), i % 2 ? pale(c, 0.22) : deep(c, 0.18))).join(""), { s });
  const lavender = (x, y, n, seed) => many(n, seed, (i, r) => { const a = (i - (n - 1) / 2) * 7 + (r() - 0.5) * 6, l = 17 + r() * 8; return `<g transform="translate(${f(x + (i - n / 2) * 1.6)} ${y}) rotate(${f(a)})">${line(`M0 0V${f(-l)}`, "#6f9a67", 0.7)}${Array.from({ length: 5 }, (_, k) => `<ellipse cx="${k % 2 ? 0.8 : -0.8}" cy="${f(-l - k * 1.7)}" rx="1.300" ry="1.100" fill="${k % 2 ? "#a58ad6" : "#8a6dc2"}"/>`).join("")}</g>`; }).join("");
  const label = (x, y, a) => put(x, y, `${line("M0 10V0", "#a87a4c", 1.600)}<path d="M-6.500-5.500H6.500V1H-6.500Z" fill="#f4dfba" stroke="#8a5f38" stroke-width=".6"/>${line("M-4-3.500H4M-4-1.300H1.500", "#a07a56", 0.6)}`, { r: a });
  return p.wrap(`
    <path d="${box(0, 0, 360, 190)}" fill="${p.lin([0, 0, 0, 150], "#8cc4f0", [0.55, "#c9e5f6"], "#fdf0d8")}"/>${p.soft(312, 40, 170, 150, "#fff1b4", 0.75)}
    ${[[20, 92, 44, 6], [150, 60, 50, 5], [250, 74, 60, 5]].map(([x, y, w, h]) => p.soft(x + w / 2, y, w, h * 1.6, "#ffffff", 0.7)).join("")}
    <path d="M0 112C34 94 74 90 112 104S190 92 226 98 312 86 360 102V190H0Z" fill="${p.lin([0, 90, 0, 150], "#b9d8c8", "#cfe5c0")}"/>${[[30, 104], [44, 101], [180, 102], [330, 98], [342, 100]].map(([x, y], i) => tree(x, y, 0.5, "#9cc4ae", i + 3)).join("")}
    <path d="M0 130C50 108 110 118 160 126S270 104 360 122V190H0Z" fill="${p.lin([0, 108, 0, 170], "#b4d99c", "#93c47e")}"/>${line(Array.from({ length: 9 }, (_, i) => `M${205 + i * 14} ${f(122 - Math.sin(i / 2.6) * 5)}Q${200 + i * 17} 140 ${190 + i * 22} 166`).join(""), "#7fb06d", 0.9, 0.55)}
    ${p.soft(282, 126, 34, 5, "#4b7a55", 0.4)}<path d="M264 124V108L282 97 300 108V124Z" fill="${p.lin([264, 0, 300, 0], "#fff6e6", "#ecd3b8")}" stroke="#9c7a64" stroke-width=".6"/><path d="M260 109.500 282 95.500 304 109.500 300.500 111 282 99.500 263.500 111Z" fill="#cf7a62" stroke="#8a4636" stroke-width=".6"/><path d="M292 97V89H297V101Z" fill="#c98a74" stroke="#8a4636" stroke-width=".5"/>${line("M294.500 86C291 81 298 78 294 72 292 69 295 66 294 63", "#ffffff", 2.600, 0.6)}<path d="M278 124V114.500H286V124Z" fill="#a8694e" stroke="#7a4634" stroke-width=".5"/><path d="M268 111.500H274V117H268ZM290 111.500H296V117H290Z" fill="#ffe7a0" stroke="#9c7a64" stroke-width=".5"/>${line("M271 111.500V117M293 111.500V117M264 121C280 122 290 121.500 300 121", "#9c7a64", 0.4)}
    ${tree(322, 124, 1, "#7fb574", 5)}${tree(236, 122, 0.9, "#8abd7c", 8)}${tree(252, 126, 0.7, "#77ab70", 9)}${tree(16, 128, 1.1, "#7fb574", 11)}${tree(92, 122, 0.8, "#8abd7c", 13)}
    ${line("M148 186V116", "#6f4a30", 5.200)}${line("M148 186V116", "#a87548", 3.900)}${line("M147 184V118", "#d9a873", 0.8, 0.8)}<path d="M134 118H162V98H134Z" fill="${p.lin([134, 0, 162, 0], "#f8d9e0", [0.5, "#eeb6c4"], "#c98798")}" stroke="#8a4a5e" stroke-width=".7"/>${line("M134 104.500H162M134 111H162", "#c98798", 0.5)}<circle cx="148" cy="107.500" r="4.200" fill="#4a2533" stroke="#8a4a5e" stroke-width=".7"/>${line("M148 114.500v4", "#8a5f38", 1.500)}<path d="M129 100 135 89H161L167 100Z" fill="${p.lin([0, 89, 0, 100], "#8fb8c9", "#5f8ba0")}" stroke="#3f6172" stroke-width=".7" stroke-linejoin="round"/>${line("M132 96.500H164M134 93H162M141 89 138.500 93M150 89V93M158 89 159.500 93M136 93 134 96.500M145.500 93 145 96.500M155 93 156 96.500M163 97 165 100M151 96.500V100M140 96.500 139 100", "#3f6172", 0.4, 0.8)}
    ${leafy(-14, 186, 110, 66, "#6fa866", 31, 74)}${leafy(262, 186, 120, 62, "#6fa866", 33, 74)}${leafy(170, 184, 90, 40, "#7fb574", 35, 36)}
    ${[[8, 134, 4.6, "#f0a0b4"], [24, 126, 4, "#f7c3cd"], [40, 122, 4.800, "#ee8fa8"], [62, 128, 4, "#f7c3cd"], [80, 146, 4.200, "#f0a0b4"], [290, 130, 4.400, "#f9d9a0"], [306, 124, 4.800, "#f6c987"], [326, 126, 4.200, "#f9d9a0"], [346, 134, 4.600, "#f6c987"], [206, 150, 3.600, "#fff"], [226, 148, 3.800, "#fbe3ea"]].map((one) => rose(...one)).join("")}
    ${rail(145)}${rail(167)}${pickets}
    <path d="M0 184C60 178 130 182 190 180S310 183 360 179V260H0Z" fill="${p.lin([0, 180, 0, 260], "#8fc873", [0.4, "#7cbb68"], "#5f9f58")}"/>
    ${fill("M0 186C60 180 130 184 190 182S310 185 360 181V188C310 191 240 188 190 188S60 186 0 192Z", "#2f5a3a", 0.25)}
    <path d="${round([[-12, 214], [40, 203], [110, 205], [190, 201], [270, 199], [372, 206], [372, 246], [180, 250], [-12, 250]])}" fill="${p.lin([0, 200, 0, 240], "#8a5c42", [0.5, "#74492f"], "#5c3626")}"/>
    ${many(80, 41, (i, r) => { const x = r() * 360, y = 208 + r() * 23; return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(0.8 + r() * 1.6)}" ry="${f(0.5 + r() * 0.7)}" fill="${r() > 0.5 ? "#a5765a" : "#4d2c20"}" fill-opacity=".7"/>`; }).join("")}
    <path d="M-4 240C40 236 80 235.500 100 236S180 238 226 235 300 238 366 234V264H-4Z" fill="${p.lin([0, 234, 0, 260], "#86c26f", "#5c9d56")}"/>${line("M-4 240C40 236 80 235.500 100 236S180 238 226 235 300 238 366 234", "#b5dc96", 1.400, 0.9)}${line("M-4 239C40 235 80 234.500 100 235S180 237 226 234 300 237 366 233", "#3f2418", 0.7, 0.5)}
    ${lavender(12, 212, 7, 3)}${lavender(78, 209, 6, 5)}${lavender(136, 210, 6, 9)}${lavender(290, 209, 6, 12)}${lavender(346, 211, 7, 15)}${label(188, 214, -6)}${label(286, 222, 5)}
    ${[[50, 228, 24], [104, 233, 20], [168, 231, 25], [314, 230, 23]].map(([x, y, w], i) => `${fill(blob(x + 1, y + 2.5, w + 1.5, 5.600, i + 3, 0.06), "#3a2018", 0.4)}<path d="${blob(x, y, w, 5, i + 3, 0.06)}" fill="${p.lin([x - w, y - 4, x + w, y + 4], "#e9e0d8", [0.6, "#cbbfbb"], "#a3969a")}" stroke="#7a6c74" stroke-width=".6"/>${line(`M${x - w * 0.6} ${y - 1}q${f(w * 0.3)}-1.500 ${f(w * 0.6)}-.5M${x + w * 0.2} ${y + 2}h${f(w * 0.4)}`, "#94878c", 0.45, 0.8)}`).join("")}
    ${many(46, 47, (i, r) => { const x = r() * 360, y = 241 + r() * 20; return tuft(x, y, 0.5 + r() * 0.4, "#6db05e", r); }).join("")}${many(16, 51, (i, r) => { const x = r() * 356, y = 244 + r() * 13; return `<g transform="translate(${f(x)} ${f(y)})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cy="-1.200" rx=".8" ry="1.200" transform="rotate(${a})" fill="#fffaf0"/>`).join("")}<circle r=".7" fill="#f6bd3c"/></g>`; }).join("")}
    ${p.soft(312, 60, 230, 200, "#fff3c0", 0.22)}`);
}

// ---------------------------------------------------------------- the market, at night
// Under a violet sky a town with lit windows; two stalls of planks with striped awnings and warm light inside, a rope of lanterns
// over them, and wet cobbles in front that carry the light.
function market() {
  const p = pen("m"), wood = "#b57f52";
  const house = (x, w, top, c, seed) => { const r = rand(seed), roof = 9 + r() * 8; return `<path d="M${x} 200V${top}H${x + w}V200Z" fill="${c}"/><path d="M${x - 2} ${top + 1}L${f(x + w / 2)} ${f(top - roof)}L${x + w + 2} ${top + 1}Z" fill="${deep(c, 0.3)}"/>${Array.from({ length: Math.floor(w / 9) * 9 }, (_, i) => { const n = Math.floor(w / 9), wx = x + 3 + (i % n) * ((w - 4) / n), wy = top + 5 + Math.floor(i / n) * 11, on = r() > 0.42; return `<path d="${box(wx, wy, 4, 5.500)}" fill="${on ? "#ffd98a" : deep(c, 0.25)}" fill-opacity="${on ? 0.92 : 0.7}"/>${on ? line(`M${f(wx + 2)} ${f(wy)}v5.500`, deep(c, 0.2), 0.4, 0.8) : ""}`; }).join("")}`; };
  const stall = (x, c, seed) => {
    const awning = Array.from({ length: 11 }, (_, i) => { const w = 14.6, a = x - 3 + i * w, b = a + w, top = (v) => x + 77 + (v - x - 77) * 0.93, tone = i % 2 ? "#fff4e2" : c; return `<path d="M${f(top(a))} 95H${f(top(b))}L${f(b)} 113C${f(b)} 121 ${f(a)} 121 ${f(a)} 113Z" fill="${p.lin([0, 95, 0, 120], pale(tone, 0.2), [0.45, tone], deep(tone, 0.26))}" stroke="${deep(c, 0.55)}" stroke-width=".7" stroke-linejoin="round"/>${line(`M${f(a + 1)} 113.500H${f(b - 1)}`, deep(tone, 0.4), 0.5, 0.6)}${line(`M${f(a + 2)} 116.500q${f(w / 2 - 2)} 3.500 ${f(w - 4)} 0`, i % 2 ? c : "#fff4e2", 0.6, 0.9)}`; }).join("");
    return `
    <path d="${box(x + 4, 104, 146, 46)}" fill="${p.lin([0, 108, 0, 150], "#5b2c4c", [0.5, "#8a4650"], "#c27a58")}"/>
    ${p.soft(x + 40, 118, 58, 40, "#ffcf7e", 0.75)}${p.soft(x + 114, 118, 58, 40, "#ffcf7e", 0.75)}
    ${line(`M${x + 12} 131H${x + 142}`, "#5b2c3c", 2.200, 0.6)}${many(15, seed, (i, r) => { const bx = x + 14 + i * 8.700, h = 6 + r() * 4, one = ["#a8585a", "#b98a58", "#7a5a80", "#8a7a5a"][Math.floor(r() * 4)]; return `<path d="M${f(bx)} 130V${f(130 - h)}C${f(bx)} ${f(128 - h)} ${f(bx + 5)} ${f(128 - h)} ${f(bx + 5)} ${f(130 - h)}V130Z" fill="${one}" fill-opacity=".62"/>`; }).join("")}
    ${[34, 77, 120].map((k) => `${line(`M${x + k} 108v6`, "#3a1c30", 0.6)}<circle cx="${x + k}" cy="116.500" r="2.500" fill="#fff6d0"/>${p.soft(x + k, 116.500, 13, 13, "#ffe9a8", 0.75)}`).join("")}
    ${post(p, x + 3, 104, 5.500, 96, wood)}${post(p, x + 145.500, 104, 5.500, 96, wood)}
    ${fill(box(x + 2, 119, 150, 5), "#3a1430", 0.22)}${awning}
    <path d="M${x + 4} 140.500H${x + 150}L${x + 157} 149H${x - 3}Z" fill="${p.lin([0, 140, 0, 149], "#e2b17c", "#d29c66")}" stroke="#6e4027" stroke-width=".6"/>${line(`M${x + 14} 143H${x + 90}M${x + 50} 146H${x + 140}M${x + 4} 147.500H${x + 40}`, "#9c6a42", 0.4, 0.6)}${p.soft(x + 77, 144, 70, 5, "#fff0b8", 0.6)}
    ${board(p, x - 3, 149, 160, 5.500, "#c48e5c", seed, { ring: false })}
    ${[0, 1, 2].map((k) => board(p, x + 1, 154.500 + k * 15.200, 152, 15.200, mix(wood, "#8f5a3c", k * 0.16 + (seed % 3) * 0.05), seed + k)).join("")}${fill(box(x + 1, 154.500, 152, 7), "#4a1c2c", 0.3)}
    ${line(`M${x + 1} 155Q${x + 20} 169 ${x + 39} 155Q${x + 58} 169 ${x + 77} 155Q${x + 96} 169 ${x + 115} 155Q${x + 134} 169 ${x + 153} 155`, "#4a7a55", 1.700)}${many(44, seed + 8, (i, r) => { const t = (i + 0.5) / 11, k = t % 1, gx = x + 1 + Math.floor(t) * 38 + k * 38, gy = 155 + 14 * 2 * k * (1 - k); return `<path d="M0 0C-1.600-1.200-1.500-3.200 0-4.500 1.500-3.200 1.600-1.200 0 0Z" transform="translate(${f(gx)} ${f(gy)}) rotate(${f(70 + r() * 220)})" fill="${i % 3 ? "#6fa866" : "#8cc07c"}"/>`; }).join("")}
    ${[39, 77, 115].map((k) => `<circle cx="${x + k}" cy="155.500" r="2.200" fill="${c}" stroke="${deep(c, 0.55)}" stroke-width=".4"/><circle cx="${x + k - 0.6}" cy="154.900" r=".7" fill="#fff" fill-opacity=".8"/>`).join("")}
    ${put(x + 77, 180, `<path d="M-26-9.500H26V9.500H-26Z" fill="${p.lin([0, -9, 0, 9], "#f6dcb2", "#e0b984")}" stroke="#7a4a2e" stroke-width=".7"/>${line("M-23.500-7H23.500V7H-23.500Z", c, 0.6)}${seed === 4 ? `<path d="M-14 3.500C-15-2-11-3.500-9.500-2-9-5-3-5-2.500-2 0-3.500 2-1 1 3.500Z" fill="#f28fae" stroke="#8a3c58" stroke-width=".5"/><path d="M-13 3.500H0L-1.500 7H-11.500Z" fill="#c58a5a" stroke="#6e4027" stroke-width=".5"/>` : `<path d="M-14-2.500H-2C-2 3-4 5.500-8 5.500S-14 3-14-2.500Z" fill="#7fb0e0" stroke="#3a5f8a" stroke-width=".5"/><path d="M-2-1C1.500-2 1.500 2.500-3 2.500" fill="none" stroke="#3a5f8a" stroke-width="1"/>`}${line("M6-3.500H20M6 0H20M6 3.500H15", "#9c6a42", 0.9, 0.7)}`)}`;
  };
  const cobbles = [];
  for (let row = 0, y = 201; y < 262; row++) { const h = 5 + row * 1.5, r = rand(row + 60), w = 11 + row * 3.200; for (let x = -w * r(); x < 366; x += w) { const c = mix("#8d79ae", "#6d5b94", r()), warm = Math.max(0, 1 - y / 250) * 1.6; cobbles.push(`<path d="${blob(x + w / 2, y + h / 2, w * 0.47, h * 0.43, row * 40 + Math.round(x + 40), 0.05, 7)}" fill="${mix(c, "#f3b47e", Math.min(0.34, warm * (0.6 + r() * 0.6)))}"/>${line(`M${f(x + w * 0.22)} ${f(y + h * 0.3)}Q${f(x + w * 0.45)} ${f(y + h * 0.1)} ${f(x + w * 0.7)} ${f(y + h * 0.24)}`, "#e3d3f3", 0.5, 0.45)}`); } y += h; }
  return p.wrap(`
    <path d="${box(0, 0, 360, 200)}" fill="${p.lin([0, 0, 0, 150], "#3b3578", [0.45, "#7560a8"], [0.8, "#c88ab0"], "#f2aea0")}"/>
    ${many(46, 71, (i, r) => `<circle cx="${f(r() * 360)}" cy="${f(r() ** 1.4 * 74)}" r="${f(0.35 + r() * 0.6)}" fill="#fff" fill-opacity="${f(0.4 + r() * 0.6)}"/>`).join("")}${p.soft(120, 40, 120, 12, "#c9a4dc", 0.35)}${p.soft(260, 62, 110, 9, "#e9b5cc", 0.4)}
    ${[[-6, 34, 92], [30, 26, 84], [60, 30, 96], [96, 24, 78], [122, 32, 90], [160, 26, 82], [192, 34, 94], [230, 26, 80], [262, 30, 90], [298, 28, 84], [330, 38, 94]].map(([x, w, top], i) => house(x, w, top, mix("#7a63a6", "#8f6fa8", (i % 4) / 3), i + 80)).join("")}
    <path d="M104 78 108 58 112 78Z" fill="#5b4488"/><circle cx="108" cy="57" r="1" fill="#ffd98a"/>${p.soft(180, 104, 200, 30, "#f6b8a8", 0.4)}
    ${p.soft(180, 190, 220, 60, "#f0a894", 0.5)}<path d="${box(0, 196, 360, 64)}" fill="#57477c"/>${cobbles.join("")}
    ${stall(14, "#2f9484", 4)}${stall(192, "#d43f5e", 7)}
    ${fill("M6 200H176V207H2ZM184 200H352V207H180Z", "#2f1d4a", 0.42)}${p.soft(90, 214, 84, 12, "#ffcf7e", 0.42)}${p.soft(268, 214, 84, 12, "#ffcf7e", 0.42)}${p.soft(178, 246, 70, 8, "#ffc98a", 0.22)}
    ${line("M-4 36Q180 84 364 36", "#2d1c3c", 1.500)}${line("M-4 35.600Q180 83.600 364 35.600", "#a88ab8", 0.5, 0.8)}${[[86, 56.500], [150, 59.800], [214, 59.800], [276, 56]].map(([x, y]) => `<circle cx="${x}" cy="${y + 2}" r="1.500" fill="#fff0b8"/>${p.soft(x, y + 2, 7, 7, "#ffe49a", 0.8)}`).join("")}
    ${p.under(337, 214, 24, 4, 0.6, "#2f1d4a")}${board(p, 319, 197, 36, 16, "#a8714a", 15)}<path d="M321 192.500H353L356 197.500H318Z" fill="#4a2630"/>${many(12, 91, (i, r) => { const ax = 322 + (i % 6) * 5.700 + r() * 2, ay = 195.500 - Math.floor(i / 6) * 2.800, c = i % 4 === 2 ? "#a9bf5a" : "#d3505a"; return `<circle cx="${f(ax)}" cy="${f(ay)}" r="3.100" fill="${c}" stroke="${deep(c, 0.5)}" stroke-width=".45"/><circle cx="${f(ax - 0.9)}" cy="${f(ay - 1)}" r=".7" fill="#fff" fill-opacity=".75"/>`; }).join("")}${line("M319 205H355", "#5a2f1d", 0.6)}
    ${p.soft(178, 160, 250, 60, "#ffb98a", 0.12)}`);
}

// ---------------------------------------------------------------- the tea party, in the afternoon
// A papered wall over white panels with the window's light lying across it, two chairs drawn up to a table; on it a checked linen
// cloth with a lace edge, a cake stand in the middle, a gift.
function tea() {
  const p = pen("t"), wall = "#fbd3b8";
  const chair = (x) => `
    <path d="M${x - 25} 166V124C${x - 25} 106 ${x - 14} 98 ${x} 98S${x + 25} 106 ${x + 25} 124V166H${x + 19}V125C${x + 19} 111 ${x + 11} 104 ${x} 104S${x - 19} 111 ${x - 19} 125V166Z" fill="${p.lin([x - 25, 100, x + 25, 160], "#f6e3d6", [0.5, "#e2c2b2"], "#c39a8e")}" stroke="#9a6c62" stroke-width=".8" stroke-linejoin="round"/>
    ${line(`M${x - 10} 107V166M${x} 104.500V166M${x + 10} 107V166`, "#9a6c62", 3.300)}${line(`M${x - 10} 107V166M${x} 104.500V166M${x + 10} 107V166`, "#e6c8b8", 2.100)}${line(`M${x - 22.500} 126C${x - 22.500} 110 ${x - 13} 101 ${x} 100.500`, "#fff", 0.8, 0.8)}
    <path d="M${x - 19} 128C${x - 8} 131 ${x + 8} 131 ${x + 19} 128V133C${x + 8} 136 ${x - 8} 136 ${x - 19} 133Z" fill="#ddb9a8" stroke="#9a6c62" stroke-width=".6"/>`;
  const cloth = "M-4 161H364V264H-4Z";
  const check = `${Array.from({ length: 13 }, (_, i) => { const a = 180 + (i - 6.5) * 33 + 5, b = 180 + (i - 6.5) * 46 + 7; return `<path d="M${f(a)} 161L${f(b)} 262H${f(b + 21)}L${f(a + 15)} 161Z" fill="#ef9fae" fill-opacity=".4"/>`; }).join("")}${[[166, 7], [181, 9], [200, 11.500], [223, 14], [250, 16]].map(([y, h]) => fill(box(-4, y, 368, h), "#ef9fae", 0.4)).join("")}`;
  const weave = line(`${Array.from({ length: 44 }, (_, i) => `M-4 ${f(163 + i * 2.300)}H364`).join("")}`, "#fff", 0.35, 0.5);
  return p.wrap(`
    <path d="${box(0, 0, 360, 170)}" fill="${p.lin([0, 0, 360, 170], "#fde0c4", [0.5, wall], "#f0b99e")}"/>
    ${many(35, 9, (i, r) => { const row = Math.floor(i / 9), x = (i % 9) * 44 + (row % 2) * 22 - 4, y = 30 + row * 27; return `<g transform="translate(${x} ${y}) rotate(${f((r() - 0.5) * 10)})">${line("M0 9C1 4-1 0 0-5M0 5C-4 4.500-5.500 2-5-1M0 2C4 1.500 5.500-1 5-4", "#d98f74", 0.7, 0.4)}<circle cy="-7" r="2.300" fill="#ee9a8c" fill-opacity=".42"/><circle cy="-7" r=".9" fill="#fff0d0" fill-opacity=".7"/>${[[-5, -2, -50], [5, -5, 50], [-3, 4, -70]].map(([a, b, c]) => `<path d="M0 0C-1.500-1.300-1.400-3 0-4.300 1.400-3 1.500-1.300 0 0Z" transform="translate(${a} ${b}) rotate(${c})" fill="#b9a878" fill-opacity=".45"/>`).join("")}</g>`; }).join("")}
    <g ${p.clip("M0 0H360V170H0Z")}>${fill("M96 0H150L236 128H168ZM158 0H212L322 128H254Z", "#fff6d4", 0.42)}</g>
    <path d="${box(-2, 122, 364, 48)}" fill="${p.lin([0, 122, 0, 170], "#fff8ee", [0.4, "#f6e6da"], "#e3c8ba")}"/>${board(p, -2, 119, 364, 5, "#f7e6d6", 3, { ring: false })}${Array.from({ length: 9 }, (_, i) => `${line(`M${i * 44 - 14} 168V131H${i * 44 + 22}V168`, "#cfae9e", 0.8, 0.8)}${line(`M${i * 44 - 12.800} 168V132.200H${i * 44 + 21}`, "#fff", 0.7, 0.9)}`).join("")}
    ${chair(100)}${chair(260)}
    ${fill(box(0, 154, 360, 7), "#6b2f3a", 0.16)}
    ${line("M-2 15C10 18.500 20 20 30 20.500 62 24.500 100 25 128 23.500 146 22 164 18.500 181 15.500 198 19 214 21.500 230 22.500 266 27.500 300 28.500 330 28.500 342 28 352 26.500 362 24", "#7f1d38", 2.800)}${line("M-2 15C10 18.500 20 20 30 20.500 62 24.500 100 25 128 23.500 146 22 164 18.500 181 15.500 198 19 214 21.500 230 22.500 266 27.500 300 28.500 330 28.500 342 28 352 26.500 362 24", "#dc4a66", 1.900)}${line("M-2 14.600C10 18.100 20 19.600 30 20.100 62 24.100 100 24.600 128 23.100 146 21.600 164 18.100 181 15.100 198 18.600 214 21.100 230 22.100 266 27.100 300 28.100 330 28.100 342 27.600 352 26.100 362 23.600", "#ffc2c8", 0.5, 0.9)}<circle cx="181" cy="14.500" r="2.400" fill="${p.rad([180, 13.500, 3.500], "#fff3c4", [0.5, "#edb94f"], "#a06a1c")}" stroke="#7a4c10" stroke-width=".5"/>
    <path d="${cloth}" fill="${p.lin([0, 161, 0, 260], "#fffdf8", [0.5, "#fff6ee"], "#f3ddd4")}"/>${check}${weave}
    ${fill("M0 161H360V164H0Z", "#fff", 0.8)}${line("M-4 161H364", "#b07a7a", 0.8)}
    ${fill("M296 161C300 196 290 230 300 262H330C318 232 322 196 312 161Z", p.lin([292, 0, 326, 0], ["0", "#b5677a", 0], [0.5, "#b5677a", 0.16], [1, "#b5677a", 0]))}${fill("M20 161C16 196 26 230 14 262H-6V161Z", p.lin([-6, 0, 24, 0], ["0", "#b5677a", 0.2], [1, "#b5677a", 0]))}
    <path d="M-4 252${Array.from({ length: 25 }, () => "q7.500 8 15 0").join("")}V264H-4Z" fill="#fffdf8"/>${line(`M-4 252${Array.from({ length: 25 }, () => "q7.500 8 15 0").join("")}`, "#d9a3a8", 0.7)}${Array.from({ length: 25 }, (_, i) => `<circle cx="${i * 15 + 3.500}" cy="251.500" r="1.300" fill="none" stroke="#d9a3a8" stroke-width=".6"/><circle cx="${i * 15 - 0.5}" cy="248.700" r=".7" fill="#d9a3a8" fill-opacity=".7"/><circle cx="${i * 15 + 7.500}" cy="248.700" r=".7" fill="#d9a3a8" fill-opacity=".7"/>`).join("")}${line("M-4 246H364", "#d9a3a8", 0.5, 0.8)}
    ${p.under(182, 176, 62, 7, 0.45, "#8a3c4a")}<path d="M171 160H189L187 170C190 174 196 175.500 200 177H160C164 175.500 170 174 173 170Z" fill="${p.lin([160, 0, 200, 0], "#fff", [0.4, "#e3eefb"], "#a9bfe0")}" stroke="#6a80a8" stroke-width=".7"/><path d="M126 153C126 161 150 164.500 180 164.500S234 161 234 153Z" fill="${p.lin([126, 0, 234, 0], "#fff", [0.5, "#dbe8f8"], "#a3badd")}" stroke="#6a80a8" stroke-width=".7"/><ellipse cx="180" cy="153" rx="54" ry="7.500" fill="${p.lin([128, 146, 232, 160], "#fff", [0.6, "#eef4fc"], "#c6d6ee")}" stroke="#6a80a8" stroke-width=".7"/><ellipse cx="180" cy="153" rx="48" ry="5.900" fill="none" stroke="#7fa8e0" stroke-width=".9"/><ellipse cx="180" cy="153" rx="45" ry="5.300" fill="none" stroke="#e9b04a" stroke-width=".5"/>${line("M130 157.500C142 161.500 160 163 176 163", "#fff", 0.9, 0.9)}${p.soft(182, 154, 34, 4.500, "#5a4a7a", 0.4)}
    ${[[48, 163, 22], [104, 163.500, 26], [256, 163.500, 26], [312, 163, 22]].map(([x, y, w]) => p.under(x + 2, y + 1, w, 4, 0.3, "#8a3c4a")).join("")}
    <ellipse cx="146" cy="211" rx="39" ry="11.500" fill="#8a3c4a" fill-opacity=".2"/><ellipse cx="145" cy="208" rx="38" ry="11.500" fill="${p.lin([108, 198, 182, 220], "#fff", [0.6, "#f8eef0"], "#d9c0ca")}" stroke="#a3808e" stroke-width=".7"/><ellipse cx="145" cy="207.500" rx="29" ry="8" fill="none" stroke="#e3a2b0" stroke-width=".7"/><ellipse cx="145" cy="207.500" rx="34" ry="9.800" fill="none" stroke="#e9b04a" stroke-width=".6"/>${line("M112 204C118 200 126 198.500 134 197.800", "#fff", 1.300)}
    ${p.under(62, 249, 34, 5, 0.4, "#8a3c4a")}<path d="M34 223H86L83 248H37Z" fill="${p.lin([34, 0, 86, 0], "#a9d8cc", [0.5, "#86c2b4"], "#5b9c90")}" stroke="#3a7268" stroke-width=".7" stroke-linejoin="round"/><path d="M38 214H82L88 224H32Z" fill="${p.lin([0, 214, 0, 224], "#c9e9e0", "#a3d3c7")}" stroke="#3a7268" stroke-width=".7" stroke-linejoin="round"/>${fill("M32 224H88V226.500H32.500Z", "#2f5f58", 0.35)}${fill("M56 214H64L65 224H55Z", "#f5e3c4")}${fill("M55.500 224H64.500V248H56Z", "#ecd3ac")}${line("M57 214 56 224 56.500 248M63 214 64 224 63.800 248", "#c29a68", 0.4)}${many(12, 44, (i, r) => { const x = 38 + r() * 44, y = 229 + r() * 16; return Math.abs(x - 60) < 7 ? "" : `<circle cx="${f(x)}" cy="${f(y)}" r="1.100" fill="#fff" fill-opacity=".75"/>`; }).join("")}
    ${put(196, 236, `${fill("M-18 3.500C-4 6 8 4 20 2L20 4C8 7-4 8-18 5Z", "#8a3c4a", 0.2)}<path d="M-18 1C-18-1-9-3-4 .200L18 .500C20 .600 20 2.300 18 2.300L-4 2C-9 4.500-18 3-18 1Z" fill="${p.lin([0, -2, 0, 4], "#fff", [0.5, "#dfe3ee"], "#94a0b8")}" stroke="#68758f" stroke-width=".6"/><ellipse cx="-12" cy=".9" rx="4" ry="1.500" fill="#b9c3d6"/>`, { r: -8 })}
    ${p.under(302, 228, 26, 5, 0.3, "#8a3c4a")}${p.soft(60, 100, 220, 120, "#fff6dc", 0.2)}`);
}

export const PLACES = { room, garden, market, tea };
