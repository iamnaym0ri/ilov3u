// Greenery and the extras: eucalyptus with its waxy coat, a fern, a branch of leaves, a felt heart, pearls on wire, a butterfly, a
// folded star. `look`: which of its drawings.
import { inkOf, light, mix, shade } from "./colour.js";
import { Leaf, Twig } from "./leaves.jsx";
import { Pearl } from "./ribbons.jsx";
import { curve, loop, say, seeded, xy } from "./petals.jsx";

/** Where one is along a way of points, and which way it goes there (degrees, 0 is up). */
function along(points, t) {
  const k = Math.min(0.9999, Math.max(0, t)) * (points.length - 1), i = Math.floor(k), f = k - i, p = (j) => points[Math.max(0, Math.min(points.length - 1, j))];
  const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)], of = (n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * f + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * f * f + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * f ** 3);
  const go = (n) => 0.5 * (c[n] - a[n] + 2 * (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * f + 3 * (3 * b[n] - a[n] - 3 * c[n] + d[n]) * f * f);
  return { x: of(0), y: of(1), a: (Math.atan2(go(0), -go(1)) * 180) / Math.PI };
}

// ---------------------------------------------------------------- eucalyptus
// Round leaves in pairs up an arching reddish twig, smaller to the tip; a pale waxy coat, some of them seen from the edge.
export function Eucalyptus({ c, look = 0 }) {
  const m = look ? -1 : 1, next = seeded(5 + look), way = [[0, 26], [-1 * m, 8], [2 * m, -12], [9 * m, -30], [18 * m, -44]], wood = "#a88474";
  const pairs = Array.from({ length: 9 }, (_, i) => { const t = 0.1 + i * 0.102, p = along(way, t), s = 1 - i * 0.075; return [-1, 1].map((side) => ({ p, s, side, i, flat: next(), tone: next() })); }).flat();
  const blade = ({ p, s, side, i, flat, tone }) => { const thin = flat < 0.22 ? 0.42 : flat < 0.45 ? 0.7 : 0.94, long = 14.5 * s; return <Leaf key={`${i}${side}`} at={[p.x, p.y]} a={p.a + side * (68 - i * 3) + (tone - 0.5) * 16} len={long} wid={(long / 2) * thin} shape="round" c={mix(c, shade(c, 0.5), tone * 0.32)} bend={side * 8} veins={3} stalk={1.4 * s} bloom={0.14 + tone * 0.18} turn={side * (1 - thin) * 0.8} />; };
  return (
    <g>
      {pairs.filter((one) => (one.i + (one.side > 0 ? 1 : 0)) % 2).map(blade)}
      <Twig way={way} w={1.5} c={wood} />
      {pairs.filter((one) => !((one.i + (one.side > 0 ? 1 : 0)) % 2)).map(blade)}
      <Leaf at={[18 * m, -44]} a={m * 30} len={5.5} wid={1.9} c={mix(c, "#d9a7a0", 0.25)} veins={0} /><Leaf at={[18 * m, -44]} a={m * 74} len={4.5} wid={1.5} c={mix(c, "#d9a7a0", 0.35)} veins={0} />
    </g>
  );
}

