// The two cups that wait on their tray (Waiting.jsx): thin china, one in each person's colour with their mark, a gold rim, tea in it.
// Art for _solo/paint.jsx: plain functions of their props.
import { mix } from "../../../games/artsy/bouquet/colour.js";
import { Fall, GOLD, Glint, HEART, Round, n } from "../../../games/_solo/charms.jsx";

const OF = {
  a: { white: "#fff8f5", soft: "#fbd9dc", shade: "#eba7b4", paint: "#e0475f", deep: "#a5243f", line: "#7d2340" },
  b: { white: "#faf8ff", soft: "#dfd6f8", shade: "#b5a4e6", paint: "#8c6cd9", deep: "#5a3fa6", line: "#43307c" },
};
const STAR = "M50 8L62 36L92 39L69.500 59L76 89L50 73L24 89L30.500 59L8 39L38 36Z";
const Mark = ({ owner, x, y, size, c, line }) => <path d={owner === "a" ? HEART : STAR} transform={`translate(${n(x - size / 2)} ${n(y - size / 2)}) scale(${n(size / 100)})`} fill={c} stroke={line} strokeWidth={line ? 7 : 0} strokeLinejoin="round" />;
const Rim = ({ id }) => <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">{[[0, GOLD.low], [0.16, GOLD.pale], [0.3, GOLD.lit], [0.55, GOLD.mid], [0.8, GOLD.low], [0.92, GOLD.back], [1, GOLD.deep]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>;

