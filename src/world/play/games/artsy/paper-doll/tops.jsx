import { Band, Bow, Bust, Buttons, Collar, Crease, Cuff, Gem, Hang, Knit, Lace, Lacing, NECKS, BUSTS, Print, Puff, Ruffle, Sleeve, Stand, Stitch, Strap, Waist, armAcross, armAt, armEdges, between, blend, beside, bodicePath, bodyAt, both, clamp, drape, dusk, evenly, glow, isDark, isPale, lerp, n2, p2, pen, roundArm, sleeveDrape, steps, threadOf, through, torsoDrape, trace } from "./cut.jsx";

// Blouses, knits, tees. Each is its own cut and its own cloth: poplin with tucks, a chunky cable knit, jersey, satin with lace, a corset
// laced over a blouse. A top always lies over a skirt or trousers, so its hem is a real hem.
const WHITE = "#fffafd";
const piece = (id, name, colors, parts) => ({ id, slot: "top", name, colors, ...parts });
/** The front of a top, cut from its cloth. */
const Front = ({ id = "bo", neck, hem, grow, tilt = -1, sag = 2.4, folds = 1, seed, from, deep, over, bust = true, loose = 0, topY, children, ...cloth }) => (
  <g>
    <Hang id={id} d={torsoDrape({ hem, grow, tilt, sag, folds, seed, from, deep, over, ...(topY ? { top: topY } : {}) })} shape={bodicePath({ neck, hem, grow, tilt, sag })} top={0.12} {...cloth} />
    {bust && <Bust c={cloth.c} loose={loose} o={loose ? 0.7 : 1} />}
    {children}
  </g>
);
const hemLine = (hem, grow, sag = 2.4, tilt = -1, n = 14) => { const [l, r] = bodyAt(hem), g = typeof grow === "function" ? grow(hem) : grow; return steps(n).map((t) => [lerp(l - g, r + g, t), hem + Math.sin(Math.PI * t) * sag * 0.98 + (t - 0.5) * tilt]); };
/** What a hem throws on the skirt or the trousers under it. */
const HemShade = ({ hem, sag, tilt, o = 0.36 }) => { const a = evenly(hemLine(hem, -0.6, sag, tilt), 14); return [7, 3.600].map((long) => <path key={long} d={between(a, a.map(([x, y], i) => [x, y + 1 + long * Math.sin((Math.PI * (i + 0.6)) / 15.200) ** 0.5]))} fill="#93344f" opacity={o / 2} />); };
/** A band sewn round a neckline. */
const NeckBand = ({ neck, c, w = 2.4, ribs = 0, line = 0.55 }) => {
  const a = evenly(trace(NECKS[neck] ?? neck), 16), b = beside(a, w), deep = threadOf(c);
  return <g><path d={between(beside(a, w), beside(a, w + 1.500))} fill={deep} opacity="0.28" /><path d={between(a, b)} fill={c} stroke={deep} strokeWidth={line} strokeLinejoin="round" /><path d={between(a, beside(a, w * 0.35))} fill={dusk(c, 0.6)} opacity="0.4" />{ribs > 0 && <path d={evenly(a, ribs).map((p, i) => `M${p2(...p)}L${p2(...evenly(b, ribs)[i])}`).join("")} stroke={deep} strokeWidth="0.32" opacity="0.6" />}</g>;
};
/** Ribs down a stretch of sleeve or body. */
const Ribbed = ({ id, d, c, ribs, line = 0.9, cloth = "jersey" }) => <Hang id={id} d={d} c={c} cloth={cloth} top={0.2} line={line}>{(q) => <Knit d={q} c={c} ribs={ribs} />}</Hang>;
const hemBand = (y0, y1, grow, sag = 2.4, tilt = -1) => drape({ rows: steps(2, y0, y1).map((y) => { const [l, r] = bodyAt(y), g = typeof grow === "function" ? grow(y) : grow; return [y, l - g, r + g, sag]; }), folds: 1, tilt, tiltTop: tilt });

const blouse = piece("blouse", "frill blouse", [["#fffafd", "#f6a9c7"], ["#f3e6ff", "#9a6cc8"], ["#fff1d9", "#8fd6c0"], ["#ffe6ef", "#e8577f"]], {
  draw: ({ c, a }) => {
    const bow = dusk(a, isPale(a) ? 0.3 : 0.12);
    return (
      <g>
        <Ruffle id="pe" along={hemLine(185, 1, 2)} depth={10.500} n={13} c={c} seed={3} fan={0.16} trim={{ c, depth: 2.400, pitch: 2.800 }} />
        <Front neck="crew" hem={186} grow={0.9} c={c} cloth="poplin" gatherEnd={12} />
        <path d={[-9.600, -7.200, -4.800, 5.600, 8, 10.400].map((x) => pen([[120.800 + x, 151], [120.600 + x * 0.9, 162], [120.500 + x * 0.72, 185]], 0.45, 0.4, 0.7, 0.5)).join("")} fill={threadOf(c)} opacity="0.55" />
        <Ruffle id="f1" along={trace("M118 146.500C118 160 118.200 172 118.400 185")} depth={3.400} n={11} c={c} seed={4} stitch={false} line={0.8} trim={{ c, depth: 1.200, pitch: 2 }} /><Ruffle id="f2" along={trace("M122.600 185C122.900 172 123.200 160 123.400 146.500")} depth={3.400} n={11} c={c} seed={6} stitch={false} line={0.8} trim={{ c, depth: 1.200, pitch: 2 }} />
        <path d="M118 146.500H123.400L122.600 186H118.400Z" fill={c} stroke={threadOf(c)} strokeWidth="0.45" /><Buttons at={[[120.700, 156], [120.600, 163.500], [120.500, 171], [120.500, 178.500]]} r={1.150} c={bow} />
        <Band id="wb" y0={183.200} y1={187.200} grow={1.100} c={c} cloth="poplin" line={0.75} />
        <Collar id="co" c={c} lace={{ depth: 2.400, pitch: 2.700 }} /><Bow id="nb" x={120.800} y={147.600} s={0.36} c={bow} tails={1.600} droop={3} />
      </g>
    );
  },
  sleeves: ({ c, a }) => both((side, k) => <Puff key={k} id={`p${k}`} side={side} c={c} cloth="poplin" size={1.020} long={1.150} cuff={3} lace={{ c, depth: 2.800, pitch: 2.600 }} seed={4} />),
});

