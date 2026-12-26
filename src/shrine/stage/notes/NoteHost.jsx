import { NoteScene } from "./NoteScene.jsx";
import { useNote } from "./openNote.js";

/** Once on the page: the note that is up now, if one is (openNote.js). */
export function NoteHost() {
  const note = useNote();
  return note ? <NoteScene key={note.id} note={note} /> : null;
}
