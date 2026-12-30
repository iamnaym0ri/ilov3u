// The little flowers and sprigs, each built the way it grows (petals.jsx, leaves.jsx). `look`: which of its drawings.
import { inkOf, light, lit, mix, shade } from "./colour.js";
import { knob, sepals, stamens } from "./blooms.jsx";
import { Bud, Leaf, Twig } from "./leaves.jsx";
import { bright, curve, disk, draw, eye, laid, loop, say, seeded, smooth, star, xy } from "./petals.jsx";

// ---------------------------------------------------------------- daisy
// Two dozen narrow white rays round a yellow cushion.
function OneDaisy({ c, at, tilt, roll, scale, seed, cup = 0 }) {
  const next = seeded(seed), view = eye({ tilt, roll, at, scale });
  const petals = tilt > 56 ? sepals(8, { len: 7, wid: 1.6, from: 4, open: [60, 74, 88] }) : [];
  for (let i = 0; i < 24; i++) petals.push({
    phi: i * 15 + next.by(4), c: i % 2 ? c : mix(c, shade(c, 0.4), 0.12), deep: 0.6, under: 0.3, from: 5, high: (i % 2) * 0.7, len: 16.5 + next.by(1.3), wid: 2.5 + next.by(0.25), claw: 0.5, full: 0.6, drop: 0.16, round: 2.6,
    open: [78 - cup, 84 - cup, 96 - cup + next.by(12)], bend: [30, 20], rim: (u) => -0.03 * Math.cos(u * 5), veins: 2, shadow: 0.9, line: 0.85, gloss: 0.6,
  });
  petals.push(disk(view, { r: 6.6, high: 0.8, up: 3.2, n: 74, under: "#e0a02c", tone: (q) => (q > 0.7 ? "#f8cf45" : q > 0.35 ? "#f4bd37" : "#e3a532"), size: (q) => 0.55 + q * 0.32 }));
  return <g>{draw(petals, view, `d${seed}`)}</g>;
}
export function Daisy({ c, look = 0 }) {
  if (look === 1) return <g><Twig way={[[0, 24], [-3, 14], [-12, 5]]} w={1.6} c="#83b064" /><OneDaisy c={c} at={[-11, 2]} tilt={62} roll={-26} scale={0.7} seed={8} cup={16} /><OneDaisy c={c} at={[5, -5]} tilt={36} roll={12} scale={0.96} seed={5} /></g>;
  return <OneDaisy c={c} at={[0, 1]} tilt={26} roll={-8} scale={1.08} seed={3} />;
}