const sailor = piece("sailor", "sailor top", [["#fffafd", "#5b6fb8"], ["#fffafd", "#e8577f"], ["#f3e6ff", "#5d3f78"], ["#2f3e66", "#fffafd"]], {
  draw: ({ c, a }) => {
    const grow = (y) => lerp(0.8, 3, clamp((y - 165) / 34)), trim = isPale(a) ? "#b9c6ea" : glow(a, 0.85), tie = isDark(c) ? "#e8577f" : a;
    const collar = [["M110.600 138.300C112 145.500 116.200 154.600 121 163.500L117.800 166.500C109 162.500 103.600 155.500 101.600 143.800Z", "M103.600 144.400C105.800 154 110.500 160.200 117.800 164.200", "M105 143.600C107 152.500 111.500 158.600 118.300 162.600"], ["M131.200 136C129 144.600 124.600 154 121 163.500L124.400 166C132 161 137.600 153.500 138.900 140.600Z", "M137.100 141.400C135.800 151.500 131 158.500 124.500 163.700", "M135.600 140.500C134.300 150 129.800 156.800 123.900 162.200"]];
    return (
      <g>
        <HemShade hem={198} grow={3} />
        <Front neck="v" hem={198} grow={grow} c={c} loose={0.6} folds={[[0.3, 0.55, 1], [0.72, 0.5, 1.200]]} deep={1} over={1.400} seed={3} />
        <Hang id="hb" d={hemBand(192.500, 198.500, 3)} c={c} top={0.05} line={0.9} /><path d={through(hemLine(194.500, 2.900)) + through(hemLine(196.300, 3))} fill="none" stroke={a} strokeWidth="0.900" />
        <path d="M114.300 147.500Q120.600 150.500 127.400 146L121 163.500Z" fill={c} stroke={threadOf(c)} strokeWidth="0.5" /><path d="M115.300 150.300Q120.800 153 126.300 149" fill="none" stroke={a} strokeWidth="0.900" />
        {collar.map(([d, l1, l2], i) => <g key={i}><path d={d} transform="translate(.600 1.800)" fill={dusk(c, 1)} opacity="0.32" /><path d={d} fill={a} stroke={threadOf(a)} strokeWidth="0.85" strokeLinejoin="round" /><path d={d} fill={dusk(a, 0.6)} opacity={i ? 0.22 : 0} /><path d={l1} fill="none" stroke={trim} strokeWidth="0.900" /><path d={l2} fill="none" stroke={trim} strokeWidth="0.450" /></g>)}
        <Bow id="ti" x={121} y={165.200} s={0.66} c={tie} tails={1.250} droop={7} />
        <g transform="translate(131.500 176)"><path d="M-4-3.500H4V2.500L0 5-4 2.500Z" fill={c} stroke={threadOf(c)} strokeWidth="0.5" /><path d="M-4-2H4" stroke={a} strokeWidth="0.700" /><path d="M0-.500V3M-1.800 1.300C-1.500 2.600-.800 3 0 3S1.500 2.600 1.800 1.300M-.900 .300H.900" fill="none" stroke={a} strokeWidth="0.550" strokeLinecap="round" /></g>
      </g>
    );
  },
  sleeves: ({ c, a }) => both((side, k) => <Sleeve key={k} id={`s${k}`} side={side} t1={0.31} grow={(t) => lerp(1.200, 3.200, clamp(t * 3.200))} folds={2} c={c}>{() => <g><Cuff id={`c${k}`} side={side} t0={0.25} t1={0.315} grow={3.300} c={c} /><path d={armAcross(side, 0.272, { grow: 3.300, bow: 1.300 }) + armAcross(side, 0.292, { grow: 3.300, bow: 1.300 })} fill="none" stroke={a} strokeWidth="0.900" /></g>}</Sleeve>),
});

