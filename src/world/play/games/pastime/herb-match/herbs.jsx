// The six herbs of the patch and of the drying line (brain/herb-sequence), each built the way it grows with the bouquet's own petals
// and leaves (artsy/bouquet/petals.jsx, leaves.jsx), but simpler: they're seen at 40 to 90 px, and have to be told apart at a glance.
// One stands on its own in the patch (`Herb`, 48 × 48); three tied with twine hang on the line (`Bunch`, 64 × 64). Painted once: no hooks.
import { inkOf, light, mix, shade } from "../../artsy/bouquet/colour.js";
import { Bud, Leaf, Twig } from "../../artsy/bouquet/leaves.jsx";
import { Spike } from "../../artsy/bouquet/little.jsx";
import { knob, sepals } from "../../artsy/bouquet/blooms.jsx";
import { curve, disk, draw, eye, say, seeded, xy } from "../../artsy/bouquet/petals.jsx";

const STEM = "#79a65c";
/** A place of its own: what's put at `p([x, y])`, turned by `a(degrees)`, stands `s` large, leaning by `roll`, at `at`. */
function place(at = [0, 0], roll = 0, s = 1) {
  const r = (roll * Math.PI) / 180, c = Math.cos(r) * s, n = Math.sin(r) * s;
  return { p: ([x, y]) => [at[0] + x * c - y * n, at[1] + x * n + y * c], a: (d) => d + roll, s, roll };
}
const Stalk = ({ on, way, w = 1.8, c = STEM }) => <Twig way={way.map(on.p)} w={w * on.s} c={c} />;
const Blade = ({ on, at, a, len, wid, ...rest }) => <Leaf at={on.p(at)} a={on.a(a)} len={len * on.s} wid={wid * on.s} {...rest} />;

// ---------- mint: a square stem, toothed leaves in pairs, each pair across the one below; the young ones on top are pale ----------
function Mint({ on, line = 1.5, bow = 0 }) {
  const low = "#43b077", mid = "#66cc88", young = "#a6e79f", of = { teeth: [7, 0.12], veins: 4, line, shape: "oval" };
  return (
    <g>
      <Stalk on={on} way={[[bow * 0.3, 22], [bow * 0.6, 8], [bow, -8]]} w={2.2} c="#5fa26a" />
      <Blade on={on} at={[bow * 0.4, 15]} a={-80} len={20} wid={6.4} c={low} bend={-26} {...of} /><Blade on={on} at={[bow * 0.4, 14]} a={78} len={20} wid={6.4} c={shade(low, 0.1)} bend={26} {...of} />
      <Blade on={on} at={[bow * 0.7, 4]} a={-54} len={19} wid={6.2} c={mid} bend={-24} {...of} /><Blade on={on} at={[bow * 0.7, 3]} a={54} len={19} wid={6.2} c={shade(mid, 0.08)} bend={24} {...of} />
      <Blade on={on} at={[bow, -4]} a={-24} len={14} wid={4.6} c={mix(mid, young, 0.7)} bend={-26} {...of} veins={3} /><Blade on={on} at={[bow, -4]} a={26} len={14} wid={4.6} c={mix(mid, young, 0.6)} bend={26} {...of} veins={3} />
      <Blade on={on} at={[bow, -3]} a={2} len={18.5} wid={5.2} c={young} bend={8} {...of} />
    </g>
  );
}

