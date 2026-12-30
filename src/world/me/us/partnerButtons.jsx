// The two buttons on the partner's sheet (round 8), each one drawn as what it does: "send a <3" is a heart with wings, ready
// to go, and "kiss" is the two thumbprints leaning together (it opens the thumb kiss, me/us/thumb/). Their colours are the
// app's own two: love red for the heart, lavender for the kiss. The styles are in sheets.css (.us-do).
import { HEART } from "./thumb/placeArt.jsx";
import { CORE, THUMB } from "./thumb/ridges.js";

const WING = "M30 33C22 31 17 26 15.5 17.5c-.4-2.3 1.8-3.3 3.4-1.8 1.6 1.5 3.3 2.5 5.2 3.1-1.5-2-2.3-4.3-2.3-6.9 0-2.3 2.3-3 3.7-1.2 2 2.6 4.7 4.8 8.5 6.3Z";
const Wing = ({ side }) => (
  <g className={`us-do__wing us-do__wing--${side}`}>
    <path d={WING} />
    <path className="us-do__feather" d="M21.5 22.5c2.7 1.9 5.5 3 8.5 3.5" />
  </g>
);
export const WingedHeart = () => (
  <svg className="us-do__art" viewBox="0 0 84 54" aria-hidden="true" focusable="false">
    <Wing side="l" />
    <g transform="translate(84 0) scale(-1 1)">
      <Wing side="r" />
    </g>
    <g className="us-do__heart">
      <path className="us-do__heart-fill" d={HEART} transform="translate(20 4.5) scale(1.84)" />
      <path className="us-do__heart-low" d="M28 28C31.5 35 36.5 38.6 42 42 47.5 38.6 52.5 35 56 28 50.5 33.5 33.5 33.5 28 28Z" />
      <path className="us-do__heart-shine" d="M30.5 20.5c.2-3.6 2.2-6 5.2-6.6M30.6 25.2v.01" />
    </g>
  </svg>
);

const Thumb = ({ mine = false }) => (
  <g className={mine ? "us-do__thumb us-do__thumb--mine" : "us-do__thumb"}>
    <path className="us-do__skin" d={THUMB} />
    <path className="us-do__line" d="M27 101C20 82 19 58 27 41 38 20 62 20 73 41c8 17 7 40 1 58M41 96C36 82 35 66 39 54c4-12 18-12 22 0 3 11 3 24 1 38" />
    <path className="us-do__core" d={mine ? CORE.whorl : CORE.loop} transform="translate(0 6)" />
  </g>
);
export const TwoThumbs = () => (
  <svg className="us-do__art" viewBox="0 0 84 54" aria-hidden="true" focusable="false">
    <g transform="translate(33.5 30) rotate(-40) scale(.31) translate(-50 -66)">
      <g className="us-do__lean us-do__lean--l"><Thumb mine /></g>
    </g>
    <g transform="translate(50.5 30) rotate(40) scale(.31) translate(-50 -66)">
      <g className="us-do__lean us-do__lean--r"><Thumb /></g>
    </g>
    <g className="us-do__pop">
      <path d={HEART} transform="translate(37.4 -1) scale(.38)" />
      <path d={HEART} transform="translate(25 1) rotate(-18 3 3) scale(.27)" />
      <path d={HEART} transform="translate(52.5 0) rotate(18 3 3) scale(.27)" />
    </g>
  </svg>
);
