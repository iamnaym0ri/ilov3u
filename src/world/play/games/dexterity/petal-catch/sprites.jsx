// What falls in petal catch, the basket and the boughs in bloom, drawn like the bouquet's flowers (artsy/bouquet/petals.jsx) and turned
// into small pictures once (../_kit/sprites.js). `SPRITES`: [the drawing, width, height].
import { markup } from "../../_solo/paint.jsx";
import { inkOf, light, mix, shade } from "../../artsy/bouquet/colour.js";
import { Bud, Leaf } from "../../artsy/bouquet/leaves.jsx";
import { Blossom } from "../../artsy/bouquet/little.jsx";
import { curve, draw, eye, say, seeded, xy } from "../../artsy/bouquet/petals.jsx";
import { WickerBack, WickerFront } from "../../pastime/herb-match/wicker.jsx";

const round = { strokeLinejoin: "round", strokeLinecap: "round" };
const HEART = "M15 27C4.5 19.5 2 13 4 8.4 6.2 3.7 12.2 3.3 15 7.9 17.8 3.3 23.8 3.7 26 8.4 28 13 25.5 19.5 15 27Z";

/** One petal of a cherry: cut at its tip, bent like a little boat, deeper pink where it was held. */
function Sakura() {
  const c = "#ffbccd", view = eye({ tilt: 40, roll: -4, at: [16, 28] });
  return <g>{draw([{ phi: 0, c, back: "#f7a2b9", dye: (v) => mix("#ee6d95", c, Math.min(1, v * 1.7)), deep: 0.35, under: 0.3, from: 0.5, high: 0, len: 27, wid: 13, claw: 0.09, full: 0.57, drop: 0.64, round: 2.1, open: [44, 62, 80], bend: [50, 22], rim: (u) => -0.15 * Math.exp(-(((u + 0.06) / 0.15) ** 2)), wave: [0.5, 3, 1], cols: 14, veins: 5, shadow: 0, line: 2.5 }], view, "s")}</g>;
}
/** A lilac's floret: four petals like spoons round a yellow throat. */
function Lilac() {
  const c = "#b795ee", view = eye({ tilt: 22, roll: 9, at: [17, 17.500] });
  const petals = Array.from({ length: 4 }, (_, i) => ({ phi: i * 90 + 8, c: i % 2 ? c : light(c, 0.12), dye: (v) => mix("#8453c9", c, Math.min(1, v * 2)), deep: 0.35, from: 1, high: (i % 2) * 0.6, len: 13.800, wid: 7.200, claw: 0.34, full: 0.62, drop: 0.24, round: 2.500, open: [72, 80, 70], bend: [42, 58], veins: 3, shadow: 1, line: 2.500 }));
  return <g {...round}>{draw(petals, view, "l")}<circle cx="17" cy="16.800" r="2.700" fill="#ffd862" stroke="#6b3f9c" strokeWidth="0.900" /><circle cx="17.200" cy="17.100" r="1" fill="#a8641a" /><circle cx="16" cy="15.800" r="0.700" fill="#fff" /></g>;
}
/** A little star that glows, glad to be caught. */
function Star() {
  const c = "#ffc93f", ink = inkOf(c), d = "M20 4.500c1.200 0 1.900.9 2.500 2.200l3 6.600 7.200.9c2.900.4 3.800 2.700 1.700 4.700l-5.300 4.900 1.400 7.100c.5 2.800-1.500 4.200-4 2.800L20 30.200l-6.500 3.500c-2.500 1.400-4.500 0-4-2.800l1.400-7.100-5.300-4.900c-2.100-2-1.200-4.300 1.700-4.700l7.200-.9 3-6.600c.6-1.300 1.300-2.200 2.500-2.200z";
  return (
    <g {...round}>
      <defs><linearGradient id="g" x1="0.1" y1="0" x2="0.8" y2="1"><stop offset="0" stopColor="#fff0a8" /><stop offset="0.45" stopColor={c} /><stop offset="1" stopColor="#ee9a1c" /></linearGradient><clipPath id="k"><path d={d} /></clipPath></defs>
      <path d={d} fill="url(#g)" />
      {/* folded: each arm has a light side and a shaded one */}
      <g clipPath="url(#k)">{[0, 72, 144, 216, 288].map((a) => <path key={a} d="M20 20.500V2L27 13Z" transform={`rotate(${a} 20 20.500)`} fill={a > 200 ? "#fff" : "#d9760f"} opacity={a > 200 ? 0.3 : 0.2} />)}</g>
      <path d={d} fill="none" stroke={ink} strokeWidth="1.300" /><path d="M13.800 15.700L17 15.200 18.600 11.600" fill="none" stroke="#fffbe0" strokeWidth="1.900" />
      <path d="M15.300 20.300v.1M24.700 20.300v.1" stroke="#6b3a12" strokeWidth="2.500" /><path d="M17.300 22.800C18.700 24.700 21.300 24.700 22.700 22.800" fill="none" stroke="#6b3a12" strokeWidth="1.400" /><path d="M12.800 23.200h1.700M25.500 23.200h1.700" stroke="#f58f5a" strokeWidth="1.800" />
    </g>
  );
}
const Heart = ({ c = "#e03558" }) => (
  <g {...round}>
    <defs><radialGradient id="h" cx="0.33" cy="0.28" r="0.8"><stop offset="0" stopColor={light(c, 0.42)} /><stop offset="0.45" stopColor={c} /><stop offset="1" stopColor={shade(c, 0.6)} /></radialGradient></defs>
    <path d={HEART} fill="url(#h)" /><path d="M24.800 12.500C24.600 17 20.500 21.600 15.200 25" fill="none" stroke={light(c, 0.5)} strokeOpacity="0.6" strokeWidth="1.300" /><path d={HEART} fill="none" stroke={inkOf(c)} strokeWidth="1.300" />
    <path d="M6.900 12.300C6.700 9.600 8 7.700 10.300 7.300" fill="none" stroke="#fff" strokeOpacity="0.92" strokeWidth="2" /><circle cx="7.900" cy="15.300" r="0.900" fill="#fff" opacity="0.85" />
  </g>
);
/** A burr: hooked bristles all the way round, so nothing about it says "catch me". */
function Burr() {
  const c = "#a9785c", ink = "#5c3324", next = seeded(5), R = 13, n = 88;
  const hairs = Array.from({ length: n }, (_, i) => { const z = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - z * z), a = i * 2.39996 + next.by(0.12); return [Math.cos(a) * r, Math.sin(a) * r, z]; }).filter(([x, y, z]) => z > -0.5 && !(z > 0.5 && Math.abs(x) < 0.66 && y > -0.42 && y < 0.62)).sort((a, b) => a[2] - b[2]);
  const hook = ([x, y, z], i) => {
    const l = Math.hypot(x, y) || 1, [nx, ny] = [x / l, y / l], from = [24 + x * R * 0.92, 24 + y * R * 0.92], long = 9.600 * (0.35 + 0.65 * l) * (0.94 + next.by(0.08)), to = [from[0] + nx * long, from[1] + ny * long], s = i % 2 ? 1 : -1, w = 1.800;
    const tip = [to[0] - nx * 1.600 + ny * 2.300 * s, to[1] - ny * 1.600 - nx * 2.300 * s], c1 = mix(z > 0.2 ? "#c79a76" : c, "#7d4b3a", next() * 0.35);
    return <g key={i}><path d={`M${xy([from[0] - ny * w, from[1] + nx * w])}L${xy(to)}L${xy([from[0] + ny * w, from[1] - nx * w])}Z`} fill={c1} stroke={ink} strokeWidth="0.700" /><path d={`M${xy([to[0] - nx, to[1] - ny])}Q${xy([to[0] + nx * 1.500, to[1] + ny * 1.500])} ${xy(tip)}`} fill="none" stroke={ink} strokeWidth="1.100" /></g>;
  };
  return (
    <g {...round}>
      <defs><radialGradient id="b" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stopColor="#d3a582" /><stop offset="0.5" stopColor={c} /><stop offset="1" stopColor="#744031" /></radialGradient></defs>
      {hairs.filter((p) => p[2] < 0.05).map(hook)}<circle cx="24" cy="24" r={R} fill="url(#b)" stroke={ink} strokeWidth="1" />
      {hairs.filter((p) => p[2] >= 0.05).map(hook)}
      <ellipse cx="24" cy="25.300" rx="9.200" ry="7.400" fill="#c69673" /><path d="M16.800 21.200L21 23.200M31.200 21.200L27 23.200" fill="none" stroke="#46231a" strokeWidth="1.900" /><path d="M19.600 25.300v.1M28.400 25.300v.1" stroke="#46231a" strokeWidth="3" /><path d="M21.500 30.200C23.100 28.800 24.900 28.800 26.500 30.200" fill="none" stroke="#46231a" strokeWidth="1.700" />
    </g>
  );
}
const WOVEN = { l: 4.500, r: 103.500, t: 7, b: 54.500, taper: 0.16, sag: 9.500, rows: 7, cols: 13, deep: 10, rim: 5.200 };
/** The basket's front, with a heart of felt sewn on. */
const Front = () => (
  <g>
    <WickerFront {...WOVEN} />
    <g transform="translate(39.500 23) scale(0.98)"><path d={HEART} transform="translate(0.800 1.600)" fill="#4a2412" opacity="0.4" /><Heart /><path d="M15 23.800C7.300 18 5.300 13.200 6.700 9.700 8.300 6.700 12.200 6.700 15 11 17.800 6.700 21.700 6.700 23.300 9.700 24.700 13.200 22.700 18 15 23.800Z" fill="none" stroke="#ffd3db" strokeWidth="0.900" strokeDasharray="1.900 1.500" /></g>
  </g>
);

