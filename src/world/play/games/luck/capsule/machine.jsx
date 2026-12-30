// The capsule machine as one would find it in an old sweet shop: a glass dome, a cast body in red enamel, brass that many hands have
// turned. Art for paint.jsx, in the machine's own units (art.jsx, MACHINE).
import { mix } from "../../artsy/bouquet/colour.js";
import { Fall, GOLD, Glint, HEART, Metal, Round, Stone, n } from "../../_solo/charms.jsx";

const SMALL = "M0 3c-2.500-1.800-4.400-3.400-4.400-5 0-1.300 1-2.200 2.200-2.200.9 0 1.700.5 2.200 1.200.5-.7 1.300-1.200 2.200-1.200 1.200 0 2.200.9 2.200 2.200 0 1.600-1.900 3.200-4.400 5z";
/** A capsule in the dome: half clear, half coloured. Radius 19.8 round 0, 0. */
export function BallArt({ c, heart }) {
  return (
    <>
      <defs>
        <Round id="low" cx={0.36} cy={0.1} r={1.05} stops={[[0, mix(c.base, "#ffffff", 0.42)], [0.4, c.base], [0.78, c.deep], [0.93, mix(c.deep, c.line, 0.5)], [1, mix(c.base, "#ffffff", 0.2)]]} />
        <Round id="top" cx={0.4} cy={0.5} r={0.8} stops={[[0, "#ffffff", 0.5], [0.6, mix(c.base, "#ffffff", 0.82), 0.72], [1, mix(c.base, "#ffffff", 0.45), 0.95]]} />
      </defs>
      <path d="M-19.200 0a19.200 19.200 0 0 1 38.400 0z" fill="url(#top)" />
      <path d="M-11 -1C-9 -9 8 -10 11 -1Z" fill={c.deep} opacity="0.28" />
      <path d="M-19.200 0h38.400a19.200 19.200 0 0 1-38.400 0z" fill="url(#low)" />
      {heart ? <path d={SMALL} transform="translate(0 9.500) scale(1.350)" fill="#fff" /> : c.dots && <path d="M-9 8v.1M3 13v.1M10.500 6.500v.1" stroke={c.dots} strokeWidth="4" strokeLinecap="round" />}
      <path d="M-13.500 9.500A16.500 16.500 0 0 0 11 12.300" stroke="#fff" strokeWidth="1.500" strokeOpacity="0.5" fill="none" strokeLinecap="round" />
      <circle r="19.300" fill="none" stroke={c.line} strokeWidth="1.300" />
      <path d="M-19.400 -1.700H19.400V1.900H-19.400Z" fill={mix(c.base, "#ffffff", 0.35)} stroke={c.line} strokeWidth="1" />
      <path d="M-18 -.6H8" stroke="#fff" strokeWidth="1" strokeOpacity="0.9" strokeLinecap="round" />
      <path d="M-13.500 -6.500C-12 -11.500 -8.500 -14.500 -3.500 -15.500C-7 -12.500 -9 -9.500 -10 -5.500C-11.500 -5 -13 -5.200 -13.500 -6.500Z" fill="#fff" opacity="0.95" />
      <path d="M12.500 -10.500A16.500 16.500 0 0 1 15.800 -4.500" stroke="#fff" strokeWidth="1.800" strokeOpacity="0.8" fill="none" strokeLinecap="round" />
    </>
  );
}
/** The one that has rolled out, 92 wide, in two halves. */
export function LowHalf({ c, heart }) {
  return (
    <>
      <defs>
        <Round id="low" cx={0.34} cy={0} r={1.1} stops={[[0, mix(c.base, "#ffffff", 0.45)], [0.42, c.base], [0.78, c.deep], [0.94, mix(c.deep, c.line, 0.45)], [1, mix(c.base, "#ffffff", 0.25)]]} />
        <Fall id="in" x1={0.5} x2={0.5} stops={[[0, mix(c.deep, c.line, 0.65)], [1, c.deep]]} />
      </defs>
      <path d="M-40 0a40 9 0 0 1 80 0c0 7-80 7-80 0z" fill="url(#in)" stroke={c.line} strokeWidth="1.500" />
      <path d="M-40 0c0 8 80 8 80 0a40 40 0 0 1-80 0z" fill="url(#low)" stroke={c.line} strokeWidth="1.900" strokeLinejoin="round" />
      <path d="M-39.500 2.500c4 7.500 75 7.500 79 0" stroke={c.line} strokeWidth="1" strokeOpacity="0.55" fill="none" transform="translate(0 3)" />
      <path d="M-39 1c4 7 74 7 78 0" stroke="#fff" strokeWidth="1.900" strokeOpacity="0.8" fill="none" transform="translate(0 1)" />
      {heart ? <g fill="#fff">{[[-18, 18], [7, 28], [22, 14]].map(([x, y]) => <path key={x} transform={`translate(${x} ${y}) scale(1.400)`} d={SMALL} />)}</g> : c.dots && <path d="M-18 19v.1M6 29v.1M22 15v.1" stroke={c.dots} strokeWidth="8" strokeLinecap="round" />}
      <path d="M-30 17A35 35 0 0 0 23 26" stroke="#fff" strokeWidth="2.600" strokeOpacity="0.42" fill="none" strokeLinecap="round" />
      <path d="M-33 9C-31 17 -28 21 -24 25" stroke="#fff" strokeWidth="4" strokeOpacity="0.65" fill="none" strokeLinecap="round" />
    </>
  );
}
export function TopHalf({ c }) {
  return (
    <>
      <defs><Round id="top" cx={0.42} cy={0.75} r={0.85} stops={[[0, "#ffffff", 0.16], [0.55, mix(c.base, "#ffffff", 0.85), 0.5], [0.85, mix(c.base, "#ffffff", 0.55), 0.85], [1, mix(c.base, "#ffffff", 0.3), 1]]} /></defs>
      <path d="M-40 0a40 40 0 0 1 80 0c0 8-80 8-80 0z" fill="url(#top)" stroke={c.line} strokeWidth="1.700" strokeLinejoin="round" />
      <path d="M-40 -1c0 8 80 8 80 0v3c0 8-80 8-80 0z" fill={mix(c.base, "#ffffff", 0.4)} stroke={c.line} strokeWidth="1.300" />
      <path d="M-38 1.800c6 5.500 40 6 58 3.400" stroke="#fff" strokeWidth="1.400" fill="none" strokeLinecap="round" />
      <path d="M-31 -11C-28 -23 -20 -31 -8 -34.500C-16 -28 -21 -20 -23 -9.500C-26 -8 -30 -8.500 -31 -11Z" fill="#fff" opacity="0.95" />
      <path d="M26 -25A36 36 0 0 1 35 -9" stroke="#fff" strokeWidth="3.400" strokeOpacity="0.85" fill="none" strokeLinecap="round" />
      <ellipse cx="0" cy="-34" rx="4" ry="1.600" fill="#fff" opacity="0.8" />
    </>
  );
}

