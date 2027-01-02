// Its four needs, as four small jars: kibble, water, hearts, and something to play with, each as full as it is right now. On its card
// they stand on a low bench; in its sheet each stands on a button that fills it.
import { memo } from "react";
import { needWords } from "../../lib/pet.js";

const INK = "#46152a";
const L = { stroke: INK, strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" };

// What's in them: each a pile 22 wide, its top at 0, as deep as the jar.
const grain = (x, y, turn, color, key) => <path key={key} d="M-2.700 0C-2.600-1.900-.9-2.300.2-1.600 1.700-2.500 3-1.200 2.700.3 2.500 1.900.8 2.300-.2 1.600-1.500 2.300-2.700 1.500-2.700 0Z" transform={`translate(${x} ${y}) rotate(${turn})`} fill={color} />;
const KIBBLE = [[2.5, 2.6], [7, 0.8], [11.6, 0.2], [16, 1.2], [20, 3], [4.6, 5.8], [9.4, 4.4], [14, 4.8], [18.6, 6.6], [2, 9.4], [7, 9], [11.8, 8.8], [16.4, 9.8], [20.6, 11], [4.4, 13], [9.4, 13], [14.2, 13.6], [18.6, 14.6], [2.4, 16.800], [7, 17.400], [11.800, 17.600], [16.400, 18.400], [20.600, 19], [4.600, 21.400], [9.600, 21.800], [14.400, 22.200], [19, 22.600]];
const love = (x, y, k, color, key, light) => (
  <g key={key} transform={`translate(${x} ${y}) scale(${k})`}>
    <path d="M0 4.400C-3.400 2.200-5.400.2-5.400-2.200-5.400-4-4-5-2.700-4.900-1.400-4.800-.4-4 0-2.900.4-4 1.400-4.800 2.700-4.900 4-5 5.400-4 5.400-2.200 5.400.2 3.400 2.200 0 4.400Z" fill={color} />
    <path d="M-3.700-2.400c.2-.7.700-1.100 1.400-1.100" fill="none" stroke={light} strokeWidth="1.100" strokeLinecap="round" />
  </g>
);
const HEARTS = [[4, 3.4, 0.86, 0], [11.4, 2, 0.95, 1], [18.4, 3.8, 0.86, 2], [7.6, 9.6, 0.95, 2], [15, 9.8, 0.95, 0], [3.4, 15.400, 0.9, 1], [11.200, 16.400, 0.98, 0], [18.800, 16, 0.9, 1], [7, 22.400, 0.95, 0], [15, 22.800, 0.95, 2]];
const LOVE = [["#e0475b", "#ffb3bd"], ["#f58ca0", "#ffd9df"], ["#b9a1ea", "#e6dbff"]];
const PILES = {
  food: (cat) => (
    <>
      <path d="M0 5C3 1 7 0 11 0s8 1 11 5v23H0Z" fill={cat ? "#b9633f" : "#9a5d2c"} />
      {KIBBLE.map(([x, y], i) => grain(x, y + 1.400, (i * 67) % 180, i % 3 ? (cat ? "#e59a6c" : "#cf8a4c") : cat ? "#f6c69a" : "#ebb878", i))}
    </>
  ),
  water: () => (
    <>
      <path d="M0 2.200C4 .2 7.400.2 11 1.800S18.400 3.400 22 1.400V28H0Z" fill="#7fbdec" />
      <path d="M0 2.200C4 .2 7.400.2 11 1.800S18.400 3.400 22 1.400v3C18.400 6.400 14.600 6.400 11 4.800S4 3.200 0 5.200Z" fill="#b9e0fb" />
      <path d="M14 11.600c1.900 2.200 2.900 3.600 2.900 5a2.900 2.900 0 0 1-5.800 0c0-1.400 1-2.800 2.900-5Z" fill="#d8effe" opacity=".9" />
      <circle cx="5.400" cy="11" r="1.300" fill="#d8effe" /><circle cx="7.600" cy="17.400" r=".9" fill="#d8effe" />
    </>
  ),
  company: () => <>{HEARTS.map(([x, y, k, c], i) => love(x, y + 2, k, LOVE[c][0], i, LOVE[c][1]))}</>,
  play: (cat) => (
    <>
      {[[5.400, 5.600], [16.400, 6.200], [10.800, 14.200], [1, 14.600], [20.600, 15], [5.400, 23], [16.400, 23.400]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${i * 50})`}>
          <circle r="5.300" fill={cat ? ["#ee7a90", "#b9a1ea", "#8fc3ea"][i % 3] : "#cfe06a"} stroke={INK} strokeWidth="1" strokeOpacity=".55" />
          {cat ? <path d="M-4.300-2.600C-1.600-4 1.800-3.800 4.200-2.400M-5-.2C-2-2 2-1.800 4.800.2M-4.200 2.800C-1.600.8 1.600.9 4 2.800" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1" strokeLinecap="round" /> : <path d="M-4.600-2.400C-2-1.600 0-2.800.4-5.200M4.600 2.400C2 1.600 0 2.800-.4 5.200" fill="none" stroke="#fffbe0" strokeWidth="1.300" strokeLinecap="round" />}
        </g>
      ))}
    </>
  ),
};

/** One of them. `much`: 0 to 1; what's nearly empty stands open. `size`: how wide, px. */
export const Jar = memo(function Jar({ kind, much, cat = false, size = 30 }) {
  const low = much < 0.34;
  return (
    <span className="ph-jar" data-low={low || undefined} style={{ width: size, height: size * 1.2 }} aria-hidden="true">
      <svg className="ph-jar__back" viewBox="0 0 30 36" focusable="false">
        <path d="M6.500 8.500C4 10 3 12 3 14.500V29c0 3.400 2 5.200 5.400 5.200h13.200c3.400 0 5.400-1.800 5.400-5.200V14.500c0-2.500-1-4.500-3.500-6Z" className="ph-jar__glass" />
      </svg>
      <span className="ph-jar__in">
        <svg viewBox="0 0 22 28" focusable="false" style={{ transform: `translate3d(0, ${((1 - (0.13 + 0.87 * much)) * 84).toFixed(1)}%, 0)` }}>
          {PILES[kind](cat)}
        </svg>
      </span>
      <svg className="ph-jar__front" viewBox="0 0 30 36" focusable="false">
        <path d="M6.400 15.500v11.500" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" opacity=".75" />
        <path d="M6.500 8.500C4 10 3 12 3 14.500V29c0 3.400 2 5.200 5.400 5.200h13.200c3.400 0 5.400-1.800 5.400-5.200V14.500c0-2.500-1-4.500-3.500-6Z" fill="none" {...L} strokeWidth="2" />
        <path d="M7.400 6.800h15.200v3H7.400Z" className="ph-jar__glass" {...L} />
        <g className="ph-jar__lid">
          <path d="M6.600 2.600h16.800c.9 0 1.500.5 1.500 1.300v1.900c0 .8-.6 1.300-1.500 1.300H6.600c-.9 0-1.500-.5-1.500-1.300V3.900c0-.8.600-1.300 1.500-1.300Z" fill="#dba66f" {...L} />
          <path d="M8 4.200h9" stroke="#f3cfa0" strokeWidth="1.200" strokeLinecap="round" />
        </g>
      </svg>
    </span>
  );
});

const KEYS = ["food", "water", "company", "play"];
/** The four of them on their low bench. */
export function Jars({ how, cat, size = 29 }) {
  return (
    <span className="ph-shelf" aria-hidden="true">
      <span className="ph-shelf__row">
        {KEYS.map((key) => (
          <Jar key={key} kind={key} much={how.needs[key]} cat={cat} size={size} />
        ))}
      </span>
      <svg className="ph-shelf__board" viewBox="0 0 160 22" preserveAspectRatio="none" focusable="false">
        <path d="M14 7h7l-2 14h-6ZM146 7h-7l2 14h6Z" fill="var(--pt-wood-deep)" stroke={INK} strokeWidth="1.600" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <path d="M19 11.500h122v3.600H18.600Z" fill="var(--pt-wood-deep)" stroke={INK} strokeWidth="1.400" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <path d="M3 2h154c1 0 1.800.8 1.800 1.800v2.400c0 1-.8 1.800-1.800 1.800H3c-1 0-1.800-.8-1.800-1.800V3.800C1.200 2.800 2 2 3 2Z" fill="var(--pt-wood)" stroke={INK} strokeWidth="1.700" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <path d="M4 3.600h152" stroke="#fff" strokeWidth="1" opacity=".45" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}

const DOES = { food: ["feed", "fed"], water: ["give water", "water"], company: ["cuddle", "stroked"], play: ["play", "played"] };
export function Needs({ how, name, cat, onDo, resting = false }) {
  const words = needWords(how);
  return (
    <div className="pt-needs">
      {KEYS.map((key) => (
        <button key={key} type="button" className="pt-need" onClick={() => onDo(DOES[key][1])} aria-label={`${DOES[key][0]}. ${name}: ${words[key]}`}>
          <Jar kind={key} much={how.needs[key]} cat={cat} size={42} />
          <span className="pt-need__words">
            <b>{DOES[key][0]}</b>
            <span>{key === "play" && resting ? "too tired right now" : words[key]}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
