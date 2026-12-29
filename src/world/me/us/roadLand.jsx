// The land on the whole road (roadHill.jsx), one hill for every place (round 5; round 6: each season has its own ground, trees
// and fields, day and night, and something of it lives). Everything is drawn in a box 390 wide. The sets are drawn for the
// left edge of the page; `a(x)` turns them over when the road is on the right. Lines: roadWay.js. Colours: roadLight.js.
import { memo } from "react";
import { AppleTree, Bale, Barn, Basket, Birch, Church, Drift, Hives, Ladder, Mill, Mushrooms, Owl, Reeds, Scarecrow, Sheep, TallFir, Well, Willow, Woodpile, sized } from "./country.jsx";
import { Bench, BigTree, Bush, Cottage, Fence, FirTree, Foot, House, Lamp, Logs, OfTheSeason, Tent, at, r } from "./road.jsx";
import { Bees, Birds, Boat, Bunny, Butterflies, Cat, Ducks, Flame, Fox, Glow, Grazing, Heart, Hedgehog, Hopper, Kite, Sails, Smoke, Swing } from "./roadLife.jsx";
import { WIDE, crestOf } from "./roadWay.js";
import { between } from "./sky.js";

const dots = (list) => list.map(([x, y]) => `M${r(x)} ${r(y)}h.01`).join("");
const rand = (i, seed) => (((Math.sin(i * 127.1 + seed * 311.7) * 43758.5453) % 1) + 1) % 1;

/** A few stones on the road. */
export const Stones = ({ way, colour }) => (
  <g fill="none" stroke={colour} strokeLinecap="round">
    <path d={way} strokeWidth="3.200" strokeDasharray=".1 27" transform="translate(-7 2)" />
    <path d={way} strokeWidth="2.600" strokeDasharray=".1 37" strokeDashoffset="-12" transform="translate(8 5)" />
  </g>
);
/** The thread, tied where they stopped. */
export const Bow = ({ x, y, s = 1, p, colour }) => (
  <g {...at(x, y, s)}>
    <path d="M-1 1C-5 6-8 8-11 12M1 1C4 6 8 7 10 12" fill="none" stroke={p.ink} strokeWidth="4.400" strokeLinecap="round" />
    <path d="M-1 1C-5 6-8 8-11 12M1 1C4 6 8 7 10 12" fill="none" stroke={colour} strokeWidth="2.300" strokeLinecap="round" />
    <path d="M0 0C-4-8-14-10-14-3-14 4-5 4 0 0ZM0 0C4-8 14-10 14-3 14 4 5 4 0 0Z" fill={colour} stroke={p.ink} strokeWidth="1.400" strokeLinejoin="round" />
    <path d="M-10-4C-8-5-6-4-4-2.500M10-4C8-5 6-4 4-2.500" fill="none" stroke="#fff" strokeWidth="1.200" strokeLinecap="round" opacity=".55" />
    <path d="M-2.600-2C-1-3.200 1-3.200 2.600-2 3.200-.6 3.200 1 2.600 2.400 1 3.400-1 3.400-2.600 2.400-3.200 1-3.200-.6-2.600-2Z" fill={colour} stroke={p.ink} strokeWidth="1.300" />
  </g>
);

// ---------- far off, on the edge of the hill ----------

const FAR = {
  round: ([a, b, c]) => <><path d="M-1.600 1-1-13H1L1.600 1Z" fill={c} /><path d="M-14-11C-21-14-19-24-13-25-13-35-2-38 3-32 11-36 19-28 15-21 20-16 14-9 8-11 3-7-6-7-14-11Z" fill={a} /><path d="M-11-23C-10-31-1-34 3-28 0-30-7-29-11-23ZM4-24C8-30 15-27 13-21 11-25 7-25 4-24Z" fill={b} /></>,
  tall: ([a, b, c]) => <><path d="M-1.200 1V-8H1.200V1Z" fill={c} /><path d="M-6-6C-10-20-5-38 0-46 5-38 10-20 6-6 3-3.500-3-3.500-6-6Z" fill={a} /><path d="M-4-12C-6-22-3-33 0-40 0-30-2-20-4-12Z" fill={b} /></>,
  fir: ([a, b, c]) => <><path d="M-1.500 1V-6H1.500V1Z" fill={c} /><path d="M0-44C3-38 6-34 9-31L5-31C8-25 11-21 15-17L9-17C12-12 15-9 18-6 10-3-10-3-18-6-15-9-12-12-9-17L-15-17C-11-21-8-25-5-31L-9-31C-6-34-3-38 0-44Z" fill={a} /><path d="M0-44C3-38 6-34 9-31 5-32 3-30 0-32S-6-31-9-31C-6-34-3-38 0-44ZM-8-23C-4-19-1-22 2-20S9-21 11-21L15-17C10-16 7-19 3-17S-5-16-9-18-13-16-15-17Z" fill={b} /></>,
  bare: ([a]) => <path d="M0 1C-.5-8 0-14 0-19M0-19C-4-24-8-26-9-33M0-19C3-25 7-27 8-35M-5-25C-8-26-11-27-13-26M4-26C8-26 10-28 12-29M0-19C0-26-1-30 1-37" fill="none" stroke={a} strokeWidth="2.200" strokeLinecap="round" />,
};
// By season: which, and their colours by day: the crown, its light, the trunk.
const WOODS = {
  spring: [["round", "#ffb7ca", "#ffe3ea", "#a57b62"], ["round", "#f59bb6", "#ffd0dc", "#a57b62"], ["tall", "#a8d67f", "#cdeba0", "#a57b62"], ["round", "#ffd5df", "#ffffff", "#a57b62"]],
  summer: [["round", "#4fa763", "#7cca78", "#8a6248"], ["tall", "#3f9560", "#6cbf73", "#8a6248"], ["round", "#62b566", "#95d880", "#8a6248"], ["tall", "#4fa566", "#7fcc78", "#8a6248"]],
  autumn: [["round", "#e2703a", "#f7a350", "#80503c"], ["round", "#efa12f", "#ffcf68", "#80503c"], ["tall", "#d9542f", "#f08548", "#80503c"], ["round", "#c8412f", "#e8703f", "#80503c"]],
  winter: [["fir", "#7fa9b8", "#ffffff", "#7d6a72"], ["fir", "#92b9c6", "#ffffff", "#7d6a72"], ["bare", "#a98f92", "#ffffff", "#7d6a72"], ["fir", "#6f9cae", "#ffffff", "#7d6a72"]],
  bare: [["bare", "#a08872", "#ffffff", "#7d6a72"], ["fir", "#7f9a78", "#a5b98e", "#7d6a72"], ["bare", "#8f7864", "#ffffff", "#7d6a72"], ["round", "#b8a86c", "#d3c78c", "#7d6a72"]],
};
/**
 * A few trees on the edge of hill `i`, small and pale: they stand far off, before the foot of the hill above. `gate`: where
 * the road comes over the edge. `clear`: where the road is on the hill above, when something of its own stands at its foot, on
 * the other side: none before that.
 */
