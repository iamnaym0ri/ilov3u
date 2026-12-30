import { useEffect, useLayoutEffect, useState } from "react";
import { PENALTY_MS } from "../../../../../../shared/duo/one-in-common.js";
import { feel } from "../../../games/_solo/feel.js";
import { play } from "../../../games/luck/_kit/sound.js";
import { useNow } from "../_live/live.js";

// The ticking bits live in their own small components, so only they re-render every frame.

/** 3 · 2 · 1 over the face-down card until `at` (this phone's clock), a tap of the phone on each. */
export function Countdown({ at }) {
  const now = useNow(true, 100);
  const count = Math.max(1, Math.ceil((at - now) / 1000));
  useEffect(() => {
    feel("tap", 0, { quiet: true });
    play("tick");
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

/** The red thread from my picture to the same one on the plate I took, while both are lit (`host`: the table they stand on). */
export function Link({ host, pull }) {
  const [at, setAt] = useState(null);
  useLayoutEffect(() => {
    const box = host.current?.getBoundingClientRect();
    const spot = (side) => {
      const mark = host.current?.querySelector(`[data-slot="${side}"] .oic-sym[data-glow]`)?.getBoundingClientRect();
      return mark && [mark.left + mark.width / 2 - box.left, mark.top + mark.height / 2 - box.top];
    };
    const from = spot("mine"), to = spot("middle");
    if (!from || !to) return;
    setAt({ left: from[0], top: from[1], width: Math.hypot(to[0] - from[0], to[1] - from[1]), rotate: `${Math.atan2(to[1] - from[1], to[0] - from[0])}rad` });
  }, [host]);
  return at && (
    <span className="bo-oic-link" style={at} data-pull={pull || undefined} aria-hidden="true">
      <svg viewBox="0 0 100 20" preserveAspectRatio="none">
        <path d="M0 10C30 18 70 18 100 10" />
      </svg>
    </span>
  );
}
