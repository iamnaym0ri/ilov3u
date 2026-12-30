// The little wardrobe a look is given in (DollGift.jsx), as art for _solo/paint.jsx: a case with a carved crown, two doors painted
// with roses, and the silk ribbon that holds them shut. 340 x 400; a door is 128 x 318, drawn as the left one.
import { chance, through } from "../../../games/artsy/paper-doll/strands.jsx";
import { deep, light, mix } from "../../../games/artsy/paper-doll/colour.js";

const f1 = (v) => Math.round(v * 10) / 10;
const WOOD = { lit: "#fffaf6", base: "#fbe6e1", shade: "#efc6c4", deep: "#c98d96", line: "#8a4a5c" };
const Gold = ({ id = "gold", x2 = 0, y2 = 1 }) => <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}><stop offset="0" stopColor="#fff0c4" /><stop offset="0.35" stopColor="#edbd72" /><stop offset="0.7" stopColor="#c98a45" /><stop offset="1" stopColor="#e9b970" /></linearGradient>;
const EDGE = "#7d4a26";

/** A small garden rose: petals round a wound heart, each with its lit rim. */
export function Rose({ x, y, r, c = "#ec7f98", seed = 1, id }) {
  const next = chance(seed * 53 + 11), line = mix(deep(c, 0.45), "#6b1c3c", 0.4);
  const petal = (a, far, size) => { const cx = x + Math.cos(a) * far, cy = y + Math.sin(a) * far, p = (b, q) => [cx + Math.cos(a + b) * size * q, cy + Math.sin(a + b) * size * q]; return through([p(-2.3, 0.72), p(-1.35, 1), p(-0.6, 0.96 + next() * 0.1), p(0.1, 0.86 + next() * 0.1), p(0.75, 1 + next() * 0.06), p(1.4, 0.98), p(2.3, 0.72)]); };
  const rings = [[5, 0.5, 0.56, 0], [5, 0.3, 0.46, 0.62], [4, 0.14, 0.34, 0.2]];
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs><radialGradient id={`${id}p`} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={r * 1.05}><stop offset="0" stopColor={deep(c, 0.34)} /><stop offset="0.45" stopColor={c} /><stop offset="1" stopColor={light(c, 0.42)} /></radialGradient></defs>
      {rings.map(([n, far, size, turn], k) => Array.from({ length: n }, (_, i) => { const a = turn + seed + (i / n) * Math.PI * 2, d = petal(a, r * far, r * size); return <g key={`${k}${i}`}><path d={`${d}Z`} fill={`url(#${id}p)`} stroke={line} strokeWidth={r * 0.045} /><path d={petal(a, r * (far - 0.035), r * size * 0.9)} fill="none" stroke={light(c, 0.72)} strokeWidth={r * 0.07} opacity="0.75" /></g>; }))}
      <circle cx={x} cy={y} r={r * 0.25} fill={deep(c, 0.12)} stroke={line} strokeWidth={r * 0.04} />
      <path d={through(Array.from({ length: 12 }, (_, i) => { const a = seed + i * 0.85, q = r * (0.22 - i * 0.017); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }))} fill="none" stroke={line} strokeWidth={r * 0.045} />
    </g>
  );
}
/** A leaf from [x, y] towards `turn` (degrees). */
const Leaf = ({ x, y, turn, long = 12, c = "#8db07c" }) => (
  <g transform={`translate(${f1(x)} ${f1(y)}) rotate(${f1(turn)}) scale(${long / 12})`}>
    <path d="M0 0C2.500 -4 8 -4.600 12 0 8 3.800 3 3.600 0 0Z" fill={c} stroke={deep(c, 0.5)} strokeWidth="0.6" strokeLinejoin="round" /><path d="M0 0C2.500 -4 8 -4.600 12 0Z" fill={light(c, 0.35)} opacity="0.7" /><path d="M0.500 0H10.500M3.500 0L5.500 -1.900M6 0L8 -1.700M4 0L6 1.700" fill="none" stroke={deep(c, 0.4)} strokeWidth="0.4" />
  </g>
);
const Bud = ({ x, y, turn, r = 3.600, c }) => <g transform={`translate(${x} ${y}) rotate(${turn})`}><path d={`M0 ${r}C${-r * 1.1} ${r * 0.6} ${-r} ${-r} 0 ${-r * 1.5}C${r} ${-r} ${r * 1.1} ${r * 0.6} 0 ${r}Z`} fill={c} stroke={deep(c, 0.45)} strokeWidth="0.55" /><path d={`M${-r * 0.3} ${r * 0.4}C${-r * 0.5} ${-r * 0.5} 0 ${-r} ${r * 0.3} ${-r * 0.9}`} fill="none" stroke={light(c, 0.7)} strokeWidth="0.8" strokeLinecap="round" /><path d={`M${-r * 0.8} ${r * 0.9}Q0 ${-r * 0.2} ${r * 0.8} ${r * 0.9}Q0 ${r * 1.7} ${-r * 0.8} ${r * 0.9}Z`} fill="#7ea36e" stroke="#46683d" strokeWidth="0.5" /></g>;

