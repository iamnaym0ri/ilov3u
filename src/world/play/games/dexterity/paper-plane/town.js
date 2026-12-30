// The town of "paper plane", by day and by night: tall houses, the two windows a letter flies between, the low roofs in front, a warm
// chimney. How a house is made: plaster on brick (it has come off here and there), stone courses, windows set back into the wall with
// drapes and a lamp behind them, sills that throw a shade, a roof laid tile by tile from the eaves up. Evening light from above left.
import { clip, dice, fall, line, mix, n, round } from "../_kit/ink.js";

const DAY = {
  walls: [["#ffc7a0", "#f1a07a", "#cf7758", "#8a3f35"], ["#fff3d2", "#fae0ad", "#e2b777", "#8f6236"], ["#fbcbc4", "#eea9a4", "#cc7b7f", "#863f4c"], ["#cfe6ea", "#a9cdd7", "#7ba4b8", "#3e6078"]],
  roofs: [["#ea8468", "#c65646", "#9a3539", "#652030"], ["#8f93b8", "#6a6d99", "#4c4d7a", "#312f55"], ["#b592bf", "#87638f", "#64456f", "#40294b"], ["#e58a62", "#c05b44", "#93383a", "#5f202e"]],
  brick: ["#d98a68", "#c0694f", "#a9553f"], mortar: "#efc7a5", stone: ["#fffaf0", "#f6e7cd", "#d8bd97", "#8f6b4c"], frame: ["#fffdf6", "#f0e2cc", "#a98a6c"],
  glass: ["#e9f6f5", "#a7cfdb", "#6b9db6"], room: ["#fffbe0", "#ffdf92", "#eda64e"], cloth: ["#ffffff", "#f5e4d6", "#d2b19c"], leaf: ["#b4d98a", "#6fae6a", "#3f7f55", "#26543f"], iron: "#3f3350",
  bloom: [["#ffc1cb", "#ee5a78", "#a81f45"], ["#ffffff", "#ffe6e6", "#d9a3ab"], ["#e6d6ff", "#a889e6", "#6a48ad"]], shutter: ["#7fa9b9", "#4f7f96", "#335a72"], shade: "#5a1f3a", share: 1,
};
const NIGHT = {
  walls: [["#a5636a", "#81485a", "#5b3048", "#321528"], ["#a18a80", "#7f6a69", "#5a4a55", "#30222f"], ["#96607e", "#744765", "#50304e", "#2c152d"], ["#62809a", "#496581", "#334863", "#182338"]],
  roofs: [["#8a4453", "#63303f", "#451f31", "#260e1c"], ["#5a5a86", "#403f67", "#2c2a4c", "#151430"], ["#68508a", "#4b3868", "#33264a", "#1b1129"], ["#85494c", "#5f313c", "#411f2f", "#230e1a"]],
  brick: ["#8a4f4a", "#6f3c3f", "#593037"], mortar: "#96736f", stone: ["#e0cdc4", "#b39c97", "#7f6a70", "#33222e"], frame: ["#e6d5c8", "#b9a29a", "#4f3b45"],
  glass: ["#5e78a0", "#3a4b70", "#26304f"], room: ["#fff6cf", "#ffd06c", "#e98f38"], cloth: ["#fff0d8", "#e6b98a", "#a8704f"], leaf: ["#6c9a74", "#3f6e58", "#274a41", "#13271f"], iron: "#171022",
  bloom: [["#e58ba0", "#b8405f", "#701a3a"], ["#e6d2d8", "#bda2b0", "#76596c"], ["#a996d6", "#75589f", "#422e6b"]], shutter: ["#4f6f86", "#35536b", "#1f3448"], shade: "#0d0416", share: 3,
};
const TALL = 640;
const many = (count, make) => Array.from({ length: count }, (_, i) => make(i)).join("");
const down = [0.5, 0, 0.5, 1], across = [0, 0, 1, 0];

/** Tiles on a slope between y0 and y1 (its corners `a` above, `b` below), laid from the eaves up, each a little different. */
function tiles(id, r, [a0, a1], [b0, b1], y0, y1, rows, wide, [lit, mid, low, deep], bend = 0.5) {
  const h = (y1 - y0) / rows, tones = [mix(mid, lit, 0.55), mix(mid, lit, 0.2), mid, mix(mid, low, 0.45), low], edge = (t) => [a0 + (b0 - a0) * t, a1 + (b1 - a1) * t];
  let out = "";
  for (let k = rows - 1; k >= 0; k--) {
    const top = y0 + k * h - 1, foot = y0 + (k + 1) * h, [x0, x1] = edge((k + 1) / rows), count = Math.max(2, Math.round((x1 - x0) / wide)), w = (x1 - x0) / count, by = tones.map(() => "");
    let lip = "", shine = "";
    for (let i = k % 2 ? -0.5 : 0; i < count; i++) {
      const x = x0 + i * w, bow = h * bend, tone = Math.max(0, Math.min(4, Math.floor(r() * 3.2 + (i / count) * 2.2 - 0.3)));
      by[tone] += `M${n(x)} ${n(top)}H${n(x + w)}V${n(foot - bow * 0.4)}Q${n(x + w * 0.5)} ${n(foot + bow)} ${n(x)} ${n(foot - bow * 0.4)}Z`;
      lip += `M${n(x)} ${n(top)}V${n(foot - bow * 0.4)}Q${n(x + w * 0.5)} ${n(foot + bow)} ${n(x + w)} ${n(foot - bow * 0.4)}`;
      shine += `M${n(x + w * 0.18)} ${n(top + h * 0.3)}V${n(foot - bow * 0.55)}`;
    }
    out += `<path d="${lip}" fill="none" stroke="${deep}" stroke-width="2.4" stroke-opacity=".35" transform="translate(.6 1.4)"/>${by.map((d, i) => (d ? `<path d="${d}" fill="${tones[i]}"/>` : "")).join("")}<path d="${lip}" fill="none" stroke="${deep}" stroke-width=".7" stroke-opacity=".75"/><path d="${shine}" stroke="${lit}" stroke-width="1" stroke-opacity=".5" stroke-linecap="round"/>`;
  }
  const slope = `M${a0} ${y0}H${a1}L${b1} ${y1}H${b0}Z`;
  return `<defs>${clip(`${id}k`, `<path d="${slope}"/>`)}${fall(`${id}s`, [[0, "#fff", 0.2], [0.45, "#fff", 0], [1, deep, 0.38]], [0, 0, 1, 0.35])}</defs><path d="${slope}" fill="${low}"/><g clip-path="url(#${id}k)">${out}<path d="${slope}" fill="url(#${id}s)"/></g><path d="${slope}" fill="none" stroke="${deep}" stroke-width="1.5" stroke-linejoin="round"/>`;
}

