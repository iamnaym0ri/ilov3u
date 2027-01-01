// The logo's two, as they stand about in the tour and sit on the sofa at the end: "<" is you, "3" is your person (shared/logo/duo.js
// draws them, the intro has shown them already). Here they only look one way or another and do one small thing at a time, in CSS.
import { useMemo } from "react";
import { GLYPH_AT, GLYPH_BOX } from "../../shared/logo/art.js";
import { characterMarkup } from "../../shared/logo/duo.js";
import "../../shared/logo/duo.css";

const em = (units) => `${Math.round(units) / 1000}em`;
/**
 * One of them, its feet where it's placed; 1em (font-size) is a thousand of the logo's units: it stands about .58em tall.
 * `look`: open, happy, asleep or oh; `act`: what it does just now (card.css, [data-act]).
 */
export function One({ who, look = "open", act = "", style }) {
  const [box, foot] = [GLYPH_BOX[who], GLYPH_AT[who].foot];
  const html = useMemo(() => ({ __html: characterMarkup(who) }), [who]);
  return (
    <span className={`fs-one fs-one--${who}`} data-look={look} data-act={act || undefined} style={style} aria-hidden="true">
      <span className="fs-one__act" style={{ left: em(box.x - foot.x), top: em(box.y - foot.y), width: em(box.w), height: em(box.h), transformOrigin: `${((foot.x - box.x) / box.w) * 100}% ${((foot.y - box.y) / box.h) * 100}%` }}>
        <span className="fs-one__breath" dangerouslySetInnerHTML={html} />
      </span>
    </span>
  );
}