/** A bough of cherry in bloom, 136 × 84: it hangs in from the corner (its foot is at 8, 26). */
function Branch({ dark }) {
  const wood = dark ? "#75523f" : "#8a6350", ink = inkOf(wood), next = seeded(9), c = dark ? "#e79fb6" : "#ffc3d3", leaf = dark ? "#6f8f5c" : "#9dbb62";
  const main = [[-12, 26], [14, 24], [40, 30], [64, 27], [90, 29], [122, 25]], twigs = [[[40, 30], [50, 40], [52, 54]], [[64, 27], [76, 38], [88, 44]], [[14, 24], [22, 34], [20, 44]], [[90, 29], [102, 36], [112, 37]]];
  const limb = (way, w, key) => <g key={key} fill="none"><path d={curve(way)} stroke={ink} strokeWidth={w + 1.500} /><path d={curve(way)} stroke={wood} strokeWidth={w} /><path d={curve(way)} transform={`translate(-0.200 ${say(-w * 0.24)})`} stroke={light(wood, 0.4)} strokeWidth={say(w * 0.28)} /><path d={curve(way)} stroke={shade(wood, 0.7)} strokeOpacity="0.55" strokeWidth={say(w * 0.8)} strokeLinecap="butt" strokeDasharray="0.700 5.300" /></g>;
  const flowers = [[17, 17, 24, -14, 0.86], [38, 38, 34, 20, 0.92], [59, 19, 26, 6, 0.94], [83, 37, 36, -12, 0.84], [52, 55, 40, 12, 0.76], [104, 24, 30, 16, 0.78], [2, 40, 38, -20, 0.84], [73, 26, 58, 30, 0.66], [27, 27, 60, -34, 0.64], [22, 47, 66, 160, 0.62]];
  return (
    <g {...round} transform="translate(8 4)">
      {twigs.map((way, i) => limb(way, 1.700, i))}{limb(main, 4, "m")}
      {[[28, 26, 38], [92, 30, 60], [112, 27, 84], [48, 38, 118], [118, 26, 40], [66, 28, 14]].map(([x, y, a], i) => <Leaf key={i} at={[x, y]} a={a} len={15 + next.by(2)} wid={4} teeth={[7, 0.08]} veins={3} c={i % 2 ? leaf : mix(leaf, "#c98d5c", 0.3)} bend={16} line={1.600} />)}
      {[[52, 54, 50, 68], [88, 44, 95, 54], [112, 37, 119, 46], [122, 25, 125, 17], [20, 44, 12, 56]].map(([x, y, a, b], i) => <Bud key={i} from={[x, y]} to={[a, b]} r={2.600} c={mix(c, "#ee6f9d", 0.5)} green="#a5525f" long={1.100} w={0.900} />)}
      {flowers.map(([x, y, tilt, roll, s], i) => <Blossom key={i} c={i % 3 === 1 ? light(c, 0.3) : c} at={[x, y]} tilt={tilt} roll={roll} scale={s} seed={i + 3} />)}
    </g>
  );
}
export const branch = (dark) => markup(<Branch dark={dark} />);

