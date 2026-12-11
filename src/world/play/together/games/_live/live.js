// Shared bits for the live games (one in common, hush). The server is the
// clock and the referee; these help the screen follow it:
// - server time on this phone's clock, from the frame's `duo.serverNow()` (learned from every answer);
// - quicker "anything new?" checks during live moments when there's no live connection, through the
//   frame's cheap one-at-a-time `duo.pulse()` (never a full refetch, never stacking up);
// - "at this moment" timers that re-render the screen.
import { useCallback, useEffect, useRef, useState } from "react";

/** A server timestamp (ms) on this phone's clock. */
export function useToLocal(duo) {
  const { serverNow } = duo;
  return useCallback((serverMs) => (serverMs == null ? null : serverMs - ((serverNow?.() ?? Date.now()) - Date.now())), [serverNow]);
}

/** While `active` and there's no live connection, ask "anything new?" every `ms` (the frame does every 2.5 s). */
export function useQuickPoll(duo, active, ms = 700) {
  const { pulse, live } = duo;
  useEffect(() => {
    if (!active || live || !pulse) return undefined;
    const timer = setInterval(pulse, ms);
    return () => clearInterval(timer);
  }, [active, live, pulse, ms]);
}

/**
 * Moves one after another: while one is on its way, the next waits (the latest one), so a tap made
 * while a slow one is still travelling isn't dropped. Resolves with the answer, or null.
 */
export function useMoveQueue(duo) {
  const { move } = duo;
  const busy = useRef(false);
  const waiting = useRef(null);
  const send = useCallback(
    async (value, options) => {
      if (busy.current) {
        // Only the latest waits; an earlier waiting one is answered "not sent".
        waiting.current?.resolve(null);
        return new Promise((resolve) => (waiting.current = { value, options, resolve }));
      }
      busy.current = true;
      try {
        return await move(value, options);
      } finally {
        busy.current = false;
        const next = waiting.current;
        waiting.current = null;
        if (next) send(next.value, next.options).then(next.resolve);
      }
    },
    [move],
  );
  return send;
}

/** True once the local time reaches `at` (ms); re-renders at that moment. */
export function useReached(at) {
  const [, force] = useState(0);
  const reached = at == null || Date.now() >= at;
  useEffect(() => {
    if (at == null || Date.now() >= at) return undefined;
    const timer = setTimeout(() => force((n) => n + 1), Math.max(0, at - Date.now()) + 5);
    return () => clearTimeout(timer);
  }, [at]);
  return reached;
}

/** The current time, ticking every animation frame (or every `ms`) while `active`. */
export function useNow(active, ms = 0) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    let frame = 0;
    let timer = 0;
    const tick = () => {
      setNow(Date.now());
      if (ms) timer = setTimeout(tick, ms);
      else frame = requestAnimationFrame(tick);
    };
    tick();
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [active, ms]);
  return now;
}

/** A short-lived message or moment: `show(value, ms)` sets it, and it clears itself. */
export function useMoment() {
  const [value, setValue] = useState(null);
  const timer = useRef(0);
  const show = useCallback((next, ms = 1400) => {
    clearTimeout(timer.current);
    setValue(next);
    if (next != null && ms) timer.current = setTimeout(() => setValue(null), ms);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return [value, show];
}

export const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
