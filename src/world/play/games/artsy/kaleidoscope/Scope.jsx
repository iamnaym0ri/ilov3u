import { memo } from "react";
import { usePicture, usePiece } from "../../_solo/paint.jsx";
import { PAPERS, SIZE, symmetry } from "./logic.js";
import { plate, ring, shine, stand } from "./scopeArt.js";

// Where the kaleidoscope stands and what it is made of: the evening in the window, the brass ring, the cradle, the plate, the seams of its mirrors.

export const Evening = memo(() => (
  <svg className="kal-window" viewBox="0 0 414 896" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect className="kal-sky" x="-20" y="-20" width="454" height="936" />
    <path className="kal-sky-low" d="M-20 470C80 440 150 476 230 456S380 430 440 452V916H-20Z" />
    <path className="kal-moon" d="M352 168C334 167 322 181 325 196 328 210 343 217 357 210 345 208 337 200 337 188 337 179 343 171 352 168Z" />
    <g className="kal-stars">
      <path d="M58 176l2.500 6 6 2.500-6 2.500-2.500 6-2.500-6-6-2.500 6-2.500Z" />
      <path d="M112 140l1.700 4 4 1.700-4 1.700-1.700 4-1.700-4-4-1.700 4-1.700Z" />
      <path d="M290 146l1.700 4 4 1.700-4 1.700-1.700 4-1.700-4-4-1.700 4-1.700Z" />
      <path d="M30 262l1.700 4 4 1.700-4 1.700-1.700 4-1.700-4-4-1.700 4-1.700Z" />
      <path d="M388 300l1.700 4 4 1.700-4 1.700-1.700 4-1.700-4-4-1.700 4-1.700Z" />
    </g>
    <path className="kal-hill" d="M-20 612C40 560 96 556 152 594 206 540 300 540 344 588 380 566 410 566 440 584V916H-20Z" />
    <path className="kal-hill kal-hill--near" d="M-20 654C60 622 140 640 210 660S360 640 440 628V916H-20Z" />
    <g className="kal-bars">
      <path className="kal-bar" d="M92-20h14v936h-14ZM308-20h14v936h-14ZM-20 344h454v14H-20Z" />
      <path className="kal-bar-edge" d="M92-20V344M106-20V344M308-20V344M322-20V344M-20 344H92M106 344H308M322 344H434M-20 358H92M106 358H308M322 358H434M92 358V916M106 358V916M308 358V916M322 358V916" />
    </g>
  </svg>
));

// The ring, the light on it, the cradle and the plate are drawn in scopeArt.js; here they're the pictures of them, `wide` px across.
const ROUND = [-6, -6, 412, 412], STAND = [0, 226, 400, 240];
const sharp = (wide) => Math.ceil(wide / 20) * 20; // (a few px more or less aren't a new picture)
export const useScope = (wide, paper) => ({
  ring: usePiece("kal:ring", () => ({ svg: ring() }), ROUND, sharp(wide * 1.03), { soon: true })?.url,
  stand: usePiece("kal:stand", () => ({ svg: stand() }), STAND, sharp(wide), { soon: true })?.url,
  shine: usePiece(`kal:shine:${paper.shade[0]}`, () => ({ svg: shine(paper) }), ROUND, sharp(wide * 1.03), { soon: true })?.url,
});
/** What turns: brass with a milled edge, leaves and five stones in it, a ruby at its top. */
export const Ring = memo(({ url }) => (url ? <img className="kal-picture kal-picture--round" src={url} alt="" draggable="false" /> : null));
/** The light on the ring and on the glass: it doesn't turn with them. */
export const Shine = memo(({ url }) => (url ? <img className="kal-picture kal-picture--round" src={url} alt="" draggable="false" /> : null));
/** What holds it: two arms of walnut on a foot, a brass screw where each has the ring. */
export const Stand = memo(({ url }) => (url ? <img className="kal-picture kal-picture--stand" src={url} alt="" draggable="false" /> : null));
/** The plates: only the one that's on is painted, the gradient under it is there at once. */
export function Plates({ paper, wide }) {
  const dusty = usePicture(`kal:plate:${paper.id}`, () => ({ svg: plate(paper) }), [31, 31, 338, 338], sharp(wide * 0.845));
  return (
    <span className="kal-papers" aria-hidden="true">
      {PAPERS.map((each) => <span key={each.id} data-on={each === paper || undefined} style={{ background: lit(each) }}>{each === paper && dusty && <img src={dusty} alt="" draggable="false" />}</span>)}
    </span>
  );
}
/** A paper with the light behind it. */
export const lit = ({ lit: [a, b, c] }) => `radial-gradient(circle at 50% 44%, ${a}, ${b} 38%, ${c} 72%)`;

export const Guides = memo(({ n, mirror, colour }) => {
  const lines = symmetry(mirror ? n * 2 : n, false).map(({ angle }) => angle);
  return (
    <svg className="kal-guides" viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
      {lines.map((angle) => (
        <line key={angle} x1={SIZE / 2} y1={SIZE / 2} x2={SIZE / 2 + Math.cos(angle - Math.PI / 2) * SIZE} y2={SIZE / 2 + Math.sin(angle - Math.PI / 2) * SIZE} stroke={colour} strokeWidth="2" />
      ))}
    </svg>
  );
});

/** The first time: a hand draws one little curve in the top slice while its copies bloom around it. It goes with the first touch. */
export function Coach({ n, mirror, calm, leaving, night }) {
  const d = "M500 452C482 404 548 384 532 330S470 262 510 214";
  return (
    <div className="kal-coach" data-leaving={leaving || undefined} data-night={night || undefined} aria-hidden="true">
      <svg viewBox="0 0 1000 1000">
        {symmetry(n, mirror).map(({ angle, flip }, i) => (
          <path key={i} d={d} pathLength="100" className="kal-coach__stroke" data-main={i === 0 || undefined} strokeDasharray={calm ? undefined : "100 100"} transform={`translate(500 500) rotate(${(angle * 180) / Math.PI})${flip ? " scale(1 -1)" : ""} translate(-500 -500)`}>
            {!calm && <animate attributeName="stroke-dashoffset" values="100;0;0" keyTimes="0;0.72;1" dur="2.8s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .25 1;0 0 1 1" />}
          </path>
        ))}
        <g>
          <g transform="translate(-55 -14) scale(2.7)">
            <path className="kal-coach__hand" d="M18 33V11.4C18 8 20.2 5.8 23 5.8S28 8 28 11.4V25c1.4-2 5.900-1.700 6.600 1.300 1.700-1.700 5.800-.9 6.200 2.300 1.700-1 4.800.2 4.800 3.400v6C45.600 47 40 52.500 32 52.500c-8 0-11.500-3.500-14.500-8.500l-7.200-10.400c-1.800-2.900 1.700-6.100 4.500-4z" />
          </g>
          {calm ? <animateMotion dur="0.01s" fill="freeze" path={d} keyPoints="1;1" keyTimes="0;1" /> : <animateMotion dur="2.8s" repeatCount="indefinite" path={d} keyPoints="0;1;1" keyTimes="0;0.72;1" calcMode="spline" keySplines=".45 0 .25 1;0 0 1 1" />}
        </g>
      </svg>
    </div>
  );
}
