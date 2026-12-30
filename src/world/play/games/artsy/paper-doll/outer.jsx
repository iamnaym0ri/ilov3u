import { Bow, Button, Buttons, Cuff, Hang, Knit, Lace, LegShade, Print, Puff, Shadow, Sleeve, Stitch, Vine, Weave, Wide, WideBack, armAt, between, blend, beside, bodyAt, chance, clamp, drape, dusk, evenly, glow, isDark, isPale, lerp, n2, onArm, p2, pen, sleeveDrape, steps, threadOf, through, trace } from "./cut.jsx";

// Jackets. They're open in front, so what's under them shows; their sleeves cover other sleeves (`covers`). Two fronts, each cut from its
// own piece of cloth with a fold in it, a collar that stands, a back one sees inside of.
const WHITE = "#fffafd";
const piece = (id, name, colors, parts) => ({ id, slot: "outer", name, colors, covers: true, ...parts });
const both = (draw) => ["right", "left"].map((side) => <g key={side}>{draw(side, side[0])}</g>);
const loose = (a, b, y0 = 160, y1 = 205) => (y) => lerp(a, b, clamp((y - y0) / (y1 - y0)));
/** The edge down the front: from the side of her neck to the hem. gap: how far it's open. round: hems cut round; 0: straight down. */
const frontEdge = (side, { top, gap = 9, hem, round = 0 }) => (side === "left"
  ? trace(`M${top ?? "112.600 136.600"}C${n2(110.800 - gap * 0.1)} 151 ${n2(118.600 - gap)} 162 ${n2(119 - gap)} 176L${round ? `${n2(118.800 - gap - round * 0.2)} ${n2(hem - round)}Q${n2(118.500 - gap - round * 0.3)} ${hem} ${n2(118 - gap - round)} ${n2(hem + 0.600)}` : `${n2(118.600 - gap)} ${hem}`}`, 9)
  : trace(`M${top ?? "129.700 134.400"}C${n2(131 + gap * 0.1)} 149 ${n2(122 + gap)} 161 ${n2(121.600 + gap)} 175L${round ? `${n2(122 + gap + round * 0.2)} ${n2(hem - round)}Q${n2(122.500 + gap + round * 0.3)} ${n2(hem - 0.600)} ${n2(123 + gap + round)} ${n2(hem - 0.200)}` : `${n2(122 + gap)} ${n2(hem - 0.600)}`}`, 9));
/** One front of a jacket as an outline and as cloth. */
function front(side, { hem, grow, gap, round, top, folds, seed = 3, deep = 1.6 }) {
  const left = side === "left", edge = frontEdge(side, { top, gap, hem, round }), g = typeof grow === "function" ? grow : () => grow, tilt = left ? 0.8 : -0.8;
  const out = steps(10, left ? 163.500 : 161, hem + tilt).map((y) => [bodyAt(Math.min(y, 330))[left ? 0 : 1] + (left ? -1 : 1) * g(y), y]);
  const shape = left ? `M100.800 143.500L${p2(...edge[0])}${through(edge, false)}${through([...out].reverse(), false)}Q102.800 153 100.800 143.500Z` : `M140 140.300L${p2(...edge[0])}${through(edge, false)}${through([...out].reverse(), false)}Q138 151 140 140.300Z`;
  const flank0 = [[left ? 101 : 140, 142], ...out], inner = [edge[0], ...edge.filter((_, i) => i % 3 === 2)];
  return { edge, out, shape, d: drape({ edges: left ? [flank0, inner] : [inner, flank0], sag: [[0, 0.5], [1, 1.400]], folds: folds ?? [[left ? 0.38 : 0.62, 0.35, deep]], seed, over: 1.800, deep }) };
}
/** What it throws on the clothes under it. */
const FrontShade = ({ edge, side, long = 5, o = 0.42 }) => <Shadow a={edge} b={edge.map(([x, y]) => [x + (side === "left" ? long : -long * 0.6), y + 2.500])} c="#93344f" o={o} />;
/** The inside of its back, seen between the fronts under the clothes: behind her. */
const Lining = ({ hem, grow, c, sag = 3 }) => { const g = typeof grow === "function" ? grow : () => grow, l = steps(5, 200, hem - 1).map((y) => [bodyAt(Math.min(y, 330))[0] - g(y) + 1.500, y]), r = steps(5, hem - 2, 200).map((y) => [bodyAt(Math.min(y, 330))[1] + g(y) - 1.500, y]); return <path d={`${through(l)}Q120 ${hem + sag} ${p2(...r[0])}${through(r, false)}Z`} fill={dusk(c, 0.9)} stroke={threadOf(c)} strokeWidth="0.8" strokeLinejoin="round" />; };
/** The back of a collar: behind her neck, a little of it shows on both sides. */
const Neck = ({ c, lining = c, y = 0, wide = 0 }) => <path d={`M${107 - wide} ${141 + y}C${108.500 - wide * 0.6} ${134.500 + y} 111.500 ${131 + y} 121 ${130.500 + y} 130.500 ${130 + y} ${133.500 + wide * 0.6} ${132 + y} ${135.500 + wide} ${138.500 + y}L130 144H112Z`} fill={dusk(lining, 0.55)} stroke={threadOf(c)} strokeWidth="0.9" strokeLinejoin="round" />;

