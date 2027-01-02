// The one time the paywall opens by itself (the owner, 1 January 2027: once, after the intro, free and plus side by side).
//
// Where, and why there: not at the end of the intro itself, because a purchase needs an account it belongs to. So: the intro, the sign-in,
// their name and picture, and then this, before the invite goes out. What they've just tried is still fresh, they know who it's for, and
// whatever they choose, the next thing they see is the invite. Only for the one who starts: somebody who comes in on an invite is on the
// way to their person, and may find plus there already. It never makes anybody wait: the plans are asked for while they type their
// name, and if the store hasn't answered by then, it doesn't open at all. Closed or bought, it never comes by itself again.
import { useEffect, useRef, useState } from "react";
import { PLUS_ON } from "../../../shared/limits.js";
import { nowSaid, wasSaid } from "./kept.js";
import { mayOffer } from "./open.js";
import { usePlus } from "./usePlus.js";

const SAID = "first";
const NONE = Object.freeze({ here: false, ahead: null, take: () => false });

/**
 * For the gate (onboarding/AccountGate.jsx). `soon`: they're on the steps before it, so its plans and its picture may be fetched. `take()` as the name is
 * done: it opens if it may (`here`), over the invite, and folds away by itself.
 */
export function useFirstOffer({ userId, soon, joining, space }) {
  if (!PLUS_ON) return NONE; // (a constant per build)
  /* eslint-disable react-hooks/rules-of-hooks */
  const wanted = Boolean(soon && userId && !joining && !space);
  const plus = usePlus({ enabled: wanted });
  const [ahead, setAhead] = useState(null);
  const [here, setHere] = useState(false);
  const asked = useRef(false);
  const on = plus.unknown ? null : plus.data;
  useEffect(() => {
    if (!wanted || asked.current || !on || on.on || wasSaid(SAID)) return;
    asked.current = true;
    import("./First.jsx").then((page) => page.lookAhead({ key: on.storeKey, userId })).then(setAhead, () => {});
  }, [wanted, on, userId]);
  return {
    here,
    ahead,
    take() {
      if (!mayOffer({ joining, space, said: wasSaid(SAID), plus: on, plans: ahead?.cards })) return false;
      nowSaid(SAID);
      setHere(true);
      return true;
    },
  };
  /* eslint-enable react-hooks/rules-of-hooks */
}