// ---------------------------------------------------------------- fern
// A bent rib with fifteen pairs of small lobed leaves, longest a third of the way up; the youngest tip is still a little rolled in.
export function Fern({ c, look = 0 }) {
  const frond = (way, size, n, key, tone) => {
    const rows = Array.from({ length: n }, (_, i) => { const t = 0.12 + (0.86 * i) / n, p = along(way, t), len = size * Math.sin(Math.PI * (0.2 + 0.8 * t) ** 0.8) ** 0.75 * (1 - t * 0.2) + 1.4; return { t, p, len, i }; });
    return (
      <g key={key}>
        {rows.map(({ t, p, len, i }) => [-1, 1].map((side) => <Leaf key={`${i}${side}`} at={[p.x, p.y]} a={p.a + side * (76 - t * 34)} len={len} wid={Math.max(0.8, len * 0.135)} shape="lance" teeth={len > 5 ? [6, 0.24] : null} c={mix(tone, light(tone, 0.4), t * 0.6 + (side < 0 ? 0.1 : 0))} bend={-side * 22} veins={0} line={0.86} shadow={0.7} />))}
        <Twig way={way} w={0.9} c="#7d9a58" />
      </g>
    );
  };
  const curl = ([x, y], m) => <g fill="none" strokeLinecap="round"><path d={`M${x} ${y}c${2 * m} -4 ${7 * m} -4 ${7 * m} 0c0 3 ${-4 * m} 3.500 ${-4.4 * m} 0.800c0-1.400 ${1.800 * m}-1.600 ${2 * m}-0.400`} stroke={inkOf(c)} strokeWidth="2.400" /><path d={`M${x} ${y}c${2 * m} -4 ${7 * m} -4 ${7 * m} 0c0 3 ${-4 * m} 3.500 ${-4.4 * m} 0.800c0-1.400 ${1.800 * m}-1.600 ${2 * m}-0.400`} stroke={light(c, 0.2)} strokeWidth="1.500" /></g>;
  return look
    ? <g>{frond([[0, 26], [6, 8], [14, -8], [24, -20]], 12.5, 11, "a", shade(c, 0.12))}{frond([[0, 26], [-2, 6], [-6, -16], [-15, -40]], 16.5, 14, "b", c)}</g>
    : <g>{frond([[0, 26], [-1, 6], [2, -18], [10, -42]], 18, 15, "a", c)}<Twig way={[[0, 24], [-6, 8], [-13, -6]]} w={1.2} c="#7d9a58" />{curl([-13, -6], -1)}</g>;
}

// ---------------------------------------------------------------- a branch of leaves
// Firm glossy leaves, one left, one right, light where they arch towards the window; look 1 is the narrower olive, with two olives.
export function Leaves({ c, look = 0 }) {
  const way = look ? [[0, 26], [2, 8], [-1, -14], [-9, -38]] : [[0, 26], [-2, 10], [1, -8], [8, -28]], n = look ? 11 : 7;
  const all = Array.from({ length: n }, (_, i) => { const t = 0.1 + (0.84 * i) / n, side = i % 2 ? 1 : -1, p = along(way, t), s = 1 - t * 0.36; return look
    ? <Leaf key={i} at={[p.x, p.y]} a={p.a + side * (50 - t * 12)} len={21 * s} wid={3.3 * s} shape="lance" c={i % 3 === 1 ? mix(c, "#dfe6d2", 0.45) : c} bend={-side * 14} veins={0} stalk={1.4} bloom={0.1} />
    : <Leaf key={i} at={[p.x, p.y]} a={p.a + side * (58 - t * 14)} len={27 * s} wid={8.2 * s} shape="oval" c={mix(c, light(c, 0.3), t * 0.7)} bend={-side * 26} veins={6} stalk={2.4} turn={side * 0.2} />; });
  const end = along(way, 1);
  return (
    <g>
      {all.filter((_, i) => i % 2)}
      <Twig way={way} w={1.6} c="#94805c" />
      {all.filter((_, i) => i % 2 === 0)}
      <Leaf at={[end.x, end.y]} a={end.a} len={look ? 14 : 18} wid={look ? 2.4 : 5.2} shape={look ? "lance" : "oval"} c={light(c, 0.24)} bend={look ? -10 : 14} veins={look ? 0 : 5} />
      {look > 0 && [[6.5, 4], [-7.5, -7]].map(([x, y]) => <g key={x}><Twig way={[[x * 0.1, y - 3], [x, y - 3]]} w={0.7} c="#94805c" /><ellipse cx={x} cy={y} rx="2.900" ry="3.700" fill="#6b5a7c" stroke={inkOf("#6b5a7c")} strokeWidth="0.45" /><path d={`M${x - 1.2} ${y - 1.6}q0.500-0.900 1.300-1`} fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="0.8" strokeLinecap="round" /></g>)}
    </g>
  );
}

