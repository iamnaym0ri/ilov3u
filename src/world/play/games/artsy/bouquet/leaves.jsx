// Leaves: a blade with its rib, a light and a dark half, veins, a rim (smooth, toothed or lobed) and a bend; and what each flower
// carries on its own stem. Drawn in the head's own space: the stem runs down from `base` (0, …), so these stand beside it.
import { inkOf, light, shade } from "./colour.js";
import { clamp, curve, say, seeded, smooth, xy } from "./petals.jsx";

const shapes = {
  oval: (t) => Math.sin(Math.PI * t ** 0.86) ** 0.9,
  heart: (t) => Math.sin(Math.PI * clamp(0.2 + t * 0.8) ** 0.62) ** 0.92,
  lance: (t) => Math.sin(Math.PI * t ** 0.72) ** 1.05,
  strap: (t) => Math.min(1, t * 5 + 0.35) * (1 - smooth((t - 0.45) / 0.55)) ** 0.8,
  round: (t) => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) ** 0.92,
  spoon: (t) => 0.16 + 0.84 * Math.sin(Math.PI * clamp((t - 0.28) / 0.72)) ** 0.8 * (t < 1 ? 1 : 0),
};
/**
 * A leaf from `at`, growing the way `a` (degrees, 0 is up, clockwise), `len` long and `wid` to each side, `bend` how far it curls over (degrees).
 * `teeth`: [how many, how deep]; `veins`: how many to each side; `turn`: -1 … 1, how much of its left or right half is seen; `bloom`: a waxy pale coat.
 */
export function Leaf({ at = [0, 0], a = 0, len = 20, wid = 6, c = "#6d9f58", shape = "oval", bend = 18, teeth = null, veins = 5, turn = 0, stalk = 0, bloom = 0, line = 1, shadow = 1, ribs = false }) {
  const N = teeth ? Math.max(8, teeth[0] * 2) : 10, ink = inkOf(c), w = shapes[shape];
  const way = (t) => ((a + bend * (t - 0.3)) * Math.PI) / 180;
  const spine = [[at[0], at[1]]];
  if (stalk) spine[0] = [at[0] + Math.sin(way(0)) * stalk, at[1] - Math.cos(way(0)) * stalk];
  for (let i = 1; i <= N; i++) { const b = way((i - 0.5) / N), p = spine[i - 1]; spine.push([p[0] + (Math.sin(b) * len) / N, p[1] - (Math.cos(b) * len) / N]); }
  const on = (t) => { const k = Math.min(1, t) * N, i = Math.max(0, Math.min(N - 1, Math.floor(k))), f = k - i; return [spine[i][0] + (spine[i + 1][0] - spine[i][0]) * f, spine[i][1] + (spine[i + 1][1] - spine[i][1]) * f]; };
  const off = (t, side, much = 1) => { const p = on(t), b = way(t), r = wid * w(clamp(t)) * much * (1 + side * turn * 0.6); return [p[0] + Math.cos(b) * r * side, p[1] + Math.sin(b) * r * side]; };
  const rim = (side) => Array.from({ length: N + 1 }, (_, i) => { let t = i / N; if (i === 0 || i === N) return on(t); if (shape === "heart") t -= 0.2 * (1 - t) ** 5; return teeth ? off(i % 2 ? Math.min(0.98, t + 0.35 / N) : t, side, i % 2 ? 1 + teeth[1] : 1 - teeth[1] * 0.6) : off(t, side); });
  const L = rim(-1), Rr = rim(1), mid = Array.from({ length: 5 }, (_, i) => on(i / 4));
  const half = (edge) => `${curve(mid)}${curve([...edge].reverse(), true)}Z`;
  const whole = `${curve(L)}${curve([...Rr].reverse(), true)}Z`;
  // The half that looks to the light is the light one.
  const b0 = way(0.5), leftLit = -Math.cos(b0) * -0.62 - Math.sin(b0) * -0.7 > 0 ? 1 : -1;
  const [hi, lo] = leftLit > 0 ? [L, Rr] : [Rr, L];
  const vein = (t, side) => { const p = on(t), q = off(Math.min(0.97, t + 0.2), side, 0.86), m = off(t + 0.1, side, 0.5); return `M${xy(p)}Q${xy(m)} ${xy(q)}`; };
  const all = [];
  if (veins && !ribs) for (let i = 0; i < veins; i++) { const t = 0.12 + (0.68 * i) / Math.max(1, veins - 1); all.push(vein(t, -1), vein(t + 0.04, 1)); }
  if (ribs) for (const s of [-0.66, -0.33, 0.33, 0.66]) all.push(curve([0.1, 0.35, 0.6, 0.86].map((t) => off(t, Math.sign(s), Math.abs(s)))));
  const tip = on(1), foot = spine[0];
  const id = `f${Math.round((at[0] + 50) * 7)}x${Math.round((at[1] + 50) * 7)}x${Math.round(a + 400)}x${Math.round(len * 9)}`;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={say(foot[0])} y1={say(foot[1])} x2={say(tip[0])} y2={say(tip[1])}>
          <stop offset="0" stopColor={shade(c, 0.5)} />
          <stop offset="0.35" stopColor={shade(c, 0.12)} />
          <stop offset="0.75" stopColor={light(c, 0.12)} />
          <stop offset="1" stopColor={light(c, 0.04)} />
        </linearGradient>
      </defs>
      {stalk > 0 && <><path d={`M${xy(at)}L${xy(foot)}`} stroke={ink} strokeWidth={say(1.5 * line)} /><path d={`M${xy(at)}L${xy(foot)}`} stroke={shade(c, 0.12)} strokeWidth={say(0.8 * line)} /></>}
      {shadow > 0 && <path d={whole} transform="translate(0.9 1.9)" fill="#24432f" opacity={say(0.16 * shadow)} />}
      <path d={whole} fill={`url(#${id})`} />
      <path d={half(hi)} fill={light(c, 0.5)} opacity="0.24" />
      <path d={half(lo)} fill={shade(c, 0.75)} opacity="0.3" />
      {bloom > 0 && <path d={half(hi)} fill="#f4fbff" opacity={say(bloom)} />}
      {all.length > 0 && <path d={all.join("")} fill="none" stroke={ink} strokeOpacity="0.32" strokeWidth={say(0.4 * line)} />}
      <path d={curve(hi.slice(1, -1))} fill="none" stroke={light(c, 0.62)} strokeOpacity="0.55" strokeWidth={say(0.85 * line)} />
      <path d={whole} fill="none" stroke={ink} strokeWidth={say(0.44 * line)} />
      <path d={curve(mid)} fill="none" stroke={ink} strokeOpacity="0.55" strokeWidth={say(0.95 * line)} />
      <path d={curve(mid.slice(0, -1))} fill="none" stroke={light(c, 0.52)} strokeWidth={say(0.55 * line)} />
    </g>
  );
}

