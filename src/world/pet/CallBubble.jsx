// Somebody calls the pet from the other phone: its name at the edge of the screen it comes from, as it's called out ("biscuiiit!"),
// with the small face of whoever calls it. A bubble with a small tail that points off the screen: there they are. And the other way
// round: this person calls it, and it's over there: then its name flies off to that side from where their finger was.
import { useMemo } from "react";
import Caller, { usePictures } from "./Caller.jsx";
import { calling } from "./live/calling.js";
import { Paw } from "./Note.jsx";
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

/** Somebody tapped a card twice, and it isn't open: why, the first few times (PetLayer.jsx). Above the finger, or below it at the top. */
export function TwoTaps({ name, x, y }) {
  const under = y < 190;
  return (
    <div className="pt-twice" role="status" data-under={under || undefined} style={{ left: Math.max(118, Math.min(innerWidth - 118, x)), top: under ? y + 40 : y - 92 }}>
      <span>
        one tap opens it,
        <br />
        two call {name}
      </span>
    </div>
  );
}

/** It isn't on this screen, and nothing gets through to the other one: so nobody wonders. At the side it left by, until it's here again. */
export function Lost({ name, way }) {
  return (
    <div className="pt-lost" data-way={way < 0 ? "left" : "right"} role="status">
      <span className="sr-only">{name} is finding its way</span>
      <span className="pt-lost__in" aria-hidden="true">
        {[0, 1, 2].map((k) => (
          <i key={k} style={{ "--k": k }}>
            <Paw size={13} />
          </i>
        ))}
        finding its way
      </span>
    </div>
  );
}
