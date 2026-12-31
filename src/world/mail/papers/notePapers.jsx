import { drawnOnce } from "./drawn.js";
// A little note's papers: cut, not only coloured. Each is an outline worked out for the size it gets (364 wide, NOTE),
// with its few drawn things on it. In the list the same paper lies, only smaller (NoteSmall.jsx). Colours: papers.css
// (`.note-cut`).

export const NOTE = 364;

const R = (n) => Math.round(n * 10) / 10;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const HEART = "M0 8.4C-7.6 3.4-9.6-1.4-7.7-4.6-5.7-7.7-1.6-6.9 0-3.7 1.6-6.9 5.7-7.7 7.7-4.6 9.6-1.4 7.6 3.4 0 8.4Z";
const line = (stroke = "var(--nl)", width = 1.8) => ({ fill: "none", stroke, strokeWidth: width, strokeLinecap: "round", strokeLinejoin: "round" });
const box = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}a${r} ${r} 0 0 1 ${r} ${r}V${y + h - r}a${r} ${r} 0 0 1 ${-r} ${r}H${x + r}a${r} ${r} 0 0 1 ${-r} ${-r}V${y + r}a${r} ${r} 0 0 1 ${r} ${-r}Z`;

/** Bumps all the way round, about `size` wide each; `uneven` gives them different widths (a cloud). */
function bumpy(w, h, inset, size, uneven = () => 1) {
  const side = (length) => {
    const n = Math.max(2, Math.round(length / size));
    const parts = range(n).map((i) => uneven(i, n));
    const all = parts.reduce((a, b) => a + b, 0);
    return parts.map((p) => (p / all) * length);
  };
  const across = side(w - inset * 2);
  const down = side(h - inset * 2);
  const arc = (dx, dy) => {
    const r = R(Math.hypot(dx, dy) * 0.52);
    return `a${r} ${r} 0 0 1 ${R(dx)} ${R(dy)}`;
  };
  return `M${inset} ${inset}${across.map((d) => arc(d, 0)).join("")}${down.map((d) => arc(0, d)).join("")}${[...across].reverse().map((d) => arc(-d, 0)).join("")}${[...down].reverse().map((d) => arc(0, -d)).join("")}Z`;
}
/** A zigzag across, from where the pen is. */
function zigzag(length, tooth, deep) {
  const n = Math.round(Math.abs(length) / tooth);
  const step = length / n;
  return range(n).map(() => `l${R(step / 2)} ${-deep}l${R(step / 2)} ${deep}`).join("");
}
/** A torn edge from one x to another, along y. */
function ragged(from, to, y, k) {
  const n = Math.round(Math.abs(to - from) / 11);
  return range(n).map((i) => `L${R(from + ((to - from) * (i + 1)) / n)} ${R(y + Math.sin(i * 2.1 + k) * 2.4 + Math.sin(i * 5.3 + k) * 1.8)}`).join("");
}

// ---------- faces ----------
const Asleep = ({ x, y, gap = 17, k = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d={`M${-gap - 6} 0q6 6 12 0M${gap - 6} 0q6 6 12 0`} {...line("var(--nc)", 2.8)} />
    <path d="M-5 8q2.5 3.5 5 0 2.5 3.5 5 0" {...line("var(--nc)", 2.2)} />
    <path d={`M${-gap - 11} 8.5h5M${gap + 6} 8.5h5`} stroke="var(--nb)" strokeWidth="5" strokeLinecap="round" />
  </g>
);

// ---------- each paper: `cut(w, h)` its outline, `On` what's drawn on it (clipped to it), `Over` what may hang out ----------

const sticky = {
  pad: [24, 26, 26, 26],
  cut: (w, h) => `M11 1.5H${w - 11}a9 9 0 0 1 9 9V${h - 42}L${w - 42} ${h - 4}H11a9 9 0 0 1-9-9V10.5a9 9 0 0 1 9-9Z`,
  Over: ({ w, h }) => <path d={`M${w - 42} ${h - 4}V${h - 32}a10 10 0 0 1 10-10H${w - 2}Z`} fill="var(--n2)" stroke="var(--nl)" strokeWidth="1.8" strokeLinejoin="round" />,
};

const heart = {
  pad: [84, 48, 74, 48],
  tall: 356,
  centre: true,
  cut: (w, h) => {
    const m = w / 2;
    const s = Math.max(98, h - 220);
    return `M${m} 58C${m - 18} 18 ${m - 60} 4 ${m - 94} 4 ${m - 146} 4 3 44 3 98V${s}C3 ${h - 128} ${m - 84} ${h - 66} ${m} ${h - 6} ${m + 84} ${h - 66} ${w - 3} ${h - 128} ${w - 3} ${s}V98C${w - 3} 44 ${m + 146} 4 ${m + 94} 4 ${m + 60} 4 ${m + 18} 18 ${m} 58Z`;
  },
  On: () => <path d="M22 104C20 62 44 30 86 24M100 22.5h7" {...line("var(--n2)", 7)} opacity=".9" />,
};

const cat = {
  pad: [112, 34, 52, 34],
  tall: 290,
  cut: (w, h) => `M3 88C3 60 14 20 26 8 32 3 38 6 44 12L88 42H${w - 88}L${w - 44} 12C${w - 38} 6 ${w - 32} 3 ${w - 26} 8 ${w - 14} 20 ${w - 3} 60 ${w - 3} 88V${h - 46}a42 42 0 0 1-42 42H45a42 42 0 0 1-42-42Z`,
  On: ({ w, h }) => (
    <>
      <path d={`M22 58C22 42 27 27 33 20L60 40C44 42 30 48 22 58ZM${w - 22} 58C${w - 22} 42 ${w - 27} 27 ${w - 33} 20L${w - 60} 40C${w - 44} 42 ${w - 30} 48 ${w - 22} 58Z`} fill="var(--nb)" opacity=".85" />
      <path d={`M${w / 2 - 22} 40v14M${w / 2} 40v20M${w / 2 + 22} 40v14`} stroke="var(--na)" strokeWidth="9" strokeLinecap="round" />
      <path d={`M0 ${h - 116}q12 3 17-1M0 ${h - 96}q15 4 21-1M${w} ${h - 116}q-12 3-17-1M${w} ${h - 96}q-15 4-21-1`} {...line("var(--na)", 8)} />
      <path d={`M${w / 2 - 128} 78l30 4M${w / 2 - 126} 94l28-3M${w / 2 + 128} 78l-30 4M${w / 2 + 126} 94l-28-3`} {...line("var(--nl)", 1.6)} />
      <Asleep x={w / 2} y={80} gap={30} k={1.15} />
    </>
  ),
  Over: ({ w, h }) =>
    [w / 2 - 34, w / 2 + 34].map((x) => (
      <g key={x} transform={`translate(${x} ${h - 14})`}>
        <path d="M-22 10V-6a22 17 0 0 1 44 0V10Z" fill="var(--n)" />
        <path d="M-22 9V-6a22 17 0 0 1 44 0V9M-7-12v9M7-12v9" {...line()} />
      </g>
    )),
};

const FROG_EYE = "#2f4a1b";
const frog = {
  pad: [116, 34, 44, 34],
  tall: 280,
  cut: (w, h) => `M3 92C3 74 14 62 42 58 38 26 62 5 90 5 114 5 130 20 135 40Q${w / 2} 34 ${w - 135} 40C${w - 130} 20 ${w - 114} 5 ${w - 90} 5 ${w - 62} 5 ${w - 38} 26 ${w - 42} 58 ${w - 14} 62 ${w - 3} 74 ${w - 3} 92V${h - 44}a40 40 0 0 1-40 40H43a40 40 0 0 1-40-40Z`,
  On: ({ w, h }) => (
    <>
      <path d={`M40 ${h}Q${w / 2} ${h - 46} ${w - 40} ${h}Z`} fill="var(--na)" opacity=".5" />
      {[90, w - 90].map((x) => (
        <g key={x}>
          <circle cx={x} cy="42" r="24" fill="#fffef6" stroke="var(--nl)" strokeWidth="1.8" />
          <circle cx={x + (x < w / 2 ? 5 : -5)} cy="44" r="13" fill={FROG_EYE} />
          <circle cx={x + (x < w / 2 ? 9 : -1)} cy="39" r="4.5" fill="#fff" />
        </g>
      ))}
      <path d={`M${w / 2 - 52} 82Q${w / 2} 106 ${w / 2 + 52} 82`} {...line("var(--nc)", 3)} />
      <path d={`M${w / 2 - 88} 88h16M${w / 2 + 72} 88h16`} stroke="var(--nb)" strokeWidth="11" strokeLinecap="round" />
    </>
  ),
};

const ghost = {
  pad: [126, 50, 62, 50],
  tall: 330,
  centre: true,
  cut: (w, h) => {
    const step = (w - 40) / 5;
    const wave = range(5).map((i) => `q${R(-step / 2)} ${i % 2 ? 15 : -21} ${R(-step)} 0`).join("");
    return `M20 ${h - 18}V120C20 48 88 4 ${w / 2} 4S${w - 20} 48 ${w - 20} 120V${h - 18}${wave}Z`;
  },
  On: ({ w, h }) => (
    <>
      <path d={`M${w - 20} ${h}V130C${w - 20} 90 ${w - 40} 60 ${w - 60} 42 ${w - 44} 120 ${w - 46} ${h - 60} ${w - 74} ${h}Z`} fill="var(--na)" />
      <ellipse cx={w / 2 - 30} cy="78" rx="9" ry="13" fill="var(--nc)" />
      <ellipse cx={w / 2 + 30} cy="78" rx="9" ry="13" fill="var(--nc)" />
      <circle cx={w / 2 - 27} cy="73" r="3.2" fill="#fff" />
      <circle cx={w / 2 + 33} cy="73" r="3.2" fill="#fff" />
      <ellipse cx={w / 2} cy="98" rx="6" ry="7.5" fill="var(--nc)" />
      <path d={`M${w / 2 - 62} 96h14M${w / 2 + 48} 96h14`} stroke="var(--nb)" strokeWidth="10" strokeLinecap="round" />
    </>
  ),
};

const bubble = {
  pad: [28, 32, 56, 32],
  cut: (w, h) => `M40 3H${w - 40}a37 37 0 0 1 37 37V${h - 66}a37 37 0 0 1-37 37H104C96 ${h - 12} 76 ${h - 2} 48 ${h - 4} 58 ${h - 12} 62 ${h - 20} 60 ${h - 29}H40A37 37 0 0 1 3 ${h - 66}V40A37 37 0 0 1 40 3Z`,
  On: ({ w, h }) => (
    <>
      <path d="M15 44C16 27 27 16 44 15M56 14.5h8" {...line("var(--nb)", 5)} opacity=".85" />
      <path d={`M${w - 14} ${h - 74}C${w - 16} ${h - 54} ${w - 30} ${h - 42} ${w - 52} ${h - 41}`} {...line("var(--na)", 7)} />
    </>
  ),
};

const PUFFS = [0.8, 1.15, 1.35, 1, 1.2, 0.9];
const puff = (i) => PUFFS[i % PUFFS.length];
const cloud = {
  pad: [50, 46, 50, 46],
  tall: 270,
  centre: true,
  cut: (w, h) => bumpy(w, h, 24, 74, puff),
  Under: ({ w }) => (
    <g transform={`translate(${w - 34} 26)`}>
      <path d={range(12).map((i) => { const a = (i * Math.PI) / 6; return `M${R(Math.sin(a) * 30)} ${R(-Math.cos(a) * 30)}L${R(Math.sin(a) * 38)} ${R(-Math.cos(a) * 38)}`; }).join("")} stroke="#f0a82e" strokeWidth="4" strokeLinecap="round" />
      <circle r="24" fill="#ffd35c" stroke="#e39a1f" strokeWidth="1.8" />
    </g>
  ),
  On: ({ w, h }) => <path d={`M0 ${h}V${h - 40}q28 16 58 4t62 6 66-2 58 2 60-8 ${w - 304} 0V${h}Z`} fill="var(--na)" />,
};

const Tape = ({ x, y, r, tone, w = 66 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <path d={`M${-w / 2}-10l3 3.3-3 3.3 3 3.4-3 3.3 3 3.4-3 3.3H${w / 2}l-3-3.3 3-3.4-3-3.3 3-3.4-3-3.3 3-3.3Z`} fill={tone} opacity=".94" />
    <path d={range(5).map((i) => `M${-w / 2 + 11 + i * ((w - 20) / 4)}-10l-5 20`).join("")} stroke="#fff" strokeWidth="3" opacity=".5" />
  </g>
);
const torn = {
  pad: [40, 30, 38, 30],
  cut: (w, h) => `M5 11${ragged(5, w - 5, 10, 0)}L${w - 4} ${h - 14}${ragged(w - 4, 5, h - 12, 3)}Z`,
  On: ({ w, h }) => <path d={`M0 ${h - 21}${ragged(0, w, h - 20, 8)}V${h}H0Z`} fill="var(--n2)" />,
  Over: ({ w }) => (
    <>
      <Tape x={36} y={14} r={-28} tone="var(--nb)" />
      <Tape x={w - 40} y={15} r={22} tone="var(--nc)" />
    </>
  ),
};

const keyholes = (w, from, gap) => range(Math.floor((w - from * 2) / gap) + 1).map((i) => R(from + i * gap + ((w - from * 2) % gap) / 2));
const spiral = {
  pad: [48, 24, 28, 54],
  ruled: true,
  cut: (w, h) => `M11 2${keyholes(w, 22, 23).map((x) => `H${R(x - 3)}v8a6 6 0 1 0 6 0V2`).join("")}H${w - 11}a9 9 0 0 1 9 9V${h - 12}a9 9 0 0 1-9 9H11a9 9 0 0 1-9-9V11a9 9 0 0 1 9-9Z`,
  On: ({ h }) => <path d={`M40 28V${h}`} stroke="var(--nb)" strokeWidth="1.6" />,
};

const Bars = ({ x, y, h, tone = "var(--nk)" }) => <path d={[0, 4, 9, 11.5, 17, 20, 25, 27.5, 32, 37, 39.5, 44, 48].map((d) => `M${x + d} ${y}v${h}`).join("")} stroke={tone} strokeWidth="1.9" opacity=".8" />;
const ticket = {
  pad: [86, 32, 30, 32],
  cut: (w, h) => `M12 3H${w - 12}a9 9 0 0 1 9 9V48a13 13 0 0 0 0 26V${h - 13}a9 9 0 0 1-9 9H12a9 9 0 0 1-9-9V74a13 13 0 0 0 0-26V12a9 9 0 0 1 9-9Z`,
  On: ({ w, h }) => (
    <>
      <path d={`M0 0H${w}V61H0Z`} fill="var(--nb)" />
      <text x="28" y="40" className="note-print note-print--big" fill="#fff8e6">admit two</text>
      <path d={`M${w - 50} 18l5 9 10 1.5-7.5 7 2 10-9.5-5-9.5 5 2-10-7.5-7 10-1.5Z`} fill="var(--n)" />
      <path d={`M26 61H${w - 26}`} stroke="var(--n)" strokeWidth="2.6" strokeDasharray="1 8" strokeLinecap="round" />
      <path d={`M13 86V${h - 14}H${w - 13}V86`} fill="none" stroke="var(--na)" strokeWidth="1.8" />
    </>
  ),
};

/** A slice of bread, `i` in from its crust. */
const slice = (w, h, i) => {
  const r = R(20 - i * 0.6);
  return `M62 ${3 + i}H${w - 62}C${R(w - 12 - i * 0.6)} ${3 + i} ${w - 1 - i} 40 ${w - 5 - i} 66 ${w - 8 - i} 84 ${w - 22 - i} 90 ${w - 22 - i} 104V${h - 26}a${r} ${r} 0 0 1 ${-r} ${22 - i}H${42 + i}a${r} ${r} 0 0 1 ${-r} ${-(22 - i)}V104C${22 + i} 90 ${8 + i} 84 ${5 + i} 66 ${1 + i} 40 ${R(12 + i * 0.6)} ${3 + i} 62 ${3 + i}Z`;
};
const toast = {
  pad: [44, 52, 54, 52],
  tall: 300,
  centre: true,
  cut: (w, h) => slice(w, h, 0),
  On: ({ w, h }) => (
    <>
      <path d={`M0 0H${w}V${h}H0Z`} fill="var(--na)" />
      <path d={slice(w, h, 10)} fill="var(--n)" />
      {[[70, 60], [w - 70, h - 90], [56, h - 80], [w - 92, 34], [w - 48, 130]].map(([x, y]) => (
        <ellipse key={x} cx={x} cy={y} rx="3.5" ry="2.2" fill="var(--n2)" />
      ))}
      <path d={`M${w - 118} ${h - 42}c10-14 26-6 40-10 16-4 26 8 18 18-6 9-2 18-14 18-10 0-10-6-20-6-14 0-32-8-24-20Z`} fill="var(--nb)" opacity=".55" />
      <g transform={`translate(${w - 84} ${h - 36}) rotate(-9)`}>
        <path d="M-17-10H13L19-5V9H-11L-17 4Z" fill="var(--nb)" stroke="var(--nl)" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M-17-10H13L19-5H-11Z" fill="var(--nc)" stroke="var(--nl)" strokeWidth="1.5" strokeLinejoin="round" />
      </g>
    </>
  ),
};

const scallop = {
  pad: [38, 36, 38, 36],
  cut: (w, h) => bumpy(w, h, 9, 19),
  On: ({ w, h }) => (
    <>
      <path d={box(19, 19, w - 38, h - 38, 6)} fill="none" stroke="var(--nl)" strokeWidth="1.8" strokeDasharray="6 5.5" strokeLinecap="round" opacity=".6" />
      {[[19, 19], [w - 19, 19], [19, h - 19], [w - 19, h - 19]].map(([x, y]) => (
        <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}>
          <circle r="9" fill="var(--n)" />
          <path d={HEART} transform="scale(.72)" fill="var(--nl)" />
        </g>
      ))}
    </>
  ),
};

const Check = ({ id, size }) => (
  <pattern id={`${id}-picnic`} width={size} height={size} patternUnits="userSpaceOnUse">
    <rect width={size} height={size} fill="var(--nb)" />
    <path d={`M0 0h${size / 2}v${size}H0z`} fill="var(--na)" opacity=".5" />
    <path d={`M0 0h${size}v${size / 2}H0z`} fill="var(--na)" opacity=".5" />
  </pattern>
);
const Ant = ({ x, crumb = false }) => (
  <g transform={`translate(${x} 0)`}>
    <path d="M-5 1l-3 4M-1 1l-1 4M3 1l2 4M7-2l3-4M8-1l4-2" {...line("var(--nk)", 1.2)} />
    <ellipse cx="-6" rx="4.2" ry="3" fill="var(--nk)" />
    <circle r="2.3" fill="var(--nk)" />
    <circle cx="5.5" cy="-1" r="2.9" fill="var(--nk)" />
    {crumb && <path d="M-10-6-4-10 3-9 5-5-3-3.5Z" fill="#f3c680" stroke="#a9642a" strokeWidth="1" strokeLinejoin="round" />}
  </g>
);
const picnic = {
  pad: [48, 46, 58, 46],
  cut: (w, h) => `M4 7${zigzag(w - 8, 11, 4)}V${h - 8}${zigzag(-(w - 8), 11, -4)}Z`,
  On: ({ w, h, id }) => (
    <>
      <Check id={id} size={26} />
      <rect width={w} height={h} fill={`url(#${id}-picnic)`} />
      <path d={box(27, 27, w - 54, h - 62, 12)} fill="var(--n)" stroke="var(--nl)" strokeWidth="1.8" />
      <path d={box(32, 32, w - 64, h - 72, 8)} fill="none" stroke="var(--nl)" strokeWidth="1.3" strokeDasharray="4 4" opacity=".5" />
      <g transform={`translate(0 ${h - 44.5})`}>
        <Ant x={w - 132} />
        <Ant x={w - 102} crumb />
        <Ant x={w - 72} />
      </g>
    </>
  ),
};

