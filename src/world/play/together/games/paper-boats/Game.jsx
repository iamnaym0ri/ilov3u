import { PaperBoat, Pond } from "./Pond.jsx";
import Placement from "./Placement.jsx";
import Battle from "./Battle.jsx";
import "./boats.css";

// paper boats: fold and place your boats, then take turns throwing
// pebbles at each other's pond. The rules (and the referee) are shared/duo/paper-boats.js.

/** Your boats are on the water; theirs aren't yet. */
function Waiting({ duo, view }) {
  const boats = (view.mine?.boats ?? []).map((boat, i) => ({ boat, len: view.fleet[i], i }));
  return (
    <div className="pb pb--place pb--wait">
      <header className="pb__head">
        <span>your boats are on the water ♡</span>
      </header>
      <Pond size={view.size} owner={duo.me} boats={boats} className="pb__big pb-pond--wait" label="your pond, ready" />
      <p className="pb__folding" aria-hidden="true">
        <span className="pb__folding-boat" data-owner={duo.them}>
          <PaperBoat len={2} mark={duo.them} />
        </span>
        <span className="pb__dots">
          <i />
          <i />
          <i />
        </span>
      </p>
    </div>
  );
}

export default function Game({ duo }) {
  const view = duo.view;
  if (!view) return null;
  if (view.phase === "place" && !duo.done) {
    return view.ready?.[duo.me] ? <Waiting duo={duo} view={view} /> : <Placement key={duo.match.id} duo={duo} view={view} />;
  }
  return <Battle key={duo.match.id} duo={duo} view={view} />;
}
