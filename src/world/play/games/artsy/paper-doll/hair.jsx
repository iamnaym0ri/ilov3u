import { mix } from "./colour.js";
import { HAIR_COLOURS, Lock, chance, flip, gleam, hairTones, n1, own, ribbon, through } from "./strands.jsx";

// Hairstyles, drawn for this game out of locks (strands.jsx). A hairdo's parts, each a drawing of (tones, ties):
//   back    behind her body: the lengths
//   locks   in front, falling over her shoulders, under the fringe
//   front   the crown and the fringe
//   tails   what swings on its own: [{ at: [x, y] where it's tied, front?: true (before her body), draw }]
export { HAIR_COLOURS, hairTones };

const TOP = [121.5, 47.5]; // the crown, where every strand starts

// ---------------------------------------------------------------- the crown and the fringe
const CAP_DOWN = "M121 45.500C99 44.800 80.500 59.500 78 84 77.200 93 77.600 102 79 110L87 104C87.600 97 88.600 91 90.500 85 98 80 110 77.500 121 77.500 132 77.500 143.500 80 150 85 152 91 152.900 97 153.400 104L161.200 110C162.600 102 162.900 93 162 84 159.600 59.500 143 44.800 121 45.500Z";
/**
 * Fringes: `from`: where the parting is; `tips`: its locks, from left to right: [x, y of the tip, half its width, how far the tip
 * swings sideways, 1: it lies on top].
 */
