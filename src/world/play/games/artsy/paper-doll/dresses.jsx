import { Band, Bow, Bows, Bust, Gem, Weave, Roses, Leaves, Sparkles, Vine, Wide, WideBack, NECKS, Buttons, Collar, Crease, Cuff, Hang, Inside, Lace, Lacing, LegShade, Print, Puff, Ruffle, Shadow, Sleeve, Stitch, Stand, Strap, Under, Waist, BUSTS, armAcross, armAt, armEdges, between, blend, beside, bodicePath, both, chance, clamp, drape, dusk, glow, isDark, isPale, lerp, n2, onArm, p2, pen, roundArm, skirtDrape, steps, threadOf, through, torsoDrape, trace } from "./cut.jsx";

// The dresses. Each { id, slot, name, colors: [[main, accent], …], draw, sleeves?, behind?, over? }; every part is a plain function
// of { c, a } (the two colours) and is painted on its own, so ids may repeat between parts.
const WHITE = "#fffafd";
/** Round the edge of an apron: down its left side, along its hem, up its right side. */
const edgeOf = (d, from = 0.12) => [...steps(6, from, 0.92).map((v) => d.left(v)), ...d.round(1, 10).slice(1, -1), ...steps(6, 0.92, from).map((v) => d.right(v))];
const ribbonOf = (c) => (isDark(c) ? "#cf3f63" : isPale(c) ? "#e8708f" : dusk(c, 0.42));

/** Tucks sewn round a skirt near its hem, for `Hang`'s border. */
const Tucks = (at, c) => ({ d, i }) => at.map((v) => <g key={v}><path d={through(d.seen(i, v, 4))} fill="none" stroke={threadOf(c)} strokeWidth="0.4" strokeOpacity="0.7" /><path d={through(d.seen(i, v + 0.011, 4))} fill="none" stroke={glow(c, isDark(c) ? 0.4 : 0.7)} strokeWidth="0.7" strokeOpacity="0.8" /></g>);

// ---------------------------------------------------------------- the cake shop uniform
// A cotton dress with a gathered skirt over a petticoat; a white apron with a bib, frilled straps and a pocket, tied behind in a bow.
const cafeSkirt = () => skirtDrape({ hem: 252, half: 40, bell: 0.72, sag: 5.5, folds: 9, seed: 5, deep: 2.6, over: 3, from: [0.04, 0.3] });
const apron = {
  id: "apron", slot: "dress", name: "cake shop apron dress", colors: [["#3b2a4a", "#fffafd"], ["#f6a9c7", "#fffafd"], ["#5b6fb8", "#fffafd"], ["#c9b1ee", "#fffafd"]],
  behind: ({ c, a }) => (
    <g>
      <Inside id="in" d={cafeSkirt()} c={a} tone={0.6} up={-3} />
      <Bow id="bb" x={119} y={186} s={1.32} c={a} cloth="cotton" tails={1.9} droop={7} line={0.8} />
    </g>
  ),
  draw: ({ c, a }) => {
    const d = cafeSkirt(), ap = drape({ rows: [[182, 105, 134.6, 1.4], [196, 95.5, 142.5, 2], [216, 90.5, 147.5, 3.4], [231, 94, 144, 5], [238, 103, 135, 6]], folds: 6, seed: 9, deep: 1.7, over: 2, from: [0.06, 0.5], tilt: -0.6 });
    const bib = "M109.300 158.200C116 160 126 159.400 132.600 157L133.900 181.500Q120 185.200 106.700 182.600Z";
    return (
      <g>
        <LegShade y={256} />
        <Ruffle id="pt" along={d.round(0.92, 24, 0.09, 0.91)} depth={11} n={16} c={a} seed={4} trim={{ c: a, depth: 3, pitch: 3 }} level={0.5} fan={0.16} />
        <Hang id="sk" d={d} c={c} gather={18} stitch={0.03} border={Tucks([0.8, 0.85], c)} />
        <Hang id="bo" d={torsoDrape({ hem: 184 })} shape={bodicePath({ neck: "crew", hem: 184 })} c={c} top={0.15} />
        <Bust c={c} />
        <Under along={ap.round(0.02, 8)} c={c} long={3} />
        <Shadow a={edgeOf(ap)} b={edgeOf(ap).map(([x, y]) => [x + 2.6, y + 8.5])} c={c} o={0.4} />
        <Ruffle id="ar" along={edgeOf(ap, 0.2)} depth={(t) => 6 - Math.abs(t - 0.5) * 3.4} n={24} c={a} seed={7} trim={{ c: a, depth: 1.9, pitch: 2.4 }} />
        <Hang id="ap" d={ap} c={a} gather={14} top={0.3} />
        {/* the pocket */}
        <g transform="rotate(4 104 207)">
          <path d="M98.200 200.600H110.400V209.600C110.400 213.600 107.400 215.800 104.300 215.800S98.200 213.600 98.200 209.600Z" fill={a} stroke={threadOf(a)} strokeWidth="0.55" strokeLinejoin="round" />
          <path d="M98.200 202.400C102 203.400 106.600 203.400 110.400 202.400V209.600C110.400 213.600 107.400 215.800 104.300 215.800 107.800 211 107.600 205.400 98.200 202.400Z" fill={dusk(a, 0.35)} opacity="0.35" />
          <Stitch d="M99.300 203.500V209.400C99.300 212.700 101.700 214.700 104.300 214.700S109.300 212.700 109.300 209.400V203.500" c={threadOf(a)} w={0.35} o={0.6} dash="1 .7" />
          <Lace along={[[97.8, 200.4], [104.3, 200.6], [110.8, 200.4]]} depth={2.5} pitch={2.6} c={a} />
          <path d="M104.300 211.600C101.200 209.400 100.700 207.700 101.700 206.600 102.600 205.700 103.900 206.100 104.300 207.200 104.700 206.100 106 205.700 106.900 206.600 107.900 207.700 107.400 209.400 104.300 211.600Z" fill={ribbonOf(c)} stroke={dusk(ribbonOf(c), 0.6)} strokeWidth="0.35" />
        </g>
        {/* the bib */}
        <Shadow a={trace("M109.300 158.200L106.700 182.600")} b={trace("M107.300 159L104.700 182.600")} c={c} o={0.28} n={2} /><Shadow a={trace("M132.600 157L133.900 181.500")} b={trace("M135.800 158L136.600 181.500")} c={c} o={0.42} n={3} />
        <Lace along={trace("M108.900 158.200C116 160 126 159.400 133 157")} depth={-2.8} pitch={2.8} c={a} />
        <Hang id="bi" d={torsoDrape({ hem: 184, grow: -1.4, top: 157 })} shape={bib} c={a} top={0.08} form={0.8} />
        <path d={[111.6, 114.4, 117.2, 124.4, 127.2, 130].map((x, i) => { const up = 158.7 + (x < 121 ? (x - 109) * 0.1 : (133 - x) * 0.09 - 0.5); return pen([[x, up], [lerp(x, 120.3, 0.04), 170], [lerp(x, 120.3, 0.09), 182.4]], 0.5, 0.8, 0.5, 0.5); }).join("")} fill={threadOf(a)} opacity="0.65" />
        <Buttons at={[[120.8, 163.4], [120.7, 169.2], [120.5, 175]]} r={1.15} c={ribbonOf(c)} />
        <Band id="wb" y0={179.6} y1={184.4} grow={0.9} c={a} line={0.8} />
        <Collar id="co" c={a} lace={{ depth: 2.3, pitch: 2.6 }} />
        <Bow id="nb" x={120.9} y={147.800} s={0.4} c={ribbonOf(c)} tails={1.35} droop={3} />
      </g>
    );
  },
  sleeves: ({ c, a }) => (
    <g>
      {both((side, k) => <Puff key={k} id={`p${k}`} side={side} c={c} size={1} cuff={3.4} cuffTone={a} lace={{ c: a, depth: 2.9, pitch: 2.7 }} seed={3} />)}
      <Ruffle id="rr" along={trace("M133.900 180C134.400 170 135 158 134.700 150 134.500 145.400 134.200 141.600 133.400 138")} depth={(t) => lerp(1.6, 8.2, clamp(t * 1.25) ** 1.5) * (t > 0.92 ? 0.8 : 1)} n={9} c={a} seed={5} trim={{ c: a, depth: 1.5, pitch: 2.2 }} />
      <Ruffle id="rl" along={trace("M107.400 141.600C106.600 145.400 106.400 149 106.500 153 106.700 162 107 172 106.900 181")} depth={(t) => lerp(8.4, 1.6, clamp(t * 1.25) ** 0.8) * (t < 0.08 ? 0.8 : 1)} n={9} c={a} seed={6} trim={{ c: a, depth: 1.5, pitch: 2.2 }} />
    </g>
  ),
};