// ---------------------------------------------------------------- forget-me-nots
// A curl of tiny five-petalled stars with a white ring and a yellow eye; the buds at its end are still pink.
export function ForgetMeNot({ c, look = 0 }) {
  const next = seeded(23 + look * 4), ink = inkOf(c), petal = star(5, 5.6, 3.5), pink = mix(c, "#f29ac0", 0.62);
  const spots = [[0, -2, 1.12], [-9.5, 2, 1], [9.5, 0.5, 1.06], [-5, -10, 0.96], [5.5, -11, 1], [-14, -7, 0.86], [14.5, -8, 0.84], [2, 8.5, 0.94], [-9, 11, 0.8], [11, 10, 0.82], [0, -18.5, 0.84], [-10, -16.5, 0.74]].map(([x, y, s]) => [(look ? -x : x) + next.by(1.2), y + next.by(1.2), s]);
  const buds = [[17, -16], [15, -20], [11, -22.5], [7, -23.5]].map(([x, y]) => [look ? -x : x, y]);
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <path id="mf" d={petal} />
        <radialGradient id="mc" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="5.400"><stop offset="0.25" stopColor="#fff" stopOpacity="0.95" /><stop offset="0.5" stopColor={shade(c, 0.4)} stopOpacity="0.16" /><stop offset="1" stopColor="#fff" stopOpacity="0.2" /></radialGradient>
      </defs>
      {spots.slice(1).map(([x, y], i) => <Twig key={i} way={[[0, 22], [x * 0.25, 10], [x, y]]} w={0.9} c="#88b574" />)}
      <Twig way={[[0, 12], [(look ? -1 : 1) * 14, -4], [(look ? -1 : 1) * 17.5, -14], [(look ? -1 : 1) * 11, -21], [(look ? -1 : 1) * 6, -23]]} w={1} c="#88b574" />
      {buds.map(([x, y], i) => <g key={i}><ellipse cx={x} cy={y + 1} rx="2" ry="2.200" fill="#88b574" stroke={inkOf("#88b574")} strokeWidth="0.4" /><circle cx={x} cy={y - 0.8} r={2.1 - i * 0.24} fill={pink} stroke={inkOf(pink)} strokeWidth="0.4" /><circle cx={x - 0.6} cy={y - 1.4} r="0.6" fill="#fff" opacity="0.7" /></g>)}
      {[...spots].reverse().map(([x, y, s], i) => {
        const n = [x / 32 - 0.05, -y / 34 + 0.05, 0.86], one = i % 4 === 1 ? mix(c, pink, 0.4) : i % 3 ? c : light(c, 0.22);
        return (
          <g key={i} transform={laid([x, y], n, next() * 72, s * 1.12)}>
            <use href="#mf" transform="translate(0.5 1.300)" fill={ink} opacity="0.24" />
            <use href="#mf" fill={lit(one, 0.5 + 0.3 * bright([n[0], n[1], 0.8]))} /><use href="#mf" fill="url(#mc)" />
            <use href="#mf" fill="none" stroke={ink} strokeWidth="0.42" />
            <circle r="1.550" fill="#ffd95c" stroke="#b9791d" strokeWidth="0.4" /><circle r="0.550" fill="#b9791d" />
          </g>
        );
      })}
    </g>
  );
}

// ---------------------------------------------------------------- lavender
// Whorls of small grey-violet cups on a square stem, each with a lighter blossom looking out; the lowest whorl sits apart.
export function Spike({ c, foot, tip, seed, size = 1 }) {
  const next = seeded(seed), dx = tip[0] - foot[0], dy = tip[1] - foot[1], l = Math.hypot(dx, dy), a = (Math.atan2(dx, -dy) * 180) / Math.PI, cup = mix(shade(c, 0.22), "#98a0bd", 0.3);
  const rows = [0.06, 0.2, 0.29, 0.38, 0.47, 0.56, 0.65, 0.74, 0.83, 0.91], start = 0.4;
  const at = (t) => { const f = start + (1 - start) * t; return [foot[0] + dx * f + Math.sin(f * 3) * 1.4, foot[1] + dy * f]; };
  return (
    <g>
      <Twig way={[foot, [foot[0] + dx * 0.5 + 1, foot[1] + dy * 0.5], tip]} w={1.4} c="#94b18e" />
      <g transform={`translate(0 0)`}>
        {rows.map((t, row) => {
          const [x, y] = at(t), k = size * (row === 0 ? 0.8 : 1.08 - Math.abs(t - 0.45) * 0.75);
          return [-1, 1, -0.45, 0.45, 0].map((side, i) => {
            const turn = a + side * 52, px = x + Math.cos((a * Math.PI) / 180) * side * 3.1 * k, py = y + Math.sin((a * Math.PI) / 180) * side * 3.1 * k + Math.abs(side) * 0.8, blown = next() < 0.62, tone = mix(c, light(c, 0.4), next() * 0.6 + (side < 0 ? 0.25 : 0));
            return (
              <g key={`${row}${i}`} transform={`translate(${say(px)} ${say(py)}) rotate(${say(turn)}) scale(${say(k)})`} strokeLinejoin="round">
                <path d="M-1.700 0.600C-2-2.200-1.300-4 0-4.400C1.300-4 2-2.200 1.700 0.600Z" fill={cup} stroke={inkOf(c)} strokeWidth="0.42" />
                <path d="M-0.700 0V-3.400" stroke={light(cup, 0.5)} strokeWidth="0.45" />
                {blown && <><path d="M0-3.800C-2.800-3.600-3.300-6-1.800-6.700C-1.200-7.800 1.200-7.800 1.800-6.700C3.300-6 2.800-3.600 0-3.800Z" fill={lit(light(tone, 0.24), side < 0 ? 0.84 : 0.7)} stroke={inkOf(c)} strokeWidth="0.42" /><circle cy="-5" r="0.700" fill={shade(c, 0.8)} /></>}
              </g>
            );
          });
        })}
        <path d={`M${xy(at(0.95))}l${say(dx / l * 5)} ${say(dy / l * 5)}`} stroke={inkOf(c)} strokeWidth={3 * size} strokeLinecap="round" /><path d={`M${xy(at(0.95))}l${say(dx / l * 5)} ${say(dy / l * 5)}`} stroke={cup} strokeWidth={2.2 * size} strokeLinecap="round" />
      </g>
    </g>
  );
}
export function Lavender({ c, look = 0 }) {
  return look === 1 ? <g><Spike c={c} foot={[0, 26]} tip={[-11, -34]} seed={7} size={0.94} /><Spike c={c} foot={[0, 26]} tip={[9, -40]} seed={9} /></g> : <g><Spike c={shade(c, 0.12)} foot={[0, 26]} tip={[-16, -28]} seed={2} size={0.9} /><Spike c={shade(c, 0.08)} foot={[0, 26]} tip={[15, -31]} seed={3} size={0.92} /><Spike c={c} foot={[0, 26]} tip={[-1, -42]} seed={4} /></g>;
}

