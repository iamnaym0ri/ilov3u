// The cats of "boop the cats": heads with ears, fur that lies away from the nose, markings with hairy edges, and the paws they hold on
// with. How one is made: ears behind (outside fur, a pink inside, long hairs across it), the head over them with a fringe, its markings,
// light and shade along the fur, two soft puffs for a muzzle, wet nose, eyes under a lid, whiskers. Light from above left.
import { blade, clip, dice, fall, furry, hairs, line, mix, n, round } from "../_kit/ink.js";

// The head's own units; a sprite has some air round it for ears, whiskers and hats.
export const FACE = { w: 140, h: 108, x: 14, y: 20, chin: 101 };
export const PAWS = { w: 112, h: 36 };

const INK = "#46152a";
const COATS = {
  calico: { lit: "#ffffff", fur: "#fff5ea", low: "#e9cbbd", deep: "#84505a", iris: ["#a8641a", "#f0b244", "#ffe79a"], ears: [["#ffc793", "#f0a063", "#c96f35"], ["#7d5e6d", "#543c49", "#33212c"]] },
  grey: { lit: "#fbfaff", fur: "#d2cde2", low: "#a49bc1", deep: "#574b77", mark: "#857ba6", iris: ["#2c6295", "#67b2dc", "#c9f1fb"] },
  black: { lit: "#a48aa9", fur: "#5b4557", low: "#35232f", deep: "#24131d", mark: "#3a2733", iris: ["#c07a12", "#f6c646", "#fff3a6"], pale: true },
  chonk: { lit: "#fff0d0", fur: "#f9c184", low: "#e2914c", deep: "#8d481d", mark: "#dd8038", iris: ["#4a7030", "#93c257", "#dcf3a0"], wide: true },
  sleepy: { lit: "#ffffff", fur: "#f3e8fb", low: "#cdb5e8", deep: "#684a92", mark: "#c9aee6", iris: ["#6a4fa8", "#a98be0", "#e3d3fb"] },
};

/** Which way the fur lies: away from the nose, and down along the cheeks. */
const flow = (x, y) => Math.atan2(y - 57 + (Math.abs(x - 56) > 18 && y > 44 ? 7 : 0), (x - 56) * 1.12);
const wider = (points, k, low) => (k === 1 ? points : points.map(([x, y]) => [56 + (x - 56) * (k + Math.max(0, y - 46) * low), y]));
const HEAD = [[56, 21.5], [68, 22.4], [79.5, 27], [88.4, 37], [92.6, 49.5], [93, 62.5], [85, 74.5], [71, 81], [56, 82.4], [41, 81], [27, 74.5], [19, 62.5], [19.4, 49.5], [23.6, 37], [32.5, 27], [44, 22.4]];
const EAR = [[27, 46], [22.4, 34], [19.6, 19], [20.6, 7.4], [24, 3.4], [29, 5.2], [39.5, 12.6], [49.5, 22.5], [54, 33], [40, 46]];
const EAR_IN = [[28.6, 40], [25.4, 29], [23.8, 18], [25.4, 11.2], [29, 12], [37, 18.4], [44.4, 26.5], [40, 36]];
const other = (points) => points.map(([x, y]) => [112 - x, y]).reverse();

const HEAR = { L: (x, y) => Math.atan2(4 - y, 27 - x), R: (x, y) => Math.atan2(4 - y, 85 - x) };

