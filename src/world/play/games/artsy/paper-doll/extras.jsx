import { BODY } from "./shape.js";
import { Bow, Bows, Gem, Hang, Knit, Lace, Leaves, Roses, Round, Ruffle, STAR, Shadow, Sparkles, Stitch, Vine, Weave, between, blend, beside, chance, clamp, drape, dusk, evenly, glow, headings, isDark, isPale, lerp, n2, p2, pen, steps, threadOf, through, trace } from "./cut.jsx";

// Everything else she can wear or hold: on her hair, on her face, round her neck, in her hand, on her back.
// Hats and glasses are drawn upright, they lean with her head. What she holds goes through her hand at BODY.grip and leans as it does.
const WHITE = "#fffafd", GOLD = "#e8c27f", SILVER = "#d8d4e6";
const thing = (slot) => (id, name, colors, parts) => ({ id, slot, name, colors, ...(typeof parts === "function" ? { draw: parts } : parts) });
const head = thing("head"), face = thing("face"), neck = thing("neck"), hand = thing("hand"), back = thing("back");
const round = { strokeLinejoin: "round", strokeLinecap: "round" };
const HEART = "M0 3.900C-4.700.700-5-1.900-3.700-3.300-2.300-4.700-.400-3.900 0-2 .400-3.900 2.300-4.700 3.700-3.300 5-1.900 4.700.700 0 3.900Z";
/** A shape with body: its own colour, shade towards the lower right, light on the upper left, a line in its own deep tone. */
const Solid = ({ id, d, c, line = 0.9, o = 1, lit = 0.6, dark = 0.8, x1 = 0.15, y1 = 0, x2 = 0.85, y2 = 1, children }) => (
  <g opacity={o}>
    <defs><linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}><stop offset="0" stopColor={glow(c, lit)} /><stop offset="0.42" stopColor={c} /><stop offset="1" stopColor={dusk(c, dark * (isPale(c) ? 0.5 : 0.8))} /></linearGradient></defs>
    <path d={d} fill={`url(#${id})`} stroke={threadOf(c)} strokeWidth={line} strokeLinejoin="round" />{children}
  </g>
);
/** Metal: gold, silver, rose gold. */
const Metal = ({ id, d, c = GOLD, line = 0.7, children }) => (
  <g><defs><linearGradient id={id} x1="0.1" y1="0" x2="0.9" y2="1"><stop offset="0" stopColor={glow(c, 1)} /><stop offset="0.3" stopColor={c} /><stop offset="0.52" stopColor={glow(c, 0.7)} /><stop offset="0.75" stopColor={dusk(c, 0.5)} /><stop offset="1" stopColor={c} /></linearGradient></defs><path d={d} fill={`url(#${id})`} stroke={threadOf(c)} strokeWidth={line} strokeLinejoin="round" />{children}</g>
);
const Wire = ({ d, c = GOLD, w = 1.1 }) => <g fill="none" {...round}><path d={d} stroke={threadOf(c)} strokeWidth={n2(w + 0.8)} /><path d={d} stroke={c} strokeWidth={w} /><path d={d} stroke={glow(c, 0.9)} strokeWidth={n2(w * 0.35)} transform="translate(-.150 -.200)" /></g>;
/** Pearls: one with its light, the others stamps of it. at: [[x, y, r], …] */
const Pearls = ({ id = "pe", at, c = WHITE }) => <g><defs><radialGradient id={`${id}g`} cx="0.36" cy="0.32" r="0.75"><stop offset="0" stopColor="#fff" /><stop offset="0.45" stopColor={c} /><stop offset="1" stopColor={dusk(c, 0.55)} /></radialGradient><g id={id}><circle r="1" fill={`url(#${id}g)`} stroke={threadOf(c)} strokeWidth="0.24" /><circle cx="-.340" cy="-.360" r=".240" fill="#fff" /><path d="M.200.700A.750.750 0 0 0 .720.150" fill="none" stroke="#fff" strokeWidth=".140" opacity=".800" /></g></defs>{at.map(([x, y, r = 1], i) => <use key={i} href={`#${id}`} transform={`translate(${p2(x, y)})scale(${n2(r)})`} />)}</g>;
/** Small open blossoms: at = [[x, y, size, turn], …]. */
const Blooms = ({ id = "bl", at, c, heart = "#f3c14b" }) => <g><defs><g id={id}>{[0, 72, 144, 216, 288].map((q) => <g key={q} transform={`rotate(${q})`}><path d="M0 0C-2.700-.900-3.200-3.900-1.200-5.200L0-4.600 1.200-5.200C3.200-3.900 2.700-.900 0 0Z" fill={c} stroke={threadOf(c)} strokeWidth="0.42" strokeLinejoin="round" /><path d="M0-.800V-3.600M-.700-1-1.200-3M.700-1 1.200-3" stroke={dusk(c, 0.7)} strokeWidth="0.26" opacity="0.7" strokeLinecap="round" /></g>)}<circle r="1.250" fill={heart} stroke={threadOf(heart)} strokeWidth="0.35" /><path d="M-.500-.400h0M.500-.200h0M0 .550h0" stroke={glow(heart, 0.8)} strokeWidth="0.500" strokeLinecap="round" /></g></defs>{at.map(([x, y, s = 1, turn = 0], i) => <use key={i} href={`#${id}`} transform={`translate(${p2(x, y)})rotate(${Math.round(turn)})scale(${n2(s)})`} />)}</g>;
/** What a hat throws on her hair. */
const HairShade = ({ d, o = 0.26 }) => <path d={d} fill="#4a1630" opacity={o} />;
/** An arc over her hair, from ear to ear: y at the top, wide at its ends. */
const arch = (y0 = 60, y1 = 88, wide = 39, n = 24) => steps(n, -1, 1).map((t) => [120 + Math.sin((t * Math.PI) / 2) * wide, y1 - (y1 - y0) * Math.cos((t * Math.PI) / 2) ** 0.9]);
/** How wide a band is along its way: it gets slim where it goes behind her ears. */
const slim = (w) => (t) => w * Math.min(1, 0.12 + Math.min(t, 1 - t) * 6);