const cardGrow = loose(2, 4.600);
const cardigan = piece("cardigan", "cardigan", [["#f6a9c7", "#fffafd"], ["#c9b1ee", "#fffafd"], ["#fff1d9", "#d9a88f"], ["#a9dcc8", "#fffafd"], ["#3b2a4a", "#f6a9c7"]], {
  behind: ({ c }) => <g><Lining hem={214} grow={4} c={c} /><Neck c={c} /></g>,
  draw: ({ c, a }) => {
    const rib = isDark(c) ? glow(c, 0.12) : dusk(c, 0.12), heart = "M0 2.600C-3 .600-3.500-1.200-2.400-2.300-1.500-3.100-.300-2.600 0-1.500.300-2.600 1.500-3.100 2.400-2.300 3.500-1.200 3 .600 0 2.600Z";
    return (
      <g>
        {["right", "left"].map((side) => { const f = front(side, { hem: 206, grow: cardGrow, gap: 10 }), left = side === "left", k = side[0], line = frontEdge(side, { gap: 10, hem: 215.500 }), band = beside(line, left ? 4.600 : -4.600), hemD = drape({ edges: left ? [steps(3, 205, 214.500).map((y) => [bodyAt(204)[0] - lerp(3.800, 2.600, (y - 205) / 9.500), y + 0.8]), [[109, 205.500], [109, 215.500]]] : [[[131.600, 204.500], [131.600, 214.500]], steps(3, 204, 213.500).map((y) => [bodyAt(204)[1] + lerp(3.800, 2.600, (y - 204) / 9.500), y])], sag: [[0, 1], [1, 1.200]], folds: 1 }); return (
          <g key={side}>
            <FrontShade edge={line} side={side} />
            <Hang id={`h${k}`} d={hemD} c={rib} cloth="jersey" top={0.05} line={0.95} inner={(d) => <Knit d={d} c={rib} ribs={7} />} />
            <Hang id={`f${k}`} d={f.d} shape={f.shape} c={c} cloth="knit" top={0.1} line={1.050} form={0.7} inner={(d) => <Knit d={d} c={c} cables={[[left ? 0.4 : 0.6, 0.2]]} v0={0.12} v1={1} turn={9} />} />
            <path d={between(line, band)} fill={rib} stroke={threadOf(c)} strokeWidth="0.75" strokeLinejoin="round" />
            <path d={evenly(line, 34).map((p, i) => `M${p2(...p)}L${p2(...beside(evenly(line, 34), left ? 4.400 : -4.400)[i])}`).join("")} stroke={threadOf(c)} strokeWidth="0.32" opacity="0.5" />
            {!left ? null : <g transform="translate(100 197) rotate(4)"><path d="M-5.500-5H6.500V6.500Q.500 8-5.500 6.500Z" fill={c} stroke={threadOf(c)} strokeWidth="0.6" /><path d="M-5.900-5.500H6.900V-2.600H-5.900Z" fill={rib} stroke={threadOf(c)} strokeWidth="0.5" /><path d={heart} transform="translate(.500 2) scale(.9)" fill={a} stroke={threadOf(a)} strokeWidth="0.35" /></g>}
          </g>
        ); })}
        <Buttons at={[[111.300, 176], [111.200, 187], [111.100, 198], [111, 210]]} r={1.700} c={a} />
      </g>
    );
  },
  sleeves: ({ c }) => { const rib = isDark(c) ? glow(c, 0.12) : dusk(c, 0.12); return both((side, k) => (
    <Sleeve id={`s${k}`} side={side} t1={0.89} grow={(t) => 2.600 + 2.600 * Math.sin(Math.PI * clamp(t * 1.050)) ** 0.8} c={c} cloth="knit" shade={false} line={1.050} inner={(d) => <Knit d={d} c={c} cables={[[0.5, 0.24]]} v0={0.1} v1={0.98} turn={9} />}>
      {() => <Hang id={`c${k}`} d={sleeveDrape({ side, t0: 0.865, t1: 0.985, grow: 2.200 })} c={rib} cloth="jersey" top={0.15} line={0.95} inner={(d) => <Knit d={d} c={rib} ribs={8} />} />}
    </Sleeve>
  )); },
});

