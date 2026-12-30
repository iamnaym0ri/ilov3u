import { BANDS } from "../../../../../../shared/duo/somewhere-between.js";
import { Lin, LinB, blend, crescent, deep, f, haze, mix } from "../../../games/_fine/draw.js";

// One arc of light between two words, in the colour of each at its end. Its parts, each painted once and laid over the last: the pale
// glass, the light, the spot, the shine, and the white loop with a heart (or a star) that slides along it.

export const BOX = [0, 0, 360, 204];
export const CX = 180, CY = 182, R = 146, T = 16;
export const angle = (value) => Math.PI * (1 - value / 100);
export const point = (value, r = R) => [CX + r * Math.cos(angle(value)), CY - r * Math.sin(angle(value))];
const arc = (from, to, r = R) => { const [x1, y1] = point(from, r), [x2, y2] = point(to, r); return `M${f(x1)} ${f(y1)}A${r} ${r} 0 0 1 ${f(x2)} ${f(y2)}`; };
const ALL = arc(0, 100);
const round = { fill: "none", strokeLinecap: "round" };
/** The round end of the tube, at 0 or at 100. */
const cap = (at, t = T) => { const x = at ? CX + R : CX - R; return `M${x - t} ${CY - 0.3}A${t} ${t} 0 0 0 ${x + t} ${CY - 0.3}Z`; };

/** The two ends' colours meet in a light middle, never a grey one. */
export const lightAt = ([a, b], t) => blend(a, b, t, 0.75);
/** Along the tube, though a gradient only knows left and right: where the tube stands after `t` of its way. */
const along = (ends, change = (c) => c) => Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [f((1 - Math.cos(Math.PI * t)) / 2), change(lightAt(ends, t))]; });

/** The glass without its light, and its soft shadow. */
export function Glass({ dark = false }) {
  return (
    <g {...round}>
      <g transform="translate(0 6)">{haze(ALL, dark ? "#0d0716" : "#8b5c80", 48, dark ? 0.42 : 0.15, 7)}</g>
      <path d={ALL} stroke={dark ? "#8a7690" : "#d9c3d2"} strokeWidth={2 * T + 1.6} />
      <path d={ALL} stroke={dark ? "#594659" : "#fffafc"} strokeWidth={2 * T - 0.4} />
    </g>
  );
}

/** The light in it, from one end's colour to the other's, a little brighter along its middle. */
export function Light({ ends }) {
  const span = [CX - R, 0, CX + R, 0];
  return (
    <g {...round}>
      <defs>
        {Lin("body", span, along(ends))}
        {Lin("core", span, along(ends, (c) => mix(c, "#ffffff", 0.62)))}
        {Lin("rim", span, along(ends, (c) => deep(c, 0.2)))}
      </defs>
      <path d={ALL} stroke="url(#rim)" strokeWidth={2 * T + 1.6} />
      <path d={ALL} stroke="url(#body)" strokeWidth={2 * T - 0.4} />
      {[24, 20, 16, 12, 8, 4].map((w) => <path key={w} d={ALL} stroke="url(#core)" strokeWidth={w} strokeOpacity=".13" />)}
    </g>
  );
}

const SPOT = { 4: ["#ffd75e", "#fff0b0"], 3: ["#ffc569", "#ffe3a8"], 2: ["#ffb184", "#ffd9bd"] };
/** One brightness of the spot: `points` 4 in the middle, 3 on both sides of it, 2 outside. Where the tube ends, it ends. */
export function Spot({ target, points }) {
  const i = BANDS.findIndex((band) => band.points === points);
  const inner = i ? BANDS[i - 1].within : 0, outer = BANDS[i].within, [body, hot] = SPOT[points];
  const parts = (i ? [[target - outer, target - inner], [target + inner, target + outer]] : [[target - outer, target + outer]]).map(([a, b]) => [Math.max(0, a), Math.min(100, b)]).filter(([a, b]) => b - a > 0.4);
  return (
    <g fill="none">
      {parts.map(([a, b], n) => {
        const mid = (a + b) / 2, [x, y] = point(mid);
        return (
          <g key={n}>
            <path d={arc(a, b)} stroke={body} strokeWidth={2 * T + 1.6} />
            {[20, 13, 7].map((w) => <path key={w} d={arc(a, b)} stroke={hot} strokeWidth={w} strokeOpacity=".4" />)}
            {a <= 0 && <path d={cap(0, T + 0.8)} fill={body} />}
            {b >= 100 && <path d={cap(1, T + 0.8)} fill={body} />}
            {[a, b].map((edge) => { if (edge <= 0 || edge >= 100) return null; const [x1, y1] = point(edge, R - T - 0.8), [x2, y2] = point(edge, R + T + 0.8); return <path key={edge} d={`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`} stroke="#fffdf6" strokeWidth="1.4" />; })}
            {b - a > 4.6 && <text x={f(x)} y={f(y + 5.4)} textAnchor="middle" fontFamily="ui-rounded, 'SF Pro Rounded', 'Segoe UI', system-ui, sans-serif" fontWeight="700" fontSize={points === 4 ? 17 : 14.5} fill="#7a3c14" transform={`rotate(${f((mid - 50) * 1.8)} ${f(x)} ${f(y)})`}>{points}</text>}
          </g>
        );
      })}
    </g>
  );
}