// ---------------------------------------------------------------- the flower sundress
// Light cotton with a printed flower: a fitted bodice with a frill along its neckline, tied shoulders, a satin sash, a long skirt in two
// tiers that swings aside, broderie under its hem.
const sunTop = () => skirtDrape({ hem: 268, half: 37, bell: 0.62, sag: 5, folds: 8, seed: 3, deep: 1.8, over: 2.4, swing: 1.5, from: [0.05, 0.4] });
const sunLow = () => drape({ rows: [[263, 84.500, 157, 5], [280, 78, 165, 6], [312, 72.500, 174, 7]], folds: 11, seed: 8, deep: 2.6, over: 3.4, tilt: -1, tiltTop: -1, from: [0.02, 0.3], bend: 1.1 });
const sundress = {
  id: "sundress", slot: "dress", name: "flower sundress", colors: [["#fff1d9", "#f59ab9"], ["#e9dcff", "#9a6cc8"], ["#e6f6ff", "#5b6fb8"], ["#ffe1ea", "#e8577f"]],
  behind: ({ c }) => <Inside id="in" d={sunLow()} c={c} tone={0.85} up={-1} from={0} />,
  draw: ({ c, a }) => {
    const d = sunTop(), low = sunLow(), print = Print("floral", { c, a }), shape = bodicePath({ neck: "sweetheart", hem: 184 }), rim = trace(BUSTS.sweetheart, 10);
    return (
      <g>
        <LegShade y={320} long={16} />
        <Lace along={low.round(0.985, 30).map(([x, y]) => [x, y + 0.5])} depth={5.6} pitch={5} c={WHITE} />
        <Hang id="lo" d={low} c={c} print={print} gather={26} top={0.45} stitch={0.045} />
        <Shadow a={d.round(1, 14)} b={d.round(1, 14).map(([x, y]) => [x, y + 7])} c={c} o={0.4} t={0.8} />
        <Hang id="sk" d={d} c={c} print={print} gather={18} />
        <Hang id="bo" d={torsoDrape({ hem: 184 })} shape={shape} c={c} print={Print("floral", { c, a, size: 0.72, seed: 9 })} top={0.1} />
        <Bust c={c} />
        <Crease d="M110.600 159C109.800 167 110.800 175 111.800 182" c={c} w={0.55} o={0.6} /><Crease d="M131.600 157.500C132.600 166 131 174 130 181" c={c} w={0.55} o={0.6} />
        <Waist c={c} />
        <Buttons at={[[121, 168.600], [120.900, 174]]} r={1.1} c={a} />
        <Strap a={[107.600, 158]} b={[107.200, 141.800]} c={a} w={1.8} bend={-0.4} /><Strap a={[133.800, 156]} b={[133.200, 138.400]} c={a} w={1.8} bend={0.5} />
        <Ruffle id="nr" along={rim} depth={(t) => 4.6 + Math.sin(t * 9) * 0.4} n={13} c={c} seed={4} trim={{ c: WHITE, depth: 1.6, pitch: 2.2 }} />
        <path d={between(beside(rim, -0.7), beside(rim, 0.7))} fill={a} stroke={threadOf(a)} strokeWidth="0.4" />
        <Bows id="b" at={[[107.600, 146.600, 0.3, -6], [133.600, 143.400, 0.3, 8]]} c={a} tails={1.2} />
        <Band id="sa" y0={178.400} y1={184.800} c={a} cloth="satin" folds={3} seed={4} line={0.8} />
        <Bow id="sb" x={110.500} y={182.400} s={0.62} c={a} tails={2.3} droop={6} turn={-3} />
      </g>
    );
  },
};



// ---------------------------------------------------------------- the babydoll dress
// Gathered under the bust: two panels of chiffon that open in front over a pleated underdress; frills along every edge, a long bow.
const doll = { under: () => drape({ rows: [[170.500, 101.500, 139.500, 1.6], [196, 92, 148, 3], [237, 82, 158, 5]], folds: 11, seed: 6, deep: 2, over: 2.6, tilt: -1, from: [0.02, 0.12], bend: 1.1 }), left: () => drape({ edges: [[[101.300, 170.800], [94, 190], [86.500, 208], [79.500, 229]], [[121, 171.500], [118.500, 188], [113, 208], [104.500, 231.500]]], sag: [[0, 1], [1, 3.4]], folds: 5, seed: 2, deep: 2.2, over: 2.6 }), right: () => drape({ edges: [[[120, 171.500], [123.500, 188], [130, 207], [138.500, 230.500]], [[139.700, 169.400], [147.500, 188], [155, 207], [162, 227]]], sag: [[0, 1], [1, 3.2]], folds: 5, seed: 7, deep: 2.2, over: 2.6 }) };
const frilldress = {
  id: "frilldress", slot: "dress", name: "babydoll dress", colors: [["#3b2a4a", "#f6a9c7"], ["#f6a9c7", "#fffafd"], ["#c9b1ee", "#fffafd"], ["#fffafd", "#e8577f"]],
  behind: ({ c }) => <Inside id="in" d={doll.under()} c={c} up={-2} from={0.3} />,
  draw: ({ c, a }) => {
    const under = doll.under(), l = doll.left(), r = doll.right(), soft = isDark(c) ? a : isPale(a) ? a : blend(a, WHITE, 0.62), frill = isPale(c) ? blend(a, WHITE, 0.55) : a;
    const open = (d, side) => (side ? [...steps(8, 1, 0.1).map((v) => d.left(v))].reverse() : steps(8, 0.1, 1).map((v) => d.right(v)));
    return (
      <g>
        <LegShade y={241} />
        <Lace along={under.round(0.985, 26)} depth={6} pitch={4.6} c={isPale(c) ? WHITE : isPale(a) ? a : blend(a, WHITE, 0.5)} />
        <Hang id="un" d={under} c={soft} top={0.5} gather={10} />
        {[[r, 1], [l, 0]].map(([d, k]) => {
          const hem = d.round(1, 14), way = open(d, k);
          return (
            <g key={k}>
              <Shadow a={way} b={way.map(([x, y]) => [x + (k ? -5 : 6), y + 2])} c={soft} o={0.42} t={0.8} />
              <Shadow a={hem} b={hem.map(([x, y]) => [x, y + 6])} c={soft} o={0.42} t={0.8} />
              <Ruffle id={`h${k}`} along={hem} depth={7} n={10} c={frill} seed={k + 3} level={0.6} fan={0.1} />
              <Hang id={`p${k}`} d={d} c={c} cloth="chiffon" gather={11} seed={k + 2} top={0.5} border={Tucks([0.86], c)} />
              <Ruffle id={`f${k}`} along={k ? [...way].reverse() : way.map((p) => p)} depth={k ? 3.4 : -3.4} n={13} c={frill} seed={k + 6} stitch={false} line={0.8} />
            </g>
          );
        })}
        <Hang id="bo" d={torsoDrape({ hem: 172 })} shape={bodicePath({ neck: "square", hem: 172 })} c={c} top={0.1} gatherEnd={14} />
        <Bust c={c} o={0.7} y={-1.500} />
        <Lace along={trace(NECKS.square).slice(3, -3)} depth={2.800} pitch={2.700} c={isPale(c) ? WHITE : frill} />
        <path d={between(trace(NECKS.square), beside(trace(NECKS.square), 1.1))} fill={frill} stroke={threadOf(frill)} strokeWidth="0.4" />
        <Band id="wb" y0={168.800} y1={172.600} grow={0.9} c={a} cloth="satin" line={0.8} tilt={-1.6} />
        <Bow id="bw" x={120.600} y={171.400} s={0.62} c={a} tails={2.7} droop={5} />
      </g>
    );
  },
  sleeves: ({ c, a }) => { const frill = isPale(c) ? blend(a, WHITE, 0.55) : a; return both((side, k) => <Puff key={k} id={`p${k}`} side={side} c={c} size={0.95} cuff={2.4} cuffTone={a} lace={{ c: frill, depth: 3.2, pitch: 2.8 }} seed={6} cloth="chiffon" />); },
};