function markings(coat, c, hair) {
  const spot = (points, [lit, mid, low], id, seed) => {
    const d = furry(points, flow, { seed, long: 3.4, step: 1.9, stand: 0.25 });
    return `<defs>${round(id, [[0, lit], [0.5, mid], [1, low]], [0.35, 0.25, 0.85])}${clip(`${id}c`, `<path d="${d}"/>`)}</defs><path d="${d}" fill="url(#${id})"/><g clip-path="url(#${id}c)"><path d="${hair}" stroke="${low}" stroke-width=".7" stroke-opacity=".55" fill="none"/><path d="${hair}" stroke="${lit}" stroke-width=".55" stroke-opacity=".6" fill="none" transform="translate(-1.2 .9)"/></g>`;
  };
  // A stripe is brushed on hair by hair along its line, thick in the middle.
  const stripe = (points, wide, seed) => {
    const r = dice(seed), run = line(points);
    const P = (t) => { const k = t * (points.length - 1), i = Math.min(points.length - 2, Math.floor(k)), u = k - i; return [0, 1].map((e) => points[i][e] + (points[i + 1][e] - points[i][e]) * u); };
    let d = "";
    for (let i = 0; i < 34; i++) {
      const t = r(), [x, y] = P(t), w = wide * Math.sin(Math.PI * (0.12 + t * 0.76)) * (r() - 0.5), a = flow(x, y), l = 2.4 + r() * 2.6;
      const [q, p] = P(Math.min(1, t + 0.05)), len = Math.hypot(q - x, p - y) || 1, nx = -(p - y) / len, ny = (q - x) / len;
      d += `M${n(x + nx * w - Math.cos(a) * l * 0.5)} ${n(y + ny * w - Math.sin(a) * l * 0.5)}l${n(Math.cos(a) * l)} ${n(Math.sin(a) * l)}`;
    }
    return `<path d="${run}" stroke="${c.mark}" stroke-width="${n(wide * 0.62)}" stroke-linecap="round" stroke-opacity=".72" fill="none"/><path d="${d}" stroke="${c.mark}" stroke-width=".95" stroke-linecap="round" stroke-opacity=".85" fill="none"/>`;
  };
  if (coat === "calico")
    return spot([[17, 30], [30, 22], [44, 20], [50, 27], [49, 38], [42, 45.5], [31, 47], [20, 50], [14, 42]], ["#ffcf9d", "#f0a063", "#c9733a"], "s1", 3) +
      spot([[64, 18], [80, 22], [96, 34], [94, 49], [85, 46], [77, 40], [68, 36], [61, 28]], ["#8b6b7a", "#553d4a", "#33212c"], "s2", 8) +
      spot([[80, 78], [90, 66], [98, 70], [92, 84]], ["#ffcf9d", "#f0a063", "#c9733a"], "s3", 4);
  const brow = [[[47, 23], [48.2, 28], [48, 34.5]], [[56, 21], [56, 28], [56, 36]], [[65, 23], [63.8, 28], [64, 34.5]]], cheeks = [[[20, 52], [25, 54], [31, 54]], [[21, 60.5], [26, 60.5], [31.5, 59]], [[25, 68], [30, 66.5], [34.5, 64]]];
  const both = [...cheeks, ...cheeks.map((one) => one.map(([x, y]) => [112 - x, y]))];
  if (coat === "grey") return [...brow, [[38, 26], [39.5, 30], [38, 35]], [[74, 26], [72.5, 30], [74, 35]]].map((p, i) => stripe(p, 4, 11 + i)).join("") + both.map((p, i) => stripe(p, 3.4, 31 + i)).join("");
  if (coat === "chonk") {
    const bib = furry([[56, 52], [61, 55], [70, 58.5], [77, 66], [73, 78], [56, 86], [39, 78], [35, 66], [42, 58.5], [51, 55]], flow, { seed: 6, long: 3.2, step: 2 });
    return brow.map((p, i) => stripe(p, 5, 11 + i)).join("") + both.map((p, i) => stripe(wider(p, 1.12, 0.003), 4, 31 + i)).join("") +
      `<defs>${round("bib", [[0, "#ffffff"], [0.6, "#fff6e4"], [1, "#f3d6ab"]], [0.42, 0.25, 0.8])}</defs><path d="${bib}" fill="url(#bib)"/>`;
  }
  if (coat === "sleepy") return [[[44, 25], [45, 30], [44.5, 35]], [[52, 23], [52.5, 28], [52, 34]]].map((p, i) => stripe(p, 3.4, 11 + i)).join("") + both.map((p, i) => stripe(p, 2.6, 31 + i)).join("");
  // the black one: only a paler chest of hair under the chin and a shine on the forehead
  return `<path d="${hairs(46, (r) => [42 + r() * 28, 74 + r() * 7], flow, { seed: 5, long: [3, 5] })}" stroke="#8d7288" stroke-width=".8" stroke-opacity=".7" stroke-linecap="round" fill="none"/>`;
}