// ---------------------------------------------------------------- lilac
// A heavy cone of little four-petalled tubes; at the tip they're still beads, a tone deeper.
export function LilacSprig({ c, look = 0 }) {
  const next = seeded(43 + look * 6), ink = inkOf(c), view = eye({ tilt: 66, roll: look ? -10 : 8, at: [0, 14] }), tall = look ? 50 : 54;
  const wide = (z) => 14.5 * (1 - (z / tall) ** 1.6) ** 0.8 * smooth(z / 8 + 0.55) + 1.2;
  const all = Array.from({ length: 100 }, (_, i) => { const f = (i + 0.5) / 100, z = tall * (1 - (1 - f) ** 0.62), a = i * 2.39996 + next.by(0.5), r = wide(z), v = [Math.sin(a), Math.cos(a), 0.2 + 0.5 * f], l = Math.hypot(...v), n = view.turn(v.map((x) => x / l)); return { at: view.see([v[0] * r, v[1] * r, z + next.by(1)]), n, f, turn: next() * 90, tint: next(), s: (1.56 - f * 0.4) * (0.92 + next() * 0.16) }; }).filter((one) => one.n[2] > 0.05).sort((a, b) => a.n[2] - b.n[2]);
  const outline = [...Array.from({ length: 9 }, (_, i) => [(i * tall) / 8.6, 1]), ...Array.from({ length: 9 }, (_, i) => [((8 - i) * tall) / 8.6, -1])].map(([z, s]) => { const [x, y] = view.see([0, 0, z]); return [x + s * wide(z) * 0.86, y]; });
  return (
    <g strokeLinejoin="round">
      <defs>
        <path id="lf" d={star(4, 4.7, 2.15, 0, 0.5)} />
        <radialGradient id="lc" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="4.200"><stop offset="0" stopColor={shade(c, 0.9)} stopOpacity="0.7" /><stop offset="0.5" stopColor={shade(c, 0.7)} stopOpacity="0.14" /><stop offset="1" stopColor="#fff" stopOpacity="0.24" /></radialGradient>
      </defs>
      <Twig way={[[0, 26], [0.6, 18], view.see([0, 0, 4])]} w={2.2} c="#8c7358" />
      <path d={loop(outline)} fill={shade(c, 0.6)} />
      {all.map((one, i) => {
        const tone = lit(mix(light(c, 0.16), shade(c, 0.4), one.tint * 0.3 + one.f * 0.2), 0.34 + 0.44 * bright(one.n) + 0.12 * one.n[2]);
        if (one.f > 0.93 - one.tint * 0.05) return <g key={i}><circle cx={say(one.at[0])} cy={say(one.at[1])} r={say(2.3 * one.s)} fill={shade(tone, 0.16)} stroke={ink} strokeWidth="0.42" /><circle cx={say(one.at[0] - 0.5)} cy={say(one.at[1] - 0.6)} r="0.550" fill="#fff" opacity="0.6" /></g>;
        return <g key={i} transform={laid(one.at, one.n, one.turn, one.s)}><use href="#lf" transform="translate(0.5 1.100)" fill={ink} opacity="0.26" /><use href="#lf" fill={tone} /><use href="#lf" fill="url(#lc)" /><use href="#lf" fill="none" stroke={ink} strokeOpacity="0.85" strokeWidth="0.4" /><circle r="0.650" fill="#ffe9a8" /></g>;
      })}
    </g>
  );
}

