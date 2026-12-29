// What stands in the land of the distance card (round 5): their two homes, trees, a town, mountains, an island, and the things
// in their gardens. Everything is drawn for the light it stands in: the side the sun is on is bright, the other one dark; a
// low sun gives warm edges and long shadows; at night the windows and lamps shine on the ground before them. What's far
// has no hard line round it, what's near has the line of the two of them.
import { memo, useId } from "react";
import { between, tone, under } from "./sky.js";

export const r = (n) => Math.round(n * 10) / 10;
export const at = (x, y, s = 1, flip = false) => ({ transform: `translate(${r(x)} ${r(y)})${s !== 1 || flip ? ` scale(${flip ? -s : s} ${s})` : ""}` });
const INK = "#46152a";

/** The land of each season: far, hill, lawn, its light and its deep tone, its ways. */
export const LAND = {
  spring: { far: "#bfdcb6", hill: "#a3d093", lawn: "#86be79", light: "#c3e3a8", deep: "#5d9a5d", way: "#efdcb8", wayline: "#d6b98a" },
  summer: { far: "#abd3a6", hill: "#8dc584", lawn: "#6bab6b", light: "#b0d995", deep: "#44835a", way: "#f0dcb2", wayline: "#d0b283" },
  autumn: { far: "#d9cda2", hill: "#c9bd7c", lawn: "#aaa163", light: "#e0cf8f", deep: "#7c7842", way: "#ecd2a6", wayline: "#c6a06c" },
  winter: { far: "#d8e5f0", hill: "#eaf2f8", lawn: "#dde9f2", light: "#ffffff", deep: "#b3c8db", way: "#cbd6e0", wayline: "#b0c2d2" },
  bare: { far: "#c6cba9", hill: "#b4bd8d", lawn: "#9ca676", light: "#ced5a7", deep: "#737f55", way: "#e2d2ae", wayline: "#bfa678" },
};
/** Leaves: the crown, its shadow side, its bright side, the line round it. */
export const LEAVES = {
  spring: ["#f7bfcd", "#e895ac", "#fde4ea", "#b9607c"],
  summer: ["#74b873", "#4e9561", "#a6d78f", "#34694a"],
  autumn: ["#eda04c", "#cc6f33", "#fbca78", "#91471f"],
  winter: ["#9a7a6a", "#7a5c50", "#ffffff", "#5e4038"],
  bare: ["#a5836a", "#80604c", "#c5a78c", "#5e4038"],
};
export const HEDGE = {
  spring: ["#7fb574", "#5c9660", "#aed694", "#3d7049"],
  summer: ["#62a367", "#448155", "#95ca83", "#2e5f45"],
  autumn: ["#b9924c", "#966c38", "#dcb969", "#6b4a27"],
  winter: ["#7c9f9a", "#5c827f", "#f6fafd", "#45665f"],
  bare: ["#83946a", "#657750", "#aab88a", "#4a5a3c"],
};
const FIR = { winter: ["#6b9a92", "#4d7c78", "#8fb8ae", "#35595a"], other: ["#4f8d6d", "#387157", "#76ad85", "#265244"] };

/**
 * The colours at one spot. `light`: 0 night to 1 day; `cast`: [hex, how much] of the hour; `sun`: { x, low (0 to 1), up };
 * `on(n)`: which windows are lit; `foot`: the sky's colour at the horizon there.
 */
export function brush({ light, cast, sun = null, on = () => false, foot = "#ffffff", season, lamp = false }) {
  const over = cast?.[1] ? cast : null;
  const t = (hex, most = 0.52) => under(tone(hex, light, most), over);
  const ink = tone(INK, light, 0.3);
  return {
    t, light, season, sun, on, lamp, foot, ink, lit: 1 - light,
    g: (hex) => t(hex, 0.68), // the ground takes more of the night
    away: (hex, k) => between(t(hex, 0.62), foot, k), // far away: some of the sky lies before it
    ink1: { stroke: ink, strokeWidth: 1.35, strokeLinecap: "round", strokeLinejoin: "round" },
    line: (hex, w = 0.95) => ({ stroke: t(hex, 0.6), strokeWidth: w, strokeLinecap: "round", strokeLinejoin: "round" }),
    /** Which side of something at `x` the light comes from: -1 left, 1 right. */
    side: (x) => (sun ? (sun.x >= x ? 1 : -1) : 1),
    low: sun?.up ? sun.low : 0,
  };
}

/** What stands on the ground throws a shadow towards us, away from the sun: long and soft when it's low. In the scene's units. */
export function Cast({ p, x, y, w, h, tall = 0, fill = "#3a1d4e" }) {
  const { sun, light } = p;
  if (!sun?.up || sun.soft > 0.7 || light < 0.45) return <ellipse cx={x} cy={y + 0.6} rx={w / 2 + 2} ry={2.4} fill="#2a1840" opacity=".17" />;
  const long = 0.12 + sun.low * 0.42;
  const down = Math.min(26, h * long);
  const aside = Math.max(-1.5, Math.min(1.5, (x - sun.x) / 95)) * (0.35 + sun.low) * down * 1.35;
  const [a, b] = [x - w / 2, x + w / 2];
  const wide = tall ? tall / 2 : w / 2;
  const [cx, cy] = [x + aside, y + down];
  return (
    <path
      d={tall ? `M${r(a)} ${y}H${r(b)}L${r(cx + w * 0.4)} ${r(cy - 3)}C${r(cx + wide * 1.1)} ${r(cy - 5)} ${r(cx + wide * 1.1)} ${r(cy + down * 0.34)} ${r(cx)} ${r(cy + down * 0.34)}S${r(cx - wide * 1.1)} ${r(cy - 5)} ${r(cx - w * 0.4)} ${r(cy - 3)}Z` : `M${r(a)} ${y}H${r(b)}L${r(cx + wide * 0.96)} ${r(cy - 1)}Q${r(cx)} ${r(cy + 2.6)} ${r(cx - wide * 0.96)} ${r(cy - 1)}Z`}
      fill={fill}
      opacity={r((0.13 + sun.low * 0.12) * (1 - sun.soft) * 100) / 100}
    />
  );
}

/** An edge of small round bumps through these points: leaves, bushes, snow. */
export const bumps = (points, bulge = 0.6, close = true) => {
  const all = close ? [...points, points[0]] : points;
  return `M${r(points[0][0])} ${r(points[0][1])}${all.slice(1).map(([x, y], i) => { const d = Math.hypot(x - all[i][0], y - all[i][1]); return `A${r(d * bulge)} ${r(d * bulge)} 0 0 1 ${r(x)} ${r(y)}`; }).join("")}${close ? "Z" : ""}`;
};
/** A bough along this curve, thick where it grows and thin at its tip. */
const curveAt = ([a, b, c, d], t) => [0, 1].map((k) => (1 - t) ** 3 * a[k] + 3 * (1 - t) ** 2 * t * b[k] + 3 * (1 - t) * t * t * c[k] + t ** 3 * d[k]);
export const bough = (curve, thick, thin, steps = 9) => {
  const sides = [[], []];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const [[x, y], [x1, y1], [x2, y2]] = [curveAt(curve, t), curveAt(curve, Math.max(0, t - 0.03)), curveAt(curve, Math.min(1, t + 0.03))];
    const long = Math.hypot(x2 - x1, y2 - y1) || 1, half = (thick + (thin - thick) * t) / 2;
    const [nx, ny] = [(-(y2 - y1) / long) * half, ((x2 - x1) / long) * half];
    sides[0].push(`${r(x + nx)} ${r(y + ny)}`);
    sides[1].unshift(`${r(x - nx)} ${r(y - ny)}`);
  }
  return `M${sides.flat().join("L")}Z`;
};
const moved = (points, k, dx, dy, ox, oy) => points.map(([x, y]) => [ox + (x - ox) * k + dx, oy + (y - oy) * k + dy]);

