// The nimble games' stickers: paw, mochi, paper crane, paper plane, stamp, lilac petal, penlight. Art for paint.jsx, 100 by 100.
import { Fall, GOLD, Glint, Metal, Round, dice, n } from "../../world/play/games/_solo/charms.jsx";
import { SPRITES } from "../../world/play/games/dexterity/mochi-tower/art.js";
import { Heart, Leaf } from "./bits.jsx";
import { Edge, In } from "./cut.jsx";

/** An orange paw, pads towards us, about to boop. */
function Paw() {
  const line = "#9a4d1c", all = "M36 97C35 88 33 82 28 76C20 71 14 63 15 52C10 47 8 37 13 31C17 26 23 26 27 30C25 20 29 9 38 8C44 7.500 48 11 50 17C52 11 56 7.500 62 8C71 9 75 20 73 30C77 26 83 26 87 31C92 37 90 47 85 52C86 63 80 71 72 76C67 82 65 88 64 97Z";
  const toe = (x, y, rx, ry, a, i) => <g key={i} transform={`translate(${x} ${y}) rotate(${a})`}><ellipse rx={rx} ry={ry} fill="url(#pad)" stroke="#b8466a" strokeWidth="1.200" /><ellipse cx={-rx * 0.3} cy={-ry * 0.42} rx={rx * 0.36} ry={ry * 0.24} transform="rotate(-24)" fill="#fff" opacity=".9" /></g>;
  return (
    <>
      <defs><Round id="fur" cx={0.34} cy={0.2} r={0.95} stops={[[0, "#ffd8a0"], [0.45, "#f9ad5e"], [1, "#d87a2e"]]} /><Round id="white" cx={0.4} cy={0.25} r={0.85} stops={[[0, "#ffffff"], [0.6, "#fff6ea"], [1, "#f3d3b0"]]} /><Round id="pad" cx={0.34} cy={0.25} r={0.9} stops={[[0, "#ffc4d0"], [0.5, "#f98fa9"], [1, "#d9577f"]]} /><clipPath id="c"><path d={all} /></clipPath></defs>
      <path d={all} fill="url(#fur)" />
      <g clipPath="url(#c)"><path d="M18 50C20 34 34 28 50 28S80 34 82 50C84 66 70 76 50 76S16 66 18 50Z" fill="url(#white)" /><path d="M30 86C40 82 60 82 70 86M32 93C42 89.500 58 89.500 68 93" stroke="#c9641f" strokeWidth="3" strokeOpacity=".6" fill="none" strokeLinecap="round" /><path d="M50 17V25M27 30C29 34 31 36 33 37M73 30C71 34 69 36 67 37" stroke={line} strokeWidth="1.500" strokeOpacity=".55" strokeLinecap="round" fill="none" /><path d="M72 76C82 66 86 60 90 44V100H60Z" fill="#a8480f" opacity=".16" /></g>
      <path d={all} fill="none" stroke={line} strokeWidth="1.700" strokeLinejoin="round" /><path d="M18.500 51C15 46 13.500 39 16.500 34.500M31 24C31 17 34 12 39 11.500" stroke="#fff3d8" strokeWidth="1.800" strokeOpacity=".9" fill="none" strokeLinecap="round" />
      {[[22.500, 40, 5, 7, -20], [38.500, 24, 6, 8.500, -7], [61.500, 24, 6, 8.500, 7], [77.500, 40, 5, 7, 20]].map((t, i) => toe(...t, i))}
      <path d="M50 39.500C57 39.500 60 44 64.500 48.500C70 54 70 62.500 63 65C58.500 66.500 55 63.500 50 63.500S41.500 66.500 37 65C30 62.500 30 54 35.500 48.500C40 44 43 39.500 50 39.500Z" fill="url(#pad)" stroke="#b8466a" strokeWidth="1.400" /><path d="M38 52.500C40 48.500 43.500 44.500 48 43.500" stroke="#fff" strokeWidth="2.600" strokeOpacity=".9" fill="none" strokeLinecap="round" />
    </>
  );
}

