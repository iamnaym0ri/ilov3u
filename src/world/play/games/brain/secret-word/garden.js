// The garden of "secret word", drawn (svg strings for paint.jsx): the hedge and the fence, the lawn, beds of earth, what grows in them,
// the bee, the pots and the bench they stand on. Light from above left; the middle of the lawn and of the bench stays calm for words.
import { TAU, blade, clip, dice, fall, line, mix, n, round } from "../../dexterity/_kit/ink.js";
import { cloud, crown, daisy, grass, leaf, leaves } from "../../dexterity/_kit/plants.js";

const each = (count, make) => Array.from({ length: count }, (_, i) => make(i)).join("");
const down = [0.5, 0, 0.5, 1], across = [0, 0, 1, 0];
const DAY = { sky: ["#e2f2fb", "#eef8fb"], cloud: ["#ffffff", "#f7fbff", "#d5e5f2"], far: ["#d3ead2", "#bfdfc6", "#a6cfb6", "#8dbda6"], hedge: ["#c4e6a6", "#97cb86", "#69a871", "#3d7f5d"], bud: ["#ffffff", "#ffd3e0", "#d8829f"], wood: ["#ffffff", "#f6f4f2", "#d9dfe8", "#a9b7c9", "#7d8da6"], lawn: ["#cfe8ae", "#d9eebb", "#d3eab4"], stripe: ["#e2f3c6", 0.6], blade: ["#9cc97e", "#b3d892", "#e4f4c8"], tall: ["#5d9f62", "#7fbb70", "#a8d688", "#cdeaa8"], shade: ["#4f8f6d", 0.28] };
const NIGHT = { sky: ["#1f2a3a", "#28384a"], cloud: ["#3b4c62", "#314257", "#26364a"], far: ["#2c4550", "#263d49", "#203541", "#1a2c38"], hedge: ["#456e56", "#335643", "#264437", "#182f29"], bud: ["#c3cbe0", "#8f8fb5", "#4c4f78"], wood: ["#8e9cb0", "#7585a0", "#5b6a82", "#3e4b62", "#1c2536"], lawn: ["#2a4334", "#2f4937", "#294032"], stripe: ["#3a5641", 0.45], blade: ["#223a2d", "#3a5a43", "#4d7052"], tall: ["#1c352b", "#2c4e3b", "#40694c", "#588562"], shade: ["#0d1a18", 0.4] };
const of = (dark) => (dark ? NIGHT : DAY);

