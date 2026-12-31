// The form that's still in the hand (a shape just drawn, a stamp just pressed): a thread round it, a knob at each corner to
// pull and a small heart above it to turn it by; a line has its two ends. What the finger does with them: hand.js.
import { memo, useEffect, useState } from "react";
import { handlesOf } from "./hand.js";

/** `part`: what of the page is seen, and where on the stage (lens.js partOf). */
export default memo(function Held({ pen, part, room }) {
  const [held, setHeld] = useState(pen.held);
  useEffect(() => {
    setHeld(pen.held);
    return pen.watch(setHeld);
  }, [pen]);
  if (!held) return null;
  const k = part.box.w / part.win.w;
  const { ends, turn } = handlesOf(held, ([x, y]) => [part.box.x + (x - part.win.x) * k, part.box.y + (y - part.win.y) * k]);
  const at = (n) => Math.round(n * 10) / 10;
  const frame = `M${ends.map(([x, y]) => `${at(x)} ${at(y)}`).join("L")}${turn ? "Z" : ""}`;
  const stem = turn && `M${at((ends[0][0] + ends[1][0]) / 2)} ${at((ends[0][1] + ends[1][1]) / 2)}L${at(turn[0])} ${at(turn[1])}`;
  return (
    <svg className="ez-held" style={{ width: room.w, height: room.h }} viewBox={`0 0 ${room.w} ${room.h}`} aria-hidden="true">
      {turn && <path d={`${frame}${stem}`} className="ez-held__under" />}
      {turn && <path d={`${frame}${stem}`} className="ez-held__thread" />}
      {ends.map(([x, y], i) => (
        <g key={i} transform={`translate(${at(x)} ${at(y)})`}>
          <circle r="8.500" cy="1" fill="#46152a" opacity="0.2" />
          <circle r="7" fill="#fffaf4" stroke="#d5304f" strokeWidth="2.200" />
        </g>
      ))}
      {turn && (
        <g transform={`translate(${at(turn[0])} ${at(turn[1])})`}>
          <circle r="14" cy="1" fill="#46152a" opacity="0.2" />
          <circle r="13" fill="#fffaf4" stroke="#d5304f" strokeWidth="1.600" />
          <path d="M-5.600 1.500A5.800 5.800 0 1 1 1 5.700M-8 -1.200l2.400 3 3.200-2.200" fill="none" stroke="#c2243f" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
});
