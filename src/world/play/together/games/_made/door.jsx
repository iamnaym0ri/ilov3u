// Their front door from the street: the stone steps, the arch with the hall behind it, the painted door, and what stands round it.
// Art for _solo/paint.jsx, all in one frame of 390 by 460 (the door itself: 164 by 322).
import { mix } from "../../../games/artsy/bouquet/colour.js";
import { Fall, GOLD, Glint, HEART, Metal, Round, dice, n } from "../../../games/_solo/charms.jsx";

const NIGHT = "#1d1430";
const tone = (dark) => (c, k = 0.42) => (dark ? mix(c, NIGHT, k) : c);
const Brass = ({ id }) => <Metal id={id} x1={0} y1={0} x2={1} y2={1} />;

// ---------------------------------------------------------------- behind the door
/** One step: hewn blocks side by side, worn at their front edge, moss where the rain stays. */
function Blocks({ x, y, w, h, cut, seed, t, id }) {
  const r = dice(seed), xs = [x, ...cut, x + w];
  return xs.slice(1).map((b, i) => {
    const a = xs[i], g = 0.8, d = `M${a + g + 3} ${y}H${b - g - 3}Q${b - g} ${y} ${b - g} ${y + 3}V${y + h - 3}Q${b - g} ${y + h} ${b - g - 3} ${y + h}H${a + g + 3}Q${a + g} ${y + h} ${a + g} ${y + h - 3}V${y + 3}Q${a + g} ${y} ${a + g + 3} ${y}Z`;
    return (
      <g key={a}>
        <path d={d} fill={`url(#${id}${i % 2})`} stroke={t("#7d6a70")} strokeWidth="1.300" />
        <path d={`M${a + 5} ${y + 2}H${b - 5}`} stroke={t("#ffffff", 0.55)} strokeWidth="1.800" strokeLinecap="round" /><path d={`M${a + 5} ${y + h - 2}H${b - 5}`} stroke={t("#9c8a8c")} strokeOpacity=".6" strokeWidth="1.600" strokeLinecap="round" />
        {Array.from({ length: Math.round((b - a) / 5) }, (_, k) => <circle key={k} cx={n(a + 5 + r() * (b - a - 10))} cy={n(y + 4 + r() * (h - 8))} r={n(0.5 + r() * 0.9)} fill={r() > 0.5 ? t("#a8979a") : t("#fffaf6")} fillOpacity=".7" />)}
        {r() > 0.45 && <path d={`M${n(a + 8 + r() * 20)} ${y + h}q2 -4 6 -3.500q3 -3 6 0q4 -1 5 3.500Z`} fill={t("#93b57c")} stroke={t("#5f8653")} strokeWidth=".7" />}
      </g>
    );
  });
}
export function StepsArt({ dark }) {
  const t = tone(dark), out = "M97 400V160a98 98 0 0 1 196 0v240Z", hole = "M113 400V160a82 82 0 0 1 164 0v240Z", r = dice(14);
  const ring = [-78, -52, -26, 26, 52, 78].map((a) => { const [s, c] = [Math.sin(a / 57.3), Math.cos(a / 57.3)]; return `M${n(195 + s * 83)} ${n(160 - c * 83)}L${n(195 + s * 97)} ${n(160 - c * 97)}`; }).join("");
  return (
    <>
      <defs>
        <Fall id="s0" x1={0.5} x2={0.5} stops={[[0, t("#f8f1ec")], [1, t("#d9cac4")]]} /><Fall id="s1" x1={0.5} x2={0.5} stops={[[0, t("#f3e8e3")], [1, t("#cfbfbb")]]} />
        <Fall id="f" x1={0} x2={1} y2={0.15} stops={[[0, t("#ffffff", 0.3)], [0.5, t("#fbf1e8", 0.38)], [1, t("#d9c4b8", 0.46)]]} />
        <Fall id="h" x1={0.5} x2={0.5} stops={[[0, "#fff0c2"], [0.55, "#ffdc95"], [1, "#f0b466"]]} /><Round id="l" cx={0.5} cy={0.24} r={0.5} stops={[[0, "#fffdf0", 0.95], [0.5, "#fff3c4", 0.4], [1, "#fff3c4", 0]]} /><Fall id="fl" x1={0.5} x2={0.5} stops={[[0, "#c98a52"], [1, "#e4ad72"]]} />
        <Fall id="rg" x1={0.5} x2={0.5} stops={[[0, "#a42c48"], [1, "#d6536a"]]} /><Metal id="g" /><clipPath id="c"><path d={hole} /></clipPath><clipPath id="ru"><path d="M128 398L150 366H240L262 398Z" /></clipPath>
      </defs>
      <ellipse cx="195" cy="454" rx="186" ry="6" fill="#2b1a2c" opacity=".22" />
      <Blocks x={16} y={428} w={358} h={26} cut={[92, 160, 246, 310]} seed={3} t={t} id="s" /><path d="M46 427.500H344" stroke={t("#7d6a70")} strokeWidth="2.400" opacity=".5" />
      <Blocks x={43} y={400} w={304} h={27.500} cut={[118, 206, 284]} seed={9} t={t} id="s" />
      {/* the arch: moulded wood, painted white, a keystone with a heart */}
      <path d={out} fill="#2b1a2c" opacity=".16" transform="translate(4 3)" /><path d={out} fill="url(#f)" stroke={t("#8a6f6c")} strokeWidth="1.500" /><path d="M101.500 399V160a93.500 93.500 0 0 1 187 0v239" fill="none" stroke={t("#ffffff", 0.3)} strokeWidth="2" /><path d="M106.500 399V160a88.500 88.500 0 0 1 177 0v239" fill="none" stroke={t("#c9afa4")} strokeWidth="1.500" /><path d="M109 399V160a86 86 0 0 1 172 0v239" fill="none" stroke={t("#ffffff", 0.3)} strokeWidth="1.400" />
      <path d={ring} stroke={t("#c9afa4")} strokeWidth="1.100" />
      {[[95, 388], [277, 388]].map(([x, y]) => <path key={x} d={`M${x} ${y}h18v12h-18Z`} fill="url(#f)" stroke={t("#8a6f6c")} strokeWidth="1.200" />)}
      {/* the hall, lit */}
      <path d={hole} fill="url(#h)" />
      <g clipPath="url(#c)">
        {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${120 + i * 14} 70V360`} stroke="#fff" strokeOpacity=".32" strokeWidth="5" />)}
        {Array.from({ length: 60 }, (_, i) => { const x = 120 + (i % 6) * 28 + (Math.floor(i / 6) % 2) * 14, y = 96 + Math.floor(i / 6) * 26; return <g key={i} transform={`translate(${x} ${y})`} opacity=".6">{[0, 72, 144, 216, 288].map((a) => <circle key={a} cy="-2" r="1.500" fill="#f2a08e" transform={`rotate(${a})`} />)}<circle r="1.100" fill="#fff" /></g>; })}
        <path d="M113 330H277V346H113Z" fill="#fff4dd" stroke="#c08a52" strokeWidth="1" /><path d="M113 334H277" stroke="#fff" strokeWidth="1.500" />
        <path d="M113 346H277V400H113Z" fill="url(#fl)" />{[-60, -42, -24, -8, 8, 24, 42, 60].map((x) => <path key={x} d={`M${195 + x} 346L${195 + x * 1.700} 400`} stroke="#8a5326" strokeOpacity=".5" strokeWidth="1" />)}
        <ellipse cx="195" cy="150" rx="86" ry="96" fill="url(#l)" />
        {/* the picture, a coat on its hook */}
        <path d="M195 178L176 197H214Z" fill="none" stroke="#a06a2a" strokeWidth="1" /><rect x="173" y="199" width="48" height="56" rx="3" fill="#8a4f1c" opacity=".25" /><rect x="170" y="194" width="50" height="58" rx="4" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.300" /><rect x="175.500" y="199.500" width="39" height="47" rx="2" fill="#fffaf2" stroke="#b9853f" strokeWidth="1" /><path d={HEART} transform="translate(182 209) scale(.26)" fill="#e2475f" stroke="#8d1734" strokeWidth="5" /><path d="M187 219C187 215.500 189 214 191.500 214" stroke="#fff" strokeWidth="1.500" fill="none" strokeLinecap="round" />
        <circle cx="246" cy="196" r="3" fill="url(#g)" stroke={GOLD.deep} strokeWidth=".9" /><path d="M240 200C236 226 233 262 232 296C240 301 256 301 264 296C262 262 258 226 252 200C249 196 243 196 240 200Z" fill="#7c94c9" stroke="#43538a" strokeWidth="1.300" strokeLinejoin="round" /><path d="M246 199V299M240 216C238 240 237 268 238 292M253 214C256 240 257 270 256 294" stroke="#43538a" strokeOpacity=".5" strokeWidth="1.100" fill="none" /><path d="M241 202C237 224 235.500 248 235 272" stroke="#c4d2f2" strokeWidth="1.600" fill="none" strokeLinecap="round" /><path d="M239 203C233 214 230 236 229 258C231 262 236 262 238 259C239 240 241 222 243 210ZM253 203C259 214 263 236 265 258C263 262 258 262 256 259C255 240 252 222 250 210Z" fill="#8fa5d6" stroke="#43538a" strokeWidth="1.200" strokeLinejoin="round" /><path d="M241 200L246 212L251 200C248 197 244 197 241 200Z" fill="#fff3df" stroke="#43538a" strokeWidth="1.100" strokeLinejoin="round" />{[222, 240, 258].map((y) => <circle key={y} cx="248.500" cy={y} r="1.600" fill="#ffe08a" stroke="#43538a" strokeWidth=".7" />)}
        <path d="M128 398L150 366H240L262 398Z" fill="url(#rg)" stroke="#6d1630" strokeWidth="1.200" /><g clipPath="url(#ru)"><path d="M138 392L154 371H236L252 392Z" fill="none" stroke="#ffd9a0" strokeWidth="1.600" /><path d={HEART} transform="translate(183 374) scale(.24 .15)" fill="#ffd9a0" />{[160, 226].map((x) => <circle key={x} cx={x} cy="381" r="2.600" fill="#ffd9a0" />)}</g>
        <path d="M113 160a82 82 0 0 1 164 0v240h-12V164a70 70 0 0 0 -140 0v236h-12Z" fill="#7a3d18" opacity=".2" />
      </g>
      <path d={hole} fill="none" stroke={t("#6d4a44")} strokeWidth="1.500" />
      <path d="M181 62L186 84H204L209 62C200 59 190 59 181 62Z" fill="url(#f)" stroke={t("#8a6f6c")} strokeWidth="1.300" strokeLinejoin="round" /><path d={HEART} transform="translate(188.500 64.500) scale(.13)" fill={t("#e88a96", 0.3)} stroke={t("#a8475a")} strokeWidth="7" />
      {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${n(99 + r() * 5)} ${n(180 + r() * 190)}v${n(8 + r() * 16)}`} stroke={t("#cdb5aa")} strokeOpacity=".7" strokeWidth=".8" />)}
    </>
  );
}