// ---------------------------------------------------------------- behind the fence, and the fence
/** 414 by 118: the sky's lower edge, trees far off, a hedge in bloom. */
export function hedge(dark) {
  const c = of(dark), r = dice(41);
  const far = each(9, (i) => crown(`f${i}`, r, [[i * 52 - 6 + r() * 14, 88 - (i % 3) * 5, 21 + r() * 8], [i * 52 + 18, 96, 17 + r() * 5]], c.far, 3));
  const puffs = Array.from({ length: 19 }, (_, i) => [i * 24 - 8 + r() * 7, 93 + Math.sin(i * 1.7) * 4 + r() * 3, 17 + r() * 5]);
  const buds = each(34, () => { const x = r() * 414, y = 80 + r() * 26, s = 1.7 + r() * 1.1, a = r() * TAU; return `${each(5, (k) => `<circle cx="${n(x + Math.cos(a + (k * TAU) / 5) * s)}" cy="${n(y + Math.sin(a + (k * TAU) / 5) * s)}" r="${n(s * 0.8)}" fill="${c.bud[k % 2]}" stroke="${c.bud[2]}" stroke-width=".25"/>`)}<circle cx="${n(x)}" cy="${n(y)}" r="${n(s * 0.55)}" fill="#f7c95d"/>`; });
  const stars = dark ? each(26, () => `<circle cx="${n(r() * 414)}" cy="${n(r() * 66)}" r="${n(0.4 + r() * 0.8)}" fill="#e7eeff" opacity="${n(0.3 + r() * 0.5)}"/>`) : "";
  return `<defs>${fall("sk", [[0, c.sky[0]], [1, c.sky[1]]], down)}${fall("hs", [[0, c.hedge[3], 0], [1, c.hedge[3], 0.6]], down)}</defs><path d="M0 0H414V118H0Z" fill="url(#sk)"/>${stars}<g transform="translate(72 26) scale(.74)">${cloud("ca", c.cloud, c.cloud[0])}</g><g transform="translate(262 14) scale(.5)">${cloud("cb", c.cloud, c.cloud[0])}</g>${far}${crown("h", r, puffs, c.hedge, 3.6)}<path d="M0 84H414V118H0Z" fill="url(#hs)"/>${buds}`;
}
/** 414 by 134: white pickets on two rails, nailed, each a little its own; sweet peas climb two of them, grass stands at their feet. */
export function fence(dark) {
  const c = of(dark), w = c.wood, r = dice(67);
  const rail = (y) => `<path d="M-4 ${y}H418V${y + 8}H-4Z" fill="url(#ra)" stroke="${w[4]}" stroke-width=".9"/><path d="M-4 ${y + 1.4}H418" stroke="${w[0]}" stroke-width="1" stroke-opacity=".9"/>${each(9, () => { const x = r() * 400; return `<path d="M${n(x)} ${n(y + 3 + r() * 3)}h${n(12 + r() * 20)}" stroke="${w[3]}" stroke-width=".5" stroke-opacity=".7"/>`; })}`;
  const picket = (i) => {
    const x = i * 29.6 - 12 + (r() - 0.5) * 1.6, y = 60 + (r() - 0.5) * 3, q = 19.5 + r() * 1.2, lean = (r() - 0.5) * 1.6, d = `M${n(x)} 126V${n(y + 9.5)}Q${n(x + 0.5)} ${n(y + 8)} ${n(x + q / 2 - 1.2)} ${n(y + 0.7)}Q${n(x + q / 2)} ${n(y - 0.4)} ${n(x + q / 2 + 1.2)} ${n(y + 0.7)}Q${n(x + q - 0.5)} ${n(y + 8)} ${n(x + q)} ${n(y + 9.5)}V126Z`;
    const grain = each(4, (k) => { const gx = x + 3.5 + k * 4 + r() * 1.5, a = y + 14 + r() * 14, b = 126 - r() * 16; return `M${n(gx)} ${n(a)}C${n(gx + 1)} ${n(a + 18)} ${n(gx - 1)} ${n(b - 14)} ${n(gx + 0.4)} ${n(b)}`; });
    const knot = r() < 0.45 ? `<ellipse cx="${n(x + 6 + r() * 8)}" cy="${n(92 + r() * 6)}" rx="1.1" ry="1.8" fill="none" stroke="${w[3]}" stroke-width=".6"/>` : "";
    const nails = [81, 104].map((ny) => [6, q - 6].map((nx) => `<circle cx="${n(x + nx)}" cy="${n(ny + (r() - 0.5))}" r=".95" fill="${w[3]}" stroke="${w[4]}" stroke-width=".3"/>`).join("")).join("");
    return `<g transform="rotate(${n(lean)} ${n(x + 10)} 126)"><path d="${d}" fill="${w[4]}" opacity=".28" transform="translate(2.6 1.6)"/><path d="${d}" fill="url(#pk)" stroke="${w[4]}" stroke-width="1" stroke-linejoin="round"/><path d="M${n(x + q - 2.6)} ${n(y + 10)}V126H${n(x + q - 0.5)}V${n(y + 9.5)}L${n(x + q / 2 + 0.6)} ${n(y + 1)}Z" fill="${w[3]}" opacity=".5"/><path d="M${n(x + 1.5)} 124V${n(y + 10)}L${n(x + q / 2)} ${n(y + 2)}" fill="none" stroke="${w[0]}" stroke-width="1.2"/><path d="${grain}" fill="none" stroke="${w[3]}" stroke-width=".55" stroke-opacity=".6"/>${knot}${nails}</g>`;
  };
  // A climber: a stem that winds up, leaves, winged blossoms.
  const climb = (x0, top, seed, tones) => {
    const q = dice(seed), pts = Array.from({ length: 8 }, (_, i) => [x0 + Math.sin(i * 1.5 + seed) * (8 - i * 0.4), 124 - ((124 - top) * i) / 7]), leafs = pts.slice(0, 7).flatMap(([x, y], i) => [[x, y, 9 + q() * 3, i % 2 ? -0.5 - q() * 0.5 : Math.PI + 0.4 + q() * 0.5, 0.36], [x, y - 4, 6 + q() * 2, i % 2 ? Math.PI + 0.7 : -0.8, 0.36]]);
    const pea = (x, y, s, t) => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)}) rotate(${n((q() - 0.5) * 50)})"><path d="M0 1C-7 2-9-5-4-7-2-8 0-6 0-5 0-6 2-8 4-7 9-5 7 2 0 1Z" fill="${tones[t][0]}" stroke="${tones[t][2]}" stroke-width=".8" stroke-linejoin="round"/><path d="M0 2C-4 2-4-3 0-3.5S4 2 0 2Z" fill="${tones[t][1]}" stroke="${tones[t][2]}" stroke-width=".6"/><path d="M-5-4.5Q-4-6-2.5-5.8" stroke="#fff" stroke-width=".8" fill="none" stroke-linecap="round" opacity=".8"/></g>`;
    return `<path d="${line(pts)}" fill="none" stroke="${c.tall[0]}" stroke-width="1.7" stroke-linecap="round"/><path d="${line(pts)}" fill="none" stroke="${c.tall[2]}" stroke-width=".6" transform="translate(-.4 0)"/>${leaves(leafs, [c.tall[3], c.tall[2], c.tall[1], mix(c.tall[0], "#123328", 0.35)], 0.7)}${pts.slice(1).map(([x, y], i) => pea(x + (i % 2 ? 7 : -7), y - 1, 0.62 + q() * 0.2, i % tones.length)).join("")}`;
  };
  const peas = dark ? [["#b987a8", "#d2a5c0", "#5c3152"], ["#8f86bd", "#aaa2d2", "#3d3565"]] : [["#f9b3cb", "#fde0ea", "#b14a74"], ["#cdb5f2", "#ebdffd", "#6d4aa3"]];
  return `<defs>${fall("ra", [[0, w[1]], [1, w[2]]], down)}${fall("pk", [[0, w[0]], [0.55, w[1]], [1, w[2]]], [0, 0, 0.6, 1])}</defs>${rail(78)}<path d="M-4 86H418V89H-4ZM-4 109H418V112H-4Z" fill="${w[4]}" opacity=".18"/>${rail(101)}${each(15, picket)}${climb(27, 66, 11, peas)}${climb(146, 88, 23, [peas[1], peas[0]])}${climb(392, 74, 31, peas)}
    ${grass(r, 90, (q) => [q() * 420 - 3, 124 + q() * 5, 9 + q() * 8], c.tall.slice(0, 3), { blades: 4 })}${grass(r, 50, (q) => [q() * 420 - 3, 128 + q() * 5, 7 + q() * 6], c.tall.slice(1), { blades: 4 })}`;
}
/** 414 by 800: a mown lawn, its stripes running away from you; daisies and longer grass keep to the sides. */
export function lawn(dark) {
  const c = of(dark), r = dice(97), side = (q, y0, y1) => { const y = y0 + (y1 - y0) * q(), e = q() ** 1.9 * 74; return [q() < 0.5 ? e - 4 : 418 - e, y]; };
  const stripes = each(4, (i) => { const a = i * 2 - 3.5; return `M${n(207 + a * 48)} 0L${n(207 + (a + 1) * 48)} 0L${n(207 + (a + 1) * 88)} 800L${n(207 + a * 88)} 800Z`; });
  const flowers = Array.from({ length: 13 }, (_, i) => { const y = 40 + i * 60 + r() * 24, e = 8 + r() * 11; return [i % 2 ? 414 - e : e, y, 5.2 + y / 320]; });
  return `<defs>${fall("lw", [[0, c.lawn[0]], [0.25, c.lawn[1]], [1, c.lawn[2]]], down)}${fall("ls", [[0, c.shade[0], c.shade[1]], [0.022, c.shade[0], c.shade[1] * 0.6], [0.05, c.shade[0], 0]], down)}</defs><path d="M0 0H414V800H0Z" fill="url(#lw)"/><path d="${stripes}" fill="${c.stripe[0]}" fill-opacity="${c.stripe[1]}"/>
    ${grass(r, 330, (q) => { const y = q() * 800; return [q() * 420 - 3, y, 4 + y / 210]; }, c.blade, { blades: 3, wide: 0.7, o: 0.42 })}${grass(r, 120, (q) => { const [x, y] = side(q, 0, 800); return [x, y, 7 + y / 130]; }, [c.tall[1], c.tall[2], c.tall[3]], { blades: 4, o: dark ? 0.75 : 0.62 })}<path d="M0 0H414V800H0Z" fill="url(#ls)"/>
    <path d="${flowers.map(([x, y, s]) => leaf(x, y + 2, s * 1.7, 2.6, 0.3) + leaf(x, y + 2, s * 1.6, 0.5, 0.3)).join("")}" fill="${c.tall[1]}" stroke="${c.tall[0]}" stroke-width=".5"/>${flowers.map(([x, y, s]) => daisy(x, y, s, r, dark ? { petal: ["#c9d2e4", "#97a5c2"], line: "#4d5b7d", heart: ["#e6c673", "#b98e3c", "#5f431c"] } : { line: "#8fa5b4" })).join("")}`;
}

