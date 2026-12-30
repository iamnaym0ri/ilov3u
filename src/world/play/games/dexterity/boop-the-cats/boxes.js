// The cardboard of "boop the cats". A box is seen from a little above: the front sheet with its print, the front flap folded down over
// it so that one sees its wavy core, the side flaps standing off, the back flap up behind, and a dark soft inside. Paper is coloured
// outside only; core and inside are plain kraft.
import { clip, dice, fall, mix, n, round } from "../_kit/ink.js";

export const FRONT = { w: 132, h: 150 };
export const BACK = { w: 132, h: 60 }; // its foot lies 2 under the rim
const RIM = 58;

// Three kinds: the outside (lit, its colour, shaded), its line, two printing inks, the inside of a flap, and the core.
const CARDS = [
  { lit: "#f7d9ac", mid: "#e8bd86", low: "#c9935c", deep: "#7d4d2b", ink: "#a8603a", ink2: "#d18f5c", flap: ["#ffeccb", "#f3d3a3", "#d9ac74"], core: "#a8703f", inside: ["#6b4227", "#a87648"] },
  { lit: "#ebe1fb", mid: "#cfbdee", low: "#a48bd2", deep: "#58418c", ink: "#7353ae", ink2: "#a98fd9", flap: ["#fdf4e6", "#eed9bd", "#cfae8b"], core: "#a27a55", inside: ["#574067", "#957a94"] },
  { lit: "#ffe1db", mid: "#f6bfb7", low: "#d98d8b", deep: "#8c4149", ink: "#bb4f5e", ink2: "#e38f90", flap: ["#fff3e2", "#f4d9ba", "#d6ae86"], core: "#ab7751", inside: ["#6f3c40", "#ad7668"] },
];

/** The wavy sheet between two smooth ones, seen on a cut edge from (x0, y0) to (x1, y1), `t` thick. */
function edge([x0, y0], [x1, y1], t, c, by = 3) {
  const l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l, uy = (y1 - y0) / l, nx = -uy, ny = ux, N = Math.max(2, Math.round(l / by));
  const P = (a, b) => `${n(x0 + ux * a + nx * b)} ${n(y0 + uy * a + ny * b)}`;
  let wave = `M${P(0, t * 0.82)}`;
  for (let i = 0; i < N; i++) { const a = (i * l) / N, s = l / N; wave += `C${P(a + s * 0.25, t * 0.82)} ${P(a + s * 0.25, t * 0.18)} ${P(a + s * 0.5, t * 0.18)}S${P(a + s * 0.75, t * 0.82)} ${P(a + s, t * 0.82)}`; }
  return `<path d="M${P(0, 0)}L${P(l, 0)}L${P(l, t)}L${P(0, t)}Z" fill="${mix(c.core, "#3a1c10", 0.35)}"/><path d="${wave}" fill="none" stroke="${mix(c.core, "#ffe9c8", 0.62)}" stroke-width="${n(t * 0.24)}"/><path d="M${P(0, 0)}L${P(l, 0)}" stroke="${c.flap[0]}" stroke-width="${n(t * 0.26)}"/><path d="M${P(0, t)}L${P(l, t)}" stroke="${c.flap[1]}" stroke-width="${n(t * 0.28)}"/>`;
}

