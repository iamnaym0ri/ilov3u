import "./notes.css";
import { butter, cream, kraft, paper } from "./notes/plain.jsx";
import { cat, frog, ghost } from "./notes/animals.jsx";
import { napkin, picnic, receipt, scallop } from "./notes/cloths.jsx";
import { chalkboard, pixel } from "./notes/toys.jsx";
import { bubble, cloud, heart, spiral, ticket, toast, torn } from "./notes/things.jsx";

// The little notes' envelopes, one for each paper (shared/letters.js NOTE_PAPERS): drawn in notes/, how each opens is in noteActs.js.
// Colours: papers.css and notes.css (`.note-cut[data-note]`). Every part is a plain function of `{ id }`, no hooks.
// An envelope lies closed as its act has it at second 0 (play.js partAt), not as the bare parts: some only come later.
// Besides the contract (kit.jsx): `room` [x, y, w, h], where the note lies inside, if that isn't the kit's ROOM, and `base`
// [left, right], where it touches the table (else 8..192).
export const NOTE_ENVELOPES = { butter, heart, cat, bubble, cloud, torn, spiral, frog, ticket, toast, scallop, picnic, ghost, napkin, receipt, pixel, chalkboard, cream, paper, kraft };
/** The envelope of a note's paper; one that isn't known gets the plain one. */
export const noteEnvelope = (paper) => NOTE_ENVELOPES[paper] ?? NOTE_ENVELOPES.cream;
