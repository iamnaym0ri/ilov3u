// The lilac deck as it was printed (svg strings for paint.jsx), 100 by 140 each: the four suits' marks, the pips in their places, an ace in
// its wreath, page, queen and king, one half of each upside down as on real cards, and the back with the heart on its red thread. The
// numbers aren't in here: they're letters on the page (art.jsx).
import { blade, clip, dice, fall, mix, n, round } from "../../dexterity/_kit/ink.js";
import { leaves } from "../../dexterity/_kit/plants.js";

export const CARD = [0, 0, 100, 140];
const each = (count, make) => Array.from({ length: count }, (_, i) => make(i)).join("");
const down = [0.5, 0, 0.5, 1];

/** Each suit: its mark's colours from the light to the line, and what its court wears. */
export const SUITS = {
  heart: { c: ["#ffb3bf", "#ee5672", "#b92748", "#7f1734"], robe: ["#f0657f", "#bf2f52", "#7f1734"], second: ["#fff0d8", "#f2cf94", "#a8743a"], leaf: ["#a9cf93", "#6fa873", "#4b825b", "#2f5d45"] },
  star: { c: ["#fff3b8", "#fbc441", "#cf8a1f", "#85510f"], robe: ["#fbd36a", "#e19f32", "#85510f"], second: ["#dff0ee", "#8cc0c0", "#35696d"], leaf: ["#b7cf8b", "#7fa462", "#577d48", "#3a5a35"] },
  moon: { c: ["#e6dbff", "#a98fe6", "#7355b8", "#46307f"], robe: ["#a78de2", "#7355b8", "#46307f"], second: ["#fff3cf", "#f5cf72", "#a26f1f"], leaf: ["#a5cbb5", "#69a08b", "#457a6b", "#2c5750"] },
  flower: { c: ["#d5f2cf", "#83c795", "#458a63", "#21553d"], robe: ["#7fc493", "#458a63", "#21553d"], second: ["#ffe9ec", "#f3a9b8", "#a84766"], leaf: ["#b4dc97", "#74b179", "#4a8a5e", "#21553d"] },
};
const HEART = "M0 9.5C-9 3.3-12-2.2-10.2-6.6-8.3-11-2.3-11.2 0-6.7 2.3-11.2 8.3-11 10.2-6.6 12-2.2 9 3.3 0 9.5z";
const STAR = "M0-10.6C.9-10.6 2.5-4.3 3.3-3.6S9.9-3.7 10.2-2.8 5 1.7 4.7 2.7 7 9 6.2 9.6.9 6.3 0 6.3-5.4 10.2-6.2 9.6-4.4 3.7-4.7 2.7-10.5-1.9-10.2-2.8-4.2-2.9-3.3-3.6-.9-10.6 0-10.6Z";
const MOON = "M4.2-9.4A10 10 0 1 0 9.4 5.4 8.6 8.6 0 0 1 4.2-9.4Z";
const PETAL = "M0-1.4C-4.8-3-5.6-8.6-2.6-10.2-1.5-10.8-.5-10.2 0-9.3.5-10.2 1.5-10.8 2.6-10.2 5.6-8.6 4.8-3 0-1.4Z";

