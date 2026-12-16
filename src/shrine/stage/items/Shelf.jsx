// The ledge itself: a painted wooden shelf seen from a little above (you see its top, where things
// stand), a rounded front edge, crocheted lace under it and its shadow on the wall. And the match.
import { memo } from "react";
import { fx, mat, tone } from "./materials.js";

const W = 382;
const SCALLOPS = 21;
const n1 = (v) => Math.round(v * 10) / 10;
const shelf = (n) => `var(--shelf-${n})`;

/** The lace's lower edge: scallops, each with its own small eyelets. */
function lace() {
  const from = 8;
  const step = (W - 16) / SCALLOPS;
  let edge = `M${from} 22`;
  const holes = [];
  for (let i = 0; i < SCALLOPS; i += 1) {
    const x = from + i * step;
    edge += `${i ? "" : `V29`}C${n1(x + step * 0.06)} 36.4 ${n1(x + step * 0.94)} 36.4 ${n1(x + step)} 29`;
    holes.push([n1(x + step / 2), 30.6, 1.5], [n1(x + step * 0.24), 28.6, 0.95], [n1(x + step * 0.76), 28.6, 0.95]);
  }
  return { edge: `${edge}V22Z`, holes, step, from };
}
const LACE = lace();

/** Drawn once, never moves. The top's back edge is at y 0, its front edge at y 13. */
export const Shelf = memo(function Shelf() {
  return (
    <svg className="ledge__shelf" viewBox={`0 0 ${W} 60`} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="shelf-top" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shelf(4)} />
          <stop offset=".3" stopColor={shelf(3)} />
          <stop offset="1" stopColor={shelf(1)} />
        </linearGradient>
        <linearGradient id="shelf-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shelf(1)} />
          <stop offset=".34" stopColor={shelf(2)} />
          <stop offset=".8" stopColor={shelf(3)} />
          <stop offset="1" stopColor={shelf(4)} />
        </linearGradient>
        <linearGradient id="shelf-side" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--it-shine)" stopOpacity=".4" />
          <stop offset=".3" stopColor="var(--it-shine)" stopOpacity="0" />
          <stop offset=".72" stopColor={shelf(5)} stopOpacity="0" />
          <stop offset="1" stopColor={shelf(5)} stopOpacity=".42" />
        </linearGradient>
      </defs>
      {/* its shadow on the wall, down and to the right */}
      <ellipse cx="198" cy="33" rx="196" ry="25" fill={fx("contact")} opacity=".55" />
      <ellipse cx="194" cy="28" rx="184" ry="11" fill={fx("contact")} opacity=".8" />
      {/* the lace: its shadow, the crochet, its holes and its picked-out edge */}
      <path d={LACE.edge} transform="translate(1.6 2.4)" fill="var(--it-shadow)" opacity=".26" />
      <path d={LACE.edge} fill={shelf("lace")} />
      <path d={LACE.edge} fill="none" stroke={shelf("lace-line")} strokeWidth=".7" opacity=".8" />
      {LACE.holes.map(([x, y, r]) => (
        <ellipse key={`${x} ${y}`} cx={x} cy={y} rx={r} ry={r * 1.1} fill={shelf("lace-hole")} />
      ))}
      {Array.from({ length: SCALLOPS }, (_, i) => {
        const x = LACE.from + (i + 0.5) * LACE.step;
        return <path key={i} d={`M${n1(x - 6)} 28.6C${n1(x - 4.6)} 32.8 ${n1(x + 4.6)} 32.8 ${n1(x + 6)} 28.6`} fill="none" stroke={shelf("lace-line")} strokeWidth=".5" strokeDasharray=".9 .9" opacity=".7" />;
      })}
      <path d={`M8 25.2H${W - 8}`} stroke={shelf("lace-line")} strokeWidth="1.1" strokeDasharray="1.1 2.2" opacity=".75" />
      <rect x="6" y="21" width={W - 12} height="4" fill="var(--it-shadow)" opacity=".2" />
      {/* the top, narrower at the back */}
      <path d={`M13 0H${W - 13}L${W - 2} 14H2Z`} fill="url(#shelf-top)" />
      <path d={`M13 0H${W - 13}L${W - 2} 14H2Z`} fill="url(#shelf-side)" />
      <path d={`M13 .4H${W - 13}`} stroke={shelf(5)} strokeWidth="1" opacity=".5" />
      <path d="M40 4.6C96 3.6 150 5.4 214 4.4M236 7.4C280 6.6 322 8 356 7.2M22 9.6C74 8.8 118 10.4 176 9.4" fill="none" stroke={shelf(4)} strokeWidth=".7" strokeLinecap="round" opacity=".5" />
      {/* the front edge, rounded over */}
      <path d={`M4.6 11.6H${W - 4.6}C${W} 11.6 ${W} 14 ${W} 17C${W} 21 ${W} 23.6 ${W - 5} 23.6H5C0 23.6 0 21 0 17C0 14 0 11.6 4.6 11.6Z`} fill="url(#shelf-front)" />
      <path d={`M4.6 11.6H${W - 4.6}C${W} 11.6 ${W} 14 ${W} 17C${W} 21 ${W} 23.6 ${W - 5} 23.6H5C0 23.6 0 21 0 17C0 14 0 11.6 4.6 11.6Z`} fill="url(#shelf-side)" />
      <path d={`M4 13.2H${W - 6}`} stroke="var(--shelf-shine)" strokeWidth="1.5" strokeLinecap="round" />
      <path d={`M8 20.6H${W - 8}`} stroke={shelf(5)} strokeWidth=".7" strokeLinecap="round" opacity=".45" />
      <path d={`M8 21.5H${W - 8}`} stroke="var(--shelf-shine)" strokeWidth=".7" strokeLinecap="round" opacity=".5" />
    </svg>
  );
});

