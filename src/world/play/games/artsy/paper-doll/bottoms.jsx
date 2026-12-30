import { Band, Bow, Button, Buttons, Hang, Inside, Lace, LegShade, Print, Round, Ruffle, Shadow, Sparkles, Stitch, Vine, between, blend, chance, clamp, drape, dusk, glow, isDark, isPale, legDrape, lerp, p2, pen, skirtDrape, steps, threadOf, through, trace } from "./cut.jsx";

// Skirts, trousers, shorts. Every skirt has a back and an inside; a waistband sits at her waist, tilted a little like her hips.
const WHITE = "#fffafd";
const piece = (id, name, colors, parts) => ({ id, slot: "bottom", name, colors, ...parts });
const both = (draw) => ["right", "left"].map((side) => <g key={side}>{draw(side, side[0])}</g>);
const Waist = ({ c, y0 = 178.600, y1 = 184, children, ...rest }) => <Band id="wb" y0={y0} y1={y1} grow={0.9} c={c} line={0.85} {...rest}>{children}</Band>;
const Tucks = (at, c, w = 0.4) => ({ d, i }) => at.map((v) => <g key={v}><path d={through(d.seen(i, v, 4))} fill="none" stroke={threadOf(c)} strokeWidth={w} strokeOpacity="0.7" /><path d={through(d.seen(i, v + 0.012, 4))} fill="none" stroke={glow(c, isDark(c) ? 0.4 : 0.7)} strokeWidth="0.7" strokeOpacity="0.8" /></g>);
/** Stripes round a hem: [[v0, v1, colour], …]. */
const Rings = (list) => ({ d, i }) => list.map(([a, b, c]) => <path key={a} d={between(d.seen(i, a, 4), d.seen(i, b, 4))} fill={c} />);