// ---------- chamomile: white rays that hang back from a high yellow cone ----------
const Chamomile = ({ on, tilt = 34, line = 1.7, seed = 3 }) => {
  const next = seeded(seed), view = eye({ tilt, roll: on.roll, at: on.p([0, 0]), scale: on.s }), petals = tilt > 60 ? [knob(view, { r: 3.4, tilt, z: -1.5, c: STEM, long: 1.4 })] : [];
  for (let i = 0; i < 13; i++) petals.push({ phi: (i * 360) / 13 + next.by(5), c: i % 2 ? "#ffffff" : "#fbf6fb", deep: 0.55, under: 0.3, from: 5, high: (i % 2) * 0.6, len: 14.6 + next.by(1), wid: 4.1 + next.by(0.3), claw: 0.5, full: 0.62, drop: 0.14, round: 2.7, open: [86, 94, 106 + next.by(8)], bend: [24, 16], rim: (u) => -0.05 * Math.cos(u * 5), veins: 2, shadow: 1, line });
  petals.push(disk(view, { r: 7, high: 0.6, up: 5.6, n: 58, near: 8, under: "#e39a24", tone: (q) => (q > 0.72 ? "#fcd54b" : q > 0.4 ? "#f8c236" : "#efab2c"), size: (q) => 0.8 + q * 0.34 }));
  return <g>{draw(petals, view, `c${seed}`)}</g>;
};
/** Its leaves are hardly more than threads. */
const Feather = ({ on, at, a, len = 13, c = "#6fae6a" }) => {
  const own = place(on.p(at), on.a(a), on.s), d = [0.25, 0.42, 0.58, 0.74, 0.88].map((t, i) => [-1, 1].map((m) => `M${xy(own.p([0, -len * t]))}L${xy(own.p([m * (4.4 - i * 0.6), -len * t - 4]))}`).join("")).join("") + `M${xy(own.p([0, 0]))}L${xy(own.p([0, -len]))}`;
  return <g fill="none" strokeLinecap="round"><path d={d} stroke={inkOf(c)} strokeWidth={2.2 * on.s} /><path d={d} stroke={c} strokeWidth={1.1 * on.s} /></g>;
};

// ---------- rosebud: petals wound round each other, still in their green leaves ----------
const Rose = ({ on, line = 1.8, c = "#ee5574", seed = 2 }) => {
  const next = seeded(seed), view = eye({ tilt: 63, roll: on.roll, at: on.p([0, 9]), scale: on.s }), petals = [...sepals(5, { len: 13, wid: 2.7, from: 3, open: [64, 92, 122], c: "#74ad62", turn: 18 }), knob(view, { r: 4, tilt: 63, z: -1.8, c: "#74ad62", long: 1.5 })];
  const ring = (n, turn, len, wid, open, from, high, dark) => { for (let i = 0; i < n; i++) petals.push({ phi: turn + (360 / n) * i + next.by(6), c: mix(c, shade(c, 0.6), dark), back: mix(c, "#ffffff", 0.12), deep: 0.8, under: 0.35, from, high, len: len + next.by(0.8), wid, claw: 0.55, full: 0.56, drop: 0.24, round: 2.4, open, bend: [84, 56], veins: 2, shadow: 1.2, line, thin: 0.24 }); };
  ring(3, 190, 21, 13, [58, 14, 44], 2.6, 0, 0); ring(3, 130, 20.5, 11, [48, 4, 20], 2, 1.6, 0.14); ring(3, 200, 19, 8, [36, -4, 6], 1.2, 3, 0.34);
  return <g>{draw(petals, view, `r${seed}`)}</g>;
};

