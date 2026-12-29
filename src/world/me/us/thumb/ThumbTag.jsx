// The little card on the Us page that opens the place for the thumb: it hangs from the heart between the two of them, on
// the same yarn. While the other one is holding out a thumb it glows and tugs at its thread.
import { useRef } from "react";
import { haptic } from "../../../../lib/native.js";
import { openThumb, useThumb } from "../../../../lib/thumb.js";
import { still } from "../../../../shared/edit/motion.js";
import { TinyPrints } from "./Prints.jsx";
import "./thumb.css";

export default function ThumbTag({ name }) {
  const { theirs } = useThumb();
  const card = useRef(null);
  return (
    <button type="button" className="tk-tag" data-theirs={theirs || undefined} data-calm={still() || undefined} aria-label={theirs ? `thumb kiss. ${name} is holding out a thumb.` : "thumb kiss"} aria-haspopup="dialog" onClick={() => (haptic("light"), openThumb(card.current))}>
      <span className="tk-tag__hang">
        <svg className="tk-tag__thread" width="2" height="20" viewBox="0 0 2 20" aria-hidden="true">
          <path d="M1 0v19" stroke="var(--mat-yarn-line)" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <span className="tk-tag__glow" />
        <span ref={card} className="tk-tag__card">
          <TinyPrints size={27} />
        </span>
      </span>
    </button>
  );
}
