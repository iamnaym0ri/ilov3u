// One in common: painted china on a woven blanket. Art for _solo/paint.jsx: plain functions of their props.
import { mix } from "../../../games/artsy/bouquet/colour.js";
import { Fall, GOLD, HEART, Metal, Round, TAU, at, dice, n } from "../../../games/_solo/charms.jsx";
import { usePicture } from "../../../games/_solo/paint.jsx";

// rim: the glaze on the rim; vine, leaf; f, g: the two flowers; edge: the line round it
const SET = {
  a: { rim: ["#ffe9e6", "#f9c3c6", "#e98f9d"], vine: "#6b9a58", leaf: ["#a9cf8c", "#5f9150", "#39612f"], f: ["#ff9fae", "#d8405b", "#93203c"], g: ["#ffffff", "#f7a9b5", "#c04a66"], edge: "#9c1c3b", line: "#d8405b" },
  b: { rim: ["#f0e9ff", "#d3c3f6", "#a68fe0"], vine: "#6b9a6a", leaf: ["#b0d4a0", "#64966a", "#355f47"], f: ["#c5aef8", "#7a58c6", "#472d8a"], g: ["#ffffff", "#b9ccf7", "#5d78c4"], edge: "#4a2f8c", line: "#8767cf" },
  gold: { rim: ["#fff6dc", "#f6dda2", "#dcae5b"], vine: "#b98a35", leaf: ["#f7dd94", "#cf9c3f", "#8a5d1c"], f: ["#a9c8f5", "#5b87d0", "#2f4f91"], g: ["#ffffff", "#ffd98a", "#b97f24"], edge: "#87591c", line: "#c39340" },
};
const C = 170;
const ring = (r) => `M${C - r} ${C}A${r} ${r} 0 1 1 ${C + r} ${C}A${r} ${r} 0 1 1 ${C - r} ${C}Z`;

function Rose({ c }) {
  return (
    <>
      {[0, 72, 144, 216, 288].map((t) => <path key={t} transform={`rotate(${t})`} d="M0 0C-5-1.500-5-7 0-7.200C5-7 5-1.500 0 0Z" fill={t % 144 ? c[1] : mix(c[0], c[1], 0.35)} stroke={c[2]} strokeWidth=".8" />)}
      <circle r="3.300" fill={c[1]} stroke={c[2]} strokeWidth=".7" /><path d="M-1.800.600C-2-1.800 1.400-2.400 1.800-.300C2 1.200.200 1.600-.300.500" fill="none" stroke={c[0]} strokeWidth=".9" strokeLinecap="round" />
    </>
  );
}
const Bloom = ({ c, eye = "#ffd35c", many = 5 }) => (
  <>
    {Array.from({ length: many }, (_, i) => <path key={i} transform={`rotate(${(i * 360) / many})`} d="M0-.500C-3.800-2-3.200-6.200 0-5.800C3.200-6.200 3.800-2 0-.500Z" fill={c[0]} stroke={c[2]} strokeWidth=".75" />)}
    {Array.from({ length: many }, (_, i) => <path key={i} transform={`rotate(${(i * 360) / many})`} d="M0-1.500V-3.500" stroke={c[1]} strokeWidth="1.100" strokeLinecap="round" />)}
    <circle r="1.700" fill={eye} stroke="#8a5d1c" strokeWidth=".5" />
  </>
);
const Leaf = ({ c, s = 1 }) => <g transform={`scale(${s})`}><path d="M0 0C2.500-4.500 8-5 11.500-2C8 2 3 3 0 0Z" fill={c[1]} stroke={c[2]} strokeWidth=".8" strokeLinejoin="round" /><path d="M2-.600C4.500-3.300 7.500-3.600 10-2.200" fill="none" stroke={c[0]} strokeWidth="1.100" strokeLinecap="round" /></g>;