// ---------------------------------------------------------------- earth
const EARTH = { day: ["#c9966b", "#a87450", "#855638", "#5f3a25", "#3f2416"], night: ["#94694d", "#74503a", "#56392a", "#38231a", "#1c0f0a"] };
/** A mound of loose earth along `top` (points), closed by `floor`: crumbs, clods, a few stones, light on its back. */
function earth(id, r, e, top, floor, [x0, x1, y0, y1], many) {
  const rough = top.flatMap(([x, y], i) => { const next = top[i + 1]; if (!next) return [[x, y]]; const steps = Math.max(1, Math.round((next[0] - x) / 6)); return Array.from({ length: steps }, (_, k) => [x + ((next[0] - x) * k) / steps, y + ((next[1] - y) * k) / steps + (r() - 0.5) * 1.7]); });
  const d = `${line(rough)}${floor}Z`, bit = (tone, count, lo, hi, o = 1) => `<path d="${each(count, () => { const x = x0 + r() * (x1 - x0), y = y0 + (0.12 + 0.88 * Math.sqrt(r())) * (y1 - y0), s = lo + r() * (hi - lo), a = r() * 3; return `M${n(x - s)} ${n(y)}Q${n(x - s * 0.9)} ${n(y - s * (0.7 + a * 0.12))} ${n(x + s * 0.1)} ${n(y - s * 0.75)}T${n(x + s)} ${n(y + s * 0.1)}Q${n(x)} ${n(y + s * 0.8)} ${n(x - s)} ${n(y)}Z`; })}" fill="${tone}" opacity="${o}"/>`;
  const clod = each(Math.round(many / 9), () => { const x = x0 + 8 + r() * (x1 - x0 - 16), y = y0 + (0.25 + r() * 0.6) * (y1 - y0), s = 2 + r() * 1.7; return `<path d="M${n(x - s)} ${n(y + s * 0.4)}Q${n(x - s * 1.1)} ${n(y - s * 0.6)} ${n(x - s * 0.1)} ${n(y - s * 0.8)}T${n(x + s)} ${n(y + s * 0.3)}Q${n(x)} ${n(y + s)} ${n(x - s)} ${n(y + s * 0.4)}Z" fill="${e[1]}" stroke="${e[3]}" stroke-width=".6"/><path d="M${n(x - s * 0.6)} ${n(y - s * 0.2)}Q${n(x - s * 0.3)} ${n(y - s * 0.6)} ${n(x + s * 0.2)} ${n(y - s * 0.5)}" fill="none" stroke="${e[0]}" stroke-width=".8" stroke-linecap="round"/>`; });
  return `<defs>${fall(`${id}e`, [[0, e[0]], [0.24, e[1]], [0.7, e[2]], [1, e[3]]], down)}${clip(`${id}k`, `<path d="${d}"/>`)}</defs><path d="${d}" fill="url(#${id}e)"/><g clip-path="url(#${id}k)">${bit(e[3], many, 0.7, 2, 0.55)}${bit(e[0], Math.round(many * 0.8), 0.5, 1.3, 0.6)}${clod}<path d="${line(rough)}" fill="none" stroke="${mix(e[0], "#ffffff", 0.3)}" stroke-width="2.2" stroke-opacity=".55" transform="translate(0 1.6)"/></g><path d="${d}" fill="none" stroke="${e[4]}" stroke-width="1.1" stroke-linejoin="round"/>`;
}
const pebble = (x, y, s, dark) => `<ellipse cx="${n(x + 0.6)}" cy="${n(y + s * 0.5)}" rx="${n(s * 1.05)}" ry="${n(s * 0.6)}" fill="#2c170d" opacity=".35"/><path d="M${n(x - s)} ${n(y + s * 0.2)}Q${n(x - s * 0.9)} ${n(y - s * 0.75)} ${n(x + s * 0.1)} ${n(y - s * 0.7)}T${n(x + s)} ${n(y + s * 0.3)}Q${n(x)} ${n(y + s * 0.75)} ${n(x - s)} ${n(y + s * 0.2)}Z" fill="${dark ? "#8b8c9c" : "#d9d3cf"}" stroke="${dark ? "#34323f" : "#7d6f6b"}" stroke-width=".6"/><path d="M${n(x - s * 0.55)} ${n(y - s * 0.15)}Q${n(x - s * 0.3)} ${n(y - s * 0.5)} ${n(x + s * 0.15)} ${n(y - s * 0.45)}" fill="none" stroke="#fff" stroke-width=".7" stroke-linecap="round" opacity=".8"/>`;

