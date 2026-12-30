// "<name> is holding out a thumb": small, at the top, wherever they are in the app. It's there as long as the thumb is (and
// long enough to be read); a tap opens the place right here, over whatever was on the screen; a flick puts it away.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useIncoming } from "../../../../lib/incoming.js";
import { haptic } from "../../../../lib/native.js";
import { openThumb } from "../../../../lib/thumb.js";
import { still } from "../../../../shared/edit/motion.js";
import { Print } from "./Prints.jsx";
import "./thumb.css";

const LEAST_MS = 4200;
const OUT_MS = 220;
/** Put away with a flick: quiet for this long. */
const HUSH_MS = 2 * 60_000;
/** Down again so soon after the last one: shown, without a buzz. */
const SAME_MS = 15_000;

/** `there`: the place is open already, so it goes at once. */
export default function ThumbNotice({ out, there = false, kind, name, locked = false, low = false }) {
  const [shown, setShown] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const arrived = useIncoming();
  const below = low || Boolean(arrived); // under the chat's own top row, or under something of theirs that arrived too
  const since = useRef(0);
  const quietUntil = useRef(0);
  const buzzedAt = useRef(-Infinity);
  const from = useRef(null);
  const pill = useRef(null);

  useEffect(() => {
    if (out) {
      const now = performance.now();
      if (now < quietUntil.current) return undefined;
      since.current = now;
      setShown(true);
      setLeaving(false);
      if (now - buzzedAt.current > SAME_MS) haptic("light");
      buzzedAt.current = now;
      return undefined;
    }
    if (!shown) return undefined;
    const timer = setTimeout(() => setLeaving(true), there ? 0 : Math.max(0, since.current + LEAST_MS - performance.now()));
    return () => clearTimeout(timer);
  }, [out]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!leaving) return undefined;
    const timer = setTimeout(() => {
      setShown(false);
      setLeaving(false);
    }, OUT_MS);
    return () => clearTimeout(timer);
  }, [leaving]);
  if (!shown) return null;

  const move = (event) => {
    if (from.current === null) return;
    const y = Math.min(0, event.clientY - from.current);
    pill.current.style.translate = `0 ${y}px`;
  };
  const up = (event) => {
    if (from.current === null) return;
    const y = event.clientY - from.current;
    from.current = null;
    if (y < -18) {
      quietUntil.current = performance.now() + HUSH_MS;
      setLeaving(true);
    } else pill.current.style.translate = "";
  };
  return createPortal(
    <div className="tk-note" role="status" data-leaving={leaving || undefined} data-below={below || undefined} data-calm={still() || undefined}>
      <button
        ref={pill}
        type="button"
        className="tk-note__pill"
        onPointerDown={(event) => (from.current = event.clientY)}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClick={() => !leaving && (haptic("light"), setLeaving(true), openThumb())}
      >
        <span className="tk-note__print" aria-hidden="true">
          <Print kind={kind} />
        </span>
        <span className="tk-note__words">{locked ? "someone" : name} is holding out a thumb</span>
      </button>
    </div>,
    document.body,
  );
}