const reds = (dark) => (dark ? { c: "#a8243f", low: "#5a0d22", line: "#2b0410", lit: "#e0798a" } : { c: "#dc3553", low: "#8d1734", line: "#560a20", lit: "#ffb0ba" });
export function BackArt({ dark }) {
  return (
    <>
      <defs>
        <Round id="glass" cx={0.42} cy={0.34} r={0.72} stops={dark ? [[0, "#6d6787"], [0.6, "#4b4666"], [0.9, "#332e4a"], [1, "#1f1b33"]] : [[0, "#ffffff"], [0.55, "#eef4fd"], [0.86, "#cddcf2"], [1, "#a9bee0"]]} />
        <Round id="throat" cx={0.5} cy={0.2} r={0.8} stops={[[0, "#1b0512"], [1, "#5a1a35"]]} />
      </defs>
      <ellipse cx="152" cy="432" rx="132" ry="10" fill="#4a1d3c" opacity={dark ? 0.5 : 0.14} /><ellipse cx="151" cy="431" rx="120" ry="6.500" fill="#4a1d3c" opacity={dark ? 0.5 : 0.18} />
      <circle cx="150" cy="132" r="112" fill="url(#glass)" />
      <path d="M44 164A109 109 0 0 0 256 164C230 190 192 202 150 202S70 190 44 164Z" fill={dark ? "#1f1b33" : "#8fa9d6"} opacity="0.35" />
      <ellipse cx="150" cy="228" rx="58" ry="12" fill={dark ? "#1f1b33" : "#7d95c4"} opacity="0.3" />
      <ellipse cx="150" cy="229" rx="36" ry="9.500" fill={GOLD.deep} /><ellipse cx="150" cy="229" rx="33" ry="8" fill="url(#throat)" />
    </>
  );
}
export function FrontArt({ dark }) {
  const r = reds(dark);
  const body = "M50 252H250C254 252 257 255 257.500 259L265.500 401C266 410 259.500 417 250.500 417H49.500C40.500 417 34 410 34.500 401L42.500 259C43 255 46 252 50 252Z";
  const inner = "M61 281H239C242 281 244.500 283 244.800 286L248.500 356C248.700 360 246 363 242 363H58C54 363 51.300 360 51.500 356L55.200 286C55.500 283 58 281 61 281Z";
  const collar = "M50 224C100 244 200 244 250 224C256 224 259 228 259 233V245C259 251 255 255 249 255H51C45 255 41 251 41 245V233C41 228 44 224 50 224Z";
  return (
    <>
      <defs>
        <Metal id="g" /><linearGradient id="gh" x1="0" x2="1" y1="0" y2="0">{[[0, GOLD.low], [0.1, GOLD.mid], [0.24, GOLD.lit], [0.36, GOLD.pale], [0.58, GOLD.mid], [0.82, GOLD.low], [0.94, GOLD.back], [1, GOLD.low]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>
        <linearGradient id="body" x1="0" x2="1" y1="0" y2="0.080">{[[0, r.low], [0.05, r.c], [0.16, mix(r.c, r.lit, 0.55)], [0.3, r.c], [0.72, mix(r.c, r.low, 0.4)], [0.92, r.low], [0.97, mix(r.c, r.low, 0.35)], [1, r.low]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>
        <Fall id="fall" x1={0.5} x2={0.5} stops={[[0, "#fff", 0.1], [0.4, "#fff", 0], [0.7, r.line, 0.05], [1, r.line, 0.5]]} />
        <Round id="edge" cx={0.5} cy={0.5} r={0.5} stops={[[0, "#fff", 0], [0.82, "#fff", 0], [0.93, dark ? "#c8c3ee" : "#7f97cc", 0.22], [1, dark ? "#c8c3ee" : "#5f78b4", 0.55]]} />
        <clipPath id="b"><path d={body} /></clipPath>
      </defs>
      {/* glass */}
      <circle cx="150" cy="132" r="112" fill="url(#edge)" />
      <path d="M56 116C62 74 88 45 126 33C102 53 86 78 80 112C78 126 58 130 56 116Z" fill="#fff" opacity={dark ? 0.26 : 0.72} />
      <path d="M57 146C57 154 59 162 62 169" stroke="#fff" strokeWidth="7" strokeOpacity={dark ? 0.24 : 0.7} strokeLinecap="round" fill="none" />
      <path d="M247 152A99 99 0 0 1 209 211" stroke="#fff" strokeWidth="6" strokeOpacity={dark ? 0.16 : 0.62} strokeLinecap="round" fill="none" />
      <path d="M219 61A99 99 0 0 1 240 92" stroke="#fff" strokeWidth="3.600" strokeOpacity={dark ? 0.2 : 0.65} strokeLinecap="round" fill="none" />
      <circle cx="150" cy="132" r="112" fill="none" stroke={dark ? "#15122a" : "#5a6da0"} strokeWidth="2.200" /><circle cx="150" cy="132" r="110" fill="none" stroke="#fff" strokeWidth="1.300" strokeOpacity={dark ? 0.25 : 0.8} />
      {/* its lid, with the heart */}
      <path d="M104 31C112 19 130 13 150 13S188 19 196 31C184 26 168 24 150 24S116 26 104 31Z" fill="url(#gh)" stroke={GOLD.deep} strokeWidth="1.400" />
      <path d="M109 27C120 20 134 17 150 17" stroke={GOLD.lit} strokeWidth="1.300" fill="none" strokeLinecap="round" />
      <path d="M139 8H161L165 16H135Z" fill="url(#gh)" stroke={GOLD.deep} strokeWidth="1.300" />
      <g transform="translate(131 -20.500) scale(.38 .36)"><path d={HEART} fill={GOLD.deep} stroke={GOLD.deep} strokeWidth="13" /><path d={HEART} fill="none" stroke="url(#g)" strokeWidth="9" /><path d={HEART} fill="#e8315a" /><path d="M50 87C37 76.500 12.500 59 12.500 36.500C24 62 62 70 87.500 36.500C87.500 59 63 76.500 50 87Z" fill="#7a0726" opacity="0.45" /><path d="M22 36C22 27 28 22 35 22C41 22.500 45 27 46 32C38 30.500 28 34 24.500 44C22.800 41.500 22.200 39 22 36Z" fill="#fff" opacity="0.85" /></g>
      {/* feet, body */}
      {[62, 198].map((x) => <g key={x}><path d={`M${x} 404H${x + 40}L${x + 43} 424Q${x + 43} 430 ${x + 37} 430H${x + 3}Q${x - 3} 430 ${x - 3} 424Z`} fill="url(#gh)" stroke={GOLD.deep} strokeWidth="1.500" /><path d={`M${x - 1} 421H${x + 41}`} stroke={GOLD.deep} strokeWidth="1" strokeOpacity="0.6" /></g>)}
      <path d={body} fill="url(#body)" stroke={r.line} strokeWidth="2" />
      <g clipPath="url(#b)">
        <path d={body} fill="url(#fall)" />
        <path d="M46 262C42 310 40 360 40 402" stroke="#fff" strokeWidth="2.600" strokeOpacity="0.4" strokeLinecap="round" fill="none" />
        <path d="M30 252H270V262C200 272 100 272 30 262Z" fill={r.line} opacity="0.35" />
        <path d={inner} fill="none" stroke={r.line} strokeOpacity="0.5" strokeWidth="2.400" transform="translate(0 1)" /><path d={inner} fill="none" stroke="url(#g)" strokeWidth="1.900" />
        {/* a vine cast into each side of the crank */}
        {[1, -1].map((k) => <g key={k} transform={k < 0 ? "matrix(-1 0 0 1 300 0)" : undefined}>{[["#2b0410", 0.35, 0.8, 1.200], [GOLD.pale, dark ? 0.6 : 0.95, 0, 0]].map(([c, o, x, y]) => <g key={c} transform={`translate(${x} ${y})`} opacity={o}><path d="M64 350C60 330 78 322 74 306C72 298 64 296 62 302C61 306 66 309 69 306M70 330C80 336 90 332 91 324C91 319 85 318 84 322M72 312C78 304 86 300 92 292" stroke={c} strokeWidth="1.700" fill="none" strokeLinecap="round" /><path d="M66 340C60 338 57 333 57 328C63 328 67 333 66 340ZM76 316C82 314 87 316 89 320C84 322 78 321 76 316ZM88 296C88 290 92 287 97 287C97 293 93 296 88 296Z" fill={c} /></g>)}</g>)}
        <path d="M34 376H266" stroke={r.line} strokeWidth="1.600" strokeOpacity="0.55" /><path d="M34 377.500H266" stroke={r.lit} strokeWidth="1.100" strokeOpacity="0.6" />
      </g>
      <circle cx="150" cy="320" r="51" fill={r.line} opacity="0.32" />
      {[[70, 392], [230, 392], [86, 392], [214, 392]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="4" fill="url(#g)" stroke={GOLD.deep} strokeWidth="0.900" /><path d={`M${x - 2.200} ${y + 1.400}L${x + 2.200} ${y - 1.400}`} stroke={GOLD.deep} strokeWidth="1" /></g>)}
      {/* collar and plate */}
      <path d={collar} transform="translate(0 4)" fill={r.line} opacity="0.4" />
      <path d={collar} fill="url(#gh)" stroke={GOLD.deep} strokeWidth="1.700" />
      <path d="M46 230C100 248 200 248 254 230" stroke={GOLD.lit} strokeWidth="1.700" strokeOpacity="0.95" fill="none" strokeLinecap="round" /><path d="M43 247C100 251 200 251 257 247" stroke={GOLD.deep} strokeWidth="1" strokeOpacity="0.5" fill="none" />
      {Array.from({ length: 23 }, (_, i) => { const t = (i - 11) / 11, x = 150 + t * 100, y = 246.500 - 8.500 * t * t; return Math.abs(t) > 0.58 ? <g key={i}><circle cx={n(x + 0.600)} cy={n(y + 1)} r="2.900" fill={GOLD.deep} opacity="0.7" /><circle cx={n(x)} cy={n(y)} r="2.600" fill={GOLD.pale} /><circle cx={n(x - 0.800)} cy={n(y - 0.900)} r="0.900" fill="#fff" /></g> : null; })}
      <rect x="93" y="243.500" width="114" height="29" rx="14.500" fill={r.line} opacity="0.45" transform="translate(0 2)" /><rect x="93" y="243.500" width="114" height="29" rx="14.500" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.300" /><rect x="96.500" y="247" width="107" height="22" rx="11" fill={dark ? "#f1dfc8" : "#fffaf0"} stroke={GOLD.deep} strokeWidth="1" /><path d="M103 249.500H197" stroke="#c9a77a" strokeWidth="1.600" strokeOpacity="0.45" strokeLinecap="round" />
      {/* the mouth */}
      <rect x="102" y="363" width="96" height="49" rx="17" fill={r.line} opacity="0.4" transform="translate(0 2)" /><rect x="102" y="363" width="96" height="49" rx="17" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.500" />
      <path d="M113 385C113 377 118 372 126 372H174C182 372 187 377 187 385V398C187 401 185 403 182 403H118C115 403 113 401 113 398Z" fill="#240510" stroke={GOLD.deep} strokeWidth="1.400" /><path d="M117 397C130 392 170 392 183 397V400H117Z" fill="#8d2a45" opacity="0.7" />
      <path d="M108 372C111 367 115 365.500 121 365.500H158" stroke={GOLD.lit} strokeWidth="1.600" fill="none" strokeLinecap="round" />
      <Glint x={66} y={236} r={7} />
    </>
  );
}
export function FlapArt() {
  return (
    <>
      <defs><Metal id="g" x1={0} y1={0} x2={0.6} y2={1} /></defs>
      <path d="M2 13C2 6 7 2 14 2h48c7 0 12 4 12 11v14c0 3-2 5-5 5H7c-3 0-5-2-5-5Z" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.700" />
      <path d="M6 14C6 8.500 10 6 15 6H61C66 6 70 8.500 70 14V24C70 26.500 69 28 66.500 28H9.500C7 28 6 26.500 6 24Z" fill="none" stroke={GOLD.deep} strokeWidth="0.900" strokeOpacity="0.55" />
      <path d="M7 14.800C7 9.300 11 7 16 7H50" stroke={GOLD.lit} strokeWidth="1.200" fill="none" strokeLinecap="round" />
      <path d="M27 22.500H49" stroke={GOLD.deep} strokeWidth="5" strokeLinecap="round" /><path d="M27 21.800H49" stroke={GOLD.pale} strokeWidth="3" strokeLinecap="round" />
      <g transform="translate(32.500 7.500) scale(.11)"><path d={HEART} fill={GOLD.deep} transform="translate(5 9)" /><path d={HEART} fill="#e8315a" stroke={GOLD.deep} strokeWidth="7" /></g>
    </>
  );
}
export function DialArt({ dark }) {
  const r = reds(dark);
  return (
    <>
      <defs><Metal id="g" /><Round id="f" cx={0.38} cy={0.3} r={0.85} stops={[[0, "#fffdf6"], [0.6, dark ? "#e2cdb2" : "#fbeed8"], [1, dark ? "#a98f70" : "#dcc09a"]]} /></defs>
      <circle r="48.500" cy="2" fill={r.line} opacity="0.35" />
      <circle r="47.500" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.600" />
      {Array.from({ length: 60 }, (_, i) => <path key={i} d="M0 -47V-44" stroke={GOLD.deep} strokeWidth="1" strokeOpacity="0.55" transform={`rotate(${i * 6})`} />)}
      <circle r="42" fill="url(#f)" stroke={GOLD.deep} strokeWidth="1.300" /><circle r="42" cx="0" cy="0" fill="none" stroke="#8a5a2a" strokeWidth="4" strokeOpacity="0.14" />
      {Array.from({ length: 12 }, (_, i) => <g key={i} transform={`rotate(${i * 30})`}>{i % 3 ? <circle cy="-36.500" r="1.800" fill={r.c} /> : <path d={SMALL} transform="translate(0 -36) scale(1.050)" fill={r.c} />}</g>)}
      <circle r="30" fill="none" stroke={GOLD.low} strokeWidth="1.100" strokeOpacity="0.8" /><circle r="27.500" fill="none" stroke={GOLD.low} strokeWidth="0.700" strokeOpacity="0.6" />
    </>
  );
}
export function BarArt() {
  const bar = "M-33-13c-9 0-12 6-12 13s3 13 12 13c8 0 11-5 20-6h26c9 1 12 6 20 6 9 0 12-6 12-13s-3-13-12-13c-8 0-11 5-20 6h-26c-9-1-12-6-20-6Z";
  return (
    <>
      <defs><linearGradient id="g" x1="0" x2="0.100" y1="0" y2="1">{[[0, GOLD.pale], [0.2, GOLD.lit], [0.42, GOLD.mid], [0.68, GOLD.low], [0.88, GOLD.back], [1, GOLD.low]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient></defs>
      <path d={bar} transform="translate(1.500 5)" fill="#3a1206" opacity="0.34" /><path d={bar} transform="translate(.6 2.200)" fill={GOLD.deep} />
      <path d={bar} fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.600" />
      <path d="M-40 -5C-38 -9.500 -32 -10.500 -26 -8C-20 -5.500 -16 -4 -10 -3.800M12 -3.800C20 -4.200 25 -8.500 32 -9.800" stroke="#fff" strokeWidth="2" strokeOpacity="0.85" fill="none" strokeLinecap="round" />
      {[-33, 33].map((x) => <g key={x}><circle cx={x} r="7.200" fill="none" stroke={GOLD.deep} strokeWidth="1" strokeOpacity="0.55" /><circle cx={x} cy="0.800" r="7.200" fill="none" stroke={GOLD.lit} strokeWidth="0.900" strokeOpacity="0.8" /></g>)}
      <circle r="12" cy="1.200" fill={GOLD.deep} opacity="0.5" /><Stone x={0} y={0} r={8} c="#e8315a" id="s" />
    </>
  );
}