/** A cup, 66 by 52, its handle to the right (mirrored for the other side by `flip`: the light stays at the left). */
export function CupArt({ owner, flip }) {
  const c = OF[owner], body = "M8 13C8.500 26 11 36.500 16.500 42.500C19 45.200 22.500 46.500 28 46.500S37 45.200 39.500 42.500C45 36.500 47.500 26 48 13Z";
  const grip = "M46 18.500C55 14.500 61.500 19.500 60 27C58.600 34 51.500 37.500 43 36.500";
  const turn = flip ? "matrix(-1 0 0 1 56 0)" : undefined;
  return (
    <>
      <defs>
        <linearGradient id="w" x1="0" x2="1" y1="0" y2=".1">{[[0, c.soft], [0.12, c.white], [0.34, "#ffffff"], [0.62, c.white], [0.86, c.soft], [1, mix(c.soft, c.shade, 0.6)]].map(([o, k]) => <stop key={o} offset={o} stopColor={k} />)}</linearGradient>
        <Rim id="g" /><Fall id="t" x1={0} x2={1} y2={0.4} stops={[[0, "#8a4a22"], [0.5, "#b9713a"], [1, "#d99a56"]]} />
        <clipPath id="b"><path d={body} /></clipPath><clipPath id="in"><ellipse cx="28" cy="13" rx="18.600" ry="3.500" /></clipPath>
      </defs>
      <g transform={turn}>
        <path d={grip} fill="none" stroke={c.line} strokeWidth="6.600" strokeLinecap="round" /><path d={grip} fill="none" stroke={c.white} strokeWidth="4.400" strokeLinecap="round" /><path d={grip} fill="none" stroke={c.shade} strokeWidth="1.500" strokeLinecap="round" transform="translate(-.9 -1)" opacity=".7" />
        <path d="M47.500 17C55 14 60.800 18.500 60.200 25" fill="none" stroke="url(#g)" strokeWidth="1.200" strokeLinecap="round" />
      </g>
      <ellipse cx="28" cy="47" rx="10.500" ry="2.200" fill={mix(c.soft, c.shade, 0.5)} stroke={c.line} strokeWidth="1.100" />
      <path d={body} fill="url(#w)" />
      <g clipPath="url(#b)">
        <path d="M6 33C18 38.500 38 38.500 50 33V48H6Z" fill={c.paint} /><path d="M6 33C18 38.500 38 38.500 50 33V35C38 40.500 18 40.500 6 35Z" fill={c.deep} opacity=".55" />
        <path d="M6 32.600C18 38 38 38 50 32.600" fill="none" stroke="url(#g)" strokeWidth="1.100" />
        {[-3, -2, -1, 0, 1, 2, 3].map((i) => <circle key={i} cx={n(28 + 17 * Math.sin(i * 0.42))} cy={n(41.200 - 1.800 * (1 - Math.cos(i * 0.42)))} r=".95" fill="#fff" opacity=".9" />)}
        <Mark owner={owner} x={28} y={26} size={12.500} c={c.paint} line={c.deep} />
        {[-1, 1].map((k) => <g key={k}><path d={`M${28 + k * 8.500} 26.500C${28 + k * 11} 24 ${28 + k * 13.500} 24.500 ${28 + k * 16.500} 22`} stroke="#5d8d6c" strokeWidth=".9" fill="none" strokeLinecap="round" />{[[10.500, 25, 1], [13.500, 24.300, -1]].map(([x, y, up]) => <path key={x} d={`M${28 + k * x} ${y}q${k * 1.600} ${-2.600 * up} ${k * 3.600} ${-2.200 * up}q${-k * 0.600} ${2.200 * up} ${-k * 3.600} ${2.200 * up}Z`} fill="#8fbd96" stroke="#4b7a5b" strokeWidth=".45" />)}<circle cx={28 + k * 17} cy="21.500" r="1.300" fill={c.paint} /></g>)}
        <path d="M39 13C41.500 24 39.500 36 33 47H50V13Z" fill={c.line} opacity=".13" />
        <path d="M8 13C16 18.500 40 18.500 48 13V16.500C40 21.500 16 21.500 8 16.500Z" fill={c.shade} opacity=".35" />
        <path d="M12.800 19C13.300 25 14.300 30 16 33.500" stroke="#fff" strokeWidth="2.300" fill="none" strokeLinecap="round" opacity=".95" /><circle cx="17.800" cy="37.800" r="1.100" fill="#fff" opacity=".9" />
      </g>
      <path d={body} fill="none" stroke={c.line} strokeWidth="1.300" strokeLinejoin="round" />
      <ellipse cx="28" cy="13" rx="20.200" ry="4.400" fill="#fff" stroke={c.line} strokeWidth="1.300" /><ellipse cx="28" cy="13" rx="18.600" ry="3.500" fill={c.soft} />
      <g clipPath="url(#in)"><ellipse cx="28" cy="14.600" rx="17.800" ry="3.200" fill="url(#t)" /><path d="M13 15C18 12.800 30 12.400 40 13.300" stroke="#ffe2b0" strokeWidth=".9" fill="none" strokeLinecap="round" opacity=".85" /><circle cx="20" cy="15.600" r=".8" fill="none" stroke="#ffe2b0" strokeWidth=".4" /></g>
      <ellipse cx="28" cy="13" rx="19.500" ry="4" fill="none" stroke="url(#g)" strokeWidth="1.100" />
    </>
  );
}
/** The saucer that lies on a cup to keep it warm, 60 by 18. */
export function SaucerArt({ owner }) {
  const c = OF[owner], dish = "M2.500 12.500C8 7 17 4.800 30 4.800S52 7 57.500 12.500C58.600 13.800 57.600 15.400 55.800 15.400H4.200C2.400 15.400 1.400 13.800 2.500 12.500Z";
  return (
    <>
      <defs><linearGradient id="w" x1="0" x2="1" y1="0" y2=".1">{[[0, c.soft], [0.14, "#ffffff"], [0.5, c.white], [0.82, c.soft], [1, c.shade]].map(([o, k]) => <stop key={o} offset={o} stopColor={k} />)}</linearGradient><Rim id="g" /><clipPath id="d"><path d={dish} /></clipPath></defs>
      <path d="M20 5.600C20 1.600 40 1.600 40 5.600Z" fill={c.soft} stroke={c.line} strokeWidth="1.200" strokeLinejoin="round" /><path d="M22.500 4C26 2.700 31 2.600 34 3" stroke="#fff" strokeWidth="1" fill="none" strokeLinecap="round" />
      <path d={dish} fill="url(#w)" />
      <g clipPath="url(#d)"><path d="M0 12.200C8 8.900 18 7.700 30 7.700S52 8.900 60 12.200V14.400C52 11 42 9.900 30 9.900S8 11 0 14.400Z" fill={c.paint} />{[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => <circle key={i} cx={30 + i * 5.600} cy={n(8.800 + i * i * 0.130)} r=".7" fill="#fff" />)}<path d="M9 9.500C14 7 19 6.200 24 6" stroke="#fff" strokeWidth="1.500" fill="none" strokeLinecap="round" /></g>
      <path d={dish} fill="none" stroke={c.line} strokeWidth="1.200" strokeLinejoin="round" /><path d="M4 14.700H56" stroke="url(#g)" strokeWidth="1.200" strokeLinecap="round" />
    </>
  );
}
/** The knot between them, 24 by 24. */
export function KnotArt() {
  return (
    <>
      <defs><Round id="r" cx={0.36} cy={0.26} r={0.8} stops={[[0, "#ff9fae"], [0.4, "#ee3f5c"], [1, "#a8173a"]]} /></defs>
      <path d={HEART} transform="translate(2.600 3.200) scale(.2)" fill="#3f1622" opacity=".25" /><path d={HEART} transform="translate(2 1.800) scale(.2)" fill="url(#r)" stroke="#7d1231" strokeWidth="6" strokeLinejoin="round" />
      <path d="M6.400 9C6.600 7 7.800 6 9.600 5.900" stroke="#fff" strokeWidth="1.400" fill="none" strokeLinecap="round" /><Glint x={16.500} y={7.500} r={2} o={0.8} />
    </>
  );
}
