// What gifts are wrapped in: a satin bow, a silver dome, a puzzle box with a printed lid, an envelope with a wax seal. Art for
// _solo/paint.jsx: plain functions of their props. All of it lies in the gift's own 340 by 400.
import { mix } from "../../../games/artsy/bouquet/colour.js";
import { Fall, GOLD, Glint, HEART, Metal, Round, dice, n } from "../../../games/_solo/charms.jsx";

const Along = ({ id, stops, x2 = 1, y2 = 0 }) => <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>{stops.map(([o, c, a]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a} />)}</linearGradient>;
const Heart = ({ x, y, size, turn = 0, ...rest }) => <path d={HEART} transform={`translate(${n(x)} ${n(y)}) rotate(${turn}) scale(${n(size / 100)}) translate(-50 -51)`} {...rest} />;

// ---------------------------------------------------------------- satin
const RED = { lit: "#ff98a8", mid: "#e23a58", low: "#b01c40", deep: "#76102f", line: "#5c0c26" };
/** A bow of satin, 130 by 112, its knot at 65, 38. */
export function BowArt({ c = RED }) {
  const loop = "M65 39C54 15 25 3 11 13C-1 23 5 48 22 53C38 57 56 49 65 39Z", inside = "M59 37.500C48 26 31 18 21 22.500C14 26.500 18 41 28 44C40 46.500 51 42 59 37.500Z";
  const Loop = ({ id }) => (
    <>
      <path d={loop} fill={`url(#${id})`} stroke={c.line} strokeWidth="1.500" strokeLinejoin="round" />
      <path d={inside} fill={c.deep} /><path d="M58 37.500C48 30 33 24 24 26C30 21 46 26 59 37.500Z" fill={c.low} />
      <path d="M62 34C50 17 30 9 16 14" stroke="#fff" strokeOpacity=".65" strokeWidth="2.600" fill="none" strokeLinecap="round" /><path d="M9 20C5 30 10 43 21 48" stroke={c.lit} strokeOpacity=".8" strokeWidth="2.200" fill="none" strokeLinecap="round" />
      <path d="M61 42C52 48 38 52 27 50M60 40C52 45 44 47.500 36 47.500" stroke={c.deep} strokeOpacity=".6" strokeWidth="1.100" fill="none" strokeLinecap="round" />
    </>
  );
  const tail = "M59 44C54 62 44 76 27 95L40 96L46 108C58 88 66 68 68 46Z";
  return (
    <>
      <defs>
        <Fall id="l" x1={0.1} x2={0.8} stops={[[0, c.mid], [0.3, c.lit], [0.55, c.mid], [1, c.low]]} /><Fall id="r" x1={0.8} x2={0.1} stops={[[0, c.low], [0.3, c.mid], [0.6, c.lit], [1, c.low]]} />
        <Fall id="t" x1={0} y1={0} x2={0.9} y2={0.6} stops={[[0, c.low], [0.25, c.mid], [0.5, c.lit], [0.7, c.mid], [1, c.low]]} /><Round id="k" stops={[[0, c.lit], [0.45, c.mid], [1, c.low]]} />
      </defs>
      <g transform="translate(3 5)" fill="#3a0c22" opacity=".17"><path d={loop} /><path d={loop} transform="matrix(-1 0 0 1 130 0)" /><path d={tail} /><path d={tail} transform="matrix(-1 0 0 1 130 0)" /></g>
      <path d={tail} fill="url(#t)" stroke={c.line} strokeWidth="1.500" strokeLinejoin="round" /><path d="M62 52C58 68 50 80 40 92" stroke="#fff" strokeOpacity=".5" strokeWidth="1.800" fill="none" strokeLinecap="round" /><path d="M59 46C60 54 58 62 54 70L64 62Z" fill={c.deep} opacity=".45" />
      <g transform="matrix(-1 0 0 1 130 0)"><path d={tail} fill="url(#t)" stroke={c.line} strokeWidth="1.500" strokeLinejoin="round" /><path d="M65 54C61 72 54 84 45 98" stroke="#fff" strokeOpacity=".4" strokeWidth="1.600" fill="none" strokeLinecap="round" /><path d="M59 46C60 54 58 62 54 70L64 62Z" fill={c.deep} opacity=".45" /></g>
      <Loop id="l" /><g transform="matrix(-1 0 0 1 130 0)"><Loop id="r" /></g>
      <path d="M54 32C57 26.500 73 26.500 76 32C78.500 37 78.500 43 76 47C72 51.500 58 51.500 54 47C51.500 43 51.500 37 54 32Z" fill="url(#k)" stroke={c.line} strokeWidth="1.500" /><path d="M58 33C62 30.500 67 30.500 70 32" stroke="#fff" strokeOpacity=".8" strokeWidth="2.200" fill="none" strokeLinecap="round" /><path d="M59 48C60 43 60 37 58.500 34M66 49C67 43 67 36 65.500 31M72 46.500C73 42 73 37 72 33" stroke={c.deep} strokeOpacity=".5" strokeWidth="1.100" fill="none" strokeLinecap="round" />
    </>
  );
}
/** A length of satin ribbon from (x, y), `w` wide and `h` high. */
const Ribbon = ({ x, y, w, h, id }) => (
  <>
    <path d={`M${x + 2} ${y + 3}h${w}v${h}h${-w}Z`} fill="#1d1a44" opacity=".22" />
    <path d={`M${x} ${y}h${w}v${h}h${-w}Z`} fill={`url(#${id})`} stroke={RED.line} strokeWidth="1.100" />
    {w < h ? <path d={`M${x + 2.4} ${y}v${h}M${x + w - 2.4} ${y}v${h}`} stroke="#ffc2cb" strokeOpacity=".75" strokeWidth=".9" strokeDasharray="2 1.600" /> : <path d={`M${x} ${y + 2.4}h${w}M${x} ${y + h - 2.4}h${w}`} stroke="#ffc2cb" strokeOpacity=".75" strokeWidth=".9" strokeDasharray="2 1.600" />}
  </>
);

