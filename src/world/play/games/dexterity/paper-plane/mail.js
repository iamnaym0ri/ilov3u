// What flies in "paper plane" and what it meets: the folded letter, stamps, hearts, paper lanterns, the postman's pigeon, the cat on the
// roof, clouds and a balloon far away. Light from above left; whatever one can bump into has a clear line, what's far away has none.
import { blade, clip, dice, fall, mix, n, round } from "../_kit/ink.js";

const HEART = "M0 9.5C-9 3.3-12-2.2-10.2-6.6-8.3-11-2.3-11.2 0-6.7 2.3-11.2 8.3-11 10.2-6.6 12-2.2 9 3.3 0 9.5z";
const many = (count, make) => Array.from({ length: count }, (_, i) => make(i)).join("");
const down = [0.5, 0, 0.5, 1], across = [0, 0, 1, 0];
const LINE = "#4a2440";

// ---------- the letter ----------
// One sheet, folded: the wing behind, the keel below, the wing in front with somebody's writing on it. Each bump leaves its creases; a
// plaster holds it together after the second.
export const PAPERS = [
  { paper: ["#ffffff", "#fbfbff", "#dfe3f3"], back: ["#e9ecf8", "#c2c9e3"], keel: ["#d5dbee", "#a3acd0"], line: "#5b6494", ink: "#6d83c4", edge: "#ee4a64", other: "#5b8fd8" },
  { paper: ["#fffafb", "#ffeaef", "#f7c6d2"], back: ["#fcd9e1", "#e9a9b9"], keel: ["#f6bfcc", "#d9899f"], line: "#9c4562", ink: "#c26a86", edge: "#c73a5a", other: "#f0a43a" },
  { paper: ["#ffffff", "#ecf6ff", "#c6def4"], back: ["#d8e9f9", "#a5c6e6"], keel: ["#bcd7ef", "#86aed6"], line: "#3f6696", ink: "#5a89c4", edge: "#3f77c4", other: "#ee4a64" },
  { paper: ["#fffef4", "#fff6d6", "#f1dc9c"], back: ["#f8e8b4", "#dcc070"], keel: ["#ecd48c", "#c9a650"], line: "#86682a", ink: "#a88a48", edge: "#4d9a6b", other: "#ee4a64" },
];
function plane({ paper, back, keel, line, ink, edge, other }, worn) {
  const wing = worn ? "M65 25L6 12.5L11.5 17L7.5 21.5L23 31.5Z" : "M65 25L4 15.5L23 31.5Z";
  const words = many(4, (i) => { const y = 20.3 + i * 2.35, a = 20 + i * 2.4, b = 49 - i * 1.5; let d = `M${n(a)} ${n(y)}`; for (let x = a; x < b; x += 2.3) d += `q.6-1.5 1.15-.1t1.15 .2`; return d; });
  return [
    `<defs>${fall("a", [[0, paper[0]], [0.55, paper[1]], [1, paper[2]]], [0.6, 0, 0.35, 1])}${fall("b", [[0, back[0]], [1, back[1]]], [0.2, 0, 0.7, 1])}${fall("k", [[0, keel[1]], [0.5, keel[0]], [1, keel[1]]], [0.5, 0, 0.3, 1])}${clip("w", `<path d="${wing}"/>`)}${clip("q", '<path d="M65 25 23 31 29.5 45z"/>')}${round("h", [[0, "#ff9aac"], [0.45, "#e93a5d"], [1, "#a01238"]], [0.32, 0.24, 0.85])}</defs>
     <path d="M65 25 18 5 28 21z" fill="url(#b)" stroke="${line}" stroke-width="1.3" stroke-linejoin="round"/><path d="M63 24 20 6.5" stroke="${paper[0]}" stroke-width="1" stroke-opacity=".9"/><path d="M58 23.5L25 11.5M56 23.6L26.5 16" stroke="${ink}" stroke-width=".7" stroke-opacity=".4" stroke-dasharray="4 1.6 2.5 1.4"/>
     <path d="M65 25 23 31 29.5 45z" fill="url(#k)"/><g clip-path="url(#q)"><path d="M29.5 45 34.8 41.4 27 30.4 21 31z" fill="${edge}"/><path d="M36.6 40.2 40.6 37.5 34.5 29.3 30.4 29.9z" fill="${other}"/><path d="M42.5 36.3l3.8-2.6-3.7-5-3.8.6z" fill="${edge}"/><path d="M65 25 23 31 25 35.5z" fill="${line}" opacity=".32"/></g><path d="M65 25 23 31 29.5 45z" fill="none" stroke="${line}" stroke-width="1.3" stroke-linejoin="round"/><path d="M31.5 42.5L60 27.5" stroke="#fff" stroke-width=".9" stroke-opacity=".7"/>
     <path d="${wing}" fill="url(#a)"/><g clip-path="url(#w)"><path d="${words}" fill="none" stroke="${ink}" stroke-width=".85" stroke-opacity=".75" stroke-linecap="round"/><path d="M65 25L4 15.5L10.5 21.3z" fill="#fff" opacity=".5"/><path d="M65 25L18 27.5L23 31.5z" fill="${back[1]}" opacity=".5"/>
       ${worn ? `<path d="M36 19L33.5 25.5L38 28.5L26 30L20 22z" fill="${keel[1]}" opacity=".35"/><path d="M36 20L33.5 25.5L38 28.5M46 21.5L44 26.5M20 14L22 20.5L15 24" fill="none" stroke="${line}" stroke-width=".9" stroke-opacity=".65" stroke-linejoin="round"/><path d="M37 20.3L34.6 25.2L38.6 27.7M47 21.8L45.1 26.3M21 14.3L23 20.7" fill="none" stroke="#fff" stroke-width="1"/>` : ""}</g>
     <path d="${wing}" fill="none" stroke="${line}" stroke-width="1.4" stroke-linejoin="round"/><path d="M59 23.8L9 16" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>
     <path transform="translate(27 23.8) scale(.4)" d="${HEART}" fill="url(#h)" stroke="#7d0f2e" stroke-width="2"/><path d="M24.2 21.5q.4-1 1.3-1" stroke="#fff" stroke-width=".9" stroke-linecap="round" fill="none"/>
     ${worn > 1 ? `<g transform="translate(43 25.5) rotate(-52)"><rect x="-9" y="-3.2" width="18" height="7.2" rx="3.6" fill="${line}" opacity=".3"/><rect x="-9" y="-3.6" width="18" height="7.2" rx="3.6" fill="#f4bf92" stroke="#8d5330" stroke-width="1"/><path d="M-3.2-3.6h6.4v7.2h-6.4z" fill="#ffe1c2" stroke="#c98a5c" stroke-width=".6"/><path d="M-1.5-1.2v.1M1.5-1.2v.1M-1.5 1.3v.1M1.5 1.3v.1" stroke="#b07a50" stroke-width="1.1" stroke-linecap="round"/><path d="M-7-2.3q2-.6 3-.5M5-2.6q1.5 0 2.3.6" stroke="#fff" stroke-width=".9" stroke-linecap="round" fill="none"/></g>` : ""}`,
    70, 50,
  ];
}
const letter = [
  `<defs>${fall("a", [[0, "#ffffff"], [0.6, "#fbf9ff"], [1, "#dcdcf0"]], [0.1, 0, 0.9, 1])}${round("h", [[0, "#ff9aac"], [0.45, "#e93a5d"], [1, "#a01238"]], [0.32, 0.24, 0.85])}</defs><path d="M6.5 10 37.5 6l4 27-31 4z" fill="${LINE}" opacity=".16"/><path d="M5 8 36 4l4 27-31 4z" fill="url(#a)" stroke="#5b6494" stroke-width="1.3" stroke-linejoin="round"/>
   <path d="M20.5 5.9L24.5 33L40 31L36 4z" fill="#b9bfe0" opacity=".28"/><path d="M20.5 5.9 24.5 33M7 22l31.5-4.2" stroke="#a5add2" stroke-width=".9"/><path d="M21.3 6 25.3 32.7" stroke="#fff" stroke-width=".9"/><path d="${many(3, (i) => `M${8.5 + i * 0.4} ${11 + i * 3}l9-1.2`)}${many(4, (i) => `M${27 + i * 0.4} ${25 + i * 1.5}l${8 - i * 1.5}-1`)}M23 9.5l11-1.4M23.5 12.3l8-1" stroke="#6d83c4" stroke-width=".9" stroke-opacity=".7" stroke-linecap="round" stroke-dasharray="3 1 1.8 .9"/>
   <path transform="translate(22.5 20) scale(.72)" d="${HEART}" fill="url(#h)" stroke="#7d0f2e" stroke-width="1.7"/><path d="M17.6 16.3q.6-1.8 2.2-1.9" stroke="#fff" stroke-width="1.3" stroke-linecap="round" fill="none"/>`, 45, 40];