/** A panel let into the wood: a gold bead round it, shadow above, light below. */
const Panel = ({ d, id }) => (
  <g strokeLinejoin="round">
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f8dcd9" /><stop offset="0.2" stopColor="#fff4ef" /><stop offset="1" stopColor="#fffbf7" /></linearGradient></defs>
    <path d={d} fill="none" stroke={WOOD.deep} strokeWidth="6.400" opacity="0.4" transform="translate(0 0.800)" />
    <path d={d} fill={`url(#${id})`} stroke={EDGE} strokeWidth="4" /><path d={d} fill="none" stroke="url(#gold)" strokeWidth="2.800" /><path d={d} fill="none" stroke="#fff6da" strokeWidth="0.700" transform="translate(-.5 -.7)" opacity="0.9" />
  </g>
);

export function CaseDoor() {
  const next = chance(23), dots = Array.from({ length: 60 }, () => `M${f1(4 + next() * 120)} ${f1(4 + next() * 310)}v${f1(5 + next() * 22)}`).join("");
  return (
    <g>
      <defs>
        <Gold />
        <linearGradient id="wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={WOOD.shade} /><stop offset="0.09" stopColor={WOOD.base} /><stop offset="0.5" stopColor={WOOD.lit} /><stop offset="0.93" stopColor={WOOD.base} /><stop offset="1" stopColor={WOOD.shade} /></linearGradient>
        <radialGradient id="knob" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stopColor="#fffbe8" /><stop offset="0.35" stopColor="#f3cb84" /><stop offset="1" stopColor="#a5672f" /></radialGradient>
      </defs>
      <rect x="0.700" y="0.700" width="126.600" height="316.600" rx="2.500" fill="url(#wood)" stroke={WOOD.line} strokeWidth="1.200" />
      <path d={dots} stroke={WOOD.deep} strokeWidth="0.5" opacity="0.13" />
      <path d="M3.500 315V3.500H124.500" fill="none" stroke="#fff" strokeWidth="1.600" opacity="0.8" /><path d="M125.500 5V315.500H4" fill="none" stroke={WOOD.deep} strokeWidth="1.300" opacity="0.4" />
      <Panel id="p1" d="M15 152V72C15 40 37 20 64 20S113 40 113 72V152Z" /><Panel id="p2" d="M15 172H113V276C113 288 99 298 64 298S15 288 15 276Z" />
      {/* roses climbing in the upper panel, a small bunch in the lower one */}
      <path d="M58 144C62 124 70 116 63 100 58 88 66 76 65 62M63 122C52 118 44 110 42 98M64 106C76 102 84 94 86 82M65 74C70 62 74 54 82 48M62 80C54 72 48 64 48 54" fill="none" stroke="#5f8453" strokeWidth="1.500" strokeLinecap="round" />
      <path d="M58 144C62 124 70 116 63 100 58 88 66 76 65 62" fill="none" stroke="#a6c594" strokeWidth="0.500" strokeLinecap="round" transform="translate(-.4 0)" />
      {[[60, 134, 205, 13], [62, 130, -30, 14], [52, 118, 150, 11], [45, 108, 40, 10], [75, 102, 20, 12], [84, 92, 170, 10], [66, 88, -15, 12], [60, 76, 200, 12], [70, 66, -8, 11], [76, 54, -80, 10], [50, 64, 150, 10], [52, 72, 20, 9]].map(([x, y, turn, long], i) => <Leaf key={i} x={x} y={y} turn={turn} long={long} c={i % 3 ? "#8db07c" : "#74a07a"} />)}
      <Bud x={83} y={46} turn={28} c="#f3a2b2" /><Bud x={47} y={52} turn={-14} r={3.200} c="#ec7f98" />
      <Rose id="r1" x={64} y={62} r={13} c="#e9728e" seed={2} /><Rose id="r2" x={40} y={94} r={11} c="#f6b3be" seed={5} /><Rose id="r3" x={87} y={79} r={11.500} c="#f4a0b0" seed={8} />
      {[[63, 255, 95, 15], [58, 252, 150, 14], [70, 252, 30, 14], [46, 238, 190, 13], [82, 238, -12, 13], [56, 229, 232, 15], [73, 229, -54, 15], [65, 226, -92, 14]].map(([x, y, turn, long], i) => <Leaf key={i} x={x} y={y} turn={turn} long={long} c={i % 2 ? "#8db07c" : "#74a07a"} />)}
      <path d="M62 252C60 262 57 268 52 274M66 252C68 262 72 268 77 273" fill="none" stroke="#5f8453" strokeWidth="1.400" strokeLinecap="round" />
      <Rose id="r4" x={64} y={236} r={14.500} c="#ee8299" seed={11} /><Rose id="r5" x={47} y={246} r={9} c="#fad0d3" seed={13} /><Rose id="r6" x={82} y={246} r={9} c="#f7bcc5" seed={17} />
      <path d="M64 258C56 252 47 254 49 260 51 265 59 263 64 258ZM64 258C72 252 81 254 79 260 77 265 69 263 64 258Z" fill="#dc2f51" stroke="#8d1b38" strokeWidth="0.8" strokeLinejoin="round" /><path d="M52 257.500C55 256 59 256.500 62 257.500M76 257.500C73 256 69 256.500 66 257.500" fill="none" stroke="#ffb9c6" strokeWidth="0.900" strokeLinecap="round" /><circle cx="64" cy="258" r="2.500" fill="#c22a4a" stroke="#8d1b38" strokeWidth="0.700" />
      {/* hinges and the knob */}
      {[38, 270].map((y) => <g key={y}><rect x="0.500" y={y} width="6" height="18" rx="2" fill="url(#gold)" stroke={EDGE} strokeWidth="0.800" /><path d={`M1 ${y + 6}H6M1 ${y + 12}H6`} stroke={EDGE} strokeWidth="0.600" /></g>)}
      <path d="M110.500 151C117 148 121.500 153 121 162 121.500 171 117 176 110.500 173 113.500 166 113.500 158 110.500 151Z" fill="url(#gold)" stroke={EDGE} strokeWidth="0.800" transform="translate(1 0)" />
      <ellipse cx="118" cy="166" rx="7" ry="6.500" fill="#5b2a45" opacity="0.25" /><circle cx="117" cy="162" r="6.600" fill="url(#knob)" stroke={EDGE} strokeWidth="0.900" /><path d="M113 160.500C113.300 158.500 114.800 157.300 116.500 157.200" fill="none" stroke="#fff" strokeWidth="1.500" strokeLinecap="round" />
    </g>
  );
}

