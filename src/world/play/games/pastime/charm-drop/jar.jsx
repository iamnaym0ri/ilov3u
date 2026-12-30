// Charm drop's things: sweets of coloured glass with a charm set in each, the big jar, its cork, the kitchen's painted tiles.
// Art for paint.jsx (and for the jar's own canvas).
import { mix } from "../../artsy/bouquet/colour.js";
import { Fall, Round, dice, n } from "../../_solo/charms.jsx";

/** One sweet, 20 by 20: a cushion of glass, lit from above left, a pearly charm in it. */
export function BeadArt({ look }) {
  const { fill, top, edge, motif } = look, deep = mix(fill, edge, 0.55);
  const shape = "M5.600 .8H14.400C17.700 .8 19.200 2.300 19.200 5.600V14.400C19.200 17.700 17.700 19.200 14.400 19.200H5.600C2.300 19.200 .8 17.700 .8 14.400V5.600C.8 2.300 2.300 .8 5.600 .8Z";
  const face = "M6 2.400H14C16.800 2.400 17.600 3.200 17.600 6V13.200C17.600 16 16.800 16.800 14 16.800H6C3.200 16.800 2.400 16 2.400 13.200V6C2.400 3.200 3.200 2.400 6 2.400Z";
  return (
    <>
      <defs><Fall id="b" x1={0.2} x2={0.8} stops={[[0, mix(top, "#ffffff", 0.35)], [0.4, fill], [1, deep]]} /><Round id="f" cx={0.34} cy={0.22} r={0.95} stops={[[0, mix(top, "#ffffff", 0.3)], [0.38, mix(fill, top, 0.3)], [0.78, fill], [1, mix(fill, edge, 0.32)]]} /><Fall id="m" x1={0.3} x2={0.7} stops={[[0, "#ffffff"], [0.6, "#fff3e4"], [1, mix("#f6dcc0", top, 0.4)]]} /></defs>
      <path d={shape} fill={edge} /><path d={shape} fill="url(#b)" transform="translate(10 10) scale(.93) translate(-10 -10)" />
      <path d={face} fill="url(#f)" /><path d="M4 15.600C6 17.200 14 17.200 16.200 15.400" stroke={mix(top, "#ffffff", 0.4)} strokeOpacity=".75" strokeWidth=".9" fill="none" strokeLinecap="round" />
      <path d={motif} transform="translate(4.400 4.500) scale(.56)" fill={edge} opacity=".6" /><path d={motif} transform="translate(4.400 3.900) scale(.56)" fill="url(#m)" stroke={mix(edge, fill, 0.25)} strokeWidth="1" strokeLinejoin="round" />
      <path d="M3.300 7.200C3.400 4.400 4.300 3.400 7 3.200H11.500C9 4.200 5.600 5.600 4.700 8.600C4.300 9.400 3.300 8.800 3.300 7.200Z" fill="#fff" opacity=".72" /><circle cx="14.700" cy="4.300" r=".8" fill="#fff" opacity=".85" />
    </>
  );
}