const EYE = [[39.6, 52], [72.4, 52]];
const EYES = {
  open: (c) => EYE.map(([x, y]) => iris(c, x, y, 8.1, 8.7, 5.8, 7.1)).join(""),
  wow: (c) => EYE.map(([x, y]) => iris(c, x, y, 9.1, 9.6, 3.5, 4.4)).join(""),
  happy: (c) => EYE.map(([x]) => lid(c, `M${x - 7.4} 55.4Q${x} 44.4 ${x + 7.4} 55.4`, x, 1)).join(""),
  closed: (c) => EYE.map(([x]) => lid(c, `M${x - 7} 52.4Q${x} 59.6 ${x + 7} 52.4`, x, -1)).join(""),
  squeeze: (c) => [[`M33 46Q40 48.700 46 52.400Q40 55.200 33.400 58.600`], [`M79 46Q72 48.700 66 52.400Q72 55.200 78.600 58.600`]].map(([d]) => `<path d="${d}" fill="none" stroke="${c.pale ? "#ffe9c4" : INK}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`).join(""),
  // just woken, and sulking about it: the lids hang half over the eyes
  grumpy: (c) => EYE.map(([x, y], i) => {
    const s = i ? -1 : 1, cut = `M${x - 10} ${n(y - 1.6 - s * 1)}Q${x} ${n(y - 2.2)} ${x + 10} ${n(y - 1.6 + s * 1)}`;
    return `<defs>${clip(`g${i}`, `<path d="${cut}V${y + 13}H${x - 10}Z"/>`)}</defs><g clip-path="url(#g${i})">${iris(c, x, y, 7.9, 8.4, 5, 6.4)}</g>` +
      `<path d="M${n(x - 8.4)} ${n(y - 1.6 - s * 0.8)}Q${x} ${n(y - 2.3)} ${n(x + 8.4)} ${n(y - 1.6 + s * 0.8)}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><path d="M${n(x - 6)} ${n(y - 5.6 - s * 0.6)}Q${x} ${n(y - 7.6)} ${n(x + 6)} ${n(y - 5.6 + s * 0.6)}" fill="none" stroke="${c.deep}" stroke-width=".9" stroke-opacity=".5" stroke-linecap="round"/><path d="${blade([x - s * 5, y - 14], [x, y - 13.4], [x + s * 5.5, y - 10.6], 0.9)}" fill="${c.deep}" fill-opacity=".7"/>`;
  }).join(""),
};
/** An eye: lit from below where the light comes through, a round pupil, the lid's shade on it, two lights. */
function iris(c, x, y, rx, ry, px, py) {
  const id = `e${Math.round(x)}`, [dark, mid, lit] = c.iris, s = x < 56 ? -1 : 1, r = dice(Math.round(x));
  const rays = Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * 6.283 + r() * 0.2; return `M${n(x + Math.cos(a) * px * 0.9)} ${n(y + 0.6 + Math.sin(a) * py * 0.9)}L${n(x + Math.cos(a) * rx)} ${n(y + Math.sin(a) * ry)}`; }).join("");
  return `<defs>${fall(id, [[0, dark], [0.45, mid], [1, lit]], [0.5, 0, 0.5, 1])}${clip(`${id}c`, `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`)}</defs>
    <ellipse cx="${x}" cy="${y + 0.4}" rx="${rx + 1.7}" ry="${ry + 1.5}" fill="${c.deep}" opacity=".13"/>
    <ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>
    <g clip-path="url(#${id}c)"><path d="${rays}" stroke="${dark}" stroke-width=".55" stroke-opacity=".5"/><ellipse cx="${x}" cy="${y + 0.5}" rx="${px}" ry="${py}" fill="#2a0c1c"/>
      <path d="M${x - rx - 1} ${y - ry - 1}H${x + rx + 1}V${y - ry * 0.42}Q${x} ${y - ry * 0.95} ${x - rx - 1} ${y - ry * 0.42}Z" fill="#2a0c1c" opacity=".42"/>
      <path d="M${n(x - rx * 0.62)} ${n(y + ry * 0.62)}Q${x} ${n(y + ry * 1.06)} ${n(x + rx * 0.62)} ${n(y + ry * 0.62)}Q${x} ${n(y + ry * 0.78)} ${n(x - rx * 0.62)} ${n(y + ry * 0.62)}Z" fill="#fff" opacity=".6"/></g>
    <path d="M${n(x + rx * 0.98)} ${n(y + ry * 0.1)}A${rx} ${ry} 0 0 1 ${n(x - rx * 0.98)} ${n(y + ry * 0.1)}" fill="none" stroke="${c.deep}" stroke-width=".9"/>
    <path d="M${n(x - s * rx * 1.01)} ${n(y - ry * 0.12)}Q${n(x - s * rx * 0.86)} ${n(y - ry * 1.04)} ${x} ${n(y - ry * 1.06)}Q${n(x + s * rx * 0.92)} ${n(y - ry * 1.04)} ${n(x + s * rx * 1.13)} ${n(y - ry * 0.16)}Q${n(x + s * rx * 0.82)} ${n(y - ry * 0.82)} ${x} ${n(y - ry * 0.88)}Q${n(x - s * rx * 0.76)} ${n(y - ry * 0.84)} ${n(x - s * rx * 1.01)} ${n(y - ry * 0.12)}Z" fill="${c.pale ? "#160810" : INK}" stroke="${c.pale ? "#160810" : INK}" stroke-width=".5" stroke-linejoin="round"/>
    <ellipse cx="${n(x - rx * 0.3)}" cy="${n(y - ry * 0.34)}" rx="${n(rx * 0.32)}" ry="${n(ry * 0.33)}" fill="#fff"/><circle cx="${n(x + rx * 0.32)}" cy="${n(y + ry * 0.36)}" r="${n(rx * 0.15)}" fill="#fff" opacity=".92"/>`;
}
/** A closed eye: the lid as one thick line that ends thin, with two or three lashes at its outer end. */
function lid(c, d, x, up) {
  const s = x < 56 ? -1 : 1, ink = c.pale ? "#ffe9c4" : INK, y = up > 0 ? 54.8 : 52.8;
  return `<path d="${d}" fill="none" stroke="${c.deep}" stroke-width="5" stroke-opacity=".1" stroke-linecap="round" transform="translate(0 1)"/><path d="${d}" fill="none" stroke="${ink}" stroke-width="2.3" stroke-linecap="round"/><path d="M${x + s * 6.8} ${y}l${s * 2.6} ${up > 0 ? -0.6 : 1.5}M${x + s * 5.4} ${y - up * 2 + (up > 0 ? 0 : 0.4)}l${s * 2.4} ${up > 0 ? -1.7 : 2.4}" stroke="${ink}" stroke-width="1.1" stroke-linecap="round"/>`;
}

