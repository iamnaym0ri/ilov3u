// What a hill shows before it's laid out (round 13; roadDraw.js says when that is): its own ground with the road on it, five
// plain shapes that cost a phone next to nothing. Without it a very fast flick ends, for a moment, on one bare colour.
//   · `Bed`: in every hill, in its own place, seen only as long as the hill itself isn't there (roadPage.css);
//   · `bedOf`: the first hills as one picture behind the whole road. It doesn't scroll, so it's painted as the road opens, and
//     it's what shows where a phone hasn't painted the road itself yet.
import { memo } from "react";
import { u } from "./roadLife.jsx";
import { EDGED, ROAD } from "./roadPath.jsx";
import { WIDE, hill } from "./roadWay.js";

const UP = 13; // so far its piece of the road reaches up over the edge of the hill (as in roadPath.jsx)
const DOWN = 26; // and the ground under the next one

/** [d, colour, width; none: it's filled], from the ground up. `way`: its road, `land` `tone` `lines`: of the light (roadLight.js). */
const shapes = ({ i, h, way, land, tone, lines }) => [
  [hill(i, h + DOWN), land.body],
  [hill(i), land.crest, 5],
  [way, tone.edge, EDGED],
  [way, tone.road, ROAD],
  [way, lines.pink, 4.5],
];
export const Bed = memo(function Bed({ i, h, way, land, tone, lines }) {
  return (
    <svg className="stop__bed" viewBox={`0 ${-UP} ${WIDE} ${h + UP + DOWN}`} style={{ top: u(-UP), height: u(h + UP + DOWN) }} aria-hidden="true" focusable="false">
      {shapes({ i, h, way, land, tone, lines }).map(([d, colour, w], k) => <path key={k} d={d} fill={w ? "none" : colour} stroke={w ? colour : undefined} strokeWidth={w} />)}
    </svg>
  );
});

/** `hills`: as many as fill a screen, each as `Bed` has them. → a picture for css, as wide as the road. */
export function bedOf(hills) {
  let y = 0;
  const all = hills.map((one) => {
    const drawn = shapes(one).map(([d, colour, w]) => `<path d="${d}" ${w ? `fill="none" stroke="${colour}" stroke-width="${w}"` : `fill="${colour}"`}/>`).join("");
    y += one.h;
    return `<g transform="translate(0 ${y - one.h})">${drawn}</g>`;
  });
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${y}" width="${WIDE}" height="${y}">${all.join("")}</svg>`)}")`;
}
