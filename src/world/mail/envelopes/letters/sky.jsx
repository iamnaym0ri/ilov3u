import { HINGE } from "../kit.jsx";
import { Leaf, Pouch, R, STAR, Tiles, cut, lined, many, mouth, pen, rnd } from "./fine.jsx";

// ---------- starry: a night with a gold hem, a gold sky inside ----------

const NIGHT = cut([10.6, 45], "C44 55 74 72 93.5 101.5C97 106.4 103 106.4 106.5 101.5C126 72 156 55 ", [189.4, 45], 0.3);
const GoldSky = ({ id }) => (
  <>
    <radialGradient id={`${id}-r`} gradientUnits="userSpaceOnUse" cx="100" cy="34" r="104">
      <stop offset="0" stopColor="var(--pc)" stopOpacity=".95" />
      <stop offset=".55" stopColor="var(--pc)" stopOpacity=".12" />
      <stop offset="1" stopColor="var(--pc)" stopOpacity="0" />
    </radialGradient>
    <rect x="-8" y="-48" width="216" height="200" fill={`url(#${id}-r)`} />
    <path d={many(25, (i) => { const a = Math.PI * (1 + i / 24), k = i % 2 ? 30 : 22; return `M${R(100 + Math.cos(a) * k)} ${R(36 + Math.sin(a) * k)}L${R(100 + Math.cos(a) * 130)} ${R(36 + Math.sin(a) * 130)}`; }).join("")} {...pen("var(--pb)", 0.7, 0.26)} />
    <path d="M80 36A20 20 0 0 1 120 36" {...pen("var(--pb)", 0.8, 0.4)} />
    <g fill="var(--pb)" opacity=".5">{many(26, (i) => <circle key={i} cx={R(rnd(i, 3) * 200)} cy={R(-36 + rnd(i, 4) * 100)} r={R(0.5 + rnd(i, 5) * 0.5)} />)}</g>
  </>
);
const twinkle = (list) => () => (
  <g strokeLinejoin="round">
    {list.map(([x, y, k]) => (
      <path key={x} transform={`translate(${x} ${y}) scale(${k})`} d={STAR} fill="#fffbe9" stroke="var(--pb)" strokeWidth=".55" />
    ))}
  </g>
);
export const starry = {
  act: "stars",
  hinge: HINGE,
  seal: [100, 95],
  ...lined(NIGHT, GoldSky, { margin: 4 }),
  Pocket: ({ id }) => (
    <Pouch
      id={id}
      d={mouth(84)}
      seam={null}
      under={
        <g fill="var(--pc)">
          {[[22, 62, 1.1], [38, 78, 0.8], [30, 92, 0.9], [58, 88, 1.1], [70, 108, 0.8], [130, 104, 1], [142, 84, 0.8], [172, 60, 0.9], [181, 82, 1.1], [184, 104, 0.8], [50, 106, 0.7], [118, 124, 0.7]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}
        </g>
      }
    >
      <path d="M160 84A10.5 10.5 0 1 0 170 100 9 9 0 0 1 160 84Z" fill="var(--pa)" />
      <path d="M6 146V126C30 112 52 117 78 126S130 128 152 119 184 116 194 120V146Z" fill="var(--pd)" />
      <path d="M6 126C30 112 52 117 78 126S130 128 152 119 184 116 194 120" {...pen("var(--pl)", 0.8, 0.8)} />
      <path d="M6 146V139C36 129 62 131 96 138S166 138 194 130V146Z" fill="var(--pb)" />
      <g transform="translate(140 133.4)">
        <path d="M-6 6V-2L0-7 6-2V6Z" fill="var(--pb)" stroke="var(--pd)" strokeWidth=".8" />
        <path d="M-2-1h4v4h-4Z" fill="var(--pa)" />
      </g>
      <path d="M10.4 40V137a4.6 4.6 0 0 0 4.6 4.6H185a4.6 4.6 0 0 0 4.6-4.6V40" {...pen("var(--pa)", 0.9, 0.85)} />
    </Pouch>
  ),
  Flap: ({ id }) => (
    <Leaf id={id} {...NIGHT} band={4.4} bandInk="var(--pa)" shadow={2}>
      <path d="M34 42.6 49 47.6 60 43.4M140 43.6 152 48.4 167 42.4" {...pen("var(--pa)", 0.6, 0.6)} />
      {[[34, 42.6, 0.5], [49, 47.6, 0.7], [60, 43.4, 0.45], [140, 43.6, 0.45], [152, 48.4, 0.7], [167, 42.4, 0.5]].map(([x, y, k]) => <path key={x} transform={`translate(${x} ${y}) scale(${k})`} d={STAR} fill="var(--pa)" />)}
    </Leaf>
  ),
  more: {
    "stars-a": { z: 2, pivot: [100, 10], Part: twinkle([[72, 3, 1.5], [122, -8, 1.8], [44, 21, 1.1]]) },
    "stars-b": { z: 2, pivot: [100, 10], Part: twinkle([[95, -20, 1.5], [150, 16, 1.4], [100, 8, 1.1]]) },
  },
  spots: { you: [100, 62, 70], stamp: [31, 117], stickers: [[163, 124], [66, 130], [128, 130]] },
};

// ---------- red thread: two buttons, one thread wound between them under the seal ----------

const THREAD = cut([7.6, 44.6], "L31 81C35.4 87.6 41 91 49 91H151C159 91 164.6 87.6 169 81L", [192.4, 44.6], 1.56);
/** Sashiko: white stitches on red, in crossing circles. */
const Sashiko = ({ id }) => (
  <Tiles id={id} w={24} h={24} x={4} y={-2}>
    <g {...pen("var(--le-ink)", 0.95, 0.85)} strokeDasharray="2.5 1.9">
      <circle cx="12" cy="12" r="12" />
      <circle cx="0" cy="0" r="12" />
      <circle cx="24" cy="0" r="12" />
      <circle cx="0" cy="24" r="12" />
      <circle cx="24" cy="24" r="12" />
    </g>
    <path d="M12 10.4v3.2M10.4 12h3.2M0-1.6v3.2M-1.6 0h3.2M24-1.6v3.2M22.4 0h3.2M0 22.4v3.2M-1.6 24h3.2M24 22.4v3.2M22.4 24h3.2" {...pen("var(--le-ink)", 0.9, 0.9)} />
  </Tiles>
);
/** A paper button, riveted on. */
const Button = ({ x, y, id }) => (
  <g transform={`translate(${x} ${y})`}>
    <radialGradient id={`${id}-n`} cx=".36" cy=".3" r=".8">
      <stop offset="0" stopColor="var(--pa)" />
      <stop offset="1" stopColor="var(--pb)" />
    </radialGradient>
    <circle cx=".6" cy="1.7" r="7.8" fill="var(--le-sh)" opacity=".26" />
    <circle r="7.6" fill={`url(#${id}-n)`} stroke="var(--pb)" strokeWidth=".9" />
    <path d="M-6-2.4A6.4 6.4 0 0 1-1.6-6.2" {...pen("#ffd9d6", 1, 0.75)} />
    <circle r="2.9" fill="#d8bd8c" stroke="#8b6a3a" strokeWidth=".7" />
    <circle r="1.25" fill="#7b5a30" />
    <path d="M-1.9-1A2.2 2.2 0 0 1-.4-2.1" {...pen("#fff6df", 0.7)} />
  </g>
);
/** Waxed thread: dark, with its twist in the light. */
const Strand = ({ d }) => (
  <>
    <path d={d} transform="translate(.5 1.3)" {...pen("var(--le-sh)", 2, 0.2)} />
    <path d={d} {...pen("var(--pb)", 2.1)} />
    <path d={d} {...pen("var(--pa)", 1.3)} />
    <path d={d} {...pen("#ff9aa4", 0.6, 0.75)} strokeDasharray="1.6 1.7" />
  </>
);
export const thread = {
  act: "thread",
  hinge: HINGE,
  seal: [100, 90],
  ...lined(THREAD, Sashiko),
  Pocket: ({ id }) => (
    <Pouch id={id} d={mouth(78, 34)} seam="M7 145C24 122 40 104 60 92.5C66 89 72 88 80 88H120C128 88 134 89 140 92.5C160 104 176 122 193 145">
      <Strand d="M104 135C116 144 126 135 137 137.6S150 141 156 136.6" />
      <circle cx="156.6" cy="136.2" r="1.9" fill="var(--pb)" />
      <Button x={100} y={131} id={`${id}b`} />
    </Pouch>
  ),
  Flap: ({ id }) => (
    <Leaf id={id} {...THREAD}>
      <g strokeDasharray="5 3.4" transform="translate(100 32) scale(.925 .885) translate(-100 -32)">
        <path d={THREAD.hem} transform="translate(.3 1.1)" {...pen("var(--le-sh)", 1.4, 0.22)} />
        <path d={THREAD.hem} {...pen("var(--pa)", 1.4)} />
      </g>
      <Button x={100} y={47} id={`${id}b`} />
    </Leaf>
  ),
  more: {
    "wind-a": { z: 6, pivot: [100, 131], Part: () => <Strand d="M91.4 47A8.6 8.6 0 0 1 108.6 47C108.6 72 91.4 106 91.4 131A8.6 8.6 0 0 0 108.6 131C108.6 106 91.4 72 91.4 47Z" /> },
    "wind-b": { z: 6, pivot: [100, 131], Part: () => <Strand d="M89.6 46.6A10.4 10.4 0 0 1 110.4 46.6C110 62 105.6 76 105.6 90S110 116 110.4 131A10.4 10.4 0 0 1 89.6 131C90 116 94.4 104 94.4 90S90 62 89.6 46.6Z" /> },
  },
  spots: { you: [54, 62, 58], stamp: [31, 117], stickers: [[163, 112], [66, 128], [138, 120]] },
};

// ---------- two boats: a flap cut in waves, the old wave pattern inside ----------

const SWELL = [[6, 50], [20, 61], [35, 71], [50.5, 80], [66.5, 87.5], [83, 93.5], [100, 96]];
const swell = (points, r) => points.slice(1).map(([x, y]) => `A${r} ${r} 0 0 0 ${x} ${y}`).join("");
const TIDE = (() => {
  const all = [...SWELL, ...SWELL.slice(0, -1).toReversed().map(([x, y]) => [200 - x, y])];
  return { rim: `M14 32C9.5 32 6 35.2 6 39.6V50${swell(all, 10)}V39.6C194 35.2 190.5 32 186 32`, hem: `M-6 30L6 50${swell(all, 10)}L206 30` };
})();
/** Seigaiha: waves behind waves. */
const Waves = ({ id }) => (
  <Tiles id={id} w={28} h={14} x={2} y={0}>
    {[[0, -7], [28, -7], [14, 0], [0, 7], [28, 7], [14, 14], [0, 21], [28, 21]].map(([x, y]) => (
      <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}>
        <circle r="13.4" fill="var(--pi)" stroke="var(--pa)" strokeWidth="1.1" />
        <circle r="9.4" {...pen("var(--pa)", 0.9, 0.85)} />
        <circle r="5.4" {...pen("var(--pa)", 0.9, 0.7)} />
        <circle r="1.7" fill="var(--pa)" opacity=".7" />
      </g>
    ))}
  </Tiles>
);
const crests = (y, r, from) => `M${from} ${y}${many(Math.ceil(220 / (r * 2)), () => `a${r} ${R(r * 0.78)} 0 0 0 ${r * 2} 0`).join("")}`;
/** A paper boat: hull, sail folded once, its flag; a little foam at its foot. */
const Boat = ({ flag }) => (
  <g strokeLinejoin="round">
    <path d="M0-19.5 11.6-.6H-11.6Z" fill="var(--p2)" stroke="var(--pd)" strokeWidth="1.1" />
    <path d="M0-19.5 11.6-.6H0Z" fill="var(--le-sh)" opacity=".16" />
    <path d="M0-19.5V-1" {...pen("var(--pd)", 0.7)} />
    <path d="M-17.4-2.4C-11 .2 11 .2 17.4-2.4L10.6 8H-10.6Z" fill="var(--p2)" stroke="var(--pd)" strokeWidth="1.1" />
    <path d="M17.4-2.4 10.6 8H0V-.5C7-.4 13-.8 17.4-2.4Z" fill="var(--le-sh)" opacity=".18" />
    <path d="M-10.6 8-5.4-.4M10.6 8 5.4-.4" {...pen("var(--pd)", 0.6, 0.6)} />
    <path d="M0-19.4V-26.6L7.6-23.8 0-21.2" fill={flag} stroke={flag} strokeWidth=".6" />
    <path d="M-15 8.6q3.7 3.4 7.5 0t7.5 0 7.5 0 7.5 0" {...pen("var(--p2)", 1.8)} />
  </g>
);
export const sea = {
  act: "boats",
  hinge: HINGE,
  seal: [100, 92],
  ...lined(TIDE, Waves, { margin: 4 }),
  Pocket: ({ id }) => (
    <Pouch id={id} d="M6 44C6 39 9 38 12 41C32 58 60 76 86 82C95 84.4 105 84.4 114 82C140 76 168 58 188 41C191 38 194 39 194 44V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8Z" seam={null}>
      <path d={`${crests(122, 8.5, -6)}V150H-6Z`} fill="var(--pa)" opacity=".75" />
      <path d={crests(122, 8.5, -6)} {...pen("var(--p2)", 1.1)} />
      <path d="M71 125.6C92 137 126 138 143 127" {...pen("var(--pc)", 1.2)} />
      <path d={`${crests(130.5, 8.5, 2.5)}V150H-6Z`} fill="var(--pb)" opacity=".55" transform="translate(-14 0)" />
      <path d={crests(130.5, 8.5, -11.5)} {...pen("var(--p2)", 1, 0.9)} />
      <path d={`${crests(139, 8.5, -6)}V150H-6Z`} fill="var(--pb)" opacity=".85" />
      <path d={crests(139, 8.5, -6)} {...pen("var(--p2)", 0.9, 0.7)} />
    </Pouch>
  ),
  Flap: ({ id }) => (
    <Leaf id={id} {...TIDE}>
      <path d={`${TIDE.hem}Z`} fill="var(--pa)" />
      <path d={TIDE.hem} transform="translate(0 -3.4)" {...pen("var(--le-foam)", 1.7, 0.9)} />
      {[[0.93, 0.85, 0.5], [0.86, 0.69, 0.78], [0.79, 0.54, 1]].map(([x, y, o]) => (
        <g key={y} transform={`translate(100 30) scale(${x} ${y}) translate(-100 -30)`}>
          <path d={`${TIDE.hem}Z`} transform="translate(0 2)" fill="var(--le-sh)" opacity=".12" />
          <path d={`${TIDE.hem}Z`} fill="var(--pa)" />
          <path d={`${TIDE.hem}Z`} fill="var(--p2)" opacity={o} />
          <path d={TIDE.hem} {...pen("var(--le-foam)", 1.5, 0.95)} />
        </g>
      ))}
    </Leaf>
  ),
  more: {
    "boat-a": { z: 4, pivot: [62, 125], Part: () => <g transform="translate(62 118.6) rotate(-4) scale(.78)"><Boat flag="var(--pb)" /></g> },
    "boat-b": { z: 4, pivot: [154, 125], Part: () => <g transform="translate(154 117.4) rotate(3)"><Boat flag="var(--pc)" /></g> },
  },
  spots: { you: [100, 56, 90], stamp: [30, 113], reaction: [118, 107], stickers: [[172, 76], [104, 128], [128, 132]] },
};