const RIVET = "#d9a05f";
const denim = piece("denim", "denim jacket", [["#8fb3e8", "#f3dfae"], ["#5b6fb8", "#f3dfae"], ["#fffafd", "#c9b1ee"], ["#f6c1d8", "#fffafd"]], {
  behind: ({ c }) => <g><Lining hem={192} grow={2.600} c={c} /><Neck c={c} /></g>,
  draw: ({ c, a }) => {
    const thread = isPale(c) ? a : "#f0c48a", grow = loose(2, 3.200, 160, 190);
    return (
      <g>
        {["right", "left"].map((side) => { const f = front(side, { hem: 188, grow, gap: 7, deep: 1 }), left = side === "left", k = side[0], X = (x) => (left ? x : 241.500 - x), dy = left ? 0 : -2.600, seam = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => p2(X(Number(x)), Number(y) + dy)); return (
          <g key={side}>
            <FrontShade edge={f.edge} side={side} />
            <Hang id={`f${k}`} d={f.d} shape={f.shape} c={c} cloth="denim" top={0.08} line={1.050} inner={() => <g><path d={through(beside(f.edge, left ? -4 : 4))} fill="none" stroke={threadOf(c)} strokeWidth="0.500" /><Stitch d={beside(f.edge, left ? -0.9 : 0.9)} c={thread} w={0.42} /><Stitch d={beside(f.edge, left ? -3.200 : 3.200)} c={thread} w={0.38} />
            {/* the yoke, the pocket with its flap, the seams that run to the waist */}
            <path d={seam("M101.500 156.500C105 157.800 109 158 113.500 157.400M103.800 170C104.500 176 104 182 102.500 188M110 171C110.300 177 110 183 109.500 188.500")} fill="none" stroke={threadOf(c)} strokeWidth="0.700" /><Stitch d={seam("M101.600 157.600C105 158.900 109 159.100 113.300 158.500M104.900 170C105.600 176 105.100 182 103.600 188M108.900 171C109.200 177 108.900 183 108.400 188.500")} c={thread} w={0.36} />
            <path d={seam("M102.600 160.500H111.300L111.200 164.500 107 167 102.700 165Z")} fill={c} stroke={threadOf(c)} strokeWidth="0.700" strokeLinejoin="round" /><Stitch d={seam("M103.500 161.400H110.400L110.300 163.900 107 165.900 103.600 164.300Z")} c={thread} w={0.34} /><Button x={X(107)} y={164.300 + dy} r={1} c={RIVET} kind="pearl" /></g>} />
            <Hang id={`w${k}`} d={drape({ edges: left ? [[[bodyAt(188)[0] - 3.400, 187.500], [bodyAt(190)[0] - 2.800, 193.500]], [[111.900, 188], [111.700, 194]]] : [[[129, 187.200], [129.200, 193.200]], [[bodyAt(186)[1] + 3.400, 186], [bodyAt(189)[1] + 2.800, 192]]], sag: [[0, 0.8], [1, 0.8]], folds: 1 })} c={c} cloth="denim" top={0.05} line={0.95} stitch={0.18} stitchTone={thread} />
          </g>
        ); })}
        <Buttons at={[[110, 172], [109.900, 181], [109.800, 190.800]]} r={1.250} c={RIVET} kind="pearl" />
        {/* a heart sewn on */}
        <g transform="translate(135 176) rotate(8)"><path d="M0 3.600C-4.200.800-4.800-1.600-3.300-3.100-2-4.300-.400-3.500 0-2 .400-3.500 2-4.300 3.300-3.100 4.800-1.600 4.200.800 0 3.600Z" fill={isPale(c) ? a : "#f27aa0"} stroke="#a92f55" strokeWidth="0.4" /><Stitch d="M0 2.600C-3.200.400-3.700-1.400-2.600-2.400-1.600-3.200-.500-2.500 0-.900.500-2.500 1.600-3.200 2.600-2.400 3.700-1.400 3.200.400 0 2.600Z" c={WHITE} w={0.35} dash=".9 .6" /></g>
      </g>
    );
  },
  over: ({ c, a }) => {
    const thread = isPale(c) ? a : "#f0c48a";
    return <g>{[["M109.600 137.600C106.500 139.500 103.500 143 102.200 147.500L112.600 158.500C114.500 154 113.500 148 111.900 144.500 110.800 142 110 139.800 109.600 137.600Z", "M109.200 139.800C106.800 141.600 104.700 144.300 103.700 147.100L112.200 156.100C113.100 152.500 112.200 148 110.900 145.200"], ["M132 135.200C135.200 136.500 138.500 139.500 140 143.800L130.500 156.500C128 152.500 128.600 146.500 130 142.500 131 139.800 131.700 137.500 132 135.200Z", "M132.300 137.300C134.900 138.800 137.300 141 138.500 143.600L130.600 154.100C129.300 150.600 129.700 146.300 130.900 143"]].map(([d, s], i) => <g key={i}><path d={d} transform="translate(.400 1.700)" fill="#93344f" opacity="0.3" /><path d={d} fill={c} stroke={threadOf(c)} strokeWidth="1" strokeLinejoin="round" /><defs><Weave id={`w${i}`} cloth="denim" c={c} /></defs><path d={d} fill={`url(#w${i})`} /><path d={d} fill={dusk(c, 0.6)} opacity={i ? 0.25 : 0.06} /><Stitch d={s} c={thread} w={0.4} /></g>)}</g>;
  },
  sleeves: ({ c, a }) => { const thread = isPale(c) ? a : "#f0c48a"; return both((side, k) => (
    <Sleeve id={`s${k}`} side={side} t1={0.9} grow={(t) => lerp(2.600, 2.900, t)} c={c} cloth="denim" shade={false} line={1.050}>
      {(d) => <g><Stitch d={steps(6, 0.02, 0.98).map((v) => d.flat(side === "left" ? 0.24 : 0.76, v))} c={thread} w={0.36} /><path d={through(steps(6, 0.02, 0.98).map((v) => d.flat(side === "left" ? 0.2 : 0.8, v)))} fill="none" stroke={threadOf(c)} strokeWidth="0.500" /><Hang id={`c${k}`} d={sleeveDrape({ side, t0: 0.87, t1: 0.985, grow: 2.700 })} c={c} cloth="denim" top={0.1} line={0.95} stitch={[0.14, 0.86]} stitchTone={thread} /><Button x={armAt(side, 0.93).x + (side === "left" ? 1 : 1)} y={armAt(side, 0.93).y + 1.400} r={1.150} c={RIVET} kind="pearl" /></g>}
    </Sleeve>
  )); },
});

