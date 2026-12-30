// Letter garden: a raised bed of planed wood on a terrace of old flagstones, letter tiles of birch pressed into dark earth, a zinc can,
// clay pots. All seen from above, the light from the upper left. Art for _solo/paint.jsx: plain functions of their props.
import { mix } from "../../../games/artsy/bouquet/colour.js";
import { Fall, GOLD, Round, TAU, at, dice, n } from "../../../games/_solo/charms.jsx";
import { usePicture } from "../../../games/_solo/paint.jsx";
import { Grain, wood } from "../_tables/wood.jsx";

const EARTH = { day: ["#a4755a", "#805440", "#63402f", "#3f251a", "#241109"], night: ["#6b4a3b", "#4d3328", "#3b261d", "#26160f", "#130a06"] };
const LEAF = { day: ["#cdeaa6", "#84bf6f", "#4c8f4d", "#285c33"], night: ["#7fa877", "#4f7d55", "#33583f", "#182f22"] };
const round = (x, y, w, h, r) => `M${n(x + r)} ${n(y)}H${n(x + w - r)}Q${n(x + w)} ${n(y)} ${n(x + w)} ${n(y + r)}V${n(y + h - r)}Q${n(x + w)} ${n(y + h)} ${n(x + w - r)} ${n(y + h)}H${n(x + r)}Q${n(x)} ${n(y + h)} ${n(x)} ${n(y + h - r)}V${n(y + r)}Q${n(x)} ${n(y)} ${n(x + r)} ${n(y)}Z`;