/** Plaster over brick: light from the left, a shaded side, streaks, and `spots` where it has come off. */
function plaster(c, id, r, [lit, mid, low, deep], x, y, w, h, spots) {
  const chips = spots.map(([cx, cy, k], i) => {
    const d = `M${n(cx - 9 * k)} ${n(cy)}q${n(-1 * k)} ${n(-4 * k)} ${n(3 * k)} ${n(-5 * k)}t${n(6 * k)} ${n(-2 * k)}q${n(3 * k)} ${n(-1 * k)} ${n(6 * k)} ${n(1.5 * k)}t${n(3.5 * k)} ${n(4 * k)}q${n(1 * k)} ${n(4 * k)} ${n(-3 * k)} ${n(5 * k)}t${n(-6 * k)} ${n(1.5 * k)}q${n(-4 * k)} ${n(1.5 * k)} ${n(-6.5 * k)} ${n(-0.5 * k)}T${n(cx - 9 * k)} ${n(cy)}Z`;
    let bricks = "";
    for (let row = 0; row < 5; row++) for (let j = 0; j < 4; j++) bricks += `<rect x="${n(cx - 12 * k + j * 7.2 + (row % 2) * 3.6)}" y="${n(cy - 8.5 * k + row * 3.9)}" width="6.3" height="3.1" rx=".6" fill="${c.brick[Math.floor(r() * 3)]}"/>`;
    return `<defs>${clip(`${id}b${i}`, `<path d="${d}"/>`)}</defs><g clip-path="url(#${id}b${i})"><path d="${d}" fill="${c.mortar}"/>${bricks}<path d="${d}" fill="none" stroke="${deep}" stroke-width="2.6" stroke-opacity=".45" transform="translate(.7 1)"/></g><path d="${d}" fill="none" stroke="${lit}" stroke-width="1" transform="translate(.4 .6)" stroke-opacity=".8"/><path d="${d}" fill="none" stroke="${deep}" stroke-width=".7" stroke-opacity=".6"/>`;
  }).join("");
  const dabs = many(Math.round(h / 9), () => { const px = x + 3 + r() * (w - 12); return `M${n(px)} ${n(y + r() * h)}q3 ${n((r() - 0.5) * 2)} ${n(4 + r() * 6)} 0`; });
  return `<defs>${fall(`${id}w`, [[0, lit], [0.2, mix(lit, mid, 0.65)], [0.62, mid], [0.82, mix(mid, low, 0.55)], [1, low]], across)}</defs><path d="M${x} ${y}h${w}v${h}h${-w}z" fill="url(#${id}w)"/><path d="${dabs}" fill="none" stroke="${low}" stroke-width=".9" stroke-opacity=".4" stroke-linecap="round"/><path d="${dabs}" fill="none" stroke="${lit}" stroke-width=".8" stroke-opacity=".6" stroke-linecap="round" transform="translate(1.5 1.3)"/>${chips}
    <path d="M${x} ${y}v${h}M${x + w} ${y}v${h}" stroke="${deep}" stroke-width="1.6"/><path d="M${x + 1.5} ${y}v${h}" stroke="#fff" stroke-width="1.1" stroke-opacity=".4"/>`;
}
/** A course of stone across the wall. */
const course = (c, x, y, w, h = 4.5) => `<path d="M${x} ${y + h}h${w}v5h${-w}z" fill="${c.shade}" opacity=".16"/><path d="M${x} ${y}h${w}v${h}h${-w}z" fill="url(#stone)" stroke="${c.stone[3]}" stroke-width=".9"/><path d="M${x + 1} ${y + 1}h${w - 2}" stroke="${c.stone[0]}" stroke-width=".9"/>`;

/** Flowers small enough for a window box: five round petals each, a lit one, a yellow middle. */
function blossoms(c, tone, places, k = 1) {
  const [lit, mid, low] = c.bloom[tone], five = (x, y, q, turn) => many(5, (i) => { const a = i * 1.2566 + turn; return `M${n(x + Math.sin(a) * q + q * 0.78)} ${n(y - Math.cos(a) * q)}a${n(q * 0.78)} ${n(q * 0.78)} 0 1 1 ${n(-q * 1.56)} 0a${n(q * 0.78)} ${n(q * 0.78)} 0 1 1 ${n(q * 1.56)} 0`; });
  const all = places.map(([x, y, turn = 0], i) => ({ x, y, d: five(x, y, 1.5 * k * (0.9 + (i % 3) * 0.12), turn) }));
  return `<path d="${all.map((o) => o.d).join("")}" fill="${low}" stroke="${low}" stroke-width="1.1"/><path d="${all.map((o) => o.d).join("")}" fill="${mid}"/><path d="${all.map(({ x, y }) => `M${n(x - 1.7 * k)} ${n(y - 0.9 * k)}q${n(0.7 * k)} ${n(-1.2 * k)} ${n(2 * k)} ${n(-1 * k)}`).join("")}" fill="none" stroke="${lit}" stroke-width="${n(0.9 * k)}" stroke-linecap="round"/><path d="${all.map(({ x, y }) => `M${n(x)} ${n(y)}h.01`).join("")}" stroke="#ffd66b" stroke-width="${n(1.4 * k)}" stroke-linecap="round"/>`;
}
/** Leaves at `places` [x, y, size, turn], in three greens, each with its rib and a little shade under it. */
function leaves(c, r, places) {
  const [lit, mid, low, deep] = c.leaf, by = ["", "", ""];
  let ribs = "", under = "";
  for (const [x, y, s, a] of places) {
    const dx = Math.sin(a), dy = -Math.cos(a), px = -dy, py = dx, P = (u, v) => `${n(x + dx * s * u + px * s * v)} ${n(y + dy * s * u + py * s * v)}`;
    const d = `M${P(0, 0)}C${P(0.1, 0.55)} ${P(0.45, 0.62)} ${P(1, 0)}C${P(0.45, -0.62)} ${P(0.1, -0.55)} ${P(0, 0)}Z`;
    by[Math.min(2, Math.floor(r() * 2.2 + (dx > 0.3 ? 0.8 : 0)))] += d;
    under += d;
    ribs += `M${P(0.1, 0)}L${P(0.85, 0)}`;
  }
  return `<path d="${under}" fill="${deep}" stroke="${deep}" stroke-width="1.3" transform="translate(.5 .8)"/>${[lit, mid, low].map((tone, i) => `<path d="${by[i]}" fill="${tone}"/>`).join("")}<path d="${ribs}" stroke="${deep}" stroke-width=".45" stroke-opacity=".55"/>`;
}
/** Ivy that has climbed along `way` [[x, y, spread], …], thick at its foot, a few tendrils at the end. */
function ivy(c, r, way, count) {
  const P = (t) => { const k = t * (way.length - 1), i = Math.min(way.length - 2, Math.floor(k)), u = k - i; return way[i].map((v, e) => v + (way[i + 1][e] - v) * u); };
  const places = Array.from({ length: count }, () => { const [x, y, w] = P(r() ** 0.72); return [x + (r() - 0.5) * w * 2, y + (r() - 0.5) * 8, 3.6 + r() * 2.6, (r() - 0.5) * 2.6 + (r() < 0.5 ? 2.4 : -2.4)]; }).sort((a, b) => b[1] - a[1]);
  return `<path d="${line(way.flatMap(([x, y, w], i) => (i ? [[(x + way[i - 1][0]) / 2 + (i % 2 ? w : -w) * 0.8, (y + way[i - 1][1]) / 2], [x, y]] : [[x, y]])))}" fill="none" stroke="${c.leaf[3]}" stroke-width="1.1" stroke-opacity=".7"/>${leaves(c, r, places)}`;
}