// ---------- on the way ----------
const scallop = (w, h, step) => {
  // A stamp's edge: little bites all the way round.
  const over = Math.round((w - 4) / step), up = Math.round((h - 4) / step), a = (w - 4) / over, b = (h - 4) / up, bite = (dx, dy, px, py) => `l${n(dx * 0.22)} ${n(dy * 0.22)}c${n(dx * 0.02 + px)} ${n(dy * 0.02 + py)} ${n(dx * 0.54 + px)} ${n(dy * 0.54 + py)} ${n(dx * 0.56)} ${n(dy * 0.56)}l${n(dx * 0.22)} ${n(dy * 0.22)}`;
  return `M2 2${many(over, () => bite(a, 0, 0, 2.2))}${many(up, () => bite(0, b, -2.2, 0))}${many(over, () => bite(-a, 0, 0, -2.2))}${many(up, () => bite(0, -b, 2.2, 0))}z`;
};
const EDGE = scallop(32, 36, 4);
const stamp = ([lit, mid, low, deep], inside, paper = ["#fffefa", "#f4ead9"]) => [
  `<defs>${fall("p", [[0, paper[0]], [1, paper[1]]], [0.2, 0, 0.8, 1])}${round("g", [[0, lit], [0.55, mid], [1, low]], [0.35, 0.25, 0.9])}${clip("c", '<rect x="6" y="6" width="20" height="24" rx="1"/>')}</defs><path d="${EDGE}" fill="${LINE}" opacity=".22" transform="translate(.9 1.3)"/><path d="${EDGE}" fill="url(#p)" stroke="${mix(deep, "#4a2440", 0.3)}" stroke-width="1" stroke-linejoin="round"/>
   <rect x="6" y="6" width="20" height="24" rx="1" fill="url(#g)"/><g clip-path="url(#c)"><path d="${many(13, (i) => `M6 ${6.5 + i * 1.9}h20`)}" stroke="${deep}" stroke-width=".45" stroke-opacity=".28"/>${inside}</g><rect x="7.3" y="7.3" width="17.4" height="21.4" fill="none" stroke="#fff" stroke-width=".7" stroke-opacity=".75"/><rect x="6" y="6" width="20" height="24" rx="1" fill="none" stroke="${deep}" stroke-width=".8"/>
   <path d="M20 3.5a9 9 0 0 1 9 9M22.3 3.5a6.8 6.8 0 0 1 6.7 6.7" fill="none" stroke="${LINE}" stroke-width=".8" stroke-opacity=".4"/>`, 32, 36];