const hoodGrow = loose(2.400, 5.400);
const hoodie = piece("hoodie", "bunny hoodie", [["#e3d4ff", "#f6a9c7"], ["#ffd1e3", "#fffafd"], ["#fff1d9", "#f6a9c7"], ["#3b2a4a", "#c9b1ee"]], {
  behind: ({ c }) => <g><Lining hem={214} grow={4} c={c} /><path d="M99 150C97 138 106 129.500 121 129 136 128.600 145 136 144 147Z" fill={dusk(c, 0.75)} stroke={threadOf(c)} strokeWidth="1.050" strokeLinejoin="round" /></g>,
  draw: ({ c, a }) => {
    const rib = isDark(c) ? glow(c, 0.1) : dusk(c, 0.1);
    return (
      <g>
        {["right", "left"].map((side) => { const f = front(side, { hem: 207, grow: hoodGrow, gap: 1.200, top: side === "left" ? "110.400 141" : "131.400 138.400" }), left = side === "left", k = side[0]; return (
          <g key={side}>
            <Hang id={`h${k}`} d={drape({ edges: left ? [steps(3, 206, 215).map((y) => [bodyAt(204)[0] - lerp(4.400, 3, (y - 206) / 9), y + 0.8]), [[118.800, 207], [118.800, 216]]] : [[[121.800, 207], [121.800, 216]], steps(3, 205, 214).map((y) => [bodyAt(204)[1] + lerp(4.400, 3, (y - 205) / 9), y])], sag: [[0, 1], [1, 1.200]], folds: 1 })} c={rib} cloth="jersey" top={0.05} inner={(d) => <Knit d={d} c={rib} ribs={12} />} />
            <Hang id={`f${k}`} d={f.d} shape={f.shape} c={c} cloth="jersey" top={0.15} line={1.100} />
          </g>
        ); })}
        {/* the zip */}
        <path d="M119.200 164C118.300 178 118.200 196 118.900 216L121.700 216C122.200 196 122.300 178 121.400 163Z" fill={dusk(c, 0.7)} /><path d="M120.300 163.500C120.100 180 120.200 198 120.400 216" fill="none" stroke="#eee7f6" strokeWidth="1.700" strokeDasharray=".550 .450" /><path d="M120.300 163.500C120.100 180 120.200 198 120.400 216" fill="none" stroke="#a69bb8" strokeWidth="0.300" />
        <path d="M118.900 166.500H121.600V170L121 173.500H119.500L118.900 170Z" fill="#eee7f6" stroke="#857a9a" strokeWidth="0.45" /><circle cx="120.250" cy="176" r="1.700" fill={a} stroke={threadOf(a)} strokeWidth="0.4" />
        {[["M97 190.500C100 189 104 188.700 107.500 189.200L115.500 203.500 115.200 206.800C108 207.800 101 207.300 92.500 205.500 93.500 200 95 194.500 97 190.500Z", "M107.500 189.200 115.500 203.500"], ["M143.500 187.500C140.500 186.500 136.800 186.700 133.300 187.500L125.300 203 125.600 206.500C132.500 207 140 206 148 203.300 147 197.500 145.500 191.500 143.500 187.500Z", "M133.300 187.500 125.300 203"]].map(([d, e], i) => <g key={i}><path d={d} fill={c} stroke={threadOf(c)} strokeWidth="0.75" strokeLinejoin="round" /><path d={d} fill={dusk(c, 0.5)} opacity={i ? 0.22 : 0.08} /><path d={e} stroke={threadOf(c)} strokeWidth="1.700" /><path d={e} stroke={rib} strokeWidth="0.900" /></g>)}
        <g transform="translate(103.500 171.500)"><path d="M-2.500-1.500C-3.600-5-2.800-7.500-1.700-7.300-.700-7-.700-4.500-.700-2.400H.700C.700-4.500.700-7 1.700-7.300 2.800-7.500 3.600-5 2.500-1.500 4 0 3.400 3.300 0 3.300S-4 0-2.500-1.500Z" fill={a} stroke={threadOf(a)} strokeWidth="0.45" strokeLinejoin="round" /><path d="M-1.300.200h0M1.300.200h0" stroke={threadOf(a)} strokeWidth="0.800" strokeLinecap="round" /><path d="M-.500 1.400Q0 1.900 .500 1.400" fill="none" stroke={threadOf(a)} strokeWidth="0.35" /></g>
      </g>
    );
  },
  over: ({ c, a }) => ( // the hood lies round her neck
    <g strokeLinejoin="round" strokeLinecap="round">
      {[["M103.500 142C97 143 92.500 150.500 91.500 162 90.700 172 93.500 181.500 98 182.500 102.500 183 105.500 174 106.200 164 106.800 155.500 107 147 103.500 142Z", "M101.500 148C97.500 151 95.300 157 94.800 164 94.400 171.500 95.800 177.500 98.200 178 100.900 178 102.600 171 103 163 103.300 157 103.200 151 101.500 148Z", 0], ["M138.500 139.500C145 140 150 147 151.500 158 152.700 167.500 150.500 177 146.200 178.500 141.700 179.500 138 171 136.800 161 135.800 152.500 135.500 144 138.500 139.500Z", "M140.800 145.500C144.700 148 147.300 154 148.200 161 149 168 148 173.500 145.700 174.300 143 174.700 141 168 140.200 160 139.600 154 139.300 148.500 140.800 145.500Z", 1]].map(([d, inner, i]) => <g key={i}><path d={d} transform="translate(1 2)" fill="#93344f" opacity="0.26" /><path d={d} fill={c} stroke={threadOf(c)} strokeWidth="1.050" /><path d={d} fill={dusk(c, 0.55)} opacity={i ? 0.2 : 0.05} /><path d={inner} fill={a} stroke={dusk(a, 0.6)} strokeWidth="0.45" /><path d={i ? "M144.300 150.500C146.500 156 147 163 146.300 170" : "M99 153C97 158 96.500 165 97.200 172"} fill="none" stroke={glow(a, 0.7)} strokeWidth="1.400" opacity="0.7" /></g>)}
      {[["M111.800 137.300C105.500 138.300 101.500 141.500 100.500 146.500 103 154.500 110 161 120.500 166.500 121.500 163.500 121.300 160.500 120.300 158 114.500 152.500 111.500 146 111.800 137.300Z", 0], ["M129.700 135.200C136 135.500 140 138.500 141.500 143.500 139.500 152 132 160 120.500 166.500 119.700 163.500 119.700 160.500 120.300 158 126.500 151.500 129.700 144 129.700 135.200Z", 1]].map(([d, i]) => <g key={i}><path d={d} transform="translate(.300 1.800)" fill="#93344f" opacity="0.28" /><path d={d} fill={c} stroke={threadOf(c)} strokeWidth="1.050" /><path d={d} fill={dusk(c, 0.55)} opacity={i ? 0.24 : 0.08} /><path d={i ? pen(trace("M133 137.500C134.500 145 130 153 122.500 160.500"), 0.7, 0.5, 0) + pen(trace("M138 140.500C137.500 147.500 133 154 126.500 160"), 0.7, 0.6, 0) : pen(trace("M108.500 139.500C107.500 147 111.500 154 118 160"), 0.7, 0.5, 0) + pen(trace("M103.500 143.500C105 150 109.500 155.500 115.500 160"), 0.7, 0.6, 0)} fill={threadOf(c)} opacity="0.6" /></g>)}
      {["M114.500 157C113 166 114.500 175 113 184", "M126 156C127.500 165 126 172 127.500 180.500"].map((d, i) => <g key={d}><path d={d} fill="none" stroke={threadOf(a)} strokeWidth="1.900" /><path d={d} fill="none" stroke={a} strokeWidth="1.200" /><circle cx={i ? 127.600 : 113} cy={i ? 182.500 : 186} r="2.600" fill={a} stroke={threadOf(a)} strokeWidth="0.500" /><path d={`M${i ? 126 : 111.400} ${i ? 181.500 : 185}l1.200 .700m.600-1.600l.300 1.400m1.500-.600l-.900 1.100`} stroke={glow(a, 0.9)} strokeWidth="0.500" /><circle cx={i ? 125.900 : 114.600} cy={i ? 156 : 157} r="1" fill={dusk(c, 1)} stroke="#eee7f6" strokeWidth="0.500" /></g>)}
    </g>
  ),
  sleeves: ({ c }) => { const rib = isDark(c) ? glow(c, 0.1) : dusk(c, 0.1); return both((side, k) => (
    <Sleeve id={`s${k}`} side={side} t1={0.89} grow={(t) => 3 + 2.800 * Math.sin(Math.PI * clamp(t * 1.050)) ** 0.8} folds={1} c={c} cloth="jersey" shade={false} line={1.100}>{() => <Hang id={`c${k}`} d={sleeveDrape({ side, t0: 0.865, t1: 0.99, grow: 2.300 })} c={rib} cloth="jersey" top={0.15} inner={(d) => <Knit d={d} c={rib} ribs={8} />} />}</Sleeve>
  )); },
});

