// Paper boats, drawn: the garden's grass, a pond with its water, stones, lilies and reeds, the folded boats in three sizes, pebbles,
// splashes and the little flag. Art for _solo/paint.jsx: plain functions of their props.
import { mix } from "../../../games/artsy/bouquet/colour.js";
import { Fall, GOLD, HEART, Metal, Round, TAU, at, dice, n, poly, rounded } from "../../../games/_solo/charms.jsx";
import { wood } from "../_tables/wood.jsx";

/** The two sorts of paper: hearts are coral, stars are lavender. */
const PAPER = {
  a: { pale: "#ffc3cb", lit: "#f7849a", mid: "#e8536f", low: "#bf2d50", deep: "#7c1335", print: "#ffe3e6" },
  b: { pale: "#e3d5ff", lit: "#b79cf0", mid: "#9673da", low: "#6e4cb4", deep: "#3f2676", print: "#f1e8ff" },
};
const STAR = rounded(Array.from({ length: 10 }, (_, i) => at((i * TAU) / 10, i % 2 ? 21 : 44, 50, 52)), [9, 7]);
const markOf = (owner) => (owner === "a" ? HEART : STAR);
const line = (points, close = true) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}${close ? "Z" : ""}`;

// ---------------------------------------------------------------- the boats
/** Where a boat's picture lies round its squares (40 units each): [x, y, w, h]. */
export const boatFrame = (len, up) => (up ? [-7, -11, 54, len * 40 + 20] : [-5, -17, len * 40 + 10, 64]);
/** Where its face is, and how large. */
export const faceAt = (len, up) => (up ? [20, len * 40 - 24.500, 0.92] : [len * 20, 27.500, 1]);

/** A sail folded from the same sheet, its white side out: apex at (x, y - high). */
function Sail({ x, y, wide, high, c, owner, mark = true, id }) {
  const k = high / 30;
  return (
    <>
      <defs><Fall id={`${id}l`} x1={0.2} x2={0.8} stops={[[0, "#ffffff"], [1, "#fbeee6"]]} /><Fall id={`${id}r`} x1={0} x2={1} stops={[[0, mix("#f7e2dc", c.pale, 0.35)], [1, mix("#e3c4c4", c.lit, 0.35)]]} /></defs>
      <path d={line([[x, y - high], [x + wide, y], [x - wide, y]])} fill={`url(#${id}l)`} /><path d={line([[x, y - high], [x + wide, y], [x + wide * 0.13, y]])} fill={`url(#${id}r)`} />
      <path d={line([[x - wide, y], [x - wide * 0.5, y - high * 0.13], [x - wide * 0.06, y]])} fill={c.deep} opacity=".09" /><path d={line([[x, y - high], [x + wide * 0.13, y]], false)} stroke={c.low} strokeOpacity=".5" strokeWidth=".8" fill="none" />
      {mark && <g transform={`translate(${n(x - 6 * k)} ${n(y - high * 0.62)}) scale(${n(0.12 * k)})`}><path d={markOf(owner)} transform="translate(3 5)" fill={c.deep} opacity=".22" /><path d={markOf(owner)} fill={c.mid} stroke={c.low} strokeWidth="6" strokeLinejoin="round" /></g>}
      <path d={line([[x, y - high], [x + wide, y], [x - wide, y]])} fill="none" stroke={c.deep} strokeWidth="1.700" strokeLinejoin="round" /><path d={line([[x - wide + 3.500, y - 2.200], [x - 1, y - high + 5]], false)} stroke="#fff" strokeWidth="1.300" strokeLinecap="round" fill="none" />
    </>
  );
}
/** The paper's print: small spots, a little uneven, only where `clip` is. */
const Print = ({ x, y, w, h, c, clip, seed }) => {
  const r = dice(seed), spots = [];
  for (let row = 0; row * 6.200 < h; row++) for (let i = 0; i * 8 < w; i++) spots.push(<circle key={`${row}-${i}`} cx={n(x + i * 8 + (row % 2) * 4 + r() * 0.7)} cy={n(y + row * 6.200 + r() * 0.7)} r={n(0.95 + r() * 0.35)} />);
  return <g clipPath={`url(#${clip})`} fill={c.print} opacity=".62">{spots}</g>;
};
/** Seen from its side: the open hull with its raised tips, the sail standing in it. */
function Side({ len, owner, mark }) {
  const c = PAPER[owner], L = len * 40, x = L / 2, bend = 14 + L * 0.07, two = len > 3;
  const A = [2, 10], B = [L - 2, 10], D = [bend, 36], C = [L - bend, 36], F1 = [L * 0.29, 18.500], F2 = [L * 0.71, 18.500], K1 = [L * 0.33, 7], K2 = [L * 0.67, 7];
  const front = line([A, F1, F2, B, C, D]);
  return (
    <>
      <defs>
        <Fall id="f" x1={0.3} x2={0.6} stops={[[0, c.lit], [0.55, c.mid], [1, mix(c.mid, c.low, 0.6)]]} /><Fall id="i" x1={0} x2={1} y2={0} stops={[[0, mix("#d9b3b6", c.low, 0.25)], [0.5, "#f6e2dc"], [1, "#fff6f0"]]} /><clipPath id="c"><path d={front} /></clipPath>
        <Fall id="w" x1={0.5} x2={0.5} stops={[[0, c.mid, 0.4], [1, c.mid, 0]]} />
      </defs>
      {/* its reflection, and the water that gives way to it */}
      <path d={`M${n(D[0] - 3)} 36.500H${n(C[0] + 3)}L${n(C[0] - 6)} 45.500H${n(D[0] + 6)}Z`} fill="url(#w)" />
      <path d={line([A, K1, K2, B, F2, F1])} fill="url(#i)" /><path d={line([A, F1, F2, B, [L * 0.69, 15], [L * 0.31, 15]])} fill={c.deep} opacity=".16" /><path d={line([A, K1, K2, B], false)} fill="none" stroke={c.deep} strokeWidth="1.500" strokeLinejoin="round" />
      {two && <Sail id="t" x={L * 0.31} y={17.500} wide={13} high={21} c={c} owner={owner} mark={false} />}
      <Sail id="s" x={two ? L * 0.54 : x} y={18.500} wide={len > 2 ? 20 : 17} high={len > 2 ? 34 : 31} c={c} owner={owner} mark={mark} />
      <path d={front} fill="url(#f)" /><Print x={2} y={12} w={L} h={26} c={c} clip="c" seed={len * 7 + 3} />
      <path d={line([A, F1, D])} fill="#fff" opacity=".2" /><path d={line([B, F2, C])} fill={c.deep} opacity=".26" /><path d={line([[L * 0.08, 14.500], F1, F2, [L * 0.92, 14.500], [L * 0.73, 21.500], [L * 0.27, 21.500]])} fill="#fff" opacity=".22" />
      <path d={`${line([F1, D], false)}${line([F2, C], false)}`} stroke={c.low} strokeOpacity=".75" strokeWidth=".9" /><path d={`M${n(F1[0] - 1.200)} 19.500L${n(D[0] - 1)} 34.500`} stroke="#fff" strokeOpacity=".45" strokeWidth=".8" />
      <path d={line([[A[0] + 1.500, A[1] + 1.200], [F1[0], F1[1] + 1], [F2[0], F2[1] + 1], [B[0] - 1.500, B[1] + 1.200]], false)} fill="none" stroke="#fffaf4" strokeWidth="1.500" strokeLinejoin="round" /><path d={`M${n(D[0] + 1)} 34.200H${n(C[0] - 1)}`} stroke={c.deep} strokeOpacity=".35" strokeWidth="2.200" />
      <path d={front} fill="none" stroke={c.deep} strokeWidth="1.800" strokeLinejoin="round" />
      <path d={`M${n(D[0] - 8)} 35.500C${n(D[0] - 4)} 38.500 ${n(D[0] + 4)} 38.800 ${n(D[0] + 14)} 38.300M${n(C[0] + 8)} 35.500C${n(C[0] + 4)} 38.500 ${n(C[0] - 4)} 38.800 ${n(C[0] - 14)} 38.300M${n(x - 9)} 39.500H${n(x + 11)}`} fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="1.700" strokeLinecap="round" /><path d={`M${n(D[0] - 4)} 41.500H${n(D[0] + 7)}M${n(C[0] + 5)} 42H${n(C[0] - 9)}`} stroke="#fff" strokeOpacity=".5" strokeWidth="1.200" strokeLinecap="round" />
    </>
  );
}
/** Coming towards us: the same boat, its bow at the bottom. */
function Ahead({ len, owner, mark }) {
  const c = PAPER[owner], L = len * 40, s1 = n(17 + L * 0.07), s2 = L - 31, N = `20 ${n(L - 2.500)}`, two = len > 3, t1 = s1 + 27;
  const bow = `V${s2 - 2}Q36 ${s2 + 3} 33.500 ${s2 + 7}L${N}L6.500 ${s2 + 7}Q4 ${s2 + 3} 4 ${s2 - 2}`;
  const body = `M20 2.500L32 ${s1}Q36 ${s1 + 7} 36 ${s1 + 15}${bow}V${s1 + 15}Q4 ${s1 + 7} 8 ${s1}Z`, open = `M20 9.500L28.500 ${s1 + 3}Q31.500 ${s1 + 9} 31.500 ${s1 + 16}V${s2 - 8}L20 ${s2 - 1}L8.500 ${s2 - 8}V${s1 + 16}Q8.500 ${s1 + 9} 11.500 ${s1 + 3}Z`;
  const flap = `M4 ${s2 - 11}L20 ${s2 - 1}L36 ${s2 - 11}${bow}Z`;
  return (
    <>
      <defs>
        <Fall id="f" x1={0} x2={1} y2={0.3} stops={[[0, c.lit], [0.5, c.mid], [1, c.low]]} /><Fall id="g" x1={0} x2={1} y2={0.4} stops={[[0, mix(c.lit, c.pale, 0.35)], [0.5, c.mid], [1, mix(c.mid, c.low, 0.7)]]} /><clipPath id="c"><path d={flap} /></clipPath><clipPath id="o"><path d={open} /></clipPath><clipPath id="b"><path d={body} /></clipPath>
        <Fall id="i" x1={0.5} x2={0.5} stops={[[0, "#fff6f0"], [1, "#f0d8d2"]]} /><Fall id="k" x1={0} x2={1} y2={0} stops={[[0, mix("#b98790", c.low, 0.25)], [0.8, mix("#e2c3c0", c.low, 0.08)], [1, "#ecd3cd"]]} />
      </defs>
      <path d={body} fill="url(#f)" /><g clipPath="url(#b)"><path d={`M20 0H42V${L}H20Z`} fill={c.deep} opacity=".18" /><path d={`M20 2.500L20 9.500M8 ${s1}L11.500 ${s1 + 3}M32 ${s1}L28.500 ${s1 + 3}`} stroke={c.deep} strokeOpacity=".6" strokeWidth=".9" /><path d={`M6.300 ${s1 + 14}V${s2 - 12}`} stroke="#fff" strokeOpacity=".5" strokeWidth="1.300" strokeLinecap="round" /></g>
      <path d={open} fill="url(#i)" />
      <g clipPath="url(#o)">
        <path d={`M0 0H20V${L}H0Z`} fill="url(#k)" opacity=".75" /><path d={`M20 6V${s2}`} stroke={c.deep} strokeOpacity=".4" strokeWidth=".9" /><path d={`M8 ${s1 + 4}L20 ${s1 + 14}L32 ${s1 + 4}`} fill="none" stroke={c.deep} strokeOpacity=".22" strokeWidth=".9" />
        {two && <><Sail id="t" x={20} y={t1 + 1} wide={9} high={24} c={c} owner={owner} mark={false} /><path d={`M8 ${t1 + 5.500}H32V${t1 + 9}H8Z`} fill={c.deep} opacity=".22" /><path d={`M7 ${t1 - 1}H33V${t1 + 5.500}H7Z`} fill="#fff6f0" stroke={c.deep} strokeOpacity=".7" strokeWidth="1" /><path d={`M8 ${t1 + 2.200}H32`} stroke={c.mid} strokeOpacity=".6" strokeWidth="1.300" strokeDasharray="1.600 1.800" /></>}
        <path d={`M0 ${s2 - 17}L20 ${s2 - 7}L40 ${s2 - 17}V${s2}H0Z`} fill={c.deep} opacity=".2" />
      </g>
      <path d={open} fill="none" stroke={c.deep} strokeOpacity=".55" strokeWidth="2.600" strokeLinejoin="round" /><path d={open} fill="none" stroke="#fffaf4" strokeWidth="1.500" strokeLinejoin="round" />
      <Sail id="s" x={20} y={s2 - 0.500} wide={len > 2 ? 14.500 : 13.500} high={len > 2 ? 37 : 34} c={c} owner={owner} mark={mark} />
      <path d={flap} fill="url(#g)" /><Print x={2} y={s2 - 10} w={38} h={44} c={c} clip="c" seed={len * 11 + 5} />
      <g clipPath="url(#c)"><path d={`M20 ${s2 - 1}L38 ${s2 - 12.300}V${L}H20Z`} fill={c.deep} opacity=".17" /><path d={`M2 ${s2 - 12.300}L20 ${s2 - 1}V${s2 + 4}L2 ${s2 - 7}Z`} fill="#fff" opacity=".3" /><path d={`M38 ${s2 - 12.300}L20 ${s2 - 1}V${s2 + 4}L38 ${s2 - 7}Z`} fill="#fff" opacity=".15" /><path d={`M20 ${s2 + 17}V${L - 4}`} stroke={c.low} strokeOpacity=".85" strokeWidth=".9" /></g>
      <path d={`M4 ${s2 - 11}L20 ${s2 - 1}L36 ${s2 - 11}`} fill="none" stroke={c.deep} strokeWidth="1.700" strokeLinejoin="round" /><path d={`M4.900 ${s2 - 9.200}L20 ${s2 + 0.500}L35.100 ${s2 - 9.200}`} fill="none" stroke="#fffaf4" strokeWidth="1.400" strokeLinejoin="round" />
      <path d={body} fill="none" stroke={c.deep} strokeWidth="1.800" strokeLinejoin="round" />
      <path d={`M1.500 ${s2 + 6}C4 ${s2 + 14} 9 ${L - 9} 15 ${L - 3}M38.500 ${s2 + 6}C36 ${s2 + 14} 31 ${L - 9} 25 ${L - 3}`} fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="1.700" strokeLinecap="round" /><path d={`M-1.500 ${s2 + 13}C1 ${s2 + 20} 4 ${L - 7} 8 ${L - 2}M41.500 ${s2 + 13}C39 ${s2 + 20} 36 ${L - 7} 32 ${L - 2}M14 ${L + 1.500}Q20 ${L + 4} 26 ${L + 1.500}`} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.200" strokeLinecap="round" />
    </>
  );
}
export const BoatArt = ({ up, ...rest }) => (up ? <Ahead {...rest} /> : <Side {...rest} />);

