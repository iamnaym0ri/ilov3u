import { HINGE } from "../kit.jsx";
import { HEART, Leaf, Pouch, R, SIDES, Tiles, cut, lined, many, mouth, pen, rnd } from "./fine.jsx";

// ---------- cream: the classic, a pointed flap over four folds, roses inside ----------

const CREAM = cut([9.6, 45.4], "C38 65 65 85.5 89 101.4C95.8 106 104.2 106 111 101.4C135 85.5 162 65 ", [190.4, 45.4]);
/** An old rose, engraved: five outer petals, three inner ones, a turned heart. */
const EngravedRose = ({ x, y, k = 1, turn = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>
    <path d="M-7 5C-13 5-15 10-20 10-18 5-13 1-7 3ZM7 4C12 6 14 11 19 12 18 6 13 1 8 2ZM2-7C3-12 7-14 8-18 3-17-1-13-1-8Z" fill="var(--le-rose)" opacity=".34" />
    <path d="M-8 4-16 8.4M8 4 15.4 9.6M1-8 5.6-15" {...pen("var(--le-ink)", 0.7, 0.7)} />
    <path d="M0-9C4-11 9-8 8.6-3.8 12-1 10.6 5 6 6 4 10-3 10.4-5 7-10 6.6-12 1-8.8-2.4-9.6-7-4-10.6 0-9Z" fill="var(--le-ink)" opacity=".62" />
    <path d="M0-9C4-11 9-8 8.6-3.8 12-1 10.6 5 6 6 4 10-3 10.4-5 7-10 6.6-12 1-8.8-2.4-9.6-7-4-10.6 0-9Z" {...pen("var(--le-rose)", 0.8, 0.62)} />
    <path d="M8.6-3.8C5-7-2-7-4.6-3M6 6C8-.6 5-3.6 4-4M-5 7C.6 8 4.6 5 5.6 1.4M-8.8-2.4C-8 3-3 6.4 2 5.4" {...pen("var(--le-rose)", 0.75, 0.5)} />
    <path d="M-1.8.8C-2.6-1.6.4-3.4 2-1.6 3.4.4 1 3.4-1.4 2.6-4 1.4-3.6-2.4-1-3.6" {...pen("var(--le-rose)", 0.85, 0.66)} />
  </g>
);
const Roses = ({ id }) => (
  <Tiles id={id} w={50} h={44} x={-1} y={-21}>
    <EngravedRose x={13} y={12} />
    <EngravedRose x={38} y={34} k={0.94} turn={160} />
    <g fill="var(--le-rose)" opacity=".4">
      <circle cx="37" cy="9" r="1.1" />
      <circle cx="41.4" cy="12.4" r=".8" />
      <circle cx="12" cy="34" r="1.1" />
      <circle cx="8" cy="31" r=".8" />
    </g>
  </Tiles>
);
export const cream = {
  act: "flap",
  hinge: HINGE,
  seal: [100, 96],
  ...lined(CREAM, Roses),
  Pocket: ({ id }) => <Pouch id={id} d={mouth()} />,
  Flap: ({ id }) => <Leaf id={id} {...CREAM} band={5.4} />,
  spots: { you: [100, 60, 84], stamp: [31, 117], stickers: [[163, 116], [66, 130], [134, 131]] },
};

// ---------- lined: a page from an exercise book, its flap a round tab, writing practice inside ----------

const LINED = cut([8.4, 45], "L58 63.4C67 67 70.4 71 72.4 78.6C76 96 86 106.6 100 106.6S124 96 127.6 78.6C129.6 71 133 67 142 63.4L", [191.6, 45], 0.4);
/** The first thing one learns to write: a row of loops, a row of waves. */
const Loops = ({ id }) => (
  <Tiles id={id} w={13} h={46} x={6} y={-13}>
    <path d="M0 3H13M0 19H13M0 26H13M0 42H13" {...pen("var(--le-ink)", 0.9)} />
    <path d="M0 11H13M0 34H13" {...pen("var(--le-ink)", 0.7, 0.8)} strokeDasharray="2.5 1.83" />
    <path d="M-13 19C-4.6 17.6 1.4 7.6-1.4 4-4 1.4-6.6 7-5.2 12.6-3.8 18.4-2 19 0 19 8.4 17.6 14.4 7.6 11.6 4 9 1.4 6.4 7 7.8 12.6 9.2 18.4 11 19 13 19 21.4 17.6 27.4 7.6 24.6 4 22 1.4 19.4 7 20.8 12.6" {...pen("var(--le-pen)", 1.15, 0.62)} />
    <path d="M-3.25 34C-1.6 34-1.2 42 0 42S1.6 34 3.25 34 5.2 42 6.5 42 8.1 34 9.75 34 11.7 42 13 42 14.6 34 16.25 34" {...pen("var(--le-pen)", 1.15, 0.62)} />
  </Tiles>
);
/** Ruled in pale blue, with the red margin: the flap's lines run on over the pocket. */
const Ruled = () => (
  <>
    <path d={many(12, (i) => `M4 ${42.5 + i * 9.5}H196`).join("")} {...pen("var(--pa)", 1.1)} />
    <path d="M35 30V150" {...pen("var(--pb)", 1.2)} />
  </>
);
const Hole = ({ y }) => (
  <g>
    <circle cx="18" cy={y} r="4" fill="var(--pi)" />
    <path d={`M14.2 ${y + 0.4}A3.9 3.9 0 0 1 21.8 ${y - 0.6}`} {...pen("var(--le-sh)", 1.6, 0.4)} />
    <circle cx="18" cy={y} r="4" {...pen("var(--pl)", 0.8)} />
  </g>
);
export const ruled = {
  act: "flap",
  hinge: HINGE,
  seal: [100, 86],
  ...lined(LINED, Loops),
  Pocket: ({ id }) => (
    <Pouch id={id} d="M6 42C6 37.6 9 36.6 13 38.2L66 60C76 64 80 70 84 77C88 83.6 93 86 100 86S112 83.6 116 77C120 70 124 64 134 60L187 38.2C191 36.6 194 37.6 194 42V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8Z" seam={SIDES} under={<Ruled />}>
      <Hole y={67} />
      <Hole y={89} />
      <g transform="translate(158 91) rotate(9)" {...pen("var(--pb)", 1.5)}>
        <path d="M.6 8C-7 3.6-10-1.4-7.6-5-5.4-8-1.2-6.8 0-3 1.4-7 6-8.4 8-5 10-1.4 6.6 4 .2 8.4" />
        <path d="M-5.6-2.4-3-5M-5 1.4 1-4.6M-2.4 3.8 5.4-4M.6 5.8 7.4-1.2" strokeWidth=".9" opacity=".7" />
      </g>
    </Pouch>
  ),
  Flap: ({ id }) => (
    <Leaf id={id} {...LINED}>
      <Ruled />
    </Leaf>
  ),
  spots: { you: [104, 58, 70], stamp: [31, 117], stickers: [[161, 124], [70, 128], [128, 124]] },
};

// ---------- little squares: cut along the squares with scissors, a blueprint of a heart inside ----------

const Q = 10.5;
const STEPS = [[31.75, 45.5], [52.75, 56], [63.25, 66.5], [73.75, 77], [84.25, 87.5]];
const GRID = (() => {
  const down = STEPS.map(([x, y]) => `H${x}V${y + Q}`).join("");
  const up = STEPS.toReversed().map(([x, y]) => `H${200 - x}V${y}`).join("");
  return { rim: `M14 32C9.5 32 6 35.2 6 39.6V45.5${down}${up}H194V39.6C194 35.2 190.5 32 186 32`, hem: `M-4 45.5${down}${up}H204` };
})();
const squares = (w, h) => (
  <path d={many(w, (i) => `M${10.75 + i * Q} 28V150`).join("") + many(h, (i) => `M0 ${35 + i * Q}H200`).join("")} {...pen("var(--pa)", 0.9)} />
);
const Blueprint = ({ id }) => (
  <>
    <Tiles id={`${id}q`} w={5.25} h={5.25} x={0.25} y={-1.75}>
      <path d="M0 0H5.25M0 0V5.25" stroke="var(--le-ink)" strokeWidth=".45" opacity=".4" />
    </Tiles>
    <Tiles id={id} w={63} h={52.5} x={5.5} y={-22.75}>
      {[[21, 22, 1], [52.5, 48.25, 0.6], [52.5, -4.25, 0.6]].map(([x, y, k]) => (
        <g key={y} transform={`translate(${x} ${y}) scale(${k})`} {...pen("var(--le-ink)", 1 / k, 0.92)}>
          <path d="M0 15C-14 6-17-3-13-9-9-14-2.4-12 0-5.4 2.4-12 9-14 13-9 17-3 14 6 0 15Z" />
          <g strokeWidth={0.5 / k} opacity=".8">
            <circle cx="-7" cy="-4.4" r="8" strokeDasharray="1.6 1.4" />
            <circle cx="7" cy="-4.4" r="8" strokeDasharray="1.6 1.4" />
            <path d="M0-17V20M-20-4.4H20M-15 17.6H15M-15 15.8v3.6M15 15.8v3.6" />
          </g>
        </g>
      ))}
    </Tiles>
  </>
);
const PIXELS = [".XX.XX.", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."];
export const grid = {
  act: "flap",
  hinge: HINGE,
  seal: [100, 92],
  ...lined(GRID, Blueprint, { ground: "var(--le-deep)", margin: 4 }),
  Pocket: ({ id }) => (
    <Pouch id={id} d="M6 42C6 38 8.4 36.4 12 37.4C28 40 44 45 54 51C68 60 76 74 86 80C94 84.6 106 84.6 114 80C124 74 132 60 146 51C156 45 172 40 188 37.4C191.6 36.4 194 38 194 42V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8Z" seam={SIDES} under={squares(18, 11)}>
      <g fill="var(--pb)">
        {PIXELS.flatMap((row, j) => [...row].map((c, i) => (c === "X" ? <rect key={`${i}-${j}`} x={142 + i * 5.25} y={98 + j * 5.25} width="4.7" height="4.7" rx=".6" opacity={0.62 + rnd(i, j + 2) * 0.38} /> : null)))}
      </g>
    </Pouch>
  ),
  Flap: ({ id }) => (
    <Leaf id={id} {...GRID}>
      {squares(18, 8)}
    </Leaf>
  ),
  spots: { you: [100, 58, 80], stamp: [31, 117], stickers: [[66, 128], [120, 130], [174, 78]] },
};

// ---------- laid: a deep square flap, its edge painted burgundy, damask inside ----------

const LAID = cut([6, 44], "V89C6 94.6 9.4 98 15 98H185C190.6 98 194 94.6 194 89V", [194, 44]);
LAID.rim = "M14 32C9.5 32 6 35.4 6 40V88C6 94 9.8 98 16 98H184C190.2 98 194 94 194 88V40C194 35.4 190.5 32 186 32";
LAID.hem = "M6 10V88C6 94 9.8 98 16 98H184C190.2 98 194 94 194 88V10";
const Mould = ({ y = 34, n = 32 }) => (
  <>
    <path d={many(n, (i) => `M0 ${R(y + i * 3.6)}H200`).join("")} stroke="var(--pa)" strokeWidth=".8" opacity=".85" />
    <path d={many(8, (i) => `M${12.5 + i * 25} 28V150`).join("")} stroke="var(--pb)" strokeWidth=".7" opacity=".2" />
  </>
);
const Damask = ({ id }) => (
  <Tiles id={id} w={34} h={46} x={-2} y={-20}>
    {[[17, 23], [0, 0], [34, 0], [0, 46], [34, 46]].map(([x, y]) => (
      <g key={`${x}${y}`} transform={`translate(${x} ${y})`}>
        <path d="M0-21C9-14 15-8 15 1 15 9 8 15 0 21-8 15-15 9-15 1-15-8-9-14 0-21Z" {...pen("var(--pb)", 0.9, 0.5)} />
        <g fill="var(--pb)" opacity=".62">
          <path d="M0-14C3-10 3.4-6 0-2-3.4-6-3-10 0-14Z" />
          <path d="M-1.4-1C-6-1-10-5-9.4-10-5.4-9.4-2-6-1.4-1ZM1.4-1C6-1 10-5 9.4-10 5.4-9.4 2-6 1.4-1Z" />
          <path d={HEART} transform="translate(0 5.6) scale(.62)" />
          <path d="M0 12.4C-3 11.4-6 9.4-7.4 5.6M0 12.4C3 11.4 6 9.4 7.4 5.6" fill="none" stroke="var(--pb)" strokeWidth="1.1" strokeLinecap="round" />
          <circle cy="15.4" r="1.2" />
        </g>
      </g>
    ))}
  </Tiles>
);
export const laid = {
  act: "flap",
  hinge: HINGE,
  seal: [100, 97],
  ...lined(LAID, Damask, { margin: 5 }),
  Pocket: ({ id }) => (
    <Pouch id={id} d="M6 44C6 40 8 39 11 41C22 50 34 78 60 80H140C166 78 178 50 189 41C192 39 194 40 194 44V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8Z" seam={SIDES} under={<Mould />}>
      <g transform="translate(161 121)" {...pen("var(--pb)", 1, 0.85)}>
        <circle r="15" />
        <circle r="12.6" strokeWidth=".6" />
        <path d={HEART} transform="translate(0 1.4) scale(.72)" />
        <path d="M-7.6 7.4q3.8 3 7.6 3t7.6-3" strokeWidth=".7" />
      </g>
    </Pouch>
  ),
  Flap: ({ id }) => (
    <Leaf
      id={id}
      {...LAID}
      over={<path d="M7.4 40V88C7.4 93.2 10.6 96.6 16 96.6H184C189.4 96.6 192.6 93.2 192.6 88V40" {...pen("var(--pi)", 2)} />}
    >
      <Mould n={19} />
    </Leaf>
  ),
  spots: { you: [100, 62, 120], stamp: [31, 120], stickers: [[161, 122], [66, 130], [130, 130]] },
};

// ---------- monogram: a curved flap with a double rule, laurel round the seal, pinstripes inside ----------

const MONO = cut([9.4, 45.4], "C36 46 50 51 59 62.6C68 74.6 80 85 92.4 101.2C96.6 106.2 103.4 106.2 107.6 101.2C120 85 132 74.6 141 62.6C150 51 164 46 ", [190.6, 45.4], 0.05);
const Pinstripes = ({ id }) => (
  <Tiles id={id} w={20} h={24} x={0} y={-2}>
    <path d="M2 0V24M18 0V24" stroke="var(--le-ink)" strokeWidth=".9" opacity=".42" />
    <path d={HEART} transform="translate(10 6) scale(.36)" fill="var(--le-ink)" opacity=".62" />
    <path d="M10 15v5M7.5 17.5h5" {...pen("var(--le-ink)", 0.8, 0.5)} />
  </Tiles>
);
/** One branch of the laurel, round the seal's right side; the other is its mirror. */
const Laurel = () => (
  <g>
    <path d="M3 27.4C17 25.6 27 15 27.6-2" {...pen("var(--pb)", 1.1)} />
    {[[8, 26.2, 30], [14.6, 22.6, 14], [20.2, 17.2, -4], [24.4, 10.4, -20], [27, 3, -36]].map(([x, y, r], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(.96)`}>
        <path d="M0 0C4-.6 8.6-4 9-9.4 4-9 .4-5.4 0 0Z" fill="var(--pb)" />
        <path d="M0 0C-4.6 0-8.4-2.6-9.8-6.8-5-8-1.4-4.8 0 0Z" fill="var(--pa)" opacity=".72" />
        <path d="M1-1.2 7-7.4" stroke="var(--p)" strokeWidth=".5" opacity=".7" />
      </g>
    ))}
    <path d="M28-2C25-6.6 25.6-11 28.6-14 31.6-10.6 31.4-6 28-2Z" fill="var(--pb)" />
  </g>
);
export const monogram = {
  act: "flap",
  hinge: HINGE,
  seal: [100, 96],
  ...lined(MONO, Pinstripes),
  Pocket: ({ id }) => (
    <Pouch id={id} d="M6 43C6 38.6 8.6 37.6 12 37.8C36 39 50 43 60 54C70 66 80 76 88 81C95 85.6 105 85.6 112 81C120 76 130 66 140 54C150 43 164 39 188 37.8C191.4 37.6 194 38.6 194 43V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8Z" seam={null}>
      <path d="M12 34V129a7 7 0 0 1 7 7H181a7 7 0 0 1 7-7V34" {...pen("var(--pa)", 1.2)} />
      <path d="M15 34V126.6a9.4 9.4 0 0 1 6.4 6.4H178.6a9.4 9.4 0 0 1 6.4-6.4V34" {...pen("var(--pb)", 0.7)} />
      <path d={HEART} transform="translate(100 108) scale(.85)" fill="var(--pb)" opacity=".8" />
      <g transform="translate(100 97) scale(1.08)">
        <Laurel />
        <g transform="scale(-1 1)">
          <Laurel />
        </g>
      </g>
    </Pouch>
  ),
  Flap: ({ id }) => (
    <Leaf id={id} {...MONO} band={5.2} bandInk="var(--pa)">
      <path d={MONO.hem} {...pen("var(--pb)", 16.4)} />
      <path d={MONO.hem} {...pen("var(--p2)", 15.1)} />
    </Leaf>
  ),
  spots: { you: [100, 60, 66], stamp: [34, 114], stickers: [[160, 110], [66, 122], [134, 124]] },
};
