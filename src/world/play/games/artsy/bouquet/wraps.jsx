import { inkOf, light, mix, shade } from "./colour.js";
import { PIVOT, SHEETS, closer, fanPoint, sheet } from "./paper.js";
import { curve, say, seeded, xy } from "./petals.jsx";

// Wrapping papers, drawn in bouquet space (300 × 400, the stems gather at the tie, 150 × 300). A wrap has a back (two sheets crossed
// behind the flowers and a thin one lining them) and a front (two flaps folded over each other, their lips turned down, and the paper's
// foot under the tie). Painted once (_solo/paint.jsx): no hooks in here.

export const WRAPS = [
  { id: "kraft", name: "kraft paper", colors: [["#d8b48c", "#b88a5e"], ["#e6cdb0", "#c49e78"], ["#c9a07a", "#9c7350"]] },
  { id: "tissue", name: "tissue", colors: [["#e9dcff", "#c9b1ee"], ["#ffdbe8", "#f6a9c7"], ["#fff3dc", "#f2d49a"], ["#d9f2ea", "#a9dcc8"]] },
  { id: "polka", name: "polka dots", colors: [["#fbe3ee", "#ffffff"], ["#e8dcff", "#ffffff"], ["#fffaf0", "#f6a9c7"], ["#5d3f78", "#f3d9ff"]] },
  { id: "lace", name: "lace", colors: [["#fffaf5", "#f6e8f0"], ["#f8eefc", "#ffffff"], ["#fff0f5", "#ffffff"]] },
  { id: "gingham", name: "gingham", colors: [["#fffaf5", "#f59ab9"], ["#fffaf5", "#b39ae6"], ["#fffaf5", "#8cc4a8"], ["#fffaf5", "#8fb3e8"]] },
  { id: "cellophane", name: "cellophane", colors: [["#ffffff", "#e9dcff"], ["#fff0f6", "#ffd1e3"], ["#f0fbff", "#cdeaf5"]] },
  { id: "news", name: "newsprint", colors: [["#f4efe4", "#e8577f"], ["#f1ece6", "#9a6cc8"], ["#efe9dc", "#6aa889"]] },
  { id: "hearts", name: "love letters", colors: [["#fff1f6", "#f59ab9"], ["#f4ecff", "#b38ad9"], ["#fffaf0", "#e8577f"]] },
];
export const wrapById = (id) => WRAPS.find((wrap) => wrap.id === id) ?? WRAPS[0];

/** A paper's tones: `c` itself, `a` its second colour, `turned` its other side (seen where it's folded back), `thin` the sheet lining it. */
export function paperOf(wrap) {
  const kind = wrapById(wrap?.id).id, [c, a] = wrapById(kind).colors[wrap?.c ?? 0] ?? wrapById(kind).colors[0];
  const night = kind === "polka" && c === "#5d3f78";
  const turned = kind === "kraft" ? light(c, 0.5) : kind === "tissue" ? mix(c, a, 0.45) : kind === "polka" ? (night ? "#8a68a8" : a === "#ffffff" ? shade(c, 0.14) : light(a, 0.45)) : kind === "lace" ? "#fffdfb" : kind === "gingham" ? light(a, 0.35) : kind === "hearts" ? light(a, 0.4) : kind === "news" ? light(a, 0.62) : a;
  const thin = kind === "kraft" ? "#fff6ea" : kind === "tissue" ? light(c, 0.35) : kind === "lace" ? mix(c, "#f3d6e2", 0.35) : kind === "gingham" ? "#fffaf5" : kind === "news" ? "#fffaf2" : night ? "#e8d3f7" : light(mix(c, a, 0.2), 0.55);
  return { kind, c, a, turned, thin, night };
}