/** The wooden stick a pick is on: grain, its light side, its shadow. */
const Stick = ({ from = 0, to = 30 }) => <g strokeLinecap="round"><path d={`M0 ${from}V${to}`} stroke={inkOf("#d3aa70")} strokeWidth="3.200" /><path d={`M0 ${from}V${to}`} stroke="#d3aa70" strokeWidth="2.300" /><path d={`M-0.550 ${from}V${to}`} stroke="#f0d3a2" strokeWidth="0.7" /><path d={`M0.500 ${from + 4}v5M0.200 ${from + 11}v6`} stroke="#9a743f" strokeOpacity="0.6" strokeWidth="0.35" /></g>;

// ---------------------------------------------------------------- a felt heart
// Two layers of felt, stuffed, sewn together with a blanket stitch; fine hairs at its edge.
export function HeartPick({ c, look = 0 }) {
  const next = seeded(3), ink = inkOf(c), thread = mix(light(c, 0.75), "#fffaf5", 0.4);
  const heart = Array.from({ length: 40 }, (_, i) => { const a = (i * Math.PI) / 20; return [16 * Math.sin(a) ** 3 * 1.08, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 1.04 - 4]; });
  const inner = heart.map(([x, y]) => [x * 0.86, (y + 5) * 0.86 - 5]), d = loop(heart);
  const hairs = Array.from({ length: 90 }, () => { const i = Math.floor(next() * 40), [x, y] = heart[i], l = Math.hypot(x, y + 5) || 1, s = next.by(1.2), out = 0.25 + next() * 0.4; return `M${say(x + s)} ${say(y + next.by(1))}l${say((x / l) * out + next.by(0.4))} ${say(((y + 5) / l) * out + next.by(0.4))}`; }).join("");
  const nap = Array.from({ length: 80 }, () => { const x = next.by(13), y = -6 + next.by(13), a = next() * 6.3; return [x, y, a]; }).filter(([x, y]) => Math.abs(x) * 0.95 + Math.max(0, y + 3) * 1.15 < 13 && y > -15).map(([x, y, a]) => `M${say(x)} ${say(y)}q${say(Math.cos(a))} ${say(Math.sin(a))} ${say(Math.cos(a) * 1.4 + 0.5)} ${say(Math.sin(a) * 1.7)}`).join("");
  return (
    <g transform={look ? "rotate(9 0 26)" : "rotate(-5 0 26)"} strokeLinejoin="round" strokeLinecap="round">
      <Stick from={8} />
      <path d={d} transform="translate(1.300 2.400)" fill={ink} opacity="0.2" />
      <path d={d} transform="translate(0.9 1.100)" fill={shade(c, 0.6)} stroke={ink} strokeWidth="0.5" />
      <defs><radialGradient id="felt" gradientUnits="userSpaceOnUse" cx="-6" cy="-12" r="27"><stop offset="0" stopColor={light(c, 0.34)} /><stop offset="0.5" stopColor={c} /><stop offset="1" stopColor={shade(c, 0.5)} /></radialGradient></defs>
      <path d={d} fill="url(#felt)" /><path d={hairs} fill="none" stroke={c} strokeWidth="0.35" /><path d={nap} fill="none" stroke={light(c, 0.55)} strokeOpacity="0.5" strokeWidth="0.35" />
      <path d={d} fill="none" stroke={ink} strokeOpacity="0.85" strokeWidth="0.5" />
      <path d={loop(inner)} fill="none" stroke={shade(c, 0.8)} strokeOpacity="0.35" strokeWidth="1.300" /><path d={loop(inner)} fill="none" stroke={thread} strokeWidth="0.75" />
      <path d={heart.filter((_, i) => i % 2 === 0).map((p, i) => { const q = inner[i * 2]; return `M${xy(p)}L${xy(q)}`; }).join("")} stroke={thread} strokeWidth="0.75" />
      <path d="M-9.500-13.500C-8-16.500-4.500-16.800-2.800-14.800" fill="none" stroke="#fff" strokeOpacity="0.4" strokeWidth="2.200" />
    </g>
  );
}