// ---------------------------------------------------------------- the door
export function LeafArt({ dark }) {
  const t = tone(dark), d = "M1.500 320.500V82a80.500 80.500 0 0 1 161 0v238.500Z", glass = "M22 84a60 60 0 0 1 120 0Z", r = dice(21), G = ["#93b8a9", "#739889", "#5c8274", "#3e6156", "#25443c"].map((c) => t(c, 0.36));
  const Panel = ({ x, y, w, h }) => (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="3" fill={G[3]} /><path d={`M${x + 1} ${y + h - 1}V${y + 1}H${x + w - 1}`} stroke={G[4]} strokeWidth="2.200" fill="none" /><path d={`M${x + 2} ${y + h}H${x + w}V${y + 2}`} stroke={G[0]} strokeWidth="1.600" fill="none" />
      <rect x={x + 5} y={y + 5} width={w - 10} height={h - 10} rx="2" fill="url(#p)" stroke={G[3]} strokeWidth="1" /><path d={`M${x + 6.500} ${y + h - 8}V${y + 6.500}H${x + w - 8}`} stroke={G[0]} strokeWidth="1.500" fill="none" strokeLinecap="round" />
      <path d={HEART} transform={`translate(${x + w / 2 - 9} ${y + h / 2 - 9}) scale(.18)`} fill={G[2]} stroke={G[3]} strokeWidth="6" />
    </g>
  );
  return (
    <>
      <defs>
        <Fall id="d" x1={0} x2={1} y2={0.2} stops={[[0, G[0]], [0.3, G[1]], [1, G[2]]]} /><Fall id="p" stops={[[0, G[1]], [1, G[2]]]} /><Fall id="w" x1={0.3} x2={0.7} stops={[[0, "#fffbe4"], [0.5, "#ffe9ae"], [1, "#f7c873"]]} /><Brass id="g" /><Round id="k" cx={0.34} cy={0.28} r={0.8} stops={[[0, "#fffbe2"], [0.25, "#ffe795"], [0.6, "#eeb23b"], [1, "#9a5d13"]]} />
        <clipPath id="c"><path d={d} /></clipPath><clipPath id="gl"><path d={glass} /></clipPath>
      </defs>
      <path d={d} fill="url(#d)" />
      <g clipPath="url(#c)">
        {Array.from({ length: 46 }, (_, i) => { const x = 4 + r() * 156, y = r() * 300, l = 20 + r() * 70; return <path key={i} d={`M${n(x)} ${n(y)}q${n(r() * 2 - 1)} ${n(l / 2)} 0 ${n(l)}`} stroke={r() > 0.55 ? G[0] : G[3]} strokeOpacity=".28" strokeWidth=".9" fill="none" />; })}
        <path d="M82 170V320M1 170H163M1 249H163" stroke={G[3]} strokeOpacity=".5" strokeWidth="1.200" /><path d="M83.300 170V320M1 171.300H163M1 250.300H163" stroke={G[0]} strokeOpacity=".6" strokeWidth="1" />
        <path d="M6 320V84C6 40 36 8 80 6" stroke={G[0]} strokeWidth="2.600" fill="none" opacity=".9" /><path d="M158 320V84C158 50 140 22 110 10" stroke={G[4]} strokeOpacity=".4" strokeWidth="4" fill="none" />
        <path d="M1 306H163V320H1Z" fill="url(#g)" opacity={dark ? 0.75 : 1} /><path d="M1 306H163" stroke={GOLD.deep} strokeWidth="1.200" /><path d="M4 308.500H158" stroke="#fff8d8" strokeWidth="1.200" />{[8, 156].map((x) => <circle key={x} cx={x} cy="314" r="1.500" fill={GOLD.deep} />)}
      </g>
      {/* the fanlight: leaded glass with the hall's light in it */}
      <path d={glass} fill={G[3]} stroke={G[4]} strokeWidth="6" strokeLinejoin="round" /><path d={glass} fill="url(#w)" />
      <g clipPath="url(#gl)">
        <path d="M22 84L52 24H40L10 84Z" fill="#ffb8a8" opacity=".7" /><path d="M142 84L112 24H124L154 84Z" fill="#a9cdf0" opacity=".7" /><path d="M60 24H76L68 84H40Z" fill="#fff" opacity=".45" />
        <path d="M82 24V84M39.500 41.500L82 84L124.500 41.500M22 84a60 60 0 0 1 120 0" stroke={G[4]} strokeWidth="3.600" fill="none" /><path d="M82 24V84M39.500 41.500L82 84L124.500 41.500" stroke={G[1]} strokeWidth="1.700" fill="none" /><path d="M46 84a36 36 0 0 1 72 0" stroke={G[4]} strokeWidth="2.600" fill="none" /><path d="M46 84a36 36 0 0 1 72 0" stroke={G[1]} strokeWidth="1.100" fill="none" />
        <path d={HEART} transform="translate(68 57) scale(.28)" fill="#f0637a" stroke={G[4]} strokeWidth="9" /><path d="M74 67C74 63.500 76 62 78 62" stroke="#fff" strokeWidth="1.500" fill="none" strokeLinecap="round" />
      </g>
      <path d="M21 85.500H143" stroke={G[0]} strokeWidth="2.200" strokeLinecap="round" /><path d="M20 87.800H144" stroke={G[4]} strokeOpacity=".7" strokeWidth="1.400" strokeLinecap="round" />
      {/* the knocker: a ring held by a heart */}
      <circle cx="82" cy="116" r="11" fill="none" stroke={GOLD.deep} strokeWidth="5" /><circle cx="82" cy="116" r="11" fill="none" stroke="url(#g)" strokeWidth="3.300" /><path d={HEART} transform="translate(73 95) scale(.18)" fill="url(#g)" stroke={GOLD.deep} strokeWidth="7" /><circle cx="82" cy="127.500" r="3" fill="url(#k)" stroke={GOLD.deep} strokeWidth=".9" />
      <Panel x={22} y={178} w={54} h={64} /><Panel x={88} y={178} w={54} h={64} /><Panel x={22} y={256} w={54} h={44} /><Panel x={88} y={256} w={54} h={44} />
      {/* the name plate */}
      <rect x="29" y="145" width="108" height="26" rx="5" fill="#16302a" opacity=".35" /><rect x="28" y="142" width="108" height="26" rx="5" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.400" /><rect x="31" y="145" width="102" height="20" rx="3" fill="#ffe7a4" fillOpacity=".82" stroke={GOLD.low} strokeWidth=".9" />{[33.500, 130.500].map((x) => <g key={x}><circle cx={x} cy="155" r="1.700" fill={GOLD.low} stroke={GOLD.deep} strokeWidth=".6" /><path d={`M${x - 1} 156l2 -2`} stroke={GOLD.deep} strokeWidth=".6" /></g>)}
      <rect x="140" y="184" width="12" height="30" rx="5" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.100" /><circle cx="146.500" cy="198" r="7.500" fill="#16302a" opacity=".35" /><circle cx="146" cy="196" r="7" fill="url(#k)" stroke={GOLD.deep} strokeWidth="1.200" /><ellipse cx="143.500" cy="193.300" rx="2.200" ry="1.500" fill="#fff" transform="rotate(-35 143.500 193.300)" /><path d="M146 207.500v3.500" stroke={GOLD.deep} strokeWidth="1.700" strokeLinecap="round" />
      <path d={d} fill="none" stroke={G[4]} strokeWidth="1.700" />
    </>
  );
}

