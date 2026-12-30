import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { BANDS } from "../../../../../../shared/duo/somewhere-between.js";
import { feel } from "../../../games/_solo/feel.js";
import { play } from "../../../games/luck/_kit/sound.js";

// The dial: an old wireless with a half round window, from one end of the card (0, left) to the other
// (100, right). A paper fan lies over the hidden spot; it folds away to the left when the spot may be
// seen. The needle sleeps at the left end until it's somebody's turn with it: press anywhere on the
// window and slide. Every five on the way ticks.

const CX = 150;
const CY = 150;
const R = 112;
const RIBS = 10;
/** Where the needle lies while nobody has it. */
export const ASLEEP = -3;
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
/** A colour between two (`#rrggbb`), `t` from 0 to 1. */
const between = (a, b, t) => {
  const at = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(at(a, i) + (at(b, i) - at(a, i)) * t)).join(" ")})`;
};

/** The spot's bands, outer to inner, with their points written on them. */
export function Bands({ target }) {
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
          const [x, y] = point(value, R - 13);
          return (
            <text key={`${band.points}${offset}`} className="sb-band__n" data-points={band.points} x={fmt(x)} y={fmt(y)} textAnchor="middle" dominantBaseline="central">
              {band.points}
            </text>
          );
        });
      })}
    </g>
  );
}

/** An end's words, each kept whole ("couple-y" never breaks at its hyphen), unless one is wider than the room. */
const whole = (text) => String(text ?? "").split(" ").flatMap((word, i) => (i ? [" ", <b key={i}>{word}</b>] : [<b key={i}>{word}</b>]));
function Plate({ side, fresh, children }) {
  const first = useRef(children);
  return (
    <span className="sb-end" data-side={side} data-long={String(children ?? "").length > 13 || undefined} data-new={fresh || first.current !== children || undefined}>
      <span key={children}>{whole(children)}</span>
    </span>
  );
}

/**
 * `target`: the spot (null: this phone doesn't know it). `open`: the fan is folded away. `was`: the spot
 * of the round before, still lying there while the fan comes back over it. `value`: the needle.
 */
export default function Dial({ value = ASLEEP, onChange, interactive = false, target = null, was = null, open = false, spread = false, owner, faint = false, colors, ends, label, landed, children }) {
  const id = useId().replace(/:/g, "");
  const svg = useRef(null);
  const dragging = useRef(null);
  const last = useRef(value);
  const [held, setHeld] = useState(null); // "near": on its way to the finger; "on": at the finger
  const [letGo, setLetGo] = useState(0);
  // The fan starts folded where a new card is dealt, and spreads.
  const [folded, setFolded] = useState(open || spread);
  useEffect(() => {
    let two;
    const one = requestAnimationFrame(() => (two = requestAnimationFrame(() => setFolded(open))));
    return () => (cancelAnimationFrame(one), cancelAnimationFrame(two));
  }, [open]);
  // What lies under it changes only while it's shut.
  const [under, setUnder] = useState(was ?? target);
  useLayoutEffect(() => {
    if (target === under) return undefined;
    if (target != null && under == null) return void setUnder(target);
    const timer = setTimeout(() => setUnder(target), 460);
    return () => clearTimeout(timer);
  }, [target, under]);
  useEffect(() => {
    if (!dragging.current) last.current = value;
  }, [value]);

  const valueAt = (event) => {
    const box = svg.current?.getBoundingClientRect();
    if (!box) return null;
    const scale = box.width / 300;
    const dx = event.clientX - (box.left + CX * scale);
    const dy = box.top + CY * scale - event.clientY;
    let theta = Math.atan2(Math.max(dy, -0.0001), dx);
    if (dy < 0) theta = dx < 0 ? Math.PI : 0;
    return Math.max(0, Math.min(100, Math.round((1 - theta / Math.PI) * 1000) / 10));
  };
  const set = (next) => {
    if (next == null) return;
    // A light tick every 5 along the way.
    if (Math.floor(next / 5) !== Math.floor(last.current / 5)) {
      feel("slide", 0, { quiet: true });
      play("tick");
    }
    last.current = next;
    onChange?.(next);
  };
  const near = useRef(0);
  useEffect(() => () => clearTimeout(near.current), []);
  const onPointerDown = (event) => {
    if (!interactive || dragging.current != null) return;
    dragging.current = event.pointerId;
    svg.current?.setPointerCapture?.(event.pointerId);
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
    setLetGo((n) => n + 1);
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

  return (
    <div className="bo-sb-radio" data-landed={landed ?? undefined}>
      <svg
        ref={svg}
        className="sb-dial"
        viewBox="0 0 300 222"
        data-interactive={interactive || undefined}
        data-held={held || undefined}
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
          <clipPath id={`${id}clip`}>
            <path d={sector(0, 100, R)} />
          </clipPath>
        </defs>
        {/* the case */}
        <path className="bo-sb-case" d="M12 222V148a138 138 0 0 1 276 0v74Z" />
        <path className="bo-sb-grain" d="M24 214V148a126 126 0 0 1 252 0v66" />
        <path className="bo-sb-glint" d="M22 132A129 129 0 0 1 98 30" />
        {/* the window */}
        <path className="bo-sb-rim" d={`M${CX - R - 9} ${CY + 3}A${R + 9} ${R + 9} 0 0 1 ${CX + R + 9} ${CY + 3}Z`} />
        <path className="sb-face" d={sector(0, 100, R)} />
        <g clipPath={`url(#${id}clip)`}>
          <path className="bo-sb-ring" d={`M${CX - 76} ${CY}a76 76 0 0 1 152 0M${CX - 40} ${CY}a40 40 0 0 1 80 0`} />
          {under != null && <Bands key={under} target={under} />}
          <g className="bo-sb-fan" data-folded={folded || undefined}>
            {Array.from({ length: RIBS }, (_, i) => (
              <path key={i} className="bo-sb-rib" d={sector(i * 10, i * 10 + 10.3, R + 1)} style={{ "--away": `${-(i + 1.15) * 18}deg`, fill: between(colors[0], colors[1], i / (RIBS - 1)) }} />
            ))}
          </g>
          <path className="bo-sb-glass" d={`M${CX - 98} ${CY - 26}A101 101 0 0 1 ${CX - 34} ${CY - 95}L${CX - 27} ${CY - 77}A82 82 0 0 0 ${CX - 79} ${CY - 21}Z`} />
        </g>
        <path className="bo-sb-edge" d={sector(0, 100, R)} />
        {Array.from({ length: 21 }, (_, i) => {
          const [x1, y1] = point(i * 5, R + (i % 5 ? 4 : 2.5));
          const [x2, y2] = point(i * 5, R + 6.5);
          return <line key={i} className="sb-tick" data-long={i % 5 ? undefined : true} x1={fmt(x1)} y1={fmt(y1)} x2={fmt(x2)} y2={fmt(y2)} />;
        })}
        <g className="sb-needle" data-owner={owner} data-asleep={value < 0 || undefined} data-faint={faint || undefined} style={{ transform: `rotate(${fmt((value - 50) * 1.8)}deg)` }}>
          <g key={letGo} className="bo-sb-settle" data-go={letGo > 0 || undefined}>
            <path className="sb-needle__stick" d={`M${CX - 4} ${CY} L${CX - 1.5} ${CY - R + 10} Q${CX} ${CY - R + 6} ${CX + 1.5} ${CY - R + 10} L${CX + 4} ${CY} Z`} />
            <circle className="sb-needle__tip" cx={CX} cy={CY - R + 25} r="7" />
            <circle className="sb-pivot" cx={CX} cy={CY} r="16" />
            <path className="bo-sb-grip" d={`M${CX} ${CY - 15}v5M${CX - 13} ${CY - 7.5}l4.3 2.500M${CX + 13} ${CY - 7.5}l-4.3 2.500M${CX - 13} ${CY + 7.5}l4.3-2.500M${CX + 13} ${CY + 7.5}l-4.3-2.500M${CX} ${CY + 15}v-5`} />
          </g>
        </g>
        <path className="sb-pivot__heart" d={`M${CX} ${CY + 5}c-4.3-2.9-6.6-5.2-6.6-7.9 0-1.9 1.4-3.3 3.2-3.3 1.4 0 2.6.8 3.4 1.9.8-1.1 2-1.9 3.4-1.9 1.8 0 3.2 1.4 3.2 3.3 0 2.7-2.3 5-6.6 7.900z`} />
        <path className="bo-sb-slots" d={`M${CX - 11} 183h22M${CX - 11} 192h22M${CX - 11} 201h22`} />
      </svg>
      {ends && (
        <div className="sb-ends">
          <Plate side="left" fresh={spread}>{ends.left}</Plate>
          <Plate side="right" fresh={spread}>{ends.right}</Plate>
        </div>
      )}
      <div className="bo-sb-plinth">{children}</div>
    </div>
  );
}