const TINY = "M0 3.600C-2.600 1.700-3.900.200-3.900-1.500-3.900-2.800-3-3.600-1.900-3.600-1-3.600-.400-3.100 0-2.400.400-3.100 1-3.600 1.900-3.600 3-3.600 3.900-2.800 3.900-1.500 3.900.200 2.600 1.700 0 3.600Z";
/** What lies on the glass whatever shines in it: a dot at every tenth, a small heart in the very middle, one soft reflection. */
export function Shine() {
  return (
    <g fill="#fff">
      <defs>{LinB("fade", [0, 1, 1, 0], [[0, "#fff", 0.1], [0.5, "#fff", 0.85], [1, "#fff", 0.2]])}</defs>
      {[10, 20, 30, 40, 60, 70, 80, 90].map((at) => { const [x, y] = point(at); return <circle key={at} cx={f(x)} cy={f(y)} r="1.500" fillOpacity=".9" />; })}
      <path d={TINY} transform={`translate(${CX} ${CY - R})`} fillOpacity=".95" />
      <path d={crescent(CX, CY, R + 9.2, 0.56, 0.9, 3.6)} fill="url(#fade)" />
    </g>
  );
}

// ---------------------------------------------------------------- the loop that slides on it
export const RING = [-24, -56, 48, 86]; // (0, 0): the middle of the tube
const TONE = { a: ["#f0607a", "#d42f50", "#a81c3c"], b: ["#a98bea", "#7a58c9", "#5a3aa6"] };
const HEART = "M0 12.500C-8.800 6.300-13.400 1.100-13.400-4.700-13.400-9.100-10.200-12-6.800-12-3.700-12-1.400-10.400 0-7.900 1.400-10.400 3.700-12 6.800-12 10.200-12 13.400-9.100 13.400-4.700 13.400 1.100 8.800 6.300 0 12.500Z";
const STAR = "M0-13.500C1-13.500 1.700-12.900 2.200-11.900L4.500-6.600 10.200-6C12.900-5.700 13.700-3.500 11.700-1.700L7.500 2.200 8.700 7.800C9.200 10.500 7.300 11.900 5 10.500L0 7.600-5 10.500C-7.300 11.900-9.200 10.500-8.700 7.800L-7.500 2.200-11.700-1.700C-13.700-3.500-12.900-5.700-10.200-6L-4.500-6.600-2.200-11.900C-1.700-12.900-1-13.500 0-13.500Z";
export function Ring({ owner = "a" }) {
  const [top, body, line] = TONE[owner], loop = `M-8-${T + 4}H8Q12-${T + 4} 12-${T}V${T}Q12 ${T + 4} 8 ${T + 4}H-8Q-12 ${T + 4}-12 ${T}V-${T}Q-12-${T + 4}-8-${T + 4}Z`;
  const shape = owner === "a" ? HEART : STAR;
  return (
    <g>
      <defs>{Lin("tone", [0, -46, 0, -20], [[0, top], [1, body]])}</defs>
      {haze(loop, "#5a1f45", 11, 0.2, 4, { transform: "translate(0 2.5)" })}
      <path d={loop} fill="none" stroke="#cfa9bd" strokeWidth="5.4" />
      <path d={loop} fill="none" stroke="#fffdfd" strokeWidth="4.2" />
      <path d={`M0-${T - 4}V${T - 4}`} stroke={body} strokeWidth="2" strokeLinecap="round" />
      <g transform="translate(0 -33.5)">
        <path d={shape} fill="#fffdfd" stroke="#cfa9bd" strokeWidth="6" strokeLinejoin="round" />
        <path d={shape} fill="#fffdfd" stroke="#fffdfd" strokeWidth="4.8" strokeLinejoin="round" />
        <path d={shape} fill="url(#tone)" stroke={line} strokeOpacity=".5" strokeWidth=".6" />
        <path d={owner === "a" ? "M-9.800-4.800C-9.700-7.200-8.300-8.600-6.300-8.800" : "M-3.400-4.200-1.300-9"} fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="2" strokeLinecap="round" />
      </g>
    </g>
  );
}

/** All of it at once (the start page's little show, the row of rounds, a cover). */
export function Whole({ ends, target = null, value = null, owner = "a", dark = false }) {
  const [x, y] = value == null ? [0, 0] : point(value);
  return (
    <g>
      <Glass dark={dark} />
      <g opacity={target == null ? 1 : 0.42}><Light ends={ends} /></g>
      <Shine />
      {target != null && [2, 3, 4].map((points) => <Spot key={points} target={target} points={points} />)}
      {value != null && <g transform={`translate(${f(x)} ${f(y)}) rotate(${f((value - 50) * 1.8)})`}><Ring owner={owner} /></g>}
    </g>
  );
}