// ---------------------------------------------------------------- pearls on wire
export function PearlSpray({ c, look = 0 }) {
  const m = look ? -1 : 1, gold = "#d9b36b", ends = [[0, -40, 3.4], [-10, -33, 2.8], [10, -31, 3], [-17, -21, 2.5], [18, -18, 2.7], [-5, -22, 3.3], [6, -18, 2.6], [-11, -8, 2.8], [13, -5, 2.4], [1, -8, 2.9]].map(([x, y, r]) => [x * m, y, r]);
  const wires = ends.map(([x, y], i) => curve([[0, 24], [x * 0.12, 12 - (i % 3) * 3], [x * 0.7, y * 0.55 + 4], [x, y]])).join("");
  return (
    <g strokeLinecap="round">
      <path d={wires} fill="none" stroke={inkOf(gold)} strokeWidth="1.150" /><path d={wires} fill="none" stroke={light(gold, 0.35)} strokeWidth="0.6" />
      <path d={Array.from({ length: 7 }, (_, i) => `M-1.500 ${10 + i * 1.7}l3-0.900`).join("")} stroke={inkOf(gold)} strokeWidth="1.700" /><path d={Array.from({ length: 7 }, (_, i) => `M-1.500 ${10 + i * 1.7}l3-0.900`).join("")} stroke={light(gold, 0.3)} strokeWidth="1" />
      {ends.map(([x, y, r], i) => <g key={i}><path d={`M${say(x - r * 0.55)} ${say(y + r * 0.95)}q${say(r * 0.55)} ${say(r * 0.6)} ${say(r * 1.1)} 0`} fill="none" stroke={gold} strokeWidth="1.100" /><Pearl x={x} y={y} r={r * 1.12} c={c} /></g>)}
    </g>
  );
}

// ---------------------------------------------------------------- butterfly
// Four veined wings with a dark border and pale spots in it, a furry body, feelers with knobs; it sits on a wire.
export function Butterfly({ c, look = 0 }) {
  const edge = mix(shade(c, 1), "#4a2f5c", 0.35), ink = inkOf(edge), pale = light(c, 0.6);
  const fore = [[1, -2], [5, -12], [13, -21], [20, -23.5], [23.5, -20.5], [23, -14], [19.5, -7.5], [13, -2.5], [6, 0]], hind = [[1, 0], [7, -1], [14, 0], [19, 4.5], [18.5, 11], [13.5, 15.5], [9.5, 14], [6, 10], [2.5, 5]];
  const small = (wing, k, to) => wing.map(([x, y]) => [to[0] + (x - to[0]) * k, to[1] + (y - to[1]) * k]);
  const wing = (points, id, to, heart) => {
    const d = loop(points), rim = points.slice(2, -2), veins = points.slice(1, -1).map((p, i) => `M${xy(to)}Q${xy([(to[0] + p[0]) / 2 + (i % 2 ? 0.8 : -0.8), (to[1] + p[1]) / 2 - 1])} ${xy([to[0] + (p[0] - to[0]) * 0.95, to[1] + (p[1] - to[1]) * 0.95])}`).join("");
    return (
      <g>
        <defs><radialGradient id={id} gradientUnits="userSpaceOnUse" cx={to[0]} cy={to[1]} r="25"><stop offset="0" stopColor={shade(c, 0.45)} /><stop offset="0.35" stopColor={c} /><stop offset="0.75" stopColor={pale} /><stop offset="1" stopColor={c} /></radialGradient></defs>
        <path d={d} transform="translate(0.8 1.800)" fill={ink} opacity="0.2" /><path d={d} fill={edge} />
        <path d={loop(small(points, 0.83, to))} fill={`url(#${id})`} />
        <path d={veins} fill="none" stroke={ink} strokeOpacity="0.6" strokeWidth="0.45" />
        <path d={loop(heart)} fill="#fff" opacity="0.35" /><path d={loop(heart)} fill="none" stroke={ink} strokeOpacity="0.45" strokeWidth="0.35" />
        {rim.map(([x, y], i) => <circle key={i} cx={say(to[0] + (x - to[0]) * 0.915)} cy={say(to[1] + (y - to[1]) * 0.915)} r="0.850" fill="#fffaf5" />)}
        <path d={d} fill="none" stroke={ink} strokeWidth="0.5" />
      </g>
    );
  };
  const side = (id) => <>{wing(hind, `${id}h`, [1.5, 2], [[5, 3], [9, 2.5], [12, 5], [10.5, 8.5], [6.5, 7]])}{wing(fore, `${id}f`, [1.5, -2], [[7, -7], [11, -13], [14.5, -14], [13.5, -9], [9.5, -5.5]])}</>;
  const wire = "M0 6C-2 14 1.500 20 0 30", body = "#6b4a5e";
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={wire} fill="none" stroke="#8b8492" strokeWidth="1.300" /><path d={wire} fill="none" stroke="#d9d5de" strokeWidth="0.55" />
      <g transform={look ? "rotate(-20)" : "rotate(12)"}>
        <g transform={`scale(${look ? -0.62 : -0.86} 1)`}>{side("bl")}</g>
        <g>{side("br")}</g>
        <path d="M-0.500-9C-2.500-14-5-17-8-18.500M0.500-9C2.500-14 5-17 8-18.500" fill="none" stroke={inkOf(body)} strokeWidth="0.6" /><circle cx="-8.200" cy="-18.600" r="0.950" fill={inkOf(body)} /><circle cx="8.200" cy="-18.600" r="0.950" fill={inkOf(body)} />
        <path d="M0-9.800C1.900-9.800 2-7.600 1.500-6.600C2.500-4.500 2.300-1 1.500 1.500C1.700 5 0.900 8.500 0 10.500C-0.900 8.500-1.700 5-1.500 1.500C-2.300-1-2.500-4.500-1.500-6.600C-2-7.600-1.900-9.800 0-9.800Z" fill={body} stroke={inkOf(body)} strokeWidth="0.5" />
        <path d="M-1.300 2.500h2.600M-1.200 4.600h2.400M-0.900 6.700h1.800" stroke={light(body, 0.45)} strokeWidth="0.5" /><path d="M-0.800-6V0" stroke={light(body, 0.55)} strokeWidth="0.7" />
      </g>
    </g>
  );
}