/** A bit of stem from `a` to `b`, `w` wide: dark at its right, lit at its left. */
export function Twig({ way, w = 1.6, c = "#7ba464" }) {
  const d = typeof way === "string" ? way : curve(way);
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={inkOf(c)} strokeWidth={say(w + 0.8)} />
      <path d={d} stroke={shade(c, 0.18)} strokeWidth={say(w)} />
      <path d={d} stroke={light(c, 0.35)} strokeWidth={say(w * 0.36)} transform={`translate(${say(-w * 0.2)} ${say(-w * 0.08)})`} />
    </g>
  );
}
/** A closed bud on its own little stalk: green below, the flower's colour at the tip. */
export function Bud({ from, to, r = 3.2, c, green = "#7fae62", long = 1.5, w = 1.2 }) {
  const a = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI + 90, ink = inkOf(c), gi = inkOf(green);
  const L = r * long;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <Twig way={[from, [(from[0] + to[0]) / 2 + (to[1] - from[1]) * 0.12, (from[1] + to[1]) / 2], to]} w={w} c={green} />
      <g transform={`translate(${xy(to)}) rotate(${say(a)})`}>
        <path d={`M${-r} 0C${say(-r * 1.05)} ${say(-L * 0.9)} ${say(-r * 0.5)} ${say(-L * 1.5)} 0 ${say(-L * 1.75)}C${say(r * 0.5)} ${say(-L * 1.5)} ${say(r * 1.05)} ${say(-L * 0.9)} ${r} 0Z`} fill={c} stroke={ink} strokeWidth="0.45" />
        <path d={`M${say(r * 0.15)} ${say(-L * 1.66)}C${say(r * 0.6)} ${say(-L * 1.2)} ${say(r * 0.4)} ${say(-L * 0.5)} ${say(r * 0.1)} 0L${r} 0C${say(r * 1.05)} ${say(-L * 0.9)} ${say(r * 0.6)} ${say(-L * 1.4)} ${say(r * 0.15)} ${say(-L * 1.66)}Z`} fill={shade(c, 0.6)} opacity="0.45" />
        <path d={`M${say(-r * 0.2)} ${say(-L * 1.6)}C${say(r * 0.35)} ${say(-L)} ${say(-r * 0.35)} ${say(-L * 0.5)} ${say(-r * 0.1)} 0M${say(-r * 0.62)} ${say(-L * 0.4)}V${say(-L * 1.05)}`} fill="none" stroke={ink} strokeOpacity="0.5" strokeWidth="0.45" />
        <path d={`M${say(-r * 1.1)} ${say(-L * 0.62)}Q${say(-r * 0.6)} ${say(-L * 0.42)} ${say(-r * 0.36)} ${say(-L * 0.95)}Q0 ${say(-L * 0.3)} ${say(r * 0.4)} ${say(-L * 0.95)}Q${say(r * 0.6)} ${say(-L * 0.42)} ${say(r * 1.1)} ${say(-L * 0.62)}C${say(r * 1.2)} ${say(r * 0.5)} ${say(r * 0.5)} ${say(r * 0.9)} 0 ${say(r * 0.9)}C${say(-r * 0.5)} ${say(r * 0.9)} ${say(-r * 1.2)} ${say(r * 0.5)} ${say(-r * 1.1)} ${say(-L * 0.62)}Z`} fill={green} stroke={gi} strokeWidth="0.45" />
        <path d={`M${say(r * 0.3)} ${say(-L * 0.6)}Q${say(r * 0.7)} ${say(-L * 0.4)} ${say(r * 1.1)} ${say(-L * 0.62)}C${say(r * 1.2)} ${say(r * 0.5)} ${say(r * 0.5)} ${say(r * 0.9)} 0 ${say(r * 0.9)}Q${say(r * 0.6)} ${say(r * 0.2)} ${say(r * 0.3)} ${say(-L * 0.6)}Z`} fill={shade(green, 0.6)} opacity="0.4" />
      </g>
    </g>
  );
}