// ---------------------------------------------------------------- the silver dome over the teacups
const DOME = "M34 326C34 196 92 116 170 116S306 196 306 326C268 344 72 344 34 326Z";
export function DomeArt() {
  const r = dice(17), S = { edge: "#5b6897", low: "#8b98c0", mid: "#c2cde6", lit: "#f7faff", line: "#3f4a78" };
  // the engraved garland hangs round it: on the front half it runs along a bow
  const on = (t, y, sag = 0) => [170 + Math.sin(t) * (y > 260 ? 131 : 122), y + Math.cos(t) * 13 + sag];
  const swags = [-1.180, -0.590, 0, 0.590].map((a, i) => { const p = on(a, 212), q = on(a + 0.590, 212), m = on(a + 0.295, 212, 24); return <g key={i} fill="none"><path d={`M${n(p[0])} ${n(p[1])}Q${n(m[0])} ${n(m[1] + 9)} ${n(q[0])} ${n(q[1])}`} stroke="#fff" strokeOpacity=".9" strokeWidth="1.600" transform="translate(.6 1.100)" /><path d={`M${n(p[0])} ${n(p[1])}Q${n(m[0])} ${n(m[1] + 9)} ${n(q[0])} ${n(q[1])}`} stroke={S.edge} strokeWidth="1.500" />{[0.2, 0.35, 0.5, 0.65, 0.8].map((k) => { const x = (1 - k) ** 2 * p[0] + 2 * k * (1 - k) * m[0] + k * k * q[0], y = (1 - k) ** 2 * p[1] + 2 * k * (1 - k) * (m[1] + 9) + k * k * q[1]; return <g key={k} transform={`translate(${n(x)} ${n(y)}) rotate(${n((k - 0.5) * -80)})`}><path d="M0 0C-3 1 -5 4 -4.500 7.500C-1 6.500 .5 3.500 0 0ZM0 0C3 1 5 4 4.500 7.500C1 6.500 -.5 3.500 0 0Z" fill={S.mid} stroke={S.edge} strokeWidth=".8" /></g>; })}</g>; });
  return (
    <>
      <defs>
        <Along id="s" y2={0.08} stops={[[0, "#6a78a6"], [0.05, "#a9b6d6"], [0.13, "#e9effc"], [0.24, "#ffffff"], [0.38, "#d3dcef"], [0.5, "#a9b5d6"], [0.6, "#7e8cb8"], [0.72, "#66749f"], [0.8, "#8492bd"], [0.89, "#e9effc"], [0.95, "#a5b2d3"], [1, "#4f5c8a"]]} />
        <Fall id="u" x1={0.5} x2={0.5} stops={[[0, "#ffffff", 0.75], [0.3, "#ffffff", 0], [0.7, "#6f7ca8", 0], [0.8, "#c79a76", 0.3], [0.86, "#8a5f47", 0.6], [1, "#4a3040", 0.62]]} />
        <Along id="r" stops={[[0, "#5f6d9c"], [0.1, "#dfe7f8"], [0.22, "#ffffff"], [0.45, "#bcc8e2"], [0.68, "#7f8db6"], [0.86, "#eef3fd"], [1, "#56639180"]]} /><Metal id="g" /><Round id="k" cx={0.34} cy={0.28} r={0.8} stops={[[0, "#fffbe2"], [0.25, "#ffe795"], [0.6, "#eeb23b"], [1, "#9a5d13"]]} />
        <clipPath id="d"><path d={DOME} /></clipPath><Round id="sh" cx={0.5} cy={0.5} r={0.5} stops={[[0, "#ffffff", 0.95], [1, "#ffffff", 0]]} />
      </defs>
      <path d={DOME} fill="url(#s)" />
      <g clipPath="url(#d)">
        <path d={DOME} fill="url(#u)" />
        {/* the room in it: the window at the left, bent as the dome is; the far wall's edge; the table below */}
        <g fill="#fff"><path d="M78 226C82 192 96 166 116 148L134 156C116 174 104 198 100 228Z" opacity=".95" /><path d="M121 143.500C131 135 143 129 156 126L163 135C154 138 146 143 138.500 150.500Z" opacity=".9" /><path d="M76 240C75 256 75 270 76 284L97 288C96 272 97 256 98.500 242Z" opacity=".75" /><path d="M103 243C101 258 101 272 102 289L111 290C110 274 110 260 112 244Z" opacity=".4" /></g>
        <path d="M226 142C262 168 284 214 288 268C274 216 254 176 214 146Z" fill="#fff" opacity=".5" /><path d="M36 300C76 288 128 283 170 283S264 288 304 300V312C264 299 214 294 170 294S76 299 36 312Z" fill="#fff" opacity=".28" />
        {swags}
        {[-1.180, -0.590, 0, 0.590, 1.180].map((a) => { const [x, y] = on(a, 212); return <g key={a}><circle cx={n(x)} cy={n(y)} r="4" fill={S.lit} stroke={S.edge} strokeWidth="1.200" /><circle cx={n(x + 0.5)} cy={n(y + 0.5)} r="1.500" fill={S.low} /></g>; })}
        {/* two hearts in a ring, cut into it */}
        <g><ellipse cx="170" cy="266" rx="27" ry="24" fill="#fff" fillOpacity=".3" stroke={S.edge} strokeWidth="1.500" /><ellipse cx="170.600" cy="267" rx="27" ry="24" fill="none" stroke="#fff" strokeWidth="1.100" strokeOpacity=".9" /><ellipse cx="170" cy="266" rx="23" ry="20" fill="none" stroke={S.edge} strokeWidth=".9" strokeDasharray="1.500 2.400" /><Heart x={162.500} y={264} size={19} turn={-10} fill="#dfe7f6" stroke={S.edge} strokeWidth="7" /><Heart x={177} y={268.500} size={19} turn={9} fill="#eef3fd" stroke={S.edge} strokeWidth="7" /></g>
        {Array.from({ length: 40 }, (_, i) => { const x = 44 + r() * 250, y = 130 + r() * 180, l = 6 + r() * 22; return <path key={i} d={`M${n(x)} ${n(y)}q${n(l / 2)} ${n((x - 170) * 0.02)} ${n(l)} ${n((x - 170) * 0.05)}`} stroke={r() > 0.5 ? "#fff" : S.low} strokeOpacity=".28" strokeWidth=".7" fill="none" />; })}
        <path d="M34 326C34 196 92 116 170 116" fill="none" stroke="#fff" strokeWidth="5" strokeOpacity=".35" transform="translate(4 5)" />
      </g>
      <path d={DOME} fill="none" stroke={S.line} strokeWidth="1.700" strokeLinejoin="round" />
      {/* the rim, a row of beads over it */}
      <path d="M26 321C70 341 270 341 314 321L319 335C270 358 70 358 21 335Z" fill="url(#r)" stroke={S.line} strokeWidth="1.700" strokeLinejoin="round" /><path d="M25 332C72 352 268 352 315 332" fill="none" stroke={S.edge} strokeOpacity=".6" strokeWidth="2" /><path d="M29 324.500C74 343 266 343 311 324.500" fill="none" stroke="#fff" strokeWidth="1.600" strokeOpacity=".9" />
      {Array.from({ length: 31 }, (_, i) => { const t = ((i - 15) / 15) * 1.440, x = 170 + Math.sin(t) * 139, y = 319.500 + Math.cos(t) * 15.500; return <g key={i}><circle cx={n(x)} cy={n(y)} r="4" fill="#aab7d6" stroke={S.line} strokeWidth=".9" /><circle cx={n(x - 1.100)} cy={n(y - 1.200)} r="1.500" fill="#fff" /></g>; })}
      {/* the neck and the golden knob */}
      <path d="M144 121C146 111 157 108 160 100H180C183 108 194 111 196 121C182 127 158 127 144 121Z" fill="url(#r)" stroke={S.line} strokeWidth="1.500" strokeLinejoin="round" /><path d="M149 119C160 123.500 180 123.500 191 119" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1.300" />
      <ellipse cx="170" cy="101" rx="12.500" ry="3.600" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.200" /><circle cx="170" cy="84" r="17" fill="url(#k)" stroke={GOLD.deep} strokeWidth="1.500" /><path d="M155.500 88C163 93 177 93 184.500 88" stroke={GOLD.deep} strokeOpacity=".55" strokeWidth="1.300" fill="none" /><path d="M155.500 86.500C163 91.500 177 91.500 184.500 86.500" stroke="#fff6cf" strokeOpacity=".9" strokeWidth="1" fill="none" /><ellipse cx="163.500" cy="77" rx="5" ry="3.600" fill="#fff" opacity=".95" transform="rotate(-32 163.500 77)" /><path d="M181 92C184 88.500 185 84 184 80" stroke="#fff1b8" strokeWidth="1.700" fill="none" strokeLinecap="round" />
      <Glint x={128} y={138} r={9} />
    </>
  );
}

// ---------------------------------------------------------------- the puzzle box
const BOX = { day: { top: "#7f9bd8", lit: "#a9c0ee", low: "#5b76b6", side: "#4c659f", line: "#2f3f70", tray: "#e9eef8", in: "#b3c0de" }, night: { top: "#5a72ad", lit: "#7f97cf", low: "#3f558c", side: "#334675", line: "#151d38", tray: "#8d9bc0", in: "#434f76" } };
/** The box itself, from above: its cardboard walls, the paper it's lined with. */
export function TrayBoxArt({ dark }) {
  const c = BOX[dark ? "night" : "day"], r = dice(5);
  return (
    <>
      <defs><Fall id="w" stops={[[0, "#ffffff", dark ? 0.35 : 1], [0.5, c.tray], [1, mix(c.tray, c.low, 0.3)]]} /><Fall id="s" x1={0.5} x2={0.5} stops={[[0, c.low], [1, c.side]]} /><Fall id="i" stops={[[0, mix(c.in, c.line, 0.28)], [0.25, c.in], [1, mix(c.in, "#ffffff", dark ? 0.08 : 0.3)]]} /><clipPath id="c"><rect x="48" y="124" width="244" height="244" rx="10" /></clipPath></defs>
      <rect x="36" y="122" width="268" height="272" rx="20" fill="url(#s)" stroke={c.line} strokeWidth="1.700" /><path d="M42 384C50 390 60 391.500 70 391.500H270" stroke={c.lit} strokeOpacity=".5" strokeWidth="1.400" fill="none" strokeLinecap="round" />
      <rect x="36" y="112" width="268" height="268" rx="20" fill={mix(c.tray, c.low, 0.12)} stroke={c.line} strokeWidth="1.700" /><rect x="37.500" y="113.500" width="265" height="265" rx="18.500" fill="url(#w)" />
      {/* the cardboard's cut edge */}
      <rect x="44.500" y="120.500" width="251" height="251" rx="12.500" fill="none" stroke={dark ? "#a08a78" : "#d9c3a4"} strokeWidth="3" /><rect x="44.500" y="120.500" width="251" height="251" rx="12.500" fill="none" stroke={dark ? "#6e5b4e" : "#b89a74"} strokeWidth="1" strokeDasharray="2.400 1.600" />
      <rect x="47" y="123" width="246" height="246" rx="11" fill="url(#i)" stroke={c.line} strokeOpacity=".55" strokeWidth="1" />
      <g clipPath="url(#c)">{Array.from({ length: 34 }, (_, i) => <Heart key={i} x={56 + (i % 7) * 38 + (Math.floor(i / 7) % 2) * 19} y={142 + Math.floor(i / 7) * 48} size={9} turn={n(r() * 40 - 20)} fill="#fff" fillOpacity={dark ? 0.1 : 0.34} />)}<path d="M47 123H293V133C200 128 70 128 57 140V369H47Z" fill={c.line} opacity=".26" /></g>
      <path d="M50 116.500H272" stroke="#fff" strokeOpacity={dark ? 0.4 : 0.95} strokeWidth="2" strokeLinecap="round" />
    </>
  );
}
const HEARTY = "M196 350C146 316 126 290 126 262C126 240 142 226 161 226C176 226 189 234 196 248C203 234 216 226 231 226C250 226 266 240 266 262C266 290 246 316 196 350Z";
const [PIECE_A, PIECE_B] = ["M196 248C203 234 216 226 231 226C250 226 266 240 266 262C266 270 264 278 260 286H240C246 274 236 264 226 266C214 266 210 276 216 286H196Z", "M196 350C168 331 149 314 138 298L133 286H152C147 298 156 308 166 306C178 306 182 296 176 286H196Z"];
/** Its lid: printed paper drawn over card, a gold line round it, a heart of four pieces. */
export function BoxLidArt({ dark }) {
  const c = BOX[dark ? "night" : "day"], r = dice(29), sprig = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) sprig.push(<g key={`${x}${y}`} transform={`translate(${n(50 + x * 35 + (y % 2) * 17 + r() * 3)} ${n(122 + y * 34 + r() * 3)}) rotate(${n(r() * 90)})`}>{(x + y) % 3 ? <><circle r="1.300" fill="#fff" fillOpacity=".7" />{[0, 90, 180, 270].map((a) => <circle key={a} cx={n(Math.cos(a / 57.3) * 3)} cy={n(Math.sin(a / 57.3) * 3)} r=".9" fill="#fff" fillOpacity=".5" />)}</> : <path d="M-5 -4H-1.800C-3 -6.500 2 -6.500 .8 -4H5V-1C7.500 -2 7.500 3 5 2V5H1C2 2.600 -2.600 2.600 -1.600 5H-5Z" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1" />}</g>);
  return (
    <>
      <defs>
        <Fall id="t" stops={[[0, c.lit], [0.3, c.top], [1, mix(c.top, c.low, 0.55)]]} /><Fall id="s" x1={0.5} x2={0.5} stops={[[0, c.low], [1, c.side]]} /><Metal id="g" /><clipPath id="c"><rect x="28" y="102" width="284" height="280" rx="24" /></clipPath><clipPath id="h"><path d={HEARTY} /></clipPath>
        <Fall id="p1" stops={[[0, "#fffdf6"], [1, "#f3e4cf"]]} /><Fall id="p2" stops={[[0, "#ffe28a"], [1, "#e7a63a"]]} /><Fall id="p3" stops={[[0, "#ff9a9a"], [1, "#d95468"]]} /><Fall id="p4" stops={[[0, "#c9b6f0"], [1, "#8f74cc"]]} />
      </defs>
      <rect x="28" y="112" width="284" height="286" rx="24" fill="url(#s)" stroke={c.line} strokeWidth="1.700" /><path d="M33 382C42 393 54 395 66 395H276" stroke={c.lit} strokeOpacity=".45" strokeWidth="1.400" fill="none" strokeLinecap="round" />
      <rect x="28" y="102" width="284" height="280" rx="24" fill="url(#t)" stroke={c.line} strokeWidth="1.700" />
      <g clipPath="url(#c)">{sprig}{Array.from({ length: 70 }, (_, i) => <path key={i} d={`M28 ${n(104 + i * 4)}H312`} stroke="#fff" strokeOpacity={i % 2 ? 0.05 : 0.1} strokeWidth=".8" />)}</g>
      <rect x="31" y="105" width="278" height="274" rx="21.500" fill="none" stroke="#fff" strokeOpacity={dark ? 0.25 : 0.6} strokeWidth="1.600" /><rect x="41" y="115" width="258" height="254" rx="14" fill="none" stroke={GOLD.deep} strokeOpacity=".5" strokeWidth="3" transform="translate(.8 1.200)" /><rect x="41" y="115" width="258" height="254" rx="14" fill="none" stroke="url(#g)" strokeWidth="2.600" /><rect x="46.500" y="120.500" width="247" height="243" rx="10" fill="none" stroke="url(#g)" strokeWidth=".9" strokeDasharray="1 3.400" strokeLinecap="round" />
      {/* the heart: four pieces of card, put together */}
      <path d={HEARTY} transform="translate(3 5)" fill={c.line} opacity=".34" /><path d={HEARTY} transform="translate(0 2.500)" fill="#8f6b4a" stroke={c.line} strokeWidth="2" strokeLinejoin="round" />
      <g clipPath="url(#h)">
        <path d="M126 226H196V310H126Z" fill="url(#p1)" /><path d="M196 262H270V352H196Z" fill="url(#p4)" />
        {[[142, 246], [160, 240], [178, 252], [140, 268], [158, 262], [178, 274], [164, 291]].map(([x, y]) => <g key={`${x}${y}`} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cy="-2.500" r="1.900" fill="#f0a3b2" transform={`rotate(${a})`} />)}<circle r="1.400" fill="#f2bf4e" /></g>)}
        {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${198 + i * 9} 262V352`} stroke="#fff" strokeOpacity=".4" strokeWidth="2.200" />)}
        <path d={PIECE_A} fill="url(#p2)" /><path d={PIECE_B} fill="url(#p3)" />
        {[[208, 246], [222, 240], [238, 240], [252, 252], [206, 262], [250, 270], [232, 254]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.600" fill="#fff8df" fillOpacity=".85" />)}
        {[[146, 296], [160, 316], [176, 316], [186, 298], [184, 334]].map(([x, y]) => <Heart key={x} x={x} y={y} size={8} fill="#fff" fillOpacity=".8" />)}
        {[PIECE_A, PIECE_B].map((d) => <g key={d} fill="none"><path d={d} stroke="#5a3a30" strokeWidth="2.200" strokeLinejoin="round" /><path d={d} stroke="#fff" strokeOpacity=".7" strokeWidth="1.100" strokeLinejoin="round" transform="translate(1.500 1.600)" /></g>)}
        <path d="M132 262C130 244 144 232 161 231" stroke="#fff" strokeWidth="4" strokeOpacity=".85" fill="none" strokeLinecap="round" />
      </g>
      <path d={HEARTY} fill="none" stroke={c.line} strokeWidth="1.900" strokeLinejoin="round" />
    </>
  );
}
/** The ribbon round it, without its bow. */
export function RibbonsArt() {
  const stops = [[0, RED.low], [0.2, RED.mid], [0.42, RED.lit], [0.6, RED.mid], [1, RED.low]];
  return <><defs><Along id="v" stops={stops} /><Along id="h" x2={0} y2={1} stops={stops} /></defs><Ribbon x={81} y={102.500} w={14} h={294} id="v" /><Ribbon x={28.500} y={165} w={283} h={14} id="h" /></>;
}

// ---------------------------------------------------------------- the quiz's envelope
const LILAC = { top: "#e4dbfa", mid: "#cdbff0", low: "#b19fe0", deep: "#8a75c4", line: "#4d3c80" };
const fibres = (seed, many, [x, y, w, h], c = "#fff", o = 0.5) => { const r = dice(seed); return Array.from({ length: many }, (_, i) => { const a = x + r() * w, b = y + r() * h, l = 4 + r() * 9, t = r() * 6.300; return <path key={i} d={`M${n(a)} ${n(b)}q${n(Math.cos(t) * l * 0.5 + 1)} ${n(Math.sin(t) * l * 0.5 - 1)} ${n(Math.cos(t) * l)} ${n(Math.sin(t) * l)}`} stroke={r() > 0.45 ? c : LILAC.deep} strokeOpacity={n(o * (0.4 + r() * 0.6))} strokeWidth=".7" fill="none" strokeLinecap="round" />; }); };
const Lining = ({ clip, y, h }) => <g clipPath={`url(#${clip})`}>{Array.from({ length: 11 * Math.ceil(h / 18) }, (_, i) => { const row = Math.floor(i / 11); return <Heart key={i} x={22 + (i % 11) * 31 + (row % 2) * 15} y={y + 10 + row * 18} size={10} fill={i % 3 ? "#fff" : "#f7c3d3"} fillOpacity=".7" />; })}</g>;
/** Its inside: what one sees behind the card. */
export function EnvelopeBackArt() {
  const d = "M22 190a14 14 0 0 1 14-14H304a14 14 0 0 1 14 14V360a14 14 0 0 1-14 14H36a14 14 0 0 1-14-14Z";
  return <><defs><Fall id="i" x1={0.5} x2={0.5} stops={[[0, "#8f7bcb"], [1, "#a996dc"]]} /><clipPath id="c"><path d={d} /></clipPath></defs><path d={d} fill="url(#i)" stroke={LILAC.line} strokeWidth="1.700" /><Lining clip="c" y={178} h={120} /><path d={d} fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1.200" transform="translate(0 2)" /></>;
}
/** Its flap folded back, lined. */
export function EnvelopeOpenArt() {
  const d = "M28 180L160 66a16 16 0 0 1 20 0L312 180Z", inner = "M52 178L164 82a10 10 0 0 1 12 0L288 178Z";
  return <><defs><Fall id="p" stops={[[0, LILAC.top], [1, LILAC.mid]]} /><Fall id="i" x1={0.5} x2={0.5} stops={[[0, "#a996dc"], [1, "#8f7bcb"]]} /><clipPath id="c"><path d={inner} /></clipPath></defs><path d={d} fill="url(#p)" stroke={LILAC.line} strokeWidth="1.700" strokeLinejoin="round" /><path d={inner} fill="url(#i)" stroke={LILAC.deep} strokeWidth="1" /><Lining clip="c" y={76} h={110} /><path d="M40 172L162 68" stroke="#fff" strokeOpacity=".8" strokeWidth="1.600" /></>;
}
/** The pocket in front of the card. */
export function EnvelopeArt() {
  const d = "M22 194L150 296a32 32 0 0 0 40 0L318 194V360a14 14 0 0 1-14 14H36a14 14 0 0 1-14-14Z";
  return (
    <>
      <defs><Fall id="p" x1={0.3} x2={0.7} stops={[[0, LILAC.top], [0.45, LILAC.mid], [1, mix(LILAC.mid, LILAC.low, 0.7)]]} /><Fall id="l" x1={0} x2={1} y1={0.4} y2={0.6} stops={[[0, LILAC.low, 0], [1, LILAC.low, 0.75]]} /><clipPath id="c"><path d={d} /></clipPath></defs>
      <path d={d} fill="url(#p)" />
      <g clipPath="url(#c)">
        <path d="M22 194L150 296C158 302 162 306 140 288L28 372H10V190Z" fill="url(#l)" opacity=".55" /><path d="M318 194L190 296L204 286L312 372H330V190Z" fill={LILAC.low} opacity=".5" />
        <path d="M28 372L138 285C158 299 182 299 202 285L312 372Z" fill="#fff" opacity=".16" /><path d="M29 370L137 285.500M311 370L203 285.500" stroke={LILAC.deep} strokeWidth="1.500" strokeLinecap="round" /><path d="M31 371.500L139 286.500M309 371.500L201 286.500" stroke="#fff" strokeOpacity=".7" strokeWidth="1.300" strokeLinecap="round" />
        {fibres(3, 90, [24, 200, 292, 172])}
        <path d="M30 366C32 370 36 371.500 40 371.500H300" stroke={LILAC.deep} strokeOpacity=".4" strokeWidth="2.200" fill="none" />
      </g>
      <path d={d} fill="none" stroke={LILAC.line} strokeWidth="1.700" strokeLinejoin="round" /><path d="M24.500 199L149 298.500C162 308 178 308 191 298.500L315.500 199" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="1.500" />
    </>
  );
}
/** Its flap, shut. */
export function EnvelopeFlapArt() {
  const d = "M30 177H310C318 180 319 190 312 196L186 300a26 26 0 0 1-32 0L28 196C21 190 22 180 30 177Z";
  return (
    <>
      <defs><Fall id="p" x1={0.5} x2={0.5} stops={[[0, "#efe9fd"], [0.5, LILAC.top], [1, mix(LILAC.top, LILAC.mid, 0.8)]]} /><clipPath id="c"><path d={d} /></clipPath></defs>
      {[[7, 0.08, 5], [4.500, 0.12, 2], [2.500, 0.16, 0]].map(([y, o, w]) => <path key={y} d={d} transform={`translate(1 ${y})`} fill="#35256a" stroke="#35256a" strokeWidth={w} opacity={o} />)}
      <path d={d} fill="url(#p)" /><g clipPath="url(#c)">{fibres(11, 60, [40, 180, 260, 110])}<path d="M44 183H296L183 276a20 20 0 0 1-26 0Z" fill="none" stroke={LILAC.low} strokeWidth="1.300" strokeDasharray="4 2.600" /></g>
      <path d={d} fill="none" stroke={LILAC.line} strokeWidth="1.700" strokeLinejoin="round" /><path d="M32 180H308" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" /><path d="M30 194L154 296.500C164 304 176 304 186 296.500L310 194" fill="none" stroke={LILAC.deep} strokeOpacity=".45" strokeWidth="1.500" transform="translate(0 -3)" />
    </>
  );
}
/** The wax on it, 80 by 80. */
export function SealArt() {
  const wax = "M40 7C48 4 55 9 60 13C68 15 73 22 72 30C77 37 76 46 71 51C70 60 62 66 54 67C48 74 38 74 32 69C23 70 14 65 12 56C5 51 4 42 8 35C6 26 11 17 19 15C24 9 32 5 40 7Z";
  return (
    <>
      <defs><Round id="w" cx={0.34} cy={0.26} r={0.85} stops={[[0, "#ff8c9c"], [0.35, "#e03855"], [0.8, "#a81838"], [1, "#7c0f2b"]]} /><Round id="i" cx={0.62} cy={0.7} r={0.75} stops={[[0, "#f05a72"], [0.6, "#c92445"], [1, "#971331"]]} /></defs>
      <path d={wax} transform="translate(2 5)" fill="#2b1a55" opacity=".25" /><path d={wax} fill="url(#w)" stroke="#5e0a22" strokeWidth="1.500" strokeLinejoin="round" />
      <circle cx="40" cy="38.500" r="22.500" fill="url(#i)" stroke="#7c0f2b" strokeWidth="1.300" /><path d="M20.500 49A22.500 22.500 0 0 0 60 49" stroke="#ff9fae" strokeOpacity=".75" strokeWidth="1.500" fill="none" strokeLinecap="round" />
      {Array.from({ length: 24 }, (_, i) => <circle key={i} cx={n(40 + Math.cos(i * 0.2618) * 18.800)} cy={n(38.500 + Math.sin(i * 0.2618) * 18.800)} r=".9" fill="#ffb3be" fillOpacity=".7" />)}
      <Heart x={41} y={41} size={27} fill="#6e0c26" fillOpacity=".7" /><Heart x={40} y={39.500} size={26} fill="#ee5a71" stroke="#8d1230" strokeWidth="4" /><path d="M31 37C30.500 32.500 33 30 36 30" stroke="#ffd3da" strokeWidth="1.900" fill="none" strokeLinecap="round" />
      <path d="M15 27C17 21 22 18 27 16.500C31 11.500 37 11 41 11.500" stroke="#ffd0d7" strokeWidth="2.600" strokeOpacity=".9" fill="none" strokeLinecap="round" /><circle cx="13" cy="33" r="1.500" fill="#ffd0d7" />
    </>
  );
}
