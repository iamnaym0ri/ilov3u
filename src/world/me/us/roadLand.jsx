// The land on the whole road (ThreadSheet.jsx), one hill for every place: its top, the piece of the road on it, what stands
// beside it (round 5: no two alike within eighteen hills), and the colour of the ground on that very day, so the seasons
// go over into each other as slowly as they do outside. Everything is drawn in a box 390 wide.
import { memo } from "react";
import { AppleTree, Bale, Barn, Birch, Drift, Hives, Mill, Mushrooms, Reeds, Scarecrow, Sails, Sheep, TallFir, Well, Willow, Woodpile, sized } from "./country.jsx";
import { Bench, BigTree, Bush, Cottage, Fence, FirTree, House, Lamp, OfTheSeason, Tent, at, groundsOf, r } from "./road.jsx";
import { between, groundOf } from "./sky.js";

export const WIDE = 390;

// ---------- the lines ----------

/** The top of a hill: a soft wave, each with its own swing; the higher ones lean to one side. */
const crest = (i) => {
  const [a, b, lean] = [4.2 + ((i * 5) % 4) * 1.3, 1.2 + ((i * 3) % 3) * 0.7, (((i * 7) % 5) - 2) * 1.7];
  return (x) => Math.sin(x / (58 + ((i * 11) % 4) * 9) + i * 2.1) * a + Math.sin(x / 27 + i * 1.3) * b + (x / WIDE - 0.5) * lean;
};
export const hill = (i, foot) => {
  const y = crest(i);
  let d = `M-2 ${r(y(-2))}`;
  for (let x = 28; x <= WIDE + 30; x += 30) d += `Q${x - 15} ${r(2 * y(x - 15) - (y(x - 30) + y(x)) / 2)} ${x} ${r(y(x))}`;
  return foot == null ? d : `${d}V${foot}H-2Z`;
};
/** Where the road is on hill `i` (`row`: it, with `nth`), from one side to the other, never quite the same bend twice. */
export const sideOf = ({ nth, kept }) => {
  const out = kept?.length ? 0 : ((nth * 5) % 4) * 5; // (a photo needs its room)
  return nth % 2 ? 276 + out : 114 - out;
};
/** How tall the hill is. */
export const tallOf = ({ nth, fold, big }) => (fold ? 142 : big ? 138 + ((nth * 5) % 3) * 7 : 100 + ((nth * 3) % 4) * 6);

/**
 * The road by one place, all the way from the place above it to the one below: each hill draws the whole of both bends and
 * shows only what lies on it, so the road goes on over the edge without a seam. `before`, `after`: { x, h, low } of those
 * two; `low`: so far it goes straight down first (out of a tunnel).
 */
export function wayOf(x, h, low, before, after) {
  const [y, up, down] = [h / 2, -before.h / 2, h + after.h / 2];
  return `M${before.x} ${r(up)}v${before.low}${bend(before.x, up + before.low, x, y)}v${low}${bend(x, y + low, after.x, down)}`;
}
export const lowOf = (row) => (row?.fold ? 46 : 0);
/** From one place to the next. Two on the same side: the road still swings out between them. */
function bend(x0, y0, x1, y1) {
  if (Math.abs(x1 - x0) > 60) {
    const a = (y1 - y0) * 0.56;
    return `C${x0} ${r(y0 + a)} ${x1} ${r(y1 - a)} ${x1} ${r(y1)}`;
  }
  const mid = (x0 + x1) / 2;
  const [mx, my, a] = [r(mid + (mid > WIDE / 2 ? -62 : 62)), (y0 + y1) / 2, (y1 - y0) * 0.27];
  return `C${x0} ${r(y0 + a)} ${mx} ${r(my - a)} ${mx} ${r(my)}C${mx} ${r(my + a)} ${x1} ${r(y1 - a)} ${x1} ${r(y1)}`;
}
/** The road over the brow of the first hill, up to where they are now: it gets narrower as it goes away. */
export function brow(x, h, from) {
  const y = h / 2;
  const [y0, a] = [-13, (y + 13) * 0.56];
  const spot = (t) => {
    const u = 1 - t;
    const mix = (p, q, s, e) => u * u * u * p + 3 * u * u * t * q + 3 * u * t * t * s + t * t * t * e;
    return [mix(from, from, x, x), mix(y0, y0 + a, y - a, y)];
  };
  const wide = (t) => 6 + 8.500 * t ** 0.8;
  const [left, right, mid] = [[], [], []];
  for (let i = 0; i <= 22; i += 1) {
    const t = i / 22;
    const [px, py] = spot(t);
    const [qx, qy] = spot(Math.min(1, t + 0.02));
    const [sx, sy] = spot(Math.max(0, t - 0.02));
    const l = Math.hypot(qx - sx, qy - sy) || 1;
    const [nx, ny] = [((qy - sy) / l) * wide(t), (-(qx - sx) / l) * wide(t)];
    left.push([px + nx, py + ny]);
    right.push([px - nx, py - ny]);
    mid.push([px, py]);
  }
  const line = (points) => points.map(([px, py], i) => `${i ? "L" : "M"}${r(px)} ${r(py)}`).join("");
  return { land: `${line(left)}${line(right.reverse()).replace("M", "L")}Z`, mid: line(mid) };
}
/** A few stones on the road. */
export const Stones = ({ way, colour }) => (
  <g fill="none" stroke={colour} strokeLinecap="round">
    <path d={way} strokeWidth="3.200" strokeDasharray=".1 27" transform="translate(-7 2)" />
    <path d={way} strokeWidth="2.600" strokeDasharray=".1 37" strokeDashoffset="-12" transform="translate(8 5)" />
  </g>
);

