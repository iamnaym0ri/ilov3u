// "what's new" (round 10): the sheet a little theatre plays in (news/Show.jsx; what is played: news/acts.jsx).
import { lazy, Suspense, useEffect } from "react";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import { useAskReady } from "../../lib/askTurn.js";
import { usePet } from "../pet/usePet.js";
import { markNewsSeen } from "./news/seen.js";

const Show = lazy(() => import("./news/Show.jsx"));

export default function NewSheet({ open, onClose }) {
  const has = { pet: usePet().ready, ask: useAskReady() };
  useEffect(() => {
    if (open) markNewsSeen();
  }, [open]);
  return (
    <EditSheet open={open} doneOnly title="what’s new" onClose={onClose}>
      <Suspense fallback={<div className="set-wait" />}>
        <Show has={has} />
      </Suspense>
    </EditSheet>
  );
}