/** The earth a guess is planted in: 382 by 36, three that differ. */
export const SOIL = [0, 0, 382, 36];
export function soil(kind, dark) {
  const e = EARTH[dark ? "night" : "day"], c = of(dark), r = dice(131 + kind * 58), top = [[5, 24], [14, 14], [34, 9.5 + kind], [90, 7 + r() * 2], [150, 8.5 + r() * 2], [215, 7 + r() * 2], [280, 8.5 + r() * 2], [345, 9 + r() * 2], [368, 14], [377, 24]];
  return `<ellipse cx="193" cy="29.5" rx="190" ry="6" fill="${c.shade[0]}" opacity="${c.shade[1] + 0.1}"/>${earth("s", r, e, top, "C379 30 360 31.5 330 31.5H52C22 31.5 3 30 5 24", [4, 378, 8, 32], 120)}${pebble(70 + r() * 40, 23, 3, dark)}${pebble(286 + r() * 40, 21, 2.4, dark)}${pebble(292 + r() * 40, 25, 1.9, dark)}
    ${grass(r, 46, (q) => { const x = 6 + q() * 370; return [x, 33 + q() * 2, 5 + q() * 5 + (x < 40 || x > 342 ? 3 : 0)]; }, c.tall.slice(0, 3), { blades: 4, wide: 0.95 })}`;
}
/** A bed with nothing in it: raked, a row of little holes, edged with grass. 320 by 74. */
export const BED = [0, 0, 320, 74];
export function bed(dark) {
  const e = EARTH[dark ? "night" : "day"], c = of(dark), r = dice(211), top = [[7, 44], [13, 28], [34, 17], [80, 11], [140, 9], [200, 9.5], [250, 12], [288, 18], [307, 29], [313, 44]];
  const rows = [22, 34, 47].map((y, i) => { const a = 26 - i * 5, pts = Array.from({ length: 12 }, (_, k) => [a + (k * (320 - a * 2)) / 11, y + (r() - 0.5) * 1.6 + Math.abs(k - 5.5) * 0.35]); return `<path d="${line(pts)}" fill="none" stroke="${e[4]}" stroke-width="3.4" stroke-opacity=".34" stroke-linecap="round"/><path d="${line(pts)}" fill="none" stroke="${e[0]}" stroke-width="1.5" stroke-opacity=".7" stroke-linecap="round" transform="translate(0 2.6)"/>`; }).join("");
  const holes = each(6, (i) => { const x = 58 + i * 41 + (r() - 0.5) * 4, y = 34 + (r() - 0.5) * 2; return `<ellipse cx="${n(x)}" cy="${n(y + 1)}" rx="8" ry="3.7" fill="${e[1]}"/><ellipse cx="${n(x)}" cy="${n(y)}" rx="6.6" ry="2.7" fill="${e[4]}"/><path d="M${n(x - 6.8)} ${n(y + 1)}Q${n(x)} ${n(y + 5.4)} ${n(x + 6.8)} ${n(y + 1)}" fill="none" stroke="${e[0]}" stroke-width="1.3" stroke-linecap="round"/>`; });
  return `<ellipse cx="163" cy="61" rx="157" ry="11" fill="${c.shade[0]}" opacity="${c.shade[1] + 0.12}"/>${earth("b", r, e, top, "C315 58 280 65 220 65H100C40 65 5 58 7 44", [6, 314, 10, 65], 210)}${rows}${holes}${pebble(40, 50, 3.4, dark)}${pebble(47, 53, 2.2, dark)}${pebble(271, 49, 3, dark)}${pebble(226, 57, 2.4, dark)}
    ${grass(r, 74, (q) => { const x = 4 + q() * 312, u = Math.abs(x - 160) / 156; return [x, 68 - u ** 4 * 13 + q() * 3, 7 + q() * 6]; }, c.tall.slice(0, 3), { blades: 4 })}`;
}