/** The sheet it's folded from, 88 by 56: first flat, then a hat. */
export function SheetArt({ owner, step }) {
  const c = PAPER[owner];
  return step === 0 ? (
    <>
      <defs><Fall id="s" x1={0.1} x2={0.9} stops={[[0, "#ffffff"], [1, "#f8e8e2"]]} /></defs>
      <path d="M22 11H71V52H22Z" fill={c.deep} opacity=".14" /><path d="M20 8H68V50H20Z" fill="url(#s)" stroke={c.deep} strokeWidth="1.700" strokeLinejoin="round" /><path d="M44 8H68V29H44Z" fill={c.deep} opacity=".05" /><path d="M44 29H68V50H44Z" fill={c.deep} opacity=".09" />
      <path d="M20 29H68M44 8V50" stroke={c.mid} strokeOpacity=".55" strokeWidth="1.100" /><path d="M20 30.200H68M45.200 8V50" stroke="#fff" strokeWidth="1" /><path d="M20 8L44 29L68 8" fill="none" stroke={c.mid} strokeOpacity=".35" strokeWidth=".9" strokeDasharray="2.500 2.500" />
      <path d="M68 50L57.500 50L68 39.500Z" fill={c.lit} stroke={c.deep} strokeWidth="1.500" strokeLinejoin="round" /><path d="M68 39.500L57.500 50L59 41Z" fill="#fff" stroke={c.deep} strokeWidth="1.300" strokeLinejoin="round" />
    </>
  ) : (
    <>
      <defs><Fall id="l" x1={0.2} x2={0.8} stops={[[0, "#ffffff"], [1, "#fbeee6"]]} /><Fall id="b" x1={0.2} x2={0.8} stops={[[0, c.lit], [1, c.mid]]} /><clipPath id="c"><path d="M15 43H73V50.500H15Z" /></clipPath></defs>
      <path d="M44 7L70 44H18Z" fill="url(#l)" /><path d="M44 7L70 44H47Z" fill={mix("#f0d5cf", c.lit, 0.3)} /><path d="M44 7L47 44M18 44L36 38L44 44" stroke={c.low} strokeOpacity=".4" strokeWidth=".9" fill="none" /><path d="M44 7L70 44H18Z" fill="none" stroke={c.deep} strokeWidth="1.700" strokeLinejoin="round" />
      <path d="M15 43H73V50.500H15Z" fill="url(#b)" /><Print x={16} y={44.500} w={58} h={8} c={c} clip="c" seed={5} /><path d="M16 44.200H72" stroke="#fffaf4" strokeWidth="1.300" /><path d="M15 43H73V50.500H15Z" fill="none" stroke={c.deep} strokeWidth="1.700" strokeLinejoin="round" />
    </>
  );
}

