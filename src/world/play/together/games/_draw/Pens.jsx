// What the drawing games draw with: felt pens (doodle post) or wax crayons (folded monsters), and the rubber. Standing in their tray
// (Kit.jsx) or running over the paper while a drawing is played again (Sketch.jsx). The tip is at 22,14 of 44 by 120, the shaft goes down.
import { INKS } from "../../../../../../shared/duo/drawing.js";

/** Each ink's outline and its light side: a deep and a pale tone of its own. */
const TONES = [
  ["#2a1a32", "#74587f"],
  ["#a02d5e", "#f9a5c5"],
  ["#22629b", "#95cbf6"],
  ["#22693f", "#90d6ae"],
  ["#a06f0e", "#fce18e"],
  ["#63371f", "#cd9a7d"],
];
export const inkTones = (ink) => ({ "--ink": INKS[ink], "--ink-deep": TONES[ink][0], "--ink-pale": TONES[ink][1] });

/** A felt pen: a pale shaft with a ring in its colour, the nib, and the cap over it (`cap`). */
function Felt({ cap }) {
  return (
    <>
      <path className="ink-pen__nib" d="M18.500 27 20 15.500C20.300 13 23.700 13 24 15.500L25.500 27Z" />
      <path className="ink-pen__neck" d="M14 42 17 27H27L30 42Z" />
      <path className="ink-pen__shaft" d="M11 46C11 43 12.500 41.500 15 41.500H29C31.500 41.500 33 43 33 46V122H11Z" />
      <path className="ink-pen__side" d="M26 42.500H29C31 42.500 32 44 32 46V122H26Z" />
      <path className="ink-pen__ring" d="M11 56H33V68H11Z" />
      {cap && (
        <g className="ink-pen__cap">
          <path className="ink-pen__hood" d="M9.500 50V20C9.500 11 14 7 22 7S34.500 11 34.500 20V50C34.500 52 33.500 53 31.500 53H12.500C10.500 53 9.500 52 9.500 50Z" />
          <path className="ink-pen__light" d="M14.500 20C14.500 16 15.500 14 17.500 13V46H14.500Z" />
          <path className="ink-pen__clip" d="M29.500 17H35C37 17 38 18 38 20V39" />
        </g>
      )}
    </>
  );
}
/** A wax crayon in its paper sleeve. */
function Wax() {
  return (
    <>
      <path className="ink-pen__wax" d="M12 44 17 17C17.600 13.500 26.400 13.500 27 17L32 44Z" />
      <path className="ink-pen__light" d="M17.500 40 20.500 19.500H22.500L21 40Z" />
      <path className="ink-pen__sleeve" d="M10 46C10 43.500 11 42 13 42H31C33 42 34 43.500 34 46V122H10Z" />
      <path className="ink-pen__side ink-pen__side--wax" d="M27.500 42H31C33 42 34 43.500 34 46V122H27.500Z" />
      <path className="ink-pen__band" d="M10 52H34M10 72C13 68.500 16 68.500 19 72S25 75.500 28 72S32 69 34 71" />
    </>
  );
}
/** The rubber: worn round at the end, in a blue sleeve. */
function Rubber() {
  return (
    <>
      <path className="ink-pen__gum" d="M8 46V25C8 18 12 14.500 19 14.500H27C33 14.500 36 18 36 23V46Z" />
      <path className="ink-pen__gumlight" d="M13 40V26C13 22 14.500 20 18 19.500" />
      <path className="ink-pen__cover" d="M6 44H38V122H6Z" />
      <path className="ink-pen__stripe" d="M6 56H38M6 63H38" />
    </>
  );
}

export function Pen({ kind = "felt", rubber = false, cap = false }) {
  return (
    <svg className="ink-pen__art" viewBox="0 0 44 120" aria-hidden="true">
      {rubber ? <Rubber /> : kind === "wax" ? <Wax /> : <Felt cap={cap} />}
    </svg>
  );
}