const loose = (a, b, y0 = 160, y1 = 205) => (y) => lerp(a, b, clamp((y - y0) / (y1 - y0)));
const sweater = piece("sweater", "cosy knit", [["#c9b1ee", "#fffafd"], ["#f6a9c7", "#fff1d9"], ["#a9dcc8", "#fffafd"], ["#fff1d9", "#d9a88f"], ["#8a5a44", "#f3dfae"]], {
  draw: ({ c, a }) => {
    const grow = (y) => (y < 203 ? lerp(1.600, 5.600, clamp((y - 160) / 36)) : lerp(5.600, 3.400, (y - 203) / 8)), d = torsoDrape({ hem: 206, grow, sag: 3, tilt: -1 });
    return (
      <g>
        <HemShade hem={214} grow={3.200} sag={3.400} />
        <Ribbed id="hb" d={hemBand(203.500, 214, (y) => lerp(4.200, 3.200, (y - 203.500) / 10), 3.200)} c={c} ribs={24} cloth="knit" />
        <path d={between(hemLine(207.500, 3.900, 3.200), hemLine(209.500, 3.700, 3.200))} fill={a} opacity="0.95" />
        <Front neck="crew" hem={206} grow={grow} sag={3.200} c={c} cloth="knit" loose={0.8} folds={[[0.16, 0.6, 1.200], [0.84, 0.55, 1.200]]} deep={1.200} over={1.600} line={1.150} inner={() => <Knit d={d} c={c} cables={[[0.5, 0.11], [0.24, 0.08], [0.76, 0.08]]} v0={0.06} v1={0.97} turn={9.500} />} />
        <path d="M103.500 199C107 203.500 112 205.500 117 206M138 198C135 202.500 131 204.500 126.500 205.500" fill="none" stroke={threadOf(c)} strokeWidth="0.600" strokeLinecap="round" opacity="0.7" />
        <NeckBand neck="M111.200 137C112 142 116 145 120.600 145.200 125.600 145 129.800 141 130.600 134.800" c={c} w={4.200} ribs={20} line={0.8} />
      </g>
    );
  },
  sleeves: ({ c, a }) => both((side, k) => (
    <Sleeve key={k} id={`s${k}`} side={side} t1={0.88} grow={(t) => 2.400 + 3.200 * Math.sin(Math.PI * clamp(t * 1.080)) ** 0.8} folds={1} c={c} cloth="knit" shade={false} line={1.150} inner={(d) => <Knit d={d} c={c} cables={[[0.5, 0.26]]} v0={0.1} v1={0.97} turn={9} />}>
      {() => <g><Ribbed id={`c${k}`} d={sleeveDrape({ side, t0: 0.86, t1: 0.985, grow: (t) => 2 })} c={c} ribs={8} cloth="knit" /><path d={armAcross(side, 0.915, { grow: 2, bow: 1.300 })} fill="none" stroke={a} strokeWidth="1.700" /></g>}
    </Sleeve>
  )),
});

const HEART = "M120.500 184.500C111 178 107 172.500 110 167.800 112.400 164.400 117.400 164.800 119.900 169.300 122 164.400 127.200 163.200 130 166.600 133.300 171 129.800 177.400 120.500 184.500Z";
const tee = piece("tee", "heart tee", [["#fff1d9", "#e8577f"], ["#3b2a4a", "#f6a9c7"], ["#e3d4ff", "#fffafd"], ["#d8f3ea", "#7b8fd6"]], {
  draw: ({ c, a }) => {
    const grow = loose(1, 3.200), rib = isPale(a) ? a : a;
    return (
      <g>
        <HemShade hem={204} grow={3.200} />
        <Front neck="crew" hem={204} grow={grow} c={c} cloth="jersey" loose={0.5} stitch={[0.03, 0.05]} folds={[[0.12, 0.5, 1.200], [0.9, 0.55, 1.200]]} deep={1.200} over={1.500} />
        <path d={HEART} transform="translate(.500 .900)" fill={dusk(c, 0.8)} opacity="0.35" /><path d={HEART} fill={a} stroke={threadOf(a)} strokeWidth="0.55" strokeLinejoin="round" />
        <path d="M112 169.500C113.300 167 115.800 167 117.500 168.600" fill="none" stroke={glow(a, 0.8)} strokeWidth="1.500" strokeLinecap="round" opacity="0.8" /><path d="M120.500 184.500C129.800 177.400 133.300 171 130 166.600 130.500 172 126.500 177 119 182.300Z" fill={dusk(a, 0.6)} opacity="0.4" />
        <Stitch d="M120.400 182.300C112.600 176.800 109.500 172.200 111.600 168.700 113.600 166 117.300 166.600 119.800 171.400 121.800 166.200 126.400 165.100 128.700 167.700 131 171 128 176.300 120.400 182.300Z" c={isPale(a) ? threadOf(a) : glow(a, 0.85)} w={0.4} o={0.85} dash="1.2 .8" />
        <NeckBand neck="crew" c={rib} w={2.300} ribs={22} />
      </g>
    );
  },
  sleeves: ({ c, a }) => both((side, k) => <Sleeve key={k} id={`s${k}`} side={side} t1={0.27} grow={(t) => lerp(1.200, 3, clamp(t * 4))} folds={1} c={c} cloth="jersey">{() => <Cuff id={`c${k}`} side={side} t0={0.235} t1={0.28} grow={3} c={a} cloth="jersey" />}</Sleeve>),
});