// ---------------------------------------------------------------- the pond, 400 by 400 (or `wide` by `tall`), its stones round it
const POND = {
  day: { shallow: "#d4f3ec", light: "#aee3e2", mid: "#86cfd8", deep: "#5cb0c6", dark: "#2f7f9c", net: "#ffffff" },
  eve: { shallow: "#dfe3fb", light: "#bcc8f3", mid: "#9aacea", deep: "#7890da", dark: "#4a5fb0", net: "#ffffff" },
  dayNight: { shallow: "#4a8b90", light: "#34717c", mid: "#255967", deep: "#1a4553", dark: "#0d2c38", net: "#a9e6e6" },
  eveNight: { shallow: "#5a69a8", light: "#46558f", mid: "#36447a", deep: "#283462", dark: "#161f42", net: "#b9c4ff" },
};
const STONES = { day: ["#e9e2dc", "#d3ccd0", "#c3bcc6", "#ded0c2", "#cfd3cf"], night: ["#847c8a", "#6d6776", "#5b5666", "#796c6c", "#63706c"] };
export const pondFrame = (wide = 400, tall = 400) => [-22, -20, wide + 44, tall + 46];
const well = (i, r, w, h) => `M${i + r} ${i}H${w - i - r}A${r} ${r} 0 0 1 ${w - i} ${i + r}V${h - i - r}A${r} ${r} 0 0 1 ${w - i - r} ${h - i}H${i + r}A${r} ${r} 0 0 1 ${i} ${h - i - r}V${i + r}A${r} ${r} 0 0 1 ${i + r} ${i}Z`;