const MOUTHS = {
  smile: (c) => `<path d="M56 61.4V63.4M56 63.4C55.200 67 50.2 67.8 47.6 64.6M56 63.4C56.800 67 61.8 67.800 64.4 64.6" fill="none" stroke="${c.pale ? "#e9c6cf" : INK}" stroke-width="1.35" stroke-linecap="round"/>`,
  open: (c) => `<defs>${fall("mo", [[0, "#8f1734"], [1, "#d63a58"]], [0.5, 0, 0.5, 1])}</defs><path d="M49.400 63.800Q56 66.2 62.6 63.8Q62.4 73.6 56 73.6Q49.600 73.600 49.400 63.800Z" fill="url(#mo)" stroke="${c.pale ? "#14070e" : INK}" stroke-width="1.1" stroke-linejoin="round"/><path d="M51.600 70.6Q56 66.800 60.4 70.6Q58.8 73.200 56 73.200Q53.200 73.200 51.600 70.600Z" fill="#ff93a5"/><path d="M51 64.500l.9 2.100 1.100-1.600ZM61 64.500l-.9 2.100-1.100-1.600Z" fill="#fff"/><path d="M56 61.4V64.8M56 64.6C54.400 65.200 50.400 65.200 47.400 62.600M56 64.600C57.600 65.200 61.600 65.200 64.600 62.600" fill="none" stroke="${c.pale ? "#e9c6cf" : INK}" stroke-width="1.35" stroke-linecap="round"/>`,
  o: (c) => `<defs>${fall("mo", [[0, "#8f1734"], [1, "#d63a58"]], [0.5, 0, 0.5, 1])}</defs><path d="M56 61.400V63.200" stroke="${c.pale ? "#e9c6cf" : INK}" stroke-width="1.35" stroke-linecap="round"/><ellipse cx="56" cy="67" rx="3.3" ry="3.900" fill="url(#mo)" stroke="${c.pale ? "#14070e" : INK}" stroke-width="1.1"/><path d="M53.800 68.900Q56 67 58.200 68.900Q57.600 70.500 56 70.500Q54.400 70.500 53.800 68.900Z" fill="#ff93a5"/>`,
  grumpy: (c) => `<path d="M56 61.400V63.400M49.400 67.400Q51.600 63.600 56 63.600Q60.400 63.600 62.600 67.400" fill="none" stroke="${c.pale ? "#e9c6cf" : INK}" stroke-width="1.4" stroke-linecap="round"/>`,
};

