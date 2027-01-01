// "keep" on a day both have answered (round 14): the question and the two answers go into our memories, under "questions".
import { useAskReady } from "../../../../lib/askTurn.js";
import { useIsKept } from "../../../../lib/keepQuestion.js";
import { useKeep } from "../../../play/ask/useKeep.js";
import { Keep } from "./art.jsx";

/** `it`: an open day. `when`: its name in words, for a button that is only a sign (the book). */
export default function KeepDay({ it, when = null }) {
  const ready = useAskReady(), kept = useIsKept(it), keep = useKeep();
  // (For a moment after this person has answered, the answer isn't in the store yet: `parent` comes with it.)
  if (!ready || !it.parent) return null;
  const of = when ? ` the question from ${when}` : " it";
  return (
    <button type="button" className="dq-keep" aria-pressed={kept} aria-label={kept ? `kept in our memories. take${of} out again` : `keep${of} in our memories`} onClick={() => keep(it, !kept, { there: true })}>
      <Keep />
      {!when && (kept ? "kept" : "keep")}
    </button>
  );
}