const napkin = {
  pad: [46, 40, 70, 40],
  cut: (w, h) => {
    const soft = (length) => {
      const n = Math.round(Math.abs(length) / 24);
      return range(n).map((i) => `q${R(length / n / 2)} ${i % 2 ? 2.6 : -2.6} ${R(length / n)} 0`).join("");
    };
    return `M5 6${soft(w - 10)}V${h - 8}${soft(-(w - 10))}Z`;
  },
  On: ({ w, h }) => (
    <>
      {[14, 20].map((i) => (
        <path key={i} d={box(i, i, w - i * 2, h - i * 2, 4)} fill="none" stroke="var(--nl)" strokeWidth="2.6" strokeDasharray=".5 6" strokeLinecap="round" opacity={i === 14 ? 0.9 : 0.45} />
      ))}
      <g transform={`translate(${w - 84} ${h - 60})`} fill="none" stroke="var(--nb)">
        <path d="M-37-4A38 38 0 1 1-24 29" strokeWidth="5" opacity=".28" strokeLinecap="round" />
        <path d="M-35 9A36 36 0 0 0 30 21" strokeWidth="2.2" opacity=".3" strokeLinecap="round" />
        <circle cx="-46" cy="22" r="2.4" fill="var(--nb)" stroke="none" opacity=".4" />
      </g>
      <text x="38" y={h - 36} className="note-print" fill="var(--nc)">the usual place</text>
      <path d={`M38 ${h - 29}q24 5 44 1t46 0`} {...line("var(--nc)", 1.5)} />
    </>
  ),
};

