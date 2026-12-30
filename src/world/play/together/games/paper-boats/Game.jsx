import { useEffect, useRef } from "react";
import { Lawn } from "./Garden.jsx";
import { Pond } from "./Pond.jsx";
import Placement from "./Placement.jsx";
import Battle from "./Battle.jsx";
import { boatsSet, useGround } from "./ground.js";
import "./boats.css";

// paper boats: fold and place your boats, then take turns throwing
// pebbles at each other's pond. The rules (and the referee) are shared/duo/paper-boats.js.

/** They're still folding: a sheet of paper that becomes a boat, over and over. */
const Folding = ({ owner }) => (
  <svg className="pb-fold" data-owner={owner} viewBox="0 0 88 56" aria-hidden="true">
    <ellipse className="pb-fold__shade" cx="44" cy="51" rx="27" ry="3.500" />
    <g className="pb-fold__one">
      <path className="pb-fold__a" d="M20 8h48v42H20Z" />
      <path className="pb-fold__line" d="M20 29h48M44 8v42" />
    </g>
    <g className="pb-fold__two">
      <path className="pb-fold__a" d="M44 8 70 44H18Z" />
      <path className="pb-fold__b" d="M44 8 70 44H48Z" />
      <path className="pb-fold__a" d="M16 44h56v6H16Z" />
    </g>
    <g className="pb-fold__three">
      <path className="pb-fold__b" d="M44 6 58 34H30Z" />
      <path className="pb-fold__a" d="M14 28 32 34H56L74 28 62 50H26Z" />
      <path className="pb-fold__line" d="M32 34 44 28 56 34" />
      <path className="pb-fold__eyes" d="M38 41v.1M50 41v.1M42 43.500q2 1.800 4 0" />
    </g>
  </svg>
);

/** Your boats are on the water; theirs aren't yet. */
function Waiting({ duo, view }) {
  const root = useRef(null);
  const { vars, there } = useGround(root, view.size);
  const boats = (view.mine?.boats ?? []).map((boat, i) => ({ boat, len: view.fleet[i], i }));
  return (
    <div ref={root} className="pb pb--place pb--wait" data-ready={there || undefined} style={vars}>
      <header className="pb__head">
        <strong data-owner={duo.me}>your boats are on the water</strong>
      </header>
      <Pond size={view.size} owner={duo.me} boats={boats} className="pb__big" label="your pond, ready" />
      <div className="pb__dock" aria-hidden="true">
        <Folding owner={duo.them} />
      </div>
    </div>
  );
}

export default function Game({ duo }) {
  const view = duo.view;
  const placing = Boolean(view) && view.phase === "place" && !duo.done;
  useEffect(() => void (placing && boatsSet(duo.match.id)), [placing]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!view) return null;
  return (
    <>
      <Lawn />
      {!placing ? <Battle key={duo.match.id} duo={duo} view={view} /> : view.ready?.[duo.me] ? <Waiting duo={duo} view={view} /> : <Placement key={duo.match.id} duo={duo} view={view} />}
    </>
  );
}