const cami = piece("cami", "lace cami", [["#fffafd", "#f6a9c7"], ["#3b2a4a", "#c9b1ee"], ["#ffd1e3", "#fffafd"], ["#d9c4f5", "#fffafd"]], {
  draw: ({ c, a }) => {
    const grow = loose(0.8, 3, 165, 200), d = torsoDrape({ hem: 199, grow, folds: 5, seed: 6, deep: 1.500, over: 1.800, top: 155, from: [0.35, 0.6] }), lace = isPale(c) ? WHITE : isDark(c) ? blend(c, a, 0.45) : WHITE, bow = isPale(a) ? dusk(c, 0.3) : a;
    return (
      <g>
        <HemShade hem={201} grow={3} />
        <Lace along={hemLine(198.600, 3, 2.800)} depth={6} pitch={4.600} c={lace} />
        <Hang id="bo" d={d} shape={bodicePath({ neck: "sweetheart", hem: 199, grow, sag: 2.800, tilt: -1 })} c={c} cloth="satin" top={0.08} /><Bust c={c} />
        {["M103 169.500C108 172.500 115 172.200 120.800 167.400", "M121.200 167.200C126.500 171.500 134.200 170.500 139.300 166"].map((q) => <Lace key={q} along={trace(q)} depth={-7.500} pitch={4.800} c={lace} />)}
        <path d="M103 169.500C108 172.500 115 172.200 120.800 167.400 126.500 171.500 134.200 170.500 139.300 166" fill="none" stroke={isPale(a) ? threadOf(c) : a} strokeWidth="0.900" />
        <Lace along={trace(BUSTS.sweetheart)} depth={-2.400} pitch={2.600} c={lace} />
        <Strap a={[106.200, 157]} b={[107, 141.800]} c={bow} w={1.200} bend={-0.4} /><Strap a={[134.600, 154.800]} b={[133.300, 138.300]} c={bow} w={1.200} bend={0.6} />
        {[[106.500, 148], [134.200, 146]].map(([x, y]) => <g key={x}><rect x={x - 1.300} y={y} width="2.600" height="2.200" rx="0.5" fill="none" stroke="#c79a58" strokeWidth="0.700" /></g>)}
        <Bow id="bw" x={120.900} y={165.200} s={0.3} c={bow} tails={1.500} /><circle cx="120.900" cy="169.800" r="0.900" fill="#fff" stroke="#c79a58" strokeWidth="0.35" />
      </g>
    );
  },
});

const offAcross = (g = 1.400) => { const l = armEdges("left", 0.15, 0.151, g), r = armEdges("right", 0.12, 0.121, g); return trace(`M${p2(...l.out[0])}C${p2(l.out[0][0] + 3, l.out[0][1] + 1.800)} 98 158.500 103 156.800C109 155 115 156 121 157 127 155 133 152.800 139 152.600C143 152.800 147 152.400 ${p2(...r.out[0])}`, 7); };
const offshoulder = piece("offshoulder", "off-shoulder", [["#fffafd", "#c9b1ee"], ["#ffe1ea", "#f6a9c7"], ["#e8f4ff", "#8fb3e8"]], {
  draw: ({ c, a }) => (
    <g>
      <Ruffle id="pe" along={hemLine(187, 0.8, 2)} depth={9} n={13} c={c} seed={5} fan={0.14} trim={{ c, depth: 2.200, pitch: 2.700 }} />
      <Hang id="bo" d={torsoDrape({ hem: 188, top: 150, grow: 0.8 })} shape={bodicePath({ neck: "off", hem: 188, grow: 0.8 })} c={c} top={0.3} />
      <Bust c={c} o={0.7} />
      {/* shirring: rows of elastic thread that pucker the cloth */}
      {steps(4, 171.500, 185.500).map((y, i) => { const line = hemLine(y, 0.7, 2); return <g key={y}><path d={evenly(line, 22).map(([x, q], j) => `M${p2(x, q - 1.300)}l${n2(((j * 7 + i * 3) % 3 - 1) * 0.35)} 2.500`).join("")} stroke={threadOf(c)} strokeWidth="0.36" strokeLinecap="round" opacity="0.55" /><path d={through(line)} fill="none" stroke={i % 2 ? threadOf(c) : a} strokeWidth="0.500" strokeDasharray="1.300 .500" opacity="0.9" /></g>; })}
      <path d={between(hemLine(186.600, 0.9, 2), hemLine(188.800, 0.9, 2))} fill={a} stroke={threadOf(a)} strokeWidth="0.45" /><Bow id="wb" x={112} y={188.600} s={0.36} c={a} tails={1.700} droop={4} turn={-4} />
    </g>
  ),
  sleeves: ({ c, a }) => {
    const line = offAcross(), l = roundArm("left", 0.42, 2), r = [...roundArm("right", 0.4, 2)].reverse();
    return (
      <g>
        {[["l", "left", l, 0.42], ["r", "right", r, 0.4]].map(([k, side, end, t]) => <Sleeve key={k} id={`s${k}`} side={side} t0={0.13} t1={t} grow={(q) => 2.200 + 3.400 * Math.sin(Math.PI * clamp((q - 0.1) / 0.36)) ** 0.8} folds={2} c={c} gather={8} gatherEnd={8} elbow={false}>{() => <g><Ruffle id={`e${k}`} along={end} depth={5} n={6} c={c} seed={3} fan={0.14} trim={{ c, depth: 1.800, pitch: 2.400 }} /><Cuff id={`c${k}`} side={side} t0={t - 0.025} t1={t + 0.005} grow={1.800} c={a} cloth="satin" /></g>}</Sleeve>)}
        <Ruffle id="of" along={line} depth={(t) => 13.500 + Math.sin(t * 9) * 0.8} n={15} c={c} seed={4} level={0.4} fan={0.06} trim={{ c, depth: 3, pitch: 3 }} />
        <path d={steps(16, 0.04, 0.96).map((t) => { const [x, y] = evenly(line, 100)[Math.round(t * 100)]; return `M${p2(x, y + 6)}h0`; }).join("")} stroke={dusk(c, 0.8)} strokeWidth="1.300" strokeLinecap="round" opacity="0.75" />
        <path d={between(beside(line, -0.9), beside(line, 1))} fill={a} stroke={threadOf(a)} strokeWidth="0.45" /><Bow id="nb" x={121} y={157.300} s={0.4} c={a} tails={1.300} />
      </g>
    );
  },
});

