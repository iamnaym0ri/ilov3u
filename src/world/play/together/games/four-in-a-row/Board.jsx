import { memo } from "react";
import { Painted } from "../../../games/_solo/paint.jsx";
import { night } from "../_tables/parts.jsx";
import { BOARD, BackArt, FrontArt, H, LAMPS, SweetArt, W } from "./fair.jsx";
import "./four.css";

// What the board is made of, as pictures (fair.jsx draws them): the pieces, its back and its front. The game and its show on the
// start page share them. The board is 1000 wide and 6/7 as tall, with a 40-unit rim (4%, the same as the CSS padding the pieces'
// grid sits in), so holes and pieces line up.
const FREE = { width: null, height: null };

/** A pressed sweet in its owner's colour, a heart or a star on it; `ring`: a golden one round that (the last one, the winning four). */
export const Piece = memo(function Piece({ owner, ring = false }) {
  return (
    <span className="four__piece" data-owner={owner}>
      <Painted now id={`four:${owner}:${ring}`} box={[0, 0, 100, 100]} width={50} style={FREE}><SweetArt owner={owner} ring={ring} /></Painted>
    </span>
  );
});

/** The board's front, rim included, with real holes, and what's behind the pieces: one sees the fair through both. */
export const Front = memo(function Front() {
  const dark = night();
  return <Painted now id={`four:front:${dark}`} box={BOARD} width={390} className="four__front" style={FREE}><FrontArt dark={dark} /></Painted>;
});
export const Back = memo(function Back() {
  const dark = night();
  return <Painted id={`four:back:${dark}`} box={BOARD} width={390} className="four__back" style={FREE}><BackArt dark={dark} /></Painted>;
});
/** Every other lamp lit, on a sheet of its own: when somebody has four they take turns, then all of them are on. */
export const Lit = ({ odd = false, quiet = false }) => (
  <svg className="four__lit" data-quiet={quiet || undefined} data-odd={odd || undefined} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <radialGradient id={`four-glow-${odd}`}>
        <stop offset=".25" stopColor="#ffd35e" stopOpacity=".85" />
        <stop offset="1" stopColor="#ffc23d" stopOpacity="0" />
      </radialGradient>
    </defs>
    {LAMPS.filter((_, i) => i % 2 === Number(odd)).map(([x, y]) => (
      <g key={`${x},${y}`}>
        <circle cx={x} cy={y} r="38" fill={`url(#four-glow-${odd})`} />
        <circle cx={x} cy={y} r="9" fill="#fff3b8" />
        <circle cx={x} cy={y} r="4.500" fill="#fffdf0" />
      </g>
    ))}
  </svg>
);
