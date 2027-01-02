// Somebody calls the pet from the other phone: its name at the edge of the screen it comes from, as it's called out ("biscuiiit!"),
// with the small face of whoever calls it. A bubble with a small tail that points off the screen: there they are. And the other way
// round: this person calls it, and it's over there: then its name flies off to that side from where their finger was.
import { useMemo } from "react";
import Caller, { usePictures } from "./Caller.jsx";
import { calling } from "./live/calling.js";
import "./callBubble.css";

const Name = ({ name }) => {
  const letters = useMemo(() => calling(name), [name]);
  return (
    <span className="pt-cry" aria-hidden="true">
      {letters.map(({ one, big, up }, k) => (
        <span key={k} style={{ "--k": k, "--up": `${-up}em`, fontSize: `${big}em` }}>
          {one}
        </span>
      ))}
    </span>
  );
};

/** `way`: -1 from the left, 1 from the right; `top`: px; `leaves`: it's on its way out. */
export function CallBubble({ name, partner, way, top, leaves }) {
  const pictures = usePictures();
  return (
    <div className="pt-callout" data-way={way < 0 ? "left" : "right"} data-leaves={leaves || undefined} style={{ top }}>
      <span className="sr-only" role="status">
        {partner} is calling {name}
      </span>
      <span className="pt-callout__in" aria-hidden="true">
        <svg className="pt-callout__tail" viewBox="0 0 34 30" width="34" height="30">
          <path d="M2 3.400C8 15 18 23 32.400 25.600 24 20 20.600 12 20 2.600" fill="var(--pt-callout)" stroke="var(--pt-ink)" strokeWidth="2.600" strokeLinejoin="round" strokeLinecap="round" />
          <path d="M1 0h21v5H2.500Z" fill="var(--pt-callout)" />
        </svg>
        <Caller picture={pictures.theirs} name={partner} size={30} />
        <Name name={name} />
      </span>
    </div>
  );
}

/** From `x`, `y` off to the side `way`; 0: both see it, and it's called to right there. `partner`: it's they who call. */
export function Shout({ name, x, y, way = 0, partner = null }) {
  const pictures = usePictures();
  return (
    <div className="pt-shout" data-way={way ? (way < 0 ? "left" : "right") : undefined} style={{ left: Math.max(64, Math.min(innerWidth - 64, x)), top: Math.max(90, y - 46) }} aria-hidden="true">
      <span>
        {partner && <Caller picture={pictures.theirs} name={partner} size={26} />}
        <Name name={name} />
      </span>
    </div>
  );
}