/** The mark of a suit round (0, 0), about 20 by 20: printed in four inks, the darkest as fine lines on its shaded side. */
function mark(suit) {
  const [lit, mid, low, deep] = SUITS[suit].c;
  if (suit === "heart") return `<path d="${HEART}" fill="url(#mk)" stroke="${deep}" stroke-width="1"/><path d="M9.3-3.5C8.5.5 5 4.5.5 8M8-5.8C8.3-1.5 4.5 2.6 0 6.2M6-7.3C7-3.5 4 .5 0 4" fill="none" stroke="${deep}" stroke-width=".45" stroke-opacity=".55" stroke-linecap="round"/><path d="M-8.3-3.5C-8.6-6.8-6-9-3.4-8.5" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/><path d="M-8 0h.01" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>`;
  if (suit === "star") return `<path d="${STAR}" fill="url(#mk)" stroke="${deep}" stroke-width="1" stroke-linejoin="round"/><path d="M0-9.5V0L3.3-3.6zM9.5-2.5L0 0 4.7 2.7zM5.7 9L0 0V6.3zM-5.7 9L0 0-4.7 2.7zM-9.5-2.5L0 0-3.3-3.6z" fill="${low}" opacity=".5"/><path d="M4 4L5 7.5M3 3.5L4 7M1.8 3L2.7 6" stroke="${deep}" stroke-width=".4" stroke-opacity=".5"/><path d="M-1.6-6.5L-2.9-2.9L-6.8-2.5" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (suit === "moon") return `<path d="${MOON}" fill="url(#mk)" stroke="${deep}" stroke-width="1" stroke-linejoin="round"/><path d="M-3.5 7.6C1 9.5 5 8.5 7.5 6.3M-5.5 5.2C-1 8 3 8 6 6.2M-6.8 2.5C-4 6.2 0 7 3.5 6" fill="none" stroke="${deep}" stroke-width=".45" stroke-opacity=".55" stroke-linecap="round"/><path d="M-7.6-1.5C-7-5-4.5-7.5-1.5-8.5" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/><path d="M6.2-5.6Q6.6-3.2 9-2.8 6.6-2.4 6.2 0 5.8-2.4 3.4-2.8 5.8-3.2 6.2-5.6Z" fill="#ffe08a" stroke="${deep}" stroke-width=".55" stroke-linejoin="round"/>`;
  return `${each(5, (i) => `<g transform="rotate(${i * 72})"><path d="${PETAL}" fill="${i === 2 ? low : i === 1 || i === 3 ? mix(mid, low, 0.25) : mid}" stroke="${deep}" stroke-width=".9" stroke-linejoin="round"/><path d="M0-3V-7.5M-1.2-3.6L-2.2-7M1.2-3.6L2.2-7" stroke="${deep}" stroke-width=".4" stroke-opacity=".6" stroke-linecap="round"/>${i === 0 || i === 4 ? `<path d="M-2.9-6.2Q-2.9-8.4-1.7-9" stroke="${lit}" stroke-width="1.1" stroke-linecap="round" fill="none"/>` : ""}</g>`)}<circle r="2.9" fill="#ffd35c" stroke="#8d5a10" stroke-width=".8"/><path d="M-1.3-.8q.5-.9 1.4-.9" stroke="#fff6cf" stroke-width=".9" stroke-linecap="round" fill="none"/>`;
}
const inks = (suit) => { const [lit, mid, low] = SUITS[suit].c; return round("mk", [[0, lit], [0.42, mid], [1, low]], [0.33, 0.24, 0.86]); };
const pip = (x, y, s, turned) => `<use href="#mark" transform="translate(${x} ${y})${turned ? " rotate(180)" : ""} scale(${s})"/>`;

// Where the marks stand: the lower half is upside down, so the card reads from both ends.
const [L, C, R] = [33.5, 50, 66.5], ROWS = { 2: [28, 112], 3: [28, 70, 112], 4: [27, 55.7, 84.3, 113] };
const sides = (k) => ROWS[k].flatMap((y) => [[L, y], [R, y]]);
const PLACES = {
  2: [[C, 29], [C, 111]], 3: [[C, 29], [C, 70], [C, 111]], 4: sides(2), 5: [...sides(2), [C, 70]], 6: sides(3), 7: [...sides(3), [C, 49]], 8: [...sides(3), [C, 49], [C, 91]],
  9: [...sides(4), [C, 70]], 10: [...sides(4), [C, 41.3], [C, 98.7]],
};
const SIZE = { 2: 1.18, 3: 1.15, 4: 1.08, 5: 1.05, 6: 1.02, 7: 0.98, 8: 0.94, 9: 0.88, 10: 0.86 };

/** An ace: one large mark in a wreath, with a ribbon. */
function ace(suit) {
  const { leaf, c, second } = SUITS[suit], arc = [], buds = [];
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const a = 0.35 + i * 0.29, x = 50 + s * Math.sin(a) * 27.5, y = 71 + Math.cos(a) * 33.5, along = s > 0 ? -a : Math.PI + a;
    for (const k of [-1, 1]) arc.push([x, y, 8.4 - i * 0.32, along + k * 0.62 - (s > 0 ? 0.05 : -0.05), 0.27]);
    if (i % 3 === 1) buds.push([x + s * 6, y - 1]);
  }
  const stem = (s) => `M50 105.5${each(9, (i) => { const a = 0.2 + i * 0.3; return `L${n(50 + s * Math.sin(a) * 27.5)} ${n(71 + Math.cos(a) * 33.5)}`; })}`;
  return `${each(40, (i) => { const a = (i / 40) * Math.PI * 2, q = i % 2 ? 25 : 22.5; return `<path d="M${n(50 + Math.sin(a) * 19)} ${n(70 - Math.cos(a) * 19)}L${n(50 + Math.sin(a) * q)} ${n(70 - Math.cos(a) * q)}" stroke="${c[2]}" stroke-width=".5" stroke-opacity=".5" stroke-linecap="round"/>`; })}
    <path d="${stem(1)}${stem(-1)}" fill="none" stroke="${leaf[3]}" stroke-width="1.1" stroke-linejoin="round"/>${leaves(arc, leaf, 0.6)}${buds.map(([x, y]) => `<circle cx="${n(x)}" cy="${n(y)}" r="1.7" fill="${second[1]}" stroke="${second[2]}" stroke-width=".6"/><path d="M${n(x - 0.7)} ${n(y - 0.5)}h.01" stroke="#fff" stroke-width=".9" stroke-linecap="round"/>`).join("")}
    ${pip(50, 70, 1.82)}<path d="M50 105C44 101 38 101.5 37.5 105 37.5 108.5 44 109 50 105ZM50 105C56 101 62 101.5 62.5 105 62.5 108.5 56 109 50 105ZM49 106L42 117 45.5 116 46.5 119.5 51 107ZM51 106L58 117 54.5 116 53.5 119.5 49 107Z" fill="${c[1]}" stroke="${c[3]}" stroke-width=".7" stroke-linejoin="round"/><circle cx="50" cy="105.3" r="2" fill="${c[0]}" stroke="${c[3]}" stroke-width=".7"/>`;
}

// ---------------------------------------------------------------- the court
const [SKINLINE, BLUSH] = ["#5a3140", "#f49aa8"];
const eyes = (x, y, w = 5.6, s = 1) => [-1, 1].map((k) => `<ellipse cx="${n(x + k * w)}" cy="${y}" rx="${n(1.55 * s)}" ry="${n(1.95 * s)}" fill="#3a1a2c"/><circle cx="${n(x + k * w - 0.5)}" cy="${n(y - 0.7)}" r="${n(0.62 * s)}" fill="#fff"/><path d="M${n(x + k * (w + 1.9))} ${n(y - 1.9)}q${n(-k * 1.4)}-1.3 ${n(-k * 3)}-.7" fill="none" stroke="#3a1a2c" stroke-width=".6" stroke-linecap="round"/><ellipse cx="${n(x + k * (w + 1.6))}" cy="${n(y + 3.3)}" rx="1.7" ry="1" fill="${BLUSH}" opacity=".75"/>`).join("");
const muzzle = (x, y) => `<path d="M${x - 1.1} ${y}q1.1-.6 2.2 0-.4 1.2-1.1 1.3-.7-.1-1.1-1.3z" fill="#e8718a" stroke="${SKINLINE}" stroke-width=".4"/><path d="M${x} ${n(y + 1.3)}v.8q-1 1.2-2.2.4M${x} ${n(y + 2.1)}q1 1.2 2.2.4" fill="none" stroke="${SKINLINE}" stroke-width=".6" stroke-linecap="round"/>`;
/** Robes: an outer coat with a woven pattern, a front of the second colour, buttons, sleeves with their folds. */
function robe({ robe: [a, b, line], second: [sa, sb, sl] }, kind) {
  const coat = "M22 72V60C24 51 34 46.5 42 45H58C66 46.5 76 51 78 60V72Z", front = kind === 1 ? "M42 45L50 58 58 45 60 72H40Z" : "M43 45H57L59.5 72H40.5Z";
  return `<defs>${fall("ra", [[0, a], [0.5, mix(a, b, 0.5)], [1, b]], [0, 0, 1, 0.4])}${fall("rb", [[0, sa], [1, sb]], [0.1, 0, 0.9, 1])}${clip("rc", `<path d="${coat}"/>`)}</defs><path d="${coat}" fill="url(#ra)"/><g clip-path="url(#rc)">${each(9, (i) => `<path d="M${18 + i * 8} 76L${32 + i * 8} 40" stroke="${line}" stroke-width=".5" stroke-opacity=".35"/><path d="M${10 + i * 8} 40L${26 + i * 8} 76" stroke="${line}" stroke-width=".5" stroke-opacity=".35"/>`)}${each(18, (i) => `<path d="M${n(24 + (i % 6) * 10.4)} ${n(50 + Math.floor(i / 6) * 8 + (i % 2) * 4)}h.01" stroke="${sa}" stroke-width="1.5" stroke-linecap="round"/>`)}<path d="M31 72C31 64 33 58 37 53M69 72C69 64 67 58 63 53" fill="none" stroke="${line}" stroke-width=".9"/><path d="M66 46C74 52 73 62 72 74H80V46Z" fill="${line}" opacity=".28"/></g>
    <path d="${front}" fill="url(#rb)" stroke="${line}" stroke-width=".8" stroke-linejoin="round"/><path d="M46.5 60v12M53.5 60v12" stroke="${sl}" stroke-width=".5" stroke-opacity=".7"/>${[59.5, 64.5, 69].map((y) => `<circle cx="50" cy="${y}" r="1.15" fill="#ffd76b" stroke="${sl}" stroke-width=".5"/>`).join("")}<path d="${coat}" fill="none" stroke="${line}" stroke-width="1" stroke-linejoin="round"/>`;
}
const paw = (x, y, tone, line) => `<path d="M${x - 3.6} ${y}c0-2.6 1.5-3.7 3.6-3.7s3.6 1.1 3.6 3.7-1.5 3.4-3.6 3.4-3.6-.8-3.6-3.4z" fill="${tone}" stroke="${line}" stroke-width=".8"/><path d="M${x - 1.2} ${n(y + 3)}v-1.6M${x + 1.2} ${n(y + 3)}v-1.6" stroke="${line}" stroke-width=".5" stroke-linecap="round"/>`;
const crown = (y, w, points, m = ["#fff3b8", "#f6c342", "#c1801c", "#80500f"]) => {
  const top = Array.from({ length: points }, (_, i) => 50 - w + (i * 2 * w) / (points - 1));
  return `<path d="M${n(50 - w + 0.5)} ${y}L${n(50 - w)} ${n(y - 6)}${top.slice(0, -1).map((x, i) => { const next = top[i + 1], mid = i + 1 === (points - 1) / 2 ? 10 : 7.6; return `L${n((x + next) / 2)} ${n(y - 3.6)}L${n(next)} ${n(y - (i + 1 === points - 1 ? 6 : mid))}`; }).join("")}L${n(50 + w - 0.5)} ${y}Q50 ${n(y + 2.2)} ${n(50 - w + 0.5)} ${y}Z" fill="url(#cr)" stroke="${m[3]}" stroke-width=".9" stroke-linejoin="round"/>${top.map((x, i) => `<circle cx="${n(x)}" cy="${n(y - (i === 0 || i === points - 1 ? 6.6 : i === (points - 1) / 2 ? 10.8 : 8.3))}" r="1.2" fill="#fff" stroke="${m[3]}" stroke-width=".6"/>`).join("")}<path d="M${n(50 - w + 0.8)} ${n(y - 1.7)}Q50 ${n(y + 0.5)} ${n(50 + w - 0.8)} ${n(y - 1.7)}" stroke="${m[3]}" stroke-width=".5" fill="none"/>`;
};
const half = {
  // the page: a rabbit with a feather in its cap, and a flower to deliver
  11: (s) => `<path d="M43 27C38 20 36 11 39.5 9 43.5 7.5 47 16 47.5 25Z" fill="#fff" stroke="${SKINLINE}" stroke-width=".9"/><path d="M43.5 23C41 18 40 13 41 11.5 43.5 13 45 18 45.5 23Z" fill="#f7b9c4"/><path d="M56 26C57 19 61 14.5 66 17 70 19.5 70 26 66 28.5 65.5 24 62 22.5 58.5 28Z" fill="#fff" stroke="${SKINLINE}" stroke-width=".9" stroke-linejoin="round"/><path d="M58.5 24.5C60 20.5 63 18.5 65.5 20" fill="none" stroke="#f7b9c4" stroke-width="1.6" stroke-linecap="round"/>${robe(s, 1)}
    <path d="M37.5 34C37 27 42.5 22.5 50 22.5S63 27 62.5 34C62 41.5 57 45.5 50 45.5S38 41.5 37.5 34Z" fill="url(#fur)" stroke="${SKINLINE}" stroke-width=".9"/>${eyes(50, 34)}${muzzle(50, 37.5)}<path d="M48.8 40.6h2.4v1.8h-2.4z" fill="#fff" stroke="${SKINLINE}" stroke-width=".4"/>
    <path d="M37 28C40 20.5 60 20.5 63.5 27.5 58 24.8 44 25 37 28Z" fill="${s.robe[1]}" stroke="${s.robe[2]}" stroke-width=".9" stroke-linejoin="round"/><path d="M40.5 23C44 16.5 57 16 60.5 23 55 21.5 46 21.5 40.5 23Z" fill="${s.robe[0]}" stroke="${s.robe[2]}" stroke-width=".9" stroke-linejoin="round"/><path d="M57 21C62 17 68 11 75 12.5 73 19 66 23 58 24Z" fill="${s.second[0]}" stroke="${s.second[2]}" stroke-width=".8" stroke-linejoin="round"/><path d="M58 23C64 20 70 16 74 13M63 20.5l.5-3M66.5 18.5l.8-3M65 19.7l3.3.2M68.5 17.3l3 0" stroke="${s.second[2]}" stroke-width=".5" fill="none"/>
    ${ruff(s)}<path d="M29 73L31 47" stroke="${s.leaf[3]}" stroke-width="1.1"/>${leaves([[29.7, 63, 6.5, -0.5, 0.3], [30.2, 57, 6, 3.5, 0.3]], s.leaf, 0.5)}<use href="#mark" transform="translate(31 45) scale(.62)"/>${paw(29.7, 67, "#fff", SKINLINE)}`,
  // the queen: a cat with a veil, pearls, and a fan
  12: (s) => `<path d="M34 72C31 55 31 34 40 24H60C69 34 69 55 66 72Z" fill="${s.second[0]}" stroke="${s.second[2]}" stroke-width=".8"/><path d="M37 66C35 52 35 40 40 30M63 66C65 52 65 40 60 30M40 66C38.5 54 38.5 46 40 40M60 66C61.5 54 61.5 46 60 40" fill="none" stroke="${s.second[2]}" stroke-width=".5" stroke-opacity=".55"/>${robe(s, 2)}
    <path d="M37.3 33L37.5 19.5Q37.8 18.3 38.8 19L45 24.5H55L61.2 19Q62.2 18.3 62.5 19.5L62.7 33C62.5 41.5 57 45.5 50 45.5S37.5 41.5 37.3 33Z" fill="url(#fur)" stroke="${SKINLINE}" stroke-width=".9" stroke-linejoin="round"/><path d="M39.2 28V22.3L43 25.6ZM60.8 28V22.3L57 25.6Z" fill="#f7b9c4"/>${eyes(50, 34, 5.7, 1.08)}${muzzle(50, 37.4)}<path d="M39 36.5l-4.5-.8M39 38l-4.2 1M61 36.5l4.5-.8M61 38l4.2 1" stroke="${SKINLINE}" stroke-width=".4" stroke-linecap="round"/>
    ${crown(25, 9.5, 5)}<use href="#mark" transform="translate(50 21) scale(.24)"/>${[-1, 1].map((k) => `<circle cx="${50 + k * 13.2}" cy="38.5" r="1.2" fill="#fff" stroke="${s.second[2]}" stroke-width=".5"/>`).join("")}${each(9, (i) => { const a = (i - 4) * 0.26; return `<circle cx="${n(50 + Math.sin(a) * 11)}" cy="${n(38 + Math.cos(a) * 11)}" r="1.25" fill="#fffdf8" stroke="#a68b95" stroke-width=".5"/>`; })}<use href="#mark" transform="translate(50 52.5) scale(.27)"/>
    <g transform="translate(69 69) rotate(8)">${each(7, (i) => `<path d="M0 0L${n(Math.sin((i - 3.5) * 0.3) * 19)} ${n(-Math.cos((i - 3.5) * 0.3) * 19)}Q${n(Math.sin((i - 3) * 0.3) * 22)} ${n(-Math.cos((i - 3) * 0.3) * 22)} ${n(Math.sin((i - 2.5) * 0.3) * 19)} ${n(-Math.cos((i - 2.5) * 0.3) * 19)}Z" fill="${i % 2 ? s.second[0] : s.robe[0]}" stroke="${s.robe[2]}" stroke-width=".6" stroke-linejoin="round"/>`)}<path d="M${n(Math.sin(-1.05) * 12)} ${n(-Math.cos(-1.05) * 12)}A12 12 0 0 1 ${n(Math.sin(1.05) * 12)} ${n(-Math.cos(1.05) * 12)}" fill="none" stroke="${s.robe[2]}" stroke-width=".5"/></g>${paw(69, 67, "#fff3e6", SKINLINE)}`,
  // the king: a bear with a beard, a fur collar, and a sceptre
  13: (s) => `${robe(s, 3)}<path d="M33 53C35 46 43 43.5 50 43.5S65 46 67 53C62 57.5 56 59 50 59S38 57.5 33 53Z" fill="#fffdf8" stroke="${SKINLINE}" stroke-width=".8"/><path d="${[[38, 51], [43, 55], [50, 56], [57, 55], [62, 51], [46.5, 50.5], [53.5, 50.5]].map(([x, y]) => `M${x} ${y}l.9 2.2-.9 1-.9-1z`).join("")}" fill="#4a2c38"/>
    ${[-1, 1].map((k) => `<circle cx="${50 + k * 10.8}" cy="24.5" r="4.6" fill="url(#fur)" stroke="${SKINLINE}" stroke-width=".9"/><circle cx="${50 + k * 10.8}" cy="24.8" r="2.3" fill="#f7b9c4"/>`).join("")}<path d="M36.8 34C36.5 26 42 21.5 50 21.5S63.5 26 63.2 34C63 42 57 45.5 50 45.5S37 42 36.8 34Z" fill="url(#fur)" stroke="${SKINLINE}" stroke-width=".9"/>
    <path d="M38.5 36C40 38.5 43 38 45 36.6 47.5 35.2 52.5 35.2 55 36.6 57 38 60 38.5 61.5 36 62.5 43 58.5 50.5 50 52.5 41.5 50.5 37.5 43 38.5 36Z" fill="#fffaf0" stroke="${SKINLINE}" stroke-width=".8" stroke-linejoin="round"/><path d="M42 41.5C43 45 45 47.5 47.5 49M58 41.5C57 45 55 47.5 52.5 49M46 43C46.5 45.5 48 48 50 50M54 43C53.5 45.5 52 48 50 50" fill="none" stroke="#c9ab98" stroke-width=".6" stroke-linecap="round"/>${eyes(50, 32.5, 6)}${muzzle(50, 36.6)}
    ${crown(25, 11, 5)}<use href="#mark" transform="translate(50 20.6) scale(.3)"/><path d="M28.5 73L33 42" stroke="#80500f" stroke-width="2.6" stroke-linecap="round"/><path d="M28.5 73L33 42" stroke="#f6c342" stroke-width="1.5" stroke-linecap="round"/><circle cx="33.4" cy="39.5" r="4.6" fill="#fff3b8" stroke="#80500f" stroke-width=".8"/><use href="#mark" transform="translate(33.4 39.5) scale(.32)"/>${paw(29.8, 65, mix("#e9c09a", "#ffffff", 0.2), SKINLINE)}`,
};
const ruff = (s) => {
  const wave = (y, w, deep, k) => `M${50 - w} ${y}Q50 ${y + 4} ${50 + w} ${y}L${n(50 + w + 1.5)} ${n(y + deep * 0.6)}${each(k, (i) => { const x0 = 50 + (w + 1.5) * (1 - (2 * i) / k), x1 = 50 + (w + 1.5) * (1 - (2 * (i + 1)) / k), f = (x) => y + deep * 0.6 + 4 * (1 - ((x - 50) / (w + 1.5)) ** 2); return `Q${n((x0 + x1) / 2)} ${n((f(x0) + f(x1)) / 2 + 2.6)} ${n(x1)} ${n(f(x1))}`; })}Z`;
  return `<path d="${wave(45, 11, 6.5, 9)}" fill="#fff" stroke="${s.second[2]}" stroke-width=".7" stroke-linejoin="round"/><path d="${wave(44, 10, 3.4, 7)}" fill="${s.second[0]}" stroke="${s.second[2]}" stroke-width=".6" stroke-linejoin="round"/><path d="${each(8, (i) => `M${n(40.6 + i * 2.7)} ${n(50 + 3.6 * (1 - ((i - 3.5) / 4.4) ** 2))}v2`)}" stroke="${s.second[2]}" stroke-width=".45" stroke-opacity=".7"/>`;
};
function court(suit, rank) {
  const s = SUITS[suit], small = 'transform="translate(5 7) scale(.9)"', fur = { 11: ["#ffffff", "#e6dfe9"], 12: ["#fff7ec", "#f0cfa4"], 13: ["#e8bd93", "#c08a5c"] }[rank], one = half[rank](s);
  // (Both halves are the same print: its ids may repeat.)
  return `<defs>${round("fur", [[0, fur[0]], [0.55, mix(fur[0], fur[1], 0.35)], [1, fur[1]]], [0.38, 0.28, 0.85])}${fall("cr", [[0, "#ffe58f"], [0.25, "#fff6cf"], [0.55, "#f3b93b"], [1, "#c1801c"]], [0, 0, 1, 0.2])}${clip("box", '<path d="M21 15.5H79V70H21Z"/>')}${fall("bg", [[0, mix(s.c[0], "#ffffff", 0.55)], [1, mix(s.c[0], "#fffaf3", 0.2)]], down)}</defs>
    <rect x="21" y="15.5" width="58" height="109" rx="2" fill="url(#bg)"/><path d="${each(13, (i) => `M50 70L${n(50 + Math.sin(-1.5 + i * 0.25) * 90)} ${n(70 - Math.cos(-1.5 + i * 0.25) * 90)}M50 70L${n(50 + Math.sin(1.64 + i * 0.25) * 90)} ${n(70 - Math.cos(1.64 + i * 0.25) * 90)}`)}" stroke="${s.c[1]}" stroke-width=".5" stroke-opacity=".35" clip-path="url(#all)"/><defs>${clip("all", '<rect x="21" y="15.5" width="58" height="109" rx="2"/>')}</defs>
    <g clip-path="url(#box)"><g ${small}>${one}</g></g><g transform="rotate(180 50 70)" clip-path="url(#box)"><g ${small}>${one}</g></g>
    <path d="M21 67.2H79V72.8H21Z" fill="${s.c[1]}" stroke="${s.c[3]}" stroke-width=".7"/><path d="M21 68.5H79M21 71.5H79" stroke="${s.c[0]}" stroke-width=".5" stroke-dasharray="1.6 1.2"/><circle cx="50" cy="70" r="5" fill="#fffaf3" stroke="${s.c[3]}" stroke-width=".8"/>${pip(50, 70, 0.36)}
    <rect x="21" y="15.5" width="58" height="109" rx="2" fill="none" stroke="${s.c[3]}" stroke-width=".9"/><rect x="19.6" y="14.1" width="60.8" height="111.8" rx="3" fill="none" stroke="${s.c[2]}" stroke-width=".4"/>`;
}

/** A card's face: the paper with its cut edge, a fine frame, the marks. */
export function cardFace({ suit, rank }, dark) {
  const [, , low, deep] = SUITS[suit].c, r = dice(rank * 7 + 5);
  const curl = `<path d="M0 0C-6 .5-9 3-9 6.5-9 9-6 9.6-5.5 7.5-5.2 6-7 5.6-7.2 6.8M0 0C-.5 6-3 9-6.5 9M0 0C-4 4-5 5-6.5 9" transform="translate(93 7)" fill="none" stroke="${low}" stroke-width=".55" stroke-linecap="round" stroke-opacity=".8"/>`;
  return `<defs>${fall("pa", dark ? [[0, "#f6ede3"], [0.6, "#efe3d6"], [1, "#dfcdbd"]] : [[0, "#fffefa"], [0.6, "#fffaf1"], [1, "#f6eadb"]], [0.1, 0, 0.9, 1])}${inks(suit)}<g id="mark">${mark(suit)}</g></defs>
    <rect width="100" height="140" rx="10.5" fill="url(#pa)"/><path d="${each(46, () => `M${n(r() * 96)} ${n(r() * 138)}q${n(1 + r() * 2)} ${n((r() - 0.5) * 2)} ${n(2 + r() * 3)} ${n((r() - 0.5) * 2)}`)}" stroke="#d9c3a8" stroke-width=".3" stroke-opacity=".45" fill="none"/>
    <path d="M26 5H86.5A8.5 8.5 0 0 1 95 13.5V104M74 135H13.5A8.5 8.5 0 0 1 5 126.5V36" fill="none" stroke="${deep}" stroke-width=".6" stroke-opacity=".6" stroke-linecap="round"/><path d="M30 6.8H86A7.2 7.2 0 0 1 93.2 14V100M70 133.2H14A7.2 7.2 0 0 1 6.8 126V40" fill="none" stroke="${low}" stroke-width=".35" stroke-opacity=".6"/>${curl}<g transform="rotate(180 50 70)">${curl}</g>
    ${pip(13, 30, 0.52)}${pip(87, 110, 0.52, true)}${rank === 1 ? ace(suit) : rank > 10 ? court(suit, rank) : PLACES[rank].map(([x, y]) => pip(x, y, SIZE[rank], y > 71)).join("")}
    <rect x=".7" y=".7" width="98.6" height="138.6" rx="9.9" fill="none" stroke="#fff" stroke-width="1" stroke-opacity="${dark ? 0.5 : 1}"/><rect x=".5" y=".5" width="99" height="139" rx="10" fill="none" stroke="#7a566b" stroke-width="1"/>`;
}

/** The back: engraved lilac, the same from both ends; in its middle the heart on the red thread. */
export function cardBack() {
  const petal = (a, q, l, w) => { const x = Math.sin(a), y = -Math.cos(a), P = (u, v) => `${n(50 + (x * (q + l * u) - y * v))} ${n(70 + (y * (q + l * u) + x * v) * 1.2)}`; return `M${P(0, 0)}C${P(0.25, w)} ${P(0.8, w)} ${P(1, 0)}C${P(0.8, -w)} ${P(0.25, -w)} ${P(0, 0)}Z`; };
  const quarter = `<path d="M11 11C22 11 30 15 33 24 34.5 30 30 34 26.5 31.5 24 29.5 25.5 26 28 27M11 11C11 24 14 34 23 38.5 29 41 33.5 37 31.5 33.5 29.8 31 26.5 32 27 34.5M11 11C18 17 23 22 27 31" fill="none" stroke="#fff" stroke-width=".9" stroke-linecap="round" stroke-opacity=".85"/>${leaves([[17, 12.5, 6, 0.9, 0.3], [23, 15.5, 6, -0.1, 0.3], [12.5, 19, 6, 0.7, 0.3], [15, 27.5, 6, 1.7, 0.3], [20, 20.5, 6, 0.3, 0.28], [20.5, 20, 6, 1.3, 0.28]], ["#f7f1ff", "#e0d2fb", "#bda6ec", "#6f55b4"], 0.45)}<circle cx="11.5" cy="11.5" r="2.2" fill="#ffd76b" stroke="#80500f" stroke-width=".6"/>`;
  return `<defs>${fall("pa", [[0, "#fffefa"], [1, "#f3e7dc"]], [0.1, 0, 0.9, 1])}${fall("li", [[0, "#c3aef0"], [0.5, "#a88ee2"], [1, "#8a6dcc"]], [0.1, 0, 0.9, 1])}${clip("in", '<rect x="6.5" y="6.5" width="87" height="127" rx="6"/>')}${round("ov", [[0, "#fffefa"], [0.7, "#fff6ec"], [1, "#f1dfd6"]], [0.4, 0.35, 0.75])}${round("ht", [[0, "#ffb3bf"], [0.42, "#ee5672"], [1, "#b92748"]], [0.33, 0.24, 0.86])}</defs>
    <rect width="100" height="140" rx="10.5" fill="url(#pa)"/><rect x="6.5" y="6.5" width="87" height="127" rx="6" fill="url(#li)"/><g clip-path="url(#in)">${each(29, (i) => `<path d="M${-46 + i * 7} 0Q${-20 + i * 7} 70 ${-46 + i * 7} 140" fill="none" stroke="#fff" stroke-width=".45" stroke-opacity=".34"/><path d="M${-46 + i * 7 + 26} 0Q${-46 + i * 7} 70 ${-46 + i * 7 + 26} 140" fill="none" stroke="#5a409f" stroke-width=".45" stroke-opacity=".3"/>`)}${each(60, (i) => { const x = 9 + (i % 6) * 16.4, y = 9 + Math.floor(i / 6) * 13.6; return `<circle cx="${n(x)}" cy="${n(y)}" r=".7" fill="#fff" opacity=".55"/>`; })}</g>
    ${[0, 1, 2, 3].map((i) => `<g transform="${["", "matrix(-1 0 0 1 100 0)", "matrix(1 0 0 -1 0 140)", "matrix(-1 0 0 -1 100 140)"][i]}">${quarter}</g>`).join("")}
    <path d="${each(24, (i) => petal((i + 0.5) * 0.2618, 24, 9.5, 2.4))}" fill="#cfbcf6" stroke="#5a409f" stroke-width=".5"/><path d="${each(24, (i) => petal(i * 0.2618, 23, 8.5, 2.7))}" fill="#f4edff" stroke="#5a409f" stroke-width=".55"/><path d="${each(24, (i) => { const a = i * 0.2618; return `M${n(50 + Math.sin(a) * 25)} ${n(70 - Math.cos(a) * 30)}L${n(50 + Math.sin(a) * 29)} ${n(70 - Math.cos(a) * 34.8)}`; })}" stroke="#8a6dcc" stroke-width=".5"/>
    <ellipse cx="50" cy="70" rx="24.5" ry="29.4" fill="#ffd76b" stroke="#80500f" stroke-width=".8"/><ellipse cx="50" cy="70" rx="22.8" ry="27.7" fill="url(#ov)" stroke="#80500f" stroke-width=".6"/><path d="${each(44, (i) => { const a = i * 0.1428; return `M${n(50 + Math.sin(a) * 20.6)} ${n(70 - Math.cos(a) * 25.5)}h.01`; })}" stroke="#a88ee2" stroke-width="1.1" stroke-linecap="round"/>
    <path d="M28.5 80C35 85 42 79 50 80.5S65 86 71.5 80" fill="none" stroke="#8d1231" stroke-width="2.4" stroke-linecap="round"/><path d="M28.5 80C35 85 42 79 50 80.5S65 86 71.5 80" fill="none" stroke="#ea3f5f" stroke-width="1.5" stroke-linecap="round"/><path d="${HEART}" transform="translate(50 68.5) scale(1.48)" fill="url(#ht)" stroke="#7f1734" stroke-width=".85"/><path d="M63.5 63C62.5 69 57 75 51 80M61.5 60C61.5 66.5 56 72 50 77" fill="none" stroke="#7f1734" stroke-width=".55" stroke-opacity=".5" stroke-linecap="round"/><path d="M37.8 63.5C37.3 58.5 41 55.3 45 56" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M42 80.2C45 78.7 47.5 80 50 80.5S55.5 81.7 58 82" fill="none" stroke="#8d1231" stroke-width="2.4"/><path d="M42 80.2C45 78.7 47.5 80 50 80.5S55.5 81.7 58 82" fill="none" stroke="#ea3f5f" stroke-width="1.5"/>
    <rect x="6.5" y="6.5" width="87" height="127" rx="6" fill="none" stroke="#5a409f" stroke-width=".8"/><rect x="8.3" y="8.3" width="83.4" height="123.4" rx="4.6" fill="none" stroke="#fff" stroke-width=".5" stroke-opacity=".7"/><rect x=".5" y=".5" width="99" height="139" rx="10" fill="none" stroke="#5a409f" stroke-width="1"/>`;
}