/** Three of them, one on the other, on a small plate. */
function Mochi() {
  const own = (svg, id) => svg.replace(/id="([^"]+)"/g, `id="${id}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${id}$1)`);
  const body = "M12 61.500C4 59 2 51 4.400 43C9.500 23.500 32 8.500 60 8.500S110.500 23.500 115.600 43C118 51 116 59 108 61.500C94 65.600 76 66.500 60 66.500S26 65.600 12 61.500Z";
  const One = ({ k, face, x, y, s, turn, id }) => { const t = `translate(${x} ${y}) rotate(${turn}) scale(${s}) translate(-60 -38)`; return <><Edge d={body} transform={t} /><g transform={t}>{{ svg: own(SPRITES[`mochi${k}.${face}`][0], id) }}</g></>; };
  return (
    <>
      <defs><linearGradient id="r" x1="0" x2="1" y1="0" y2="0">{[[0, "#cdb6c6"], [0.25, "#ffffff"], [0.6, "#f1e4ea"], [1, "#b59bb0"]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient></defs>
      <path d="M4 85C6 97 94 97 96 85Z" fill="url(#r)" stroke="#6d4a63" strokeWidth="1.400" /><ellipse cx="50" cy="85" rx="46" ry="8" fill="#fffafa" stroke="#6d4a63" strokeWidth="1.400" /><ellipse cx="50" cy="85" rx="42.500" ry="6.500" fill="none" stroke={GOLD.mid} strokeWidth="1.400" /><ellipse cx="51" cy="86.500" rx="37" ry="4.500" fill="#8f5f7a" opacity=".3" />
      <One k={1} face="open" x={50} y={68} s={0.660} turn={0} id="a" /><ellipse cx="50" cy="52" rx="24" ry="3.200" fill="#456a2b" opacity=".3" />
      <One k={0} face="open" x={48.500} y={41} s={0.580} turn={-3} id="b" /><ellipse cx="49" cy="27.500" rx="20" ry="2.800" fill="#9c3258" opacity=".3" /><One k={3} face="happy" x={51} y={17.500} s={0.500} turn={4} id="c" />
    </>
  );
}

/** A crane folded from paper with blossoms on it. */
function Crane() {
  const line = "#5b4394", flower = (x, y, s = 1, c = "#f7a6bd") => <g key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${s})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cy="-2.100" r="1.800" fill={c} transform={`rotate(${a})`} />)}<circle r="1.100" fill="#ffe08a" /></g>;
  return (
    <>
      <defs><Fall id="a" x1={0} x2={1} stops={[[0, "#fbf8ff"], [0.5, "#dccfff"], [1, "#b39cee"]]} /><Fall id="b" x1={0} x2={1} stops={[[0, "#e8dfff"], [1, "#9a7fdc"]]} /><Fall id="c" x1={0} x2={1} y2={0.5} stops={[[0, "#fffdff"], [0.6, "#e9e0ff"], [1, "#c4b0f5"]]} /><Fall id="d" x1={0} x2={1} stops={[[0, "#a48ae2"], [1, "#7d60c6"]]} /></defs>
      <path d="M36 58L3 34L28 66Z" fill="url(#b)" stroke={line} strokeWidth="1.300" strokeLinejoin="round" /><path d="M36 58L3 34L34 63Z" fill="#fbf8ff" stroke={line} strokeWidth=".9" strokeLinejoin="round" />
      <path d="M40 58L66 7L70 56Z" fill="url(#d)" stroke={line} strokeWidth="1.300" strokeLinejoin="round" /><path d="M52 52L65 14L66 50Z" fill="#c4b0f5" opacity=".4" />
      <path d="M66 60L88 22L80 66L66 72Z" fill="url(#a)" stroke={line} strokeWidth="1.300" strokeLinejoin="round" /><path d="M72 64L88 22L80 66Z" fill="#8468cc" opacity=".45" /><path d="M88 22L99 31L85.500 35.500Z" fill="url(#c)" stroke={line} strokeWidth="1.300" strokeLinejoin="round" /><path d="M92 25.500L99 31L91.500 33.500Z" fill="#ee6f8c" stroke="#a83a58" strokeWidth=".7" strokeLinejoin="round" />
      <path d="M24 60L52 47L82 61L52 85Z" fill="url(#c)" stroke={line} strokeWidth="1.500" strokeLinejoin="round" /><path d="M52 47L82 61L52 85Z" fill="#a48ae2" opacity=".38" /><path d="M52 47V85" stroke={line} strokeWidth="1" strokeOpacity=".7" />
      <path d="M34 62L36 5L68 58L52 66Z" fill="url(#a)" stroke={line} strokeWidth="1.500" strokeLinejoin="round" /><path d="M36 5L68 58L52 66Z" fill="#a48ae2" opacity=".32" /><path d="M36 5L52 66" stroke={line} strokeWidth=".9" strokeOpacity=".6" /><path d="M37.500 15L36 55" stroke="#fff" strokeWidth="1.700" strokeOpacity=".95" strokeLinecap="round" />
      <In>{[flower(42, 48, 1.300), flower(41.500, 34, 0.950, "#fff"), flower(53, 51, 1.100, "#ffd3dd"), flower(37, 67, 1), flower(46, 73, 0.850, "#fff"), flower(62, 67, 1.050, "#ffd3dd")]}</In>
    </>
  );
}

function Plane() {
  const line = "#3f5a9c", trail = "M6 92C13 80 26 76 33 82C40 88 33 97 26 93C18 88 27 70 44 64";
  return (
    <>
      <defs><Fall id="a" x1={0} x2={1} stops={[[0, "#ffffff"], [0.6, "#eaf1ff"], [1, "#bfd0f5"]]} /><Fall id="b" x1={0} x2={1} stops={[[0, "#d3e0fb"], [1, "#9db5ea"]]} /><Fall id="c" x1={0} x2={1} stops={[[0, "#8ba5e2"], [1, "#6381c9"]]} /></defs>
      <path d={trail} stroke="#fffdfb" strokeWidth="7" fill="none" strokeLinecap="round" /><path d={trail} stroke="#e2566f" strokeWidth="2.200" strokeDasharray="4 4.500" fill="none" strokeLinecap="round" />
      <path d="M96 9L45 48L49 73L58 56Z" fill="url(#c)" stroke={line} strokeWidth="1.500" strokeLinejoin="round" /><path d="M49 73L58 56L64 61Z" fill="#4a68b4" stroke={line} strokeWidth="1.300" strokeLinejoin="round" />
      <path d="M96 9L9 35L45 48Z" fill="url(#a)" stroke={line} strokeWidth="1.600" strokeLinejoin="round" /><path d="M96 9L58 56L79 73Z" fill="url(#b)" stroke={line} strokeWidth="1.600" strokeLinejoin="round" />
      <path d="M96 9L30 42.500L45 48Z" fill="#a9bff0" opacity=".45" /><path d="M96 9L67 63.500L79 73Z" fill="#fff" opacity=".35" /><path d="M17 34.500L74 17.500" stroke="#fff" strokeWidth="1.900" strokeLinecap="round" />
      <path d="M31 33L57 25.500M37 37L55 31.500" stroke="#9db5ea" strokeWidth="1.500" strokeLinecap="round" /><Heart x={75} y={49} s={15} id="h" turn={26} />
    </>
  );
}

function Stamp() {
  const bite = (x0, y0, x1, y1, many) => Array.from({ length: many }, (_, i) => { const dx = (x1 - x0) / many, dy = (y1 - y0) / many; return `l${n(dx * 0.22)} ${n(dy * 0.22)}a${n(Math.hypot(dx, dy) * 0.28)} ${n(Math.hypot(dx, dy) * 0.28)} 0 0 0 ${n(dx * 0.56)} ${n(dy * 0.56)}l${n(dx * 0.22)} ${n(dy * 0.22)}`; }).join("");
  const edge = `M17 8${bite(17, 8, 83, 8, 8)}${bite(83, 8, 83, 92, 10)}${bite(83, 92, 17, 92, 8)}${bite(17, 92, 17, 8, 10)}Z`;
  return (
    <g transform="rotate(5 50 50)">
      <defs><Fall id="p" stops={[[0, "#ffffff"], [0.7, "#fffaf2"], [1, "#eedfce"]]} /><Fall id="s" x1={0.5} x2={0.5} stops={[[0, "#ffd2d9"], [1, "#fff0de"]]} /><clipPath id="c"><rect x="25" y="16" width="50" height="68" rx="1.500" /></clipPath></defs>
      <Edge d="M17 8H83V92H17Z" /><path d={edge} fill="url(#p)" stroke="#9c7468" strokeWidth="1.300" strokeLinejoin="round" />
      <g clipPath="url(#c)"><rect x="25" y="16" width="50" height="68" fill="url(#s)" />{Array.from({ length: 18 }, (_, i) => <path key={i} d="M0 0L-4.500 -60H4.500Z" fill="#fff" opacity={i % 2 ? 0.5 : 0} transform={`translate(50 47) rotate(${i * 20})`} />)}</g><rect x="25" y="16" width="50" height="68" rx="1.500" fill="none" stroke="#c8495f" strokeWidth="1.300" /><rect x="27.500" y="18.500" width="45" height="63" fill="none" stroke="#e98fa0" strokeWidth=".7" />
      <Leaf x={36} y={68} turn={-56} s={0.560} id="l1" /><Leaf x={64} y={68} turn={56} s={0.560} id="l2" /><Heart x={50} y={47} s={34} id="h" />
      {[[31, 22.500], [69, 22.500]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cy="-2" r="1.700" fill="#ee6f8c" transform={`rotate(${a})`} />)}<circle r="1.100" fill="#ffd45c" /></g>)}<path d="M37 76.500H63" stroke="#c8495f" strokeWidth="2.200" strokeLinecap="round" strokeDasharray=".1 4.300" />
      {/* where it has been: the postmark */}
      <In><g fill="none" stroke="#4e3f8c" strokeOpacity=".6" strokeWidth="1.400"><circle cx="73" cy="76" r="12.500" /><circle cx="73" cy="76" r="8.500" /></g></In>
    </g>
  );
}

/** Four lilac petals, one leaf. */
function Lilac() {
  const line = "#5b3f9c", petal = "M0 -3C-6 -8 -17 -15 -16.500 -28C-16 -38 -7 -43 0 -38.500C7 -43 16 -38 16.500 -28C17 -15 6 -8 0 -3Z";
  return (
    <>
      <defs><linearGradient id="p" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-2" y2="-42"><stop offset="0" stopColor="#7c56c4" /><stop offset=".4" stopColor="#b592ee" /><stop offset=".85" stopColor="#dccbfd" /><stop offset="1" stopColor="#f3ebff" /></linearGradient><linearGradient id="q" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-2" y2="-42"><stop offset="0" stopColor="#6a45b4" /><stop offset=".45" stopColor="#a47fe2" /><stop offset="1" stopColor="#d8c6fb" /></linearGradient><Round id="c" stops={[[0, "#fff3b0"], [0.55, "#f5b93c"], [1, "#b8741a"]]} /></defs>
      <path d="M48 52C42 66 36 78 24 95" stroke="#2f6446" strokeWidth="5.400" strokeLinecap="round" fill="none" /><path d="M48 52C42 66 36 78 24 95" stroke="#7cc48a" strokeWidth="3" strokeLinecap="round" fill="none" /><Leaf x={33} y={82} turn={64} s={1.150} id="l" /><Leaf x={35} y={80} turn={-66} s={0.850} id="m" />
      {[[180, "q", 0.940], [90, "q", 1], [270, "p", 0.970], [0, "p", 1.020]].map(([a, f, s]) => (
        <g key={a} transform={`translate(50 44) rotate(${a + 8}) scale(${s})`}><path d={petal} fill={`url(#${f})`} stroke={line} strokeWidth="1.500" strokeLinejoin="round" /><path d="M0 -8V-31M-2.500 -10C-6 -16 -8.500 -21 -9 -28M2.500 -10C6 -16 8.500 -21 9 -28" stroke={line} strokeWidth=".9" strokeOpacity=".45" fill="none" strokeLinecap="round" /><path d="M-13 -26C-13 -32 -10 -35.500 -6 -36.500" stroke="#fff" strokeWidth="2" strokeOpacity=".9" fill="none" strokeLinecap="round" /></g>
      ))}
      <circle cx="50" cy="44" r="6.300" fill="url(#c)" stroke="#8a5212" strokeWidth="1.200" />{[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={n(50 + Math.cos(i * 1.050) * 3.400)} cy={n(44 + Math.sin(i * 1.050) * 3.400)} r=".9" fill="#94541a" />)}
      <path d="M71 57C74 61 74.500 63.500 72.500 65C70 66.500 67.500 64 68.500 61C69 59.500 70 58.200 71 57Z" fill="#e4f5ff" stroke="#4a8fc4" strokeWidth=".9" />
    </>
  );
}