/** Red satin, tied at the black one's ear. */
const bow = () => {
  const wing = "M84 19C78 9.500 66 6 62.600 10.500C60 14.500 62.500 24 67 26.500C72 28.800 79 23.500 84 19Z", tail = "M83 20.500C79 25 77 30 75.500 35.500L79.500 34.200L81.600 37.600C82.600 31.500 84 26 85.500 21.500Z";
  const half = (id, flip) => `<g${flip ? ' transform="matrix(-1 0 0 1 168 0)"' : ""}><path d="${wing}" fill="url(#bw${flip ? 2 : 1})" stroke="#7c0d2b" stroke-width="1.1" stroke-linejoin="round"/><path d="M83 18.600C77 14.500 71 13.500 66.500 15.500M83 19.600C77 19.800 72 21.500 69 24.500M62.800 13C64.500 16 65.400 20 65 24" fill="none" stroke="#7c0d2b" stroke-width=".8" stroke-opacity=".6" stroke-linecap="round"/><path d="M65 10.800C69 9 75 11.800 79 15" fill="none" stroke="#ffc3cd" stroke-width="1.500" stroke-linecap="round" stroke-opacity=".9"/></g>`;
  return `<defs>${fall("bw1", [[0, "#ff8397"], [0.35, "#e2365a"], [1, "#9c1238"]])}${fall("bw2", [[0, "#f2607b"], [0.4, "#d12a50"], [1, "#8c0e33"]])}</defs>
    <path d="${wing}" fill="#1c0b14" opacity=".35" transform="translate(1.500 3)"/><path d="${tail}" fill="url(#bw2)" stroke="#7c0d2b" stroke-width="1" stroke-linejoin="round"/><path d="${tail}" transform="matrix(-1 0 0 1 169 0)" fill="url(#bw2)" stroke="#7c0d2b" stroke-width="1" stroke-linejoin="round"/>
    ${half("a", false)}${half("b", true)}<rect x="79.600" y="14" width="8.800" height="9.600" rx="3.400" fill="url(#bw1)" stroke="#7c0d2b" stroke-width="1.100"/><path d="M82 15.500c-.6 2.200-.6 4.500 0 6.600M85.400 15.500c.5 2.200.5 4.500 0 6.600" fill="none" stroke="#7c0d2b" stroke-width=".7" stroke-opacity=".6"/><path d="M81.400 16.400q1.500-1 3.200-.9" stroke="#ffd9df" stroke-width="1.200" stroke-linecap="round" fill="none"/>`;
};
/** A cotton nightcap with a rolled fleece brim; its tip falls over to the side, where the bobble pulls it. */
const nightcap = () => {
  const r = dice(19), cone = "M57 24C58 9 66 -5 82 -9C97 -12.500 111 -5 115.500 9C117 14 117.500 19 116.500 24C113 20.500 110 18.500 106.500 17.500C104 23 100 30 95.500 37Z";
  const fleece = Array.from({ length: 13 }, (_, i) => { const t = i / 12, x = 55 + t * 42, y = 24.500 + t * 11 - Math.sin(t * Math.PI) * 4.500; return [n(x), n(y), n(4.300 + r() * 1.100)]; });
  const wool = Array.from({ length: 46 }, () => { const a = r() * 6.283, d = Math.sqrt(r()) * 6.800; return `M${n(117 + Math.cos(a) * d)} ${n(28 + Math.sin(a) * d)}l${n(Math.cos(a) * 2)} ${n(Math.sin(a) * 2)}`; }).join("");
  return `<defs>${fall("cap", [[0, "#cdb4f5"], [0.4, "#a486dd"], [1, "#6e4fae"]], [0.1, 0, 0.75, 1])}${clip("capc", `<path d="${cone}"/>`)}${round("fl", [[0, "#ffffff"], [0.6, "#f6effe"], [1, "#cbb6e6"]])}</defs>
    <path d="${cone}" fill="#3e2668" opacity=".25" transform="translate(1 3)"/><path d="${cone}" fill="url(#cap)" stroke="#4b3180" stroke-width="1.300" stroke-linejoin="round"/>
    <g clip-path="url(#capc)"><path d="M52 14C66 8 86 16 100 28M58 0C74 -4 94 4 106 19M76 -12C92 -10 108 0 116 12" fill="none" stroke="#f0e6ff" stroke-width="3.200" stroke-opacity=".75"/><path d="M52 16.200C66 10.200 86 18.200 100 30.200M58 2.200C74 -1.800 94 6.200 106 21.200" fill="none" stroke="#5a3c98" stroke-width=".7" stroke-opacity=".5"/>
      <path d="M97 -8C103 0 106 9 106.500 17.500M90 -9C97 2 99 14 97 26" fill="none" stroke="#4b3180" stroke-width="1.100" stroke-opacity=".45"/><path d="M106.500 17.500C105 10 102 3 97 -4C107 -2 114 8 116.500 24C113 20.500 110 18.500 106.500 17.500Z" fill="#4b3180" opacity=".22"/><path d="M60 20C61 8 68 -2 80 -6" fill="none" stroke="#fff" stroke-width="2" stroke-opacity=".45" stroke-linecap="round"/></g>
    <circle cx="117" cy="28" r="7.200" fill="url(#fl)" stroke="#6a4c94" stroke-width="1.100"/><path d="${wool}" stroke="#a78acb" stroke-width=".8" stroke-linecap="round" stroke-opacity=".75"/><path d="M112.500 25.500q1.200-2.800 4-3.400" stroke="#fff" stroke-width="1.700" stroke-linecap="round" fill="none"/>
    <g fill="url(#fl)" stroke="#6a4c94" stroke-width="2">${fleece.map(([x, y, k]) => `<circle cx="${x}" cy="${y}" r="${k}"/>`).join("")}</g><g fill="url(#fl)">${fleece.map(([x, y, k]) => `<circle cx="${x}" cy="${y}" r="${k}"/>`).join("")}</g>
    <path d="${fleece.map(([x, y]) => `M${n(x - 2)} ${n(y + 1.500)}q1.800 1.800 3.800 .3M${n(x - 1)} ${n(y - 1.500)}q1.200-1.200 2.600-.4`).join("")}" fill="none" stroke="#b79bd8" stroke-width=".7" stroke-linecap="round" stroke-opacity=".8"/>`;
};