// ---------- trees ----------

const OAK = [[-19, -21], [-29, -29], [-30, -42], [-21, -53], [-8, -61], [7, -62], [21, -56], [29, -44], [28, -31], [19, -22], [6, -18], [-7, -18]];
const LIMBS = ["M-1-16C-3-26-10-32-16-43M1-17C3-29 11-34 16-46M0-18C0-32-1-42 1-57", "M-8-30C-14-33-20-34-26-39M-12.500-37C-12-43-15-48-13-55M7.500-31.500C14-33 20-34 26-40M12.500-40C11-46 14-51 13-58M-.2-38C-4-43-5-48-6-56M.5-44C4-48 5-52 7-60", "M-19-34.500l-3.500-5M-22-36.500l-6.500.8M-13.300-46l-5.200-4M-13.600-50l4-4.200M-3-42l-5-2.200M19.500-35.500l2.200-6M22-37.500l6.500.2M12.700-48l5.300-3.200M13-52.500l-4.200-4M3-47l4.200-1.200M-5-50.500l-4.200-2.200M5.500-54.500l4.300-2.300M-25-39l-2-4M25-39.500l3-3.500"];
/**
 * The old tree in their one garden (`rise`) has boughs that carry something: two low ones for the sign, and a long one out of
 * the crown to the right, with the string of lights tied round it at TIE. In the tree's own units, from its foot.
 */
const LONG = [[2, -27], [8, -43], [22, -55], [46, -61.500]];
const LOW = [[[-1, -19], [-5, -26], [-10, -30], [-22, -35]], [[1, -19], [5, -26], [10, -30], [22, -35]]];
const TIE = 0.86;
/** Where the string is tied round the long bough, in the scene's units, and how the bough lies there (degrees). */
export const tieOf = ({ x, y, s }) => {
  const [[tx, ty], [ax, ay], [bx, by]] = [curveAt(LONG, TIE), curveAt(LONG, TIE - 0.05), curveAt(LONG, TIE + 0.05)];
  return { at: [x + tx * s, y + ty * s], lies: (Math.atan2(by - ay, bx - ax) * 180) / Math.PI };
};
/** Where the sign's two chains hang from the low boughs: so far left and right of the trunk. */
export const chainsOf = ({ x, y, s }) => [0, 1].map((i) => { const [cx, cy] = curveAt(LOW[i], 0.72); return [x + cx * s, y + cy * s]; });
const LEAFLET = "M0 0C1.500-3.200 5-4.300 8-3.200 6.800-.2 3.200 1.500 0 0Z";
function Tip({ p, colours }) {
  const [main, deep, bright, edge] = colours;
  const { season } = p;
  const [x, y] = LONG[3];
  if (season === "winter" || season === "bare")
    return <path d={`M${x - 5} ${y + 1.500}l3.500-6M${x - 1} ${y}l6.500-3.200M${x - 1} ${y}l5.500 1.800M${x - 14} ${y + 5}l2-7M${x - 9.500} ${y + 3}l5 4`} fill="none" stroke={p.t("#74493a")} strokeWidth="1.050" strokeLinecap="round" />;
  if (season === "spring")
    return <g fill={p.t(main)} {...p.line(edge, 0.7)}>{[[x + 1.200, y, 2.700], [x - 3.200, y - 1.700, 2.400], [x + 2.600, y - 4.200, 2.100], [x - 2, y + 2.600, 1.900], [x - 14, y + 2.800, 1.900]].map(([cx, cy, w], i) => <path key={i} d={bumps([0, 1, 2, 3, 4].map((n) => [cx + Math.cos(n * 1.257 + i) * w, cy + Math.sin(n * 1.257 + i) * w * 0.94]), 0.62)} fill={p.t(i % 2 ? bright : main)} />)}<path d={`M${x + 1.200} ${y}h.01M${x - 3.200} ${y - 1.700}h.01M${x + 2.600} ${y - 4.200}h.01`} stroke={p.t(deep)} strokeWidth="1.500" /></g>;
  return <g {...p.line(edge, 0.75)}>{[[x - 0.500, y, -8, 0.95, main], [x - 2, y + 0.500, -58, 0.8, bright], [x - 2, y + 0.900, 44, 0.75, deep], [x - 9, y + 1.600, -76, 0.7, main]].map(([lx, ly, turn, k, fill], i) => <path key={i} d={LEAFLET} transform={`translate(${lx} ${ly}) rotate(${turn}) scale(${k})`} fill={p.t(fill)} />)}</g>;
}
/** The round tree. `part`: "trunk" (what stands still) or "crown" (what the wind moves), else both. */
export function Oak({ p, x, y, s = 1, part = null, rise = 0, flip = false }) {
  const { season } = p;
  const [main, deep, bright, edge] = LEAVES[season];
  const bark = p.t("#96684e");
  const none = season === "winter" || season === "bare";
  const side = p.side(x) * (flip ? -1 : 1);
  const crown = moved(OAK, 0.84, side * 2.6, -3, 0, -40);
  return (
    <g {...at(x, y, s, flip)}>
      {part !== "crown" && (
        <>
          {rise > 0 && <path d={bough(LONG, 5, 1.700) + LOW.map((low) => bough(low, 4.400, 1.900)).join("")} fill={bark} {...p.line("#5e3b2e", 2)} />}
          <path d={`M-6 1C-3.500-3-3.300-9-4-${17 + rise}L-1-${24 + rise} 4-${17 + rise}C3.200-9 3.600-3 7 1 5 2.400 3.500 1.200 1 2S-4 2.300-6 1Z`} fill={bark} {...p.line("#5e3b2e", 1.05)} />
          {rise > 0 && <path d={bough(LONG, 5, 1.700) + LOW.map((low) => bough(low, 4.400, 1.900)).join("")} fill={bark} />}
          {rise > 0 && <Tip p={p} colours={LEAVES[season]} />}
          {rise > 0 && season === "winter" && <path d="M21-55.500C27-59 32-61 36-62M-21-36.600C-17-34.800-13-33-9.500-30.600M21-36.600C17-34.800 13-33 9.500-30.600" fill="none" stroke={p.t("#ffffff", 0.36)} strokeWidth="1.900" strokeLinecap="round" />}
          <path d={side > 0 ? `M-3.200-1C-2.300-6-2.200-11-2.700-${16 + rise}` : `M3.500-1C2.300-6 2-11 2.600-${16 + rise}`} stroke={p.t("#74493a")} strokeWidth="1.700" fill="none" strokeLinecap="round" />
          {rise > 0 && <path d={`M-.6-6c.5 3 .2 5-.6 6M.8-14c-.8 2.600-.6 4.600.2 6.600M-.8-${19 + rise / 2}c.6 2 .5 3.500 0 5`} stroke={p.t("#74493a")} strokeWidth=".9" fill="none" strokeLinecap="round" />}
          {none && (
            <g transform={`translate(0 ${-rise})`}>
              <path d={LIMBS[0]} fill="none" stroke={p.t("#5e3b2e")} strokeWidth="4.400" strokeLinecap="round" />
              <path d={LIMBS[1]} fill="none" stroke={p.t("#5e3b2e")} strokeWidth="2.700" strokeLinecap="round" />
              <path d={LIMBS[0]} fill="none" stroke={bark} strokeWidth="2.700" strokeLinecap="round" />
              <path d={LIMBS[1]} fill="none" stroke={bark} strokeWidth="1.300" strokeLinecap="round" />
              <path d={LIMBS[2]} fill="none" stroke={p.t("#74493a")} strokeWidth=".95" strokeLinecap="round" />
              {season === "winter" && <path d="M-25.500-40.200C-20-36-15-34.700-9-31.800M26-41.200C20-35.700 15-34.800 9-33.200M-16.500-44.500C-14.500-41-13-38.500-11-36M16.600-47.300C15-43 13.500-40 11-37" fill="none" stroke={p.t("#ffffff", 0.36)} strokeWidth="1.700" strokeLinecap="round" />}
            </g>
          )}
        </>
      )}
      {part !== "trunk" && !none && (
        <g transform={`translate(0 ${-rise})`}>
          <path d={bumps(OAK)} fill={p.t(deep)} {...p.line(edge, 1.05)} />
          <path d={bumps(crown)} fill={p.t(main)} />
          <path d={bumps(moved(OAK, 0.4, side * 11, -10, 0, -40))} fill={p.t(bright)} opacity=".85" />
          <path d={bumps([[-6 * side, -33], [-1 * side, -36], [5 * side, -34]], 0.6, false) + bumps([[-19 * side, -40], [-14 * side, -43], [-9 * side, -41]], 0.6, false) + bumps([[8 * side, -26], [13 * side, -28.500], [18 * side, -27]], 0.6, false)} fill="none" stroke={p.t(deep)} strokeWidth="1.500" strokeLinecap="round" />
          {p.low > 0.3 && <path d={side > 0 ? bumps([[7, -62], [21, -56], [29, -44], [28, -31]], 0.6, false) : bumps([[-29, -29], [-30, -42], [-21, -53], [-8, -61]], 0.6, false)} fill="none" stroke="#ffd9a0" strokeWidth="1.700" strokeLinecap="round" opacity={r(p.low * 0.8 * 10) / 10} />}
        </g>
      )}
    </g>
  );
}