export function Case() {
  const flutes = (x) => <g>{[0, 4.500].map((dx) => <g key={dx}><path d={`M${x + dx} 66V360`} stroke={WOOD.deep} strokeWidth="1.500" opacity="0.45" strokeLinecap="round" /><path d={`M${x + dx + 1.100} 66V360`} stroke="#fff" strokeWidth="0.800" opacity="0.9" strokeLinecap="round" /></g>)}</g>;
  const foot = (way) => <g transform={way > 0 ? undefined : "translate(340 0) scale(-1 1)"}><path d="M34 378H76C75 386 66 386 62 391 59 395 60 399 54 399H47C41 399 41 394 44 390 38 389 34 385 34 378Z" fill="url(#side)" stroke={WOOD.line} strokeWidth="1.300" strokeLinejoin="round" /><path d="M47 397C44 394 48 391 52 390 58 388 62 384 70 382" fill="none" stroke="url(#gold)" strokeWidth="1.800" strokeLinecap="round" /></g>;
  return (
    <g>
      <defs>
        <Gold /><Gold id="gold2" x2={1} y2={0} />
        <linearGradient id="side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={WOOD.shade} /><stop offset="0.05" stopColor={WOOD.lit} /><stop offset="0.5" stopColor={WOOD.base} /><stop offset="0.95" stopColor={WOOD.lit} /><stop offset="1" stopColor={WOOD.shade} /></linearGradient>
        <linearGradient id="top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffdfa" /><stop offset="0.7" stopColor={WOOD.base} /><stop offset="1" stopColor={WOOD.shade} /></linearGradient>
        <radialGradient id="in" gradientUnits="userSpaceOnUse" cx="170" cy="70" r="310"><stop offset="0" stopColor="#ffdfc9" /><stop offset="0.35" stopColor="#d98f99" /><stop offset="1" stopColor="#7c3a52" /></radialGradient>
      </defs>
      {foot(1)}{foot(-1)}
      <path d="M30 46H310V378A6 6 0 0 1 304 384H36A6 6 0 0 1 30 378Z" fill="url(#side)" stroke={WOOD.line} strokeWidth="1.300" />
      {flutes(33.500)}{flutes(301)}
      <path d="M31 374H309" stroke="url(#gold)" strokeWidth="2.400" /><path d="M31 375.800H309" stroke={EDGE} strokeWidth="0.700" opacity="0.7" />
      {/* what's behind the doors: quilted silk, lit from above */}
      <rect x="42" y="54" width="256" height="318" rx="3" fill="url(#in)" stroke={EDGE} strokeWidth="1.200" />
      <path d={Array.from({ length: 22 }, (_, i) => `M${42 + i * 26 - 160} 372L${42 + i * 26} 54M${42 + i * 26} 372L${42 + i * 26 - 160} 54`).join("")} stroke="#7c3a52" strokeWidth="0.700" opacity="0.22" clipPath="url(#within)" />
      <clipPath id="within"><rect x="43" y="55" width="254" height="316" /></clipPath>
      <path d="M43 55H297V66C240 60 100 60 43 66Z" fill="#4e1f36" opacity="0.35" />
      {/* the crown */}
      <path d="M14 52V44C14 40 18 39 24 38.500 62 36 92 30 114 16.500 130 6.500 148 1.500 170 1.500S210 6.500 226 16.500C248 30 278 36 316 38.500 322 39 326 40 326 44V52Z" fill="url(#top)" stroke={WOOD.line} strokeWidth="1.300" strokeLinejoin="round" />
      <path d="M20 43C64 40 98 34 120 20 134 11 150 7 170 7S206 11 220 20C242 34 276 40 320 43" fill="none" stroke={EDGE} strokeWidth="2.800" strokeLinecap="round" /><path d="M20 43C64 40 98 34 120 20 134 11 150 7 170 7S206 11 220 20C242 34 276 40 320 43" fill="none" stroke="url(#gold2)" strokeWidth="1.800" strokeLinecap="round" />
      <path d="M14 48.500H326" stroke="url(#gold)" strokeWidth="3" /><path d="M14 50.500H326" stroke={EDGE} strokeWidth="0.800" opacity="0.6" />
      {[[138, 34, 200, 12], [146, 28, 230, 11], [202, 34, -20, 12], [194, 28, -50, 11], [126, 38, 185, 12], [214, 38, -5, 12], [152, 40, 170, 11], [188, 40, 10, 11]].map(([x, y, turn, long], i) => <Leaf key={i} x={x} y={y} turn={turn} long={long} c={i % 2 ? "#9dbd8a" : "#7fa883"} />)}
      <Rose id="c1" x={145} y={35} r={9} c="#f4a0b0" seed={3} /><Rose id="c2" x={195} y={35} r={9} c="#f4a0b0" seed={7} /><Bud x={126} y={39} turn={-70} r={3} c="#ec7f98" /><Bud x={214} y={39} turn={70} r={3} c="#ec7f98" />
      <path d="M170 46C157.500 37.500 151.500 31 151.500 24 151.500 18.300 155.800 14.200 161 14.200 164.900 14.200 168.300 16.400 170 19.800 171.700 16.400 175.100 14.200 179 14.200 184.200 14.200 188.500 18.300 188.500 24 188.500 31 182.500 37.500 170 46Z" fill="url(#gold)" stroke={EDGE} strokeWidth="1" strokeLinejoin="round" />
      <path d="M170 41.500C160.500 34.800 155.500 29.500 155.500 24 155.500 20.500 158 18 161.200 18 165 18 168 20.800 170 25 172 20.800 175 18 178.800 18 182 18 184.500 20.500 184.500 24 184.500 29.500 179.500 34.800 170 41.500Z" fill="#dc2f51" stroke="#8d1b38" strokeWidth="0.700" /><path d="M158.300 25C157.900 22.500 159.300 20.600 161.500 20.500" fill="none" stroke="#ffc9d3" strokeWidth="1.700" strokeLinecap="round" /><path d="M170 41.500C177 36.500 182 32 184 27 180 32 175 35.500 168.500 37.500Z" fill="#a01c3d" opacity="0.6" />
    </g>
  );
}

