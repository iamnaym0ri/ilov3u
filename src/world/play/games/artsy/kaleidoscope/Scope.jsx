import { memo } from "react";
import { SIZE, symmetry } from "./logic.js";

// What the kaleidoscope is made of: the evening in the window behind it, the brass ring that turns, the wooden arms that hold it.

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

/** The ring, in 400 x 400: brass with ridges to grip, a ruby heart at its top and five small stones. */
export const Ring = memo(() => (
  <svg viewBox="0 0 400 400" aria-hidden="true">
    <circle className="kal-brass-line" cx="200" cy="200" r="186" strokeWidth="28" />
    <circle className="kal-brass" cx="200" cy="200" r="186" strokeWidth="23" />
    <circle className="kal-ridge" cx="200" cy="200" r="191.500" strokeWidth="8" strokeDasharray="4.500 7.533" />
    <circle className="kal-brass-line" cx="200" cy="200" r="171.500" strokeWidth="6" />
    <circle className="kal-brass-in" cx="200" cy="200" r="173" strokeWidth="3" />
    {[60, 120, 180, 240, 300].map((turn) => (
      <circle key={turn} className="kal-stone" cx="200" cy="13.500" r="4.600" transform={`rotate(${turn} 200 200)`} />
    ))}
    <path className="kal-ruby" d="M200 26C192 20.500 187.500 16 187.500 11 187.500 7.500 190.200 5 193.400 5 196.200 5 198.700 6.500 200 9 201.300 6.500 203.800 5 206.600 5 209.800 5 212.500 7.500 212.500 11 212.500 16 208 20.500 200 26Z" />
    <path className="kal-ruby-light" d="M191.500 11.500c0-1.800 1-3 2.600-3.200" />
  </svg>
));

/** The light on the ring and on the glass: it doesn't turn with them. */
export const Shine = memo(() => (
  <svg className="kal-shine" viewBox="0 0 400 400" aria-hidden="true">
    <path className="kal-shine__brass" d="M22.500 140A187 187 0 0 1 118 32.500" />
    <path className="kal-shine__brass kal-shine__brass--low" d="M372 268A187 187 0 0 1 300 358" />
    <path className="kal-shine__glass" d="M48 158A158 158 0 0 1 122 62" />
    <path className="kal-shine__glass" d="M44 186A158 158 0 0 1 45 178" />
  </svg>
));

/** What holds it: a foot on the sill and two arms, a brass pin where each has the ring. In 400 x 460. */
export const Stand = memo(() => (
  <svg className="kal-stand" viewBox="0 0 400 460" aria-hidden="true">
    <path className="kal-foot" d="M104 437h192c10 0 16 5 16 12v11H88v-11c0-7 6-12 16-12Z" />
    <path className="kal-wood-light" d="M106 444h66" />
    <path className="kal-wood" d="M42 296C62 346 104 384 158 396L176 440H224L242 396C296 384 338 346 358 296L380 306C360 360 318 398 266 414L256 440H144L134 414C82 398 40 360 20 306Z" />
    <path className="kal-wood-light" d="M37 316C58 358 92 388 134 402M364 318C350 346 332 366 312 380" />
    <circle className="kal-pin" cx="35" cy="302" r="8.500" />
    <circle className="kal-pin" cx="365" cy="302" r="8.500" />
    <path className="kal-pin-light" d="M31 300c.6-1.800 1.800-3 3.600-3.400M361 300c.6-1.800 1.800-3 3.600-3.400" />
  </svg>
));

export const Guides = memo(({ n, mirror, colour }) => {
  const lines = symmetry(mirror ? n * 2 : n, false).map(({ angle }) => angle);
  return (
    <svg className="kal-guides" viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
      {lines.map((angle) => (
        <line key={angle} x1={SIZE / 2} y1={SIZE / 2} x2={SIZE / 2 + Math.cos(angle - Math.PI / 2) * SIZE} y2={SIZE / 2 + Math.sin(angle - Math.PI / 2) * SIZE} stroke={colour} strokeWidth="2.500" strokeDasharray="6 12" strokeLinecap="round" />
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