/** Two slim birches. */
export function Birch({ p, x, y, s = 1, flip = false }) {
  const { season } = p;
  const none = season === "winter" || season === "bare";
  const [main, deep, bright, edge] = season === "spring" ? ["#b7d98c", "#8dbb6d", "#d9ecae", "#5f8a4c"] : season === "autumn" ? ["#f6cb5a", "#dba03a", "#fde39a", "#9a6a22"] : LEAVES[season];
  const side = p.side(x) * (flip ? -1 : 1);
  const trunk = (from, lean, h) => `M${from - 1.700} 1C${from - 1.500} ${-h * 0.4} ${from + lean - 1.400} ${-h * 0.7} ${from + lean - 0.700} ${-h}H${from + lean + 0.700}C${from + lean + 1.300} ${-h * 0.7} ${from + 1.700} ${-h * 0.4} ${from + 2} 1Z`;
  const leaf = (cx, cy, w, h) => [[cx - w * 0.7, cy + h * 0.55], [cx - w, cy], [cx - w * 0.6, cy - h * 0.62], [cx + w * 0.05, cy - h], [cx + w * 0.66, cy - h * 0.58], [cx + w, cy + h * 0.04], [cx + w * 0.62, cy + h * 0.62], [cx, cy + h * 0.8]];
  const crowns = [[leaf(-5, -42, 11, 15), -5, -42], [leaf(8, -34, 9.500, 12.500), 8, -34]];
  return (
    <g {...at(x, y, s, flip)}>
      {none && <path d="M-3-22C-9-28-11-33-13-40M-4-30C0-36 1-42 0-49M-5-38C-9-43-9-48-9-54M7-20C12-26 14-30 16-37M7-27C4-32 4-36 3-41M-8-31l-5-2M-3-40l4-4M12-29l5-1M8-32l3-6" fill="none" stroke={p.t("#8d7470")} strokeWidth="1.100" strokeLinecap="round" />}
      {[[-4, -1, 50], [6, 2, 40]].map(([from, lean, h]) => (
        <g key={from}>
          <path d={trunk(from, lean, h)} fill={p.t("#f7f0e6")} {...p.line("#8d7470", 0.85)} />
          <path d={[0.12, 0.26, 0.38, 0.52, 0.66].map((k, i) => `M${r(from + lean * k - (i % 2 ? 0 : 1.400))} ${r(-h * k)}h${i % 2 ? 1.300 : 1.700}`).join("")} stroke={p.t("#6b5350")} strokeWidth="1" strokeLinecap="round" />
        </g>
      ))}
      {!none && crowns.map(([points, cx, cy], i) => (
        <g key={i}>
          <path d={bumps(points)} fill={p.t(deep)} {...p.line(edge, 1)} />
          <path d={bumps(moved(points, 0.8, side * 1.500, -1.500, cx, cy))} fill={p.t(main)} />
          <path d={bumps(moved(points, 0.34, side * 4, -4.500, cx, cy))} fill={p.t(bright)} opacity=".85" />
        </g>
      ))}
    </g>
  );
}

const TIERS = [[-60, -38, 11], [-47, -24, 16], [-33, -7, 21]];
export function Fir({ p, x, y, s = 1, line = true }) {
  const snow = p.season === "winter";
  const [main, deep, bright, edge] = snow ? FIR.winter : FIR.other;
  const side = p.side(x);
  const tier = ([top, foot, w]) => `M0 ${top}C${w * 0.24} ${top + (foot - top) * 0.45} ${w * 0.55} ${foot - 5} ${w} ${foot - 1.500}C${w * 0.72} ${foot + 1.800} ${w * 0.5} ${foot - 0.500} ${w * 0.3} ${foot + 1.500} ${w * 0.1} ${foot - 0.200} ${-w * 0.12} ${foot + 2} ${-w * 0.32} ${foot + 0.800} ${-w * 0.55} ${foot + 2} ${-w * 0.8} ${foot + 1} ${-w} ${foot - 1.500} ${-w * 0.55} ${foot - 5} ${-w * 0.24} ${top + (foot - top) * 0.45} 0 ${top}Z`;
  const half = ([top, foot, w]) => `M0 ${top}C${-side * w * 0.24} ${top + (foot - top) * 0.45} ${-side * w * 0.55} ${foot - 5} ${-side * w} ${foot - 1.500}C${-side * w * 0.6} ${foot + 2} ${-side * w * 0.3} ${foot} ${-side * w * 0.05} ${foot + 1.200} ${-side * w * 0.2} ${foot - 7} ${-side * w * 0.05} ${top + 9} 0 ${top}Z`;
  return (
    <g {...at(x, y, s)}>
      <path d="M-2.200 1v-9h4.400v9Z" fill={p.t("#7d5542")} />
      {[2, 1, 0].map((i) => (
        <g key={i}>
          <path d={tier(TIERS[i])} fill={p.t(main)} {...(line ? p.line(edge, 1) : {})} />
          <path d={half(TIERS[i])} fill={p.t(deep)} />
          {snow ? (
            <path d={`M0 ${TIERS[i][0]}C${TIERS[i][2] * 0.2} ${TIERS[i][0] + 7} ${TIERS[i][2] * 0.45} ${TIERS[i][1] - 8} ${TIERS[i][2] * 0.78} ${TIERS[i][1] - 3.500}Q${TIERS[i][2] * 0.4} ${TIERS[i][1] - 7} ${TIERS[i][2] * 0.16} ${TIERS[i][1] - 6}T${-TIERS[i][2] * 0.3} ${TIERS[i][1] - 6.500}T${-TIERS[i][2] * 0.78} ${TIERS[i][1] - 3.500}C${-TIERS[i][2] * 0.45} ${TIERS[i][1] - 8} ${-TIERS[i][2] * 0.2} ${TIERS[i][0] + 7} 0 ${TIERS[i][0]}Z`} fill={p.t("#ffffff", 0.36)} />
          ) : (
            <path d={`M${side * TIERS[i][2] * 0.3} ${TIERS[i][1] - 6}l${side * TIERS[i][2] * 0.3} 3`} stroke={p.t(bright)} strokeWidth="1.500" strokeLinecap="round" />
          )}
        </g>
      ))}
    </g>
  );
}