// ---------------------------------------------------------------- what's printed on it
function Print({ kind, id, c, a, turn }) {
  const box = (w, h, inside) => <pattern id={id} width={w} height={h} patternUnits="userSpaceOnUse" patternTransform={`rotate(${turn})`}><rect width={w} height={h} fill={c} />{inside}</pattern>;
  if (kind === "polka") return box(17, 17, [[4.5, 4.5], [13, 13]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="2.9" fill={a} /><circle cx={x + 0.3} cy={y + 0.5} r="2.9" fill="none" stroke={shade(c, 0.4)} strokeOpacity="0.18" strokeWidth="0.5" /></g>));
  if (kind === "gingham") return box(15, 15, <><rect width="7.500" height="15" fill={a} opacity="0.36" /><rect width="15" height="7.500" fill={a} opacity="0.36" /><path d="M0 1.500h15M0 3.500h15M0 5.500h15M1.500 0v15M3.500 0v15M5.500 0v15" stroke="#fff" strokeWidth="0.4" opacity="0.35" /></>);
  if (kind === "hearts") return box(26, 24, <>
    <path d="M7 10.500C2.800 7.600 1.700 5.300 3 3.600c1.100-1.400 3-1 4 .6 1-1.600 2.900-2 4-.6 1.300 1.700.2 4-4 6.900Z" fill={a} />
    <path d="M4.200 4.900c.1-.7.600-1 1.200-.9" fill="none" stroke="#fff" strokeWidth="0.8" strokeLinecap="round" opacity="0.8" />
    <path d="M14 14.500h9.500v6.500H14Zm0 0 4.700 3.900 4.800-3.900" fill="#fffdf8" stroke={a} strokeWidth="0.9" strokeLinejoin="round" />
    <path d="M1.500 15.500c1.400-1.500 2.800 1.500 4.200 0s2.800 1.500 4.200 0M1.500 18.500c1.400-1.500 2.800 1.500 4.200 0" fill="none" stroke={a} strokeWidth="0.7" strokeLinecap="round" opacity="0.7" />
  </>);
  if (kind === "news") {
    const next = seeded(9), ink = "#8a7f86";
    const column = (x, y, w, n) => Array.from({ length: n }, (_, i) => <path key={`${x}${y}${i}`} d={`M${x} ${say(y + i * 2.1)}h${say(i === n - 1 ? w * 0.6 : w - next() * 1.2)}`} stroke={ink} strokeWidth="0.62" strokeDasharray="2.300 0.500 1.500 0.500 3 0.600" opacity="0.75" />);
    return box(52, 50, <>
      <path d="M3 5.500h24" stroke="#5f5560" strokeWidth="2.600" strokeDasharray="5 1 7.500 1.200 3 1" /><path d="M3 9.200h31" stroke="#7d727b" strokeWidth="1.200" strokeDasharray="3 0.700 4 0.700" />
      {column(3, 13.5, 14, 8)}{column(20, 13.5, 14, 8)}{column(37, 5, 12, 6)}{column(3, 36, 22, 6)}{column(37, 36, 12, 6)}
      <path d="M36 18.500h14v14H36Z" fill={light(a, 0.72)} stroke={ink} strokeWidth="0.4" /><path d="M43 30C38 26.700 37 24.300 38.400 22.600c1.200-1.400 3.200-1 4.600.8 1.400-1.800 3.400-2.200 4.600-.8 1.400 1.700.4 4.100-4.600 7.400Z" fill={a} />
      <path d="M28 34v14" stroke={ink} strokeWidth="0.3" opacity="0.6" />
    </>);
  }
  return null;
}
const printed = (kind) => ["polka", "gingham", "news", "hearts"].includes(kind);