// ---------- borage: a blue star with a white ring and a black cone; its buds are pink and hang ----------
const Borage = ({ on, tilt = 22, line = 1.8, c = "#5b8df0", seed = 4 }) => {
  const next = seeded(seed), view = eye({ tilt, roll: on.roll, at: on.p([0, 0]), scale: on.s });
  const petals = sepals(5, { len: 17.5, wid: 2.1, from: 2, open: [84, 88, 84], c: "#7f9a62", turn: 36 });
  for (let i = 0; i < 5; i++) petals.push({ phi: i * 72 + next.by(4), c, dye: (v) => mix(light(c, 0.5), c, Math.min(1, v * 2.4)), deep: 0.1, under: 0.3, from: 2, high: 1 + (i % 2) * 0.4, len: 20.5 + next.by(0.8), wid: 8.8, claw: 0.42, full: 0.44, drop: 0.86, round: 1.1, open: [80, 86, 96 + next.by(6)], bend: [18, 30], veins: 3, shadow: 1.2, line });
  const [x, y] = view.see([0, 0, 2.4]), k = on.s * Math.cos((tilt * Math.PI) / 180), white = Array.from({ length: 5 }, (_, i) => view.see([Math.sin((i * 72 + 36) * 0.01745) * 5, Math.cos((i * 72 + 36) * 0.01745) * 5, 2.4]));
  return (
    <g>
      {draw(petals, view, `b${seed}`)}
      <g strokeLinejoin="round" strokeLinecap="round">
        {white.map((p, i) => <ellipse key={i} cx={say(p[0])} cy={say(p[1])} rx={say(2.7 * on.s)} ry={say(2.5 * k)} fill="#fff" stroke="#5a5fb0" strokeWidth="0.6" />)}
        <ellipse cx={say(x)} cy={say(y)} rx={say(4.4 * on.s)} ry={say(4.2 * k)} fill="#fff" /><path d={`M${say(x - 3.200 * on.s)} ${say(y + 1.200 * on.s)}Q${say(x)} ${say(y - 9 * on.s)} ${say(x + 3.200 * on.s)} ${say(y + 1.200 * on.s)}Q${say(x)} ${say(y + 3.800 * on.s)} ${say(x - 3.200 * on.s)} ${say(y + 1.200 * on.s)}Z`} fill="#47336f" stroke="#2a1b4d" strokeWidth="0.7" /><path d={`M${say(x - 1.200 * on.s)} ${say(y)}L${say(x - 0.4 * on.s)} ${say(y - 3.200 * on.s)}`} stroke="#a79ad6" strokeWidth={say(0.9 * on.s)} />
      </g>
    </g>
  );
};

// ---------- marigold: a ball of ruffled petals, red-gold below, yellow at the rims ----------
const Marigold = ({ on, tilt = 38, line = 1.6, c = "#f57f17", seed = 6 }) => {
  const next = seeded(seed), view = eye({ tilt, roll: on.roll, at: on.p([0, 4]), scale: on.s }), petals = [knob(view, { r: 5, tilt, z: -4, c: STEM, long: 1.8 })];
  [[9, 20.5, 8.4, 88, 0], [8, 18.6, 8, 66, 1], [7, 16.4, 7, 44, 2.2], [5, 14.6, 6, 24, 3.4], [3, 13, 4.6, 6, 4.4]].forEach(([n, len, wid, lean, high], k) => {
    for (let i = 0; i < n; i++) petals.push({ phi: k * 21 + (360 / n) * i + next.by(7), c, dye: (v) => mix("#d9541a", k > 2 ? "#ffc14a" : mix(c, "#ffb23a", k * 0.24), Math.min(1, v * 1.5)), deep: 0.7, under: 0.4, from: 1.4, high, len: len + next.by(1), wid, claw: 0.3, full: 0.8, drop: 0.14, round: 2.8, open: [lean * 0.7, lean * 0.9, lean + next.by(10)], bend: [46, 26], rim: ((s) => (u) => 0.075 * Math.cos(u * 7 + s))(next() * 6), wave: [1, 5, next() * 6], cols: 8, veins: 2, shadow: 1.15, line });
  });
  return <g>{draw(petals, view, `m${seed}`)}</g>;
};