const FRINGES = {
  blunt: { k: 8, end: 0.5, tips: [[85.500, 112, 4.800, 0.500, 0], [90.500, 93, 4.800, -0.500, 1], [98, 87.200, 5.600, 0.500, 0], [105.500, 86, 5.400, 0.600, 1], [113.200, 86.800, 5.600, 0, 0], [121, 85.800, 5.600, 0.400, 1], [128.800, 86.800, 5.600, 0, 0], [136.300, 86, 5.400, -0.600, 1], [144, 87.200, 5.600, -0.500, 0], [151, 93, 4.800, 0.500, 1], [155.400, 112, 4.800, -0.500, 0]] },
  wispy: { k: 1.5, tips: [[86, 119, 5.800, 2.500, 0], [88.500, 99, 6.200, -5, 1], [97.500, 88, 6.800, -6.500, 0], [106.500, 90.500, 5.800, 5.500, 1], [111.500, 86, 7, -6, 0], [122, 91.500, 6.600, 5, 1], [128.500, 86.500, 6.600, -5, 0], [138.500, 90.500, 6.600, 5.500, 1], [149, 90, 6.400, 6, 0], [153, 100, 5.800, 5, 1], [154.500, 119, 5.600, -2.500, 0]] },
  side: { k: 1.6, from: [139, 48], tips: [[85.500, 121, 6, 2.500, 0], [86.800, 105, 6.600, -4.500, 1], [92.500, 96, 7.400, -7.500, 0], [99, 91, 7.600, -9, 1], [108, 87.500, 7.600, -9, 0], [118, 84, 7, -8, 1], [128, 80, 6.200, -6, 0], [148.500, 84.500, 6, 6, 0], [153, 97, 6, 5, 1], [154.800, 118, 5.600, -2.500, 0]] },
  short: { k: 1.45, from: [128, 47.500], tips: [[84.200, 111, 5.200, -2, 0], [87.500, 94, 6, -6, 1], [95, 88.500, 6, -6.500, 0], [101.500, 83, 5.800, -7, 1], [110.500, 86.500, 6, -6, 0], [118, 81, 5.600, -6, 1], [126, 85, 5.800, -5, 0], [138.500, 81, 5.600, 6, 1], [147, 86, 6, 6.500, 0], [153, 94, 5.800, 5.500, 1], [156, 111, 5.200, 2, 0]] },
  parted: { k: 1.7, from: [121.500, 46.800], tips: [[85, 124, 5.800, 2.500, 0], [85.800, 109, 6.600, -4.500, 1], [88.500, 98.500, 7.200, -8, 0], [93.500, 90, 7.400, -10, 1], [101.500, 82, 7, -11, 0], [141.500, 81.500, 7, 11, 0], [149, 89.500, 7.400, 10, 1], [153.500, 98.500, 7, 8, 0], [155.400, 109, 6.400, 4.500, 1], [155.600, 124, 5.600, -2.500, 0]] },
};
/** A point of the skull seen from the front: `a` across it (-1 … 1), `u` down it (0 the crown, 1 the hairline). */
const skull = (a, u, from = TOP) => {
  const to = [121 + a * 41, 78 + 24 * a * a], q = (u * Math.PI) / 2;
  return [from[0] + (to[0] - from[0]) * Math.sin(q) ** 0.9, from[1] - 1 + (to[1] - from[1]) * (1 - Math.cos(q)) ** 0.92];
};
const CAP_UP = "M121 45.500C99 44.800 80.500 59.500 78.200 82 78 88 79 93 81.500 95.500L87 92C87.800 89 88.800 87 90.500 84.500 98 80 110 77.500 121 77.500 132 77.500 143.500 80 150 84.500 151.800 87 152.700 89 153.400 92L158.600 95.500C161.200 93 162.200 88 162 82 159.600 59.500 143 44.800 121 45.500Z";
/** The skull's hair with a fringe. `up`: the rest is tied up, her ears show. */
export function Crown({ t, fringe = "blunt", seed = 3, name = "f", up = false }) {
  const CAP = up ? CAP_UP : CAP_DOWN;
  const { tips, from = TOP, k, end = 0 } = FRINGES[fringe], next = chance(seed * 97);
  // The roots: fine strands from the parting over the skull, and the ring of light round it.
  let dark = "", bright = "", ring = "";
  for (let i = 0; i < 58; i++) {
    const a = -1 + (2 * (i + next() * 0.8)) / 58, u0 = 0.06 + next() * 0.2, u1 = 0.75 + next() * 0.25;
    const line = through(Array.from({ length: 6 }, (_, s) => skull(a, u0 + ((u1 - u0) * s) / 5, from)));
    if (i % 3 === 1) bright += line; else dark += line;
  }
  for (let i = 0; i < 74; i++) {
    // (It fades towards the parting and the sides, and breaks once.)
    const a = -0.9 + (1.8 * i) / 73, part = (from[0] - 121) / 41, near = Math.min(1, Math.abs(a - part) / 0.16, Math.abs(a - 0.52) / 0.05, (0.94 - Math.abs(a)) / 0.2);
    if (near < 0.25) continue;
    const wave = Math.sin(i * 0.9 + seed) * 0.5 + Math.sin(i * 2.3) * 0.5, long = (0.07 + 0.035 * wave + next() * 0.04) * near, mid = 0.56 - 0.07 * a * a;
    ring += gleam((u) => skull(a, u, from), next, 1, mid - long, mid + long, 0.55 * near);
  }
  const part = (from[0] - 121) / 41, arch = (a0, a1) => through(Array.from({ length: 6 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 5; return skull(a, 0.56 - 0.07 * a * a, from); }));
  const halo = arch(-0.74, part - 0.2) + arch(part + 0.2, 0.74);
  const order = [...tips.keys()].filter((i) => !(up && (i === 0 || i === tips.length - 1))).sort((a, b) => tips[a][4] - tips[b][4]);
  return (
    <g>
      <defs>
        <radialGradient id={`${name}cap`} gradientUnits="userSpaceOnUse" cx={from[0] - 6} cy="42" r="62">
          <stop offset="0" stopColor={t.shade} /><stop offset="0.2" stopColor={t.base} /><stop offset="0.42" stopColor={t.lit} /><stop offset="0.62" stopColor={t.base} /><stop offset="1" stopColor={t.shade} />
        </radialGradient>
        <linearGradient id={`${name}side`} gradientUnits="userSpaceOnUse" x1="77" y1="0" x2="163" y2="0"><stop offset="0" stopColor={t.deep} stopOpacity="0.45" /><stop offset="0.2" stopColor={t.deep} stopOpacity="0" /><stop offset="0.7" stopColor={t.deep} stopOpacity="0" /><stop offset="1" stopColor={t.deep} stopOpacity="0.65" /></linearGradient>
      </defs>
      <path d={CAP} transform="translate(0.300 1.600)" fill={t.deep} opacity="0.3" />
      <path d={CAP} fill={`url(#${name}cap)`} />
      <path d={CAP} fill={`url(#${name}side)`} />
      <defs><clipPath id={`${name}in`}><path d={CAP} /></clipPath></defs>
      <path clipPath={`url(#${name}in)`} d={dark} {...own(t.deep, { strokeWidth: 0.42, strokeOpacity: 0.5 })} />
      <path d={bright} {...own(t.lit, { strokeWidth: 0.42, strokeOpacity: 0.7 })} />
      {order.map((i) => {
        const [x, y, w, swing, top] = tips[i], a = (x - swing - 121) / 41;
        const p = [skull(a, 0.34, from), skull(a, 0.6, from), skull(a, 0.84, from), [x - swing * 0.62, y - (y - skull(a, 0.84, from)[1]) * 0.45], [x, y]];
        return <Lock key={i} id={`${name}${i}`} p={p} t={t} seed={seed + i * 7} w={w} k={k} end={end} root={0.5} belly={0.5} dim={top ? 0 : 0.2} shine={null} strands={5} shadow={0.24} grown={0.36} edge={0.5} hook={end ? 0 : Math.abs(swing) * 0.28} />;
      })}
      <path d={halo} {...own(t.shine, { strokeWidth: 6.500, strokeOpacity: 0.13 })} />
      <path d={halo} {...own(t.shine, { strokeWidth: 3.200, strokeOpacity: 0.16 })} />
      <path clipPath={`url(#${name}in)`} d={ring} fill={t.shine} opacity="0.62" />
      <path d={up ? "M81.500 95.500C78.800 92.500 77.900 88 78.200 82 80.500 59.500 99 44.800 121 45.500 143 44.800 159.600 59.500 162 82 162.200 88 161.200 92.500 158.600 95.500" : "M79 108C77.300 100 77.300 92 78 84 80.500 59.500 99 44.800 121 45.500 143 44.800 159.600 59.500 162 84 162.700 92 162.600 100 161 108"} {...own(t.line, { strokeWidth: 0.8 })} />
    </g>
  );
}