/** Along a rounded box a little outside of the water, clockwise from its top left: where a stone lies, how it's turned, how long it is. */
function along(wide, tall) {
  const OUT = 6, R = 38, bow = (R * Math.PI) / 2, box = [wide + 2 * OUT, tall + 2 * OUT], straight = [0, 1, 2, 3].map((s) => box[s % 2] - 2 * R);
  const starts = straight.map((_, s) => straight.slice(0, s).reduce((all, one) => all + one + bow, 0)), around = starts[3] + straight[3] + bow, list = [];
  const spot = (d) => {
    const side = starts.findLastIndex((start) => d >= start), on = d - starts[side], left = straight[side] - on;
    let [x, y, a] = left > 0 ? [R + on, 0, 0] : [R + straight[side] + R * Math.sin(-left / R), R - R * Math.cos(-left / R), -left / R];
    for (let i = side; i > 0; i--) [x, y, a] = [box[(i - 1) % 2] - y, x, a + Math.PI / 2];
    return { x: x - OUT, y: y - OUT, a, left };
  };
  for (let d = 0, i = 0; d < around - 2; i++) {
    const { left } = spot(d);
    let long = left > 0 ? 24 + ((i * 37) % 17) : bow / 3;
    if (left > 0 && left < long + 16) long = left;
    long = Math.min(long, around - d);
    list.push({ ...spot(d + long / 2), long, thick: left > 0 ? 17 + ((i * 23) % 5) : 19 });
    d += long;
  }
  return list;
}
/** One stone, lying on the edge: rounded by the water, no two alike. The light comes from above left however it's turned. */
function Pebble({ stone: { x, y, a, long, thick }, i, r, dark }) {
  const c = STONES[dark ? "night" : "day"][Math.floor(r() * 5)], many = 9, [cs, sn] = [Math.cos(a), Math.sin(a)];
  const ring = Array.from({ length: many }, (_, k) => { const t = (k / many) * TAU + 0.35, p = 0.62, kx = Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** p * (long / 2 - 0.300) * (0.93 + r() * 0.12), ky = Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** p * (thick / 2) * (0.9 + r() * 0.2); return [x + kx * cs - ky * sn, y + kx * sn + ky * cs]; });
  const d = rounded(ring, 5.500), edge = mix(c, dark ? "#120e1a" : "#5a4560", dark ? 0.7 : 0.62), moss = r() < 0.24;
  return (
    <g>
      <path d={d} transform="translate(1 4.500)" fill={dark ? "#0b1410" : "#4c5a3a"} opacity=".34" />
      <path d={d} fill={`url(#s${i % 3})`} /><path d={d} fill={c} opacity=".72" />
      <clipPath id={`p${i}`}><path d={d} /></clipPath>
      <g clipPath={`url(#p${i})`}>
        <path d={d} fill="none" stroke={edge} strokeOpacity=".42" strokeWidth="7" transform="translate(-2.200 -3)" /><path d={d} fill="none" stroke="#fff" strokeOpacity={dark ? 0.2 : 0.75} strokeWidth="4" transform="translate(1.600 2.200)" />
        {moss && <path d={`M${n(x - 11)} ${n(y - 9)}Q${n(x - 5)} ${n(y - 1)} ${n(x + 1)} ${n(y - 4)}T${n(x + 11)} ${n(y - 6)}V${n(y - 14)}H${n(x - 11)}Z`} fill={dark ? "#4d7350" : "#a5c67e"} stroke={dark ? "#2b4a30" : "#7ba35c"} strokeWidth=".8" />}
        {Array.from({ length: 5 }, (_, k) => <circle key={k} cx={n(x + (r() - 0.5) * long * 0.7)} cy={n(y + (r() - 0.5) * thick * 0.7)} r={n(0.5 + r() * 0.6)} fill={k % 2 ? edge : "#fff"} opacity=".4" />)}
        {r() < 0.4 && <path d={`M${n(x - 6)} ${n(y + 1 + r() * 3)}Q${n(x)} ${n(y - 2)} ${n(x + 7)} ${n(y + r() * 3)}`} fill="none" stroke={edge} strokeOpacity=".4" strokeWidth=".9" strokeLinecap="round" />}
      </g>
      <path d={d} fill="none" stroke={edge} strokeWidth="1.500" strokeLinejoin="round" />
    </g>
  );
}
/** Blades of grass in a tuft, their foot at (x, y). */
function Tuft({ x, y, r, k = 1, many = 6, c }) {
  return Array.from({ length: many }, (_, i) => { const lean = (i / (many - 1) - 0.5) * 24 * k + (r() - 0.5) * 6, high = (13 + r() * 12) * k, w = 1.700 * k; return <path key={i} d={`M${n(x + i * 1.100 * k - w)} ${n(y)}Q${n(x + lean * 0.25)} ${n(y - high * 0.6)} ${n(x + lean)} ${n(y - high)}Q${n(x + lean * 0.45 + w)} ${n(y - high * 0.45)} ${n(x + i * 1.100 * k + w)} ${n(y)}Z`} fill={i % 3 === 0 ? c.lit : i % 3 === 1 ? c.mid : c.low} stroke={c.deep} strokeWidth=".7" strokeOpacity=".75" strokeLinejoin="round" />; });
}
const LEAF = { day: { lit: "#c3dd92", mid: "#9cc773", low: "#76ab5b", deep: "#47793f" }, night: { lit: "#6f9a68", mid: "#4d7a52", low: "#355f42", deep: "#17301f" } };