// ---------------------------------------------------------------- lace: scallops with eyelets, holes one sees through
function Lace({ along, c, size = 7, up = -1 }) {
  // `along`: points of the edge; a scallop stands on each stretch between two.
  const ink = shade(c, 0.62), holes = [], bows = [];
  for (let i = 0; i < along.length - 1; i++) {
    const [a, b] = [along[i], along[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = (dy / l) * up * -1, ny = (-dx / l) * up * -1;
        bows.push(`M${xy(a)}C${xy([a[0] + nx * size * 1.25, a[1] + ny * size * 1.25])} ${xy([b[0] + nx * size * 1.25, b[1] + ny * size * 1.25])} ${xy(b)}`);
    for (const [f, r, o] of [[0.5, 0.17, 0.62], [0.24, 0.11, 0.42], [0.76, 0.11, 0.42], [0.36, 0.08, 0.86], [0.64, 0.08, 0.86]]) { const x = a[0] + dx * f + nx * size * o, y = a[1] + dy * f + ny * size * o, q = size * r; holes.push(`M${say(x - q)} ${say(y)}a${say(q)} ${say(q)} 0 1 0 ${say(q * 2)} 0a${say(q)} ${say(q)} 0 1 0 ${say(-q * 2)} 0Z`); }
  }
  const inner = along.map((p, i) => { const q = along[Math.min(along.length - 1, i + 1)], o = along[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1; return [p[0] + (dy / l) * up * size * 0.55, p[1] - (dx / l) * up * size * 0.55]; });
  const band = `${curve(along)}${curve([...inner].reverse(), true)}Z`;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={bows.join("")} transform="translate(0.8 1.8)" fill={ink} opacity="0.16" />
      <path d={bows.map((d) => `${d}Z`).join("") + holes.join("")} fillRule="evenodd" fill={light(c, 0.55)} stroke={ink} strokeWidth="0.45" />
      <path d={bows.join("")} fill="none" stroke={ink} strokeWidth="0.55" />
      <path d={band} fill={light(c, 0.5)} stroke={ink} strokeWidth="0.4" />
      <path d={curve(along)} fill="none" stroke={ink} strokeOpacity="0.8" strokeWidth="1.300" strokeDasharray="0.1 2.500" />
      <path d={curve(inner)} fill="none" stroke={ink} strokeOpacity="0.7" strokeWidth="0.500" strokeDasharray="1.200 1.200" />
    </g>
  );
}
/** `n` even steps along a line of points. */
function even(points, n) {
  const far = [0];
  for (let i = 1; i < points.length; i++) far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return Array.from({ length: n + 1 }, (_, k) => { const at = (far.at(-1) * k) / n; let i = far.findIndex((d) => d >= at); if (i < 1) i = 1; const f = (at - far[i - 1]) / (far[i] - far[i - 1] || 1); return [points[i - 1][0] + (points[i][0] - points[i - 1][0]) * f, points[i - 1][1] + (points[i][1] - points[i - 1][1]) * f]; });
}

// ---------------------------------------------------------------- the back
/** One sheet out of the tie, with its creases: every facet between two of them has its own light. */
function Sheet({ name, open, c, fill = c, clear = 0, soft = false, line = 1, dark = 0.42 }) {
  const plan = SHEETS[name], { rim, creases, heights } = sheet(plan, open), next = seeded(plan.seed + 40), ink = inkOf(c), per = (rim.length - 1) / (creases.length - 1);
  const foot = (a, r = 26) => fanPoint(a, r);
  const edge = soft ? curve(rim) : `M${rim.map(xy).join("L")}`;
  const whole = `${edge}L${xy(foot(creases.at(-1)))}L${xy(foot(creases[0]))}Z`;
  const facet = (i) => `M${xy(foot(creases[i]))}L${rim.slice(i * per, (i + 1) * per + 1).map(xy).join("L")}L${xy(foot(creases[i + 1]))}Z`;
  const id = `sh${name}`;
  const small = Array.from({ length: soft ? 22 : 9 }, () => { const i = Math.floor(next() * (rim.length - 1)), p = rim[i], down = 0.14 + next() * (soft ? 0.42 : 0.3), q = [p[0] + (PIVOT[0] - p[0]) * down + (next() - 0.5) * 12, p[1] + (PIVOT[1] - p[1]) * down]; return [p, [(p[0] + q[0]) / 2 + (next() - 0.5) * 5, (p[1] + q[1]) / 2], q]; });
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <radialGradient id={`${id}g`} gradientUnits="userSpaceOnUse" cx={PIVOT[0]} cy={PIVOT[1]} r="260">
          <stop offset="0.1" stopColor={shade(c, 0.9)} stopOpacity={dark * 1.25} />
          <stop offset="0.45" stopColor={shade(c, 0.8)} stopOpacity={dark * 0.62} />
          <stop offset="0.8" stopColor={shade(c, 0.7)} stopOpacity={dark * 0.12} />
          <stop offset="1" stopColor="#fff" stopOpacity="0.12" />
        </radialGradient>
      </defs>
      <path d={whole} transform="translate(1 2.500)" fill={shade(c, 0.9)} opacity={clear ? 0.05 : 0.18} />
      <path d={whole} fill={fill} fillOpacity={clear ? 0.26 : soft ? 0.9 : 1} />
      {creases.slice(0, -1).map((a, i) => { const up = i % 2 === 0; return <path key={i} d={facet(i)} fill={up ? "#fff" : shade(c, 0.75)} opacity={say((up ? 0.2 : 0.17) * (0.6 + next() * 0.7) * (clear ? 1.4 : 1))} />; })}
      {!clear && <path d={whole} fill={`url(#${id}g)`} />}
      {creases.slice(1, -1).map((a, i) => { const tip = rim[(i + 1) * per]; return <g key={i} fill="none"><path d={`M${xy(tip)}L${xy(foot(a, 60))}`} stroke={clear ? "#fff" : ink} strokeOpacity={clear ? 0.9 : heights[i + 1] > 0 ? 0.3 : 0.42} strokeWidth={clear ? 1.1 : soft ? 0.45 : 0.6} /><path d={`M${xy([tip[0] - 0.9, tip[1] + 1])}L${xy(foot(a - 0.4, 90))}`} stroke="#fff" strokeOpacity={soft ? 0.65 : 0.45} strokeWidth={soft ? 0.8 : 0.9} /></g>; })}
      <path d={small.map((way) => curve(way)).join("")} fill="none" stroke={clear ? "#fff" : ink} strokeOpacity={clear ? 0.75 : 0.2} strokeWidth={soft ? 0.5 : 0.55} />
      <path d={small.map((way) => curve(way.map(([x, y]) => [x - 0.8, y + 0.3]))).join("")} fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="0.6" />
      {soft && <path d={edge} transform="translate(0 3.200)" fill="none" stroke={c} strokeOpacity="0.9" strokeWidth="3.400" />}
      <path d={edge} transform="translate(0.2 1.100)" fill="none" stroke="#fff" strokeOpacity={soft ? 0.85 : 0.6} strokeWidth="1.300" />
      <path d={whole} fill="none" stroke={ink} strokeOpacity={clear ? 0.35 : 0.9} strokeWidth={say(0.75 * line)} />
    </g>
  );
}
/** Little fibres in the kraft paper. */
function Fibres({ c, d, seed = 4, n = 70 }) {
  const next = seeded(seed);
  const [x0, y0, w, h] = d;
  return <path d={Array.from({ length: n }, () => { const x = x0 + next() * w, y = y0 + next() * h, a = next() * 6.3, l = 1 + next() * 2.2; return `M${say(x)} ${say(y)}q${say(Math.cos(a) * l + 0.6)} ${say(Math.sin(a) * l)} ${say(Math.cos(a) * l * 1.8)} ${say(Math.sin(a) * l * 1.8)}`; }).join("")} fill="none" stroke={shade(c, 0.55)} strokeOpacity="0.4" strokeWidth="0.4" strokeLinecap="round" />;
}

export function WrapBack({ wrap, open = 1 }) {
  const { kind, c, a, thin } = paperOf(wrap);
  if (kind === "cellophane") return <g><Sheet open={open} name="left" c={a} clear={1} /><Sheet open={open} name="right" c={mix(c, a, 0.5)} clear={1} /><Sheet open={open} name="thin" c={a} clear={1} soft /></g>;
  const fill = (id) => (printed(kind) ? `url(#${id})` : c);
  const [l, r] = [sheet(SHEETS.left, open).rim, sheet(SHEETS.right, open).rim];
  return (
    <g>
      <defs><Print kind={kind} id="wbl" c={c} a={a} turn={-24} /><Print kind={kind} id="wbr" c={c} a={a} turn={22} /></defs>
      {kind === "lace" && <Lace along={even(l, 30)} c={c} up={1} size={8} />}
      <Sheet open={open} name="left" c={kind === "tissue" ? mix(c, a, 0.55) : kind === "kraft" ? mix(c, a, 0.3) : c} fill={kind === "tissue" ? mix(c, a, 0.55) : kind === "kraft" ? mix(c, a, 0.3) : fill("wbl")} soft={kind === "tissue"} />
      {kind === "lace" && <Lace along={even(r, 30)} c={c} up={1} size={8} />}
      <Sheet open={open} name="right" c={kind === "tissue" ? mix(c, a, 0.25) : c} fill={kind === "tissue" ? mix(c, a, 0.25) : fill("wbr")} soft={kind === "tissue"} />
      {kind === "kraft" && <Fibres c={c} d={[150 - 80 * open, 110, 160 * open, 90]} n={Math.round(60 * open)} />}
      <Sheet open={open} name="thin" c={thin} soft dark={0.5} />
    </g>
  );
}

// ---------------------------------------------------------------- the front
const [LX, LY, RX, RY] = [10, 184, 290, 184];
/** A flap from its corner over the stems to the other side of the tie; its lip, the band turned down along it, its creases. */
const FLAPS = {
  right: { lip: [[RX, RY], [262, 203], [232, 214], [204, 228], [172, 242], [134, 262]], side: [[129, 300], [171, 300], [214, 262], [256, 222], [RX, RY]], band: [[RX, RY], [279, 200], [262, 214], [236, 229], [208, 242], [176, 254], [138, 268]], folds: [[[262, 205], [166, 298]], [[232, 216], [160, 298]], [[204, 230], [153, 299]], [[246, 230], [170, 296]]] },
  left: { lip: [[LX, LY], [36, 204], [64, 214], [96, 229], [132, 243], [182, 268]], side: [[171, 300], [129, 300], [86, 262], [44, 222], [LX, LY]], band: [[LX, LY], [20, 201], [37, 216], [64, 230], [92, 244], [128, 257], [176, 273]], folds: [[[38, 205], [134, 298]], [[66, 216], [140, 298]], [[98, 231], [147, 299]], [[132, 245], [156, 299]], [[54, 232], [131, 296]]] },
};
function Flap({ side, open, c, fill, turned, clear, soft, kind }) {
  const near = (p) => closer(p, open), { lip, side: way, band, folds } = { lip: FLAPS[side].lip.map(near), side: FLAPS[side].side.map(near), band: FLAPS[side].band.map(near), folds: FLAPS[side].folds.map((fold) => fold.map(near)) }, ink = inkOf(c), id = `fl${side}`, next = seeded(side === "left" ? 21 : 22);
  const whole = `${curve(lip)}L${xy(way[0])}L${xy(way[1])}${curve(way.slice(1), true)}Z`;
  // The band is the paper's other side: turned out and down, a little uneven, its shadow on the flap.
  const low = band.map(([x, y], i) => [x + (next() - 0.5) * 1.6, y + (i && i < band.length - 1 ? (next() - 0.5) * (soft ? 5 : 2.4) : 0)]);
  const roll = `${curve(lip)}${curve([...low].reverse(), true)}Z`;
  const dark = side === "right" ? 0.24 : 0.12;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1={side === "left" ? 40 : 262} y1="196" x2="150" y2="306">
          <stop offset="0" stopColor="#fff" stopOpacity={side === "left" ? 0.3 : 0.06} />
          <stop offset="0.45" stopColor={shade(c, 0.8)} stopOpacity={dark * 0.3} />
          <stop offset="1" stopColor={shade(c, 0.9)} stopOpacity={dark * 2.1} />
        </linearGradient>
        <linearGradient id={`${id}b`} gradientUnits="userSpaceOnUse" x1="150" y1="184" x2="150" y2="272">
          <stop offset="0" stopColor={light(turned, 0.4)} />
          <stop offset="1" stopColor={shade(turned, 0.16)} />
        </linearGradient>
      </defs>
      <path d={whole} transform="translate(0.6 -2.200)" fill={shade(c, 0.9)} opacity={clear ? 0.06 : 0.2} />
      <path d={whole} fill={fill} fillOpacity={clear ? 0.34 : 1} />
      <path d={whole} fill={`url(#${id}g)`} />
      {kind === "kraft" && <Fibres c={c} d={side === "left" ? [150 - 62 * open, 236, 54 * open, 42] : [160, 236, 54 * open, 42]} seed={side === "left" ? 6 : 7} n={26} />}
      {folds.map(([p, q], i) => { const m = [(p[0] + q[0]) / 2 + (next() - 0.5) * 6, (p[1] + q[1]) / 2 + (next() - 0.5) * 6]; const wide = 7 + next() * 5, dir = side === "left" ? 1 : -1; return (
        <g key={i}>
          <path d={`M${xy(p)}Q${xy(m)} ${xy(q)}Q${xy([m[0] + wide * 0.5 * dir, m[1] - wide * 0.4])} ${xy([p[0] + wide * dir, p[1] + 3])}Z`} fill={i % 2 ? "#fff" : shade(c, 0.8)} opacity={i % 2 ? 0.24 : 0.16} />
          <path d={`M${xy(p)}Q${xy(m)} ${xy(q)}`} fill="none" stroke={clear ? "#fff" : ink} strokeOpacity={clear ? 0.95 : 0.4} strokeWidth={clear ? 1.6 : 0.55} />
          <path d={`M${xy([p[0] - 1.1, p[1] + 1])}Q${xy([m[0] - 1.1, m[1]])} ${xy(q)}`} fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="0.8" />
        </g>
      ); })}
      <path d={whole} fill="none" stroke={ink} strokeOpacity={clear ? 0.4 : 0.92} strokeWidth="0.75" />
      <path d={roll} transform="translate(0.6 2.600)" fill={shade(c, 0.95)} opacity={clear ? 0.08 : 0.24} />
      <path d={roll} fill={`url(#${id}b)`} fillOpacity={clear ? 0.5 : 1} />
      <path d={curve(lip.map(([x, y]) => [x + (side === "left" ? 0.5 : -0.5), y + 1.5]))} fill="none" stroke="#fff" strokeOpacity="0.85" strokeWidth="1.300" />
      {folds.map(([p], i) => <path key={`r${i}`} d={`M${xy([p[0], p[1] + 1])}l${side === "left" ? 2 : -2} 9`} stroke={ink} strokeOpacity="0.28" strokeWidth="0.5" />)}
      <path d={roll} fill="none" stroke={ink} strokeOpacity={clear ? 0.45 : 0.92} strokeWidth="0.7" />
      {kind === "lace" && <Lace along={even(low, 16)} c={c} up={1} size={7} />}
    </g>
  );
}
/** Under the tie the paper opens again: a short pleated skirt. */
function Foot({ c, fill, thin, clear }) {
  const next = seeded(33), n = 9, ink = inkOf(c);
  const top = Array.from({ length: n + 1 }, (_, i) => [130 + (40 * i) / n, 301]);
  const low = Array.from({ length: n + 1 }, (_, i) => [103 + (94 * i) / n + (i && i < n ? (next() - 0.5) * 3 : 0), 390 + (i % 2 ? 3.5 : -1.5) + (next() - 0.5) * 2 - Math.abs(i - n / 2) * 0.9]);
  const bow = (i) => [(top[i][0] * 0.62 + low[i][0] * 0.38), 338];
  const side = (i) => `Q${xy(bow(i))} ${xy(low[i])}`;
  const whole = `M${xy(top[0])}${side(0)}L${low.slice(1).map(xy).join("L")}Q${xy(bow(n))} ${xy(top[n])}Z`;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs><linearGradient id="ftg" gradientUnits="userSpaceOnUse" x1="150" y1="300" x2="150" y2="392"><stop offset="0" stopColor={shade(c, 0.9)} stopOpacity="0.42" /><stop offset="0.4" stopColor={shade(c, 0.8)} stopOpacity="0.06" /><stop offset="1" stopColor="#fff" stopOpacity="0.14" /></linearGradient></defs>
      <path d={whole} transform="translate(150 301) scale(1.04 1.035) translate(-150 -301)" fill={thin} stroke={inkOf(thin)} strokeOpacity="0.7" strokeWidth="0.6" fillOpacity={clear ? 0.4 : 1} />
      <path d={whole} fill={fill} fillOpacity={clear ? 0.34 : 1} />
      {low.slice(0, -1).map((p, i) => <path key={i} d={`M${xy(top[i])}Q${xy(bow(i))} ${xy(p)}L${xy(low[i + 1])}Q${xy(bow(i + 1))} ${xy(top[i + 1])}Z`} fill={i % 2 ? shade(c, 0.8) : "#fff"} opacity={i % 2 ? 0.12 + (i / n) * 0.16 : 0.24 - (i / n) * 0.16} />)}
      <path d={whole} fill="url(#ftg)" />
      <path d={low.slice(1, -1).map((p, i) => `M${xy(top[i + 1])}Q${xy(bow(i + 1))} ${xy(p)}`).join("")} fill="none" stroke={clear ? "#fff" : ink} strokeOpacity={clear ? 0.9 : 0.42} strokeWidth={clear ? 1.1 : 0.55} />
      <path d={whole} fill="none" stroke={ink} strokeOpacity={clear ? 0.4 : 0.92} strokeWidth="0.75" />
    </g>
  );
}

