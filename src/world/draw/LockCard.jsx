// The card a drawing comes on, on a small drawn phone: glass, and the ink on it.
import { useMemo } from "react";
import InkCanvas from "../sketchbook/InkCanvas.jsx";
import { moveInk } from "../sketchbook/strokes.js";
import { inkBounds } from "./ink.js";

const CARD = { w: 1000, h: 400 };
/** A drawing made to fit the card, and the pens for it: thinner, the smaller it had to be. */
function onCard(strokes) {
  const box = inkBounds(strokes);
  const k = Math.min(1, (CARD.w - 120) / box.w, (CARD.h - 60) / box.h);
  const thin = Math.min(1, Math.max(0.45, k * 2));
  return { ink: moveInk(strokes, { k, dx: CARD.w / 2 - (box.x + box.w / 2) * k, dy: CARD.h / 2 - (box.y + box.h / 2) * k }), pens: [2.4 * thin, 1.3 * thin] };
}

export default function LockCard({ strokes }) {
  const { ink, pens } = useMemo(() => onCard(strokes), [strokes]);
  return (
    <span className="lock-card" aria-hidden="true">
      <InkCanvas strokes={ink} h={CARD.h} bold={pens} edge />
    </span>
  );
}