// ---------------------------------------------------------------- what grows
/** Where a plant's flowers sit in its box of 60 by 72, for one to seven of them. */
export const FLOWERS = [
  [],
  [[30, 16]],
  [[20, 23], [40, 15]],
  [[30, 12], [15, 27], [45, 27]],
  [[21, 13], [40, 14], [11, 31], [49, 32]],
  [[30, 10], [14, 19], [46, 19], [9, 36], [51, 36]],
  [[22, 10], [39, 10], [9, 22], [52, 22], [21, 28], [41, 30]],
  [[30, 9], [15, 14], [46, 14], [7, 30], [53, 30], [23, 28], [39, 29]],
];
const GREEN = ["#c6e88f", "#86c46f", "#4f9a5b", "#23583f"];
/** The green of a plant with so many flowers: stems, ribbed leaves. With none it is a sprout, two round leaves and the first real ones. */
export function stems(blooms) {
  const stems = (list) => `<g fill="none" stroke-linecap="round"><path d="${list}" stroke="${GREEN[3]}" stroke-width="3.3"/><path d="${list}" stroke="${GREEN[2]}" stroke-width="2"/><path d="${list}" stroke="${GREEN[0]}" stroke-width=".7" transform="translate(-.5 -.2)"/></g>`;
  if (!blooms) return `${stems("M30 71C31 64 29 58 29.5 52M29.5 52C29.5 48 30 46 30 43")}${leaves([[29.5, 53, 15, Math.PI + 0.42, 0.36], [29.7, 52, 15.5, -0.5, 0.36], [30, 44, 9.5, Math.PI + 1, 0.3], [30, 44, 10, -1, 0.3]], GREEN, 1)}<path d="M20 48.5q-3-1.5-5-1.2M38 47q2-2 4.5-2.2" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".6"/>`;
  const at = FLOWERS[blooms] ?? FLOWERS[7], path = at.map(([x, y]) => `M30 71C${n(30 + (x - 30) * 0.08)} ${n(62 - (70 - y) * 0.12)} ${n(x + (30 - x) * 0.18)} ${n(y + (70 - y) * 0.45)} ${x} ${y}`).join("");
  const low = [[29, 67, 19, Math.PI + 0.34, 0.27], [31, 66, 19.5, -0.36, 0.27], [29.5, 60, 15, Math.PI + 0.86, 0.27], [30.5, 59, 15, -0.9, 0.27]];
  // (small ones along the stems, under the flowers)
  const small = at.flatMap(([x, y], i) => { const t = 0.42, px = x + (30 - x) * t * 0.55, py = y + (70 - y) * t, s = x < 30 || (x === 30 && i % 2) ? -1 : 1; return blooms > 4 && i > 3 ? [] : [[px, py, 8.5, s > 0 ? -0.35 : Math.PI + 0.35, 0.3]]; });
  return `${stems(path)}${leaves([...small, ...low], GREEN, 0.95)}`;
}