/** A window: stone round it, a frame set back in the wall, drapes, and either the evening on its glass or somebody's lamp behind it. */
function pane(c, id, r, x, y, w, h, { lit = false, arch = false, shutters = false, box = -1, thing = 0, drapes = true } = {}) {
  const shape = (o) => (arch ? `M${n(x - o)} ${y + h}V${n(y + w / 2)}a${n(w / 2 + o)} ${n(w / 2 + o)} 0 0 1 ${n(w + o * 2)} 0V${y + h}Z` : `M${n(x - o)} ${n(y - o)}h${n(w + o * 2)}V${y + h}h${n(-w - o * 2)}Z`), m = x + w / 2, [cl, cm, cd] = lit ? c.cloth : [mix(c.cloth[0], c.glass[1], 0.35), mix(c.cloth[1], c.glass[1], 0.45), mix(c.cloth[2], c.glass[2], 0.5)];
  const inside = [
    "", // (only the room)
    `<path d="M${m - 0.5} ${y + h}v-9M${m - 4} ${y + h - 9}h7l-1.7-5.5h-3.6z" fill="${mix(c.room[2], "#8a3a1c", 0.45)}" stroke="${mix(c.room[2], "#8a3a1c", 0.45)}" stroke-width="1"/>`,
    `<path d="M${m - 4} ${y + h}l-.8-6h7l-.8 6zM${m - 1} ${y + h - 6}q-5-3-4.5-8 4 1 4.5 6 0-6 3-9 2.5 4-1 9 2-3 5-2.5-1.5 4-6 4.5" fill="${mix(c.room[2], "#5c4a1c", 0.6)}"/>`,
    `<path d="M${m - 5} ${y + h}q-.5-7 3-9l-.6-3.8 2.4 1.7h2l2.4-1.7-.6 3.8q3 2 2.4 9z" fill="${mix(c.room[2], "#5a2236", 0.65)}"/>`,
  ][thing % 4];
  const drape = (s) => { const X = (v) => n(s ? x + w - v : x + v); return `<path d="M${X(-1)} ${y - 1}H${X(w * 0.44)}Q${X(w * 0.4)} ${n(y + h * 0.36)} ${X(w * 0.17)} ${n(y + h * 0.56)}Q${X(w * 0.24)} ${n(y + h * 0.8)} ${X(w * 0.2)} ${y + h}H${X(-1)}Z" fill="${cm}"/><path d="M${X(w * 0.08)} ${y}Q${X(w * 0.12)} ${n(y + h * 0.3)} ${X(w * 0.06)} ${n(y + h * 0.55)}M${X(w * 0.3)} ${y}Q${X(w * 0.28)} ${n(y + h * 0.32)} ${X(w * 0.12)} ${n(y + h * 0.54)}M${X(w * 0.1)} ${n(y + h * 0.6)}V${y + h}" fill="none" stroke="${cd}" stroke-width=".9" stroke-opacity=".8"/><path d="M${X(w * 0.18)} ${y}Q${X(w * 0.2)} ${n(y + h * 0.3)} ${X(w * 0.1)} ${n(y + h * 0.53)}" fill="none" stroke="${cl}" stroke-width="1.2" stroke-opacity=".9"/><path d="M${X(-1)} ${n(y + h * 0.56)}H${X(w * 0.18)}" stroke="${cd}" stroke-width="1.3"/>`; };
  const shut = (s) => { const X = s ? x + w + 3 : x - 11; return `<path d="M${X + 1} ${y + 1}h8v${h}h-8z" fill="${c.shade}" opacity=".2"/><path d="M${X} ${y - 2}h8v${h + 2}h-8z" fill="${c.shutter[1]}" stroke="${c.shutter[2]}" stroke-width=".9"/><path d="${many(Math.floor((h - 4) / 2.6), (i) => `M${X + 1.6} ${n(y + 1.5 + i * 2.6)}h4.8`)}" stroke="${c.shutter[2]}" stroke-width=".9"/><path d="${many(Math.floor((h - 4) / 2.6), (i) => `M${X + 1.6} ${n(y + 2.3 + i * 2.6)}h4.8`)}" stroke="${c.shutter[0]}" stroke-width=".7"/><path d="M${X + 0.8} ${y - 1}v${h}" stroke="${c.shutter[0]}" stroke-width=".8"/>`; };
  const flowers = box < 0 ? "" : `<path d="M${x - 2} ${y + h + 1}h${w + 6}v9h${-w - 6}z" fill="${c.shade}" opacity=".18"/><path d="M${x - 3} ${y + h - 3}h${w + 6}l-1.5 8.5h${-w - 3}z" fill="url(#${id}t)" stroke="${c.walls[0][3]}" stroke-width=".9" stroke-linejoin="round"/><path d="M${x - 2} ${y + h - 1.5}h${w + 4}" stroke="${mix(c.walls[0][0], "#ffffff", 0.3)}" stroke-width=".9"/>${leaves(c, r, Array.from({ length: 17 }, (_, i) => [x - 2 + (i * (w + 4)) / 16, y + h - 3 + r() * 2.5, 3.6 + r() * 2, (r() - 0.5) * 2.2 + (i % 5 === 0 ? 2.8 : 0)]))}${blossoms(c, box, Array.from({ length: 6 }, (_, i) => [x + 0.5 + (i * (w - 1)) / 5, y + h - 6 - (i % 2) * 3 + r() * 1.5, r() * 6]))}`;
  return `<defs>${lit ? round(`${id}g`, [[0, c.room[0]], [0.5, c.room[1]], [1, c.room[2]]], [0.45, 0.5, 0.7]) : fall(`${id}g`, [[0, c.glass[0]], [0.5, c.glass[1]], [1, c.glass[2]]], [0.1, 0, 0.7, 1])}${clip(`${id}c`, `<path d="${shape(0)}"/>`)}${box < 0 ? "" : fall(`${id}t`, [[0, c.walls[0][0]], [0.5, c.walls[0][1]], [1, c.walls[0][2]]], across)}</defs>
    ${shutters ? shut(0) + shut(1) : ""}<path d="${shape(3.4)}" fill="${c.shade}" opacity=".16" transform="translate(1.6 1.8)"/><path d="${shape(3.4)}" fill="url(#stone)" stroke="${c.stone[3]}" stroke-width=".9" stroke-linejoin="round"/>
    <path d="${shape(0)}" fill="url(#${id}g)"/><g clip-path="url(#${id}c)">${lit ? inside : ""}${drapes ? drape(0) + drape(1) : ""}${lit ? "" : `<path d="M${x} ${n(y + h * 0.72)}L${x + w} ${n(y + h * 0.2)}V${n(y + h * 0.4)}L${x} ${n(y + h * 0.92)}Z" fill="#fff" opacity=".28"/>`}<path d="M${x} ${y}h${w}v4h${-w}z" fill="${c.shade}" opacity=".3"/><path d="M${x} ${y}h2.2v${h}h-2.2z" fill="${c.shade}" opacity=".22"/></g>
    <path d="M${m} ${y}V${y + h}M${x} ${n(y + h * 0.4)}h${w}" stroke="${c.frame[2]}" stroke-width="2.6"/><path d="M${m} ${y}V${y + h}M${x} ${n(y + h * 0.4)}h${w}" stroke="${c.frame[0]}" stroke-width="1.7"/><path d="${shape(0)}" fill="none" stroke="${c.frame[2]}" stroke-width="2.8"/><path d="${shape(0)}" fill="none" stroke="${c.frame[0]}" stroke-width="1.7"/>
    <path d="M${x - 5} ${y + h + 4}h${w + 11}v3.5h${-w - 11}z" fill="${c.shade}" opacity=".2"/><path d="M${x - 5.5} ${y + h}h${w + 11}v4.4h${-w - 11}z" fill="url(#stone)" stroke="${c.stone[3]}" stroke-width=".9" stroke-linejoin="round"/><path d="M${x - 4.5} ${y + h + 1}h${w + 9}" stroke="${c.stone[0]}" stroke-width="1"/>${flowers}`;
}
const common = (c) => `${fall("stone", [[0, c.stone[0]], [0.45, c.stone[1]], [1, c.stone[2]]], down)}`;