const BUSH = [[-13, 0], [-16, -6], [-10, -12], [-1, -14], [7, -11], [14, -7], [14, 0]];
export function Hedge({ p, x, y, s = 1, flowers = null, line = true }) {
  const [main, deep, bright, edge] = HEDGE[p.season];
  const side = p.side(x);
  const snow = p.season === "winter";
  return (
    <g {...at(x, y, s)}>
      <path d={bumps(BUSH)} fill={p.t(deep)} {...(line ? p.line(edge, 1) : {})} />
      <path d={bumps(moved(BUSH, 0.8, side * 1.500, -1.200, 0, -5))} fill={p.t(main)} />
      {snow ? <path d="M-14.500-7.500C-12-13-7-15.500-1-15.500S12-13 14.500-8C11-9.500 9-6.500 5.500-8.500S-1-7.500-4.500-9-10-6-14.500-7.500Z" fill={p.t("#ffffff", 0.36)} /> : <path d={bumps([[side * 3 - 3, -9], [side * 3, -11], [side * 3 + 4, -9.500]], 0.6, false)} fill="none" stroke={p.t(bright)} strokeWidth="1.700" strokeLinecap="round" />}
      {flowers && !snow && <path d="M-9-6h.01M-3-3.500h.01M3-7h.01M9-3.500h.01M-4-9.500h.01M8-8.500h.01" stroke={p.t(flowers)} strokeWidth="3.200" strokeLinecap="round" />}
      {snow && <path d="M-7-4h.01M-3.500-5.500h.01M4-3.500h.01M7.500-5h.01" stroke={p.t("#d6304f")} strokeWidth="2.300" strokeLinecap="round" />}
    </g>
  );
}

// ---------- homes ----------

/** A window: dark and with a glint by day; at night, when it's lit, warm with a small light round it. */
function Glass({ p, d, n, x, y, w, h }) {
  const on = p.on(n);
  return (
    <>
      {on && p.lit > 0.2 && <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 1.25} ry={h * 1.050} fill="#ffd36b" opacity={r(p.lit * 2.200) / 10} />}
      <path d={d ?? `M${x} ${y}h${w}v${h}h${-w}Z`} fill={on ? "#ffdc82" : p.t("#8fbdd6")} {...p.line("#7a4a50", 0.85)} />
      {on ? <path d={`M${x + 0.6} ${y + h - 0.600}v${-h * 0.45}h${w - 1.200}v${h * 0.45}Z`} fill="#fff0bd" opacity=".75" /> : p.lit < 0.5 && <path d={`M${x + 1.200} ${y + h - 1.600}L${x + w - 1.400} ${y + 1.400}`} stroke="#fff" strokeWidth=".95" strokeLinecap="round" opacity=".75" />}
      <path d={`M${x + w / 2} ${y}v${h}M${x} ${y + h * 0.48}h${w}`} fill="none" {...p.line("#7a4a50", 0.7)} />
    </>
  );
}
/** What a lit window or an open door lays on the ground before it. */
const Spill = ({ p, d, n }) => (p.on(n) && p.lit > 0.25 ? <path d={d} fill="#ffd36b" opacity={r(p.lit * (p.season === "winter" ? 3.400 : 2.600)) / 10} /> : null);
const SHADE = "#4a2a66";

/** This person's home: red roof, a chimney, flowers under the windows. Its door is at x 0. `both`: the one they share, with a door in the other colour. */
export function RedHome({ p, x, y, s = 1, flip = false, both = false }) {
  const snow = p.season === "winter";
  const lightLeft = p.side(x) * (flip ? -1 : 1) < 0;
  const dark = r((p.light > 0.5 ? 0.15 + p.low * 0.09 : 0.1) * 100) / 100;
  return (
    <g {...at(x, y, s, flip)}>
      <Spill p={p} n={0} d="M14 .5H36L46 9H15Z" />
      <Spill p={p} n={0} d="M-4 1H4L6 11H-9Z" />
      <path d="M21-31V-42.500h6.500V-29Z" fill={p.t("#cc9f86")} {...p.line("#7a4a50")} />
      <path d="M19.800-45h9v3h-9Z" fill={p.t("#ab7a66")} {...p.line("#7a4a50")} />
      {snow && <path d="M19.600-45c.6-2.400 8.800-2.600 9.400 0Z" fill={p.t("#ffffff", 0.36)} />}
      <path d="M11 0V-18H37V0Z" fill={p.t("#f8e2c2")} {...p.line("#8c5a55")} />
      <path d="M-12 0V-18.500L0-32 12-18.500V0Z" fill={p.t("#fff4df")} {...p.line("#8c5a55")} />
      <path d={lightLeft ? "M11.500 0V-18H37V0Z" : "M-12 0V-18.500L0-32 12-18.500V0Z"} fill={SHADE} opacity={dark} />
      <path d="M-12-2.600H37V.4H-12Z" fill={p.t("#d3ab8c")} />
      <path d="M0-34H27L40.500-15.500H13.500Z" fill={p.t("#d6304f")} {...p.line("#7d1a35")} />
      {!snow && <path d="M8-30.500l2.500 3.400M15-30.500l2.500 3.400M22-30.500l2.500 3.400M14-25l2.500 3.400M21-25l2.500 3.400M28-25l2.500 3.400M19.500-20l2 2.700M26.500-20l2 2.700M33.500-20l2 2.700" stroke={p.t("#aa1f3e")} strokeWidth="1.200" strokeLinecap="round" />}
      {lightLeft && !snow && <path d="M0-34H27L40.500-15.500H13.500Z" fill={SHADE} opacity=".12" />}
      {!lightLeft && p.low > 0.2 && <path d="M1.500-33.300H27L39-16.500" fill="none" stroke="#ffc68a" strokeWidth="1.200" strokeLinecap="round" opacity={r(p.low * 9) / 10} />}
      {snow && <path d="M-1-34.600H27.300L37-21.500C34-19.600 32.600-23 29.600-21.500S25-18.700 22-20.800 17-19 14.500-21 11-19 9-22Z" fill={p.t("#ffffff", 0.36)} {...p.line("#9db4c8", 0.7)} />}
      <path d="M-15.500-14.500 0-33 15.500-14.500" fill="none" {...p.line("#7d1a35", 4.700)} />
      <path d="M-15.500-14.500 0-33 15.500-14.500" fill="none" stroke={p.t(snow ? "#ffffff" : "#e8475f", snow ? 0.36 : 0.52)} strokeWidth="2.800" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-4.500 0V-9.500C-4.500-15 4.500-15 4.500-9.500V0Z" fill={p.t(both ? "#6f5aa8" : "#8f1c36")} {...p.line(both ? "#352a59" : "#571024")} />
      <path d="M0-6.500C-1.500-7.600-2.600-8.500-2.600-9.700-2.600-11.200-.7-11.600 0-10.300 .7-11.600 2.600-11.200 2.600-9.700 2.600-8.500 1.500-7.600 0-6.500Z" fill={p.on(0) ? "#ffe39a" : p.t("#ffd9d3")} />
      <circle cx="0" cy="-21.500" r="3.100" fill={p.on(2) ? "#ffdc82" : p.t("#8fbdd6")} {...p.line("#7a4a50", 0.85)} />
      <path d="M0-24.600v6.200M-3.100-21.500h6.200" {...p.line("#7a4a50", 0.7)} />
      <Glass p={p} n={0} x={16} y={-14} w={6.500} h={7.500} />
      <Glass p={p} n={1} x={27} y={-14} w={6.500} h={7.500} />
      <path d="M14.800-6h9v2.400h-9ZM25.800-6h9v2.400h-9Z" fill={p.t("#a8734a")} {...p.line("#6b4030", 0.7)} />
      <path d="M16-6.700h.01M18.200-7.300h.01M20.400-6.700h.01M22.500-7.200h.01M27-6.700h.01M29.200-7.300h.01M31.400-6.700h.01M33.500-7.200h.01" stroke={p.t(snow ? "#c32344" : p.season === "autumn" ? "#e0863a" : "#f4738b")} strokeWidth="2.300" strokeLinecap="round" />
    </g>
  );
}