const receipt = {
  pad: [78, 32, 92, 32],
  cut: (w, h) => `M4 8${zigzag(w - 8, 14, 5)}V${h - 9}${zigzag(-(w - 8), 14, -5)}Z`,
  On: ({ w, h }) => (
    <>
      <text x={w / 2} y="38" textAnchor="middle" className="note-print note-print--till" fill="var(--nk)">two of us & co.</text>
      <text x={w / 2} y="55" textAnchor="middle" className="note-print note-print--till note-print--small" fill="var(--ni)">open all night</text>
      <path d={`M28 67H${w - 28}M28 ${h - 80}H${w - 28}`} stroke="var(--na)" strokeWidth="1.6" strokeDasharray="5 5" />
      <text x="32" y={h - 58} className="note-print note-print--till" fill="var(--nk)">total</text>
      <text x={w - 32} y={h - 58} textAnchor="end" className="note-print note-print--till" fill="var(--nb)">all my love</text>
      {[-80, -24, 32].map((x) => <Bars key={x} x={w / 2 + x} y={h - 46} h={26} />)}
    </>
  ),
};

/** Corners in steps of `s`, like a drawing on a small old screen. */
const stepped = (x, y, w, h, s) => `M${x + 2 * s} ${y}H${x + w - 2 * s}v${s}h${s}v${s}h${s}V${y + h - 2 * s}h${-s}v${s}h${-s}v${s}H${x + 2 * s}v${-s}h${-s}v${-s}h${-s}V${y + 2 * s}h${s}v${-s}h${s}Z`;
const PixelHeart = ({ x, y, s = 3, on = true }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1Z" fill={on ? "var(--nc)" : "none"} stroke="var(--nk)" strokeWidth={1.4 / s} strokeLinejoin="miter" />
);
const pixel = {
  pad: [66, 34, 38, 34],
  cut: (w, h) => stepped(3, 3, w - 6, h - 8, 7),
  On: ({ w, h, id }) => (
    <>
      <path d={`M0 0H${w}V${h}H0Z`} fill="var(--nb)" />
      <path d={stepped(14, 14, w - 28, h - 32, 6)} fill="var(--n)" />
      <pattern id={`${id}-px`} width="6" height="6" patternUnits="userSpaceOnUse">
        <path d="M0 5.5H6" stroke="var(--na)" strokeWidth="1" opacity=".55" />
      </pattern>
      <path d={stepped(14, 14, w - 28, h - 32, 6)} fill={`url(#${id}-px)`} />
      <PixelHeart x={34} y={28} />
      <PixelHeart x={60} y={28} />
      <PixelHeart x={86} y={28} on={false} />
      <text x={w - 34} y="44" textAnchor="end" className="note-print note-print--pixel" fill="var(--nk)">2 players</text>
      <path d={`M34 56H${w - 34}`} stroke="var(--nk)" strokeWidth="2" strokeDasharray="4 4" opacity=".6" />
    </>
  ),
};