const pleatD = () => skirtDrape({ hem: 238, half: 37, bell: 0.52, sag: 5.500, folds: 13, seed: 4, deep: 2.800, over: 2.800, uneven: 0.1, from: [0, 0.05], bend: 1.2 });
const pleats = piece("pleats", "pleated mini", [["#9a6cc8", "#fffafd"], ["#3b2a4a", "#f6a9c7"], ["#e8577f", "#fff1d9"], ["#5b6fb8", "#fffafd"], ["#fffafd", "#c9b1ee"]], {
  behind: ({ c }) => <Inside id="in" d={pleatD()} c={c} up={-1} />,
  draw: ({ c, a }) => <g><LegShade y={243} /><Hang id="sk" d={pleatD()} c={c} border={Rings([[0.84, 0.88, a], [0.91, 0.93, a]])} /><Waist c={c}>{() => <Buttons at={[[110.500, 182.400], [115.500, 182.800]]} r={1.150} c={isDark(c) ? a : "#e2bd78"} />}</Waist></g>,
});
const plaidD = () => skirtDrape({ hem: 243, half: 38, bell: 0.55, sag: 5.500, folds: 9, seed: 8, deep: 3, over: 3.200, uneven: 0.2, from: [0, 0.06], bend: 1.2 });
const plaid = piece("plaid", "plaid skirt", [["#b7334f", "#2f3e66"], ["#c9b1ee", "#5d3f78"], ["#e6cdb0", "#8a5a44"], ["#2f3e66", "#e8577f"]], { pattern: true,
  behind: ({ c }) => <Inside id="in" d={plaidD()} c={c} up={-1} />,
  draw: ({ c, a }) => {
    const leather = isDark(a) || a === "#8a5a44" ? "#5a3a2e" : "#3b2a3a";
    return (
      <g>
        <LegShade y={248} /><Hang id="sk" d={plaidD()} c={c} cloth="cotton" print={Print("plaid", { c, a, size: 0.86 })} stitch={0.03} />
        {/* a belt with a buckle, a chain and a heart on it */}
        <Band id="wb" y0={179} y1={183.800} grow={1.100} c={leather} cloth="leather" line={0.8} />
        <g fill="none" stroke={threadOf("#e2bd78")} strokeWidth="2"><rect x="115.500" y="178.900" width="9.400" height="7.600" rx="1.500" /></g><rect x="115.500" y="178.900" width="9.400" height="7.600" rx="1.500" fill="none" stroke="#e2bd78" strokeWidth="1.200" /><path d="M116 182.800H123.500" stroke="#f3dfae" strokeWidth="0.900" strokeLinecap="round" /><path d="M108.500 182h0M129.500 182h0M132.500 181.500h0" stroke="#e2bd78" strokeWidth="0.900" strokeLinecap="round" />
        <path d="M125.500 185C127 194.500 134.500 196.500 137.600 188" fill="none" stroke={threadOf("#e2bd78")} strokeWidth="1.500" strokeDasharray="1.600 .700" /><path d="M125.500 185C127 194.500 134.500 196.500 137.600 188" fill="none" stroke="#f0d49a" strokeWidth="0.800" strokeDasharray="1.600 .700" />
        <path d="M134.500 197.500C131.800 195.600 131.600 194 132.500 193.200 133.300 192.500 134.300 193 134.500 193.900 134.800 193 135.800 192.500 136.600 193.200 137.400 194 137.200 195.600 134.500 197.500Z" fill="#f0d49a" stroke={threadOf("#e2bd78")} strokeWidth="0.4" />
      </g>
    );
  },
});
const tierD = () => skirtDrape({ hem: 214, half: 32, bell: 0.7, sag: 4.500, folds: 6, seed: 3, deep: 1.500, over: 2 });
const tiers = piece("tiers", "frill skirt", [["#f6a9c7", "#fffafd"], ["#c9b1ee", "#fffafd"], ["#fff1d9", "#f6a9c7"]], {
  behind: ({ c }) => <Inside id="in" d={skirtDrape({ hem: 243, half: 40, bell: 0.7, sag: 5 })} c={c} up={0} />,
  draw: ({ c, a }) => {
    const d = skirtDrape({ hem: 243, half: 39, bell: 0.75, sag: 5.500, folds: 1 }), t = tierD(), lace = isPale(a) ? a : WHITE;
    return (
      <g>
        <LegShade y={247} />
        <path d={d.whole()} fill={dusk(c, 0.8)} stroke={threadOf(c)} strokeWidth="0.9" />
        <Ruffle id="t3" along={d.round(0.72, 20)} depth={16.500} n={15} c={c} seed={3} level={0.5} fan={0.04} trim={{ c: lace, depth: 2.600, pitch: 2.900 }} />
        <Ruffle id="t2" along={d.round(0.44, 18)} depth={16.500} n={13} c={blend(c, WHITE, 0.22)} seed={6} level={0.5} fan={0.04} trim={{ c: lace, depth: 2.600, pitch: 2.900 }} />
        <Ruffle id="t1" along={d.round(0.12, 16)} depth={18} n={11} c={c} seed={9} level={0.5} fan={0.06} trim={{ c: lace, depth: 2.600, pitch: 2.900 }} />
        <Waist c={isPale(a) ? dusk(c, 0.18) : a} cloth="satin" /><Bow id="bw" x={114.500} y={183.800} s={0.46} c={isPale(a) ? dusk(c, 0.18) : a} tails={2} droop={6} turn={-4} />
      </g>
    );
  },
});
const alineD = () => skirtDrape({ hem: 290, half: 37, bell: 0.5, sag: 5, folds: [[0.12, 0.45, 1.600], [0.3, 0.3, 1.800], [0.71, 0.3, 1.800], [0.88, 0.45, 1.600]], over: 2.600, deep: 1.800 });
const aline = piece("aline", "button midi", [["#8a5a44", "#f3dfae"], ["#c9b1ee", "#fffafd"], ["#5b6fb8", "#fff1d9"], ["#f3dfae", "#8a5a44"]], {
  behind: ({ c }) => <Inside id="in" d={alineD()} c={c} up={-1} />,
  draw: ({ c, a }) => {
    const d = alineD(), seam = isDark(c) ? glow(c, 0.45) : threadOf(c), line = (u, v0, v1) => steps(5, v0, v1).map((v) => d.flat(u, v));
    return (
      <g>
        <LegShade y={295} />
        <Hang id="sk" d={d} c={c} cloth="wool" stitch={[0.03, 0.045]} stitchTone={seam} />
        <path d={between(line(0.5, 0, 1).map(([x, y]) => [x + 3, y]), line(0.5, 0, 1).map(([x, y]) => [x + 5, y]))} fill={dusk(c, 0.9)} opacity="0.3" /><path d={through(line(0.5, 0, 1).map(([x, y]) => [x + 3, y]))} fill="none" stroke={threadOf(c)} strokeWidth="0.700" />
        <Stitch d={line(0.5, 0, 0.99).map(([x, y]) => [x + 2.100, y])} c={seam} w={0.38} /><Stitch d={line(0.5, 0, 0.99).map(([x, y]) => [x - 3, y])} c={seam} w={0.38} />
        <Buttons at={[0.08, 0.23, 0.38, 0.53, 0.68, 0.83].map((v) => d.flat(0.497, v))} r={1.900} c={a} />
        {[0, 1].map((k) => <g key={k}><path d={k ? "M143.500 206C142 211.500 138 214.500 132 214.500" : "M93.500 208C95.500 213 100.500 215.500 107 215.500"} fill="none" stroke={threadOf(c)} strokeWidth="0.700" strokeLinecap="round" /><Stitch d={k ? "M143.300 209.200C141.500 214 137.500 216 132 216" : "M94 211C96.200 215 101 217 107 217"} c={seam} w={0.38} /></g>)}
        <Waist c={c} cloth="wool">{() => <g><Button x={120.200} y={183} r={1.600} c={a} />{[107, 132.500].map((x) => <rect key={x} x={x} y={x < 120 ? 178.900 : 178.200} width="1.900" height="6.600" fill={c} stroke={threadOf(c)} strokeWidth="0.4" />)}</g>}</Waist>
      </g>
    );
  },
});
const maxiTop = () => skirtDrape({ hem: 286, half: 41, bell: 0.56, sag: 5, folds: 8, seed: 5, deep: 1.800, over: 2.400, from: [0.05, 0.4], swing: -1 });
const maxiLow = () => drape({ rows: [[281, 78.500, 159.500, 5], [310, 70, 170, 6], [348, 63, 180, 7]], folds: 12, seed: 6, deep: 2.600, over: 3.200, tilt: -1, tiltTop: -1, from: [0.02, 0.3], bend: 1.1 });
const maxi = piece("maxi", "flower maxi", [["#fffafd", "#f59ab9"], ["#e9dcff", "#9a6cc8"], ["#fff1d9", "#e8577f"], ["#3b2a4a", "#f6a9c7"]], {
  behind: ({ c }) => <Inside id="in" d={maxiLow()} c={c} up={-1} from={0} />,
  draw: ({ c, a }) => {
    const print = Print("floral", { c, a, size: 1.120 }), top = maxiTop(), low = maxiLow();
    return (
      <g>
        <LegShade y={352} long={8} />
        <Hang id="lo" d={low} c={c} print={print} gather={26} top={0.45} stitch={0.05} />
        <Shadow a={top.round(1, 12)} b={top.round(1, 12).map(([x, y]) => [x, y + 6])} c={c} o={0.4} />
        <Hang id="to" d={top} c={c} print={print} gather={16} />
        <Lace along={top.round(0.99, 24)} depth={4} pitch={4} c={isDark(c) ? blend(c, a, 0.4) : WHITE} />
        <Waist c={isDark(c) ? a : dusk(a, 0.05)} cloth="cotton" /><Bow id="bw" x={126.500} y={183.400} s={0.4} c={isDark(c) ? a : dusk(a, 0.05)} cloth="cotton" tails={2.600} droop={5} turn={4} />
      </g>
    );
  },
});
const bubble = piece("bubble", "bubble skirt", [["#ffd1e3", "#e8577f"], ["#e3d4ff", "#9a6cc8"], ["#fffafd", "#f6a9c7"]], {
  behind: ({ c }) => <path d="M88 226C96 240 144 241 154 224L140 216H98Z" fill={dusk(c, 1)} stroke={threadOf(c)} strokeWidth="0.8" />,
  draw: ({ c, a }) => {
    const d = drape({ rows: [[181.400, 104, 135.700, 1.600], [190, 93, 147, 2.600], [205, 82.500, 158.500, 4], [220, 82, 158, 5], [231, 91, 149, 5.500], [235, 97, 143.500, 5]], folds: 9, seed: 5, deep: 2, over: 2.600, from: [0, 0.25], bend: 0.9, curvy: true }), next = chance(17);
    return (
      <g>
        <LegShade y={238} /><Hang id="sk" d={d} c={c} cloth="satin" gather={20} gatherEnd={22} shine={1.100} />
        <path d={steps(9, 0.06, 0.94).map((u) => { const l = lerp(0.62, 0.8, next()), w = u + (next() - 0.5) * 0.05; return pen([d.flat(w, 1), d.flat(w * 1.03 - 0.015, lerp(1, l, 0.5)), d.flat(w * 1.08 - 0.04, l)], 1.900, 0.8, 0, 0.3); }).join("")} fill={dusk(c, 0.75)} opacity="0.4" />
        <Band id="hb" y0={233.500} y1={237.500} grow={(y) => 1.600} sag={5} c={a} cloth="satin" line={0.8} />
        <Waist c={a} cloth="satin" /><Bow id="bw" x={138} y={203} s={0.72} c={a} tails={1.300} droop={6} turn={8} />
      </g>
    );
  },
});
const tulleD = (hem, half, folds, seed) => skirtDrape({ hem, half, bell: 0.75, sag: 6, folds, seed, deep: 2.200, over: 3.400, from: [0.02, 0.3] });
const tulle = piece("tulle", "tulle skirt", [["#ffd1e3", "#ffe8f1"], ["#e3d4ff", "#f3ebff"], ["#d8f3ea", "#effaf6"], ["#3b2a4a", "#6b5a7a"]], {
  behind: ({ c, a }) => <g opacity="0.85"><Inside id="in" d={tulleD(266, 50, 9, 3)} c={a} tone={0.4} up={-2} /></g>,
  draw: ({ c, a }) => {
    const layers = [[266, 50, 11, 5, a, 0.52], [262, 47, 9, 8, c, 0.6], [255, 44, 10, 12, a, 0.66]], dots = [];
    const next = chance(23), top = tulleD(255, 44, 10, 12);
    for (let i = 0; i < 26; i++) { const [x, y] = top.spot(0.06 + next() * 0.88, 0.25 + next() * 0.68); dots.push([x, y, 0.7 + next() * 0.8]); }
    return (
      <g>
        <LegShade y={262} o={0.3} />
        <Hang id="un" d={skirtDrape({ hem: 232, half: 33, bell: 0.6, folds: 5, seed: 2 })} c={dusk(c, 0.14)} cloth="satin" gather={8} />
        {layers.map(([hem, half, folds, seed, q, sheer], i) => <Hang key={hem} id={`t${i}`} d={tulleD(hem, half, folds, seed)} c={q} cloth="tulle" sheer={sheer} gather={i === 2 ? 26 : 0} line={0.8} form={0.6} top={0.5} border={i === 2 ? ({ d, i: k }) => <path d={through(d.seen(k, 0.97, 4))} fill="none" stroke={isDark(c) ? glow(a, 0.4) : dusk(c, 0.18)} strokeWidth="1.300" /> : undefined} />)}
        <path d={dots.map(([x, y]) => `M${p2(x, y)}h0`).join("")} stroke={isDark(c) ? glow(a, 0.7) : WHITE} strokeWidth="2" strokeLinecap="round" opacity="0.9" /><Sparkles at={dots.filter((_, i) => i % 5 === 0).map(([x, y]) => [x + 3, y - 2, 1.200])} c={isDark(c) ? "#f3dfae" : "#fff"} />
        <Waist c={isDark(c) ? a : dusk(c, 0.2)} cloth="satin" /><Bow id="bw" x={120} y={183.600} s={0.5} c={isDark(c) ? a : dusk(c, 0.2)} tails={2.300} droop={4} />
      </g>
    );
  },
});
const lmD = () => skirtDrape({ hem: 278, half: 34, bell: 0.4, hug: 0.18, sag: 5, folds: 6, seed: 9, deep: 1.700, over: 2.200, from: [0.3, 0.6] });
const lacemidi = piece("lacemidi", "lace midi", [["#fffafd", "#f6e8f0"], ["#3b2a4a", "#6b5a7a"], ["#f6c1d8", "#fff0f5"]], {
  behind: ({ c }) => <Inside id="in" d={lmD()} c={c} up={-1} />,
  draw: ({ c, a }) => {
    const d = lmD(), lace = isDark(c) ? blend(c, a, 0.75) : isPale(c) ? WHITE : a, base = isPale(c) ? dusk(a, 0.16) : c;
    return (
      <g>
        <LegShade y={283} />
        <Ruffle id="hr" along={d.round(0.96, 18)} depth={13} n={14} c={lace} seed={4} level={0.5} fan={0.1} cloth="chiffon" sheer={0.12} trim={{ c: lace, depth: 3.200, pitch: 3.400 }} />
        <Hang id="sk" d={d} c={base} cloth="satin" shine={0.5} />
        {[0.93, 0.76, 0.59, 0.42, 0.25].map((v, i) => <g key={v}><Lace along={d.round(v, 20)} depth={7.500} pitch={5.400} c={lace} /><Vine along={d.round(v - 0.045, 20, 0.04, 0.96)} c={lace} size={0.95} every={6.500} seed={i + 3} /></g>)}
        <Waist c={isDark(c) ? a : dusk(base, 0.12)} cloth="satin" /><Bow id="bw" x={112.500} y={183.500} s={0.36} c={isDark(c) ? a : dusk(base, 0.12)} tails={1.600} turn={-4} />
      </g>
    );
  },
});