/** The partner's: taller, lavender, a round window upstairs and something green climbing up its corner. The door is at x 0. */
export function LavenderHome({ p, x, y, s = 1, flip = false }) {
  const snow = p.season === "winter";
  const lightLeft = p.side(x) * (flip ? -1 : 1) < 0;
  const dark = r((p.light > 0.5 ? 0.14 + p.low * 0.09 : 0.1) * 100) / 100;
  const [leaf, deep] = p.season === "winter" || p.season === "bare" ? [HEDGE[p.season][0], HEDGE[p.season][1]] : [HEDGE[p.season][0], HEDGE[p.season][1]];
  return (
    <g {...at(x, y, s, flip)}>
      <Spill p={p} n={0} d="M-30 .5H-10L-12 9H-40Z" />
      <Spill p={p} n={0} d="M-4 1H4L8 11H-6Z" />
      <path d="M-34 0V-23H-11V0Z" fill={p.t("#ece0f6")} {...p.line("#6d5a80")} />
      <path d="M-11.500 0V-31L0-45 11.500-31V0Z" fill={p.t("#fdf8ff")} {...p.line("#6d5a80")} />
      <path d={lightLeft ? "M-11.500 0V-31L0-45 11.500-31V0Z" : "M-34 0V-23H-11.500V0Z"} fill={SHADE} opacity={dark} />
      <path d="M-34-2.600H11.500V.4H-34Z" fill={p.t("#cdbbdc")} />
      <path d="M-11-38H-29L-38-20.500H-11Z" fill={p.t("#8f78c9")} {...p.line("#4c3d7a")} />
      {!snow && <path d="M-26-34.500l-1.700 3.200M-19-34.500l-1.200 3.200M-30-28l-1.700 3.200M-23-28l-1.200 3.200M-16-28l-.8 3.200" stroke={p.t("#6d58a8")} strokeWidth="1.200" strokeLinecap="round" />}
      {snow && <path d="M-11-38.600H-29.400L-36.500-24.500C-33.500-22.500-32-26-29-24.300S-24-22.500-21.500-24.500-15.500-22-11-24.500Z" fill={p.t("#ffffff", 0.36)} {...p.line("#9db4c8", 0.7)} />}
      <path d="M-15.500-26.500 0-46 15.500-26.500" fill="none" {...p.line("#4c3d7a", 4.700)} />
      <path d="M-15.500-26.500 0-46 15.500-26.500" fill="none" stroke={p.t(snow ? "#ffffff" : "#a48ddb", snow ? 0.36 : 0.52)} strokeWidth="2.800" strokeLinecap="round" strokeLinejoin="round" />
      {p.low > 0.2 && <path d={lightLeft ? "M-15.500-27.500 0-47" : "M15.500-27.500 0-47"} fill="none" stroke="#ffc68a" strokeWidth="1.200" strokeLinecap="round" opacity={r(p.low * 9) / 10} />}
      <Glass p={p} n={2} d="M-4-22.500V-28.500C-4-34 4-34 4-28.500V-22.500Z" x={-4} y={-32} w={8} h={9.500} />
      <path d="M-7-22H7M-7-22v4.500M-3.500-22v4.500M0-22v4.500M3.500-22v4.500M7-22v4.500M-8-17.300H8" fill="none" {...p.line("#5f4f78", 1)} />
      <path d="M-4.500 0V-8.500C-4.500-14 4.500-14 4.500-8.500V0Z" fill={p.t("#5a4a8a")} {...p.line("#352a59")} />
      <circle cx="2.300" cy="-5" r=".85" fill="#ffd56b" />
      <Glass p={p} n={0} x={-30} y={-16} w={6.500} h={8} />
      <Glass p={p} n={1} x={-20} y={-16} w={6.500} h={8} />
      <path d={bumps([[11.500, 0.5], [7.500, -2], [8.500, -8], [7.700, -13], [9.500, -18], [12.700, -20], [14, -13], [15, -6], [15, 0.5]], 0.62)} fill={p.t(leaf)} stroke={p.t(deep, 0.6)} strokeWidth=".8" />
      {(p.season === "spring" || p.season === "summer") && <path d="M10.500-4h.01M12.500-9h.01M10.500-13h.01M12-16.500h.01" stroke={p.t(p.season === "spring" ? "#ffd9e2" : "#f2788a")} strokeWidth="2" strokeLinecap="round" />}
    </g>
  );
}

// ---------- between them ----------

