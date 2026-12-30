// The odd jar's things: blown glass with a brew in it, a cork, a label printed in colour, a satin ribbon, wax. Art for paint.jsx.
// What tells one jar from another (logic.js) stays easy to see: the colour, the picture and which way it looks, the ribbon, the shape
// of the seal, the lines across the cork, how many dots.
import { Fall, GOLD, Glint, Round, dice, n } from "../../_solo/charms.jsx";

const LIQUID = {
  lilac: { lit: "#e4d3ff", pale: "#c5a8f4", mid: "#9a78da", deep: "#5e3fa8", dark: "#3c2378" },
  pink: { lit: "#ffd9e4", pale: "#ff9fbd", mid: "#e96790", deep: "#a62d5a", dark: "#6e1238" },
  mint: { lit: "#d5f7e2", pale: "#92dbb4", mid: "#4fae83", deep: "#1f7354", dark: "#0d4835" },
  honey: { lit: "#fff0b8", pale: "#ffcf5e", mid: "#e8a127", deep: "#a86208", dark: "#6a3a04" },
};
const LINE = "#473a78";
const GLASS = "M27 20h26v9c0 3.500 2 5.500 6 7.500 7.500 4 12 9.500 12 18.500v33c0 8-4.500 12-12 12H21c-7.500 0-12-4-12-12V55c0-9 4.500-14.500 12-18.500 4-2 6-4 6-7.500Z";
const Across = ({ id, stops }) => <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">{stops.map(([o, c, a]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a} />)}</linearGradient>;