const chalkboard = {
  pad: [38, 38, 58, 38],
  cut: (w, h) => box(3, 3, w - 6, h - 8, 12),
  On: ({ w, h }) => (
    <>
      <path d={`M0 0H${w}V${h}H0Z`} fill="var(--na)" />
      <path d={`M0 0 18 18M${w} 0 ${w - 18} 18M0 ${h} 18 ${h - 24}M${w} ${h}l-18-24`} stroke="var(--nl)" strokeWidth="1.5" />
      <path d={box(17, 17, w - 34, h - 42, 5)} fill="var(--n)" stroke="var(--nl)" strokeWidth="1.8" />
      <path d={`M${w - 150} 40q50 14 100-2M30 ${h - 84}q60 18 130 4`} {...line("var(--n2)", 13)} opacity=".45" />
    </>
  ),
  Over: ({ w, h }) => (
    <g transform={`translate(0 ${h - 25})`} stroke="var(--nl)" strokeWidth="1.3">
      <rect x="54" y="-8" width="38" height="8" rx="3.5" fill="#fffdf4" />
      <rect x="99" y="-8" width="24" height="8" rx="3.5" fill="var(--nc)" />
      <path d={`M${w - 116}-17h52a4 4 0 0 1 4 4V-6h-60V-13a4 4 0 0 1 4-4Z`} fill="#c9584f" />
      <path d={`M${w - 120}-7h60v7h-60Z`} fill="#fff6e6" />
    </g>
  ),
};