const coatGrow = (y) => (y < 180 ? 2.200 : lerp(2.200, 14, clamp((y - 182) / 100)));
const coatOut = (left, y) => (left ? Math.min(100, bodyAt(Math.min(y, 208))[0]) - (y < 182 ? 2.200 : lerp(2.200, 12.500, clamp((y - 182) / 100))) : Math.max(140, bodyAt(Math.min(y, 208))[1]) + (y < 182 ? 2.200 : lerp(2.200, 12.500, clamp((y - 182) / 100))));
const trench = piece("trench", "trench coat", [["#e6cdb0", "#8a5a44"], ["#c9b1ee", "#5d3f78"], ["#fff1d9", "#8a5a44"], ["#3b2a4a", "#c9b1ee"]], {
  behind: ({ c }) => <g><path d="M99 188C88 212 77 248 75 284 100 293 140 293 163 283 161 246 151 208 141 186Z" fill={dusk(c, 0.85)} stroke={threadOf(c)} strokeWidth="0.9" strokeLinejoin="round" /><Neck c={c} /></g>,
  draw: ({ c, a }) => {
    const thread = isDark(c) ? glow(c, 0.45) : dusk(c, 0.8), skirt = (left) => drape({ edges: left ? [steps(8, 180, 285).map((y) => [bodyAt(Math.min(y, 206))[0] - (y < 184 ? 2 : 2 + 17 * ((y - 184) / 101) ** 0.72), y]), [[121.500, 181], [120.500, 215], [117, 250], [111.500, 288]]] : [[[113.500, 181], [116, 215], [121.500, 250], [128.500, 287]], steps(8, 178.500, 283).map((y) => [bodyAt(Math.min(y, 206))[1] + (y < 184 ? 2 : 2 + 19.500 * ((y - 184) / 99) ** 0.72), y])], sag: [[0, 1], [1, 2.600]], folds: left ? [[0.3, 0.12, 2.400], [0.6, 0.2, 2]] : [[0.42, 0.2, 2], [0.72, 0.12, 2.400]], seed: 3, over: 2.800, deep: 2.200 });
    return (
      <g>
        <LegShade y={291} />
        <Hang id="sl" d={skirt(true)} c={c} cloth="poplin" top={0.3} line={1.050} stitch={0.03} stitchTone={thread} />
        <Shadow a={skirt(false).edge(0)} b={skirt(false).edge(0).map(([x, y]) => [x - 5, y + 2])} c={c} o={0.4} />
        <Hang id="sr" d={skirt(false)} c={c} cloth="poplin" top={0.3} line={1.050} stitch={0.03} stitchTone={thread} /><Stitch d={beside(skirt(false).edge(0), -2)} c={thread} w={0.38} />
        {["right", "left"].map((side) => { const left = side === "left", f = front(side, { hem: 183, grow: 2.200, gap: left ? 3 : -7, top: left ? "109.400 139.500" : "132.300 136.500", deep: 1.200 }); return <g key={side}><FrontShade edge={f.edge} side={side} long={4} /><Hang id={`f${side[0]}`} d={f.d} shape={f.shape} c={c} cloth="poplin" top={0.1} line={1.050} /></g>; })}
        {/* the storm flap over one shoulder, the pockets, two rows of buttons */}
        <path d="M133 137C131.500 150 132.500 158 135.500 165.500 138 164.500 139.500 162.500 140 160.500L140 141Z" fill={c} stroke={threadOf(c)} strokeWidth="0.8" strokeLinejoin="round" /><path d="M133 137C131.500 150 132.500 158 135.500 165.500 138 164.500 139.500 162.500 140 160.500L140 141Z" fill={dusk(c, 0.6)} opacity="0.2" />
        <Buttons at={[[113.300, 171], [113.200, 179.500], [126.600, 170], [126.400, 178.500], [115, 199], [130.200, 197.500], [116.500, 214], [134, 212]]} r={1.750} c={a} />
        {[["M96.500 206 105 203.500 106.500 208 97.300 210.800Z"], ["M145.500 203 137.500 201.500 136.500 206 145.200 207.800Z"]].map(([d]) => <g key={d}><path d={d} fill={c} stroke={threadOf(c)} strokeWidth="0.75" strokeLinejoin="round" /><path d={d} fill="none" stroke={thread} strokeWidth="0.35" strokeDasharray="1.200 .800" transform="translate(0 .600)" /></g>)}
        <Hang id="be" d={drape({ rows: [[180.800, 101.500, 139, 1.800], [187.300, 101, 139.600, 2]], folds: 1, tilt: -0.800, tiltTop: -0.800 })} c={dusk(c, 0.14)} cloth="poplin" top={0} line={0.95} stitch={[0.16, 0.84]} stitchTone={thread} />
        {[103.500, 135.500].map((x) => <rect key={x} x={x} y={x < 120 ? 179.700 : 178.900} width="2.100" height="9" rx="0.500" fill={c} stroke={threadOf(c)} strokeWidth="0.45" />)}
        <path d="M121 186.500C123 192 124.500 199 124.800 206.500L128.600 205.500C128 198 126.500 191 124.500 186Z" fill={dusk(c, 0.14)} stroke={threadOf(c)} strokeWidth="0.75" strokeLinejoin="round" />
        <rect x="114.800" y="180.900" width="10.800" height="9.400" rx="1.800" fill="none" stroke={threadOf(a)} strokeWidth="2.600" /><rect x="114.800" y="180.900" width="10.800" height="9.400" rx="1.800" fill="none" stroke={a} strokeWidth="1.700" /><path d="M115.500 185.700H124" stroke={glow(a, 0.35)} strokeWidth="1.100" strokeLinecap="round" />
      </g>
    );
  },
  over: ({ c, a }) => <g>{[["M109.700 137.300C105.800 139.300 102.500 143.500 101.400 149L108 153.500 106.500 156.800 118.500 172C119.300 163 116 154 112.800 147.500 111.200 144 110 140.500 109.700 137.300Z", "M102.800 148.400 109.700 153 108.200 156.500 117.300 168"], ["M131.900 134.900C136 136 139.800 139.800 141.300 145L135 150.200 136.800 153.200 125.800 170.500C123.800 162 126.500 152.500 129.200 145.500 130.600 141.800 131.500 138.200 131.900 134.900Z", "M139.900 144.500 133.300 149.900 135.100 153.100 126.800 166.300"]].map(([d, s], i) => <g key={i}><path d={d} transform="translate(.400 1.900)" fill="#93344f" opacity="0.3" /><path d={d} fill={c} stroke={threadOf(c)} strokeWidth="1.050" strokeLinejoin="round" /><path d={d} fill={dusk(c, 0.6)} opacity={i ? 0.24 : 0.05} /><Stitch d={s} c={isDark(c) ? glow(c, 0.45) : dusk(c, 0.8)} w={0.38} /></g>)}</g>,
  sleeves: ({ c, a }) => { const thread = isDark(c) ? glow(c, 0.45) : dusk(c, 0.8); return both((side, k) => (
    <Sleeve id={`s${k}`} side={side} t1={0.95} grow={(t) => lerp(2.900, 3.900, t)} c={c} cloth="poplin" shade={false} line={1.050}>
      {() => { const arm = onArm(side), y0 = side === "left" ? -7.200 : -7.400; return <g><path d={arm.path(`M-2.500 ${y0}L6.500 ${y0 + 2}Q8.500 ${y0 + 3.500} 6.800 ${y0 + 5.200}L-2.800 ${y0 + 4.400}Z`)} fill={c} stroke={threadOf(c)} strokeWidth="0.7" strokeLinejoin="round" /><Button x={arm.p([5.400, y0 + 3.500])[0]} y={arm.p([5.400, y0 + 3.500])[1]} r={0.950} c={a} />
        <Cuff id={`b${k}`} side={side} t0={0.8} t1={0.86} grow={4.200} c={dusk(c, 0.14)} stitch={0.2} stitchTone={thread} /><path d={(() => { const p = armAt(side, 0.83); return `M${n2(p.x - 1.900)} ${n2(p.y - 1.400)}h3.800v4.200h-3.800z`; })()} transform={side === "right" ? `rotate(35 ${armAt(side, 0.83).x} ${armAt(side, 0.83).y})` : undefined} fill="none" stroke={a} strokeWidth="1.100" /></g>; }}
    </Sleeve>
  )); },
});