// ---------------------------------------------------------------- what each flower carries on its stem
const rot = ([x, y], a) => { const r = (a * Math.PI) / 180; return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)]; };
/** A rose's leaf: five on one stalk, toothed. */
function Five({ at, a, len = 30, c, small = 1 }) {
  const go = (x, y) => { const [p, q] = rot([x, y], a); return [at[0] + p, at[1] + q]; };
  const one = { shape: "oval", teeth: [7, 0.09], veins: 4, c };
  return (
    <g>
      <Leaf {...one} at={go(0, -len * 0.42)} a={a - 66} len={13 * small} wid={4.6 * small} bend={14} stalk={1} />
      <Leaf {...one} at={go(0, -len * 0.4)} a={a + 66} len={13 * small} wid={4.6 * small} bend={-14} stalk={1} />
      <Leaf {...one} at={go(0, -len * 0.74)} a={a - 54} len={15.5 * small} wid={5.6 * small} bend={14} stalk={1} />
      <Leaf {...one} at={go(0, -len * 0.72)} a={a + 54} len={15.5 * small} wid={5.6 * small} bend={-14} stalk={1} />
      <Twig way={[at, go(1, -len * 0.5), go(0, -len)]} w={1.1} c="#7f9f55" />
      <Leaf {...one} at={go(0, -len)} a={a} len={18 * small} wid={7 * small} bend={16} />
    </g>
  );
}
const Thorn = ({ at, side = 1 }) => <path d={`M${say(at[0])} ${say(at[1] - 2)}Q${say(at[0] + side * 1.6)} ${say(at[1] - 0.6)} ${say(at[0] + side * 4)} ${say(at[1] - 1.8)}Q${say(at[0] + side * 2)} ${say(at[1] + 1.4)} ${say(at[0])} ${say(at[1] + 2)}Z`} fill="#b5676a" stroke="#6b2f3c" strokeWidth="0.4" strokeLinejoin="round" />;
/** Thin leaves that fork and fork again (cosmos). */
function Feather({ at, a, len = 26, c, next }) {
  const lines = [];
  const grow = (from, way, long, deep) => {
    const r = (way * Math.PI) / 180, to = [from[0] + Math.sin(r) * long, from[1] - Math.cos(r) * long];
    lines.push([deep, `M${xy(from)}Q${xy([(from[0] + to[0]) / 2 + Math.cos(r) * long * 0.1, (from[1] + to[1]) / 2 + Math.sin(r) * long * 0.1])} ${xy(to)}`]);
    if (deep) for (const [t, s] of [[0.35, -1], [0.45, 1], [0.7, -1], [0.78, 1]]) grow([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t], way + s * (34 + next() * 10), long * (0.46 + next() * 0.1), deep - 1);
  };
  grow(at, a, len, 2);
  const d = lines.map(([, one]) => one).join("");
  return <g fill="none" strokeLinecap="round"><path d={d} stroke={inkOf(c)} strokeWidth="1.15" /><path d={d} stroke={c} strokeWidth="0.62" /></g>;
}
/** A leaf cut into lobes: broad fingers that part again (peony, ranunculus). */
function Cut({ at, a, len, wid, c, fingers = 3, thin = 1 }) {
  const go = (x, y) => { const [p, q] = rot([x, y], a); return [at[0] + p, at[1] + q]; };
  const spread = fingers === 3 ? [-46, 46, 0] : [-72, 72, -36, 36, 0];
  return (
    <g>
      <Twig way={[at, go(0, -len * 0.3)]} w={1.1} c={c} />
      {spread.map((s) => <Leaf key={s} at={go(Math.sin((s * Math.PI) / 180) * 1, -len * 0.3)} a={a + s} len={len * (s ? 0.56 : 0.72)} wid={wid * (s ? 0.8 : 1) * thin} bend={s ? -Math.sign(s) * 22 : 10} shape="lance" veins={3} c={c} />)}
    </g>
  );
}