export const Far = memo(function Far({ p, season, i, gate, up = gate, ground, clear = 0 }) {
  const crest = crestOf(i);
  const kinds = WOODS[season];
  const spots = [];
  // Two or three small groups, never where the road is (`gate`: on the edge of the hill; `up`: as far above it as a tree is tall).
  const middles = [[34, 118, 330], [62, 288, 362], [24, 300, 352], [90, 312, 366]][(i * 3 + 1) % 4];
  for (const [k, middle] of middles.entries()) {
    const n = 1 + ((i + k * 2) % 3);
    for (let j = 0; j < n; j += 1) {
      const x = middle + (j - (n - 1) / 2) * 19 + (rand(j + k * 4, i) - 0.5) * 8;
      if ((x > Math.min(gate, up) - 34 && x < Math.max(gate, up) + 34) || x < 12 || x > WIDE - 12) continue;
      if (clear && (clear > WIDE / 2 ? x < gate : x > gate)) continue;
      spots.push([x, crest(x) + 2.5 + (j % 2) * 1.5, 0.52 + rand(k * 3 + j, i + 9) * 0.3, kinds[(i + k + j * 3) % 4]]);
    }
  }
  return (
    <g>
      {spots.map(([x, y, s, [shape, ...colours]], k) => {
        const Shape = FAR[shape];
        return <g key={k} {...at(x, y, s, k % 2 === 1)}>{Shape(colours.map((c, n) => between(p.t(c), ground, n === 1 ? 0.22 : 0.3)))}</g>;
      })}
    </g>
  );
});

// ---------- what lies on the ground ----------

const row = (x0, x1, y, dip, crest) => `M${r(x0)} ${r(y + crest(x0) * 0.8)}Q${r((x0 + x1) / 2)} ${r(y + crest((x0 + x1) / 2) * 0.8 + dip)} ${r(x1)} ${r(y + crest(x1) * 0.8)}`;
/** Rows of something that grows, along the top of a hill, narrower the farther off. `x0` to `x1` at the front. */
const Rows = ({ p, crest, x0, x1, y, n = 3, colours, stem, dash = ".1 6.500", w = 4.4, gap = 8 }) =>
  Array.from({ length: n }, (_, k) => {
    const t = n > 1 ? k / (n - 1) : 1;
    const d = row(x0 + (1 - t) * 14, x1 - (1 - t) * 8, y + k * gap * (0.72 + t * 0.3), 2.5, crest);
    const size = w * (0.66 + t * 0.34);
    return (
      <g key={k} fill="none" strokeLinecap="round">
        <path d={d} stroke={p.t(stem)} strokeWidth={r(size * 0.9)} transform={`translate(0 ${r(size * 0.7)})`} opacity=".8" />
        <path d={d} stroke={p.t(colours[k % colours.length])} strokeWidth={r(size)} strokeDasharray={dash} strokeDashoffset={k * 2.7} />
      </g>
    );
  });
/** Small things strewn on the ground in an oval: petals, leaves. */
export const Strewn = ({ p, x, y, rx, ry, n = 14, colours, seed = 1, w = 2.6, slant = 3 }) =>
  colours.map((colour, k) => (
    <path key={colour} d={Array.from({ length: Math.ceil(n / colours.length) }, (_, j) => {
      const [turn, far] = [rand(j * 3 + k, seed) * 6.28, Math.sqrt(rand(j * 5 + k + 1, seed + 3))];
      return `M${r(x + Math.cos(turn) * rx * far)} ${r(y + Math.sin(turn) * ry * far)}l${r(slant * (rand(j, seed) - 0.3))} ${r(-slant * 0.4)}`;
    }).join("")} stroke={p.t(colour)} strokeWidth={w} strokeLinecap="round" fill="none" />
  ));
const Tufts = ({ p, colour, spots, s = 1 }) => <path d={spots.map(([x, y]) => `M${r(x)} ${r(y)}q${r(-1.6 * s)} ${r(-4 * s)} ${r(-3.4 * s)} ${r(-6.5 * s)}M${r(x + 2 * s)} ${r(y)}q0 ${r(-5 * s)} ${r(0.6 * s)} ${r(-9 * s)}M${r(x + 4 * s)} ${r(y)}q${r(1.6 * s)} ${r(-3 * s)} ${r(3.6 * s)} ${r(-5.6 * s)}`).join("")} fill="none" stroke={p.t(colour)} strokeWidth="1.700" strokeLinecap="round" />;

