import { inkOf, light, mix, shade } from "./colour.js";
import { curve, dot, say, xy } from "./petals.jsx";

// Ribbons, tied over the front of the paper at the tie (150 × 303), in bouquet space. Each is made of parts (the band round the paper,
// two loops, the tails, the knot), so tying it can put them on one after the other (bouquet.css). Painted once: no hooks in here.
export const RIBBONS = [
  { id: "satin", name: "satin bow", colors: ["#f59ab9", "#b38ad9", "#fffaf5", "#e8577f", "#8fb3e8", "#5d3f78"] },
  { id: "tails", name: "long tails", colors: ["#c9a8f0", "#f6a9c7", "#fff0c9", "#a9dcc8"] },
  { id: "velvet", name: "velvet", colors: ["#7b2d5b", "#4a2f63", "#b7334f", "#2f4a6b"] },
  { id: "lace-bow", name: "lace bow", colors: ["#fffaf5", "#ffe3ef", "#efe2ff"] },
  { id: "twine", name: "twine", colors: ["#c9a46a", "#e8d6b0", "#d98aa6"] },
  { id: "pearls", name: "pearl string", colors: ["#fffaf2", "#ffe3ef", "#efe2ff"] },
];
export const ribbonById = (id) => RIBBONS.find((ribbon) => ribbon.id === id) ?? RIBBONS[0];
export const colourOf = (ribbon) => { const one = ribbonById(ribbon?.id); return one.colors[ribbon?.c ?? 0] ?? one.colors[0]; };
export const PARTS = ["band", "tails", "left", "right", "knot"];
/** Where a part is drawn (for its picture). */
export const PART_BOX = { band: [122, 288, 56, 28], tails: [92, 298, 116, 102], left: [70, 258, 86, 68], right: [144, 258, 86, 68], knot: [136, 288, 28, 32], open: [100, 288, 100, 112] };

const soft = { strokeLinejoin: "round", strokeLinecap: "round" };
/** Rope: twisted threads. */
const Rope = ({ d, c, w = 2.4 }) => (
  <g fill="none" {...soft}>
    <path d={d} transform="translate(0.5 1.200)" stroke={shade(c, 1)} strokeOpacity="0.22" strokeWidth={w + 0.6} />
    <path d={d} stroke={inkOf(c)} strokeWidth={w + 0.8} />
    <path d={d} stroke={c} strokeWidth={w} />
    <path d={d} stroke={shade(c, 0.62)} strokeWidth={w} strokeLinecap="butt" strokeDasharray="0.550 1.500" />
    <path d={d} stroke={light(c, 0.5)} strokeWidth={w * 0.3} strokeDasharray="1.100 0.950" transform="translate(-0.300 -0.500)" />
  </g>
);
/** Pearls on a string, along points. */
const Pearls = ({ along, c, r = 2.7 }) => <g>{along.map(([x, y], i) => <Pearl key={i} x={x} y={y} r={r * (1 + 0.06 * Math.sin(i * 2.1))} c={c} />)}</g>;
export function Pearl({ x, y, r, c }) {
  const ink = shade(c, 0.95);
  return (
    <g>
      <circle cx={say(x + r * 0.2)} cy={say(y + r * 0.5)} r={say(r)} fill={ink} opacity="0.22" />
      <circle cx={say(x)} cy={say(y)} r={say(r)} fill={mix(c, shade(c, 0.5), 0.35)} stroke={ink} strokeWidth={say(Math.max(0.3, r * 0.12))} />
      <circle cx={say(x - r * 0.12)} cy={say(y - r * 0.14)} r={say(r * 0.76)} fill={c} />
      <path d={`M${say(x - r * 0.35)} ${say(y + r * 0.66)}Q${say(x + r * 0.5)} ${say(y + r * 0.72)} ${say(x + r * 0.72)} ${say(y + r * 0.05)}`} fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth={say(r * 0.2)} strokeLinecap="round" />
      <circle cx={say(x - r * 0.34)} cy={say(y - r * 0.38)} r={say(r * 0.3)} fill="#fff" />
    </g>
  );
}
const along = (points, n) => { const far = [0]; for (let i = 1; i < points.length; i++) far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])); return Array.from({ length: n }, (_, k) => { const at = (far.at(-1) * k) / (n - 1); let i = far.findIndex((d) => d >= at); if (i < 1) i = 1; const f = (at - far[i - 1]) / (far[i] - far[i - 1] || 1); return [points[i - 1][0] + (points[i][0] - points[i - 1][0]) * f, points[i - 1][1] + (points[i][1] - points[i - 1][1]) * f]; }); };
const bezier = (p, q, r, s, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, m = 1 - t; return [0, 1].map((k) => m ** 3 * p[k] + 3 * m * m * t * q[k] + 3 * m * t * t * r[k] + t ** 3 * s[k]); });

