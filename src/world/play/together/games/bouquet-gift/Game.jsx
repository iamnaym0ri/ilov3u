import { useNavigate } from "react-router";
import Bouquet from "../../../games/artsy/bouquet/Bouquet.jsx";
import { useSealedParts } from "../../sealedParts.js";
import { MakerFrame, Sent, Wrapped } from "../_made/Made.jsx";

// A bouquet for you (phase 7b): made in the bouquet maker (its "give it" button seals it and sends
// it here); the partner unwraps it. The arrangement is a sealed `play` item (part "bouquet").

export default function Game({ duo }) {
  const navigate = useNavigate();
  const { view, done } = duo;
  const body = useSealedParts([view?.item]);
  const bouquet = view?.item ? body(view.item) : null;
  if (duo.making)
    return (
      <MakerFrame duo={duo} title="make them a bouquet ♡" hint="pick the flowers, the wrap and the ribbon in the bouquet maker, then “give it”" canSend sendLabel="open the bouquet maker" onSend={async () => navigate("/world/play?game=bouquet")}>
      </MakerFrame>
    );
  if (!view) return null;
  const picture = bouquet ? <Bouquet bouquet={bouquet} className="made-picture" label="a bouquet" width="272" height="320" /> : <p className="made-sent__line">opening…</p>;
  if (view.making) return done ? <Sent duo={duo} line="they opened it ♡">{picture}</Sent> : <Sent duo={duo}>{picture}</Sent>;
  if (!done) return <Wrapped duo={duo} what="a bouquet" onOpen={() => duo.move({ type: "open" })} />;
  return (
    <div className="made-sent">
      {picture}
    </div>
  );
}
