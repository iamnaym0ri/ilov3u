import { useEffect, useRef } from "react";
import { Painted } from "../../../games/_solo/paint.jsx";
import { Lawn } from "./Garden.jsx";
import { Pond } from "./Pond.jsx";
import { BoatArt, SheetArt } from "./pond-art.jsx";
import Placement from "./Placement.jsx";
import Battle from "./Battle.jsx";
import { boatsSet, useGround } from "./ground.js";
import "./boats.css";

const FREE = { width: null, height: null };

// paper boats: fold and place your boats, then take turns throwing
// pebbles at each other's pond. The rules (and the referee) are shared/duo/paper-boats.js.

/** They're still folding: a sheet of paper that becomes a boat, over and over. */
const Folding = ({ owner }) => (
  <span className="pb-fold" aria-hidden="true">
    <i className="pb-fold__shade" />
    {[0, 1].map((step) => (
      <Painted key={step} id={`pb:sheet:${owner}:${step}`} box={[0, 0, 88, 56]} width={104} className={step ? "pb-fold__two" : "pb-fold__one"} style={FREE}><SheetArt owner={owner} step={step} /></Painted>
    ))}
    <span className="pb-fold__three">
      <Painted id={`pb:folded:${owner}`} box={[-4, -16, 88, 56]} width={104} style={FREE}><BoatArt len={2} owner={owner} mark /></Painted>
    </span>
  </span>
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