// ---------------------------------------------------------------- lengths
/** Locks from back to front. Each bends at its end the way its wave goes; `thin`: a fine one beside every light one, longer or shorter. */
function Locks({ t, list, name, seed = 60, hook = 0, thin = false, ...all }) {
  const next = chance(seed * 17 + 3);
  return (
    <g>
      {list.map(({ p, ...more }, i) => {
        const one = { ...all, ...more }, far = hook * (0.7 + next() * 0.7), f = next() < 0.5 ? -0.75 : 0.75, long = 0.93 + next() * 0.13, turn = next() < 0.3 ? -1 : 1;
        const beside = thin && (one.dim ?? 0) < 0.6 && one.w > 5;
        const line = beside && ribbon(p, { w: one.w, root: 0.8, end: 0.5 }, seed + i), end = line && line.at(1, f), last = line && line.at(0.86, f);
        return (
          <g key={i}>
            <Lock id={`${name}${i}`} p={p} t={t} seed={seed + i * 3} hook={far * turn} {...one} />
            {beside && <Lock id={`${name}${i}w`} p={[line.at(0.4, f * 0.5), line.at(0.58, f), line.at(0.74, f * 1.1), last, [last[0] + (end[0] - last[0]) * long, last[1] + (end[1] - last[1]) * long]]} t={t} seed={seed + i * 3 + 1} w={one.w * 0.27} root={0.1} belly={0.45} k={1.6} hook={far * -1.1} dim={one.dim ?? 0} shine={null} strands={2} shadow={0.2} edge={0.45} />}
          </g>
        );
      })}
    </g>
  );
}
/** Locks beside her face, over the shoulders: each { p, w }. */
const Beside = ({ t, list, name = "s", seed = 21, hook = 4, thin = true }) => <Locks t={t} list={list} name={name} seed={seed} root={0.55} belly={0.45} k={2.6} strands={5} hook={hook} thin={thin} />;
/** The lengths behind her: a dark mass, `under`, with locks over it. */
function Behind({ t, under, locks, name = "b", seed = 60, ...all }) {
  return (
    <g>
      <defs><linearGradient id={`${name}u`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={t.deep} /><stop offset="0.55" stopColor={t.deep} /><stop offset="1" stopColor={t.shade} /></linearGradient></defs>
      {under && <path d={under} fill={`url(#${name}u)`} />}
      <Locks t={t} list={locks} name={name} seed={seed} k={2} root={0.7} belly={0.55} strands={6} hook={9} thin {...all} />
    </g>
  );
}
/** The same on the other side, not quite the same. */
const other = (one, i = 0) => ({ ...one, p: flip(one.p).map(([x, y], n, all) => [x + (n && n < all.length - 1 ? ((n + i) % 2 ? 1.2 : -1) : 0), y + (n / (all.length - 1)) * (i % 2 ? -5 : 3)]) });
const both = (half) => half.flatMap((one, i) => [one, other(one, i)]);

const nape = (t, name = "n") => <Behind t={t} name={name} hook={3} thin={false} under="M86 92C84 108 88 120 98 127L108 120H132L142 127C152 120 156 108 154 92Z" locks={both([{ p: [[104, 100], [103, 118], [106, 134]], w: 7, dim: 0.9, shine: null }, { p: [[93, 96], [91, 114], [97, 129]], w: 6, dim: 0.7, shine: null }])} />;

/** A tail of hair: locks that run along a line and spread. `p`: its line from the tie; `w`: half its width; `n`: how many locks. */
function Tail({ t, p, w, n = 7, name = "t", seed = 40, spread = 1, k = 1.8, dim = 0, wave = 0, shine = [0.2, 0.3], strands = 5 }) {
  const next = chance(seed * 53), rib = ribbon(p, { w, root: 0.35, belly: 0.45, end: 0.42, k: 2.2, n: 24 }, seed);
  const order = Array.from({ length: n }, (_, i) => -1 + (2 * i) / (n - 1)).sort((a, b) => Math.abs(a) - Math.abs(b) || a - b);
  return (
    <g>
      <path d={rib.strip(-0.8, 0.8, 0, 0.6)} fill={t.shade} />
      {order.map((f, i) => {
        const to = 0.84 + next() * 0.16 - Math.abs(f) * 0.12 * spread, off = 0.74;
        const line = [0, 0.16, 0.34, 0.54, 0.76, 1].map((u, j) => { const [x, y] = rib.at(u * to, f * off * (j === 0 ? 0.6 : 1)); return [x + (j > 1 ? Math.sin(j * 2.1 + i) * wave : 0), y]; });
        const inner = Math.abs(f) < 0.4 && i < n - 2;
        return <Lock key={i} id={`${name}${i}`} p={line} t={t} seed={seed + i * 5} w={(w * 1.9) / Math.sqrt(n) / 1.35} root={0.5} belly={0.5} k={k} dim={Math.max(dim, inner ? 0.45 : f > 0.5 ? 0.2 : 0)} shine={[shine[0] + next() * 0.03, shine[1] + next() * 0.04]} strands={strands} hook={w * (0.3 + next() * 0.45) * (f * wave < 0 ? 1 : -1)} />;
      })}
      {w > 8 && [-0.9, -0.3, 0.45, 0.95].map((f, i) => <Lock key={`w${i}`} id={`${name}w${i}`} p={[0.42, 0.56, 0.7, 0.84, 0.93 + next() * 0.07].map((u) => rib.at(u, f * 0.78))} t={t} seed={seed + 60 + i} w={w * 0.1} root={0.1} belly={0.45} k={1.6} hook={w * (i % 2 ? 0.5 : -0.5)} dim={0.1} shine={null} strands={2} shadow={0.2} edge={0.45} />)}
    </g>
  );
}
/** A real plait of three: each part comes from outside, over the middle, and under the next. */
function Braid({ t, p, w, n = 13, name = "p", seed = 90 }) {
  const rib = ribbon(p, { w, root: 0.85, belly: 0.3, end: 0.66, k: 1.4, n: 30, wob: 0 }, seed), step = 1 / n;
  return (
    <g>
      <path d={rib.strip(-0.75, 0.75)} fill={t.deep} />
      {Array.from({ length: n }, (_, i) => {
        const side = i % 2 ? 1 : -1, u = i * step, at = (du, f) => rib.at(Math.min(1, Math.max(0, u + du * step)), f * side);
        const size = 1 - 0.3 * (i / n);
        return <Lock key={i} id={`${name}${i}`} p={[at(-0.75, 0.1), at(-0.15, 0.62), at(0.55, 0.58), at(1.3, 0.02), at(1.75, -0.3)]} t={t} seed={seed + i * 11} w={w * 0.5 * size} root={0.5} belly={0.45} end={0.2} k={2.4} dim={side > 0 ? 0.22 : 0} shine={[0.28, 0.5]} strands={4} shadow={0.45} edge={0.55} />;
      })}
    </g>
  );
}
/** A ringlet: a ribbon of hair wound round and round, narrower towards its end. */
function Drill({ t, x, y0, y1, w, name = "d", seed = 70, lean = 0 }) {
  const n = 7, h = (y1 - y0) / n;
  return (
    <g>
      <path d={through([[x - w * 0.4, y0], [x - w * 0.6, (y0 + y1) / 2], [x + lean - w * 0.1, y1 - 3], [x + lean + w * 0.35, (y0 + y1) / 2], [x + w * 0.4, y0]])} fill={t.deep} />
      {Array.from({ length: n }, (_, k) => n - 1 - k).map((i) => {
        const r = w * (1 - 0.62 * (i / (n - 1)) ** 1.3) * ([0.56, 0.88][i] ?? 1), y = y0 + h * (i + 0.42), cx = x + lean * (i / n) + (i % 2 ? 0.5 : -0.5), tail = i === n - 1;
        const line = tail ? [[cx + r * 1.1, y - h * 0.62], [cx - r * 0.2, y - h * 0.1], [cx - r * 0.7, y + h * 0.6], [cx + r * 0.3, y + h * 1.15]] : [[cx + r * 0.92, y - h * 0.62], [cx + r * 0.35, y - h * 0.02], [cx - r * 0.45, y + h * 0.12], [cx - r * 1.02, y - h * 0.3], [cx - r * 0.86, y - h * 0.72]];
        return <Lock key={i} id={`${name}${i}`} p={line} t={t} seed={seed + i * 9} w={h * (tail ? 0.45 : 0.62)} root={i ? 0.55 : 0.12} belly={0.45} end={tail || !i ? 0 : 0.35} k={tail || !i ? 1.6 : 2.6} dim={0} shine={[0.42, 0.68]} strands={5} shadow={0.5} edge={0.6} />;
      })}
    </g>
  );
}
/** A bun, wound: a coil that lies on itself, wide turns outside, the end tucked into its heart. */
function Bun({ t, x, y, r, name = "u", seed = 33, way = 1 }) {
  const arc = (from, long, rad, end = rad, squash = 0.9) => Array.from({ length: 9 }, (_, i) => { const u = i / 8, a = from + way * long * u, q = rad + (end - rad) * u; return [x + Math.cos(a) * q, y + Math.sin(a) * q * squash]; });
  return (
    <g>
      <ellipse cx={x} cy={y} rx={r * 0.9} ry={r * 0.82} fill={t.shade} />
      <Lock id={`${name}0`} p={arc(seed, 4.4, r * 0.66, r * 0.7)} t={t} seed={seed + 1} w={r * 0.36} root={0.55} belly={0.4} end={0.5} k={3} dim={0.15} shine={[0.36, 0.52]} strands={7} shadow={0.35} edge={0.7} />
      <Lock id={`${name}1`} p={arc(seed + way * 3.5, 4.5, r * 0.68, r * 0.6)} t={t} seed={seed + 4} w={r * 0.36} root={0.2} belly={0.35} end={0.3} k={2.6} shine={[0.3, 0.5]} strands={7} shadow={0.4} edge={0.7} />
      <Lock id={`${name}2`} p={arc(seed + way * 1.2, 5.2, r * 0.4, r * 0.24)} t={t} seed={seed + 9} w={r * 0.27} root={0.15} belly={0.4} end={0.2} k={2.4} shine={[0.36, 0.56]} strands={5} shadow={0.42} />
      <Lock id={`${name}3`} p={arc(seed + way * 4.6, 3.8, r * 0.2, r * 0.05)} t={t} seed={seed + 14} w={r * 0.17} root={0.2} belly={0.5} shine={[0.3, 0.5]} strands={3} shadow={0.4} />
    </g>
  );
}
/** A curl that rolls up. `way`: 1 or -1; `turn`: where it starts (radians). */
/** A lock that winds down from one place to another, `wide` to each side, `at`: where in its turn it starts. */
const ringlet = ([x0, y0], [x1, y1], wide, at = 0) => { const n = Math.max(9, Math.round((y1 - y0) / 4)); return Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [x0 + (x1 - x0) * Math.sin((u * Math.PI) / 2) + Math.sin(at + u * (y1 - y0) * 0.185) * wide * Math.min(1, u * 3.5), y0 + (y1 - y0) * u]; }); };