// ---------------------------------------------------------------- sweet lolita
// A bell over three petticoats: frills below, an overskirt caught up in scallops with bows, a laced front with lace beside it.
const sweetD = () => skirtDrape({ hem: 258, half: 55, bell: 1, sag: 7, folds: 11, seed: 7, deep: 2.6, over: 3, from: [0.02, 0.25] });
const caught = (d, low = 0.9, high = 0.66, n = 3) => steps(48, 0.015, 0.985).map((u) => { const v = high + (low - high) * Math.abs(Math.sin(u * Math.PI * n)) ** 0.7; return d.flat(u, v); });
const upTo = (d, rim) => `${through(steps(8, 0, 0.62).map((v) => d.left(v)))}${through(rim, false)}${through(steps(8, 0.62, 0).map((v) => d.right(v)), false)}${through([...d.round(0, 6)].reverse(), false)}Z`;
const lolita = {
  id: "lolita", slot: "dress", name: "sweet lolita", colors: [["#ffd1e3", "#fffafd"], ["#e3d4ff", "#fffafd"], ["#fff1d9", "#f6a9c7"], ["#d8f3ea", "#fffafd"]],
  behind: ({ c, a }) => <g><Inside id="in" d={sweetD()} c={a} tone={0.6} up={-5} /><Bow id="bb" x={119} y={187} s={1.450} c={c} tails={1.500} droop={4} line={0.8} /></g>,
  draw: ({ c, a }) => {
    const d = sweetD(), rim = caught(d), strong = dusk(c, 0.24), white = isPale(a) ? a : WHITE, trim = isPale(a) ? strong : a;
    return (
      <g>
        <LegShade y={264} />
        <Ruffle id="p1" along={d.round(0.97, 26, 0.06, 0.94)} depth={10} n={20} c={white} seed={3} level={0.5} fan={0.14} trim={{ c: white, depth: 3, pitch: 3 }} />
        <path d={d.whole()} fill={dusk(c, 0.6)} stroke={threadOf(c)} strokeWidth="1" />
        <Ruffle id="r2" along={d.round(0.86, 30, 0.01, 0.99)} depth={11.500} n={22} c={white} seed={8} level={0.6} fan={0.06} trim={{ c: white, depth: 2.600, pitch: 2.8 }} />
        <Ruffle id="r1" along={d.round(0.72, 24, 0.01, 0.99)} depth={11} n={19} c={blend(c, WHITE, 0.35)} seed={5} level={0.6} fan={0.05} trim={{ c: white, depth: 2.4, pitch: 2.8 }} />
        <Shadow a={rim} b={rim.map(([x, y]) => [x, y + 9])} c={c} o={0.5} t={0.8} />
        <Ruffle id="ro" along={rim} depth={5} n={30} c={white} seed={9} level={0.8} trim={{ c: white, depth: 1.800, pitch: 2.300 }} />
        <Hang id="ov" d={skirtDrape({ hem: 258, half: 55, bell: 1, sag: 7, folds: 7, seed: 12, deep: 1.500, over: 2, from: [0.02, 0.4] })} shape={upTo(d, rim)} c={c} gather={24} cloth="satin" shine={0.7} />
        {[1 / 3, 2 / 3].map((u, i) => <g key={u}>{[-0.05, 0.05, -0.1, 0.1].map((off, j) => { const [x, y] = d.flat(u, 0.655), [ex, ey] = d.flat(u + off * 1.500, 0.46 - Math.abs(off)); return <path key={j} d={pen([[x, y], [lerp(x, ex, 0.5) + off * 6, lerp(y, ey, 0.45)], [ex, ey]], 0.8, 1, 0, 0.1)} fill={threadOf(c)} opacity="0.6" />; })}</g>)}
        <Bows id="q" at={[1 / 3, 2 / 3].map((u, i) => [...d.flat(u, 0.66), 0.52, i ? -5 : 5])} c={trim} tails={1.300} droop={6} />
        <Hang id="bo" d={torsoDrape({ hem: 184 })} shape={bodicePath({ neck: "square", hem: 184 })} c={c} top={0.1} cloth="satin" shine={0.7} />
        <Bust c={c} />
        {/* the laced front */}
        <path d="M112.400 157.500Q121 159.400 129.800 156.600L127.400 183.600Q120.500 185.400 113.600 184Z" fill={white} stroke={threadOf(white)} strokeWidth="0.5" />
        <path d={[115.5, 118.2, 123.6, 126.3].map((x) => pen([[x, 158.300], [lerp(x, 120.500, 0.12), 171], [lerp(x, 120.500, 0.24), 184]], 0.45, 0.8, 0.4, 0.5)).join("")} fill={threadOf(white)} opacity="0.5" />
        <Ruffle id="jl" along={trace("M112.400 157C112.700 166 113.300 175 113.800 183.600")} depth={3.600} n={8} c={white} seed={2} stitch={false} line={0.8} trim={{ c: white, depth: 1.300, pitch: 2 }} /><Ruffle id="jr" along={trace("M127.200 183.200C128 175 129.200 165 129.800 156.200")} depth={3.600} n={8} c={white} seed={4} stitch={false} line={0.8} trim={{ c: white, depth: 1.300, pitch: 2 }} />
        <Lacing id="la" left={[[114.500, 163], [114.900, 169], [115.300, 175], [115.600, 180.500]]} right={[[127.200, 162.400], [126.600, 168.400], [126, 174.400], [125.400, 180]]} c={trim} />
        <Ruffle id="ne" along={trace(NECKS.square)} depth={3} n={15} c={white} seed={3} stitch={false} line={0.8} trim={{ c: white, depth: 1.200, pitch: 2 }} />
        <Band id="wb" y0={180.600} y1={184.600} c={strong} cloth="satin" line={0.8} />
        <Bow id="wa" x={120.300} y={183} s={0.5} c={trim} tails={1.200} droop={4} />
      </g>
    );
  },
  sleeves: ({ c, a }) => {
    const white = isPale(a) ? a : WHITE, trim = isPale(a) ? dusk(c, 0.24) : a;
    return both((side, k) => { const arm = onArm(side), at = arm.p([7.2, 15.2]); return <g key={k}><Ruffle id={`f${k}`} along={roundArm(side, 0.235, 2.6)} depth={7} n={6} c={white} seed={5} trim={{ c: white, depth: 2, pitch: 2.400 }} fan={0.18} /><Puff id={`p${k}`} side={side} c={c} size={1.120} cuff={2.600} cuffTone={trim} seed={4} cloth="satin" /><Bow id={`b${k}`} x={at[0]} y={at[1]} s={0.34} c={trim} tails={1.100} turn={side === "left" ? 12 : -16} /></g>; });
  },
};

