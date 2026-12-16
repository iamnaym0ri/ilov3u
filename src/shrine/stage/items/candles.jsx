// The candles: a cream pillar in a little brass candlestick, lavender wax in a glass with a sprig tied
// round it, and a twisted rose taper in a porcelain flower. Each burns for a day, and it shows: the wax
// goes down, drips gather, and at the end a stub with a black wick is left (`left`: 1 when just lit,
// 0 when burnt down). The flame is its own small stack, so it can lean and flicker; its light on the
// wall and the ledge is drawn by the ledge (Ledge.jsx), because it falls on everything around it.
import { fx, mat, tone } from "./materials.js";
import { Contact, Layer, TinyBow } from "./parts.jsx";

const mix = (a, b, t) => a + (b - a) * t;
const r1 = (v) => Math.round(v * 10) / 10;

/** Where the wick's tip is on the 96 x 120 sheet: the flame stands here, and the ledge puts the light here. */
export function wickAt(candle, left = 1) {
  if (candle === "lavender") return { x: 48, y: r1(mix(93, 61, left)) };
  if (candle === "rose") return { x: 48, y: r1(mix(80, 34, left)) };
  return { x: 46, y: r1(mix(86, 43, left)) };
}

const Wick = ({ x, y, lit }) => (
  <g>
    <path d={`M${x + 0.4} ${y + 8}C${x - 0.6} ${y + 5} ${x + 1} ${y + 3} ${x} ${y}`} fill="none" stroke={tone("tea", 5)} strokeWidth="1.9" strokeLinecap="round" />
    <circle cx={x} cy={y + 0.4} r="1.3" fill={lit ? "var(--it-flame-deep)" : tone("plum", 5)} />
  </g>
);

/** The flame, standing on the wick's tip. `s`: its size. */
export function Flame({ x, y, s = 1 }) {
  return (
    <span className="it-fire" style={{ left: `${(x / 96) * 100}%`, top: `${((y + 2.5) / 120) * 100}%`, "--fire": s }}>
      <span className="it-fire__lean">
        <svg className="it-fire__body" viewBox="0 0 24 44" aria-hidden="true" focusable="false">
          <path d="M12.6 .8C13.2 7.6 21 15.4 21 27.2C21 35.6 17.4 42 12 42C6.6 42 3 35.8 3 27.4C3 17.6 11.4 9.8 12.6 .8Z" fill={fx("flame")} />
          <path d="M12.3 13C12.8 18.4 17.6 22.6 17.6 30C17.6 35.8 15.4 39.6 12 39.6C8.6 39.6 6.4 35.8 6.4 30.2C6.4 23.4 11.8 19 12.3 13Z" fill={fx("flamecore")} />
          <ellipse cx="12" cy="38.4" rx="2.3" ry="3.4" fill="var(--it-flame-blue)" opacity=".26" />
        </svg>
      </span>
    </span>
  );
}

/** A thread of smoke from a candle that has just gone out. */
export const Smoke = ({ x, y }) => (
  <Layer c="it-smoke">
    <path d={`M${x} ${y}C${x - 5} ${y - 9} ${x + 6} ${y - 15} ${x} ${y - 25}C${x - 4} ${y - 32} ${x + 5} ${y - 37} ${x + 2} ${y - 44}C${x + 9} ${y - 36} ${x + 1} ${y - 31} ${x + 4} ${y - 24}C${x + 9} ${y - 14} ${x - 1} ${y - 9} ${x + 1.6} ${y}Z`} fill={fx("steam")} />
  </Layer>
);