// ---------- first snow: snow lying on the envelope's edge, a winter evening inside ----------

const FROST = cut([9, 45.4], "C36 62 66 82 88 99.4C95.4 105.4 104.6 105.4 112 99.4C134 82 164 62 ", [191, 45.4], 0.65);
const Flake = ({ x, y, k = 1, turn = 0, ink = "var(--p2)", w = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`} {...pen(ink, w / k)}>
    <path d={many(6, (i) => { const a = (i * Math.PI) / 3, p = (r, b) => `${R(Math.cos(a + b) * r)} ${R(Math.sin(a + b) * r)}`; return `M0 0L${p(8, 0)}M${p(7.4, 0.4)}L${p(4.6, 0)} ${p(7.4, -0.4)}M${p(4.2, 0.5)}L${p(2.4, 0)} ${p(4.2, -0.5)}`; }).join("")} />
  </g>
);
const Evening = ({ id }) => (
  <Tiles id={id} w={52} h={46} x={-2} y={-21}>
    <Flake x={14} y={12} k={1.05} turn={8} ink="var(--le-ink)" />
    <Flake x={39} y={34} k={0.86} turn={24} ink="var(--le-ink)" />
    <Flake x={38} y={8} k={0.46} ink="var(--pa)" />
    <Flake x={12} y={35} k={0.5} ink="var(--pa)" turn={15} />
    <path d="M26 22h.01M50 20h.01M25 43h.01M2 24h.01M28 3h.01" {...pen("var(--le-ink)", 1.7, 0.85)} />
  </Tiles>
);
/** A fir with snow on its shoulders. */
const Fir = ({ x, y, k, dark = "var(--pb)" }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d="M-1.4 0h2.8V4h-2.8Z" fill="#7a5a48" />
    <path d="M0-33C2-27 5-22.6 8-20 6-19.4 4.6-19.6 3.6-20 5.6-15 8.6-11.4 11.4-9.4 9-8.6 7-9 5.6-9.6 7.6-5 11-1.6 14 0 8 1.6-8 1.6-14 0-11-1.6-7.6-5-5.6-9.6-7-9-9-8.6-11.4-9.4-8.6-11.4-5.6-15-3.6-20-4.6-19.6-6-19.4-8-20-5-22.6-2-27 0-33Z" fill={dark} />
    <path d="M0-33C2-27 5-22.6 8-20 5.6-19.8 3.4-22.4 1.4-21.4-1-20.4-3-22.8-5-21.6-3-24.8-1.2-29 0-33ZM3.6-20C5.6-15 8.6-11.4 11.4-9.4 7.6-9.4 5.4-12 2.6-11-.4-10-3.4-12.6-7-11.4-5-14-3-18-2.6-19.4Z" fill="var(--p2)" opacity=".92" />
  </g>
);
/** One half of the snow on the upper edge; soft on top, a drop or two below. */
const CAPS = [
  "M1.6 39C.4 33 3.6 27.6 10 27.4 15 22.4 24 21.6 30 25 38 20 50 20 57 24.6 66 21 76 21.8 82 25.4 90 23 97 25.4 100.6 28.6L99 36.4C95 38.8 90.6 36.6 86 38 82.6 43.4 77.4 43 74.4 38.4 66 36 60 39.6 53 37.8 49.6 39 48.6 46 44.6 46.2 40.4 46.2 40 39.4 36 38 30 36.4 26.6 40.6 21 39 16.4 38.4 15 44.6 9.4 45 5 45.2 2.4 42.6 1.6 39",
  "M1.6 38.4C.6 32.6 4.4 27.4 10.6 27.8 16 21.8 25.6 22 31.4 26 38.6 21.4 47 21.6 53 25.8 60 20.6 71 20.4 78 24.6 85 21.8 94 23.6 101 28.6L99.4 36.4C94 39.6 90 37 85.4 37.6 80.6 38 80.4 41 76.6 41 72 41 71.4 37 66.4 36.8 62 36.8 61.6 45.6 57 45.8 52.6 46 53 38.6 47.6 37.6 41 36.4 36 39.8 30.4 38 25.4 36.4 23.4 42 18.6 41.4 14.8 41 14.6 44.8 10 45 5 45.2 2.4 42.4 1.6 38.4",
];
const Snowcap = ({ side = 1 }) => {
  const d = CAPS[side < 0 ? 1 : 0];
  // the two lie against each other in the middle: no line there
  const [low, high] = d.split(side < 0 ? "L99.4 36.4" : "L99 36.4");
  return (
    <g transform={side < 0 ? "translate(200 0) scale(-1 1)" : undefined}>
      <path d={`${d}Z`} transform="translate(.8 2)" fill="var(--le-sh)" opacity=".18" />
      <path d={`${d}Z`} fill="var(--le-snow)" />
      <path d={side < 0 ? "M3.4 38.4C5 42.4 10 42.6 13 38.6 16 37 20 39 23.4 34.6 27 33 33 36.6 40 34.6 49 32.6 53 34.6 56.4 40 58.6 42 59.6 33.6 66 33.6 72 33.6 74 37.6 77 37.4 80 34 86 33.6 91 33.6 95 34.4 99 33" : "M3.4 38.6C5 42.4 11 42.4 13.4 37.6 15.6 34 20 36.6 25 35.6 32 33.6 38 35 41.6 40.6 43 43 46 43 47.4 38.4 49 34.4 56 35.6 62 34.6 69 33.6 74 34.8 77.4 38.4 80.4 40.4 83 37.4 85 35.4 90 33.8 95 35.4 99 33.4"} {...pen("var(--pa)", 2, 0.85)} />
      <path d="M8 31C13 27 19 25.6 25 27.2M44 24.6C48 24 52 25 55 27M70 25.4C74 25 78 26 81 28" {...pen("#fff", 1.4)} />
      <path d={low} {...pen("var(--pl)", 0.9)} />
      <path d={`M${side < 0 ? "99.4 36.4" : "99 36.4"}${high}`} {...pen("var(--pl)", 0.9)} />
    </g>
  );
};
export const snow = {
  act: "snow",
  hinge: HINGE,
  seal: [100, 95],
  ...lined(FROST, Evening),
  Pocket: ({ id }) => (
    <Pouch id={id} d={mouth()} seam={null} under={<g fill="var(--p2)">{[[20, 66, 1.6], [34, 82, 1.2], [52, 90, 1.7], [24, 96, 1.2], [66, 108, 1.4], [138, 104, 1.6], [152, 86, 1.2], [168, 74, 1.7], [184, 62, 1.3], [180, 92, 1.4], [124, 114, 1.2], [46, 70, 1]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}</g>}>
      <path d="M6 146V126C40 114 66 118 98 126S160 126 194 114V146Z" fill="var(--pa)" />
      <Fir x={181} y={125} k={0.86} />
      <Fir x={163} y={129} k={0.62} dark="var(--pd)" />
      <Fir x={57} y={125} k={0.6} dark="var(--pd)" />
      <g transform="translate(138 128)">
        <path d="M-7 5V-4L0-10 7-4V5Z" fill="var(--pc)" />
        <path d="M-9.4-2.6 0-11 9.4-2.6 8-1 0-7.6-8-1Z" fill="var(--le-snow)" stroke="var(--pl)" strokeWidth=".5" />
        <path d="M-2.4-2h4.8v4.4h-4.8Z" fill="#ffd98a" />
        <path d="M0-2V2.4M-2.4.2h4.8" {...pen("var(--pc)", 0.6)} />
        <path d="M3.4-9.4v-3.6h2.6v5.8" fill="var(--pc)" />
      </g>
      <path d="M6 146V135C44 125 82 131 112 136S168 137 194 128V146Z" fill="var(--le-snow)" />
      <path d="M6 135C44 125 82 131 112 136S168 137 194 128" {...pen("var(--pl)", 0.7, 0.6)} />
    </Pouch>
  ),
  Flap: ({ id }) => (
    <Leaf id={id} {...FROST} band={4.8} bandInk="var(--pa)">
      <Flake x={62} y={56} k={0.6} ink="var(--pa)" w={1.1} />
      <Flake x={138} y={56} k={0.6} ink="var(--pa)" w={1.1} turn={15} />
    </Leaf>
  ),
  more: {
    "snow-a": { z: 6, pivot: [50, 36], Part: () => <Snowcap /> },
    "snow-b": { z: 6, pivot: [150, 36], Part: () => <Snowcap side={-1} /> },
  },
  spots: { you: [100, 66, 62], stamp: [31, 114], stickers: [[163, 96], [66, 124], [116, 130]] },
};