// What's printed on the front, in two inks that don't quite meet, round (66, 66).
const PRINTS = [
  // a heart with a lace edge
  ({ ink, ink2 }) => {
    const heart = "M66 83C52.500 73.500 47.500 67 47.500 59.500C47.500 53.500 51.800 49.500 57 49.500C61 49.500 64.500 52 66 55.500C67.500 52 71 49.500 75 49.500C80.200 49.500 84.500 53.500 84.500 59.500C84.500 67 79.500 73.500 66 83Z";
    return `<path d="${heart}" fill="none" stroke="${ink}" stroke-width="6.400" stroke-linejoin="round"/><path d="${heart}" fill="none" stroke="${ink2}" stroke-width="4" stroke-linejoin="round" stroke-dasharray=".1 4.600" stroke-linecap="round"/><path d="${heart}" fill="${ink}"/><path d="M52 60C52 55.500 54.800 53.400 58 53.400M54 67C58 73 62 76 66 79" fill="none" stroke="${ink2}" stroke-width="1.900" stroke-linecap="round"/><path d="M61 62h10M62.500 65.500h7M64.400 69h3.200" stroke="${ink2}" stroke-width="1.300" stroke-linecap="round"/>`;
  },
  // a paw in a ring
  ({ ink, ink2 }) => `<circle cx="66" cy="66" r="20" fill="none" stroke="${ink}" stroke-width="1.500"/><circle cx="66" cy="66" r="17.400" fill="none" stroke="${ink2}" stroke-width="2.200" stroke-dasharray=".1 4.200" stroke-linecap="round"/>
    <path d="M66 64.500c4.900 0 9.300 4.700 9.300 8.700s-3.400 4.500-5.500 3.700-2.500-.7-3.800-.7-1.700-.1-3.800.7-5.500.3-5.500-3.700 4.400-8.700 9.300-8.700z" fill="${ink}"/><g fill="${ink}"><ellipse cx="55.600" cy="64.400" rx="2.900" ry="3.900" transform="rotate(-24 55.600 64.400)"/><ellipse cx="62" cy="58.200" rx="3" ry="4.300" transform="rotate(-8 62 58.200)"/><ellipse cx="70" cy="58.200" rx="3" ry="4.300" transform="rotate(8 70 58.200)"/><ellipse cx="76.400" cy="64.400" rx="2.900" ry="3.900" transform="rotate(24 76.400 64.400)"/></g><path d="M61.400 69.500q1.800-2.300 4.600-2.500" fill="none" stroke="${ink2}" stroke-width="1.500" stroke-linecap="round"/>`,
  // a fish with its scales, and its sea
  ({ ink, ink2 }) => {
    let scales = "";
    for (let row = 0; row < 5; row++) for (let i = 0; i < 6; i++) scales += `M${n(57 + i * 3.8 + (row % 2) * 1.9)} ${58 + row * 3.6}q1.900 3.100 3.800 0`;
    return `<defs>${clip("fi", '<path d="M57.500 57C63 52.500 73 54.500 79.500 65C73 75.500 63 77.500 57.500 73C59.500 68 59.500 62 57.500 57Z"/>')}</defs><path d="M46.500 66C51 55 66 49.500 79 63.200L87.500 56.500C86.300 62.500 86.300 69.500 87.500 75.500L79 68.800C66 82.500 51 77 46.500 66Z" fill="${ink}"/><path d="M60 53.500Q66 46.500 73.500 48.500Q71.500 52 72 56.500ZM63 78.600Q67 84.600 72.500 83.500Q70.500 80.500 71 76.600Z" fill="${ink}"/><g clip-path="url(#fi)"><path d="${scales}" fill="none" stroke="${ink2}" stroke-width="1.050"/></g><path d="M56 57.500q2.900 8.500 0 17" fill="none" stroke="${ink2}" stroke-width="1.300" stroke-linecap="round"/><circle cx="52.600" cy="63.600" r="2.100" fill="${ink2}"/><circle cx="52.300" cy="63.600" r="1" fill="${ink}"/><path d="M81.500 63.500l4-2.800M81.800 66h4M81.500 68.500l4 2.800M64 50.800l3.600 4M67.600 49.400l2.800 5" stroke="${ink2}" stroke-width=".8" stroke-linecap="round"/><path d="M45 85q3.500-3 7 0t7 0 7 0 7 0 7 0 7 0" fill="none" stroke="${ink2}" stroke-width="1.500" stroke-linecap="round"/><g fill="none" stroke="${ink2}" stroke-width="1"><circle cx="45" cy="56" r="1.700"/><circle cx="48.500" cy="51" r="1.100"/></g>`;
  },
  // a star cut like a stone, with rays
  ({ ink, ink2 }) => {
    const P = (i, r) => { const a = (i * Math.PI) / 5; return [n(66 + Math.sin(a) * r), n(66.500 - Math.cos(a) * r)]; }, tip = Array.from({ length: 10 }, (_, i) => P(i, i % 2 ? 8.4 : 18.5));
    const facet = tip.map((p, i) => (i % 2 ? `M66 66.500L${p.join(" ")}L${tip[(i + 1) % 10].join(" ")}Z` : "")).join("");
    const rays = Array.from({ length: 10 }, (_, i) => { const a = ((i + 0.5) * Math.PI) / 5, s = Math.sin(a), k = -Math.cos(a); return `M${n(66 + s * 17)} ${n(66.500 + k * 17)}L${n(66 + s * 20.5)} ${n(66.500 + k * 20.5)}`; }).join("");
    return `<path d="M${tip.map((p) => p.join(" ")).join("L")}Z" fill="${ink}" stroke="${ink}" stroke-width="2.600" stroke-linejoin="round"/><path d="${facet}" fill="${ink2}"/><path d="${rays}" stroke="${ink2}" stroke-width="1.700" stroke-linecap="round"/>`;
  },
];

/** Box number `i`: which card, which print. */
export const boxLook = (i) => ({ card: (i + Math.floor(i / 3)) % 3, print: (i * 3 + Math.floor(i / 3)) % 4 });