const PAPERS = { butter: sticky, cream: sticky, paper: sticky, kraft: sticky, heart, cat, frog, ghost, bubble, cloud, torn, spiral, ticket, toast, scallop, picnic, napkin, receipt, pixel, chalkboard };
const of = (paper) => PAPERS[paper] ?? sticky;

/** How its words lie: `pad` round them, `tall` its least height, `centre`d or not, `ruled` or not. */
export const noteLay = (paper) => ({ pad: of(paper).pad, tall: of(paper).tall ?? 210, centre: Boolean(of(paper).centre), ruled: Boolean(of(paper).ruled) });
/** Its outline alone (for its back, folded). */
export const noteCut = (paper, w, h) => of(paper).cut(w, h);

/** The paper for a box of `w` × `h` units, for an SVG of that size. */
export const NoteGround = drawnOnce(function NoteGround({ paper, w = NOTE, h, id }) {
  const { cut, Under, On, Over } = of(paper);
  const d = cut(w, h);
  return (
    <g>
      <clipPath id={`${id}-cut`}>
        <path d={d} />
      </clipPath>
      {Under && <Under w={w} h={h} id={id} />}
      <path d={d} transform="translate(0 3)" fill="var(--nl)" opacity=".4" />
      <path d={d} fill="var(--n)" />
      {On && (
        <g clipPath={`url(#${id}-cut)`}>
          <On w={w} h={h} id={id} />
        </g>
      )}
      <path d={d} {...line()} />
      {Over && <Over w={w} h={h} id={id} />}
    </g>
  );
});