export function WrapFront({ wrap, open = 1 }) {
  const { kind, c, a, turned, thin } = paperOf(wrap);
  const clear = kind === "cellophane", own = kind === "tissue" ? mix(c, a, 0.18) : clear ? mix(c, a, 0.4) : c;
  const fill = (id) => (printed(kind) ? `url(#${id})` : own);
  const lip = (side) => FLAPS[side].lip.map((p) => closer(p, open)), lips = `${curve(lip("left"))}L150 300${curve([...lip("right")].reverse(), true)}L${closer([292, 150], open).map(say).join(" ")}H${say(closer([8, 150], open)[0])}Z`;
  return (
    <g>
      <defs>
        <Print kind={kind} id="wfl" c={c} a={a} turn={-38} /><Print kind={kind} id="wfr" c={c} a={a} turn={38} /><Print kind={kind} id="wff" c={c} a={a} turn={4} />
        <linearGradient id="deep" gradientUnits="userSpaceOnUse" x1="150" y1="198" x2="150" y2="262"><stop offset="0" stopColor="#3b1f3d" stopOpacity="0" /><stop offset="1" stopColor="#3b1f3d" stopOpacity={clear ? 0.1 : 0.4} /></linearGradient>
      </defs>
      {/* (the shadow inside, where the stems go down into the paper) */}
      <path d={lips} fill="url(#deep)" />
      <Foot c={own} fill={fill("wff")} thin={clear ? a : thin} clear={clear} />
      <Flap open={open} side="right" c={own} fill={fill("wfr")} turned={turned} clear={clear} soft={kind === "tissue"} kind={kind} />
      <Flap open={open} side="left" c={own} fill={fill("wfl")} turned={turned} clear={clear} soft={kind === "tissue"} kind={kind} />
    </g>
  );
}


