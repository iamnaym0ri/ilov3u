// The little drawer's stickers: kitten, sprig, ballet shoes, bow, paintbrush, star, bottle, mirror, cake. Art for paint.jsx, 100 by 100;
// their white edge comes from cut.jsx. By name, as the catalogue calls them (server/content/stickers.js).
import { Fall, GOLD, Glint, HEART, Metal, Pearl, Round, dice, n } from "../../world/play/games/_solo/charms.jsx";
import { BowArt } from "../../world/play/games/luck/fortune/stall.jsx";
import { At, Eyes } from "./bits.jsx";
import { Plain } from "./cut.jsx";
import { StarArt } from "../../world/play/games/luck/cups/porcelain.jsx";
import { TRINKETS } from "../../world/play/games/_solo/trinkets.jsx";


function Kitten() {
  const line = "#8d5a4c", head = "M22 41C19.500 30 19.500 17 22 9.500C23 6.500 26 6 28.200 7.900L39.500 17.500C46 15.600 54 15.600 60.500 17.500L71.800 7.900C74 6 77 6.500 78 9.500C80.500 17 80.500 30 78 41C81.500 46 82 51.500 79.500 56C74 66 62.500 70 50 70S26 66 20.500 56C18 51.500 18.500 46 22 41Z";
  const body = "M35 62C26 68 23.500 80 26 89C27 92.500 31 93.500 36 93.500H65C70 93.500 73 92.500 74 89C76.500 80 74 68 65 62Z", tail = "M70 90C85 93 94.500 82 91 68.500C89.500 62.500 82.500 63 82.500 69C83 76.500 79 81 70 80.500Z";
  return (
    <>
      <defs>
        <Round id="fur" cx={0.36} cy={0.24} r={0.9} stops={[[0, "#ffffff"], [0.5, "#fff8f0"], [0.82, "#f7dfcd"], [1, "#e6bda8"]]} /><Round id="orange" cx={0.3} cy={0.2} r={1} stops={[[0, "#ffd093"], [0.5, "#f7a454"], [1, "#d8762f"]]} /><Round id="dark" cx={0.4} cy={0.2} r={1} stops={[[0, "#94768a"], [0.5, "#66495d"], [1, "#442d40"]]} />
        <Fall id="ribbon" x1={0} x2={1} y2={0.2} stops={[[0, "#f97a8e"], [0.4, "#e23c5b"], [1, "#a8193c"]]} /><Metal id="gold" /><clipPath id="h"><path d={head} /></clipPath><clipPath id="b"><path d={body} /></clipPath><clipPath id="t"><path d={tail} /></clipPath>
      </defs>
      <path d={tail} fill="url(#orange)" stroke="#9a4d1c" strokeWidth="1.500" strokeLinejoin="round" /><g clipPath="url(#t)"><path d="M93 74L80 73M91 84L82 78M80 93L77 80" stroke="#b9581d" strokeWidth="3" strokeOpacity=".6" /><path d="M80 60H94V69C90 71 85 71 80 69Z" fill="#fff6ee" /></g>
      <path d={body} fill="url(#fur)" stroke={line} strokeWidth="1.500" strokeLinejoin="round" />
      <g clipPath="url(#b)"><path d="M62 62C74 64 80 78 74 92L66 90C70 82 69 72 60 66Z" fill="url(#orange)" /><path d="M28 62C44 74 58 74 74 62V70C58 82 42 82 28 70Z" fill="#b98a78" opacity=".35" /><path d="M50 92V84" stroke={line} strokeWidth="1.300" strokeLinecap="round" /></g>
      {[41.500, 58.500].map((x) => <g key={x}><path d={`M${x - 8} 90C${x - 8} 84 ${x - 4} 82.500 ${x} 82.500S${x + 8} 84 ${x + 8} 90C${x + 8} 93.500 ${x + 4} 94 ${x} 94S${x - 8} 93.500 ${x - 8} 90Z`} fill="url(#fur)" stroke={line} strokeWidth="1.400" /><path d={`M${x - 2.600} 93.300V89.800M${x + 2.600} 93.300V89.800`} stroke={line} strokeWidth="1.100" strokeLinecap="round" /></g>)}
      {/* collar and bell */}
      <path d="M33.500 65C43 71.500 57 71.500 66.500 65L68 71C58 78.500 42 78.500 32 71Z" fill="url(#ribbon)" stroke="#6b0f2a" strokeWidth="1.200" strokeLinejoin="round" />
      <path d={head} fill="url(#fur)" />
      <g clipPath="url(#h)">
        <path d="M14 0H40C46 15 41.500 31 30 38C24 41.500 18 42 12 41Z" fill="url(#orange)" /><path d="M35 17C37 22 36.500 26 34.500 30M41.500 16.500C43 20 43 23 42 26M27 28C28 31 27 34 25 36" stroke="#c9641f" strokeWidth="2.200" strokeOpacity=".6" fill="none" strokeLinecap="round" />
        <path d="M88 0H62C55 13 60 27 71 32C78 35 84 33 90 28Z" fill="url(#dark)" />
        <path d="M24.500 13C24 20 24.500 27 25.500 32C28.500 26 32 22 36.500 19.500Z" fill="#ffb3b5" stroke="#d9777a" strokeWidth=".9" /><path d="M75.500 13C76 20 75.500 27 74.500 32C71.500 26 68 22 63.500 19.500Z" fill="#f39aa6" stroke="#b95a70" strokeWidth=".9" />
        <path d="M20 58C32 68 68 68 80 58V74H20Z" fill="#c98d78" opacity=".28" /><path d="M29 47C23 38 27 26 36 21" stroke="#fff" strokeWidth="3.600" strokeOpacity=".5" fill="none" strokeLinecap="round" />
        <path d="M21 50L27 51M21.500 55.500L27 54.500M79 50L73 51M78.500 55.500L73 54.500" stroke={line} strokeWidth="1" strokeOpacity=".6" strokeLinecap="round" />
      </g>
      <path d={head} fill="none" stroke={line} strokeWidth="1.600" strokeLinejoin="round" />
      <Eyes x={50} y={48} wide={14.500} r={4.400} />
      <path d="M47.300 53.500H52.700C53.500 53.500 53.800 54.300 53.200 54.900L50.700 57.200C50.300 57.500 49.700 57.500 49.300 57.200L46.800 54.900C46.200 54.300 46.500 53.500 47.300 53.500Z" fill="#f2748c" stroke="#a83a58" strokeWidth=".7" /><path d="M44.500 58.300Q47.300 61.600 50 58.300Q52.700 61.600 55.500 58.300" stroke="#6b3446" strokeWidth="1.500" strokeLinecap="round" fill="none" />
      <ellipse cx="29.500" cy="57" rx="4.600" ry="2.700" fill="#ff8093" opacity=".5" /><ellipse cx="70.500" cy="57" rx="4.600" ry="2.700" fill="#ff8093" opacity=".5" />
      <circle cx="50" cy="77" r="5.400" fill="url(#gold)" stroke={GOLD.deep} strokeWidth="1" /><path d="M45 76.500H55M50 79.500V82" stroke={GOLD.deep} strokeWidth="1.100" strokeLinecap="round" /><circle cx="48" cy="74.500" r="1.200" fill="#fff" />
    </>
  );
}

