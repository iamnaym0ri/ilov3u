// Mending the streak (round 7): the flame, small and smoky; what happened, in one line; "mend it", and how many free ones
// the two of them have left. Then the flame catches and the number runs up. No countdown, no "last chance".
import { useEffect, useRef, useState } from "react";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import Roll from "../../shared/Roll.jsx";
import { useAccount, useNames } from "../../lib/account.js";
import { haptic } from "../../lib/native.js";
import { MENDS_FOR_SALE } from "../../../shared/limits.js";
import { LivingFlame } from "../me/us/StreakFlame.jsx";
import "../me/us/profile.css";
import { MEND, freeLeft, mendFor } from "./mends.js";
import { nowLooked } from "./open.js";
import { useMends, useSaveMend } from "./useStreak.js";
import "./streak.css";

export default function MendSheet({ open, broken, onClose }) {
  const items = useMends();
  const partner = useNames().partner;
  const save = useSaveMend();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const [mended, setMended] = useState(false);
  const there = items && mendFor(items, broken.days);
  const whole = mended || Boolean(there);
  const by = there && !there.mine ? MEND.theirs(partner) : MEND.mine;
  const left = items ? freeLeft(items) : null;
  const shop = useShop({ wanted: open && MENDS_FOR_SALE && left === 0 && !whole, save });

  // Looked at: the dot on the flame goes. Mended by the other one while it's open: said here, not again on the flame.
  useEffect(() => {
    if (open) nowLooked({ broken: broken.days.join(), ...(there && !there.mine ? { mended: there.id } : {}) });
  }, [open, there?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const mend = async () => {
    if (busy) return;
    setBusy(true);
    setNote(null);
    try {
      const said = left > 0 ? ((await save(broken.days)) ? "done" : null) : await shop.buy(broken.days);
      if (said === "done") {
        setMended(true);
        haptic("success");
      } else if (said && said !== "cancelled") setNote(MEND.notes[said] ?? MEND.notes.failed);
    } catch {
      setNote(MEND.notes.failed);
    }
    setBusy(false);
  };
  const can = left > 0 || Boolean(shop.price);

  return (
    <EditSheet open={open} title={MEND.title} variant="us" doneOnly saveLabel="done" onSave={onClose} onClose={onClose}>
      <div className="pl-mend" data-whole={whole || undefined}>
        <span className="pl-mend__flame" key={whole ? "whole" : "broken"}>
          <LivingFlame size={104} state={whole ? "lit" : "broken"} />
        </span>
        <b className="pl-mend__days" aria-hidden="true">
          <Roll value={whole ? broken.whole : broken.before} />
        </b>
        <p className="pl-mend__words" role="status">
          <span className="sr-only">{whole ? broken.whole : broken.before} </span>
          {whole ? MEND.whole : MEND.missed(broken)}
        </p>
        {whole ? (
          <p className="pl-mend__line">{by}</p>
        ) : (
          <>
            {(can || shop.loading) && (
              <button type="button" className="btn btn--primary pl-mend__go" aria-busy={busy || shop.loading || undefined} disabled={busy || !can} onClick={mend}>
                {busy || !can ? <Dots /> : left > 0 ? MEND.go : MEND.pay(shop.price)}
              </button>
            )}
            {left !== null && <p className="pl-mend__line">{left > 0 ? MEND.left(left) : MENDS_FOR_SALE ? MEND.paid : MEND.used}</p>}
            {(note || shop.shut) && (
              <p className="pl-mend__note" role="status">
                {note ?? MEND.notes.shut}
              </p>
            )}
          </>
        )}
      </div>
    </EditSheet>
  );
}

const Dots = () => (
  <span className="pl-mend__dots" role="img" aria-label="one moment">
    <i />
    <i />
    <i />
  </span>
);

/** The store, asked only once both free ones are used and mends are sold: { price, loading, shut, buy }. */
function useShop({ wanted, save }) {
  const userId = useAccount().data?.id ?? null;
  const [state, setState] = useState({ price: null, loading: wanted, shut: false });
  const kept = useRef(null);
  useEffect(() => {
    if (!wanted) return undefined;
    let live = true;
    setState({ price: null, loading: true, shut: false });
    const late = new Promise((_, no) => setTimeout(() => no(new Error("the store didn’t answer")), 15_000));
    const load = async () => {
      const [{ buyMend }, { mendStore }] = await Promise.all([import("./shop.js"), import("../../lib/purchases.js")]);
      const store = await mendStore(userId);
      const product = await store.mendOffer();
      if (!product?.priceString) throw new Error("nothing to buy");
      kept.current = (days) => buyMend({ store, product, days, write: (which) => save(which, { paid: true }) });
      return product.priceString;
    };
    Promise.race([load(), late]).then(
      (price) => live && setState({ price, loading: false, shut: false }),
      () => live && setState({ price: null, loading: false, shut: true }),
    );
    return () => {
      live = false;
    };
  }, [wanted, userId]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...state, buy: (days) => kept.current?.(days) };
}