// ---------------------------------------------------------------- gothic lolita
// Velvet, split in front over tiers of frills; a corset with laces, a high collar with a jabot and a stone, sleeves that end in lace.
const gothD = () => skirtDrape({ hem: 264, half: 53, bell: 0.96, sag: 7, folds: 12, seed: 3, deep: 2.6, over: 3, from: [0.02, 0.2] });
const gothic = {
  id: "gothic", slot: "dress", name: "gothic lolita", colors: [["#2b2033", "#fffafd"], ["#4a1f3a", "#e8c3d6"], ["#1f2b44", "#d8d4e6"]],
  behind: ({ c, a }) => <g><Inside id="in" d={gothD()} c={c} up={-4} /><Bow id="bb" x={119} y={186} s={1.500} c={c} cloth="velvet" tails={2.300} droop={5} line={0.8} edge={a} /></g>,
  draw: ({ c, a }) => {
    const d = gothD();
    const wing = (k) => (k ? drape({ edges: [[[124, 183], [129, 205], [138, 230], [151, 256]], [[136.200, 181], [160, 200], [170, 226], [174, 258]]], sag: [[0, 1], [1, 3]], folds: 5, seed: 5, deep: 2.4, over: 2.600 }) : drape({ edges: [[[104.200, 182], [80, 201], [69.500, 228], [65.500, 260]], [[116, 183.500], [111, 206], [101.500, 231], [87.500, 260]]], sag: [[0, 1], [1, 3.4]], folds: 5, seed: 9, deep: 2.4, over: 2.6 }));
    return (
      <g>
        <LegShade y={270} o={0.45} />
        <Ruffle id="p1" along={d.round(0.965, 26, 0.07, 0.93)} depth={10} n={19} c={a} seed={3} level={0.5} fan={0.14} trim={{ c: a, depth: 3.200, pitch: 3.200 }} />
        {[0.8, 0.62, 0.44, 0.26].map((v, i) => <Ruffle key={v} id={`t${i}`} along={d.round(v, 24, 0.16 + i * 0.04, 0.84 - i * 0.04)} depth={17.500} n={15 - i * 2} c={i % 2 ? blend(a, c, 0.0) : a} seed={i + 4} level={0.6} fan={0.03} trim={{ c: a, depth: 2.400, pitch: 2.800 }} />)}
        <path d="M105 180H135L137 203Q120 208 103 204Z" fill={dusk(a, 0.7)} />
        {[1, 0].map((k) => {
          const w = wing(k), edge = k ? steps(9, 0.98, 0.03).map((v) => w.left(v)) : steps(9, 0.03, 0.98).map((v) => w.right(v)), hem = w.round(1, 16);
          return (
            <g key={k}>
              <Shadow a={edge} b={edge.map(([x, y]) => [x + (k ? -5 : 7), y + 3])} c={a} o={0.55} t={1} />
              <Lace along={hem} depth={7.500} pitch={6} c={c} />
              <Hang id={`w${k}`} d={w} c={c} cloth="velvet" gather={9} seed={k + 1} border={({ d: s, i }) => <path d={through(s.seen(i, 0.9, 4))} stroke={a} strokeWidth="0.900" fill="none" opacity="0.9" />} />
              <Ruffle id={`e${k}`} along={k ? edge : [...edge].reverse()} depth={k ? -4.200 : 4.200} n={14} c={c} seed={k + 2} stitch={false} cloth="satin" />
              <Lace along={k ? [...edge].reverse() : edge} depth={k ? 2.600 : -2.600} pitch={2.800} c={a} />
            </g>
          );
        })}
        <Bows id="q" at={[[119.600, 204, 0.42], [119.400, 221, 0.48], [119.200, 238.500, 0.54]]} c={c} cloth="satin" tails={1.100} edge={a} />
        <Hang id="bo" d={torsoDrape({ hem: 184 })} shape={bodicePath({ neck: "crew", hem: 184 })} c={c} cloth="velvet" top={0.1} />
        {/* the corset: boned panels, a point in front, laces */}
        <Hang id="cs" d={torsoDrape({ hem: 186, top: 162, grow: 1 })} shape={`M101.400 165C107 161.500 114 162.500 120.800 166.500 127 161 134 159.500 140.800 162.200C139.400 170 137 176 136.600 183L128 187.500 120 193.500 111.500 188.500 103.900 184.600C104.400 178 102.800 171 101.400 165Z`} c={blend(c, "#ffffff", 0.06)} cloth="satin" top={0} />
        <path d={["M105.500 163.500C107.500 171 108.500 178 108.200 187", "M111.500 163C112.800 171 113.600 179 113.600 189.500", "M136 161C134.200 169 132.600 176 132.400 185.500", "M130 161.500C128.800 170 127.600 178 127 188"].map((p) => pen(trace(p), 0.7, 0.8, 0.8)).join("")} fill={threadOf(c)} /><path d={["M106.200 163.500C108.200 171 109.200 178 108.900 187", "M112.200 163C113.500 171 114.300 179 114.300 189.500", "M129.300 161.500C128.100 170 126.900 178 126.300 188"].map((p) => pen(trace(p), 0.4, 0.8, 0.8)).join("")} fill={glow(c, 0.6)} opacity="0.7" />
        <Lace along={trace("M101.400 165C107 161.500 114 162.500 120.800 166.500 127 161 134 159.500 140.800 162.200")} depth={-2.600} pitch={2.700} c={a} />
        <Lacing id="la" left={[[117, 169], [117.100, 174], [117.200, 179], [117.400, 184]]} right={[[124.600, 168.600], [124.200, 173.600], [123.800, 178.600], [123.300, 183.600]]} c={a} w={0.75} />
        {/* the jabot under a high collar */}
        {[[151.500, 12, 9], [147, 10.500, 8.500], [142.800, 9, 7]].map(([y, w, h], i) => <Ruffle key={y} id={`j${i}`} along={[[120.800 - w * 0.62, y - 1.500], [120.800, y + 0.500], [120.800 + w * 0.62, y - 2.200]]} depth={h} n={4} c={a} seed={i + 2} fan={0.32} trim={{ c: a, depth: 1.500, pitch: 2.200 }} stitch={false} line={0.85} />)}
      </g>
    );
  },
  over: ({ c, a }) => (
    <g>
      <Lace along={trace("M113.600 134C116 137.500 124 137 128.200 132")} depth={-3.200} pitch={2.600} c={a} />
      <Stand id="hc" y0={133.200} y1={141} c={c} cloth="velvet" />
      <path d="M113.300 136.300Q120.800 139.600 128.500 135.200" fill="none" stroke={a} strokeWidth="0.5" opacity="0.9" />
      <Gem x={120.900} y={142.400} r={2.500} c="#a8284a" gold="#e2bd78" />
    </g>
  ),
  sleeves: ({ c, a }) => both((side, k) => {
    const left = side === "left", g = (t) => lerp(3.200, 1, clamp(t * 4)) + (t < 0.06 ? 0.8 : 0);
    const along = left ? roundArm("left", 0.66, 1.600) : steps(8, 0.6, 0.93).map((t) => { const p = armAt("right", t); return [p.x + p.nx * (p.r + 0.6), p.y + p.ny * (p.r + 0.6)]; });
    return (
      <g key={k}>
        <Ruffle id={`f${k}`} along={left ? along : along} depth={left ? 17 : (t) => 14 + t * 6} n={left ? 6 : 6} c={a} seed={3} fan={left ? 0.42 : 0.12} level={left ? 1 : 0.55} trim={{ c: a, depth: 3, pitch: 3 }} />
        <Ruffle id={`g${k}`} along={left ? roundArm("left", 0.64, 1.700) : along} depth={left ? 10 : (t) => 8 + t * 4} n={left ? 6 : 6} c={c} seed={6} fan={left ? 0.36 : 0.1} level={left ? 1 : 0.55} cloth="satin" />
        <Sleeve id={`s${k}`} side={side} t1={left ? 0.66 : 0.96} grow={g} c={c} cloth="velvet" shade={false} />
        <Cuff id={`c${k}`} side={side} t0={left ? 0.62 : 0.6} t1={left ? 0.665 : 0.645} grow={1.700} c={a} />
        <Puff id={`p${k}`} side={side} c={c} size={0.92} cuff={2.200} cuffTone={a} seed={4} cloth="velvet" bare={false} />
      </g>
    );
  }),
};

// ---------------------------------------------------------------- the ballet tutu
// A boned satin bodice that ends in a point, on a plate of stiff tulle: one sees the top of it, and under its rim the other layers.
const plate = (y, rx, ry, waves = 23, deep = 0.022) => (from, to, n = 46) => steps(n, from, to).map((q) => { const a = q * Math.PI, r = 1 + deep * Math.sin(q * Math.PI * waves); return [119.4 + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r - Math.cos(a) * 1.2]; });
const waistRing = (from, to) => steps(8, from, to).map((q) => [119.6 + Math.cos(q * Math.PI) * 17.5, 184.5 + Math.sin(q * Math.PI) * 4]);
const rays = (rim, from, to, n, o = 0.4) => { const next = chance(n + 3); return steps(n, from, to).map((q) => { const a = q * Math.PI, w = [119.6 + Math.cos(a) * 17.5, 184.5 + Math.sin(a) * 4], f = lerp(0.55, 0.95, next()), e = rim(q, q, 1)[0]; return pen([w, [lerp(w[0], e[0], 0.5), lerp(w[1], e[1], 0.42)], [lerp(w[0], e[0], f), lerp(w[1], e[1], f)]], 0.55 * o * 2, 1, 0, 0.1); }).join(""); };
const TulleLight = ({ id, c }) => (
  <radialGradient id={id} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(119.400 193) scale(64 19)">
    <stop offset="0.3" stopColor={dusk(c, 0.75)} stopOpacity="0.75" /><stop offset="0.55" stopColor={dusk(c, 0.35)} stopOpacity="0.4" /><stop offset="0.85" stopColor={glow(c, 0.8)} stopOpacity="0.5" /><stop offset="1" stopColor={glow(c, 0.9)} stopOpacity="0.9" />
  </radialGradient>
);
const tutu = {
  id: "tutu", slot: "dress", name: "ballet tutu", colors: [["#ffd1e3", "#fffafd"], ["#e3d4ff", "#fffafd"], ["#d8f3ea", "#fffafd"], ["#fffafd", "#ffd1e3"]],
  behind: ({ c, a }) => {
    const net = isPale(c) ? a : c, soft = blend(net, WHITE, 0.45), thread = threadOf(net);
    return (
      <g strokeLinejoin="round">
        <defs><TulleLight id="tl" c={soft} /></defs>
        {[[203, 58, 15], [199, 61, 16]].map(([y, rx, ry], i) => <path key={y} d={`${through(plate(y, rx, ry, 21 + i * 2)(1, 2))}Z`} fill={dusk(soft, 0.5 - i * 0.2)} stroke={thread} strokeWidth="0.5" />)}
        <path d={`${through(plate(194, 64, 17)(1, 2))}Z`} fill={soft} stroke={thread} strokeWidth="0.8" />
        <path d={`${through(plate(194, 64, 17)(1, 2))}Z`} fill="url(#tl)" />
        <path d={rays(plate(194, 64, 17), 1.03, 1.97, 26)} fill={thread} opacity="0.5" />
      </g>
    );
  },
  draw: ({ c, a }) => {
    const net = isPale(c) ? a : c, soft = blend(net, WHITE, 0.45), thread = threadOf(net), rim = plate(194, 64, 17), top = isPale(c) ? c : c, gold = "#ecc98a";
    const under = (y, rx, ry) => plate(y, rx, ry, 1, 0)(0.97, 0.03, 20);
    return (
      <g strokeLinejoin="round">
        <defs><TulleLight id="tl" c={soft} /><path id="pl" d={`${through(rim(0, 1))}${through(waistRing(1, 0), false)}Z`} /><Weave id="nt" cloth="tulle" c={soft} /></defs>
        <LegShade y={215} long={24} o={0.4} />
        <Ruffle id="r4" along={under(200, 50, 13)} depth={13} n={19} c={dusk(soft, 0.35)} seed={2} level={0.35} sheer={0.25} stitch={false} line={0.7} />
        <Ruffle id="r3" along={under(199, 56, 14)} depth={9.5} n={23} c={dusk(soft, 0.2)} seed={5} level={0.4} sheer={0.2} stitch={false} line={0.7} />
        <Ruffle id="r2" along={under(197, 61, 15.5)} depth={6.500} n={27} c={dusk(soft, 0.08)} seed={8} level={0.45} sheer={0.1} stitch={false} line={0.75} />
        <use href="#pl" fill={soft} stroke={thread} strokeWidth="0.9" /><use href="#pl" fill="url(#nt)" opacity="0.8" /><use href="#pl" fill="url(#tl)" />
        <path d={rays(rim, 0.03, 0.97, 30)} fill={thread} opacity="0.5" />
        <Vine along={plate(192.5, 50, 13.5, 1, 0)(0.93, 0.07, 26)} c={isPale(c) ? dusk(a, 0.12) : dusk(c, 0.2)} leaf={gold} size={0.85} every={8} seed={4} />
        <Sparkles at={[[74, 199, 1.1], [92, 207, 0.9], [108, 211, 1.2], [131, 211, 0.9], [150, 206, 1.2], [168, 198, 0.9], [84, 195, 0.8], [158, 195, 0.8]]} c="#fff" />
        <Shadow a={trace("M103.500 186C108 190 114 194.500 119.500 199 125 194.500 131 190 136.500 185")} b={trace("M100 189C106 195 113 201 119.500 206 126 201 134 195 140 188")} c={soft} o={0.6} t={1} />
        <Hang id="bo" d={torsoDrape({ hem: 190, top: 150 })} shape={`M101.400 160.600C104 156 109.600 154.400 114.200 156.600 117.600 158.300 119.700 161 121 163.600 122.700 160.300 125.700 157 129.600 155.200 134 153.200 138.600 153.900 141 157.200C138.800 168 135.800 175 136 181L137.400 187C131 190.500 125 194.500 119.700 199 114 194.500 108.500 190.500 102.800 187.800L104.300 181.500C104.600 174 102.400 167 101.400 160.600Z`} c={top} cloth="satin" top={0.05} />
        <Bust c={c} />
        {["M109.600 157C109.600 168 111 178 110.600 191.500", "M131.800 155C132.400 166 130 177 130.600 190", "M121 163.600C120.600 175 120.200 188 119.700 198.500"].map((d, i) => <Crease key={d} d={d} c={c} w={i === 2 ? 0.5 : 0.6} o={0.7} />)}
        <Lace along={trace(BUSTS.sweetheart)} depth={-2.700} pitch={2.700} c={WHITE} />
        <Vine along={trace("M112.500 187C115 180 113.600 172 116.600 166")} c={gold} size={0.62} every={6} seed={2} /><Vine along={trace("M127.500 186C125.500 179 127.500 171 125 165")} c={gold} size={0.62} every={6} seed={5} />
        <Gem x={121} y={164.600} r={1.700} c={dusk(net, 0.25)} gold={gold} shape="drop" />
        <Strap a={[106.200, 157]} b={[107, 141.800]} c={c} w={1.3} bend={-0.5} /><Strap a={[134.600, 154.800]} b={[133.400, 138.200]} c={c} w={1.3} bend={0.6} />
        <Lace along={trace("M103 187.300C108.500 190 114 194 119.700 198.600 125 194 131 190 137.200 186.600")} depth={2.300} pitch={2.500} c={WHITE} />
      </g>
    );
  },
};