const ROOFS = ["#c95a4a", "#5f8fb8", "#d9924f", "#8f78c9", "#7ea06f"];
/** A town in the middle distance: gables, a tower with a clock, trees between them. `wide`: how large a town it is (0 to 1). */
export function Town({ p, x, y, s = 1, wide = 0.5 }) {
  const snow = p.season === "winter";
  const lit = (n) => p.lit > 0.35 && (n * 7919) % 10 < 3 + p.lit * 5;
  const wall = ["#fdeeda", "#f3dfc6", "#efe2ee", "#fdf6ea"];
  // x, width, wall height, roof height, colours
  const rows = [
    [[-52, 13, 12, 8], [-30, 12, 15, 8], [-9, 12, 12, 7], [12, 13, 14, 8], [35, 12, 11, 7], [56, 13, 13, 8]],
    [[-41, 14, 8, 8], [-19, 14, 9, 9], [2, 13, 7.500, 7.500], [24, 14, 9, 9], [46, 14, 8, 8]],
  ];
  const reach = 22 + wide * 46;
  let n = 0;
  const house = ([hx, w, h, roof], row) => {
    const i = (n += 1);
    const [a, b] = [hx - w / 2, hx + w / 2];
    const back = row === 0;
    const near = (hex) => (back ? p.away(hex, 0.3) : p.away(hex, 0.12));
    const dark = p.side(x + hx) > 0;
    return (
      <g key={i}>
        <path d={`M${a} 0V${-h}L${hx} ${-h - roof} ${b} ${-h}V0Z`} fill={near(wall[i % 4])} />
        <path d={dark ? `M${a} 0V${-h}L${hx} ${-h - roof}V0Z` : `M${b} 0V${-h}L${hx} ${-h - roof}V0Z`} fill={SHADE} opacity=".11" />
        <path d={`M${a - 1.600} ${-h + 1.300}L${hx} ${-h - roof} ${b + 1.600} ${-h + 1.300}`} fill="none" stroke={snow ? p.t("#f8fbfe", 0.4) : near(ROOFS[(i * 3) % 5])} strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M${hx - 3.600} ${-h * 0.62}h2.600v2.900h-2.600ZM${hx + 1} ${-h * 0.62}h2.600v2.900h-2.600Z`} fill={lit(i) ? "#ffdc82" : near("#7fa5bd")} />
      </g>
    );
  };
  const inside = (list) => list.filter(([hx]) => Math.abs(hx) <= reach);
  return (
    <g {...at(x, y, s)}>
      {inside(rows[0]).map((one) => house(one, 0))}
      <g transform="translate(17 0)">
        <path d="M-7 0V-30H3V0Z" fill={p.away("#f6e6d0", 0.18)} />
        <path d={p.side(x) > 0 ? "M-7 0V-30H-2V0Z" : "M3 0V-30H-2V0Z"} fill={SHADE} opacity=".11" />
        <path d="M-9-29.500-2-44 5-29.500Z" fill={p.away(snow ? "#f8fbfe" : "#5f8fb8", 0.12)} />
        <path d="M-2-44v-4" stroke={p.away("#6d5a78", 0.1)} strokeWidth="1" strokeLinecap="round" />
        <circle cx="-2" cy="-23.500" r="3.100" fill={p.lit > 0.4 ? "#ffe9a8" : p.t("#fffaf0")} stroke={p.away("#8c5a55", 0.1)} strokeWidth=".8" />
        <path d="M-2-25.300v1.800l1.400.9" fill="none" stroke={p.t("#6b3a4a")} strokeWidth=".7" strokeLinecap="round" />
      </g>
      {inside(rows[1]).map((one) => house(one, 1))}
      {[[-34, 1], [-11, 0.8], [13, 1], [37, 0.85], [-54, 0.9], [57, 1]].filter(([hx]) => Math.abs(hx) <= reach + 4).map(([hx, k]) => {
        const [main, deep] = (p.season === "winter" || p.season === "bare" ? HEDGE : LEAVES)[p.season];
        const ball = [[-4, 0], [-6, -4], [-3, -8.500], [2, -9], [5.500, -5], [4.500, 0]].map(([a, b]) => [hx + a * k, b * k]);
        return <g key={hx}><path d={bumps(ball)} fill={p.away(deep, 0.14)} /><path d={bumps(moved(ball, 0.7, p.side(x + hx), -0.700, hx, -4 * k))} fill={p.away(main, 0.14)} /></g>;
      })}
    </g>
  );
}

const PEAKS = [
  [-92, 34, 36], [-54, 52, 46], [4, 74, 60], [48, 46, 44], [92, 60, 52],
];
/** Mountains with a bright and a dark side. `k`: how much of them there is (0 to 1). */
export function Mountains({ p, x, y, k }) {
  const list = PEAKS.filter((_, i) => k > [0.55, 0.12, 0, 0.3, 0.75][i]);
  const snowline = p.season === "summer" ? 0.2 : p.season === "winter" ? 0.62 : 0.34;
  return (
    <g {...at(x, y)}>
      {list.map(([mx, tall, half], i) => {
        const h = tall * (0.36 + 0.64 * k);
        const w = half * (0.6 + 0.4 * k);
        const side = p.side(x + mx);
        const away = 0.44 - (h / 90) * 0.16;
        const top = [mx, -h];
        const ridge = [[mx + side * -1.500, -h * 0.72], [mx + side * 3, -h * 0.5], [mx - side * 2, -h * 0.26], [mx + side * 4, 6]];
        const cut = (t, jag) => { // the snow's edge, on both sides of the ridge
          const y1 = -h + h * t;
          const half2 = w * t;
          return `M${r(mx)} ${r(-h)}L${r(mx + half2)} ${r(y1)}L${r(mx + half2 * 0.62)} ${r(y1 - h * jag)}L${r(mx + half2 * 0.3)} ${r(y1 + h * jag * 0.9)}L${r(mx)} ${r(y1 - h * jag * 0.5)}L${r(mx - half2 * 0.34)} ${r(y1 + h * jag * 1.100)}L${r(mx - half2 * 0.64)} ${r(y1 - h * jag * 0.8)}L${r(mx - half2)} ${r(y1)}Z`;
        };
        return (
          <g key={i}>
            <path d={`M${r(mx - w)} 6L${top.map(r).join(" ")}L${r(mx + w)} 6Z`} fill={p.away("#9fb0d4", away)} strokeLinejoin="round" />
            <path d={cut(snowline, 0.07)} fill={p.away("#fbfdff", away * 0.5)} />
            <path d={`M${top.map(r).join(" ")}${ridge.map(([a, b]) => `L${r(a)} ${r(b)}`).join("")}H${r(mx - side * w)}Z`} fill={p.away("#5f6fa6", away)} opacity=".42" />
          </g>
        );
      })}
    </g>
  );
}

/** The light on the rock between two shores, or only the rock with the sign on it. */
export const Island = memo(function Island({ p, x, y, s = 1, tower }) {
  const [main, deep, bright] = HEDGE[p.season];
  const side = p.side(x);
  const snow = p.season === "winter";
  return (
    <g {...at(x, y, s)}>
      <path d="M-38 5C-30-1-22-4-12-5.500 4-8 20-6 30-1 34 1 37 3 40 5 24 9.500-22 9.500-38 5Z" fill={p.t("#efdcb4")} {...p.line("#a98d68", 0.9)} />
      <path d="M-29 3C-24-4-14-9.500 0-9.500S25-5 31 3C16 5.500-14 5.500-29 3Z" fill={p.t(snow ? "#eef4f9" : main)} />
      <path d={side > 0 ? "M-29 3C-24-4-14-9.500-4-9.600-10-5-13 0-12 4.300-19 4.300-25 3.700-29 3Z" : "M31 3C25-5 16-9.500 5-9.600 11-5 14 0 13 4.300 20 4.300 27 3.700 31 3Z"} fill={p.t(snow ? "#c9d9e6" : deep)} />
      <path d="M-20 3.800c1.500-3.600 6-4.600 8.500-1.800 2-1.500 5-1 5.500 2.200ZM17 4c.6-3 4.300-3.800 6-1.500 1.700-.8 3.700 0 4 1.200Z" fill={p.t("#a7a0b0")} {...p.line("#6d6478", 0.8)} />
      {tower && (
        <g transform="translate(2 -7)">
          <path d="M6 0V-8h13v8Z" fill={p.t("#fff4df")} {...p.line("#8c5a55", 0.9)} />
          <path d="M4.500-7.500 12.500-13 20.500-7.500Z" fill={p.t("#c23a4e")} {...p.line("#7d1a35", 0.9)} />
          <path d="M11.500-5.500h3v3.500h-3Z" fill={p.lit > 0.4 ? "#ffdc82" : p.t("#8fbdd6")} />
          <path d="M-7.500 1-4.700-37H4.700L7.500 1Z" fill={p.t("#fffaf0")} />
          <path d="M-6.800-8.500H6.800L6-18.500H-6ZM-5.500-26.500H5.500L4.900-34.500H-4.900Z" fill={p.t("#d6304f")} />
          <path d={side > 0 ? "M-7.500 1-4.700-37H-1.500L-2.500 1Z" : "M7.500 1 4.700-37H1.500L2.500 1Z"} fill={SHADE} opacity=".15" />
          <path d="M-7.500 1-4.700-37H4.700L7.500 1Z" fill="none" {...p.line("#7d3a45", 1)} />
          <path d="M-2 1v-4.500c0-3 4-3 4 0V1Z" fill={p.t("#8f1c36")} />
          <path d="M-7-37h14v-2.200h-14Z" fill={p.t("#6d5a78")} {...p.line("#46344f", 0.8)} />
          <path d="M-4.200-39.200v-8.300h8.400v8.300Z" fill={p.lamp ? "#fff0b8" : p.t("#cfe5ee")} {...p.line("#46344f", 0.9)} />
          <path d="M-6-47.300C-4.500-51.500-2-53.500 0-54.500 2-53.500 4.500-51.500 6-47.300Z" fill={p.t("#8f1c36")} {...p.line("#571024", 0.9)} />
          <path d="M0-54.500v-3.500" {...p.line("#571024", 1)} />
        </g>
      )}
      {snow && <path d="M-26 .5C-20-6-12-9.500 0-9.700S24-6 29 .8C20-3 12-1.500 4-3S-14-2-26 .5Z" fill={p.t("#ffffff", 0.36)} />}
      {!snow && <path d="M-24-1l-1-3.500M-22.500-1.500l.7-4M24-.8l-.7-3.500M25.500-.5l1.600-3" stroke={p.t(bright)} strokeWidth="1.200" strokeLinecap="round" />}
    </g>
  );
});

// ---------- near them ----------

/** The iron arm on a lamp's post and the hook at its end, up beside the lantern: from the post's foot. `arm`: -1 left, 1 right. */
const armAt = (tall) => [-16.500, -(tall + 5)];
export const hookOf = ({ x, y, tall, arm }) => [x - arm * armAt(tall)[0], y + armAt(tall)[1]];
/** A lamp by the way. Lit, it draws a pool of light on the ground (the scene lays its glow over it). `arm`: something hangs from it. */
export function Lamp({ p, x, y, s = 1, tall = 56, arm = 0 }) {
  const on = p.lamp;
  const snow = p.season === "winter";
  const id = useId().replace(/[^a-z0-9]/gi, "");
  return (
    <g {...at(x, y, s)}>
      {on && (
        <>
          {/* Its light: brightest under the glass, gone at the edges, a pool where it meets the ground. */}
          <defs>
            <linearGradient id={`${id}l`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={-tall} y2="4"><stop offset="0" stopColor="#ffe6a8" stopOpacity=".95" /><stop offset="1" stopColor="#ffdc90" stopOpacity=".25" /></linearGradient>
            <radialGradient id={`${id}p`}><stop offset="0" stopColor="#fff0bd" stopOpacity=".95" /><stop offset=".5" stopColor="#ffe09a" stopOpacity=".6" /><stop offset="1" stopColor="#ffd37c" stopOpacity="0" /></radialGradient>
          </defs>
          {[[4.500, 25, 0.8], [3.500, 18, 0.9], [2.500, 11, 1]].map(([a, b, k]) => <path key={b} d={`M${-a}-${tall}L${-b} 3C${-b * 0.5} ${4 + b * 0.14} ${b * 0.5} ${4 + b * 0.14} ${b} 3L${a}-${tall}Z`} fill={`url(#${id}l)`} opacity={r(p.lit * 14 * k) / 100} />)}
          <ellipse cx="0" cy="3" rx="36" ry="8.500" fill={`url(#${id}p)`} opacity={r(2.500 + p.lit * 5) / 10} />
        </>
      )}
      <path d="M-5.500 1.500C-5-3.500-2.200-3.500-1.700-8H1.700C2.200-3.500 5-3.500 5.500 1.500Z" fill={p.t("#6d5a78")} {...p.ink1} />
      <path d={`M0-7V-${tall}`} {...p.ink1} strokeWidth="4.200" />
      <path d={`M0-7V-${tall}`} stroke={p.t("#7d6988")} strokeWidth="1.800" strokeLinecap="round" />
      <path d={`${tall > 45 ? "M-3-24h6" : ""}M-3.500-${tall - 6}h7`} {...p.ink1} strokeWidth="2.200" />
      {arm !== 0 && (
        <g transform={`translate(0 ${-tall})${arm > 0 ? " scale(-1 1)" : ""}`} fill="none">
          <path d="M-1.700 21C-10 20.500-16.500 13-16.500-2" {...p.ink1} strokeWidth="3" />
          <path d="M-1.700 12.500C-5.500 13.800-8.800 12.600-8.800 10S-5.800 7.600-5.700 9.800" {...p.ink1} strokeWidth="1.600" />
          <path d="M-1.700 21C-10 20.500-16.500 13-16.500-2" stroke={p.t("#7d6988")} strokeWidth="1.100" strokeLinecap="round" />
          <circle cx="-16.500" cy="-5" r="2.500" {...p.ink1} strokeWidth="1.700" />
        </g>
      )}
      <g transform={`translate(0 ${56 - tall})`}>
        {on && <><circle cx="0" cy="-63" r="17" fill="#ffe09a" opacity={r(p.lit * 15) / 100} /><circle cx="0" cy="-63" r="11.500" fill="#ffe7ac" opacity={r(p.lit * 22) / 100} /></>}
        <path d="M-5-56-6.800-69H6.800L5-56Z" fill={on ? "#ffeeb4" : p.t("#fff8e4")} {...p.ink1} />
        {on ? <path d="M-2.200-58.500-2.600-65.500H2.600L2.200-58.500Z" fill="#fffbe6" /> : <path d="M-2.800-59-3.500-66" stroke="#fff" strokeWidth="1.500" strokeLinecap="round" opacity=".8" />}
        <path d="M-8.800-69C-5.500-72-3-74.500 0-77 3-74.500 5.500-72 8.800-69Z" fill={p.t("#6d5a78")} {...p.ink1} />
        {snow && <path d="M-8.500-69.500C-5.500-72.500-3-75 0-77.500 3-75 5.500-72.500 8.500-69.500 5-70.500 3-68.500 0-69.800S-5-70.500-8.500-69.500Z" fill={p.t("#ffffff", 0.36)} />}
      </g>
    </g>
  );
}