export const SPRITES = {
  lilac: [markup(<Lilac />), 34, 34],
  sakura: [markup(<Sakura />), 32, 32],
  star: [markup(<Star />), 40, 38],
  heart: [markup(<Heart />), 30, 30],
  thorn: [markup(<Burr />), 48, 48],
  basketBack: [markup(<WickerBack {...WOVEN} t={20} />), 108, 34],
  basket: [markup(<Front />), 108, 65],
  sparkle: ['<path d="M10 1l2.200 6.800L19 10l-6.800 2.200L10 19l-2.200-6.800L1 10l6.800-2.200z" fill="#fff1b8" stroke="#d79a2c" stroke-width="0.900" stroke-linejoin="round"/>', 20, 20],
  mini: [markup(<g transform="scale(.56)"><Heart c="#e8637d" /></g>), 17, 17],
  bit: ['<path d="M2 7C2 3.500 5 1.500 9 1.500c.5 4-1.500 7-5 7.500z" fill="#ffc4d2" stroke="#d8607c" stroke-width="0.700"/><path d="M3.500 7.300C4 5.200 5.700 3.500 7.800 2.600" fill="none" stroke="#fff" stroke-width="0.900" stroke-linecap="round"/>', 11, 11],
  cloud: [
    `<path d="M14 40C5 40 1 34.500 3 29c1.800-5 7-6.600 12-5.500C17 14 27 9 37 12.500 43 4 57 2.500 65.500 9.500 75 5.500 87 9.500 90.500 19c8-2.500 17 1.500 18 9 .8 6.500-4 12-12.500 12z" fill="#fff"/>
     <path d="M3 32c10 3.500 30 2 50 1s40 0 55-4c.8 6-4.500 11-12 11H14C7 40 3.200 36.500 3 32z" fill="#e6e3f6" opacity=".75"/>`,
    112, 42,
  ],
};
export { Branch, Burr, Front, Heart, Lilac, Sakura, Star };