const turtleneck = piece("turtleneck", "turtleneck", [["#3b2a4a", "#3b2a4a"], ["#fff1d9", "#fff1d9"], ["#c9b1ee", "#c9b1ee"], ["#8a5a44", "#8a5a44"]], {
  draw: ({ c }) => (
    <g>
      <HemShade hem={206} grow={1.600} />
      <Front neck="crew" hem={206} grow={1.100} c={c} cloth="jersey" bust={false} inner={() => <Knit d={torsoDrape({ hem: 206, grow: 1 })} c={c} ribs={21} v0={-0.06} />} /><Waist c={c} />
      <Ribbed id="hb" d={hemBand(199.500, 206.500, 1.400)} c={c} ribs={30} />
    </g>
  ),
  over: ({ c }) => (
    <g>
      <Stand id="n1" y0={133} y1={143} wide={0.300} sag={4} c={c} cloth="jersey">{(d) => <Knit d={d} c={c} ribs={11} v0={0.2} />}</Stand>
      <Stand id="n2" y0={131.500} y1={138.800} wide={0.900} sag={4} c={c} cloth="jersey">{(d) => <Knit d={d} c={c} ribs={11} v0={0.12} />}</Stand>
    </g>
  ),
  sleeves: ({ c }) => both((side, k) => <Sleeve key={k} id={`s${k}`} side={side} t1={0.9} grow={(t) => lerp(1.500, 1.100, t)} c={c} cloth="jersey" shade={false} inner={(d) => <Knit d={d} c={c} ribs={6} v0={0} u0={0.06} u1={0.94} />}>{() => <g><Ribbed id={`c${k}`} d={sleeveDrape({ side, t0: 0.88, t1: 0.99, grow: 1.400 })} c={c} ribs={8} /></g>}</Sleeve>),
});

const breton = piece("breton", "striped tee", [["#fffafd", "#2f3e66"], ["#fffafd", "#e8577f"], ["#fffafd", "#9a6cc8"]], { pattern: true,
  draw: ({ c, a }) => {
    const neck = "M106.200 141.200C110 147.800 115.500 149.800 121 149.800 127.500 149.400 133.200 145.400 135.800 138.400";
    return (
      <g>
        <HemShade hem={205} grow={2.600} />
        <Front neck={neck} hem={205} grow={loose(0.9, 2.600)} c={c} cloth="jersey" loose={0.4} print={Print("stripes", { c, a, size: 0.86 })} folds={[[0.14, 0.5, 1.200], [0.88, 0.5, 1.200]]} deep={1.200} over={1.500} stitch={0.025} />
        <NeckBand neck={neck} c={c} w={1.900} ribs={0} /><Stitch d={beside(evenly(trace(neck), 14), 2.600)} c={threadOf(c)} w={0.34} o={0.6} />
        <Buttons at={[[104.300, 145.800], [106.700, 144.700]]} r={0.950} c="#e2bd78" kind="pearl" />
        <g transform="translate(131.500 196)"><path d="M-2.600-3H2.600V3H-2.600Z" fill={a} stroke={threadOf(a)} strokeWidth="0.35" /><path d="M0 1.700C-1.900.400-1.900-.900-1-1.300-.400-1.500 0-1 0-.700 0-1 .400-1.500 1-1.300 1.900-.900 1.900.400 0 1.700Z" fill={c} /></g>
      </g>
    );
  },
  sleeves: ({ c, a }) => both((side, k) => <Sleeve key={k} id={`s${k}`} side={side} t1={0.72} grow={(t) => lerp(1.600, 2.200, t)} c={c} cloth="jersey" print={Print("stripes", { c, a, size: 0.86 })}>{() => <Cuff id={`c${k}`} side={side} t0={0.695} t1={0.735} grow={2.300} c={c} cloth="jersey" />}</Sleeve>),
});