/** Silk ribbon round both knobs, tied in a bow. */
export function CaseTie() {
  const c = "#dc2f51", dark = "#8d1b38", lit = "#f58ba0";
  const loop = (way) => (
    <g transform={way > 0 ? undefined : "translate(340 0) scale(-1 1)"}>
      <path d="M170 224C160 206 138 196 129 207 122 217 132 234 148 234 158 234 165 230 170 224Z" fill={c} stroke={dark} strokeWidth="1" strokeLinejoin="round" />
      <path d="M170 224C158 215 143 209 135 214 132 219 138 226 148 227 158 228 165 227 170 224Z" fill="#a51d3f" /><path d="M132 209C139 202 154 208 163 217" fill="none" stroke={lit} strokeWidth="2.400" strokeLinecap="round" opacity="0.85" /><path d="M165 223C157 219 150 217 143 217M165 225C157 225 151 224.500 146 222.500" fill="none" stroke={dark} strokeWidth="0.700" opacity="0.6" strokeLinecap="round" />
    </g>
  );
  return (
    <g>
      <path d="M156 216C160 207 180 207 184 216M156 216C158 222 182 222 184 216" fill="none" stroke={dark} strokeWidth="5" strokeLinecap="round" /><path d="M156 216C160 207 180 207 184 216M156 216C158 222 182 222 184 216" fill="none" stroke={c} strokeWidth="3.600" strokeLinecap="round" />
      <path d="M167 226C163 242 152 252 148 270L156.500 266 162 272C165 254 172 244 173 228Z" fill={c} stroke={dark} strokeWidth="1" strokeLinejoin="round" /><path d="M173 226C177 240 189 249 191 264L183.500 262 178 268C176 252 168 243 167 228Z" fill="#cc2747" stroke={dark} strokeWidth="1" strokeLinejoin="round" />
      <path d="M167.500 232C164 244 155 254 152 265" fill="none" stroke={lit} strokeWidth="1.800" strokeLinecap="round" opacity="0.8" /><path d="M175 233C179 243 186 250 188 259" fill="none" stroke={lit} strokeWidth="1.500" strokeLinecap="round" opacity="0.7" />
      {loop(1)}{loop(-1)}
      <path d="M163.500 219C166 216.500 174 216.500 176.500 219 178.500 222 178.500 227 176.500 229.500 174 231.500 166 231.500 163.500 229.500 161.500 227 161.500 222 163.500 219Z" fill="#e4405f" stroke={dark} strokeWidth="1" /><path d="M166 220.500C168 219.300 171 219.200 173 219.800" fill="none" stroke="#ffc9d3" strokeWidth="1.700" strokeLinecap="round" /><path d="M167.500 223V228M171.500 222.500V228.500" stroke={dark} strokeWidth="0.700" opacity="0.6" strokeLinecap="round" />
    </g>
  );
}
