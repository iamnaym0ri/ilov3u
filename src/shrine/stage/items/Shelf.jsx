// The ledge itself: a plain wooden shelf on two small brackets, seen from a little above (the pale strip is its
// top, where things stand). And the match.
import { memo } from "react";
import { fx, ink } from "./materials.js";

const W = 382;
const shelf = (n) => `var(--shelf-${n})`;
/** A bracket under the board, `x` its outer edge, `to` 1 or -1: which way it curves. */
const bracket = (x, to) => `M${x} 23H${x + to * 26}V25.6C${x + to * 26} 27 ${x + to * 25} 27.6 ${x + to * 23.6} 27.6C${x + to * 15} 27.6 ${x + to * 10.6} 31 ${x + to * 10.6} 35.6C${x + to * 10.6} 37.2 ${x + to * 9.6} 38 ${x + to * 8} 38H${x + to * 2.6}C${x + to} 38 ${x} 37.2 ${x} 35.6Z`;

/** Drawn once, never moves. The top's back edge is at y 0, its front edge at y 12. */
export const Shelf = memo(function Shelf() {
  return (
    <svg className="ledge__shelf" viewBox={`0 0 ${W} 40`} aria-hidden="true" focusable="false">
      {/* its shadow on the wall: one flat shape, a little down and to the right */}
      <path d={`M14 14H${W - 4}V27C${W - 4} 30 ${W - 6} 31 ${W - 9} 31H18C15 31 14 30 14 27Z`} fill="var(--it-shadow)" />
      {[bracket(34, 1), bracket(W - 34, -1)].map((d) => (
        <g key={d}>
          <path d={d} transform="translate(5 3)" fill="var(--it-shadow)" />
          <path d={d} fill={shelf(3)} stroke={shelf(4)} strokeWidth="1.5" strokeLinejoin="round" />
        </g>
      ))}
      {/* the top, a little narrower at the back */}
      <path d={`M12 .8H${W - 12}L${W - 3} 13H3Z`} fill={shelf(1)} stroke={shelf(4)} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M58 5.4H112M126 5.4H140M232 8.4H300M312 8.4H322" stroke={shelf(2)} strokeWidth="1.5" strokeLinecap="round" />
      {/* the front edge */}
      <path d={`M5 12H${W - 5}C${W - 2.4} 12 ${W - 1} 13.4 ${W - 1} 16V20C${W - 1} 22.6 ${W - 2.4} 24 ${W - 5} 24H5C2.4 24 1 22.6 1 20V16C1 13.4 2.4 12 5 12Z`} fill={shelf(2)} />
      <path d={`M1.6 19.4H${W - 1.6}V20C${W - 1.6} 22.6 ${W - 2.4} 24 ${W - 5} 24H5C2.4 24 1.6 22.6 1.6 20Z`} fill={shelf(3)} />
      <path d={`M7 14.6H${W - 40}M${W - 33} 14.6H${W - 28}`} stroke="var(--shelf-shine)" strokeWidth="1.6" strokeLinecap="round" />
      <path d={`M5 12H${W - 5}C${W - 2.4} 12 ${W - 1} 13.4 ${W - 1} 16V20C${W - 1} 22.6 ${W - 2.4} 24 ${W - 5} 24H5C2.4 24 1 22.6 1 20V16C1 13.4 2.4 12 5 12Z`} fill="none" stroke={shelf(4)} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
});

/**
 * A match, struck beside the wick, brought to it and shaken out (items.css "the match", 2.6 s in all).
 * `x`, `y`: the wick, on the candle's own sheet of 96 by 120.
 */
export const Match = ({ x, y }) => (
  <span className="it-match" style={{ left: `${(x / 96) * 100}%`, top: `${(y / 120) * 100}%` }} aria-hidden="true">
    <span className="it-match__hand">
      <svg className="it-match__stick" viewBox="0 0 60 40" focusable="false">
        <path d="M5 7L57 33" stroke={ink("wood", 4)} strokeWidth="5.4" strokeLinecap="round" />
        <path d="M5 7L57 33" stroke={ink("wood", 1)} strokeWidth="2.6" strokeLinecap="round" />
        <ellipse cx="6.4" cy="7.4" rx="5" ry="3.8" transform="rotate(27 6.4 7.4)" fill={ink("red", 2)} stroke={ink("red", 4)} strokeWidth="1.4" />
        <ellipse className="it-match__burnt" cx="6.4" cy="7.4" rx="5" ry="3.8" transform="rotate(27 6.4 7.4)" fill={ink("ink", 2)} />
      </svg>
      <i className="it-match__glow" />
      <svg className="it-match__spark" viewBox="0 0 40 40" focusable="false">
        {[0, 52, 98, 150, 205, 258, 310].map((a, i) => (
          <path key={a} d={`M20 ${12 - (i % 3) * 2.4}V${6 - (i % 2) * 4}`} transform={`rotate(${a} 20 20)`} stroke={i % 2 ? "var(--it-flame-mid)" : "var(--it-flame-light)"} strokeWidth="1.9" strokeLinecap="round" />
        ))}
      </svg>
      <svg className="it-match__flame" viewBox="0 0 24 44" focusable="false">
        <path d="M12 1C15 11 21.6 18 21.6 28.6C21.6 37 17.6 42.6 12 42.6C6.4 42.6 2.4 37 2.4 28.6C2.4 18 10 13 12 1Z" fill={fx("flame")} />
        <path d="M12 17C13.6 23 17 26.6 17 32.4C17 37 15 40.4 12 40.4C9 40.4 7 37 7 32.4C7 26.6 11 23.6 12 17Z" fill="var(--it-flame-white)" />
      </svg>
      <svg className="it-match__smoke" viewBox="0 0 24 44" focusable="false">
        <path d="M12 42C7 34 17 29 12 20C8.6 13 14 9 13 3" fill="none" stroke="var(--it-steam)" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    </span>
  </span>
);
