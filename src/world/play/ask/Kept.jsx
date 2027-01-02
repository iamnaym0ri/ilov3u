// One question both have answered: small (in the list on the box's page, and among our memories), and large over the page. Light: nothing
// of the engine is in here, so Us can show a kept one without loading the library of questions.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { questionWords } from "../../../lib/question.js";
import { HOW, asked, toned } from "./sets.js";
import { verdict } from "./sum.js";
import { Art, Close, Half, Heart, useTwo } from "./parts.jsx";
import { Answers } from "./CardFace.jsx";
import "./ask.css";
import "./kept.css";

/** One both answered, small: the question, and who said what. */
export function Small({ card, two, onOpen }) {
  const how = HOW[card.set], alike = card.same;
  return (
    <button type="button" className="qa-small" style={toned(card.set)} onClick={() => onOpen(card)} aria-haspopup="dialog">
      <span className="qa-small__art" aria-hidden="true"><Art set={card.set} width={38} /></span>
      <span className="qa-small__words">
        <strong>{asked(card.question)}</strong>
        {how === "words" ? (
          <>
            <span className="qa-small__said"><i data-who="me">you</i><span>{card.mine.text}</span></span>
            <span className="qa-small__said"><i data-who="them">{two.them.short}</i><span>{card.theirs.text}</span></span>
          </>
        ) : (
          <span className="qa-small__pick"><span aria-hidden="true" data-alike={alike || undefined}><Half whose="me" /><Half whose="them" /></span>{how !== "half" ? verdict(card, two.them.short) : alike ? `both ${card.question[card.mine.pick]}` : `you ${card.question[card.mine.pick]}, ${two.them.short} ${card.question[card.theirs.pick]}`}</span>
        )}
      </span>
      {card.kept && <span className="qa-small__kept" role="img" aria-label="kept in our memories"><Heart size={14} /></span>}
    </button>
  );
}

/** One of them, large: the turned card over the page. `meta`: a line under it; `children`: the buttons before "close". */
export function Look({ card, two, meta = null, onClose, children }) {
  const panel = useRef(null), [leaving, setLeaving] = useState(false);
  const shut = () => { if (!leaving) { setLeaving(true); setTimeout(onClose, 200); } };
  const latest = useRef(shut);
  latest.current = shut;
  useEffect(() => {
    const previous = document.activeElement, html = document.documentElement, key = (event) => event.key === "Escape" && latest.current();
    html.classList.add("game-sheet-open");
    panel.current?.focus({ preventScroll: true });
    document.addEventListener("keydown", key);
    return () => (html.classList.remove("game-sheet-open"), document.removeEventListener("keydown", key), previous?.focus?.({ preventScroll: true }));
  }, []);
  return createPortal(
    <div ref={panel} className="qa-lift" data-leaving={leaving || undefined} role="dialog" aria-modal="true" aria-label={asked(card.question)} tabIndex={-1} onClick={(event) => event.target === event.currentTarget && shut()}>
      <div className="qa-lift__card"><Answers card={card} two={two} /></div>
      {meta && <p className="qa-lift__meta">{meta}</p>}
      <footer className="qa-foot" data-state="open">
        {children}
        <button type="button" className="qa-round" onClick={shut}><Close />close</button>
      </footer>
    </div>,
    document.body,
  );
}

// ---------------------------------------------------------------- among our memories
/** A kept question as a card: what the shelf has of it (../../chat/memories/shelf.js questionSnapshot). */
const cardOf = ({ parent, snapshot }) => {
  // (On a day one of them had asked for another question: what theirs is an answer to.)
  const to = (said) => ({ ...said, to: said.asked ? questionWords(said.asked) : null });
  return { ...snapshot, key: parent, mine: to(snapshot.mine), theirs: to(snapshot.theirs) };
};
export function KeptCard({ memory, onOpen }) {
  const two = useTwo();
  return <div className="qa-kept"><Small card={cardOf(memory)} two={two} onOpen={() => onOpen(memory)} /></div>;
}
export function KeptLook({ memory, ...how }) {
  const two = useTwo();
  return <Look card={cardOf(memory)} two={two} {...how} />;
}
