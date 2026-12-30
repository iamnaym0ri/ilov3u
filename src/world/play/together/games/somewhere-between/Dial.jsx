import { useEffect, useRef, useState } from "react";
import { feel } from "../../../games/_solo/feel.js";
import { land, squash } from "../../../games/_solo/motion.js";
import { Painted } from "../../../games/_solo/paint.jsx";
import { play } from "../../../games/luck/_kit/sound.js";
import { BOX, CX, CY, Glass, Light, R, RING, Ring, Shine, Spot, Whole, point } from "./arcArt.jsx";

// The arc between the two ends of the card: from the left end (0) to the right one (100), its light going from one colour to the other.
// When the spot may be seen (`open`) the light pales and the spot opens in it: 4 in the middle, 3 and 2 beside it. A white loop
// slides along it: press anywhere and slide.

/** How long it takes from `open` until the spot is lit (between.css moves it). */
export const LIGHTS = 420;
const WIDE = 384; // (the pictures are painted for this width and shrink where the lamp is smaller)
const fill = { width: "100%", height: "100%" };
export const isDark = () => document.documentElement.dataset.scheme === "dark";
export const swing = (value) => (value - 50) * 1.8;

/** One layer of the arc: a picture as large as the arc itself. */
const Layer = ({ id, className, children }) => (
  <span className={`sb-layer ${className ?? ""}`}>
    <Painted id={`sb-${id}`} box={BOX} width={WIDE} style={fill}>
      {children}
    </Painted>
  </span>
);

/**
 * `target`: the spot (null: this phone doesn't know it). `open`: it may be seen. `value`: where the ring is (null: nobody has it).
 * `owner`: whose ring. `faint`: theirs, seen from here. What's put inside stands under the arc.
 */
export default function Dial({ value = null, onChange, interactive = false, target = null, open = false, owner = "a", faint = false, colors, label, children, hint }) {
  const box = useRef(null);
  const ring = useRef(null);
  const dragging = useRef(null);
  const last = useRef(value);
  const [held, setHeld] = useState(null); // "near": on its way to the finger; "on": at the finger
  const dark = isDark();
  useEffect(() => {
    if (dragging.current == null) last.current = value;
  }, [value]);
  // Whoever's turn it becomes gets the ring: it's put onto the glass.
  const there = value != null;
  const was = useRef(there && !interactive);
  useEffect(() => {
    if (there && !was.current) land(ring.current, { high: 46, hard: 0.5, delay: 180, hit: () => (feel("set", 0, { quiet: !interactive }), interactive && play("clink")) });
    was.current = there;
  }, [there]); // eslint-disable-line react-hooks/exhaustive-deps

  const valueAt = (event) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return null;
    const k = r.width / BOX[2], dx = event.clientX - (r.left + CX * k), dy = r.top + CY * k - event.clientY;
    let theta = Math.atan2(Math.max(dy, -0.0001), dx);
    if (dy < 0) theta = dx < 0 ? Math.PI : 0;
    return Math.max(0, Math.min(100, Math.round((1 - theta / Math.PI) * 1000) / 10));
  };
  const set = (next) => {
    if (next == null) return;
    // A light tick every 5 along the way.
    if (Math.floor(next / 5) !== Math.floor((last.current ?? 50) / 5)) {
      feel("slide", 0, { quiet: true });
      play("tick");
    }
    // (It leans back a little against the way it's going.)
    if (ring.current) ring.current.style.rotate = `${Math.max(-9, Math.min(9, ((last.current ?? next) - next) * 3.5)).toFixed(1)}deg`;
    last.current = next;
    onChange?.(next);
  };
  const near = useRef(0);
  useEffect(() => () => clearTimeout(near.current), []);
  const onPointerDown = (event) => {
    if (!interactive || dragging.current != null) return;
    dragging.current = event.pointerId;
    box.current?.setPointerCapture?.(event.pointerId);
    feel("lift");
    setHeld("near");
    near.current = setTimeout(() => setHeld("on"), 130);
    set(valueAt(event));
  };
  const onPointerMove = (event) => {
    if (dragging.current !== event.pointerId) return;
    set(valueAt(event));
  };
  const onPointerUp = (event) => {
    if (dragging.current !== event.pointerId) return;
    dragging.current = null;
    clearTimeout(near.current);
    setHeld(null);
    if (ring.current) ring.current.style.rotate = "";
    squash(ring.current, { hard: 0.35 });
    feel("set");
  };
  const onKeyDown = (event) => {
    if (!interactive) return;
    const step = event.shiftKey ? 10 : 2;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") set(Math.max(0, value - step));
    else if (event.key === "ArrowRight" || event.key === "ArrowUp") set(Math.min(100, value + step));
    else return;
    event.preventDefault();
  };

  const known = target != null;
  return (
    <div className="sb-lamp" data-open={(open && known) || undefined} data-held={held || undefined} style={{ "--ca": colors[0], "--cb": colors[1], "--to": known ? `${swing(target).toFixed(1)}deg` : undefined }}>
      <i className="sb-wash" key={colors.join()} />
      {known && <i className="sb-way sb-halo"><i /></i>}
      <Layer id={`glass${dark}`}>
        <Glass dark={dark} />
      </Layer>
      <Layer key={colors.join("")} id={`light${colors.join("")}`} className="sb-light">
        <Light ends={colors} />
      </Layer>
      <Layer id="shine">
        <Shine />
      </Layer>
      {known &&
        [2, 3, 4].map((points) => (
          <Layer key={points} id={`spot${target}-${points}`} className={`sb-spot sb-spot--${points}`}>
            <Spot target={target} points={points} />
          </Layer>
        ))}
      <div className="sb-under">{children}</div>
      {there && (
        <span className="sb-way sb-needle" data-faint={faint || undefined} style={{ transform: `rotate(${swing(value).toFixed(2)}deg) translateY(calc(var(--k) * ${-R}))` }}>
          <span ref={ring} className="sb-ring">
            <Painted id={`sb-ring${owner}`} box={RING} width={54} style={fill}>
              <Ring owner={owner} />
            </Painted>
          </span>
        </span>
      )}
      <div
        ref={box}
        className="sb-dial"
        data-interactive={interactive || undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        tabIndex={interactive ? 0 : -1}
        role={interactive ? "slider" : "img"}
        aria-label={label}
        aria-valuemin={interactive ? 0 : undefined}
        aria-valuemax={interactive ? 100 : undefined}
        aria-valuenow={interactive ? Math.round(value) : undefined}
      />
      {hint}
    </div>
  );
}

/** A small one, for the rounds at the end: the spot, and the ring where it was left. */
export function LittleDial({ target, guess, owner, colors }) {
  return (
    <span className="sb-mini">
      <Painted id={`sb-mini${colors.join("")}${target}-${guess}-${owner}${isDark()}`} box={[-4, -16, 368, 224]} width={110} style={fill}>
        <Whole ends={colors} target={target} value={guess} owner={owner} dark={isDark()} />
      </Painted>
    </span>
  );
}

export { point as dialPoint, CX, CY, R };