/** A penlight with a heart for its lamp, waved in time. */
function Penlight() {
  const r = dice(3);
  return (
    <>
      <defs><linearGradient id="s" x1="0" x2="1" y1="0" y2="0">{[[0, "#6b5a94"], [0.25, "#f4efff"], [0.55, "#b9a6e6"], [1, "#54417c"]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient><linearGradient id="t" x1="0" x2="1" y1="0" y2="0">{[[0, "#ff8fb0"], [0.3, "#fff4f7"], [0.65, "#ffb3c8"], [1, "#e85a88"]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient><Metal id="g" /><Round id="h" cx={0.42} cy={0.4} r={0.7} stops={[[0, "#fffdf6"], [0.4, "#ffd6e0"], [0.8, "#ff86a9"], [1, "#e3427a"]]} /></defs>
      <g transform="translate(57 38) rotate(24)">
        <path d="M-6.500 27H6.500L7.500 58C7.500 63 -7.500 63 -7.500 58Z" fill="url(#s)" stroke="#3f2d66" strokeWidth="1.400" strokeLinejoin="round" /><path d="M-6.800 36H6.800M-7 40H7M-7.100 44H7.100" stroke="#3f2d66" strokeWidth="1" strokeOpacity=".55" /><circle cy="51" r="2.600" fill="#ff86a9" stroke="#3f2d66" strokeWidth="1" />
        <path d="M-5 16H5V27H-5Z" fill="url(#t)" stroke="#a02a5c" strokeWidth="1.200" /><path d="M-8 25H8V31H-8Z" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.200" strokeLinejoin="round" /><path d="M-7 14.500H7V19H-7Z" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.100" strokeLinejoin="round" />
        <g transform="translate(0 -9) scale(.66) translate(-50 -50)"><path d="M50 87C37 76.500 12.500 59 12.500 36.500C12.500 23 22 14.500 33 14.500C41 14.500 47 19 50 25.500C53 19 59 14.500 67 14.500C78 14.500 87.500 23 87.500 36.500C87.500 59 63 76.500 50 87Z" fill="url(#h)" stroke="#a02a5c" strokeWidth="2.600" strokeLinejoin="round" /><path d="M50 72C42 65 25.500 53 25.500 38C25.500 31 30 27 35 27C42 27 47 33 50 39C53 33 58 27 65 27C70 27 74.500 31 74.500 38C74.500 53 58 65 50 72Z" fill="#fffdf4" opacity=".75" /><path d="M20 40C18.500 29 25 21.500 33 21" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" /></g>
      </g>
      <path d="M34 68C30 72 25 72 24 77S29 85 34 81" stroke="#6a45b4" strokeWidth="3.300" fill="none" strokeLinecap="round" /><path d="M34 68C30 72 25 72 24 77S29 85 34 81" stroke="#c9b1fa" strokeWidth="1.600" fill="none" strokeLinecap="round" />
      {/* a note and two stars, in the air round it */}
      <g transform="translate(8 4)"><path d="M12 33V17L25 13.500V29" stroke="#3f5a9c" strokeWidth="2.800" fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d="M12 20.500L25 17" stroke="#3f5a9c" strokeWidth="2.800" /><ellipse cx="9" cy="33.500" rx="4.300" ry="3.400" fill="#7f9ff0" stroke="#3f5a9c" strokeWidth="1.200" transform="rotate(-16 9 33.500)" /><ellipse cx="22" cy="29.700" rx="4.300" ry="3.400" fill="#7f9ff0" stroke="#3f5a9c" strokeWidth="1.200" transform="rotate(-16 22 29.700)" /></g>
      {[[33, 53, 7.500], [79, 57, 7]].map(([x, y, s]) => <path key={x} transform={`translate(${x} ${y}) rotate(${n(r() * 20 - 10)}) scale(${s / 10})`} d="M0 -10C1.500 -4 4 -1.500 10 0C4 1.500 1.500 4 0 10C-1.500 4 -4 1.500 -10 0C-4 -1.500 -1.500 -4 0 -10Z" fill="#ffd45c" stroke="#a8690f" strokeWidth="1.700" strokeLinejoin="round" />)}
      <Glint x={71} y={14} r={6} />
    </>
  );
}
export default { paw: Paw, mochi: Mochi, crane: Crane, "paper-plane": Plane, stamp: Stamp, petal: Lilac, penlight: Penlight };