const FIELD = {
  spring: [
    (o) => <Rows {...o} n={3} colours={["#ffd34f", "#ff6f86", "#ffffff"]} stem="#7fb866" />, // tulips
    (o) => <Strewn p={o.p} x={(o.x0 + o.x1) / 2} y={o.y + 13} rx={(o.x1 - o.x0) / 2} ry={9} n={22} colours={["#ffb3c7", "#ffffff"]} seed={o.i} />,
    (o) => <Rows {...o} n={3} colours={["#b89ae6", "#ffffff", "#ffb3c7"]} stem="#7fb866" w={3.8} />,
  ],
  summer: [
    (o) => <Rows {...o} n={4} gap={6.6} colours={["#f6d264", "#efc24c"]} stem="#d9a83c" dash="2.500 2.200" w={4.6} />, // wheat
    (o) => <Rows {...o} n={4} gap={6.8} colours={["#a98be0", "#8f70d0"]} stem="#5b9a62" dash=".1 4.600" w={4.8} />, // lavender
    (o) => <Tufts p={o.p} colour="#4a9a58" spots={Array.from({ length: 9 }, (_, k) => [o.x0 + (o.x1 - o.x0) * ((k * 0.618) % 1), o.y + 6 + ((k * 7) % 20)])} />,
  ],
  autumn: [
    (o) => <Rows {...o} n={4} gap={6.8} colours={["#a9673c", "#b87545"]} stem="#8a4f34" dash="60 .1" w={2.6} />, // ploughed
    (o) => <Strewn p={o.p} x={(o.x0 + o.x1) / 2} y={o.y + 13} rx={(o.x1 - o.x0) / 2} ry={10} n={26} colours={["#d9482f", "#ffcf5c", "#c96a2b"]} w={3} seed={o.i} />,
    (o) => <Rows {...o} n={2} gap={12} colours={["#ee7f2f", "#f39a3f"]} stem="#7f9a4a" dash=".1 17" w={9} />, // pumpkins
  ],
  winter: [
    (o) => <g fill="none" strokeLinecap="round">{[0, 1, 2].map((k) => <path key={k} d={row(o.x0 + k * 22, o.x1 - (2 - k) * 26, o.y + 3 + k * 10, 4, o.crest)} stroke={o.p.t("#b7cfe8")} strokeWidth={3.4 - k * 0.5} opacity=".75" />)}</g>,
    // A hare went by.
    (o) => <path d={Array.from({ length: 9 }, (_, k) => { const x = o.x0 + 8 + k * ((o.x1 - o.x0 - 16) / 9); const y = o.y + 16 + Math.sin(k * 0.9) * 5; return `M${r(x)} ${r(y)}h2.500M${r(x + 1)} ${r(y + 3.6)}h2.500M${r(x + 7)} ${r(y + 1.6)}h.8`; }).join("")} stroke={o.p.t("#a5bfde")} strokeWidth="2.200" strokeLinecap="round" fill="none" />,
    (o) => <Tufts p={o.p} colour="#b9a98a" spots={Array.from({ length: 5 }, (_, k) => [o.x0 + 10 + (o.x1 - o.x0 - 20) * ((k * 0.618) % 1), o.y + 9 + ((k * 7) % 16)])} s={0.9} />,
  ],
  bare: [
    (o) => <Rows {...o} n={4} gap={6.8} colours={["#a3926a", "#b3a27a"]} stem="#8d7d5a" dash="5 3" w={2.4} />,
    (o) => <Tufts p={o.p} colour="#8b875a" spots={Array.from({ length: 7 }, (_, k) => [o.x0 + (o.x1 - o.x0) * ((k * 0.618) % 1), o.y + 6 + ((k * 7) % 20)])} />,
    (o) => <Strewn p={o.p} x={(o.x0 + o.x1) / 2} y={o.y + 13} rx={(o.x1 - o.x0) / 2} ry={9} n={12} colours={["#a8804f", "#8c6a4a"]} seed={o.i} />,
  ],
};
/** What grows along the top of the hill, from `x0` to `x1` (on the page). */
export const Field = memo(function Field({ p, season, i, nth, x0, x1, y = 8 }) {
  const One = FIELD[season][(nth * 2 + 1) % 3];
  return x1 - x0 > 60 ? <One p={p} crest={crestOf(i)} i={i} x0={x0} x1={x1} y={y} /> : null;
});

// ---------- what stands beside the road ----------

