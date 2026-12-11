import { useEffect, useId, useRef, useState } from "react";
import { BANDS } from "../../../../../../shared/duo/somewhere-between.js";
import { haptic } from "../../../../../lib/native.js";
import { reducedMotion } from "../_tables/seen.js";

// The dial: a half circle from one end of the card (0, left) to the other (100, right). The clue-giver
// sees the target's bands (2, 3, 4 points); the guesser drags the needle (press anywhere on the dial
// and slide). In a reveal the bands swing in from the left edge like a pendulum and settle on the
// target, then the points pop.

const CX = 110;
const CY = 112;
const R = 100;
const angle = (value) => Math.PI * (1 - value / 100);
const point = (value, radius = R) => [CX + radius * Math.cos(angle(value)), CY - radius * Math.sin(angle(value))];
const fmt = (n) => Math.round(n * 100) / 100;

function sector(from, to, radius = R) {
  const a = Math.max(0, Math.min(100, from));
  const b = Math.max(0, Math.min(100, to));
  if (b <= a) return "";
  const [x1, y1] = point(a, radius);
  const [x2, y2] = point(b, radius);
  return `M${CX} ${CY} L${fmt(x1)} ${fmt(y1)} A${radius} ${radius} 0 0 1 ${fmt(x2)} ${fmt(y2)} Z`;
}

/** The target's bands, outer to inner, with their points written on them. */
function Bands({ target }) {
  const reversed = [...BANDS].reverse();
  return (
    <g className="sb-bands">
      {reversed.map((band) => (
        <path key={band.points} className="sb-band" data-points={band.points} d={sector(target - band.within, target + band.within)} />
      ))}
      {BANDS.map((band, i) => {
        const inner = i === 0 ? 0 : BANDS[i - 1].within;
        const mid = i === 0 ? [0] : [-(inner + band.within) / 2, (inner + band.within) / 2];
        return mid.map((offset) => {
          const value = target + offset;
          if (value < 1.5 || value > 98.5) return null;
          const [x, y] = point(value, R - 11);
          return (
            <text key={`${band.points}${offset}`} className="sb-band__n" x={fmt(x)} y={fmt(y)} textAnchor="middle" dominantBaseline="central">
              {band.points}
            </text>
          );
        });
      })}
    </g>
  );
}

function Needle({ value, className = "", owner }) {
  return (
    <g className={`sb-needle ${className}`} data-owner={owner} style={{ transform: `rotate(${fmt((value - 50) * 1.8)}deg)` }}>
      <path className="sb-needle__stick" d={`M${CX - 3.2} ${CY} L${CX - 1.4} ${CY - R + 16} Q${CX} ${CY - R + 12} ${CX + 1.4} ${CY - R + 16} L${CX + 3.2} ${CY} Z`} />
      <circle className="sb-needle__tip" cx={CX} cy={CY - R + 18} r="5.2" />
    </g>
  );
}

export default function Dial({ value, onChange, onRelease, interactive = false, target = null, swing = null, ghost = null, owner, ghostOwner, colors, label }) {
  const id = useId().replace(/:/g, "");
  const svg = useRef(null);
  const dragging = useRef(null);
  const last = useRef(value);
  const [swung, setSwung] = useState(!swing);

  useEffect(() => {
    if (!swing) return undefined;
    setSwung(false);
    // Two frames so the start position paints before the swing.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setSwung(true));
    });
    return () => cancelAnimationFrame(frame);
  }, [swing]);

  const valueAt = (event) => {
    const box = svg.current?.getBoundingClientRect();
    if (!box) return null;
    const scale = box.width / 220;
    const px = box.left + CX * scale;
    const py = box.top + CY * scale;
    const dx = event.clientX - px;
    const dy = py - event.clientY;
    let theta = Math.atan2(Math.max(dy, -0.0001), dx);
    if (dy < 0) theta = dx < 0 ? Math.PI : 0;
    return Math.max(0, Math.min(100, Math.round((1 - theta / Math.PI) * 1000) / 10));
  };
  const set = (next) => {
    if (next == null) return;
    // A light tick every 5 along the way.
    if (Math.floor(next / 5) !== Math.floor(last.current / 5)) haptic("light");
    last.current = next;
    onChange?.(next);
  };
  const onPointerDown = (event) => {
    if (!interactive) return;
    dragging.current = event.pointerId;
    svg.current?.setPointerCapture?.(event.pointerId);
    set(valueAt(event));
  };
  const onPointerMove = (event) => {
    if (dragging.current !== event.pointerId) return;
    set(valueAt(event));
  };
  const onPointerUp = (event) => {
    if (dragging.current !== event.pointerId) return;
    dragging.current = null;
    onRelease?.();
  };
  const onKeyDown = (event) => {
    if (!interactive) return;
    const step = event.shiftKey ? 10 : 2;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") set(Math.max(0, value - step));
    else if (event.key === "ArrowRight" || event.key === "ArrowUp") set(Math.min(100, value + step));
    else return;
    event.preventDefault();
  };

  const swingFrom = swing && !swung && !reducedMotion() ? -target * 1.8 - 8 : 0;
  return (
    <svg
      ref={svg}
      className="sb-dial"
      viewBox="0 0 220 122"
      data-interactive={interactive || undefined}
      style={{ "--left": colors[0], "--right": colors[1] }}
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
    >
      <defs>
        <linearGradient id={`${id}face`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="var(--left)" />
          <stop offset="1" stopColor="var(--right)" />
        </linearGradient>
        <clipPath id={`${id}clip`}>
          <path d={sector(0, 100, R)} />
        </clipPath>
      </defs>
      <path className="sb-rim" d={sector(0, 100, R + 6)} />
      <path className="sb-face" d={sector(0, 100, R)} fill={`url(#${id}face)`} />
      <path className="sb-face__shine" d={sector(0, 100, R * 0.62)} />
      {Array.from({ length: 21 }, (_, i) => {
        const [x1, y1] = point(i * 5, R - (i % 2 ? 3 : 5));
        const [x2, y2] = point(i * 5, R - 0.5);
        return <line key={i} className="sb-tick" x1={fmt(x1)} y1={fmt(y1)} x2={fmt(x2)} y2={fmt(y2)} />;
      })}
      {target != null && (
        <g clipPath={`url(#${id}clip)`}>
          <g className="sb-swing" data-swinging={(swing && swung) || undefined} style={{ transform: `rotate(${fmt(swingFrom)}deg)` }}>
            <Bands target={target} />
          </g>
        </g>
      )}
      {ghost != null && <Needle value={ghost} className="sb-needle--ghost" owner={ghostOwner} />}
      {value != null && <Needle value={value} owner={owner} className={interactive ? "sb-needle--live" : ""} />}
      <circle className="sb-pivot" cx={CX} cy={CY} r="10" />
      <path className="sb-pivot__heart" d={`M${CX} ${CY + 3.6}c-3.4-2.3-5.2-4.1-5.2-6.2 0-1.5 1.1-2.6 2.5-2.6 1.1 0 2 .6 2.7 1.5.7-.9 1.6-1.5 2.7-1.5 1.4 0 2.5 1.1 2.5 2.6 0 2.1-1.8 3.9-5.2 6.2z`} />
    </svg>
  );
}

export { point as dialPoint, CX, CY, R };
