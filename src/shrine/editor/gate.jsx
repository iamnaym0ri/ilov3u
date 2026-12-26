// The gate (lists/71): a choice that comes with plus stays unpicked once limits are on; while they're off,
// all pass, and plus is mentioned nowhere.
import { useState } from "react";
import { PLUS_ON, shrineAllows } from "../../../shared/limits.js";
import { openPaywall } from "../../world/plus/open.js";
import { usePaid } from "../../world/plus/usePlus.js";

export function useGate(shrine, what) {
  const paid = usePaid();
  const [gated, setGated] = useState(false);
  return {
    /** `item`: the list's own entry (null: one that isn't in the list, as any colour at all). Says whether it's theirs to pick. */
    pick(item, onPick) {
      const ok = shrineAllows(shrine, what, item?.key ?? "custom", { paid });
      setGated(!ok);
      if (ok) onPick();
      else openPaywall(`shrine:${what}`);
      return ok;
    },
    note: PLUS_ON && gated ? (
      <p className="tool-note" role="status">
        that one comes with ilov3u plus
      </p>
    ) : null,
  };
}