const corset = piece("corset", "corset blouse", [["#3b2a4a", "#fffafd"], ["#f6a9c7", "#fffafd"], ["#7b2d5b", "#fff1d9"]], {
  draw: ({ c, a }) => {
    const edge = "M101.200 167.500C107 163 114 164 120.800 169.500 127 163.500 134.500 161.500 140.300 164";
    return (
      <g>
        <Ruffle id="pe" along={hemLine(192, 0.9, 5)} depth={8} n={13} c={a} seed={3} fan={0.14} trim={{ c: a, depth: 2.200, pitch: 2.700 }} />
        <Front neck="scoop" hem={184} c={a} cloth="poplin" gather={0} />
        <path d={steps(9).map((t) => { const x = lerp(105.500, 136, t), y = lerp(157.500, 155, t) + Math.sin(Math.PI * t) * 1.500; return pen([[x, y], [lerp(x, 120.500, 0.03), y + 6], [lerp(x, 120.500, 0.08), y + 12]], 0.5, 1, 0, 0.1); }).join("")} fill={threadOf(a)} opacity="0.6" />
        <Hang id="cs" d={torsoDrape({ hem: 193, top: 160, grow: 1 })} shape={`${edge}C139 171 136.400 176 136.600 183L141 194C134 196 127.500 199 120 203.500 113 199.500 106 197 96.500 197L103.800 183C104.200 178 102.600 172 101.200 167.500Z`} c={c} cloth="satin" shine={0.6} top={0} />
        {["M106.200 164.900C108.600 172 109 180 106 196.800", "M112.600 165.300C113.600 173 114 183 112.800 199.500", "M135.400 162.300C133 170 132.400 179 135 195.500", "M129.200 164.500C128 172 127.200 182 128 199"].map((d) => <g key={d}><path d={pen(trace(d), 1.900, 0.9, 0.9)} fill={dusk(c, 0.5)} opacity="0.55" /><path d={through(beside(trace(d, 4), 0.9)) + through(beside(trace(d, 4), -0.9))} fill="none" stroke={isDark(c) ? glow(c, 0.45) : threadOf(c)} strokeWidth="0.34" strokeDasharray="1.200 .800" /></g>)}
        <Lace along={trace(edge)} depth={-2.600} pitch={2.600} c={a} /><Lace along={trace("M96.500 197C106 197 113 199.500 120 203.500 127.500 199 134 196 141 194")} depth={2.600} pitch={2.800} c={a} />
        <Lacing id="la" left={[[116.700, 173], [116.900, 179], [117, 185], [116.900, 191]]} right={[[124.600, 172.600], [124, 178.600], [123.600, 184.600], [123.400, 190.500]]} c={a} w={0.85} />
        <Strap a={[107, 164.500]} b={[106.600, 143.600]} c={c} w={3} bend={-0.6} /><Strap a={[134.300, 162.300]} b={[133.800, 140.800]} c={c} w={3} bend={0.8} />
        <Ruffle id="ne" along={trace(NECKS.scoop).slice(1, -1)} depth={3.400} n={15} c={a} seed={6} stitch={false} line={0.8} trim={{ c: a, depth: 1.400, pitch: 2.200 }} />
      </g>
    );
  },
  sleeves: ({ c, a }) => both((side, k) => <g key={k}><Puff id={`p${k}`} side={side} c={a} size={1.080} long={1.350} cuff={3} cuffTone={a} lace={{ c: a, depth: 3, pitch: 2.700 }} seed={8} cloth="poplin" /><path d={armAcross(side, side === "left" ? 0.275 : 0.257, { grow: 1.900, bow: 1.300 })} fill="none" stroke={c} strokeWidth="1.200" /></g>),
});