/** A brick chimney with a pot: x is its left, `foot` its base. */
const stack = (c, r, x, y, w, h) => `<path d="M${x} ${y}h${w}v${h}h${-w}z" fill="${c.mortar}"/>${many(Math.ceil(h / 3.6), (row) => many(3, (i) => { const a = Math.max(x, x + i * 6 - (row % 2) * 3), b = Math.min(x + w, x + i * 6 - (row % 2) * 3 + 5.4); return b - a < 1 ? "" : `<rect x="${n(a)}" y="${n(y + row * 3.6)}" width="${n(b - a)}" height="${n(Math.min(3, y + h - (y + row * 3.6)))}" fill="${c.brick[Math.floor(r() * 3)]}"/>`; }))}<path d="M${x + w * 0.6} ${y}h${n(w * 0.4)}v${h}h${n(-w * 0.4)}z" fill="${c.shade}" opacity=".22"/><path d="M${x} ${y}h${w}v${h}h${-w}z" fill="none" stroke="${c.walls[0][3]}" stroke-width="1.3"/>`;

/** A house as a column: its roof at the top (12 px of pots and chimneys above it), its floors going down out of sight. */
function house(c, i) {
  const wall = c.walls[i], roof = c.roofs[i], r = dice(41 + i * 13), lit = (k) => (k * 7 + i * 3) % 5 < c.share;
  const spots = [[[78, 128, 0.8], [30, 268, 1], [74, 420, 0.9]], [[27, 196, 0.9], [80, 344, 0.8]], [[82, 200, 0.9], [27, 344, 1], [80, 500, 0.8]], [[28, 126, 0.7], [78, 275, 0.9], [30, 420, 1]]][i];
  const floors = many(8, (f) => [20, 62].map((x, s) => pane(c, `p${f}${s}`, r, x, 74 + f * 72, 22, 32, { lit: lit(f * 2 + s), arch: i === 1, shutters: i === 3, thing: f + s * 2 + i, drapes: (f + s + i) % 4 !== 3, box: f % 3 === i % 3 && s === f % 2 ? (i * 2) % 3 : -1 })).join(""));
  const courses = many(4, (f) => course(c, 10, 124 + f * 144, 84));
  const extra = [
    ivy(c, r, [[12, 640, 9], [14, 420, 9], [17, 250, 7], [15, 170, 3]], 170),
    "",
    // a drainpipe with its brackets
    `<path d="M90.5 52V640" stroke="${c.shade}" stroke-width="5" stroke-opacity=".2" transform="translate(1.5 0)"/><path d="M90 52V640" stroke="${c.iron}" stroke-width="4"/><path d="M89 52V640" stroke="${mix(c.iron, "#ffffff", 0.45)}" stroke-width="1"/>${many(6, (k) => `<path d="M86.5 ${90 + k * 96}h7v3h-7z" fill="${c.iron}"/>`)}`,
    ivy(c, r, [[94, 640, 7], [92, 470, 7], [88, 380, 5], [90, 320, 2]], 100),
  ][i];
  const tops = [
    // a roof terrace: a parapet with turned balusters, a lemon tree and lavender in pots
    () => `${course(c, 6, 18, 92, 6)}<path d="M10 24h84v17H10z" fill="${mix(wall[2], c.shade, 0.35)}"/>${many(9, (k) => `<path d="M${14 + k * 9.2} 24.5h4.4l-.9 2.5q2.6 4.5 0 9l.9 4h-4.4l.9-4q-2.6-4.5 0-9z" fill="${k > 6 ? c.stone[2] : c.stone[1]}" stroke="${c.stone[3]}" stroke-width=".7"/>`)}${course(c, 8, 40, 88, 5)}
      <path d="M22 9.5h13l-2 9H24z" fill="${c.walls[0][1]}" stroke="${c.walls[0][3]}" stroke-width="1"/><path d="M21 8h15v3H21z" fill="${c.walls[0][0]}" stroke="${c.walls[0][3]}" stroke-width=".9"/>${leaves(c, r, Array.from({ length: 22 }, (_, k) => [28.5 + Math.sin(k) * 5, 7 - r() * 3, 4.5 + r(), Math.sin(k * 1.7) * 1.9]))}<path d="M24 4h.01M31 1.5h.01M34 5.5h.01" stroke="#ffcf4a" stroke-width="3" stroke-linecap="round"/>
      <path d="M66 10.5h15l-2 8H68z" fill="${c.walls[0][1]}" stroke="${c.walls[0][3]}" stroke-width="1"/><path d="M65 9h17v3H65z" fill="${c.walls[0][0]}" stroke="${c.walls[0][3]}" stroke-width=".9"/>${many(9, (k) => `<path d="M${68 + k * 1.4} 9q${n((k - 4) * 0.5)}-4 ${n((k - 4) * 0.9)}-7.5" stroke="${c.leaf[1]}" stroke-width=".8" fill="none"/><path d="M${n(68 + k * 1.4 + (k - 4) * 0.7)} 4.5l${n((k - 4) * 0.2)}-3" stroke="${c.bloom[2][k % 2]}" stroke-width="2" stroke-linecap="round" stroke-dasharray=".1 1.5"/>`)}`,
    // slates on a mansard, an iron crest along its ridge, a round window
    () => `${many(12, (k) => `<path d="M${15 + k * 6.7} 14v-4.5m-1.8 1.5q1.8-3.5 3.6 0" fill="none" stroke="${c.iron}" stroke-width="1"/>`)}${tiles("m", r, [14, 90], [6, 98], 14, 47, 5, 7.4, roof, 0.55)}<path d="M11 12.5h82v3.5H11z" fill="${roof[1]}" stroke="${roof[3]}" stroke-width="1.2"/><path d="M12.5 13.6h60" stroke="${roof[0]}" stroke-width="1"/>
      <circle cx="53.5" cy="34" r="12.5" fill="${c.shade}" opacity=".28"/><circle cx="52" cy="32" r="12" fill="url(#stone)" stroke="${c.stone[3]}" stroke-width="1"/><defs>${round("oe", [[0, c.room[0]], [0.5, c.room[1]], [1, c.room[2]]], [0.4, 0.45, 0.65])}</defs><circle cx="52" cy="32" r="8" fill="url(#oe)" stroke="${c.frame[2]}" stroke-width="1"/><path d="M52 24v16M44 32h16" stroke="${c.frame[2]}" stroke-width="2.4"/><path d="M52 24v16M44 32h16" stroke="${c.frame[0]}" stroke-width="1.5"/>${course(c, 4, 46, 96, 6)}`,
    // sheets of metal bent over a barrel roof, seam by seam
    () => { const d = "M7 46C7 24 20 14 34 14h36c14 0 27 10 27 32z"; return `<defs>${fall("ba", [[0, roof[2]], [0.18, roof[0]], [0.34, mix(roof[0], "#ffffff", 0.35)], [0.5, roof[1]], [0.8, roof[2]], [1, roof[3]]], across)}${fall("bb", [[0, "#fff", 0.28], [0.4, "#fff", 0], [1, roof[3], 0.45]], down)}${clip("bc", `<path d="${d}"/>`)}</defs><path d="${d}" fill="url(#ba)"/><path d="${d}" fill="url(#bb)"/><g clip-path="url(#bc)">${[[18, 27], [30, 37], [42, 45.5], [52, 52], [62, 58.5], [74, 67], [86, 77]].map(([a, b]) => `<path d="M${a} 47C${a} 32 ${b - (52 - b) * 0.1} 20 ${b} 13" fill="none" stroke="${roof[3]}" stroke-width="1.5" stroke-opacity=".8"/><path d="M${a - 1.2} 47C${a - 1.2} 32 ${b - 1 - (52 - b) * 0.1} 20 ${b - 1} 13" fill="none" stroke="#fff" stroke-width=".9" stroke-opacity=".45"/>`).join("")}<path d="M8 34Q52 27 96 34" fill="none" stroke="${roof[3]}" stroke-width=".8" stroke-opacity=".5"/></g><path d="${d}" fill="none" stroke="${roof[3]}" stroke-width="1.5"/><path d="M48.5 14v-4.5h7V14z" fill="${roof[1]}" stroke="${roof[3]}" stroke-width="1.1"/><path d="M46 9.5q6-6 12 0z" fill="${roof[0]}" stroke="${roof[3]}" stroke-width="1.1"/>${course(c, 4, 45, 96, 6)}`; },
    // clay tiles, and a fat little chimney
    () => `${stack(c, r, 66, 4, 15, 14)}<path d="M63.5 1.5h20v4.5h-20z" fill="url(#stone)" stroke="${c.stone[3]}" stroke-width="1"/>${tiles("m", r, [12, 92], [3, 101], 15, 48, 4, 8.6, roof)}<path d="M11 13q3-2.5 6.8 0t6.8 0 6.8 0 6.8 0 6.8 0 6.8 0 6.8 0 6.8 0 6.8 0 6.8 0 6.8 0 6.8 0v4H11z" fill="${roof[1]}" stroke="${roof[3]}" stroke-width="1" stroke-linejoin="round"/>`,
  ];
  return [`<defs>${common(c)}${fall("eave", [[0, c.shade, 0.42], [1, c.shade, 0]], down)}</defs>${plaster(c, "a", r, wall, 10, 40, 84, TALL, spots)}${courses}${extra === "" || i === 2 ? extra : ""}${floors}${i === 0 || i === 3 ? extra : ""}${tops[i]()}${i === 0 ? `<path d="M10 45h84v9H10z" fill="url(#eave)"/>` : `<path d="M10 51h84v12H10z" fill="url(#eave)"/>`}`, 104, TALL];
}