/** Satin (or velvet): its light runs across the folds. `stops` from the knot outwards. */
const sheen = (kind, c) => (kind === "velvet"
  ? [[0, shade(c, 0.75)], [0.3, shade(c, 0.15)], [0.6, light(c, 0.14)], [0.85, c], [1, shade(c, 0.35)]]
  : [[0, shade(c, 0.6)], [0.16, shade(c, 0.2)], [0.34, light(c, 0.55)], [0.46, light(c, 0.2)], [0.66, c], [0.82, light(c, 0.42)], [1, shade(c, 0.22)]]);
const Stops = ({ of }) => of.map(([o, colour]) => <stop key={o} offset={o} stopColor={colour} />);

/** One loop, to the left (`s` 1) or the right (-1): the ribbon goes out along the top, turns over and comes back in front. */
function Loop({ kind, c, s, big = 1 }) {
  const ink = inkOf(c), id = s > 0 ? "ll" : "lr", tip = s > 0 ? 0 : 1; // (they aren't quite alike)
  const go = (x, y) => [150 - s * (x * big), 303 + (y - tip * 1.6 + (tip ? x * 0.05 : 0)) * big];
  const P = (...points) => points.map(([x, y]) => xy(go(x, y))).join(" ");
  const top = `M${P([2, -3])}C${P([16, -20], [38, -36], [58, -31])}C${P([68, -28], [71, -19], [68, -10])}`;
  const back = `${top}C${P([54, -19], [28, -15], [2, -1])}Z`;
  const front = `M${P([2, -1])}C${P([26, -16], [52, -22], [68, -10])}C${P([74, 0], [68, 12], [56, 15])}C${P([38, 18], [18, 11], [2, 5])}Z`;
  const fold = (x1, y1, x2, y2, x3, y3, w) => `M${P([x1, y1])}Q${P([x2, y2 - w], [x3, y3])}Q${P([x2, y2 + w], [x1, y1])}Z`;
  const [a, b] = [go(0, 0), go(72, 0)];
  const lace = kind === "lace-bow";
  return (
    <g {...soft}>
      <defs>
        <linearGradient id={`${id}f`} gradientUnits="userSpaceOnUse" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}><Stops of={sheen(kind, c)} /></linearGradient>
        <linearGradient id={`${id}b`} gradientUnits="userSpaceOnUse" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}><stop offset="0" stopColor={shade(c, 0.85)} /><stop offset="0.6" stopColor={shade(c, 0.5)} /><stop offset="1" stopColor={shade(c, 0.24)} /></linearGradient>
        <linearGradient id={`${id}d`} gradientUnits="userSpaceOnUse" x1="150" y1={go(0, -20)[1]} x2="150" y2={go(0, 17)[1]}><stop offset="0" stopColor="#fff" stopOpacity={kind === "velvet" ? 0.12 : 0.34} /><stop offset="0.4" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor={shade(c, 1)} stopOpacity="0.42" /></linearGradient>
      </defs>
      <path d={back} transform="translate(0.8 2.400)" fill={ink} opacity="0.16" /><path d={front} transform="translate(0.8 2.600)" fill={ink} opacity="0.2" />
      <path d={back} fill={`url(#${id}b)`} stroke={ink} strokeWidth="0.75" />
      <path d={fold(6, -5, 32, -24, 60, -25, 1.6)} fill={shade(c, 1)} opacity="0.3" />
      <path d={front} fill={`url(#${id}f)`} />
      <path d={front} fill={`url(#${id}d)`} />
      <path d={fold(3, 1, 24, -2, 50, -6, 2.4)} fill={shade(c, 0.95)} opacity="0.4" />
      <path d={fold(3, 2.500, 20, 5, 40, 6, 2)} fill={shade(c, 0.95)} opacity="0.44" />
      <path d={fold(4, 0, 22, -8, 38, -11, 1.3)} fill={shade(c, 0.95)} opacity="0.34" />
      {kind !== "velvet" && <path d={fold(12, 1.500, 34, 1.500, 60, 3, 1.900)} fill="#fff" opacity="0.5" />}
      {kind === "velvet" && <path d={`M${P([14, -9])}Q${P([44, -20], [64, -8])}`} fill="none" stroke={light(c, 0.4)} strokeOpacity="0.6" strokeWidth="1.600" />}
      {lace && <LaceEdge way={bezier(go(8, 6), go(20, 10), go(38, 17), go(56, 14))} c={c} up={s} />}
      {lace && <LaceEdge way={bezier(go(8, -5), go(26, -15), go(50, -21), go(66, -11))} c={c} up={-s} inside />}
      <path d={front} fill="none" stroke={ink} strokeWidth="0.75" />
      <path d={`M${P([6, -3.500])}C${P([28, -16], [52, -20], [66, -9])}`} fill="none" stroke="#fff" strokeOpacity={kind === "velvet" ? 0.25 : 0.7} strokeWidth="0.8" />
      {!lace && kind !== "velvet" && <path d={`M${P([8, 5.500])}C${P([20, 9.500], [38, 15.500], [55, 12.800])}`} fill="none" stroke={ink} strokeOpacity="0.4" strokeWidth="0.45" strokeDasharray="1.400 1.100" />}
    </g>
  );
}
/** A row of tiny scallops with a hole in each, on the edge of the lace ribbon. */
function LaceEdge({ way, c, up, inside = false }) {
  const at = along(way, 11), ink = shade(c, 0.75);
  return (
    <g>
      {at.slice(0, -1).map((p, i) => {
        const q = at[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, n = [(-dy / l) * up * 4.2, (dx / l) * up * 4.2], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], out = inside ? 0 : 1;
        return <g key={i}>{out > 0 && <path d={`M${xy(p)}Q${xy([m[0] - n[0] * 1.3, m[1] - n[1] * 1.3])} ${xy(q)}Z`} fill={light(c, 0.5)} stroke={ink} strokeWidth="0.4" />}<circle cx={say(m[0] - n[0] * (out ? 0.24 : -0.5))} cy={say(m[1] - n[1] * (out ? 0.24 : -0.5))} r="0.8" fill={shade(c, 0.55)} /></g>;
      })}
      <path d={curve(at)} fill="none" stroke={ink} strokeWidth="0.5" strokeDasharray="0.900 0.900" />
    </g>
  );
}
/** One end hanging down, with a turn in it where its other side shows; cut like a swallow's tail. */
function Tail({ way, w = 11, c, kind, id, cut = 5, turn = 0.45 }) {
  const ink = inkOf(c), n = way.length - 1;
  const side = (k, much) => way.map((p, i) => { const a = way[Math.max(0, i - 1)], b = way[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = i / n; const wide = (w / 2) * (0.42 + 0.58 * Math.min(1, t * 2.4)) * (1 - 0.86 * Math.exp(-(((t - turn) / 0.09) ** 2)) * much); return [p[0] + (dy / l) * wide * k, p[1] - (dx / l) * wide * k]; });
  const L = side(1, turn ? 1 : 0), Rr = side(-1, turn ? 1 : 0), end = way[n], prev = way[n - 1], dl = Math.hypot(end[0] - prev[0], end[1] - prev[1]) || 1, notch = [end[0] - ((end[0] - prev[0]) / dl) * cut, end[1] - ((end[1] - prev[1]) / dl) * cut];
  const at = turn ? Math.round(turn * n) : 0;
  const piece = (from, to) => `${curve(L.slice(from, to + 1))}${to === n ? `L${xy(notch)}` : ""}L${xy(Rr[to])}${curve([...Rr.slice(from, to + 1)].reverse(), true)}Z`;
  const pieces = at ? [[0, at, 0.42], [at, n, 0]] : [[0, n, 0]];
  return (
    <g {...soft}>
      <defs>{pieces.map(([a, b, dark], i) => <linearGradient key={i} id={`${id}${i}`} gradientUnits="userSpaceOnUse" x1={say(way[a][0])} y1={say(way[a][1])} x2={say(way[b][0])} y2={say(way[b][1])}>
        <stop offset="0" stopColor={shade(c, 0.62 - (i ? 0.1 : 0))} /><stop offset="0.3" stopColor={shade(c, dark)} /><stop offset="0.55" stopColor={kind === "velvet" ? light(shade(c, dark), 0.12) : light(shade(c, dark * 0.6), 0.45)} /><stop offset="0.75" stopColor={shade(c, dark * 0.8)} /><stop offset="1" stopColor={i || !at ? light(c, 0.12) : shade(c, 0.6)} />
      </linearGradient>)}</defs>
      <path d={piece(0, n)} transform="translate(1.300 2.200)" fill={ink} opacity="0.2" />
      {pieces.map(([a, b], i) => <g key={i}><path d={piece(a, b)} fill={`url(#${id}${i})`} stroke={ink} strokeWidth="0.7" /></g>)}
      <path d={curve(way.slice(1, at ? at : n).map(([x, y]) => [x + w * 0.1, y]))} fill="none" stroke={ink} strokeOpacity="0.32" strokeWidth="0.8" />
      {at > 0 && <path d={curve(way.slice(at + 1, n).map(([x, y]) => [x - w * 0.14, y]))} fill="none" stroke="#fff" strokeOpacity={kind === "velvet" ? 0.16 : 0.55} strokeWidth="1.100" />}
      {kind === "lace-bow" && <><path d={curve(L.slice(at + 1, n))} fill="none" stroke={shade(c, 0.6)} strokeWidth="1.500" strokeDasharray="0.1 2.300" /><path d={curve(Rr.slice(at + 1, n))} fill="none" stroke={shade(c, 0.6)} strokeWidth="1.500" strokeDasharray="0.1 2.300" /></>}
    </g>
  );
}
const S = (x0, y0, points) => { const all = [[x0, y0], ...points]; const out = []; for (let i = 0; i < all.length - 1; i++) { const a = all[i - 1] ?? all[i], b = all[i], c = all[i + 1], e = all[i + 2] ?? c; for (let k = 0; k < 5; k++) { const t = k / 5; out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + e[q]) * t ** 3))); } } out.push(all.at(-1)); return out; };