function Cream({ left, lit }) {
  const { x, y } = wickAt("cream", left);
  const top = y + 7;
  const age = 1 - left;
  const L = 33.5;
  const R = 58.5;
  const drip = (at, w, from, long) => {
    const end = Math.min(103, from + long);
    return (
      <g key={at}>
        <path d={`M${at - w} ${from - 1}C${at - w * 0.8} ${from + 4} ${at - w * 0.62} ${end - 6} ${at - w * 0.9} ${end - 2.6}A${w * 0.95} ${w * 1.1} 0 0 0 ${at + w * 0.9} ${end - 2.6}C${at + w * 0.62} ${end - 6} ${at + w * 0.8} ${from + 4} ${at + w} ${from - 1}Z`} fill={mat("wax", "h")} />
        <path d={`M${at + w * 0.9} ${end - 2.6}A${w * 0.95} ${w * 1.1} 0 0 1 ${at - w * 0.4} ${end - 0.4}`} fill="none" stroke={tone("wax", 4)} strokeWidth=".8" strokeLinecap="round" />
        <ellipse cx={at - w * 0.34} cy={end - 4} rx={w * 0.26} ry="1.5" fill="var(--it-shine)" opacity=".9" />
      </g>
    );
  };
  return (
    <>
      <Contact x={48} w={28} />
      {/* the brass dish: foot, hollow, rolled rim, and a ring for the finger */}
      <path d="M71 101.4C85 89.6 93.4 104.4 71 107.6" fill="none" stroke={tone("gold", 5)} strokeWidth="4.6" strokeLinecap="round" />
      <path d="M71 100.8C84.4 89.4 92.4 103.6 71 106.8" fill="none" stroke={tone("gold", 3)} strokeWidth="3" strokeLinecap="round" />
      <path d="M75 97.6C80.6 94.6 85.4 96.4 85.2 100" fill="none" stroke={tone("gold", 1)} strokeWidth="1" strokeLinecap="round" />
      <path d="M16.6 103C18 108.6 30 113.4 46.6 113.4C63 113.4 75 108.6 76.4 103Z" fill={mat("gold", "h")} />
      <path d="M22 108C29 111.6 38 112.9 46.6 112.9C55 112.9 64 111.6 71 108L70 109.6C63 112.6 55 113.6 46.6 113.6C38 113.6 30 112.6 23 109.6Z" fill={tone("gold", 5)} opacity=".55" />
      <ellipse cx="46.6" cy="102.6" rx="30" ry="7.2" fill={mat("gold", "d")} />
      <ellipse cx="46.6" cy="103" rx="27" ry="5.8" fill={tone("gold", 4)} />
      <path d="M21 101.4C26 97.6 36 96 46.6 96C58 96 68 98 72.4 101.6C67 99.2 58 97.9 46.6 97.9C36 97.9 26.4 99 21 101.4Z" fill={tone("gold", 1)} opacity=".85" />
      <ellipse cx="46.6" cy="104.2" rx="20" ry="3.9" fill={tone("gold", 3)} />
      <path d="M20 105.4C23.6 108.3 31.6 110.3 40 110.9" fill="none" stroke={tone("gold", 1)} strokeWidth="1.2" strokeLinecap="round" />
      {/* the wax that has run down into the dish */}
      <ellipse cx="46.4" cy="103" rx={15 + age * 8} ry={3.4 + age * 1.5} fill={mat("wax", "d")} />
      <ellipse cx="46.4" cy="104" rx={15 + age * 8} ry={3.4 + age * 1.5} fill="none" stroke={tone("wax", 4)} strokeWidth=".6" />
      {/* the pillar */}
      <path d={`M${L} ${top}L${L} 102C${L} 106.4 ${R} 106.4 ${R} 102L${R} ${top}Z`} fill={mat("wax", "h")} />
      {lit && <path d={`M${L} ${top}L${L} ${Math.min(101, top + 26)}L${R} ${Math.min(101, top + 26)}L${R} ${top}Z`} fill={fx("inglow")} />}
      {drip(37.4, 2.7, top + 1, 15 + age * 10)}
      {drip(54.6, 2.2, top + 1, 8 + age * 12)}
      {left < 0.75 && drip(44.6, 2, top + 2.6, 7 + age * 9)}
      {/* the rim, its little wall lit through, and the pool */}
      <ellipse cx="46" cy={top} rx="12.5" ry="3.5" fill={lit ? tone("wax", 1) : mat("wax", "d")} />
      <ellipse cx="46" cy={top + 0.5} rx="9.6" ry="2.3" fill={lit ? "var(--it-melt)" : tone("wax", 4)} />
      {lit && <ellipse cx="42.6" cy={top + 0.1} rx="3.2" ry=".8" fill="var(--it-shine)" opacity=".9" />}
      <Wick x={x} y={y} lit={lit} />
    </>
  );
}