/** The basin: clear at its edge, where one sees its ground, deep in the middle; light plays in it like a net. Then the ring of stones. */
export function PondArt({ wide = 400, tall = 400, theirs, dark }) {
  const c = POND[(theirs ? "eve" : "day") + (dark ? "Night" : "")], r = dice(theirs ? 53 : 29), g = LEAF[dark ? "night" : "day"], in0 = well(0, 34, wide, tall);
  const cols = Math.round(wide / 44), rows = Math.round(tall / 44), knot = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: cols + 1 }, (_, i) => [(i + (j % 2) * 0.5 - 0.25 + (r() - 0.5) * 0.75) * (wide / cols), (j + (r() - 0.5) * 0.75) * (tall / rows)]));
  const net = knot.slice(0, -1).flatMap((row, j) => row.slice(0, -1).map((p, i) => { const four = [p, row[i + 1], knot[j + 1][i + 1], knot[j + 1][i]], m = [0, 1].map((k) => four.reduce((all, q) => all + q[k], 0) / 4); return <path key={`${i}${j}`} d={rounded(four.map((q) => [m[0] + (q[0] - m[0]) * 0.97, m[1] + (q[1] - m[1]) * 0.97]), 17)} strokeWidth={n(1 + r() * 1.500)} strokeOpacity={n(0.5 + r() * 0.5)} />; }));
  const bed = Array.from({ length: Math.round((wide + tall) / 9) }, (_, i) => { const side = i % 4, t = r(), deep = 6 + r() * r() * 44, [x, y] = side === 0 ? [t * wide, deep] : side === 1 ? [wide - deep, t * tall] : side === 2 ? [t * wide, tall - deep] : [deep, t * tall], k = 3 + r() * 6; return <g key={i} opacity={n(0.5 * (1 - deep / 56))}><ellipse cx={n(x + 1)} cy={n(y + 2)} rx={n(k)} ry={n(k * 0.7)} fill={c.dark} /><ellipse cx={n(x)} cy={n(y)} rx={n(k)} ry={n(k * 0.7)} fill={mix(c.shallow, ["#d8b48c", "#a98f9c", "#8fb48f"][i % 3], 0.5)} /></g>; });
  return (
    <>
      <defs>
        <Fall id="w" x1={0.1} x2={0.9} stops={[[0, c.light], [0.45, c.mid], [1, mix(c.mid, c.deep, 0.7)]]} /><Round id="d" cx={0.55} cy={0.58} r={0.5} stops={[[0, c.deep, 0.75], [0.55, c.deep, 0.42], [1, c.deep, 0]]} /><Round id="l" cx={0.24} cy={0.16} r={0.6} stops={[[0, c.shallow, 0.9], [0.5, c.shallow, 0.3], [1, c.shallow, 0]]} />
        <clipPath id="in"><path d={in0} /></clipPath>{[0, 1, 2].map((i) => <Round key={i} id={`s${i}`} cx={0.3} cy={0.2} r={0.95} stops={dark ? [[0, "#a39aa8"], [0.5, "#6b6474"], [1, "#3b3644"]] : [[0, "#ffffff"], [0.5, "#d9d0d4"], [1, "#9d93a2"]]} />)}
      </defs>
      {/* damp earth the stones are set in */}
      <path d={well(-15, 48, wide, tall)} fill={dark ? "#14231b" : "#7f9a5e"} opacity=".26" /><path d={well(-13, 46, wide, tall)} fill={dark ? "#22301f" : "#9a9b6d"} opacity=".6" /><path d={well(-9, 42, wide, tall)} fill={dark ? "#1b2419" : "#7d7550"} />
      <path d={in0} fill="url(#w)" />
      <g clipPath="url(#in)">
        {bed}
        <rect width={wide} height={tall} fill="url(#d)" /><rect width={wide} height={tall} fill="url(#l)" />
        <g fill="none" stroke={c.net} opacity={dark ? 0.1 : 0.22}>{net}</g>
        {/* the sky in it */}
        {[[0.2, 0.13, 74, 6], [0.3, 0.17, 46, 4], [0.66, 0.33, 60, 4], [0.14, 0.47, 50, 4], [0.8, 0.62, 64, 5], [0.7, 0.655, 34, 3], [0.36, 0.8, 58, 4], [0.52, 0.9, 40, 3]].map(([x, y, w, h], i) => <path key={i} d={`M${n(x * wide - w)} ${n(y * tall)}Q${n(x * wide)} ${n(y * tall - h)} ${n(x * wide + w)} ${n(y * tall)}Q${n(x * wide)} ${n(y * tall + h * 0.6)} ${n(x * wide - w)} ${n(y * tall)}Z`} fill="#fff" opacity={dark ? 0.07 : 0.26} />)}
        {/* the stones' shade, along the top and the left; the bright line where water touches stone */}
        {[[30, 0.07], [20, 0.1], [11, 0.17]].map(([k, o]) => <path key={k} d={in0} fill="none" stroke={c.dark} strokeOpacity={dark ? o * 1.700 : o} strokeWidth={k} transform="translate(3 5)" />)}
        <path d={well(6.500, 28, wide, tall)} fill="none" stroke="#fff" strokeOpacity={dark ? 0.2 : 0.75} strokeWidth="1.500" strokeDasharray="46 9 88 14 27 8 120 11" strokeLinecap="round" /><path d={well(11.500, 25, wide, tall)} fill="none" stroke="#fff" strokeOpacity={dark ? 0.1 : 0.34} strokeWidth="1.100" strokeDasharray="60 40 24 70 90 36" strokeLinecap="round" />
      </g>
      {along(wide, tall).map((stone, i) => <Pebble key={i} stone={stone} i={i} r={r} dark={dark} />)}
      <Tuft x={wide * 0.3} y={tall + 19} r={r} k={0.6} c={g} many={5} /><Tuft x={wide * 0.71} y={tall + 21} r={r} k={0.7} c={g} /><Tuft x={wide + 9} y={tall * 0.3} r={r} k={0.62} c={g} many={5} /><Tuft x={-13} y={tall * 0.42} r={r} k={0.62} c={g} many={5} />
    </>
  );
}

