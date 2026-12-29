// The room it has: the ground (the upper edge of the tab bar, in the chat that of the writing row), what's written over it, and the
// edges it could sit on instead. Measured when the page has come to rest.
import { measureBand } from "../../companions/engine/levels.js";
import { busyBoxes, ledgesOn } from "./page.js";

const FIELDS = "textarea, input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]):not([type=file]), [contenteditable='true'], [contenteditable='']";
/** Somebody is writing. */
export const writing = () => Boolean(document.activeElement?.matches?.(FIELDS));

/** How high it can jump (px), and how much of the screen it needs over an edge. */
const JUMP = 400;
const HEAD = 72;
/**
 * { width, height, top, base, floor, ledge, busy, ledges, shut }. `floor`: what it stands on now, `base`: the ground of the page (the
 * same, unless it's on a `ledge`). `shut` while somebody writes: then it isn't there at all.
 */
export function measureRoom() {
  const band = measureBand();
  const { width, height, top, bottom } = band;
  const shut = writing();
  return {
    width, height, top, base: bottom, floor: bottom, ledge: null, shut,
    busy: shut ? [] : busyBoxes(top, bottom),
    ledges: shut || band.bottomEdge === "composer" ? [] : ledgesOn(Math.max(top + HEAD, bottom - JUMP), bottom - 44),
  };
}

/** The nearest edge under a finger at `x`, `y` it can be put on, or null: then it's the ground. */
export const ledgeUnder = (x, y, room) =>
  ledgesOn(Math.max(room.top + HEAD, y - 8), room.base - 44).filter((one) => x > one.x0 - 6 && x < one.x1 + 6).at(-1) ?? null;
