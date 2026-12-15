import { useEffect } from "react";
import { tellTrouble, useTrouble } from "../lib/optimistic.js";
import "./UndoNote.css";

/**
 * request 445 A5: a change that showed at once but didn't save is undone, and this says so, gently, with a
 * retry. One at a time, at the bottom above the tab bar; it goes by itself after a few seconds.
 */
export default function UndoNote() {
  const trouble = useTrouble();
  useEffect(() => {
    if (!trouble) return undefined;
    const gone = setTimeout(() => tellTrouble(null), 6000);
    return () => clearTimeout(gone);
  }, [trouble]);
  if (!trouble) return null;
  return (
    <div className="undo-note" role="alert" key={trouble.at}>
      <span>{trouble.words}</span>
      {trouble.retry && (
        <button
          type="button"
          onClick={() => {
            const again = trouble.retry;
            tellTrouble(null);
            again();
          }}
        >
          try again
        </button>
      )}
    </div>
  );
}