const flower = (x, y, r, [lit, mid, low, deep]) => `${many(5, (i) => `<g transform="translate(${x} ${y}) rotate(${i * 72})"><path d="M0 0C${-r * 0.9} ${-r * 0.35} ${-r * 0.85} ${-r * 1.45} 0 ${-r * 1.4}C${r * 0.85} ${-r * 1.45} ${r * 0.9} ${-r * 0.35} 0 0Z" fill="${[lit, mid, low, mid, lit][i]}" stroke="${deep}" stroke-width=".7"/><path d="M0 ${-r * 0.4}V${-r * 1.05}" stroke="${deep}" stroke-width=".5" stroke-opacity=".6"/></g>`)}<circle cx="${x}" cy="${y}" r="${r * 0.38}" fill="#ffd15e" stroke="#a86a14" stroke-width=".7"/>`;

const lantern = (id, [lit, mid, low, deep], light) => {
  const body = "M21 7.5c13 0 19 7 19 16.5s-6 16-19 16-19-6.5-19-16S8 7.5 21 7.5z", r = dice(id * 7 + 3);
  const ribs = many(8, (i) => { const y = 10.5 + i * 3.85; return `M0 ${n(y)}Q21 ${n(y + 2.6)} 42 ${n(y)}`; });
  return [
    `<defs>${round("b", [[0, light], [0.35, lit], [0.7, mid], [1, low]], [0.42, 0.52, 0.62])}${fall("g", [[0, "#9a5f16"], [0.25, "#ffe9a8"], [0.6, "#d99a35"], [1, "#84500f"]], across)}${clip("c", `<path d="${body}"/>`)}</defs><path d="M21 0v6M21 42v4" stroke="${LINE}" stroke-width="1.7"/>
     <path d="${body}" fill="url(#b)"/><g clip-path="url(#c)"><path d="${ribs}" fill="none" stroke="${deep}" stroke-width=".9" stroke-opacity=".6"/><path d="${ribs}" fill="none" stroke="${light}" stroke-width=".9" stroke-opacity=".7" transform="translate(0 1.1)"/>
       <path d="M${n(12 + r() * 3)} 32q4-7 11-8m-7 3.5q-1-4-4.5-5M23 24q4-1 6-5" fill="none" stroke="${deep}" stroke-width=".8" stroke-opacity=".5"/>${[[26, 21], [30.5, 17.5], [19, 25.5], [12, 21]].map(([x, y]) => `<path d="${many(5, (i) => { const a = i * 1.2566; return `M${n(x + Math.sin(a) * 1.9 + 1.3)} ${n(y - Math.cos(a) * 1.9)}a1.3 1.3 0 1 1-2.6 0a1.3 1.3 0 1 1 2.6 0`; })}" fill="${light}" fill-opacity=".85"/>`).join("")}
       <path d="M40 20c1.2 13-5.5 21-19 21-7 0-12-2-15.2-5.2C21 38 33 33 40 20z" fill="${deep}" opacity=".3"/></g>
     <path d="M6.3 21c.8-4.6 3.2-7.8 6.6-9.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-opacity=".85"/><path d="${body}" fill="none" stroke="${deep}" stroke-width="1.5"/>
     <path d="M13.5 5h15l1 4.5h-17zM12.5 38.5h17l-1 4h-15z" fill="url(#g)" stroke="#6f430d" stroke-width="1" stroke-linejoin="round"/>`, 42, 46];
};

