// The same picture in another light (round 5): the new one comes up over the old one, and the old one goes when nobody can
// see it any more. The hour and the season never jump.
import { useEffect, useRef, useState } from "react";
import { still } from "../../../shared/edit/motion.js";

const MS = 1600; // as long as walk.css says, and a little

/** `look`: { id, ... }; `children`: (look) => the picture in that light. */
export function Blend({ look, children, className = "" }) {
  const [two, setTwo] = useState([null, look]);
  const box = useRef(null);
  if (two[1] !== look) {
    // (What nobody sees is simply another picture the next time.)
    const plain = still() || document.hidden || two[1].id === look.id || box.current?.closest("[data-resting]");
    setTwo([plain ? null : two[1], look]);
  }
  const old = two[0];
  useEffect(() => {
    if (!old) return undefined;
    const timer = setTimeout(() => setTwo(([, now]) => [null, now]), MS);
    return () => clearTimeout(timer);
  }, [old]);
  return two.map((one, i) => one && (
    <div key={one.id} ref={i ? box : null} className={`blend ${i && old ? "blend--in" : ""} ${className}`}>
      {children(one)}
    </div>
  ));
}
