import { useNavigate } from "react-router";
import Doll from "../../../games/artsy/paper-doll/Doll.jsx";
import { useSealedParts } from "../../sealedParts.js";
import { MakerFrame, Sent, Wrapped } from "../_made/Made.jsx";

// Dress them up (phase 7b): a look picked in the dress-up game (its "dress them up in it" button
// seals it and sends it here); the partner opens it. The look is a sealed `play` item (part "outfit").

export default function Game({ duo }) {
  const navigate = useNavigate();
  const { view, done } = duo;
  const body = useSealedParts([view?.item]);
  const look = view?.item ? body(view.item) : null;
  if (duo.making)
    return <MakerFrame duo={duo} title="dress them up ♡" hint="pick a look in the dress-up game, save it, then “dress them up in it”" canSend sendLabel="open the dress-up" onSend={async () => navigate("/world/play?game=paper-doll")} />;
  if (!view) return null;
  const picture = look?.look ? <Doll look={look.look} backdrop={look.backdrop} className="made-picture" label={look.text || "a look"} /> : <p className="made-sent__line">opening…</p>;
  const name = look?.text ? <p className="made-card__note">{look.text}</p> : null;
  if (view.making) return <Sent duo={duo} line={done ? "they saw it ♡" : undefined}>{picture}{name}</Sent>;
  if (!done) return <Wrapped duo={duo} what="a look picked for you" onOpen={() => duo.move({ type: "open" })} />;
  return (
    <div className="made-sent">
      {picture}
      {name}
    </div>
  );
}
