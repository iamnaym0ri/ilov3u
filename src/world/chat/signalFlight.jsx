// From where it was pressed to where it lands (round 5): a bit of the signal lifts out of its tile, flies over the composer
// and the list to its card, and the picture there comes to life as it arrives. The card may still be on its way up when the
// bit leaves (the list makes room), so every frame flies to where the card is now.
import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { still as prefersLessMotion } from "../../shared/edit/motion.js";
import { SignalBit } from "./signalArt.jsx";

const MS = 420;
let waiting = null;

/** A signal is about to be sent from `node`. */
export function liftOff(node) {
  const box = node?.getBoundingClientRect?.();
  waiting = box?.width && !prefersLessMotion() ? { x: box.left + box.width / 2, y: box.top + box.height / 2, at: performance.now() } : null;
}
/** The card that's just been put into the chat takes it, if there is one: `{ x, y }`. */
export function takeFlight() {
  const from = waiting && performance.now() - waiting.at < 1200 ? waiting : null;
  waiting = null;
  return from;
}

const easing = (t) => 1 - (1 - t) ** 2.4;

export function Flight({ from, to, picture, onLand }) {
  const root = useRef(null);
  const land = useRef(onLand);
  land.current = onLand;
  useLayoutEffect(() => {
    const bit = root.current.firstChild;
    let start = null;
    let frame = 0;
    const step = (now) => {
      start ??= now;
      const box = to.current?.getBoundingClientRect();
      if (!box) return land.current();
      const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
      const rise = 34 + Math.abs(from.y - y) * 0.16;
      const t = Math.min(1, (now - start) / MS);
      const e = easing(t);
      bit.style.transform = `translate3d(${from.x + (x - from.x) * e}px, ${from.y + (y - from.y) * e - Math.sin(Math.PI * e) * rise}px, 0) scale(${0.8 + Math.sin(Math.PI * t) * 0.4})`;
      bit.style.opacity = t < 1 ? 1 : 0;
      if (now - start >= MS) land.current();
      else frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [from, to]);
  return createPortal(
    <div ref={root} className="sigflight" aria-hidden="true">
      <span style={{ opacity: 0 }}>
        <SignalBit {...picture} size={18} />
      </span>
    </div>,
    document.body,
  );
}