const jabot = piece("jabot", "ruffle blouse", [["#fffafd", "#c9b1ee"], ["#f3e6ff", "#5d3f78"], ["#fff1d9", "#b7334f"]], {
  draw: ({ c, a }) => (
    <g>
      <HemShade hem={196} grow={1.800} />
      <Front neck="crew" hem={196} grow={loose(0.8, 1.800)} c={c} cloth="chiffon" folds={[[0.2, 0.5, 1.200], [0.8, 0.5, 1.200]]} deep={1.200} over={1.500} stitch={0.03} /><Waist c={c} />
      <path d="M118.300 146H123.200L122.700 196.800H118.600Z" fill={c} stroke={threadOf(c)} strokeWidth="0.4" /><Buttons at={[[120.700, 180], [120.700, 187]]} r={1} c={a} kind="pearl" />
      {[[168, 9, 12], [162, 11, 11.500], [156, 12.500, 11], [150, 12, 10], [144.500, 10, 8]].map(([y, w, h], i) => <Ruffle key={y} id={`j${i}`} along={[[120.800 - w * 0.55, y - 1.800], [120.800, y + 0.400], [120.800 + w * 0.55, y - 2.400]]} depth={h} n={4} c={c} seed={i + 2} fan={0.36} trim={{ c: isPale(a) ? a : blend(a, WHITE, 0.7), depth: 1.400, pitch: 2.200 }} line={0.85} />)}
    </g>
  ),
  over: ({ c, a }) => (
    <g>
      <Ruffle id="hr" along={trace("M113.200 134.600C116 138.400 124 138 128.600 132.600")} depth={-3.400} n={9} c={c} seed={3} stitch={false} line={0.75} />
      <Stand id="hc" y0={133.600} y1={141} c={c} />
      <path d={between(trace("M111.700 138.800C116 143.600 125 143.200 130.300 136.800"), trace("M111.300 140.400C116 145.400 125.400 145 130.800 138.400"))} fill={a} stroke={threadOf(a)} strokeWidth="0.4" />
      <Gem x={120.900} y={143} r={2.300} c={isPale(a) ? "#b79be0" : a} gold="#e2bd78" />
    </g>
  ),
  sleeves: ({ c, a }) => both((side, k) => {
    const left = side === "left", end = left ? roundArm("left", 0.7, 3.600) : steps(8, 0.62, 0.92).map((t) => { const p = armAt("right", t); return [p.x + p.nx * (p.r + 1.200), p.y + p.ny * (p.r + 1.200)]; });
    return (
      <g key={k}>
        <Ruffle id={`e${k}`} along={end} depth={left ? 16 : (t) => 15 + t * 5} n={6} c={c} seed={4} fan={left ? 0.3 : 0.12} level={left ? 1 : 0.5} trim={{ c: isPale(a) ? a : blend(a, WHITE, 0.7), depth: 2.200, pitch: 2.800 }} />
        <Sleeve id={`s${k}`} side={side} t1={left ? 0.7 : 0.94} grow={(t) => (t < 0.08 ? 2.400 : lerp(1.800, left ? 3.600 : 2, clamp(t * 1.400)))} folds={left ? 2 : 1} gather={7} c={c} cloth="chiffon" shade={false}>{() => <path d={left ? armAcross("left", 0.69, { grow: 3.700, bow: 1.400 }) : ""} fill="none" stroke={a} strokeWidth="1.400" />}</Sleeve>
      </g>
    );
  }),
});

const milk = "M107.200 140.200C107.300 146.500 107.400 152 106.800 157.500 111 159.800 116.500 160.500 121 163.500 125.200 159.800 130.500 158 135.200 155.800 134.300 150 134.300 144 133.800 137.700";
const gingham = piece("gingham", "gingham top", [["#fffafd", "#f59ab9"], ["#fffafd", "#9a6cc8"], ["#fffafd", "#6aa889"], ["#fffafd", "#5b6fb8"]], { pattern: true,
  draw: ({ c, a }) => {
    const check = blend(c, a, 0.16), print = Print("gingham", { c, a, size: 0.72 }), solid = dusk(a, 0.12);
    return (
      <g>
        <HemShade hem={194} grow={2} />
        <Ruffle id="pe" along={hemLine(185, 0.9, 2)} depth={8} n={13} c={check} seed={7} fan={0.18} trim={{ c: WHITE, depth: 2.200, pitch: 2.700 }} />
        <Front neck={milk} hem={186} c={check} print={print} gatherEnd={14} />
        <path d={steps(9).map((t) => { const x = lerp(108.500, 134, t), y = (t < 0.5 ? lerp(158.600, 163.500, t * 2) : lerp(163.500, 156.300, t * 2 - 1)); return pen([[x, y], [x + (120 - x) * 0.04, y + 4], [x + (120 - x) * 0.1, y + 9]], 0.55, 1, 0, 0.1); }).join("")} fill={threadOf(check)} opacity="0.65" />
        <Ruffle id="ne" along={trace("M106.800 157.500C111 159.800 116.500 160.500 121 163.500 125.200 159.800 130.500 158 135.200 155.800")} depth={-3} n={11} c={check} seed={3} stitch={false} line={0.8} trim={{ c: WHITE, depth: 1.200, pitch: 2.100 }} />
        <path d={between(trace("M106.800 157.300C111 159.600 116.500 160.300 121 163.300 125.200 159.600 130.500 157.800 135.200 155.600"), trace("M106.700 159C111 161.300 116.500 162 121 165 125.200 161.300 130.500 159.500 135.300 157.300"))} fill={solid} stroke={threadOf(a)} strokeWidth="0.4" />
        <Band id="wb" y0={183.400} y1={187} c={solid} line={0.75} />
        <Bow id="bw" x={121} y={165} s={0.42} c={solid} cloth="cotton" tails={1.900} droop={3} />
      </g>
    );
  },
  sleeves: ({ c, a }) => { const check = blend(c, a, 0.16); return both((side, k) => <Puff key={k} id={`p${k}`} side={side} c={check} print={Print("gingham", { c, a, size: 0.72 })} size={1.140} cuff={2.200} cuffTone={dusk(a, 0.12)} lace={{ c: WHITE, depth: 2.800, pitch: 2.600 }} seed={5} />); },
});