/** The window a letter leaves from or comes to: big and open under an awning, somebody's light on behind it. */
function home(c, whose) {
  const night = c === NIGHT, r = dice(77 + whose * 9), roof = c.roofs[whose ? 2 : 0];
  const wall = whose ? (night ? ["#8a6f9c", "#6a5078", "#493656", "#25172f"] : ["#efe3fb", "#d9c4ec", "#b094cd", "#6c4f8c"]) : night ? ["#b37f63", "#93644f", "#694236", "#37201d"] : ["#fff0cd", "#ffd9a0", "#e5ad66", "#95602c"];
  const [ca, cb, cd] = whose ? (night ? ["#5f9c98", "#3d7a77", "#1f4a4e"] : ["#8fd0c6", "#4f9f97", "#2c6a69"]) : night ? ["#d0566c", "#a03049", "#5c152c"] : ["#ff8f9c", "#e4506a", "#a3254a"], paper = night ? "#f3dfd0" : "#fffaf2";
  const arch = "M40 186v-48c0-26 20-42 48-42s48 16 48 42v48z", S = 9, wide = 114 / S;
  const awning = many(S, (i) => { const a = 31 + i * wide, b = a + wide, ta = 46 + (i * 84) / S, tb = ta + 84 / S, tone = i % 2 ? paper : cb; return `<path d="M${n(ta)} 74L${n(tb)} 74Q${n((tb + b) / 2 + (i - 4) * 0.8)} 86 ${n(b)} 99V104q${n(-wide / 2)} 9 ${n(-wide)} 0V99Q${n((ta + a) / 2 + (i - 5) * 0.8)} 86 ${n(ta)} 74Z" fill="${tone}"/><path d="M${n(a)} 99H${n(b)}V104q${n(-wide / 2)} 9 ${n(-wide)} 0z" fill="${i % 2 ? mix(paper, c.stone[2], 0.45) : cd}" opacity=".55"/>`; });
  const seams = many(S + 1, (i) => { const a = 31 + i * wide, t = 46 + (i * 84) / S; return `M${n(t)} 74Q${n((t + a) / 2 + (i - 4.5) * 0.8)} 86 ${n(a)} 99V104`; });
  const drape = (s) => { const X = (v) => (s ? 176 - v : v); return `<path d="M${X(38)} 96H${X(74)}C${X(72)} 118 ${X(62)} 138 ${X(48)} 148C${X(54)} 160 ${X(55)} 172 ${X(53)} 188H${X(38)}Z" fill="url(#dr${s})" stroke="${cd}" stroke-width=".8"/><path d="M${X(46)} 104C${X(48)} 122 ${X(46)} 136 ${X(43)} 146M${X(55)} 98C${X(56)} 118 ${X(52)} 134 ${X(45)} 146M${X(64)} 98C${X(63)} 116 ${X(57)} 134 ${X(47)} 146M${X(45)} 152C${X(48)} 162 ${X(48)} 174 ${X(47)} 186" fill="none" stroke="${cd}" stroke-width=".9" stroke-opacity=".6"/><path d="M${X(50)} 100C${X(52)} 118 ${X(49)} 134 ${X(44)} 145M${X(60)} 98C${X(60)} 116 ${X(54)} 134 ${X(46)} 146" fill="none" stroke="#fff" stroke-width="1.1" stroke-opacity=".45"/><path d="M${X(39)} 146q6 4 11 1l.5 4q-6 3-11.5 0z" fill="#f3c35a" stroke="#8d5a1a" stroke-width=".8"/>`; };
  const room = `<path d="${arch}" fill="url(#room)"/><g clip-path="url(#ar)"><path d="${many(12, (k) => `M${44 + k * 8} 92V170`)}" stroke="${c.room[2]}" stroke-width="2.6" stroke-opacity=".16"/><path d="M36 168h104v20H36z" fill="${mix(c.room[2], "#8a4a1c", 0.35)}" opacity=".7"/>
      <path d="M100 124h22v2.6h-22z" fill="#a8683a"/><path d="M102 124v-9h3v9zM105.5 124v-11h2.6v11zM108.6 124v-8h3.2v8zM112.5 124l2.4-9 2.8.8-2.4 8.2z" fill="${ca}"/><path d="M105.5 124v-11h2.6v11zM112.5 124l2.4-9 2.8.8-2.4 8.2z" fill="${c.bloom[2][1]}"/><path d="M56 120h15v13H56z" fill="${paper}" stroke="#a8683a" stroke-width="1.6"/><path d="M63.5 130.5c-3.5-2.5-4.6-4.2-3.8-5.7.8-1.4 2.9-1.2 3.8.3.9-1.5 3-1.7 3.8-.3.8 1.5-.3 3.2-3.8 5.7z" fill="#e4506a"/>
      <circle cx="88" cy="122" r="30" fill="url(#gl)"/><path d="M88 96v13" stroke="#7a4a2c" stroke-width="1.3"/><path d="M76 121q1.5-12 12-12t12 12q-12 3.5-24 0z" fill="url(#sh)" stroke="#a86a2c" stroke-width="1"/><path d="M80.5 121q1.5-9 5-11.5M95.5 121q-1.5-9-5-11.5M88 122v-12.5" fill="none" stroke="#d99a45" stroke-width=".7"/><circle cx="88" cy="123.5" r="2.6" fill="#fffbe6"/>${drape(0)}${drape(1)}<path d="${arch}" fill="none" stroke="${c.shade}" stroke-width="9" stroke-opacity=".25" transform="translate(2 3)"/></g>`;
  const dentils = many(22, (k) => `M${12.4 + k * 7} 68.5h3.6v4h-3.6z`), spots = whose ? [[30, 230, 1.1], [146, 330, 1.2], [88, 420, 1.2]] : [[146, 214, 1.1], [88, 322, 1.2], [30, 420, 1]];
  const climb = whose ? ivy(c, r, [[156, 640, 10], [154, 430, 11], [152, 280, 9], [148, 150, 6], [138, 118, 5]], 250) : ivy(c, r, [[20, 640, 10], [22, 430, 11], [26, 280, 9], [28, 150, 6], [36, 118, 5]], 250);
  const roses = blossoms(c, whose ? 1 : 0, Array.from({ length: 16 }, (_, k) => [(whose ? 153 : 25) + Math.sin(k * 2.3) * 7 + (k < 3 ? (whose ? -8 : 6) : 0), 126 + k * 22 + r() * 8, r() * 6]), 1.5);
  return [
    `<defs>${common(c)}${fall("eave", [[0, c.shade, 0.42], [1, c.shade, 0]], down)}${round("room", [[0, c.room[0]], [0.45, mix(c.room[1], c.room[0], 0.35)], [1, c.room[2]]], [88, 124, 74], true)}${round("gl", [[0, "#fffbe0", 0.95], [0.5, "#fff0b8", 0.45], [1, "#ffe6a0", 0]], [0.5, 0.5, 0.5])}${fall("sh", [[0, "#ffe9a8"], [1, "#fffdf0"]], down)}${clip("ar", `<path d="${arch}"/>`)}${fall("dr0", [[0, ca], [0.5, cb], [1, cd]], [0, 0, 1, 0.4])}${fall("dr1", [[0, cb], [0.6, cb], [1, cd]], [0, 0, 1, 0.4])}${fall("awn", [[0, "#fff", 0.42], [0.35, "#fff", 0.06], [1, c.shade, 0.24]], down)}${fall("awx", [[0, "#fff", 0.12], [0.6, "#fff", 0], [1, c.shade, 0.28]], across)}</defs>
     ${plaster(c, "a", r, wall, 12, 62, 152, TALL, spots)}${course(c, 12, 244, 152)}${course(c, 12, 412, 152)}<path d="M12 72h152v14H12z" fill="url(#eave)"/>
     ${many(5, (f) => pane(c, `q${f}a`, r, 40, 264 + f * 84, 26, 40, { lit: f % 2 === 0, thing: f + whose, shutters: true, box: f === 1 ? 1 : -1 }) + pane(c, `q${f}b`, r, 110, 264 + f * 84, 26, 40, { lit: f % 3 === 1, thing: f + 2, shutters: true, box: f === 0 ? 0 : -1 }))}
     ${tiles("m", r, [28, 148], [4, 172], 18, 61, 5, 9.6, roof)}<path d="M26 15.5${many(12, () => "q5-3.5 10.3 0")}v4.5H26z" fill="${roof[1]}" stroke="${roof[3]}" stroke-width="1.1" stroke-linejoin="round"/>${course(c, 2, 60, 172, 7)}<path d="${dentils}" fill="${c.stone[1]}" stroke="${c.stone[3]}" stroke-width=".6"/>
     <path d="M35 186v-48c0-30 23-47.5 53-47.5s53 17.5 53 47.5v48z" fill="${c.shade}" opacity=".18" transform="translate(2.5 2)"/><path d="M34 186v-48c0-30 23-47.5 54-47.5s54 17.5 54 47.5v48z" fill="url(#stone)" stroke="${c.stone[3]}" stroke-width="1.1"/>${many(11, (k) => { const a = -1.5 + k * 0.3, s = Math.sin(a), q = -Math.cos(a); return `<path d="M${n(88 + s * 49)} ${n(138 + q * 42)}L${n(88 + s * 54)} ${n(138 + q * 47)}" stroke="${c.stone[3]}" stroke-width=".7" stroke-opacity=".6"/>`; })}
     ${room}<path d="${arch}" fill="none" stroke="${c.frame[2]}" stroke-width="4"/><path d="${arch}" fill="none" stroke="${c.frame[0]}" stroke-width="2.6"/>
     <path d="M34 100q54 26 108 0v14q-54 18-108 0z" fill="${c.shade}" opacity=".2"/>${awning}<path d="M46 74h84q14 10 15 25v5${many(S, () => `q${n(-wide / 2)} 9 ${n(-wide)} 0`)}v-5q1-15 15-25z" fill="url(#awn)"/><path d="M46 74h84q14 10 15 25v5${many(S, () => `q${n(-wide / 2)} 9 ${n(-wide)} 0`)}v-5q1-15 15-25z" fill="url(#awx)"/><path d="${seams}" fill="none" stroke="${cd}" stroke-width=".8" stroke-opacity=".6"/><path d="M31 99H145" stroke="${cd}" stroke-width=".9" stroke-opacity=".5"/><path d="M46 74h84q14 10 15 25v5${many(S, () => `q${n(-wide / 2)} 9 ${n(-wide)} 0`)}v-5q1-15 15-25z" fill="none" stroke="${cd}" stroke-width="1.3" stroke-linejoin="round"/><path d="M44 72.5h88v3.5H44z" fill="url(#stone)" stroke="${c.stone[3]}" stroke-width=".9"/>
     ${climb}${roses}`,
    176, TALL,
  ];
}
/** What is in front of whoever stands at that window: the stone sill on its corbels, and a trough of flowers. Its top is y = 13. */
function sill(c, whose) {
  const r = dice(55 + whose), wood = whose ? c.shutter : [c.walls[0][0], c.walls[0][1], c.walls[0][3]], places = Array.from({ length: 13 }, (_, i) => [13 + i * 9.8, 22 - (i % 3) * 3.6 + r() * 2, r() * 6]);
  const green = Array.from({ length: 58 }, (_, i) => [9 + (i * 126) / 57 + (r() - 0.5) * 5, 26 + r() * 4, 5 + r() * 3, (r() - 0.5) * 2.6]), hang = Array.from({ length: 26 }, (_, i) => { const at = [18, 52, 96, 128][i % 4]; return [at + (r() - 0.5) * 11, 30 + r() * 17, 4 + r() * 2.5, 2.2 + r() * 1.9]; });
  return [
    `<defs>${common(c)}${fall("tr", [[0, wood[0]], [0.5, wood[1]], [1, mix(wood[1], wood[2], 0.6)]], [0, 0, 1, 0.3])}</defs>
     <path d="M12 26h122v26H12z" fill="${c.shade}" opacity=".2" transform="translate(3 6)"/><path d="M20 50q0 9 9 9V50zM124 50q0 9-9 9V50z" fill="url(#stone)" stroke="${c.stone[3]}" stroke-width=".9"/>
     <path d="M4 13h136v7H4z" fill="url(#stone)" stroke="${c.stone[3]}" stroke-width="1.1"/><path d="M5.5 14.5h133" stroke="${c.stone[0]}" stroke-width="1.2"/>
     <path d="M12 26h120l-4 25H16z" fill="url(#tr)" stroke="${wood[2]}" stroke-width="1.2" stroke-linejoin="round"/><path d="M10 24h124v5H10z" fill="${wood[0]}" stroke="${wood[2]}" stroke-width="1"/><path d="M18 33h108l-2.6 14H20.6z" fill="none" stroke="${wood[2]}" stroke-width=".9" stroke-opacity=".7"/><path d="M19 34h106" stroke="#fff" stroke-width=".9" stroke-opacity=".5"/>${many(3, (i) => `<path transform="translate(${38 + i * 34} 41)" d="M0 4C-4 1.4-5.3-.9-4.4-2.9-3.5-4.8-1-4.6 0-2.7 1-4.6 3.5-4.8 4.4-2.9 5.3-.9 4 1.4 0 4z" fill="${c.stone[0]}" stroke="${wood[2]}" stroke-width=".7"/>`)}
     ${leaves(c, r, [...hang, ...green])}${blossoms(c, whose ? 2 : 0, places.filter((_, i) => i % 3), 1.9)}${blossoms(c, 1, places.filter((_, i) => i % 3 === 0), 1.7)}${blossoms(c, whose ? 2 : 0, hang.slice(0, 7).map(([x, y]) => [x, y + 3]), 1.15)}`,
    144, 64,
  ];
}