function Lavender({ left, lit }) {
  const { x, y } = wickAt("lavender", left);
  const top = y + 7;
  const wall = (yy) => 29.4 + (yy - 54) * 0.03;
  const L = r1(wall(top));
  const R = r1(96 - wall(top));
  return (
    <>
      <Contact x={48} w={21} />
      {/* inside: the back of the glass, the wax, and its light */}
      <path d="M28 54L29.6 104C29.8 110.6 33 112.6 48 112.6C63 112.6 66.2 110.6 66.4 104L68 54Z" fill="var(--it-glass-body)" />
      <path d={`M${L} ${top}L30.4 103.6C30.6 109.4 34 110.6 48 110.6C62 110.6 65.4 109.4 65.6 103.6L${R} ${top}Z`} fill={mat("lavender", "h")} />
      {lit && <path d={`M${L} ${top}L30.4 103.6C30.6 109.4 34 110.6 48 110.6C62 110.6 65.4 109.4 65.6 103.6L${R} ${top}Z`} fill={fx("inviolet")} />}
      <ellipse cx="48" cy={top} rx={(R - L) / 2} ry="4.4" fill={lit ? tone("lavender", 1) : tone("lavender", 2)} />
      <ellipse cx="48" cy={top + 0.5} rx={(R - L) / 2 - 4} ry="2.9" fill={lit ? "var(--it-melt-violet)" : tone("lavender", 4)} opacity={lit ? 1 : 0.6} />
      {lit && <ellipse cx="42" cy={top} rx="4" ry=".9" fill="var(--it-shine)" opacity=".85" />}
      <Wick x={x} y={y} lit={lit} />
      {/* the glass: rim, thick foot, long highlight */}
      <path d="M28 54L29.6 104C29.8 110.6 33 112.6 48 112.6C63 112.6 66.2 110.6 66.4 104L68 54Z" fill={fx("glass")} />
      <path d="M30 105.6C31.4 110 36 110.4 48 110.4C60 110.4 64.6 110 66 105.6C65.8 110.8 62 112.8 48 112.8C34 112.8 30.2 110.8 30 105.6Z" fill="var(--it-shine)" opacity=".55" />
      <ellipse cx="48" cy="54" rx="20" ry="4.6" fill="none" stroke="var(--it-glass-edge)" strokeWidth="1.3" />
      <path d="M28.4 53.2C30 50.6 38 49.4 48 49.4" fill="none" stroke="var(--it-shine)" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M33.4 60L34.4 99" stroke="var(--it-shine)" strokeWidth="2.6" strokeLinecap="round" opacity=".72" />
      <path d="M64.2 62L63 98" stroke="var(--it-shine)" strokeWidth="1" strokeLinecap="round" opacity=".6" />
      {/* twine round the glass, and a sprig of it tucked under */}
      <g transform="rotate(-13 41 92)">
        <path d="M41 109C40.6 101 41.4 94 40.9 86" fill="none" stroke={tone("leaf", 4)} strokeWidth="1.2" strokeLinecap="round" />
        <path d="M40.9 106C37.4 103.6 35.6 100.8 35.4 97.4C38.6 98.8 40.6 101.6 40.9 106ZM41.1 104C44.4 101.8 46 98.8 46 95.6C43 97.2 41.1 100 41.1 104Z" fill={mat("leaf", "d")} />
        {[0, 1, 2, 3, 4].map((i) => {
          const yy = 90.4 - i * 3.5;
          const w = 2.9 - i * 0.36;
          return (
            <g key={i}>
              <ellipse cx={41 + w * 0.86} cy={yy - 0.6} rx={w} ry={w * 0.84} fill={tone("lavender", 5)} />
              <ellipse cx={41 + w * 0.74} cy={yy - 1} rx={w * 0.72} ry={w * 0.54} fill={tone("lavender", 4)} />
              <ellipse cx={41 - w * 0.8} cy={yy} rx={w} ry={w * 0.84} fill={mat("lavender", "s")} stroke={tone("lavender", 5)} strokeWidth=".3" />
            </g>
          );
        })}
        <ellipse cx="41" cy="72.6" rx="1.5" ry="2.1" fill={mat("lavender", "s")} />
      </g>
      <path d="M29.1 92.6C38 96.4 58 96.4 66.9 92.6C67.4 93.6 67.3 95 66.7 95.8C58 99.6 38 99.6 29.3 95.8C28.7 95 28.6 93.6 29.1 92.6Z" fill={mat("wood", "h")} />
      <path d="M29.6 94.2C39 98 57 98 66.4 94.2" fill="none" stroke={tone("wood", 4)} strokeWidth=".7" strokeDasharray="1.6 1.4" />
      <TinyBow x={42.6} y={96.6} s={0.58} ramp="wood" />
    </>
  );
}

