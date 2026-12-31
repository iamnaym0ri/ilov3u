import { HINGE } from "../kit.jsx";
import { Leaf, Pouch, R, Tiles, cut, lined, many, mouth, pen, rnd } from "./fine.jsx";

/** Points along a cubic curve. */
const curve = ([x0, y0], [x1, y1], [x2, y2], [x3, y3], n) =>
  many(n + 1, (i) => {
    const t = i / n, s = 1 - t;
    return [s ** 3 * x0 + 3 * s * s * t * x1 + 3 * s * t * t * x2 + t ** 3 * x3, s ** 3 * y0 + 3 * s * s * t * y1 + 3 * s * t * t * y2 + t ** 3 * y3];
  });
const mirror = (points) => points.toReversed().map(([x, y]) => [200 - x, y]);
const BASE = "V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8Z";

// ---------- gingham: a cloth flap cut with pinking shears and sewn down, cherries inside ----------

const PINKED = (() => {
  const half = curve([8, 46], [36, 74], [70, 101], [100, 103], 23);
  const all = [...half, ...mirror(half).slice(1)];
  const teeth = all.slice(1, -1).map(([x, y], i) => {
    const [a, b] = all[i], [c, d] = all[i + 2], long = Math.hypot(c - a, d - b), off = i % 2 ? -1.5 : 1.7;
    return `L${R(x - ((d - b) / long) * off)} ${R(y + ((c - a) / long) * off)}`;
  });
  return { ...cut([8, 46], `${teeth.join("")}L`, [192, 46], 0.95), sewn: `M-8 26C36 74 70 101 100 103S164 74 208 26` };
})();
const Checks = ({ id, turn = "" }) => (
  <Tiles id={id} w={13} h={13} turn={turn} x={3} y={3}>
    <path d="M0 0H6.5V13H0Z" fill="var(--pa)" opacity=".5" />
    <path d="M0 0H13V6.5H0Z" fill="var(--pa)" opacity=".5" />
  </Tiles>
);
const Cherries = ({ id }) => (
  <Tiles id={id} w={40} h={40} x={0} y={-24}>
    {[[11, 11, 1, 0], [30, 30, 0.95, 18]].map(([x, y, k, r]) => (
      <g key={x} transform={`translate(${x} ${y}) rotate(${r}) scale(${k})`}>
        <path d="M-4 4.4C-3.4-1-.6-5 3-7.4 3.4-3 4.2 1 5 3" {...pen("#5f7a3f", 1)} />
        <path d="M3-7.4C6-10 9.4-9 10.6-6.6 7.6-4.8 4.8-5 3-7.4Z" fill="#7f9a58" />
        <circle cx="-4.4" cy="6.4" r="3.5" fill="var(--pb)" />
        <circle cx="5" cy="5.4" r="3.5" fill="var(--pb)" />
        <path d="M-6.4 5.4a2.2 2.2 0 0 1 1.4-1.3M3 4.4a2.2 2.2 0 0 1 1.4-1.3" {...pen("#ffd9d9", 0.9)} />
      </g>
    ))}
    <path d="M30 9.8v2.4M28.8 11h2.4M10 28.8v2.4M8.8 30h2.4" {...pen("var(--le-ink)", 0.9, 0.9)} />
  </Tiles>
);
export const gingham = {
  act: "cloth",
  hinge: HINGE,
  seal: [100, 95],
  ...lined(PINKED, Cherries, { margin: 5 }),
  Pocket: ({ id }) => (
    <Pouch id={id} d={mouth(86, 18)}>
      <path d="M13 34V133.5a5.5 5.5 0 0 0 5.5 5.5H181.5a5.5 5.5 0 0 0 5.5-5.5V34" transform="translate(.3 1)" {...pen("var(--le-hi)", 1.5)} strokeDasharray="4.4 3.1" />
      <path d="M13 34V133.5a5.5 5.5 0 0 0 5.5 5.5H181.5a5.5 5.5 0 0 0 5.5-5.5V34" {...pen("var(--pa)", 1.4)} strokeDasharray="4.4 3.1" />
      <path d={[".X.X.", "XXXXX", "XXXXX", ".XXX.", "..X.."].flatMap((row, j) => [...row].map((c, i) => (c === "X" ? `M${155 + i * 4.4} ${108 + j * 4.4}l3.2 3.2M${158.2 + i * 4.4} ${108 + j * 4.4}l-3.2 3.2` : ""))).join("")} {...pen("var(--pb)", 1.25, 0.9)} />
    </Pouch>
  ),
  Flap: ({ id }) => (
    <Leaf id={id} {...PINKED}>
      <Checks id={`${id}k`} turn="rotate(45 100 34)" />
      <path d="M40 30C44 48 50 60 60 74L50 68C42 56 36 44 32 30ZM150 30C148 48 142 62 132 78L142 72C150 60 156 46 158 30ZM92 30C94 52 94 70 90 92H97C100 70 100 50 99 30Z" fill="var(--le-sh)" opacity=".07" />
      <g transform="translate(100 34) scale(.915 .9) translate(-100 -34)">
        <path d={PINKED.sewn} transform="translate(.4 1.1)" {...pen("var(--le-sh)", 1.6, 0.3)} strokeDasharray="4.6 3.2" />
        <path d={PINKED.sewn} {...pen("var(--le-stitch)", 1.7)} strokeDasharray="4.6 3.2" />
      </g>
      <rect x="69" y="46.6" width="62" height="19" rx="1.6" fill="var(--le-sh)" opacity=".2" transform="translate(.6 1.4)" />
      <rect x="69" y="46.6" width="62" height="19" rx="1.6" fill="var(--p2)" stroke="var(--pl)" strokeWidth=".7" />
      <path d="M71.6 49.4V62.8M128.4 49.4V62.8" {...pen("var(--pa)", 1)} strokeDasharray="2 1.8" />
    </Leaf>
  ),
  spots: { you: [100, 60, 80], stamp: [33, 116], stickers: [[68, 126], [132, 127], [158, 90]] },
};