// ---------------------------------------------------------------- baby's breath
// Threads that fork and fork, a tiny double flower or a bud at every end; the ones behind paler and smaller.
export function BabysBreath({ c, look = 0 }) {
  const next = seeded(67 + look * 9), lines = [[], [], []], ends = [];
  const grow = (from, way, long, deep) => {
    const r = (way * Math.PI) / 180, to = [from[0] + Math.sin(r) * long, from[1] - Math.cos(r) * long];
    lines[deep].push(`M${xy(from)}Q${xy([(from[0] + to[0]) / 2 + Math.cos(r) * long * 0.08, (from[1] + to[1]) / 2 + Math.sin(r) * long * 0.08])} ${xy(to)}`);
    if (!deep) return void ends.push([...to, next()]);
    const n = deep === 2 ? 3 : 3;
    for (let i = 0; i < n; i++) grow([from[0] + (to[0] - from[0]) * (0.62 + i * 0.19), from[1] + (to[1] - from[1]) * (0.62 + i * 0.19)], way + (i - (n - 1) / 2) * (deep === 2 ? 27 : 38) + next.by(9), long * (deep === 2 ? 0.56 : 0.66) + next.by(1.6), deep - 1);
  };
  for (const way of look ? [-34, -10, 14, 36] : [-38, -18, 1, 20, 40]) grow([0, 25], way + next.by(4), (Math.abs(way) > 30 ? 30 : 36) + next.by(2), 2);
  const ink = mix(shade(c, 0.9), inkOf(c), 0.25), petals = star(6, 3.5, 1.6, 0.14), inner = star(5, 2, 1.1), green = "#8fae7c";
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <defs><g id="bb"><path d={petals} transform="translate(0.4 1)" fill={ink} opacity="0.26" /><path d={petals} fill={light(c, 0.25)} stroke={ink} strokeWidth="0.32" /><path d={inner} transform="rotate(24)" fill={light(c, 0.75)} stroke={ink} strokeOpacity="0.5" strokeWidth="0.26" /><circle r="0.550" fill={shade(c, 0.55)} /></g></defs>
      {[2, 1, 0].map((deep) => <g key={deep}><path d={lines[deep].join("")} stroke={inkOf(green)} strokeWidth={0.75 + deep * 0.4} /><path d={lines[deep].join("")} stroke={mix(green, "#cfe0b4", 0.3)} strokeWidth={0.36 + deep * 0.3} /></g>)}
      {ends.sort((a, b) => a[2] - b[2]).map(([x, y, q], i) => (q < 0.24 ? <g key={i}><circle cx={say(x)} cy={say(y)} r="1.350" fill={light(c, 0.3)} stroke={ink} strokeWidth="0.4" /><path d={`M${say(x - 1.1)} ${say(y + 0.5)}Q${say(x)} ${say(y + 2.2)} ${say(x + 1.1)} ${say(y + 0.5)}Z`} fill={green} stroke={inkOf(green)} strokeWidth="0.3" /></g> : <use key={i} href="#bb" transform={`translate(${say(x)} ${say(y)}) rotate(${Math.round(q * 360)}) scale(${say(0.84 + q * 0.5)} ${say((0.84 + q * 0.5) * (0.78 + q * 0.2))})`} />))}
    </g>
  );
}