const heads = {};
/** One look of one cat: its head (made once), with these eyes and this mouth. */
export function catFace(coat, eyes, mouth, { blush = 0.6 } = {}) {
  const c = COATS[coat], [a, b, d] = (heads[coat] ??= head(coat).split("<!--"));
  const rosy = [[0, "#f2607c", blush], [0.5, "#f2607c", n(blush * 0.6)], [1, "#f2607c", 0]];
  return `${a}${round("bl", rosy, [0.5, 0.5, 0.5])}${b.slice(7)}${EYES[eyes](c)}<g transform="translate(0 1.400)">${MOUTHS[mouth](c)}</g>${d.slice(7)}`;
}
function head(coat) {
  const c = COATS[coat], k = c.wide ? 1.1 : 1, r = dice(77);
  const long = (x, y) => (y > 50 && y < 74 ? 4.4 * Math.sin(((y - 48) / 28) * Math.PI) : y < 26 && Math.abs(x - 56) < 11 ? 2.4 : 0.3);
  const face = furry(wider(HEAD, k, c.wide ? 0.0022 : 0), flow, { seed: 21, long, step: 3.3, stand: 0.3 });
  const ears = [EAR, other(EAR)].map((p, i) => furry(p.map(([x, y]) => [56 + (x - 56) * (c.wide ? 1.04 : 1), y]), i ? HEAR.R : HEAR.L, { seed: 4 + i, long: 1.2, step: 2.4, stand: 0.5 }));
  const free = ([x, y]) => Math.hypot(x - 39.6, y - 52) > 11.5 && Math.hypot(x - 72.4, y - 52) > 11.5 && Math.hypot((x - 56) / 12, (y - 64) / 9) > 1;
  const on = () => { const a = r() * 6.283, d = Math.sqrt(r()) * 0.98, p = [56 + Math.cos(a) * d * 37 * k, 51.5 + Math.sin(a) * d * 30]; return free(p) ? p : null; };
  const lit = hairs(240, () => { const p = on(); return p && p[0] + p[1] * 1.3 < 122 + r() * 40 ? p : null; }, flow, { seed: 3, long: [3, 6] });
  const dark = hairs(230, () => { const p = on(); return p && p[0] + p[1] * 1.3 > 92 + r() * 40 ? p : null; }, flow, { seed: 14, long: [2.6, 5.4] });
  const patch = hairs(260, on, flow, { seed: 40, long: [2.6, 5] });
  const ear = (i) => {
    const [a, b, d] = c.ears?.[i] ?? [c.lit, c.fur, c.low], inner = i ? other(EAR_IN) : EAR_IN, X = (x) => (i ? 112 - x : x), path = line(inner, true);
    // the long hairs that stand across the inside, from the front edge and the root
    const across = Array.from({ length: 13 }, (_, j) => { const t = j / 12, x0 = 45 - t * 17, y0 = 29.5 + t * 11, tx = x0 - 7 - r() * 5, ty = y0 - 9 - (1 - Math.abs(t - 0.4)) * 7 * (0.6 + r() * 0.6); return blade([X(x0), y0], [X((x0 + tx) / 2 + 2.4), (y0 + ty) / 2 - 0.5], [X(tx), ty], 0.62); }).join("");
    return `<defs>${round(`ea${i}`, [[0, a], [0.5, b], [1, d]], [X(27), 12, 40], true)}${fall(`in${i}`, [[0, "#ffc9cf"], [0.45, "#f4929f"], [1, "#b9506b"]], [0.4, 0, 0.6, 1])}${clip(`ec${i}`, `<path d="${ears[i]}"/>`)}${clip(`ei${i}`, `<path d="${path}"/>`)}</defs>
      <path d="${ears[i]}" fill="url(#ea${i})"/><g clip-path="url(#ec${i})"><path d="${hairs(40, (q) => [X(19 + q() * 34), 13 + q() * 26], i ? HEAR.R : HEAR.L, { seed: 60 + i, long: [2.5, 5] })}" fill="none" stroke="${mix(d, c.deep, 0.35)}" stroke-width=".6" stroke-opacity=".45"/>
        <path d="M${X(20)} 34Q${X(20.6)} 14 ${X(28)} 5" fill="none" stroke="${a}" stroke-width="${i ? 1 : 2}" stroke-opacity="${i ? 0.4 : 0.9}"/></g>
      <path d="${path}" fill="url(#in${i})" stroke="${mix(d, "#8a3350", 0.5)}" stroke-width=".8" stroke-opacity=".7"/>
      <g clip-path="url(#ei${i})"><path d="M${X(26)} 40C${X(24)} 26 ${X(26)} 15 ${X(29)} 11C${X(28.6)} 20 ${X(29.6)} 32 ${X(33)} 42Z" fill="${i ? "#8f2f4e" : "#ffe4e4"}" opacity="${i ? 0.35 : 0.55}"/><path d="M${X(31)} 38C${X(29.5)} 30 ${X(29.5)} 22 ${X(31)} 16M${X(34.5)} 37C${X(33)} 31 ${X(33)} 25 ${X(34)} 20" fill="none" stroke="#a83f5c" stroke-width=".55" stroke-opacity=".45"/></g>
      <path d="${across}" fill="${c.pale ? "#b89bb4" : mix(c.lit, "#ffffff", 0.4)}" fill-opacity="${c.pale ? 0.75 : 0.94}"/>`;
  };
  const w = c.wide ? 1 : 0, X = (x) => 56 + (x - 56) * (1 + w * 0.1);
  const whiskers = [[33, 61, 16, 57.5, 0.5, 53], [32, 64.5, 15, 64.5, -1.5, 63.5], [33.5, 68, 18, 71.5, 3.5, 74]].flatMap(([a, b, p, q, x, y], i) => [blade([X(a), b], [X(p), q], [X(x), y], 0.55), blade([112 - X(a), b], [112 - X(p), q + 0.6], [112 - X(x) - (i === 1 ? 1 : 0), y - 1], 0.55)]).join("");
  return `<g transform="translate(${FACE.x} ${FACE.y})"><defs>${round("f", [[0, c.lit], [0.45, c.fur], [1, c.low]], [40, 30, 66], true)}${clip("hc", `<path d="${face}"/>`)}
      ${round("puff", [[0, "#fff", c.pale ? 0.3 : 0.95], [0.55, "#fff", c.pale ? 0.17 : 0.62], [1, "#fff", 0]], [0.42, 0.36, 0.6])}<!--here-->${round("no", [[0, "#ffc0c8"], [0.45, "#ee6c83"], [1, "#b02c4c"]], [0.36, 0.2, 0.9])}${fall("un", [[0, c.deep, 0], [1, c.deep, 0.34]], [0.5, 0, 0.5, 1])}</defs>
    <g fill="${c.deep}" stroke="${c.deep}" stroke-width="2.700" stroke-linejoin="round"><path d="${ears[0]}"/><path d="${ears[1]}"/><path d="${face}"/></g>
    ${ear(0)}${ear(1)}
    <g fill="none" stroke="${c.deep}" stroke-opacity=".13"><path clip-path="url(#ec0)" d="${face}" stroke-width="6"/><path clip-path="url(#ec1)" d="${face}" stroke-width="6"/></g>
    <path d="${face}" fill="url(#f)"/>
    <g clip-path="url(#hc)">${markings(coat, c, patch)}
      <path d="M17 60Q30 84 56 82.500Q82 84 96 58V90H14Z" fill="url(#un)"/>
      <path d="M56 26C54 34 53 42 53.500 50M56 26C58 34 59 42 58.500 50" fill="none" stroke="${c.lit}" stroke-width="3" stroke-opacity="${c.pale ? 0.1 : 0.35}" stroke-linecap="round"/>
      <path d="${dark}" stroke="${c.pale ? "#1d0f17" : mix(c.low, c.deep, 0.45)}" stroke-width=".5" stroke-opacity=".42" stroke-linecap="round" fill="none"/><path d="${lit}" stroke="${c.lit}" stroke-width=".55" stroke-opacity="${c.pale ? 0.42 : 0.62}" stroke-linecap="round" fill="none"/>
      <ellipse cx="37" cy="33" rx="17" ry="8" fill="url(#puff)" opacity="${c.pale ? 0.8 : 0.55}" transform="rotate(-32 37 33)"/>
      <ellipse cx="${X(31)}" cy="62.500" rx="8" ry="5.200" fill="url(#bl)"/><ellipse cx="${X(81)}" cy="62.500" rx="8" ry="5.200" fill="url(#bl)"/>
    </g>
    <ellipse cx="50.400" cy="66.400" rx="9.600" ry="6.900" fill="url(#puff)"/><ellipse cx="61.600" cy="66.400" rx="9.600" ry="6.900" fill="url(#puff)"/><ellipse cx="56" cy="74.500" rx="8" ry="4.500" fill="url(#puff)" opacity=".55"/>
    <path d="M43 68.500Q46 72.600 51 71.800M69 68.500Q66 72.600 61 71.800" fill="none" stroke="${c.deep}" stroke-width=".8" stroke-opacity=".3" stroke-linecap="round"/>
    <g fill="${c.pale ? "#e9c6cf" : c.deep}" fill-opacity=".55"><circle cx="44" cy="63.500" r=".6"/><circle cx="46.200" cy="66" r=".6"/><circle cx="43" cy="66.300" r=".6"/><circle cx="68" cy="63.500" r=".6"/><circle cx="65.800" cy="66" r=".6"/><circle cx="69" cy="66.300" r=".6"/></g>
    ${coat === "black" ? bow() : ""}<!--here-->
    <g transform="translate(5.600 7) scale(.9)"><path d="M51.300 57.200Q56 55 60.700 57.200Q61.300 59.200 58 61.200Q56 62.600 54 61.200Q50.700 59.200 51.300 57.200Z" fill="url(#no)" stroke="${c.pale ? "#14070e" : "#7c1f3c"}" stroke-width=".9" stroke-linejoin="round"/><ellipse cx="54.200" cy="57.800" rx="1.700" ry=".85" fill="#fff" fill-opacity=".95" transform="rotate(-10 54.200 57.800)"/><path d="M53 60.200q.7-.9 1.500-.4M59 60.200q-.7-.9-1.500-.4" fill="none" stroke="#6b1230" stroke-width=".7" stroke-linecap="round"/></g>
    <path d="${whiskers}" fill="${c.pale ? "#f4dfe6" : c.deep}" fill-opacity="${c.pale ? 0.85 : 0.72}"/>
    ${coat === "sleepy" ? nightcap() : ""}</g>`;
}