const lancet = { shape: "lance", teeth: null, veins: 3 };
/** One herb as it stands in the patch, in a box of 48 × 48: its stem ends at the bottom, in the earth. */
export function Herb({ kind }) {
  const all = place([24, 23]);
  if (kind === "mint") return <Mint on={place([24, 24])} />;
  if (kind === "lavender")
    return (
      <g>
        <Leaf at={[24, 45]} a={-52} len={17} wid={2.3} c="#86ab84" shape="lance" veins={0} line={1.5} bend={-16} /><Leaf at={[24, 45]} a={52} len={17} wid={2.3} c="#7ba27c" shape="lance" veins={0} line={1.5} bend={16} />
        <Spike c="#8c62dc" foot={[24, 47]} tip={[5.5, 17]} seed={2} size={0.92} /><Spike c="#8c62dc" foot={[24, 47]} tip={[42.500, 17]} seed={3} size={0.92} /><Spike c="#9d74ea" foot={[24, 47]} tip={[24, 8]} seed={4} size={1.24} />
      </g>
    );
  if (kind === "chamomile") return <g><Stalk on={all} way={[[0, 24], [1, 14], [0, 2]]} w={2} /><Feather on={all} at={[0, 21]} a={-62} len={15} /><Feather on={all} at={[0, 21]} a={62} len={15} /><Chamomile on={place([24, 21], -6, 1.02)} /></g>;
  if (kind === "rose") return <g><Stalk on={all} way={[[0, 24], [0.6, 16], [0, 8]]} w={2.4} /><Blade on={all} at={[0, 20]} a={-64} len={16} wid={5.4} c="#5fa565" teeth={[6, 0.09]} veins={3} line={1.5} bend={-12} /><Blade on={all} at={[0, 20]} a={64} len={16} wid={5.4} c="#55995e" teeth={[6, 0.09]} veins={3} line={1.5} bend={12} /><Rose on={place([24, 21], 4, 1.1)} /></g>;
  if (kind === "borage") return <g><Stalk on={all} way={[[0, 24], [-1, 14], [0, 2]]} w={2.2} c="#8aa56c" /><Blade on={all} at={[0, 21]} a={-68} len={15} wid={4.4} c="#7da56a" line={1.5} bend={-10} {...lancet} /><Blade on={all} at={[0, 21]} a={68} len={15} wid={4.4} c="#719a60" line={1.5} bend={10} {...lancet} /><Borage on={place([24, 22], 5, 1.06)} /></g>;
  return <g><Stalk on={all} way={[[0, 24], [0.6, 16], [0, 8]]} w={2.4} /><Blade on={all} at={[0, 21]} a={-66} len={16} wid={3.6} c="#5f9f5a" line={1.5} bend={-10} {...lancet} teeth={[7, 0.18]} /><Blade on={all} at={[0, 21]} a={66} len={16} wid={3.6} c="#549352" line={1.5} bend={10} {...lancet} teeth={[7, 0.18]} /><Marigold on={place([24, 18.500], -5, 1)} /></g>;
}