/** One part of a ribbon (or `open`: only laid round the stems, its ends hanging down: it's still to be tied). */
export function RibbonPart({ ribbon, part }) {
  const kind = ribbonById(ribbon?.id).id, c = colourOf(ribbon), ink = inkOf(c);
  const string = kind === "twine", pearls = kind === "pearls", big = kind === "velvet" ? 1.08 : kind === "tails" ? 0.94 : 1;
  if (part === "band" || part === "open") {
    const ends = part === "open" && (
      string ? <><Rope d="M158 306C166 320 184 322 186 340C187 352 178 356 181 370" c={c} /><Rope d="M143 306C136 318 119 320 116 336C114 348 123 352 120 364" c={c} /></>
      : pearls ? <><Pearls c={c} along={along(S(158, 308, [[176, 322], [186, 342], [180, 368]]), 13)} /><Pearls c={c} along={along(S(142, 308, [[126, 322], [115, 340], [121, 364]]), 12)} /></>
      : <><Tail id="or" kind={kind} c={c} way={S(158, 304, [[176, 318], [187, 340], [180, 360], [184, 384]])} turn={0.5} w={12} /><Tail id="ol" kind={kind} c={c} way={S(143, 304, [[124, 317], [114, 336], [121, 356], [115, 376]])} turn={0.48} w={12} /></>
    );
    if (string) return <g>{ends}{[295.5, 298.5, 301.5, 304.5].map((y, i) => <Rope key={y} d={`M${128.5 + (i % 2) * 0.4} ${y}C142 ${y + 4.5} 158 ${y + 4.5} ${171.5 - (i % 2) * 0.4} ${y - 0.4}`} c={c} w={2.2} />)}</g>;
    if (pearls) return <g>{ends}{[0, 1, 2].map((row) => <Pearls key={row} c={c} r={2.5} along={Array.from({ length: 10 }, (_, i) => { const t = (i + (row % 2) * 0.5) / 9.5; return [129.5 + 42 * t, 296 + row * 4.4 + Math.sin(t * Math.PI) * 3.4]; })} />)}</g>;
    const shape = "M127.500 293C141 298.500 159 298.500 172.500 293L173 309C159 315 141 315 127 309Z";
    return (
      <g {...soft}>
        {ends}
        <defs><linearGradient id="bnd" gradientUnits="userSpaceOnUse" x1="127" y1="0" x2="173" y2="0"><stop offset="0" stopColor={shade(c, 0.6)} /><stop offset="0.24" stopColor={kind === "velvet" ? light(c, 0.12) : light(c, 0.5)} /><stop offset="0.45" stopColor={c} /><stop offset="0.72" stopColor={shade(c, 0.12)} /><stop offset="1" stopColor={shade(c, 0.75)} /></linearGradient></defs>
        <path d={shape} transform="translate(0 2.600)" fill={ink} opacity="0.24" />
        <path d={shape} fill="url(#bnd)" stroke={ink} strokeWidth="0.75" />
        <path d="M129 299C142 304 158 304 171 298.500M129 304.500C142 309.500 158 309.500 171.500 303.500" fill="none" stroke={ink} strokeOpacity="0.4" strokeWidth="0.6" />
        <path d="M130 297.300C142 302.200 158 302.200 170 297M130 302.800C142 307.700 158 307.700 170 302.300" fill="none" stroke="#fff" strokeOpacity={kind === "velvet" ? 0.18 : 0.5} strokeWidth="0.8" />
        {kind === "lace-bow" && <path d="M128 293.800C141 299 159 299 172 293.800M127.600 308.200C141 314 159 314 172.600 308.200" fill="none" stroke={shade(c, 0.6)} strokeWidth="1.500" strokeDasharray="0.1 2.300" />}
      </g>
    );
  }
  if (part === "tails") {
    if (string) return <g><Rope d="M149 307C144 322 134 334 127 346C124 352 128 358 125 364" c={c} /><Rope d="M152 307C157 322 166 336 172 344C176 350 171 358 175 368" c={c} /></g>;
    if (pearls) return <g><Pearls c={c} along={along(S(149, 312, [[143, 328], [136, 344], [138, 362]]), 11)} r={2.6} /><Pearls c={c} along={along(S(152, 312, [[158, 330], [166, 350], [162, 374]]), 13)} r={2.6} /><Pearl x={138} y={367} r={4} c={c} /><Pearl x={161.5} y={380} r={4.2} c={c} /></g>;
    if (kind === "tails") return (
      <g>
        <Tail id="t3" kind={kind} c={mix(c, shade(c, 0.5), 0.3)} way={S(151, 306, [[164, 326], [180, 340], [188, 360], [200, 378]])} w={9} turn={0.6} />
        <Tail id="t4" kind={kind} c={mix(c, shade(c, 0.5), 0.3)} way={S(149, 306, [[136, 326], [120, 342], [112, 360], [100, 376]])} w={9} turn={0.55} />
        <Tail id="t1" kind={kind} c={c} way={S(148, 306, [[138, 328], [142, 350], [130, 370], [134, 395]])} w={11} turn={0.46} />
        <Tail id="t2" kind={kind} c={c} way={S(152, 306, [[164, 328], [158, 350], [172, 372], [166, 396]])} w={11} turn={0.5} />
      </g>
    );
    return <g><Tail id="t1" kind={kind} c={c} way={S(148, 306, [[138, 324], [132, 340], [120, 354], [118, 374]])} w={13 * big} turn={0.42} /><Tail id="t2" kind={kind} c={c} way={S(152, 306, [[162, 326], [166, 346], [178, 360], [180, 382]])} w={13 * big} turn={0.52} /></g>;
  }
  if (part === "left" || part === "right") {
    const s = part === "left" ? 1 : -1, x = (v) => 150 - s * v;
    if (string) return <g><Rope d={`M${x(1)} 304C${x(20)} 286 ${x(48)} 276 ${x(52)} 288C${x(55)} 300 ${x(24)} 310 ${x(1)} 305`} c={c} /><Rope d={`M${x(1)} 304C${x(16)} 292 ${x(36)} 290 ${x(38)} 298C${x(39)} 307 ${x(18)} 310 ${x(1)} 306`} c={c} /></g>;
    if (pearls) return <Pearls c={c} r={2.7} along={along([...bezier([x(3), 302], [x(20), 278], [x(52), 268], [x(56), 286]), ...bezier([x(56), 286], [x(58), 304], [x(26), 314], [x(3), 306]).slice(1)], 23)} />;
    return <Loop kind={kind} c={c} s={s} big={big} />;
  }
  // the knot
  if (string) return <g><Rope d="M145.500 300C148 304 148 307 146 310" c={c} /><Rope d="M149.800 299C152 304 152 308 150.300 311.500" c={c} /><Rope d="M154 300C156.500 304 156 307 154.500 310" c={c} /></g>;
  if (pearls) return <Pearl x={150} y={304} r={6} c={c} />;
  const knot = "M143.500 296.500C147 294 154 294 157 296.500C159.500 301 159.500 307 157 311.500C153.500 314 146.500 314 143 311.500C140.500 307 140.800 301 143.500 296.500Z";
  return (
    <g {...soft}>
      <defs><linearGradient id="knt" gradientUnits="userSpaceOnUse" x1="141" y1="294" x2="159" y2="314"><stop offset="0" stopColor={light(c, kind === "velvet" ? 0.2 : 0.6)} /><stop offset="0.45" stopColor={c} /><stop offset="1" stopColor={shade(c, 0.6)} /></linearGradient></defs>
      <path d={knot} transform="translate(0.6 2.200)" fill={ink} opacity="0.28" />
      <path d={knot} fill="url(#knt)" stroke={ink} strokeWidth="0.75" />
      <path d="M146.500 296C144.500 301 144.500 307 146.500 312M151 295.500C149.800 301 149.800 307 151 312.600M155 296.500C156.200 301 156.200 307 154.800 312" fill="none" stroke={ink} strokeOpacity="0.42" strokeWidth="0.6" />
      <path d="M148.300 296.500C146.900 301 147 306 148.300 310" fill="none" stroke="#fff" strokeOpacity={kind === "velvet" ? 0.22 : 0.75} strokeWidth="1.200" />
    </g>
  );
}
/** All of it, tied (or `open`). */
export const Ribbon = ({ ribbon, open = false }) => <g>{(open ? ["open"] : PARTS).map((part) => <RibbonPart key={part} ribbon={ribbon} part={part} />)}</g>;

