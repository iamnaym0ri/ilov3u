import { useEffect } from "react";
import { setBarText } from "../../../lib/native.js";
import { NoteScene } from "./NoteScene.jsx";
import { useNote } from "./openNote.js";

/** Once on the page: the note that is up now, if one is (openNote.js). */
export function NoteHost() {
  const note = useNote();
  const up = Boolean(note);
  // The evening behind a note is dark, also over a light shrine: the clock and the battery are white meanwhile.
  useEffect(() => {
    if (!up) return undefined;
    setBarText("dark");
    return () => {
      const { shrine, scheme, side: scene } = document.documentElement.dataset;
      const side = shrine === undefined ? undefined : scene; // (html keeps the last scene's side, Scene.jsx)
      setBarText(side ?? (scheme === "dark" ? "dark" : "light"));
    };
  }, [up]);
  return note ? <NoteScene key={note.id} note={note} /> : null;
}
