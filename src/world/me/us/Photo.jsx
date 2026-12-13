// A round photo on the Us tab: their picture, else their initial on primary-soft; the ring they
// chose (plain, crochet, satin, gold foil); or the dashed slot of someone not here yet.

/** The 120 pt photo: their picture, else their initial on primary-soft; a ring when they chose one. */
export function Photo({ picture, name, ring, size = 120, slot = false }) {
  if (slot)
    return (
      <span className="us-photo us-photo--slot" style={{ "--size": `${size}px` }} aria-hidden="true">
        <span className="us-photo__img" />
      </span>
    );
  return (
    <span className="us-photo" data-ring={ring || undefined} style={{ "--size": `${size}px` }} aria-hidden="true">
      <span className="us-photo__img">{picture ? <img src={picture} alt="" /> : <span className="us-photo__initial">{(name || "·").slice(0, 1).toLowerCase()}</span>}</span>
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