/** Both legs of a pair of trousers, the right one a little behind. draw(side, d): what's on a leg. */
const Trousers = ({ hem, grow, sag = 2, folds = 1, children, c, inner, ...cloth }) => (
  <g>
    {both((side, k) => { const d = legDrape(side, { hem, grow, sag, folds }); return <g><Hang id={`l${k}`} d={d} c={c} top={0.1} form={0.45} {...cloth} inner={(q) => <g><Round d={q} c={c} o={0.8} />{inner?.(q)}</g>} />{children?.(side, d, k)}</g>; })}
    <path d="M120.200 186C120.600 196 121 206 120.300 216.500" fill="none" stroke={threadOf(c)} strokeWidth="0.700" /><path d={["M119.800 213C115 211 109 210.500 104 212.500", "M120.600 213C125.500 210 131.500 208.500 136.500 209.500", "M119.600 217.500C115.500 217.500 111.500 218.500 108.500 220.500", "M121 217.500C125 216.500 129 216.500 132 218"].map((q) => pen(trace(q), 0.7, 1, 0, 0.1)).join("")} fill={threadOf(c)} opacity="0.6" />
  </g>
);
const GOLD = "#c98f4e";
const jeans = piece("jeans", "soft jeans", [["#8fb3e8", "#fffafd"], ["#5b6fb8", "#f3dfae"], ["#c9b1ee", "#fffafd"], ["#fff1d9", "#d9a88f"]], {
  draw: ({ c, a }) => {
    const thread = isPale(a) ? "#f0c48a" : a, grow = (y) => lerp(1.300, 2.800, clamp((y - 220) / 110));
    return (
      <g>
        <LegShade y={344} long={9} />
        <Trousers hem={334} grow={grow} c={c} cloth="denim">
          {(side, d, k) => { const left = side === "left", side1 = (u, v0, v1) => steps(5, v0, v1).map((v) => d.flat(u, v)); return (
            <g>
              <path d={between(side1(0.3, 0.2, 0.55), side1(0.62, 0.22, 0.55))} fill={glow(c, 0.9)} opacity="0.22" />
              <Stitch d={side1(left ? 0.1 : 0.9, 0.17, 0.99)} c={thread} w={0.42} /><Stitch d={side1(left ? 0.93 : 0.07, 0.26, 0.99)} c={thread} w={0.36} o={0.7} />
              {[0.5, 0.66, 0.9].map((v, i) => <path key={v} d={pen([d.flat(left ? 0.98 : 0.02, v), d.flat(0.5, v + 0.014), d.flat(left ? 0.25 : 0.75, v - 0.004 * i)], 0.7, 1, 0, 0.1)} fill={threadOf(c)} opacity="0.55" />)}
              {/* turned up, one sees the pale inside */}
              <Hang id={`u${k}`} d={legDrape(side, { top: 330.500, hem: 345, grow: 4.300, sag: 2.200 })} c={blend(c, WHITE, isPale(c) ? 0.3 : 0.62)} cloth="denim" top={0} line={0.9} stitch={0.2} stitchTone={thread} />
              {!left && <g><path d="M126.500 277.500C129 275 133.500 275.500 136 278 134 281.500 129 282.500 126.500 277.500Z" fill={blend(c, WHITE, 0.6)} stroke={threadOf(c)} strokeWidth="0.4" /><path d="M127.500 277.700H135M128.200 279.400H134.200" stroke={WHITE} strokeWidth="0.700" /></g>}
            </g>
          ); }}
        </Trousers>
        {[["M96.200 199C101 201 105 197 106.200 185", "M97.400 200.700C102.500 202.200 106.600 198 107.800 185.200"], ["M139.600 193.500C137 196 134.300 193 133.600 183.500", "M139.800 196C136.500 198.800 132.700 195 132 183.800"]].map(([p, q]) => <g key={p}><path d={p} fill="none" stroke={threadOf(c)} strokeWidth="0.800" /><Stitch d={q} c={thread} w={0.4} /></g>)}
        <Stitch d="M122.200 185.500C122.800 195 124 203 120.600 210.500" c={thread} w={0.42} /><path d="M97.300 200h0M105.700 187h0M138.600 194.800h0M133.900 185.500h0" stroke={GOLD} strokeWidth="1.300" strokeLinecap="round" />
        <Waist c={c} cloth="denim" y0={178.400} y1={184.600}>{(d) => <g><Stitch d={d.round(0.18, 10)} c={thread} w={0.36} /><Stitch d={d.round(0.84, 10)} c={thread} w={0.36} />{[107, 113.500, 127.500, 132.700].map((x) => <rect key={x} x={x} y={x < 120 ? 178.700 : 178.200} width="1.900" height="7.200" rx="0.400" fill={c} stroke={threadOf(c)} strokeWidth="0.4" />)}<Button x={120.300} y={183} r={1.650} c={GOLD} kind="pearl" /></g>}</Waist>
      </g>
    );
  },
});
const wideleg = piece("wideleg", "wide trousers", [["#fff1d9", "#8a5a44"], ["#3b2a4a", "#c9b1ee"], ["#c9b1ee", "#5d3f78"], ["#d8f3ea", "#3f8a78"]], {
  behind: ({ c }) => <path d="M97 352C104 357 142 357 150 351L146 338H100Z" fill={dusk(c, 1)} />,
  draw: ({ c, a }) => (
    <g>
      <LegShade y={350} long={7} />
      <Trousers hem={355} grow={(y) => lerp(2, 10.500, clamp((y - 206) / 140) ** 0.8)} sag={2.600} folds={3} c={c} cloth="poplin">
        {(side, d) => <g><path d={pen(steps(5, 0.05, 1).map((v) => d.flat(0.46, v)), 0.8, 0.5, 1, 0.8)} fill={threadOf(c)} opacity="0.85" /><path d={between(steps(5, 0.05, 1).map((v) => d.flat(0.46, v)), steps(5, 0.05, 1).map((v) => d.flat(0.56, v)))} fill={dusk(c, 0.7)} opacity="0.22" /></g>}
      </Trousers>
      {["M110.500 185C110 190 109.500 195 109.800 200", "M114.500 185.300C114 189 113.800 193 114 197", "M130.500 183.700C131 189 131.500 194 131.200 198.500", "M126.500 184C127 188 127.200 192 127 195.500"].map((q) => <path key={q} d={pen(trace(q), 0.8, 1, 0, 0.1)} fill={threadOf(c)} opacity="0.75" />)}
      <path d="M103.800 188.500C102 194.500 99.500 200 96.600 204.500M135.600 187C136.800 192.500 138.400 197.500 140.600 202" fill="none" stroke={threadOf(c)} strokeWidth="0.700" />
      <Band id="wb" y0={174.500} y1={184.400} grow={0.9} c={c} cloth="poplin" line={0.85} /><Buttons at={[[116, 179], [116, 182.600], [125, 178.800], [125, 182.400]]} r={1.050} c={a} />
      <Band id="sa" y0={184.200} y1={187.300} grow={1.100} c={a} cloth="satin" line={0.75} /><Bow id="bw" x={127.500} y={185.900} s={0.34} c={a} tails={2.900} droop={5} turn={5} />
    </g>
  ),
});
const shorts = piece("shorts", "frill shorts", [["#8fb3e8", "#fffafd"], ["#f6a9c7", "#fffafd"], ["#fff1d9", "#c9b1ee"], ["#3b2a4a", "#f6a9c7"]], {
  draw: ({ c, a }) => (
    <g>
      <LegShade y={238} />
      {both((side, k) => { const d = legDrape(side, { hem: 230, grow: (y) => lerp(1.500, 4, clamp((y - 205) / 22)), sag: 2.200, folds: 3 }), left = side === "left"; return (
        <g>
          <Ruffle id={`r${k}`} along={d.round(0.96, 10)} depth={8} n={7} c={a} seed={4} level={0.6} fan={0.06} trim={{ c: isPale(a) ? a : blend(a, WHITE, 0.6), depth: 2, pitch: 2.500 }} />
          <Hang id={`l${k}`} d={d} c={c} cloth="denim" top={0.1} form={0.5} stitch={0.05} stitchTone={isDark(c) ? a : glow(c, 0.9)} />
          <path d={left ? "M96.500 196C102 199.500 105.800 195 106.500 185.500" : "M138.900 191.500C136.500 194 134 191.500 133.400 184"} fill="none" stroke={threadOf(c)} strokeWidth="0.800" /><Stitch d={left ? "M97.800 198C103.200 200.500 107.200 196 108 186" : "M139.200 194C135.800 196 132.500 192.500 131.900 184.300"} c={isDark(c) ? a : glow(c, 0.9)} w={0.4} />
        </g>
      ); })}
      <path d="M120.200 186C120.600 196 121 206 120.300 216.500" fill="none" stroke={threadOf(c)} strokeWidth="0.700" />
      {[[113.800, 191], [113.600, 198], [126.800, 190.500], [127, 197.500]].map(([x, y]) => <Button key={y + x} x={x} y={y} r={1.400} c={isDark(c) ? a : "#e2bd78"} />)}<path d="M116.600 185.500V203M123.900 185V202.500" stroke={threadOf(c)} strokeWidth="0.500" />
      <Waist c={c} cloth="denim" /><Bow id="bw" x={120.200} y={182.600} s={0.44} c={isPale(a) ? a : a} tails={1.500} droop={5} />
    </g>
  ),
});
const pjpants = piece("pjpants", "pyjama pants", [["#e3d4ff", "#fffafd"], ["#ffd1e3", "#fffafd"], ["#d8f3ea", "#fffafd"]], {
  draw: ({ c, a }) => (
    <g>
      <LegShade y={348} long={7} />
      <Trousers hem={347} grow={(y) => lerp(1.800, 5.200, clamp((y - 206) / 120))} sag={2.400} folds={2} c={c} print={Print("cloud", { c, a, size: 0.86 })}>
        {(side, d, k) => <g><Hang id={`u${k}`} d={legDrape(side, { top: 338, hem: 348.500, grow: 5.600, sag: 2.400 })} c={a} top={0.05} line={0.85} /><path d={through(legDrape(side, { top: 338, hem: 348.500, grow: 5.600, sag: 2.400 }).round(0.12, 8))} fill="none" stroke={dusk(c, 0.32)} strokeWidth="0.900" /></g>}
      </Trousers>
      <Waist c={c} gather={16} y0={178} y1={184.600} /><Bow id="bw" x={120.300} y={184} s={0.34} c={a} cloth="cotton" tails={2.900} droop={6} />
    </g>
  ),
});
export const BOTTOMS = [pleats, plaid, tiers, aline, maxi, bubble, tulle, lacemidi, jeans, wideleg, shorts, pjpants];
