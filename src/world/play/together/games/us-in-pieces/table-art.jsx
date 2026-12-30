// What lies on the kitchen table, from above, the light from above left: a pair of scissors, somebody's tea, a photo print. Art for
// _solo/paint.jsx: plain functions of their props.
import { mix } from "../../../games/artsy/bouquet/colour.js";
import { Fall, GOLD, Glint, HEART, Metal, Round, SILVER, dice, n } from "../../../games/_solo/charms.jsx";

/** One half of the scissors, 132 by 80, its handle at the left, its screw at 63, 40. `half`: "one" goes over "two". */
export function ScissorsArt({ half }) {
  const up = half === "two", blade = "M57 35.500L118 26.500C124.500 26 125.500 31.500 119.500 34L62 48.500Z", grip = "M69 45L46 60.500C45 74 30 79.500 17 75.500C5 71 2 57.500 11.500 49.500C20 42 33 43 39 50.500L61 34.500ZM15.500 55.500C9 60 11.500 67 19 68.500C28 70.500 37 67.500 38 62C38 54.500 24 50 15.500 55.500Z";
  return (
    <>
      <defs><Fall id="b" x1={0.4} y1={0} x2={0.6} y2={1} stops={[[0, SILVER.lit], [0.4, SILVER.mid], [0.55, SILVER.low], [1, SILVER.pale]]} /><Fall id="r" x1={0.1} x2={0.7} stops={[[0, "#ff94a4"], [0.35, "#e23a58"], [1, "#a81a3c"]]} /></defs>
      <g transform={up ? "matrix(1 0 0 -1 0 80)" : undefined}>
        <path d={blade} fill="url(#b)" stroke={SILVER.deep} strokeWidth="1.400" strokeLinejoin="round" /><path d="M60 45.500L119 32" stroke={up ? SILVER.low : "#fff"} strokeWidth="1.300" strokeLinecap="round" opacity=".9" /><path d="M66 37L117 29" stroke={up ? "#fff" : SILVER.low} strokeWidth="1" strokeLinecap="round" opacity=".7" />
        <path d={grip} fillRule="evenodd" fill="url(#r)" stroke="#5f0d26" strokeWidth="1.500" strokeLinejoin="round" />
        <path d={up ? "M41 64C38 72 26 75 16 72C10 70 7 64 9 58" : "M9 60C7 52 14 47 23 46C30 45.500 35 48 38 52L58 38"} stroke="#ffd0d8" strokeWidth="2.200" fill="none" strokeLinecap="round" opacity={up ? 0.55 : 0.95} />
        <path d={up ? "M14 56C20 50 34 53 38.500 61" : "M12 62C13 67 20 70.500 28 69.500"} stroke="#6d0f2b" strokeWidth="1.800" fill="none" strokeLinecap="round" opacity=".5" />
      </g>
    </>
  );
}
export function ScrewArt() {
  return <><defs><Metal id="g" /></defs><circle cx="8" cy="8.600" r="6" fill="#3a1424" opacity=".3" /><circle cx="8" cy="8" r="5.600" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.100" /><path d="M4.500 10L11.500 6" stroke={GOLD.deep} strokeWidth="1.500" strokeLinecap="round" /><path d="M4.600 6.200C5.400 4.700 6.800 4 8.200 4" stroke="#fff" strokeWidth="1.100" fill="none" strokeLinecap="round" /></>;
}

