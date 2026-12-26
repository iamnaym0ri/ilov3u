// The candles: a cream pillar in a brass dish, lavender wax in a glass with a sprig tied on, and a twisted
// red taper in a white cup. Each burns for a day, and it shows: the wax goes down, drips gather, and at the
// end a stub with a black wick is left (`left`: 1 when just lit, 0 when burnt down). The flame is its own
// small stack, so it can lean; its light on the wall and the ledge is the ledge's (Ledge.jsx).
import { fx, ink } from "./materials.js";
import { Contact, Curl, Cut, Layer, Rod, Shine, Stroke, disc } from "./parts.jsx";

const mix = (a, b, t) => a + (b - a) * t;
const r1 = (v) => Math.round(v * 10) / 10;

/** Where the wick's tip is on the 96 x 120 sheet: the flame stands here, and the ledge puts the light here. */
export function wickAt(candle, left = 1) {
  if (candle === "lavender") return { x: 48, y: r1(mix(90, 62, left)) };
  if (candle === "rose") return { x: 48, y: r1(mix(80, 34, left)) };
  return { x: 45, y: r1(mix(85, 45, left)) };
}

const Wick = ({ x, y }) => <path d={`M${x} ${y + 9}V${y}`} fill="none" stroke={ink("ink", 2)} strokeWidth="2" strokeLinecap="round" />;

/** The flame, standing on the wick's tip. `s`: its size. */
export function Flame({ x, y, s = 1, c = "" }) {
  return (
    <span className={`it-fire ${c}`.trim()} style={{ left: `${(x / 96) * 100}%`, top: `${((y + 2.5) / 120) * 100}%`, "--fire": s }}>
      <span className="it-fire__lean">
        <svg className="it-fire__body" viewBox="0 0 24 44" aria-hidden="true" focusable="false">
          <path d="M12.8 1.4C13.4 9 21 16 21 27.4C21 36 17.4 42 12 42C6.6 42 3 36 3 27.8C3 18.4 11 11.6 12.8 1.4Z" fill={fx("flame")} />
          <path d="M12.3 18.6C12.8 23 16.6 25.8 16.6 31.8C16.6 36.8 14.8 40 12 40C9.2 40 7.4 36.8 7.4 32C7.4 26.6 11.6 23.6 12.3 18.6Z" fill="var(--it-flame-white)" />
        </svg>
      </span>
    </span>
  );
}

/** The two breaths of smoke from a candle that has just gone out. */
export const Smoke = ({ x, y }) => (
  <>
    <Curl x={x} y={y} h={30} c="it-curl x-smoke" />
    <Curl x={x + 3} y={y - 3} h={22} s={-0.8} c="it-curl x-smoke x-smoke-b" />
  </>
);

function Cream({ left, lit }) {
  const { x, y } = wickAt("cream", left);
  const top = y + 8;
  const age = 1 - left;
  const L = 32;
  const R = 58;
  const bottom = 104;
  // the rim has softened: it dips, and lets a drop run on each side
  const a = Math.min(bottom - 6, top + 15 + age * 9);
  const b = Math.min(bottom - 8, top + 8 + age * 12);
  const body = `M${L} ${top + 2}C${L} ${top - 2.4} ${L + 6} ${top - 3} ${x} ${top - 3}C${R - 6} ${top - 3} ${R} ${top - 2.4} ${R} ${top + 2}V${bottom}H${L}Z`;
  const drips = `M${L - 2} ${top - 5}H${R + 2}V${b - 3}C${R + 2} ${b + 2.6} ${R - 5.4} ${b + 2.6} ${R - 5.4} ${b - 3}C${R - 5.4} ${top + 3} ${R - 8} ${top + 3.4} ${R - 11} ${top + 3.4}C${L + 13} ${top + 3.4} ${L + 11.6} ${top + 4} ${L + 11.6} ${a - 4}C${L + 11.6} ${a + 2} ${L + 4.4} ${a + 2} ${L + 4.4} ${a - 4}V${top + 8}C${L + 4} ${top + 5} ${L + 2} ${top + 5} ${L - 2} ${top + 6}Z`;
  return (
    <>
      <Contact x={46} w={31} />
      <Rod d="M74 100.6C84.6 92 91 104 77 105.6" k="gold" w={2.8} />
      <Cut id="dish" k="gold" d="M12 101C12 98 27 96 45 96C63 96 78 98 78 101C77 107.4 67 111.4 56 111.4H34C23 111.4 13 107.4 12 101Z" by={[-3, -3]} />
      <path d={disc(45, 101, 30, 3.6)} fill={ink("gold", 3)} />
      <Shine d="M18 105C20 107.4 24 108.8 29 109.4" />
      <Cut id={`cream${Math.round(left * 24)}${lit ? "l" : ""}`} k="wax" d={body} by={[-5.5, 0]}>
        {lit && <path d={`M${L} ${top - 5}H${R}V${Math.min(bottom, top + 34)}H${L}Z`} fill={fx("melt")} />}
        <path d={drips} fill={ink("wax", 1)} />
        <Stroke d={drips} k="wax" n={3} w={1.3} />
      </Cut>
      <Wick x={x} y={y} />
    </>
  );
}