/** The ribbon as it's drawn round the stems, twice, the moment it's tied (only then: this one moves as lines). */
export function RibbonFlies({ ribbon }) {
  const kind = ribbonById(ribbon?.id).id, c = colourOf(ribbon), w = kind === "twine" ? 3 : kind === "pearls" ? 5 : 11;
  const way = "M352 356C300 392 262 330 206 316 190 311 180 304 171 300 158 307 142 307 129 300 120 292 96 300 92 316 90 330 124 318 131 308 144 312 158 312 170 306 182 298 204 290 210 276";
  return (
    <g className="bq-flies" fill="none">
      <path d={way} pathLength="100" stroke={inkOf(c)} strokeWidth={w + 1.6} />
      <path d={way} pathLength="100" stroke={c} strokeWidth={w} />
      <path d={way} pathLength="100" stroke={light(c, 0.55)} strokeWidth={w * 0.28} transform="translate(-0.500 -1)" />
    </g>
  );
}

// ---------------------------------------------------------------- the card
/** The little card hanging from the ribbon on a thread (its words are drawn by the game: they need the app's own handwriting). */
export const CARD_BOX = { x: 166, y: 318, w: 74, h: 34, turn: 8 };
export const TAG_BOX = [146, 298, 100, 72];
export function Tag({ colour = "#fffaf0" }) {
  const { x, y, w, h, turn } = CARD_BOX, ink = "#8a5a4a", c = 7;
  const card = `M${x + c} ${y}H${x + w - 3}Q${x + w} ${y} ${x + w} ${y + 3}V${y + h - 3}Q${x + w} ${y + h} ${x + w - 3} ${y + h}H${x + c}L${x} ${y + h - c}V${y + c}Z`;
  return (
    <g transform={`rotate(${turn} ${x} ${y})`} {...soft}>
      <defs><linearGradient id="tag" gradientUnits="userSpaceOnUse" x1={x} y1={y} x2={x + w} y2={y + h}><stop offset="0" stopColor="#fffefb" /><stop offset="0.7" stopColor={colour} /><stop offset="1" stopColor="#f3dfcf" /></linearGradient></defs>
      <path d={card} transform="translate(1.200 2.600)" fill="#5b2a3c" opacity="0.2" />
      <path d={card} fill="url(#tag)" stroke={ink} strokeWidth="0.75" />
      <path d={`M${x + c + 1.5} ${y + 2.4}H${x + w - 2.6}V${y + h - 2.4}H${x + c + 1.5}`} fill="none" stroke="#e58aa4" strokeWidth="0.6" strokeDasharray="1.800 1.200" />
      <circle cx={x + 7} cy={y + h / 2 - 8} r="3" fill="#e9c9a0" stroke={ink} strokeWidth="0.5" />
      <circle cx={x + 7} cy={y + h / 2 - 8} r="1.500" fill="#6d4a52" />
      <path d={`M150 308C158 314 ${x + 1} ${y - 1} ${x + 7} ${y + h / 2 - 8}C${x + 3} ${y + 1} 160 ${y - 2} 151 309`} fill="none" stroke="#a9805a" strokeWidth="0.9" />
    </g>
  );
}
export function CardWords({ text }) {
  const { x, y, w, h, turn } = CARD_BOX;
  if (!text) return null;
  return (
    <text transform={`rotate(${turn} ${x} ${y})`} x={x + w / 2 + 5} y={y + h / 2 + 5} textAnchor="middle" fill="#6b2a4a" fontSize={text.length > 12 ? 10.5 : 13} data-card-text style={{ fontFamily: "var(--font-hand)", fontWeight: 700 }}>
      {text}
    </text>
  );
}
export { dot };