// ---------------------------------------------------------------- the princess gown
// Satin to the floor over a front of frills; the skirt is caught up with roses; the neckline lies off the shoulders.
const gownD = () => skirtDrape({ hem: 366, half: 74, bell: 0.92, sag: 8, folds: 9, seed: 3, deep: 3, over: 4, from: [0.02, 0.2] });
const gownWing = (k) => (k ? drape({ edges: [[[124.500, 184], [130, 225], [141, 285], [156, 361]], [[136.200, 181], [168, 222], [187, 285], [196, 356]]], sag: [[0, 1], [1, 4]], folds: 6, seed: 5, deep: 3, over: 3.4, from: [0.02, 0.35] }) : drape({ edges: [[[104.200, 182], [71, 224], [52, 287], [43.500, 360]], [[115.500, 184.500], [109, 226], [97, 287], [81, 364]]], sag: [[0, 1], [1, 4.4]], folds: 6, seed: 9, deep: 3, over: 3.4, from: [0.02, 0.35] }));
const offLine = () => { const l = armEdges("left", 0.16, 0.161, 1.3), r = armEdges("right", 0.13, 0.131, 1.3); return trace(`M${p2(...l.out[0])}C${p2(l.out[0][0] + 3, l.out[0][1] + 1.500)} ${p2(98, 159.500)} 103 157.500C109 155.800 115 157 121 158.400 127 156 133 153.600 139 153.400C143 153.600 147 153.200 ${p2(...r.out[0])}`, 7); };
const gown = {
  id: "gown", slot: "dress", name: "princess gown", colors: [["#e3d4ff", "#ffd1e3"], ["#ffd1e3", "#fff1d9"], ["#fff1d9", "#c9b1ee"], ["#cfe6ff", "#fffafd"]],
  behind: ({ c }) => <path d="M104 190C74 232 50 300 39.500 362 60 374 92 377 120 377S180 373 200.500 356C190 296 168 230 136 188Z" fill={dusk(c, 0.75)} stroke={threadOf(c)} strokeWidth="1" />,
  draw: ({ c, a }) => {
    const d = gownD(), frill = blend(a, WHITE, isPale(a) ? 0 : 0.4), rose = isPale(a) ? "#f3a9c0" : dusk(a, 0.05), gold = "#ecc98a", knots = [[86, 262], [162, 256]];
    return (
      <g>
        <path d="M108 186L90 360Q120 374 152 362L130 185Z" fill={dusk(frill, 0.4)} />
        {[0.93, 0.79, 0.65, 0.51, 0.37, 0.23, 0.09].map((v, i) => <Ruffle key={v} id={`t${i}`} along={d.round(v, 12, 0.26 + (i > 4 ? (i - 4) * 0.02 : 0), 0.74 - (i > 4 ? (i - 4) * 0.02 : 0))} depth={i ? 27 : 14} n={12 - i} c={i % 2 ? frill : blend(frill, WHITE, 0.4)} seed={i + 4} level={0.6} fan={0.02} trim={i % 2 ? undefined : { c: WHITE, depth: 2.600, pitch: 3.200 }} />)}
        {[1, 0].map((k) => {
          const w = gownWing(k), edge = k ? steps(10, 0.99, 0.02).map((v) => w.left(v)) : steps(10, 0.02, 0.99).map((v) => w.right(v)), [kx, ky] = knots[k];
          return (
            <g key={k}>
              <Shadow a={edge} b={edge.map(([x, y]) => [x + (k ? -8 : 9), y + 4])} c={frill} o={0.55} t={1} />
              <Ruffle id={`h${k}`} along={w.round(0.985, 16)} depth={8} n={12} c={frill} seed={k + 3} level={0.5} trim={{ c: WHITE, depth: 2.400, pitch: 3 }} />
              <Hang id={`w${k}`} d={w} c={c} cloth="satin" gather={10} seed={k + 1} stitch={0.02} />
              {/* where it's caught up */}
              {[[-21, 21], [-11, 29], [2, 32], [11, 27], [-24, 5], [-15, -20], [2, -24]].map(([x, y], i) => { const flip = k ? 1 : -1, p = [[kx, ky], [kx + x * 0.42 * flip + 2, ky + y * 0.62], [kx + x * flip, ky + y]]; return <g key={i}><path d={pen(p.map(([q, r]) => [q + 1.500, r + 1.200]), 4.600, 0.5, 0, 0.35)} fill={dusk(c, 0.6)} opacity="0.3" /><path d={pen(p, 0.95, 1, 0, 0.1)} fill={threadOf(c)} opacity="0.7" /></g>; })}
              <Vine along={edge.map(([x, y]) => [x + (k ? 7 : -7), y])} c={gold} size={1} every={10} seed={k + 5} />
              <Lace along={k ? [...edge].reverse() : edge} depth={k ? 4 : -4} pitch={5.400} c={WHITE} />
              <path d={through(edge)} fill="none" stroke={gold} strokeWidth="1.100" />
            </g>
          );
        })}
        <Leaves at={[[88, 262, 9, 160], [84, 266, 9, 70], [90, 258, 8, -30], [160, 256, 9, 200], [165, 260, 9, 60], [166, 252, 8, -20]]} />
        <Roses id="ro" at={[[83, 260, 6, rose, 10], [91.500, 264, 5.200, blend(rose, WHITE, 0.5), 70], [84.500, 269.500, 4, rose, 140], [165.500, 254.500, 6, rose, 40], [157.500, 259.500, 5.200, blend(rose, WHITE, 0.5), 100], [165, 264, 4, rose, 200]]} />
        <Hang id="bo" d={torsoDrape({ hem: 190, top: 150 })} shape="M101.200 157.500C107 155 114 155.500 121 157 128 155.200 135 152.600 141 153.600C139.400 168 135.800 175 136 181L137 185.500C131 189 125 194 119.700 201 114 194.500 108.500 189.500 103 186.500L104.300 181.500C104.600 174 102.400 167 101.200 157.500Z" c={c} cloth="satin" top={0.3} />
        <Bust c={c} />
        {["M110.200 159C110 170 111.600 180 112 190.500", "M131.600 157C132 168 129.600 179 128.600 189.500"].map((q) => <Crease key={q} d={q} c={c} w={0.6} o={0.65} />)}
        <Vine along={trace("M121 163C117 172 122.500 182 119.800 196")} c={gold} size={0.9} every={7} seed={7} /><Vine along={trace("M114.500 186C116.500 180 113 173 114.500 166")} c={gold} size={0.55} every={7} seed={2} /><Vine along={trace("M126.500 185C124.500 179 128 172 127 165")} c={gold} size={0.55} every={7} seed={3} />
        <path d={through(trace("M103 186.500C108.500 189.500 114 194.500 119.700 201 125 194 131 189 137 185.500"))} fill="none" stroke={gold} strokeWidth="1" />
        <Sparkles at={[[70, 300, 1.700], [64, 330, 1.300], [92, 236, 1.100], [150, 232, 1.300], [176, 300, 1.700], [182, 332, 1.200], [120, 250, 1.200], [106, 300, 1.200], [135, 316, 1.400]]} />
      </g>
    );
  },
  sleeves: ({ c, a }) => {
    const line = offLine(), frill = blend(a, WHITE, isPale(a) ? 0 : 0.4), rose = isPale(a) ? "#f3a9c0" : dusk(a, 0.05);
    return (
      <g>
        {both((side, k) => <Puff key={k} id={`p${k}`} side={side} c={c} size={0.98} long={1.02} drop={7} cuff={2.200} cuffTone={frill} lace={{ c: WHITE, depth: 3, pitch: 2.700 }} cloth="satin" seed={7} />)}
        <Ruffle id="of" along={line} depth={(t) => 9 + Math.sin(t * 11) * 0.6} n={17} c={frill} seed={3} level={0.75} trim={{ c: WHITE, depth: 2, pitch: 2.600 }} />
        <path d={between(beside(line, -1), beside(line, 1.100))} fill={c} stroke={threadOf(c)} strokeWidth="0.5" />
        <Leaves at={[[118, 159, 5.500, 170], [124, 159, 5.500, 15]]} /><Roses id="nr" at={[[121, 158.800, 4.400, rose, 20], [115.400, 158.600, 3, blend(rose, WHITE, 0.5), 80], [126.400, 157.800, 3, blend(rose, WHITE, 0.5), 200]]} />
      </g>
    );
  },
};

