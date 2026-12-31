import { useEffect, useRef, useState } from "react";
import { EditField, EditSheet } from "../../../shared/edit/EditPencil.jsx";
import { phoneDay, useSaveSpaceValue } from "../../../lib/days.js";
import { STORY_MAX, TOGETHER, clearedBody, togetherBody } from "../widgetValues.js";

// "our story": one line about how they began, and the day it all started. Either of them sets it,
// as their own version of the space's shared `together` item (the widgets count the days from the
// same day), sealed on this phone.
export default function StorySheet({ open, onClose, together }) {
  const [line, setLine] = useState("");
  const [day, setDay] = useState("");
  useEffect(() => {
    if (!open) return;
    setLine(together?.story ?? "");
    setDay(together?.since ?? "");
  }, [open, together]);
  const lineField = useRef(null);
  const dayField = useRef(null);
  const save = useSaveSpaceValue(TOGETHER);
  const today = phoneDay();
  const body = togetherBody(day, { story: line });
  const had = Boolean(together?.since || together?.story);
  return (
    <EditSheet
      open={open}
      title="our story"
      subtitle="either of you can write it. it’s on both your phones."
      onClose={onClose}
      dirty={line.trim() !== (together?.story ?? "") || (day || "") !== (together?.since ?? "")}
      needs={[
        !line.trim() && !day && { at: lineField, say: "how it began" },
        day && day > today && { at: dayField, say: "a day that’s been" },
        (line.trim() || day) && !(day && day > today) && !body && { at: dayField, say: "the day it began" },
      ]}
      so="it’s your story"
      saveLabel="done"
      saving={save.isPending}
      error={save.error?.message ?? null}
      onSave={() => (save.mutate(body), Promise.resolve())}
      onDelete={had ? () => (save.mutate(clearedBody()), Promise.resolve()) : undefined}
      deleteLabel="Take our story off"
    >
      <EditField label="how it began" hint={`one line · ${line.length}/${STORY_MAX}`}>
        <textarea ref={lineField} rows={2} value={line} maxLength={STORY_MAX} onChange={(event) => setLine(event.target.value)} />
      </EditField>
      <EditField label="together since" hint="day 1 of you two. sealed on this phone, like everything else.">
        <input ref={dayField} type="date" value={day} max={today} onChange={(event) => setDay(event.target.value)} />
      </EditField>
    </EditSheet>
  );
}