const Pond = ({ p, season, x, y, w = 44 }) => {
  const ice = season === "winter";
  return (
    <g {...at(x, y, w / 44)}>
      <path d="M-42 1C-45-7-26-11-4-10 20-12 43-8 43 0 42 8 18 10-4 9-26 10-41 8-42 1Z" fill={p.t(ice ? "#d6e9f7" : season === "autumn" ? "#7fb0c4" : "#7cc3e0")} stroke={p.t(ice ? "#ffffff" : "#efe0b4")} strokeWidth="3" />
      <path d={ice ? "M-26 1C-14-6 2 6 16-2M-10 5l14-9M14 5l10-6" : "M-26-1h11M4 4h13M18-4h9M-14 5h8"} fill="none" stroke={p.t(ice ? "#a9c8e6" : "#e8f8ff")} strokeWidth={ice ? 1.2 : 1.7} strokeLinecap="round" />
    </g>
  );
};
const Flock = ({ p, x, y, s = 0.6, flip, head = true }) => (
  <g transform={`translate(${r(x)} ${r(y)}) scale(${flip ? -s : s} ${s}) translate(-22 -32)`}>
    <Foot p={p} w={18} x={22} y={33} />
    <Sheep p={p} head={head} />
  </g>
);
const Sunflowers = ({ p, x, y, s = 1 }) => (
  <g {...at(x, y, s)}>
    {[[-22, -44, 1], [-6, -60, 1.12], [11, -48, 0.96], [25, -34, 0.84]].map(([fx, fy, k], i) => (
      <g key={fx}>
        <path d={`M${fx * 0.8} 1C${fx * 0.86} ${fy * 0.4} ${fx} ${fy * 0.7} ${fx} ${fy}`} fill="none" stroke={p.ink} strokeWidth="4.600" strokeLinecap="round" />
        <path d={`M${fx * 0.8} 1C${fx * 0.86} ${fy * 0.4} ${fx} ${fy * 0.7} ${fx} ${fy}`} fill="none" stroke={p.t("#5a9f55")} strokeWidth="2.400" strokeLinecap="round" />
        <path d={`M${r(fx * 0.88)} ${r(fy * 0.42)}c${i % 2 ? 4 : -4}-6 ${i % 2 ? 11 : -11}-6 ${i % 2 ? 13 : -13}-2 ${i % 2 ? -3 : 3} 5 ${i % 2 ? -9 : 9} 6 ${i % 2 ? -13 : 13} 2Z`} fill={p.t("#6fb562")} {...p.thin} />
        <g {...at(fx, fy, k)}>
          <circle r="9" fill="none" stroke={p.ink} strokeWidth="8" strokeDasharray="4.200 .5" />
          <circle r="9" fill="none" stroke={p.t("#ffc93c")} strokeWidth="5.800" strokeDasharray="3.700 1" />
          <circle r="6.400" fill={p.t("#7a4a2c")} {...p.thin} />
          <path d="M-2.500-2h.01M1.500-3h.01M2.500 1h.01M-1.500 2h.01" stroke={p.t("#b57a45")} strokeWidth="1.800" strokeLinecap="round" />
        </g>
      </g>
    ))}
  </g>
);
export const Pumpkin = ({ p, x, y, s = 1, lit = false, face = 0 }) => (
  <g {...at(x, y, s)}>
    <Foot p={p} w={14} />
    <path d="M0 1C-15 3-18-13-9-15-5-18 5-18 9-15 18-13 15 3 0 1Z" fill={p.t("#ee8530")} {...p.line} />
    <path d="M-7-14.500C-11-10-11-4-7 0M7-14.500C11-10 11-4 7 0M-2.500-16C-4-11-4-4-2.500 .5M2.500-16C4-11 4-4 2.500 .5" fill="none" stroke={p.t("#c4611f")} strokeWidth="1.400" strokeLinecap="round" />
    <path d="M-1-16C-1-20 1-22 4-22.500L4.500-20C3-19.500 2.500-18 2.500-16Z" fill={p.t("#6f9a4d")} {...p.thin} />
    {lit && <path d={["M-7-10-4.500-13-2.500-9.500ZM7-10 4.500-13 2.500-9.500ZM-7-6.500C-4-3 4-3 7-6.500 5-1 3 0 2-1.200L.5-2.800-1.200-.8C-4 0-6-3-7-6.500Z", "M-5-9.500m-2 0a2 2.300 0 1 0 4 0a2 2.300 0 1 0-4 0M5-9.500m-2 0a2 2.300 0 1 0 4 0a2 2.300 0 1 0-4 0M-6-5C-2-3 2-3 6-5 5 .5-5 .5-6-5Z"][face % 2]} fill={p.lit > 0.35 ? "#ffe07a" : p.t("#7a2f1c")} stroke={p.lit > 0.35 ? "#fff1b0" : "none"} strokeWidth=".6" />}
  </g>
);
const LeafPile = ({ p, x, y, s = 1 }) => (
  <g {...at(x, y, s)}>
    <path d="M-22 2C-22-4-16-6-13-8-10-14-2-16 3-13 9-14 13-9 15-6 20-4 22 0 21 2 10 4-12 4-22 2Z" fill={p.t("#e08a35")} {...p.thin} strokeWidth="1.500" />
    <Strewn p={p} x={0} y={-3} rx={17} ry={6} n={15} colours={["#d9482f", "#ffcf5c", "#b9552b"]} w={3.2} seed={4} />
  </g>
);
const Rock = ({ p, x, y, s = 1, snow }) => (
  <g {...at(x, y, s)}>
    <Foot p={p} w={16} />
    <path d="M-15 1C-17-8-9-14-3-12 1-17 11-14 12-7 17-6 17 0 14 1Z" fill={p.t("#cfc6d6")} {...p.line} />
    <path d="M-10-5C-8-9-5-9-3-8M4-9C7-10 9-8 9-6" fill="none" stroke={p.t("#f1ebf4")} strokeWidth="1.800" strokeLinecap="round" />
    {snow && <path d="M-13-7C-9-15-4-13-3-12 1-17 11-14 12-7 9-9 6-6 3-9S-4-6-7-8-11-6-13-7Z" fill={p.t("#fbfdff")} {...p.thin} />}
  </g>
);
/** Two out of snow: one has the hat, the other the scarf. */
const SnowTwo = ({ p, x, y, s = 1 }) => (
  <g {...at(x, y, s)}>
    <g {...at(17, -1, 0.84)}>
      <path d="M-11 1C-17-6-12-17 0-17S17-6 11 1Z" fill={p.t("#fdfeff")} {...p.line} />
      <path d="M-8-16C-12-24-7-32 1-32S13-24 9-16Z" fill={p.t("#fdfeff")} {...p.line} />
      <path d="M-3.500-25h.01M3.500-25h.01M0-11h.01M0-6h.01" {...p.line} strokeWidth="2.500" />
      <path d="M-1.500-21.500h2.500L-6-20Z" fill={p.t("#f0903a")} {...p.thin} />
      <path d="M-1-32C-6-38-12-34-9-30-6-28-3-30-1-32 1-30 5-28 8-30 11-34 4-38-1-32Z" fill={p.t("#e8455f")} {...p.thin} />
    </g>
    <path d="M-29 1C-36-7-30-20-17-20S2-7-4 1Z" fill={p.t("#fdfeff")} {...p.line} />
    <path d="M-25-19C-30-27-25-36-16-36S-3-27-8-19Z" fill={p.t("#fdfeff")} {...p.line} />
    <path d="M-26-20C-21-17-11-17-6-20L-5-16C-11-13-21-13-27-16ZM-11-16l6 9 4-2-5-9Z" fill={p.t("#c32344")} {...p.thin} />
    <path d="M-18.500-28.500h.01M-11.500-28.500h.01M-17-10h.01M-17-4h.01" {...p.line} strokeWidth="2.600" />
    <path d="M-14-26l10 2-10 1.500Z" fill={p.t("#f0903a")} {...p.thin} />
    <path d="M-25-36H-6M-22-36v-9H-9v9Z" fill={p.t("#5a4a6b")} {...p.line} />
    <path d="M-5-13 6-10" {...p.line} strokeWidth="1.800" />
  </g>
);
const Sledge = ({ p, x, y, s = 1, flip }) => (
  <g {...at(x, y, s, flip)}>
    <Foot p={p} w={20} />
    <path d="M-20 0H14C20 0 22-5 19-9M-12 0v-8M8 0v-8" fill="none" {...p.line} strokeWidth="4.200" />
    <path d="M-20 0H14C20 0 22-5 19-9M-12 0v-8M8 0v-8" fill="none" stroke={p.t("#d6304f")} strokeWidth="2" strokeLinecap="round" />
    <path d="M-19-12H16V-8H-19Z" fill={p.t("#dba873")} {...p.thin} strokeWidth="1.400" />
    <path d="M18-9C26-12 24-20 31-21" fill="none" {...p.thin} />
  </g>
);
/** A trunk with what somebody once cut into it. */
const Carved = ({ p, x, y, s = 1 }) => (
  <g {...at(x, y, s)}>
    <Heart x={0} y={-16} s={0.62} fill={p.t("#f3d3ae")} stroke={p.t("#6b4030")} strokeWidth="1" />
    <path d="M-9-11.500-5-13.500M5-18 9.500-20.500M9.500-20.500l-3 .2M9.500-20.500 8-17.800" fill="none" stroke={p.t("#f3d3ae")} strokeWidth="1.200" strokeLinecap="round" />
  </g>
);
/** Somebody has cut this tree into a heart. */
export const HeartTree = ({ p, x, y, s = 1, colours = ["#6fb46a", "#4b9157", "#a5d98f"], roses = "#f4738b" }) => (
  <g {...at(x, y, s)}>
    <Foot p={p} w={15} />
    <path d="M-3.500 1C-2.500-8-2.500-16-3-24H3C2.500-16 2.500-8 3.500 1Z" fill={p.t("#9a6a4c")} {...p.line} />
    <path d="M0-20C-12-26-31-38-31-54-31-70-9-74 0-58 9-74 31-70 31-54 31-38 12-26 0-20Z" fill={p.t(colours[0])} {...p.line} />
    <path d="M-24-46C-19-37-10-31-1-27M12-35C19-39 25-45 26-52" fill="none" stroke={p.t(colours[1])} strokeWidth="3" strokeLinecap="round" />
    <path d="M-25-56C-24-64-17-67-11-65M10-64C14-67 19-67 22-64" fill="none" stroke={p.t(colours[2])} strokeWidth="2.800" strokeLinecap="round" />
    {roses && <path d={dots([[-18, -52], [-8, -44], [3, -50], [15, -56], [12, -44], [-3, -34], [21, -48]])} stroke={p.t(roses)} strokeWidth="5" strokeLinecap="round" />}
    {roses && <path d={dots([[-18.6, -52.6], [-8.6, -44.6], [2.4, -50.6], [14.4, -56.6], [11.4, -44.6], [-3.6, -34.6], [20.4, -48.6]])} stroke={p.t("#ffe0e6")} strokeWidth="1.700" strokeLinecap="round" />}
  </g>
);