const Sprig = () => <At x={1} y={3} s={1.520}><TRINKETS.leaf /></At>;

/** A pair of ballet shoes hung up by their ribbons. */
function Pointe() {
  const c = { lit: "#fff0ee", pale: "#ffcfd4", mid: "#f7a6b4", low: "#d8708a", line: "#94385a" };
  const shoe = "M-9 -28C-12.500 -14 -11.500 12 -6.500 26C-4.500 31.500 4.500 31.500 6.500 26C11.500 12 12.500 -14 9 -28C7 -35 -7 -35 -9 -28Z", mouth = "M-6 -26C-9 -14 -8 -2 0 3.500C8 -2 9 -14 6 -26C4 -31 -4 -31 -6 -26Z";
  const Shoe = ({ x, y, turn, id }) => (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <defs><linearGradient id={`s${id}`} x1="0" x2="1" y1="0" y2="0.150">{[[0, c.mid], [0.2, c.lit], [0.45, c.pale], [0.75, c.mid], [1, c.low]].map(([o, k]) => <stop key={o} offset={o} stopColor={k} />)}</linearGradient><clipPath id={`c${id}`}><path d={shoe} /></clipPath></defs>
      <path d={shoe} fill={`url(#s${id})`} /><g clipPath={`url(#c${id})`}><path d="M-12 26C-6 21 6 21 12 26V34H-12Z" fill={c.low} opacity=".55" /><path d="M-7 22C-8 16 -8 12 -7 8M-3.500 21C-4 15 -4 12 -3 9M1 21C1.500 16 1.500 12 1 9M5 21.500C6 16 6 12 5 8.500" stroke={c.low} strokeWidth="1.100" strokeOpacity=".7" fill="none" strokeLinecap="round" /><path d="M-6.500 20C-7.500 12 -9 4 -9 -6" stroke="#fff" strokeWidth="2.400" strokeOpacity=".85" fill="none" strokeLinecap="round" /></g>
      <path d={mouth} fill="#c9637e" /><path d="M-5 -24C-7.500 -14 -6.500 -5 -1 0C-3 -8 -3 -18 -1 -28C-3 -28.500 -4.500 -27 -5 -24Z" fill="#8f3355" opacity=".5" /><path d="M2 -26C6 -18 6 -8 2 -1C6 -4 8 -14 5.500 -24Z" fill="#f3a3b2" />
      <path d={mouth} fill="none" stroke="#ffe3e4" strokeWidth="2.600" /><path d={mouth} fill="none" stroke={c.line} strokeWidth=".8" strokeDasharray="1.600 1.600" /><path d={shoe} fill="none" stroke={c.line} strokeWidth="1.500" strokeLinejoin="round" />
      <path d="M0 4C-6 0 -8 5 -5 7C-3 8 -1 6 0 4C6 0 8 5 5 7C3 8 1 6 0 4ZM0 4L-3 11M0 4L3 11" stroke={c.line} strokeWidth="1" fill="#ffe3e4" strokeLinejoin="round" strokeLinecap="round" />
    </g>
  );
  const band = (d) => <><path d={d} stroke={c.line} strokeWidth="5.600" fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d={d} stroke={c.pale} strokeWidth="3.400" fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d={d} stroke="#fff" strokeWidth="1" strokeOpacity=".8" fill="none" strokeLinecap="round" transform="translate(-.6 -.6)" /></>;
  return (
    <>
      {band("M25 37C28 28 40 22 50 18M44 40C44 30 47 24 50 18")}{band("M75 37C72 28 60 22 50 18M56 40C56 30 53 24 50 18")}
      <Shoe x={65.500} y={62} turn={-9} id="b" /><Shoe x={34.500} y={62} turn={9} id="a" />
      <defs><Fall id="loop" x1={0.1} x2={0.8} stops={[[0, "#fff0ee"], [0.4, "#ffc4cc"], [1, "#e2849a"]]} /></defs>
      {[1, -1].map((k) => <g key={k} transform={`translate(50 17) scale(${k} 1)`}><path d="M1 1C6 10 9 17 16 24L17.500 18L22 19C15 13 10 6 5 -1Z" fill="url(#loop)" stroke={c.line} strokeWidth="1.300" strokeLinejoin="round" /><path d="M0 0C8 -11 26 -14 27 -4C28 7 10 8 0 0Z" fill="url(#loop)" stroke={c.line} strokeWidth="1.400" strokeLinejoin="round" /><path d="M2 0C9 -5 17 -7 22 -5C24 -1 14 3 2 0Z" fill="#cf6d88" opacity=".6" /></g>)}
      <rect x="44.500" y="11.500" width="11" height="11" rx="4" fill="url(#loop)" stroke={c.line} strokeWidth="1.300" /><path d="M47 14.500C48 13.500 49.500 13.500 51 13.600" stroke="#fff" strokeWidth="1.500" strokeLinecap="round" fill="none" />
    </>
  );
}