const petals = (count, a0, make) => each(count, (i) => make(a0 + (i / count) * TAU, i));
const at = (a, u, v = 0) => `${n(20 + Math.cos(a) * u - Math.sin(a) * v)} ${n(20 + Math.sin(a) * u + Math.cos(a) * v)}`;
/** A flower seen from the front, 40 by 40, four kinds: cosmos, clematis, marigold, forget-me-not. */
export function flower(kind) {
  const r = dice(301 + kind * 17), shine = `<circle cx="18" cy="17" r="12" fill="url(#fl)"/>`;
  const defs = (heart) => `<defs>${round("fl", [[0, "#fff", 0.3], [0.5, "#fff", 0], [1, "#fff", 0]], [15, 13, 12], true)}${round("fh", [[0, heart[0]], [0.55, heart[1]], [1, heart[2]]], [0.36, 0.3, 0.75])}</defs>`;
  const heart = (q, tones, dots) => `<circle cx="20.5" cy="20.9" r="${q}" fill="${tones[3]}" opacity=".35"/><circle cx="20" cy="20" r="${q}" fill="url(#fh)" stroke="${tones[3]}" stroke-width="1"/><path d="${each(dots, (i) => { const a = i * 2.4, u = q * 0.86 * Math.sqrt((i + 0.4) / dots); return `M${at(a, u)}h.01`; })}" stroke="${tones[3]}" stroke-width=".9" stroke-linecap="round" opacity=".65"/><path d="${each(4, (i) => `M${at(3.4 + i * 0.5, q * 0.55)}h.01`)}" stroke="${tones[0]}" stroke-width="1.1" stroke-linecap="round"/>`;
  if (kind === 0) {
    const T = ["#ffc3d6", "#f58fb0", "#dd5f8a", "#992650"], one = (a, i) => { const l = 17 + r() * 1.3; return `<g><path d="M${at(a, 3)}C${at(a, 7, -6)} ${at(a, l - 2, -7.6)} ${at(a, l, -4.6)}L${at(a, l - 1.4, -2.3)}L${at(a, l + 0.9, 0)}L${at(a, l - 1.4, 2.3)}L${at(a, l, 4.6)}C${at(a, l - 2, 7.6)} ${at(a, 7, 6)} ${at(a, 3)}Z" fill="${i % 2 ? T[1] : mix(T[0], T[1], 0.55)}" stroke="${T[3]}" stroke-width="1.1" stroke-linejoin="round"/><path d="M${at(a, 6)}L${at(a, 14.5)}M${at(a, 6, -1.5)}L${at(a, 13, -3.6)}M${at(a, 6, 1.5)}L${at(a, 13, 3.6)}" stroke="${T[2]}" stroke-width=".7" stroke-linecap="round"/></g>`; };
    return `${defs(["#fff0a8", "#fbce4e", "#e59b25"])}${petals(4, 0.4, (a, i) => one(a, 1))}${petals(4, 0.4 + TAU / 8, (a) => one(a, 0))}${shine}${heart(4.6, ["#fff6c8", 0, 0, "#9a5a12"], 11)}`;
  }
  if (kind === 1) {
    const T = ["#dcc6fb", "#b18ce6", "#8a5fcb", "#4f2b88"], one = (a, i) => `<path d="M${at(a, 2)}C${at(a, 6, -6.4)} ${at(a, 13, -6.6)} ${at(a, 18.6)}C${at(a, 13, 6.6)} ${at(a, 6, 6.4)} ${at(a, 2)}Z" fill="${i ? T[1] : mix(T[0], T[1], 0.6)}" stroke="${T[3]}" stroke-width="1.1" stroke-linejoin="round"/><path d="M${at(a, 4)}C${at(a, 8, -1.9)} ${at(a, 12, -1.6)} ${at(a, 16)}C${at(a, 12, 1.6)} ${at(a, 8, 1.9)} ${at(a, 4)}Z" fill="${T[0]}" opacity=".85"/>`;
    return `${defs(["#fffce9", "#f3e6a9", "#cdb457"])}${petals(4, 0.2, (a) => one(a, 1))}${petals(4, 0.2 + TAU / 8, (a) => one(a, 0))}${shine}<path d="${petals(13, 0.1, (a) => `M${at(a, 3)}L${at(a, 6.6 + r())}`)}" stroke="#fff" stroke-width=".8" stroke-linecap="round"/><path d="${petals(13, 0.1, (a) => `M${at(a, 6.8 + r() * 0.8)}h.01`)}" stroke="${T[3]}" stroke-width="1.3" stroke-linecap="round"/>${heart(3.1, ["#ffffff", 0, 0, "#6c5a1a"], 6)}`;
  }
  if (kind === 2) {
    const T = ["#ffd58a", "#fba94e", "#ef7f2e", "#9a4210"], ring = (count, l, w, a0, fill) => petals(count, a0, (a) => `<path d="M${at(a, l * 0.3)}C${at(a, l * 0.5, -w)} ${at(a, l * 0.9, -w * 1.1)} ${at(a, l + r() * 0.8, -w * 0.3)}L${at(a, l * 0.93)}L${at(a, l + r() * 0.8, w * 0.4)}C${at(a, l * 0.9, w * 1.1)} ${at(a, l * 0.5, w)} ${at(a, l * 0.3)}Z" fill="${fill}" stroke="${T[3]}" stroke-width=".85" stroke-linejoin="round"/>`);
    return `${defs(["#ffe39c", "#f9a13b", "#d4631b"])}${ring(11, 18, 4.4, 0.1, T[2])}${ring(10, 14.2, 3.9, 0.35, T[1])}${ring(8, 10, 3.4, 0.2, mix(T[0], T[1], 0.45))}${shine}${heart(4, ["#fff0c0", 0, 0, T[3]], 7)}`;
  }
  const T = ["#c9defd", "#86abef", "#5b82d6", "#2f4a93"], one = (a, i) => `<path d="M${at(a, 2.5)}C${at(a, 5, -8)} ${at(a, 17, -10.4)} ${at(a, 18, -1.6)}Q${at(a, 16.6)} ${at(a, 18, 1.6)}C${at(a, 17, 10.4)} ${at(a, 5, 8)} ${at(a, 2.5)}Z" fill="${i % 2 ? T[1] : mix(T[0], T[1], 0.7)}" stroke="${T[3]}" stroke-width="1.1" stroke-linejoin="round"/><path d="M${at(a, 9, -3)}L${at(a, 14, -4.8)}M${at(a, 9)}L${at(a, 14.4)}M${at(a, 9, 3)}L${at(a, 14, 4.8)}" stroke="${T[2]}" stroke-width=".7" stroke-linecap="round"/>`;
  return `${defs(["#fff3b0", "#f7c749", "#d08f1f"])}${petals(5, -1.4, one)}${shine}<path d="${petals(5, -1.4, (a) => `M${at(a, 3)}L${at(a, 7.6, -1.9)}L${at(a, 7.6, 1.9)}Z`)}" fill="#fff" stroke="#fff" stroke-width="1" stroke-linejoin="round"/>${heart(3.4, ["#fffbe0", 0, 0, "#8a5a12"], 6)}`;
}
/** A seed, 24 by 24, striped like a sunflower's. */
export function seed() {
  const d = "M12 2C17.5 6.5 20.3 11.2 19.6 15.8 19 19.8 16 21.8 12 21.8S5 19.8 4.4 15.8C3.7 11.2 6.5 6.5 12 2Z";
  return `<defs>${round("sd", [[0, "#f2c998"], [0.5, "#c98a54"], [1, "#8d5530"]], [0.34, 0.4, 0.75])}${clip("sc", `<path d="${d}"/>`)}</defs><path d="${d}" fill="url(#sd)"/><g clip-path="url(#sc)" fill="none" stroke-linecap="round"><path d="M12 3C8 8 7 14 8.6 21M12 3C11.6 9 11.7 15 12.3 21.5M12 3C16 8 17.2 14 15.8 21" stroke="#6b3d20" stroke-width="1.1" stroke-opacity=".7"/><path d="M10.2 8C9 11.5 8.9 15 9.8 18.5" stroke="#ffe8c8" stroke-width="1.5"/></g><path d="${d}" fill="none" stroke="#57301a" stroke-width="1.3" stroke-linejoin="round"/>`;
}
/** The bee, 40 by 34: a furry collar, bands, veined wings. */
export function bee() {
  const body = "M5 21.5C5 15 11 11.6 20 11.6 30 11.6 36 15.5 36 21.5 36 28 29.5 31.8 20.5 31.8 11 31.8 5 28 5 21.5Z";
  const wing = (d, v) => `<path d="${d}" fill="url(#bw)" stroke="#6c7ea8" stroke-width="1"/><path d="${v}" fill="none" stroke="#8ea2c8" stroke-width=".6" stroke-linecap="round"/>`;
  return `<defs>${fall("bw", [[0, "#ffffff", 0.95], [1, "#cfe0fb", 0.9]], down)}${round("bb", [[0, "#ffeaa0"], [0.45, "#fbc540"], [1, "#d98a1c"]], [0.42, 0.22, 0.85])}${clip("bc", `<path d="${body}"/>`)}</defs>${wing("M21.5 13C18.5 5 24 .8 28.5 3.2 33 6 28.5 12.5 21.5 13Z", "M22.5 12C23.5 8 26 5.5 28.5 4.5M24 10.5C26 9.5 28.5 8.5 30 6.5")}
    <path d="${body}" fill="url(#bb)"/><g clip-path="url(#bc)"><path d="M12.5 10C10.5 17 10.5 26 13 33H18.5C16.5 26 16.5 17 18 10ZM23 10C25 17 25 26 23 33H28.5C30.5 26 30.5 17 28.5 10Z" fill="#4a2233"/><path d="M14 12.5C12.8 15 12.5 17 12.5 19M25 12.5C26 14.5 26.3 17 26.3 19" stroke="#8a5570" stroke-width="1.2" stroke-linecap="round" fill="none"/><path d="M5 25C12 33 29 33 36 25V34H5Z" fill="#8a4a18" opacity=".28"/></g>
    <path d="${body}" fill="none" stroke="#46152a" stroke-width="1.5"/><path d="M5.2 20.5L2 19.6L5 23.4Z" fill="#46152a" stroke="#46152a" stroke-width=".8" stroke-linejoin="round"/>${wing("M17 13.5C7.5 13 5 3.5 11.5 2.3 18 1.5 20.5 8 19.5 13.5Z", "M17.5 12.5C15 9 12.5 6 10 4.8M18.3 11C17.3 7.5 15.5 5 13.5 3.8M14.5 11.5C12 10.5 10 8.8 8.8 6.8")}
    <path d="M32 13.5C32.5 10 34 8.5 36 8.3M34 15C35.5 12.5 37 11.8 38.7 12.3" fill="none" stroke="#46152a" stroke-width="1.1" stroke-linecap="round"/><circle cx="36" cy="8.3" r="1.1" fill="#46152a"/><circle cx="38.6" cy="12.3" r="1.1" fill="#46152a"/><ellipse cx="32.6" cy="20" rx="1.5" ry="1.9" fill="#46152a"/><circle cx="32.2" cy="19.3" r=".55" fill="#fff"/><path d="M33 24.3q1.2.6 2-.4" fill="none" stroke="#46152a" stroke-width=".9" stroke-linecap="round"/><ellipse cx="30.6" cy="23.6" rx="1.5" ry=".9" fill="#f5866f" opacity=".7"/><path d="M12.5 15Q16 13.3 20 13.4" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".4"/>`;
}

