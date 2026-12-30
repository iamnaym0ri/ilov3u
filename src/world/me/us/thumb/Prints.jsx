// The two thumbprints (their lines: ridges.js). A print belongs to a person, a whorl or a loop, the same one on both
// phones; the colour says whose it is here: love red is this person's, lavender the other one's. In the middle of both is a
// little heart, and the lines grow out of it.
import { memo } from "react";
import { CORE, LOOP, THUMB, WHORL } from "./ridges.js";

/** `kind`: "whorl" | "loop". `turned`: it lies on the left, so it leans the other way. */
export const Print = memo(function Print({ kind, turned = false }) {
  const bands = kind === "loop" ? LOOP : WHORL;
  const flip = (kind === "loop") === turned;
  return (
    <svg className="tk-ink" viewBox="0 0 100 132" aria-hidden="true" focusable="false">
      <g transform={flip ? "translate(100 0) scale(-1 1)" : undefined}>
        <path className="tk-ink__skin" d={THUMB} />
        <path className="tk-ink__core" d={kind === "loop" ? CORE.loop : CORE.whorl} />
        {bands.map((d, i) => (
          <path key={i} className="tk-ink__lines" data-band={i} d={d} />
        ))}
      </g>
    </svg>
  );
});

/** Where a thumb goes: its outline, in dots. */
export const Spot = () => (
  <svg className="tk-spot" viewBox="0 0 100 132" aria-hidden="true" focusable="false">
    <path d={THUMB} />
  </svg>
);

/** The two of them so small that only the shapes are left, for the notice. */
export const TinyPrints = ({ size = 24 }) => (
  <svg className="tk-tiny" width={size} height={(size * 20) / 26} viewBox="0 0 26 20" fill="none" strokeLinecap="round" aria-hidden="true" focusable="false">
    <g transform="translate(9 10) rotate(-41)">
      <ellipse className="tk-tiny__mine" rx="6.3" ry="8.3" />
      <path className="tk-tiny__line" d="M-3.3 2.6V-1a3.3 3.3 0 0 1 6.6 0v3.6M0-.9v4.4" />
    </g>
    <g transform="translate(17 10) rotate(41)">
      <ellipse className="tk-tiny__theirs" rx="6.3" ry="8.3" />
      <path className="tk-tiny__line" d="M-3.3 2.6V-1a3.3 3.3 0 0 1 6.6 0v3.6M0-.9v4.4" />
    </g>
  </svg>
);