const bowtop = piece("bowtop", "ribbon top", [["#f6a9c7", "#fffafd"], ["#c9b1ee", "#5d3f78"], ["#fff1d9", "#e8577f"]], {
  draw: ({ c, a }) => (
    <g>
      <HemShade hem={189} grow={1} />
      <Front neck="round" hem={189} grow={0.9} c={c} cloth="satin" stitch={0.05} />
      {["M110.500 159C110 168 111.500 178 111.800 188.500", "M131.500 157C132 166 130 178 129.500 187.500"].map((d) => <Crease key={d} d={d} c={c} w={0.6} />)}
      <path d={[[-15, -4], [-15.500, 3], [-12.500, 9], [15, -5], [16, 2], [13, 8.500]].map(([x, y]) => pen([[121 + x * 0.25, 171 + y * 0.3], [121 + x * 0.6, 171 + y * 0.72], [121 + x, 171 + y]], 0.75, 1, 0, 0.1)).join("")} fill={threadOf(c)} opacity="0.6" />
      <NeckBand neck="round" c={a} w={1.900} />
      <Bow id="bw" x={120.900} y={171.500} s={0.98} c={a} tails={0.92} droop={2} />
    </g>
  ),
  sleeves: ({ c, a }) => both((side, k) => <Sleeve key={k} id={`s${k}`} side={side} t1={0.235} grow={(t) => lerp(1.200, 5.200, clamp(t / 0.235) ** 1.200)} folds={4} deep={1.500} c={c} cloth="satin" gather={6} elbow={false} border={({ d, i }) => <path d={through(d.seen(i, 0.95, 4))} fill="none" stroke={a} strokeWidth="1.700" />} />),
});

const pjtop = piece("pjtop", "pyjama top", [["#e3d4ff", "#fffafd"], ["#ffd1e3", "#fffafd"], ["#d8f3ea", "#fffafd"]], {
  draw: ({ c, a }) => {
    const print = Print("cloud", { c, a, size: 0.86 }), pipe = dusk(c, 0.32), grow = loose(1.600, 5, 160, 210);
    const lapels = [["M110.200 138.600C111 146 115 155 121 163.500L117.600 160.200 113.800 162.500 109.200 155.200 111.200 152.600 105.600 149.800C104.900 146.800 105.200 143.600 106.400 141.200Z", 0], ["M131.600 135.800C130.600 144 126.500 154 121 163.500L125.200 159.400 128.800 161 132.800 153.200 130.700 150.900 136 147.400C136.400 144.300 136 141 134.800 138.200Z", 1]];
    return (
      <g>
        <HemShade hem={212} grow={5} sag={3} />
        <Front neck="v" hem={212} grow={grow} sag={3} c={c} print={print} loose={0.8} folds={[[0.14, 0.45, 1.600], [0.8, 0.4, 1.800]]} deep={1.600} over={2} seed={4} />
        <path d={between(hemLine(210.500, 4.900, 3), hemLine(212, 5, 3))} fill={a} stroke={threadOf(a)} strokeWidth="0.3" />
        <path d="M121 163.500C120.800 180 121 198 121.200 214.500M124.600 160C124.400 180 124.600 198 125 214" fill="none" stroke={threadOf(c)} strokeWidth="0.45" /><path d="M121 163.500C120.800 180 121 198 121.200 214.500" fill="none" stroke={a} strokeWidth="1.100" /><path d="M120.300 163.500C120.100 180 120.300 198 120.500 214.500" fill="none" stroke={threadOf(c)} strokeWidth="0.4" />
        <Buttons at={[[122.900, 168], [122.800, 180], [122.900, 192], [123.100, 204]]} r={1.400} c={a} />
        <g transform="translate(105.500 172) rotate(3)"><path d="M-.500 0H11.500V9C11.500 11.500 9.500 12.800 5.500 12.800S-.500 11.500-.500 9Z" fill={c} stroke={threadOf(c)} strokeWidth="0.5" /><path d="M-.500 0H11.500V2.200H-.500Z" fill={a} stroke={threadOf(a)} strokeWidth="0.35" /><path d="M7.500 6.200A2.600 2.600 0 1 1 4.600 10 2.200 2.200 0 0 0 7.500 6.200Z" fill={a} stroke={pipe} strokeWidth="0.3" /></g>
        {lapels.map(([d, i]) => <g key={i}><path d={d} transform="translate(.500 1.500)" fill={dusk(c, 1)} opacity="0.32" /><path d={d} fill={c} stroke={threadOf(c)} strokeWidth="1.900" strokeLinejoin="round" /><path d={d} fill={c} stroke={a} strokeWidth="1.050" strokeLinejoin="round" /><path d={d} fill={dusk(c, 0.4)} opacity={i ? 0.28 : 0.08} /></g>)}
      </g>
    );
  },
  sleeves: ({ c, a }) => both((side, k) => <Sleeve key={k} id={`s${k}`} side={side} t1={0.93} grow={(t) => lerp(2.200, 4.200, clamp(t * 1.600))} folds={1} c={c} print={Print("cloud", { c, a, size: 0.86 })} shade={false}>{() => <g><Cuff id={`c${k}`} side={side} t0={0.86} t1={0.95} grow={3.900} c={c} /><path d={armAcross(side, 0.865, { grow: 3.900, bow: 1.300 })} fill="none" stroke={threadOf(c)} strokeWidth="1.500" /><path d={armAcross(side, 0.865, { grow: 3.800, bow: 1.300 })} fill="none" stroke={a} strokeWidth="1" /></g>}</Sleeve>),
});

export const TOPS = [blouse, sailor, sweater, tee, cami, offshoulder, turtleneck, breton, corset, jabot, gingham, bowtop, pjtop];