// ---------------------------------------------------------------- on the bench
/** A clay pot with earth in it, 46 by 38: its rim, a little moss. Two that differ. */
export const POT = [0, 0, 46, 38];
export function pot(kind) {
  const r = dice(401 + kind * 29), belly = "M7.5 12H38.5L34.6 33.5C34.2 35.9 32.6 37 30.2 37H15.8C13.4 37 11.8 35.9 11.4 33.5Z", rim = "M4.2 5.5C4.2 9 5 12 6 13.8 14 16.6 32 16.6 40 13.8 41 12 41.8 9 41.8 5.5Z";
  return `<defs>${fall("pb", [[0, "#c56f45"], [0.22, "#ef9f73"], [0.42, "#e08a5b"], [0.75, "#bf663d"], [1, "#94461f"]], across)}${fall("pr", [[0, "#d27d52"], [0.22, "#fbb68e"], [0.45, "#eb986a"], [0.78, "#c86f45"], [1, "#a05027"]], across)}${clip("pc", `<path d="${belly}"/>`)}</defs><path d="${belly}" fill="url(#pb)"/><g clip-path="url(#pc)"><path d="M4 13.5C14 18.5 32 18.5 42 13.5V20C32 22 14 22 4 20Z" fill="#6e2b10" opacity=".35"/><path d="${each(5, (i) => `M8 ${n(20 + i * 3.6 + r())}Q23 ${n(23 + i * 3.6)} 38 ${n(20 + i * 3.6 + r())}`)}" fill="none" stroke="#7a3517" stroke-width=".5" stroke-opacity=".35"/>
    <path d="${each(16, () => `M${n(27 - kind * 14 + r() * 9)} ${n(31 + r() * 5)}h.01`)}" stroke="#8bb06a" stroke-width="1.3" stroke-linecap="round" opacity=".8"/></g><path d="M12.5 21L14.6 33" stroke="#ffd9bf" stroke-width="1.7" stroke-linecap="round" opacity=".75"/><path d="${belly}" fill="none" stroke="#6e2f14" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="${rim}" fill="url(#pr)" stroke="#6e2f14" stroke-width="1.1" stroke-linejoin="round"/><path d="M6.3 12.2C14 14.6 32 14.6 39.7 12.2" fill="none" stroke="#7a3517" stroke-width=".6" stroke-opacity=".5"/><path d="M8.5 9.3Q9 11 9.8 12" stroke="#ffe6d3" stroke-width="1.5" stroke-linecap="round" fill="none"/><ellipse cx="23" cy="5.5" rx="18.8" ry="4.6" fill="#d9875b" stroke="#6e2f14" stroke-width="1.1"/><ellipse cx="23" cy="5.9" rx="16.2" ry="3.5" fill="#5b3522"/><ellipse cx="22" cy="6.5" rx="14" ry="2.5" fill="#8a5a3b"/><path d="${each(26, () => { const a = r() * TAU, u = Math.sqrt(r()); return `M${n(23 + Math.cos(a) * 14 * u)} ${n(6.2 + Math.sin(a) * 2.4 * u)}h.01`; })}" stroke="#4a2917" stroke-width="1.2" stroke-linecap="round"/><path d="${each(16, () => { const a = r() * TAU, u = Math.sqrt(r()); return `M${n(22 + Math.cos(a) * 13 * u)} ${n(5.8 + Math.sin(a) * 2.2 * u)}h.01`; })}" stroke="#bd8660" stroke-width=".9" stroke-linecap="round"/><path d="M5.2 4.5C8 1.7 16 .9 23 .9" fill="none" stroke="#ffe0cb" stroke-width=".9" stroke-linecap="round"/>`;
}
/** The potting bench, 414 by 330: old boards seen from above, their front edge, crumbs of earth at the sides. */
export function bench(dark) {
  const w = dark ? ["#6f4e3c", "#614233", "#553a2d", "#38251c", "#20130d", "#8e6b56"] : ["#edc79c", "#e2b587", "#d6a676", "#a87650", "#6e4429", "#fae0bd"], e = EARTH[dark ? "night" : "day"], r = dice(503), rows = [6, 74, 146, 214, 286, 360];
  const board = rows.slice(0, -1).map((y, i) => {
    const h = rows[i + 1] - y, base = mix(w[0], w[1], 0.3 + r() * 0.6), cut = [260, 96, 330, 150, 270][i];
    return `<path d="M-4 ${y}H418V${y + h}H-4Z" fill="${base}"/>${each(9, () => { const gy = y + 5 + r() * (h - 10), a = -10 + r() * 180, b = a + 120 + r() * 220; return `<path d="M${n(a)} ${n(gy)}C${n(a + (b - a) * 0.3)} ${n(gy - 3)} ${n(a + (b - a) * 0.6)} ${n(gy + 3)} ${n(b)} ${n(gy + 0.5)}" fill="none" stroke="${r() < 0.3 ? w[5] : w[3]}" stroke-width="${n(0.6 + r() * 0.9)}" stroke-opacity="${n(0.16 + r() * 0.16)}" stroke-linecap="round"/>`; })}<path d="M${cut} ${y}V${y + h}" stroke="${w[4]}" stroke-width="1.1" stroke-opacity=".5"/><circle cx="${cut - 7}" cy="${y + 11}" r="1.7" fill="${w[3]}" stroke="${w[4]}" stroke-width=".5"/><circle cx="${cut + 7}" cy="${y + 11}" r="1.7" fill="${w[3]}" stroke="${w[4]}" stroke-width=".5"/><path d="M-4 ${y + 1}H418" stroke="${w[4]}" stroke-width="1.5" stroke-opacity=".55"/><path d="M-4 ${y + 2.6}H418" stroke="${w[5]}" stroke-width="1.3" stroke-opacity="${dark ? 0.35 : 0.8}"/>`;
  }).join("");
  const knot = (x, y) => `<g fill="none" stroke="${w[3]}" stroke-opacity=".5"><ellipse cx="${x}" cy="${y}" rx="3" ry="2" fill="${w[3]}" fill-opacity=".4"/><ellipse cx="${x}" cy="${y}" rx="6.5" ry="4" stroke-width=".8"/><path d="M${x - 24} ${y}Q${x} ${y - 9} ${x + 26} ${y}M${x - 22} ${y + 1.5}Q${x} ${y + 9.5} ${x + 24} ${y + 1.5}" stroke-width=".7"/></g>`;
  const crumbs = `<path d="${each(70, () => { const s = r() < 0.5 ? r() ** 2 * 52 : 414 - r() ** 2 * 52; return `M${n(s)} ${n(16 + r() * 66)}h.01`; })}" stroke="${e[2]}" stroke-width="1.9" stroke-linecap="round" opacity=".8"/><path d="${each(26, () => { const s = r() < 0.5 ? r() ** 2 * 46 : 414 - r() ** 2 * 46; return `M${n(s)} ${n(15 + r() * 60)}h.01`; })}" stroke="${e[4]}" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>`;
  return `<defs>${fall("be", [[0, w[5]], [1, w[1]]], down)}${fall("bs", [[0, w[4], 0.16], [0.2, w[4], 0], [1, w[4], dark ? 0.2 : 0.1]], down)}</defs>${board}${knot(352, 104)}${knot(60, 252)}<path d="M0 0H414V330H0Z" fill="url(#bs)"/>${crumbs}<path d="M-4 0H418V6H-4Z" fill="url(#be)"/><path d="M-4 .6H418" stroke="${w[4]}" stroke-width="1.6"/><path d="M-4 6.4H418" stroke="${w[3]}" stroke-width=".9" stroke-opacity=".8"/>`;
}
/** The stake a sign stands on, driven into the earth: 26 by 20. */
export const STAKE = [0, 0, 26, 20];
export function stake(dark) {
  const e = EARTH[dark ? "night" : "day"], r = dice(71);
  return `<defs>${fall("sk", [[0, "#e9bf93"], [0.4, "#c8925f"], [1, "#8c5a37"]], across)}${fall("sm", [[0, e[0]], [1, e[2]]], down)}</defs><path d="M8.6 0H17.4V16H8.6Z" fill="url(#sk)" stroke="#5e3a22" stroke-width="1.1"/><path d="M11.4 3V14M14.6 2V14" stroke="#7a4d2e" stroke-width=".5" stroke-opacity=".7"/><path d="M8.6 0H17.4V4.5H8.6Z" fill="#3f2416" opacity=".4"/><path d="M1 18.5C3 14.5 6 13.8 8.5 13.6 10.5 12 15 11.8 17 13.4 20 13.6 23.5 15 25 18.5 18 20 8 20 1 18.5Z" fill="url(#sm)"/><path d="M1 18.5C3 14.5 6 13.8 8.5 13.6 10.5 12 15 11.8 17 13.4 20 13.6 23.5 15 25 18.5" fill="none" stroke="${e[4]}" stroke-width=".9" stroke-opacity=".7" stroke-linejoin="round"/><path d="${each(9, () => `M${n(5 + r() * 16)} ${n(15.5 + r() * 2.5)}h.01`)}" stroke="${e[3]}" stroke-width="1.2" stroke-linecap="round"/>`;
}