// ---------------------------------------------------------------- sweet pea
// A broad ruffled banner standing up, two wings in front of it, the keel between them; three of them on one stalk, and a tendril.
function Pea({ c, at, roll, scale, seed }) {
  const next = seeded(seed), view = eye({ tilt: 58, roll, at, scale }), pale = light(c, 0.42), s = next() * 6;
  const banner = { phi: 0, c, back: mix(c, pale, 0.3), dye: (v) => mix(pale, c, smooth(v * 1.7)), deep: 0.6, from: 1, high: 1, len: 27, wid: 14.6, claw: 0.2, full: 0.66, drop: 0.12, round: 2.7, open: [22, 30, 62], bend: [-26, -40], wave: [1.5, 6.4, s], rim: (u) => -0.2 * Math.exp(-((u / 0.15) ** 2)) + 0.035 * Math.sin(u * 10 + s), cols: 9, veins: 7, shadow: 1.2 };
  const wing = (side) => ({ phi: side * 78, c: mix(c, pale, 0.72), deep: 0.55, under: 0.25, from: 1.8, high: 2, len: 16.5, wid: 6.8, claw: 0.26, full: 0.66, drop: 0.2, round: 2.4, open: [30, 22, 34 + side * 5], bend: [60, 54], wave: [0.6, 4.4, s + side], rim: (u) => 0.03 * Math.sin(u * 7 + s), veins: 3, shadow: 1.3, near: 6 });
  const keel = { phi: 180, c: mix(pale, "#fff7dc", 0.5), deep: 0.35, under: 0.2, from: 1.6, high: 2.4, len: 10.5, wid: 3.8, claw: 0.5, full: 0.5, drop: 0.5, round: 1.7, open: [26, 10, -14], bend: [110, 100], veins: 0, shadow: 1, near: 9 };
  return <g><Twig way={[[at[0] * 0.2, 22], [at[0] * 0.5, at[1] * 0.4 + 12], [at[0], at[1] + 3 * scale]]} w={1.4} c="#94c088" />{draw([banner, keel, wing(1), wing(-1), knob(view, { r: 2.9, tilt: 80, z: -1.4, c: "#94c088", long: 1.5 })], view, `w${seed}`)}</g>;
}
export function SweetPea({ c, look = 0 }) {
  return look === 1
    ? <g><Pea c={mix(c, shade(c, 0.4), 0.14)} at={[11, -17]} roll={24} scale={0.72} seed={7} /><Pea c={c} at={[-8, -3]} roll={-20} scale={0.94} seed={9} /><Pea c={light(c, 0.12)} at={[10, 6]} roll={18} scale={0.86} seed={12} /></g>
    : <g><Bud from={[0, 0]} to={[4, -24]} r={3} c={c} green="#94c088" long={1.2} /><Pea c={mix(c, shade(c, 0.4), 0.12)} at={[-11, -13]} roll={-28} scale={0.8} seed={3} /><Pea c={light(c, 0.1)} at={[12, -8]} roll={26} scale={0.84} seed={4} /><Pea c={c} at={[-1, 6]} roll={-4} scale={0.98} seed={5} /></g>;
}

