import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { EditField, EditSheet } from "../../shared/edit/EditPencil.jsx";
import { useDoodleActions } from "../play/gallery/useArtworks.js";
import "./notesSheet.css";

const NOTE_MAX = 300;

/** Little notes on something the partner kept in the book: they see them beside it, and their phone says so. */
export default function NotesSheet({ piece, open, onClose }) {
  const doodles = useDoodleActions();
  const [draft, setDraft] = useState("");
  useEffect(() => setDraft(""), [piece.id, open]);
  const add = useMutation({ mutationFn: (body) => doodles.addNote(piece.id, body), onSuccess: () => setDraft("") });
  const remove = useMutation({ mutationFn: (id) => doodles.removeNote(id) });
  const notes = piece.art?.myNotes ?? [];
  return (
    <EditSheet open={open} onClose={onClose} title="a little note" onSave={draft.trim() ? () => add.mutateAsync(draft.trim()) : undefined} saveLabel="Leave it" dirty={Boolean(draft.trim())} error={add.error?.message ?? remove.error?.message ?? null}>
      <div className="scrap-notes">
        <EditField label="on this drawing" hint={`${draft.length}/${NOTE_MAX} · it tells their phone`}>
          <textarea rows={3} maxLength={NOTE_MAX} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="this is so cute…" />
        </EditField>
        {notes.length > 0 && (
          <ul aria-label="your notes on it">
            {notes.map((note) => (
              <li key={note.id}>
                <p>{note.body}</p>
                <button type="button" disabled={remove.isPending && remove.variables === note.id} onClick={() => remove.mutate(note.id)}>
                  take back
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </EditSheet>
  );
}