/** Crumbs, small stones and straw in an area of earth. */
function Crumbs({ w, h, many, seed, c, stones = 0 }) {
  const r = dice(seed);
  return (
    <>
      {Array.from({ length: many }, (_, i) => { const x = r() * w, y = r() * h, k = 0.8 + r() * 2.200, lit = r() < 0.4; return <path key={i} d={`M${n(x - k)} ${n(y)}Q${n(x - k * 0.4)} ${n(y - k)} ${n(x + k * 0.5)} ${n(y - k * 0.7)}Q${n(x + k * 1.2)} ${n(y + k * 0.3)} ${n(x)} ${n(y + k * 0.7)}Z`} fill={lit ? c[0] : c[4]} fillOpacity={n(lit ? 0.3 + r() * 0.4 : 0.22 + r() * 0.35)} />; })}
      {Array.from({ length: stones }, (_, i) => { const x = r() * w, y = r() * h, k = 1.800 + r() * 2; return <g key={`s${i}`}><ellipse cx={n(x + 0.6)} cy={n(y + 0.9)} rx={n(k * 1.2)} ry={n(k * 0.9)} fill={c[4]} opacity=".6" /><ellipse cx={n(x)} cy={n(y)} rx={n(k * 1.2)} ry={n(k * 0.85)} fill={mix("#c9b7a4", c[1], 0.3)} stroke={c[4]} strokeWidth=".6" /><ellipse cx={n(x - k * 0.35)} cy={n(y - k * 0.3)} rx={n(k * 0.45)} ry={n(k * 0.25)} fill="#fff" fillOpacity=".55" /></g>; })}
      {Array.from({ length: Math.round(stones * 0.8) }, (_, i) => { const x = r() * w, y = r() * h, a = r() * TAU, l = 4 + r() * 5; return <path key={`t${i}`} d={`M${n(x)} ${n(y)}q${n(Math.cos(a) * l * 0.5 + 1)} ${n(Math.sin(a) * l * 0.5 - 1)} ${n(Math.cos(a) * l)} ${n(Math.sin(a) * l)}`} fill="none" stroke="#e6c88f" strokeOpacity=".6" strokeWidth=".9" strokeLinecap="round" />; })}
    </>
  );
}
/** The bed, 360 square, with its front side and shade below: the frame of `bedBox`. */
export const bedBox = [-6, -4, 376, 390];
export function BedArt({ dark }) {
  const w = wood(dark), c = EARTH[dark ? "night" : "day"], out = round(0, 0, 360, 360, 22), inn = round(12, 12, 336, 336, 15);
  const Side = ({ d, id, x, y, wide, tall, seed, turn, knots }) => <g clipPath={`url(#${id})`}><clipPath id={id}><path d={d} /></clipPath><path d={d} fill={turn ? w.low : w.mid} /><path d={d} fill={turn ? w.mid : w.lit} opacity={turn ? 0.75 : 0.55} />{turn ? <g transform={`translate(${x} ${y}) rotate(90)`}><Grain x={0} y={0} w={wide} h={tall} seed={seed} gap={2.900} c={w} knots={knots} /></g> : <Grain x={x} y={y} w={wide} h={tall} seed={seed} gap={2.900} c={w} knots={knots} />}</g>;
  return (
    <>
      <defs>
        <Round id="e" cx={0.45} cy={0.4} r={0.8} stops={[[0, c[1]], [0.7, c[2]], [1, c[3]]]} /><Fall id="f" x1={0.5} x2={0.5} stops={[[0, w.low], [1, w.deep]]} /><clipPath id="o"><path d={out} /></clipPath><clipPath id="i"><path d={inn} /></clipPath>
        <Fall id="t" x1={0.5} x2={0.5} stops={[[0, c[4], 0.75], [1, c[4], 0]]} /><Fall id="l" x1={0} x2={1} y2={0} stops={[[0, c[4], 0.55], [1, c[4], 0]]} />
      </defs>
      {[[11, 0.07], [8, 0.1], [5, 0.13]].map(([k, o]) => <path key={k} d={round(-1 + k * 0.6, 12 + k * 0.5, 362, 360, 26)} fill={dark ? "#05060c" : "#4b2a17"} opacity={dark ? o * 2 : o * 1.4} />)}
      <path d={round(0, 11, 360, 360, 22)} fill="url(#f)" stroke={w.line} strokeWidth="2" /><path d="M8 366.500H352M20 363.500H200M230 364H344" stroke={w.line} strokeOpacity=".4" strokeWidth=".9" /><path d="M10 370Q180 372 350 370" stroke={w.top} strokeOpacity=".3" strokeWidth="1" fill="none" />
      <g clipPath="url(#o)">
        <Side id="t1" d="M0 0H360L346 14H14Z" x={0} y={0} wide={360} tall={14} seed={11} knots={[[238, 7, 2.300]]} /><Side id="t2" d="M0 360H360L346 346H14Z" x={0} y={346} wide={360} tall={14} seed={26} knots={[[96, 353, 2.500]]} />
        <Side id="t3" d="M0 0L14 14V346L0 360Z" x={14} y={0} wide={360} tall={14} seed={37} turn knots={[[130, 7, 2.200]]} /><Side id="t4" d="M360 0L346 14V346L360 360Z" x={360} y={0} wide={360} tall={14} seed={45} turn knots={[[262, 7, 2.400]]} />
        <path d="M0 0L14 14M360 0L346 14M0 360L14 346M360 360L346 346" stroke={w.line} strokeOpacity=".75" strokeWidth="1.300" />
      </g>
      <path d={round(1.800, 1.800, 356.400, 356.400, 20.500)} fill="none" stroke={w.top} strokeOpacity=".9" strokeWidth="1.600" /><path d={out} fill="none" stroke={w.line} strokeWidth="2" />
      <path d={inn} fill="url(#e)" /><g clipPath="url(#i)"><g transform="translate(12 12)"><Crumbs w={336} h={336} many={360} seed={8} c={c} stones={26} /></g><path d="M12 12H348V26H12Z" fill="url(#t)" /><path d="M12 12H22V348H12Z" fill="url(#l)" /></g>
      <path d={inn} fill="none" stroke={w.line} strokeWidth="2" /><path d={`M24 349.300H336Q349.300 349.300 349.300 336V24`} fill="none" stroke={w.top} strokeOpacity=".7" strokeWidth="1.200" />
      {[[9.500, 9.500, 0.6], [350.500, 9.500, 2.200], [9.500, 350.500, 1.300], [350.500, 350.500, 0.200]].map(([x, y, t]) => <g key={`${x}${y}`}><circle cx={x + 0.500} cy={y + 0.900} r="3.700" fill={w.line} opacity=".6" /><circle cx={x} cy={y} r="3.400" fill={GOLD.mid} stroke={GOLD.deep} strokeWidth=".8" /><circle cx={x - 0.900} cy={y - 1} r="1.200" fill={GOLD.pale} /><path d={`M${n(x - Math.cos(t) * 2.300)} ${n(y - Math.sin(t) * 2.300)}L${n(x + Math.cos(t) * 2.300)} ${n(y + Math.sin(t) * 2.300)}`} stroke={GOLD.deep} strokeWidth="1" /></g>)}
    </>
  );
}
const TILE = {
  plain: { day: ["#ffffff", "#fff6e3", "#f1dcb8", "#cba878", "#6e4423"], night: ["#fff7ea", "#efe1cc", "#d8c2a2", "#a98660", "#24120d"] },
  a: ["#fff4f3", "#ffd9da", "#f3a5ae", "#cf5d72", "#7e1a34"], b: ["#faf6ff", "#e2d6fb", "#bda6ee", "#8767cf", "#40287d"],
  new: ["#f5ffef", "#cdf0c0", "#9ad58c", "#5fa85f", "#1f5732"], have: ["#fffbea", "#ffecb0", "#f2cc6c", "#c9983a", "#6d4a0e"], nope: ["#f7f1ea", "#e9dfd3", "#d2c4b4", "#a99885", "#6b5a4e"],
};
/** A letter's tile, 96 square: birch, its edges turned, its foot in the shade. The letter is the page's own. */
export function TileArt({ kind = "plain", dark, turn = 0 }) {
  const [lit, face, low, edge, line] = kind === "plain" ? TILE.plain[dark ? "night" : "day"] : TILE[kind], top = round(1.500, 1.500, 93, 86, 23), foot = round(1.500, 8, 93, 86.500, 24);
  return (
    <>
      <defs><Fall id="f" x1={0.2} y1={0} x2={0.8} y2={1} stops={[[0, lit], [0.35, face], [1, mix(face, low, 0.65)]]} /><Fall id="s" x1={0.5} x2={0.5} stops={[[0, low], [0.86, edge], [1, mix(edge, line, 0.45)]]} /><clipPath id="c"><path d={top} /></clipPath></defs>
      <path d={foot} fill="url(#s)" stroke={line} strokeWidth="2.600" /><path d={top} fill="url(#f)" />
      <g clipPath="url(#c)"><g transform={turn ? "rotate(180 48 45)" : undefined} opacity=".62"><Grain x={0} y={2} w={96} h={86} seed={turn ? 71 : 17} gap={7.500} c={{ top: lit, deep: edge, low }} knots={turn ? [[78, 72, 3.400]] : [[17, 74, 3]]} strong={0.85} /></g></g>
      <path d={round(4, 4, 88, 81, 20.500)} fill="none" stroke={edge} strokeOpacity=".24" strokeWidth="2.400" /><path d="M5 42V24Q5 5.500 24 5.500H72" fill="none" stroke="#fff" strokeOpacity=".95" strokeWidth="2.600" strokeLinecap="round" /><path d={top} fill="none" stroke={line} strokeOpacity=".5" strokeWidth="1.100" />
      <path d="M22 91.500H74" stroke="#fff" strokeOpacity=".28" strokeWidth="1.500" strokeLinecap="round" />
    </>
  );
}
/** A mound of earth where a letter still sleeps, 96 square. */
export function MoundArt({ dark }) {
  const c = EARTH[dark ? "night" : "day"], r = dice(61), rim = Array.from({ length: 30 }, (_, i) => at((i / 30) * TAU, 42 + r() * 4, 48, 47)), d = `M${rim.map((p, i) => { const q = rim[(i + 1) % 30]; return `${i ? "" : `${n((p[0] + rim[29][0]) / 2)} ${n((p[1] + rim[29][1]) / 2)}`}Q${n(p[0])} ${n(p[1])} ${n((p[0] + q[0]) / 2)} ${n((p[1] + q[1]) / 2)}`; }).join("")}Z`;
  return (
    <>
      <defs><Round id="m" cx={0.38} cy={0.3} r={0.8} stops={[[0, c[0]], [0.5, mix(c[0], c[1], 0.6)], [1, c[2]]]} /><clipPath id="c"><path d={d} /></clipPath></defs>
      <path d={d} transform="translate(2 5)" fill={c[4]} opacity=".6" /><path d={d} fill="url(#m)" stroke={c[3]} strokeWidth="1.800" strokeLinejoin="round" /><g clipPath="url(#c)"><Crumbs w={96} h={96} many={64} seed={92} c={c} stones={3} /><path d="M10 66C24 88 72 88 88 60V96H10Z" fill={c[4]} opacity=".22" /></g><path d="M12 40C16 22 30 11 46 10" fill="none" stroke={mix(c[0], "#ffffff", 0.35)} strokeOpacity=".7" strokeWidth="2.600" strokeLinecap="round" strokeDasharray="14 5 8 6" /><ellipse cx="50" cy="50" rx="11" ry="5" fill={c[4]} opacity=".35" />
    </>
  );
}
/** The sun that goes along the clock, 40 square; `low`: it's setting. */
export function SunArt({ low }) {
  const c = low ? ["#ffe0c4", "#f7906d", "#cf4b35", "#7c2115"] : ["#fff8c9", "#ffd047", "#ea9a1c", "#875009"];
  return (
    <>
      <defs><Round id="s" cx={0.36} cy={0.3} r={0.8} stops={[[0, c[0]], [0.5, c[1]], [1, c[2]]]} /><Round id="g" cx={0.5} cy={0.5} r={0.5} stops={[[0, c[1], 0.6], [1, c[1], 0]]} /></defs>
      <circle cx="20" cy="20" r="20" fill="url(#g)" />{Array.from({ length: 12 }, (_, i) => <path key={i} transform={`rotate(${i * 30} 20 20)`} d={i % 2 ? "M18.300 8.500L20 3.800L21.700 8.500Z" : "M17.300 9.500Q19.500 5 18.500 1.200Q23 4.500 22.700 9.500Z"} fill={c[1]} stroke={c[3]} strokeWidth="1" strokeLinejoin="round" />)}
      <circle cx="20" cy="20" r="9.800" fill="url(#s)" stroke={c[3]} strokeWidth="1.300" /><path d="M13.500 18C14 15 16 13.200 18.500 12.800" stroke="#fff" strokeWidth="1.800" fill="none" strokeLinecap="round" />
    </>
  );
}

