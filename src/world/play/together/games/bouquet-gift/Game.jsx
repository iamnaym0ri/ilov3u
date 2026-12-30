import { lazy, useState } from "react";
import { pickBouquet, shelve } from "../../../games/artsy/bouquet/logic.js";
import { readJson, writeJson, newId } from "../../../games/artsy/_kit/store.js";
import { haptic } from "../../../../../lib/native.js";
import { useSealedParts } from "../../sealedParts.js";
import BouquetGift from "../_made/BouquetGift.jsx";
import { Loved, OnItsWay, Unwrap } from "../_made/Gift.jsx";

// A bouquet for you (phase 7b): made right here on the bouquet maker's own table, tied, wrapped and
// carried to their door; the other one pulls the thread and it opens. The arrangement is a sealed
// `play` item (part "bouquet").
const Table = lazy(() => import("../../../games/artsy/bouquet/Game.jsx"));
const TAG = [47, 25];
const OPEN_MS = 1500;

export default function Game({ duo }) {
  const { view, done } = duo;
  const body = useSealedParts([view?.item]);
  const bouquet = view?.item ? body(view.item) : null;
  const [painted, setPainted] = useState(false); // (what's inside is ready to come out)
  if (duo.making) return <Table gift={duo} />;
  if (!view) return null;
  const draw = (open) => <BouquetGift bouquet={bouquet} open={open && Boolean(bouquet)} onReady={() => setPainted(true)} />;
  if (view.making) return <OnItsWay duo={duo} what="the bouquet" draw={draw} tag={TAG} openMs={OPEN_MS} opened={done} at={view.openedAt} />;
  return (
    <Unwrap
      duo={duo}
      what="a bouquet"
      draw={draw}
      tag={TAG}
      openMs={OPEN_MS}
      ready={Boolean(bouquet) && painted}
      start={done && duo.revealed}
      onOpen={() => duo.move({ type: "open" })}
      onOpened={() => duo.reveal?.()}
      foot={
        <>
          <Keep bouquet={bouquet} id={view.item} from={duo.names?.[duo.them]} />
          <Loved id={duo.match?.id} />
        </>
      }
    />
  );
}

/** Puts it on this phone's own vase shelf, beside the ones made here. */
function Keep({ bouquet, id, from }) {
  // The same shelf the bouquet maker keeps (artsy/bouquet/logic.js); the item's id finds it again.
  const [kept, setKept] = useState(() => (readJson("bouquet", {})?.shelf ?? []).some((entry) => entry.from === id));
  function keep() {
    const saved = readJson("bouquet", {}) ?? {};
    const { shelf } = shelve(saved.shelf ?? [], pickBouquet(bouquet), { id: newId("bq"), name: from ? `from ${from}` : "from them", editing: null });
    writeJson("bouquet", { ...saved, shelf: shelf.map((entry, i) => (i === 0 ? { ...entry, from: id } : entry)) });
    setKept(true);
    haptic("medium");
  }
  return (
    <button type="button" className="gift__keep" onClick={keep} disabled={kept || !bouquet}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8 4h8M9 4c0 4-3.5 5.5-3.5 10A6 6 0 0 0 12 20.5 6 6 0 0 0 18.5 14C18.5 9.5 15 8 15 4M6.5 11.5h11" />
      </svg>
      {kept ? "on your shelf" : "keep it"}
    </button>
  );
}