/** What's painted round the rim: a vine that wanders, leaves along it, two flowers by turns. */
function Garland({ kind, c, many = 14 }) {
  const r = dice(kind === "a" ? 5 : kind === "b" ? 9 : 14), wave = Array.from({ length: 169 }, (_, i) => at((i / 168) * TAU, 158.500 + Math.sin((i / 168) * TAU * many) * 2.600, C, C));
  return (
    <>
      <path d={`M${wave.map((p) => p.map(n).join(" ")).join("L")}Z`} fill="none" stroke={c.vine} strokeWidth="1.300" />
      {Array.from({ length: many * 2 }, (_, i) => {
        const a = (i / (many * 2)) * TAU, [x, y] = at(a, 158.500, C, C), t = (a * 360) / TAU, big = i % 2 === 0, u = 0.9 + r() * 0.16;
        return (
          <g key={i} transform={`translate(${n(x)} ${n(y)}) rotate(${n(t + (r() - 0.5) * 14)})`}>
            {big && <><g transform="translate(5 1) rotate(16)"><Leaf c={c.leaf} s={0.74} /></g><g transform="translate(-5 0) scale(-1 1) rotate(-12)"><Leaf c={c.leaf} s={0.74} /></g></>}
            <g transform={`scale(${n(big ? u : u * 0.68)}) rotate(${n(r() * 70)})`}>{big ? (kind === "a" ? <Rose c={c.f} /> : <Bloom c={c.f} many={kind === "b" ? 5 : 6} />) : <Bloom c={c.g} />}</g>
          </g>
        );
      })}
    </>
  );
}
/** A plate from above, 340 by 352 (the last 12 are its shade): `kind` a, b, or gold for the one in the middle. */
export function PlateArt({ kind = "gold", dark }) {
  const c = SET[kind], white = dark ? ["#fbf5ec", "#efe6da", "#d9cbba"] : ["#ffffff", "#fffcf6", "#efe3d2"];
  return (
    <>
      <defs>
        <Round id="s" cx={0.5} cy={0.5} r={0.5} stops={[[0.86, dark ? "#080a12" : "#4a2410", dark ? 0.6 : 0.42], [1, dark ? "#080a12" : "#4a2410", 0]]} />
        <Fall id="r" x1={0.15} y1={0.1} x2={0.85} y2={0.9} stops={[[0, c.rim[0]], [0.5, mix(c.rim[0], c.rim[1], 0.65)], [1, mix(c.rim[1], c.rim[2], 0.35)]]} />
        <Round id="w" cx={0.44} cy={0.4} r={0.62} stops={[[0, white[0]], [0.72, white[1]], [1, white[2]]]} /><Metal id="g" />
        <Fall id="i" x1={0.15} y1={0.1} x2={0.85} y2={0.9} stops={[[0, "#6b4424", 0.34], [0.42, "#6b4424", 0], [0.6, "#ffffff", 0], [1, "#ffffff", 0.95]]} />
      </defs>
      <ellipse cx={C + 3} cy="178" rx="168" ry="174" fill="url(#s)" />
      <circle cx={C} cy={C} r="169" fill={c.edge} /><circle cx={C} cy={C} r="167.500" fill="url(#g)" /><circle cx={C} cy={C} r="165.200" fill="url(#r)" stroke={c.edge} strokeOpacity=".55" strokeWidth=".9" />
      <Garland kind={kind} c={c} />
      <circle cx={C} cy={C} r="148" fill="url(#w)" stroke={c.line} strokeWidth="1.700" /><circle cx={C} cy={C} r="145" fill="none" stroke="url(#g)" strokeWidth="1.300" />
      {/* the step down into its hollow */}
      <circle cx={C} cy={C} r="138.500" fill="none" stroke="url(#i)" strokeWidth="6" /><circle cx={C} cy={C} r="135" fill="none" stroke="#8a6442" strokeOpacity=".1" strokeWidth="1.200" />
      {/* the glaze: a window's light on the rim, and low on the far side */}
      <path d={`M${at(4.92, 161, C, C).map(n).join(" ")}A161 161 0 0 1 ${at(5.92, 161, C, C).map(n).join(" ")}`} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="6" strokeLinecap="round" />
      <path d={`M${at(5.07, 141, C, C).map(n).join(" ")}A141 141 0 0 1 ${at(5.67, 141, C, C).map(n).join(" ")}M${at(5.77, 141, C, C).map(n).join(" ")}A141 141 0 0 1 ${at(5.86, 141, C, C).map(n).join(" ")}`} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <path d={`M${at(1.92, 162.500, C, C).map(n).join(" ")}A162.500 162.500 0 0 1 ${at(2.82, 162.500, C, C).map(n).join(" ")}`} fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="2.200" strokeLinecap="round" />
    </>
  );
}
/** A plate lying upside down: blue glaze, its foot, the maker's heart between two sprigs. */
export function UnderArt({ dark }) {
  const c = dark ? ["#93a9dc", "#6379ad", "#445788", "#222f58"] : ["#c9d9fa", "#93aee4", "#6785c9", "#34487f"], pale = dark ? "#c3d1f2" : "#f0f5ff";
  const Sprig = () => <g fill="none" stroke={pale} strokeLinecap="round"><path d="M0 26C17 22 27 10 27-8" strokeWidth="1.700" />{[[10, 23.500, 70], [18.500, 17.500, 48], [24.500, 8, 26], [27, -4, 6]].map(([x, y, t], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${t})`}><path d="M0 0C-6-2-7-8-4-11C0-8 1-4 0 0ZM0 0C4-4 9-5 12-3C10 1 5 2 0 0Z" fill={pale} fillOpacity=".85" stroke={c[3]} strokeOpacity=".5" strokeWidth=".7" /></g>)}</g>;
  return (
    <>
      <defs>
        <Round id="s" cx={0.5} cy={0.5} r={0.5} stops={[[0.86, "#1c1430", dark ? 0.6 : 0.42], [1, "#1c1430", 0]]} /><Round id="b" cx={0.38} cy={0.32} r={0.78} stops={[[0, c[0]], [0.5, c[1]], [1, c[2]]]} /><Round id="f" cx={0.6} cy={0.66} r={0.75} stops={[[0, c[0]], [0.6, c[1]], [1, c[2]]]} />
        <Fall id="e" x1={0.15} y1={0.1} x2={0.85} y2={0.9} stops={[[0, "#ffffff", 0.95], [0.45, "#ffffff", 0], [0.6, c[3], 0], [1, c[3], 0.6]]} /><Fall id="k" x1={0.15} y1={0.1} x2={0.85} y2={0.9} stops={[[0, "#fdf6ea"], [0.5, "#e6dccf"], [1, "#b5aaa8"]]} />
      </defs>
      <ellipse cx={C + 3} cy="178" rx="168" ry="174" fill="url(#s)" /><circle cx={C} cy={C} r="169" fill={c[3]} /><circle cx={C} cy={C} r="167.300" fill="url(#b)" />
      <circle cx={C} cy={C} r="162" fill="none" stroke="url(#e)" strokeWidth="5" />
      {[152, 147].map((k) => <circle key={k} cx={C} cy={C} r={k} fill="none" stroke={pale} strokeOpacity=".7" strokeWidth={k > 150 ? 1.7 : 0.9} />)}
      {Array.from({ length: 24 }, (_, i) => { const [x, y] = at((i / 24) * TAU, 133, C, C); return <g key={i} transform={`translate(${n(x)} ${n(y)}) rotate(${n(i * 15 + 90)})`}><path d="M0-7C5-3 5 3 0 8C-5 3-5-3 0-7Z" fill={i % 2 ? pale : "none"} fillOpacity=".34" stroke={pale} strokeOpacity=".62" strokeWidth="1.100" /><circle cx="17.400" cy="0" r="1.500" fill={pale} fillOpacity=".6" /></g>; })}
      <circle cx={C + 2} cy={C + 5} r="101" fill={c[3]} opacity=".3" /><circle cx={C} cy={C} r="100" fill="url(#k)" stroke={c[3]} strokeWidth="1.300" /><circle cx={C} cy={C} r="96.500" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.400" /><circle cx={C} cy={C} r="91" fill="url(#f)" stroke={c[3]} strokeWidth="1.300" /><circle cx={C} cy={C} r="87.500" fill="none" stroke={c[3]} strokeOpacity=".22" strokeWidth="5" />
      <g transform={`translate(${C} ${C + 4})`}><Sprig /><g transform="scale(-1 1)"><Sprig /></g></g>
      <path d={`M${at(4.97, 119, C, C).map(n).join(" ")}A119 119 0 0 1 ${at(5.77, 119, C, C).map(n).join(" ")}`} fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="9" strokeLinecap="round" />
    </>
  );
}
/** The maker's heart on it, 60 by 60. */
export const MakerArt = () => <><path d={HEART} transform="translate(4 6) scale(.52)" fill="#22305e" opacity=".3" /><path d={HEART} transform="translate(4 3) scale(.52)" fill="#eef4ff" stroke="#34487f" strokeWidth="4" strokeLinejoin="round" /><path d="M14 23C15 16 20 13 25 15" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" /><path d="M45 25C44 35 38 42 31 47" stroke="#93aee4" strokeWidth="2.600" fill="none" strokeLinecap="round" /></>;
/** One plate on a stack, from the side, 48 by 18. */
export function StackArt({ owner }) {
  const c = SET[owner];
  return (
    <>
      <defs><Fall id="r" x1={0} x2={1} y2={0.3} stops={[[0, c.rim[0]], [0.6, c.rim[1]], [1, c.rim[2]]]} /><Round id="w" cx={0.4} cy={0.3} r={0.8} stops={[[0, "#fff"], [1, "#ecdccb"]]} /></defs>
      <path d="M1.500 8C3 15.500 14 16.800 24 16.800S45 15.500 46.500 8Z" fill={c.rim[2]} stroke={c.edge} strokeWidth="1.300" strokeLinejoin="round" /><path d="M9 13.800C16 15.800 32 15.800 39 13.800" stroke={c.edge} strokeOpacity=".4" strokeWidth="1.300" fill="none" />
      <ellipse cx="24" cy="7.500" rx="22.700" ry="6.500" fill="url(#r)" stroke={c.edge} strokeWidth="1.300" /><ellipse cx="24" cy="7" rx="21" ry="5.400" fill="none" stroke={GOLD.mid} strokeWidth=".8" />
      {Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU; return <circle key={i} cx={n(24 + Math.cos(a) * 18)} cy={n(7.200 + Math.sin(a) * 4.500)} r={i % 2 ? 0.8 : 1.1} fill={i % 2 ? c.leaf[1] : c.f[1]} />; })}
      <ellipse cx="24" cy="7.400" rx="14.500" ry="3.500" fill="url(#w)" stroke={c.line} strokeWidth=".8" /><path d="M12 6.600C15 4.800 20 4.300 25 4.300" stroke="#fff" strokeWidth="1.200" fill="none" strokeLinecap="round" />
    </>
  );
}
/** Frozen over: a pane of ice, 200 by 200, ferns of frost grown in from its edge, one large crystal. */
export function FrostArt() {
  const r = dice(88), Fern = ({ a, long }) => {
    const [x, y] = at(a, 97, 100, 100), t = (a * 360) / TAU + 90;
    return <g transform={`translate(${n(x)} ${n(y)}) rotate(${n(t)})`}><path d={`M0 0Q${n(long / 2)} ${n((r() - 0.5) * 8)} ${n(long)} 0`} />{Array.from({ length: 6 }, (_, i) => { const p = long * (0.12 + i * 0.14), k = long * 0.34 * (1 - i * 0.12); return <path key={i} d={`M${n(p)} 0l${n(k * 0.75)} ${n(-k * 0.62)}M${n(p)} 0l${n(k * 0.75)} ${n(k * 0.62)}`} strokeWidth=".9" />; })}</g>;
  };
  const arms = [0, 60, 120, 180, 240, 300];
  const Flake = (p) => <g {...p} fill="none" strokeLinecap="round" strokeLinejoin="round">{arms.map((t) => <path key={t} transform={`rotate(${t} 100 100)`} d="M100 100V47M100 62L89 52M100 62L111 52M100 76L86 64M100 76L114 64M100 88L92 81M100 88L108 81" />)}</g>;
  return (
    <>
      <defs><Round id="i" cx={0.42} cy={0.36} r={0.72} stops={[[0, "#eef8ff", 0.66], [0.6, "#cfe6f9", 0.82], [1, "#a5cbea", 0.95]]} /><Fall id="l" stops={[[0, "#ffffff", 0.75], [1, "#ffffff", 0.05]]} /><Fall id="f" x1={0.5} x2={0.5} stops={[[0, "#8fc0e6"], [1, "#4a80b8"]]} /></defs>
      <circle cx="100" cy="100" r="98.500" fill="url(#i)" stroke="#5a8fc2" strokeWidth="1.600" /><path d="M24 40L70 4L92 3L10 74ZM128 194L196 128L193 142L144 189Z" fill="url(#l)" /><circle cx="100" cy="100" r="95.500" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="2.400" />
      <g fill="none" stroke="#fff" strokeWidth="1.500" strokeLinecap="round" strokeOpacity=".95">{Array.from({ length: 19 }, (_, i) => <Fern key={i} a={(i / 19) * TAU + r() * 0.12} long={22 + r() * 17} />)}</g>
      <path d="M41 117L56 109L63 121M147 71L138 84L150 91M56 109L51 98" stroke="#fff" strokeOpacity=".8" strokeWidth="1.100" fill="none" />
      <Flake stroke="#2f5f94" strokeOpacity=".3" strokeWidth="6.500" transform="translate(1.500 3)" /><Flake stroke="#3f74ab" strokeWidth="6" /><Flake stroke="#e9f6ff" strokeWidth="3" /><path d="M100 91L108 95.500V104.500L100 109L92 104.500V95.500Z" fill="#fff" stroke="#3f74ab" strokeWidth="1.500" strokeLinejoin="round" /><path d="M100 95L104 97.500V102L100 105" fill="none" stroke="#9cc8ea" strokeWidth="1.500" strokeLinejoin="round" />
    </>
  );
}

const RUG = {
  day: { rug: "#fff1d8", warm: "#fbdcb4", line: "#e79a7c", cool: "#aed3c2", lit: "#ffffff", low: "#b98a56", edge: "#9a5a38" },
  night: { rug: "#424a5e", warm: "#46556c", line: "#a06a66", cool: "#56786f", lit: "#8d9ac0", low: "#1c2233", edge: "#161a24" },
};
/** The blanket, 96 by 128, woven: laid beside and below itself it goes on. */
export function RugArt({ dark }) {
  const c = RUG[dark ? "night" : "day"], r = dice(29), threads = [];
  for (let i = 0; i < 64; i++) { const y = i * 2 + 1; threads.push(<path key={`h${i}`} d={`M0 ${y}H96`} stroke={r() < 0.5 ? c.lit : c.low} strokeOpacity={n(0.08 + r() * 0.15)} strokeWidth={n(0.7 + r() * 0.5)} strokeDasharray="3 1" strokeDashoffset={(i % 2) * 2} />); }
  for (let i = 0; i < 48; i++) threads.push(<path key={`v${i}`} d={`M${i * 2 + 1} 0V128`} stroke={r() < 0.5 ? c.low : c.lit} strokeOpacity={n(0.06 + r() * 0.12)} strokeWidth={n(0.5 + r() * 0.4)} strokeDasharray="1 1" strokeDashoffset={i % 2} />);
  const diamond = (x, k) => `M${x - k} 79.500L${x} ${79.500 - k}L${x + k} 79.500L${x} ${79.500 + k}Z`;
  return (
    <>
      <path d="M0 0H96V128H0Z" fill={c.rug} /><path d="M0 61H96V98H0Z" fill={c.warm} /><path d="M0 111H96V118H0Z" fill={c.cool} />
      {/* figures woven into the wide stripe */}
      {[0, 48, 96].map((x) => <g key={x} fill="none" stroke={c.line} strokeLinejoin="round"><path d={diamond(x, 13)} strokeWidth="1.700" strokeOpacity=".75" /><path d={diamond(x, 8)} strokeWidth="1.300" stroke={c.cool} /><path d={diamond(x, 3.400)} fill={c.line} strokeWidth=".6" /></g>)}
      {[24, 72].map((x) => <g key={x} fill={c.line} fillOpacity=".8">{[[0, 0], [0, -6], [0, 6], [-5, 0], [5, 0]].map(([a, b], i) => <path key={i} d={`M${x + a - 1.500} ${79.500 + b}l1.500-1.500l1.500 1.500l-1.500 1.500Z`} />)}</g>)}
      {[58, 98].map((y) => <path key={y} d={`M0 ${y}H96V${y + 3}H0Z`} fill={c.line} />)}{[103.500, 107, 120.500, 124].map((y) => <path key={y} d={`M0 ${y}H96`} stroke={c.line} strokeOpacity=".5" strokeWidth="1.200" strokeDasharray="3 3" strokeDashoffset={y > 110 ? 0 : 1.500} />)}
      {threads}
    </>
  );
}
/** Its fringe, 24 by 14: threads knotted into tassels that lie on the grass. */
export function FringeArt({ dark }) {
  const c = RUG[dark ? "night" : "day"];
  return (
    <>
      {[6, 18].map((x, i) => (
        <g key={x} strokeLinecap="round">
          <path d={`M${x - 5} 14.500L${x} 8.500L${x + 5} 14.500`} fill="none" stroke={c.edge} strokeWidth="2" /><path d={`M${x - 5} 14.500L${x} 8.500L${x + 5} 14.500`} fill="none" stroke={c.rug} strokeWidth="1" />
          <path d={`M${x - 1.300} 8L${x - 4} 1Q${x} -.500 ${x + 4} 1L${x + 1.300} 8Z`} fill={c.rug} stroke={c.edge} strokeWidth=".9" strokeLinejoin="round" /><path d={`M${x - 0.600} 7L${x - 2} 1M${x} 7V.800M${x + 0.600} 7L${x + 2} 1`} stroke={c.low} strokeOpacity=".7" strokeWidth=".6" />
          <path d={`M${x - 2} 7.300H${x + 2}`} stroke={c.edge} strokeWidth="3" /><path d={`M${x - 2} 7.200H${x + 2}`} stroke={i ? c.line : c.cool} strokeWidth="1.700" />
        </g>
      ))}
    </>
  );
}
/** Daisies at the blanket's edge, 44 by 96; a ladybird on one of them if `bug`. */
export function DaisiesArt({ dark, bug }) {
  const p = dark ? ["#cfd8cf", "#8ea595", "#24382c"] : ["#ffffff", "#e3ecd8", "#6d8c5c"], g = dark ? ["#6f9a6e", "#456b4c", "#1e3626"] : ["#b7dc8b", "#6fa556", "#3b6a35"], r = dice(bug ? 51 : 52);
  const Daisy = ({ x, y, k, stem }) => (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d={stem} fill="none" stroke={g[2]} strokeWidth="2.600" strokeLinecap="round" /><path d={stem} fill="none" stroke={g[1]} strokeWidth="1.200" strokeLinecap="round" />
      <ellipse cx="1.500" cy="2.500" rx="10.500" ry="10" fill="#1f3a1c" opacity=".3" />{[0, 1].map((l) => Array.from({ length: 9 }, (_, i) => <path key={`${l}${i}`} transform={`rotate(${n(i * 40 + l * 20 + r() * 6)}) scale(${l ? 0.86 : 1})`} d="M0-2C-3.400-5-3.200-12.500 0-13C3.200-12.500 3.400-5 0-2Z" fill={l ? p[0] : p[1]} stroke={p[2]} strokeWidth=".8" />))}
      <circle r="4.200" fill="#ffc83f" stroke="#a26a12" strokeWidth=".9" />{Array.from({ length: 7 }, (_, i) => { const [a, b] = at((i / 7) * TAU, 2.300, 0, 0); return <circle key={i} cx={n(a)} cy={n(b)} r=".7" fill="#c98514" />; })}<circle cx="-1.200" cy="-1.300" r="1.100" fill="#fff" opacity=".7" />
    </g>
  );
  return (
    <>
      {[[10, 92, -24, 40], [16, 94, 4, 46], [22, 93, 22, 36], [30, 95, 16, 26], [6, 95, -14, 22]].map(([x, y, l, h], i) => <path key={i} d={`M${x - 2} ${y}Q${n(x + l * 0.2)} ${n(y - h * 0.6)} ${x + l * 0.6} ${y - h}Q${n(x + l * 0.4 + 3)} ${n(y - h * 0.5)} ${x + 2.500} ${y}Z`} fill={i % 2 ? g[0] : g[1]} stroke={g[2]} strokeWidth=".9" strokeLinejoin="round" />)}
      <Daisy x={17} y={22} k={1} stem="M0 0C4 24 2 44 2 68" /><Daisy x={29} y={54} k={0.8} stem="M0 0C-2 18-6 34-9 46" />
      {bug && <g transform="translate(21 13) rotate(38) scale(.72)"><path d="M0-6V-9M-3-5L-5-8M3-5L5-8" stroke="#3a1420" strokeWidth="1.200" strokeLinecap="round" /><circle cy="-4.500" r="3.400" fill="#3a1420" /><ellipse rx="6" ry="6.500" cy="1" fill="#e0384c" stroke="#5e0c24" strokeWidth="1.100" /><path d="M0-5V7.500" stroke="#5e0c24" strokeWidth="1" />{[[-3, -1], [3, -1], [-2.800, 3.500], [2.800, 3.500]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r="1.200" fill="#3a1420" />)}<path d="M-4-2C-3-4-1.500-4.500-.800-4.500" stroke="#fff" strokeOpacity=".8" strokeWidth="1" fill="none" strokeLinecap="round" /></g>}
    </>
  );
}

const night = () => document.documentElement.dataset.scheme === "dark";
/** A plate as a picture's address; `kind` also "under". Null until it's painted. */
export function usePlate(kind) {
  const dark = night();
  return usePicture(`oic:plate:${kind}:${dark}`, kind === "under" ? <UnderArt dark={dark} /> : <PlateArt kind={kind} dark={dark} />, [0, 0, 340, 352], 340, { soon: true });
}
/** The blanket and its fringe for place.css. */
export function useRug() {
  const dark = night(), rug = usePicture(`oic:rug:${dark}`, <RugArt dark={dark} />, [0, 0, 96, 128], 96, { soon: true }), fringe = usePicture(`oic:fringe:${dark}`, <FringeArt dark={dark} />, [0, 0, 24, 14], 24, { soon: true });
  return { ...(rug && { "--bo-pic-rug": `url("${rug}")` }), ...(fringe && { "--bo-pic-fringe": `url("${fringe}")` }) };
}