/** A cup of milky tea on its saucer, 120 by 120. */
export function CupTopArt({ dark }) {
  const line = dark ? "#2c1c18" : "#8d5a50", white = dark ? "#d8cbc3" : "#ffffff", soft = dark ? "#b7a59b" : "#f1e3da", low = dark ? "#8d786e" : "#d8bfb2", r = dice(12);
  return (
    <>
      <defs>
        <Round id="s" cx={0.38} cy={0.32} r={0.75} stops={[[0, white], [0.7, mix(white, soft, 0.6)], [1, low]]} /><Round id="w" cx={0.62} cy={0.66} r={0.72} stops={[[0, white], [0.6, soft], [1, low]]} /><Round id="t" cx={0.6} cy={0.64} r={0.75} stops={[[0, "#eebb80"], [0.55, "#cf8f51"], [1, "#935826"]]} /><Metal id="g" />
      </defs>
      <circle cx="66" cy="70" r="50" fill="#3a1f10" opacity={dark ? 0.4 : 0.13} /><circle cx="64" cy="66" r="50.500" fill="#3a1f10" opacity={dark ? 0.35 : 0.12} />
      <circle cx="60" cy="60" r="50" fill="url(#s)" stroke={line} strokeWidth="1.400" /><circle cx="60" cy="60" r="47.500" fill="none" stroke="url(#g)" strokeWidth="1.500" />
      <circle cx="60" cy="60" r="41.500" fill="none" stroke={dark ? "#a4505f" : "#ec8a9b"} strokeWidth="6" strokeOpacity=".8" />
      {Array.from({ length: 16 }, (_, i) => { const a = i * 22.5; return <g key={i} transform={`rotate(${a} 60 60) translate(60 18.500)`}>{i % 2 ? <path d={HEART} transform="translate(-3.200 -3.200) scale(.064)" fill="#fff" /> : <><path d="M-5 .5C-3 -2 -1 -2 0 0C1 2 3 2 5 -.5" stroke="#fff" strokeWidth="1" fill="none" strokeLinecap="round" /></>}</g>; })}
      <circle cx="60" cy="60" r="35" fill={mix(white, soft, 0.35)} stroke={low} strokeWidth="1" /><path d="M29 44C33 35 41 28 51 26.500" stroke="#fff" strokeWidth="2.400" fill="none" strokeLinecap="round" />
      {/* the spoon on the saucer */}
      <g transform="rotate(38 60 60)"><path d="M100 40C106 40 108 47 106 53C104 58 101 59 100.500 63L101.500 88C101.500 91 97.500 91 97.500 88L98 63C97 59 94.500 57 94 52C93 46 95 40 100 40Z" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.100" /><path d="M97 45C96 49 97 53 98.500 55" stroke="#fff" strokeWidth="1.300" fill="none" strokeLinecap="round" /></g>
      <path d="M33 77L18 90C12 95.500 19 103 25 98L40 84Z" fill="url(#s)" stroke={line} strokeWidth="1.400" strokeLinejoin="round" /><path d="M34 80L21 92" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" />
      <circle cx="63" cy="62" r="30" fill="#3a1f10" opacity=".16" /><circle cx="60" cy="58" r="30" fill="url(#w)" stroke={line} strokeWidth="1.500" /><circle cx="60" cy="58" r="28.600" fill="none" stroke="url(#g)" strokeWidth="1.400" />
      <circle cx="60" cy="58" r="24" fill="url(#t)" stroke="#7a4519" strokeWidth="1.200" /><path d="M37 52A24 24 0 0 1 83 52A25 22 0 0 0 37 52Z" fill="#5e3110" opacity=".5" />
      {/* a heart poured in milk */}
      <path d={HEART} transform="translate(46 47) scale(.28)" fill="#fff4df" opacity=".95" /><path d={HEART} transform="translate(50.500 51.500) scale(.19)" fill="none" stroke="#d99d61" strokeWidth="6" opacity=".7" /><path d="M41 66C46 76 58 80.500 68 77.500M44 72C50 79 60 81 66 80" stroke="#ffe9c8" strokeWidth="1.200" strokeOpacity=".7" fill="none" strokeLinecap="round" />
      {Array.from({ length: 9 }, (_, i) => { const a = 2.300 + r() * 2.200, d = 19 + r() * 3; return <circle key={i} cx={n(60 + Math.cos(a) * d)} cy={n(59 + Math.sin(a) * d)} r={n(0.6 + r() * 0.8)} fill="#ffe9c8" fillOpacity=".5" stroke="#fff4df" strokeWidth=".4" />; })}
      <path d="M36.500 44C40 36 47 31 55 30" stroke="#fff" strokeWidth="2.200" fill="none" strokeLinecap="round" />
    </>
  );
}