/**
 * What stands on the free side of the road, from the edge of the page to 80 from it: { still, live }. `a`: x from that edge;
 * `y`: the ground there; `out`: +1, or -1 when it's turned over.
 */
const SETS = {
  spring: [
    ({ all, p, a, y }) => ({ still: <><Strewn p={p} x={a(42)} y={y + 4} rx={36} ry={9} n={26} colours={["#ffb3c7", "#ffffff"]} seed={2} /><BigTree {...all} x={a(41)} y={y} s={0.88} /></>, live: <Swing p={p} x={a(63)} y={y - 35} s={0.8} /> }),
    ({ p, a, y, flip }) => ({ still: <><Fence p={p} x={flip ? a(66) : 6} y={y - 16} n={5} /><Flock p={p} x={a(30)} y={y + 2} s={0.7} flip={flip} head={false} /><Flock p={p} x={a(62)} y={y + 14} s={0.46} flip={!flip} /></>, live: <Grazing p={p} x={a(30)} y={y + 2} s={0.7} flip={flip} /> }),
    ({ all, p, a, y, flip }) => ({ still: <><Pond {...all} x={a(46)} y={y + 9} w={38} /><Willow {...all} x={a(33)} y={y - 1} s={0.62} flip={flip} /><Reeds {...all} x={a(76)} y={y + 10} s={0.5} /></>, live: <Ducks p={p} x={a(48) - 9} y={y + 1} s={0.62} /> }),
    ({ all, p, a, y }) => ({ still: <><House {...all} kind="red" x={a(38)} y={y + 2} s={0.8} /><Bush {...all} x={a(72)} y={y + 6} s={0.5} /></>, live: <Smoke p={p} x={a(38) + 17} y={y - 66} s={0.8} /> }),
    ({ all, p, season, a, y }) => ({ still: <><Mill p={p} season={season} x={a(38)} y={y + 4} s={0.82} /><Drift {...all} x={a(38) - 34} y={y + 14} w={66} seed={2} many={1.3} /></>, live: <Sails p={p} x={a(38)} y={y + 4 - 62 * 0.82} s={0.82} /> }),
    ({ all, p, a, y }) => ({ still: <><Birch {...all} x={a(24)} y={y - 4} s={0.66} /><Birch {...all} x={a(56)} y={y + 4} s={0.76} flip /><path d={`M${a(22) - 1} ${y - 38}q8 4 16 0`} fill="none" {...p.line} strokeWidth="2.400" /></>, live: <Birds p={p} x={a(22) + 7} y={y - 37} s={0.72} /> }),
    ({ all, p, a, y }) => ({ still: <><AppleTree {...all} x={a(33)} y={y - 5} s={0.7} /><Hives {...all} x={a(58)} y={y + 9} s={0.7} /></>, live: <Bees p={p} x={a(58)} y={y - 16} s={0.85} /> }),
    ({ all, p, a, y }) => ({ still: <><path d={`M${a(38) - 34} ${y + 8}C${a(38) - 30} ${y - 12} ${a(38) - 14} ${y - 20} ${a(38)} ${y - 20}S${a(38) + 30} ${y - 12} ${a(38) + 34} ${y + 8}Z`} fill={p.t("#a9d67f")} {...p.line} /><path d={`M${a(38) - 12} ${y + 3}C${a(38) - 12} ${y - 12} ${a(38) + 12} ${y - 12} ${a(38) + 12} ${y + 3}Z`} fill={p.t("#6b4a3c")} {...p.thin} /><Drift {...all} x={a(38) - 34} y={y - 10} w={66} seed={6} /></>, live: <Bunny p={p} x={a(38)} y={y + 3} s={0.92} />, after: <Drift {...all} x={a(38) - 30} y={y + 13} w={60} seed={3} many={1.2} /> }),
  ],
  summer: [
    ({ p, a, y }) => ({ still: <Sunflowers p={p} x={a(38)} y={y + 6} s={1.06} />, live: <Butterflies p={p} x={a(38) + 6} y={y - 74} /> }),
    ({ all, p, a, y, flip }) => ({ still: <><path d={`M${a(28)} ${y + 6}v-15`} {...p.line} strokeWidth="4.600" /><path d={`M${a(28)} ${y + 6}v-15`} stroke={p.t("#c98f5c")} strokeWidth="2" strokeLinecap="round" /><Bush {...all} x={a(48)} y={y + 9} s={0.56} /><Drift {...all} x={a(38) - 34} y={y + 15} w={40} seed={8} /></>, live: <Kite p={p} x={a(28)} y={y - 7} s={1} flip={flip} /> }),
    ({ all, p, a, y }) => ({ still: <><Pond {...all} x={a(43)} y={y + 6} w={39} /><Reeds {...all} x={a(15)} y={y + 3} s={0.66} /><Reeds {...all} x={a(74)} y={y + 10} s={0.46} flip /></>, live: <Boat p={p} x={a(46)} y={y + 8} s={0.94} /> }),
    ({ all, p, a, y }) => ({ still: <><TallFir {...all} dark x={a(18)} y={y - 8} s={0.56} /><Tent p={p} x={a(38)} y={y + 2} s={0.72} /><Logs p={p} x={a(72)} y={y + 16} s={0.56} /></>, live: p.lit > 0.35 && <><Glow p={p} x={a(72)} y={y + 8} s={34} colour="#ff9a4a" much={0.9} /><Flame p={p} x={a(72)} y={y + 14} s={0.72} /></> }),
    ({ all, p, a, y }) => ({ still: <><BigTree {...all} x={a(42)} y={y} s={0.9} /><Carved p={p} x={a(42)} y={y + 1} s={0.9} /><Drift {...all} x={a(42) - 36} y={y + 11} w={70} seed={3} /></>, live: <Swing p={p} x={a(65)} y={y - 35} s={0.82} /> }),
    ({ p, season, a, y, flip }) => ({ still: <><Mill p={p} season={season} x={a(38)} y={y + 4} s={0.82} /><Flock p={p} x={a(66)} y={y + 16} s={0.46} flip={!flip} /></>, live: <Sails p={p} x={a(38)} y={y + 4 - 62 * 0.82} s={0.82} /> }),
    ({ p, season, a, y, flip }) => ({ still: <><Barn p={p} season={season} x={a(36)} y={y - 2} s={0.84} /><Bale p={p} season={season} x={a(66)} y={y + 14} s={0.62} /></>, live: <Cat p={p} x={a(66) + 4} y={y - 2} s={0.62} flip={flip} /> }),
    ({ all, p, a, y }) => ({ still: <><AppleTree {...all} x={a(36)} y={y - 4} s={0.76} /><Hives {...all} x={a(62)} y={y + 10} s={0.7} /></>, live: <Bees p={p} x={a(62)} y={y - 15} s={0.85} /> }),
  ],
  autumn: [
    ({ all, p, a, y, flip }) => ({ still: <><BigTree {...all} x={a(41)} y={y - 2} s={0.88} /><Strewn p={p} x={a(42)} y={y + 6} rx={40} ry={9} n={30} colours={["#d9482f", "#ffcf5c", "#c96a2b"]} w={3} seed={5} /><LeafPile p={p} x={a(66)} y={y + 10} s={0.8} /></>, live: <Hedgehog p={p} x={a(24)} y={y + 14} s={0.8} flip={flip} /> }),
    ({ p, a, y, flip }) => ({ still: <><Scarecrow p={p} x={a(32)} y={y} s={0.98} /><Pumpkin p={p} x={a(64)} y={y + 8} s={0.8} /><Pumpkin p={p} x={a(80)} y={y + 14} s={0.54} /></>, live: <Hopper p={p} x={a(32) + (flip ? 20 : -20)} y={y - 40} s={0.74} flip={flip} /> }),
    ({ all, p, a, y }) => ({ still: <><Cottage p={p} x={a(26)} y={y - 8} s={1.9} roof="#c9502f" stack={6} /><Cottage p={p} x={a(62)} y={y + 6} s={1.6} roof="#5f8fb8" /><Bush {...all} x={a(20)} y={y + 10} s={0.5} /></>, live: <Smoke p={p} x={a(26) + 11.4} y={y - 50} s={0.76} i={1} /> }),
    ({ all, p, a, y, flip }) => ({ still: <><TallFir {...all} dark x={a(27)} y={y - 6} s={0.62} /><TallFir {...all} x={a(60)} y={y + 2} s={0.56} /><Mushrooms {...all} x={a(36)} y={y + 13} s={0.9} /></>, live: <Hedgehog p={p} x={a(76)} y={y + 14} s={0.74} flip={!flip} i={2} /> }),
    ({ p, season, a, y, flip }) => ({ still: <><Barn p={p} season={season} x={a(36)} y={y - 2} s={0.84} /><Bale p={p} season={season} x={a(64)} y={y + 14} s={0.66} /><Pumpkin p={p} x={a(18)} y={y + 14} s={0.62} /></>, live: <Cat p={p} x={a(64) + 4} y={y - 3} s={0.62} flip={flip} /> }),
    ({ all, a, y, p, flip }) => ({ still: <><AppleTree {...all} x={a(39)} y={y - 2} s={0.82} /><Ladder p={p} x={a(60)} y={y + 4} s={0.8} flip={!flip} /><Basket {...all} x={a(74)} y={y + 13} s={0.7} /></>, live: <Birds p={p} x={a(39) + 2} y={y - 62} s={0.64} /> }),
    ({ all, p, a, y, flip }) => ({ still: <><FirTree {...all} x={a(27)} y={y - 8} s={1.02} /><Woodpile {...all} x={a(56)} y={y + 6} s={0.9} /></>, live: <Cat p={p} x={a(56)} y={y - 17} s={0.68} colour="#d9823f" flip={flip} i={1} /> }),
    ({ all, p, a, y, flip }) => ({ still: <><Pond {...all} x={a(46)} y={y + 9} w={38} /><Willow {...all} x={a(33)} y={y - 1} s={0.62} flip={flip} /><Reeds {...all} x={a(76)} y={y + 10} s={0.5} /></>, live: <Ducks p={p} x={a(48) - 9} y={y + 1} s={0.62} /> }),
  ],
  winter: [
    ({ all, p, a, y, flip }) => ({ still: <><FirTree {...all} x={a(25)} y={y - 12} s={0.9} /><Foot p={p} w={34} x={a(44) + 1} y={y + 6} /><SnowTwo p={p} x={a(44)} y={y + 5} s={1.02} /></>, live: <Hopper p={p} x={a(76)} y={y + 14} s={0.72} robin flip={!flip} /> }),
    ({ all, p, a, y }) => ({ still: <><House {...all} kind="red" x={a(38)} y={y + 1} s={0.86} /><FirTree {...all} x={a(78)} y={y + 6} s={0.7} /></>, live: <><Glow p={p} x={a(38)} y={y - 14} s={52} much={0.6} /><Smoke p={p} x={a(38) + 18} y={y - 71} s={0.86} /></> }),
    ({ all, p, a, y }) => ({ still: <><TallFir {...all} x={a(24)} y={y - 7} s={0.54} /><Pond {...all} x={a(46)} y={y + 8} w={39} /><path d={`M${a(46)} ${y + 13}C${a(46) - 8} ${y + 9} ${a(46) - 15} ${y + 6} ${a(46) - 13} ${y + 2}S${a(46) - 2} ${y + 0} ${a(46)} ${y + 4}C${a(46) + 2} ${y} ${a(46) + 12} ${y - 2} ${a(46) + 13} ${y + 2}S${a(46) + 8} ${y + 9} ${a(46)} ${y + 13}Z`} fill="none" stroke={p.t("#ffffff")} strokeWidth="1.800" /></>, live: <Ducks p={p} x={a(46) - 9} y={y - 8} s={0.6} apart={30} /> }),
    ({ all, p, a, y }) => ({ still: <><TallFir {...all} dark x={a(28)} y={y - 6} s={0.66} /><TallFir {...all} x={a(61)} y={y - 2} s={0.56} /><FirTree {...all} x={a(43)} y={y + 9} s={0.8} /><Owl p={p} x={a(61)} y={y - 57} s={0.56} /></>, live: null }),
    ({ p, all, a, y }) => ({ still: <><Lamp p={p} x={a(20)} y={y} s={1} /><Bench p={p} x={a(56)} y={y + 4} s={0.86} /><path d={`M${a(56) - 23} ${y - 7}C${a(56) - 18} ${y - 12} ${a(56) + 18} ${y - 12} ${a(56) + 23} ${y - 7}Z`} fill={p.t("#fbfdff")} {...p.thin} /><Rock p={p} x={a(82)} y={y + 14} s={0.6} snow /></>, live: <><Glow p={p} x={a(20)} y={y - 58} s={40} much={0.8} /><Hopper p={p} x={a(56)} y={y - 21} s={0.62} robin i={1} /></> }),
    ({ all, p, a, y, flip }) => ({ still: <><Birch {...all} x={a(26)} y={y - 2} s={0.8} /><Sledge p={p} x={a(58)} y={y + 10} s={0.92} flip={flip} /><Rock p={p} x={a(12)} y={y + 10} s={0.6} snow /></>, live: null }),
    ({ all, p, a, y, flip }) => ({ still: <><TallFir {...all} x={a(26)} y={y - 7} s={0.6} /><path d={`M${a(50) - 34} ${y + 12}C${a(50) - 24} ${y + 3} ${a(50) + 22} ${y + 3} ${a(50) + 34} ${y + 12}Z`} fill={p.t("#ffffff")} /></>, live: <Fox p={p} x={a(52)} y={y + 8} s={0.92} flip={flip} /> }),
    ({ p, season, a, y, all }) => ({ still: <><Church p={p} season={season} x={a(30)} y={y + 1} s={0.8} /><FirTree {...all} x={a(78)} y={y + 6} s={0.66} /></>, live: <Glow p={p} x={a(36)} y={y - 8} s={44} much={0.6} /> }),
  ],
  bare: [
    ({ all, p, a, y, flip }) => ({ still: <><OfTheSeason {...all} x={a(30)} y={y} s={1.15} /><Rock p={p} x={a(64)} y={y + 9} s={0.8} /></>, live: <Hopper p={p} x={a(64)} y={y - 2} s={0.72} robin flip={flip} /> }),
    ({ all, p, a, y }) => ({ still: <><House {...all} kind="lavender" x={a(38)} y={y + 1} s={0.8} /><Bush {...all} x={a(72)} y={y + 7} s={0.52} /></>, live: <Glow p={p} x={a(38)} y={y - 22} s={48} much={0.6} /> }),
    ({ all, p, a, y }) => ({ still: <><Birch {...all} x={a(24)} y={y - 5} s={0.68} /><Birch {...all} x={a(56)} y={y + 3} s={0.78} flip /></>, live: <Birds p={p} x={a(56) + 10} y={y - 41} s={0.66} /> }),
    ({ p, a, y, flip }) => ({ still: <><Lamp p={p} x={a(20)} y={y} s={1} /><Bench p={p} x={a(56)} y={y + 4} s={0.86} /></>, live: <><Glow p={p} x={a(20)} y={y - 58} s={40} much={0.8} /><Cat p={p} x={a(50)} y={y - 7} s={0.7} flip={flip} /></> }),
    ({ p, season, a, y, flip }) => ({ still: <><Mill p={p} season={season} x={a(36)} y={y + 3} s={0.82} /><Flock p={p} x={a(68)} y={y + 14} s={0.46} flip={!flip} /></>, live: <Sails p={p} x={a(36)} y={y + 3 - 62 * 0.82} s={0.82} /> }),
    ({ all, p, a, y, flip }) => ({ still: <><Pond {...all} x={a(46)} y={y + 9} w={38} /><Willow {...all} x={a(33)} y={y - 1} s={0.62} flip={flip} /></>, live: <Ducks p={p} x={a(48) - 9} y={y + 1} s={0.62} /> }),
    ({ all, p, a, y, flip }) => ({ still: <><FirTree {...all} x={a(27)} y={y - 8} s={1.02} /><Woodpile {...all} x={a(56)} y={y + 6} s={0.9} /></>, live: <Cat p={p} x={a(56)} y={y - 17} s={0.68} colour="#d9823f" flip={flip} i={1} /> }),
    ({ all, p, a, y }) => ({ still: <><Well {...all} x={a(40)} y={y + 4} s={1.05} /><Bush {...all} x={a(12)} y={y + 6} s={0.6} /></>, live: null }),
  ],
};
/** What stands beside place `nth`: no two alike within one season (or a year). */
export const setOf = ({ p, season, nth, y, right }) => {
  const q = sized(p, 0.78, 1);
  const list = SETS[season];
  return list[(nth * 3 + 1) % list.length]({ p: q, season, all: { p: q, season }, a: (x) => (right ? WIDE - x : x), y, flip: right });
};

