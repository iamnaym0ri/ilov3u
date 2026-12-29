import { COLS, ROWS } from "../../../../../../shared/duo/four-in-a-row.js";
import { Mark } from "../../Players.jsx";
import "./four.css";

// What the board is made of: the pieces, and its wooden front. The game and its show on the start page share them.

export function Piece({ owner }) {
  return (
    <span className="four__piece" data-owner={owner}>
      <Mark owner={owner} />
    </span>
  );
}

// The board's front, rim included, and its holes as one vector shape in board units (a repeated CSS
// mask drifts a pixel or two across seven columns). The board is 1000 wide and 6/7 as tall, with a
// 24-unit rim (2.4%, the same as the CSS padding the pieces' grid sits in), so holes and pieces line up.
const W = 1000;
const H = (W * 6) / 7;
const RIM = 24;
const CW = (W - 2 * RIM) / COLS;
const CH = (H - 2 * RIM) / ROWS;
const HOLE_R = CW * 0.41;
const HOLES = Array.from({ length: COLS * ROWS }, (_, at) => [RIM + ((at % COLS) + 0.5) * CW, RIM + (Math.floor(at / COLS) + 0.5) * CH]);
const FRONT = `M0 0H${W}V${H}H0Z${HOLES.map(([x, y]) => `M${(x - HOLE_R).toFixed(2)} ${y.toFixed(2)}a${HOLE_R.toFixed(2)} ${HOLE_R.toFixed(2)} 0 1 0 ${(HOLE_R * 2).toFixed(2)} 0a${HOLE_R.toFixed(2)} ${HOLE_R.toFixed(2)} 0 1 0 ${(-HOLE_R * 2).toFixed(2)} 0Z`).join("")}`;
// Two or three long strokes of grain, between the rows, where no hole cuts them short.
const GRAIN = [1, 3, 5].map((row, i) => { const y = RIM + row * CH; return `M${40 + i * 90} ${y - 3}c${W * 0.24} ${i % 2 ? 9 : -7} ${W * 0.46} ${i % 2 ? -8 : 8} ${W * 0.66} 1`; }).join("");

export const Front = () => (
  <svg className="four__front" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
    <path d={FRONT} fillRule="evenodd" />
    <path className="four__grain" d={GRAIN} />
    <g className="four__rims">
      {HOLES.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={HOLE_R} />
      ))}
    </g>
  </svg>
);