/**
 * A match, struck beside the wick, brought to it and blown out (items.css "the match", 2.6 s in all).
 * `x`, `y`: the wick, on the candle's own sheet of 96 by 120.
 */
export const Match = ({ x, y }) => (
  <span className="it-match" style={{ left: `${(x / 96) * 100}%`, top: `${(y / 120) * 100}%` }} aria-hidden="true">
    <span className="it-match__hand">
      <svg className="it-match__stick" viewBox="0 0 60 40" focusable="false">
        <path d="M5 7.4L57 33.6" stroke={tone("wood", 5)} strokeWidth="4" strokeLinecap="round" />
        <path d="M5 6.6L57 32.8" stroke={tone("wood", 2)} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M6 6.2L40 23.4" stroke={tone("wood", 1)} strokeWidth="1" strokeLinecap="round" />
        <ellipse cx="6.4" cy="7.4" rx="5" ry="3.8" transform="rotate(27 6.4 7.4)" fill={mat("ruby", "s")} />
        <ellipse className="it-match__burnt" cx="6.4" cy="7.4" rx="4.6" ry="3.5" transform="rotate(27 6.4 7.4)" fill={tone("plum", 5)} />
      </svg>
      <i className="it-match__glow" />
      <svg className="it-match__spark" viewBox="0 0 40 40" focusable="false">
        {[0, 52, 98, 150, 205, 258, 310].map((a, i) => (
          <path key={a} d={`M20 ${12 - (i % 3) * 2.4}V${6 - (i % 2) * 4}`} transform={`rotate(${a} 20 20)`} stroke={i % 2 ? "var(--it-flame-mid)" : "var(--it-flame-light)"} strokeWidth="1.7" strokeLinecap="round" />
        ))}
      </svg>
      <svg className="it-match__flame" viewBox="0 0 24 44" focusable="false">
        <path d="M12 1C15 11 21.6 18 21.6 28.6C21.6 37 17.6 42.6 12 42.6C6.4 42.6 2.4 37 2.4 28.6C2.4 18 10 13 12 1Z" fill={fx("flame")} />
        <path d="M12 17C13.6 23 17 26.6 17 32.4C17 37 15 40.4 12 40.4C9 40.4 7 37 7 32.4C7 26.6 11 23.6 12 17Z" fill={fx("flamecore")} />
      </svg>
      <svg className="it-match__smoke" viewBox="0 0 24 44" focusable="false">
        <path d="M12 42C7 34 17 29 12 20C8.6 13 14 9 13 3" fill="none" stroke="var(--it-steam)" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    </span>
  </span>
);
