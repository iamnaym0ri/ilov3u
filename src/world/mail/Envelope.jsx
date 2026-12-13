import { useLayoutEffect, useRef } from "react";
import { WaxSealGroup } from "./art.jsx";

// The first opening of a letter (2l), as the intro's second page draws it: the envelope flies up
// from where it was tapped, its wax seal lifts away, the flap folds back and the letter slides up
// out of it. The envelope is the letter's cream (a mascot's, vinyl with gold), and the seal is the
// one its writer pressed. Colours are the palette's materials (letters.css), so the dark preview
// follows.

export const toneFor = (letter) => {
  if (letter.author === "mascot") return "night";
  if (letter.locked) return "locked";
  return "cream";
};

/**
 * The first opening of a sealed letter, in the middle of the screen. Then `onDone(rect)` hands
 * over to the letter itself (it rises from `rect`, the paper's top, and unfolds) while the
 * envelope sinks away (`leaving`). A tap skips ahead. Transform and opacity only; the caller skips
 * it for Reduce Motion.
 */
export function EnvelopeOpening({ tone = "cream", seal = "heart", origin = null, leaving = false, onDone }) {
  const box = useRef(null);
  const paper = useRef(null);
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    const rect = paper.current?.getBoundingClientRect();
    onDone?.(rect && rect.width ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height * 0.5 } : null);
  };
  useLayoutEffect(() => {
    const node = box.current;
    if (!node || !origin) return undefined;
    const rect = node.getBoundingClientRect();
    const dx = origin.left + origin.width / 2 - (rect.left + rect.width / 2);
    const dy = origin.top + origin.height / 2 - (rect.top + rect.height / 2);
    const scale = Math.max(0.2, Math.min(1, origin.width / rect.width));
    const flight = node.animate(
      [
        { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`, opacity: 0.6 },
        { transform: "translate3d(0, -12px, 0) scale(1.03)", opacity: 1, offset: 0.7 },
        { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1 },
      ],
      { duration: 420, easing: "cubic-bezier(0.25, 0.75, 0.3, 1)", fill: "backwards" },
    );
    return () => flight.cancel();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div
      ref={box}
      className="envelope-opening"
      data-tone={tone}
      data-leaving={leaving || undefined}
      onAnimationEnd={(event) => event.animationName === "envelope-paper" && finish()}
      onClick={finish}
      role="img"
      aria-label="the envelope opens"
      data-testid="envelope-opening"
    >
      <svg className="envelope-opening__art envelope-drawing" viewBox="0 -10 200 160" aria-hidden="true">
        <ellipse className="env__shadow" cx="100" cy="146" rx="84" ry="4" />
        <rect className="env__inside" x="4" y="40" width="192" height="104" rx="10" />
        <path className="envelope-opening__flap-back env__flap-up" d="M6 41 L100 3 L194 41 Z" />
        <g ref={paper} className="envelope-opening__paper">
          <rect className="env__sheet" x="26" y="48" width="148" height="92" rx="3" />
          <path className="env__lines" d="M40 66h88M40 78h112M40 90h104M40 102h70" />
        </g>
        <path className="env__body" d="M4 44 L100 92 L196 44 V134 Q196 144 186 144 H14 Q4 144 4 134 Z" />
        <path className="env__fold" d="M8 140 L84 86 M192 140 L116 86" />
        <path className="envelope-opening__flap env__flap" d="M5 46 Q5 40 11 40 H189 Q195 40 195 46 L106 99 Q100 103 94 99 Z" />
        <g className="envelope-opening__seal">
          <WaxSealGroup seal={tone === "night" ? "gold" : seal} x={100} y={98} />
        </g>
      </svg>
    </div>
  );
}
