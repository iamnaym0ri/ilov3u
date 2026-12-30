// The little things in the drawers and on the shelves, 64 by 64: a sprig, a cosmos, a toadstool, a potion, a notebook, a cup of tea,
// a mortar, a paper lantern. Each of its own stuff (leaf, glass, leather, porcelain, stone), one light from above left. Art for paint.jsx.
import { Fall, GOLD, Glint, HEART, Metal, Round, dice, n } from "./charms.jsx";

const Floor = ({ x = 32, y = 59, w = 19 }) => <><ellipse cx={x} cy={y} rx={w} ry="2.600" fill="#3a1c30" opacity=".16" /><ellipse cx={x} cy={y} rx={w * 0.75} ry="1.700" fill="#3a1c30" opacity=".16" /></>;
const Across = ({ id, stops }) => <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">{stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>;

function Leaf() {
  const One = ({ x, y, turn, s, k }) => (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <path d="M0 0C-8.500 -2 -12.500 -9.500 -9.500 -18.500C-1.500 -17 4 -9 0 0Z" fill={`url(#l${k})`} stroke="#1f5238" strokeWidth=".9" strokeLinejoin="round" />
      <path d="M0 0C-3 -5.500 -6 -11 -9 -17.500" stroke="#d9f3c4" strokeWidth=".9" fill="none" strokeLinecap="round" /><path d="M-2.200 -4.500L-7.200 -5.500M-4 -8L-9.300 -10M-6 -12L-9.800 -14M-2.200 -4.500L-.8 -9M-4 -8L-2.200 -13M-6 -12L-5.500 -15.500" stroke="#d9f3c4" strokeWidth=".5" strokeOpacity=".8" fill="none" strokeLinecap="round" />
      <path d="M-8.500 -8C-9.800 -12 -9.500 -15.500 -9 -17.500" stroke="#fff" strokeWidth=".9" strokeOpacity=".5" fill="none" strokeLinecap="round" />
    </g>
  );
  return (
    <>
      <defs><Fall id="l0" stops={[[0, "#b9e6a4"], [0.5, "#74bd78"], [1, "#3d8a57"]]} /><Fall id="l1" stops={[[0, "#93d08e"], [0.5, "#55a267"], [1, "#2b7049"]]} /></defs>
      <Floor w={11} />
      <path d="M29.500 59C29.500 44 32 30 37 16.500L38.200 17C34.500 31 32.800 45 33 59Z" fill="#4c8a5c" stroke="#1f5238" strokeWidth=".8" />
      <One x={31} y={48} turn={-38} s={1.180} k={0} /><One x={32} y={45} turn={74} s={1.180} k={1} /><One x={32.600} y={33} turn={-32} s={1.080} k={0} /><One x={33.600} y={30} turn={76} s={1.060} k={1} /><One x={37} y={20.500} turn={24} s={0.900} k={0} />
      <path d="M26 50.500L36.500 52.500" stroke="#d62c4e" strokeWidth="3" strokeLinecap="round" /><path d="M26 49.800L36.500 51.800" stroke="#ff9dad" strokeWidth=".9" strokeLinecap="round" /><path d="M31 51.500C26 54.500 22.500 53.500 24 56.500M31 51.500C33 55 36 55 36 58" stroke="#d62c4e" strokeWidth="1.400" fill="none" strokeLinecap="round" />
    </>
  );
}
function Flower() {
  const petal = "M0 -3C-3.400 -7 -9.400 -12 -8.200 -19.600C-6.600 -21.800 -3.600 -20 -2.400 -18.200C-1.400 -20.600 1.600 -22 3.200 -19.400C5 -21 8 -20.400 8.400 -17.600C8.800 -11.600 3 -7 0 -3Z", r = dice(7);
  return (
    <>
      <defs><linearGradient id="p" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-2" y2="-21"><stop offset="0" stopColor="#c43d6d" /><stop offset=".4" stopColor="#ef86a8" /><stop offset=".85" stopColor="#ffc6d6" /><stop offset="1" stopColor="#ffe3ea" /></linearGradient><Round id="c" stops={[[0, "#ffe89a"], [0.6, "#f5b93c"], [1, "#b8741a"]]} /></defs>
      <Floor y={57} w={15} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <g key={i} transform={`translate(32 31) rotate(${i * 45 + (i % 2) * 4}) scale(${i % 2 ? 1.160 : 1.220})`}>
          <path d={petal} fill="#8e2850" opacity=".22" transform="translate(.7 1)" /><path d={petal} fill="url(#p)" stroke="#a83763" strokeWidth=".75" strokeLinejoin="round" />
          <path d="M-1.800 -7C-4 -11 -5 -14 -5 -17.500M0 -6V-17.800M1.800 -7C4 -11 5.400 -14 5.600 -17.500" stroke="#c2527c" strokeWidth=".6" strokeOpacity=".6" fill="none" strokeLinecap="round" /><path d="M-6.500 -14.500C-7.300 -17 -7 -18.500 -6.300 -19.500" stroke="#fff" strokeWidth=".9" strokeOpacity=".8" fill="none" strokeLinecap="round" />
        </g>
      ))}
      <circle cx="32" cy="31" r="7.300" fill="url(#c)" stroke="#8a5212" strokeWidth=".9" />
      {Array.from({ length: 30 }, (_, i) => { const a = i * 2.400, d = Math.sqrt(i) * 1.180; return <circle key={i} cx={n(32 + Math.cos(a) * d)} cy={n(31 + Math.sin(a) * d)} r={i > 20 ? 0.85 : 0.65} fill={i > 20 ? "#7d420f" : r() > 0.5 ? "#fff0b0" : "#c77f1b"} />; })}
    </>
  );
}
function Mushroom() {
  const cap = "M6.600 35.400C6 19 17 7.400 32 7.400S58 19 57.400 35.400C57.200 38.400 54 39.600 51 38.400C38.600 33.800 25.400 33.800 13 38.400C10 39.600 6.800 38.400 6.600 35.400Z";
  return (
    <>
      <defs><Round id="c" cx={0.34} cy={0.2} r={0.95} stops={[[0, "#ff9a9f"], [0.3, "#ea4b62"], [0.72, "#bd2445"], [1, "#7d1230"]]} /><Across id="s" stops={[[0, "#d9bd9c"], [0.3, "#fff9ee"], [0.6, "#f7e6cd"], [1, "#bd9a78"]]} /><clipPath id="k"><path d={cap} /></clipPath></defs>
      <Floor w={16} />
      <path d="M25.500 34C25 43 24 49 21.500 55.400C27.500 59.400 37 59.400 42.900 55.400C40.400 49 39 43 38.600 34Z" fill="url(#s)" stroke="#7a5238" strokeWidth="1.100" strokeLinejoin="round" />
      {[27.500, 30, 33, 35.800].map((x, i) => <path key={x} d={`M${x} 45C${x} 49 ${x + (i - 1.500) * 0.9} 53 ${x + (i - 1.500) * 1.500} 56`} stroke="#b8936f" strokeWidth=".7" strokeOpacity=".7" fill="none" />)}
      <path d="M23 40.500C28 37.800 36 37.800 41 40.500C41.500 43 39 44.500 37.500 43.300C36.300 45.200 33.500 45 32 43.600C30.500 45 27.700 45.200 26.500 43.300C25 44.500 22.500 43 23 40.500Z" fill="#fff6e6" stroke="#a37d5c" strokeWidth=".9" strokeLinejoin="round" />
      <path d="M12 38C24 33 40 33 52 38C46 41.500 18 41.500 12 38Z" fill="#f3d9bb" stroke="#7a5238" strokeWidth=".8" />{Array.from({ length: 15 }, (_, i) => <path key={i} d={`M${n(32 + (i - 7) * 1.300)} 35.500L${n(32 + (i - 7) * 2.500)} 39.800`} stroke="#b8936f" strokeWidth=".55" />)}
      <path d={cap} fill="url(#c)" stroke="#6b0f2a" strokeWidth="1.200" strokeLinejoin="round" />
      <g clipPath="url(#k)">
        {[[32, 16.500, 4.300, 3.600], [45.500, 26, 3.800, 3.700], [19.500, 28, 3.700, 3.600], [31, 29, 2.700, 2.200], [44, 13.500, 2.200, 1.700], [54, 33, 2.300, 2.800], [9.500, 32.500, 1.900, 2.600], [21, 15.500, 1.900, 1.600]].map(([x, y, a, b]) => <g key={x}><ellipse cx={x + 0.5} cy={y + 1} rx={a} ry={b} fill="#5f0c22" opacity=".4" /><ellipse cx={x} cy={y} rx={a} ry={b} fill="#fff4e6" stroke="#e0b9a0" strokeWidth=".5" /><ellipse cx={x - a * 0.25} cy={y - b * 0.3} rx={a * 0.45} ry={b * 0.35} fill="#fff" /></g>)}
        <path d="M7 36C18 30.500 46 30.500 57 36V41H7Z" fill="#5f0c22" opacity=".25" /><path d="M11 27C12.500 20 17 14 24 11.500" stroke="#fff" strokeWidth="2.600" strokeOpacity=".75" fill="none" strokeLinecap="round" />
      </g>
    </>
  );
}
function Bottle() {
  const body = "M25.500 17.500H38.500V25.300C45.900 28.700 50.500 35.300 50.500 42.700C50.500 52.300 43.100 57.300 32 57.300S13.500 52.300 13.500 42.700C13.500 35.300 18.100 28.700 25.500 25.300Z";
  return (
    <>
      <defs><Round id="g" cx={0.36} cy={0.4} r={0.8} stops={[[0, "#ffffff"], [0.6, "#eaecff"], [1, "#b7bdea"]]} /><Round id="l" cx={0.4} cy={0.35} r={0.85} stops={[[0, "#dccbff"], [0.45, "#a688ee"], [1, "#5b3cb0"]]} /><Across id="k" stops={[[0, "#8a5a33"], [0.25, "#ecc28d"], [0.6, "#c08a55"], [1, "#7a4a26"]]} /><Metal id="m" /><clipPath id="b"><path d={body} /></clipPath></defs>
      <Floor />
      <path d={body} fill="url(#g)" />
      <g clipPath="url(#b)"><path d="M12 40.400C18 37.500 22 42 27.600 40.600S36 37.600 40 39.800S48 41 52 39.800V60H12Z" fill="url(#l)" /><path d="M12 40.400C18 37.500 22 42 27.600 40.600S36 37.600 40 39.800S48 41 52 39.800" stroke="#f1e8ff" strokeWidth="1.300" fill="none" />
        {[[24, 47, 1.500], [38, 45, 1.900], [31, 52, 1.300], [43, 51, 1.200], [35, 48.500, 0.8], [20, 44, 0.9]].map(([x, y, r]) => <g key={x}><circle cx={x} cy={y} r={r} fill="#fff" opacity=".45" /><circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.4} fill="#fff" /></g>)}<Glint x={28} y={46} r={2.600} o={0.9} /><Glint x={40} y={53} r={2} o={0.8} />
        <path d="M46 36C49 42 48 50 42 54" stroke="#fff" strokeWidth="1.700" strokeOpacity=".55" fill="none" strokeLinecap="round" /></g>
      <path d={body} fill="none" stroke="#43357f" strokeWidth="1.300" strokeLinejoin="round" />
      <path d="M17 41C17.500 35.500 20.500 31.500 25 29.300C22.500 32.500 21 36.500 20.800 41C20.600 43.500 17 43.500 17 41Z" fill="#fff" opacity=".95" />
      <path d="M24 19.300H40" stroke="#43357f" strokeWidth="4.200" strokeLinecap="round" /><path d="M24 19.300H40" stroke="#e4e8ff" strokeWidth="2.300" strokeLinecap="round" />
      <path d="M24.500 10.500Q32 8.700 39.500 10.500L38.700 17.600Q32 19 25.300 17.600Z" fill="url(#k)" stroke="#5a3216" strokeWidth="1.100" strokeLinejoin="round" /><path d="M27.500 13h2.500M33 12.200h3M30.500 15.500h2.500" stroke="#6d4122" strokeWidth=".9" strokeLinecap="round" />
      <path d="M25 24.500C29 26 35 26 39 24.500" stroke="url(#m)" strokeWidth="1.700" fill="none" /><g transform="translate(35.500 22.500) scale(.085)"><path d={HEART} fill="#e8315a" stroke={GOLD.deep} strokeWidth="9" /></g>
    </>
  );
}
function Notebook() {
  return (
    <>
      <defs><Fall id="b" stops={[[0, "#8fb9ea"], [0.45, "#4f84c4"], [1, "#2b558f"]]} /><Metal id="g" /><Round id="h" stops={[[0, "#fffbe2"], [0.5, "#f3bd45"], [1, "#a86a14"]]} /></defs>
      <Floor w={18} y={60.500} />
      <path d="M15 53.800C15 51 17 49.500 19.500 49.500H51.500V57.500H19C16.600 57.500 15 56 15 53.800Z" fill="#fff8ea" stroke="#1d3d6c" strokeWidth="1.100" />{[51.500, 53.300, 55].map((y) => <path key={y} d={`M17 ${y}H51`} stroke="#d0bb94" strokeWidth=".6" />)}
      <path d="M14.500 11.500C14.500 8.700 16.700 6.800 19.500 6.800H51.500V50H19.500C17 50 14.500 51.500 14.500 54Z" fill="url(#b)" stroke="#1d3d6c" strokeWidth="1.200" strokeLinejoin="round" />
      <path d="M21.500 7.200V49.700" stroke="#1d3d6c" strokeWidth="1.100" strokeOpacity=".7" /><path d="M23 7.200V49.700" stroke="#c5dcf7" strokeWidth=".7" strokeOpacity=".7" /><path d="M16.500 12C16.500 10 17.500 8.800 19.300 8.800" stroke="#fff" strokeWidth="1.300" strokeOpacity=".8" fill="none" strokeLinecap="round" />
      <path d="M26 10H48.500V46.500H26Z" fill="none" stroke="url(#g)" strokeWidth="1.200" /><path d="M26 14C28.500 14 30 12.500 30 10M48.500 14C46 14 44.500 12.500 44.500 10M26 42.500C28.500 42.500 30 44 30 46.500M48.500 42.500C46 42.500 44.500 44 44.500 46.500" fill="none" stroke="url(#g)" strokeWidth=".9" />
      <g transform="translate(28 18.500) scale(.185)"><path d={HEART} fill="#1d3d6c" opacity=".5" transform="translate(4 8)" /><path d={HEART} fill="url(#h)" stroke={GOLD.deep} strokeWidth="5" /></g>
      <path d="M31 39.500H43.500M33.500 42H41" stroke={GOLD.pale} strokeWidth=".9" strokeLinecap="round" />
      <path d="M40.500 49.500V60.500L37.500 58L34.500 60.500V49.500Z" fill="#d62c4e" stroke="#6b0f2a" strokeWidth=".9" strokeLinejoin="round" /><path d="M36 51V57" stroke="#ff9dad" strokeWidth=".9" />
    </>
  );
}
function Cup() {
  const grip = "M45.500 28.500C53.500 26 58 30.500 56.500 36.500C55.100 42.100 49 45 42 44", body = "M9 24.500H47.500C48 33.500 46.500 41.500 41.700 47C39.100 50 34.500 51.600 28.300 51.600S17.400 50 14.800 47C10 41.500 8.500 33.500 9 24.500Z";
  return (
    <>
      <defs><Across id="w" stops={[[0, "#f0a57c"], [0.2, "#ffd9bd"], [0.5, "#f8b48b"], [0.82, "#d97f52"], [1, "#b75b32"]]} /><Metal id="g" x1={0} y1={0} x2={1} y2={0.1} /><Round id="t" cx={0.4} cy={0.3} r={0.8} stops={[[0, "#c97b45"], [0.6, "#93491f"], [1, "#5e2812"]]} /><clipPath id="b"><path d={body} /></clipPath></defs>
      <ellipse cx="29" cy="57.500" rx="25" ry="3.200" fill="#3a1c30" opacity=".16" />
      <ellipse cx="28.500" cy="54" rx="24" ry="4.600" fill="#c96f44" stroke="#7a3518" strokeWidth="1" /><ellipse cx="28.500" cy="52.700" rx="24" ry="4.600" fill="#ffd0ae" stroke="#7a3518" strokeWidth="1" /><ellipse cx="28.500" cy="52.700" rx="22" ry="3.700" fill="none" stroke="url(#g)" strokeWidth=".9" /><ellipse cx="28.500" cy="52.300" rx="12" ry="1.900" fill="#a8522c" opacity=".4" />
      <path d={grip} fill="none" stroke="#7a3518" strokeWidth="5" strokeLinecap="round" /><path d={grip} fill="none" stroke="#f3aa80" strokeWidth="3.200" strokeLinecap="round" /><path d="M46.500 27.300C52.500 25.800 56 29 55.300 33.500" fill="none" stroke="#ffe5d0" strokeWidth="1" strokeLinecap="round" />
      <path d={body} fill="url(#w)" stroke="#7a3518" strokeWidth="1.200" strokeLinejoin="round" />
      <g clipPath="url(#b)">
        <path d="M14 38C19 33.500 24 41 29 37S38 33 44 37" stroke="#3f8a5b" strokeWidth="1" fill="none" />{[[19, 36.500, 20], [36, 35.700, -20], [24.500, 39, 170], [41, 36, 40]].map(([x, y, a]) => <path key={x} d="M0 0C2 -2.500 5 -2.500 6 0C4 1.600 1.600 1.400 0 0Z" fill="#6cb582" stroke="#25633f" strokeWidth=".4" transform={`translate(${x} ${y}) rotate(${a})`} />)}
        {[[29, 36.500, 1], [16, 37.500, 0.6], [42, 40, 0.55]].map(([x, y, s]) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cy="-3" r="2.600" fill="#fff3f0" stroke="#c9506f" strokeWidth=".5" transform={`rotate(${a})`} />)}<circle r="1.700" fill="#f5b93c" /></g>)}
        <path d="M13 29C13.300 36 15 42 18.500 46" stroke="#fff" strokeWidth="2.400" strokeOpacity=".7" fill="none" strokeLinecap="round" />
      </g>
      <ellipse cx="28.300" cy="24.800" rx="19.300" ry="5.200" fill="#ffe0c8" stroke="#7a3518" strokeWidth="1.100" /><ellipse cx="28.300" cy="24.800" rx="18.200" ry="4.500" fill="none" stroke="url(#g)" strokeWidth="1.200" /><ellipse cx="28.300" cy="25.600" rx="16.300" ry="3.600" fill="url(#t)" /><path d="M16 24.800C20 23.300 26 23 31 23.300" stroke="#ffd2a3" strokeWidth=".9" strokeOpacity=".8" fill="none" strokeLinecap="round" />
      {["M22 17.500C18.500 14 25 11.500 21.500 7", "M32 17.500C28.500 14 35 11 31.500 5.500"].map((d) => <g key={d}><path d={d} stroke="#a58a90" strokeOpacity=".35" strokeWidth="3.600" fill="none" strokeLinecap="round" /><path d={d} stroke="#fff" strokeOpacity=".95" strokeWidth="1.700" fill="none" strokeLinecap="round" /></g>)}
    </>
  );
}
function Mortar() {
  const r = dice(13), bowl = "M11 30.500H53C53 41 48.600 48.500 41.500 51L44 57.500H20L22.500 51C15.400 48.500 11 41 11 30.500Z";
  return (
    <>
      <defs><Across id="s" stops={[[0, "#7d979d"], [0.2, "#dfecee"], [0.45, "#a9c0c5"], [0.8, "#6f8b92"], [1, "#4b666e"]]} /><Across id="w" stops={[[0, "#a86f42"], [0.4, "#f6d9b2"], [1, "#b07a47"]]} /><clipPath id="b"><path d={bowl} /></clipPath></defs>
      <Floor w={18} y={59.500} />
      <g transform="rotate(30 42 26)"><path d="M38.500 30L39.500 7C39.700 2 46.300 2 46.500 7L47.500 30Z" fill="url(#w)" stroke="#5a3216" strokeWidth="1.100" strokeLinejoin="round" /><path d="M39.300 11.500H46.700" stroke="#5a3216" strokeWidth=".8" strokeOpacity=".6" /><path d="M41.300 14L41 28" stroke="#fff4dd" strokeWidth="1.100" strokeLinecap="round" /></g>
      {[[24, 27, -34], [29, 26, 6], [20, 28, -62]].map(([x, y, a]) => <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}><path d="M0 3C-5 -2 -5 -9 0 -14C5 -9 5 -2 0 3Z" fill="#7cc17c" stroke="#25633f" strokeWidth=".8" /><path d="M0 2V-11" stroke="#d9f3c4" strokeWidth=".7" /></g>)}
      <path d={bowl} fill="url(#s)" stroke="#2f4a52" strokeWidth="1.200" strokeLinejoin="round" />
      <g clipPath="url(#b)">{Array.from({ length: 46 }, (_, i) => <circle key={i} cx={n(10 + r() * 44)} cy={n(33 + r() * 25)} r={n(0.35 + r() * 0.5)} fill={r() > 0.5 ? "#3f5e66" : "#f3fbfc"} opacity=".55" />)}<path d="M11 33C22 38 42 38 53 33V30H11Z" fill="#2f4a52" opacity=".3" /><path d="M22 51.500C28 53.200 36 53.200 42 51.500" stroke="#2f4a52" strokeWidth="1.100" strokeOpacity=".7" fill="none" /></g>
      <path d="M8.500 26.500H55.500C57.300 26.500 58.300 28 57.800 29.600L57.200 31.500C56.800 32.700 55.900 33.400 54.600 33.400H9.400C8.100 33.400 7.200 32.700 6.800 31.500L6.200 29.600C5.700 28 6.700 26.500 8.500 26.500Z" fill="url(#s)" stroke="#2f4a52" strokeWidth="1.200" /><path d="M9 28.500H34" stroke="#fff" strokeWidth="1.300" strokeOpacity=".9" strokeLinecap="round" />
      <path d="M17 37C18.500 42 20.500 45.500 24 48" stroke="#fff" strokeWidth="2" strokeOpacity=".6" fill="none" strokeLinecap="round" />
    </>
  );
}
function PaperLantern() {
  const body = "M32 13C47 13 54 21 54 31.500S47 50 32 50S10 42 10 31.500S17 13 32 13Z";
  return (
    <>
      <defs><Round id="p" cx={0.5} cy={0.58} r={0.62} stops={[[0, "#ffffff"], [0.25, "#fff3bd"], [0.62, "#ffcb62"], [0.92, "#e8922f"], [1, "#b8651f"]]} /><Across id="w" stops={[[0, "#6b0f2a"], [0.3, "#f0627c"], [0.55, "#d62c4e"], [1, "#6b0f2a"]]} /><clipPath id="b"><path d={body} /></clipPath></defs>
      <circle cx="32" cy="32" r="27" fill="#ffd45c" opacity=".16" />
      <path d="M32 2.500V9M27 10C27.500 6 29.500 4.500 32 4.500S36.500 6 37 10" stroke="#7a4a12" strokeWidth="1.200" fill="none" strokeLinecap="round" />
      <path d={body} fill="url(#p)" />
      <g clipPath="url(#b)">
        <path d="M8 42C16 41 21 37 24 31" stroke="#b8451f" strokeWidth=".9" strokeOpacity=".7" fill="none" />{[[20, 28, 1], [15, 38, 0.7], [44, 24, 0.8], [47, 40, 0.65]].map(([x, y, s]) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`} opacity=".8">{[0, 72, 144, 216, 288].map((a) => <path key={a} d="M0 -.6C-3.400 -2.400 -3.800 -6.200 -1.500 -7.600L0 -6.400L1.500 -7.600C3.800 -6.200 3.400 -2.400 0 -.6Z" fill="#e0572f" transform={`rotate(${a})`} />)}<circle r="1.300" fill="#fff0c0" /></g>)}
        {[[18, 14], [23, 18.500], [28, 21], [33, 22], [38, 21], [43, 18], [47.500, 12]].map(([y, w]) => <g key={y}><path d={`M${32 - w} ${y}Q32 ${y + 4.500} ${32 + w} ${y}`} stroke="#a9561a" strokeWidth=".7" strokeOpacity=".6" fill="none" /><path d={`M${32 - w} ${y + 1}Q32 ${y + 5.500} ${32 + w} ${y + 1}`} stroke="#fffbe6" strokeWidth=".7" strokeOpacity=".6" fill="none" /></g>)}
        <path d="M14.500 30C15.500 24 19 19 25 16.500C20.500 21.500 18 27 17.700 34C15.800 35.500 13.800 34 14.500 30Z" fill="#fff" opacity=".65" />
      </g>
      <path d={body} fill="none" stroke="#8a4212" strokeWidth="1.200" />
      <path d="M24.500 9H39.500L41 14.800H23Z" fill="url(#w)" stroke="#560a20" strokeWidth="1" strokeLinejoin="round" /><path d="M23 48.600H41L39.500 54.200H24.500Z" fill="url(#w)" stroke="#560a20" strokeWidth="1" strokeLinejoin="round" /><path d="M23.800 13H40.200M23.800 50.200H40.200" stroke={GOLD.pale} strokeWidth=".9" />
      <circle cx="32" cy="56" r="1.500" fill={GOLD.mid} stroke={GOLD.deep} strokeWidth=".5" /><path d="M30.300 57.300H33.700L34.700 63.500H29.300Z" fill="#e23c5b" stroke="#6b0f2a" strokeWidth=".7" strokeLinejoin="round" /><path d="M31 58.500V63M33 58.500V63" stroke="#6b0f2a" strokeWidth=".4" />
    </>
  );
}
export const TRINKETS = { leaf: Leaf, flower: Flower, mushroom: Mushroom, bottle: Bottle, scroll: Notebook, cup: Cup, mortar: Mortar, lantern: PaperLantern };
export const Trinket = ({ kind }) => { const Art = TRINKETS[kind]; return <Art />; };
