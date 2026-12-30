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

/** A felt pen: a pale shaft with a ring in its colour, the nib, and the cap over it (`cap`). Light and shade are see-through, so every ink has them. */
function Felt({ cap }) {
  return (
    <>
      <path className="ink-pen__nib" d="M18.500 28 20 15.800C20.300 13.200 23.700 13.200 24 15.800L25.500 28Z" /><path className="ink-pen__gleam" d="M20.200 26 21 17H22L21.600 26Z" />
      <path className="ink-pen__neck" d="M14 42.500 17 27H27L30 42.500Z" /><path className="ink-pen__dim" d="M24 28H26.500L29.200 42H25.500Z" /><path className="ink-pen__rib" d="M16.400 32H27.700M15.600 36H28.500" />
      <path className="ink-pen__shaft" d="M11 46C11 43 12.500 41.500 15 41.500H29C31.500 41.500 33 43 33 46V122H11Z" />
      <path className="ink-pen__ring" d="M11 56H33V69H11Z" /><path className="ink-pen__rib" d="M11 53.500H33M11 71.500H33" />
      <path className="ink-pen__dim" d="M27.500 42.500H29C31 42.500 32 44 32 46V122H27.500Z" /><path className="ink-pen__dim" d="M30 44C31.500 44.500 32 45 32 47V122H30Z" /><path className="ink-pen__gleam" d="M13.200 47C13.200 45 13.800 44 15 43.800V122H13.200ZM16.400 44H17.200V122H16.400Z" />
      <path className="ink-pen__print" d="M22 78V104M19 80.500C20 77.500 24 77.500 25 80.500" />
      {cap && (
        <g className="ink-pen__cap">
          <path className="ink-pen__hood" d="M9.500 50V20C9.500 11 14 7 22 7S34.500 11 34.500 20V50C34.500 52 33.500 53 31.500 53H12.500C10.500 53 9.500 52 9.500 50Z" />
          <path className="ink-pen__dim" d="M27 8.500C31.500 10 33.700 13.500 33.700 20V50C33.700 51.500 33 52.200 31.500 52.200H27Z" /><path className="ink-pen__dim" d="M31 12C33 14 33.700 16.500 33.700 20V50C33.700 51.500 33 52 31.500 52.200H31Z" />
          <path className="ink-pen__gleam" d="M12.800 20C12.800 15 14 12.500 16.800 11V46H12.800Z" /><path className="ink-pen__gleam ink-pen__gleam--thin" d="M18.600 12V46" /><path className="ink-pen__rib" d="M10 45.500H34M10 48.500H34" />
          <path className="ink-pen__clip ink-pen__clip--under" d="M29.500 17H35C37 17 38 18 38 20V39" /><path className="ink-pen__clip" d="M29.500 17H35C37 17 38 18 38 20V39" />
        </g>
      )}
    </>
  );
}
/** A wax crayon in its paper sleeve. */
function Wax() {
  return (
    <>
      <path className="ink-pen__wax" d="M12 44 16.600 18.500C17 15.500 19 14.300 21.500 14.200C24.500 14 26.800 15.200 27.200 18L32 44Z" />
      <path className="ink-pen__dim" d="M24.500 15.200C26 15.700 26.800 16.800 27 18.500L31.400 43H26.800Z" /><path className="ink-pen__gleam" d="M16.200 41 19.400 19.500C19.600 18 20.800 17.600 21.500 17.800L19.200 41Z" /><path className="ink-pen__rib" d="M18 25.500 20 26.400M23.500 23 25.500 22.300M16.700 35 19 35.800M25 32.500 27.500 31.500M22 38.500 24.500 39" />
      <path className="ink-pen__sleeve" d="M10 46C10 43.500 11 42 13 42H31C33 42 34 43.500 34 46V122H10Z" /><path className="ink-pen__fold" d="M10.800 45.500 14 44 18 45.300 22.500 43.800 27 45.200 33.200 44" />
      <path className="ink-pen__band" d="M10 51.500H34M10 71C13 67.500 16 67.500 19 71S25 74.500 28 71 32 68 34 70M10 75.500C13 72 16 72 19 75.500S25 79 28 75.500 32 72.500 34 74.500" /><path className="ink-pen__plate" d="M15 57.500H29V64.500H15Z" />
      <path className="ink-pen__dim" d="M27 42.800H31C32.500 42.800 33.200 44 33.200 46V122H27Z" /><path className="ink-pen__dim" d="M30.500 42.900C32.500 43 33.200 44 33.200 46V122H30.500Z" /><path className="ink-pen__gleam" d="M12 47V122H13.600V46Z" />
    </>
  );
}
/** The rubber: worn round at the end, in a blue sleeve. */
function Rubber() {
  return (
    <>
      <path className="ink-pen__gum" d="M8 46V25C8 18 12 14.500 19 14.500H27C33 14.500 36 18 36 23V46Z" />
      <path className="ink-pen__gumdim" d="M29 15C33.500 15.500 35.200 18.500 35.200 23V46H29Z" /><path className="ink-pen__gumlight" d="M11.500 41V26C11.500 21 13.500 18.500 18 18" /><path className="ink-pen__gumdim" d="M20 16.500 26 15.500 34 18.500 30 20 24 18.800Z" /><path className="ink-pen__crumb" d="M17 26l1.500.6M24 31l1.600-.5M16 36l1.400.4M27 24l1 .8" />
      <path className="ink-pen__cover" d="M6 44H38V122H6Z" /><path className="ink-pen__stripe" d="M6.800 55H37.200M6.800 62.500H37.200" /><path className="ink-pen__stripe ink-pen__stripe--red" d="M6.800 58.700H37.200" />
      <path className="ink-pen__gumdim" d="M30 44.800H37.200V122H30Z" /><path className="ink-pen__gleam" d="M8 45.500H10V122H8Z" />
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