function Pad({ x, y, size, turn, id, c, r }) {
  const cut = 0.24, rim = Array.from({ length: 49 }, (_, i) => at(turn + cut + (i / 48) * (TAU - 2 * cut), size * (0.985 + Math.sin(i * 1.3) * 0.012 + r() * 0.012), x, y)), d = `M${n(x)} ${n(y)}L${rim.map((p) => p.map(n).join(" ")).join("L")}Z`;
  return (
    <>
      <defs><Round id={id} cx={0.34} cy={0.26} r={0.9} stops={[[0, c.lit], [0.45, c.mid], [1, c.low]]} /></defs>
      <path d={d} transform={`translate(${n(size * 0.08)} ${n(size * 0.17)})`} fill={c.sea} opacity=".3" /><path d={d} transform={`translate(0 ${n(size * 0.045)})`} fill={c.deep} /><path d={d} fill={`url(#${id})`} />
      {Array.from({ length: 11 }, (_, i) => { const a = turn + cut + ((i + 0.5) / 11) * (TAU - 2 * cut), e = at(a, size * 0.88, x, y), m = at(a + 0.09, size * 0.5, x, y), f = [at(a - 0.16, size * 0.92, x, y), at(a + 0.16, size * 0.92, x, y)], b = at(a, size * 0.6, x, y); return <g key={i} fill="none" strokeLinecap="round"><path d={`M${n(x)} ${n(y)}Q${m.map(n).join(" ")} ${e.map(n).join(" ")}`} stroke={c.deep} strokeOpacity=".5" strokeWidth={n(size * 0.028)} /><path d={`M${n(x - 0.500)} ${n(y - 0.800)}Q${m.map((v) => n(v - 0.900)).join(" ")} ${e.map((v) => n(v - 0.900)).join(" ")}`} stroke={c.lit} strokeOpacity=".75" strokeWidth={n(size * 0.024)} /><path d={f.map((p) => `M${b.map(n).join(" ")}L${p.map(n).join(" ")}`).join("")} stroke={c.deep} strokeOpacity=".28" strokeWidth={n(size * 0.02)} /></g>; })}
      <path d={d} fill="none" stroke={c.deep} strokeWidth="1.300" strokeLinejoin="round" /><path d={`M${rim.slice(29, 47).map((p) => p.map((v, k) => n(v + ((k ? y : x) - v) * 0.055)).join(" ")).join("L")}`} fill="none" stroke="#fff" strokeOpacity={c.dim ? 0.3 : 0.75} strokeWidth="1.300" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={n(x + size * 0.3)} cy={n(y - size * 0.32)} r={n(size * 0.075)} fill="#fff" opacity={c.dim ? 0.3 : 0.6} /><circle cx={n(x + size * 0.275)} cy={n(y - size * 0.345)} r={n(size * 0.03)} fill="#fff" />
    </>
  );
}
/** A water lily, open: three rounds of petals about their gold. */
function Lily({ x, y, k, dark, id }) {
  const petal = "M0 0C-5.500-5-6.500-13 0-20C6.500-13 5.500-5 0 0Z", rose = dark ? ["#d9a4b6", "#b9708d", "#6e3553"] : ["#ffffff", "#ffc6d4", "#d1708f"];
  const Round3 = ({ many, turn, s, flat }) => Array.from({ length: many }, (_, i) => <g key={i} transform={`scale(1 ${flat}) rotate(${n(turn + (i * 360) / many)}) scale(${s})`}><path d={petal} fill={`url(#${id})`} stroke={rose[2]} strokeWidth=".9" /><path d="M0-3V-15" stroke={rose[2]} strokeOpacity=".35" strokeWidth=".7" /></g>);
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <defs><Fall id={id} x1={0.5} x2={0.5} stops={[[0, rose[1]], [0.55, mix(rose[0], rose[1], 0.25)], [1, rose[0]]]} /></defs>
      <ellipse cx="2" cy="6" rx="21" ry="11" fill={dark ? "#04100c" : "#2c5a4a"} opacity=".28" />
      <Round3 many={9} turn={8} s={1.060} flat={0.72} /><g transform="translate(0 -1.500)"><Round3 many={8} turn={30} s={0.84} flat={0.8} /></g><g transform="translate(0 -3)"><Round3 many={6} turn={4} s={0.62} flat={0.9} /></g>
      <circle cy="-4" r="3.600" fill={GOLD.mid} stroke={GOLD.deep} strokeWidth=".7" />{Array.from({ length: 9 }, (_, i) => { const [a, b] = at((i / 9) * TAU, 4, 0, -4); return <circle key={i} cx={n(a)} cy={n(b)} r="1" fill={GOLD.pale} stroke={GOLD.low} strokeWidth=".4" />; })}
    </g>
  );
}
function Reed({ x, y, high, lean, c, dark, r }) {
  const tip = [x + lean, y - high], id = `r${Math.round(x * 7 + high)}`;
  return (
    <>
      <defs><Fall id={id} x1={0} x2={1} y2={0} stops={dark ? [[0, "#8a6248"], [0.5, "#5f3f2e"], [1, "#38241c"]] : [[0, "#c98d5e"], [0.4, "#a5693f"], [1, "#6d4025"]]} /></defs>
      {[-1, 1].map((s) => { const e = [x + lean * 0.4 + s * (7 + r() * 7), y - high * (0.72 + r() * 0.2)]; return <path key={s} d={`M${n(x - 1.500)} ${y}Q${n(x + s * 2)} ${n(y - high * 0.45)} ${n(e[0])} ${n(e[1])}Q${n(x + s * 5)} ${n(y - high * 0.35)} ${n(x + 1.500)} ${y}Z`} fill={s < 0 ? c.lit : c.low} stroke={c.deep} strokeWidth=".8" strokeLinejoin="round" />; })}
      <path d={`M${n(x)} ${y}Q${n(x)} ${n(y - high * 0.6)} ${n(tip[0])} ${n(tip[1])}`} fill="none" stroke={c.deep} strokeWidth="2.200" strokeLinecap="round" /><path d={`M${n(x - 0.400)} ${y}Q${n(x - 0.400)} ${n(y - high * 0.6)} ${n(tip[0] - 0.400)} ${n(tip[1])}`} fill="none" stroke={c.mid} strokeWidth="1" strokeLinecap="round" />
      <g transform={`translate(${n(tip[0] - lean * 0.1)} ${n(tip[1] + 3)}) rotate(${n(lean * 1.400)})`}><rect x="-3.200" y="0" width="6.400" height="17" rx="3.200" fill={`url(#${id})`} stroke={dark ? "#1d100a" : "#4e2b17"} strokeWidth="1" /><path d="M-1.500 3V13" stroke="#fff" strokeOpacity=".45" strokeWidth="1.100" strokeLinecap="round" /></g>
    </>
  );
}
/** What grows in it and beside it: pads and a lily in two corners, reeds at the foot. Over the squares' lines, under the boats. */
export function GreenArt({ wide = 400, tall = 400, theirs, dark }) {
  const base = dark ? { lit: "#6f9f6d", mid: "#4b7b55", low: "#325c44", deep: "#152c20", sea: "#04121a", dim: true } : theirs ? { lit: "#c6e2ad", mid: "#93c292", low: "#669e7c", deep: "#386a55", sea: "#34468c" } : { lit: "#d2e89f", mid: "#99cb7c", low: "#68a566", deep: "#3b7345", sea: "#1d6378" };
  const g = LEAF[dark ? "night" : "day"], r = dice(77);
  return (
    <>
      <clipPath id="in"><path d={well(3, 32, wide, tall)} /></clipPath>
      <g clipPath="url(#in)">
        <Pad id="a" x={20} y={tall - 50} size={34} turn={2.200} c={base} r={r} /><Pad id="b" x={69} y={tall - 19} size={19} turn={5.600} c={base} r={r} /><Pad id="c" x={wide - 25} y={29} size={28} turn={4.100} c={base} r={r} /><Pad id="d" x={wide - 63} y={12} size={12} turn={1.200} c={base} r={r} />
      </g>
      <Lily id="l" x={30} y={tall - 40} k={0.86} dark={dark} />
      <g transform={`translate(${wide - 17} 23) rotate(24)`}><path d="M0 9C-6 5-6-5 0-12C6-5 6 5 0 9Z" fill={dark ? "#b9708d" : "#ffc9d6"} stroke={dark ? "#5c2c46" : "#cf6f8d"} strokeWidth="1.200" /><path d="M-4.500 5C-5-2-2-7 0-12C0-5-.5 3-1 9Z" fill={dark ? "#d9a4b6" : "#fff"} opacity=".85" /><path d="M-5 5C-3 10 3 10 5 5C3 7-3 7-5 5Z" fill={base.mid} stroke={base.deep} strokeWidth="1" /></g>
      <Reed x={-9} y={tall + 6} high={62} lean={-5} c={g} dark={dark} r={r} /><Reed x={0} y={tall + 10} high={46} lean={7} c={g} dark={dark} r={r} /><Tuft x={-13} y={tall + 13} r={r} k={0.86} c={g} many={7} />
      <Reed x={wide + 8} y={tall * 0.62} high={50} lean={5} c={g} dark={dark} r={r} /><Tuft x={wide + 5} y={tall * 0.62 + 5} r={r} k={0.72} c={g} />
    </>
  );
}

