// What the place for the thumb is made of (round 8, "more cuter"): a card with a lace edge and a bow, a velvet heart in a tin
// to press the thumb on, and the little hearts that fly up when they touch. Drawn as the app's other small things are: one
// dark line around, flat colours, the light from above left. The colours are in thumb.css.
import { memo } from "react";

const arc = (n, dx, dy) => `a10 10 0 0 1 ${dx} ${dy}`.repeat(n);
const LACE = `M10 10${arc(15, 20, 0)}${arc(11, 0, 20)}${arc(15, -20, 0)}${arc(11, 0, -20)}Z`;
const HOLES = Array.from({ length: 15 }, (_, i) => [20 + i * 20, 6.5]).concat(Array.from({ length: 15 }, (_, i) => [20 + i * 20, 233.5]), Array.from({ length: 11 }, (_, i) => [6.5, 20 + i * 20]), Array.from({ length: 11 }, (_, i) => [313.5, 20 + i * 20]));
const HOLE = HOLES.map(([x, y]) => `M${x} ${y}h.01`).join("");
export const HEART = "M12 20.6C5.2 16 2.6 12.3 3 8.7 3.4 5.6 5.7 3.8 8.1 3.8c1.7 0 3.1.9 3.9 2.5.8-1.6 2.2-2.5 3.9-2.5 2.4 0 4.7 1.8 5.1 4.9.4 3.6-2.2 7.3-9 11.9Z";

export const Bow = () => (
  <svg className="tk-bow" viewBox="0 0 64 44" aria-hidden="true" focusable="false">
    <path className="tk-bow__tail" d="M27 21 16 40l7.5-1.8L27.5 43 34 23ZM37 21l11 19-7.5-1.8L36.5 43 30 23Z" />
    <path className="tk-bow__loop" d="M30 18C24 6 10 1 5.5 5.5 1.5 9.5 2 24 6.5 28 11.5 32 24 27 30 21ZM34 18C40 6 54 1 58.5 5.5 62.5 9.5 62 24 57.5 28 52.5 32 40 27 34 21Z" />
    <path className="tk-bow__fold" d="M27 18.5C20 14.5 14 13 9.5 13.5M27 21c-5 1.2-9 1.4-13 .8M37 18.5c7-4 13-5.5 17.5-5M37 21c5 1.2 9 1.4 13 .8" />
    <path className="tk-bow__shine" d="M9 9c2.5-1.8 6-1 9 1M46 10c3-2 6.5-2.8 9-1" />
    <rect className="tk-bow__knot" x="25.5" y="13" width="13" height="13" rx="5.5" />
  </svg>
);

/** The card: lace, the paper on it, a seam, and a few hearts printed on the paper. */
export const Lace = memo(function Lace() {
  return (
    <svg className="tk-lace" viewBox="0 0 320 240" aria-hidden="true" focusable="false">
      <path className="tk-lace__shade" d={LACE} transform="translate(0 6)" />
      <path className="tk-lace__edge" d={LACE} />
      <path className="tk-lace__holes" d={HOLE} />
      <rect className="tk-lace__paper" x="15" y="15" width="290" height="210" rx="16" />
      <rect className="tk-lace__seam" x="22" y="22" width="276" height="196" rx="11" />
      <g className="tk-lace__print">
        <path d={HEART} transform="translate(32 34) rotate(-14 12 12) scale(.8)" />
        <path d={HEART} transform="translate(271 32) rotate(16 12 12) scale(.8)" />
        <path d={HEART} transform="translate(153 34) scale(.6)" />
        <path d={HEART} transform="translate(30 122) rotate(10 12 12) scale(.5)" />
        <path d={HEART} transform="translate(280 118) rotate(-12 12 12) scale(.5)" />
        <path d={HEART} transform="translate(153.5 168) scale(.54)" />
      </g>
    </svg>
  );
});

// The tin and its velvet are one heart, twice: (0 0) is its middle.
const BIG = "M0 88C-60 50-96 16-96-26c0-34 24-58 53-58 19 0 35 10 43 27 8-17 24-27 43-27 29 0 53 24 53 58C96 16 60 50 0 88Z";
export const Pad = memo(function Pad() {
  return (
    <svg className="tk-pad__art" viewBox="-104 -100 208 210" aria-hidden="true" focusable="false">
      <path className="tk-tin-side" d={BIG} transform="translate(0 13)" />
      <path className="tk-tin" d={BIG} />
      <path className="tk-tin-in" d={BIG} transform="translate(0 1) scale(.875)" />
      <g transform="translate(0 -2) scale(.835)">
        <clipPath id="tk-velvet">
          <path d={BIG} />
        </clipPath>
        <path className="tk-cushion" d={BIG} />
        <g clipPath="url(#tk-velvet)">
          <path className="tk-velvet__low" d="M-100 6C-60 66 60 66 100 6V96H-100Z" />
          <path className="tk-seams" d="M-100-60 60 100M-60-100 100 60M-20-100 100 20M-100-20 20 100M100-60-60 100M60-100-100 60M20-100-100 20M100-20-20 100" />
        </g>
        <path className="tk-shine" d="M-76-31c1-20 13-34 30-35M-79-13v.01" />
        <path className="tk-velvet__rim" d={BIG} />
      </g>
      <path className="tk-tin-glint" d="M-88-34c2-24 18-40 39-42M60-73c12 5 21 15 25 28" />
    </svg>
  );
});

/** Hearts lying in wait: ThumbPlace.jsx sends them up when the two touch. */
export const Bits = memo(function Bits({ count = 10 }) {
  return (
    <span className="tk-bits">
      {Array.from({ length: count }, (_, i) => (
        <svg key={i} className="tk-bit" data-tone={i % 3} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d={HEART} />
        </svg>
      ))}
    </span>
  );
});
