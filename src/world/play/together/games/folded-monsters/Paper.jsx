// What lies on the table in folded monsters: the paper with its folds (what is folded away peeks out behind it), the three parts as a
// small folded strip, the name tags, and the drawn signs on the buttons.
import { PARTS } from "../../../../../../shared/duo/folded-monsters.js";
import { Painted, usePicture } from "../../../games/_solo/paint.jsx";
import { Mark } from "../../Players.jsx";
import { useFibre } from "../_tables/paper.jsx";
import { CordArt, CoverArt, DieArt, SealArt, night } from "./fold-art.jsx";

const FREE = { width: null, height: null }; // (fold.css says how large)
/** For fold.css: the paper's fibres, and the cloth cover of the monster book. */
export function usePapers() {
  const dark = night(), cover = usePicture(`fold:cover:${dark}`, <CoverArt dark={dark} />, [0, 0, 120, 120], 120);
  return { ...useFibre(), ...(cover && { "--fold-cover": `url("${cover}")` }) };
}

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
export const Die = ({ n = 5 }) => <Painted now id={`fold:die:${n}`} box={[0, 0, 24, 24]} width={26} className="fold-die"><DieArt of={n} /></Painted>;
/** The heart that keeps the folded paper shut. */
export const Seal = () => <Painted now id="fold:seal" box={[0, 0, 48, 46]} width={64} className="fold-seal" style={FREE}><SealArt /></Painted>;
/** A bit of the red thread, from the paper down to a tag. */
export const Cord = () => <Painted now id="fold:cord" box={[0, 0, 20, 24]} width={20} className="fold-cord" style={FREE}><CordArt /></Painted>;