/** Two photo prints, the upper one of a heart in the hills, 120 by 100. */
export function PhotoArt() {
  const heart = "M52 69C40 61 34 55 34 47C34 41 38 37 43 37C47 37 50 39 52 43C54 39 57 37 61 37C66 37 70 41 70 47C70 55 64 61 52 69Z", r = dice(8);
  return (
    <>
      <defs>
        <Fall id="s" x1={0.5} x2={0.5} stops={[[0, "#9fd0f3"], [0.6, "#dcf0fb"], [1, "#fff1d8"]]} /><Fall id="h" x1={0.5} x2={0.5} stops={[[0, "#bfe0a4"], [1, "#7fb77a"]]} /><Fall id="p" stops={[[0, "#ffffff"], [1, "#f4e9dc"]]} /><Round id="r" stops={[[0, "#ff9dab"], [0.45, "#e74863"], [1, "#a81a3c"]]} /><Round id="u" cx={0.4} cy={0.35} r={0.7} stops={[[0, "#fff6c9"], [1, "#f6bf4f"]]} /><clipPath id="c"><rect x="16" y="22" width="88" height="58" rx="2.500" /></clipPath>
      </defs>
      <path d="M22 14L98 6C103 6 106 9 106 13L111 73C111 78 108 81 104 81L28 87C23 87 20 85 20 80L14 23C14 18 17 15 22 14Z" fill="#f0cfc4" stroke="#9a6256" strokeWidth="1.400" /><path d="M24 17.500L98 9.700" stroke="#fff" strokeOpacity=".8" strokeWidth="1.500" strokeLinecap="round" />
      {[[3, 5, 0.1], [1.500, 2.500, 0.16]].map(([x, y, o]) => <rect key={x} x={8 + x} y={14 + y} width="104" height="80" rx="7" fill="#5b2b1c" opacity={o} />)}
      <rect x="8" y="14" width="104" height="80" rx="6" fill="url(#p)" stroke="#8a5a4d" strokeWidth="1.500" /><path d="M13 16.500H107" stroke="#fff" strokeWidth="1.500" strokeLinecap="round" />
      <g clipPath="url(#c)">
        <rect x="16" y="22" width="88" height="58" fill="url(#s)" /><circle cx="88" cy="36" r="13" fill="#fff1b5" opacity=".5" /><circle cx="88" cy="36" r="7.500" fill="url(#u)" />
        <path d="M22 36c0-4 5-5 7-2 2-4 8-3 8 2 4 0 4 5 0 5H23c-4 0-4-5-1-5ZM70 29c0-3 4-4 5-1 2-3 6-2 6 1 3 0 3 4 0 4H71c-3 0-3-4-1-4Z" fill="#fff" opacity=".95" />
        <path d="M16 62C34 48 58 50 74 60S98 62 104 56V80H16Z" fill="#a9d398" /><path d="M16 70C30 60 44 62 58 68S90 74 104 65V80H16Z" fill="url(#h)" />
        {Array.from({ length: 18 }, (_, i) => { const x = 18 + i * 4.900, y = 72 + r() * 6; return <g key={i}><path d={`M${n(x)} ${n(y)}v3`} stroke="#4f8a55" strokeWidth=".8" /><circle cx={n(x)} cy={n(y)} r="1.200" fill={["#fff", "#f490ad", "#ffd45c"][i % 3]} /></g>; })}
        <path d={heart} transform="translate(1.500 3)" fill="#3f6b40" opacity=".35" /><path d={heart} fill="url(#r)" stroke="#7d1231" strokeWidth="1.600" strokeLinejoin="round" /><path d="M38.500 48C38 43.500 40.500 41 44 41" stroke="#fff" strokeWidth="2.200" fill="none" strokeLinecap="round" /><Glint x={63} y={44} r={3.500} />
        <path d="M16 22H60L30 80H16Z" fill="#fff" opacity=".14" />
      </g>
      <rect x="16" y="22" width="88" height="58" rx="2.500" fill="none" stroke="#8a5a4d" strokeOpacity=".55" strokeWidth="1" />
    </>
  );
}
