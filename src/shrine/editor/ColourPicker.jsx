// The name's ink (request 445 B1, round 2): a row of inks that suit a shrine, the ring travelling between them,
// and at its end every other colour there is: a soft square (how light and how strong), the hues under it, and its
// hex to type or paste.
import { useEffect, useRef, useState } from "react";
import { COLOURS, COLOUR_HEX } from "../../../shared/shrine.js";
import { haptic } from "../../lib/native.js";
import { PlusMark, plusSaid } from "../../world/plus/gate.jsx";
import { useTravel } from "../../shared/edit/motion.js";
import { Done } from "./parts.jsx";

const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const isHex = (value) => /^#[0-9a-f]{6}$/i.test(String(value ?? ""));

export function hexToHsv(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: ((h * 60) + 360) % 360, s: max ? d / max : 0, v: max };
}

export function hsvToHex({ h, s, v }) {
  const f = (n) => {
    const k = (n + h / 60) % 6;
    return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255);
  };
  return `#${[f(5), f(3), f(1)].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
}

/** A pointer dragged over `ref`: `onMove(x, y)` in 0..1, from the first touch to the last. */
function useDrag(ref, onMove) {
  const latest = useRef(onMove);
  latest.current = onMove;
  return {
    onPointerDown(event) {
      event.currentTarget.setPointerCapture?.(event.pointerId);
      const box = ref.current.getBoundingClientRect();
      latest.current(clamp((event.clientX - box.left) / box.width), clamp((event.clientY - box.top) / box.height));
    },
    onPointerMove(event) {
      if (!event.currentTarget.hasPointerCapture?.(event.pointerId)) return;
      const box = ref.current.getBoundingClientRect();
      latest.current(clamp((event.clientX - box.left) / box.width), clamp((event.clientY - box.top) / box.height));
    },
  };
}

/** The named inks keep their own name (each has a light and a dark side of its own); three more beside them. */
const INKS = [...COLOURS.map((c) => ({ ...c, hex: COLOUR_HEX[c.key], named: true })), { key: "#b3213f", label: "love red", hex: "#b3213f" }, { key: "#7a5ab2", label: "lavender", hex: "#7a5ab2" }, { key: "#b5562a", label: "terracotta", hex: "#b5562a" }];

/** `value`: a named ink or a hex. `onNamed(ink)`: one of the shrine's own; `onChange(hex)`: any other. */
export default function ColourPicker({ value, marks = null, onChange, onNamed }) {
  const known = INKS.find((ink) => ink.key === value);
  const shown = known?.hex ?? (isHex(value) ? value : INKS[0].hex);
  const [any, setAny] = useState(!known);
  const [hsv, setHsv] = useState(() => hexToHsv(shown));
  const [typed, setTyped] = useState(shown);
  const [typing, setTyping] = useState(false);
  // Picked elsewhere (an ink of the row, "undo"): the square and the strip follow.
  useEffect(() => {
    if (hsvToHex(hsv).toLowerCase() !== shown.toLowerCase()) setHsv((was) => { const next = hexToHsv(shown); return next.s ? next : { ...next, h: was.h }; });
    setTyped(shown);
  }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps
  const row = useRef(null);
  const mark = useTravel(row, "[data-on]", [known?.key ?? "any"], { stretch: false });
  const square = useRef(null);
  const strip = useRef(null);
  const set = (next) => {
    setHsv(next);
    const hex = hsvToHex(next);
    setTyped(hex);
    onChange(hex);
  };
  const onSquare = useDrag(square, (x, y) => set({ ...hsv, s: x, v: 1 - y }));
  const onStrip = useDrag(strip, (x) => set({ ...hsv, h: x * 359.9 }));
  const hex = hsvToHex(hsv);
  const nudge = (change) => set({ h: (hsv.h + (change.h ?? 0) + 360) % 360, s: clamp(hsv.s + (change.s ?? 0)), v: clamp(hsv.v + (change.v ?? 0)) });
  const keys = (map) => (event) => {
    if (!map[event.key]) return;
    event.preventDefault();
    nudge(map[event.key]);
  };
  return (
    <div className="inks">
      <div ref={row} className="inks__row" role="radiogroup" aria-label="the name’s colour">
        <i ref={mark} className="inks__ring" aria-hidden="true" />
        {INKS.map((ink) => (
          <button
            key={ink.key}
            type="button"
            role="radio"
            aria-checked={ink === known}
            data-on={ink === known || undefined}
            aria-label={`${ink.label}${plusSaid(marks?.(ink))}`}
            style={{ "--swatch": ink.hex }}
            onClick={() => {
              haptic("selection");
              setAny(false);
              if (ink.named) onNamed(ink);
              else onChange(ink.hex);
            }}
          >
            {marks?.(ink) && <PlusMark />}
          </button>
        ))}
        <button
          type="button"
          role="radio"
          className="inks__any"
          aria-checked={!known}
          data-on={!known || undefined}
          aria-expanded={any}
          aria-label={`any other colour${plusSaid(marks)}`}
          onClick={() => {
            haptic("selection");
            setAny((open) => !open || !known);
          }}
        >
          {marks && <PlusMark />}
        </button>
      </div>
      {any && (
        <div className="colour-picker" data-sheet-no-drag>
          <div
            ref={square}
            className="colour-picker__square"
            style={{ "--hue": `hsl(${hsv.h} 100% 50%)` }}
            role="slider"
            aria-label="how light and how strong"
            aria-valuetext={hex}
            tabIndex={0}
            onKeyDown={keys({ ArrowRight: { s: 0.05 }, ArrowLeft: { s: -0.05 }, ArrowUp: { v: 0.05 }, ArrowDown: { v: -0.05 } })}
            {...onSquare}
          >
            <span className="colour-picker__knob" style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, "--swatch": hex }} />
          </div>
          <div className="colour-picker__foot">
            <div ref={strip} className="colour-picker__strip" role="slider" aria-label="colour" aria-valuemin={0} aria-valuemax={360} aria-valuenow={Math.round(hsv.h)} tabIndex={0} onKeyDown={keys({ ArrowRight: { h: 6 }, ArrowLeft: { h: -6 } })} {...onStrip}>
              <span className="colour-picker__knob colour-picker__knob--strip" style={{ left: `${(hsv.h / 360) * 100}%`, "--swatch": `hsl(${hsv.h} 100% 50%)` }} />
            </div>
            <label className="colour-picker__hex" data-typed>
              <input
                value={typed}
                placeholder={hex}
                onChange={(event) => {
                  const next = event.target.value.trim().replace(/^([^#])/, "#$1").slice(0, 7);
                  setTyped(next);
                  if (isHex(next)) {
                    setHsv(hexToHsv(next));
                    onChange(next.toLowerCase());
                  }
                }}
                onFocus={() => setTyping(true)}
                onBlur={() => {
                  setTyping(false);
                  setTyped(hex);
                }}
                onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
                inputMode="text"
                enterKeyHint="done"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={7}
                aria-label="the colour’s hex"
              />
              <Done show={typing} />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