/** Something small on the side of the words, at the hill's foot. */
const SMALL = [
  ({ all, x, y, s }) => <Drift {...all} x={x - 30} y={y} w={62} seed={s} many={1.1} />,
  ({ all, x, y }) => <><Bush {...all} x={x} y={y} s={0.6} /><Drift {...all} x={x + 14} y={y + 2} w={30} seed={4} /></>,
  ({ p, x, y }) => <g transform={`translate(${r(x - 18)} ${r(y + 1)}) scale(.82)`}><Fence p={p} x={0} y={0} n={5} /></g>,
  ({ all, x, y }) => <Mushrooms {...all} x={x} y={y} s={0.7} />,
  ({ all, p, season, x, y }) => <><Rock p={p} x={x} y={y} s={0.72} snow={season === "winter"} /><Drift {...all} x={x + 12} y={y + 2} w={24} seed={5} /></>,
  ({ all, x, y, s }) => <Drift {...all} x={x - 40} y={y} w={80} seed={s + 1} many={0.9} />,
];
export const Small = memo(function Small({ p, season, nth, x, y }) {
  const One = SMALL[(nth * 5 + 1) % SMALL.length];
  const q = sized(p, 0.7, 1);
  return <One p={q} season={season} all={{ p: q, season }} x={x} y={y} s={nth} />;
});

