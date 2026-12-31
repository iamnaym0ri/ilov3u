// Where an answer is written: the day's question, and lines to write on. `it`: the day (question.js dayOf), null when it's shut.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { EditSheet } from "../../../../shared/edit/EditPencil.jsx";
import { haptic } from "../../../../lib/native.js";
import { ANSWER_MAX, questionWords, useSaveAnswer } from "../../../../lib/dayQuestion.js";

export default function AnswerSheet({ it, name, title = "today’s question", onClose }) {
  const last = useRef(it);
  if (it) last.current = it;
  const day = last.current;
  const [text, setText] = useState("");
  const had = day?.mine?.text ?? "";
  useEffect(() => {
    if (it) setText(it.mine?.text ?? "");
  }, [it?.day]); // eslint-disable-line react-hooks/exhaustive-deps
  // Somebody who tapped the empty line wants to write: the keyboard comes once the sheet is up. (To change one, they tap where.)
  const field = useRef(null);
  useEffect(() => {
    if (!it || it.mine) return undefined;
    const timer = setTimeout(() => field.current?.focus({ preventScroll: true }), 440);
    return () => clearTimeout(timer);
  }, [it?.day]); // eslint-disable-line react-hooks/exhaustive-deps
  // As many lines as it needs, up to seven; then it scrolls.
  useLayoutEffect(() => {
    const node = field.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${Math.min(node.scrollHeight + 2, 7 * 33.5 + 16)}px`;
  }, [text, it?.day]);
  const save = useSaveAnswer();
  const left = ANSWER_MAX - text.length;
  return (
    <EditSheet
      open={Boolean(it)}
      title={title}
      onClose={onClose}
      dirty={text.trim() !== had}
      needs={[!text.trim() && { at: field, say: "your answer" }]}
      so={day?.theirs ? "both open" : "it’s kept"}
      onSave={() => (haptic("light"), text.trim() !== had && save.mutate({ day: day.day, question: day.question, text }), Promise.resolve())}
    >
      {day && (
        <div className="dq-write">
          <p className="dq-write__ask" id="dq-write-ask">
            {questionWords(day.question)}
          </p>
          <textarea ref={field} className="dq-write__lines" rows={4} value={text} maxLength={ANSWER_MAX} aria-labelledby="dq-write-ask" placeholder="write it as you’d say it" onChange={(event) => setText(event.target.value)} />
          <p className="dq-write__note">
            <span>{day.theirs ? `${name} answered already. this opens both.` : `${name} reads it once you’ve both answered.`}</span>
            {left < 80 && <span aria-live="polite">{left}</span>}
          </p>
        </div>
      )}
    </EditSheet>
  );
}
