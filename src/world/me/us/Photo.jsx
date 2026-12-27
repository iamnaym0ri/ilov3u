// A round photo on the Us tab: their picture, else their initial on primary-soft; the ring they
// chose (plain, crochet, satin and gold foil are edges in us.css, all others are drawn: rings/); or the
// dashed slot of someone not here yet.
import { useRef } from "react";
import { useResting } from "../../../shared/resting.js";
import { DRAWN } from "./rings/list.js";
import { useRing } from "./rings/Ring.jsx";

/** From here up a ring is drawn whole and lives its whole story; under it a simpler drawing with one slow motion. */
const WHOLE = 72;
/** Under this a drawing would be mud: the picture stands alone. */
const LEAST = 36;

const Face = ({ picture, name }) => <span className="us-photo__img">{picture ? <img src={picture} alt="" /> : <span className="us-photo__initial">{(name || "·").slice(0, 1).toLowerCase()}</span>}</span>;

/** With a drawn ring round it. */
function Drawn({ picture, name, ring, size, life, flip, showy, together }) {
  const box = useRef(null);
  useResting(box);
  const small = size < WHOLE;
  const [back, front] = useRing(ring, box, { small, life: life ?? (small ? "soft" : "full"), flip, showy, together });
  return (
    <span ref={box} className="us-photo" data-ring={DRAWN.has(ring) ? undefined : ring || undefined} data-drawn={DRAWN.has(ring) || undefined} style={{ "--size": `${size}px` }} aria-hidden="true">
      {back}
      <Face picture={picture} name={name} />
      {front}
    </span>
  );
}

/**
 * The round photo: their picture, else their initial on primary-soft; a ring when they chose one. `flip`: a ring that
 * faces its partner is seen in a mirror (the one on the right). `life`, `showy`, `together`: rings/Ring.jsx.
 */
export function Photo({ picture, name, ring, size = 120, slot = false, ...how }) {
  if (slot)
    return (
      <span className="us-photo us-photo--slot" style={{ "--size": `${size}px` }} aria-hidden="true">
        <span className="us-photo__img" />
      </span>
    );
  if (how.showy || (DRAWN.has(ring) && size >= LEAST)) return <Drawn picture={picture} name={name} ring={ring} size={size} {...how} />;
  return (
    <span className="us-photo" data-ring={(!DRAWN.has(ring) && ring) || undefined} style={{ "--size": `${size}px` }} aria-hidden="true">
      <Face picture={picture} name={name} />
    </span>
  );
}


/** The small lock of "only … can change it" (us-profile v2 B1, C, K): the line set, 12 pt, in the text's colour. */
export function LockIcon({ size = 12 }) {
  return (
    <svg className="us-lock" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </svg>
  );
}