/** Two paws over the edge: a soft back, four toes, and the shade they throw on the cardboard. */
export function paws(coat) {
  const c = COATS[coat], tone = { calico: [c, { lit: "#ffd9ae", fur: "#f0a063", low: "#cc7a42", deep: c.deep }], black: [c, c] }[coat] ?? [c, c];
  const one = (x, i) => {
    const t = tone[i], tip = coat === "chonk" ? { lit: "#ffffff", fur: "#fff4e2", low: "#ecc99c" } : t, d = line([[x - 12.6, 16], [x - 11, 8.6], [x - 4.6, 5.2], [x + 4.6, 5.2], [x + 11, 8.6], [x + 12.6, 16], [x + 11.8, 22], [x + 8.6, 25.4], [x + 6.2, 25.2], [x + 3, 26.8], [x, 26.2], [x - 3, 26.8], [x - 6.2, 25.2], [x - 8.6, 25.4], [x - 11.8, 22]], true);
    const h = hairs(46, (r) => [x + (r() - 0.5) * 21, 6 + r() * 11], (a) => Math.PI / 2 + (x - a) * 0.03, { seed: 8 + i, long: [2, 4.2] });
    return `<defs>${round(`p${i}`, [[0, tip.lit], [0.5, tip.fur], [1, tip.low]], [x - 4, 10, 19], true)}${clip(`pc${i}`, `<path d="${d}"/>`)}</defs>
      <path d="${d}" fill="#4a1d2a" opacity=".12" transform="translate(1.8 4.600)"/><path d="${d}" fill="#4a1d2a" opacity=".2" transform="translate(1 2.500)"/>
      <path d="${d}" fill="url(#p${i})" stroke="${c.deep}" stroke-width="1.350" stroke-linejoin="round"/>
      <g clip-path="url(#pc${i})"><path d="${h}" fill="none" stroke="${mix(t.low, c.deep, 0.35)}" stroke-width=".6" stroke-opacity=".45"/><path d="${h}" fill="none" stroke="${tip.lit}" stroke-width=".6" stroke-opacity=".7" transform="translate(1.100 -1)"/>
        ${[-6.4, 0, 6.4].map((k) => `<path d="M${x + k} 27.500C${n(x + k * 0.98)} 23.500 ${n(x + k * 0.9)} 21 ${n(x + k * 0.76)} 18.200" fill="none" stroke="${c.pale ? "#170a11" : c.deep}" stroke-width="1.150" stroke-linecap="round"/><path d="M${x + k + 1.100} 26.500C${n(x + k * 0.98 + 1.100)} 23.500 ${n(x + k * 0.9 + 1)} 21.500 ${n(x + k * 0.76 + 0.900)} 19.400" fill="none" stroke="${tip.lit}" stroke-width=".9" stroke-opacity=".8" stroke-linecap="round"/>`).join("")}
        <path d="M${x - 10.500} 14Q${x - 9} 8.500 ${x - 3} 7.200" fill="none" stroke="${tip.lit}" stroke-width="1.700" stroke-linecap="round" stroke-opacity="${c.pale ? 0.6 : 1}"/></g>`;
  };
  return `<g transform="translate(0 3)">${one(34, 0)}${one(78, 1)}</g>`;
}
