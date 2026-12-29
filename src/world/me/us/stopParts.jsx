// What every place on their road is built with (landmarks.jsx, round 6): numbers drawn as paths (no fonts in pictures), the
// sheet a place is drawn on, and the few pieces of it that move, each a small layer of its own, so nothing large is ever
// drawn again. A place stands on 0 0; its box is [x, y, w, h] around that.
import { createContext, useContext, useId } from "react";
import { r } from "./road.jsx";
import "./stops.css";

// ---------- numbers ----------
/** Each in a box 14 tall: [how far to the next one, its line]. */
const DIGITS = {
  0: [9.6, "M4.800 1.300C.900 1.300.900 12.700 4.800 12.700S8.700 1.300 4.800 1.300Z"],
  1: [6.4, "M1.600 3.900 4.600 1.300V12.700"],
  2: [9, "M1.400 4.300C1.600.300 7.700.300 7.600 4.300 7.500 7.300 3.800 9.200 1.400 12.700H7.900"],
  3: [9, "M1.600 2.700C3.800.200 7.700 1.300 7.200 4.300 6.900 6.200 5.400 6.700 3.900 6.700 6 6.700 8 7.700 7.600 10.200 7.100 13.200 3 13.400 1.300 11.100"],
  4: [9.6, "M6.600 12.700V1.300L1.200 9.300H8.800"],
  5: [9, "M7.300 1.300H2.700L2.100 6.300C4.800 4.800 8.100 6.100 7.800 9.100 7.500 13 3.200 13.400 1.300 11.200"],
  6: [9.4, "M7.200 1.500C3.400 1.900 1.400 5.500 1.500 9 1.700 13.900 8 13.900 8 9.300 8 5.300 2.700 5.300 1.600 8.700"],
  7: [8.6, "M1.300 1.300H7.500C5.400 4.600 4 8.400 3.800 12.700"],
  8: [9.4, "M4.700 6.500C1.500 5.500 1.700 1.300 4.700 1.300S7.900 5.500 4.700 6.500C.500 7.700.700 12.700 4.700 12.700S8.900 7.700 4.700 6.500Z"],
  9: [9.4, "M7.900 5.300C6.800 8.700 1.400 8.700 1.400 4.700 1.400.100 7.700.100 7.900 5 8 8.500 6 12.100 2.200 12.500"],
  ",": [4, "M1.700 12.400C1.900 13.900 1.500 14.900.900 15.700"],
  "½": [13, "M1.400 2.900 3.600 1.300V6.200M10.300 1.300 2.700 12.700M8.300 9C8.500 7 11.700 7 11.600 9.100 11.500 10.600 9.500 11.300 8.300 12.900H11.800"],
};
const wideOf = (text) => [...text].reduce((sum, one) => sum + (DIGITS[one]?.[0] ?? 0), 0) - 0.4;
/** `text` around `x`, standing on `y`, `h` tall. `rim`: a line of this colour round every number, for one that stands on something colourful. */
export function Num({ text, x = 0, y = 0, h = 12, most = Infinity, fill, rim = null, bold = 2.7 }) {
  const all = [...String(text)];
  const wide = wideOf(all.join(""));
  const s = Math.min(h / 14, most / wide);
  let at = 0;
  const lines = all.map((one, i) => {
    const [step, d] = DIGITS[one] ?? [0, ""];
    const node = <path key={i} d={d} transform={`translate(${r(at)} 0)`} />;
    at += step;
    return node;
  });
  return (
    <g className="st-num" transform={`translate(${r(x - (wide * s) / 2)} ${r(y - 14 * s)}) scale(${Math.round(s * 1000) / 1000})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {rim && <g stroke={rim} strokeWidth={bold + 2.8}>{lines}</g>}
      <g className="st-num__line" stroke={fill} strokeWidth={bold}>{lines}</g>
    </g>
  );
}

// ---------- the sheet, and what moves on it ----------
export const Sheet = createContext([-50, -84, 100, 92]);
const share = (v) => `${Math.round(v * 10000) / 100}%`;

/** One still sheet as large as the whole place. */
export const Pic = ({ children }) => (
  <svg viewBox={useContext(Sheet).join(" ")} aria-hidden="true" focusable="false">
    {children}
  </svg>
);
/**
 * A piece that moves by itself. `box`: its own sheet; `at`: what it turns around; `move`: its motion (stops.css, st-<move>);
 * `clip`: it slides behind its box's edges; `lead`: the piece that answers when the place is tapped (celebrate.jsx).
 */
export function Live({ box, at = null, move = "", clip = false, lead = false, wide = 1, late = 0, children }) {
  const [X, Y, W, H] = useContext(Sheet);
  const [x, y, w, h] = box;
  const turn = at && { transformOrigin: `${share((at[0] - x) / w)} ${share((at[1] - y) / h)}` };
  return (
    <span className="st-live" data-clip={clip || undefined} data-lead={lead || undefined} style={{ left: share((x - X) / W), top: share((y - Y) / H), width: share(w / W), height: share(h / H), ...turn }}>
      <svg className={move && `st-${move}`} viewBox={`${x} ${y} ${w * wide} ${h}`} style={{ width: `${wide * 100}%`, ...turn, ...(late ? { "--st-late": `${late}s` } : {}) }} aria-hidden="true" focusable="false">
        {children}
      </svg>
    </span>
  );
}

// ---------- small pieces many of them have ----------
/** Its shadow on the ground. */
export const Shade = ({ p, w, y = 3, h = 5 }) => <ellipse cx="0" cy={y} rx={w} ry={h} fill={p.ink} opacity=".12" />;
/** The light that lies round something that's lit in the dark, softer and softer outwards. */
export function Glow({ p, x = 0, y, s, much = 0.3, colour = "#ffd977" }) {
  const id = `st-light${useId().replace(/\W/g, "")}`;
  if (p.lit <= 0.25 || p.mist) return null;
  return (
    <>
      <radialGradient id={id}>
        <stop offset="0" stopColor={colour} stopOpacity={r(Math.min(0.9, p.lit * much * 2) * 100) / 100} />
        <stop offset=".5" stopColor={colour} stopOpacity={r(p.lit * much * 80) / 100} />
        <stop offset="1" stopColor={colour} stopOpacity="0" />
      </radialGradient>
      <circle cx={x} cy={y} r={r(s * 1.28)} fill={`url(#${id})`} />
    </>
  );
}
/** A window: day's blue, or light. */
export const lamp = (p, n = 0, day = "#a5cfe2") => (p.on(n) ? "#ffdb7d" : p.t(day));
export const heartAt = (x, y, s) => `M${r(x)} ${r(y + 5 * s)}C${r(x - 9 * s)} ${r(y - 1 * s)} ${r(x - 5 * s)} ${r(y - 7 * s)} ${r(x)} ${r(y - 2.600 * s)} ${r(x + 5 * s)} ${r(y - 7 * s)} ${r(x + 9 * s)} ${r(y - 1 * s)} ${r(x)} ${r(y + 5 * s)}Z`;
/** A pennant on its pole, blowing: [where the pole's top is]. */
export const Flag = ({ p, x, y, colour = "#d6304f", w = 17, h = 11, late = 0 }) => (
  <Live box={[x - 1, y - 2, w + 3, h + 4]} at={[x, y + h / 2]} move="flag" late={late}>
    <path d={`M${x} ${y}C${x + w * 0.35} ${y - 2.500} ${x + w * 0.6} ${y + 3} ${x + w} ${y + h * 0.42}C${x + w * 0.6} ${y + h * 0.8} ${x + w * 0.35} ${y + h * 0.75} ${x} ${y + h}Z`} fill={p.t(colour)} {...p.thin} />
  </Live>
);
/** A row of small roses: [x, y, size] each. */
export const Roses = ({ p, at, colour = "#f4738b" }) => (
  <>
    {at.map(([x, y, s = 3]) => <path key={`${x} ${y}`} d={`M${x} ${y}h.01`} stroke={p.ink} strokeWidth={r(s * 2 + 2)} strokeLinecap="round" />)}
    {at.map(([x, y, s = 3]) => <path key={`${x} ${y}r`} d={`M${x} ${y}h.01`} stroke={p.t(colour)} strokeWidth={r(s * 2)} strokeLinecap="round" />)}
    {at.map(([x, y, s = 3]) => <path key={`${x} ${y}l`} d={`M${r(x - s * 0.35)} ${r(y - s * 0.25)}h.01`} stroke={p.t("#ffd3da")} strokeWidth={r(s * 0.8)} strokeLinecap="round" />)}
  </>
);