// ---------------------------------------------------------------- ties and bows
/** A gathered band round a tail. */
function Scrunchie({ x, y, a, r = 5, turn = 0 }) {
  const line = mix(a, "#5c1238", 0.55), dark = mix(a, "#a3123f", 0.4), pale = mix(a, "#ffffff", 0.55);
  const n = 7, puffs = Array.from({ length: n }, (_, i) => -1 + (2 * i) / (n - 1));
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`} strokeLinejoin="round" strokeLinecap="round">
      <path d={`M${-r} -2.200C${-r * 0.5} -3.600 ${r * 0.5} -3.600 ${r} -2.200 ${r * 1.24} -.500 ${r * 1.2} 2 ${r} 3 ${r * 0.4} 4.600 ${-r * 0.4} 4.600 ${-r} 3 ${-r * 1.24} 2 ${-r * 1.24} -.500 ${-r} -2.200Z`} fill={a} stroke={line} strokeWidth="0.7" />
      <path d={`M${-r} 1.600C${-r * 0.4} 3.400 ${r * 0.4} 3.400 ${r} 1.600L${r} 3C${r * 0.4} 4.600 ${-r * 0.4} 4.600 ${-r} 3Z`} fill={dark} opacity="0.6" />
      <path d={puffs.map((f) => `M${n1(f * r)} ${n1(-2.6 + f * f * 0.6)}Q${n1(f * r * 1.12)} .600 ${n1(f * r * 0.94)} ${n1(3.800 - f * f)}`).join("")} fill="none" stroke={line} strokeWidth="0.45" strokeOpacity="0.7" />
      <path d={`M${-r * 0.8} -1.500Q${-r * 0.2} -2.600 ${r * 0.4} -2.200`} fill="none" stroke={pale} strokeWidth="1" strokeOpacity="0.9" />
    </g>
  );
}
/** A satin bow: two loops one sees into, their folds, a knot, two tails. */
export function Ribbon({ x, y, a, s = 1, turn = 0, id = "bow" }) {
  const line = mix(a, "#5c1238", 0.55), dark = mix(a, "#a3123f", 0.45), pale = mix(a, "#ffffff", 0.6);
  const loop = "M0 -.500C-4 -5.500 -11 -10 -16.500 -8.500 -20 -7.500 -20 .500 -17.500 4.500 -15 8 -6 5 0 1.200Z", inside = "M-14.500 -6.500C-18 -5.500 -18.500 .500 -16.500 3.500 -14 3 -12.500 -4 -14.500 -6.500Z";
  const side = (
    <g>
      <path d="M-1 1C-3.500 6 -8 11.500 -10.500 18L-5.500 16 -3.800 20.500C-1.500 14 .800 7 1.500 1.500Z" fill={`url(#${id}t)`} stroke={line} strokeWidth="0.75" />
      <path d="M-1.200 4C-2.500 8.500 -4.500 12 -5.600 15.500" fill="none" stroke={dark} strokeWidth="0.6" strokeOpacity="0.8" />
      <path d={loop} fill={`url(#${id}l)`} stroke={line} strokeWidth="0.8" />
      <path d={inside} fill={dark} opacity="0.75" />
      <path d="M-1.500 -.800C-5 -3.200 -8 -4.500 -11.500 -5M-1.800 .200C-6 -.500 -9 -.600 -12.500 .200M-1.800 1.200C-6 2 -9 3 -12 4.200" fill="none" stroke={line} strokeWidth="0.45" strokeOpacity="0.6" />
      <path d="M-4.500 -4.800C-7.500 -7 -11 -8.300 -14 -7.700" fill="none" stroke={pale} strokeWidth="1.100" strokeOpacity="0.9" />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`} strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="0.300" y2="1"><stop offset="0" stopColor={mix(a, "#ffffff", 0.35)} /><stop offset="0.45" stopColor={a} /><stop offset="1" stopColor={mix(a, "#a3123f", 0.32)} /></linearGradient>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={dark} /><stop offset="0.5" stopColor={a} /><stop offset="1" stopColor={mix(a, "#ffffff", 0.25)} /></linearGradient>
      </defs>
      {side}
      <g transform="scale(-1 1)">{side}</g>
      <path d="M-3.400 -2.600C-1.500 -4 1.500 -4 3.400 -2.600 4.400 -.800 4.400 1.600 3.400 3.200 1.500 4.400 -1.500 4.400 -3.400 3.200 -4.400 1.600 -4.400 -.800 -3.400 -2.600Z" fill={a} stroke={line} strokeWidth="0.75" />
      <path d="M-1.600 -2.800C-2.200 -1 -2.200 1.600 -1.500 3.400M1.200 -2.900C1.700 -1 1.700 1.600 1.100 3.500" fill="none" stroke={line} strokeWidth="0.45" strokeOpacity="0.6" />
      <path d="M-2.600 -2Q-.500 -3 1.500 -2.500" fill="none" stroke={pale} strokeWidth="0.9" strokeOpacity="0.9" />
    </g>
  );
}

// ---------------------------------------------------------------- the seventeen
const WAVY = [
  { p: [[120, 100], [118, 150], [124, 200], [117, 246], [123, 280]], w: 13, dim: 1, shine: null },
  ...both([
    { p: [[104, 96], [97, 146], [105, 192], [97, 238], [104, 268], [112, 284]], w: 10.500, dim: 0.9, shine: null },
    { p: [[92, 92], [83, 128], [92, 168], [80, 210], [88, 250], [84, 272], [93, 289]], w: 11.500, dim: 0.5, shine: [0.44, 0.52] },
    { p: [[95, 100], [88, 146], [98, 188], [89, 228], [97, 258], [104, 272]], w: 8, dim: 0.35, shine: [0.5, 0.58] },
    { p: [[84, 70], [75, 96], [67, 126], [73, 160], [59, 198], [66, 230], [60, 250], [68, 266]], w: 7, root: 0.1, dim: 0.15, shine: [0.36, 0.45] },
    { p: [[88, 64], [79, 92], [73, 120], [80, 156], [67, 196], [76, 232], [70, 260], [80, 278]], w: 10.500, root: 0.12, shine: [0.32, 0.42] },
  ]),
];
const STRAIGHT = [
  { p: [[120, 100], [120, 160], [120, 220], [121, 292]], w: 13, dim: 1, shine: null },
  ...both([
    { p: [[106, 96], [104, 160], [103, 220], [104, 291]], w: 10, dim: 0.9, shine: null },
    { p: [[96, 92], [92, 150], [90, 216], [91, 293]], w: 9.500, dim: 0.5, shine: [0.46, 0.55] },
    { p: [[88, 62], [80, 90], [76, 124], [73, 180], [72, 236], [75, 288]], w: 8.500, root: 0.12, shine: [0.32, 0.42] },
    { p: [[90, 92], [84, 150], [81, 216], [82, 294]], w: 7, dim: 0.2, shine: [0.44, 0.54] },
    { p: [[84, 68], [76, 94], [70, 126], [66, 180], [65, 230], [68, 276]], w: 4.500, root: 0.1, dim: 0.1, shine: [0.34, 0.43] },
  ]),
];
const LONG_UNDER = "M84 80C74 112 75 160 74 196 74 222 82 240 92 262L104 246 112 270 122 250 132 270 140 246 150 262C160 240 166 222 166 196 165 160 166 112 156 80Z";
const waveFront = [
  { p: [[88, 66], [83, 84], [80, 106], [73, 130], [77, 152], [70, 178]], w: 5.800, dim: 0.2, shine: [0.46, 0.56] },
  { p: [[89, 74], [86, 92], [85, 112], [89, 136], [83, 162], [87, 196]], w: 5.400, shine: [0.42, 0.52] },
];
const waveFrontRight = [
  { p: [[152, 66], [157, 84], [160, 106], [167, 126], [162, 146], [166, 166]], w: 5.400, dim: 0.2, shine: [0.46, 0.56] },
  { p: [[151, 74], [154, 92], [155, 112], [151, 134], [157, 156], [151, 184]], w: 5.400, shine: [0.42, 0.52] },
];

export const HAIR = [
  {
    id: "waves",
    name: "long waves",
    back: (t) => <Behind t={t} under={LONG_UNDER} locks={WAVY} k={3.6} hook={3} />,
    locks: (t) => <Beside t={t} list={[...waveFront, ...waveFrontRight]} />,
    front: (t) => <Crown t={t} fringe="wispy" />,
  },
  {
    id: "long",
    name: "long & straight",
    back: (t) => <Behind t={t} under={LONG_UNDER} locks={STRAIGHT} k={3.4} hook={6} />,
    locks: (t) => <Beside t={t} list={both([{ p: [[88, 66], [82.500, 88], [80, 120], [78, 156], [79, 196]], w: 5, dim: 0.2, shine: [0.4, 0.5] }, { p: [[89, 74], [86, 94], [85, 124], [85, 158], [87, 188]], w: 4.400, shine: [0.36, 0.46] }])} />,
    front: (t) => <Crown t={t} fringe="blunt" />,
  },
  {
    id: "hime",
    name: "princess cut",
    back: (t) => <Behind t={t} under={LONG_UNDER} locks={STRAIGHT} k={9} end={0.7} seed={64} hook={0} thin={false} />,
    // Cut straight at the chin, as at court.
    locks: (t) => <Locks t={t} name="s" seed={24} root={0.7} belly={0.4} k={14} end={0.8} list={both([{ p: [[86, 74], [81.500, 92], [80.500, 112], [81, 131]], w: 4.600, dim: 0.15, shine: [0.44, 0.56] }, { p: [[90, 80], [88, 94], [87.500, 112], [88, 131.500]], w: 4.200, shine: [0.42, 0.54] }])} />,
    front: (t) => <Crown t={t} fringe="blunt" seed={8} />,
  },
  {
    id: "twintails",
    name: "twin tails",
    back: (t) => nape(t),
    tails: [
      { at: [82, 66], draw: (t, a) => <g><Tail t={t} name="l" seed={41} p={[[84, 65], [66, 62], [52, 86], [46, 130], [52, 178], [44, 226], [52, 270]]} w={15} n={8} wave={0.8} /><Scrunchie x={80} y={65} a={a} r={6} turn={-74} /></g> },
      { at: [158, 66], draw: (t, a) => <g><Tail t={t} name="r" seed={47} p={[[156, 65], [174, 62], [188, 86], [194, 130], [188, 178], [196, 226], [187, 268]]} w={15} n={8} wave={0.8} /><Scrunchie x={160} y={65} a={a} r={6} turn={74} /></g> },
    ],
    locks: (t) => <Beside t={t} list={both([{ p: [[88, 72], [84, 90], [83, 110], [86, 132], [82, 152]], w: 4, shine: [0.4, 0.5] }])} />,
    front: (t) => <Crown t={t} fringe="blunt" seed={5} />,
  },
  {
    id: "pigtails",
    name: "low pigtails",
    back: (t) => nape(t),
    tails: [
      { at: [82, 124], front: true, draw: (t, a) => <g><Tail t={t} name="l" seed={43} p={[[84, 121], [76, 136], [73, 160], [78, 186], [71, 214]]} w={11.500} n={6} wave={0.7} /><Ribbon id="bl" x={81} y={125} a={a} s={0.52} turn={-10} /></g> },
      { at: [158, 124], front: true, draw: (t, a) => <g><Tail t={t} name="r" seed={49} p={[[156, 121], [163, 134], [166, 156], [160, 182], [166, 208]]} w={11} n={6} wave={0.7} /><Ribbon id="br" x={159} y={125} a={a} s={0.52} turn={10} /></g> },
    ],
    front: (t) => <Crown t={t} fringe="wispy" seed={6} />,
  },
  {
    id: "braids",
    name: "two braids",
    back: (t) => nape(t),
    tails: [
      { at: [84, 118], front: true, draw: (t, a) => <g><Tail t={t} name="l" seed={44} p={[[77.500, 226], [77, 234], [78, 243], [76, 252]]} w={5} n={5} shine={[0.3, 0.45]} strands={3} /><Braid t={t} name="lp" p={[[84, 112], [78, 138], [76, 170], [79, 200], [77.500, 228]]} w={8} n={14} /><Ribbon id="bl" x={77.500} y={229} a={a} s={0.42} turn={-4} /></g> },
      { at: [157, 118], front: true, draw: (t, a) => <g><Tail t={t} name="r" seed={48} p={[[161, 224], [162, 232], [160.500, 241], [162, 249]]} w={5} n={5} shine={[0.3, 0.45]} strands={3} /><Braid t={t} name="rp" seed={97} p={[[156, 112], [161, 136], [163, 168], [160, 198], [161, 226]]} w={8} n={14} /><Ribbon id="br" x={161} y={227} a={a} s={0.42} turn={5} /></g> },
    ],
    front: (t) => <Crown t={t} fringe="parted" />,
  },
  {
    id: "bob",
    name: "soft bob",
    back: (t) => <Behind t={t} under="M82 84C74 104 76 126 84 142 100 150 140 150 156 142 164 126 166 104 158 84Z" k={2.600} end={0.2} locks={[{ p: [[120, 100], [120, 126], [120, 147]], w: 13, dim: 1, shine: null }, ...both([{ p: [[103, 96], [99, 122], [106, 148]], w: 9, dim: 0.9, shine: null }, { p: [[90, 88], [82, 116], [93, 147]], w: 9, dim: 0.45, shine: [0.46, 0.58] }, { p: [[88, 62], [79, 84], [73, 108], [76, 130], [88, 143]], w: 8, root: 0.12, shine: [0.42, 0.56] }])]} />,
    locks: (t) => <Beside t={t} list={both([{ p: [[88, 68], [81, 88], [78, 110], [81, 128], [92, 139]], w: 6.200, dim: 0.1, shine: [0.44, 0.56] }, { p: [[90, 76], [85.500, 94], [84, 112], [87, 126], [95, 133]], w: 4.400, shine: [0.4, 0.52] }])} />,
    front: (t) => <Crown t={t} fringe="blunt" seed={9} />,
  },
  {
    id: "shoulder",
    name: "shoulder length",
    back: (t) => <Behind t={t} k={3.4} hook={3} under="M82 84C73 112 74 142 80 160L98 164 110 160 122 166 134 160 146 164 160 160C166 142 168 112 158 84Z" locks={[{ p: [[120, 100], [119, 138], [122, 175]], w: 13, dim: 1, shine: null }, ...both([{ p: [[104, 96], [99, 134], [104, 160], [111, 176]], w: 10, dim: 0.9, shine: null }, { p: [[84, 70], [76, 94], [69, 120], [72, 146], [70, 160], [80, 172]], w: 7.500, root: 0.1, dim: 0.2, shine: [0.4, 0.5] }, { p: [[92, 90], [84, 126], [88, 154], [86, 168], [98, 179]], w: 10, dim: 0.45, shine: [0.44, 0.54] }, { p: [[88, 62], [79, 88], [74, 116], [78, 144], [76, 164], [88, 177]], w: 9.500, root: 0.12, shine: [0.4, 0.5] }])]} />,
    locks: (t) => <Beside t={t} list={[{ p: [[88, 66], [82, 88], [79, 114], [82, 138], [80, 156], [89, 168]], w: 6, dim: 0.15, shine: [0.44, 0.54] }, { p: [[90, 76], [86, 96], [84, 120], [87, 142], [95, 155]], w: 4.800, shine: [0.4, 0.5] }, { p: [[152, 66], [158, 88], [161, 112], [158, 136], [160, 152], [152, 162]], w: 6, dim: 0.15, shine: [0.44, 0.54] }, { p: [[150, 76], [154, 96], [156, 120], [152, 138], [145, 150]], w: 4.600, shine: [0.4, 0.5] }]} />,
    front: (t) => <Crown t={t} fringe="side" />,
  },
  {
    id: "pixie",
    name: "pixie",
    back: (t) => <Behind t={t} name="n" under="M88 96C88 110 94 120 102 126L110 120H130L139 126C148 120 153 110 153 96Z" locks={both([{ p: [[106, 104], [104, 120], [108, 135]], w: 6, dim: 0.9, shine: null }, { p: [[96, 102], [93, 116], [98, 132]], w: 5.500, dim: 0.7, shine: null }, { p: [[88, 98], [84, 110], [87, 124]], w: 5, dim: 0.45, shine: null }])} />,
    locks: (t) => <Beside t={t} list={both([{ p: [[87, 74], [81, 90], [80.500, 104], [85, 119]], w: 4.600, dim: 0.1, shine: [0.4, 0.55] }])} />,
    front: (t) => <Crown t={t} fringe="short" />,
  },
  {
    id: "wolf",
    name: "wolf cut",
    back: (t) => <Behind t={t} k={2.800} hook={5} under="M82 84C72 112 76 134 84 152L100 158 120 170 140 158 156 152C164 134 168 112 158 84Z" locks={[{ p: [[120, 100], [119, 150], [123, 190]], w: 11, dim: 1, shine: null }, ...both([{ p: [[105, 98], [101, 146], [106, 196]], w: 9, dim: 0.85, shine: null }, { p: [[94, 92], [87, 134], [92, 166], [84, 200]], w: 8.500, dim: 0.5, shine: [0.44, 0.54] }, { p: [[88, 88], [77, 122], [80, 150], [68, 182]], w: 8, dim: 0.15, shine: [0.42, 0.52] }, { p: [[88, 62], [77, 86], [71, 110], [71, 130], [58, 151]], w: 7.500, root: 0.12, shine: [0.4, 0.52] }, { p: [[86, 60], [76, 78], [70, 96], [68, 109], [58, 123]], w: 5.500, root: 0.1, dim: 0.1, shine: [0.4, 0.55] }])]} />,
    locks: (t) => <Beside t={t} list={[{ p: [[88, 68], [81, 88], [77, 112], [79, 136], [70, 160]], w: 5.600, dim: 0.15, shine: [0.44, 0.54] }, { p: [[90, 78], [85, 98], [84, 118], [88, 142], [81, 168]], w: 4.600, shine: [0.4, 0.5] }, { p: [[152, 68], [159, 88], [163, 110], [160, 130], [168, 148]], w: 5.600, dim: 0.15, shine: [0.44, 0.54] }, { p: [[150, 78], [155, 98], [156, 118], [152, 140], [158, 162]], w: 4.600, shine: [0.4, 0.5] }]} />,
    front: (t) => <Crown t={t} fringe="wispy" seed={11} />,
  },
  {
    id: "buns",
    name: "space buns",
    back: (t) => <g>{nape(t)}<Bun t={t} name="l" x={84.500} y={46} r={18} seed={1} /><Bun t={t} name="r" x={156.500} y={45} r={18} seed={2.200} way={-1} /></g>,
    locks: (t) => <Beside t={t} list={both([{ p: [[88, 72], [83.500, 92], [81, 114], [85, 136], [79, 160]], w: 4.200, shine: [0.4, 0.5] }])} />,
    front: (t, a) => <g><Scrunchie x={90} y={56.500} a={a} r={6.500} turn={-42} /><Scrunchie x={151} y={55.500} a={a} r={6.500} turn={42} /><Crown t={t} fringe="blunt" seed={7} /></g>,
  },
  {
    id: "topbun",
    name: "top bun",
    back: (t) => <g><Bun t={t} name="u" x={122} y={33} r={19.500} seed={1.300} /></g>,
    locks: (t) => <Beside t={t} list={both([{ p: [[88, 78], [84.500, 94], [82, 112], [85.500, 130], [81, 148]], w: 2.600, shine: null }])} />,
    front: (t, a) => <g><Scrunchie x={122} y={47} a={a} r={8.500} /><Crown t={t} fringe="parted" seed={12} up /></g>,
  },
  {
    id: "sidetail",
    name: "side ponytail",
    back: (t) => nape(t),
    tails: [{ at: [160, 78], draw: (t, a) => <g><Tail t={t} name="r" seed={52} p={[[157, 76], [173, 74], [184, 96], [186, 136], [180, 176], [188, 216], [180, 250]]} w={16} n={8} wave={0.9} /><Ribbon id="br" x={161} y={77} a={a} s={0.6} turn={66} /></g> }],
    locks: (t) => <Beside t={t} list={[{ p: [[88, 70], [83.500, 92], [82, 114], [86, 138], [80, 162]], w: 4.600, shine: [0.4, 0.5] }]} />,
    front: (t) => <Crown t={t} fringe="side" seed={13} />,
  },
  {
    id: "ponytail",
    name: "high ponytail",
    back: (t) => nape(t),
    tails: [{ at: [132, 48], draw: (t, a) => <g><Tail t={t} name="r" seed={55} p={[[130, 50], [146, 30], [172, 36], [184, 74], [182, 124], [190, 172], [180, 222], [186, 246]]} w={17} n={9} wave={0.9} shine={[0.24, 0.34]} /><Scrunchie x={136} y={45} a={a} r={7} turn={36} /></g> }],
    locks: (t) => <Beside t={t} list={both([{ p: [[88, 74], [84, 92], [82, 112], [86, 134], [81, 156]], w: 3.600, shine: [0.4, 0.5] }])} />,
    front: (t) => <Crown t={t} fringe="wispy" seed={14} up />,
  },
  {
    id: "curly",
    name: "fluffy curls",
    // Ringlets: every lock winds from side to side, the outer ones wider, all of one cloud.
    back: (t) => <Behind t={t} seed={80} n={44} root={0.4} belly={0.4} k={4} strands={5} hook={2} thin={false} under="M82 70C60 96 50 140 66 172 92 184 108 176 121 182 134 176 150 184 175 172 191 140 181 96 158 70Z" locks={[...[-24, -8, 8, 24].map((x, i) => ({ p: ringlet([121 + x * 0.6, 92], [121 + x * 1.25, 186 - Math.abs(x) * 0.2], 5, i * 1.9), w: 7.500, dim: 0.85, shine: null })), ...both([[[88, 92], [80, 190], 5.500, 0.4, 7.500, 0.5], [[90, 74], [67, 178], 6.500, 2.200, 8, 0.25], [[92, 62], [60, 150], 6.500, 3.800, 7.500, 0.12], [[95, 56], [58, 122], 6, 5.600, 7, 0]].map(([from, to, wide, at, w, dim]) => ({ p: ringlet(from, to, wide, at), w, dim, shine: [0.46, 0.56] })))]} />,
    locks: (t) => <Beside t={t} hook={2} thin={false} list={both([{ p: ringlet([87, 72], [74, 152], 4.500, 1), w: 6, dim: 0.1, shine: [0.4, 0.52] }, { p: ringlet([90, 80], [86, 140], 3.500, 3), w: 4.800, shine: [0.4, 0.52] }])} />,
    front: (t) => <Crown t={t} fringe="wispy" seed={15} />,
  },
  {
    id: "drills",
    name: "drill curls",
    back: (t) => <Behind t={t} under="M82 84C76 110 78 140 84 158H156C162 140 164 110 158 84Z" locks={[{ p: [[120, 100], [120, 134], [121, 164]], w: 13, dim: 1, shine: null }, ...both([{ p: [[103, 96], [100, 132], [104, 166]], w: 9.500, dim: 0.9, shine: null }, { p: [[90, 90], [86, 124], [92, 160]], w: 8, dim: 0.6, shine: null }])]} />,
    tails: [
      { at: [80, 104], front: true, draw: (t) => <Drill t={t} name="l" x={76} y0={98} y1={214} w={13} lean={2} /> },
      { at: [161, 104], front: true, draw: (t) => <Drill t={t} name="r" x={164} y0={97} y1={206} w={12.500} lean={-3} seed={75} /> },
    ],
    front: (t, a) => <g><Crown t={t} fringe="blunt" seed={16} /><Ribbon id="bl" x={86} y={64} a={a} s={0.56} turn={-38} /><Ribbon id="br" x={155} y={63} a={a} s={0.56} turn={38} /></g>,
  },
  {
    id: "halfup",
    name: "half-up bow",
    back: (t, a) => <g><Behind t={t} under={LONG_UNDER} locks={WAVY} seed={66} k={3.6} hook={3} /><Ribbon id="bk" x={122} y={42} a={a} s={0.95} /></g>,
    locks: (t) => <Beside t={t} list={[...waveFront, ...waveFrontRight]} seed={26} />,
    front: (t) => <Crown t={t} fringe="parted" seed={17} />,
  },
];
export const hairById = (id) => HAIR.find((hair) => hair.id === id) ?? HAIR[0];
/** Tie and bow colour for a hair colour: pink, or lilac on pink hair. */
export const tieFor = (c) => (c === "#f3a6c4" ? "#9a6cc8" : "#f27aa0");
