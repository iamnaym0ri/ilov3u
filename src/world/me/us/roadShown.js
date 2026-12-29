// Whether the whole road lies open over the page (ThreadSheet.jsx). The days card and the road show the same two walking the
// same way: while one of them walks, the other stands still where it was. `scene`: the node of the one that walked last,
// so the next one goes on with the very same step.
import { useSyncExternalStore } from "react";

const CLOSED = Object.freeze({ on: false, scene: () => null });
let state = CLOSED;
const listeners = new Set();

/** `scene`: () => the road's own scene while it's open (and just after, for the card to go on from). */
export function showRoad(on, scene = () => null) {
  state = Object.freeze({ on, scene });
  listeners.forEach((listener) => listener());
}
const listen = (fn) => (listeners.add(fn), () => listeners.delete(fn));
export const useRoadShown = () => useSyncExternalStore(listen, () => state, () => state);