/** Twine wound twice round the stems, with a small bow. */
function Twine({ on }) {
  const c = "#d9a860", ink = inkOf(c), d = (way) => curve(way.map(on.p));
  const cord = (path, w = 1.5) => <g key={path} fill="none"><path d={path} stroke={ink} strokeWidth={w + 0.9} /><path d={path} stroke={c} strokeWidth={w} /><path d={path} stroke={light(c, 0.55)} strokeWidth={w * 0.6} strokeDasharray="0.900 1.300" strokeLinecap="butt" /></g>;
  return <g strokeLinecap="round" strokeLinejoin="round">{cord(d([[0, 14], [5, 20], [7, 24]]))}{cord(d([[0, 14], [-4, 20], [-3, 25]]))}{cord(d([[-5, 12.500], [0, 14], [5, 12.500]]), 1.8)}{cord(d([[-4.800, 15], [0, 16.500], [4.800, 15]]), 1.8)}{cord(`${d([[0, 14.500], [-6, 10.500], [-10, 13], [-7, 17], [0, 14.500]])}`)}{cord(`${d([[0, 14.500], [6, 10.500], [10, 13], [7, 17], [0, 14.500]])}`)}</g>;
}
/** Three of a kind tied together, in a box of 64 × 64: standing in the basket, or (`down`) hung up by the stems. */
export function Bunch({ kind, down = false }) {
  const all = place([32, 32], down ? 180 : 0), one = (x, y, roll, s) => place(all.p([x, y]), all.a(roll), s);
  // (the stems cross where they're tied and part again below)
  const stems = (heads, c, w = 1.7) => heads.map(([x, y], i) => <Stalk key={i} on={all} way={[[x, y], [x * 0.34, 5], [x * -0.04, 14], [x * -0.24, 28]]} w={w} c={c} />);
  let body;
  if (kind === "mint") body = <g>{stems([[-12, 0], [12, 0], [0, -4]], "#5fa26a", 1.9)}<Mint on={one(-11, -6, -27, 0.78)} line={1.2} /><Mint on={one(11, -6, 27, 0.78)} line={1.2} /><Mint on={one(0, -9, 0, 0.94)} line={1.2} /></g>;
  else if (kind === "lavender") {
    const tips = [[-23, -11], [23, -11], [-12, -21], [12, -21], [0, -24]];
    body = <g>{stems(tips.map(([x]) => [x * 0.5, 2]), "#94b18e", 1.2)}{tips.map((tip, i) => <Spike key={i} c={i > 3 ? "#9d74ea" : "#8c62dc"} foot={all.p([tip[0] * 0.1, 14])} tip={all.p(tip)} seed={i + 2} size={i > 3 ? 1 : 0.84} />)}</g>;
  } else if (kind === "chamomile") {
    const heads = [[-15, -9], [15, -11], [0, -20], [1, 0]];
    body = <g>{stems(heads, STEM, 1.4)}<Feather on={all} at={[-3, 10]} a={-58} len={17} /><Feather on={all} at={[3, 10]} a={58} len={17} /><Chamomile on={one(0, -19, 2, 0.6)} tilt={52} seed={5} line={1.3} /><Chamomile on={one(-15, -8, -18, 0.7)} tilt={46} seed={7} line={1.3} /><Chamomile on={one(15, -10, 16, 0.68)} tilt={40} seed={8} line={1.3} /><Chamomile on={one(1, 0, 0, 0.72)} tilt={30} seed={9} line={1.3} /></g>;
  } else if (kind === "rose") {
    const heads = [[-15, -4], [15, -5], [0, -10]];
    body = <g>{stems(heads, STEM, 1.9)}{[[-4, 8, -72], [4, 8, 72], [-6, 3, -40], [6, 3, 40]].map(([x, y, a], i) => <Blade key={i} on={all} at={[x, y]} a={a} len={16} wid={5.2} c={i % 2 ? "#55995e" : "#5fa565"} teeth={[6, 0.09]} veins={3} line={1.2} bend={a / 6} />)}<Rose on={one(-14, -11, -22, 0.74)} seed={3} line={1.3} c="#e84a6b" /><Rose on={one(14, -12, 22, 0.74)} seed={5} line={1.3} c="#e84a6b" /><Rose on={one(0, -14, 0, 0.88)} seed={2} line={1.3} /></g>;
  } else if (kind === "borage") {
    const heads = [[-14, -9], [14, -13], [2, 0]];
    body = <g>{stems(heads, "#8aa56c", 1.6)}<Blade on={all} at={[-3, 9]} a={-66} len={18} wid={5} c="#7da56a" line={1.2} bend={-10} {...lancet} /><Blade on={all} at={[3, 9]} a={66} len={18} wid={5} c="#719a60" line={1.2} bend={10} {...lancet} />{[[-3, -14, -4, -25], [-3, -14, -11, -26], [16, 3, 25, 2]].map(([x, y, a, b], i) => <Bud key={i} from={all.p([x, y])} to={all.p([a, b])} r={3} c="#e58fc0" green="#8aa56c" long={1.3} w={1} />)}<Borage on={one(-13, -9, -10, 0.72)} tilt={34} seed={5} line={1.3} /><Borage on={one(14, -12, 14, 0.72)} tilt={38} seed={6} line={1.3} /><Borage on={one(2, 0, 4, 0.74)} seed={4} line={1.3} /></g>;
  } else {
    const heads = [[-14, -8], [14, -9], [0, -4]];
    body = <g>{stems(heads, STEM, 1.9)}<Blade on={all} at={[-3, 9]} a={-68} len={18} wid={3.8} c="#5f9f5a" line={1.2} bend={-10} {...lancet} teeth={[7, 0.18]} /><Blade on={all} at={[3, 9]} a={68} len={18} wid={3.8} c="#549352" line={1.2} bend={10} {...lancet} teeth={[7, 0.18]} /><Marigold on={one(-13, -13, -20, 0.72)} tilt={52} seed={7} line={1.2} c="#ef6f1c" /><Marigold on={one(13, -14, 20, 0.72)} tilt={52} seed={8} line={1.2} c="#ef6f1c" /><Marigold on={one(0, -7, 0, 0.8)} tilt={42} seed={6} line={1.2} /></g>;
  }
  return <g>{body}<Twine on={all} /></g>;
}