/** How high one sits: the top of a seat, above the ground. */
export const SEAT = 14;
export function Bench({ p, x, y, wide }) {
  const w = wide / 2;
  const snow = p.season === "winter";
  const wood = p.t("#d19a63");
  return (
    <g {...at(x, y)}>
      {/* Where its four feet stand it's darkest. */}
      <path d={[-w + 5, w - 5].map((leg) => `M${leg - 6} 1.500a6 1.900 0 1 0 12 0a6 1.900 0 1 0-12 0Z`).join("")} fill="#2a1840" opacity=".26" />
      <path d={`M${-w + 7} .5L${-w + 5}-29M${w - 7} .5L${w - 5}-29`} {...p.ink1} strokeWidth="3.300" />
      <path d={`M${-w}-33Q0-35.200 ${w}-33V-28.200Q0-30.400 ${-w}-28.200ZM${-w}-25.800Q0-28 ${w}-25.800V-21Q0-23.200 ${-w}-21Z`} fill={wood} {...p.ink1} strokeWidth="1.300" />
      <path d={`M${-w + 3}-32Q0-34 ${w - 3}-32M${-w + 3}-24.800Q0-26.800 ${w - 3}-24.800`} fill="none" stroke={p.t("#eec390")} strokeWidth="1.200" strokeLinecap="round" />
      {snow && <path d={`M${-w}-33.600Q${-w * 0.8}-36.800 ${-w * 0.5}-36.300T0-37.200 ${w * 0.55}-36.400 ${w}-33.600Q0-35.800 ${-w}-33.600Z`} fill={p.t("#ffffff", 0.36)} />}
      <path d={`M${-w + 5} 1V-10M${w - 5} 1V-10`} {...p.ink1} strokeWidth="3.300" />
      <path d={`M${-w - 2} ${-SEAT - 0.5}H${w + 2}V${-SEAT + 4.500}H${-w - 2}Z`} fill={p.t("#e6b680")} {...p.ink1} strokeWidth="1.300" />
      <path d={`M${-w} ${-SEAT + 0.8}H${w}`} stroke={p.t("#f6d5a6")} strokeWidth="1.200" strokeLinecap="round" />
    </g>
  );
}
export function Log({ p, x, y, wide }) {
  const w = wide / 2;
  const snow = p.season === "winter";
  return (
    <g {...at(x, y)}>
      <path d={`M${-w + 3} ${-SEAT + 0.500}C${-w * 0.3} ${-SEAT - 0.800} ${w * 0.4} ${-SEAT + 0.900} ${w - 3} ${-SEAT + 0.300}C${w + 5} ${-SEAT + 0.800} ${w + 5} .6 ${w - 3} 1H${-w + 3}C${-w - 5} 1 ${-w - 5} ${-SEAT + 0.500} ${-w + 3} ${-SEAT + 0.500}Z`} fill={p.t("#a9764f")} {...p.ink1} />
      <path d={`M${-w + 13} ${-SEAT + 2.600}H${w * 0.2}M${w * 0.45} ${-SEAT + 2.500}h${w * 0.35}`} stroke={p.t("#cf9d70")} strokeWidth="1.500" strokeLinecap="round" />
      <path d={`M${-w + 14}-4H${-2}M${w * 0.25}-7h${w * 0.4}M${w * 0.1}-2.600h${w * 0.3}`} stroke={p.t("#7f5136")} strokeWidth="1.400" strokeLinecap="round" />
      <ellipse cx={-w + 3} cy={-SEAT / 2 + 0.700} rx="5.600" ry={SEAT / 2} fill={p.t("#f0cfa4")} {...p.ink1} />
      <ellipse cx={-w + 3} cy={-SEAT / 2 + 0.700} rx="2.800" ry="3.700" fill="none" stroke={p.t("#b98a5e")} strokeWidth="1" />
      <path d={`M${w - 9} ${-SEAT + 0.800}C${w - 9} ${-SEAT - 4} ${w - 6} ${-SEAT - 5} ${w - 4} ${-SEAT - 6.500}`} fill="none" {...p.ink1} strokeWidth="2" />
      {p.season === "spring" || p.season === "summer" ? <path d={`M${w - 4} ${-SEAT - 6.500}c-3-3.500.5-6 1.500-5.500 1.600.8 1.500 4-1.500 5.500Z`} fill={p.t("#7fb574")} {...p.ink1} strokeWidth="1" /> : null}
      {snow && <path d={`M${-w + 7} ${-SEAT + 0.300}C${-w * 0.4} ${-SEAT - 2.600} ${-w * 0.1} ${-SEAT - 1.500} ${w * 0.2} ${-SEAT - 2.300}S${w * 0.7} ${-SEAT - 1.800} ${w - 4} ${-SEAT + 0.300}Z`} fill={p.t("#ffffff", 0.36)} />}
    </g>
  );
}

