import { lazy, useState } from "react";
import { addLook } from "../../../games/artsy/paper-doll/logic.js";
import { newId, readJson, writeJson } from "../../../games/artsy/_kit/store.js";
import { haptic } from "../../../../../lib/native.js";
import { useSealedParts } from "../../sealedParts.js";
import DollGift from "../_made/DollGift.jsx";
import { Loved, OnItsWay, Unwrap } from "../_made/Gift.jsx";

// Dress them up (phase 7b): a look picked right here in the paper doll's wardrobe; it goes in a
// little wardrobe of its own and the other one opens the doors. A sealed `play` item (part "outfit").
const Wardrobe = lazy(() => import("../../../games/artsy/paper-doll/Game.jsx"));
const TAG = [52, 58];
const OPEN_MS = 1500;

export default function Game({ duo }) {
  const { view, done } = duo;
  const body = useSealedParts([view?.item]);
  const look = view?.item ? body(view.item) : null;
  if (duo.making) return <Wardrobe gift={duo} />;
  if (!view) return null;
  const draw = (open) => <DollGift look={look} open={open && Boolean(look)} />;
  if (view.making) return <OnItsWay duo={duo} what="the look" draw={draw} tag={TAG} openMs={OPEN_MS} opened={done} at={view.openedAt} />;
  return (
    <Unwrap
      duo={duo}
      what="a look picked for you"
      draw={draw}
      tag={TAG}
      openMs={OPEN_MS}
      ready={Boolean(look)}
      start={done && duo.revealed}
      onOpen={() => duo.move({ type: "open" })}
      onOpened={() => duo.reveal?.()}
      foot={
        <>
          <Keep look={look} id={view.item} />
          <Loved id={duo.match?.id} />
        </>
      }
    />
  );
}

/** Hangs it in this phone's own lookbook, beside the ones saved here. */
function Keep({ look, id }) {
  // The same lookbook the paper doll keeps (artsy/paper-doll); the item's id finds it again.
  const [kept, setKept] = useState(() => (readJson("paper-doll", {})?.looks ?? []).some((entry) => entry.from === id));
  function keep() {
    const saved = readJson("paper-doll", {}) ?? {};
    const looks = addLook(saved.looks ?? [], look.look, look.backdrop, newId("look"));
    writeJson("paper-doll", { ...saved, looks: looks.map((entry, i) => (i === 0 ? { ...entry, from: id } : entry)) });
    setKept(true);
    haptic("medium");
  }
  return (
    <button type="button" className="gift__keep" onClick={keep} disabled={kept || !look}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 4.5h11a3 3 0 0 1 3 3v12H8a3 3 0 0 1-3-3ZM5 16.5a3 3 0 0 1 3-3h11" />
      </svg>
      {kept ? "in your lookbook" : "keep it"}
    </button>
  );
}