// ---------- the ground of that day ----------

const DAY = 86_400_000;
const CHANGE = 26; // so many days before and after a new season the ground is some of both
/** What lies on the ground at `moment`, there: { season, other, some }: `some` (0 to a half) of the season next to it. */
export function groundOn(place, moment) {
  const season = groundOf(place, moment);
  for (const way of [-1, 1]) {
    const other = groundOf(place, moment + way * CHANGE * DAY);
    if (other === season) continue;
    let [a, b] = [0, CHANGE]; // still this season; already the other
    while (b - a > 1) {
      const mid = (a + b) >> 1;
      if (groundOf(place, moment + way * mid * DAY) === season) a = mid;
      else b = mid;
    }
    return { season, other, some: 0.5 * (1 - a / CHANGE) };
  }
  return { season, other: season, some: 0 };
}
/** Its colour in the light of now; every second hill a little lighter. */
export function colourOf({ season, other, some }, i, light, p) {
  const one = (name) => {
    const [, middle, near] = groundsOf(name, light, p);
    return between(middle, near, i % 2 ? 0.04 : 0.46);
  };
  return some > 0.02 ? between(one(season), one(other), some) : one(season);
}

// ---------- what stands beside the road ----------

const Puddle = ({ p, season, x, y }) => (
  <>
    <ellipse cx={x} cy={y} rx="21" ry="5.500" fill={p.t(season === "winter" ? "#d3e6f1" : "#86c5df")} stroke={p.t(season === "winter" ? "#f8fbfe" : "#e6d3a4")} strokeWidth="2" />
    <path d={`M${x - 9} ${y - 1}h8M${x + 1} ${y + 2}h7`} stroke={p.t("#eef9fd")} strokeWidth="1.400" strokeLinecap="round" />
  </>
);
const Flock = ({ p, x, y, s = 0.6, flip }) => (
  <g transform={`translate(${r(x)} ${r(y)}) scale(${flip ? -s : s} ${s}) translate(-22 -32)`}>
    <Sheep p={p} />
  </g>
);
/** On the free side of the road, from the edge of the page to 74 from it. */
const SETS = [
  ({ all, at: a, y }) => <><AppleTree {...all} n={6} x={a(38)} y={y} s={0.68} /><Drift {...all} x={a(38) - 34} y={y + 12} w={30} seed={2} /></>,
  ({ all, at: a, y }) => <><TallFir {...all} dark x={a(24)} y={y - 7} s={0.5} /><TallFir {...all} x={a(50)} y={y + 4} s={0.58} /><Mushrooms {...all} x={a(20)} y={y + 9} s={0.62} /></>,
  ({ all, at: a, y }) => <><House {...all} kind="red" x={a(40)} y={y} s={0.68} /><Bush {...all} x={a(12)} y={y + 6} s={0.5} /></>,
  ({ all, at: a, y }) => <><Bale {...all} x={a(24)} y={y - 5} s={0.78} /><Bale {...all} x={a(50)} y={y + 4} s={0.92} /></>,
  ({ all, at: a, y }) => <><Birch {...all} x={a(24)} y={y - 6} s={0.52} /><Birch {...all} x={a(50)} y={y + 3} s={0.6} flip /></>,
  ({ all, at: a, y }) => <><Well {...all} x={a(38)} y={y + 2} s={0.86} /><Drift {...all} x={a(38) - 36} y={y + 14} w={34} seed={5} /></>,
  ({ all, p, at: a, y }) => <><Cottage p={p} x={a(22)} y={y - 7} s={1.24} roof="#d98a3f" /><Cottage p={p} x={a(53)} y={y + 4} s={1.1} roof="#5f8fb8" /><Bush {...all} x={a(24)} y={y + 9} s={0.46} /></>,
  ({ all, p, at: a, y }) => <><Willow {...all} x={a(30)} y={y - 5} s={0.52} /><Puddle {...all} x={a(48)} y={y + 9} /><Reeds {...all} x={a(66)} y={y + 9} s={0.5} /></>,
  ({ all, p, at: a, y }) => <><Scarecrow p={p} x={a(28)} y={y} s={0.76} /><OfTheSeason {...all} x={a(56)} y={y + 6} s={0.66} /></>,
  ({ all, p, at: a, y }) => <><TallFir {...all} x={a(18)} y={y - 7} s={0.5} /><Tent p={p} x={a(48)} y={y + 4} s={0.6} /></>,
  ({ all, at: a, y }) => <><BigTree {...all} x={a(34)} y={y} s={0.74} /><Bush {...all} x={a(64)} y={y + 8} s={0.54} /></>,
  ({ p, season, at: a, y }) => <><Mill p={p} season={season} x={a(38)} y={y + 4} s={0.66} /><g transform={`translate(${r(a(38) - 32 * 0.66)} ${r(y + 4 - 94 * 0.66)}) scale(.66)`}><Sails p={p} /></g></>,
  ({ all, p, at: a, y }) => <><Lamp p={p} x={a(20)} y={y} s={0.8} /><Bench p={p} x={a(49)} y={y + 4} s={0.7} /></>,
  ({ all, p, at: a, y }) => <><Flock p={p} x={a(24)} y={y - 2} s={0.5} /><Flock p={p} x={a(50)} y={y + 9} s={0.6} flip /><Drift {...all} x={a(38) - 30} y={y + 18} w={36} seed={7} /></>,
  ({ all, at: a, y }) => <><House {...all} kind="lavender" x={a(38)} y={y + 1} s={0.66} /></>,
  ({ all, at: a, y }) => <><Hives {...all} x={a(38)} y={y} s={0.8} /><Drift {...all} x={a(38) - 32} y={y + 15} w={42} seed={3} /></>,
  ({ p, season, at: a, y }) => <><Barn p={p} season={season} x={a(38)} y={y + 3} s={0.7} /></>,
  ({ all, at: a, y }) => <><FirTree {...all} x={a(20)} y={y - 4} s={0.86} /><Woodpile {...all} x={a(50)} y={y + 5} s={0.6} /></>,
];
export const Scenery = memo(function Scenery({ p, season, nth, y, right }) {
  const Set = SETS[(nth * 7 + 10) % SETS.length];
  const q = sized(p, 0.7, 1);
  return <Set p={q} season={season} all={{ p: q, season }} at={(x) => (right ? WIDE - x : x)} y={y} />;
});

