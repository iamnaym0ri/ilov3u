import { NOTE } from "./notePapers.jsx";

// How much of a little note shows in the list.

/** How tall a note may lie in the list, in its own widths: a longer one fades out at its foot. */
const MOST = 1.1;

/** The measures of a note `width` wide whose whole page is `full` high, in points: `tall` what of it lies in the list. `unit`: one of the paper's own. */
export const measured = (note, width, full) => ({ width, full, unit: note.look === 2 ? width / NOTE : 1, tall: Math.min(full, Math.round(width * MOST)) });