export function boxFront(i) {
  const { card, print } = boxLook(i), c = CARDS[card], r = dice(31 + i * 17), many = (count, make) => Array.from({ length: count }, make).join("");
  const between = (a, b) => n(a + r() * (b - a));
  const tilt = n((r() - 0.5) * 5), flap = `M9.500 6.500H122.500L${n(118 + r() * 2)} 34.500Q66 ${n(36 + r() * 1.500)} ${n(12 + r() * 2)} 34.500Z`;
  const fibres = many(70, () => `M${between(12, 118)} ${between(40, 148)}l${between(-3, 3)} ${between(-1, 1)}`), flecks = many(26, () => `M${between(13, 119)} ${between(9, 33)}l${between(-3, 3)} ${between(-0.8, 0.8)}`);
  const worn = many(34, () => `<ellipse cx="${between(45, 87)}" cy="${between(47, 86)}" rx="${between(0.25, 0.9)}" ry="${between(0.2, 0.6)}"/>`);
  return `<defs>${fall("b", [[0, c.lit], [0.16, mix(c.lit, c.mid, 0.6)], [0.55, c.mid], [1, c.low]], [0, 0, 1, 0.12])}${fall("d", [[0, c.deep, 0], [1, c.deep, 0.34]], [0, 0, 0, 1])}${fall("s", [[0, "#3d1626", 0.42], [0.35, "#3d1626", 0.18], [1, "#3d1626", 0]], [0, 0, 0, 1])}
      ${fall("f", [[0, mix(c.flap[1], c.flap[2], 0.55)], [0.12, "#fffaf0"], [0.3, c.flap[0]], [0.72, c.flap[1]], [1, mix(c.flap[1], c.flap[2], 0.7)]], [0.35, 0, 0.45, 1])}${fall("fr", [[0, c.flap[2], 0], [1, c.flap[2], 0.75]], [0.5, 0, 1, 0])}${fall("t", [[0, "#fff8e8", 0.78], [0.25, "#f6dcae", 0.62], [0.5, "#fffaf0", 0.85], [0.6, "#eac996", 0.62], [1, "#d9b07a", 0.7]], [0, 0, 1, 0])}${clip("box", '<path d="M10 6H122V150H10Z"/>')}${clip("fc", `<path d="${flap}"/>`)}</defs>
    <path d="M10 6H122V150H10Z" fill="url(#b)"/>
    <g clip-path="url(#box)"><path d="${many(35, (_, k) => `M${n(11.5 + k * 3.2)} 6V150`)}" stroke="${c.deep}" stroke-width=".8" stroke-opacity=".07"/><path d="${many(35, (_, k) => `M${n(12.600 + k * 3.2)} 6V150`)}" stroke="#fff" stroke-width=".7" stroke-opacity=".16"/>
      <path d="${fibres}" stroke="${c.deep}" stroke-width=".55" stroke-opacity=".22" stroke-linecap="round"/>
      <path d="M10 88H122V150H10Z" fill="url(#d)"/><path d="M10 34H122V56H10Z" fill="url(#s)"/></g>
    <g transform="rotate(${tilt} 66 66)">${PRINTS[print](c)}</g><g fill="${c.mid}" opacity=".75">${worn}</g>
    <g fill="none" stroke="${c.ink}" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".9"><path d="M22 108V97M18.600 100.200L22 96.600L25.400 100.200M32 108V97M28.600 100.200L32 96.600L35.400 100.200M18 112H36"/></g><path d="M96 98h17M96 102.500h12M96 107h15.500M96 111.500h8" stroke="${c.ink}" stroke-width="1.500" stroke-opacity=".55" stroke-linecap="round"/>
    <path d="M55 95.500l2.100 1.800 2.200-1.900 2.200 1.900 2.200-1.900 2.200 1.900 2.200-1.900 2.200 1.900 2.200-1.900 2.200 1.900 2.300-1.800V150H55Z" fill="#3d1626" opacity=".14" transform="translate(1.200 1.500)"/><path d="M55 95.500l2.100 1.800 2.200-1.900 2.200 1.900 2.200-1.900 2.200 1.900 2.200-1.900 2.200 1.900 2.200-1.900 2.200 1.900 2.300-1.800V150H55Z" fill="url(#t)" stroke="#b98a52" stroke-width=".6" stroke-opacity=".7"/><path d="M66 98V150" stroke="${c.deep}" stroke-width=".8" stroke-opacity=".35"/><path d="M58 112l5-7M58 122l8-11" stroke="#fff" stroke-width="1.300" stroke-opacity=".5" stroke-linecap="round"/>
    <path d="M10 6V150M122 6V150" stroke="${c.deep}" stroke-width="1.500"/><path d="M11.500 38V150" stroke="#fff" stroke-width="1" stroke-opacity=".5"/>
    ${edge([12.4, 34.4], [119.4, 34.4], 4.2, c)}<path d="${flap}" fill="url(#f)"/>
    <g clip-path="url(#fc)"><path d="${flap}" fill="url(#fr)"/><path d="${many(35, (_, k) => `M${n(11.5 + k * 3.2)} 8V38`)}" stroke="${c.flap[2]}" stroke-width=".7" stroke-opacity=".22"/><path d="${flecks}" stroke="${c.core}" stroke-width=".5" stroke-opacity=".3" stroke-linecap="round"/><path d="M9 10.500H123" stroke="${c.flap[2]}" stroke-width=".8" stroke-opacity=".75"/><path d="M9 11.500H123" stroke="#fff" stroke-width=".7" stroke-opacity=".8"/>${i % 4 ? "" : `<path d="M${between(94, 104)} 35L${between(110, 114)} ${between(20, 25)}L121 ${between(16, 20)}" fill="none" stroke="${c.core}" stroke-width=".7" stroke-opacity=".5"/>`}</g>
    <path d="M12.400 38.800L9.500 6.500Q66 5 122.500 6.500L119.600 38.800" fill="none" stroke="${mix(c.core, "#4a2415", 0.45)}" stroke-width="1.300" stroke-linejoin="round"/><path d="M12.400 38.800Q66 39.600 119.600 38.800" fill="none" stroke="${mix(c.core, "#4a2415", 0.45)}" stroke-width="1"/>`;
}

