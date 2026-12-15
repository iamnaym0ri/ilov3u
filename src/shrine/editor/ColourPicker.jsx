// The name's ink (request 445 B1): any colour, dragged to on a soft square (how light and how strong)
// and a hue strip under it, with its hex to type or paste. The few dots it replaces stay as the first
// row of quick picks.
import { useEffect, useRef, useState } from "react";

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

export default function ColourPicker({ value, onChange, quick = [] }) {
  const [hsv, setHsv] = useState(() => hexToHsv(isHex(value) ? value : "#7a2f5d"));
  const [typed, setTyped] = useState(isHex(value) ? value : "");
  // Picked elsewhere (a quick dot): the square and the strip follow.
  useEffect(() => {
    if (!isHex(value)) return;
    if (hsvToHex(hsv).toLowerCase() !== value.toLowerCase()) setHsv(hexToHsv(value));
    setTyped(value);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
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
  return (
    <div className="colour-picker">
      {quick.length > 0 && (
        <div className="colour-picker__quick" role="radiogroup" aria-label="quick colours">
          {quick.map((q) => (
            <button key={q.hex} type="button" role="radio" aria-checked={hex.toLowerCase() === q.hex.toLowerCase()} aria-label={q.label} style={{ "--swatch": q.hex }} onClick={() => onChange(q.hex)} />
          ))}
        </div>
      )}
      <div
        ref={square}
        className="colour-picker__square"
        style={{ "--hue": `hsl(${hsv.h} 100% 50%)` }}
        role="slider"
        aria-label="how light and how strong"
        aria-valuetext={hex}
        tabIndex={0}
        {...onSquare}
      >
        <span className="colour-picker__knob" style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, "--swatch": hex }} />
      </div>
      <div ref={strip} className="colour-picker__strip" role="slider" aria-label="colour" aria-valuemin={0} aria-valuemax={360} aria-valuenow={Math.round(hsv.h)} tabIndex={0} {...onStrip}>
        <span className="colour-picker__knob colour-picker__knob--strip" style={{ left: `${(hsv.h / 360) * 100}%`, "--swatch": `hsl(${hsv.h} 100% 50%)` }} />
      </div>
      <label className="colour-picker__hex">
        <span className="colour-picker__chip" style={{ "--swatch": hex }} aria-hidden="true" />
        <span>hex</span>
        <input
          value={typed}
          onChange={(event) => {
            const next = event.target.value.trim().replace(/^([^#])/, "#$1").slice(0, 7);
            setTyped(next);
            if (isHex(next)) {
              setHsv(hexToHsv(next));
              onChange(next.toLowerCase());
            }
          }}
          inputMode="text"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={7}
          aria-label="the colour’s hex"
        />
      </label>
    </div>
  );
}
