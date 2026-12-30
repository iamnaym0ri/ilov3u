// What grows in the two word games (Bloom.jsx): flowers, sprouts, buds, petals. Art for _solo/paint.jsx: plain functions of props.
import { mix } from "../../../games/artsy/bouquet/colour.js";
import { Fall, Round, TAU, at, n } from "../../../games/_solo/charms.jsx";

const TONES = [["#fff0f4", "#f79dbd", "#d95f8d", "#8f2c57"], ["#f6f0ff", "#bfa8f2", "#8b6bd2", "#4d3591"], ["#fffbe4", "#ffd57a", "#eba53a", "#8d5a13"], ["#fff3ea", "#ffb393", "#ea7f59", "#97401f"], ["#f0fdf5", "#98d9bd", "#52ad8a", "#256a51"]];
export const tones = TONES.length;
const LEAF = ["#dcf5b8", "#8dcb74", "#4f9a50", "#256035"];
const PETAL = "M0 1C-6-3-9-10-6.500-15.500C-4.800-18.800-1.400-18-0-15.300C1.400-18 4.800-18.800 6.500-15.500C9-10 6-3 0 1Z";

/** A flower from above, 40 by 40. */
export function BloomArt({ tone }) {
  const c = TONES[tone];
  return (
    <>
      <defs><Fall id="p" x1={0.5} x2={0.5} stops={[[0, c[0]], [0.4, c[1]], [1, c[2]]]} /><Round id="h" cx={0.38} cy={0.32} r={0.8} stops={[[0, "#fff2a6"], [0.5, "#ffc93f"], [1, "#d98d1b"]]} /></defs>
      <ellipse cx="21" cy="22.500" rx="16" ry="15.500" fill="#3a1a10" opacity=".22" />
      <g transform="translate(20 20.500)">
        {[36, 108, 180, 252, 324].map((t) => <path key={t} transform={`rotate(${t}) scale(.86)`} d="M0 0C-5-4-5-13 0-17C5-13 5-4 0 0Z" fill={LEAF[2]} stroke={LEAF[3]} strokeWidth="1" />)}
        {[0, 144, 288, 72, 216].map((t, i) => (
          <g key={t} transform={`rotate(${t})`}>
            <path d={PETAL} transform="translate(.9 .8)" fill={c[3]} opacity=".22" /><path d={PETAL} fill="url(#p)" stroke={c[3]} strokeWidth="1.300" strokeLinejoin="round" />
            <path d="M0-3V-12M-2-3.500C-3.500-7-4-10-3.600-13M2-3.500C3.500-7 4-10 3.600-13" fill="none" stroke={c[3]} strokeOpacity=".35" strokeWidth=".7" strokeLinecap="round" /><path d={i % 2 ? "M-5.400-14.500C-4.500-16.300-3-16.600-2-15.800" : "M-5.800-13C-5.200-16-3.600-16.900-2-16"} fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="1.200" strokeLinecap="round" />
          </g>
        ))}
        <circle r="5.600" cy=".5" fill={c[3]} opacity=".3" /><circle r="4.800" fill="url(#h)" stroke="#8d5a13" strokeWidth="1" />{Array.from({ length: 8 }, (_, i) => { const [x, y] = at((i / 8) * TAU, 3, 0, 0); return <circle key={i} cx={n(x)} cy={n(y)} r=".75" fill={i % 2 ? "#a5670f" : "#fff6c4"} />; })}
      </g>
    </>
  );
}
/** A sprout with two leaves, or with a bud on it, 40 by 40; it stands in a crumb of earth. */
export function SproutArt({ bud, tone = 0 }) {
  const c = TONES[tone];
  return (
    <>
      <defs><Fall id="a" x1={0} x2={1} y2={0.8} stops={[[0, LEAF[0]], [0.5, LEAF[1]], [1, LEAF[2]]]} /><Fall id="b" x1={1} x2={0} y2={0.8} stops={[[0, LEAF[0]], [0.45, LEAF[1]], [1, LEAF[2]]]} /><Fall id="p" x1={0.2} x2={0.8} stops={[[0, c[0]], [0.5, c[1]], [1, c[2]]]} /></defs>
      <ellipse cx="20.500" cy="37" rx="6.500" ry="2" fill="#2c140b" opacity=".3" />
      <path d="M20 38C20.800 31 19.200 26 20 18.500" fill="none" stroke={LEAF[3]} strokeWidth="4" strokeLinecap="round" /><path d="M19.800 37.500C20.500 31 19 26 19.800 18.500" fill="none" stroke={LEAF[1]} strokeWidth="1.800" strokeLinecap="round" />
      <path d="M20 28C12 29 6.500 24 6 16.500C14 15.500 20 20 20 28Z" fill="url(#a)" stroke={LEAF[3]} strokeWidth="1.300" strokeLinejoin="round" /><path d="M8.500 18.500C13 20 17 23 19 27M11 19.500V23M14.500 21.500L15 25.500M12.500 20L16.500 19.800" fill="none" stroke={LEAF[3]} strokeOpacity=".5" strokeWidth=".8" strokeLinecap="round" /><path d="M7.500 17.500C11 17.200 14.500 18.400 16.800 20.500" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="1.100" strokeLinecap="round" />
      <path d="M20 24.500C27.500 24.800 32.300 20.500 32.800 13.500C25.500 13 20.500 17 20 24.500Z" fill="url(#b)" stroke={LEAF[3]} strokeWidth="1.300" strokeLinejoin="round" /><path d="M30.500 15.500C26.500 17 23 20 21 23.500M28 16.500V19.800M25 18.500L24.500 22" fill="none" stroke={LEAF[3]} strokeOpacity=".5" strokeWidth=".8" strokeLinecap="round" /><path d="M31.300 14.700C28 14.500 25 15.500 23 17.500" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="1.100" strokeLinecap="round" />
      {bud && <><path d="M20 20.500C13.500 20 12.300 15 13.800 10.500C15 7 17.500 4 20 2C22.500 4 25 7 26.200 10.500C27.700 15 26.500 20 20 20.500Z" fill="url(#p)" stroke={c[3]} strokeWidth="1.300" strokeLinejoin="round" /><path d="M20 2.500C16.500 8 16.500 15 19 20M20 2.500C24 8 24 14 21.500 19.500" fill="none" stroke={c[3]} strokeOpacity=".5" strokeWidth=".9" /><path d="M15.500 11C16 9 17 7.200 18 6" stroke="#fff" strokeWidth="1.300" fill="none" strokeLinecap="round" /><path d="M13.300 15.500C14.500 21.500 25.500 21.500 26.700 15.500L23.300 17.600L20 14L16.700 17.600Z" fill={LEAF[1]} stroke={LEAF[3]} strokeWidth="1.100" strokeLinejoin="round" /></>}
    </>
  );
}
/** A petal, 20 by 32. */
export function PetalArt({ tone }) {
  const c = TONES[tone], d = "M10 30.500C3.500 23.500 2 15 3.800 8.400 5.200 4 7.500 1.600 10 1.600s4.800 2.400 6.200 6.800C18 15 16.500 23.500 10 30.500z";
  return <><defs><Fall id="p" x1={0.35} x2={0.65} stops={[[0, c[0]], [0.45, c[1]], [1, c[2]]]} /></defs><path d={d} fill="url(#p)" stroke={c[3]} strokeWidth="1.300" strokeLinejoin="round" /><path d="M10 27C9 19 9.500 12 10 6M8.500 23C6.500 18 6 13 7 8M11.500 23C13.500 18 14 13 13 8" fill="none" stroke={mix(c[2], c[3], 0.5)} strokeOpacity=".5" strokeWidth=".8" strokeLinecap="round" /><path d="M5.200 14C5 10 6 6.500 8 4" stroke="#fff" strokeOpacity=".9" strokeWidth="1.500" fill="none" strokeLinecap="round" /></>;
}