const short = (words) => (words.length > 16 ? `${words.slice(0, 15).trimEnd()}…` : words);
export const boardOf = (words) => Math.max(46, short(words).length * 6.5 + 20);
/** Where they'll meet, on a board: on its own post, or `hung` from two chains (each [x, y] where it's looped round a bough). */
export function Sign({ p, words, x, y, s = 1, hung = false, high = 46 }) {
  const text = short(words);
  const w = boardOf(words) / 2;
  const snow = p.season === "winter";
  const face = tone("#fff3dc", 1 - p.lit, 0.2);
  const letters = <text x="0" y="3.800" textAnchor="middle" fill={p.ink} className="apart__words">{text}</text>;
  if (hung) {
    const eye = Math.min(w - 5, Math.abs(hung[1][0] - x) / s);
    const [left, right] = hung.map(([cx, cy]) => [(cx - x) / s, (cy - y) / s]);
    const links = `M${r(left[0])} ${r(left[1])}L${r(-eye)}-7M${r(right[0])} ${r(right[1])}L${r(eye)}-7`;
    return (
      <g {...at(x, y, s)}>
        <path d={[left, right].map(([cx, cy]) => `M${r(cx - 2.400)} ${r(cy + 2.600)}C${r(cx - 3)} ${r(cy - 3.800)} ${r(cx + 3)} ${r(cy - 3.800)} ${r(cx + 2.400)} ${r(cy + 2.600)}`).join("")} fill="none" {...p.ink1} strokeWidth="1.500" />
        <path d={links} fill="none" {...p.ink1} strokeWidth="2.300" />
        <path d={links} fill="none" stroke={p.t("#d9c3a4")} strokeWidth="1.200" strokeDasharray="1.700 1.700" />
        <path d={`M${-w}-9H${w}C${w + 2.500}-9 ${w + 2.500} 9 ${w} 9H${-w}C${-w - 2.500} 9 ${-w - 2.500}-9 ${-w}-9Z`} fill={face} {...p.ink1} />
        <path d={`M${-w + 4} 6.200H${w - 4}`} stroke={p.t("#e2c6a0")} strokeWidth="1.300" strokeLinecap="round" />
        <path d={`M${r(-eye)}-6.600h.01M${r(eye)}-6.600h.01`} {...p.ink1} strokeWidth="2.800" />
        {letters}
        {snow && <path d={`M${-w}-9.500C${-w * 0.6}-12 ${-w * 0.2}-11 ${w * 0.2}-11.800S${w * 0.8}-11 ${w}-9.500Z`} fill={p.t("#ffffff", 0.36)} />}
      </g>
    );
  }
  return (
    <g {...at(x, y, s)}>
      <path d={`M-2.300 1.500V-${high + 14}h4.600V1.500Z`} fill={p.t("#b07d4f")} {...p.ink1} />
      <path d={`M-.9-2V-${high - 11}`} stroke={p.t("#d3a271")} strokeWidth="1.100" strokeLinecap="round" />
      <g transform={`translate(0 ${-high})`}>
        <path d={`M${-w}-9H${w - 3}L${w + 6} 0 ${w - 3} 9H${-w}C${-w - 2.500} 9 ${-w - 2.500}-9 ${-w}-9Z`} fill={face} {...p.ink1} />
        <path d={`M${-w + 4} 6.200H${w - 6}`} stroke={p.t("#e2c6a0")} strokeWidth="1.300" strokeLinecap="round" />
        {letters}
        {snow && <path d={`M${-w}-9.500C${-w * 0.6}-12 ${-w * 0.2}-11 ${w * 0.2}-11.800S${w * 0.75}-11 ${w - 3}-9.500Z`} fill={p.t("#ffffff", 0.36)} />}
      </g>
      <path d={`M-2.300-${high + 14}C-2-${high + 16.5} 2-${high + 16.5} 2.300-${high + 14}Z`} fill={p.t(snow ? "#ffffff" : "#b07d4f")} {...p.ink1} />
      {!snow && <path d="M-7 1.500l-1.500-4.500M-5 1.500l.3-5.500M5.500 1.500l1-5M7.500 1.500l2-3.500" stroke={p.g(LAND[p.season].deep)} strokeWidth="1.400" strokeLinecap="round" />}
    </g>
  );
}

export const Fence = ({ p, x, y, n, s = 1 }) => (
  <g {...at(x, y, s)}>
    <path d={`M-3-9.500H${(n - 1) * 8.500 + 3}M-3-4.500H${(n - 1) * 8.500 + 3}`} stroke={p.t("#8c6a6a")} strokeWidth="2.400" strokeLinecap="round" />
    <path d={`M-3-9.500H${(n - 1) * 8.500 + 3}M-3-4.500H${(n - 1) * 8.500 + 3}`} stroke={p.t("#fffaf2")} strokeWidth="1.100" strokeLinecap="round" />
    {Array.from({ length: n }, (_, i) => (
      <path key={i} d={`M${i * 8.500 - 2} 1v-12l2-2.800 2 2.800v12Z`} fill={p.t("#fffaf2")} {...p.line("#8c6a6a", 0.8)} />
    ))}
  </g>
);
export const Post = ({ p, x, y, s = 1, flip = false }) => (
  <g {...at(x, y, s, flip)}>
    <path d="M0 1V-15" {...p.line("#4a3040", 2.900)} />
    <path d="M0 1V-15" stroke={p.t("#a8734a")} strokeWidth="1.300" strokeLinecap="round" />
    <path d="M-7-14V-19.500C-7-25 1-25 1-19.500V-14Z" fill={p.t("#5f7fb8")} {...p.line("#33456e")} />
    <path d="M-3-24H7C12-24 12-19.500 12-19.500V-14H1V-19.500C1-22-.7-24-3-24Z" fill={p.t("#7f9ed0")} {...p.line("#33456e")} />
    <path d="M8.500-20v-7.500h4.500v3h-4.500" fill={p.t("#d6304f")} {...p.line("#7d1a35", 0.8)} />
  </g>
);

/** The crown of the old tree in their one garden: a layer of its own, so the wind can move it. */
export const Crown = memo(function Crown({ tree, side, sun, foot, wind }) {
  const p = brush({ light: side.light, cast: side.cast, sun, season: side.ground, foot });
  return (
    <svg className="apart__crown" viewBox="-60 -90 120 90" style={{ left: `${((tree.x - 60 * tree.s) / 370) * 100}%`, top: `${((tree.y - 90 * tree.s) / 240) * 100}%`, width: `${((120 * tree.s) / 370) * 100}%`, "--wind": wind }} aria-hidden="true">
      <Oak p={p} x={0} y={0} rise={tree.rise} part="crown" />
    </svg>
  );
});