// ---------------------------------------------------------------- what stands round it
const LEAF = "M0 0C3.500 -7 11 -9 18 -5.500C20 -4.500 21 -4 22 -3C17 4.500 7 6.500 0 0Z";
function Rose({ x, y, r, turn, t }) {
  const [lit, mid, low, deep] = ["#ffc2cc", "#f1879b", "#d4536f", "#8f2141"].map((c) => t(c, 0.3));
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${n(r / 12)})`}>
      <path d="M-13 3C-16 12 -4 16 0 13C6 17 17 11 13 2Z" fill="#23121e" opacity=".2" />
      {[0, 72, 144, 216, 288].map((a) => <path key={a} d="M-7.500 -3C-10 -11 -3 -14.500 0 -13C3 -14.500 10 -11 7.500 -3C4 1 -4 1 -7.500 -3Z" transform={`rotate(${a})`} fill={a > 90 && a < 260 ? low : mid} stroke={deep} strokeWidth="1" strokeLinejoin="round" />)}
      {[0, 72, 144, 216, 288].map((a) => <path key={a} d="M-5 -11.500C-3 -13 3 -13 5 -11.500" transform={`rotate(${a})`} stroke={lit} strokeWidth="1.300" fill="none" strokeLinecap="round" />)}
      {[36, 156, 276].map((a) => <path key={a} d="M-6 -1C-8 -7 -3 -9.500 0 -8.500C3 -9.500 8 -7 6 -1C3 2 -3 2 -6 -1Z" transform={`rotate(${a})`} fill={mid} stroke={deep} strokeWidth=".9" />)}
      <circle r="4.600" fill={low} stroke={deep} strokeWidth=".9" /><path d="M-2.800 .5C-3 -3 2.500 -3.500 2.800 -.5C3 2.500 -1 3 -1 .5M-4 2C-2 4.500 2.500 4.500 4 1.500" stroke={deep} strokeWidth=".9" fill="none" strokeLinecap="round" /><path d="M-3.500 -2.500C-2 -4 1 -4.300 3 -3" stroke={lit} strokeWidth="1" fill="none" strokeLinecap="round" />
    </g>
  );
}
export function PorchArt({ dark }) {
  const t = tone(dark), r = dice(37), stem = "M86 398C70 350 98 318 84 272S66 196 88 152 132 74 196 52C232 40 262 50 282 72M84 272C70 262 60 262 50 268M88 152C74 142 66 140 56 144M196 52C204 38 214 32 226 30";
  const Boot = ({ x, y, h, w, c }) => {
    const d = `M${x} ${y}h${w}v${h - 12}c0 4 ${n(w * 0.9)} 3 ${n(w * 0.9)} 10v4H${x}Z`, [lit, mid, low, line] = c.map((k) => t(k, 0.3));
    return (
      <g>
        <path d={`M${x} ${y + h + 2}h${n(w * 1.9)}`} stroke="#23121e" strokeOpacity=".3" strokeWidth="4" strokeLinecap="round" />
        <path d={d} fill={mid} stroke={line} strokeWidth="1.300" strokeLinejoin="round" /><path d={`M${x + w - 3.500} ${y + 5}v${h - 14}`} stroke={low} strokeWidth="4" /><path d={`M${x + 3} ${y + 7}v${h - 14}`} stroke={lit} strokeWidth="2.400" strokeLinecap="round" /><path d={`M${n(x + w + 1)} ${y + h - 7.500}c3 .5 5 1.500 6 3`} stroke={lit} strokeWidth="1.500" fill="none" strokeLinecap="round" />
        <path d={`M${x} ${y + h - 1.500}h${n(w * 1.900)}v3.500H${x}Z`} fill={line} /><ellipse cx={x + w / 2} cy={y} rx={w / 2} ry="2.300" fill={line} /><ellipse cx={x + w / 2} cy={y - 0.300} rx={w / 2 - 1.300} ry="1.300" fill="#fff2dc" fillOpacity={dark ? 0.4 : 0.85} /><path d={`M${x} ${y + 5}h${w}`} stroke={line} strokeOpacity=".7" strokeWidth="1" />
      </g>
    );
  };
  const blade = (d, a, b, k) => <g key={d}><path d={d} fill={`url(#${k % 2 ? "l1" : "l0"})`} stroke={t("#3f6a45")} strokeWidth="1.300" strokeLinejoin="round" /><path d={`M62 366Q${(62 + a) / 2 + (k % 2 ? 4 : -4)} ${(366 + b) / 2} ${a} ${b}`} stroke={t("#d6ecc0")} strokeWidth="1.200" fill="none" opacity=".85" /></g>;
  return (
    <>
      <defs>
        <Round id="lg" cx={0.5} cy={0.5} r={0.5} stops={[[0, "#fff1b8", dark ? 0.85 : 0.75], [0.35, "#ffd77e", dark ? 0.5 : 0.36], [1, "#ffcf70", 0]]} /><Fall id="ir" x1={0} x2={1} y2={0} stops={[[0, t("#4c4660")], [0.35, t("#9892ae")], [1, t("#332e45")]]} /><Fall id="gl" x1={0} x2={1} y2={0.3} stops={[[0, "#fffdf0"], [0.5, "#ffeeb8"], [1, "#ffd27a"]]} />
        <Fall id="l0" stops={[[0, t("#b4d69c")], [1, t("#6a9f63")]]} /><Fall id="l1" stops={[[0, t("#94c188")], [1, t("#4d8555")]]} /><Fall id="po" x1={0} x2={1} y2={0.2} stops={[[0, t("#f7bd98")], [0.35, t("#e39468")], [1, t("#a8552f")]]} /><Fall id="ma" x1={0.5} x2={0.5} stops={[[0, t("#d3a877")], [1, t("#a87646")]]} /><clipPath id="m"><path d="M118 398H272L284 411H106Z" /></clipPath>
      </defs>
      {/* the lamp */}
      <circle cx="331" cy="203" r="50" fill="url(#lg)" /><path d="M300 162h7v14h-7Z" fill="url(#ir)" stroke={t("#2a2438")} strokeWidth="1" /><path d="M306 169C318 160 331 164 331 180" stroke={t("#2a2438")} strokeWidth="4.600" fill="none" strokeLinecap="round" /><path d="M306 169C318 160 331 164 331 180" stroke={t("#8b85a3")} strokeWidth="1.700" fill="none" strokeLinecap="round" /><path d="M308 173C314 180 320 178 319 173C318 170 314 171 315 174" stroke={t("#2a2438")} strokeWidth="1.900" fill="none" strokeLinecap="round" />
      <path d="M319 189H343L339.500 217H322.500Z" fill="url(#gl)" stroke={t("#2a2438")} strokeWidth="1.600" strokeLinejoin="round" /><path d="M323 192L325.500 213" stroke="#fff" strokeWidth="1.900" strokeLinecap="round" /><path d="M331 190V216M320.500 202H341.500" stroke={t("#2a2438")} strokeOpacity=".55" strokeWidth="1" /><path d="M315 190L326 180H336L347 190Z" fill="url(#ir)" stroke={t("#2a2438")} strokeWidth="1.400" strokeLinejoin="round" /><circle cx="331" cy="178.500" r="2.600" fill="url(#ir)" stroke={t("#2a2438")} strokeWidth="1" /><path d="M320 217H342L339 222H323Z" fill="url(#ir)" stroke={t("#2a2438")} strokeWidth="1.300" strokeLinejoin="round" />
      {/* the climbing rose */}
      <path d={stem} fill="none" stroke="#2b1a2c" strokeOpacity=".16" strokeWidth="5" transform="translate(3 4)" /><path d={stem} fill="none" stroke={t("#4d5f35")} strokeWidth="4.800" strokeLinecap="round" /><path d={stem} fill="none" stroke={t("#7f9b5a")} strokeWidth="2.700" strokeLinecap="round" /><path d={stem} fill="none" stroke={t("#b9cf8d")} strokeWidth="1" strokeDasharray="7 5" strokeLinecap="round" transform="translate(-.8 -.6)" />
      {[[80, 330, -30], [92, 300, 40], [80, 250, -40], [70, 222, 30], [84, 180, -50], [94, 138, 20], [112, 110, -20], [146, 76, 30], [176, 60, -30], [236, 44, 20], [264, 54, 50], [56, 264, -60], [60, 144, -50], [76, 366, 205], [86, 312, 200], [84, 262, 20], [72, 192, 190], [104, 130, 215], [130, 92, 225], [206, 48, 235], [250, 46, -60], [214, 34, -20], [66, 143, 120]].map(([x, y, a], i) => <g key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(${a}) scale(${n(0.8 + r() * 0.35)})`}><path d={LEAF} transform="translate(1.500 2.500)" fill="#23121e" opacity=".16" /><path d={LEAF} fill={`url(#l${i % 2})`} stroke={t("#3f6a45")} strokeWidth="1.100" strokeLinejoin="round" /><path d="M1 0C7 -2.500 14 -3 20 -3M7 -2L10 -5.500M12 -2.800L15 -5.500M8 -1.500L12 2M13 -2L16.500 .5" stroke={t("#d6ecc0")} strokeOpacity=".8" strokeWidth=".7" fill="none" strokeLinecap="round" /></g>)}
      {[[82, 292, 10, 10], [76, 206, 11.500, 60], [100, 124, 10, -20], [160, 66, 12, 35], [222, 44, 10, 80], [284, 74, 11, 0], [48, 270, 8, 40]].map(([x, y, s, a]) => <Rose key={x} x={x} y={y} r={s + 1} turn={a} t={t} />)}
      {[[62, 238, 20], [128, 88, -40], [192, 42, 10], [90, 344, 40]].map(([x, y, a]) => <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}><path d="M0 6C-5 2 -4 -5 0 -8C4 -5 5 2 0 6Z" fill={t("#e2657f", 0.3)} stroke={t("#8f2141", 0.3)} strokeWidth=".9" /><path d="M-3.500 3C-2 7 2 7 3.500 3L1.500 8.500H-1.500Z" fill={t("#7f9b5a")} stroke={t("#4d5f35")} strokeWidth=".8" /></g>)}
      {/* the plant in its pot */}
      <ellipse cx="68" cy="400" rx="30" ry="4" fill="#23121e" opacity=".22" />
      {[["M60 366C42 352 34 330 34 306C50 318 62 338 65 366Z", 36, 310], ["M66 366C74 346 88 332 102 326C100 346 88 360 72 367Z", 100, 329], ["M58 366C36 362 24 350 18 338C36 338 54 348 64 366Z", 21, 340], ["M60 366C48 334 50 304 62 284C74 308 74 338 67 366Z", 62, 289], ["M66 367C66 340 74 314 88 302C94 324 86 350 71 367Z", 88, 306]].map(([d, a, b], k) => blade(d, a, b, k))}
      <path d="M44 360H84L79 396a4 4 0 0 1 -4 3.500H53a4 4 0 0 1 -4 -3.500Z" fill="url(#po)" stroke={t("#7b3a1d")} strokeWidth="1.400" /><path d="M46 367H82L81.500 371H46.500Z" fill={t("#7b3a1d")} opacity=".4" /><path d="M39.500 354H88.500V364.500H39.500Z" fill="url(#po)" stroke={t("#7b3a1d")} strokeWidth="1.400" strokeLinejoin="round" /><path d="M42 356.500H84" stroke="#ffe3cd" strokeOpacity={dark ? 0.5 : 0.95} strokeWidth="1.500" strokeLinecap="round" /><path d="M51 373L54.500 393" stroke="#ffd9bd" strokeOpacity={dark ? 0.4 : 0.8} strokeWidth="2.200" strokeLinecap="round" /><path d={HEART} transform="translate(58 374) scale(.15)" fill="#fff1e2" fillOpacity={dark ? 0.5 : 0.85} />
      {/* the mat */}
      <path d="M106 412.500H284" stroke="#23121e" strokeOpacity=".3" strokeWidth="3.500" strokeLinecap="round" /><path d="M118 398H272L284 411H106Z" fill="url(#ma)" stroke={t("#6b4320")} strokeWidth="1.300" strokeLinejoin="round" /><g clipPath="url(#m)">{Array.from({ length: 150 }, (_, i) => { const x = 106 + r() * 178, y = 398 + r() * 12; return <path key={i} d={`M${n(x)} ${n(y)}l${n(r() * 2 - 1)} 2.600`} stroke={r() > 0.5 ? t("#f0cf9f") : t("#7d5128")} strokeOpacity=".75" strokeWidth=".8" />; })}<path d="M122 400.500H268L277 409H113Z" fill="none" stroke={t("#b23a53")} strokeWidth="1.400" /></g>
      <Boot x={312} y={370} h={30} w={13} c={["#ffe2a1", "#efbd59", "#c98a2e", "#7b4d12"]} /><Boot x={297} y={373} h={29} w={12.500} c={["#ffe9b8", "#f4c869", "#d0953a", "#7b4d12"]} /><Boot x={333} y={362} h={40} w={14} c={["#d9caf5", "#a78fd6", "#7c62b3", "#443070"]} />
      <Glint x={343} y={171} r={0.01} />
    </>
  );
}
/** The paved way to the door, 156 by 104: flat stones with grass between. Laid beside itself it goes on. */
export function PathArt({ dark }) {
  const t = tone(dark), r = dice(52), stones = [[2, 2, 48, 30], [54, 2, 58, 30], [116, 2, 38, 30], [-24, 36, 50, 30], [30, 36, 60, 30], [94, 36, 34, 30], [132, 36, 50, 30], [2, 70, 62, 32], [68, 70, 40, 32], [112, 70, 42, 32]];
  return (
    <>
      <defs><Fall id="a" stops={[[0, t("#ebe1da", 0.5)], [1, t("#cfc1ba", 0.5)]]} /><Fall id="b" stops={[[0, t("#e3d8d3", 0.5)], [1, t("#c6b8b3", 0.5)]]} /></defs>
      <path d="M0 0H156V104H0Z" fill={t("#a9a184", 0.5)} />
      {Array.from({ length: 60 }, (_, i) => <path key={i} d={`M${n(r() * 156)} ${n([1, 34, 68, 102][i % 4] + r() * 2)}q1 -3 ${n(r() * 3 - 1.500)} -4`} stroke={t("#7fa277", 0.5)} strokeWidth="1" fill="none" strokeLinecap="round" />)}
      {stones.map(([x, y, w, h], i) => { const k = [0, 0, 0, 0].map(() => 5 + r() * 5), d = `M${n(x + k[0])} ${y}H${n(x + w - k[1])}Q${x + w} ${y} ${x + w} ${n(y + k[1])}V${n(y + h - k[2])}Q${x + w} ${y + h} ${n(x + w - k[2])} ${y + h}H${n(x + k[3])}Q${x} ${y + h} ${x} ${n(y + h - k[3])}V${n(y + k[0])}Q${x} ${y} ${n(x + k[0])} ${y}Z`; const S = <g key={i}><path d={d} fill={`url(#${i % 2 ? "a" : "b"})`} stroke={t("#8f8079", 0.5)} strokeWidth="1" /><path d={`M${n(x + k[0] + 1)} ${y + 2}H${n(x + w - k[1] - 6)}`} stroke={t("#ffffff", 0.7)} strokeOpacity=".8" strokeWidth="1.300" strokeLinecap="round" />{[0, 1, 2, 3, 4].map((j) => <circle key={j} cx={n(x + 6 + ((j * 0.23 + i * 0.13) % 1) * (w - 12))} cy={n(y + 7 + ((j * 0.37 + i * 0.29) % 1) * (h - 12))} r=".9" fill={t("#a3948d", 0.5)} fillOpacity=".7" />)}</g>; return x < 0 ? <g key={i}>{S}<g transform="translate(156 0)">{S}</g></g> : x + w > 156 ? null : S; })}
    </>
  );
}
