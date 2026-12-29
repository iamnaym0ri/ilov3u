// Several pages of the book picked at once and taken out together (round 7). One's own go for both of them, the other
// one's only from this phone; what hangs on the shrine's board and isn't one's own stays (it's taken down there).
import { useEffect, useMemo, useState } from "react";
import { haptic } from "../../lib/native.js";
import { useShrineActions } from "../../lib/shrine.js";
import { mayTakeOut, takeOutOf, takingAllOut } from "./pieces.js";
import "./choosing.css";

/** `pieces`: the ones on the page now. "all" means every one there is: the rest of the book is read first. */
export function useChoosing({ pieces, whole, more }) {
  const actions = useShrineActions();
  const [on, setOn] = useState(false);
  const [all, setAll] = useState(false);
  const [marks, setMarks] = useState(() => new Set()); // the picked ones; with `all`, the ones left out
  const [asking, setAsking] = useState(false);
  const [said, setSaid] = useState("");
  const can = useMemo(() => pieces.filter(mayTakeOut), [pieces]);
  const picked = useMemo(() => (on ? can.filter((piece) => marks.has(piece.id) !== all) : []), [on, all, marks, can]);
  useEffect(() => {
    if (on && all && !whole) more();
  }, [on, all, whole, more, pieces.length]);
  const clear = () => (setAll(false), setMarks(new Set()), setAsking(false));
  return {
    on,
    picked,
    asking,
    said,
    reading: all && !whole,
    every: picked.length > 0 && picked.length === can.length,
    none: !can.length,
    has: (piece) => marks.has(piece.id) !== all && mayTakeOut(piece),
    turn: () => (haptic("light"), clear(), setSaid(""), setOn(!on)),
    ask: (yes) => (haptic("light"), setAsking(yes)),
    pickAll: () => (haptic("selection"), setAsking(false), setMarks(new Set()), setAll(!(picked.length && picked.length === can.length))),
    /** What a page does under the finger: it opens, or while one picks it's picked. */
    touch: (piece, onLook) =>
      !on
        ? { onClick: (event) => onLook(piece.id, event.currentTarget) }
        : {
            "aria-pressed": marks.has(piece.id) !== all && mayTakeOut(piece),
            disabled: !mayTakeOut(piece),
            onClick: () => {
              haptic("selection");
              setAsking(false);
              setMarks((was) => {
                const next = new Set(was);
                if (!next.delete(piece.id)) next.add(piece.id);
                return next;
              });
            },
          },
    async takeOut() {
      const list = picked;
      haptic("medium");
      clear();
      setOn(false);
      const back = await takingAllOut(list, (piece) => takeOutOf(piece, actions));
      setSaid(back ? `${back === 1 ? "one didn’t" : `${back} didn’t`} go just now. try again?` : "");
    },
  };
}

export function Tick({ choosing, piece }) {
  if (!choosing.on || !mayTakeOut(piece)) return null;
  return (
    <i className="scrap-tick" data-on={choosing.has(piece) ? "" : undefined} aria-hidden="true">
      <svg viewBox="0 0 12 12" fill="none" stroke="#fff6ee" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m3 6.300 2.100 2.100L9.200 4" /></svg>
    </i>
  );
}

const what = (list) => {
  const mine = list.filter((piece) => piece.mine).length;
  return { mine, theirs: list.length - mine, sent: list.some((piece) => piece.mine && piece.from === "chat") };
};
/** At the foot while one picks: all of them, and the one button that takes them out (it asks once). */
export function ChoosingBar({ choosing, name }) {
  if (!choosing.on) return null;
  const n = choosing.picked.length;
  const { mine, theirs, sent } = what(choosing.picked);
  const drawings = n === 1 ? "this drawing" : `${n} drawings`;
  return (
    <div className="scrap-bar" data-asking={choosing.asking ? "" : undefined}>
      {choosing.asking ? (
        <div className="scrap-bar__ask" role="alertdialog" aria-label={`delete ${drawings}?`}>
          <strong>delete {drawings}?</strong>
          <p>
            {[mine > 0 && `${theirs ? "yours go" : n === 1 ? "it goes" : "they go"} from both your phones, for good${sent ? ", and from your chat" : ""}.`, theirs > 0 && `${mine ? `${name}’s go` : n === 1 ? "it goes" : "they go"} from your phone only.`].filter(Boolean).join(" ")}
          </p>
          <span>
            <button type="button" onClick={() => choosing.ask(false)}>keep</button>
            <button type="button" data-out onClick={choosing.takeOut}>delete</button>
          </span>
        </div>
      ) : (
        <>
          <button type="button" onClick={choosing.pickAll} disabled={choosing.none}>{choosing.every ? "none" : "all"}</button>
          <span role="status">{choosing.reading ? "turning the pages…" : n ? `${n} picked` : "tap the ones to delete"}</span>
          <button type="button" data-out disabled={!n || choosing.reading} onClick={() => choosing.ask(true)}>delete</button>
          <button type="button" className="scrap-bar__close" aria-label="done picking" onClick={choosing.turn}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" /></svg>
          </button>
        </>
      )}
    </div>
  );
}
