import { useEffect, useId, useRef, useState } from "react";
import "./paint.css";

// The colour club's paint, shared by the game alone and the one for two: one heart in two halves
// that touch, so the eye can compare them, and the pots the drops come from.

const HEART = "M150 252C62 188 22 140 22 88C22 48 52 20 88 20C115 20 138 36 150 60C162 36 185 20 212 20C248 20 278 48 278 88C278 140 238 188 150 252Z";

/**
 * Two halves of one heart: `left` and `right` are colours (null: still empty). A new colour spreads
 * from where the drop falls in. `leftName`, `rightName`: whose half it is, shown while it's empty.
 */
export function HeartHalves({ left, right, leftName, rightName, drop = null, score = null, joined = false, label }) {
  const id = useId().replace(/:/g, "");
  return (
    <span className="hh" data-joined={joined || undefined}>
      <svg viewBox="0 0 300 272" role="img" aria-label={label}>
        <defs>
          <clipPath id={`${id}l`}><path d="M150 252C62 188 22 140 22 88C22 48 52 20 88 20C115 20 138 36 150 60Z" /></clipPath>
          <clipPath id={`${id}r`}><path d="M150 252C238 188 278 140 278 88C278 48 248 20 212 20C185 20 162 36 150 60Z" /></clipPath>
        </defs>
        <Half clip={`url(#${id}l)`} colour={left} x={88} side="l" />
        <Half clip={`url(#${id}r)`} colour={right} x={212} side="r" />
        <path className="hh-shine" d="M46 88C46 66 60 48 80 45" />
        {!(left && right) && <path className="hh-seam" d="M150 62V250" />}
        <path className="hh-edge" d={HEART} />
        {!left && leftName && <text className="hh-name" x="88" y="112">{leftName}</text>}
        {!right && rightName && <text className="hh-name" x="212" y="112">{rightName}</text>}
      </svg>
      {drop && <i key={drop.key} className="hh-drop" data-side={drop.side ?? "r"} style={{ "--paint": drop.colour }} aria-hidden="true" />}
      {score != null && (
        <span className="hh-score" key={score}>
          {score}
          <small>%</small>
        </span>
      )}
    </span>
  );
}

/** One half: the colour it had, and the new one growing over it from where the drop landed. */
function Half({ clip, colour, x, side }) {
  const last = useRef(colour);
  const [layers, setLayers] = useState({ under: colour, over: null, key: 0 });
  useEffect(() => {
    if (last.current === colour) return;
    const under = last.current;
    last.current = colour;
    setLayers((old) => ({ under, over: colour, key: old.key + 1 }));
  }, [colour]);
  return (
    <g clipPath={clip}>
      <rect className="hh-empty" x="0" y="0" width="300" height="272" />
      {layers.under && <rect x="0" y="0" width="300" height="272" fill={layers.under} />}
      {layers.key > 0 && (
        <g key={layers.key} className="hh-spread" data-side={side}>
          {layers.over ? <circle cx={x} cy="116" r="190" fill={layers.over} /> : <circle className="hh-empty" cx={x} cy="116" r="190" />}
        </g>
      )}
    </g>
  );
}

/** One pot of paint: tap it for a drop. `count`: how many are in the mix. */
export function PaintPot({ name, colour, count = 0, disabled, onDrop }) {
  const [tip, setTip] = useState(0);
  return (
    <button
      type="button"
      className="club-pot paint-pot"
      aria-label={`a drop of ${name}${count ? `, ${count} in the mix` : ""}`}
      disabled={disabled}
      onClick={() => {
        setTip((n) => n + 1);
        onDrop();
      }}
    >
      <span key={tip} className="paint-pot__jar" data-tip={tip > 0 || undefined} aria-hidden="true">
        <svg viewBox="0 0 48 52">
          <path d="M7 14h34v28a7 7 0 0 1-7 7H14a7 7 0 0 1-7-7Z" fill="#fdfbf8" stroke="#5b4569" strokeWidth="2" />
          <path d="M9.5 20c5 3 9-2 14.5 0s9 2 14.5-.5V41a5.5 5.5 0 0 1-5.5 5.5H15A5.5 5.5 0 0 1 9.5 41Z" fill={colour} />
          <path d="M14 26v13" stroke="#fff" strokeOpacity="0.75" strokeWidth="3" strokeLinecap="round" />
          <rect x="4" y="6" width="40" height="9" rx="3.5" fill={colour} stroke="#5b4569" strokeWidth="2" />
          <path d="M9 9.5h12" stroke="#fff" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
      {count > 0 && (
        <span className="paint-pot__count" key={`n${count}`} aria-hidden="true">
          {count}
        </span>
      )}
      <span className="paint-pot__name">{name}</span>
    </button>
  );
}
