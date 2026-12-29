// The heart between the two pictures on the Us page opens the place for the thumb (owner, 29 Dec 2026: no extra card under it).
// Its button lies over the drawn heart (LoveLink.jsx) and over the two halves, whose taps reach further than their pictures. While the other one is holding out a thumb, the heart glows and beats.
import { useRef } from "react";
import { haptic } from "../../../../lib/native.js";
import { openThumb, useThumb } from "../../../../lib/thumb.js";
import { still } from "../../../../shared/edit/motion.js";
import "./thumb.css";

export default function ThumbHeart({ name }) {
  const { theirs } = useThumb();
  const heart = useRef(null);
  return (
    <>
      <button ref={heart} type="button" className="tk-heart-at" data-theirs={theirs || undefined} data-calm={still() || undefined} aria-label={theirs ? `thumb kiss. ${name} is holding out a thumb.` : "thumb kiss"} aria-haspopup="dialog" onClick={() => (haptic("light"), openThumb(heart.current))} />
      <span className="tk-heart-glow" aria-hidden="true" />
    </>
  );
}
