import { memo } from "react";

// Papers, seals and thumbnails are drawings with hundreds of strokes. One is drawn once and stays as it is until it's
// another drawing: every typed letter used to draw all of them anew, and an older iPad fell behind the fingers.
const alike = (a, b) => a === b || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((one, i) => one === b[i]));
export const drawnOnce = (Drawing) => memo(Drawing, (was, is) => Object.keys({ ...was, ...is }).every((key) => alike(was[key], is[key])));