const PICTURE = {
  leaf: () => (
    <>
      <defs><Fall id="lf" stops={[[0, "#bfe8a8"], [0.5, "#7cc07c"], [1, "#3f8a58"]]} /></defs>
      <path d="M28 75.500C34 68 38.500 63 44.500 57" stroke="#23593c" strokeWidth="1.700" fill="none" strokeLinecap="round" /><path d="M31 71.500C29 60 35 50.500 51.500 48.500C52 64 44 72.500 31 71.500Z" fill="url(#lf)" stroke="#23593c" strokeWidth="1.200" strokeLinejoin="round" />
      <path d="M31.500 71C37 64 43 57 50.500 49.500M35 66.800L33 59.500M39.300 62L37.500 54.500M43.800 57L43 51M35.500 66.300L43.500 67M40 61.300L48 61.500M44.800 56L50.500 55.500" stroke="#e2f7cf" strokeWidth=".8" fill="none" strokeLinecap="round" />
    </>
  ),
  flower: () => (
    <>
      <defs><linearGradient id="pt" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="-14"><stop offset="0" stopColor="#d9517f" /><stop offset=".5" stopColor="#f58fb0" /><stop offset="1" stopColor="#ffd0de" /></linearGradient><Round id="ct" stops={[[0, "#ffe89a"], [1, "#d88f22"]]} /></defs>
      {[0, 72, 144, 216, 288].map((a) => <g key={a} transform={`translate(40 61) rotate(${a})`}><path d="M0 -1.500C-5 -4.500 -6 -11 -2.600 -13.500C-1.500 -14.300 -.6 -13.500 0 -12.300C.6 -13.500 1.500 -14.300 2.600 -13.500C6 -11 5 -4.500 0 -1.500Z" fill="url(#pt)" stroke="#9c2f57" strokeWidth=".9" strokeLinejoin="round" /><path d="M0 -4V-9.500M-1 -4.500L-2.600 -9M1 -4.500L2.600 -9" stroke="#b23a66" strokeWidth=".6" strokeLinecap="round" /></g>)}
      <circle cx="40" cy="61" r="3.500" fill="url(#ct)" stroke="#8a5212" strokeWidth=".8" />{[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cx={n(40 + Math.cos(a / 57.3) * 2)} cy={n(61 + Math.sin(a / 57.3) * 2)} r=".5" fill="#8a5212" />)}
    </>
  ),
  mushroom: () => (
    <>
      <defs><Round id="cp" cx={0.35} cy={0.2} r={0.95} stops={[[0, "#ff9a9f"], [0.4, "#e2465e"], [1, "#96183a"]]} /><Across id="st" stops={[[0, "#e0c4a4"], [0.4, "#fff9ee"], [1, "#cdaa86"]]} /></defs>
      <path d="M36.500 60.500c.4 5-.6 8.500-2.200 11.500 3.400 2.200 8 2.200 11.400 0-1.600-3-2.600-6.500-2.200-11.500Z" fill="url(#st)" stroke="#7a5238" strokeWidth="1.100" strokeLinejoin="round" /><path d="M39 64V71M41.500 64V71" stroke="#b8936f" strokeWidth=".6" />
      <path d="M27.500 61.500C27.500 41.500 52.500 41.500 52.500 61.500 45 64 35 64 27.500 61.500Z" fill="url(#cp)" stroke="#6b0f2a" strokeWidth="1.200" strokeLinejoin="round" />{[[35, 56.500, 2.200], [44.500, 54.500, 2.600], [39.500, 50, 1.500], [49, 59.500, 1.300], [31, 60, 1.100]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff6ea" stroke="#d9a390" strokeWidth=".4" />)}<path d="M30 56C31 51.500 34 48.500 37.500 47.500" stroke="#fff" strokeWidth="1.300" strokeOpacity=".8" fill="none" strokeLinecap="round" />
    </>
  ),
  heart: () => (
    <>
      <defs><Round id="ht" stops={[[0, "#ffb3c6"], [0.4, "#f0668a"], [1, "#b3214e"]]} /></defs>
      <path d="M40 72.500C31.500 67 27.500 62.300 27.500 57 27.500 49.500 37 47.500 40 54 43 47.500 52.500 49.500 52.500 57 52.500 62.300 48.500 67 40 72.500Z" fill="url(#ht)" stroke="#86143a" strokeWidth="1.200" strokeLinejoin="round" /><path d="M30.500 57.500C30.300 54.500 32 52.500 34.500 52.300" stroke="#fff" strokeWidth="1.700" fill="none" strokeLinecap="round" /><path d="M40 69.500C46 65.500 49.500 61.500 50 57.500" stroke="#86143a" strokeWidth=".8" strokeOpacity=".4" fill="none" strokeLinecap="round" />
    </>
  ),
};

/** A jar without its cork, 80 by 104. */
export function JarArt({ d }) {
  const c = LIQUID[d.liquid], Picture = PICTURE[d.label];
  return (
    <>
      <defs>
        <Across id="g" stops={[[0, "#b9b3e2"], [0.08, "#f1effd"], [0.3, "#ffffff"], [0.75, "#eeebfb"], [0.94, "#c9c3ea"], [1, "#a9a2d6"]]} />
        <Round id="l" cx={0.36} cy={0.3} r={0.85} stops={[[0, c.lit], [0.35, c.pale], [0.72, c.mid], [1, c.deep]]} /><Fall id="f" x1={0.5} x2={0.5} stops={[[0, c.dark, 0], [0.7, c.dark, 0], [1, c.dark, 0.5]]} />
        <clipPath id="b"><path d={GLASS} /></clipPath><Fall id="r" x1={0} x2={0.2} stops={[[0, "#ff8c9f"], [0.4, "#dd3354"], [1, "#96183a"]]} /><Fall id="p" x1={0.1} x2={0.9} stops={[[0, "#fffefa"], [0.7, "#fff6e4"], [1, "#efdcba"]]} /><Round id="w" stops={[[0, "#c6a4f0"], [0.5, "#8a62c4"], [1, "#4b2b84"]]} />
      </defs>
      <path d={GLASS} fill="url(#g)" />
      <g clipPath="url(#b)">
        {/* the brew, a little bluer where it's deep, its skin catching the light, bubbles going up */}
        <path d="M5 47.500C20 44 29 51 40 47.500S61 44 75 47.500V102H5Z" fill="url(#l)" /><path d="M5 47.500H75V102H5Z" fill="url(#f)" /><path d="M5 47.500C20 44 29 51 40 47.500S61 44 75 47.500V50.500C61 47 51 54 40 50.500S20 47 5 50.500Z" fill={c.lit} opacity=".85" />
        {[[15, 88, 1.700], [63, 84, 2], [66.500, 72, 1.200], [13.500, 72, 1.100], [58, 95, 1.300], [24, 95, 1.100], [67, 60, 0.9]].map(([x, y, r]) => <g key={`${x}`}><circle cx={x} cy={y} r={r} fill="#fff" opacity=".4" /><circle cx={n(x - r * 0.3)} cy={n(y - r * 0.3)} r={n(r * 0.4)} fill="#fff" /></g>)}
        <path d="M66 47C70 60 69.500 84 64 97" stroke="#fff" strokeWidth="2.200" strokeOpacity=".5" fill="none" strokeLinecap="round" /><path d="M16 97.500C30 99.500 50 99.500 62 97.500" stroke="#fff" strokeWidth="1.300" strokeOpacity=".5" fill="none" strokeLinecap="round" />
      </g>
      <path d={GLASS} fill="none" stroke={LINE} strokeWidth="1.900" strokeLinejoin="round" />
      <path d="M25.500 21.500H54.500" stroke={LINE} strokeWidth="5" strokeLinecap="round" /><path d="M25.500 21.500H54.500" stroke="#e8e5fa" strokeWidth="3" strokeLinecap="round" /><path d="M27 20.700H42" stroke="#fff" strokeWidth="1.200" strokeLinecap="round" />
      {/* the label: paper with a printed edge */}
      <path d="M22 45.500c0-1.200.8-2 2-2h32c1.200 0 2 .8 2 2V76c0 1.200-.8 2-2 2H24c-1.200 0-2-.8-2-2Z" transform="translate(.8 1.300)" fill={c.dark} opacity=".35" /><path d="M22 45.500c0-1.200.8-2 2-2h32c1.200 0 2 .8 2 2V76c0 1.200-.8 2-2 2H24c-1.200 0-2-.8-2-2Z" fill="url(#p)" stroke="#a88a5c" strokeWidth=".9" /><path d="M25 46.200H55V75.300H25Z" fill="none" stroke={GOLD.low} strokeWidth=".8" />{[[25, 46.200], [55, 46.200], [25, 75.300], [55, 75.300]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.300" fill="#fff6e4" stroke={GOLD.low} strokeWidth=".7" />)}
      <g transform={d.flip ? "translate(80 0) scale(-1 1)" : undefined}><Picture /></g>
      {/* light on the glass, over all of it */}
      <path d="M13 58C13 51 16 45.500 22 42C24 41 25 42.500 23.500 44C19.500 48 18 53 17.800 59V74C17.800 77 13 77 13 74Z" fill="#fff" opacity=".82" /><circle cx="15.400" cy="81" r="1.900" fill="#fff" opacity=".8" /><path d="M29.500 26V29.500C29.500 32 28.500 34 26.500 35.500" stroke="#fff" strokeWidth="1.900" fill="none" strokeLinecap="round" />
      {d.ribbon === "bow" && (
        <g stroke="#5f0c22" strokeWidth="1" strokeLinejoin="round">
          <path d="M25.500 25H54.500V31H25.500Z" fill="url(#r)" /><path d="M27 26.500H53" stroke="#ffc1cb" strokeWidth=".9" />
          <path d="M55 28c-1 5-5 9-9 12l4.500.5 1.500 4c4-4 6-10 6-16ZM55 28c6.500 2 11 7 10 12.500l-3.500-1.500-3 3c.5-5-1-10-3.500-14Z" fill="#b5203f" />
          <path d="M55 28C46 18 40 22 42 26.500S50 32 55 28ZM55 28C59 19.500 68.500 18.500 69.500 24S61 31.500 55 28Z" fill="url(#r)" /><path d="M44 25C45.500 23.500 48 24 50 25.500M60 25C62 22.500 65 21.500 67 23" stroke="#ffd3da" strokeWidth="1.300" fill="none" strokeLinecap="round" /><circle cx="55" cy="28" r="2.900" fill="#e8455f" /><circle cx="54.200" cy="27.200" r=".9" fill="#ffd3da" stroke="none" />
        </g>
      )}
      {d.seal === "round" && <><path d="M40 31.700C43 31 46.300 33.300 46.200 36.500C47 39.500 44.500 43.300 41 43.200C37.500 44 33.700 41.300 34 38C33.300 34.500 36.500 31.500 40 31.700Z" fill="#2c1456" opacity=".35" transform="translate(.6 1.200)" /><path d="M40 31.700C43 31 46.300 33.300 46.200 36.500C47 39.500 44.500 43.300 41 43.200C37.500 44 33.700 41.300 34 38C33.300 34.500 36.500 31.500 40 31.700Z" fill="url(#w)" stroke="#351a68" strokeWidth="1" /><circle cx="40" cy="37.400" r="3.500" fill="none" stroke="#351a68" strokeWidth=".9" strokeOpacity=".7" /><path d="M36.300 35.700C37 34.300 38.300 33.500 39.800 33.500" stroke="#fff" strokeWidth="1.100" strokeOpacity=".85" fill="none" strokeLinecap="round" /></>}
      {d.seal === "diamond" && <><path d="m40 30.500 7 7-7 7-7-7Z" fill="#2c1456" opacity=".35" transform="translate(.6 1.200)" /><path d="m40 30.500 7 7-7 7-7-7Z" fill="url(#w)" stroke="#351a68" strokeWidth="1" strokeLinejoin="round" /><path d="m40 33.700 3.800 3.800-3.800 3.800-3.800-3.800Z" fill="none" stroke="#351a68" strokeWidth=".9" strokeOpacity=".7" strokeLinejoin="round" /><path d="M35.500 36.500L39.300 32.700" stroke="#fff" strokeWidth="1.100" strokeOpacity=".85" strokeLinecap="round" /></>}
      {Array.from({ length: d.dots }, (_, i) => { const x = 40 + (i - (d.dots - 1) / 2) * 11; return <g key={i}><circle cx={x + 0.4} cy="89.400" r="3.500" fill={c.dark} opacity=".45" /><circle cx={x} cy="88.500" r="3.400" fill="#fffaf0" stroke={LINE} strokeWidth="1.100" /><circle cx={x - 1} cy="87.500" r="1.100" fill="#fff" /><path d={`M${x + 0.300} 91A2.600 2.600 0 0 0 ${x + 2.500} 88.800`} stroke="#c9b9d9" strokeWidth=".9" fill="none" strokeLinecap="round" /></g>; })}
      <Glint x={63} y={52} r={3.500} />
    </>
  );
}
/** Its cork, 36 by 23, with one line across it or two. */
export function JarCorkArt({ lines }) {
  const r = dice(11);
  return (
    <>
      <defs><Across id="k" stops={[[0, "#8a5a33"], [0.2, "#efc893"], [0.5, "#cf9a63"], [0.85, "#9c673a"], [1, "#6d4122"]]} /></defs>
      <path d="M4 3.500H32L30 20.500H6Z" fill="url(#k)" stroke="#5a3216" strokeWidth="1.600" strokeLinejoin="round" /><ellipse cx="18" cy="3.800" rx="14" ry="1.900" fill="#f3d3a3" stroke="#5a3216" strokeWidth="1.100" />
      {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={n(7 + r() * 22)} cy={n(12.300 + r() * 0.8 + (i % 2 ? 6 : -4))} r={n(0.4 + r() * 0.4)} fill="#7a4a26" opacity=".7" />)}
      {[10, 15.800].slice(0, lines).map((y) => <g key={y}><path d={`M6 ${y}H30`} stroke="#6d3f1c" strokeWidth="2" /><path d={`M6 ${y + 1.300}H30`} stroke="#f8dcb0" strokeWidth=".8" strokeOpacity=".8" /></g>)}
    </>
  );
}
/** On top of the cupboard, 340 by 62: a teapot, two bowls, a plant that hangs down a little. */
export function OnTopArt() {
  return (
    <>
      <defs><Round id="t" cx={0.34} cy={0.25} r={0.9} stops={[[0, "#ffe6cc"], [0.4, "#f7b27c"], [0.8, "#d9834a"], [1, "#a95626"]]} /><Across id="b1" stops={[[0, "#86a8d4"], [0.25, "#e2edfb"], [0.6, "#a9c4e8"], [1, "#6485b8"]]} /><Across id="b2" stops={[[0, "#c5d6ec"], [0.25, "#ffffff"], [0.6, "#e8f0fb"], [1, "#a5bbda"]]} /><Across id="p" stops={[[0, "#c96a63"], [0.25, "#ffc4bb"], [0.55, "#ee9d95"], [1, "#b85a55"]]} /><Fall id="lf" stops={[[0, "#b5e2ab"], [0.5, "#6fb57d"], [1, "#2f7350"]]} /></defs>
      {[[84, 24], [174, 22], [258, 20]].map(([x, w]) => <ellipse key={x} cx={x} cy="60.500" rx={w} ry="2" fill="#2a1a10" opacity=".25" />)}
      <path d="M66 30c-16-6-18 14-4 18" fill="none" stroke="#7d3c17" strokeWidth="5.500" strokeLinecap="round" /><path d="M66 30c-16-6-18 14-4 18" fill="none" stroke="#f0a56c" strokeWidth="3.300" strokeLinecap="round" /><path d="M104 40c10-2 10-14 18-15l3 3c-8 6-6 20-22 24z" fill="url(#t)" stroke="#7d3c17" strokeWidth="1.200" strokeLinejoin="round" />
      <path d="M62 40c0-13 9-20 22-20s22 7 22 20c0 8-4 15-9 20H71c-5-5-9-12-9-20z" fill="url(#t)" stroke="#7d3c17" strokeWidth="1.300" strokeLinejoin="round" /><path d="M72 23c3-5 7-7 12-7s9 2 12 7c-6 2.500-18 2.500-24 0z" fill="#e0935c" stroke="#7d3c17" strokeWidth="1.100" strokeLinejoin="round" /><circle cx="84" cy="13" r="3.200" fill={GOLD.mid} stroke={GOLD.deep} strokeWidth=".9" />
      <g transform="translate(86 42)">{[0, 72, 144, 216, 288].map((a) => <path key={a} d="M0 -1C-3.500 -3 -3.800 -7.500 0 -8.500C3.800 -7.500 3.500 -3 0 -1Z" fill="#fff3ee" stroke="#c04a5f" strokeWidth=".6" transform={`rotate(${a})`} />)}<circle r="1.900" fill="#f5b93c" stroke="#8a5212" strokeWidth=".5" /></g><path d="M74 48C70 46 69 42 70 39M98 48C102 46 103 42 102 39" stroke="#3f7a4d" strokeWidth="1.300" fill="none" strokeLinecap="round" /><path d="M66.500 41C66.500 34 70 28.500 76 26" fill="none" stroke="#fff" strokeWidth="2.200" strokeOpacity=".85" strokeLinecap="round" />
      <path d="M148 46h52c-1 8-7 14-14 14h-24c-7 0-13-6-14-14z" fill="url(#b1)" stroke="#2f5080" strokeWidth="1.200" strokeLinejoin="round" /><path d="M150 50.500H198" stroke="#fff" strokeWidth="1.400" strokeDasharray="3 2.500" /><path d="M152 33h44c-1 8-6 13-12 13h-20c-6 0-11-5-12-13z" fill="url(#b2)" stroke="#2f5080" strokeWidth="1.200" strokeLinejoin="round" /><path d="M153.500 37.500H194.500" stroke="#5476cb" strokeWidth="1.500" /><ellipse cx="174" cy="33" rx="22" ry="2" fill="#d2dff2" stroke="#2f5080" strokeWidth=".9" />
      {[["M252 38c-16-20-26-14-28-8 8 0 16 4 24 10z", "M250 37C243 31 234 29 226 30"], ["M256 36c-6-20 2-32 10-32 4 10 0 22-6 32z", "M258 35C258 24 261 13 265.500 6"], ["M262 38c8-18 22-20 28-12-8 2-16 8-22 14z", "M264 37C271 31 280 27 288 26.500"], ["M253 37C243 22 243 11 249 7C255 15 258 26 257 37Z", "M255 36C252 26 250 17 249.300 9.500"]].map(([d, v]) => <g key={d}><path d={d} fill="url(#lf)" stroke="#1f5238" strokeWidth="1.100" strokeLinejoin="round" /><path d={v} stroke="#dcf5cb" strokeWidth=".9" fill="none" strokeLinecap="round" /></g>)}
      <path d="M276 40c12 0 17 6 17 18" fill="none" stroke="#1f5238" strokeWidth="1.500" strokeLinecap="round" />{["M284 44c5-5 10-3 11 0-4 4-8 4-11 0z", "M293 54c5-3 9 0 9 3-4 2-8 1-9-3z", "M289 49c-5-1-8 2-8 5 4 1 7 0 8-5z"].map((d) => <path key={d} d={d} fill="url(#lf)" stroke="#1f5238" strokeWidth=".9" />)}
      <path d="M238 38h40l-5 22h-30z" fill="url(#p)" stroke="#7d2f34" strokeWidth="1.200" strokeLinejoin="round" /><path d="M236 36.500H280V42.500H236Z" fill="url(#p)" stroke="#7d2f34" strokeWidth="1.200" strokeLinejoin="round" /><path d="M239 38.500H258" stroke="#fff" strokeWidth="1.200" strokeOpacity=".8" strokeLinecap="round" />
    </>
  );
}