/** One feather from its root to its round tip. */
const feather = (x0, y0, x1, y1, w) => { const l = Math.hypot(x1 - x0, y1 - y0), px = (-(y1 - y0) / l) * w, py = ((x1 - x0) / l) * w, mx = x0 + (x1 - x0) * 0.72, my = y0 + (y1 - y0) * 0.72; return `M${n(x0)} ${n(y0)}C${n(mx + px * 0.7)} ${n(my + py * 0.7)} ${n(x1 + px)} ${n(y1 + py)} ${n(x1)} ${n(y1)}C${n(x1 - px)} ${n(y1 - py)} ${n(mx - px * 0.7)} ${n(my - py * 0.7)} ${n(x0)} ${n(y0)}Z`; };
const DOVE = { lit: "#eef0fc", mid: "#bcc2e0", low: "#8a90ba", deep: "#444a78", bar: "#5c628f" };
const fan = (roots, tips, w, tone, tip) => tips.map(([x, y], i) => { const t = i / (tips.length - 1), a = roots[0][0] + (roots[1][0] - roots[0][0]) * t, b = roots[0][1] + (roots[1][1] - roots[0][1]) * t; return `<path d="${feather(a, b, x, y, w)}" fill="${tone}" stroke="${DOVE.deep}" stroke-width=".75"/>${tip ? `<path d="${feather(a + (x - a) * 0.7, b + (y - b) * 0.7, x, y, w * 0.8)}" fill="${tip}"/>` : ""}<path d="M${n(a)} ${n(b)}L${n(a + (x - a) * 0.9)} ${n(b + (y - b) * 0.9)}" stroke="${DOVE.deep}" stroke-width=".4" stroke-opacity=".6"/>`; }).reverse().join("");
const birdDefs = `${fall("d", [[0, DOVE.lit], [0.45, DOVE.mid], [1, DOVE.low]], [0.3, 0, 0.6, 1])}${fall("e", [[0, "#8fd0b4"], [0.4, "#8a86d8"], [0.75, "#c98ac4"], [1, "#b9bfe0", 0]], [0.2, 0, 0.8, 1])}${fall("u", [[0, "#6f97e6"], [0.5, "#3f63b0"], [1, "#26407e"]], [0.2, 0, 0.7, 1])}${fall("bk", [[0, "#ffd68a"], [1, "#e08c24"]], down)}`;
/** Head, neck and postman's cap, for a bird that looks to the left with its eye at (x, y). */
const birdHead = (x, y) => `<g transform="translate(${n(x - 13.5)} ${n(y - 17.6)})"><path d="M7.5 18 1.3 21.7 8.5 22.8z" fill="url(#bk)" stroke="#8d5310" stroke-width=".9" stroke-linejoin="round"/><path d="M2 21.6L8 20.3" stroke="#8d5310" stroke-width=".7"/><path d="M7.4 18.2q1.3-1.7 2.8-.9l-.9 1.9z" fill="#fff"/>
  <circle cx="13.5" cy="17.8" r="2.6" fill="#ffb14a" stroke="${DOVE.deep}" stroke-width=".7"/><circle cx="13.3" cy="17.8" r="1.5" fill="#2a1030"/><circle cx="12.8" cy="17.2" r=".6" fill="#fff"/><ellipse cx="17.3" cy="21.3" rx="2.3" ry="1.5" fill="#f2849b" opacity=".55"/>
  <path d="M8.5 12.5C9 6 20 4.7 22 11.5L22.5 14 8 15.5z" fill="url(#u)" stroke="#1d2f62" stroke-width="1.2" stroke-linejoin="round"/><path d="M8.2 13.8Q15 11.5 22.3 12.6" stroke="#ffd15e" stroke-width="1.3" fill="none"/><path d="M8 15.6 3 15.2 8.3 12.7z" fill="#1d2f62" stroke="#14214a" stroke-width=".8" stroke-linejoin="round"/><circle cx="14.6" cy="9.7" r="1.7" fill="#ffd97a" stroke="#8d5310" stroke-width=".7"/><path d="M10.5 9.5q1.6-2.3 4-2.6" fill="none" stroke="#c9dafc" stroke-width="1.1" stroke-linecap="round"/></g>`;
const pigeon = (up) => {
  const body = "M7 19.5C7.5 13 12.5 10.5 17 11.5 22 12.7 23 17 26 18.5 33 18 41 20 43 26 40 33.5 32 36.5 25 35 17 33.5 12.5 28.5 12 23.5z";
  const near = up
    ? `${fan([[25, 25], [36, 27]], [[25.5, 5], [30.5, 2.6], [35.8, 2.2], [40.5, 4.2], [43.8, 8.2], [45, 13.2], [44, 18.2]], 3, DOVE.mid, DOVE.bar)}${fan([[24, 26], [35, 28]], [[26.5, 13], [31, 11], [35.5, 11.8], [38.8, 15], [39.8, 19.5]], 3, DOVE.lit)}`
    : `${fan([[24, 23], [37, 24]], [[27, 41.5], [32.5, 43.5], [38, 43.4], [43, 41], [46.5, 36.8], [47.5, 31.8]], 3, DOVE.mid, DOVE.bar)}${fan([[23, 23], [36, 24]], [[27, 33.5], [32, 35], [37, 33.5], [40.5, 29.5]], 3, DOVE.lit)}`;
  return [
    `<defs>${birdDefs}${clip("b", `<path d="${body}"/>`)}</defs>${fan([[37, 25], [38, 29]], [[54, 18.5], [56, 22.5], [56, 26.5], [53, 30.5]], 2.7, DOVE.low, DOVE.bar)}
     ${up ? "" : `<path d="M30 21C32 14 37 9 43 8C43 14 40 19 35 23z" fill="${DOVE.low}" stroke="${DOVE.deep}" stroke-width=".9"/>`}
     <path d="${body}" fill="url(#d)"/><g clip-path="url(#b)"><path d="M6 22C12 20 20 14 24 12L30 22C24 32 16 32 8 28z" fill="url(#e)" opacity=".7"/><path d="M12 26q3 1.5 5 .5M14.5 29q3 1.3 5 0M19 32q3 .8 4.6-.6M17 24q2.5 1 4-.5" fill="none" stroke="${DOVE.deep}" stroke-width=".6" stroke-opacity=".5" stroke-linecap="round"/><path d="M14 27C20 36 34 37 43 27V40H14z" fill="${DOVE.deep}" opacity=".22"/></g>
     <path d="${body}" fill="none" stroke="${DOVE.deep}" stroke-width="1.4" stroke-linejoin="round"/>${near}<path d="M29 34.5l-2.5 3.3M32.5 34.6l-1.6 3.2" stroke="#e08c24" stroke-width="1.2" stroke-linecap="round"/>${birdHead(13.5, 17.6)}`, 58, 46];
};
const birdSits = (() => {
  const body = "M9 17C9 10 15 7.5 20 9.5 25 11.5 25 17 28 20 36 22 43 29 42 38 38 43.5 24 45 16 41 9 37 9 28 12 23z";
  return [
    `<defs>${birdDefs}${clip("b", `<path d="${body}"/>`)}</defs><path d="M20 42.5v5M17.5 47.5h4.5M28 43v4.5M25.5 47.5h4.5" stroke="#c9761c" stroke-width="1.3" stroke-linecap="round"/>${fan([[36, 33], [36, 37]], [[52.5, 34], [53, 37.5], [50.5, 40.5]], 2.5, DOVE.low, DOVE.bar)}
     <path d="${body}" fill="url(#d)"/><g clip-path="url(#b)"><path d="M8 21C14 19 20 14 24 11L31 22C26 33 15 34 8 29z" fill="url(#e)" opacity=".7"/><path d="M12 28q3 1.5 5 .5M13 32q3 1.3 5 0M14.5 36q3 .8 5-.4" fill="none" stroke="${DOVE.deep}" stroke-width=".6" stroke-opacity=".5" stroke-linecap="round"/><path d="M10 34C18 42 34 42 43 32V46H10z" fill="${DOVE.deep}" opacity=".22"/></g><path d="${body}" fill="none" stroke="${DOVE.deep}" stroke-width="1.4" stroke-linejoin="round"/>
     ${fan([[23, 26], [30, 25]], [[36, 40.5], [40, 39.5], [43, 37.5], [44, 34]], 3, DOVE.mid, DOVE.bar)}${fan([[21, 26], [29, 25]], [[30, 37], [34.5, 36.5], [37.5, 33.8], [37.5, 30]], 3, DOVE.lit)}${birdHead(15.5, 16)}`, 56, 49];
})();