export function boxBack(card) {
  const c = CARDS[card], line = mix(c.core, "#4a2415", 0.45), r = dice(5 + card);
  const back = `M19 ${RIM - 14}L${n(23 + r() * 2)} 12Q66 10.500 ${n(108 - r() * 2)} 12L113 ${RIM - 14}Z`;
  const side = (s) => {
    const X = (x) => (s ? 132 - x : x), lit = !s, d = `M${X(10)} ${RIM}L${X(1.600)} ${RIM - 23}L${X(9)} ${RIM - 37}L${X(19)} ${RIM - 14}Z`;
    return `<path d="${d}" fill="url(#w${s})" stroke="${line}" stroke-width="1.200" stroke-linejoin="round"/>${edge(s ? [X(9), RIM - 37] : [X(1.6), RIM - 23], s ? [X(1.6), RIM - 23] : [X(9), RIM - 37], -2.6, c, 2.6)}<path d="M${X(9.700)} ${RIM - 3}L${X(17.600)} ${RIM - 14.500}" stroke="${lit ? "#fff" : c.flap[2]}" stroke-width="1" stroke-opacity=".7"/>`;
  };
  return `<defs>${fall("i", [[0, c.inside[1]], [0.55, c.inside[0]], [1, mix(c.inside[0], "#1d0a14", 0.45)]], [0.4, 0, 0.5, 1])}${fall("il", [[0, "#1d0a14", 0.42], [0.3, "#1d0a14", 0], [0.8, "#fff", 0], [1, "#fff", 0.14]], [0, 0, 1, 0])}${fall("k", [[0, c.flap[0]], [0.5, c.flap[1]], [1, mix(c.flap[2], c.core, 0.35)]], [0.35, 0, 0.5, 1])}${fall("w0", [[0, c.flap[2]], [0.6, c.flap[1]], [1, c.flap[0]]], [0, 0, 1, 0.4])}${fall("w1", [[0, c.flap[0]], [1, c.flap[1]]], [0, 0, 1, 0.3])}${clip("kc", `<path d="${back}"/>`)}</defs>
    <path d="${back}" fill="url(#k)"/><g clip-path="url(#kc)"><path d="${Array.from({ length: 30 }, (_, k) => `M${n(20 + k * 3.2)} 12V46`).join("")}" stroke="${c.flap[2]}" stroke-width=".7" stroke-opacity=".25"/><path d="M19 ${RIM - 17}H113" stroke="${c.core}" stroke-width="5" stroke-opacity=".25"/></g>
    ${edge([24.4, 9], [107.6, 9], 3.2, c)}<path d="${back}" fill="none" stroke="${line}" stroke-width="1.200" stroke-linejoin="round"/><path d="M24.200 12V9H107.800V12" fill="none" stroke="${line}" stroke-width="1.100" stroke-linejoin="round"/>
    <path d="M10 ${RIM + 2}V${RIM}L19 ${RIM - 14}H113L122 ${RIM}V${RIM + 2}Z" fill="url(#i)"/><path d="M10 ${RIM + 2}V${RIM}L19 ${RIM - 14}H113L122 ${RIM}V${RIM + 2}Z" fill="url(#il)"/><path d="M19 ${RIM - 14}V${RIM + 2}M113 ${RIM - 14}V${RIM + 2}" stroke="#1d0a14" stroke-width=".9" stroke-opacity=".45"/><path d="M19 ${RIM - 13.200}H113" stroke="#fff" stroke-width=".8" stroke-opacity=".3"/>
    ${side(0)}${side(1)}`;
}
