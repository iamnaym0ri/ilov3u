// What lies on the table in folded monsters: the paper with its folds (what is folded away peeks out behind it), the three parts as a
// small folded strip, the name tags, and the drawn signs on the buttons.
import { PARTS } from "../../../../../../shared/duo/folded-monsters.js";
import { Mark } from "../../Players.jsx";

/** What is folded away: the parts already drawn stand out over the upper edge, the ones to come under the lower one. */
export function Layers({ part }) {
  return (
    <span className="fold-layers" aria-hidden="true">
      {part > 1 && <i className="fold-layers__up fold-layers__up--2" />}
      {part > 0 && <i className="fold-layers__up" />}
      {part < 1 && <i className="fold-layers__down fold-layers__down--2" />}
      {part < 2 && <i className="fold-layers__down" />}
    </span>
  );
}

/** The paper from above, small: three parts between its folds, who draws which, and where we are. */
export function Parts({ order, part, who }) {
  return (
    <span className="fold-parts" aria-hidden="true">
      {PARTS.map((name, index) => (
        <span key={name} data-owner={order[index]} data-state={index < part ? "done" : index === part ? "now" : "later"}>
          <span>
            <b>{name}</b>
            <i>
              <Mark owner={order[index]} />
              {who(order[index])}
            </i>
          </span>
        </span>
      ))}
    </span>
  );
}

const line = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" };
export const BookIcon = ({ size = 21 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} {...line} aria-hidden="true">
    <path d="M12 6.800C9.800 5 6.500 4.500 3.500 5V18.500C6.500 18 9.800 18.500 12 20.300 14.200 18.500 17.500 18 20.500 18.500V5C17.500 4.500 14.200 5 12 6.800ZM12 6.800V20" />
    <path d="M7.700 13.800C5.700 12.500 5.200 11 6 10.200 6.700 9.600 7.500 9.900 7.700 10.700 7.900 9.900 8.800 9.600 9.400 10.200 10.200 11 9.700 12.500 7.700 13.800Z" fill="currentColor" strokeWidth="0.8" />
  </svg>
);
const PIPS = { 1: [[12, 12]], 2: [[8, 8], [16, 16]], 3: [[7.5, 7.5], [12, 12], [16.5, 16.5]], 4: [[8, 8], [16, 8], [8, 16], [16, 16]], 5: [[7.5, 7.5], [16.5, 7.5], [12, 12], [7.5, 16.5], [16.5, 16.5]], 6: [[8, 7], [16, 7], [8, 12], [16, 12], [8, 17], [16, 17]] };
export const Die = ({ n = 5 }) => (
  <svg className="fold-die" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
    <rect x="2.500" y="2.500" width="19" height="19" rx="5" fill="#fffdf8" stroke="currentColor" strokeWidth="2.200" />
    {PIPS[n].map(([x, y]) => (
      <circle key={`${x}-${y}`} cx={x} cy={y} r="1.900" fill="currentColor" />
    ))}
  </svg>
);
/** The heart that keeps the folded paper shut. */
export const Seal = () => (
  <svg className="fold-seal" viewBox="0 0 48 46" aria-hidden="true">
    <path className="fold-seal__edge" d="M24 42C6 30 3 21 5 14 8 4 20 4 24 12 28 4 40 4 43 14 45 21 42 30 24 42Z" />
    <path className="fold-seal__light" d="M11 17C11.500 12.500 14.500 10.500 17.500 11" />
  </svg>
);
/** A bit of the red thread, from the paper down to a tag. */
export const Cord = () => (
  <svg className="fold-cord" viewBox="0 0 20 24" aria-hidden="true">
    <path d="M10 24C4 16 4 8 9 0M10 24C16 16 16 8 12 0" />
  </svg>
);