/** A small one for the list at the end: the spot and the needle where it was left. */
export function LittleDial({ target, guess, owner, colors }) {
  return (
    <svg className="bo-sb-mini" viewBox="28 28 244 134" aria-hidden="true">
      <path className="bo-sb-rim" d={`M${CX - R - 9} ${CY + 6}A${R + 9} ${R + 9} 0 0 1 ${CX + R + 9} ${CY + 6}Z`} />
      {Array.from({ length: RIBS }, (_, i) => (
        <path key={i} className="bo-sb-rib" d={sector(i * 10, i * 10 + 10.3)} style={{ fill: between(colors[0], colors[1], i / (RIBS - 1)) }} />
      ))}
      {[...BANDS].reverse().map((band) => (
        <path key={band.points} className="sb-band" data-points={band.points} d={sector(target - band.within, target + band.within)} />
      ))}
      <path className="bo-sb-edge" d={sector(0, 100, R)} />
      <g className="sb-needle" data-owner={owner} style={{ transform: `rotate(${fmt((guess - 50) * 1.8)}deg)` }}>
        <path className="sb-needle__stick" d={`M${CX - 5} ${CY} L${CX - 2.5} ${CY - R + 8} h5 L${CX + 5} ${CY} Z`} />
        <circle className="sb-needle__tip" cx={CX} cy={CY - R + 25} r="10" />
        <circle className="sb-pivot" cx={CX} cy={CY} r="13" />
      </g>
    </svg>
  );
}

export { point as dialPoint, CX, CY, R };