// ---------------------------------------------------------------- cherry blossom
// Five pale petals with a cut tip, pinker towards the middle, long thin stamens; on dark wood, with buds hanging from red stalks.
export function Blossom({ c, at, tilt, roll, scale, seed }) {
  const next = seeded(seed), view = eye({ tilt, roll, at, scale }), warm = mix(c, "#e2548a", 0.42), back = tilt > 58;
  const petals = back ? sepals(5, { len: 6, wid: 1.7, open: [50, 60, 70], c: "#a5525f", turn: 36 }) : [];
  for (let i = 0; i < 5; i++) petals.push({ phi: i * 72 + next.by(6), c, dye: (v) => mix(warm, c, smooth(v * 2.2)), deep: 0.35, under: 0.2, from: 0.9, high: (i % 2) * 0.4, len: 12.4 + next.by(0.6), wid: 6.9 + next.by(0.4), claw: 0.2, full: 0.62, drop: 0.24, round: 2.3, open: back ? [44, 48, 62] : [66, 76, 90 + next.by(10)], bend: [40, 26], rim: (u) => -0.12 * Math.exp(-((u / 0.17) ** 2)), wave: [0.35, 4, next() * 6], cols: 8, veins: 3, shadow: 1.1, line: 0.95 });
  if (!back) petals.push(...stamens(view, 11, { r: 6, high: 5.4, c: "#eab13e", thread: "#fff3f4", long: 0.75, wide: 0.7, bow: 0.8, w: 0.3 }));
  else petals.push(knob(view, { r: 2, tilt: 80, z: -1.2, c: "#a5525f", long: 1.7 }));
  return <g>{draw(petals, view, `h${seed}`)}</g>;
}
export function CherryBlossom({ c, look = 0 }) {
  const wood = "#7b5848", ink = inkOf(wood), m = look ? -1 : 1, on = ([x, y]) => [x * m, y];
  const main = [[-12, 26], [-8, 12], [2, 2], [5, -14], [15, -38]].map(on), side = [[1, 3], [-7, -6], [-13, -22], [-14, -32]].map(on), small = [[5, -14], [14, -16], [20, -13]].map(on);
  const limb = (way, w) => <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={curve(way)} stroke={ink} strokeWidth={w + 1} /><path d={curve(way)} stroke={wood} strokeWidth={w} /><path d={curve(way)} stroke={light(wood, 0.42)} strokeWidth={w * 0.3} transform={`translate(${-w * 0.22} 0)`} /><path d={curve(way)} stroke={shade(wood, 0.8)} strokeOpacity="0.6" strokeWidth={w * 0.9} strokeLinecap="butt" strokeDasharray="0.500 4.300" /></g>;
  const hang = (from, to, r) => <Bud from={on(from)} to={on(to)} r={r} c={mix(c, "#ee6f9d", 0.45)} green="#a5525f" long={1} w={0.7} />;
  const flowers = [[[-8, -14], 30, -12, 1.06, 3], [[9, -8], 38, 16, 1, 4], [[-3, 9], 44, -8, 0.96, 5], [[13, -27], 34, 10, 0.86, 6], [[-15, -27], 68, -20, 0.76, 8]];
  return (
    <g transform={look ? "translate(0 0)" : undefined}>
      {limb(side, 1.9)}{limb(small, 1.3)}{limb(main, 2.9)}
      {hang([15, -38], [19, -42], 2)}{hang([-14, -32], [-19, -37], 1.9)}{hang([20, -13], [24, -7], 2)}{hang([-6, 8], [-16, 14], 2.1)}
      <Leaf at={on([5, -14])} a={m * 58} len={11} wid={3} teeth={[6, 0.1]} veins={3} c="#a3ad5c" bend={14} /><Leaf at={on([-9, -12])} a={m * -84} len={10} wid={2.8} teeth={[6, 0.1]} veins={3} c="#b09a5a" bend={-14} />
      {flowers.map(([at, tilt, roll, s, seed]) => <Blossom key={seed} c={seed % 2 ? c : light(c, 0.24)} at={on(at)} tilt={tilt} roll={roll * m} scale={s} seed={seed + look * 10} />)}
    </g>
  );
}