const Ribbon = () => <At x={-6} y={8} s={0.930}><BowArt /></At>;

function Brush() {
  const r = dice(5), wet = "M-9.300 19C-11 29 -7 39 0.500 49C8 39 11 29 9.300 19C6 22 -6 22 -9.300 19Z";
  return (
    <>
      <defs>
        <linearGradient id="wood" x1="0" x2="1" y1="0" y2="0">{[[0, "#6c4fb4"], [0.24, "#d9c9fb"], [0.5, "#a688e6"], [1, "#5b3f9e"]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient><linearGradient id="brass" x1="0" x2="1" y1="0" y2="0">{[[0, GOLD.low], [0.25, GOLD.lit], [0.55, GOLD.mid], [1, GOLD.deep]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>
        <linearGradient id="hair" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#8a5a33" /><stop offset=".35" stopColor="#dcae78" /><stop offset="1" stopColor="#7a4722" /></linearGradient><linearGradient id="paint" x1="0" x2="1" y1="0" y2=".3"><stop offset="0" stopColor="#ff93ac" /><stop offset=".45" stopColor="#ee3f68" /><stop offset="1" stopColor="#a81344" /></linearGradient><Fall id="stroke" x1={0} x2={1} y2={0} stops={[[0, "#d8234f"], [0.5, "#f4557a"], [1, "#f98ba4"]]} />
      </defs>
      {/* what it has just painted */}
      <path d="M8 81C14 72 23 73 31 77C46 84 60 70 76 74C87 77 94 84 88 88C79 92 70 84 58 89C44 95 20 97 11 92C6 89 5 85 8 81Z" fill="url(#stroke)" stroke="#8d1238" strokeWidth="1.300" strokeLinejoin="round" /><path d="M22 80C34 86 48 84 60 79C68 76 76 77 82 80M20 89C34 92 48 89 58 85" stroke="#ffc0cd" strokeWidth="1.500" strokeOpacity=".75" fill="none" strokeLinecap="round" />
      <g transform="translate(52.500 45) rotate(45)">
        <path d="M-2.800 -53C-2.800 -57 2.800 -57 2.800 -53C6 -38 8.500 -22 5.600 -4H-5.600C-8.500 -22 -6 -38 -2.800 -53Z" fill="url(#wood)" stroke="#43298a" strokeWidth="1.400" strokeLinejoin="round" /><circle cy="-49" r="1.500" fill="#43298a" /><path d="M-2.400 -44C-4.500 -32 -5 -20 -3.600 -10" stroke="#fff" strokeWidth="1.800" strokeOpacity=".8" fill="none" strokeLinecap="round" />
        <path d="M-8 11C-11 22 -8 36 0.500 49C9 36 11.500 22 8 11Z" fill="url(#hair)" stroke="#5e3516" strokeWidth="1.300" /><path d={Array.from({ length: 9 }, (_, i) => { const x = -6.500 + i * 1.600; return `M${n(x)} 13Q${n(x * 1.250)} 20 ${n(x * 1.200 + r())} 26`; }).join("")} stroke="#5e3516" strokeWidth=".7" strokeOpacity=".7" fill="none" />
        <path d={wet} fill="url(#paint)" stroke="#8d1238" strokeWidth="1.200" strokeLinejoin="round" /><path d="M-6 25C-6.500 31 -4 36.500 -1 41" stroke="#fff" strokeWidth="2.300" strokeOpacity=".9" fill="none" strokeLinecap="round" />
        <path d="M-5.800 -5H5.800L8.600 12.500C4 14.500 -4 14.500 -8.600 12.500Z" fill="url(#brass)" stroke={GOLD.deep} strokeWidth="1.300" strokeLinejoin="round" /><path d="M-6.500 0H6.500M-6.900 2.600H6.900M-8 9.500C-3 11.200 3 11.200 8 9.500" stroke={GOLD.deep} strokeWidth=".9" strokeOpacity=".7" fill="none" />
      </g>
    </>
  );
}

const Star = () => <Plain><At x={0} y={3} s={1.660}><StarArt /></At></Plain>;
const Bottle = () => (
  <At x={-3} y={-1} s={1.640}><TRINKETS.bottle />
    <g transform="translate(31.500 44) rotate(-4)"><path d="M-10 -5.500H10V6H-10Z" fill="#9a86cf" opacity=".4" transform="translate(.6 1)" /><path d="M-10.500 -6H10.500V5.500H-10.500Z" fill="#fffaf0" stroke="#8a6fc0" strokeWidth=".7" /><path d="M-9 -4.600H9V4.100H-9Z" fill="none" stroke="#c4b2ea" strokeWidth=".45" /><path d="M-4.500 -3.500C-2.700 -1.300 -1.800 .2 -1.800 1.300A2.700 2.700 0 0 1 -7.200 1.300C-7.200 .2 -6.300 -1.300 -4.500 -3.500Z" fill="#6fb2f0" stroke="#2f5fa8" strokeWidth=".6" /><path d="M.8 -1.800H7M.8 .6H7M.8 3H4.500" stroke="#8a6fc0" strokeWidth=".9" strokeLinecap="round" /></g>
  </At>
);

function Mirror() {
  return (
    <>
      <defs><Metal id="g" /><linearGradient id="h" x1="0" x2="1" y1="0" y2="0">{[[0, GOLD.low], [0.25, GOLD.lit], [0.5, GOLD.mid], [1, GOLD.deep]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient><Fall id="glass" x1={0.1} x2={0.9} stops={[[0, "#f4fbff"], [0.4, "#cfe6fb"], [0.75, "#a9c8f0"], [1, "#d8d0f6"]]} /><clipPath id="c"><ellipse cx="0" cy="0" rx="20.500" ry="24" /></clipPath></defs>
      <g transform="translate(46 41) rotate(-22)">
        <path d="M-4.500 28C-3 36 -4 40 -5.500 46C-7 54 -4 60 0 60S7 54 5.500 46C4 40 3 36 4.500 28Z" fill="url(#h)" stroke={GOLD.deep} strokeWidth="1.500" strokeLinejoin="round" /><path d="M-5 41H5M-5.500 44H5.500" stroke={GOLD.deep} strokeWidth="1" strokeOpacity=".7" /><path d="M-2.500 47C-3 51 -2.500 54 -1.500 56.500" stroke="#fff" strokeWidth="1.500" strokeOpacity=".8" fill="none" strokeLinecap="round" />
        {/* a frame of little scrolls */}
        {Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * 6.283; return <circle key={i} cx={n(Math.sin(a) * 26.500)} cy={n(-Math.cos(a) * 30)} r="3.700" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1" />; })}
        <ellipse rx="26.500" ry="30" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.200" />{Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * 6.283; return <circle key={i} cx={n(Math.sin(a) * 23.400)} cy={n(-Math.cos(a) * 27)} r="1" fill={GOLD.lit} stroke={GOLD.low} strokeWidth=".4" />; })}
        <ellipse rx="20.500" ry="24" fill="url(#glass)" stroke={GOLD.deep} strokeWidth="1.300" /><g clipPath="url(#c)"><path d="M-22 6L6 -26H15L-22 18ZM-22 24L22 -26H25L-20 28Z" fill="#fff" opacity=".7" /><ellipse cx="2" cy="3" rx="22" ry="25" fill="none" stroke="#5f7fc4" strokeWidth="4" strokeOpacity=".25" /></g>
        <path d="M-13 -31C-8 -40 8 -40 13 -31C8 -28 -8 -28 -13 -31Z" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.200" /><g transform="translate(-7 -40.500) scale(.14)"><path d={HEART} fill="#e8315a" stroke={GOLD.deep} strokeWidth="11" /><path d="M22 36C22 27 28 22 35 22" stroke="#fff" strokeWidth="8" fill="none" strokeLinecap="round" /></g>
        <Pearl x={0} y={36} r={3.600} id="p" />
      </g>
      <Glint x={33} y={24} r={6} />
    </>
  );
}

function Cake() {
  const berry = (x, y, s) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M0 9C-6 6 -8.500 0 -7 -4C-5.500 -7.500 5.500 -7.500 7 -4C8.500 0 6 6 0 9Z" fill="url(#berry)" stroke="#8a1533" strokeWidth="1.100" /><path d="M-3.500 -1v.1M1 -2.500v.1M4 .5v.1M-1.500 3v.1M2 4.500v.1" stroke="#ffe7a8" strokeWidth="1.400" strokeLinecap="round" /><path d="M0 -5C-3 -9 -6 -7.500 -7 -6C-4.500 -3.500 -2 -3.500 0 -5C2 -3.500 4.500 -3.500 7 -6C6 -7.500 3 -9 0 -5Z" fill="#74bd78" stroke="#1f5238" strokeWidth=".8" strokeLinejoin="round" /></g>;
  return (
    <>
      <defs>
        <linearGradient id="side" x1="0" x2="1" y1="0" y2="0">{[[0, "#f6b9c4"], [0.22, "#fff1ef"], [0.55, "#ffd9dd"], [1, "#e591a6"]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient><linearGradient id="sponge" x1="0" x2="1" y1="0" y2="0">{[[0, "#d99a55"], [0.25, "#ffe3ac"], [1, "#cf8a45"]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>
        <Round id="top" cx={0.38} cy={0.3} r={0.8} stops={[[0, "#ffffff"], [0.6, "#fff0ee"], [1, "#f9c6cf"]]} /><Round id="berry" stops={[[0, "#ff8c9b"], [0.5, "#ec3a58"], [1, "#a8143a"]]} /><Round id="flame" cx={0.5} cy={0.7} r={0.7} stops={[[0, "#fffbe2"], [0.45, "#ffd45c"], [1, "#f58a35"]]} /><Round id="cream" stops={[[0, "#ffffff"], [0.6, "#fff4f0"], [1, "#efc3cb"]]} />
        <linearGradient id="plate" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#c9d5f3" /><stop offset=".3" stopColor="#fff" /><stop offset="1" stopColor="#b7c5ea" /></linearGradient>
      </defs>
      <ellipse cx="50" cy="82.500" rx="43" ry="10" fill="#9fb2e2" stroke="#33467f" strokeWidth="1.300" /><ellipse cx="50" cy="80" rx="43" ry="10" fill="url(#plate)" stroke="#33467f" strokeWidth="1.300" /><ellipse cx="50" cy="80" rx="39" ry="8.200" fill="none" stroke={GOLD.mid} strokeWidth="1.300" />
      <path d="M18 48V76C18 88 82 88 82 76V48Z" fill="url(#side)" stroke="#a83a58" strokeWidth="1.500" strokeLinejoin="round" /><path d="M18 62C18 73.500 82 73.500 82 62V67.500C82 79 18 79 18 67.500Z" fill="url(#sponge)" /><path d="M18 64.500C18 76 82 76 82 64.500" stroke="#ec3a58" strokeWidth="2" strokeOpacity=".8" fill="none" /><path d="M18 62C18 73.500 82 73.500 82 62M18 67.500C18 79 82 79 82 67.500" stroke="#a85c2a" strokeWidth=".8" strokeOpacity=".5" fill="none" />
      <path d="M18 47C18 56 19 63 22.500 63S26.500 58.500 29.500 60S32 70 36 70S40 62 43.500 63S47 73 51 73S55 63.500 59 63.500S62 69 66 68.500S70 59 73.500 59S77 63 79.500 60.500C81.500 58 82 52 82 47Z" fill="#fffaf8" stroke="#d8708a" strokeWidth="1.200" strokeLinejoin="round" /><path d="M23.500 53V58M37 60V65.500M52 61V68" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" /><path d="M27 57C28 56 30 56.500 31 58M42 61C43.500 60 46 60.500 47 63M57 61.500C58.500 60.500 61 61 62 63" stroke="#f2a9b8" strokeWidth="1.400" fill="none" strokeLinecap="round" />
      <ellipse cx="50" cy="47" rx="32" ry="10.500" fill="url(#top)" stroke="#d8708a" strokeWidth="1.300" />
      {[[24, 47], [32, 52.500], [43, 55.500], [57, 55.500], [68, 52.500], [76, 47]].map(([x, y], i) => <g key={x}><path d={`M${x - 5} ${y}C${x - 5} ${y - 4} ${x - 3} ${y - 4.500} ${x - 1.500} ${y - 7}C${x} ${y - 9} ${x + 1.500} ${y - 7} ${x + 2.500} ${y - 5}C${x + 4.500} ${y - 4} ${x + 5} ${y - 2} ${x + 5} ${y}C${x + 5} ${y + 3} ${x - 5} ${y + 3} ${x - 5} ${y}Z`} fill="url(#cream)" stroke="#d8708a" strokeWidth=".9" strokeLinejoin="round" /><path d={`M${x - 3} ${y - 1.500}C${x - 1} ${y} ${x + 2} ${y - 1} ${x + 3} ${y - 3}`} stroke="#e9a3b2" strokeWidth=".9" fill="none" strokeLinecap="round" /></g>)}
      {berry(36, 41, 0.92)}{berry(64, 41, 0.92)}
      <path d="M46.800 22H53.200V46C53.200 48 46.800 48 46.800 46Z" fill="#fffaf5" stroke="#7a56c4" strokeWidth="1.200" /><path d="M46.800 28L53.200 23.500V27.500L46.800 32ZM46.800 36L53.200 31.500V35.500L46.800 40ZM46.800 44L53.200 39.500V43.500L47.500 47.500Z" fill="#a688e6" /><path d="M48.400 24V44" stroke="#fff" strokeWidth="1" strokeOpacity=".8" />
      <path d="M50 22.500V18" stroke="#5a3a2a" strokeWidth="1.300" strokeLinecap="round" /><path d="M50 5C54.500 11 56 13.500 56 16.500A6 6 0 0 1 44 16.500C44 13.500 45.500 11 50 5Z" fill="url(#flame)" stroke="#c4611a" strokeWidth="1.100" strokeLinejoin="round" /><path d="M50 12C51.800 14.500 52.500 16 52.500 17.300A2.500 2.500 0 0 1 47.500 17.300C47.500 16 48.200 14.500 50 12Z" fill="#fffdf0" />
    </>
  );
}

export default { kitten: Kitten, sprig: Sprig, pointe: Pointe, bow: Ribbon, brush: Brush, star: Star, bottle: Bottle, mirror: Mirror, cake: Cake };
