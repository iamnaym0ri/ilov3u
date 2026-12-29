// A week without anyone. How it gets up, packs a tiny bag and goes is seen once, by whoever comes first; after that its room is
// empty, its paw prints lead away, and a note hangs there. The two bring it home by calling: each holds and calls its name,
// whenever they come by.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import { still } from "../../shared/edit/motion.js";
import { haptic } from "../../lib/native.js";
import Note from "./Note.jsx";
import PetStage from "./PetStage.jsx";
import { CUSHION } from "./live/things.js";
import { leavingKey, petHere, setPetHere, useCare } from "./usePet.js";

const HOLD = 1100;

/** Its room: with it, as it packs, or without it. */
function Room({ pet, name, collar, how, going, seen, onLeft }) {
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
        <PetStage breed={pet.breed} name={name} collar={collar} how={how} tall={196} scale={1.16} foot={26} enter="leaves" onLeft={onLeft} />
      )}
      {going ? (
        <button type="button" className="pt-gone__skip" onClick={onLeft}>
          skip
        </button>
      ) : (
        <Note fresh={!seen} />
      )}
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
  const left = () => {
    setPetHere({ seen: { ...petHere().seen, left: key } });
    setScene("gone");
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
      <EditSheet open={open} doneOnly title={going ? name : `${name}’s basket is empty`} onClose={onClose}>
        <div className="pt-sheet pt-sheet--gone">
          <Room {...{ pet, name, collar, how, going }} seen={scene === "seen"} onLeft={left} />
          <div className="pt-gone__call" data-shut={going || undefined} inert={going}>
            <div>
              {mine ? (
                <p className="pt-small" aria-live="polite">
                  it heard you. now it’s listening for {partner}.
                </p>
              ) : (
                <>
                  <p className="pt-small">{theirs ? `${partner} called ${name}. it’s listening for you too.` : `${name} comes home when you’ve both called. you first, or ${partner}.`}</p>
                  <button ref={button} type="button" className="pt-call" aria-label={`call ${name}`} onPointerDown={start} onPointerUp={stop} onPointerCancel={stop} onContextMenu={(event) => event.preventDefault()} onClick={(event) => event.detail === 0 && call()}>
                    <span>call {name}</span>
                  </button>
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