// ---------------------------------------------------------------- the pinafore
// Gingham cotton over a blouse with pintucks: a bib with frilled straps, a skirt in box pleats with a buttoned front, strawberries on a pocket.
const pinD = () => skirtDrape({ hem: 264, half: 45, bell: 0.6, sag: 5.500, folds: [[0.13, 0.05, 2.6], [0.25, 0.08, 2.2], [0.36, 0.1, 2.6], [0.64, 0.1, 2.2], [0.75, 0.05, 2.6], [0.87, 0.08, 2.4]], over: 3.6, deep: 2.6 });
const pinafore = {
  id: "pinafore", slot: "dress", pattern: true, name: "pinafore", colors: [["#fffafd", "#f59ab9"], ["#fffafd", "#9a6cc8"], ["#fffafd", "#6aa889"]],
  behind: ({ c, a }) => <g><Inside id="in" d={pinD()} c={blend(c, a, 0.4)} up={-1} /><Bow id="bb" x={119} y={186} s={1.150} c={blend(a, WHITE, 0.45)} cloth="cotton" tails={1.900} droop={8} line={0.8} /></g>,
  draw: ({ c, a }) => {
    const d = pinD(), check = blend(c, a, 0.16), print = Print("gingham", { c, a, size: 0.9 }), solid = dusk(a, 0.12), bib = "M107.500 160C115 161.500 126 161 134 158.600L135 182Q120 185.600 105.400 183Z";
    return (
      <g>
        <LegShade y={269} />
        <Lace along={d.round(0.975, 24)} depth={6.500} pitch={5} c={WHITE} />
        <Hang id="sk" d={d} c={check} print={print} gather={12} stitch={[0.03, 0.055]} stitchTone={solid} />
        <path d={pen(d.line(0.44, 0, 0.45, 1, 4), 0.7, 0.4, 1, 0.9)} fill={threadOf(check)} /><path d={pen(d.line(0.56, 0, 0.55, 1, 4), 0.7, 0.4, 1, 0.9)} fill={threadOf(check)} />
        <Buttons at={[0.12, 0.3, 0.48, 0.66, 0.84].map((v) => d.flat(0.5, v))} r={1.700} c={solid} />
        {/* the pocket, with strawberries */}
        <g transform="translate(98 216) rotate(7)">
          <path d="M-7.500-7H7.500V4C7.500 8 4 10 0 10S-7.500 8-7.500 4Z" fill={c} stroke={threadOf(c)} strokeWidth="0.6" strokeLinejoin="round" /><Lace along={[[-7.900, -7.200], [0, -7], [7.900, -7.200]]} depth={2.600} pitch={2.700} c={WHITE} />
          <Stitch d="M-6.400-3.500V4C-6.400 7-3.500 8.900 0 8.900S6.400 7 6.400 4V-3.500" c={threadOf(c)} w={0.35} o={0.6} />
          <path d="M-3 .200C-1.500-1.500.500-1.500 2 .200M.200-1V-2.500" stroke="#7fa56c" strokeWidth="0.700" fill="none" strokeLinecap="round" />
          {[[-3, 2.600], [2.200, 3.200]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}><path d="M0 3C-2.200 1.400-2.300-1-.900-1.600-.300-1.800.300-1.800.900-1.600 2.300-1 2.200 1.400 0 3Z" fill="#e8577f" stroke="#a92f55" strokeWidth="0.35" /><path d="M-.700 .200h0M.600.500h0M0 1.500h0" stroke="#fff1d9" strokeWidth="0.500" strokeLinecap="round" /><path d="M-1.200-1.600 0-2.200 1.200-1.600 0-1.100Z" fill="#7fa56c" /></g>)}
        </g>
        <Hang id="bl" d={torsoDrape({ hem: 184 })} shape={bodicePath({ neck: "crew", hem: 184 })} c={c} cloth="poplin" top={0.1} />
        <Shadow a={trace("M107.500 160L105.400 183")} b={trace("M105.200 160L103 183")} c={c} o={0.4} n={2} /><Shadow a={trace("M134 158.600L135 182")} b={trace("M137 159L137.800 182")} c={c} o={0.5} n={2} />
        <Hang id="bi" d={torsoDrape({ hem: 184, grow: -0.6, top: 157 })} shape={bib} c={check} print={Print("gingham", { c, a, size: 0.62 })} top={0.08} />
        <Bust c={check} o={0.6} />
        <Hang id="bt" d={drape({ edges: [[[107.500, 159.600], [107.500, 163.200]], [[134, 158.200], [134.100, 161.800]]], sag: [[0, 1.900], [1, 1.900]], folds: 1 })} c={solid} top={0} line={0.7} /><Lace along={trace("M107.300 159.400C115 161.200 126 160.600 134.200 158")} depth={-2.600} pitch={2.700} c={WHITE} />
        <Band id="wb" y0={179.400} y1={184.600} c={solid} line={0.8} />
        <Buttons at={[[110.500, 162.300], [131.200, 161.200]]} r={1.250} c={WHITE} />
        <Collar id="co" c={c} lace={{ depth: 2.200, pitch: 2.500 }} />
        <Bow id="nb" x={120.800} y={147.600} s={0.36} c={solid} cloth="cotton" tails={1.300} droop={4} />
      </g>
    );
  },
  sleeves: ({ c, a }) => {
    const check = blend(c, a, 0.16), print = Print("gingham", { c, a, size: 0.62 });
    return (
      <g>
        {both((side, k) => <Puff key={k} id={`p${k}`} side={side} c={c} size={1.02} cuff={2.600} cuffTone={dusk(a, 0.12)} lace={{ c: WHITE, depth: 2.600, pitch: 2.500 }} seed={9} cloth="poplin" />)}
        {[["l", "M109.700 141C109 148 109.400 154 110.200 161", 1], ["r", "M131.800 138.200C132.800 146 132.600 153 131.600 160", -1]].map(([k, q, way]) => (
          <g key={k}>
            <Ruffle id={`f${k}`} along={way > 0 ? trace(q).map(([x, y]) => [x - 2, y]) : trace(q).map(([x, y]) => [x + 2, y]).reverse()} depth={(t) => 6.200 * Math.sin(Math.PI * lerp(0.2, 0.86, way > 0 ? 1 - t : t))} n={7} c={c} seed={5} trim={{ c: WHITE, depth: 1.400, pitch: 2.100 }} line={0.85} />
            <Hang id={`s${k}`} d={drape({ edges: [trace(q).map(([x, y]) => [x - 2.200, y]), trace(q).map(([x, y]) => [x + 2.200, y])], folds: 1 })} c={check} print={print} top={0} form={0.6} line={0.8} />
          </g>
        ))}
      </g>
    );
  },
};

