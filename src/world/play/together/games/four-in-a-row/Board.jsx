import { COLS, ROWS } from "../../../../../../shared/duo/four-in-a-row.js";
import "./four.css";

// What the board is made of: the pieces, and its painted front. The game and its show on the start page share them.

const MARKS = {
  a: "M12 20.200C6.700 16.600 3.700 13.700 3.700 10.100 3.700 7.700 5.600 5.800 8 5.800c1.700 0 3.100.9 4 2.400.9-1.500 2.300-2.400 4-2.400 2.400 0 4.300 1.900 4.300 4.300 0 3.600-3 6.500-8.300 10.100Z",
  b: "M12 3.300c.8 0 1.900 3.900 2.700 4.500s4.700.7 5 1.500-3 3.100-3.300 4 1 4.800.3 5.300-3.800-2.200-4.700-2.200-4 2.700-4.700 2.200.6-4.400.3-5.300-3.500-3.200-3.300-4 4.200-.9 5-1.500S11.200 3.300 12 3.300Z",
};
/** A turned wooden counter in its owner's colour: its edge, its painted face with a groove, one light on it, a heart or a star. */
export function Piece({ owner }) {
  return (
    <span className="four__piece" data-owner={owner}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle className="four-piece__edge" cx="50" cy="50" r="48" />
        <circle className="four-piece__face" cx="50" cy="46.500" r="42.500" />
        <circle className="four-piece__groove" cx="50" cy="46.500" r="33" />
        <path className="four-piece__mark" d={MARKS[owner]} transform="translate(22.400 17.500) scale(2.300)" />
        <path className="four-piece__light" d="M16.500 39C20 25 30.500 14.500 44.500 11.500" />
      </svg>
    </span>
  );
}

// The board's front, rim included, and its holes as one vector shape in board units (a repeated CSS
// mask drifts a pixel or two across seven columns). The board is 1000 wide and 6/7 as tall, with a
// 40-unit rim (4%, the same as the CSS padding the pieces' grid sits in), so holes and pieces line up.
const W = 1000;
const H = (W * 6) / 7;
const RIM = 40;
const CW = (W - 2 * RIM) / COLS;
const CH = (H - 2 * RIM) / ROWS;
const HOLE_R = CW * 0.41;
const n = (v) => v.toFixed(1);
const HOLES = Array.from({ length: COLS * ROWS }, (_, at) => [RIM + ((at % COLS) + 0.5) * CW, RIM + (Math.floor(at / COLS) + 0.5) * CH]);
const FRONT = `M0 0H${W}V${H}H0Z${HOLES.map(([x, y]) => `M${n(x - HOLE_R)} ${n(y)}a${n(HOLE_R)} ${n(HOLE_R)} 0 1 0 ${n(HOLE_R * 2)} 0a${n(HOLE_R)} ${n(HOLE_R)} 0 1 0 ${n(-HOLE_R * 2)} 0Z`).join("")}`;
// The light comes from above left: under the upper edge of every hole lies a shadow, on the lower one a light.
const SHADE = HOLES.map(([x, y]) => { const r = HOLE_R + 1; return `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 0 1 ${n(r * 2)} 0a${n(r)} ${n(r * 0.84)} 0 0 0 ${n(-r * 2)} 0Z`; }).join("");
const LIP = HOLES.map(([x, y]) => { const r = HOLE_R + 6; return `M${n(x - r * 0.72)} ${n(y + r * 0.7)}a${n(r)} ${n(r)} 0 0 0 ${n(r * 1.44)} 0`; }).join("");
// Lamps all round the rim, as on everything at a fair.
const LAMPS = [
  ...Array.from({ length: COLS + 1 }, (_, i) => [RIM + i * CW, RIM / 2]),
  ...Array.from({ length: ROWS - 1 }, (_, i) => [W - RIM / 2, RIM + (i + 1) * CH]),
  ...Array.from({ length: COLS + 1 }, (_, i) => [W - RIM - i * CW, H - RIM / 2]),
  ...Array.from({ length: ROWS - 1 }, (_, i) => [RIM / 2, H - RIM - (i + 1) * CH]),
];

export const Front = () => (
  <svg className="four__front" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
    <path className="four__shade" d={SHADE} />
    <path d={FRONT} fillRule="evenodd" />
    <path className="four__lip" d={LIP} />
    <g className="four__rims">
      {HOLES.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={HOLE_R} />
      ))}
    </g>
    <g className="four__lamps">
      {LAMPS.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r="8.500" />
      ))}
    </g>
  </svg>
);
/** Every other lamp lit, on a sheet of its own: when somebody has four they take turns, then all of them are on. */
export const Lit = ({ odd = false, quiet = false }) => (
  <svg className="four__lit" data-quiet={quiet || undefined} data-odd={odd || undefined} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
    {LAMPS.filter((_, i) => i % 2 === Number(odd)).map(([x, y]) => (
      <g key={`${x},${y}`}>
        <circle cx={x} cy={y} r="18" opacity=".4" />
        <circle cx={x} cy={y} r="10" />
      </g>
    ))}
  </svg>
);