// ---------------------------------------------------------------- on her hair
const bow = head("bow", "big ribbon", [["#f6a9c7", "#e8577f"], ["#2b2033", "#f6a9c7"], ["#fffafd", "#c9b1ee"], ["#b79be0", "#fffafd"], ["#b7334f", "#fff1d9"]], ({ c, a }) => (
  <g>
    <HairShade d="M133 66C138 74 148 78 158 73 161 70 162 66 161 62L150 52Z" />
    <Bow id="bh" x={149} y={57} s={1.550} turn={16} c={c} tails={0.9} droop={6} edge={a} />
  </g>
));
const catears = head("catears", "kitty ears", [["#2b2033", "#f6a9c7"], ["#fffafd", "#f6a9c7"], ["#e8c27f", "#fff1d9"], ["#c9b1ee", "#fffafd"]], ({ c, a }) => {
  const ear = (flip) => { const m = flip ? (x) => 240 - x : (x) => x, P = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => p2(m(Number(x)), Number(y) + (flip ? 1 : 0))), k = flip ? "r" : "l"; return (
    <g key={k}>
      <Solid id={`e${k}`} d={P("M83.500 71C80.500 57 81 41 84.500 29.500 96 33 107 42 113.500 54 105 57.500 92 63 83.500 71Z")} c={c} line={1.050} />
      <Solid id={`i${k}`} d={P("M87.500 63C85.500 53 85.500 43.500 87.300 36.800 95 40 102 46 106.500 53 100 55.500 93 58.800 87.500 63Z")} c={a} line={0.45} y1={1} y2={0} />
      {/* fur at the inner edge and in the ear */}
      <path d={P("M83.800 70.500C86 65 85.500 60 85 55 88 58 89 62 88.500 65.500 91 61 90.500 56 89.500 51.500 93 55 94 59 93.300 62.500 96 59 96 55.500 95.500 52 98.500 54.500 99.500 57 99 59.800 94 62 88 66 83.800 70.500Z")} fill={glow(c, 0.45)} stroke={threadOf(c)} strokeWidth="0.45" strokeLinejoin="round" />
      <path d={steps(5).map((t) => pen([[m(lerp(84.500, 83, t)), 34 + t * 28], [m(lerp(86, 84.200, t)), 36 + t * 28], [m(lerp(86.200, 85, t)), 38.500 + t * 28]], 0.5, 0.6, 0)).join("")} fill={threadOf(c)} opacity="0.5" />
    </g>
  ); };
  const line = arch(56.500, 90, 42.500);
  return (
    <g {...round}>
      {ear(false)}{ear(true)}
      <path d={between(beside(line, slim(1)), beside(line, slim(4)))} fill="#4a1630" opacity="0.24" />
      <Solid id="bd" d={between(beside(line, slim(-1.400)), beside(line, slim(1.700)))} c={dusk(c, isPale(c) ? 0.12 : 0.2)} line={0.75} /><path d={through(beside(line, -0.6).slice(4, 13))} fill="none" stroke={isDark(c) ? glow(c, 0.8) : "#fff"} strokeWidth="0.700" opacity="0.7" />
      <Bow id="cb" x={90} y={67} s={0.5} turn={-40} c={isPale(a) && !isDark(c) ? "#f59ab9" : a} tails={0.8} /><g transform="translate(90.500 70.500)"><circle r="2.500" fill="#f0c766" stroke={threadOf("#f0c766")} strokeWidth="0.6" /><path d="M-2.300.300H2.300M0 .400V1.900" stroke={threadOf("#f0c766")} strokeWidth="0.6" /><path d="M-1.400-1.200Q-.600-2 .400-1.800" fill="none" stroke="#fff" strokeWidth="0.6" /></g>
    </g>
  );
});
const bunnyband = head("bunnyband", "bunny ears", [["#fffafd", "#f6a9c7"], ["#ffd1e3", "#fffafd"], ["#2b2033", "#f27aa0"]], ({ c, a }) => {
  const line = arch(56, 90, 42.500), inside = isPale(a) && isPale(c) ? "#f6a9c7" : a;
  return (
    <g {...round}>
      {/* one ear up, the other one flopped over */}
      <Solid id="e1" d="M101 60C93 46 86 24 89.500 9 91 3 96.500 2.500 100 8 106.500 19 110.500 40 111 57Z" c={c} line={1.050} /><Solid id="i1" d="M102 54C96.500 42 91.500 24 93.500 12.500 94.500 8.500 97 9 99 13 103.500 23 106.500 40 107 53Z" c={inside} line={0.45} y1={1} y2={0} />
      <path d="M97.500 14C101 24 104 38 104.800 51" fill="none" stroke={glow(inside, 0.7)} strokeWidth="1.500" opacity="0.6" />
      <Solid id="e2" d="M130 57C130.500 43 134 27 142 20 147 16 153 18 157 23.500L161 33C156 34 148 33 145.500 36.500 142 42 141 51 139.500 60Z" c={c} line={1.050} />
      <Solid id="i2" d="M134.500 54C135 43 138 31 143.500 25.500 146.500 23.500 149.500 26 151 30.500 146 31 142.500 33 140.500 38 138.500 43.500 138 50 137 56Z" c={inside} line={0.45} y1={1} y2={0} />
      <Solid id="e3" d="M142 20.500C151 14 162 17 167.500 27 172 35.500 172.500 45.500 168.500 51 165.500 54.500 161.500 52 159.500 46 157.500 39 153.500 33.500 146.500 33 143.500 29.500 141.800 25 142 20.500Z" c={c} line={1.050} />
      <path d={["M145 23C152 20 160 23 164 31", "M150 30.500C156 32.500 160 38 162 45"].map((d) => pen(trace(d), 0.6, 0.8, 0)).join("")} fill={threadOf(c)} opacity="0.45" />
      <path d={between(beside(line, slim(1)), beside(line, slim(4)))} fill="#4a1630" opacity="0.24" />
      <Solid id="bd" d={between(beside(line, slim(-1.500)), beside(line, slim(1.800)))} c={isDark(c) ? glow(c, 0.1) : dusk(c, 0.12)} line={0.75} /><path d={through(beside(line, -0.6).slice(4, 13))} fill="none" stroke="#fff" strokeWidth="0.700" opacity="0.7" />
      <Bow id="bb" x={135} y={58} s={0.6} turn={14} c={inside} tails={0.7} />
    </g>
  );
});
const flowers = head("flowers", "flower crown", [["#f6a9c7", "#fff1d9"], ["#c9b1ee", "#fffafd"], ["#fff3b8", "#f6a9c7"], ["#a9dcc8", "#f6a9c7"]], ({ c, a }) => {
  const line = arch(63, 86, 41.500, 20), on = (t, off = 0) => { const p = beside(line, off)[Math.round(t * 20)]; return p; }, next = chance(31), green = "#7fae78", dark = "#5f9468", ways = headings(line);
  const leaves = steps(20, 0.02, 0.98).map((t, i) => { const [x, y] = on(t, (i % 2 ? -1 : 1) * 1.500), w = ways[Math.round(t * 20)], turn = (Math.atan2(w[1], w[0]) * 180) / Math.PI; return [x, y, 7.500 + next() * 2.500, turn + (i % 2 ? -55 : 48) + (t < 0.5 ? 180 : 0) * (i % 3 === 0 ? 1 : 0) + (next() - 0.5) * 24, i % 3 ? green : dark]; });
  const roses = [[0.5, 7.600, c, -0.5], [0.33, 6.700, a, 0.4], [0.67, 6.900, a, -0.3], [0.18, 6.200, c, 0], [0.82, 6.300, c, 0.4], [0.05, 4.900, a, 0.2], [0.95, 4.900, a, 0.2]].map(([t, r, q, off], i) => [...on(t, off), r, q, i * 47]);
  const small = [0.42, 0.585, 0.26, 0.745, 0.115, 0.885].map((t, i) => [...on(t, i % 2 ? 3.200 : -3.400), 0.62 + next() * 0.14, next() * 72]);
  return (
    <g {...round}>
      <HairShade d={between(beside(line, 1), beside(line, 9))} o={0.2} />
      <path d={through(line)} fill="none" stroke="#6b4a35" strokeWidth="2.200" /><path d={through(beside(line, -0.4))} fill="none" stroke="#a57b55" strokeWidth="0.700" />
      <Leaves at={leaves} />
      <Blooms at={small} c={WHITE} />
      <Roses id="fr" at={roses} />
      <Pearls at={[0.47, 0.54, 0.3, 0.71, 0.22, 0.79].map((t, i) => [...on(t, i % 2 ? 5.800 : -6), 0.95])} c="#fff3f6" />
    </g>
  );
});
const beret = head("beret", "beret", [["#e8577f", "#5d3f78"], ["#9a6cc8", "#fffafd"], ["#fff1d9", "#8a5a44"], ["#2b2033", "#f6a9c7"]], ({ c, a }) => {
  const cap = "M83 72C73 66 71 53 80 43.500 91 32.500 112 29 131 32 152 35.500 168 46 170 58 171 66 164.500 71.500 156 72.500 148 65.500 134 61.500 119 61.500 104 61.500 91 65.500 83 72Z", band = [[83, 71.500], [91, 66], [104, 62], [119, 61], [134, 61.800], [147, 65.500], [156.500, 72.500]];
  return (
    <g {...round}>
      <HairShade d="M83 72C92 66 105 62 119 62 134 62 148 66 157 73L156 80C146 73 134 69 119 69 105 69 93 73 84 79Z" />
      <Solid id="cap" d={cap} c={c} line={1.050} lit={0.4} />
      <defs><clipPath id="cc"><path d={cap} /></clipPath></defs>
      <g clipPath="url(#cc)">
        <path d="M66 66C80 52 100 50 120 52 142 54 160 60 175 74V80H66Z" fill={dusk(c, 0.8)} opacity="0.26" /><path d="M150 32C166 40 176 52 172 74L158 76C166 62 164 46 150 32Z" fill={dusk(c, 0.9)} opacity="0.3" />
        <ellipse cx="102" cy="42" rx="19" ry="6" transform="rotate(-12 102 42)" fill={glow(c, 0.6)} opacity="0.5" />
        <path d={["M84 70C80 61 84 52 92 47", "M104 62C101 55 103 50 108 46", "M136 62C140 56 139 50 134 46", "M150 67C157 61 158 54 153 49"].map((d) => pen(trace(d), 1.100, 0, 1, 0.2)).join("")} fill={threadOf(c)} opacity="0.5" />
        <path d={steps(60).map((t) => { const x = 72 + ((t * 977) % 1) * 98, y = 32 + ((t * 613 + 0.3) % 1) * 38; return `M${p2(x, y)}l.900 .500`; }).join("")} stroke={isDark(c) ? glow(c, 0.5) : dusk(c, 0.6)} strokeWidth="0.35" opacity="0.4" />
      </g>
      <path d={between(beside(band, -0.4), beside(band, 2.700))} fill={dusk(c, 0.4)} stroke={threadOf(c)} strokeWidth="0.85" /><Stitch d={beside(band, 1.100)} c={isDark(c) ? glow(c, 0.5) : dusk(c, 0.8)} w={0.4} />
      <path d="M118 31.500C117.500 28 119 25.500 121.500 24.500L123.800 26C122.300 27.500 122 29.500 122.300 31.800Z" fill={c} stroke={threadOf(c)} strokeWidth="0.85" />
      <Bow id="bb" x={150} y={63.500} s={0.62} turn={22} c={a} tails={0.9} droop={3} /><Gem x={150} y={63.500} r={1.500} c={isPale(a) ? "#f59ab9" : "#fff3f6"} gold={GOLD} />
    </g>
  );
});
const tiara = head("tiara", "tiara", [["#ffcf6b", "#f6a9c7"], ["#ece6f4", "#b79be0"], ["#f6a9c7", "#fffafd"]], ({ c, a }) => {
  const line = arch(66, 80, 31, 24), at = (t, off = 0) => beside(line, off)[Math.round(t * 24)], stone = isPale(a) ? "#f7b6cf" : a;
  const scroll = (x, y, s, flip) => `M${p2(x, y)}c${p2(flip * -1 * s, -3 * s)} ${p2(flip * 1.500 * s, -7 * s)} ${p2(flip * 4.500 * s, -6 * s)}c${p2(flip * 2.500 * s, 0.9 * s)} ${p2(flip * 2 * s, 4 * s)} ${p2(flip * -0.200 * s, 3.600 * s)}c${p2(flip * -1.600 * s, -0.3 * s)} ${p2(flip * -1.200 * s, -2.200 * s)} ${p2(flip * 0.200 * s, -2 * s)}`;
  const lifts = [[0.5, 1.500], [0.36, 1.150], [0.64, 1.150], [0.23, 0.85], [0.77, 0.85], [0.11, 0.6], [0.89, 0.6]];
  const spikes = [[0.5, 19], [0.36, 13.500], [0.64, 13.500], [0.23, 9.500], [0.77, 9.500]];
  return (
    <g {...round}>
      <HairShade d={between(beside(line, 0.5), beside(line, 5))} o={0.24} />
      <Wire c={c} w={0.9} d={lifts.flatMap(([t, s]) => { const [x, y] = at(t); return t === 0.5 ? [scroll(x, y, s, 1), scroll(x, y, s, -1)] : [scroll(x, y, s, t < 0.5 ? -1 : 1), scroll(x, y, s * 0.8, t < 0.5 ? 1 : -1)]; }).join("")} />
      <Wire c={c} w={1} d={spikes.map(([t, h]) => { const [x, y] = at(t), k = (t - 0.5) * 7; return `M${p2(x, y)}L${p2(x + k, y - h)}`; }).join("")} />
      <Wire c={c} w={0.9} d={through([at(0.02), at(0.23, -8), at(0.3, -5.500), at(0.36, -12), at(0.43, -7.500), at(0.5, -17), at(0.57, -7.500), at(0.64, -12), at(0.7, -5.500), at(0.77, -8), at(0.98)])} />
      <Metal id="ti" d={between(beside(line, -1.200), beside(line, 1.500))} c={c} />
      {spikes.map(([t, h], i) => { const [x, y] = at(t), k = (t - 0.5) * 7; return <Gem key={t} x={x + k} y={y - h - 1.500} r={i ? 1.900 : 2.700} c={i ? WHITE : stone} gold={c} shape="drop" />; })}
      <Gem x={at(0.5)[0]} y={at(0.5, -6)[1]} r={3} c={stone} gold={c} />{[0.36, 0.64].map((t) => <Gem key={t} x={at(t, -5)[0]} y={at(t, -5)[1]} r={1.700} c={stone} gold={c} />)}
      <Pearls at={steps(12, 0.04, 0.96).map((t) => [...at(t, 0.200), 0.95])} />
      <Sparkles at={[[at(0.5)[0] + 5, at(0.5, -21)[1], 2], [at(0.3)[0], at(0.3, -12)[1], 1.300], [at(0.8)[0], at(0.8, -11)[1], 1.300]]} />
    </g>
  );
});
const witch = head("witch", "little witch hat", [["#3b2a4a", "#f6a9c7"], ["#9a6cc8", "#ffcf6b"], ["#f6a9c7", "#fffafd"]], ({ c, a }) => {
  const cone = "M105 55C109 44 114 29 122 17 126 11 133 6.500 141 5.500 146 5 150 8 149.500 11.500 145 10.500 141 12 139 16 141 28 147.500 42 155 52.500 141 60 119 61.500 105 55Z";
  return (
    <g transform="rotate(9 130 56)" {...round}>
      <HairShade d="M94 64C104 73 144 75 160 66L156 74C142 80 112 79 97 72Z" />
      <Solid id="br" d="M84 58C86 51 104 48 130 48 156 48 174 50 176 56 176 64 156 69.500 130 69.500 102 69.500 83 66 84 58Z" c={c} line={1.050} y1={0.2} /><path d="M86 60C96 66 112 68 130 68 150 68 166 65 174 59.500" fill="none" stroke={glow(c, 0.5)} strokeWidth="0.8" opacity="0.7" />
      <path d="M103 57C112 64 146 64 158 54L157 58C146 66 112 66 102 60Z" fill={dusk(c, 1)} opacity="0.45" />
      <Solid id="co" d={cone} c={c} line={1.050} x2={1} y2={0.7} />
      <path d={["M139 16C134 17 129 20 127 25", "M137 24C132 24.500 128 27.500 126.500 32", "M141.500 30C137 31.500 134 34.500 133 39"].map((d) => pen(trace(d), 1.300, 0, 1, 0.2)).join("")} fill={threadOf(c)} opacity="0.65" /><path d="M113 45C116 34 121 24 128 15.500" fill="none" stroke={glow(c, 0.7)} strokeWidth="2.200" opacity="0.4" />
      <path d="M106.500 50.500C117 57 140 56.500 151.800 47.500L155 52.500C141 60.500 119 62 105 55.200Z" fill={a} stroke={threadOf(a)} strokeWidth="0.8" /><path d="M107 52C118 58 141 57.500 152.500 49" fill="none" stroke="#fff" strokeWidth="0.8" opacity="0.6" />
      <Bow id="wb" x={112} y={55} s={0.66} turn={6} c={a} tails={1.200} droop={5} /><Gem x={112} y={55} r={1.900} c="#fff3b8" gold={GOLD} shape="star" />
      <g transform="translate(149.500 14)"><path d="M0-3V0" stroke={threadOf(GOLD)} strokeWidth="0.700" /><path d={STAR} transform="translate(0 3.500) scale(1.350) rotate(8)" fill="#ffdf7e" stroke={threadOf(GOLD)} strokeWidth="0.45" /></g>
      {[[122, 40, 1], [135, 44, 0.75], [127, 28, 0.7]].map(([x, y, s]) => <path key={x} d={STAR} transform={`translate(${x} ${y}) scale(${s}) rotate(${x})`} fill={a} opacity="0.9" />)}
    </g>
  );
});
const headdress = head("headdress", "lace headdress", [["#fffafd", "#f6a9c7"], ["#2b2033", "#fffafd"], ["#ffd1e3", "#fffafd"]], ({ c, a }) => {
  const line = arch(60, 88, 41.500, 26), lace = isDark(c) ? glow(c, 0.18) : WHITE, tie = isPale(a) && isPale(c) ? "#f59ab9" : a;
  return (
    <g {...round}>
      <HairShade d={between(beside(line, 0), beside(line, 7.500))} o={0.22} />
      <Ruffle id="r1" along={line} depth={-9.500} n={23} c={c} seed={4} level={0} stitch={false} fan={0.1} trim={{ c: isDark(c) ? lace : isPale(c) && c !== WHITE ? WHITE : tie, depth: 2, pitch: 2.400 }} />
      <Ruffle id="r2" along={line} depth={5} n={25} c={c} seed={7} level={0} stitch={false} fan={-0.02} trim={{ c: lace, depth: 1.600, pitch: 2.100 }} line={0.85} />
      <Solid id="hb" d={between(beside(line, -2), beside(line, 2))} c={isDark(c) ? glow(c, 0.08) : blend(c, tie, 0.16)} line={0.7} /><path d={through(line)} fill="none" stroke={tie} strokeWidth="1" strokeDasharray="1.600 1" />
      {[[80.500, 85, -1], [159.500, 85, 1]].map(([x, y, w]) => <g key={x}>{[-1, 1].map((k) => <path key={k} d={pen([[x, y], [x + w * 3 + k * 1.500, y + 14], [x + w * (1 + k), y + 30]], 1.900, 0.8, 0.8)} fill={tie} stroke={threadOf(tie)} strokeWidth="0.700" />)}</g>)}
      <Bows id="hs" at={[[81, 84.500, 0.72, -24], [159, 84.500, 0.72, 24]]} c={tie} tails={0.8} /><Roses id="hr" at={[[81, 84.500, 3.400, isPale(a) ? "#fff3f6" : "#ffe1ea", 0], [159, 84.500, 3.400, isPale(a) ? "#fff3f6" : "#ffe1ea", 40]]} />
    </g>
  );
});
const hairpin = head("hairpin", "tassel hairpin", [["#e8c27f", "#b7334f"], ["#d8d4e6", "#9a6cc8"], ["#e8c27f", "#4fb8b8"]], ({ c, a }) => {
  // folded petals of silk on a gold pin, and three strings that swing beside her face
  const petal = (q, r) => <g key={q} transform={`rotate(${q})`}><path d={`M0 0C-3.200-1.500-4-5-2.200-${r}C-1-${r + 1.600} 1-${r + 1.600} 2.200-${r}C4-5 3.200-1.500 0 0Z`} fill={r > 7 ? a : glow(a, 0.35)} stroke={threadOf(a)} strokeWidth="0.55" /><path d={`M0-.800V-${r}M-1.100-2.500C-1.800-4-1.500-6-.900-${r - 1}M1.100-2.500C1.800-4 1.500-6 .900-${r - 1}`} fill="none" stroke={dusk(a, 0.8)} strokeWidth="0.35" opacity="0.7" /></g>;
  return (
    <g {...round}>
      <HairShade d="M141 62C143 74 152 79 160 75L157 60Z" />
      <Wire c={c} w={1.700} d="M128 44L171 80" /><Metal id="kn" d="M126.300 42.500a3 3 0 1 1 3.800 3.800Z" c={c} />
      {[[150, 0], [156.500, 1], [163, 2]].map(([x, i]) => <g key={i}><Wire c={c} w={0.5} d={`M${x} 74V${92 + i * 3}`} /><Pearls id={`p${i}`} at={steps(3).map((t) => [x, 78 + t * (11 + i * 3), 1.300])} c={i === 1 ? glow(a, 0.5) : "#fff3f6"} /><path d={`M${x - 1.500} ${92 + i * 3}L${x - 2.600} ${106 + i * 4}H${x + 2.600}L${x + 1.500} ${92 + i * 3}Z`} fill={a} stroke={threadOf(a)} strokeWidth="0.55" /><path d={[-1.200, 0, 1.200].map((k) => `M${n2(x + k * 0.6)} ${94 + i * 3}L${n2(x + k)} ${105.500 + i * 4}`).join("")} stroke={threadOf(a)} strokeWidth="0.35" /><Metal id={`m${i}`} d={`M${x - 1.900} ${90.500 + i * 3}H${x + 1.900}V${93 + i * 3}H${x - 1.900}Z`} c={c} line={0.45} /></g>)}
      <g transform="translate(155 66) scale(1.100)">{[0, 45, 90, 135, 180, 225, 270, 315].map((q) => petal(q + 10, 8.500))}{[0, 60, 120, 180, 240, 300].map((q) => petal(q + 30, 5.200))}<Pearls id="mi" at={[[0, 0, 1.900]]} /><Pearls id="mj" at={steps(5, 0, 5).map((i) => [Math.cos(i * 1.047) * 2.900, Math.sin(i * 1.047) * 2.900, 0.65])} c={c} /></g>
      <g transform="translate(140 55) scale(.550)">{[0, 72, 144, 216, 288].map((q) => petal(q, 5.500))}<Pearls id="mk" at={[[0, 0, 1.700]]} /></g>
    </g>
  );
});
const starclips = head("starclips", "star clips", [["#ffcf6b", "#f6a9c7"], ["#c9b1ee", "#fffafd"], ["#f6a9c7", "#fff3b8"]], ({ c, a }) => {
  const star = (x, y, s, turn, q, k) => <g key={k} transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}><path d={STAR} transform="translate(.300 .600)" fill="#4a1630" opacity="0.3" stroke="#4a1630" strokeWidth="1.200" strokeLinejoin="round" /><path d={STAR} fill={glow(GOLD, 0.2)} stroke={threadOf(GOLD)} strokeWidth="1.300" strokeLinejoin="round" /><path d={STAR} fill={q} stroke={glow(GOLD, 0.5)} strokeWidth="0.700" strokeLinejoin="round" /><path d="M0 1.450-1.850 2.550-1.350.500-2.950-.850-.860-1.050 0-3Z" fill="#fff" opacity="0.28" /><path d="M-1.600-.500L-.700-.700-.200-1.900" fill="none" stroke="#fff" strokeWidth="0.450" strokeLinecap="round" /></g>;
  return (
    <g {...round}>
      {[[85, 84, 103, 75], [84.500, 91, 100, 85]].map(([x0, y0, x1, y1]) => <g key={y0}><path d={`M${x0} ${y0 + 1.200}L${x1} ${y1 + 1.200}`} stroke="#4a1630" strokeWidth="3" opacity="0.25" /><Wire c={GOLD} w={1.900} d={`M${x0} ${y0}L${x1} ${y1}`} /></g>)}
      {star(88.500, 81.500, 2.300, -14, c, 1)}{star(101, 75.500, 1.700, 10, a, 2)}{star(87.500, 92, 1.450, 8, a, 3)}{star(98.500, 86, 1.250, -8, c, 4)}
      {star(151.500, 74.500, 1.900, 16, c, 5)}{star(158, 84, 1.250, -6, a, 6)}
      <Sparkles at={[[94, 69, 1.500], [80, 74, 1.100], [160, 70, 1.300]]} />
    </g>
  );
});
const straw = (c) => <pattern id="straw" width="4.400" height="3.200" patternUnits="userSpaceOnUse"><path d="M0 .800C.700.100 1.500.100 2.200.800S3.700 1.500 4.400.800M0 2.400C.700 3.100 1.500 3.100 2.200 2.400S3.700 1.700 4.400 2.400" fill="none" stroke={dusk(c, 0.65)} strokeWidth="0.42" opacity="0.6" /><path d="M0 1.600H4.400" stroke={glow(c, 0.7)} strokeWidth="0.35" opacity="0.6" /></pattern>;
const sunhat = head("sunhat", "sun hat", [["#f3dfae", "#f6a9c7"], ["#fffafd", "#9a6cc8"], ["#e6cdb0", "#a9dcc8"]], {
  behind: ({ c }) => <g><defs>{straw(dusk(c, 0.6))}</defs><path d="M61 71C66 46 92 38 120 38 148 38 174 46 179 71 172 92 68 92 61 71Z" fill={dusk(c, 0.62)} stroke={threadOf(c)} strokeWidth="1" /><path d="M61 71C66 46 92 38 120 38 148 38 174 46 179 71 172 92 68 92 61 71Z" fill="url(#straw)" /></g>,
  draw: ({ c, a }) => {
    const brim = "M59 70C61 63.500 72 59.500 86 59 97 62.500 143 62.500 154 59 168 59.500 179 63.500 181 70 182 77 172 80.500 160 78 149 74.500 136 72.500 120 72.500 104 72.500 91 74.500 80 78 68 80.500 58 77 59 70Z", crown = "M84 62C83 44 92 27 105 24 115 21.800 126 21.800 136 24 149 27 157 44 156 62 146 67.500 94 67.500 84 62Z", ring = trace("M84 60.500C95 66.500 145 66.500 156 60.500", 12), top = trace("M83.800 53C95 59 145 59 156 53", 12);
    return (
      <g {...round}>
        <defs>{straw(c)}<clipPath id="cw"><path d={crown} /></clipPath><clipPath id="bw"><path d={brim} /></clipPath></defs>
        <HairShade d="M76 78C90 73 105 71 120 71 135 71 150 73 164 78L161 88C150 82 135 79.500 120 79.500 105 79.500 90 82 79 88Z" o={0.3} />
        <Solid id="bm" d={brim} c={c} line={1.050} y1={0.1} dark={0.6} /><path d={brim} fill="url(#straw)" />
        <g clipPath="url(#bw)"><path d="M82 60C95 68 145 68 158 60L160 65C146 73 94 73 80 65Z" fill={dusk(c, 0.95)} opacity="0.3" /><path d={["M60 73C74 68 98 67.500 120 67.500 142 67.500 166 68 180 73", "M61 70C74 64.500 98 64 120 64 142 64 166 64.500 179 70"].join("")} fill="none" stroke={dusk(c, 0.7)} strokeWidth="0.45" opacity="0.6" /></g>
        <path d="M61 71.500C72 66.500 76 66 82 66.500" fill="none" stroke={glow(c, 0.9)} strokeWidth="1" opacity="0.8" />
        <Solid id="cr" d={crown} c={c} line={1.050} dark={0.7} x2={1} y2={0.7} /><path d={crown} fill="url(#straw)" />
        <g clipPath="url(#cw)"><path d={[32, 38.500, 45, 51.500].map((y) => `M82 ${y}C95 ${y + 6} 145 ${y + 6} 158 ${y}`).join("")} fill="none" stroke={dusk(c, 0.7)} strokeWidth="0.45" opacity="0.55" /><path d="M140 22C156 32 160 48 158 68L148 68C152 50 150 34 140 22Z" fill={dusk(c, 0.9)} opacity="0.22" /><path d="M96 32C92 40 90.500 47 90.500 54" fill="none" stroke={glow(c, 0.9)} strokeWidth="3.500" opacity="0.5" /></g>
        <Solid id="rb" d={between(top, ring)} c={a} line={0.8} x2={1} y2={0.2} /><path d={through(beside(top, 1.600).slice(1, 6))} fill="none" stroke="#fff" strokeWidth="0.900" opacity="0.6" />
        <Bow id="sb" x={148} y={59.500} s={0.95} turn={12} c={a} tails={1.500} droop={8} />
        <Leaves at={[[139, 60, 8, 160], [140, 57, 8, 205], [136, 63, 6, 130, "#5f9468"]]} /><Blooms at={[[133, 62, 0.95, 10]]} c={WHITE} /><Roses id="sr" at={[[139.500, 59.500, 5.600, isPale(c) && c === WHITE ? "#c9b1ee" : "#f59ab9", 20]]} />
      </g>
    );
  },
});
const headset = head("headset", "stage headset", [["#fffafd", "#f6a9c7"], ["#2b2033", "#f27aa0"], ["#fffafd", "#9a6cc8"]], ({ c, a }) => {
  const line = arch(47, 97, 43, 26), cup = (x, flip) => <g transform={`translate(${x} 100) scale(${flip} 1)`}><ellipse cx="1.500" cy="1.500" rx="9.500" ry="13" fill="#4a1630" opacity="0.25" /><Solid id={`c${flip + 1}`} d="M-9 0C-9-8-5.500-13 0-13S9-8 9 0 5.500 13 0 13-9 8-9 0Z" c={a} line={0.95} /><Solid id={`d${flip + 1}`} d="M-6.500-.500C-6.500-6.500-4-10-.500-10S6-6.500 6-.500 3.500 9 0 9-6.500 5.500-6.500-.500Z" c={c} line={0.6} /><path d={HEART} transform="translate(-.200 -.300) scale(.820)" fill={a} stroke={threadOf(a)} strokeWidth="0.45" /><path d="M-4.500-3.500C-4-6.500-2.500-8.300-.700-8.500" fill="none" stroke="#fff" strokeWidth="1" opacity="0.8" /></g>;
  return (
    <g {...round}>
      <HairShade d={between(beside(line, 1), beside(line, 5))} o={0.2} />
      <Solid id="hb" d={between(beside(line, -2.800), beside(line, 2.200))} c={c} line={0.95} /><path d={through(beside(line, 1).slice(3, -3))} fill="none" stroke={a} strokeWidth="1.400" /><path d={through(beside(line, -1.600).slice(5, 13))} fill="none" stroke="#fff" strokeWidth="0.900" opacity="0.8" />
      {cup(77.500, 1)}{cup(162.500, -1)}
      {/* the little microphone at her mouth */}
      <Wire c={isDark(c) ? "#8d82a0" : SILVER} w={1.100} d="M78 109C80 122 90 128.500 103 126.500" /><g transform="translate(105.500 126) rotate(-10)"><path d="M-2.500-2.200C-1.500-3.200 2.500-3.300 4-1.800 5.200-.600 5.200 1 4 2 2.500 3.300-1.500 3.200-2.500 2.200Z" fill="#4b3f5c" stroke="#2b2033" strokeWidth="0.700" /><path d="M-.500-2.600V2.600M1.400-2.700V2.700M3.200-2V2.200M-2.300 0H4.700" stroke="#8d82a0" strokeWidth="0.300" /><path d="M-1-1.700C.500-2.300 2-2.200 3-1.500" fill="none" stroke="#fff" strokeWidth="0.450" opacity="0.7" /></g>
      <Sparkles at={[[88, 61, 1.700], [152, 63, 1.300]]} c={isDark(c) ? a : "#fff"} />
    </g>
  );
});

