import { useEffect, useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import ReactionBar from "../../shared/ReactionBar.jsx";
import { EditField, EditSheet } from "../../shared/edit/EditPencil.jsx";
import { artTitle } from "./gallery/kinds.js";
import { useDoodleActions } from "./gallery/useArtworks.js";
import { phoneZone } from "../../../shared/timeZone.js";

// The doodle card at the top of the play hub: the way into one's sketchbook. Saved things, and the
// notes the partner leaves on them, live in the gallery (gallery/GalleryCard.jsx, GalleryScreen.jsx);
// the reaction and note sheet for one of the partner's pieces (DoodleNotesSheet, below) opens there.

const NOTE_MAX = 300;

function SketchbookArt() {
  return (
    <svg viewBox="0 0 88 76" aria-hidden="true" className="play-doodle__art">
      <path d="M10 8h66q4 0 4 4v54q0 4-4 4H10q-4 0-4-4V12q0-4 4-4Z" fill="#fffaf2" stroke="#c595ad" strokeWidth="2" />
      <path d="M14 22h58M14 34h58M14 46h58M14 58h58" stroke="#f7e0ec" strokeWidth="1.5" />
      {[16, 26, 36, 46, 56, 66].map((x) => (
        <path key={x} d={`M${x} 4v8`} stroke="#ae8197" strokeWidth="2.4" strokeLinecap="round" />
      ))}
      <path d="M26 52c-6-4-9-8-8-12 1-4 6-5 8-1 2-4 7-3 8 1 1 4-2 8-8 12Z" fill="#f6b6cf" stroke="#c77ba1" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M46 52c2-9 8-14 16-14M54 30c1 4 4 6 8 6" fill="none" stroke="#9c4f79" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M62 22l1.6 3.4 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5Z" fill="#efcf88" />
    </svg>
  );
}

export default function DoodleCard({ onOpenSketchbook }) {
  return (
    <section className="app-card app-card--flush play-doodle" aria-labelledby="play-doodle-title">
      <header className="app-card__head">
        <h2 className="app-card__title" id="play-doodle-title">
          doodle
        </h2>
      </header>
      <button type="button" className="play-doodle__open" onClick={() => onOpenSketchbook({})}>
        <SketchbookArt />
        <span className="play-doodle__words">
          <strong>
            lets doodle<span aria-hidden="true">&lt;3</span>
          </strong>
          <span>a flower? a tiny cat? whatever’s in your head.</span>
          <span className="play-doodle__cta">open your sketchbook</span>
        </span>
      </button>
    </section>
  );
}

/** The sheet for one of the partner's doodles: a heart or an emoji, and little notes they'll see beside it. */
export function DoodleNotesSheet({ artworks, openId, onChange }) {
  const doodles = useDoodleActions();
  const index = artworks.findIndex((art) => art.id === openId);
  const art = index >= 0 ? artworks[index] : null;
  const [shown, setShown] = useState(null);
  const viewing = art ?? shown;
  const [draft, setDraft] = useState("");
  useEffect(() => {
    if (art) setShown(art);
  }, [art]);
  useEffect(() => setDraft(""), [openId]);
  // Each is a sealed item now (phase 5b): the reaction a reaction item, a note a comment item, and
  // a note always reaches their phone (the core words its push).
  const react = useMutation({ mutationFn: ({ id, reaction }) => doodles.react(id, reaction) });
  const add = useMutation({
    mutationFn: ({ id, body }) => doodles.addNote(id, body),
    onSuccess: () => setDraft(""),
  });
  const remove = useMutation({ mutationFn: (noteId) => doodles.removeNote(noteId) });
  const step = (by) => onChange(artworks[(index + by + artworks.length) % artworks.length].id);
  const when = useMemo(
    () => (viewing?.createdAt ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: phoneZone() }).format(new Date(viewing.createdAt)) : ""),
    [viewing?.createdAt],
  );
  return (
    <EditSheet
      open={Boolean(art)}
      onClose={() => onChange(null)}
      title="their doodle"
      subtitle={viewing ? `${artTitle(viewing)}${when ? ` · ${when}` : ""}` : undefined}
      onSave={draft.trim() ? () => add.mutateAsync({ id: viewing.id, body: draft.trim() }).then(() => false) : undefined}
      saveLabel="Leave note"
      dirty={Boolean(draft.trim())}
    >
      {viewing && (
        <div className="doodle-notes-sheet">
          <div className="doodle-notes-sheet__picture">
            <img src={viewing.url} alt={artTitle(viewing)} />
            {artworks.length > 1 && (
              <>
                <button type="button" className="doodle-notes-sheet__step" data-side="left" onClick={() => step(-1)} aria-label="Newer doodle">
                  ‹
                </button>
                <button type="button" className="doodle-notes-sheet__step" data-side="right" onClick={() => step(1)} aria-label="Older doodle">
                  ›
                </button>
              </>
            )}
          </div>
          <ReactionBar
            what="this doodle"
            reaction={viewing.reaction ?? null}
            onReact={(reaction) => react.mutate({ id: viewing.id, reaction })}
            error={react.isError ? "That reaction didn’t save. Try again?" : null}
            note="your partner sees it beside the doodle"
          />
          {viewing.notes?.length > 0 && (
            <ul className="doodle-notes-sheet__notes" aria-label="Your notes on this doodle">
              {viewing.notes.map((note) => (
                <li key={note.id}>
                  <p>{note.body}</p>
                  <div>
                    <small>left for them ♡</small>
                    <button type="button" disabled={remove.isPending && remove.variables === note.id} onClick={() => remove.mutate(note.id)}>
                      remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <EditField label="a little note on this one" hint={`${draft.length}/${NOTE_MAX} · it tells their phone`}>
            <textarea rows={3} maxLength={NOTE_MAX} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="this is so cute…" />
          </EditField>
          {remove.error && <p role="alert">{remove.error.message}</p>}
        </div>
      )}
    </EditSheet>
  );
}