const haori = piece("haori", "starry haori", [["#3b2a4a", "#f3dfae"], ["#c9b1ee", "#fffafd"], ["#f6a9c7", "#fffafd"], ["#2f3e66", "#f6a9c7"]], {
  behind: ({ c, a }) => <g><path d="M96 190C90 214 84 240 82 262 104 269 138 269 159 260 157 236 151 210 144 188Z" fill={dusk(c, 0.9)} stroke={threadOf(c)} strokeWidth="0.9" /><Neck c={a} wide={0.5} /></g>,
  draw: ({ c, a }) => {
    const print = Print("stars", { c, a, size: 1.050 }), lining = isDark(c) ? blend(a, WHITE, 0.3) : dusk(c, 0.3);
    return (
      <g>
        {["right", "left"].map((side) => <WideBack key={side} id={`w${side[0]}`} side={side} c={c} lining={lining} deep={0.62} />)}
        {["right", "left"].map((side) => {
          const left = side === "left", inner = left ? [[112.900, 135.800], [109.600, 146], [108.800, 165], [108, 200], [106, 232], [103.500, 261]] : [[129.200, 133.700], [132.500, 144], [133.400, 162], [135, 198], [137.500, 230], [140.500, 259]], out = left ? [[100.500, 143], [99.500, 165], [96, 200], [90, 232], [85, 259]] : [[140.300, 140], [141.500, 162], [146, 198], [152, 230], [156.500, 256.500]];
          const d = drape({ edges: left ? [out, inner] : [inner, out], sag: [[0, 0.5], [1, 1.800]], folds: [[left ? 0.5 : 0.55, 0.3, 1.800]], over: 2, deep: 1.600 }), k = side[0], edge = evenly(inner, 12), band = beside(edge, left ? 5 : -5);
          return (
            <g key={side}>
              <Shadow a={band} b={band.map(([x, y]) => [x + (left ? 5 : -4), y + 2])} c="#93344f" o={0.4} />
              <Hang id={`f${k}`} d={d} c={c} print={print} top={0.15} line={1.050} />
              <path d={between(edge, band)} fill={a} stroke={threadOf(a)} strokeWidth="0.75" strokeLinejoin="round" /><Vine along={beside(edge, left ? 2.500 : -2.500)} c={isDark(c) ? blend(c, a, 0.25) : dusk(c, 0.15)} size={0.8} every={9} seed={left ? 2 : 6} />
              <path d={through(d.round(0.975, 8))} fill="none" stroke={a} strokeWidth="1.500" />
            </g>
          );
        })}
        {/* the cord that holds it */}
        <g fill="none" strokeLinecap="round">{[[2.100, threadOf(a)], [1.300, a]].map(([w, q]) => <path key={w} d="M113.200 181C116 185 118.500 186 120.500 185.500 123 186 126 184.500 128.800 180M120.500 185.500C117 181 114.500 187.500 120.500 187 126.500 187.500 124.500 181 120.500 185.500M120 187C118.500 193 117.500 199 117.200 204M121 187C122.500 193 123.500 198 124.200 202" stroke={q} strokeWidth={w} />)}</g>
        {[[117.200, 204], [124.300, 202]].map(([x, y]) => <g key={x}><circle cx={x} cy={y + 0.800} r="1.700" fill={a} stroke={threadOf(a)} strokeWidth="0.4" /><path d={`M${x - 1.300} ${y + 2}L${x - 2} ${y + 12}Q${x} ${y + 13} ${x + 2} ${y + 12}L${x + 1.300} ${y + 2}Z`} fill={a} stroke={threadOf(a)} strokeWidth="0.45" /><path d={`M${x - 0.500} ${y + 3}l-.300 9m1.200-9l.300 9`} stroke={threadOf(a)} strokeWidth="0.3" /></g>)}
      </g>
    );
  },
  sleeves: ({ c, a }) => { const print = Print("stars", { c, a, size: 1.050, seed: 5 }), lining = isDark(c) ? blend(a, WHITE, 0.3) : dusk(c, 0.3); return both((side, k) => <Wide id={`s${k}`} side={side} c={c} a={a} lining={lining} print={print} deep={0.62} trim={2.400} />); },
});