// ---------------------------------------------------------------- the stage dress
// Sequins on the bodice, a sailor-cut satin collar with a star, a pleated skirt over tulle, long tails behind, loose cuffs on the arms.
const idolD = () => skirtDrape({ hem: 240, half: 42, bell: 0.55, sag: 6, folds: 13, seed: 4, deep: 2.4, over: 2.4, uneven: 0.12, from: [0, 0.06] });
const idol = {
  id: "idol", slot: "dress", name: "stage dress", colors: [["#fff0f6", "#e0609c"], ["#f6a9c7", "#5d3f78"], ["#fffafd", "#9a6cc8"], ["#2b2033", "#f27aa0"]],
  behind: ({ c, a }) => {
    const tail = (k) => (k ? drape({ edges: [[[120, 184], [126, 230], [138, 285], [150, 326]], [[136, 182], [164, 222], [182, 270], [190, 300]]], sag: [[0, 1], [1, 5]], folds: 4, seed: 3, deep: 3, over: 3 }) : drape({ edges: [[[104, 183], [76, 224], [58, 270], [51, 302]], [[121, 184], [113, 230], [101, 285], [90, 328]]], sag: [[0, 1], [1, 5]], folds: 4, seed: 6, deep: 3, over: 3 }));
    return <g>{[1, 0].map((k) => <g key={k}><Hang id={`t${k}`} d={tail(k)} c={a} cloth="satin" top={0.7} border={({ d, i }) => <path d={between(d.seen(i, 0.93, 3), d.seen(i, 0.96, 3))} fill={c} opacity="0.95" />} /><Sparkles at={k ? [[160, 262, 1.500], [172, 288, 1.200], [146, 292, 1.300]] : [[78, 262, 1.500], [66, 290, 1.200], [94, 296, 1.300]]} c={glow(a, 0.9)} /></g>)}<Bow id="bb" x={119} y={185} s={1.250} c={c} tails={0} droop={-6} line={0.8} edge={a} /></g>;
  },
  draw: ({ c, a }) => {
    const d = idolD(), gold = "#ecc98a", dark = isDark(c), net = dark ? blend(a, WHITE, 0.2) : blend(a, WHITE, 0.55);
    return (
      <g>
        <LegShade y={252} />
        <Ruffle id="n2" along={d.round(0.86, 20, 0.07, 0.93)} depth={19} n={17} c={dusk(net, 0.18)} seed={3} level={0.5} fan={0.1} sheer={0.12} stitch={false} />
        <Ruffle id="n1" along={d.round(0.84, 20, 0.05, 0.95)} depth={14} n={18} c={net} seed={6} level={0.5} fan={0.08} sheer={0.08} trim={{ c: dark ? glow(a, 0.5) : WHITE, depth: 2, pitch: 2.800 }} stitch={false} />
        <Hang id="sk" d={d} c={c} cloth="satin" gather={0} border={({ d: s, i }) => <g><path d={between(s.seen(i, 0.86, 4), s.seen(i, 0.93, 4))} fill={a} /><path d={through(s.seen(i, 0.81, 4))} stroke={gold} strokeWidth="0.700" fill="none" /></g>} />
        <Hang id="bo" d={torsoDrape({ hem: 186 })} shape={bodicePath({ neck: "v", hem: 186 })} c={dark ? blend(c, a, 0.25) : c} cloth="sequin" top={0.1} />
        <Bust c={c} />
        <Hang id="pn" d={torsoDrape({ hem: 186, grow: -2, top: 160 })} shape="M113.500 157.500L121 165 128.800 155.500C129.500 166 127.500 178 126.500 185.500L114 186.500C113.500 177 112.800 167 113.500 157.500Z" c={a} cloth="satin" top={0} />
        {[165.500, 171, 176.500].map((y, i) => <g key={y}><path d={`M${n2(113.600 + i * 0.1)} ${y}Q120.500 ${y + 3.400} ${n2(127.900 - i * 0.4)} ${y - 0.800}`} fill="none" stroke={threadOf(gold)} strokeWidth="1.300" strokeLinecap="round" /><path d={`M${n2(113.600 + i * 0.1)} ${y}Q120.500 ${y + 3.400} ${n2(127.900 - i * 0.4)} ${y - 0.800}`} fill="none" stroke={gold} strokeWidth="0.800" strokeDasharray="1.200 .400" /><Buttons at={[[113.600 + i * 0.1, y], [127.900 - i * 0.4, y - 0.800]]} r={1.050} c={gold} kind="pearl" /></g>)}
        {/* the collar: satin with two lines */}
        {[["M110.400 138.300C112 145.500 116.200 153.600 121 160.800L117.500 165.500C110 161 105.500 155 103.600 143.200Z", "l"], ["M131.400 135.900C129 144.600 124.600 153 121 160.800L125 164.800C132 159 137 152 138.200 140.200Z", "r"]].map(([q, k]) => <g key={k}><path d={q} transform="translate(.500 1.600)" fill={dusk(c, 1)} opacity="0.35" /><path d={q} fill={a} stroke={threadOf(a)} strokeWidth="0.8" strokeLinejoin="round" /><path d={k === "l" ? "M105.400 143.700C107.200 153 111.500 158.600 117.300 162.600" : "M136.400 141C135 151 131 157 125.200 161.800"} fill="none" stroke={isDark(a) ? gold : glow(a, 0.8)} strokeWidth="0.700" /><path d={k === "l" ? "M106.900 143C108.500 151.500 112.500 156.800 117.900 160.900" : "M134.800 140C133.500 149.500 129.800 155 124.500 160"} fill="none" stroke={isDark(a) ? gold : glow(a, 0.8)} strokeWidth="0.400" /></g>)}
        <Band id="wb" y0={181} y1={187} c={a} cloth="satin" line={0.85} /><path d={through(steps(8).map((t) => [lerp(104.300, 136, t), lerp(181.600, 180.600, t) + Math.sin(Math.PI * t) * 1.800]))} fill="none" stroke={gold} strokeWidth="0.700" />
        <Bow id="nb" x={121} y={161.500} s={0.62} c={dark ? a : c} tails={1.250} droop={4} edge={gold} /><Gem x={121} y={161.500} r={2.700} c={dark ? "#fff1d9" : blend(a, WHITE, 0.2)} gold={gold} shape="star" />
        <Gem x={120.200} y={184.800} r={2.200} c={blend(a, WHITE, 0.35)} gold={gold} />
        <Sparkles at={[[100, 206, 1.300], [138, 210, 1.500], [118, 224, 1.100], [87, 226, 1], [153, 228, 1.100], [106, 170, 0.9], [134, 168, 1]]} />
      </g>
    );
  },
  sleeves: ({ c, a }) => {
    const gold = "#ecc98a", dark = isDark(c), net = dark ? blend(a, WHITE, 0.2) : blend(a, WHITE, 0.55);
    return both((side, k) => { const left = side === "left"; return (
      <g key={k}>
        <Ruffle id={`t${k}`} along={roundArm(side, 0.2, 1.700)} depth={8.500} n={6} c={net} seed={4} fan={0.32} sheer={0.12} stitch={false} trim={{ c: dark ? glow(a, 0.5) : WHITE, depth: 1.800, pitch: 2.400 }} />
        <Cuff id={`a${k}`} side={side} t0={0.13} t1={0.215} grow={1.700} c={a} cloth="satin" /><path d={armAcross(side, 0.172, { grow: 1.700, bow: 1.300 })} fill="none" stroke={gold} strokeWidth="0.800" />
        <Bow id={`b${k}`} x={onArm(side).p([5.500, 13.500])[0]} y={onArm(side).p([5.500, 13.500])[1]} s={0.3} c={c} tails={1.500} turn={left ? 12 : -14} />
        <Ruffle id={`w${k}`} along={[...roundArm(side, 0.8, 1.700)].reverse()} depth={6.500} n={6} c={net} seed={6} fan={0.24} sheer={0.1} stitch={false} trim={{ c: dark ? glow(a, 0.5) : WHITE, depth: 1.600, pitch: 2.300 }} />
        <Cuff id={`c${k}`} side={side} t0={0.8} t1={0.97} grow={1.800} c={c} cloth="satin" /><path d={armAcross(side, 0.835, { grow: 1.800, bow: 1.300 }) + armAcross(side, 0.94, { grow: 1.800, bow: 1.300 })} fill="none" stroke={a} strokeWidth="1" />
      </g>
    ); });
  },
};