/** The jar round an inside of w by h, in px; 0, 0 is the inside's top left. `back`: what the charms lie against; else what lies over them. */
export const JAR = (w, h) => [-20, -26, w + 40, h + 50];
export function JarArt({ w, h, back, dark, cell }) {
  const line = dark ? "#9db0ea" : "#42589f", r = cell * 0.75, L = -6, R = w + 6, B = h + 10;
  const body = `M${L} -6V${n(B - r)}Q${L} ${B} ${n(L + r)} ${B}H${n(R - r)}Q${R} ${B} ${R} ${n(B - r)}V-6Z`;
  if (back)
    return (
      <>
        <defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="0">{(dark ? [[0, "#485685"], [0.06, "#2a3150"], [0.5, "#222842"], [0.94, "#2a3150"], [1, "#485685"]] : [[0, "#b9cbf2"], [0.05, "#e4ecfd"], [0.3, "#f7faff"], [0.7, "#f1f5ff"], [0.95, "#dde7fb"], [1, "#b3c6ef"]]).map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient><Fall id="d" x1={0.5} x2={0.5} stops={dark ? [[0, "#0c1022", 0.5], [0.08, "#0c1022", 0], [0.85, "#0c1022", 0], [1, "#0c1022", 0.4]] : [[0, "#6f88cf", 0.35], [0.07, "#6f88cf", 0], [0.86, "#6f88cf", 0], [1, "#6f88cf", 0.3]]} /></defs>
        <ellipse cx={w / 2 + 4} cy={B + 3} rx={w / 2 + 12} ry="8" fill="#4a2614" opacity=".28" />
        <path d={body} fill="url(#g)" /><path d={body} fill="url(#d)" />
      </>
    );
  return (
    <>
      <defs><linearGradient id="lip" x1="0" x2="1" y1="0" y2="0">{(dark ? [[0, "#8398d8"], [0.12, "#dfe7ff"], [0.24, "#6a7dbb"], [0.6, "#4d5e97"], [0.9, "#8a9edd"], [1, "#4d5e97"]] : [[0, "#a9bdec"], [0.1, "#ffffff"], [0.24, "#d6e1fb"], [0.55, "#bccdf3"], [0.86, "#f3f7ff"], [1, "#9db3e6"]]).map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient><Fall id="l" x1={0} x2={1} y2={0} stops={[[0, "#fff", 0.9], [1, "#fff", 0.35]]} /></defs>
      {/* thick at its foot, thin at its walls */}
      <path d={`M${L + 2.500} ${n(B - r - 2)}Q${L + 3} ${B - 2.500} ${n(L + r)} ${B - 2.500}H${n(R - r)}Q${R - 3} ${B - 2.500} ${R - 2.500} ${n(B - r - 2)}V${n(B - r)}C${R - 6} ${h - 2} ${n(R - r)} ${h + 1} ${n(R - r - 2)} ${h + 1}H${n(L + r + 2)}C${n(L + r)} ${h + 1} ${L + 6} ${h - 2} ${L + 2.500} ${n(B - r)}Z`} fill={dark ? "#8ba0e2" : "#8ea8e6"} opacity=".6" /><path d={`M${n(L + r)} ${h + 4}H${n(R - r * 1.600)}`} stroke="#fff" strokeOpacity={dark ? 0.4 : 0.9} strokeWidth="1.700" strokeLinecap="round" />
      <path d={body} fill="none" stroke={line} strokeWidth="1.900" strokeLinejoin="round" /><path d={`M${L + 3} 6V${n(B - r)}M${R - 3} 6V${n(B - r)}`} stroke="#fff" strokeOpacity={dark ? 0.25 : 0.75} strokeWidth="1.400" strokeLinecap="round" />
      <path d={`M${L + 5} 24C${L + 4} ${n(h * 0.2)} ${L + 4} ${n(h * 0.4)} ${L + 5} ${n(h * 0.52)}C${L + 8} ${n(h * 0.52)} ${L + 9.500} ${n(h * 0.5)} ${L + 9.500} ${n(h * 0.48)}C${L + 9} ${n(h * 0.3)} ${L + 9.500} ${n(h * 0.14)} ${L + 13} 24C${L + 11} 20 ${L + 6} 20 ${L + 5} 24Z`} fill="url(#l)" opacity={dark ? 0.4 : 1} /><rect x={L + 5} y={n(h * 0.55)} width="4" height={n(h * 0.05)} rx="2" fill="#fff" opacity={dark ? 0.3 : 0.8} />
      <path d={`M${R - 6} ${n(h * 0.72)}V${n(h * 0.93)}`} stroke="#fff" strokeOpacity={dark ? 0.25 : 0.7} strokeWidth="3" strokeLinecap="round" /><path d={`M${R - 6} 26V${n(h * 0.12)}`} stroke="#fff" strokeOpacity={dark ? 0.2 : 0.6} strokeWidth="2.400" strokeLinecap="round" />
      {/* the neck: a rolled rim, a thread of red wool tied round */}
      <rect x={L - 6} y="-15" width={w + 24} height="12" rx="6" fill="url(#lip)" stroke={line} strokeWidth="1.700" /><path d={`M${L + 2} -11.500H${n(R - w * 0.3)}`} stroke="#fff" strokeWidth="2" strokeOpacity=".9" strokeLinecap="round" /><path d={`M${L} -5H${R}`} stroke={line} strokeOpacity=".35" strokeWidth="1.300" />
      {[-0.500, 2.400].map((y) => <g key={y}><path d={`M${L - 1} ${y}H${R + 1}`} stroke="#8d1734" strokeWidth="3.400" strokeLinecap="round" /><path d={`M${L - 1} ${y - 0.400}H${R + 1}`} stroke="#e23c5b" strokeWidth="2.300" strokeLinecap="round" /><path d={`M${L} ${y - 0.900}H${R}`} stroke="#ff9dad" strokeWidth=".9" strokeDasharray="2.400 2.600" /></g>)}
      <g transform={`translate(${n(w * 0.8)} 1)`}><path d="M0 0C-7 -9 -16 -7 -14 -1S-5 4 0 0C7 -9 16 -7 14 -1S5 4 0 0Z" fill="none" stroke="#8d1734" strokeWidth="3.600" strokeLinejoin="round" /><path d="M0 0C-7 -9 -16 -7 -14 -1S-5 4 0 0C7 -9 16 -7 14 -1S5 4 0 0ZM0 0C-3 6 -4 11 -8 16M0 0C3 7 3 12 6 18" fill="none" stroke="#e23c5b" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" /><circle r="2.800" fill="#e23c5b" stroke="#8d1734" strokeWidth=".9" /></g>
    </>
  );
}
/** The cork, w by 48. */
export function CorkArt({ w }) {
  const r = dice(29);
  return (
    <>
      <defs><linearGradient id="s" x1="0" x2="1" y1="0" y2="0">{[[0, "#8a5a33"], [0.12, "#d9a972"], [0.3, "#c08a55"], [0.75, "#9c673a"], [1, "#6d4122"]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient><linearGradient id="t" x1="0" x2="1" y1="0" y2="0.100">{[[0, "#c08a55"], [0.15, "#f3d3a3"], [0.4, "#e3b580"], [1, "#b07a47"]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient></defs>
      <path d={`M12 20H${w - 12}L${w - 18} 44Q${w - 19} 47 ${w - 23} 47H23Q19 47 18 44Z`} fill="url(#s)" stroke="#5a3216" strokeWidth="1.500" strokeLinejoin="round" /><path d={`M14 23H${w - 14}V28H14Z`} fill="#3a1c0a" opacity=".3" />
      <rect x="6" y="2" width={w - 12} height="21" rx="9" fill="url(#t)" stroke="#5a3216" strokeWidth="1.500" /><path d={`M16 6H${n(w * 0.62)}`} stroke="#fff2d8" strokeWidth="2.200" strokeLinecap="round" />
      {Array.from({ length: Math.round(w / 5) }, (_, i) => { const x = 14 + r() * (w - 28), up = r() > 0.42, y = up ? 9 + r() * 10 : 30 + r() * 13; return <path key={i} d={`M${n(x)} ${n(y)}q${n(1.500 + r() * 2)} ${n(-1 + r() * 2)} ${n(3 + r() * 5)} ${n(r() - 0.5)}`} stroke={r() > 0.3 ? "#8a5a33" : "#fbe3bd"} strokeWidth={n(1 + r() * 1.300)} strokeOpacity=".75" strokeLinecap="round" fill="none" />; })}
    </>
  );
}
/** The small glass for the one that's kept, 66 by 74. */
export function KeepArt({ dark }) {
  const line = dark ? "#9db0ea" : "#42589f", body = "M6 12V56Q6 71 21 71H45Q60 71 60 56V12Z";
  return (
    <>
      <defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="0">{(dark ? [[0, "#4d5b8c"], [0.2, "#2a3150"], [0.8, "#262c47"], [1, "#4d5b8c"]] : [[0, "#b9cbf2"], [0.18, "#f7faff"], [0.7, "#eef3ff"], [1, "#b3c6ef"]]).map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient><linearGradient id="r" x1="0" x2="1" y1="0" y2="0">{[[0, "#a5143a"], [0.16, "#ff9dad"], [0.36, "#e23c5b"], [0.8, "#b51f43"], [1, "#7d1230"]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient></defs>
      <path d={body} fill="url(#g)" stroke={line} strokeWidth="1.700" /><path d="M12 63Q16 67 24 67H42Q52 67 55 60" stroke={dark ? "#8ba0e2" : "#8ea8e6"} strokeWidth="3" strokeOpacity=".6" fill="none" strokeLinecap="round" />
      <path d="M11.500 20V48" stroke="#fff" strokeWidth="3.400" strokeOpacity={dark ? 0.3 : 0.95} strokeLinecap="round" /><path d="M55 44V56" stroke="#fff" strokeWidth="2" strokeOpacity={dark ? 0.25 : 0.8} strokeLinecap="round" />
      <rect x="2.500" y="3" width="61" height="10.500" rx="3.500" fill="url(#r)" stroke="#5f0c22" strokeWidth="1.400" />{Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${7 + i * 4.350} 5.500V11`} stroke="#5f0c22" strokeWidth=".9" strokeOpacity=".45" />)}
    </>
  );
}
/** Nine kitchen tiles, 156 by 156, one of them painted in blue. */
export function TilesArt({ dark }) {
  const c = dark ? ["#2c3550", "#262e47", "#1d243a", "#35405f", "#43527c"] : ["#e2edfa", "#d2e2f5", "#bcd0ea", "#f4f9ff", "#8fafe0"];
  const Petal = "M0 -2.500C-5 -5 -6.500 -11 -3.200 -13.800C-1.800 -15 -.6 -14 0 -12.600C.6 -14 1.800 -15 3.200 -13.800C6.500 -11 5 -5 0 -2.500Z";
  return (
    <>
      <defs><Fall id="t" x1={0.1} x2={0.9} stops={[[0, c[3]], [0.35, c[0]], [1, c[1]]]} /></defs>
      <rect width="156" height="312" fill={c[2]} />
      {Array.from({ length: 18 }, (_, i) => { const x = (i % 3) * 52, y = ((i / 3) | 0) * 52; return <g key={i} transform={`translate(${x} ${y})`}><rect x="1.500" y="1.500" width="49" height="49" rx="3.500" fill="url(#t)" /><path d="M5 9C5 5.500 6 4.500 9.500 4.500H30" stroke="#fff" strokeOpacity={dark ? 0.1 : 0.85} strokeWidth="1.500" fill="none" strokeLinecap="round" /><path d="M47.500 20V44Q47.500 47.500 44 47.500H16" stroke={c[2]} strokeOpacity=".7" strokeWidth="1.300" fill="none" strokeLinecap="round" /></g>; })}
      <g transform="translate(130 78)" stroke={c[4]} strokeOpacity={dark ? 0.8 : 0.9}>
        {[45, 135, 225, 315].map((a) => <path key={a} d="M0 -5C-1 -11 -3 -14 0 -19C3 -14 1 -11 0 -5Z" fill={c[4]} fillOpacity=".25" strokeWidth=".7" transform={`rotate(${a})`} />)}
        {[0, 90, 180, 270].map((a) => <g key={a} transform={`rotate(${a})`}><path d={Petal} fill={c[4]} fillOpacity=".4" strokeWidth=".8" /><path d="M0 -4V-9.500" strokeWidth=".8" strokeLinecap="round" /></g>)}
        <circle r="2.600" fill={c[3]} strokeWidth=".9" />{[[19.500, 19.500], [-19.500, 19.500], [19.500, -19.500], [-19.500, -19.500]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x} ${y - Math.sign(y) * 7}Q${x} ${y} ${x - Math.sign(x) * 7} ${y}`} fill="none" strokeWidth=".9" />)}
      </g>
    </>
  );
}