/** A saucer's wavy edge, seen from a little above: twelve shallow scallops round an ellipse. */
const SCALLOPS = (() => {
  const n = 12;
  const at = (t, k) => `${(48 + Math.cos(t) * 24 * k).toFixed(1)} ${(106.4 + Math.sin(t) * 6.2 * k).toFixed(1)}`;
  let d = `M${at(0, 1)}`;
  for (let i = 0; i < n; i += 1) d += `Q${at(((i + 0.5) / n) * Math.PI * 2, 1.17)} ${at(((i + 1) / n) * Math.PI * 2, 1)}`;
  return `${d}Z`;
})();

function Rose({ left, lit }) {
  const { x, y } = wickAt("rose", left);
  const top = y + 7;
  const L = 41.2;
  const R = 54.8;
  // the twist: bands that climb round the taper, each with its own light and shade
  const bands = [];
  for (let b = 99; b > top - 6; b -= 7) bands.push(b);
  const clip = `it-taper-${Math.round(top * 10)}`;
  return (
    <>
      <Contact x={48} w={22} />
      {/* a scalloped porcelain saucer with a gold edge, and the back of its little cup */}
      <path d={SCALLOPS} fill={mat("china", "d")} stroke={tone("gold", 3)} strokeWidth="1.1" strokeLinejoin="round" />
      <ellipse cx="48" cy="106.2" rx="17" ry="3.9" fill={tone("china", 4)} opacity=".55" />
      <ellipse cx="48" cy="93.4" rx="12.6" ry="3.2" fill={tone("china", 4)} />
      <clipPath id={clip}>
        <path d={`M${L} ${top}C${L + 2} ${top - 2.6} ${R - 2} ${top - 2.6} ${R} ${top}L${R + 0.8} 101L${L - 0.8} 101Z`} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <path d={`M${L - 1} ${top - 4}H${R + 1}V102H${L - 1}Z`} fill={mat("rosewax", "h")} />
        {bands.map((b) => (
          <g key={b}>
            <path d={`M${L - 2} ${b + 3}C${L + 3} ${b + 5} ${R - 4} ${b} ${R + 2} ${b - 6}L${R + 2} ${b - 3.2}C${R - 4} ${b + 3} ${L + 3} ${b + 8} ${L - 2} ${b + 6}Z`} fill={tone("rosewax", 4)} opacity=".5" />
            <path d={`M${L - 2} ${b + 1.6}C${L + 3} ${b + 3.6} ${R - 4} ${b - 1.4} ${R + 2} ${b - 7.4}`} fill="none" stroke={tone("rosewax", 1)} strokeWidth="1.5" opacity=".75" />
          </g>
        ))}
        <path d={`M${L - 1} ${top - 4}H${R + 1}V102H${L - 1}Z`} fill={fx("shadeh")} />
        {lit && <path d={`M${L - 1} ${top - 4}H${R + 1}V${Math.min(101, top + 24)}H${L - 1}Z`} fill={fx("inglow")} />}
      </g>
      <ellipse cx="48" cy={top - 0.4} rx="5" ry="1.5" fill={lit ? "var(--it-melt-rose)" : tone("rosewax", 4)} />
      <path d={`M53.4 ${top + 1}C54.6 ${top + 6} 53.4 ${top + 10} 54.6 ${top + 13}A1.9 2.2 0 0 0 57.6 ${top + 12}C56.8 ${top + 8} 57.4 ${top + 4} 54.6 ${top}Z`} fill={mat("rosewax", "h")} />
      <Wick x={x} y={y} lit={lit} />
      {/* the front of the cup: five soft lobes, a gold lip, one painted rose */}
      <path d="M35.4 93.4C35.2 101 39 107.6 48 107.6C57 107.6 60.8 101 60.6 93.4C59 96.6 55.4 97.4 53.2 94.8C51.4 97.6 44.6 97.6 42.8 94.8C40.6 97.4 37 96.6 35.4 93.4Z" fill={mat("china", "h")} />
      <path d="M35.4 93.4C37 96.6 40.6 97.4 42.8 94.8C44.6 97.6 51.4 97.6 53.2 94.8C55.4 97.4 59 96.6 60.6 93.4" fill="none" stroke={tone("gold", 3)} strokeWidth="1.2" strokeLinecap="round" />
      <path d="M38.4 98.4C39 102 41 104.8 43.6 106" fill="none" stroke="var(--it-shine)" strokeWidth="1.5" strokeLinecap="round" opacity=".9" />
      <circle cx="49" cy="101.6" r="2.4" fill={mat("rosewax", "s")} />
      <path d="M47.8 101.4C48.4 100 50.4 100.4 50.2 101.8C50 102.8 48.6 102.6 48.8 101.6" fill="none" stroke={tone("rosewax", 5)} strokeWidth=".6" />
      <path d="M46.4 102.6C44.4 102 43.4 103 43.2 104C45 104.4 46.2 103.8 46.4 102.6ZM51.6 102.4C53.4 101.4 54.8 102 55.2 103C53.6 103.8 52.2 103.6 51.6 102.4Z" fill={tone("leaf", 3)} />
    </>
  );
}

const BODY = { cream: Cream, lavender: Lavender, rose: Rose };

/** What catches a neighbour's light (Gift's `Warm` sheet): the candle's own outline. */
export function candleOutline(candle, left = 1) {
  const top = wickAt(candle, left).y + 7;
  if (candle === "lavender") return "M28 54L29.6 104C29.8 110.6 33 112.6 48 112.6C63 112.6 66.2 110.6 66.4 104L68 54Z";
  if (candle === "rose") return `M41.2 ${top}L40.4 95L55.6 95L54.8 ${top}ZM35.4 93.4C35.2 99 37 103 40 105.6L56 105.6C59 103 60.8 99 60.6 93.4ZM23 106C28 113.6 68 113.6 73 106C64 101 32 101 23 106Z`;
  return `M33.5 ${top}L33.5 100L58.5 100L58.5 ${top}ZM16.6 103C18 108.6 30 113.4 46.6 113.4C63 113.4 75 108.6 76.4 103C70 96 24 96 16.6 103Z`;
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
      {lit && fire && <Flame x={wick.x} y={wick.y} s={candle === "rose" ? 0.92 : 1} />}
      {!lit && smoke && <Smoke x={wick.x} y={wick.y} />}
    </>
  );
}
