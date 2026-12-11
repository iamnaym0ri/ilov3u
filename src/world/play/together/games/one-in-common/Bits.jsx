import { useEffect } from "react";
import { PENALTY_MS } from "../../../../../../shared/duo/one-in-common.js";
import { haptic } from "../../../../../lib/native.js";
import { useNow } from "../_live/live.js";

// The ticking bits live in their own small components, so only they re-render every frame.

/** 3 · 2 · 1 over the face-down card until `at` (this phone's clock), a tap of the phone on each. */
export function Countdown({ at }) {
  const now = useNow(true, 100);
  const count = Math.max(1, Math.ceil((at - now) / 1000));
  useEffect(() => {
    haptic("light");
  }, [count]);
  return (
    <span className="oic__count" key={count} aria-live="assertive">
      {count}
    </span>
  );
}

const secs = (ms) => `${(Math.max(0, ms) / 1000).toFixed(1)} s`;

/** The run's clock: from `from` (this phone's clock), slips included, stopped at `stop` if given. */
export function Clock({ from, misses, stop = null, slipKey = null }) {
  const now = useNow(stop == null, 0);
  const elapsed = (stop ?? now) - from + misses * PENALTY_MS;
  return (
    <span className="oic__clock" role="timer" aria-label={`time ${secs(elapsed)}`}>
      {secs(elapsed)}
      {slipKey != null && (
        <span className="oic__plus" key={slipKey} aria-hidden="true">
          +2 s
        </span>
      )}
    </span>
  );
}