const bolero = piece("bolero", "lace bolero", [["#fffafd", "#f6e8f0"], ["#3b2a4a", "#6b5a7a"], ["#ffd1e3", "#fff0f5"]], {
  draw: ({ c, a }) => {
    const lace = isPale(c) ? WHITE : c;
    return (
      <g>
        {["right", "left"].map((side) => { const left = side === "left", d = left ? "M100.800 143.500L108.800 139.600C109.500 151 108 162 101.300 171.500 100.300 168.500 101 166 102 163.500 102.600 156 102.300 149 100.800 143.500Z" : "M140 140.300L133 137.300C133 149 134 160 140.500 169 141 166 140 163 139.300 160.500 138.300 153 138.500 146 140 140.300Z", edge = trace(left ? "M108.800 139.600C109.500 151 108 162 101.300 171.500" : "M133 137.300C133 149 134 160 140.500 169", 12); return (
          <g key={side}>
            <Shadow a={edge} b={edge.map(([x, y]) => [x + (left ? 6 : -5), y + 4])} c="#93344f" o={0.4} />
            <Lace along={left ? edge : [...edge].reverse()} depth={left ? -5.500 : -5.500} pitch={4.400} c={lace} />
            <Hang id={`f${side[0]}`} d={drape({ edges: left ? [[[100.500, 143], [101, 170]], [[109, 139], [105, 171]]] : [[[132.500, 137], [136, 169]], [[140.500, 140], [140.500, 169]]], folds: 1 })} shape={d} c={blend(c, a, 0.35)} cloth="tulle" top={0.1} line={0.9} />
            <Vine along={trace(left ? "M104.500 143.500C105.500 151 105 158 102.800 165" : "M136.800 140.500C136 149 136.500 156 139 163")} c={isDark(c) ? glow(c, 0.55) : isPale(c) ? dusk(c, 0.3) : WHITE} size={0.85} every={6.500} seed={left ? 2 : 5} />
          </g>
        ); })}
      </g>
    );
  },
  over: ({ c }) => { const tie = isPale(c) ? "#f6a9c7" : isDark(c) ? "#c9b1ee" : "#f27aa0"; return <g><path d="M112.800 154C117 157.500 124 157 129.500 152" fill="none" stroke={threadOf(tie)} strokeWidth="1.900" /><path d="M112.800 154C117 157.500 124 157 129.500 152" fill="none" stroke={tie} strokeWidth="1.200" /><Bow id="bw" x={121} y={156} s={0.46} c={tie} tails={1.900} droop={4} /></g>; },
  sleeves: ({ c, a }) => both((side, k) => { const arm = onArm(side), lace = isPale(c) ? WHITE : c; return <g><Puff id={`p${k}`} side={side} c={blend(c, a, 0.35)} size={1.060} long={1.150} cuff={2.400} cuffTone={lace} lace={{ c: lace, depth: 5, pitch: 4 }} seed={6} cloth="chiffon" /><Vine along={arm.pts("M8.500 -7C12 -3 12 4 7 10")} c={isDark(c) ? glow(c, 0.55) : isPale(c) ? dusk(c, 0.3) : WHITE} size={0.9} every={6} seed={3} /><Vine along={arm.pts("M2 -7C4 -1 3 5 0 11")} c={isDark(c) ? glow(c, 0.55) : isPale(c) ? dusk(c, 0.3) : WHITE} size={0.9} every={6} seed={6} /></g>; }),
});