// ---------------------------------------------------------------- a folded paper star
export function StarPick({ c, look = 0 }) {
  const ink = inkOf(c), p = (i, r) => { const a = (i * Math.PI) / 5 - Math.PI / 2; return [Math.cos(a) * r, Math.sin(a) * r - 5]; }, tip = (i) => p(i, i % 2 ? 8.6 : 19);
  const d = `M${Array.from({ length: 10 }, (_, i) => xy(tip(i))).join("L")}Z`;
  return (
    <g transform={look ? "rotate(11 0 26)" : "rotate(-6 0 26)"} strokeLinejoin="round" strokeLinecap="round">
      <Stick from={6} />
      <path d={d} transform="translate(1.200 2.400)" fill={ink} opacity="0.22" />
      {Array.from({ length: 10 }, (_, i) => { const a = ((i + 0.5) * Math.PI) / 5 - Math.PI / 2, hit = Math.cos(a + Math.PI * 0.75 - (i % 2 ? 0.5 : -0.5)); return <path key={i} d={`M0-5L${xy(tip(i))}L${xy(tip((i + 1) % 10))}Z`} fill={hit > 0 ? light(c, 0.12 + hit * 0.42) : shade(c, -hit * 0.5)} stroke={ink} strokeOpacity="0.55" strokeWidth="0.35" />; })}
      <path d={Array.from({ length: 5 }, (_, i) => `M0-5L${xy(p(i * 2, 17.6))}`).join("")} stroke="#fff" strokeOpacity="0.55" strokeWidth="0.6" />
      <path d={`M${Array.from({ length: 10 }, (_, i) => { const [x, y] = tip(i); return xy([x * 0.82, (y + 5) * 0.82 - 5]); }).join("L")}Z`} fill="none" stroke={light(c, 0.7)} strokeWidth="0.55" strokeDasharray="0.100 1.500" />
      <path d={d} fill="none" stroke={ink} strokeWidth="0.55" />
    </g>
  );
}