// ---------------------------------------------------------------- pebbles, splashes, the flag
/** A river pebble, 40 by 40; `wet`: it lies in the water, rings run out from it. */
export function StoneArt({ wet, dark }) {
  const d = "M9.500 21.500C8.500 14 13.500 10 20.500 9.800C27.500 9.600 31.500 14 31 20.500C30.500 27 26 30 19.500 29.800C13.500 29.600 10.200 27 9.500 21.500Z";
  return (
    <>
      <defs><Round id="s" cx={0.34} cy={0.24} r={0.9} stops={[[0, "#dfe8f5"], [0.35, "#a5b4cb"], [0.75, "#7485a3"], [1, "#4f5e7e"]]} /><Fall id="u" x1={0.5} x2={0.5} stops={[[0, "#fff", 0], [1, "#dff4ff", 0.7]]} /></defs>
      {wet && <><ellipse cx="20" cy="22" rx="18.500" ry="15.500" fill="#fff" opacity={dark ? 0.08 : 0.2} /><ellipse cx="20" cy="22" rx="18" ry="15" fill="none" stroke="#fff" strokeOpacity={dark ? 0.4 : 0.8} strokeWidth="1.500" strokeDasharray="30 5 20 6 34 4" strokeLinecap="round" /><ellipse cx="20" cy="22" rx="14.500" ry="12" fill="none" stroke="#fff" strokeOpacity={dark ? 0.55 : 0.95} strokeWidth="1.800" strokeDasharray="22 4 36 5" strokeLinecap="round" /></>}
      <path d={d} transform="translate(1.500 3)" fill="#1c2c4c" opacity=".3" /><path d={d} fill="url(#s)" />
      <path d="M12 24.500C16 28.500 25 28.500 29 22.500C28 27.500 24.500 29 19.500 28.800C15.500 28.600 13 27.300 12 24.500Z" fill="#e9f3ff" opacity=".38" /><path d="M13 19C16 21.500 20 17.500 24 19S29 18 30 19.500" fill="none" stroke="#f2f7ff" strokeOpacity=".55" strokeWidth="1.300" strokeLinecap="round" /><circle cx="24.500" cy="15" r=".9" fill="#3d4c6c" opacity=".5" /><circle cx="17" cy="24.500" r=".7" fill="#3d4c6c" opacity=".5" /><circle cx="26" cy="24" r=".6" fill="#fff" opacity=".7" />
      <path d={d} fill="none" stroke="#3a4868" strokeWidth="1.700" /><path d="M13 17C14.500 13.800 17.500 12.500 21 12.500" fill="none" stroke="#fff" strokeOpacity=".95" strokeWidth="2.200" strokeLinecap="round" />
    </>
  );
}
/** Where one struck a boat: a burst of gold foil, 40 by 40. */
export function StarArt() {
  const tips = Array.from({ length: 18 }, (_, i) => at((i / 18) * TAU + 0.05, i % 2 ? 11.500 : 17 + ((i * 5) % 3) * 0.9, 20, 20)), inner = tips.map(([x, y]) => [20 + (x - 20) * 0.58, 20 + (y - 20) * 0.58]);
  return (
    <>
      <defs><Metal id="m" /><Round id="c" cx={0.4} cy={0.35} r={0.7} stops={[[0, "#ffffff"], [0.6, "#fff3c4"], [1, "#ffd980"]]} /></defs>
      <path d={poly(tips)} transform="translate(1 2)" fill="#4a1230" opacity=".3" stroke="#4a1230" strokeWidth="2" strokeLinejoin="round" /><path d={poly(tips)} fill="url(#m)" stroke={GOLD.deep} strokeWidth="2.200" strokeLinejoin="round" />
      {tips.map((p, i) => { const q = tips[(i + 1) % 18], a = ((i + 0.5) / 18) * TAU + (i % 2 ? -1 : 1) * 0.8, lit = Math.cos(a + 0.7); return <path key={i} d={poly([[20, 20], p, q])} fill={lit > 0 ? "#fffbe2" : "#b0650f"} opacity={n(Math.abs(lit) * 0.5)} />; })}
      <path d={poly(inner)} fill="url(#c)" stroke="#e39a2c" strokeWidth="1" strokeLinejoin="round" /><path d="M20 20L16 14M20 20L26.500 17M20 20L22 27.500M20 20L13 23.500" stroke="#d58b25" strokeWidth=".9" strokeLinecap="round" opacity=".8" /><path d="M9 14L14 12L17 6.500" fill="none" stroke="#fff" strokeWidth="1.300" strokeLinecap="round" strokeLinejoin="round" opacity=".9" />
    </>
  );
}
/** A ring that runs out over the water, 100 by 100. */
export const RingArt = () => (
  <g fill="none" strokeLinecap="round">
    <ellipse cx="50" cy="52" rx="45" ry="43" stroke="#2b6f8e" strokeOpacity=".25" strokeWidth="6" /><ellipse cx="50" cy="50" rx="45" ry="43" stroke="#fff" strokeOpacity=".55" strokeWidth="7" /><path d="M8 38C14 20 30 8 50 7M92 60C86 80 70 92 50 93M22 82C14 74 8 64 6.500 54" stroke="#fff" strokeWidth="6" /><ellipse cx="50" cy="50" rx="35" ry="33" stroke="#fff" strokeOpacity=".5" strokeWidth="2.500" strokeDasharray="50 14 30 10" />
  </g>
);
/** A drop of water, 20 by 20. */
export const DropArt = () => (
  <>
    <defs><Round id="d" cx={0.35} cy={0.28} r={0.85} stops={[[0, "#ffffff"], [0.5, "#dcf5ff"], [1, "#7fc3e0"]]} /></defs>
    <circle cx="10" cy="10" r="8.500" fill="url(#d)" stroke="#3f8fb4" strokeWidth="1.300" /><ellipse cx="7.300" cy="6.800" rx="2.500" ry="1.700" transform="rotate(-35 7.300 6.800)" fill="#fff" /><path d="M6 14.500Q10 17 14.500 13" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1.300" strokeLinecap="round" />
  </>
);
/** The water jumps up where it went in: a crown, 60 by 60. */
export const CrownArt = () => (
  <>
    <defs><Fall id="c" x1={0.5} x2={0.5} stops={[[0, "#ffffff"], [0.6, "#e2f6ff"], [1, "#8accea"]]} /></defs>
    <ellipse cx="30" cy="47" rx="24" ry="8" fill="#3f8fb4" opacity=".25" />
    <path d="M9 45C10 34 5 27 6 20C12 24 14 30 17 34C17 24 15 14 19 7C24 14 25 24 27 32C29 22 32 12 38 5C41 14 38 24 38 33C42 27 46 21 54 19C53 28 50 35 51 45C46 52 14 52 9 45Z" fill="url(#c)" stroke="#4b9cc0" strokeWidth="1.600" strokeLinejoin="round" />
    <path d="M12 43C13 36 11 31 10 27M20 40C21 30 19 20 20 14M31 40C32 28 34 19 36 13M43 41C44 35 47 29 50 25" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" /><path d="M13 46C20 50 40 50 47 46" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="2.200" strokeLinecap="round" />
  </>
);
/** Whose pond it is: a flag of cloth, 48 by 60; `part`: its pole, or what the wind moves. */
export function FlagArt({ owner, part, dark }) {
  const c = PAPER[owner], w = wood(dark), cloth = "M10 7C20 2 29 11 43 6C40 12 40 17 43 24C30 29 20 20 10 25Z";
  return part === "pole" ? (
    <>
      <defs><Fall id="p" x1={0} x2={1} y2={0} stops={[[0, w.lit], [0.5, w.mid], [1, w.deep]]} /><Round id="k" cx={0.35} cy={0.3} r={0.8} stops={[[0, GOLD.lit], [0.5, GOLD.mid], [1, GOLD.low]]} /></defs>
      <ellipse cx="11" cy="57.500" rx="8" ry="2.200" fill="#2c3d20" opacity=".3" /><rect x="7" y="5" width="4" height="53" rx="1.600" fill="url(#p)" stroke={w.line} strokeWidth="1.200" /><path d="M8 9V54" stroke="#fff" strokeOpacity={dark ? 0.2 : 0.6} strokeWidth=".9" /><circle cx="9" cy="4.600" r="3.700" fill="url(#k)" stroke={GOLD.deep} strokeWidth="1.200" /><circle cx="7.900" cy="3.400" r="1" fill="#fff" />
    </>
  ) : (
    <>
      <defs><Fall id="c" x1={0} x2={1} y2={0.15} stops={[[0, c.mid], [0.2, c.lit], [0.45, c.mid], [0.62, c.low], [0.8, c.lit], [1, c.mid]]} /><clipPath id="i"><path d={cloth} /></clipPath></defs>
      <path d={cloth} transform="translate(1.500 2.500)" fill="#20301a" opacity=".2" /><path d={cloth} fill="url(#c)" /><g clipPath="url(#i)"><path d="M10 21.500C20 16.500 30 25.500 43 20.500V32H10Z" fill={c.deep} opacity=".28" /><path d="M10 9.500C20 4.500 29 13.500 43 8.500M10 22.500C20 17.500 30 26.500 43 21.500" fill="none" stroke={c.print} strokeOpacity=".85" strokeWidth="1" strokeDasharray="2 1.700" /></g>
      <g transform="translate(18.500 7) scale(.165)"><path d={markOf(owner)} transform="translate(3 7)" fill={c.deep} opacity=".4" /><path d={markOf(owner)} fill="#fffaf5" stroke={c.low} strokeWidth="5" strokeLinejoin="round" /></g>
      <path d={cloth} fill="none" stroke={c.deep} strokeWidth="1.700" strokeLinejoin="round" /><path d="M9 9.500L11.500 8M9 22L11.500 23.500" stroke={GOLD.deep} strokeWidth="2.200" strokeLinecap="round" /><path d="M9 9.500L11.500 8M9 22L11.500 23.500" stroke={GOLD.pale} strokeWidth="1" strokeLinecap="round" />
    </>
  );
}

