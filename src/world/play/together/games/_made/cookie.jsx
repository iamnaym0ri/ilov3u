// The fortune cookie and what it lies on. A cookie is a thin round wafer, folded once over the paper and then bent over the rim of a
// cup: a round back on top, a pinch in the middle, two lips below with the hollow between them, browned where it was thinnest. It
// breaks through the pinch: pale crumb round a dark hollow. Everything in the units of the gift's box (340 wide, y from -30).
// Art for _solo/paint.jsx.
import { Fragment } from "react";
import { mix } from "../../../games/artsy/bouquet/colour.js";
import { Fall, GOLD, Glint, Round, dice, n } from "../../../games/_solo/charms.jsx";

const C = { lit: "#fff1cc", pale: "#ffdd9f", mid: "#f4bd6e", low: "#dd9647", toast: "#b96a28", deep: "#874313", line: "#6f3710", crumb: "#fff0cb", hollow: "#54270a" };
const CRACK = "M172 117L175 152L161 174L176 194L163 214L170 236";
const BREAK = "L163 214L176 194L161 174L175 152Z";
const SIDE = {
  // `all`: the back lip's outline and the back, one arch with the other side; `front`: the front of the shell, which ends a little higher, in `lip`
  l: { all: `M172 117C132 112 88 133 62 176C45 205 39 238 49 264C59 291 96 295 125 277C148 262 162 247 170 236${BREAK}`, front: `M172 117C132 112 88 133 62 176C47 201 41 231 47 247C54 263 69 264 83 260C97 256 106 262 120 256C140 248 158 241 169.500 232${BREAK}`, lip: "M50 196C41 222 41 240 47 247C54 263 69 264 83 260C97 256 106 262 120 256C140 248 158 241 169.500 232" },
  r: { all: `M172 117C214 112 257 131 281 174C298 203 303 238 292 264C281 291 245 294 216 277C193 262 178 247 170 236${BREAK}`, front: `M172 117C214 112 257 131 281 174C295 199 300 229 294 246C287 262 272 262 258 260C243 257 235 262 221 255C201 247 182 241 170.500 232${BREAK}`, lip: "M291 194C300 220 300 238 294 246C287 262 272 262 258 260C243 257 235 262 221 255C201 247 182 241 170.500 232" },
};
/** Where it was bent, folds run out from the pinch and thin out, the longest over the right side: [from, bend, to, how deep]. */
const FOLDS = {
  l: [[165, 231, 145, 208, 101, 209, 5], [166, 222, 153, 197, 121, 186, 4.200], [168, 211, 161, 192, 145, 174, 2.600], [160, 236, 140, 226, 117, 229, 2.400], [158, 214, 146, 200, 131, 197, 1.700], [132, 208, 113, 206, 99, 215, 1.400]],
  r: [[173, 230, 178, 186, 240, 164, 6], [178, 233, 199, 207, 251, 211, 4.200], [190, 206, 204, 190, 230, 186, 2.200], [184, 236, 203, 226, 228, 230, 2.400], [214, 211, 233, 207, 247, 217, 1.500], [172, 206, 173, 190, 183, 173, 2]],
};

