import { useEffect, useMemo, useState } from "react";
import { useAppBack } from "../../shared/AppFrame.jsx";
import { NoteDays } from "./home/Notes.jsx";
import { Earlier } from "./home/Letters.jsx";
import "./home/home.css";

// The pushed screen of the notes & letters section: every little note, day by day, for a link that asks for all of
// them (?notes=all; on the page itself "earlier" opens more in place). Letters, little notes and jar notes open in
// the middle of the screen instead (Reveals.jsx). The screen opens with navigate(url), so the iPhone's edge swipe
// goes back.

const PAGE = 30;

export function AllNotesScreen({ notes, onOpen }) {
  const back = useAppBack("/world/mail");
  const [shown, setShown] = useState(PAGE);
  const some = useMemo(() => notes.slice(0, shown), [notes, shown]);
  useEffect(() => {
    document.title = "little notes ♡";
  }, []);
  return (
    <div className="app-screen mail-screen mail-screen--all">
      <header className="app-section__head">
        <button type="button" className="app-screen__back" onClick={back}>
          notes &amp; letters
        </button>
        <h1 className="app-section__title">your notes</h1>
        <p className="app-section__subtitle">{`${notes.length} little ${notes.length === 1 ? "note" : "notes"} between you`}</p>
      </header>
      <div className="app-section__body">
        <NoteDays notes={some} onOpen={onOpen} />
        {notes.length > shown && <Earlier left={notes.length - shown} what="notes" onClick={() => setShown((n) => n + PAGE)} />}
      </div>
    </div>
  );
}