// ---------- the cat on the roof: sitting, about to, and at it ----------
const FUR = { lit: "#dfe0f6", mid: "#a3a5cc", low: "#73759f", deep: "#3d3e68", mark: "#666891", pale: ["#ffffff", "#e4e4f6"] };
const COAT = `${round("f", [[0, FUR.lit], [0.45, FUR.mid], [1, FUR.low]], [0.32, 0.2, 0.9])}${fall("v", [[0, FUR.pale[0]], [1, FUR.pale[1]]], down)}${fall("in", [[0, "#ffc3cc"], [1, "#c25f7a"]], down)}`;
const fur = (d) => `<path d="${d}" fill="url(#f)" stroke="${FUR.deep}" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/>`;
const rings = (d) => `<path d="${d}" fill="none" stroke="${FUR.mark}" stroke-width="1.9" stroke-linecap="round" stroke-opacity=".85"/>`;
const collar = (d, x, y) => `<path d="${d}" fill="none" stroke="#8d1030" stroke-width="4.2" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ee4a64" stroke-width="2.8" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="2.4" fill="#ffd66b" stroke="#8d5310" stroke-width=".9"/><path d="M${x - 1} ${y - 0.8}h.01" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>`;
const catHead = (x, y, look) => {
  const eye = (cx) => ({
    looking: `<ellipse cx="${cx}" cy="-1.3" rx="2.9" ry="3.2" fill="#8fcf8a" stroke="${FUR.deep}" stroke-width=".8"/><ellipse cx="${cx}" cy="-1.2" rx="1.5" ry="2.5" fill="#1d1230"/><circle cx="${cx - 0.8}" cy="-2.4" r=".9" fill="#fff"/>`,
    keen: `<ellipse cx="${cx}" cy="-1.5" rx="3.7" ry="3.8" fill="#ffe08a" stroke="${FUR.deep}" stroke-width=".9"/><circle cx="${cx}" cy="-1.4" r="2.5" fill="#1d1230"/><circle cx="${cx - 1.1}" cy="-2.7" r="1.1" fill="#fff"/>`,
    cross: `<path d="M${cx < 0 ? -8.5 : 8.5}-4L${cx < 0 ? -4 : 4}-1.5L${cx < 0 ? -8.5 : 8.5} .8" fill="none" stroke="#2a1838" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
  })[look];
  return `<g transform="translate(${x} ${y})"><path d="M-13-4-14.5-17Q-14-18.5-12.5-17.6L-4.5-11h9L12.5-17.6Q14-18.5 14.5-17L13-4c1.5 8.5-4.5 14-13 14S-14.5 4.5-13-4z" fill="url(#f)" stroke="${FUR.deep}" stroke-width="1.4" stroke-linejoin="round"/><path d="M-12-7.5-12.6-14.5-7.5-10.3zM12-7.5 12.6-14.5 7.5-10.3z" fill="url(#in)" stroke="${FUR.deep}" stroke-width=".6"/>
    ${rings("M0-10.3v4.3M-3.2-9.8l.5 3.6M3.2-9.8l-.5 3.6M-12.3 1.2l3.3.4M-11.5 4.6l3-.6M12.3 1.2l-3.3.4M11.5 4.6l-3-.6")}<path d="M-7 5C-5 9.5 5 9.5 7 5 6 1.5 2.5.8 0 .8S-6 1.5-7 5z" fill="url(#v)"/>${eye(-6)}${eye(6)}<path d="M-1.7 2.1q1.7-.7 3.4 0Q1.2 3.9 0 4.2-1.2 3.9-1.7 2.1z" fill="#f2849b" stroke="#7c1f3c" stroke-width=".7"/>${look === "cross" ? '<path d="M-2.3 6.5q2.3-2.6 4.6 0z" fill="#b02c4c" stroke="#5a1230" stroke-width=".8" stroke-linejoin="round"/>' : `<path d="M0 4.2v1.2q-1.5 1.6-3 .5M0 5.4q1.5 1.6 3 .5" fill="none" stroke="${FUR.deep}" stroke-width=".9" stroke-linecap="round"/>`}
    <path d="${[[-1, 1], [1, 1], [-1, 0], [1, 0]].map(([s, k]) => blade([s * 6.5, 4 + k * 1.5], [s * 12, 3 + k * 2.5], [s * 17, 2.5 + k * 4.5], 0.35)).join("")}" fill="${FUR.deep}" fill-opacity=".7"/></g>`;
};
const toes = (x, y) => `<path d="M${x} ${y}c-3.5 0-5.2-1.7-4.6-3.8s2.4-3 4.6-3 4 .9 4.6 3-1.1 3.8-4.6 3.8z" fill="url(#v)" stroke="${FUR.deep}" stroke-width="1.1"/><path d="M${x - 1.5} ${y - 0.3}v-2M${x + 1.5} ${y - 0.3}v-2" stroke="${FUR.deep}" stroke-width=".8" stroke-linecap="round"/>`;
const catSits = [
  `<defs>${COAT}</defs>${fur("M40 50c12 2 17-5 14-13-1.5-4-7-3-6 1 1.2 4.5-3 6-8 4z")}${rings("M53 45.5l-3.5-2M54.3 40l-4.3-.4")}${fur("M14 53C11 40 17 28 28 28s17 12 14 25z")}${rings("M15.2 42l4.3.6M15 47l4 .1M41 42l-4.3.6M41.2 47l-4 .1M17.5 36.5l3.6 1.5M38.7 36.5l-3.6 1.5")}<path d="M22.5 53c-1-8 1-15 5.5-15s6.5 7 5.5 15z" fill="url(#v)"/><path d="M26 42l1.5 2 1.5-2M25.5 46l2.3 2 2.3-2" fill="none" stroke="#b7b8d8" stroke-width=".8"/>${toes(22.5, 54)}${toes(33.5, 54)}${collar("M17 31c6 4.5 16 4.5 22 0", 28, 36.5)}${catHead(28, 21, "looking")}`, 60, 56];
const catLow = [
  `<defs>${COAT}</defs>${fur("M50 30c10-1 13-10 9-16-2.5-3.5-7-1-5 2.5 2.3 4-1 7-6 7z")}${rings("M60 21l-4-.5M57 27l-2.6-2.8")}${fur("M8 41C8 30 20 28 30 28 40 21 54 24 56 34c.8 4 0 7-1 9H8z")}${rings("M36 25.5l1.5 5M42 24.3l.8 5.5M48 25.3l-.6 5M53 29l-2.6 4")}<path d="M38 43c-2-7 3-12 10-11" fill="none" stroke="${FUR.deep}" stroke-width="1.2" stroke-linecap="round" stroke-opacity=".7"/>${toes(43, 44)}${toes(27, 44)}${toes(13, 44)}${catHead(18, 27, "keen")}`, 66, 45];
const catSwipe = [
  `<defs>${COAT}</defs>${fur("M42 88c10 3 16-3 14-11-1.5-5-6.5-3.5-5.5.5 1 4-3 5.5-8 3.5z")}${rings("M56 84l-3.6-1.6M56 79l-4 .2")}${fur("M20 43C16 33 14 20 18.5 9 20.5 4 28 5 28 11c0 10 0 20 4 28z")}${rings("M17 22.5l5 .6M17.4 28.5l5 .2M19 34.5l5-.6")}
   <path d="M18.5 9C20.5 4 28 5 28 11c0 2.2 0 4 .1 6-3.6 1.8-7.6 1.6-11.5-.2C17 14 17.5 11.5 18.5 9z" fill="url(#v)" stroke="${FUR.deep}" stroke-width="1.2"/><path d="M20.3 6.5l-1.2-3.4 3 2.2zM23.7 5.9l.2-3.6 2 3z" fill="#fff" stroke="${FUR.deep}" stroke-width=".7" stroke-linejoin="round"/><ellipse cx="22.7" cy="13.3" rx="2.3" ry="1.8" fill="#f59ab0"/><path d="M19.7 10h.01M22.3 8.8h.01M25.2 9.7h.01" stroke="#f59ab0" stroke-width="2" stroke-linecap="round"/>
   ${fur("M15 92C13 72 13 52 25 48c14-3 22 12 20 44z")}${rings("M15 74l5 .5M15 80l4.6.2M15.2 86l4.3 0M44.5 72l-4.5 1M45 79l-4.5.4M45.2 86l-4.3 0")}<path d="M23 91c-1-14 0-26 6-27s9 12 8 27z" fill="url(#v)"/><path d="M27 70l2 2.5 2-2.5M26.5 77l2.7 2.5 2.7-2.5" fill="none" stroke="#b7b8d8" stroke-width=".9"/>${toes(23, 93)}${toes(37, 93)}${collar("M20 56c6 4.5 16 4 22-1", 32, 61)}${catHead(32, 45, "cross")}`, 62, 95];

// ---------- far away ----------
const gores = ["M31 3C15 3 5 14 5 28c0 12 10 21 18 32h4C20 49 13 40 13 28 13 14 21 5 31 3z", "M31 3C21 5 13 14 13 28c0 12 7 21 14 32h2.5C25 49 22 40 22 28 22 14 26 5 31 3z", "M31 3c-5 2-9 11-9 25 0 12 3 21 7.5 32h3C37 49 40 40 40 28 40 14 36 5 31 3z", "M31 3c5 2 9 11 9 25 0 12-3 21-7.5 32H35c7-11 14-20 14-32C49 14 41 5 31 3z", "M31 3c10 2 18 11 18 25 0 12-7 21-14 32h4c8-11 18-20 18-32C57 14 47 3 31 3z"];
const balloon = [
  `<defs>${round("s", [[0, "#fff", 0.6], [0.4, "#fff", 0.1], [1, "#6a2f58", 0.42]], [0.34, 0.24, 0.8])}${fall("w", [[0, "#e6b27c"], [1, "#9a6238"]], across)}</defs>${gores.map((d, i) => `<path d="${d}" fill="${i % 2 ? "#fff6ea" : ["#f08ba0", "", "#ee7f92", "", "#d9667f"][i]}"/>`).join("")}<path d="M5.3 25Q31 36 56.7 25l-.2 7Q31 43 6 32z" fill="#7f9fd8"/><path d="${many(6, (i) => { const x = 10 + i * 8.4, y = 28.3 + [1.5, 4.2, 5.6, 5.6, 4.2, 1.5][i]; return `M${n(x)} ${n(y + 2)}l-2-2 2-2 2 2z`; })}" fill="#fff6ea"/><path d="M31 3C15 3 5 14 5 28c0 12 10 21 18 32h16c8-11 18-20 18-32C57 14 47 3 31 3z" fill="url(#s)"/>
   <path d="M23 60l2 11M29 60v11M33 60v11M39 60l-2 11" stroke="#a5795c" stroke-width=".9"/><path d="M22.5 59.5h17l-1 3h-15z" fill="#c9566f"/><path d="M24 71h14l-1.5 11h-11z" fill="url(#w)"/><path d="M24.5 74.5h13M25 78h12M27 72v9M31 72v9.5M35 72v9" stroke="#7d4a28" stroke-width=".6" stroke-opacity=".6"/><path d="M23 70h16v2.4H23z" fill="#8f5732"/>`, 62, 86];
const CLOUD = "M14 40C5 40 1 34 4 28.5 6.5 24 12 23 16 24.5 18 13 30 9 39 14 46 5 62 5 68 15 78 10 90 15 92 24c9-2 16 3 16 9 0 5-4 7-10 7z";
const cloud = [`<defs>${fall("c", [[0, "#ffffff"], [0.5, "#fffdf8"], [1, "#ffe3cf"]], down)}${clip("k", `<path d="${CLOUD}"/>`)}</defs><path d="${CLOUD}" fill="url(#c)"/><g clip-path="url(#k)"><path d="M2 36C14 30 22 34 30 31 40 38 54 30 62 33 74 38 84 30 96 32 104 31 110 34 112 38V44H0z" fill="#f3bfae" opacity=".34"/><path d="M39 14c-4 1.5-6.5 5-6.5 9M68 15c-5 1-8.5 5-8.5 9.5M92 24c-4.5 0-8 2.5-9 6.5M16 24.5c4 .5 6.5 3 7.5 6" fill="none" stroke="#eeb6a6" stroke-width="1" stroke-opacity=".55" stroke-linecap="round"/><path d="M18 24C20 15 30 11 38 15M42 13C48 7 60 7 66 15" fill="none" stroke="#fff" stroke-width="2.6"/></g>`, 112, 42];
const PUFF = "M8 25C2 25 0 18 5 15 4 9 10 6 14 8 17 2 27 4 26 11 32 12 32 22 26 24 22 29 12 29 8 25z";
const puff = [`<defs>${round("p", [[0, "#ffffff"], [0.6, "#ffffff", 0.92], [1, "#f3dcd2", 0.7]], [0.4, 0.3, 0.75])}</defs><path d="${PUFF}" fill="url(#p)"/><path d="M8 18q3-3 6.5-1.5M18 13q4-.5 5.5 2.5" fill="none" stroke="#e8c6b8" stroke-width="1" stroke-opacity=".7" stroke-linecap="round"/>`, 32, 32];

const ROSE = ["#ffe6ea", "#f9c0cb", "#e58fa4", "#9c2f50"], VIOLET = ["#f3ecff", "#d6c6f6", "#a98fdc", "#5b3f99"], MINT = ["#eafbf0", "#bfe6d2", "#84c0a4", "#2f6f5a"], BLUE = ["#e3f1ff", "#aecbf0", "#6f97d2", "#2d4f92"], GILT = ["#fff8d2", "#ffd765", "#e39f27", "#8d5310"];
const loves = `<defs>${round("h", [[0, "#ff9aac"], [0.45, "#e93a5d"], [1, "#a01238"]], [0.32, 0.24, 0.85])}</defs>`;
export const SPRITES = {
  ...Object.fromEntries(PAPERS.flatMap((paper, i) => [0, 1, 2].map((worn) => [`plane${i}${worn}`, plane(paper, worn)]))),
  letter,
  stamp0: stamp(ROSE, `${loves}<path transform="translate(16 18.8) scale(.78)" d="${HEART}" fill="url(#h)" stroke="#7d0f2e" stroke-width="1.3"/><path d="M10.8 14.5q.5-1.8 2.2-2" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>`),
  stamp1: stamp(VIOLET, `<path d="M16 20q.5 5-1 9M15.7 25q3-.5 4.5-3" fill="none" stroke="#3f7f55" stroke-width="1.3"/>${flower(16, 16.5, 4.6, ["#fbf6ff", "#e3d2ff", "#b99aec", "#5b3f99"])}`),
  stamp2: stamp(MINT, `<path d="M16 25.2c-4 0-6-2.2-5.2-4.8.7-2.2 2.8-3.9 5.2-3.9s4.5 1.7 5.2 3.9c.8 2.6-1.2 4.8-5.2 4.8z" fill="#2f7d68" stroke="#17503f" stroke-width=".8"/><g fill="#2f7d68" stroke="#17503f" stroke-width=".7"><ellipse cx="10.2" cy="15.8" rx="1.9" ry="2.5" transform="rotate(-22 10.2 15.8)"/><ellipse cx="14" cy="12.6" rx="1.9" ry="2.7"/><ellipse cx="18" cy="12.6" rx="1.9" ry="2.7"/><ellipse cx="21.8" cy="15.8" rx="1.9" ry="2.5" transform="rotate(22 21.8 15.8)"/></g><path d="M12.6 20q1-1.8 3-2M13.3 11.2v.6M17.3 11.2v.6" fill="none" stroke="#a9e0c8" stroke-width="1" stroke-linecap="round"/>`),
  stamp3: stamp(BLUE, `<defs>${fall("m", [[0, "#fffdf0"], [1, "#ffdf8c"]], [0.2, 0, 0.8, 1])}</defs><path d="M20.5 23.5A7 7 0 1 1 15.3 11.7a6 6 0 0 0 5.2 11.8z" fill="url(#m)" stroke="#2d4f92" stroke-width=".9"/><path d="M21.5 12l.7 1.7 1.8.2-1.3 1.2.3 1.8-1.5-.9-1.6.9.4-1.8-1.3-1.2 1.8-.2zM10 25.5h.01M22.5 21h.01" fill="#ffe08a" stroke="#fff" stroke-width=".7" stroke-linecap="round"/>`),
  gold: stamp(GILT, `<path d="${many(12, (i) => { const a = (i * Math.PI) / 6; return `M${n(16 + Math.sin(a) * 9.5)} ${n(18 - Math.cos(a) * 9.5)}L${n(16 + Math.sin(a) * 13)} ${n(18 - Math.cos(a) * 13)}`; })}" stroke="#fff8d2" stroke-width="1.3"/><path d="M16 9.5l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6-4.4-4.2 6-.8z" fill="#fffbe6" stroke="#8d5310" stroke-width="1" stroke-linejoin="round"/><path d="M16 9.5V18.5L18.6 15zM24.6 15.8L16 18.5l4.2 1.5zM21.3 26L16 18.5v4.6zM10.7 26L16 18.5l-4.2 1.5zM7.4 15.8L16 18.5 13.4 15z" fill="#f3bd45" opacity=".75"/>`, ["#fffdf0", "#ffe9ac"]),
  heart: [`${loves}<g transform="translate(17 17.5)"><path d="${HEART}" transform="translate(.8 1.3) scale(1.35)" fill="${LINE}" opacity=".2"/><path d="${HEART}" transform="scale(1.35)" fill="url(#h)" stroke="#7d0f2e" stroke-width="1.1"/><path d="M-10-6c.2-2.9 2-4.7 5-4.9" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-opacity=".95"/><path d="M3 8c4.6-3.3 7.6-6.7 8.8-10.7" fill="none" stroke="#ff9db0" stroke-width="1.5" stroke-linecap="round" stroke-opacity=".75"/></g>`, 34, 34],
  lantern0: lantern(1, ["#ff9ca2", "#f0566c", "#c22f4e", "#7c1433"], "#fff0d6"), lantern1: lantern(2, ["#ffe08c", "#fbb84a", "#e08a2a", "#8a4a12"], "#fffbe0"), lantern2: lantern(3, ["#bdeed9", "#74c3ae", "#418f82", "#1b5650"], "#fbfff0"),
  birdUp: pigeon(true), birdDown: pigeon(false), birdSits, catSits, catLow, catSwipe, balloon, cloud, puff,
  mini: [`${loves}<path transform="translate(10 10) scale(.8)" d="${HEART}" fill="url(#h)" stroke="#7d0f2e" stroke-width="1.3"/><path d="M4 6.5q.4-1.8 2-2" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>`, 20, 20],
  scrap: [`<path d="M2 3 9 1l2 6-6 3z" fill="#fff" stroke="#8a92bd" stroke-width=".8" stroke-linejoin="round"/><path d="M4 9L6 2.5 11 7z" fill="#c9cfe8" opacity=".7"/>`, 13, 12],
  feather: [`<path d="M2 12C3 5 9 1 15 1c0 6-5 11-13 11z" fill="${DOVE.lit}" stroke="${DOVE.deep}" stroke-width=".8"/><path d="M.8 13.2L12.5 3M5 9.5l-.5-3.5M7.5 7.3L7 4M6 8.5l4 0M8.5 6.3l4-.3" fill="none" stroke="${DOVE.low}" stroke-width=".7" stroke-linecap="round"/>`, 17, 14],
  sparkle: [`<defs>${round("s", [[0, "#ffffff"], [0.5, "#fff1b8"], [1, "#f5c64f"]], [0.45, 0.4, 0.6])}</defs><path d="M10 1Q10.8 9.2 19 10Q10.8 10.8 10 19Q9.2 10.8 1 10Q9.2 9.2 10 1z" fill="url(#s)" stroke="#c98a24" stroke-width=".9" stroke-linejoin="round"/>`, 20, 20],
};
