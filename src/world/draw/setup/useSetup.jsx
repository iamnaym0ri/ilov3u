// "let them draw on your phone" (round 4), from wherever somebody first goes near it: the sketchbook, the settings, the
// first drawing that comes. The film itself is Setup.jsx, fetched when it's shown.
import { Suspense, lazy, useCallback, useState } from "react";
import { localStore } from "../../../lib/deviceUser.js";
import { useDoors } from "../../../lib/drawnScreens.js";

const Setup = lazy(() => import("./Setup.jsx"));
const KEPT = "screen-setup"; // { seen: it has been shown, later: the steps put off }
export function readSetup() {
  try {
    const kept = JSON.parse(localStore.getItem(KEPT) ?? "null");
    return { seen: Boolean(kept?.seen), later: Array.isArray(kept?.later) ? kept.later : [] };
  } catch {
    return { seen: false, later: [] };
  }
}
export function keepSetup(change) {
  try {
    localStore.setItem(KEPT, JSON.stringify({ ...readSetup(), ...change }));
  } catch {
    // Private storage off: it may be shown once more.
  }
}

/**
 * `first`: this phone was never set up nor asked, so it comes before the thing itself. `show({ from, step, strokes, then })`:
 * the film, out of the element `from`, at `step` (else the first one that's open), with `strokes` on the phone in it (else a
 * little heart; `arrived`: they're what has just come), `home` and `once` for another wallpaper alone, and `then()` when it's over. `inFront`: goes at the end of the page.
 */
export function useSetup() {
  const doors = useDoors().data;
  const [open, setOpen] = useState(null);
  const show = useCallback((how = {}) => setOpen({ key: Date.now(), ...how }), []);
  return {
    first: Boolean(doors?.available && doors.on === null && !readSetup().seen),
    up: Boolean(open),
    show,
    inFront: open && (
      <Suspense fallback={null}>
        <Setup
          key={open.key}
          from={open.from}
          start={open.step}
          strokes={open.strokes}
          arrived={open.arrived}
          home={open.home}
          once={open.once}
          goesOn={Boolean(open.then) && !open.arrived}
          onClose={() => {
            const { then } = open;
            setOpen(null);
            then?.();
          }}
        />
      </Suspense>
    ),
  };
}