/** Something small on the side of the words, at the hill's foot. */
const SMALL = [
  ({ all, x, y, s }) => <Drift {...all} x={x - 24} y={y} w={50} seed={s} />,
  ({ all, x, y }) => <><Bush {...all} x={x} y={y} s={0.5} /><Drift {...all} x={x + 12} y={y + 2} w={24} seed={4} /></>,
  ({ p, x, y }) => <g transform={`translate(${r(x - 14)} ${r(y + 1)}) scale(.82)`}><Fence p={p} x={0} y={0} n={4} /></g>,
  ({ all, x, y }) => <Mushrooms {...all} x={x} y={y} s={0.6} />,
  ({ p, x, y }) => <path d={`M${x - 9} ${y}C${x - 11} ${y - 7} ${x + 1} ${y - 9} ${x + 2} ${y - 2} ${x + 3} ${y - 6} ${x + 11} ${y - 5} ${x + 11} ${y}Z`} fill={p.t("#cfc6d1")} {...p.thin} />,
  ({ all, x, y, s }) => <Drift {...all} x={x - 34} y={y} w={66} seed={s + 1} many={0.8} />,
  ({ all, x, y }) => <Puddle {...all} x={x} y={y - 2} />,
];
export const Small = memo(function Small({ p, season, nth, x, y }) {
  const One = SMALL[(nth * 3 + 1) % SMALL.length];
  const q = sized(p, 0.62, 1);
  return <One p={q} season={season} all={{ p: q, season }} x={x} y={y} s={nth} />;
});