/** The little yard a place stands in, and the few steps to it from the road. `far`: how far beside the road it is. */
export const Yard = ({ x, y, dir, far, wide, colour, edge }) => {
  const [rx, ry] = [wide * 0.43, wide * 0.09];
  const cx = x + dir * far;
  const path = `M${x} ${y - 12}C${x + dir * 12} ${y - 6} ${r(x + dir * far * 0.5)} ${y} ${r(cx - dir * rx * 0.4)} ${y}`;
  const w = wide > 80 ? 13 : 9;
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
export const Tunnel = ({ p, season, colour, top, road, x, y }) => {
  const all = { p: sized(p, 0.66, 1), season };
  const mound = "M-94 25C-84 12-78 2-68-14-52-39-26-52 2-51 32-51 48-36 62-15 72 1 82 14 95 25";
  return (
    <g {...at(x, y)}>
      <TallFir {...all} dark x={-32} y={-36} s={0.42} />
      <TallFir {...all} x={34} y={-38} s={0.36} />
      <path d={`${mound}Z`} fill={colour} />
      <path d="M-68-14C-52-39-26-52 2-51 32-51 48-36 62-15" fill="none" {...p.line} strokeWidth="2.200" />
      <path d="M-86 16C-80 8-74-4-68-14M62-15C68-6 76 8 85 17" fill="none" {...p.line} strokeWidth="2" opacity=".55" />
      <path d="M-56-20C-44-36-24-45-4-46" fill="none" stroke={top} strokeWidth="4" strokeLinecap="round" opacity=".8" />
      <TallFir {...all} x={-54} y={-3} s={0.5} />
      <BigTree {...all} x={50} y={0} s={0.46} />
      <Bush {...all} x={-34} y={8} s={0.5} />
      <Drift {...all} x={26} y={14} w={26} seed={4} />
      {/* The arch, its stones, the dark in it with the road going in, and a lamp for whoever comes through. */}
      <path d="M-22 26V1C-22-26 22-26 22 1V26Z" fill={p.t("#d9cdd8")} {...p.line} />
      <path d="M-22 10h7M-21-4l7 2M-14-16l5 5.500M0-20v7M14-16l-5 5.500M21-4l-7 2M22 10h-7" fill="none" stroke={p.ink} strokeWidth="1.500" strokeLinecap="round" opacity=".6" />
      <path d="M-14.500 26V2C-14.500-17 14.500-17 14.500 2V26Z" fill={p.t("#46304a")} {...p.line} strokeWidth="1.500" />
      <path d="M-13.500 26-6.500 2H6.500L13.500 26Z" fill={road} />
      <path d="M-13.500 26-6.500 2H6.500L13.500 26Z" fill={p.t("#46304a")} opacity=".34" />
      <path d="M-3 4C-1.500-4 1.500-4 3 4Z" fill={p.t("#ffe9b8")} opacity=".9" />
      <Heart x={0} y={-24.5} s={0.62} fill={p.t("#d6304f")} {...p.thin} />
      {p.lit > 0.35 && <circle cx="0" cy="-4" r="20" fill="url(#rd-lamp)" opacity=".6" />}
    </g>
  );
};
