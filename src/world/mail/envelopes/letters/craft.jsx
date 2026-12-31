import { HINGE } from "../kit.jsx";
import { Leaf, Pouch, R, cut, lined, many, mouth, pen, rnd } from "./fine.jsx";

// ---------- deckled edge: handmade paper torn along a ruler, held by a cord ----------

/** A line torn by hand, from one point to the next. */
const torn = (points, step = 4.6, rough = 1) =>
  points.slice(1).map(([x, y], k) => {
    const [a, b] = points[k];
    const n = Math.round(Math.hypot(x - a, y - b) / step);
    return many(n, (i) => {
      const t = (i + 1) / n, off = i === n - 1 ? 0 : (Math.sin(i * 2.4 + k) * 0.9 + Math.sin(i * 5.1) * 0.7 + (rnd(i, k + 3) - 0.5) * 1.3) * rough;
      return `L${R(a + (x - a) * t + off * 0.55)} ${R(b + (y - b) * t + off)}`;
    }).join("");
  }).join("");
const TORN = cut([8.8, 45], `${torn([[8.8, 45], [50, 73], [92, 101], [100, 104], [108, 101], [150, 73], [191.2, 45]])}L`, [191.2, 45]);
/** What the paper was made with: straw, a few petals, a seed. */
const Flecks = ({ from = 0, n = 24, y0 = 36, y1 = 144 }) => (
  <>
    {many(n, (i) => {
      const x = R(10 + rnd(i + from, 1) * 180), y = R(y0 + rnd(i + from, 2) * (y1 - y0)), turn = R(rnd(i + from, 3) * 180);
      return i % 5 === 0 ? (
        <path key={i} transform={`translate(${x} ${y}) rotate(${turn})`} d="M0 3.4C-2.4 1.4-2.2-1.6 0-3.4 2.2-1.6 2.4 1.4 0 3.4Z" fill={i % 2 ? "#c98a86" : "#97a06a"} opacity=".5" />
      ) : (
        <path key={i} transform={`translate(${x} ${y}) rotate(${turn})`} d={i % 2 ? "M-3 0Q0-1.6 3 .2" : "M-1.6 0 1.6.4"} {...pen(i % 3 ? "var(--pa)" : "var(--pb)", 0.9, i % 3 ? 1 : 0.55)} />
      );
    })}
  </>
);
const Leaves = () => (
  <>
    {many(22, (i) => {
      const x = R(8 + (i % 8) * 26 + (rnd(i, 7) - 0.5) * 8 + (i > 7 && i < 16 ? 12 : 0)), y = R([-20, 6, 40, 70][Math.floor(i / 8)] + (rnd(i, 8) - 0.5) * 9);
      return (
        <g key={i} transform={`translate(${x} ${y}) rotate(${R(rnd(i, 9) * 360)}) scale(${R(0.8 + rnd(i, 11) * 0.3)})`}>
          <path d="M0 9C-1 4-1-4 0-9M0-9C4-7 5-3 0 0-5-3-4-7 0-9ZM0-1C4-3 8-2 9 2 5 4 1 3 0-1ZM0 1C-4-1-8 0-9 4-5 6-1 5 0 1Z" fill="var(--le-ink)" fillOpacity=".5" stroke="var(--le-ink)" strokeOpacity=".8" strokeWidth=".8" strokeLinejoin="round" />
        </g>
      );
    })}
    <Flecks from={60} n={26} y0={-36} y1={120} />
  </>
);
/** Half of the cord, from the seal round to the back; its twist, and the frayed end the wax held. */
const Cord = ({ side = 1 }) => (
  <g transform={side < 0 ? "translate(200 0) scale(-1 1)" : undefined}>
    <g {...pen("var(--le-sh)", 3.4, 0.2)} transform="translate(0 1.7)">
      <path d="M5.6 95.4C30 97.4 60 95.6 101 97" />
      <path d="M5.6 100C34 99 66 101.4 100 99.6" />
    </g>
    {["M5.6 95.4C30 97.4 60 95.6 101 97", "M5.6 100C34 99 66 101.4 100 99.6"].map((d) => (
      <g key={d}>
        <path d={d} {...pen("var(--le-cord-low)", 3.1)} />
        <path d={d} {...pen("var(--le-cord)", 2.1)} />
        <path d={d} {...pen("var(--le-cord-high)", 1.5)} strokeDasharray=".4 2.5" />
      </g>
    ))}
    <path d="M100 98.4 106 94M100 98.4 107 97.6M100 98.6 106 102" {...pen("var(--le-cord)", 0.9)} />
  </g>
);
export const deckle = {
  act: "cord",
  hinge: HINGE,
  seal: [100, 97],
  ...lined(TORN, Leaves, { margin: 5 }),
  Pocket: ({ id }) => (
    <Pouch id={id} d={mouth()} seam={`M7 145${torn([[7, 145], [44, 117], [88, 93], [112, 93], [156, 117], [193, 145]], 5, 0.8)}`}>
      <Flecks n={30} y0={60} />
    </Pouch>
  ),
  Flap: ({ id }) => (
    <Leaf id={id} {...TORN}>
      <Flecks from={30} n={20} y1={92} />
      <path d={TORN.hem} transform="translate(0 -3.4)" {...pen("var(--le-sh)", 1.2, 0.13)} />
      <path d={TORN.hem} transform="translate(0 -.8)" {...pen("var(--p2)", 4.6)} />
      <path d={TORN.hem} transform="translate(.4 -1.6)" {...pen("var(--pa)", 0.8, 0.9)} strokeDasharray="1.2 3.4 .6 2.2" />
    </Leaf>
  ),
  more: {
    "cord-a": { z: 6, pivot: [5, 98], Part: () => <Cord /> },
    "cord-b": { z: 6, pivot: [195, 98], Part: () => <Cord side={-1} /> },
  },
  spots: { you: [100, 60, 84], stamp: [31, 122], stickers: [[163, 124], [66, 131], [134, 131]] },
};