// ---------------------------------------------------------------- the lawn
/** Mown grass, 296 by 380, laid side by side and below itself: soft stripes, blades, clover, daisies. Calm, there are words on it. */
export function LawnArt({ dark }) {
  const c = dark ? { a: "#23332c", b: "#283b32", lit: "#3b5546", low: "#1b2822", leaf: "#35503f", petal: "#647a6e", shade: "#141f1a", heart: "#7d6e3e" } : { a: "#dcecc2", b: "#d2e5b5", lit: "#eef7d8", low: "#b4d192", leaf: "#b9d79a", petal: "#fffef8", shade: "#8fb06d", heart: "#f3c44e" };
  const r = dice(13), wrap = (x, y, k, draw) => [[0, 0], ...(x < k ? [[296, 0]] : x > 296 - k ? [[-296, 0]] : []), ...(y < k ? [[0, 380]] : y > 380 - k ? [[0, -380]] : [])].map(([dx, dy]) => <g key={`${dx}${dy}`} transform={`translate(${n(x + dx)} ${n(y + dy)})`}>{draw}</g>);
  return (
    <>
      <rect width="296" height="380" fill={c.a} />
      {[0, 190].map((y) => <g key={y}><rect y={y} width="296" height="95" fill={c.b} /><rect y={y} width="296" height="2" fill={c.low} opacity=".25" /><rect y={y + 95} width="296" height="2" fill={c.lit} opacity=".3" /></g>)}
      {Array.from({ length: 190 }, (_, i) => { const x = r() * 296, y = r() * 380, h = 5 + r() * 6, l = (r() - 0.5) * 6; return <g key={i}>{wrap(x, y, 14, <path d={`M0 0Q${n(l * 0.2)} ${n(-h * 0.6)} ${n(l)} ${n(-h)}`} fill="none" stroke={r() < 0.45 ? c.lit : c.low} strokeOpacity={n(0.35 + r() * 0.35)} strokeWidth="1.400" strokeLinecap="round" />)}</g>; })}
      {[[40, 74], [262, 134], [88, 252], [266, 306], [62, 342]].map(([x, y], i) => <g key={i}>{wrap(x, y, 24, <>{[-9, -4, 1, 6, 10].map((l, k) => { const h = [13, 20, 24, 18, 11][k]; return <path key={k} d={`M${l * 0.25 - 1.300} 0Q${l * 0.4} ${-h * 0.6} ${l} ${-h}Q${l * 0.6 + 1.600} ${-h * 0.5} ${l * 0.25 + 1.500} 0Z`} fill={k % 2 ? c.leaf : c.low} stroke={c.shade} strokeOpacity=".45" strokeWidth=".7" strokeLinejoin="round" />; })}<ellipse cx="2" cy="1" rx="9" ry="1.800" fill={c.shade} opacity=".25" /></>)}</g>)}
      {[[48, 172], [276, 86], [214, 296]].map(([x, y], i) => <g key={i}>{wrap(x, y, 20, <>{[[-6, 0], [5, -5], [7, 5]].map(([a, b], k) => <g key={k} transform={`translate(${a} ${b}) rotate(${k * 50 + i * 30})`}>{[0, 120, 240].map((t) => <path key={t} transform={`rotate(${t})`} d="M0 0C-5-2-5-8 0-7C5-8 5-2 0 0Z" fill={c.leaf} stroke={c.shade} strokeOpacity=".5" strokeWidth=".7" />)}{[0, 120, 240].map((t) => <path key={t} transform={`rotate(${t})`} d="M-2.600-3.600Q0-5 2.600-3.600" fill="none" stroke={c.lit} strokeWidth=".9" />)}</g>)}</>)}</g>)}
      {[[240, 48, 1], [54, 116, 0.85], [252, 214, 1], [40, 226, 0.9], [18, 296, 0.8], [66, 18, 0.75], [226, 152, 0.7], [246, 352, 1]].map(([x, y, k], i) => (
        <g key={i}>{wrap(x, y, 12, <g transform={`rotate(${i * 23}) scale(${k})`}><ellipse cx="1" cy="2" rx="7.500" ry="7" fill={c.shade} opacity=".35" />{Array.from({ length: 11 }, (_, t) => <path key={t} transform={`rotate(${(t * 360) / 11})`} d="M0-1.500C-2.200-3.500-1.900-7.600 0-7.800C1.900-7.600 2.200-3.500 0-1.500Z" fill={c.petal} stroke={c.shade} strokeOpacity=".55" strokeWidth=".5" />)}<circle r="2.400" fill={c.heart} stroke={dark ? "#4c421f" : "#c08a1f"} strokeWidth=".6" /><circle cx="-.7" cy="-.7" r=".7" fill="#fff" opacity=".7" /></g>)}</g>
      ))}
    </>
  );
}
