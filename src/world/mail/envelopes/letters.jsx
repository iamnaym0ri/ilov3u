import "./letters.css";
import { cream, grid, laid, monogram, ruled } from "./letters/classic.jsx";
import { deckle } from "./letters/craft.jsx";
import { dotted, fern, gingham, meadow, petals } from "./letters/garden.jsx";
import { airmail, deco, library, map, music } from "./letters/post.jsx";
import { sea, snow, starry, thread } from "./letters/sky.jsx";

// The letters' envelopes, one for each stationery (shared/letters.js PAPERS); how each is made: letters/fine.jsx. Colours: papers.css,
// stationery.css (`.stationery[data-paper]`) and letters.css. The seal isn't theirs: it's the writer's own wax, `seal` is where it sits.
// Every part is a plain function of `{ id }`, no hooks. `more`: parts of an envelope's own; the way each opens: letterActs.js.

export const LETTER_ENVELOPES = { cream, lined: ruled, grid, deckle, gingham, airmail, petals, dotted, laid, monogram, thread, fern, meadow, starry, library, sea, snow, deco, map, music };
/** The envelope of a letter's stationery; one that isn't known gets the plain one. */
export const letterEnvelope = (paper) => LETTER_ENVELOPES[paper] ?? LETTER_ENVELOPES.cream;