// ---------------------------------------------------------------- on her face
const EYE = [[104.200, 100], [137.400, 100]];
const glasses = face("glasses", "round glasses", [["#5d3f78", "#ffffff"], ["#e8c27f", "#ffffff"], ["#f27aa0", "#ffffff"]], ({ c }) => (
  <g {...round}>
    {EYE.map(([x, y], i) => <g key={x}><path d={`M${x - 13.200} ${y}A13.200 12.600 0 1 1 ${x + 13.200} ${y}A13.200 12.600 0 1 1 ${x - 13.200} ${y}Z`} fill="none" stroke="#8a2f4e" strokeWidth="1.500" opacity="0.18" transform="translate(.500 1.600)" /><ellipse cx={x} cy={y} rx="13.200" ry="12.600" fill="#fff" opacity="0.13" /><path d={i ? "M143.500 90.500L133 109.500M147 93.500L138.500 109" : "M110 90.500L99.500 109.500M113.500 93.500L105 109"} stroke="#fff" strokeWidth={2.400} opacity="0.32" /></g>)}
    <Wire c={c} w={1.400} d={`${EYE.map(([x, y]) => `M${x - 13.200} ${y}A13.200 12.600 0 1 1 ${x + 13.200} ${y}A13.200 12.600 0 1 1 ${x - 13.200} ${y}Z`).join("")}M117.200 97.500C118.800 95 122.600 95 124.300 97.500M91.200 96.500L86.500 95M150.500 96.500L154.800 95`} />
    <path d="M93.500 93.500C95 90.500 98 88.700 101 88.300M126.700 93.500C128.200 90.500 131.200 88.700 134.200 88.300" fill="none" stroke="#fff" strokeWidth="0.700" opacity="0.8" />
  </g>
));
const heartshades = face("heartshades", "heart sunglasses", [["#f27aa0", "#3b2a4a"], ["#c9b1ee", "#3b2a4a"], ["#2b2033", "#f6a9c7"]], ({ c, a }) => {
  const heart = (x, y) => `M${x} ${y + 13.500}C${x - 8} ${y + 8.500} ${x - 15} ${y + 2.500} ${x - 14.800} ${y - 4.500}C${x - 14.500} ${y - 10.500} ${x - 9.500} ${y - 12.500} ${x - 5.500} ${y - 11.500}C${x - 2.800} ${y - 10.800} ${x - 0.800} ${y - 9} ${x} ${y - 7}C${x + 0.800} ${y - 9} ${x + 2.800} ${y - 10.800} ${x + 5.500} ${y - 11.500}C${x + 9.500} ${y - 12.500} ${x + 14.500} ${y - 10.500} ${x + 14.800} ${y - 4.500}C${x + 15} ${y + 2.500} ${x + 8} ${y + 8.500} ${x} ${y + 13.500}Z`;
  return (
    <g {...round}>
      <defs><linearGradient id="gl" x1="0.2" y1="0" x2="0.7" y2="1"><stop offset="0" stopColor={a} stopOpacity="0.92" /><stop offset="0.55" stopColor={a} stopOpacity="0.74" /><stop offset="1" stopColor={blend(a, "#f6a9c7", 0.5)} stopOpacity="0.55" /></linearGradient></defs>
      {EYE.map(([x, y], i) => <g key={x}><path d={heart(x, y)} transform="translate(.600 2)" fill="none" stroke="#8a2f4e" strokeWidth="2" opacity="0.2" /><path d={heart(x, y)} fill="url(#gl)" /><path d={i ? "M130 95C131 92.500 133 91.300 135 91.500 132.500 94 131 97 130.500 100.500 129.700 99 129.500 97 130 95ZM144 92L136.500 107 138.800 105.500 146 92.500Z" : "M96.800 95C97.800 92.500 99.800 91.300 101.800 91.500 99.300 94 97.800 97 97.300 100.500 96.500 99 96.300 97 96.800 95ZM110.800 92L103.300 107 105.600 105.500 112.800 92.500Z"} fill="#fff" opacity="0.55" /></g>)}
      <g fill="none"><path d={`${EYE.map(([x, y]) => heart(x, y)).join("")}M117.800 95C119.300 93.300 122.200 93.300 123.800 95M89.500 95L85.500 94M152 95L155.500 94`} stroke={threadOf(c)} strokeWidth="3.300" /><path d={`${EYE.map(([x, y]) => heart(x, y)).join("")}M117.800 95C119.300 93.300 122.200 93.300 123.800 95M89.500 95L85.500 94M152 95L155.500 94`} stroke={c} strokeWidth="2.200" /><path d={EYE.map(([x, y]) => `M${x - 13.700} ${y - 2}C${x - 14} ${y - 8.500} ${x - 9.500} ${y - 11} ${x - 6} ${y - 10.500}`).join("")} stroke={isDark(c) ? glow(c, 0.9) : "#fff"} strokeWidth="0.800" opacity="0.8" transform="translate(-.500 -.700)" /></g>
    </g>
  );
});
const cheekstars = face("cheekstars", "cheek stickers", [["#ffcf6b", "#f6a9c7"], ["#c9b1ee", "#ffcf6b"], ["#f6a9c7", "#a9dcc8"]], ({ c, a }) => {
  const one = (d, x, y, s, turn, q, k) => <g key={k} transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`} {...round}><path d={d} fill="#fff" stroke="#fff" strokeWidth={n2(1.500 / s)} /><path d={d} fill={q} stroke={threadOf(q)} strokeWidth={n2(0.45 / s)} /><path d="M-1.500-.600Q-1-1.500 0-1.700" fill="none" stroke="#fff" strokeWidth={n2(0.6 / s)} /></g>;
  return <g>{one(STAR, 97.500, 116.500, 1.250, -12, c, 1)}{one(HEART, 104.500, 119.500, 0.45, -14, a, 2)}{one(STAR, 92.300, 111.800, 0.62, 14, a, 3)}{one(HEART, 145, 115.500, 0.72, 12, a, 4)}{one(STAR, 138, 119, 0.72, 16, c, 5)}{one(STAR, 150, 110.300, 0.55, -8, c, 6)}</g>;
});

// ---------------------------------------------------------------- round her neck
const nape = trace("M112.500 138.300C115 142 125.500 141.500 129.800 135.800", 12);
const choker = neck("choker", "heart choker", [["#2b2033", "#f6a9c7"], ["#fffafd", "#e8577f"], ["#9a6cc8", "#fff1d9"]], ({ c, a }) => {
  const line = trace("M113.600 133.200C115.500 137 125 136.600 128.200 131.400", 12), stone = isPale(a) && a === "#fff1d9" ? "#fff3c9" : a;
  return (
    <g {...round}>
      <path d={between(beside(line, 1.400), beside(line, 3.200))} fill="#8a2f4e" opacity="0.26" />
      <Lace along={beside(line, 1.200)} depth={2.300} pitch={2.500} c={isDark(c) ? glow(c, 0.2) : c} /><path d={between(beside(line, -1.700), beside(line, 1.500))} fill={c} stroke={threadOf(c)} strokeWidth="0.750" /><path d={through(beside(line, -0.7).slice(1, 7))} fill="none" stroke={isDark(c) ? glow(c, 0.8) : "#fff"} strokeWidth="0.700" opacity="0.7" />
      <Wire c={GOLD} w={0.45} d="M121 137.200V139.800" /><g transform="translate(121.100 143) scale(.900)"><path d={HEART} transform="translate(.300 .700)" fill="#8a2f4e" opacity="0.3" /><path d={HEART} fill={stone} stroke={threadOf(GOLD)} strokeWidth="1.700" /><path d={HEART} fill={stone} stroke={GOLD} strokeWidth="0.900" /><path d="M-2.700-1C-2.700-2.200-1.900-2.700-1.200-2.600" fill="none" stroke="#fff" strokeWidth="0.800" /><path d="M.500 2.300C1.800 1.300 3 0 3.200-1.200" fill="none" stroke={dusk(stone, 0.7)} strokeWidth="0.700" opacity="0.6" /></g>
    </g>
  );
});
const pearls = neck("pearls", "pearls", [["#fffafd", "#e3d4ff"], ["#ffd1e3", "#fffafd"], ["#fff3b8", "#fffafd"]], ({ c, a }) => {
  const one = evenly(trace("M111.500 138.800C113 146 117 149 121.300 149 126 148.500 130 144 130.900 136.300", 14), 14), two = evenly(trace("M109.500 140.500C110.500 152 115.500 158.300 121.300 158.300 127.500 157.800 132.500 150 133 137.800", 16), 22), size = (t, k) => k * (0.75 + 0.42 * Math.sin(Math.PI * t));
  return (
    <g {...round}>
      <path d={through(one.map(([x, y]) => [x + 0.7, y + 1.800])) + through(two.map(([x, y]) => [x + 0.7, y + 2]))} fill="none" stroke="#8a2f4e" strokeWidth="2.200" opacity="0.22" />
      <Pearls id="p2" at={two.map(([x, y], i) => [x, y, size(i / 22, 1.550)])} c={a} /><Pearls id="p1" at={one.map(([x, y], i) => [x, y, size(i / 14, 1.600)])} c={c} />
      <Gem x={121.300} y={162.300} r={2.200} c={isPale(a) ? "#f7b6cf" : a} gold={GOLD} shape="drop" />
    </g>
  );
});
const bowtie = neck("bowtie", "ribbon tie", [["#e8577f", "#fffafd"], ["#9a6cc8", "#fffafd"], ["#2b2033", "#f6a9c7"], ["#e8c27f", "#fffafd"]], { over: ({ c, a }) => (
  <g {...round}>
    <path d={between(beside(nape, 1.500), beside(nape, 3.500))} fill="#8a2f4e" opacity="0.22" /><path d={between(beside(nape, -1.300), beside(nape, 1.700))} fill={c} stroke={threadOf(c)} strokeWidth="0.750" /><path d={through(beside(nape, -0.300).slice(1, 6))} fill="none" stroke={isDark(c) ? glow(c, 0.7) : "#fff"} strokeWidth="0.600" opacity="0.6" />
    <Bow id="nb" x={121.200} y={144.500} s={0.86} c={c} edge={a} tails={1.350} droop={5} turn={-3} /><Gem x={121.200} y={144.500} r={1.500} c={isPale(a) ? "#fff3f6" : a} gold={GOLD} />
  </g>
) });
const scarf = neck("scarf", "knit scarf", [["#f6a9c7", "#fffafd"], ["#c9b1ee", "#fffafd"], ["#b7334f", "#f3dfae"], ["#a9dcc8", "#fffafd"]], { over: ({ c, a }) => {
  const tail = (id, x0, x1, y0, y1, lean) => { const d = drape({ rows: [[y0, x0, x1, 1], [lerp(y0, y1, 0.5), x0 - 0.6 + lean * 0.5, x1 + 0.8 + lean * 0.5, 1.200], [y1, x0 - 1 + lean, x1 + 1.200 + lean, 1.600]], folds: 1 }); return <g key={id}><Shadow a={d.edge?.(0, 0, 1, 6) ?? []} b={(d.edge?.(0, 0, 1, 6) ?? []).map(([x, y]) => [x - 3, y + 2])} c="#93344f" o={0.26} /><path d={steps(7, 0.06, 0.94).map((u) => { const [x, y] = d.flat(u, 0.98); return `M${p2(x, y)}C${p2(x + 0.6, y + 2.500)} ${p2(x - 0.6, y + 4.500)} ${p2(x + (u - 0.5) * 1.500, y + 7.500)}`; }).join("")} fill="none" stroke={threadOf(a)} strokeWidth="2" /><path d={steps(7, 0.06, 0.94).map((u) => { const [x, y] = d.flat(u, 0.98); return `M${p2(x, y)}C${p2(x + 0.6, y + 2.500)} ${p2(x - 0.6, y + 4.500)} ${p2(x + (u - 0.5) * 1.500, y + 7.500)}`; }).join("")} fill="none" stroke={a} strokeWidth="1.200" /><Hang id={id} d={d} c={c} cloth="knit" top={0.7} line={1} inner={(q) => <g><Knit d={q} c={c} ribs={5} v0={0} v1={1} />{[0.68, 0.82].map((v) => <path key={v} d={between(q.round(v, 6), q.round(v + 0.07, 6))} fill={a} />)}</g>} /><Round d={d} c={c} o={0.8} /></g>; };
  const soft = (d) => { const t = d.round(0, 8), b = d.round(1, 8), l = d.left(0.5), r = d.right(0.5), [tl, tr, bl, br] = [t[0], t.at(-1), b[0], b.at(-1)]; return `M${p2(...t[1])}${through(t.slice(1, -1), false)}Q${p2(...tr)} ${p2(...r)}Q${p2(...br)} ${p2(...b.at(-2))}${through([...b].reverse().slice(1, -1), false)}Q${p2(...bl)} ${p2(...l)}Q${p2(...tl)} ${p2(...t[1])}Z`; };
  const wrap = (id, d, c0) => <Hang key={id} id={id} d={d} shape={soft(d)} c={c0} cloth="knit" top={0.15} line={1.050} inner={(q) => <Knit d={q} c={c0} ribs={0} v0={0} v1={1} cables={[]} />} />;
  const low = drape({ rows: [[136, 101.500, 140, 5], [143, 99.500, 143, 8], [150.500, 105.500, 138.500, 9]], folds: 1, tilt: -3, tiltTop: -3, curvy: true }), up = drape({ rows: [[127.500, 103.500, 139, 3.800], [133.500, 100.500, 141.500, 7], [140, 104.500, 139, 8]], folds: 1, tilt: -3, tiltTop: -3, curvy: true });
  const lines = (d, n) => steps(n, 0.1, 0.9).map((v) => through(d.round(v, 14))).join("");
  return (
    <g {...round}>
      {tail("t2", 124, 134.500, 146, 176, 2)}
      <Shadow a={low.round(1, 10)} b={low.round(1, 10).map(([x, y]) => [x + 0.5, y + 5])} c="#93344f" o={0.32} />
      {tail("t1", 126.500, 138.500, 146, 193, 3.500)}
      {wrap("w1", low, dusk(c, 0.1))}<path d={lines(low, 3)} fill="none" stroke={threadOf(c)} strokeWidth="0.5" opacity="0.4" />
      <Shadow a={up.round(1, 10)} b={up.round(1, 10).map(([x, y]) => [x, y + 3])} c={c} o={0.4} />
      {wrap("w2", up, c)}<path d={lines(up, 3)} fill="none" stroke={threadOf(c)} strokeWidth="0.5" opacity="0.4" />
      <path d={["M104 133C108 137.500 113 140 118 140.800", "M137.500 129C135 134 131 137.500 126.500 139", "M102.500 144C107 149 112 152 117 153"].map((d) => pen(trace(d), 1.300, 1, 0, 0.2)).join("")} fill={threadOf(c)} opacity="0.55" />
      {/* the end that is pulled through */}
      <path d="M124.500 139.500C128.500 137.500 134 137.500 138 139.500 139.500 143 139 148 137 151.500 133 153 128.500 153 125.500 151.500 123.500 147.500 123.300 143 124.500 139.500Z" fill={c} stroke={threadOf(c)} strokeWidth="1.050" /><defs><Weave id="wk" cloth="knit" c={c} /></defs><path d="M124.500 139.500C128.500 137.500 134 137.500 138 139.500 139.500 143 139 148 137 151.500 133 153 128.500 153 125.500 151.500 123.500 147.500 123.300 143 124.500 139.500Z" fill="url(#wk)" /><path d={["M128 141C127 145 127 148.500 128 151.500", "M131.500 140C131 144 131 148.500 131.500 152.300", "M135 140.500C135.500 144.500 135.300 148.500 134.500 151.500"].join("")} fill="none" stroke={threadOf(c)} strokeWidth="0.55" opacity="0.5" /><path d="M126.500 141.500C126 145 126 148 126.800 150.500" fill="none" stroke={glow(c, 0.8)} strokeWidth="1.200" opacity="0.6" />
    </g>
  );
} });
const moon = neck("moon", "moon pendant", [["#e8c27f", "#fff3b8"], ["#d8d4e6", "#c9b1ee"], ["#f6a9c7", "#fffafd"]], ({ c, a }) => {
  const metal = c === "#f6a9c7" ? "#eeb3a4" : c, crescent = "M1.500-6C-4.500-5.500-7.200 1-4.200 5.200-1.200 9.300 5 8.600 7 4.200 3.800 5.600.200 4.500-1 1.400-2-1.300-.900-4.400 1.500-6Z";
  return (
    <g {...round}>
      <path d="M111.500 139C112.500 150 116.500 157.500 121.300 159.500 127 157 131 148 131.500 136.500" transform="translate(.600 1.500)" fill="none" stroke="#8a2f4e" strokeWidth="1" opacity="0.25" /><Wire c={metal} w={0.55} d="M111.500 139C112.500 150 116.500 157.500 121.300 159.500 127 157 131 148 131.500 136.500" /><Pearls id="mp" at={[[114.200, 151, 0.95], [128.700, 149.500, 0.95], [117, 156, 0.75], [126, 155, 0.75]]} c={a} />
      <g transform="translate(120.500 166.500)"><path d={crescent} transform="translate(.700 1.200)" fill="#8a2f4e" opacity="0.28" /><Metal id="mo" d={crescent} c={metal} line={0.75} /><path d="M-3.700 3.500C-2 6.500 1.500 7.300 4.300 6.200" fill="none" stroke={dusk(metal, 0.7)} strokeWidth="0.600" opacity="0.7" /><Wire c={metal} w={0.4} d="M3-5.500V-2" /><Gem x={3} y={0.200} r={2} c={a} gold={metal} shape="star" /></g>
      <Sparkles at={[[128, 161, 1.300]]} />
    </g>
  );
});

// ---------------------------------------------------------------- in her hand
const [GX, GY] = BODY.grip.at;
/** Drawn round her hand: (0, 0) is where she holds it, up is where the thing points. */
const Held = ({ turn = BODY.grip.angle, children }) => <g transform={`translate(${GX} ${GY}) rotate(${turn})`} {...round}>{children}</g>;
const heartbag = hand("heartbag", "heart bag", [["#e8577f", "#fffafd"], ["#f6a9c7", "#3b2a4a"], ["#c9b1ee", "#fffafd"], ["#2b2033", "#f6a9c7"]], ({ c, a }) => {
  const heart = "M0 44C-13 35.500-22.500 27-22 15.500-21.500 7-14.500 2.500-8 4.500-4 5.700-1 8.500 0 12 1 8.500 4 5.700 8 4.500 14.500 2.500 21.500 7 22 15.500 22.500 27 13 35.500 0 44Z", small = "M0 39.500C-11.500 32-19.300 24.500-18.800 15.500-18.400 9-13 6-8.300 7.500-4.500 8.700-1 12 0 16 1 12 4.500 8.700 8.300 7.500 13 6 18.400 9 18.800 15.500 19.300 24.500 11.500 32 0 39.500Z", chain = "M-14.500 7C-12-3-6-9 0-9.500 6-9 12-3 14.500 7";
  return (
    <Held turn={3}>
      <g transform="translate(0 9)">
        <path d={chain} fill="none" stroke={threadOf(GOLD)} strokeWidth="2.900" strokeDasharray="2.700 .700" strokeLinecap="butt" /><path d={chain} fill="none" stroke={GOLD} strokeWidth="1.900" strokeDasharray="2.300 1.100" strokeLinecap="butt" /><path d={chain} fill="none" stroke={glow(GOLD, 0.8)} strokeWidth="0.600" strokeDasharray="1.700 1.700" />
        {/* the side of the bag, then its front, quilted */}
        <path d={heart} transform="translate(2.600 1.300)" fill={dusk(c, 0.75)} stroke={threadOf(c)} strokeWidth="1.050" />
        <defs><clipPath id="hc"><path d={small} /></clipPath></defs>
        <Solid id="hb" d={heart} c={c} line={1.050} />
        <g clipPath="url(#hc)"><path d={steps(9, -45, 45).map((x) => `M${n2(x)} 0L${n2(x + 42)} 46M${n2(x)} 0L${n2(x - 42)} 46`).join("")} stroke={dusk(c, 0.8)} strokeWidth="0.6" opacity="0.65" /><path d={steps(9, -45, 45).map((x) => `M${n2(x)} .900L${n2(x + 42)} 46.900M${n2(x)} .900L${n2(x - 42)} 46.900`).join("")} stroke={glow(c, 0.8)} strokeWidth="0.45" opacity="0.5" /></g>
        <Stitch d={small} c={isDark(c) ? glow(c, 0.7) : glow(c, 0.9)} w={0.5} />
        <path d="M-18.500 13C-18 8.500-14.500 6-11 6.500-14 8.500-16 12-16.500 16.500-17.800 16-18.600 14.700-18.500 13Z" fill="#fff" opacity="0.65" />
        <Lace along={trace("M-8.500 4.700C-4 5.900-1 8.700 0 12.200 1 8.700 4 5.900 8.500 4.700")} depth={-2.400} pitch={2.600} c={isDark(a) ? WHITE : a} plain />
        <Bow id="hw" x={0} y={15} s={0.72} c={a} tails={0.9} /><Gem x={0} y={15} r={1.700} c={isPale(a) ? "#f7b6cf" : "#fff3f6"} gold={GOLD} shape="star" />
        {[-14.500, 14.500].map((x) => <circle key={x} cx={x} cy="7" r="1.700" fill="none" stroke={GOLD} strokeWidth="1" />)}
      </g>
    </Held>
  );
});
const bunny = hand("bunny", "bunny plush", [["#fffafd", "#f6a9c7"], ["#e3d4ff", "#f6a9c7"], ["#fff1d9", "#e8577f"]], ({ c, a }) => {
  const ink = threadOf(c), limb = (d, id) => <Solid id={id} d={d} c={c} line={1} dark={0.55} />, blush = "#f6a9c7";
  return ( // she holds it by its paw
    <Held turn={0}>
      <g transform="translate(9 12) rotate(9)">
        {limb("M-6 10C-10 4-12-4-10.500-11-9.500-14-5.500-14-4.800-11-4-4-1.500 3 1.500 7Z", "la")}
        {limb("M-9 38C-14 42-15.500 49-12 52-8 54.500-2.500 52-1.500 46L-2 37Z", "l1")}{limb("M5 38C4.500 44 6 51.500 10.500 52.500 15.500 53 17 47.500 15 42.500L11 36Z", "l2")}
        <Solid id="bd" d="M-10 28C-10.500 20-5 14 2 14 9.500 14 14.500 20 14 28 14 37 9.500 42.500 2 42.500S-9.500 37-10 28Z" c={c} line={1} dark={0.55} /><ellipse cx="2" cy="31" rx="7" ry="8.500" fill={glow(c, 0.8)} opacity="0.75" />
        {limb("M12 21C17 22.500 21.500 27.500 21 32 20.500 35.500 16.500 36 14 33 11.500 30 10.500 26 11 22.500Z", "ra")}
        {/* a little dress for the bunny */}
        <Ruffle id="bs" along={trace("M-9.500 32C-5 35 9 35 13.700 32")} depth={6.500} n={8} c={a} seed={3} trim={{ c: WHITE, depth: 1.500, pitch: 2.100 }} fan={0.2} line={0.85} /><path d="M-9.800 25C-5 28 9 28 13.900 25L13.900 32.500C9 35.500-5 35.500-9.700 32.500Z" fill={a} stroke={threadOf(a)} strokeWidth="0.75" />
        <Solid id="e1" d="M-8 0C-14-8-18-19-14.500-24.500-12-28-7.500-25.500-5.500-20-3.500-13.500-2.500-7-2-2Z" c={c} line={1} dark={0.55} /><path d="M-8.500-4C-12.500-10-14.500-18-12.700-21.500-11-23.500-8.700-21-7.700-17-6.500-12.500-5.500-8-5-4.500Z" fill={blush} opacity="0.85" />
        <Solid id="e2" d="M7-2C7-10 10-20 15.500-22 21-23 24-16 23-8 22.300-3.500 19-3 17.300-6.500 16.500-9 15-9.500 14.500-7 14-4 13-1 11.500 1Z" c={c} line={1} dark={0.55} /><path d="M10-3.500C10.500-10 13-16.500 16-17.500 18.500-17.500 19.500-13 18.500-10 16-13 13-11 12.700-6.500 12.500-5 12-3.500 11.500-2Z" fill={blush} opacity="0.85" />
        <Solid id="hd" d="M-14.500 6C-14.500-3-7-8.500 2-8.500S18.500-3 18.500 6C18.500 14 11.500 18.500 2 18.500S-14.500 14-14.500 6Z" c={c} line={1.050} dark={0.5} />
        <path d="M-8.500-1.500C-6-4.500-3-5.500 0-5.700" fill="none" stroke="#fff" strokeWidth="2" opacity="0.7" />
        <circle cx="-5" cy="6" r="1.800" fill="#4a2338" /><circle cx="9" cy="6" r="1.800" fill="#4a2338" /><circle cx="-5.600" cy="5.300" r="0.600" fill="#fff" /><circle cx="8.400" cy="5.300" r="0.600" fill="#fff" />
        <path d="M.700 8.500C1.300 8 2.700 8 3.300 8.500 3 9.600 2.400 10 2 10.200 1.600 10 1 9.600.700 8.500Z" fill={dusk(blush, 0.4)} /><path d="M2 10.200C2 11.800.200 12.300-.700 11.400M2 10.200C2 11.800 3.800 12.300 4.700 11.400" fill="none" stroke="#4a2338" strokeWidth="0.600" /><ellipse cx="-9" cy="10" rx="2.600" ry="1.500" fill={blush} opacity="0.65" /><ellipse cx="13" cy="10" rx="2.600" ry="1.500" fill={blush} opacity="0.65" />
        <path d="M2-8.400V-4.500M-14 8L-11.500 7.500M18 8L15.500 7.500" stroke={ink} strokeWidth="0.450" opacity="0.6" /><Bow id="pb" x={2} y={20} s={0.62} c={a} tails={1.100} droop={3} />
        <path d={HEART} transform="translate(12.500 48.500) scale(.450) rotate(10)" fill={blush} /><path d={HEART} transform="translate(-9 48.500) scale(.450) rotate(-14)" fill={blush} />
      </g>
    </Held>
  );
});
const wand = hand("wand", "star wand", [["#fff3b8", "#c9b1ee"], ["#f6a9c7", "#fffafd"], ["#a9dcc8", "#fff3b8"]], ({ c, a }) => (
  <Held>
    <Solid id="st" d="M-1.700 31C-1.900 10-1.700-14-1.300-34H1.300C1.700-14 1.900 10 1.700 31Q0 33.500-1.700 31Z" c={a} line={0.9} x1={0} y1={0} x2={1} y2={0} /><path d={steps(8, -30, 28).map((y) => `M-1.500 ${n2(y)}L1.600 ${n2(y + 3)}`).join("")} stroke={GOLD} strokeWidth="0.900" />
    <Gem x={0} y={33.500} r={2.300} c={c} gold={GOLD} />
    <g transform="translate(0 -48)">
      {/* small wings behind the star */}
      {[-1, 1].map((k) => <g key={k} transform={`scale(${k} 1)`}><path d="M6 6C13-2 22-4 28-1 25.500 1 26 2.500 27 4 23 4 22.500 6 23.500 8 19 7.500 18 9.500 18.500 12 13.500 12 9 12 6 10Z" fill={WHITE} stroke={threadOf("#e3d4ff")} strokeWidth="0.8" /><path d="M11 6.500C16 2.500 21 1.500 25 1.500M12 9C16 6.500 19.500 6 22 6.200" fill="none" stroke={threadOf("#e3d4ff")} strokeWidth="0.4" opacity="0.6" /></g>)}
      <path d={STAR} transform="scale(6.200)" fill={GOLD} stroke={threadOf(GOLD)} strokeWidth="0.560" /><path d={STAR} transform="scale(5.900)" fill={c} stroke={GOLD} strokeWidth="0.300" />
      {[0, 72, 144, 216, 288].map((q) => <path key={q} d="M0 0L0-17.500 5.200-7.200Z" transform={`rotate(${q})`} fill={dusk(c, 0.5)} opacity={q > 60 && q < 250 ? 0.4 : 0.2} />)}<path d={STAR} transform="scale(3)" fill={glow(c, 0.75)} opacity="0.75" /><path d="M-8.500-4.500L-4.500-5.500-1.500-12" fill="none" stroke="#fff" strokeWidth="1.300" />
      <Gem x={0} y={0} r={3.200} c={isPale(a) ? "#f7b6cf" : a} gold={GOLD} />
    </g>
    <path d={[-1, 1].map((k) => pen([[0, -31], [k * 7, -22], [k * 4, -13], [k * 9, -4]], 1.900, 0.8, 0.7)).join("")} fill={a} stroke={threadOf(a)} strokeWidth="0.700" /><Bow id="wb" x={0} y={-31} s={0.6} c={a} tails={0} />
    <Sparkles at={[[17, -62, 2.300], [-18, -60, 1.700], [12, -36, 1.400], [-14, -35, 1.200], [24, -46, 1.300]]} c="#ffe9a8" />
  </Held>
));
const bouquet = hand("bouquet", "little bouquet", [["#f6a9c7", "#c9b1ee"], ["#fff3b8", "#f6a9c7"], ["#c9b1ee", "#fffafd"]], ({ c, a }) => {
  const paper = "#fff6ee", next = chance(12);
  return (
    <Held turn={10}>
      <path d={[[-5, 25], [-1.500, 28], [2, 26.500], [5.500, 24]].map(([x, y]) => pen([[0, 4], [x * 0.5, 14], [x, y]], 1.600, 1, 0.7)).join("")} fill="#7fae78" stroke="#4f7d58" strokeWidth="0.55" />
      {/* the back of the paper, the greens, the flowers, the paper's front */}
      <Solid id="p1" d="M-2 4C-11-6-20-18-24.500-30-19-31-16-36-11-38-6-36-2-42 4-41 9-40 13-36 18-36.500 21-32 26-31 27-28 21-15 11-4 3 5Z" c={dusk(paper, 0.16)} line={0.95} />
      <Leaves at={[[-18, -28, 13, 215], [-8, -38, 13, 255, "#5f9468"], [6, -40, 13, 285], [18, -32, 13, 322, "#5f9468"], [-21, -21, 11, 190, "#5f9468"], [23, -23, 11, 352], [0, -42, 11, 268]]} />
      <path d={[[-13, -41], [13, -44], [24, -36], [-22, -35], [1, -49]].map(([x, y]) => pen([[x * 0.4, -20], [x * 0.75, y * 0.75], [x, y]], 0.8, 1, 0.6)).join("")} fill="#7fae78" /><path d={[[-13, -41], [13, -44], [24, -36], [-22, -35], [1, -49]].flatMap(([x, y]) => steps(6).map(() => `M${p2(x + (next() - 0.5) * 7, y + (next() - 0.5) * 7)}h0`)).join("")} stroke="#fff" strokeWidth="1.900" /><path d={[[-13, -41], [13, -44], [24, -36], [-22, -35], [1, -49]].flatMap(([x, y]) => steps(3).map(() => `M${p2(x + (next() - 0.5) * 6, y + (next() - 0.5) * 6)}h0`)).join("")} stroke="#f3dfae" strokeWidth="1.100" />
      <Blooms at={[[-16.500, -19, 0.95, 20], [16.500, -21, 0.95, 50], [2.500, -37, 0.95, 8], [-6, -15, 0.8, 40], [21, -27.500, 0.7, 12]]} c={isPale(a) && a === WHITE ? WHITE : glow(a, 0.35)} />
      <Roses id="br" at={[[-10.500, -29, 7.600, a, 12], [10.500, -31, 7.800, c, 70], [0.500, -23.500, 9, c, 0], [-14.500, -24, 0.1, c, 0], [11, -17.500, 6.800, a, 110], [-8.500, -18, 6.200, c, 200]].filter(([, , r]) => r > 1)} />
      <Solid id="p2" d="M-1.500 6C-9-2-16-10-19-16.500-13-16-8-10.500-2-9.500 4-10 10-15 19-18.500 16.500-10 9-1 2.500 6Z" c={paper} line={0.95} /><path d="M-15-13C-9-10-5-5.500-1 2M14-14.500C9-9.500 5-4 1.500 2.500" fill="none" stroke={threadOf(paper)} strokeWidth="0.45" opacity="0.6" /><Lace along={trace("M-19-16.500C-13-16-8-10.500-2-9.500 4-10 10-15 19-18.500")} depth={-2.200} pitch={2.700} c={WHITE} plain />
      <Bow id="bb" x={0} y={5} s={0.8} c={isPale(a) ? "#f59ab9" : a} tails={1.700} droop={6} />
    </Held>
  );
});
const parasol = hand("parasol", "lace parasol", [["#fffafd", "#f6a9c7"], ["#2b2033", "#fffafd"], ["#ffd1e3", "#fffafd"], ["#e3d4ff", "#fffafd"]], {
  // it lies on her shoulder: one looks into it, its ribs run to the middle
  behind: ({ c, a }) => {
    const n = 8, R = 64, rim = steps(n, 0, n).map((i) => { const q = (i / n) * Math.PI * 2 + 0.2; return [Math.cos(q) * R, Math.sin(q) * R * 0.86]; }), mid = (p, q, s) => [((p[0] + q[0]) / 2) * s, ((p[1] + q[1]) / 2) * s];
    const edge = rim.slice(0, -1).flatMap((p, i) => { const q = rim[i + 1], m = mid(p, q, 0.98); return trace(`M${p2(...p)}Q${p2(...m)} ${p2(...q)}`, 7).slice(0, -1); }), closed = [...edge, edge[0]], lace = isDark(c) ? glow(c, 0.2) : WHITE, tie = isPale(a) && isPale(c) ? "#f59ab9" : a;
    return (
      <Held turn={24}>
        <g transform="translate(-13 -82)">
          <Ruffle id="pr" along={[...closed].reverse()} depth={-7.500} n={56} c={c} seed={3} level={0} stitch={false} fan={0.05} trim={{ c: lace, depth: 2.300, pitch: 2.800 }} line={0.9} />
          <defs><radialGradient id="pg" gradientUnits="userSpaceOnUse" cx="-6" cy="-6" r="66"><stop offset="0" stopColor={dusk(c, isPale(c) ? 0.62 : 0.75)} /><stop offset="0.6" stopColor={dusk(c, isPale(c) ? 0.3 : 0.4)} /><stop offset="1" stopColor={dusk(c, 0.1)} /></radialGradient></defs>
          <path d={`${through(closed)}Z`} fill="url(#pg)" stroke={threadOf(c)} strokeWidth="1" />
          {rim.slice(0, -1).map((p, i) => { const q = rim[i + 1]; return <path key={i} d={`M0 0L${p2(...p)}Q${p2(...mid(p, q, 0.98))} ${p2(...q)}Z`} fill={i % 2 ? dusk(c, 0.7) : glow(c, 0.5)} opacity={i % 2 ? 0.16 : 0.12} />; })}
          <Lace along={closed.map(([x, y]) => [x * 0.8, y * 0.8])} depth={-5.500} pitch={5} c={lace} /><path d={through(closed.map(([x, y]) => [x * 0.8, y * 0.8]))} fill="none" stroke={tie} strokeWidth="1.500" />
          {rim.slice(0, -1).map((p, i) => <path key={i} d={`M0 0L${p2(...p)}`} stroke={threadOf(c)} strokeWidth="1.300" />)}{rim.slice(0, -1).map((p, i) => <path key={i} d={`M0 0L${p2(...p)}`} stroke={GOLD} strokeWidth="0.600" />)}
          {rim.slice(0, -1).map((p, i) => <path key={i} d={`M3.500 20L${p2(p[0] * 0.5, p[1] * 0.5)}`} stroke={dusk(GOLD, 0.5)} strokeWidth="0.700" opacity="0.8" />)}
          <Pearls id="pp" at={rim.slice(0, -1).map(([x, y]) => [x * 1.020, y * 1.020, 1.500])} />
          <circle r="3" fill={GOLD} stroke={threadOf(GOLD)} strokeWidth="0.700" />
        </g>
        <path d="M-12-80L0 0" stroke={threadOf("#c99566")} strokeWidth="3.300" /><path d="M-12-80L0 0" stroke="#c99566" strokeWidth="2.200" />
      </Held>
    );
  },
  draw: ({ c, a }) => <Held turn={24}><path d="M-3.700-25L2.300 14.500C3.500 21.500 11 21.500 11 15.500" fill="none" stroke={threadOf("#c99566")} strokeWidth="3.600" /><path d="M-3.700-25L2.300 14.500C3.500 21.500 11 21.500 11 15.500" fill="none" stroke="#c99566" strokeWidth="2.400" /><path d="M-4-24L1.700 13" stroke="#ecc79b" strokeWidth="0.700" /><Bow id="pb" x={-2.400} y={-16} s={0.62} c={isPale(a) && isPale(c) ? "#f59ab9" : a} tails={1.400} droop={3} turn={-12} /></Held>,
});
const mic = hand("mic", "microphone", [["#e3d4ff", "#5d3f78"], ["#f6a9c7", "#fffafd"], ["#f3dfae", "#8a5a44"]], ({ c, a }) => (
  <Held>
    <Solid id="ha" d="M-2.700 19C-3-1-3.600-10-4.200-17H4.200C3.600-10 3 1 2.700 19Q0 21 -2.700 19Z" c={a} line={1} x1={0} y1={0} x2={1} y2={0} /><path d="M-2.200-14L-1.200 16" stroke={isDark(a) ? glow(a, 0.8) : "#fff"} strokeWidth="0.900" opacity="0.7" />
    <Solid id="ri" d="M-5.200-20.500H5.200V-16.500H-5.200Z" c={GOLD} line={0.75} /><defs><pattern id="me" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H2M0 0V2" stroke={dusk(c, 0.95)} strokeWidth="0.500" /></pattern></defs>
    <Solid id="ba" d="M-8.500-28C-8.500-34-4.700-38 0-38S8.500-34 8.500-28C8.500-23.500 6.500-20.700 5-20.300H-5C-6.500-20.700-8.500-23.500-8.500-28Z" c={c} line={1} dark={1} /><path d="M-8.500-28C-8.500-34-4.700-38 0-38S8.500-34 8.500-28C8.500-23.500 6.500-20.700 5-20.300H-5C-6.500-20.700-8.500-23.500-8.500-28Z" fill="url(#me)" opacity="0.65" /><path d="M-8.600-27.500C-4-25.500 4-25.500 8.600-27.500" fill="none" stroke={threadOf(GOLD)} strokeWidth="2.400" /><path d="M-8.600-27.500C-4-25.500 4-25.500 8.600-27.500" fill="none" stroke={GOLD} strokeWidth="1.500" /><path d="M-5.500-31.500C-4.800-34-3-35.500-1-35.700" fill="none" stroke="#fff" strokeWidth="1.700" opacity="0.8" />
    <path d={HEART} transform="translate(0 -11.500) scale(.420)" fill={isPale(a) ? "#f59ab9" : "#f6a9c7"} /><Bow id="mb" x={0} y={18.500} s={0.42} c={isPale(a) ? "#f59ab9" : "#f6a9c7"} tails={2.200} />
    <Sparkles at={[[13, -36, 2], [-13, -38, 1.500], [16, -25, 1.200]]} c="#ffe9a8" />
  </Held>
));
const mug = hand("mug", "cocoa mug", [["#fffafd", "#f6a9c7"], ["#f6a9c7", "#fffafd"], ["#c9b1ee", "#fffafd"]], ({ c, a }) => (
  <Held turn={0}>
    {/* its handle is in her hand, the mug beside it */}
    <path d="M6-9C-3.500-10.500-5.500 6 6 7" fill="none" stroke={threadOf(c)} strokeWidth="5" /><path d="M6-9C-3.500-10.500-5.500 6 6 7" fill="none" stroke={c} strokeWidth="3.200" />
    <defs><clipPath id="mc"><path d="M5-15H33L31.500 9C31 13.500 28 15 19 15S7 13.500 6.500 9Z" /></clipPath></defs>
    <Solid id="mg" d="M5-15H33L31.500 9C31 13.500 28 15 19 15S7 13.500 6.500 9Z" c={c} line={1.050} x1={0} y1={0} x2={1} y2={0.3} />
    <g clipPath="url(#mc)"><path d="M4 3.500C12 7 26 7 34 3.500V17H4Z" fill={a} opacity="0.9" /><path d="M4 3.500C12 7 26 7 34 3.500" fill="none" stroke={threadOf(a)} strokeWidth="0.5" /><path d="M9.500-11L10.500 9" stroke="#fff" strokeWidth="2.200" opacity="0.7" /><path d="M28 -14C30-4 29 8 25 16H36V-14Z" fill={dusk(c, 0.8)} opacity="0.2" /></g>
    <path d={HEART} transform="translate(19.500 -3) scale(1.050)" fill={isPale(a) ? "#f27aa0" : a} stroke={threadOf(isPale(a) ? "#f27aa0" : a)} strokeWidth="0.5" /><path d="M16.500-4.500C16.700-5.500 17.300-6 18-6" fill="none" stroke="#fff" strokeWidth="0.800" />
    {/* cocoa, cream, two marshmallows, a cinnamon stick */}
    <ellipse cx="19" cy="-15" rx="14" ry="3.700" fill={dusk(c, 0.35)} stroke={threadOf(c)} strokeWidth="1" /><ellipse cx="19" cy="-14.600" rx="12.200" ry="2.700" fill="#8a5a44" />
    <path d="M26.500-14L31.500-28L34-27 30-13Z" fill="#b87b4e" stroke="#6f4128" strokeWidth="0.700" /><path d="M28.500-15L32.500-26.500" stroke="#6f4128" strokeWidth="0.400" />
    <path d="M8.500-15C7.500-18.500 10.500-20.500 13-19.500 13.500-22.500 18-24 20.500-21.500 23.500-23 27-20.500 26-17.500 28.500-16.500 28-14 26-13.700 21-12.700 12.500-12.700 9-13.600 7.900-14 8-14.700 8.500-15Z" fill={WHITE} stroke={threadOf("#ffe1ea")} strokeWidth="0.75" /><path d="M13.300-19C14.500-18.500 15.300-17.500 15.500-16.300M20.500-21C21.300-19.700 21.300-18.300 20.500-17" fill="none" stroke={threadOf("#ffe1ea")} strokeWidth="0.500" opacity="0.6" />
    <path d="M10.500-17.500L14-19 15.500-15.500 12-14Z" fill="#ffd1e3" stroke={threadOf("#ffd1e3")} strokeWidth="0.600" /><path d="M17.500-21L18.800-19.800M23-20L22-18.800M20-16.500L21.500-16.300M24.500-16.500L23.300-15.800" stroke="#8a5a44" strokeWidth="0.700" />
    <path d={[["M15-27C12-31 18-34 15-39", 1.500], ["M23-29C20.500-33 26-36 23.500-42", 1.300]].map(([d, w]) => pen(trace(d), w, 0, 0)).join("")} fill="#fff" stroke="#d9c4e0" strokeWidth="0.350" opacity="0.85" />
  </Held>
));
const fan = hand("fan", "folding fan", [["#fffafd", "#b7334f"], ["#f3e6ff", "#9a6cc8"], ["#fff1d9", "#2f3e66"]], ({ c, a }) => {
  const n = 13, from = -62, to = 66, at = (q, r) => { const s = ((q - 90) * Math.PI) / 180; return [Math.cos(s) * r, Math.sin(s) * r]; }, turn = (i) => from + ((to - from) * i) / n, rim = steps(n, 0, n).map((i) => at(turn(i), i % 2 ? 45.500 : 47)), low = steps(n, 0, n).map((i) => at(turn(i), i % 2 ? 20.500 : 21.500)), wood = "#c99566";
  return (
    <Held turn={14}>
      <g transform="translate(0 6)">
        {steps(n, 0, n).map((i) => { const [x, y] = at(turn(i), 23), [u, v] = at(turn(i) + 90, 1.100), first = i === 0 || i === n; return <path key={i} d={`M${p2(-u * 0.5, -v * 0.5)}L${p2(x - u, y - v)}L${p2(x + u, y + v)}L${p2(u * 0.5, v * 0.5)}Z`} fill={first ? dusk(wood, 0.2) : wood} stroke={threadOf(wood)} strokeWidth="0.45" />; })}
        {/* the paper: light on one side of every pleat, shade on the other */}
        <path d={`M${rim.map((p) => p2(...p)).join("L")}L${[...low].reverse().map((p) => p2(...p)).join("L")}Z`} fill={c} stroke={threadOf(c)} strokeWidth="1" />
        <path d={steps(n - 1, 0, n - 1).filter((i) => i % 2).map((i) => `M${p2(...rim[i])}L${p2(...rim[i + 1])}L${p2(...low[i + 1])}L${p2(...low[i])}Z`).join("")} fill={dusk(c, 0.75)} opacity="0.3" />
        <path d={between(steps(24, 0, 24).map((i) => at(from + ((to - from) * i) / 24, 42.500)), steps(24, 0, 24).map((i) => at(from + ((to - from) * i) / 24, 44)))} fill={a} />
        <Vine along={steps(18, 0.04, 0.96).map((t) => at(lerp(from, to, t), 32 + Math.sin(t * 9) * 2.500))} c={a} size={1.600} every={8} seed={5} leaf={blend(a, "#7fae78", 0.6)} />
        <path d={rim.slice(1, -1).map((p, i) => `M${p2(...p)}L${p2(...low[i + 1])}`).join("")} stroke={threadOf(c)} strokeWidth="0.4" opacity="0.5" />
        <circle r="1.900" fill={GOLD} stroke={threadOf(GOLD)} strokeWidth="0.700" />
        <Wire c={a} w={0.8} d="M0 1C-1 7 3 9 1 15" /><path d="M-.800 15H2.800L3.900 28H-1.900Z" fill={a} stroke={threadOf(a)} strokeWidth="0.700" /><path d="M.200 17V27.500M1.700 17L2 27.500" stroke={threadOf(a)} strokeWidth="0.400" /><circle cx="1" cy="14.500" r="1.900" fill={a} stroke={threadOf(a)} strokeWidth="0.600" />
      </g>
    </Held>
  );
});
const book = hand("book", "storybook", [["#9a6cc8", "#fff1d9"], ["#e8577f", "#fffafd"], ["#6aa889", "#fff1d9"]], ({ c, a }) => (
  <Held turn={9}>
    <g transform="translate(3 -13)">
      <path d="M-15-23H17C18.500-23 19.500-22 19.500-20.500V20.500C19.500 22 18.500 23 17 23H-15Z" fill={dusk(c, 0.75)} stroke={threadOf(c)} strokeWidth="1.050" /><path d="M-13.500-21H17.500V21H-13.500Z" fill="#fff6e6" stroke={threadOf("#f3dfae")} strokeWidth="0.500" transform="translate(.600 .400)" /><path d="M17.200-20V20.500M18-19.500V20" stroke={threadOf("#f3dfae")} strokeWidth="0.300" opacity="0.6" />
      <Solid id="cv" d="M-17.500-23.500H14C15.200-23.500 16-22.700 16-21.500V20C16 21.200 15.200 22 14 22H-17.500C-18.800 8-18.800-10-17.500-23.500Z" c={c} line={1.050} /><path d="M-13.500-23.500V22" stroke={threadOf(c)} strokeWidth="0.700" /><path d="M-16-21V20" stroke={glow(c, 0.7)} strokeWidth="1.100" opacity="0.6" />
      <path d="M-10.500-20.500H13V19H-10.500Z" fill="none" stroke={a} strokeWidth="0.900" /><path d="M-9-19H11.500V17.500H-9Z" fill="none" stroke={a} strokeWidth="0.350" />
      {[[-10.500, -20.500, 0], [13, -20.500, 90], [13, 19, 180], [-10.500, 19, 270]].map(([x, y, q]) => <path key={q} d="M0 0H6C5.500 3.500 3.500 5.500 0 6Z" transform={`translate(${x} ${y}) rotate(${q})`} fill={GOLD} stroke={threadOf(GOLD)} strokeWidth="0.500" />)}
      <path d={HEART} transform="translate(1.200 -5) scale(1.550)" fill={a} stroke={threadOf(a)} strokeWidth="0.350" /><path d={STAR} transform="translate(1.200 -5.500) scale(.900)" fill={c} /><path d="M-5 8.500C-1 7.500 3.500 7.500 7.500 8.500M-3 11.500C0 10.800 2.500 10.800 5.500 11.500" fill="none" stroke={a} strokeWidth="0.900" />
      <path d="M8 22V30.500L10.200 28.300 12.400 30.500V22Z" fill="#f27aa0" stroke={threadOf("#f27aa0")} strokeWidth="0.600" />
    </g>
  </Held>
));

// ---------------------------------------------------------------- on her back
const wings = back("wings", "angel wings", [["#fffafd", "#e3d4ff"], ["#ffd1e3", "#fffafd"], ["#2b2033", "#9a6cc8"]], ({ c, a }) => {
  // feather by feather: long ones at the edge, shorter rows over them, down at the bone
  const feather = (x, y, long, wide, turn, q, k) => <g key={k} transform={`translate(${p2(x, y)}) rotate(${n2(turn)})`}><path d={`M0 0C${p2(-wide, long * 0.25)} ${p2(-wide, long * 0.75)} ${p2(-wide * 0.15, long)}C${p2(wide * 0.8, long * 0.85)} ${p2(wide * 1.050, long * 0.3)} 0 0Z`} fill={q} stroke={threadOf(isDark(c) ? c : a === WHITE ? c : a)} strokeWidth="0.700" /><path d={`M0 ${n2(long * 0.12)}Q${p2(-wide * 0.2, long * 0.55)} ${p2(-wide * 0.12, long * 0.92)}M${p2(-wide * 0.55, long * 0.6)}l${p2(wide * 0.45, -long * 0.09)}M${p2(wide * 0.4, long * 0.66)}l${p2(-wide * 0.45, -long * 0.1)}`} fill="none" stroke={threadOf(isDark(c) ? glow(c, 0.3) : a === WHITE ? c : a)} strokeWidth="0.35" opacity="0.6" /></g>;
  const wing = (flip) => {
    const next = chance(flip > 0 ? 3 : 8), bone = evenly(trace("M4 26C10 4 26-20 50-29 66-34 80-30 87-16", 16), 16), on = (t) => { const i = clamp(t) * 16, k = Math.min(15, Math.floor(i)); return [lerp(bone[k][0], bone[k + 1][0], i - k), lerp(bone[k][1], bone[k + 1][1], i - k)]; }, tone = (v) => blend(a, c, v);
    const row = (n, t0, t1, long, wide, q, off) => steps(n - 1, 0, n - 1).map((i) => { const t = i / (n - 1), [x, y] = on(lerp(t0, t1, t)); return feather(x, y + off, long(t) * (0.94 + next() * 0.12), wide * (0.92 + next() * 0.16), lerp(16, -52, t ** 1.150) + (next() - 0.5) * 4, q(t), `${off}${i}`); });
    return (
      <g key={flip} transform={flip > 0 ? "translate(130 160) rotate(-3) scale(.930)" : "translate(110 163) scale(-.930 .930) rotate(-6)"}>
        {row(13, 0.06, 1, (t) => 34 + 40 * Math.sin(Math.PI * clamp(t * 0.7 + 0.08)), 6.800, (t) => tone(0.15 + t * 0.25), 2.500)}
        {row(14, 0.05, 0.99, (t) => 25 + 23 * Math.sin(Math.PI * clamp(t * 0.72 + 0.08)), 6.200, () => tone(0.55), 1.500)}
        {row(15, 0.04, 0.98, (t) => 17 + 13 * Math.sin(Math.PI * t), 5.500, () => tone(0.85), 0.500)}
        {row(17, 0.02, 0.99, (t) => 10 + 6 * Math.sin(Math.PI * t), 4.600, () => glow(c, 0.35), -0.500)}
        <path d={between(beside(bone, (t) => -2.600 - Math.sin(t * 3.100) * 1.200), beside(bone, 2.600))} fill={glow(c, isDark(c) ? 0.25 : 0.8)} stroke={threadOf(isDark(c) ? c : a === WHITE ? c : a)} strokeWidth="0.9" /><path d={steps(14, 0.05, 0.95).map((t) => { const [x, y] = on(t); return `M${p2(x - 1, y - 1)}q1.500 1 1.200 2.600`; }).join("")} fill="none" stroke={threadOf(isDark(c) ? glow(c, 0.3) : a === WHITE ? c : a)} strokeWidth="0.45" opacity="0.5" />
      </g>
    );
  };
  return <g {...round}>{wing(-1)}{wing(1)}</g>;
});
const fairy = back("fairy", "fairy wings", [["#d8f3ea", "#a9dcc8"], ["#e3d4ff", "#c9b1ee"], ["#ffd1e3", "#f6a9c7"]], ({ c, a }) => {
  const vein = dusk(a, 0.55), wing = (flip) => (
    <g key={flip} transform={flip > 0 ? "translate(128 158)" : "translate(112 161) scale(-1 1) rotate(-4)"}>
      {[["lo", "M0 14C14 14 40 22 48 44 52 58 44 72 33 72 20 70 8 44 0 20Z", ["M1 17C16 24 34 42 40 66", "M1 17C12 32 24 52 31 70", "M1 16C20 20 38 30 47 47"], 0.75], ["up", "M0 10C4-16 22-52 52-66 72-74 90-64 88-44 85-16 44 12 2 18Z", ["M1 13C16-10 40-40 72-64", "M1 13C24-6 54-28 86-46", "M1 14C28 4 56-10 78-24", "M1 12C8-14 28-46 54-64"], 0.8]].map(([k, d, veins, o]) => (
        <g key={k}>
          <defs><linearGradient id={`${k}${flip + 1}`} x1="0" y1={k === "up" ? 1 : 0} x2="1" y2={k === "up" ? 0 : 1}><stop offset="0" stopColor={a} stopOpacity={o + 0.1} /><stop offset="0.5" stopColor={c} stopOpacity={o - 0.1} /><stop offset="1" stopColor={glow(c, 0.7)} stopOpacity={o} /></linearGradient><clipPath id={`c${k}${flip + 1}`}><path d={d} /></clipPath></defs>
          <path d={d} fill={`url(#${k}${flip + 1})`} stroke={vein} strokeWidth="1.050" />
          <g clipPath={`url(#c${k}${flip + 1})`} fill="none" stroke={vein}>
            <path d={veins.map((v) => pen(trace(v), 1.200, 1, 0.2)).join("")} fill={vein} stroke="none" opacity="0.75" />
            {/* the small cells between the veins */}
            <path d={veins.flatMap((v, i) => { const p = trace(v, 9), q = trace(veins[(i + 1) % veins.length], 9); return [2, 3, 4, 5, 6, 7].map((j) => `M${p2(...p[j])}Q${p2((p[j][0] + q[j][0]) / 2 + 2.500, (p[j][1] + q[j][1]) / 2 - 2)} ${p2(...q[Math.min(8, j + (i % 2))])}`); }).join("")} strokeWidth="0.45" opacity="0.55" />
            <path d={d} stroke="#fff" strokeWidth="5" opacity="0.4" />
          </g>
          <path d={k === "up" ? "M24-34C34-50 50-60 64-62 48-52 36-42 28-28Z" : "M20 24C30 28 38 36 42 46 34 36 27 31 19 28Z"} fill="#fff" opacity="0.5" />
        </g>
      ))}
    </g>
  );
  return <g {...round}>{wing(-1)}{wing(1)}<Sparkles at={[[30, 108, 2.400], [212, 100, 2.600], [48, 206, 1.700], [190, 214, 1.900], [66, 118, 1.400], [178, 126, 1.400], [22, 150, 1.300], [204, 150, 1.500]]} c="#fff" /></g>;
});
const batwings = back("batwings", "bat wings", [["#2b2033", "#9a6cc8"], ["#4a1f3a", "#f27aa0"], ["#c9b1ee", "#fffafd"]], ({ c, a }) => {
  const membrane = isPale(a) ? blend(c, a, 0.45) : blend(c, a, 0.38), wing = (flip) => {
    const top = "M2 14C8-4 22-22 40-31L46-44 52-33C66-32 82-22 94-6", tips = [[94, -6], [84, 26], [62, 42], [36, 44], [4, 30]];
    const d = `${top}C${p2(84, 2)} ${p2(80, 14)} ${p2(84, 26)}C${p2(74, 24)} ${p2(65, 31)} ${p2(62, 42)}C${p2(53, 34)} ${p2(43, 35)} ${p2(36, 44)}C${p2(28, 34)} ${p2(14, 28)} 4 30Z`;
    return (
      <g key={flip} transform={flip > 0 ? "translate(130 156) rotate(-6)" : "translate(110 159) scale(-1 1) rotate(-9)"}>
        <Solid id={`w${flip + 1}`} d={d} c={membrane} line={1.050} x1={0.2} y1={0} x2={0.7} y2={1} />
        {tips.slice(1, 4).map(([x, y], i) => <path key={x} d={`M46-34L${p2(x, y)}C${p2(...[[80, 10], [58, 30], [30, 32]][i])} ${p2(...[[66, -8], [50, 6], [38, 4]][i])} 46-34Z`} fill={dusk(membrane, 0.9)} opacity="0.35" />)}
        <path d={tips.slice(1, 4).map(([x, y]) => pen([[46, -33], [(46 + x) / 2 + 4, (y - 33) / 2 - 3], [x, y]], 2.600, 1, 0.25)).join("")} fill={c} stroke={threadOf(c)} strokeWidth="0.600" />
        <path d={between(beside(trace(top, 8), -1.500), beside(trace(top, 8), 1.900))} fill={c} stroke={threadOf(c)} strokeWidth="0.900" /><path d="M8 2C15-12 26-22 38-28M56-30C68-28 78-20 87-10" fill="none" stroke={isDark(c) ? glow(c, 0.7) : "#fff"} strokeWidth="1.100" opacity="0.6" />
        <path d={["M22 30C24 18 31 0 42-20", "M50 34C50 18 49 0 47-20", "M72 26C68 12 60-4 51-20"].map((q) => pen(trace(q), 0.6, 0.3, 1)).join("")} fill={dusk(membrane, 1)} opacity="0.5" />
        <Bow id={`b${flip + 1}`} x={46} y={-32} s={0.5} c={a} tails={1} droop={3} />
        {[[30, 14, 0.9], [66, 12, 0.8], [54, 22, 0.6]].map(([x, y, s]) => <path key={x} d={STAR} transform={`translate(${x} ${y}) scale(${s}) rotate(${x})`} fill={glow(a, 0.3)} opacity="0.85" />)}
      </g>
    );
  };
  return <g {...round}>{wing(-1)}{wing(1)}</g>;
});
const backbow = back("backbow", "big back bow", [["#f6a9c7", "#e8577f"], ["#fffafd", "#c9b1ee"], ["#2b2033", "#f6a9c7"]], ({ c, a }) => (
  <g {...round}>
    {[[-1, 96], [1, 142]].map(([k, x]) => { const d = drape({ edges: k < 0 ? [[[x, 184], [x - 22, 226], [x - 38, 280], [x - 46, 316]], [[x + 14, 188], [x + 2, 230], [x - 8, 284], [x - 14, 324]]] : [[[x - 14, 186], [x - 3, 230], [x + 8, 282], [x + 14, 322]], [[x, 182], [x + 22, 224], [x + 38, 278], [x + 46, 312]]], folds: 3, deep: 2, over: 3, sag: [[0, 1], [1, 3]], seed: 4 }); return <Hang key={k} id={`t${k + 1}`} d={d} c={c} cloth="satin" border={({ d: q, i }) => <path d={through(q.seen(i, 0.965, 4))} fill="none" stroke={a} strokeWidth="2" />} />; })}
    <Bow id="bb" x={119} y={184} s={4.300} c={c} tails={0} edge={a} />
  </g>
));
const backpack = back("backpack", "bunny backpack", [["#ffd1e3", "#fffafd"], ["#e3d4ff", "#f6a9c7"], ["#fff1d9", "#f6a9c7"]], {
  draw: ({ c, a }) => {
    const inner = isPale(a) && a === WHITE ? "#f59ab9" : a;
    return (
      <g {...round}>
        <Solid id="e1" d="M84 160C68 154 50 138 46 121 45 113 53 109 61 113 75 120 88 134 96 150Z" c={c} line={1.050} /><Solid id="i1" d="M82 152C69 146 55 133 52.500 122 52 117.500 56.500 116 61 118.500 72 124.500 82 135 89 147Z" c={inner} line={0.45} />
        <Solid id="e2" d="M146 146C154 128 168 113 183 106 191 103 197 108 195 116 190 133 174 149 158 157Z" c={c} line={1.050} /><Solid id="i2" d="M153 143C161 130 172 118.500 183 112.500 187.500 110.500 191 113 189.500 117.500 184.500 130 173 142 160 149Z" c={inner} line={0.45} />
        <Solid id="pk" d="M84 156C84 144 96 139 120 139S157 142 157 154L160 212C160 224 148 228 121 228S82 226 82 214Z" c={c} line={1.100} /><path d="M90 158C96 149 108 146 120 146" fill="none" stroke={glow(c, 0.9)} strokeWidth="3" opacity="0.7" />
        {[["l1", "M83 186C74 187 70 194 71 206 72 216 78 219 84 217Z"], ["l2", "M158 183C167 184 172 191 171.500 203 170.500 213 165 216.500 159 214.500Z"]].map(([id, d]) => <g key={id}><Solid id={id} d={d} c={dusk(c, 0.1)} line={0.95} /></g>)}<Stitch d="M81 189C75 190.500 73 197 73.700 205.500M160 186C166 187.500 169 194 168.800 203" c={threadOf(c)} w={0.45} o={0.6} />
      </g>
    );
  },
  over: ({ c, a }) => { // its straps, over whatever she wears
    const strap = (pts, k) => { const l = trace(pts, 10); return <g key={k}><path d={between(beside(l, 1.500), beside(l, 4.500))} fill="#8a2f4e" opacity="0.2" /><path d={between(beside(l, -2.300), beside(l, 2.300))} fill={c} stroke={threadOf(c)} strokeWidth="0.950" /><path d={between(beside(l.slice(-7), (t) => lerp(1.400, -2, t)), beside(l.slice(-7), 2.300))} fill={dusk(c, 0.9)} opacity="0.35" /><path d={between(beside(l.slice(-4), -2.300), beside(l.slice(-4), 2.300))} fill={dusk(c, 0.9)} opacity="0.35" /><Stitch d={beside(l, -1.400)} c={threadOf(c)} w={0.36} o={0.6} /><Stitch d={beside(l, 1.400)} c={threadOf(c)} w={0.36} o={0.6} /></g>; };
    return <g {...round}>{strap("M108.500 139.500C107 146 107.600 153 107.600 159 107.500 165.500 105.500 170 101.800 173", 1)}{strap("M132.800 136.800C134.300 143 134 150 134 156 134.100 162.500 136 167 139.600 169.800", 2)}{[[107.600, 157, 0], [134, 154, 0]].map(([x, y]) => <g key={x}><rect x={x - 3.200} y={y - 2} width="6.400" height="4" rx="1" fill="none" stroke={threadOf(GOLD)} strokeWidth="1.700" /><rect x={x - 3.200} y={y - 2} width="6.400" height="4" rx="1" fill="none" stroke={GOLD} strokeWidth="0.950" /></g>)}</g>;
  },
});

export const HEAD = [bow, catears, bunnyband, flowers, beret, tiara, witch, headdress, hairpin, starclips, sunhat, headset];
export const FACE = [glasses, heartshades, cheekstars];
export const NECKWEAR = [choker, pearls, bowtie, scarf, moon];
export const HAND = [heartbag, bunny, wand, bouquet, parasol, mic, mug, fan, book];
export const BACK = [wings, fairy, batwings, backbow, backpack];