/** The low roofs along the bottom, over and over. Their ridges run at y = 34. */
export const LOW_WIDE = 540;
function lows(c) {
  const r = dice(91), list = [[0, 96, 0, 34], [92, 82, 2, 38], [170, 112, 1, 32], [278, 74, 3, 38], [348, 104, 0, 33], [448, 96, 2, 36]];
  return [
    `<defs>${common(c)}${fall("eave", [[0, c.shade, 0.45], [1, c.shade, 0]], down)}</defs>${list.map(([x, w, i, y], k) => {
      const m = x + w / 2, wall = c.walls[(i + k) % 4], roof = c.roofs[i], id = `l${k}`, dormer = k % 2 === 0;
      return `${plaster(c, id, r, wall, x + 6, y + 44, w - 12, 170, k % 2 ? [[x + w - 22, y + 92, 0.8]] : [[x + 20, y + 98, 0.8]])}<path d="M${x + 6} ${y + 46}h${w - 12}v12h${12 - w}z" fill="url(#eave)"/>
        ${w > 90 ? pane(c, `${id}a`, r, m - 30, y + 62, 19, 26, { lit: k % 4 === 0 || c === NIGHT, thing: k + 1, box: k === 2 ? 2 : -1 }) + pane(c, `${id}b`, r, m + 11, y + 62, 19, 26, { lit: k % 4 === 2, thing: k + 2, box: k === 0 ? 0 : -1 }) : pane(c, `${id}a`, r, m - 10, y + 62, 20, 26, { lit: true, thing: k, box: k === 1 ? 1 : -1 })}
        ${tiles(`${id}t`, r, [x + 16, x + w - 16], [x - 2, x + w + 2], y, y + 46, 5, 8.8, roof)}
        <path d="M${x + 14} ${y - 1.5}${many(Math.round((w - 28) / 8), () => `q${n((w - 28) / Math.round((w - 28) / 8) / 2)}-3 ${n((w - 28) / Math.round((w - 28) / 8))} 0`)}v4H${x + 14}z" fill="${roof[1]}" stroke="${roof[3]}" stroke-width="1" stroke-linejoin="round"/>
        ${dormer ? `<path d="M${m - 12} ${y + 16}l15-9 13 9v20h-24z" fill="${c.shade}" opacity=".22" transform="translate(3 2)"/><path d="M${m - 10} ${y + 17}h20v18h-20z" fill="${wall[1]}" stroke="${wall[3]}" stroke-width="1"/>${pane(c, `${id}d`, r, m - 5.5, y + 20, 11, 13, { lit: true, thing: 0, drapes: false })}<path d="M${m - 14} ${y + 18.5}L${m} ${y + 6.5}L${m + 14} ${y + 18.5}L${m + 11.5} ${y + 20.5}L${m} ${y + 11}L${m - 11.5} ${y + 20.5}Z" fill="${roof[0]}" stroke="${roof[3]}" stroke-width="1.1" stroke-linejoin="round"/>` : `<path d="M${m - 8} ${y + 15}h15l2 15h-19z" fill="${c.glass[1]}" stroke="${roof[3]}" stroke-width="2.4" stroke-linejoin="round"/><path d="M${m - 8} ${y + 15}h15l2 15h-19z" fill="none" stroke="${c.frame[1]}" stroke-width="1.1" stroke-linejoin="round"/><path d="M${m - 5} ${y + 27}l9-10 2.5 1-8 9z" fill="#fff" opacity=".5"/>`}
        <path d="M${x - 3} ${y + 45}h${w + 6}v3.5h${-w - 6}z" fill="${mix(c.iron, roof[2], 0.45)}" stroke="${roof[3]}" stroke-width="1"/><path d="M${x - 2} ${y + 46}h${w + 4}" stroke="#fff" stroke-width=".8" stroke-opacity=".4"/>`;
    }).join("")}`,
    LOW_WIDE + 6, 260,
  ];
}
const chimney = (c) => {
  const r = dice(12);
  let bricks = "";
  for (let row = 0; row < 12; row++) for (let i = 0; i < 5; i++) { const a = Math.max(12, 9 + i * 8 - (row % 2) * 4), b = Math.min(40, 9 + i * 8 - (row % 2) * 4 + 7.2); if (b - a > 1) bricks += `<rect x="${n(a)}" y="${18 + row * 4}" width="${n(b - a)}" height="3.3" rx=".5" fill="${c.brick[Math.floor(r() * 3)]}"/>`; }
  return [`<defs>${common(c)}${fall("cs", [[0, "#fff", 0.25], [0.4, "#fff", 0], [1, c.shade, 0.42]], across)}${fall("pt", [[0, c.walls[0][0]], [0.45, c.walls[0][1]], [1, c.walls[0][2]]], across)}</defs><path d="M12 16h28v46H12z" fill="${c.mortar}"/>${bricks}<path d="M12 16h28v46H12z" fill="url(#cs)"/><path d="M12 16h28v6H12z" fill="${c.shade}" opacity=".3"/><path d="M12 16h28v46H12z" fill="none" stroke="${c.walls[0][3]}" stroke-width="1.5"/>
    <path d="M17 1.5h18l-2 7H19z" fill="url(#pt)" stroke="${c.walls[0][3]}" stroke-width="1.2" stroke-linejoin="round"/><path d="M17 2.5h18" stroke="${c.shade}" stroke-width="2" stroke-opacity=".6"/><path d="M7 8h38v5H7z" fill="url(#stone)" stroke="${c.stone[3]}" stroke-width="1.1"/><path d="M10 13h32v4H10z" fill="${c.stone[2]}" stroke="${c.stone[3]}" stroke-width="1"/><path d="M8 9.2h35" stroke="${c.stone[0]}" stroke-width="1.1"/>`, 52, 62];
};

/** The town by day or by night: made when it's needed. */
export const townSprites = (dark) => {
  const c = dark ? NIGHT : DAY;
  return { ...Object.fromEntries([0, 1, 2, 3].map((i) => [`house${i}`, house(c, i)])), home0: home(c, 0), home1: home(c, 1), sill0: sill(c, 0), sill1: sill(c, 1), lows: lows(c), chimney: chimney(c) };
};
