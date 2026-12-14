// The paywall's and the welcome's frame (lists/83): the intro design's 390 x 844 phone, drawn at the
// size of this one (scaled to fit, so its pictures, words and timings stay as designed), over the app.
// Its symbols (the sample photos and the two little faces) are drawn once here. Behind PLUS_ON.
import { useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import DEFS from "./defs.svg?raw";
import "./plus.css";
import "./frame.css";

const W = 390, H = 844;
const fit = () => (typeof window === "undefined" ? 1 : Math.min(window.innerWidth / W, window.innerHeight / H));

export function Frame({ label, welcome = false, top, foot, children, frameRef }) {
  const [k, setK] = useState(fit);
  useLayoutEffect(() => {
    const again = () => setK(fit());
    window.addEventListener("resize", again);
    return () => window.removeEventListener("resize", again);
  }, []);
  return createPortal(
    <div className="plus-screen" role="dialog" aria-modal="true" aria-label={label}>
      <div className="plus-fit" style={{ width: `${W * k}px`, height: `${H * k}px` }}>
        <main ref={frameRef} className={`device${welcome ? " in-welcome" : ""}`} style={{ transform: `scale(${k})` }}>
          <span className="plus-defs" aria-hidden="true" dangerouslySetInnerHTML={{ __html: DEFS }} />
          <div className="screen-bg" />
          {top}
          <div className="viewport">{children}</div>
          {foot}
        </main>
      </div>
    </div>,
    document.body,
  );
}

export const CloseIcon = () => (
  <svg className="ill" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
  </svg>
);
export const BackIcon = () => (
  <svg className="ill" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M14.5 5.5 8 12l6.5 6.5" />
  </svg>
);