const CARRIES = {
  rose: (k) => (
    <g>
      <Five at={[0, k ? 32 : 24]} a={k === 1 ? 74 : -70} len={26} c="#5d9355" />
      <Five at={[0, k ? 22 : 36]} a={k === 1 ? -76 : 72} len={24} c="#6aa05c" small={0.94} />
      <Thorn at={[1.4, 44]} /><Thorn at={[-1.4, 51]} side={-1} />
    </g>
  ),
  peony: (k) => (
    <g>
      <Cut at={[0, 22]} a={k === 2 ? 66 : -70} len={44} wid={7.4} c="#4d8552" fingers={3} />
      <Cut at={[0, 30]} a={k === 2 ? -72 : 72} len={42} wid={7} c="#5b9459" fingers={3} />
    </g>
  ),
  ranunculus: (k) => (
    <g>
      <Cut at={[0, 24]} a={k ? 64 : -66} len={33} wid={3.6} c="#74a659" fingers={5} />
      <Cut at={[0, 34]} a={k ? -62 : 60} len={31} wid={3.4} c="#83b064" fingers={5} />
    </g>
  ),
  tulip: (k) => (
    <g>
      <Leaf at={[1, 66]} a={k === 1 ? 24 : -24} len={74} wid={9.5} shape="lance" bend={k === 1 ? 34 : -34} ribs c="#6fa77d" />
      <Leaf at={[-1, 66]} a={k === 1 ? -20 : 22} len={60} wid={8.5} shape="lance" bend={k === 1 ? -26 : 30} ribs c="#82b58a" />
    </g>
  ),
  lily: (k) => (
    <g>
      {[[28, -64, 26], [28, 58, 27], [37, -58, 30], [36, 66, 29], [47, -50, 28], [46, 52, 30]].map(([y, a, len], i) => <Leaf key={i} at={[0, y]} a={a + k * 4} len={len} wid={3} shape="lance" bend={(a > 0 ? 30 : -30) + i * 3} ribs c={i % 2 ? "#6aa35d" : "#578f55"} />)}
      <Bud from={[0, 40]} to={k === 1 ? [-25, 6] : [26, 4]} r={3.4} long={3} c="#dfe8c3" green="#8bb56b" />
    </g>
  ),
  hydrangea: (k) => (
    <g>
      <Leaf at={[0, 20]} a={-78 + k * 8} len={40} wid={14} teeth={[11, 0.06]} veins={6} bend={-16} c="#558f56" stalk={4} />
      <Leaf at={[0, 20]} a={80 - k * 6} len={38} wid={13.5} teeth={[11, 0.06]} veins={6} bend={18} c="#649d5c" stalk={4} />
      <Leaf at={[0, 28]} a={k ? -140 : 142} len={30} wid={10.5} teeth={[9, 0.06]} veins={5} bend={14} c="#4b824f" stalk={3} />
    </g>
  ),
  carnation: (k) => (
    <g>
      {[[30, -34, 30], [30, 38, 28], [44, -44, 26], [44, 40, 28]].map(([y, a, len], i) => <Leaf key={i} at={[0, y]} a={a} len={len} wid={2} shape="strap" bend={a > 0 ? 58 : -58} veins={0} c={i % 2 ? "#8fb8a0" : "#7ba78e"} />)}
      <Bud from={[0, 40]} to={k === 1 ? [22, 10] : [-22, 12]} r={3.4} c="#f7a1bd" green="#8fb8a0" long={1.7} />
    </g>
  ),
  cosmos: (k) => {
    const next = seeded(5 + k);
    return (
      <g>
        <Feather at={[0, 32]} a={-58} len={30} c="#7fae62" next={next} />
        <Feather at={[0, 40]} a={56} len={30} c="#8bb96c" next={next} />
        <Bud from={[0, 36]} to={k === 1 ? [-17, 4] : [19, 6]} r={3} c="#f0a4c8" long={1.1} />
      </g>
    );
  },
  sunflower: (k) => (
    <g>
      <Leaf at={[0, 26]} a={-74 + k * 5} len={36} wid={14} shape="heart" teeth={[8, 0.05]} veins={5} bend={-22} c="#6b9a4b" stalk={6} />
      <Leaf at={[0, 32]} a={76 - k * 6} len={35} wid={13.5} shape="heart" teeth={[8, 0.05]} veins={5} bend={24} c="#7baa56" stalk={6} />
    </g>
  ),
  daisy: (k) => (
    <g>
      <Leaf at={[0, 26]} a={-48} len={24} wid={4.6} shape="spoon" teeth={[5, 0.18]} veins={3} bend={-20} c="#74a659" />
      <Leaf at={[0, 32]} a={50} len={24} wid={4.6} shape="spoon" teeth={[5, 0.18]} veins={3} bend={22} c="#83b064" />
      <Bud from={[0, 30]} to={k ? [15, 6] : [-15, 7]} r={2.6} c="#fff6ea" long={0.9} />
    </g>
  ),
  forget: () => (
    <g>
      <Leaf at={[0, 26]} a={-52} len={24} wid={4.4} shape="lance" veins={3} bend={-16} c="#79a86a" />
      <Leaf at={[0, 32]} a={54} len={25} wid={4.6} shape="lance" veins={3} bend={18} c="#88b574" />
    </g>
  ),
  lavender: () => (
    <g>{[[30, -20, 24], [31, 24, 22], [40, -30, 24], [41, 30, 24], [50, -22, 20]].map(([y, a, len], i) => <Leaf key={i} at={[0, y]} a={a} len={len} wid={1.5} shape="strap" bend={a > 0 ? 18 : -18} veins={0} c={i % 2 ? "#a3bfa0" : "#8fae90"} />)}</g>
  ),
  lilac: (k) => (
    <g>
      <Leaf at={[0, 26]} a={k ? 62 : -64} len={27} wid={11.5} shape="heart" veins={4} bend={-14} c="#649d5c" stalk={6} />
      <Leaf at={[0, 30]} a={k ? -66 : 66} len={26} wid={11} shape="heart" veins={4} bend={16} c="#74ab66" stalk={6} />
    </g>
  ),
  "sweet-pea": (k) => (
    <g>
      <Leaf at={[0, 30]} a={-52} len={24} wid={5.6} veins={3} bend={-14} c="#7fb07a" />
      <Leaf at={[0, 30]} a={k ? 30 : 48} len={22} wid={5.2} veins={3} bend={14} c="#8fbd86" />
      <path d="M0 34C10 30 18 32 20 25C21 20 15 19 15 23C15 27 22 26 25 20" fill="none" stroke="#5c8a58" strokeWidth="1.3" strokeLinecap="round" /><path d="M0 34C10 30 18 32 20 25C21 20 15 19 15 23C15 27 22 26 25 20" fill="none" stroke="#9ccb8e" strokeWidth="0.6" strokeLinecap="round" />
    </g>
  ),
};
export const carries = (kind) => Boolean(CARRIES[kind]);
/** What `kind` has on its stem, behind every head. */
export const Foliage = ({ kind, look = 0 }) => CARRIES[kind]?.(look) ?? <g />;
/** The part of the head's space it needs. */
export const FOLIAGE_BOX = [-58, -30, 116, 104];
