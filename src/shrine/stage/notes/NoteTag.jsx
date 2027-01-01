// The little folded paper tucked behind a thing with a note in it, drawn in the things' own sheet (96 by 120): most of
// it peeks out at the left of the foot, wherever that is for this one, so it never covers what it belongs to.
import { memo } from "react";
import { ink } from "../items/materials.js";

/** Where each one's foot begins on the left. */
const LEFT = { cream: 12, lavender: 28, rose: 35, flower: 30, tulips: 30, tea: 16, cake: 12, mochi: 10, star: 27, heart: 21, cherry: 13, moon: 17, shell: 11, key: 15, bow: 15, crane: 26, fireflies: 24, bunny: 28, globe: 18, snowflake: 24, pumpkin: 11, mugs: 18, ramen: 18, mixtape: 12, record: 13, snapshot: 18, ticket: 9, book: 15, boat: 12, plant: 26, lantern: 24, cat: 8, birds: 13 };

/** The corner it hangs by, in shares of the sheet: 92% along the paper and 96% down it, where the paper lies. (The whole sheet
 * swings round it, not a part of the drawing: that the phone does by itself.) */
const corner = (left) => `${(((left + 9.68) / 96) * 100).toFixed(2)}% 84.66%`;

export const NoteTag = memo(function NoteTag({ of }) {
  const left = LEFT[of] ?? 18;
  return (
    <svg className="it-layer it-tag it-tag__swing" style={{ transformOrigin: corner(left) }} viewBox="0 0 96 120" aria-hidden="true" focusable="false">
      <g transform={`translate(${left - 21} 87) rotate(-13) scale(.86)`}>
          <path d="M1.5 4.5Q1.5 2 4 2H31Q33.5 2 33.5 4.5V23Q33.5 25.5 31 25.5H4Q1.5 25.5 1.5 23Z" fill={ink("paper", 1)} stroke={ink("paper", 4)} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M3 4L15.4 13.2Q17.5 14.8 19.6 13.2L32 4" fill={ink("paper", 3)} stroke={ink("paper", 4)} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          <path d="M17.5 21.6C12.6 18.2 10.4 15.9 10.4 13.3A3.7 3.7 0 0 1 17.5 11.8A3.7 3.7 0 0 1 24.6 13.3C24.6 15.9 22.4 18.2 17.5 21.6Z" fill={ink("red", 2)} stroke={ink("paper", 1)} strokeWidth="1.6" paintOrder="stroke" />
      </g>
    </svg>
  );
});
