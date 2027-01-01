// A question with both answers into our memories, or out again, and the small word about it at the top of the screen.
import { useCallback, useRef } from "react";
import { haptic } from "../../../lib/native.js";
import { useKeepQuestion } from "../../../lib/keepQuestion.js";
import { SHELF, keptWords, said } from "../../../lib/said.js";

/** `keep(card, on, { there })`: a card of the game or an open day of the daily question. `there`: a tap on the word goes to the shelf. */
export function useKeep() {
  const keep = useRef(null);
  keep.current = useKeepQuestion();
  return useCallback((card, on, { there = false } = {}) => {
    haptic("light");
    keep.current.mutate({ card, keep: on }, { onSuccess: () => said(on ? { ...keptWords({ keep: true }), to: there ? SHELF.replace("photo", "question") : null } : { ...keptWords({ keep: false }), text: "you can read it again any time" }) });
  }, []);
}