/** The little yard a place stands in, and the few steps to it from the road. `far`: how far beside the road it is. */
export const Yard = ({ x, y, dir, far, big, colour, edge }) => {
  const [rx, ry] = big ? [43, 9] : [23, 5.4];
  const cx = x + dir * far;
  const path = `M${x} ${y - 12}C${x + dir * 12} ${y - 6} ${r(x + dir * far * 0.5)} ${y} ${r(cx - dir * rx * 0.4)} ${y}`;
  const w = big ? 13 : 9;
  return (
    <>
      <g fill="none" stroke={edge} strokeLinecap="round">
        <path d={path} strokeWidth={w + 3.6} />
        <ellipse cx={cx} cy={y} rx={rx} ry={ry} strokeWidth="3.6" />
      </g>
      <path d={path} fill="none" stroke={colour} strokeWidth={w} strokeLinecap="round" />
      <ellipse cx={cx} cy={y} rx={rx} ry={ry} fill={colour} />
    </>
  );
};

/** Where a long stretch is folded away: the road goes into a wooded hill and comes out behind it. */
export const Tunnel = ({ p, season, colour, top, x, y }) => {
  const all = { p: sized(p, 0.66, 1), season };
  const mound = "M-94 25C-84 12-78 2-68-14-52-39-26-52 2-51 32-51 48-36 62-15 72 1 82 14 95 25";
  return (
    <g {...at(x, y)}>
      <TallFir {...all} dark x={-32} y={-36} s={0.42} />
      <TallFir {...all} x={34} y={-38} s={0.36} />
      <path d={`${mound}Z`} fill={colour} />
      <path d="M-68-14C-52-39-26-52 2-51 32-51 48-36 62-15" fill="none" {...p.line} strokeWidth="2.200" />
      <path d="M-86 16C-80 8-74-4-68-14M62-15C68-6 76 8 85 17" fill="none" {...p.line} strokeWidth="2" opacity=".55" />
      <path d="M-56-20C-44-36-24-45-4-46" fill="none" stroke={top} strokeWidth="3" strokeLinecap="round" opacity=".7" />
      <TallFir {...all} x={-54} y={-3} s={0.5} />
      <BigTree {...all} x={50} y={0} s={0.42} />
      <Bush {...all} x={-34} y={8} s={0.5} />
      <Drift {...all} x={26} y={14} w={26} seed={4} />
      {/* The arch, its stones, the dark in it with the road going in. */}
      <path d="M-22 26V1C-22-26 22-26 22 1V26Z" fill={p.t("#d9cdd8")} {...p.line} />
      <path d="M-22 10h7M-21-4l7 2M-14-16l5 5.500M0-20v7M14-16l-5 5.500M21-4l-7 2M22 10h-7" fill="none" stroke={p.ink} strokeWidth="1.500" strokeLinecap="round" opacity=".6" />
      <path d="M-14.500 26V2C-14.500-17 14.500-17 14.500 2V26Z" fill={p.t("#46304a")} {...p.line} strokeWidth="1.500" />
      <path d="M-13.500 26-6.500 2H6.500L13.500 26Z" fill={p.t(season === "winter" ? "#cfd9e4" : "#c9ae86")} />
      <path d="M-13.500 26-6.500 2H6.500L13.500 26Z" fill={p.t("#46304a")} opacity=".34" />
      <path d="M-3 4C-1.500-4 1.500-4 3 4Z" fill={p.t("#ffe9b8")} opacity=".9" />
    </g>
  );
};