function Lavender({ left, lit }) {
  const { x, y } = wickAt("lavender", left);
  const top = y + 8;
  const glass = "M27 57H69L66.6 104C66.2 109.6 63 111.4 57 111.4H39C33 111.4 29.8 109.6 29.4 104Z";
  return (
    <>
      <Contact x={48} w={22} />
      <clipPath id="cut-lavglass">
        <path d={glass} />
      </clipPath>
      <path d={glass} fill="var(--it-glass-body)" />
      <g clipPath="url(#cut-lavglass)">
        <path d={`M24 ${top}H72V113H24Z`} fill={ink("lilac", 2)} />
        <path d={`M61 ${top}H72V113H56C60 108 61 100 61 ${top}Z`} fill={ink("lilac", 3)} />
        {lit && <path d={`M24 ${top}H72V${Math.min(112, top + 30)}H24Z`} fill={fx("melt")} opacity=".8" />}
        <path d={disc(48, top, 21, 3.2)} fill={lit ? ink("lilac", 1) : ink("lilac", 3)} />
        <path d={`M24 ${top}H72`} stroke={ink("lilac", 1)} strokeWidth="0" />
      </g>
      <Wick x={x} y={y} />
      <path d={glass} fill={fx("glass")} />
      <path d={glass} fill="none" stroke="var(--it-glass-edge)" strokeWidth="2" strokeLinejoin="round" />
      <Shine d="M33 64L34.4 92" w={2.6} />
      {/* twine, and a sprig tucked under it */}
      <path d="M28.6 93C38 96 58 96 67.4 93" fill="none" stroke={ink("wood", 4)} strokeWidth="4.6" />
      <path d="M28.8 93C38 96 58 96 67.2 93" fill="none" stroke={ink("wood", 1)} strokeWidth="2" />
      <g transform="rotate(9 50 96)">
        <Stroke d="M50 109V82" k="leaf" w={2.2} />
        <Stroke d="M50 105C46 103.6 44 101 43.6 98M50 102C54 100.4 55.6 98 56 95.4" k="leaf" n={3} w={2.4} />
        {[[47, 91], [53, 88.6], [47.2, 85.4], [52.8, 82.6], [50, 78.6]].map(([cx, cy]) => (
          <circle key={cy} cx={cx} cy={cy} r="2.9" fill={ink("lilac", 3)} stroke={ink("lilac", 4)} strokeWidth="1.2" />
        ))}
      </g>
    </>
  );
}

function Rose({ left, lit }) {
  const { x, y } = wickAt("rose", left);
  const top = y + 8;
  const L = 40.6;
  const R = 55.4;
  const bands = [];
  for (let b = 104; b > top - 8; b -= 9) bands.push(b);
  return (
    <>
      <Contact x={48} w={21} />
      <Cut id={`taper${Math.round(left * 24)}`} k="red" d={`M${L} ${top + 2}C${L} ${top - 2.6} ${R} ${top - 2.6} ${R} ${top + 2}V100H${L}Z`} by={null}>
        {bands.map((b) => (
          <path key={b} d={`M${L - 1} ${b}L${R + 1} ${b - 7.4}V${b - 3.4}L${L - 1} ${b + 4}Z`} fill={ink("red", 3)} />
        ))}
        <path d={`M${L + 3} ${top + 2}V98`} stroke={ink("red", 1)} strokeWidth="1.8" strokeLinecap="round" opacity=".7" />
        {lit && <path d={`M${L} ${top - 4}H${R}V${Math.min(100, top + 26)}H${L}Z`} fill={fx("melt")} opacity=".7" />}
      </Cut>
      <Wick x={x} y={y} />
      <Cut id="cup" k="china" d="M33 91C33 89.6 34 89 35.4 89H60.6C62 89 63 89.6 63 91C63 97.6 59 102 54 103.6C55 106 58 107 62 107.6C65.6 108.2 66.6 109 66.6 111.4H29.4C29.4 109 30.4 108.2 34 107.6C38 107 41 106 42 103.6C37 102 33 97.6 33 91Z" by={[-4, -1.4]}>
        <path d="M30 94.4H66" stroke={ink("dusk", 2)} strokeWidth="2.6" />
      </Cut>
      <Shine d="M37.4 98.4C38.4 100 39.6 101 41 101.8" w={1.9} />
    </>
  );
}

const BODY = { cream: Cream, lavender: Lavender, rose: Rose };

/** What catches a neighbour's light (Gift's `Warm` sheet): the candle's own outline. */
export function candleOutline(candle, left = 1) {
  const top = wickAt(candle, left).y + 6;
  if (candle === "lavender") return "M27 57H69L66.6 104C66.2 109.6 63 111.4 57 111.4H39C33 111.4 29.8 109.6 29.4 104Z";
  if (candle === "rose") return `M40.6 ${top}H55.4V89H60.6C62 89 63 89.6 63 91C63 97.6 59 102 54 103.6C55 106 58 107 62 107.6V111.4H34V107.6C38 107 41 106 42 103.6C37 102 33 97.6 33 91C33 89.6 34 89 35.4 89H40.6Z`;
  return `M32 ${top}H58V96.6C70 97.4 78 99 78 101C77 107.4 67 111.4 56 111.4H34C23 111.4 13 107.4 12 101C12 99 20 97.4 32 96.6Z`;
}

/**
 * A candle on its 96 x 120 sheet. `lit`, `left` (how much of its day is left, 1 to 0), `fire={false}`
 * leaves the flame out (the lighting puts it on when the match touches the wick).
 */
export function CandleArt({ candle = "cream", lit = false, left = 1, fire = true, smoke = false }) {
  const Body = BODY[candle] ?? Cream;
  const wick = wickAt(candle, left);
  return (
    <>
      <Layer>
        <Body left={left} lit={lit && fire} />
      </Layer>
      {lit && fire && <Flame x={wick.x} y={wick.y} s={candle === "rose" ? 0.94 : 1} />}
      {!lit && smoke && <Smoke x={wick.x} y={wick.y - 2} />}
    </>
  );
}