// ---------------------------------------------------------------- the court robe
// Silk in layers: a crossed collar with a woven border, a wide sash with a knotted cord and a jade ring, a pleated skirt under the open
// robe, sleeves that hang to her knees.
const courtSkirt = () => drape({ rows: [[186, 104, 136, 1.500], [214, 91, 149, 3], [290, 77, 166, 5], [364, 64, 180, 7]], folds: 15, seed: 5, deep: 2.200, over: 2.400, uneven: 0.2, from: [0, 0.08], tilt: -1 });
const courtSide = (k) => (k ? drape({ edges: [[[128, 185], [138, 240], [150, 300], [158, 352]], [[136.400, 183], [159, 230], [176, 292], [187, 349]]], sag: [[0, 0.6], [1, 3.600]], folds: 4, seed: 8, deep: 2.400, over: 2.600 }) : drape({ edges: [[[104, 184], [82, 232], [65, 292], [55, 351]], [[112, 185.500], [102, 240], [92, 300], [84.500, 356]]], sag: [[0, 0.6], [1, 3.600]], folds: 4, seed: 4, deep: 2.400, over: 2.600 }));
const court = {
  id: "court", slot: "dress", wide: true, name: "court robe", colors: [["#7b2d5b", "#e8c27f"], ["#2f3e66", "#e8c27f"], ["#f3e6ff", "#b38ad9"], ["#b7334f", "#f3dfae"]],
  behind: ({ c }) => <path d="M104 190C84 230 62 296 52 350 80 364 160 364 190 348 180 292 158 226 136 188Z" fill={dusk(c, 0.9)} stroke={threadOf(c)} strokeWidth="1" />,
  draw: ({ c, a, covered }) => {
    const d = courtSkirt(), silk = isDark(c) || !isPale(c) ? blend(c, "#fff4ee", isPale(c) ? 0 : 0.82) : blend(a, WHITE, 0.62), gold = isPale(c) ? a : a;
    return (
      <g>
        {!covered && both((side, k) => <WideBack key={k} id={`w${k}`} side={side} c={a} lining={silk} deep={0.9} />)}
        <LegShade y={360} long={8} />
        <Hang id="sk" d={d} c={silk} cloth="satin" shine={0.5} gather={12} border={({ d: s, i }) => <g><path d={between(s.seen(i, 0.925, 3), s.seen(i, 0.97, 3))} fill={c} opacity="0.92" /><path d={through(s.seen(i, 0.91, 3)) + through(s.seen(i, 0.948, 3))} fill="none" stroke={gold} strokeWidth="0.700" /></g>} />
        <Vine along={d.round(0.8, 24, 0.2, 0.8)} c={blend(c, silk, 0.45)} size={1.200} every={9} seed={3} />
        {[1, 0].map((k) => {
          const w = courtSide(k), edge = k ? steps(8, 1, 0).map((v) => w.left(v)) : steps(8, 0, 1).map((v) => w.right(v)), wide = k ? 6 : -6;
          return (
            <g key={k}>
              <Shadow a={edge} b={edge.map(([x, y]) => [x + (k ? -7 : 8), y + 3])} c={silk} o={0.5} t={1} />
              <Hang id={`r${k}`} d={w} c={c} cloth="satin" shine={0.35} border={({ d: s, i }) => <path d={between(s.seen(i, 0.955, 3), s.seen(i, 1, 3))} fill={a} />} />
              <Vine along={w.round(0.86, 12, 0.08, 0.92)} c={gold} size={1.150} every={8} seed={k + 2} /><Vine along={w.round(0.7, 10, 0.2, 0.8)} c={gold} size={0.8} every={8} seed={k + 6} o={0.7} />
              <path d={between(edge, beside(edge, k ? Math.abs(wide) : Math.abs(wide)))} fill={a} stroke={threadOf(a)} strokeWidth="0.55" />
              <Vine along={beside(edge, 3)} c={isPale(c) ? WHITE : c} size={0.72} every={8} seed={k + 9} />
            </g>
          );
        })}
        <Hang id="bo" d={torsoDrape({ hem: 186 })} shape={bodicePath({ neck: "v", hem: 186 })} c={c} cloth="satin" shine={0.4} top={0.1} /><Bust c={c} o={0.7} loose={0.5} />
        {/* the crossed collar: two thin inner ones, then the woven border, the right one on top */}
        {[["M109.400 139C111.500 148 117 157 126.500 170", -1], ["M132.400 136.400C130.500 146 123 157 112.500 171.500", 1]].map(([q, way], n) => { const line = trace(q, 12), side = (x) => beside(line, x * -way); return <g key={n}><path d={between(side(-3.200), side(0))} fill={WHITE} stroke={threadOf(WHITE)} strokeWidth="0.45" /><path d={between(side(-1.700), side(0))} fill={blend(c, WHITE, 0.5)} stroke={threadOf(c)} strokeWidth="0.35" /><path d={between(side(4.900), side(7))} fill={dusk(c, 0.9)} opacity="0.4" /><path d={between(side(0), side(5.400))} fill={a} stroke={threadOf(a)} strokeWidth="0.6" /><path d={through(side(0.9)) + through(side(4.500))} fill="none" stroke={dusk(a, 0.6)} strokeWidth="0.3" /><Vine along={side(2.700)} c={isPale(c) ? WHITE : c} size={0.62} every={7} seed={n + 3} /></g>; })}
        {/* the sash */}
        <Hang id="sa" d={drape({ rows: [[169.500, 102.800, 137.400, 2], [180, 104, 136.200, 2.400], [189.500, 101, 138.600, 3]], folds: 1, tilt: -0.6, tiltTop: -2 })} c={blend(c, a, isPale(c) ? 0.6 : 0.18)} cloth="satin" top={0.15} line={0.9} />
        {[172.200, 187.200].map((y, i) => <path key={y} d={between(steps(6).map((t) => [lerp(i ? 101.600 : 103, i ? 138.200 : 137.200, t), y + Math.sin(Math.PI * t) * 2.300 - t * 1]), steps(6).map((t) => [lerp(i ? 101.600 : 103, i ? 138.200 : 137.200, t), y + 1.800 + Math.sin(Math.PI * t) * 2.300 - t * 1]))} fill={a} stroke={threadOf(a)} strokeWidth="0.35" />)}
        <Vine along={steps(10).map((t) => [lerp(105, 135, t), 180.500 + Math.sin(Math.PI * t) * 2.400 - t])} c={a} size={0.8} every={7} seed={2} />
        {/* the cord and the jade ring */}
        <g fill="none" strokeLinecap="round">{[[2, threadOf(a)], [1.200, a]].map(([w, q]) => <path key={w} d="M103 182.500C112 186.500 128 186 137 181M121 185.500C115 180 112 190 121 187 130 190 127 180 121 185.500M121 187C120 200 123 214 121.500 226M120 187C116 198 114 206 113.500 214" stroke={q} strokeWidth={w} />)}<path d="M103 182.500C112 186.500 128 186 137 181M121 187C120 200 123 214 121.500 226" stroke={dusk(a, 0.7)} strokeWidth="0.4" strokeDasharray=".800 1" /></g>
        <circle cx="121.500" cy="230.500" r="3.900" fill="none" stroke="#4d8a72" strokeWidth="3" /><circle cx="121.500" cy="230.500" r="3.900" fill="none" stroke="#a9dcc0" strokeWidth="2.200" /><path d="M118.600 228.500A3.900 3.900 0 0 1 121.500 226.700" fill="none" stroke="#fff" strokeWidth="0.800" strokeLinecap="round" />
        {[[121.600, 235, 15], [113.500, 214.500, 12]].map(([x, y, h]) => <g key={x}><path d={`M${x - 1.400} ${y}H${x + 1.400}L${x + 2.200} ${y + h}Q${x} ${y + h + 1.200} ${x - 2.200} ${y + h}Z`} fill={isPale(c) ? a : blend(c, "#ffffff", 0.18)} stroke={threadOf(c)} strokeWidth="0.45" /><path d={[-1, 0, 1].map((k) => `M${x + k * 0.6} ${y + 1.500}L${x + k * 1.100} ${y + h}`).join("")} stroke={threadOf(c)} strokeWidth="0.35" /><rect x={x - 1.700} y={y - 1} width="3.400" height="2.200" rx="1" fill={a} stroke={threadOf(a)} strokeWidth="0.4" /></g>)}
      </g>
    );
  },
  sleeves: ({ c, a }) => both((side, k) => <Wide key={k} id={`s${k}`} side={side} c={c} a={a} cloth="satin" deep={0.9} trim={5} lining={isPale(c) ? blend(a, WHITE, 0.62) : blend(c, "#fff4ee", 0.82)} vine={isPale(c) ? WHITE : c} />),
};

export const DRESSES = [frilldress, sundress, lolita, gothic, tutu, gown, pinafore, apron, idol, court];
