// The pieces every drawn item is put together from. An item is a small stack of drawings on one sheet
// of 96 by 120 (the ledge's surface is at y 112): one still drawing with everything that doesn't move,
// and a separate sheet for each part that does, so the phone draws the shapes once and then only moves
// finished sheets (items.css: transform and opacity, nothing else).
import { fx, mat, tone } from "./materials.js";

export const SHEET = { width: 96, height: 120, floor: 112 };

/** One sheet of an item. `c` names how it moves (items.css, "idle motion"). */
export const Layer = ({ c = "", children, ...rest }) => (
  <svg className={`it-layer ${c}`.trim()} viewBox="0 0 96 120" aria-hidden="true" focusable="false" {...rest}>
    {children}
  </svg>
);

/** The shadow an item throws where it stands: a small dark line of contact in a soft, longer pool. */
export const Contact = ({ x = 48, w = 24, y = 111.5 }) => (
  <g>
    <ellipse cx={x + w * 0.22} cy={y + 1.2} rx={w * 1.34} ry={w * 0.24 + 1.6} fill={fx("contact")} opacity=".7" />
    <ellipse cx={x + 1} cy={y} rx={w * 0.96} ry={w * 0.1 + 1.1} fill={fx("contact")} />
  </g>
);

/** A four-pointed glint, drawn around its own middle. */
export const Glint = ({ x, y, r = 8, c = "it-glint" }) => (
  <Layer c={c} style={{ transformOrigin: `${(x / 96) * 100}% ${(y / 120) * 100}%` }}>
    <path d={`M${x} ${y - r}c${r * 0.1} ${r * 0.66} ${r * 0.34} ${r * 0.9} ${r} ${r}c${-r * 0.66} ${r * 0.1} ${-r * 0.9} ${r * 0.34} ${-r} ${r}c${-r * 0.1} ${-r * 0.66} ${-r * 0.34} ${-r * 0.9} ${-r} ${-r}c${r * 0.66} ${-r * 0.1} ${r * 0.9} ${-r * 0.34} ${r} ${-r}Z`} fill="var(--it-shine)" />
  </Layer>
);

/** A small heart centred on x, y, `s` wide. */
export const heartPath = (x, y, s) => {
  const k = s / 20;
  const p = (dx, dy) => `${Math.round((x + dx * k) * 100) / 100} ${Math.round((y + dy * k) * 100) / 100}`;
  return `M${p(0, 9)}C${p(-5, 5)} ${p(-10, 1)} ${p(-10, -4)}C${p(-10, -8.4)} ${p(-3, -10.4)} ${p(0, -4.6)}C${p(3, -10.4)} ${p(10, -8.4)} ${p(10, -4)}C${p(10, 1)} ${p(5, 5)} ${p(0, 9)}Z`;
};

/** A satin bow, small: for a jar's neck, a key, a bunch of flowers. `x`, `y`: its knot. */
export const TinyBow = ({ x, y, s = 1, ramp = "petal", tails = true }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {tails && (
      <>
        <path d="M-.6 1C-2.4 5 -4.4 8.4 -7 11.6L-3.6 11L-2 13.6C-.2 9.6 .8 5.4 .8 1.4Z" fill={mat(ramp, "d")} />
        <path d="M.6 1C2 5 3.6 8 6 11L2.8 10.8L1.4 13.2C.2 9.4 -.4 5.2 -.6 1.4Z" fill={tone(ramp, 4)} />
      </>
    )}
    <path d="M0 0C-3.4 -4.6 -9.6 -6.4 -10.2 -2C-10.8 2.6 -4.6 3.8 0 .6Z" fill={mat(ramp, "d")} />
    <path d="M0 0C3.4 -4.6 9.6 -6.4 10.2 -2C10.8 2.6 4.6 3.8 0 .6Z" fill={mat(ramp, "d")} />
    <path d="M-2 -.6C-4.2 -2.6 -7.4 -3.6 -8 -1.6C-8.4 .6 -5 1.2 -2 .2ZM2 -.6C4.2 -2.6 7.4 -3.6 8 -1.6C8.4 .6 5 1.2 2 .2Z" fill={tone(ramp, 4)} opacity=".75" />
    <ellipse cx="0" cy=".2" rx="2.1" ry="2.3" fill={mat(ramp, "s")} />
  </g>
);

/** The brass ring and bead a charm hangs by; `y` where the charm starts. The cord itself is the frame's (FrameGifts). */
export const Ring = ({ y = 28, bead = "ruby" }) => (
  <>
    <path d={`M48 0V${y - 12}`} stroke={tone("gold", 5)} strokeWidth="1.5" strokeLinecap="round" />
    <path d={`M47.5 0V${y - 12}`} stroke={tone("gold", 2)} strokeWidth=".7" strokeLinecap="round" />
    <circle cx="48" cy={y - 10.4} r="3.1" fill={mat(bead, "s")} />
    <circle cx="48" cy={y - 3.2} r="3.7" fill="none" stroke={tone("gold", 5)} strokeWidth="1.9" />
    <circle cx="48" cy={y - 3.4} r="3.7" fill="none" stroke={tone("gold", 2)} strokeWidth="1" />
  </>
);
