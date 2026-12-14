import { characterMarkup } from "../../shared/logo/duo.js";
import { GLYPH_BOX } from "../../shared/logo/art.js";
import "../../shared/logo/duo.css";

// The two little characters of the logo ("<" and "3", shared/logo/duo.js), standing side by side
// with happy faces, over an empty state's words (#413: they show in the notes & letters section's
// empty states only). A still picture: no movement, so nothing to turn off for Reduce Motion.
const CAST = ["lt", "three"];
const HEIGHT = 46;

export default function DuoEmpty({ children, className = "" }) {
  return (
    <div className={`duo-empty ${className}`}>
      <span className="duo-empty__cast" aria-hidden="true">
        {CAST.map((who) => (
          <span
            key={who}
            className={`duo-empty__one duo-empty__one--${who}`}
            style={{ width: `${(HEIGHT * GLYPH_BOX[who].w) / GLYPH_BOX[who].h}px`, height: `${HEIGHT}px` }}
            // characterMarkup is our own drawing (the logo's glyphs and faces), never user text.
            dangerouslySetInnerHTML={{ __html: characterMarkup(who) }}
          />
        ))}
      </span>
      <p className="duo-empty__words">{children}</p>
    </div>
  );
}
