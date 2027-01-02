// The window of a chapter: it rises from the card, with the real thing in it to play with (src/world/show), one thing to do, and a small
// victory when it's done. Nobody has to: "go on", the cross, a tap beside it or a pull down, each is enough. Nothing in here is sent or kept.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { haptic } from "../../lib/native.js";
import { useModal } from "../../shared/edit/modal.js";
import { still } from "../../shared/edit/motion.js";
import { party } from "../../shared/party.js";
import { SHOWS } from "../show/index.js";
import Show from "../show/Show.jsx";
import "./tryout.css";

const LEAVE = 240;

export default function TryOut({ chapter, name, me, them, plus, last, onTall, onTried, onNext, onShut }) {
  const box = useRef(null);
  const words = useRef(null);
  const [n, setN] = useState(0);
  const [done, setDone] = useState(false);
  const [going, setGoing] = useState(false);
  const key = chapter.shows[n];
  const show = SHOWS[key];
  const more = n < chapter.shows.length - 1;

  const shut = useCallback((what) => {
    setGoing(true);
    setTimeout(what, still() ? 0 : LEAVE);
  }, []);
  useModal(box, !going, () => shut(onShut));
  useLayoutEffect(() => onTall(box.current.offsetHeight), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  // (VoiceOver begins at the title, in every one of them.)
  useEffect(() => words.current?.focus({ preventScroll: true }), [key]);

  const tried = () => {
    if (done) return;
    setDone(true);
    haptic("success");
    party({ from: box.current.querySelector(".tr-show"), size: "small" });
    onTried();
  };
  const on = () => {
    if (!more) return shut(onNext);
    haptic("light");
    setDone(false);
    return setN(n + 1);
  };

  // Pulled down by its head: it goes along, and far enough it's shut.
  const pull = useRef(null);
  const pulled = (event) => {
    const p = pull.current;
    if (!p || p.id !== event.pointerId) return;
    const y = event.clientY - p.y;
    if (!p.on && y < 6) return;
    if (!p.on) event.currentTarget.setPointerCapture?.(p.id);
    p.on = true;
    p.by = Math.max(0, y);
    box.current.style.transition = "none";
    box.current.style.transform = `translate3d(0, ${p.by}px, 0)`;
  };
  const let_ = () => {
    const p = pull.current;
    pull.current = null;
    if (!p?.on) return;
    box.current.style.transition = "";
    box.current.style.transform = "";
    if (p.by > 90) shut(onShut);
  };

  const { yours, more: adds } = show.plusWords ?? {};
  return (
    <>
      {createPortal(<i className="tr-dim" data-going={going || undefined} onClick={() => shut(onShut)} aria-hidden="true" />, document.body)}
      <div ref={box} className="tr-win" role="dialog" aria-modal="true" aria-label={`${show.title}, to try`} tabIndex={-1} data-going={going || undefined} data-done={done || undefined}>
        <header className="tr-win__head" onPointerDown={(event) => (pull.current = { id: event.pointerId, y: event.clientY, by: 0, on: false })} onPointerMove={pulled} onPointerUp={let_} onPointerCancel={let_}>
          <div key={key} className="tr-win__title">
            <h2 ref={words} tabIndex={-1}>{show.title}</h2>
            <small>just trying, nothing is sent or kept</small>
          </div>
          <button type="button" className="tr-win__x" aria-label="close" onClick={() => shut(onShut)}>
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d="M3.500 3.500l9 9M12.500 3.500l-9 9" />
            </svg>
          </button>
        </header>
        <div key={key} className="tr-win__show">
          <Show of={key} me={me} them={them} plus={plus} live rest={going} onTried={tried} onBroken={on} />
        </div>
        <footer className="tr-win__foot">
          <p aria-live="polite">
            <span key={`${key}${done}`}>{done ? show.done(name) : show.todo(name)}</span>
          </p>
          <button type="button" className="tr-win__on" onClick={on}>
            {last && !more ? "done" : "go on"}
          </button>
          {plus === "free" && yours && (
            <small className="tr-win__plus">
              <b>{yours}</b> {adds}
            </small>
          )}
        </footer>
      </div>
    </>
  );
}
