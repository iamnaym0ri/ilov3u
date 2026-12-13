import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { eraseSomeoneElsesStore } from "../../lib/account.js";
import { SOMEONE_ELSE } from "../../lib/keptStore.js";
import { goBackFromSignIn } from "../../lib/session.js";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import "../legal/legal.css";

/**
 * #354: the sign-in went through, and this phone still keeps someone else's ilov3u (their session
 * ran out, or their account is paused): asked before anything of it goes (lib/keptStore.js). "go
 * back" (the main one) ends the new session, keeps the store and shows the sign-in again; "erase
 * it and carry on" (quiet, in the danger colour) erases it, then `onErased` carries on. Only its
 * own buttons answer it. It never says whose it was: no name, no picture.
 */
export default function SomeoneElsesPhone({ onErased }) {
  const queryClient = useQueryClient();
  const [working, setWorking] = useState(false);
  const [error, setError] = useState(null);
  const answer = (action) => async () => {
    if (working) return;
    setWorking(true);
    setError(null);
    try {
      await action();
    } catch {
      setError("that didn’t go through. check your connection, then try again ♡");
      setWorking(false);
    }
  };
  const goBack = answer(() => goBackFromSignIn(queryClient));
  const erase = answer(async () => {
    await eraseSomeoneElsesStore();
    onErased();
  });
  return (
    <EditSheet open title={SOMEONE_ELSE.title} variant="us" saving={working} fixed>
      <div className="notice notice--kept" role="document">
        <svg className="notice__art" viewBox="0 0 64 48" aria-hidden="true">
          <rect x="21" y="3" width="22" height="42" rx="5" fill="none" stroke="currentColor" strokeWidth="2.4" />
          <path d="M29 8h6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M32 21c-1.8-2.2-5.3-1-4.5 1.8.6 1.7 2.7 2.9 4.5 4.2 1.8-1.3 3.9-2.5 4.5-4.2.8-2.8-2.7-4-4.5-1.8z" fill="currentColor" />
        </svg>
        <p className="notice__text">{SOMEONE_ELSE.line}</p>
        {error && (
          <p className="notice__error" role="alert">
            {error}
          </p>
        )}
        <button type="button" className="notice__ok" onClick={goBack} disabled={working}>
          {SOMEONE_ELSE.back}
        </button>
        <button type="button" className="notice__later notice__later--danger" onClick={erase} disabled={working}>
          {SOMEONE_ELSE.erase}
        </button>
      </div>
    </EditSheet>
  );
}