/** What both halves are painted with. */
function Dough({ side }) {
  const left = side === "l";
  return (
    <defs>
      <radialGradient id="shell" gradientUnits="userSpaceOnUse" cx="124" cy="146" r="196">{[[0, C.lit], [0.14, mix(C.lit, C.pale, 0.6)], [0.36, mix(C.pale, C.mid, 0.6)], [0.6, mix(C.mid, C.low, 0.55)], [0.82, mix(C.low, C.toast, 0.5)], [1, C.toast]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</radialGradient>
      <Fall id="back" x1={0.5} x2={0.5} stops={[[0, C.low], [0.7, C.toast], [1, mix(C.toast, C.deep, 0.6)]]} />
      <radialGradient id="pinch" gradientUnits="userSpaceOnUse" cx="170" cy="242" r="74"><stop offset="0" stopColor={C.hollow} stopOpacity=".8" /><stop offset=".22" stopColor={C.deep} stopOpacity=".5" /><stop offset=".6" stopColor={C.toast} stopOpacity=".24" /><stop offset="1" stopColor={C.toast} stopOpacity="0" /></radialGradient>
      <Round id="blot" cx={0.5} cy={0.5} r={0.5} stops={[[0, C.toast, 0.55], [0.5, C.toast, 0.3], [1, C.toast, 0]]} /><Round id="burnt" cx={0.5} cy={0.5} r={0.5} stops={[[0, C.deep, 0.62], [0.5, C.deep, 0.3], [1, C.deep, 0]]} />
      <Round id="glow" cx={0.5} cy={0.5} r={0.5} stops={[[0, "#fffbe8", 0.95], [0.5, "#fff4d0", 0.4], [1, "#fff3c8", 0]]} /><Round id="dome" cx={0.32} cy={0.28} r={0.9} stops={[[0, "#fff3cf"], [0.45, C.pale], [1, C.toast]]} />
      <clipPath id="front"><path d={SIDE[side].front} /></clipPath><clipPath id="all"><path d={SIDE[side].all} /></clipPath>
    </defs>
  );
}
const taper = ([x0, y0, cx, cy, x1, y1], w, dy = 0) => `M${x0} ${y0 + dy}Q${cx} ${cy + dy} ${x1} ${y1 + dy}Q${cx} ${n(cy + dy + w)} ${x0} ${y0 + dy}Z`;
/** One side of the shell, up to the crack. */
function Shell({ side, seed, whole }) {
  // (The whole one lets a corner of its slip look out.)
  const { all, front, lip } = SIDE[side], r = dice(seed), left = side === "l", X = (x) => n(left ? x : 341 - x);
  // Browned in clouds: most by the lips, some on the far shoulder, a little on top.
  const clouds = Array.from({ length: 60 }, (_, i) => { const t = r(), k = i % 4, x = X(k < 2 ? 50 + t * 112 : k === 2 ? 52 + t * 30 : 90 + t * 70), y = n(k < 2 ? 266 - Math.max(0, t - 0.5) * 50 - r() * 16 : k === 2 ? 190 + r() * 70 : 132 + r() * 66); return <ellipse key={i} cx={x} cy={y} rx={n(6 + r() * 14)} ry={n(3 + r() * 7)} transform={`rotate(${n(left ? -26 + r() * 22 : 26 - r() * 22)} ${x} ${y})`} fill={k < 2 && r() < 0.6 ? "url(#burnt)" : "url(#blot)"} opacity={n((k < 2 ? 0.55 : 0.26) + r() * 0.3)} />; });
  // Pores, and three blisters the oven left.
  const pores = Array.from({ length: 74 }, (_, i) => { const a = r() * 6.283, d = Math.sqrt(r()), x = n(+X(106) + Math.cos(a) * d * 55), y = n(202 + Math.sin(a) * d * 60), k = 0.4 + r() * r() * 1.300; return <g key={i} opacity={n(0.3 + r() * 0.45)}><ellipse cx={x} cy={y} rx={n(k * 1.300)} ry={n(k)} transform={`rotate(${n(r() * 70)} ${x} ${y})`} fill={C.toast} /><circle cx={n(x + k * 0.9)} cy={n(y + k * 0.95)} r={n(k * 0.6)} fill={C.lit} /></g>; });
  const domes = (left ? [[80, 226, 3.400], [134, 152, 2.400], [102, 240, 2]] : [[264, 222, 3], [257, 186, 2.400], [226, 243, 2]]).map(([x, y, k]) => <g key={x}><ellipse cx={x + 0.700} cy={y + 1.100} rx={k * 1.350} ry={k} fill={C.deep} opacity=".38" /><ellipse cx={x} cy={y} rx={k * 1.300} ry={k * 0.950} fill="url(#dome)" stroke={C.toast} strokeOpacity=".5" strokeWidth=".5" /></g>);
  return (
    <>
      {/* the back lip and the hollow over it */}
      <path d={all} fill="url(#back)" />
      <g clipPath="url(#all)">
        <path d={lip} transform="translate(0 5)" fill="none" stroke={C.hollow} strokeWidth="10" />
        <path d={left ? "M57 270C68 287 98 289 124 272C145 259 159 247 167 238" : "M284 270C273 287 243 289 217 272C196 259 181 247 173 238"} fill="none" stroke={C.toast} strokeWidth="7" strokeOpacity=".5" strokeLinecap="round" transform="translate(0 -1)" /><path d={left ? "M57 270C68 287 98 289 124 272C145 259 159 247 167 238" : "M284 270C273 287 243 289 217 272C196 259 181 247 173 238"} fill="none" stroke={C.mid} strokeWidth="1.800" strokeLinecap="round" transform="translate(0 1.500)" />
      </g>
      <path d={whole ? all.slice(0, all.lastIndexOf("L163 214")) : all} fill="none" stroke={C.line} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {whole && left && <g><path d="M73 252C74 268 72 284 65 300L99 305C106 290 110 274 110 252Z" fill="#fffdf6" stroke="#93713a" strokeWidth="1.300" strokeLinejoin="round" /><path d="M73 252H110C110 262 109 268 107.500 274C96 268 84 267 73 269Z" fill="#8a5a24" opacity=".38" /><path d="M74 290L97 293.500M76 283L99 286.500" stroke="#d8607a" strokeWidth="1.300" strokeLinecap="round" /><path d="M71 297L93 300.500" stroke="#d8607a" strokeWidth=".7" strokeLinecap="round" /></g>}
      {/* the front */}
      <path d={front} fill="url(#shell)" />
      <g clipPath="url(#front)">
        <ellipse cx={X(left ? 106 : 116)} cy="160" rx={left ? 58 : 44} ry={left ? 34 : 20} fill="url(#glow)" transform={`rotate(${left ? -40 : 24} ${X(left ? 106 : 116)} 160)`} opacity={left ? 0.9 : 0.5} />
        {clouds}
        <path d={lip} fill="none" stroke={C.toast} strokeWidth="22" strokeOpacity=".16" /><path d={lip} fill="none" stroke={C.toast} strokeWidth="12" strokeOpacity=".3" /><path d={lip} fill="none" stroke={C.deep} strokeWidth="6" strokeOpacity=".42" />
        <path d={front} fill="url(#pinch)" />
        {pores}{domes}
        {FOLDS[side].map((f) => <g key={f[0] + f[4]}><path d={taper(f, f[6] * 3.200)} fill={C.toast} opacity=".26" /><path d={taper(f, f[6] * 1.300)} fill={C.deep} opacity=".62" /><path d={taper(f, -f[6] * 1.200, -0.600)} fill={C.lit} opacity=".72" /></g>)}
        {/* the light on its glaze, and along the back */}
        {left ? <><path d="M62 212C67 183 85 158 112 142C95 160 81 183 74 204C71 211 63 216 62 212Z" fill="#fffdf4" opacity=".82" /><ellipse cx="121" cy="138.500" rx="5" ry="2.200" transform="rotate(-20 121 138.500)" fill="#fffdf4" opacity=".85" /></> : <><path d="M206 137C221 137 238 145 250 158C237 150 222 145 208 143C203 142 202 137 206 137Z" fill="#fffdf4" opacity=".62" /><path d="M288 208C291 222 291 234 286 243C286 232 285 220 282 210Z" fill="#ffe2ae" opacity=".5" /></>}
        <path d={left ? "M51 212C62 162 104 122 166 121.500H176" : "M166 121.500C214 118 252 138 276 178"} fill="none" stroke={C.lit} strokeOpacity=".8" strokeWidth="2.200" strokeLinecap="round" />
      </g>
      {/* the front lip has a thickness: a pale cut edge over its line */}
      <g clipPath="url(#all)"><path d={lip} fill="none" stroke={C.line} strokeWidth="5.200" transform="translate(0 .8)" /><path d={lip} fill="none" stroke="#efb562" strokeWidth="3" /><path d={lip} fill="none" stroke={C.crumb} strokeWidth="1.200" transform="translate(0 -.6)" /></g>
      <path d={`${left ? "M47 247C41 231 45 205 62 176C88 133 132 112 172 117" : "M294 246C300 229 298 203 281 174C257 131 214 112 172 117"}${whole ? "" : "L175 152L161 174L176 194L163 214L170 236"}`} fill="none" stroke={C.line} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </>
  );
}
/** The whole cookie, as pieces one over the other. */
export const cookie = () => [
  <Fragment key="l"><Dough side="l" /><Shell side="l" seed={11} whole /></Fragment>,
  <Fragment key="r"><Dough side="r" /><Shell side="r" seed={29} whole /></Fragment>,
  <Fragment key="bend">
    <defs><Fall id="d" x1={0.5} x2={0.5} stops={[[0, C.toast, 0], [0.5, C.toast, 0.4], [1, C.hollow, 0.9]]} /></defs>
    <path d="M171 194C165 206 161 215 159 226C163 230 167 234 170 238C173 234 177 230 181 226C179 214 176 204 171 194Z" fill="url(#d)" />
  </Fragment>,
];
/** One half with the edge it broke at; `side`: l or r. */
export const HalfArt = ({ side }) => <><Dough side={side} /><Shell side={side} seed={side === "l" ? 11 : 29} /></>;
/** Where it broke: pale crumb with its pores round the dark hollow. It lies over the half, along the crack. */
export function BreakArt({ side }) {
  const left = side === "l", r = dice(left ? 5 : 8);
  const face = left ? "M172 117L175 152L161 174L176 194L163 214L170 236C158 232 151 222 148 206C143 180 147 144 172 117Z" : "M172 117L175 152L161 174L176 194L163 214L170 236C184 232 191 220 193 204C196 180 192 144 172 117Z";
  const hole = left ? "M167.500 136L167.500 153L154 173L167 194L157 211L161.500 224C155 218 153 211 152 201C150 180 153 154 167.500 136Z" : "M176.500 134L181 153L168 174L182 193L170.500 213L174 226C182 222 187 213 188 201C190 180 187 152 176.500 134Z";
  return (
    <>
      <defs><clipPath id="f"><path d={face} /></clipPath><Fall id="c" x1={left ? 0 : 1} x2={left ? 1 : 0} y2={0.2} stops={[[0, "#eebb72"], [0.4, C.crumb], [1, "#ffe2a4"]]} /><Fall id="h" x1={left ? 0 : 1} x2={left ? 1 : 0} y2={0.3} stops={[[0, "#3d1a06"], [0.7, C.hollow], [1, "#8f4f20"]]} /></defs>
      <path d={face} fill="url(#c)" stroke={C.line} strokeWidth="1.700" strokeLinejoin="round" />
      <g clipPath="url(#f)">
        {Array.from({ length: 70 }, (_, i) => <ellipse key={i} cx={n((left ? 146 : 160) + r() * 34)} cy={n(122 + r() * 112)} rx={n(0.5 + r() * 1.100)} ry={n(0.4 + r() * 0.7)} fill={r() < 0.7 ? "#c98a3f" : "#fffaf0"} opacity={n(0.5 + r() * 0.4)} />)}
      </g>
      <path d={hole} fill="url(#h)" stroke={C.toast} strokeWidth="1.600" strokeLinejoin="round" />
      <path d={CRACK} fill="none" stroke={C.line} strokeWidth="1.900" strokeLinejoin="round" strokeLinecap="round" /><path d={CRACK} fill="none" stroke="#fffaf0" strokeOpacity=".8" strokeWidth="1" strokeLinejoin="round" transform={`translate(${left ? -1.800 : 1.800} 0)`} />
    </>
  );
}
/** A crumb, 16 by 16; `kind`: 0 to 2. */
export function CrumbArt({ kind = 0 }) {
  const d = ["M2 9L4 3.500L9.500 2L14 6L12.500 12L7 14Z", "M1.500 7L6 2.500L12 3L14.500 8.500L10 13.500L4 12.500Z", "M2.500 5L8 1.500L13.500 5L13 11L6.500 14L3 10.500Z"][kind % 3];
  return (
    <>
      <defs><Round id="c" stops={[[0, C.crumb], [0.5, C.mid], [1, C.toast]]} /></defs>
      <path d={d} fill="url(#c)" stroke={C.line} strokeWidth="1.300" strokeLinejoin="round" /><path d={kind % 2 ? "M6 2.500L8 8L4 12.500M8 8L14.500 8.500" : "M4 3.500L8 8L7 14M8 8L14 6"} stroke={C.toast} strokeWidth=".9" fill="none" strokeOpacity=".7" /><circle cx="6.500" cy="6" r=".8" fill="#fff" /><circle cx="10.500" cy="10" r=".7" fill={C.deep} opacity=".6" />
    </>
  );
}
/** What's left on the plate where it broke, 120 292 100 36. */
export function CrumbsArt() {
  const r = dice(14);
  return Array.from({ length: 15 }, (_, i) => { const x = 128 + r() * 84, y = 300 + r() * 22, k = i < 5 ? 0.42 + r() * 0.2 : 0.14 + r() * 0.16; return <g key={i} transform={`translate(${n(x)} ${n(y)})`}><ellipse cx={n(k * 9)} cy={n(k * 14)} rx={n(k * 8)} ry={n(k * 2.600)} fill="#2f3f78" opacity=".28" /><g transform={`rotate(${n(r() * 80)} ${n(k * 8)} ${n(k * 8)}) scale(${n(k)})`}><path d="M2 9L4 3.500L9.500 2L14 6L12.500 12L7 14Z" fill={i % 2 ? C.mid : C.pale} stroke={C.line} strokeWidth={n(0.6 / k)} strokeLinejoin="round" /><path d="M4 3.500L8 8L14 6" stroke={C.toast} strokeWidth="1.500" fill="none" /></g></g>; });
}
/** The shade a half throws on the plate, 100 by 30. */
export const ShadeArt = () => <><defs><Round id="s" cx={0.5} cy={0.5} r={0.5} stops={[[0, "#33265e", 0.5], [0.55, "#3d2f6b", 0.28], [1, "#3d2f6b", 0]]} /></defs><ellipse cx="50" cy="15" rx="50" ry="15" fill="url(#s)" /></>;

const BLUE = "#4f73c9", DEEP = "#2c4998", PALE = "#a9bdee", INK = "#33467f";
/** The plate, 8 262 324 126: white china, a garland in cobalt round its rim, gold on the edge. */
export function DishArt({ dark }) {
  const ring = (r, a) => [Math.sin(a) * r, -Math.cos(a) * r], dots = 52;
  return (
    <>
      <defs>
        <linearGradient id="w" x1="0" x2="1" y1="0" y2=".2">{[[0, "#dbe4f8"], [0.16, "#ffffff"], [0.5, "#fdfdff"], [0.78, "#e3e9f9"], [1, "#b9c7ea"]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>
        <linearGradient id="g" x1="0" x2="1" y1="0" y2="0">{[[0, GOLD.low], [0.16, GOLD.lit], [0.34, GOLD.mid], [0.52, GOLD.pale], [0.72, GOLD.low], [0.88, GOLD.back], [1, GOLD.deep]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>
        <Round id="under" cx={0.5} cy={0.5} r={0.5} stops={[[0, dark ? "#06020a" : "#4a2412", dark ? 0.75 : 0.42], [0.82, dark ? "#06020a" : "#4a2412", dark ? 0.6 : 0.32], [1, "#4a2412", 0]]} /><Fall id="well" x1={0.2} x2={0.7} stops={[[0, "#c3cfee"], [0.35, "#eaf0fd"], [1, "#ffffff"]]} /><clipPath id="in"><ellipse cx="170" cy="318.500" rx="110" ry="31" /></clipPath>
      </defs>
      <ellipse cx="177" cy="338" rx="156" ry="46" fill="url(#under)" />
      <ellipse cx="170" cy="323" rx="149" ry="46" fill="#93a8dc" stroke={INK} strokeWidth="2" /><path d="M24 332C52 358 112 368.500 170 368.500S288 358 316 332" fill="none" stroke="#dfe7fa" strokeWidth="1.600" strokeLinecap="round" />
      <ellipse cx="170" cy="316" rx="150" ry="46" fill="url(#w)" stroke={INK} strokeWidth="1.800" />
      <ellipse cx="170" cy="316" rx="147" ry="44.600" fill="none" stroke="url(#g)" strokeWidth="3.200" /><ellipse cx="170" cy="316.200" rx="144.700" ry="43.300" fill="none" stroke={GOLD.deep} strokeOpacity=".5" strokeWidth=".7" />
      {/* the garland, painted flat on the rim and seen as aslant as the plate is */}
      <g transform="translate(170 316.500) scale(1 .3)">
        <circle r="139" fill="none" stroke={BLUE} strokeWidth="1.600" /><circle r="118" fill="none" stroke={BLUE} strokeWidth="2" />
        <path d={`M${Array.from({ length: 145 }, (_, i) => ring(128.500 + Math.sin(i * 0.785) * 3.500, (i / 144) * 6.283).map(n).join(" ")).join("L")}`} fill="none" stroke={DEEP} strokeWidth="1.500" />
        {Array.from({ length: dots }, (_, i) => { const a = ((i + 0.5) / dots) * 6.283, [x, y] = ring(128.500, a), turn = (a * 180) / Math.PI + (i % 2 ? 62 : 118); return <path key={i} d="M0 0C-4.500 -3 -4.500 -9 0 -13C4.500 -9 4.500 -3 0 0Z" transform={`translate(${n(x)} ${n(y)}) rotate(${n(turn)})`} fill={i % 3 ? BLUE : PALE} stroke={DEEP} strokeWidth=".8" />; })}
        {Array.from({ length: 13 }, (_, i) => { const a = ((i + 0.25) / 13) * 6.283, [x, y] = ring(128.500, a); return <g key={i} transform={`translate(${n(x)} ${n(y)}) rotate(${n((a * 180) / Math.PI)}) scale(${i % 2 ? 0.92 : 1.250})`}>{[0, 60, 120, 180, 240, 300].map((k) => <path key={k} d="M0 0C-4.500 -2.500 -5 -8.500 -2 -10.500C-1 -11.200 -.4 -10.500 0 -9.600C.4 -10.500 1 -11.200 2 -10.500C5 -8.500 4.500 -2.500 0 0Z" transform={`rotate(${k})`} fill={i % 2 ? "#e8eefc" : PALE} stroke={DEEP} strokeWidth=".9" />)}{[0, 60, 120, 180, 240, 300].map((k) => <path key={k} d="M0 -2V-6.500" transform={`rotate(${k})`} stroke={BLUE} strokeWidth="1.400" />)}<circle r="2.900" fill={GOLD.mid} stroke={GOLD.deep} strokeWidth=".9" /></g>; })}
      </g>
      {/* the well: its near side catches the light, its far side lies in the rim's shade */}
      <ellipse cx="170" cy="318" rx="113" ry="33" fill="#8fa5d8" opacity=".55" /><ellipse cx="170" cy="318.500" rx="110" ry="31" fill="url(#well)" />
      <g clipPath="url(#in)"><path d="M56 318C58 300 106 287 170 287S282 300 284 318C276 304 230 295 170 295S64 304 56 318Z" fill="#7088c8" opacity=".32" /><ellipse cx="150" cy="340" rx="72" ry="6" fill="#fff" opacity=".9" /></g>
      <ellipse cx="170" cy="318.500" rx="104" ry="28.600" fill="none" stroke={BLUE} strokeWidth="1.100" strokeOpacity=".75" />
      <path d="M41 298.500C58 287 88 279.500 120 276.300C90 281.500 64 290 50 300C44 304 36 302 41 298.500Z" fill="#fff" opacity=".85" /><path d="M300 333C288 342 268 349.500 245 353.500C264 348 280 341 290 333C294 330 303 330 300 333Z" fill="#fff" opacity=".6" /><Glint x={60} y={291} r={7} />
    </>
  );
}

/** One rolled end of the slip, 20 by 120: seen a little from above, so its coil shows. It's cut in three, the middle grows. */
export function SlipEndArt({ dark }) {
  const line = "#93713a", a = dark ? "#f3e8d4" : "#fffdf6", b = dark ? "#dcc8a2" : "#efdcb4", d = dark ? "#b89a66" : "#cfb17c";
  return (
    <>
      <defs><Fall id="r" x1={0} x2={1} y2={0} stops={[[0, d], [0.14, b], [0.4, a], [0.62, a], [0.86, b], [1, d]]} /></defs>
      <path d="M1.500 9V113C5 119.500 15 119.500 18.500 113V9Z" fill="url(#r)" stroke={line} strokeWidth="1.400" strokeLinejoin="round" /><path d="M13.500 14V115" stroke={line} strokeOpacity=".35" strokeWidth=".8" />
      <ellipse cx="10" cy="8.500" rx="8.500" ry="6.500" fill={b} stroke={line} strokeWidth="1.400" /><path d="M10 13C5.500 13 3.800 10.500 4.500 7.800S9 4.200 12.500 5.200S15.500 10 11.800 10.600S7.500 8.800 10 7.800" fill="none" stroke={line} strokeWidth="1" strokeLinecap="round" />
    </>
  );
}
