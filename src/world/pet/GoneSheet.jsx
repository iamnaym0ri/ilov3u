// A week without anyone: it thought the two of them were lost, and went to look for them. How it puts their picture into its
// bundle and goes is seen once, by whoever comes first; after that its cushion is empty, its paw prints lead away, and a note
// hangs there. The two bring it home by calling: each holds and calls its name, whenever they come by. Who has called already is
// seen at one look: their faces, left and right of the way home.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import { still } from "../../shared/edit/motion.js";
import { haptic } from "../../lib/native.js";
import Caller, { usePictures } from "./Caller.jsx";
import Note, { Paw } from "./Note.jsx";
import PetStage from "./PetStage.jsx";
import { CUSHION } from "./live/things.js";
import { leavingKey, petHere, setPetHere, useCare } from "./usePet.js";

const HOLD = 1100;

/** Its room: with it, as it packs, or without it. */
function Room({ pet, name, collar, how, going, seen, onLeft, onSkip }) {
  return (
    <div className="pt-room pt-gone" data-empty={!going || undefined}>
      {seen ? (
        <span className="pt-gone__bed" aria-hidden="true">
          <svg viewBox="0 0 92 23" width="128" height="32" dangerouslySetInnerHTML={{ __html: CUSHION }} />
          {[150, 171, 192, 213, 234, 255, 276, 297].map((x) => (
            <i key={x} className="pt-print" style={{ left: x - 18, top: 26 }} />
          ))}
        </span>
      ) : (
        <PetStage breed={pet.breed} name={name} collar={collar} how={how} tall={196} scale={1.16} foot={26} enter="leaves" onLeft={() => onLeft()} />
      )}
      {going ? (
        <button type="button" className="pt-gone__skip" onClick={onSkip}>
          skip
        </button>
      ) : (
        <Note fresh={!seen} />
      )}
    </div>
  );
}

const Heart = () => (
  <svg className="pt-heard__heart" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 20.400C6.400 16.600 3.200 13.400 3.200 9.600 3.200 6.900 5.300 4.900 7.800 4.900c1.800 0 3.300 1 4.200 2.500.900-1.500 2.400-2.500 4.200-2.500 2.500 0 4.600 2 4.600 4.700 0 3.800-3.200 7-8.800 10.800Z" fill="currentColor" stroke="var(--surface)" strokeWidth="2.400" strokeLinejoin="round" paintOrder="stroke" />
  </svg>
);
/** You and your partner, and between you what there is to do. */
function Two({ mine, theirs, partner, children }) {
  const pictures = usePictures();
  const one = (own, called, name) => (
    <span className="pt-heard__one" data-called={called || undefined}>
      <span className="pt-heard__face">
        <Caller mine={own} picture={own ? pictures.mine : pictures.theirs} name={name} size={46} />
        {called && <Heart />}
      </span>
      {name}
      <span className="sr-only">{called ? "called it" : "hasn’t called yet"}</span>
    </span>
  );
  return (
    <div className="pt-heard">
      {one(true, mine, "you")}
      {children}
      {one(false, theirs, partner)}
    </div>
  );
}

export default function GoneSheet({ open, pet, how, name, collar, partner, onClose }) {
  const care = useCare();
  const [ring, setRing] = useState(null);
  const { mine, theirs } = how.where.heard;
  const button = useRef(null);
  const held = useRef(0);
  const [short, setShort] = useState(false);
  // "going": it's packing; "gone": it has just left; "seen": it had left before.
  const [scene, setScene] = useState("seen");
  const key = leavingKey(how);
  useEffect(() => () => cancelAnimationFrame(held.current), []);
  useEffect(() => {
    if (!open || !key) return;
    const fresh = petHere().seen?.left !== key && !mine && !theirs && !still();
    setScene(fresh ? "going" : "seen");
    if (!fresh) setPetHere({ seen: { ...petHere().seen, left: key } });
  }, [open, key]); // eslint-disable-line react-hooks/exhaustive-deps
  const left = (then = "gone") => {
    setPetHere({ seen: { ...petHere().seen, left: key } });
    setScene(then);
  };

  const call = () => {
    const r = button.current?.getBoundingClientRect();
    haptic("success");
    setRing({ x: r ? r.left + r.width / 2 : innerWidth / 2, y: r ? r.top + r.height / 2 : innerHeight / 2, n: Date.now() });
    setTimeout(() => haptic("light"), 260);
    setTimeout(() => haptic("light"), 520);
    setTimeout(() => setRing(null), 2500);
    // (The name goes out first; then it's heard.)
    setTimeout(() => {
      care("called");
      if (theirs) onClose();
    }, 1500);
  };
  const stop = () => {
    if (!held.current) return;
    cancelAnimationFrame(held.current);
    held.current = 0;
    button.current?.style.setProperty("--pt-held", 0);
    setShort(true);
  };
  const start = (event) => {
    if (ring || held.current) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const from = performance.now();
    let beat = 0;
    const go = () => {
      const p = Math.min(1, (performance.now() - from) / HOLD);
      button.current?.style.setProperty("--pt-held", p);
      if (p > beat) (haptic("selection"), (beat += 0.25));
      if (p < 1) return void (held.current = requestAnimationFrame(go));
      held.current = 0;
      button.current?.style.setProperty("--pt-held", 0);
      call();
    };
    held.current = requestAnimationFrame(go);
  };

  const going = scene === "going";
  return (
    <>
      <EditSheet open={open} doneOnly title={going ? name : `${name} went to look for you`} onClose={onClose}>
        <div className="pt-sheet pt-sheet--gone">
          <Room {...{ pet, name, collar, how, going }} seen={scene === "seen"} onLeft={left} onSkip={() => left("seen")} />
          <div className="pt-gone__call" data-shut={going || undefined} inert={going}>
            <div>
              {mine ? (
                <>
                  <p className="pt-small" aria-live="polite">
                    it heard you and turned round. now it’s listening for {partner}.
                  </p>
                  <Two {...{ mine, theirs, partner }}>
                    <span className="pt-heard__way" aria-hidden="true">
                      {[0, 1, 2, 3, 4, 5].map((k) => (
                        <i key={k} data-lit={k > 2 || undefined} style={{ transform: `translateY(${k % 2 ? 5 : -5}px) rotate(-76deg)` }}>
                          <Paw size={15} />
                        </i>
                      ))}
                    </span>
                  </Two>
                </>
              ) : (
                <>
                  <p className="pt-small">{theirs ? `${partner} has called, and ${name} turned round. it’s listening for you too.` : `it thought you two were lost. call it, each of you, and it comes home.`}</p>
                  <Two {...{ mine, theirs, partner }}>
                    <button ref={button} type="button" className="pt-call" aria-label={`call ${name}`} onPointerDown={start} onPointerUp={stop} onPointerCancel={stop} onContextMenu={(event) => event.preventDefault()} onClick={(event) => event.detail === 0 && call()}>
                      <span>call {name}</span>
                    </button>
                  </Two>
                  <p className="pt-small">{short ? "a little longer: it’s far away" : "press and hold"}</p>
                </>
              )}
            </div>
          </div>
        </div>
      </EditSheet>
      {ring &&
        createPortal(
          <div key={ring.n} className="pt-ring" style={{ "--pt-x": `${ring.x}px`, "--pt-y": `${ring.y}px` }} aria-hidden="true">
            <i />
            <i />
            <i />
            <b>{name}!</b>
          </div>,
          document.body,
        )}
    </>
  );
}
