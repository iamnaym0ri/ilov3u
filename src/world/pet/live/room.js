// The room it has: the ground (the upper edge of the tab bar, in the chat that of the writing row), what's written over it, and the
// edges it could sit on instead. Measured when the page has come to rest.
import { measureBand } from "../../companions/engine/levels.js";
import { busyBoxes } from "./page.js";

const FIELDS = "textarea, input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]):not([type=file]), [contenteditable='true'], [contenteditable='']";
/** Somebody is writing. */
export const writing = () => Boolean(document.activeElement?.matches?.(FIELDS));

/** How much of the screen it needs over an edge. */
const HEAD = 70;
/**
 * { width, height, top, tall, base, floor, ledge, busy, ledges, shut, asked }. `floor`: what it stands on now, `base`: the ground of the
 * page (the same, unless it's on a `ledge`), `tall`: from there to the top bar, all of it its playground. `ledges`: every edge in it,
 * the lowest first. `shut` while somebody writes: then it isn't there at all. `asked`: a question on the page waits for an answer.
 */
export function measureRoom() {
  const band = measureBand();
  const { width, height, top, bottom } = band;
  const shut = writing();
  // (Before the page is scrolled there's no bar up there yet, only its title.)
  const sky = scrollY < 8 ? top - 30 : top;
  const edges = { from: sky + HEAD, to: bottom - 40, list: [] };
  const busy = shut ? [] : busyBoxes(sky, bottom, document.body, edges);
  return {
    width, height, top, tall: bottom - top, base: bottom, floor: bottom, ledge: null, shut, busy,
    ledges: edges.list.sort((a, b) => b.y - a.y),
    asked: Boolean(document.querySelector("[role=alertdialog]")),
  };
}

/** The nearest edge under a finger at `x`, `y` it can be put on, or null: then it's the ground. */
export const ledgeUnder = (x, y) => measureRoom().ledges.filter((one) => one.y > y - 8 && x > one.x0 - 6 && x < one.x1 + 6).at(-1) ?? null;