// ---------- petals: a flap of three petals, pressed ones tucked under it, a hedge in bloom inside ----------

const BLOOM = cut([6.4, 45], "C9 68 34 86 61 71.5C63.6 92 80 106 100 106S136.4 92 139 71.5C166 86 191 68 ", [193.6, 45], 1);
/** A pressed flower with five petals, each a little its own. */
const Pressed = ({ x, y, k = 1, turn = 0, petal = "var(--pc)", heart = "var(--pb)" }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>
    {many(5, (i) => (
      <g key={i} transform={`rotate(${i * 72 + (rnd(i, 21) - 0.5) * 12}) scale(${R(0.92 + rnd(i, 22) * 0.16)})`}>
        <path d="M0-1C-4.6-3.4-5.4-9-2.6-11.6-1-12.6-.4-11 0-10.6.4-11 1.4-12.6 3-11.4 5.6-8.6 4.4-3.4 0-1Z" fill={petal} />
        <path d="M0-2.4V-8M-1-3-2.4-7.4M1-3 2.4-7.4" {...pen(heart, 0.5, 0.5)} />
      </g>
    ))}
    <circle r="2.5" fill={heart} />
    <path d="M-1 0h.01M1-.8h.01M.6 1.2h.01" {...pen("var(--p2)", 0.9)} />
  </g>
);
const Sprig = ({ x, y, k = 1, turn = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>
    <path d="M0 14C-1 5 0-5 5-14" {...pen("var(--pb)", 1.2)} />
    <path d="M-.4 6C-6 6.6-10 3.4-11-1-6-2-1.6 1-.4 6ZM0 1C5 1 9-2.4 9.4-6.6 4.6-7 .6-3.6 0 1ZM.8-4C-4-4.4-7-8-7-12-2.6-12 .4-8.6.8-4ZM5-14C2.4-17.6 3-21.6 5.6-23.6 8.4-21 8-17 5-14Z" fill="var(--pb)" />
    <path d="M-.4 6-8 1M0 1 7-4.6M.8-4-5-10" {...pen("var(--p2)", 0.5, 0.5)} />
  </g>
);
const PETAL = "M0 9C-5 6.6-8 1-6.6-4-5.4-8-2.4-10 0-8.4 2.4-10 5.6-8.4 6.6-4.4 8 .6 5 6.6 0 9Z";
const Petal = ({ x, y, turn, id }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <linearGradient id={`${id}-z`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="var(--pa)" />
      <stop offset="1" stopColor="var(--le-blush)" />
    </linearGradient>
    <path d={PETAL} transform="translate(.8 1.4) scale(1.35)" fill="var(--le-sh)" opacity=".2" />
    <path d={PETAL} transform="scale(1.35)" fill={`url(#${id}-z)`} stroke="#c9687c" strokeWidth=".6" />
    <path d="M0 10C-.6 4-.6-2 0-9M-1 8C-4 3-5-1-5-5M1 8C4 3 5-1 5-5" {...pen("#c9687c", 0.5, 0.55)} />
  </g>
);
const Hedge = ({ id }) => (
  <Tiles id={id} w={58} h={50} x={5} y={-19}>
    <Sprig x={12} y={28} turn={-20} k={0.8} />
    <Sprig x={45} y={12} turn={30} k={0.72} />
    <Sprig x={42} y={42} turn={-70} k={0.72} />
    <Pressed x={27} y={13} k={0.86} turn={10} petal="var(--le-ink)" heart="var(--pc)" />
    <Pressed x={51} y={33} k={0.72} turn={40} />
    <Pressed x={-7} y={33} k={0.72} turn={40} />
    <Pressed x={24} y={41} k={0.6} turn={70} petal="var(--pa)" heart="var(--le-ink)" />
  </Tiles>
);
export const petals = {
  act: "petals",
  hinge: HINGE,
  seal: [100, 95],
  ...lined(BLOOM, Hedge),
  Pocket: ({ id }) => (
    <Pouch id={id} d={`M6 44C6 39 9 38 12 41C26 56 44 62 62 60C68 74 82 84 100 84S132 74 138 60C156 62 174 56 188 41C191 38 194 39 194 44${BASE}`} seam="M8 145C10 118 44 98 100 98S190 118 192 145">
      <Sprig x={176} y={124} turn={16} k={0.86} />
      <Sprig x={146} y={134} turn={-62} k={0.7} />
      <Pressed x={163} y={128} k={0.98} turn={12} />
      <Pressed x={148.5} y={120} k={0.62} turn={50} petal="var(--pa)" heart="var(--pc)" />
    </Pouch>
  ),
  Flap: ({ id }) => (
    <Leaf id={id} {...BLOOM}>
      {["34 70 62", "100 84 78", "166 70 62"].map((at, i) => {
        const [x, y, w] = at.split(" ").map(Number);
        return (
          <g key={x}>
            <radialGradient id={`${id}-${i}`} gradientUnits="userSpaceOnUse" cx={x} cy={y - 40} r={w * 0.86}>
              <stop offset=".45" stopColor="var(--pa)" stopOpacity="0" />
              <stop offset="1" stopColor="var(--pa)" stopOpacity=".5" />
            </radialGradient>
          </g>
        );
      })}
      <path d="M-2 28H61V71.5C34 86 9 68 6.4 45Z" fill={`url(#${id}-0)`} />
      <path d="M202 28H139V71.5C166 86 191 68 193.6 45Z" fill={`url(#${id}-2)`} />
      <path d="M61 71.5C58 56 62 42 72 32H128C138 42 142 56 139 71.5C136.4 92 120 106 100 106S63.6 92 61 71.5Z" fill="var(--p2)" />
      <path d="M61 71.5C58 56 62 42 72 32H128C138 42 142 56 139 71.5C136.4 92 120 106 100 106S63.6 92 61 71.5Z" fill={`url(#${id}-1)`} />
      <path d="M61 71.5C58 56 62 42 72 32M139 71.5C142 56 138 42 128 32" transform="translate(0 0)" {...pen("var(--pl)", 1)} />
      <path d="M58.6 69C55.6 54 59.6 42 69 32M141.4 69C144.4 54 140.4 42 131 32" {...pen("var(--le-sh)", 3, 0.09)} />
      <path d="M100 34V74M90 34C87 50 84 64 80 80M110 34C113 50 116 64 120 80M81 34C75 48 71 58 70 72M119 34C125 48 129 58 130 72M40 34C36 48 34 58 34 70M50 34C48 46 48 54 50 64M28 35C22 46 20 54 20 60M160 34C164 48 166 58 166 70M150 34C152 46 152 54 150 64M172 35C178 46 180 54 180 60" {...pen("var(--pl)", 0.6, 0.42)} />
    </Leaf>
  ),
  more: {
    "petal-a": { z: 4, pivot: [47, 84], Part: ({ id }) => <Petal x={47} y={84} turn={28} id={id} /> },
    "petal-b": { z: 4, pivot: [154, 83], Part: ({ id }) => <Petal x={154} y={83} turn={-36} id={id} /> },
  },
  spots: { you: [100, 60, 62], stamp: [31, 119], stickers: [[163, 126], [66, 128], [128, 130]] },
};

// ---------- dotted: one big round flap with pearls along its edge ----------

const ROUND = cut([6.4, 44], "C12 82 54 104 100 104S188 82 ", [193.6, 44], 2.4);
const Big = ({ id }) => (
  <Tiles id={id} w={22} h={22} x={0} y={-1}>
    <circle cx="5.5" cy="5.5" r="3.7" fill="var(--le-ink)" opacity=".94" />
    <circle cx="16.5" cy="16.5" r="3.7" fill="var(--pi)" />
    <circle cx="16.5" cy="5.5" r="1" fill="var(--pi)" />
    <circle cx="5.5" cy="16.5" r="1" fill="var(--pi)" />
  </Tiles>
);
const Small = ({ id }) => (
  <Tiles id={id} w={12} h={12} x={1} y={2}>
    <circle cx="3" cy="3" r="1.45" fill="var(--pa)" />
    <circle cx="9" cy="9" r="1.45" fill="var(--pa)" />
  </Tiles>
);
export const dotted = {
  act: "flap",
  hinge: HINGE,
  seal: [100, 95],
  ...lined(ROUND, Big, { ground: "var(--le-deep)" }),
  Pocket: ({ id }) => <Pouch id={id} d={`M6 44C6 39 9 38 12 41C32 66 64 84 100 84S168 66 188 41C191 38 194 39 194 44${BASE}`} seam="M8 145C16 118 52 100 100 100S184 118 192 145" under={<Small id={`${id}s`} />} />,
  Flap: ({ id }) => (
    <Leaf id={id} {...ROUND}>
      <path d="M-6 26C8 80 54 104 100 104S192 80 206 26" transform="translate(100 34) scale(.9 .87) translate(-100 -34)" {...pen("var(--pa)", 7.4, 0.5)} />
      <path d="M-6 26C8 80 54 104 100 104S192 80 206 26" transform="translate(100 34) scale(.9 .87) translate(-100 -34)" {...pen("var(--pb)", 3.5, 0.9)} strokeDasharray=".01 7.3" />
      <path d="M-6 26C8 80 54 104 100 104S192 80 206 26" transform="translate(99.6 33.4) scale(.9 .87) translate(-100 -34)" {...pen("#fff", 1.2, 0.75)} strokeDasharray=".01 7.3" />
    </Leaf>
  ),
  spots: { you: [100, 60, 90], stamp: [31, 119], stickers: [[163, 120], [66, 130], [134, 130]] },
};

// ---------- pressed fern: the flap is a leaf, a frond held by the wax, ferns inside ----------

const LEAF = cut([7.6, 44.6], "C22 72 62 90 90 102.6C95 105 98 106.4 100 108C102 106.4 105 105 110 102.6C138 90 178 72 ", [192.4, 44.6], 1.5);
/** Its ribs, pressed into the paper: from the middle down towards the tip. */
const VEINS = `M100 33V106${[[34, 24, 60], [45, 43, 74.5], [57, 59, 86], [69, 75, 96]].map(([y, x, end]) => [x, 200 - x].map((to) => `M100 ${y}C${R(100 + (to - 100) * 0.3)} ${R(y + 3)} ${R(100 + (to - 100) * 0.72)} ${R(end - 11)} ${to} ${end}`).join("")).join("")}`;
/** A frond, `tall` from its foot at 0,0. */
const Frond = ({ tall = 84, n = 13, wide = 15, bend = 7, a = "var(--pa)", b = "var(--pb)", rib = "var(--pb)", vein = "var(--p2)" }) => {
  const at = (t) => [R(bend * Math.sin(t * 2.1)), R(-tall * t)];
  return (
    <g>
      <path d={`M0 0${many(10, (i) => `L${at((i + 1) / 10).join(" ")}`).join("")}`} {...pen(rib, 1.3)} />
      {many(n, (i) => {
        const t = 0.15 + (i / n) * 0.84, [x, y] = at(t), size = (1 - Math.abs(t - 0.34) * 1.32) * wide + 1.6, lean = 20 + t * 36;
        const leaf = `M0 0C${R(size * 0.2)} ${R(-size * 0.26)} ${R(size * 0.66)} ${R(-size * 0.24)} ${R(size)} ${R(-size * 0.04)} ${R(size * 0.7)} ${R(size * 0.19)} ${R(size * 0.25)} ${R(size * 0.22)} 0 0Z`;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            {[`rotate(${R(-lean)})`, `scale(-1 1) rotate(${R(-lean - 5)})`].map((turn, k) => (
              <g key={turn} transform={turn}>
                <path d={leaf} fill={(i + k) % 3 === 1 ? b : a} />
                {vein && <path d={`M${R(size * 0.12)} 0 ${R(size * 0.8)} ${R(-size * 0.04)}`} {...pen(vein, 0.45, 0.55)} />}
              </g>
            ))}
          </g>
        );
      })}
    </g>
  );
};
const Ferns = ({ id }) => (
  <Tiles id={id} w={46} h={56} x={-3} y={-34}>
    {[[12, 50, 14, 1], [36, 22, -16, 1], [36, 78, -16, 1]].map(([x, y, r]) => (
      <g key={y} transform={`translate(${x} ${y}) rotate(${r})`}>
        <Frond tall={42} n={9} wide={11} bend={3} a="var(--pd)" b="var(--pa)" rib="var(--pd)" vein={null} />
      </g>
    ))}
  </Tiles>
);
export const fern = {
  act: "sprig",
  hinge: HINGE,
  seal: [100, 95],
  closerAt: [100, 95],
  ...lined(LEAF, Ferns),
  Pocket: ({ id }) => (
    <Pouch id={id} d={`M6 44C6 39 9 38 12 41C32 64 62 78 86 86C95 89 105 89 114 86C138 78 168 64 188 41C191 38 194 39 194 44${BASE}`} seam={null}>
      <path d="M12.6 34V134a5.4 5.4 0 0 0 5.4 5.4H182a5.4 5.4 0 0 0 5.4-5.4V34" {...pen("var(--pd)", 1.3)} />
      <path d="M15.6 34V131.6a4.8 4.8 0 0 0 4.8 4.8H179.6a4.8 4.8 0 0 0 4.8-4.8V34" {...pen("var(--pd)", 0.6)} />
    </Pouch>
  ),
  Flap: ({ id }) => (
    <Leaf id={id} {...LEAF}>
      <path d={VEINS} transform="translate(0 1)" {...pen("var(--le-hi)", 1.2)} />
      <path d={VEINS} {...pen("var(--pl)", 0.8, 0.42)} />
    </Leaf>
  ),
  Closer: () => (
    <g transform="translate(63 131) rotate(47)">
      <g transform="translate(1.6 1.6)" opacity=".16">
        <Frond tall={106} wide={17} n={15} a="var(--le-sh)" b="var(--le-sh)" rib="var(--le-sh)" vein={null} />
      </g>
      <path d="M0 0C-.6 4-1 7-2.6 10" {...pen("var(--pb)", 1.6)} />
      <Frond tall={106} wide={17} n={15} />
    </g>
  ),
  spots: { you: [100, 56, 80], stamp: [32, 114], stickers: [[160, 118], [84, 132], [128, 128]] },
};

// ---------- meadow: a flap like a row of hills, flowers along the foot, a butterfly on it ----------

const HILLS = cut([6.6, 47], "C22 60 42 58 58 69C74 81 82 101 102 101S130 82 146 73C164 63 178 66 ", [193.4, 49], 0.9);
const Poppy = ({ x, y, k = 1, turn = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>
    <path d="M-6.6-1.4C-8.6-6-5-9.4-.6-7.6 3-10.2 8.6-7.4 6.6-1.4 5 3.4-5 3.4-6.6-1.4Z" fill="var(--pb)" />
    <path d="M-6.6-1.4C-4-4.6-1.4-3.4 0-1.4 1.6-4 4.4-4.2 6.6-1.4 5 3.4-5 3.4-6.6-1.4Z" fill="#a52f28" opacity=".45" />
    <path d="M-1.6-2.6h.01M0-3.6h.01M1.6-2.6h.01" {...pen("var(--pk)", 1.1, 0.8)} />
  </g>
);
const Corn = ({ x, y, k = 1, turn = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>
    {[-66, -40, -14, 14, 40, 66].map((r) => <path key={r} d="M0 1C-2.2-2.4-2.6-6.6-2-8.6L-.6-7.4 0-9 .6-7.4 2-8.6C2.6-6.6 2.2-2.4 0 1Z" transform={`rotate(${r})`} fill="var(--pc)" />)}
    <path d="M-2 0h4L1.2 4.4h-2.4Z" fill="var(--pa)" />
    <path d="M-1.4-1.6-2.4-4M0-1.8V-4.6M1.4-1.6 2.4-4" {...pen("#3f569b", 0.6)} />
  </g>
);
const Daisy = ({ x, y, k = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    {many(9, (i) => <path key={i} d="M0-1C-1.8-3-1.8-6 0-7.2 1.8-6 1.8-3 0-1Z" transform={`rotate(${i * 40})`} fill="#fffdf4" stroke="var(--pl)" strokeWidth=".35" />)}
    <circle r="2.1" fill="var(--pd)" />
  </g>
);
const Wheat = ({ x, y, k = 1, turn = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`} fill="var(--pd)">
    {[0, 4, 8].map((d) => <path key={d} d={`M0 ${d}C-3.2 ${d - 0.8}-4 ${d - 4}-3.2 ${d - 5.6} 0 ${d - 4} 0 ${d}ZM0 ${d}C3.2 ${d - 0.8} 4 ${d - 4} 3.2 ${d - 5.6} 0 ${d - 4} 0 ${d}Z`} />)}
    <path d="M0-4C-1.6-5.6-1.2-8 0-9.6 1.2-8 1.6-5.6 0-4Z" />
  </g>
);
const Liberty = ({ id }) => (
  <Tiles id={id} w={54} h={44} x={-4} y={-15}>
    {[[6, 8, 20], [30, 18, -40], [46, 6, 60], [14, 32, 110], [40, 36, 10], [24, 40, -80]].map(([x, y, r]) => (
      <path key={x} transform={`translate(${x} ${y}) rotate(${r})`} d="M0 7C-1 3-1-2 1-6M0 3C-4 3-6 0-6-3-3-3-.6 0 0 3ZM0-1C4-1 6-4 6-7 3-7 .6-4 0-1Z" fill="#dfe6b8" fillOpacity=".75" stroke="#dfe6b8" strokeWidth=".7" strokeOpacity=".8" />
    ))}
    <Poppy x={16} y={12} k={0.78} turn={-14} />
    <Poppy x={46} y={31} k={0.7} turn={20} />
    <Corn x={36} y={9} k={0.72} turn={16} />
    <Corn x={5} y={27} k={0.66} turn={-24} />
    <Daisy x={27} y={29} k={0.78} />
    <Daisy x={2} y={3} k={0.6} />
    <Daisy x={56} y={3} k={0.6} />
    <circle cx="51" cy="17" r="1.3" fill="var(--pd)" />
    <circle cx="12" cy="40" r="1.3" fill="var(--pd)" />
    <circle cx="25" cy="3" r="1.1" fill="var(--pd)" />
  </Tiles>
);
const Verge = () => (
  <>
    <path d="M6 146V137C40 129 70 134 100 136S164 131 194 136V146Z" fill="var(--pa)" opacity=".34" />
    {many(27, (i) => {
      const x = 9 + i * 7 + (rnd(i, 31) - 0.5) * 4, side = Math.abs(x - 100) / 94, tall = 10 + side * 17 + rnd(i, 32) * 12, bend = (rnd(i, 33) - 0.5) * 9, y = 147 - tall;
      const kind = ["grass", "poppy", "grass", "corn", "wheat", "grass", "daisy"][i % 7];
      return (
        <g key={i}>
          <path d={`M${R(x)} 147Q${R(x - bend * 0.3)} ${R(147 - tall * 0.55)} ${R(x + bend)} ${R(y)}`} {...pen("var(--pa)", kind === "grass" ? 1.5 : 1.1)} />
          {kind === "grass" && <path d={`M${R(x)} 147Q${R(x + bend)} ${R(147 - tall * 0.4)} ${R(x - bend)} ${R(147 - tall * 0.72)}`} {...pen("var(--pa)", 1.2, 0.8)} />}
          {kind === "poppy" && <Poppy x={R(x + bend)} y={R(y)} k={0.92} turn={R(bend * 2)} />}
          {kind === "corn" && <Corn x={R(x + bend)} y={R(y)} k={0.86} turn={R(bend * 2)} />}
          {kind === "daisy" && <Daisy x={R(x + bend)} y={R(y)} k={0.82} />}
          {kind === "wheat" && <Wheat x={R(x + bend)} y={R(y)} k={0.86} turn={R(bend * 2.4)} />}
        </g>
      );
    })}
  </>
);
export const meadow = {
  act: "butterfly",
  hinge: HINGE,
  seal: [101, 91],
  closerAt: [152, 67],
  ...lined(HILLS, Liberty),
  Pocket: ({ id }) => (
    <Pouch id={id} d={`M6 44C6 39.6 8.6 39 12 40.6C28 48 44 48 60 58C76 69 86 81 102 81S128 70 144 61C160 53 174 54 188 42C191.4 39.4 194 40 194 44.6${BASE}`} seam={null}>
      <Verge />
    </Pouch>
  ),
  Flap: ({ id }) => <Leaf id={id} {...HILLS} band={4.6} bandInk="var(--pa)" />,
  Closer: () => (
    <g transform="translate(152 66) rotate(14)">
      <g fill="var(--le-sh)" opacity=".18" transform="translate(1.4 2)">
        <path d="M0 0C-3-9-14-11-14-3-14 3-5 3 0 0ZM0 0C3-9 14-11 14-3 14 3 5 3 0 0ZM0 0C-3 1-8 6-5 9-2 10 0 5 0 0ZM0 0C3 1 8 6 5 9 2 10 0 5 0 0Z" />
      </g>
      <path d="M0 0C-3-9-14-11-14-3-14 3-5 3 0 0ZM0 0C3-9 14-11 14-3 14 3 5 3 0 0Z" fill="var(--pd)" stroke="#a9742a" strokeWidth=".7" strokeLinejoin="round" />
      <path d="M0 0C-3 1-8 6-5 9-2 10 0 5 0 0ZM0 0C3 1 8 6 5 9 2 10 0 5 0 0Z" fill="var(--pb)" stroke="#8d3026" strokeWidth=".6" strokeLinejoin="round" />
      <path d="M-2-1.4C-5-5-9-6.6-12-5.4M-2-.8C-6-2-9-1.6-11 .4M2-1.4C5-5 9-6.6 12-5.4M2-.8C6-2 9-1.6 11 .4" {...pen("#a9742a", 0.55, 0.8)} />
      <path d="M-11.6-4.4h.01M11.6-4.4h.01" {...pen("#fff6dc", 1.7)} />
      <path d="M0-4V6.4" {...pen("#4a3524", 1.5)} />
      <path d="M0-4C-1-7-3-8.6-4.6-9M0-4C1-7 3-8.6 4.6-9" {...pen("#4a3524", 0.7)} />
    </g>
  ),
  spots: { you: [92, 58, 74], stamp: [31, 112], stickers: [[166, 104], [66, 112], [136, 112]] },
};