const capeD = () => drape({ edges: [[[107.500, 137.800], [93.500, 138], [82.500, 149], [77.500, 173], [72.500, 200]], [[133.500, 134.800], [150, 133.600], [161.500, 144.500], [165.500, 169], [169.500, 195]]], sag: [[0, 6], [0.4, 9], [1, 11]], folds: 9, seed: 6, deep: 3, over: 3.600, from: [0.12, 0.45] });
const capelet = piece("capelet", "capelet", [["#c9b1ee", "#fffafd"], ["#b7334f", "#fffafd"], ["#3b2a4a", "#e8c3d6"], ["#fff1d9", "#f6a9c7"]], {
  covers: false,
  behind: ({ c }) => <path d="M83 158C76 174 71.500 190 70.500 201 100 212 145 210 171 196 168.500 182 164 168 158 154Z" fill={dusk(c, 0.95)} stroke={threadOf(c)} strokeWidth="0.9" />,
  draw: () => null,
  sleeves: ({ c, a }) => { // over her arms: her hand comes out under it
    const d = capeD(), hem = d.round(0.99, 18), next = steps(52);
    return (
      <g>
        <Shadow a={hem.slice(5, -4)} b={hem.slice(5, -4).map(([x, y]) => [x + 1, y + 8])} c="#93344f" o={0.4} />
        <Hang id="ca" d={d} c={c} cloth="wool" top={0.35} line={1.100} border={({ d: s, i }) => <path d={through(s.seen(i, 0.87, 4))} fill="none" stroke={a} strokeWidth="0.900" opacity="0.9" />} />
        <Vine along={d.round(0.8, 22, 0.05, 0.95)} c={a} size={1.250} every={9} seed={4} />
        {/* the front, buttoned */}
        <path d={pen([[121, 147], [121.500, 165], [121, 184], [120.500, 209]], 0.9, 0.5, 1, 0.8)} fill={threadOf(c)} />
        {/* fur along the hem */}
        <Fur along={hem} deep={6.500} c={a} seed={3} shade={false} />
        <Buttons at={[[123.500, 164], [123.600, 175], [123.300, 186]]} r={1.600} c={a} kind="pearl" />
      </g>
    );
  },
  over: ({ c, a }) => (
    <g>
      <Fur along={trace("M107.500 141.500C111 148.500 116 151 121 151.200 127 150.800 131.500 146.500 133.600 138.800")} deep={8} up={3} c={a} seed={7} />
      {[-1, 1].map((k) => <g key={k}><path d={`M121 154C${121 + k * 3} 160 ${121 + k * 2} 166 ${121 + k * 4.500} 172`} fill="none" stroke={threadOf(c)} strokeWidth="1.300" /><Fluff x={121 + k * 4.500} y={174.500 + (k > 0 ? -1 : 1)} r={3.900} c={a} /></g>)}
      <Bow id="bw" x={121} y={154} s={0.4} c={dusk(c, 0.2)} tails={0} />
    </g>
  ),
});
/** A band of fur along a line: soft clumps, no two alike, lighter where the light comes from. */
export function Fur({ along, deep = 6, up = 0, c, seed = 1, shade = true }) {
  const next = chance(seed * 13 + 3), thread = threadOf(c), long = along.reduce((q, p, i) => (i ? q + Math.hypot(p[0] - along[i - 1][0], p[1] - along[i - 1][1]) : 0), 0);
  // a bumpy edge at a distance from the line; way: which side its clumps bulge to
  const edge = (off, pitch, way, size) => { const n = Math.max(3, Math.round(long / pitch)), a = evenly(beside(along, off), n); return a.slice(1).map((p, i) => { const q = a[i], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, nx = -(p[1] - q[1]) / l, ny = (p[0] - q[0]) / l, b = size * (0.7 + next() * 0.7) * way, s = 0.32 + next() * 0.36; return [q, [lerp(q[0], p[0], s) + nx * b * 1.500, lerp(q[1], p[1], s) + ny * b * 1.500], p]; }); };
  const run = (list, first) => `${first ? `M${p2(...list[0][0])}` : `L${p2(...list[0][0])}`}${list.map(([, q, p]) => `Q${p2(...q)} ${p2(...p)}`).join("")}`, back = (list) => { const r = [...list].reverse(); return `L${p2(...r[0][2])}${r.map(([p, q]) => `Q${p2(...q)} ${p2(...p)}`).join("")}`; };
  const band = (v0, v1, pitch, size) => `${run(edge(v0 * deep - up, pitch, -1, size), true)}${back(edge(v1 * deep - up, pitch * 1.150, 1, size))}Z`, k = deep / 6.500;
  const hairs = steps(Math.round(long / 2.200)).map((t) => { const pts = beside(along, deep * (0.02 + next() * 0.5) - up), i = Math.min(pts.length - 1, Math.round(t * (pts.length - 1))), [x, y] = pts[i]; return `M${p2(x, y)}q${n2((next() - 0.35) * 1.200 * k)} ${n2(0.9 * k)} ${n2((next() - 0.2) * 1.600 * k)} ${n2((1.700 + next()) * k)}`; }).join("");
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {shade && <path d={between(evenly(beside(along, deep * 0.6), 12).slice(2, -2), evenly(beside(along, deep * 1.300), 12).slice(2, -2))} fill="#93344f" opacity="0.16" />}
      <path d={band(-0.4, 0.75, 3.300 * k, 0.9 * k)} fill={dusk(c, 0.26)} stroke={thread} strokeWidth="0.85" />
      <path d={band(-0.36, 0.42, 3.600 * k, 0.75 * k)} fill={c} />
      <path d={band(-0.3, 0.02, 4 * k, 0.55 * k)} fill={glow(c, 0.75)} />
      <path d={hairs} fill="none" stroke={thread} strokeWidth="0.32" opacity="0.38" />
    </g>
  );
}
/** A pompon. */
export const Fluff = ({ x, y, r = 4, c }) => { const ring = (q, n, s) => `${steps(n - 1, 0, n - 1).map((i) => { const a = ((i + s) / n) * 6.283, b = ((i + 0.5 + s) / n) * 6.283, e = ((i + 1 + s) / n) * 6.283; return `${i ? "" : `M${p2(x + Math.cos(a) * q * 0.82, y + Math.sin(a) * q * 0.82)}`}Q${p2(x + Math.cos(b) * q * 1.200, y + Math.sin(b) * q * 1.200)} ${p2(x + Math.cos(e) * q * 0.82, y + Math.sin(e) * q * 0.82)}`; }).join("")}Z`; return <g strokeLinejoin="round"><path d={ring(r, 13, 0)} fill={dusk(c, 0.3)} stroke={threadOf(c)} strokeWidth="0.6" /><path d={ring(r * 0.78, 11, 0.3)} transform={`translate(${n2(-r * 0.1)} ${n2(-r * 0.14)})`} fill={c} stroke={threadOf(c)} strokeWidth="0.26" strokeOpacity="0.5" /><path d={ring(r * 0.45, 9, 0.6)} transform={`translate(${n2(-r * 0.24)} ${n2(-r * 0.3)})`} fill={glow(c, 0.7)} /></g>; };

export const OUTER = [cardigan, denim, hoodie, trench, haori, bolero, capelet];