// ---------------------------------------------------------------- the terrace
const STONE = {
  day: { sand: "#cdb793", dust: "#a58a61", tones: ["#f4ebdd", "#efe2d0", "#f2e7da", "#ebdfd0"], lit: "#fffaf0", low: "#cbb393", line: "#a98d6a", moss: ["#b7cf8a", "#84a95f", "#5d8347"], fleck: "#9c8060" },
  night: { sand: "#1d1a22", dust: "#121017", tones: ["#383340", "#332f3b", "#3a3440", "#312c38"], lit: "#565063", low: "#25212c", line: "#17141b", moss: ["#4f6b4d", "#36503a", "#22352a"], fleck: "#6f6577" },
};
/** A flagstone: worn corners, an edge that catches the light, layers and flecks. */
function Flag({ x, y, w, h, c, r, k }) {
  const q = () => 7 + r() * 9, b = () => (r() - 0.5) * 3, [p1, p2, p3, p4] = [q(), q(), q(), q()], id = `k${k}`;
  const d = `M${n(x + p1)} ${n(y + b() * 0.4)}Q${n(x + w / 2)} ${n(y + b())} ${n(x + w - p2)} ${n(y + b() * 0.4)}Q${n(x + w)} ${n(y)} ${n(x + w + b() * 0.3)} ${n(y + p2)}Q${n(x + w + b())} ${n(y + h / 2)} ${n(x + w)} ${n(y + h - p3)}Q${n(x + w)} ${n(y + h)} ${n(x + w - p3)} ${n(y + h)}Q${n(x + w / 2)} ${n(y + h + b())} ${n(x + p4)} ${n(y + h)}Q${n(x)} ${n(y + h)} ${n(x)} ${n(y + h - p4)}Q${n(x + b())} ${n(y + h / 2)} ${n(x + b() * 0.3)} ${n(y + p1)}Q${n(x)} ${n(y)} ${n(x + p1)} ${n(y + b() * 0.4)}Z`;
  const tone = c.tones[k % 4], wide = w > 200, soft = wide ? 0.55 : 1;
  return (
    <>
      <clipPath id={id}><path d={d} /></clipPath>
      <path d={d} transform="translate(1.500 3)" fill={c.dust} opacity=".55" /><path d={d} fill={tone} />
      <g clipPath={`url(#${id})`}>
        {Array.from({ length: wide ? 4 : 3 }, (_, i) => { const cy = y + r() * h, cx = x + r() * w; return <ellipse key={i} cx={n(cx)} cy={n(cy)} rx={n(18 + r() * 34)} ry={n(8 + r() * 16)} fill={i % 2 ? c.lit : c.low} fillOpacity={n(0.2 * soft)} transform={`rotate(${n(r() * 40 - 20)} ${n(cx)} ${n(cy)})`} />; })}
        {Array.from({ length: Math.round((h / 26) * (wide ? 0.8 : 1)) }, (_, i) => { const ly = y + 8 + r() * (h - 16), lx = x + r() * w * 0.4, lw = w * (0.2 + r() * 0.45); return <path key={`l${i}`} d={`M${n(lx)} ${n(ly)}q${n(lw * 0.3)} ${n(b())} ${n(lw * 0.6)} ${n(b())}t${n(lw * 0.4)} ${n(b())}`} fill="none" stroke={r() < 0.5 ? c.low : c.lit} strokeOpacity={n(0.7 * soft)} strokeWidth="1" strokeLinecap="round" />; })}
        {Array.from({ length: Math.round((w * h) / 520) }, (_, i) => <circle key={`f${i}`} cx={n(x + r() * w)} cy={n(y + r() * h)} r={n(0.35 + r() * 0.9)} fill={r() < 0.35 ? c.lit : c.fleck} fillOpacity={n((0.25 + r() * 0.35) * (wide ? 0.7 : 1))} />)}
        <path d={d} transform="translate(-1.300 -2)" fill="none" stroke={c.low} strokeOpacity=".85" strokeWidth="4" /><path d={d} transform="translate(1.300 1.700)" fill="none" stroke={c.lit} strokeOpacity=".9" strokeWidth="2.200" />
        {!wide && k % 3 === 0 && <g><path d={`M${n(x + w * 0.2)} ${n(y - 1)}l${n(w * 0.16)} ${n(h * 0.2)}l${n(-w * 0.08)} ${n(h * 0.14)}l${n(w * 0.2)} ${n(h * 0.13)}`} fill="none" stroke={c.line} strokeWidth="1.300" strokeLinejoin="round" /><path d={`M${n(x + w * 0.2 + 1.2)} ${n(y)}l${n(w * 0.16)} ${n(h * 0.2)}l${n(-w * 0.08)} ${n(h * 0.14)}l${n(w * 0.2)} ${n(h * 0.13)}`} fill="none" stroke={c.lit} strokeOpacity=".8" strokeWidth=".8" /></g>}
      </g>
      <path d={d} fill="none" stroke={c.line} strokeOpacity=".8" strokeWidth="1.200" />
    </>
  );
}
const SLABS = [[3, 146], [155, 142], [303, 154]];
const LEFT = [[-34, 92], [64, 128], [198, 62], [266, 154]], RIGHT = [[-14, 118], [110, 76], [192, 130], [328, 112]];
/** The terrace, 414 by 460, laid below (and beside) itself: a path of wide slabs down the middle, where words stand, smaller stones along it. */
export function TerraceArt({ dark }) {
  const c = STONE[dark ? "night" : "day"], g = LEAF[dark ? "night" : "day"], r = dice(404), twice = (y, h, draw) => [0, ...(y < 0 ? [460] : y + h > 460 ? [-460] : [])].map((o) => <g key={o} transform={o ? `translate(0 ${o})` : undefined}>{draw}</g>);
  let k = 0;
  const Moss = ({ x, y, s = 1, seed }) => { const q = dice(seed); return <g transform={`translate(${x} ${y}) scale(${s})`}>{Array.from({ length: 12 }, (_, i) => { const a = q() * TAU, l = q() * 8; return <circle key={i} cx={n(Math.cos(a) * l * 1.300)} cy={n(Math.sin(a) * l * 0.7)} r={n(1.600 + q() * 2)} fill={c.moss[i % 3 === 0 ? 2 : i % 3 === 1 ? 1 : 0]} fillOpacity=".92" />; })}{Array.from({ length: 8 }, (_, i) => <circle key={`l${i}`} cx={n((q() - 0.5) * 17)} cy={n((q() - 0.6) * 9)} r=".7" fill={g[0]} />)}</g>; };
  const Blades = ({ x, y, s = 1, bloom }) => <g transform={`translate(${x} ${y}) scale(${s})`}><ellipse cx="1.500" cy="1" rx="10" ry="2.500" fill={c.dust} opacity=".6" />{[[-8, 11], [-4.500, 17], [-1, 21], [3, 18], [6.500, 14], [9, 9]].map(([l, h], i) => <path key={i} d={`M${n(l * 0.35 - 1.200)} 0Q${n(l * 0.5)} ${n(-h * 0.6)} ${l} ${-h}Q${n(l * 0.7 + 1.500)} ${n(-h * 0.5)} ${n(l * 0.35 + 1.400)} 0Z`} fill={g[i % 3]} stroke={g[3]} strokeWidth=".7" strokeLinejoin="round" />)}{bloom && <g transform="translate(-1.500 -21)">{[0, 72, 144, 216, 288].map((t) => <path key={t} transform={`rotate(${t})`} d="M0 0C-3.600-1.500-3-6 0-5.800C3-6 3.600-1.500 0 0Z" fill={dark ? mix(bloom, "#2a2433", 0.4) : bloom} stroke={mix(bloom, "#5a1c3a", 0.6)} strokeWidth=".7" />)}<circle r="1.700" fill="#ffd257" stroke="#9a6a1c" strokeWidth=".5" /></g>}</g>;
  return (
    <>
      <path d="M0 0H414V460H0Z" fill={c.sand} />{Array.from({ length: 260 }, (_, i) => { const x = r() * 414, y = r() * 460; return <circle key={i} cx={n(x)} cy={n(y)} r={n(0.5 + r())} fill={r() < 0.5 ? c.dust : c.lit} fillOpacity=".5" />; })}
      {LEFT.map(([y, h]) => { const id = k++; return <g key={`a${y}`}>{twice(y, h, <Flag x={3} y={y} w={57} h={h} c={c} r={dice(id + 20)} k={id} />)}</g>; })}
      {RIGHT.map(([y, h]) => { const id = k++; return <g key={`b${y}`}>{twice(y, h, <Flag x={354} y={y} w={57} h={h} c={c} r={dice(id + 20)} k={id} />)}</g>; })}
      {SLABS.map(([y, h]) => { const id = k++; return <g key={`c${y}`}><Flag x={65} y={y} w={284} h={h} c={c} r={dice(id + 20)} k={id} /></g>; })}
      {[[62, 60, 0.9, 1], [351, 107, 1, 2], [63, 195, 0.8, 3], [28, 263, 0.8, 4], [352, 189, 0.9, 5], [388, 325, 0.8, 6], [62, 424, 1, 7], [351, 300, 0.7, 8], [140, 299, 0.55, 9], [290, 151, 0.5, 10]].map(([x, y, s, q]) => <Moss key={q} x={x} y={y} s={s} seed={q} />)}
      <Blades x={24} y={64} /><Blades x={392} y={108} bloom="#f79dbd" /><Blades x={36} y={199} s={0.9} bloom="#ffd57a" /><Blades x={378} y={328} s={0.95} /><Blades x={14} y={424} s={0.9} bloom="#bfa8f2" /><Blades x={397} y={443} s={0.8} />
    </>
  );
}
/** The can from above, 96 by 132: its rose on the long neck, the belly with water in it, the bow of the handle. */
export function CanArt({ dark }) {
  const z = dark ? ["#a9c3cb", "#6d8f9a", "#466672", "#2c4650", "#11222a"] : ["#f4fcfd", "#b9d8de", "#86b1bb", "#5b8995", "#2c5560"];
  return (
    <>
      <defs><Round id="b" cx={0.34} cy={0.3} r={0.85} stops={[[0, z[0]], [0.4, z[1]], [0.8, z[2]], [1, z[3]]]} /><Fall id="n" x1={0} x2={1} y2={0} stops={[[0, z[1]], [0.3, z[0]], [0.65, z[2]], [1, z[3]]]} /><Round id="w" cx={0.55} cy={0.7} r={0.7} stops={[[0, dark ? "#4f94a8" : "#a5e3ef"], [0.6, dark ? "#2c6478" : "#4da9c0"], [1, dark ? "#173a49" : "#216e87"]]} /></defs>
      <path d="M56 47c23 2 38 20 38 42 0 25-18 40-41 40-22 0-37-14-40-32Z" fill={dark ? "#05060c" : "#4b2a17"} opacity={dark ? 0.5 : 0.24} />
      <path d="M42 56 45 21h8l3 35Z" fill="url(#n)" stroke={z[4]} strokeWidth="1.800" strokeLinejoin="round" /><path d="M44 42H55M44.600 35H54.300" stroke={z[4]} strokeOpacity=".4" strokeWidth="1.100" />
      <path d="M33 11.500c0-3 2-5 5-5h22c3 0 5 2 5 5 0 8-7 13-16 13s-16-5-16-13Z" fill="url(#n)" stroke={z[4]} strokeWidth="1.800" strokeLinejoin="round" /><path d="M34.500 10C36 7.500 38 8 40 8H58" stroke="#fff" strokeOpacity=".8" strokeWidth="1.500" fill="none" strokeLinecap="round" />{[[40, 13], [45, 12], [50, 12], [55, 12], [60, 13], [42.500, 17], [47.500, 17], [52.500, 17], [57.500, 16.500], [46, 21], [51, 21]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.200" fill={z[4]} />)}
      <circle cx="49" cy="84" r="36.500" fill="url(#b)" stroke={z[4]} strokeWidth="1.900" /><circle cx="49" cy="84" r="33" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.400" /><circle cx="49" cy="84" r="28.500" fill={z[3]} stroke={z[4]} strokeWidth="1.700" /><circle cx="50" cy="85.500" r="26" fill="url(#w)" />
      <path d="M27 79C34 74 40 82 48 78S62 74 71 80M32 92C38 89 44 95 52 91S62 90 68 93" fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth="1.500" strokeLinecap="round" /><path d="M23.500 76A28 28 0 0 1 66 62" fill="none" stroke={z[4]} strokeOpacity=".45" strokeWidth="4" />
      <path d="M50.500 58v69" stroke={z[4]} strokeOpacity=".3" strokeWidth="11" strokeLinecap="round" /><path d="M47.500 55v69" stroke={z[4]} strokeWidth="10.500" strokeLinecap="round" /><path d="M47.500 55v69" stroke={z[2]} strokeWidth="7.200" strokeLinecap="round" /><path d="M46 55v68" stroke={z[0]} strokeWidth="2.400" strokeLinecap="round" />{[57, 121].map((y) => <circle key={y} cx="47.500" cy={y} r="1.700" fill={z[1]} stroke={z[4]} strokeWidth=".8" />)}
      <path d="M17 88a32 32 0 0 1 6-24M20 97l1.500 3.500" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  );
}
/** Two clay pots from above, 120 by 80: a basil, and one freshly sown; a snail beside them. */
export function PotsArt({ dark }) {
  const p = dark ? ["#c98a68", "#9a5c40", "#6d3c29", "#2e150c"] : ["#ffd9ba", "#e59c71", "#bd6b45", "#6f3219"], e = EARTH[dark ? "night" : "day"], g = LEAF[dark ? "night" : "day"];
  const Pot = ({ x, y, k, id }) => <><circle cx={x + k * 0.1} cy={y + k * 0.16} r={k * 1.030} fill={dark ? "#05060c" : "#4b2a17"} opacity={dark ? 0.5 : 0.26} /><circle cx={x} cy={y} r={k} fill="url(#p)" stroke={p[3]} strokeWidth="1.700" /><path d={`M${n(x - k * 0.86)} ${n(y)}A${n(k * 0.86)} ${n(k * 0.86)} 0 0 1 ${n(x)} ${n(y - k * 0.86)}`} fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.800" strokeLinecap="round" /><circle cx={x} cy={y} r={k * 0.72} fill={e[3]} stroke={p[3]} strokeWidth="1.500" /><clipPath id={id}><circle cx={x} cy={y} r={k * 0.7} /></clipPath><g clipPath={`url(#${id})`}><circle cx={x + 1} cy={y + 2.500} r={k * 0.7} fill={e[1]} /><g transform={`translate(${x - k} ${y - k})`}><Crumbs w={k * 2} h={k * 2} many={34} seed={k * 3} c={e} stones={2} /></g></g></>;
  const Leaf = ({ t, s, x, y }) => <g transform={`translate(${x} ${y}) rotate(${t}) scale(${s})`}><path d="M0 0C-9-5-11-17 0-25C11-17 9-5 0 0Z" transform="translate(1.500 2)" fill={e[4]} opacity=".35" /><path d="M0 0C-9-5-11-17 0-25C11-17 9-5 0 0Z" fill="url(#g)" stroke={g[3]} strokeWidth="1.300" strokeLinejoin="round" /><path d="M0-1V-22M0-6L-5-10.500M0-6L5-10.500M0-12L-5-16.500M0-12L5-16.500" stroke={g[3]} strokeOpacity=".55" strokeWidth=".9" fill="none" strokeLinecap="round" /><path d="M-5.500-9C-6.500-14-4-18.500-1.500-21" stroke="#fff" strokeOpacity=".6" strokeWidth="1.300" fill="none" strokeLinecap="round" /></g>;
  return (
    <>
      <defs><Round id="p" cx={0.35} cy={0.3} r={0.85} stops={[[0, p[0]], [0.45, p[1]], [1, p[2]]]} /><Fall id="g" x1={0.2} x2={0.8} stops={[[0, g[0]], [0.5, g[1]], [1, g[2]]]} /></defs>
      <Pot x={38} y={38} k={29} id="u" />{[20, 110, 200, 290].map((t) => <Leaf key={t} t={t} s={1.050} x={38} y={38} />)}{[65, 155, 245, 335].map((t) => <Leaf key={t} t={t} s={0.74} x={38} y={38} />)}{[30, 150, 270].map((t) => <Leaf key={`c${t}`} t={t} s={0.4} x={38} y={38} />)}
      <Pot x={89} y={56} k={17.500} id="v" /><g transform="translate(89 58) scale(.62)"><path d="M0 0C-12 0-15-8-14-14C-6-15 0-9 0 0ZM0 0C12-2 14-10 12-16C4-15 0-8 0 0Z" fill="url(#g)" stroke={g[3]} strokeWidth="1.800" strokeLinejoin="round" /></g>
      <g transform="translate(10 71) scale(.9)"><path d="M-8 4C-3 7 9 7 13 3C15 1 16-3 14-5C12-3 12-1 9 0Z" fill={dark ? "#a59488" : "#f0dcc4"} stroke={p[3]} strokeWidth="1.100" strokeLinejoin="round" /><path d="M13.500-4.500L13-8.500M15-4L17-7.500" stroke={p[3]} strokeWidth="1" strokeLinecap="round" /><circle cx="13" cy="-8.800" r="1" fill={p[3]} /><circle cx="17.200" cy="-7.900" r="1" fill={p[3]} /><circle cx="1" cy="-2" r="7" fill="url(#p)" stroke={p[3]} strokeWidth="1.200" /><path d="M1-2C2.500-3.500 4 -1 2 .500C-1 2.500-4-.500-2.500-4C-.500-7.500 6-6 5.800-1" fill="none" stroke={p[3]} strokeOpacity=".75" strokeWidth="1.200" strokeLinecap="round" /></g>
    </>
  );
}

// ---------------------------------------------------------------- the two scores
/** A pot with a sash in its owner's colour, 150 by 62; the name on it is the page's own. */
export function ScorePotArt({ owner, dark }) {
  const c = owner === "a" ? ["#fff0ee", "#fbc9c6", "#e8919b", "#8e1f38"] : ["#f6f0ff", "#d9cbf7", "#ab92e4", "#46307f"], m = (x) => (dark ? mix(x, "#2a1a26", 0.45) : x);
  const body = "M17 18H133L122.500 57Q121.500 60.500 118 60.500H32Q28.500 60.500 27.500 57Z", rim = "M12.500 2H137.500Q141 2 141 5.500V16.500Q141 20 137.500 20H12.500Q9 20 9 16.500V5.500Q9 2 12.500 2Z";
  return (
    <>
      <defs><Fall id="b" x1={0} x2={1} y2={0.15} stops={[[0, m(c[1])], [0.25, m(c[0])], [0.65, m(c[1])], [1, m(c[2])]]} /><Fall id="t" x1={0.5} x2={0.5} stops={[[0, "#2a0d18", 0.35], [1, "#2a0d18", 0]]} /><clipPath id="c"><path d={body} /></clipPath></defs>
      <ellipse cx="76" cy="59" rx="52" ry="3" fill="#3a1a10" opacity=".3" /><path d={body} fill="url(#b)" stroke={c[3]} strokeWidth="1.600" strokeLinejoin="round" /><g clipPath="url(#c)"><path d="M10 20H140V27H10Z" fill="url(#t)" /><path d="M20 55H130" stroke={m(c[2])} strokeWidth="1.300" /><path d="M24 26L31 55" stroke="#fff" strokeOpacity={dark ? 0.25 : 0.8} strokeWidth="3" strokeLinecap="round" /></g>
      <path d={rim} fill="url(#b)" stroke={c[3]} strokeWidth="1.600" /><path d="M14 5.200H120" stroke="#fff" strokeOpacity={dark ? 0.35 : 0.95} strokeWidth="1.800" strokeLinecap="round" />{Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${20 + i * 9.200} 12.500l2.500-2.800l2.500 2.800l-2.500 2.800Z`} fill={m(c[2])} stroke={c[3]} strokeOpacity=".4" strokeWidth=".6" />)}
    </>
  );
}
/** Its flower's head, 80 square, in the owner's colour. */
export function HeadArt({ owner }) {
  const c = owner === "a" ? ["#ffd9dd", "#f07389", "#c62e4d", "#76142e"] : ["#ebe2ff", "#a98be6", "#7450c0", "#3a2275"], d = "M0 0C-9-7-11-22-6-30C-3.500-34 3.500-34 6-30C11-22 9-7 0 0Z";
  return (
    <>
      <defs><Fall id="p" x1={0.5} x2={0.5} stops={[[0, c[0]], [0.4, c[1]], [1, c[2]]]} /><Round id="h" cx={0.38} cy={0.32} r={0.8} stops={[[0, "#fff4b0"], [0.5, "#ffc93f"], [1, "#cf8317"]]} /></defs>
      <g transform="translate(40 40)">
        {[22.500, 67.500, 112.500, 157.500, 202.500, 247.500, 292.500, 337.500].map((t) => <path key={t} transform={`rotate(${t}) scale(1.080)`} d={d} fill={c[2]} stroke={c[3]} strokeWidth="1.300" strokeLinejoin="round" />)}
        {[0, 90, 180, 270, 45, 135, 225, 315].map((t) => <g key={t} transform={`rotate(${t})`}><path d={d} transform="translate(1 1.300)" fill={c[3]} opacity=".28" /><path d={d} fill="url(#p)" stroke={c[3]} strokeWidth="1.400" strokeLinejoin="round" /><path d="M0-10V-27M-3-11C-5-17-5-22-4-27M3-11C5-17 5-22 4-27" fill="none" stroke={c[3]} strokeOpacity=".38" strokeWidth=".9" strokeLinecap="round" /><path d="M-5.500-24C-5.500-28-4-30.500-2-31" stroke="#fff" strokeOpacity=".9" strokeWidth="1.600" fill="none" strokeLinecap="round" /></g>)}
        <circle r="13" cy="1.500" fill={c[3]} opacity=".35" /><circle r="11.500" fill="url(#h)" stroke="#83500f" strokeWidth="1.500" />{Array.from({ length: 26 }, (_, i) => { const a = i * 2.399, k = Math.sqrt(i + 0.5) * 1.900; return <circle key={i} cx={n(Math.cos(a) * k)} cy={n(Math.sin(a) * k)} r="1" fill={i % 3 ? "#b06f12" : "#fff3b8"} />; })}
      </g>
    </>
  );
}
/** Two leaves on its stem, 80 by 40. */
export const LeavesArt = () => {
  const g = LEAF.day;
  return <><defs><Fall id="a" x1={0} x2={1} stops={[[0, g[0]], [0.5, g[1]], [1, g[2]]]} /><Fall id="b" x1={1} x2={0} stops={[[0, g[0]], [0.45, g[1]], [1, g[2]]]} /></defs><path d="M40 34C24 35 12 26 9 10c17-1 29 8 31 24Z" fill="url(#a)" stroke={g[3]} strokeWidth="1.600" strokeLinejoin="round" /><path d="M12.500 13C22 16 32 23 38.500 32M19 15.500V22M26 20V27M22 17.500L29 18" fill="none" stroke={g[3]} strokeOpacity=".55" strokeWidth="1.100" strokeLinecap="round" /><path d="M40 28C42 13 53 5 69 6 67 20 56 29 40 28Z" fill="url(#b)" stroke={g[3]} strokeWidth="1.600" strokeLinejoin="round" /><path d="M66 8.500C56 12 47 18.500 41.500 26.500M59 11.500V18M52 16V22.500M56 13L50 12" fill="none" stroke={g[3]} strokeOpacity=".55" strokeWidth="1.100" strokeLinecap="round" /><path d="M12 11.500C20 11.500 28 15 33 20M66 7.300C58 7.300 51 10.500 46.500 15" stroke="#fff" strokeOpacity=".7" strokeWidth="1.300" fill="none" strokeLinecap="round" /></>;
};

const night = () => document.documentElement.dataset.scheme === "dark", SOON = { soon: true };
const url = (name, value) => (value ? { [`--ga-${name}`]: `url("${value}")` } : null);
/** The bed and its tiles for garden.css, null until the bed and the plain tiles are painted (the coloured ones follow). */
export function useBed() {
  const dark = night(), pic = (name, art, box, wide) => usePicture(`garden:${name}:${dark}`, art, box, wide, SOON), tile = [0, 0, 96, 96]; // eslint-disable-line react-hooks/rules-of-hooks
  const got = {
    bed: pic("bed", <BedArt dark={dark} />, bedBox, 376), plain: pic("plain", <TileArt dark={dark} />, tile, 90), plain2: pic("plain2", <TileArt dark={dark} turn={1} />, tile, 90), a: pic("a", <TileArt kind="a" />, tile, 90), b: pic("b", <TileArt kind="b" />, tile, 90),
    new: pic("new", <TileArt kind="new" />, tile, 90), have: pic("have", <TileArt kind="have" />, tile, 90), nope: pic("nope", <TileArt kind="nope" />, tile, 90), mound: pic("mound", <MoundArt dark={dark} />, tile, 90),
  };
  return got.bed && got.plain && got.plain2 ? Object.assign({}, ...Object.entries(got).map(([name, value]) => url(name, value))) : null;
}
export const useTerrace = () => { const dark = night(); return url("terrace", usePicture(`garden:terrace:${dark}`, <TerraceArt dark={dark} />, [0, 0, 414, 460], 414, SOON)); };
export { night };
