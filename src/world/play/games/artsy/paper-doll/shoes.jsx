import { legAt, sockPath } from "./shape.js";
import { Bow, Button, Gem, Hang, Knit, Lace, Round, Ruffle, Stitch, Vine, Weave, between, blend, beside, chance, clamp, drape, dusk, evenly, glow, isDark, isPale, lerp, n2, p2, pen, steps, threadOf, through, trace } from "./cut.jsx";
import { Fur } from "./outer.jsx";

// Socks and shoes. She stands on her left foot, which one sees from the front; the right one is turned out and seen from its side a
// little: every shoe is built twice, on two lasts, never mirrored. A shoe: sole, lining, upper, what's sewn onto it, straps.
const WHITE = "#fffafd", GOLD = "#e2bd78";
const sock = (id, name, colors, draw, more) => ({ id, slot: "socks", name, colors, draw, ...more });
const shoe = (id, name, colors, draw, more) => ({ id, slot: "shoes", name, colors, draw: (tones) => <g strokeLinejoin="round" strokeLinecap="round">{["left", "right"].map((side) => <g key={side}>{draw({ ...tones, side, k: side[0], left: side === "left" })}</g>)}</g>, ...more });

// ---------------------------------------------------------------- the lasts
const line = (table) => (y) => { let i = 1; while (i < table.length - 1 && table[i][1] < y) i++; const [a, b] = [table[i - 1], table[i]]; return lerp(a[0], b[0], clamp((y - a[1]) / (b[1] - a[1]))); };
const FOOT = {
  left: { l: line([[106.200, 356], [104.800, 359.600], [102.800, 364.400], [101.400, 369.200], [102, 373]]), r: line([[114.800, 356], [116.200, 361], [118, 366.400], [118.400, 370.600]]), toe: [[119.800, 371], [118.700, 374.700], [114.700, 376.900], [109.700, 377.500], [104.400, 376.900], [100.900, 374.500], [99.900, 370.600]], mid: [109.800, 369] },
  right: { l: line([[135.700, 356], [134.800, 361.400], [134, 366.800], [134, 370]]), r: line([[144.800, 356], [147.600, 360.400], [152.200, 364.200], [157.200, 367.400], [160.600, 370.600]]), toe: [[162.800, 371], [163.300, 374.300], [160.500, 377.100], [154.300, 377.500], [146, 375.700], [139.200, 374.200], [134.300, 372.300], [132.700, 368.600]], mid: [150, 370] },
};
/** Her leg and foot from side to side at a height. */
const at = (side, y) => (y < 354 ? legAt(side, y) : [FOOT[side].l(y), FOOT[side].r(y)]);
const toeOf = (side, fat = 0) => FOOT[side].toe.map(([x, y]) => { const [mx, my] = FOOT[side].mid, q = 1 + fat / 10; return [mx + (x - mx) * q, y > my ? my + (y - my) * q : y]; });
/** The upper of a shoe. l, r: how high it comes at its two edges; dip: how deep the opening is cut (a point), or how far a shaft's end is bowed. */
function upper(side, { l, r, dip = 1.6, g = 1, fat = 0 }) {
  const grow = typeof g === "function" ? g : () => g, down = (a, b) => steps(Math.max(3, Math.round((b - a) / 5)), a, b);
  const right = down(r, side === "left" ? 368 : 367).map((y) => [at(side, y)[1] + grow(y), y]), left = down(l, side === "left" ? 367 : 365).reverse().map((y) => [at(side, y)[0] - grow(y), y]);
  const tl = left.at(-1), tr = right[0], open = typeof dip === "number" ? `Q${p2((tl[0] + tr[0]) / 2, (l + r) / 2 + dip * 2)} ${p2(...tr)}` : `C${p2(lerp(tl[0], dip[0], 0.1), lerp(tl[1], dip[1], 0.75))} ${p2(lerp(tl[0], dip[0], 0.55), dip[1])} ${p2(...dip)}C${p2(lerp(tr[0], dip[0], 0.45), dip[1])} ${p2(lerp(tr[0], dip[0], 0.05), lerp(tr[1], dip[1], 0.7))} ${p2(...tr)}`;
  return { shape: `${through([...right, ...toeOf(side, fat), ...left])}${open}Z`, open: `M${p2(...tl)}${open}`, tl, tr };
}
/** An upper with its light. cloth: leather (default), satin, wool…; hard: patent, with hard lights. */
function Upper({ id, side, u, c, cloth = "leather", hard = 0.6, line: w = 1, inner, children }) {
  const left = side === "left", thread = threadOf(c), dark = isDark(c), k = isPale(c) ? 0.7 : 1, lit = dark ? glow(c, 0.75) : "#fff";
  return (
    <g>
      <defs>
        <clipPath id={`${id}s`}><path d={u.shape} /></clipPath><Weave id={`${id}w`} cloth={cloth} c={c} />
        <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1={left ? 100 : 132} y1="356" x2={left ? 121 : 160} y2="377"><stop offset="0" stopColor={glow(c, 0.5)} stopOpacity="0.5" /><stop offset="0.42" stopColor={c} stopOpacity="0" /><stop offset="1" stopColor={dusk(c, 0.95)} stopOpacity={n2(0.75 * k)} /></linearGradient>
        <radialGradient id={`${id}t`} gradientUnits="userSpaceOnUse" cx={left ? 107 : 153} cy={left ? 370.500 : 369.500} r="7"><stop offset="0" stopColor={glow(c, dark ? 0.5 : 0.9)} stopOpacity="0.85" /><stop offset="1" stopColor={glow(c, 0.5)} stopOpacity="0" /></radialGradient>
      </defs>
      <path d={u.shape} fill={c} />{cloth !== "leather" && <path d={u.shape} fill={`url(#${id}w)`} />}
      <path d={u.shape} fill={`url(#${id}g)`} />
      <g clipPath={`url(#${id}s)`}>
        <path d={left ? "M99 374.500C104 377 115 377 121 372V380H98Z" : "M132 370.500C141 374 152 377 164 373.500V380H131Z"} fill={dusk(c, 1)} opacity={n2(0.4 * k)} />
        <path d={left ? "M98 366H121V379H98Z" : "M143 362H165V379H143Z"} fill={`url(#${id}t)`} />
        {inner}
        {hard > 0 && <path d={left ? "M103 372.200C103 369.800 104.600 368.200 106.800 367.900 105.400 369.200 104.800 370.800 104.700 372.600 104.200 373.100 103.200 373 103 372.200ZM108.300 367.900C109.200 367.900 109.800 368 110.200 368.200 109.600 368.500 108.800 368.500 108.200 368.300Z" : "M150.500 370.400C152.500 368.300 155.500 368.100 157.900 369.700 155.500 369.900 153.400 370.700 151.800 372 151 372 150.100 371.300 150.500 370.400ZM159.400 370.800C160 371.300 160.300 371.800 160.400 372.400 159.800 372.200 159.300 371.700 159 371.200Z"} fill={lit} opacity={n2(hard)} />}
      </g>
      <path d={u.shape} fill="none" stroke={thread} strokeWidth={w} />
      {children}
    </g>
  );
}
/** The sole under it: thick, heel: how much more under her heel (seen on the right foot only). */
function Sole({ side, c, thick = 1.6, heel = 0, fat = 0, out = 0.7, line: w = 0.9, ridges, bare }) {
  const left = side === "left", rim = bare ? toeOf(side, fat).slice(1, -1) : toeOf(side, fat), [mx] = FOOT[side].mid, last = rim.length - 1, near = (i) => Math.min(1, Math.min(i, last - i) / (last * 0.14)), top = rim.map(([x, y], i) => [x + Math.sign(x - mx) * lerp(-0.5, out, near(i)), y - 0.4 + (1 - near(i)) * Math.min(1.4, thick * 0.4)]), low = top.map(([x, y], i) => [x - Math.sign(x - mx) * 0.4 * near(i), y + thick * lerp(0.35, 1, Math.sqrt(near(i)))]);
  const d = between(top, low);
  return (
    <g>
      {heel > 0 && !left && <g><path d={`M132.600 370.500L141.800 374.600 ${n2(141.300)} ${n2(376 + thick + heel)}Q137 ${n2(376.200 + thick + heel)} 133.600 ${n2(373.600 + thick + heel)}Z`} fill={dusk(c, 0.3)} stroke={threadOf(c)} strokeWidth={w} /><path d={`M139.600 374L139.400 ${n2(374.600 + thick + heel)}`} stroke={dusk(c, 0.9)} strokeWidth="1.600" opacity="0.35" /></g>}
      <path d={d} fill={c} stroke={threadOf(c)} strokeWidth={w} />
      <path d={between(low.map(([x, y]) => [x, y - thick * 0.45]), low)} fill={dusk(c, 0.7)} opacity="0.4" />
      {ridges && <path d={evenly(top, 30).slice(2, -2).map(([x, y]) => `M${p2(x, y + thick * 0.5)}v${n2(thick * 0.45)}`).join("")} stroke={threadOf(c)} strokeWidth="0.35" opacity="0.6" />}
    </g>
  );
}
/** The dark inside of a shoe, seen in its opening: under foot and upper there's none of it, so it's only a line of lining along the edge. */
const Lining = ({ u, c, w = 1.1 }) => <g><path d={u.open} fill="none" stroke={threadOf(c)} strokeWidth={w + 0.7} /><path d={u.open} fill="none" stroke={c} strokeWidth={w} /></g>;
/** A strap over her instep. y: at its two ends; bow: how round it lies. */
function Over({ side, y, w = 2.4, c, bow = 1.5, g = 0.9, cloth = "leather", stitch }) {
  const [y0, y1] = Array.isArray(y) ? y : [y, y], a = [at(side, y0)[0] - g, y0], b = [at(side, y1)[1] + g, y1], q = (d) => trace(`M${p2(a[0], a[1] + d)}Q${p2((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + d + bow * 2)} ${p2(b[0], b[1] + d)}`, 8), mid = q(w / 2);
  return <g><path d={between(q(w), q(w + 1.3))} fill={dusk(c, 1)} opacity="0.28" /><path d={between(q(0), q(w))} fill={c} stroke={threadOf(c)} strokeWidth="0.8" /><path d={between(q(w * 0.62), q(w))} fill={dusk(c, 0.7)} opacity="0.4" /><path d={through(q(w * 0.28).slice(1, 5))} fill="none" stroke={isDark(c) ? glow(c, 0.7) : "#fff"} strokeWidth={n2(w * 0.2)} opacity={cloth === "leather" ? 0.65 : 0.3} />{stitch && <Stitch d={mid} c={stitch} w={0.32} />}</g>;
}
const Buckle = ({ x, y, s = 1, turn = 0, gold = GOLD }) => <g transform={`translate(${p2(x, y)})rotate(${turn})scale(${s})`}><path d="M-1.700-1.800H1.700V1.800H-1.700Z" fill="none" stroke={threadOf(gold)} strokeWidth="1.300" /><path d="M-1.700-1.800H1.700V1.800H-1.700Z" fill="none" stroke={gold} strokeWidth="0.750" /><path d="M-1.700 0H.900" stroke={glow(gold, 0.6)} strokeWidth="0.500" /></g>;

// ---------------------------------------------------------------- socks
/** A stocking as cloth: from y0 down to her toes. */
const legCloth = (side, y0, g = 0.4, folds = 1) => drape({ edges: [steps(14, y0, 375).map((y) => [at(side, Math.min(y, 372))[0] - g, y]), steps(14, y0, 375).map((y) => [at(side, Math.min(y, 370))[1] + g, y])], sag: [[0, 1.3], [0.7, 0.8], [1, 0.2]], folds });
const EDGE = 0.45;
/** A sock on a leg: knitted or fine, its heel and toe turned. */
function Leg({ id, side, y0, c, g = EDGE, cloth = "jersey", print, ribs, sheer = 0, heel, inner, children, line: w = 0.9 }) {
  const d = legCloth(side, y0, g), left = side === "left", turned = heel ?? dusk(c, 0.1);
  return (
    <g>
      <Hang id={id} d={d} shape={sockPath(side, y0, { grow: g, top: 1.3 })} c={c} cloth={cloth} print={print} sheer={sheer} top={0.12} form={0.4} hem={false} line={w} inner={(q) => <g><Round d={d} c={c} o={sheer ? 0.6 : 1.1} />{ribs && <Knit d={q} c={c} ribs={ribs} v0={0} v1={0.9} />}{inner?.(q)}{!sheer && <g fill={turned} opacity="0.55"><path d={left ? "M99 372.500C104 370.500 114 370.500 121 372V378H99Z" : "M154.500 364C152.500 368 152 373 153.500 378H164V364Z"} />{!left && <path d="M132 361.500C136.500 363 138.500 367 138 373H131Z" />}</g>}</g>} />
      <path d={left ? pen(trace("M106 356.500C108.500 358.200 112 358.200 114.500 356.300"), 0.5, 1, 0) + pen(trace("M104.500 361C107 362.500 110 362.600 112 361.700"), 0.45, 1, 0) : pen(trace("M136 358C139 359.800 142.500 359.500 145.500 357.300"), 0.55, 1, 0) + pen(trace("M135.500 362.500C139 364 143.500 363.600 147.500 361"), 0.5, 1, 0)} fill={threadOf(c)} opacity={sheer ? 0.35 : 0.5} />
      {children?.(d)}
    </g>
  );
}
const both = (draw) => <g>{["left", "right"].map((side) => <g key={side}>{draw(side, side[0], side === "left")}</g>)}</g>;
const topOf = (side, y, g = EDGE + 0.3, bow = 1.3) => { const [l, r] = at(side, y); return trace(`M${p2(l - g, y)}Q${p2((l + r) / 2, y + bow * 2)} ${p2(r + g, y)}`, 9); };
const Ring = ({ side, y, h, c, g = EDGE + 0.2, bow = 1.3 }) => <path d={between(topOf(side, y, g, bow), topOf(side, y + h, g, bow))} fill={c} />;

const frillsocks = sock("frillsocks", "frill socks", [["#fffafd", "#f6a9c7"], ["#fffafd", "#c9b1ee"], ["#3b2a4a", "#fffafd"], ["#ffd1e3", "#fffafd"]], ({ c, a }) => both((side, k, left) => (
  <g>
    <Leg id={`s${k}`} side={side} y0={336} c={c} ribs={9} />
    <Ruffle id={`f${k}`} along={topOf(side, 338.500, 1)} depth={8.500} n={7} c={c} seed={left ? 3 : 6} fan={0.2} level={0.5} trim={{ c: isPale(c) ? a : a, depth: 2, pitch: 2.300 }} line={0.85} />
    <path d={between(topOf(side, 336.600, 0.9), topOf(side, 339.300, 0.9))} fill={c} stroke={threadOf(c)} strokeWidth="0.700" /><path d={between(topOf(side, 337.500, 0.7), topOf(side, 338.500, 0.7))} fill={a} />
    <Bow id={`b${k}`} x={left ? 108 : 143.500} y={339.200} s={0.3} c={a} tails={1.200} droop={3} turn={left ? -4 : 6} />
  </g>
)));
const kneesocks = sock("kneesocks", "knee socks", [["#fffafd", "#f6a9c7"], ["#3b2a4a", "#c9b1ee"], ["#c9b1ee", "#fffafd"]], ({ c, a }) => both((side, k) => (
  <g>
    <Leg id={`s${k}`} side={side} y0={297} c={c} ribs={8} heel={a} />
    <Hang id={`t${k}`} d={drape({ edges: [steps(3, 295.500, 304).map((y) => [at(side, y)[0] - 1, y]), steps(3, 295.500, 304).map((y) => [at(side, y)[1] + 1, y])], sag: [[0, 1.300], [1, 1.300]], folds: 1 })} c={c} cloth="jersey" top={0.05} line={0.85} inner={(d) => <Knit d={d} c={c} ribs={12} />} />
    <Ring side={side} y={297.600} h={1.500} c={a} g={0.9} /><Ring side={side} y={300.300} h={1.500} c={a} g={0.9} />
  </g>
)));
const thighhighs = sock("thighhighs", "thigh-highs", [["#fffafd", "#f6a9c7"], ["#2b2033", "#f27aa0"], ["#e3d4ff", "#9a6cc8"], ["#5d3f78", "#f3c6dc"]], ({ c, a }) => both((side, k, left) => (
  <g>
    <path d={between(topOf(side, 248, 0.2), topOf(side, 245.500, 0.200))} fill="#8a2f4e" opacity="0.2" />
    <Leg id={`s${k}`} side={side} y0={250} c={c} g={0.5} inner={(d) => <path d={pen(steps(8, 0.03, 0.8).map((v) => d.flat(0.5, v)), 0.5, 1, 1)} fill={threadOf(c)} opacity="0.35" />} />
    <Lace along={topOf(side, 256, 0.9)} depth={-7.500} pitch={4} c={isDark(c) ? glow(c, 0.25) : c} />
    <Lace along={topOf(side, 254.500, 0.9)} depth={5} pitch={4} c={isDark(c) ? glow(c, 0.25) : c} />
    <path d={between(topOf(side, 254.200, 1), topOf(side, 256.600, 1))} fill={a} stroke={threadOf(a)} strokeWidth="0.45" />
    <Bow id={`b${k}`} x={left ? 104 : 139} y={256} s={0.36} c={a} tails={1.300} droop={3} turn={left ? -5 : 5} />
  </g>
)));
const striped = sock("striped", "striped stockings", [["#fffafd", "#2b2033"], ["#fffafd", "#f6a9c7"], ["#fffafd", "#9a6cc8"], ["#fffafd", "#4fb8b8"]], ({ c, a }) => both((side, k) => (
  <g>
    <Leg id={`s${k}`} side={side} y0={250} c={c} g={0.5} heel={a} inner={() => steps(9, 254, 344).map((y) => <Ring key={y} side={side} y={y} h={5} c={a} g={1} bow={1.100} />)} />
    <Hang id={`t${k}`} d={drape({ edges: [steps(2, 246, 252.500).map((y) => [at(side, y)[0] - 1.100, y]), steps(2, 246, 252.500).map((y) => [at(side, y)[1] + 1.100, y])], sag: [[0, 1.300], [1, 1.300]], folds: 1 })} c={a} cloth="jersey" top={0} line={0.85} inner={(d) => <Knit d={d} c={a} ribs={13} />} />
  </g>
)), { pattern: true });
const tights = sock("tights", "sheer tights", [["#2b2033", "#2b2033"], ["#fffafd", "#fffafd"], ["#f6c1d8", "#f6c1d8"]], ({ c }) => both((side, k, left) => {
  const d = legCloth(side, 210, 0.35), thread = threadOf(c), o = isPale(c) ? 0.62 : 0.5, down = (u, w) => steps(16, 0, 0.93).map((v) => d.flat(u, v));
  return (
    <g>
      <defs><linearGradient id={`t${k}`} gradientUnits="userSpaceOnUse" x1={left ? 98 : 128} y1="0" x2={left ? 119 : 147} y2="0"><stop offset="0" stopColor={c} stopOpacity={o + 0.3} /><stop offset="0.35" stopColor={c} stopOpacity={o - 0.12} /><stop offset="1" stopColor={c} stopOpacity={o + 0.32} /></linearGradient></defs>
      {/* the thinner it's drawn out, the more one sees through it: along the middle, at the knee */}
      <path d={sockPath(side, 210, { grow: 0.35, top: 0 })} fill={`url(#t${k})`} stroke={thread} strokeWidth="0.85" />
      <path d={between(down(0.24), down(0.4))} fill="#fff" opacity={isDark(c) ? 0.16 : 0.35} /><path d={left ? "M99 371.500C105 369.500 114 369.500 121 371V378H99Z" : "M156 365.500C154 369 154 374 155 378H164V365Z"} fill={c} opacity="0.4" clipPath={`url(#c${k})`} /><defs><clipPath id={`c${k}`}><path d={sockPath(side, 210, { grow: 0.35, top: 0 })} /></clipPath></defs>
      <path d={left ? "M105.500 291C108 293.500 111.500 293.500 114 291.500" : "M130.500 291C133 293.300 136.500 293.300 139 291"} fill="none" stroke={thread} strokeWidth="0.4" opacity="0.4" />
      <path d={left ? "M106 357C108.500 358.600 112 358.600 114.500 357M104.800 360.800C107 362 110 362.200 112 361.400" : "M136 358.500C139 360 142.500 359.700 145.500 357.800M135.600 362.500C139 364 143 363.600 147 361.500"} fill="none" stroke={thread} strokeWidth="0.45" opacity="0.5" />
    </g>
  );
}));
const legwarmers = Object.assign(sock("legwarmers", "leg warmers", [["#f6a9c7", "#fffafd"], ["#c9b1ee", "#fffafd"], ["#fff1d9", "#d9a88f"]], ({ c, a }) => both((side, k, left) => {
  const grow = (y) => 2.400 + 2.800 * clamp((y - 306) / 40) ** 0.8 + Math.sin((y - 300) * 0.55 + (left ? 0 : 1.500)) * 0.9 * clamp((y - 312) / 20), ys = steps(20, 303, 357), d = drape({ edges: [ys.map((y) => [at(side, y)[0] - grow(y), y]), ys.map((y) => [at(side, y)[1] + grow(y + 3), y])], sag: [[0, 1.500], [1, 2]], folds: 1, curvy: true });
  return (
    <g>
      <path d={between(topOf(side, 357, 3), topOf(side, 361, 1.500))} fill="#8a2f4e" opacity="0.22" />
      <Hang id={`l${k}`} d={d} c={c} cloth="jersey" top={0.05} line={1} inner={(q) => <Knit d={q} c={c} ribs={9} v0={0.13} v1={0.92} cables={[[left ? 0.42 : 0.55, 0.3]]} turn={7} />} />
      <Round d={d} c={c} />
      {/* it slides down into soft rolls over the ankle: a shade under each, light on its back */}
      <defs><clipPath id={`lw${k}`}><path d={d.outline()} /></clipPath></defs>
      <g clipPath={`url(#lw${k})`}>{[[322, 0.7], [331.5, 0.9], [341, 1]].map(([y, s], n) => { const [l, m] = at(side, y), g = grow(y) + 1, x0 = l - g, x1 = m + g, lean = (n % 2 ? 1 : -1) * (left ? 1.2 : -1.2), roll = (dy, bow) => trace(`M${p2(x0, y - lean + dy)}Q${p2((x0 + x1) / 2, y + bow + dy)} ${p2(x1, y + lean + dy)}`, 9); return <g key={y}><path d={between(roll(0, 4.5), roll(3.4 * s, 5.5))} fill={dusk(c, 0.95)} opacity="0.3" /><path d={between(roll(0, 4.5), roll(1.2 * s, 5))} fill={dusk(c, 1)} opacity="0.34" /><path d={between(roll(-3.4, 4), roll(-1.6, 4.2))} fill={glow(c, 0.7)} opacity="0.4" /></g>; })}</g>
      {[[0, 0.09], [0.92, 1]].map(([v0, v1]) => <g key={v0}><path d={between(d.round(v0, 12), d.round(v1, 12))} fill={a} stroke={threadOf(a)} strokeWidth="0.75" /><path d={steps(9, 0.08, 0.92).map((u) => `M${p2(...d.flat(u, v0 + 0.012))}L${p2(...d.flat(u, v1 - 0.012))}`).join("")} stroke={threadOf(a)} strokeWidth="0.45" opacity="0.5" /></g>)}
    </g>
  );
})), { late: true });

// ---------------------------------------------------------------- shoes
const LOW = { left: { l: 362.500, r: 362, dip: [110.500, 368.700] }, right: { l: 358.600, r: 364.600, dip: [147.500, 368.300] } };
const maryjanes = shoe("maryjanes", "mary janes", [["#3b2a4a", "#fffafd"], ["#e8577f", "#fffafd"], ["#fffafd", "#c9b1ee"], ["#8a5a44", "#f3dfae"]], ({ c, a, side, k, left }) => {
  const u = upper(side, LOW[side]);
  return (
    <g>
      <Sole side={side} c={dusk(c, 0.45)} thick={2} heel={1.600} />
      <Upper id={`u${k}`} side={side} u={u} c={c} hard={0.85} />
      <Lining u={u} c={a} w={0.8} />
      <Over side={side} y={left ? [359.300, 358.800] : [357.500, 359]} c={c} w={2.600} bow={left ? 1.500 : 2.200} />
      <Button x={left ? 104.600 : 146.400} y={left ? 361.300 : 361.200} r={1.150} c={GOLD} kind="pearl" />
      <Bow id={`b${k}`} x={left ? 110.500 : 151.200} y={left ? 370.400 : 368.900} s={0.25} c={a} tails={0} turn={left ? 0 : 18} />
    </g>
  );
});
/** Laces up a boot or a sneaker: eyelets on both sides with a lace crossing. */
const Laces = ({ pairs, c, w = 0.9, eye = GOLD }) => <g>{pairs.slice(0, -1).map(([l, r], i) => { const [nl, nr] = pairs[i + 1], d = `M${p2(...l)}L${p2(...nr)}M${p2(...r)}L${p2(...nl)}`; return <g key={i}><path d={d} stroke={threadOf(c)} strokeWidth={w + 0.55} /><path d={d} stroke={c} strokeWidth={w} /></g>; })}{pairs.flat().map(([x, y], i) => <circle key={i} cx={n2(x)} cy={n2(y)} r="0.62" fill={dusk(eye, 0.9)} stroke={eye} strokeWidth="0.4" />)}</g>;
const boots = shoe("boots", "ankle boots", [["#8a5a44", "#fff1d9"], ["#fffafd", "#f6a9c7"], ["#3b2a4a", "#c9b1ee"]], ({ c, a, side, k, left }) => {
  const u = upper(side, { l: 334, r: 334, dip: 1.300, g: (y) => lerp(2.200, 1.300, clamp((y - 334) / 26)), fat: 0.5 }), seam = isDark(c) ? glow(c, 0.5) : dusk(c, 0.8), pairs = left ? [[[106.400, 341], [113.400, 340.800]], [[106.600, 346.500], [113.200, 346.300]], [[106.800, 352], [113, 351.800]], [[106.400, 357.300], [113.200, 357.100]], [[106, 362], [113.800, 361.800]]] : [[[139.200, 341], [145.200, 340.500]], [[139.200, 346.500], [144.900, 346]], [[139.600, 352], [144.900, 351.400]], [[141.200, 357.300], [146.800, 355.900]], [[145, 362], [150.200, 359.800]]];
  return (
    <g>
      <Sole side={side} c={isPale(c) ? dusk(a, 0.25) : dusk(c, 0.55)} thick={2.600} heel={2} fat={0.5} ridges />
      <Upper id={`u${k}`} side={side} u={u} c={c} hard={0.45} inner={<g>
        <path d={left ? "M98 369.500C103 365.500 116 365.500 122 369.500" : "M150.500 380C150.500 372 153.500 366.500 158.500 364"} fill="none" stroke={threadOf(c)} strokeWidth="0.700" /><Stitch d={left ? "M98 370.700C103 366.700 116 366.700 122 370.700" : "M151.700 380C151.700 373 154.300 368 159 365.300"} c={seam} w={0.38} />
        <path d={left ? "M107 336C106.500 346 106.800 356 105.500 364H114.500C113 356 113.500 346 113.200 336Z" : "M139.500 336C139 348 140 356 145.500 364.500L152 361C146 354.500 145 346 145.700 336Z"} fill={dusk(c, 0.55)} opacity="0.55" />
        {!left && <g><path d="M133 362C138 361 141 364 141.500 374" fill="none" stroke={threadOf(c)} strokeWidth="0.700" /><Stitch d="M133 363.300C137 362.500 139.800 365 140.300 373.500" c={seam} w={0.38} /></g>}
      </g>}>
        <Laces pairs={pairs} c={a} />
        <Bow id={`b${k}`} x={left ? 110 : 142.500} y={339.500} s={0.27} c={a} cloth="cotton" tails={1.400} droop={3} />
      </Upper>
      <Fur along={topOf(side, 334.500, 2.600, 1)} deep={6.500} c={isPale(a) ? a : blend(a, WHITE, 0.5)} seed={left ? 2 : 5} shade={false} />
    </g>
  );
});
const longboots = shoe("longboots", "long boots", [["#2b2033", "#c9b1ee"], ["#fffafd", "#f6a9c7"], ["#8a5a44", "#f3dfae"], ["#5d3f78", "#f27aa0"]], ({ c, a, side, k, left }) => {
  const g = (y) => lerp(1.900, 1.200, clamp((y - 296) / 50)), u = upper(side, { l: 295, r: 295, dip: 1.500, g }), d = drape({ edges: [steps(12, 295, 356).map((y) => [at(side, y)[0] - g(y), y]), steps(12, 295, 356).map((y) => [at(side, y)[1] + g(y), y])], sag: [[0, 1.500], [1, 1]], folds: 1 }), seam = isDark(c) ? glow(c, 0.5) : dusk(c, 0.8), mid = steps(7, 0.1, 0.96).map((v) => { const [x, y] = d.flat(left ? 0.5 : 0.62, v); return [x, y]; });
  const pairs = mid.map(([x, y]) => [[x - 2.500, y], [x + 2.500, y - 0.2]]);
  return (
    <g>
      <Sole side={side} c={dusk(c, 0.5)} thick={2.200} heel={2.600} />
      <Upper id={`u${k}`} side={side} u={u} c={c} hard={0.8} inner={<g>
        <Round d={d} c={c} o={1.500} />
        <path d={between(steps(8, 0.03, 0.7).map((v) => d.flat(0.16, v)), steps(8, 0.03, 0.7).map((v) => d.flat(0.24 - 0.05 * v, v)))} fill={isDark(c) ? glow(c, 0.8) : "#fff"} opacity="0.55" />
        <path d={between(mid.map(([x, y]) => [x - 2, y]), mid.map(([x, y]) => [x + 2, y]))} fill={dusk(c, 0.7)} opacity="0.6" />
        <path d={left ? "M98 369.500C103 366 116 366 122 369.500" : "M151 380C151 372 154 367 159 364.500"} fill="none" stroke={threadOf(c)} strokeWidth="0.700" /><Stitch d={left ? "M98 370.600C103 367.100 116 367.100 122 370.600" : "M152.200 380C152.200 373 154.800 368.300 159.500 365.800"} c={seam} w={0.36} />
      </g>}>
        <path d={(left ? ["M105 347C108 349.500 111 349.300 113 348", "M115.800 352C112.500 354.600 109 354.700 106 353.300", "M104.500 357.500C107 359.500 110 359.900 112.500 359.300"] : ["M136 347C139 349.600 142 349.200 144.500 347.500", "M146 352.500C143 355 139.500 355.200 136 353.500", "M135 359C139 361.300 143.500 360.800 147 358.500"]).map((q) => pen(trace(q), 0.9, 1, 0, 0.15)).join("")} fill={threadOf(c)} opacity="0.8" />
        <Laces pairs={pairs} c={a} w={0.8} eye={isPale(c) ? GOLD : "#d8cfe6"} />
        <path d={between(topOf(side, 294.600, 2.200, 1.500), topOf(side, 298.200, 2.100, 1.500))} fill={a} stroke={threadOf(a)} strokeWidth="0.75" />
        <Bow id={`b${k}`} x={left ? 106.500 : 140.500} y={298.500} s={0.44} c={a} tails={1.500} droop={5} turn={left ? -5 : 5} />
      </Upper>
    </g>
  );
});
const sneakers = shoe("sneakers", "puffy sneakers", [["#fffafd", "#c9b1ee"], ["#fffafd", "#f6a9c7"], ["#a9dcc8", "#fffafd"], ["#3b2a4a", "#f6a9c7"]], ({ c, a, side, k, left }) => {
  const u = upper(side, { l: left ? 354 : 351.500, r: left ? 354 : 354, dip: 1, g: (y) => lerp(2.600, 2.200, clamp((y - 354) / 14)), fat: 1.700 }), soft = blend(c, a, 0.5), rubber = isPale(c) ? WHITE : "#fff6ee";
  const pairs = left ? [[[106, 357.500], [114.600, 357.200]], [[105.400, 361], [115.400, 360.700]], [[104.900, 364.500], [116, 364.200]]] : [[[140.500, 357.800], [147.700, 355.900]], [[143.300, 361.200], [150.600, 358.500]], [[146.600, 364.600], [153.900, 361.500]]];
  const tongue = left ? "M105.300 366C104.300 359 104.500 353.500 105.800 349.500 108.500 347.700 112.500 347.600 115 349.300 116.300 353.500 116.600 359 115.700 365.800Z" : "M145.500 367C140 359.500 137.500 354 138.200 348.800 140.800 346.800 144.600 346.600 147 348.200 147.500 353 149.500 358 155 363.200Z";
  return (
    <g>
      <Sole side={side} c={rubber} thick={5.200} fat={1.800} out={1.300} ridges />
      <path d={between(toeOf(side, 1.900).map(([x, y]) => [x, y + 1.600]), toeOf(side, 1.900).map(([x, y]) => [x, y + 2.500]))} fill={a} />
      <Upper id={`u${k}`} side={side} u={u} c={c} cloth="cotton" hard={0} line={1.050} inner={<g>
        {/* toe cap, side panels, heel */}
        <path d={left ? "M95 373C98 365.800 121 365.800 124.500 373V384H95Z" : "M153.500 384C151 374 154 366 163 363L172 384Z"} fill={a} stroke={threadOf(a)} strokeWidth="0.700" /><Stitch d={left ? "M97 374.400C100 367.400 119.500 367.400 122.500 374.400" : "M155 384C152.700 375 155.500 367.800 163.500 364.700"} c={threadOf(a)} w={0.36} o={0.6} />
        <path d={left ? "M98 352L104.500 353C104.500 360 102 366 97 370ZM122.500 352L116 353C116.500 360 118.500 366 124 370Z" : "M136.500 351L132 384H140C142.500 376 141.500 361 138.500 352Z"} fill={soft} stroke={threadOf(c)} strokeWidth="0.600" />
        <path d={left ? "M105 368C103.500 367 102 367.300 101 368.500" : "M143 372C146 366.500 149 367 151 370"} fill="none" stroke={a} strokeWidth="1.800" />
      </g>} />
      <path d={tongue} fill={isPale(c) ? blend(c, a, 0.18) : glow(c, 0.15)} stroke={threadOf(c)} strokeWidth="0.900" /><path d={left ? "M107 351.500C109 350.300 112 350.200 114 351.300" : "M140 350.800C142 349.300 144.500 349.200 146 350"} fill="none" stroke="#fff" strokeWidth="1.200" opacity="0.8" />
      <Laces pairs={pairs} c={isPale(c) ? a : WHITE} w={1.300} eye={isPale(c) ? dusk(a, 0.4) : "#fff"} />
      <Bow id={`b${k}`} x={left ? 110.200 : 143.800} y={355.500} s={0.36} c={isPale(c) ? a : WHITE} cloth="cotton" tails={1.200} droop={4} turn={left ? 0 : -8} />
    </g>
  );
});
const platforms = shoe("platforms", "platform shoes", [["#2b2033", "#fffafd"], ["#f6a9c7", "#fffafd"], ["#fffafd", "#2b2033"]], ({ c, a, side, k, left }) => {
  const u = upper(side, { ...LOW[side], fat: 0.5 }), metal = isDark(c) ? "#d8cfe6" : GOLD, sole = toeOf(side, 0.6);
  return (
    <g>
      <Sole side={side} c={isPale(c) ? a : dusk(c, 0.35)} thick={9.500} heel={3} fat={0.5} out={0.9} />
      <path d={between(sole.map(([x, y]) => [x, y + 2.200]), sole.map(([x, y]) => [x, y + 3.200]))} fill={isPale(c) ? c : a} opacity="0.9" />
      <path d={left ? "M103 380.500C103 382.800 103.600 384.800 104.600 385.900" : "M149.500 379.500C149.700 382 150.500 384.300 151.500 385.300"} fill="none" stroke="#fff" strokeWidth="1.200" opacity="0.5" />
      <Upper id={`u${k}`} side={side} u={u} c={c} hard={0.9} inner={<path d={left ? "M98 372C104 368.500 115 368.500 122 372" : "M150.500 379C151 372 154.500 368 160 366"} fill="none" stroke={isDark(c) ? glow(c, 0.5) : dusk(c, 0.7)} strokeWidth="0.45" strokeDasharray="1.200 .800" />} />
      <Lining u={u} c={a} w={0.7} />
      {[[left ? [351, 350.800] : [349.500, 350.200], 1], [left ? [358, 357.600] : [356, 357.500], 2]].map(([y, i]) => <g key={i}><Over side={side} y={y} c={c} w={2.500} bow={left ? 1.300 : 1.700} /><Buckle x={left ? 107 : 143.500} y={(y[0] + y[1]) / 2 + (left ? 2.200 : 2.800)} s={0.85} gold={metal} turn={left ? 6 : -4} /></g>)}
      <Bow id={`b${k}`} x={left ? 110.500 : 152} y={left ? 369.800 : 368.600} s={0.36} c={a} tails={0.7} turn={left ? 0 : 16} /><Gem x={left ? 110.500 : 152} y={left ? 369.800 : 368.600} r={0.9} c={isDark(a) ? "#c9b1ee" : dusk(c, 0.1)} gold={metal} />
    </g>
  );
});
const pointes = shoe("pointes", "pointe shoes", [["#ffd1e3", "#f6a9c7"], ["#fff1d9", "#e8c27f"], ["#e3d4ff", "#b79be0"]], ({ c, a, side, k, left }) => {
  const u = upper(side, { l: left ? 364 : 359.500, r: left ? 363.600 : 366, dip: left ? [110.500, 370.200] : [149.500, 370] }), wrap = (y0, y1) => { const p = [at(side, y0)[0] - 0.7, y0], q = [at(side, y1)[1] + 0.7, y1], m = [(p[0] + q[0]) / 2, (y0 + y1) / 2 + 2.200], w = 2.100; return between(trace(`M${p2(...p)}Q${p2(...m)} ${p2(...q)}`, 6), trace(`M${p2(p[0], p[1] + w)}Q${p2(m[0], m[1] + w)} ${p2(q[0], q[1] + w)}`, 6)); };
  const ribbons = left ? [[362, 346], [346, 361.500], [350, 338], [338, 349.500]] : [[358.500, 346], [345, 361.500], [350, 337.500], [337, 349.500]];
  return (
    <g>
      <Sole side={side} c={dusk(c, 0.4)} thick={1.100} out={0.3} />
      <Upper id={`u${k}`} side={side} u={u} c={c} cloth="satin" hard={0.8} inner={<g><path d={left ? "M97 374.500C101 372.200 118 372.200 122 374.500V380H97Z" : "M158.500 380C157.500 374 158.500 370 161.500 367L168 380Z"} fill={dusk(c, 0.3)} stroke={threadOf(c)} strokeWidth="0.500" /><path d={steps(6).map((t) => (left ? pen([[lerp(102, 118, t), 377], [lerp(103.500, 116.500, t), 374], [lerp(105, 115, t), 371.500]], 0.5, 1, 0) : pen([[lerp(138, 153, t), 376.500], [lerp(139, 153.500, t), 374], [lerp(140.500, 154, t), 372.200]], 0.5, 1, 0))).join("")} fill={threadOf(c)} opacity="0.45" /></g>} />
      <Lining u={u} c={a} w={0.700} />
      <defs><clipPath id={`r${k}`}><path d={sockPath(side, 330, { grow: 0.9 })} /></clipPath></defs>
      {ribbons.map(([y0, y1], i) => <g key={i} clipPath={`url(#r${k})`}><path d={wrap(y0, y1)} transform="translate(0 .900)" fill="#8a2f4e" opacity="0.2" /><path d={wrap(y0, y1)} fill={i % 2 ? c : blend(c, a, 0.25)} stroke={threadOf(c)} strokeWidth="0.700" /></g>)}
      <Bow id={`b${k}`} x={left ? 107.500 : 144} y={338.500} s={0.34} c={blend(c, a, 0.4)} tails={1.700} droop={4} turn={left ? -8 : 6} />
      <path d={left ? "M110.500 370.300C108.500 368.900 107.700 370.900 110.500 370.500 113.300 370.900 112.500 368.900 110.500 370.300L109.300 372.600M110.600 370.400L112 372.400" : "M149.500 370.100C147.500 368.700 146.700 370.700 149.500 370.300 152.300 370.700 151.500 368.700 149.500 370.100L148.500 372.300M149.600 370.200L151.200 372"} fill="none" stroke={threadOf(a)} strokeWidth="0.500" />
    </g>
  );
});
const slippers = shoe("slippers", "bunny slippers", [["#fffafd", "#f6a9c7"], ["#ffd1e3", "#fffafd"], ["#e3d4ff", "#f6a9c7"]], ({ c, a, side, k, left }) => {
  const [x, y] = left ? [110, 370.500] : [152, 370.500], [w, h] = left ? [13.500, 9.500] : [14.500, 9.500], next = chance(left ? 4 : 9), ink = threadOf(c), blush = isPale(a) ? "#f6a9c7" : a;
  const body = (q) => { const n = 26; return `${steps(n - 1, 0, n - 1).map((i) => { const t0 = (i / n) * 6.283, t1 = ((i + 0.5) / n) * 6.283, t2 = ((i + 1) / n) * 6.283, r = q * (1.090 + next() * 0.050), pt = (t, s) => p2(x + Math.cos(t) * w * s, y + Math.sin(t) * h * s * (Math.sin(t) > 0 ? 0.92 : 1)); return `${i ? "" : `M${pt(t0, q)}`}Q${pt(t1, r)} ${pt(t2, q)}`; }).join("")}Z`; };
  const ear = (dx, turn, lop) => <g transform={`translate(${n2(x + dx)} ${n2(y - 7)})rotate(${turn})`}><path d={lop ? "M-2.600 0C-4-7-3.500-12.500-.500-14 3-15 7.500-12 9-7.500 9.300-5.800 7.500-5.300 6.300-6.500 4.500-8.500 3-9 2.600-7.500 2.200-5 2.600-2 2.600 0Z" : "M-2.600 0C-4.300-7-3.500-15.500 0-16.500 3.500-15.500 4.300-7 2.600 0Z"} fill={c} stroke={ink} strokeWidth="0.900" />{lop ? <path d="M-1-2C-1.900-7-1.600-11 .200-12 1.200-12.300 1.400-10 1.100-7.500Z" fill={blush} /> : <path d="M-1.100-2C-2-7-1.500-13 0-14 1.500-13 2-7 1.100-2Z" fill={blush} />}</g>;
  return (
    <g>
      {!left && <path d="M133.300 364.500C131 368 131.500 374 135 376.500L146 379V366Z" fill={dusk(c, 0.35)} stroke={ink} strokeWidth="0.900" />}
      <Sole side={side} c={dusk(blush, 0.15)} thick={2.600} fat={1.900} out={0.6} />
      {ear(left ? -5 : -4.500, left ? -14 : -18, false)}{ear(left ? 5 : 4.500, left ? 12 : 10, true)}
      <path d={body(1)} fill={dusk(c, 0.3)} stroke={ink} strokeWidth="1" /><path d={body(0.9)} transform="translate(-.600 -.700)" fill={c} /><path d={body(0.55)} transform="translate(-2.400 -2)" fill={glow(c, 0.8)} opacity="0.8" />
      <path d={steps(16).map(() => { const t = next() * 6.283, r = 0.55 + next() * 0.35, px = x + Math.cos(t) * w * r, py = y + Math.sin(t) * h * r * 0.9; return `M${p2(px, py)}q${n2(Math.cos(t) * 0.8 + 0.4)} ${n2(0.900)} ${n2(Math.cos(t) * 1.400)} ${n2(1.700)}`; }).join("")} fill="none" stroke={ink} strokeWidth="0.35" opacity="0.4" />
      {/* its face */}
      <g transform={`translate(${left ? 110 : 154} ${left ? 371 : 370.500})`}><path d="M-4.500-.600h0M4.300-.600h0" stroke="#4a2338" strokeWidth="1.900" /><path d="M-4.900-1.100h0M3.900-1.100h0" stroke="#fff" strokeWidth="0.600" /><path d="M-.900.700C-.500.300.500.300.900.700 .600 1.500.200 1.700 0 1.800-.200 1.700-.600 1.500-.900.700Z" fill={dusk(blush, 0.4)} /><path d="M0 1.800C0 2.800-1.200 3-1.700 2.400M0 1.800C0 2.800 1.200 3 1.700 2.400" fill="none" stroke="#4a2338" strokeWidth="0.450" /><ellipse cx="-6.600" cy="1.600" rx="1.700" ry="1" fill={blush} opacity="0.65" /><ellipse cx="6.400" cy="1.600" rx="1.700" ry="1" fill={blush} opacity="0.65" /></g>
    </g>
  );
});
const loafers = shoe("loafers", "loafers", [["#5a3a2e", "#e8c27f"], ["#2b2033", "#e8c27f"], ["#b7334f", "#fff1d9"]], ({ c, a, side, k, left }) => {
  const u = upper(side, { l: left ? 360.500 : 357.500, r: left ? 360 : 362.200, dip: left ? [110.500, 364.800] : [146, 364.600], fat: 0.4 }), seam = glow(c, isDark(c) ? 0.6 : 0.45), metal = isPale(a) && a !== "#fff1d9" ? a : "#e8c27f";
  return (
    <g>
      <Sole side={side} c={dusk(c, 0.7)} thick={2.200} heel={2.200} fat={0.4} />
      <Upper id={`u${k}`} side={side} u={u} c={c} hard={0.7} inner={<g>
        {/* the apron sewn into the vamp, in little pleats */}
        <path d={left ? "M104.300 363C101.800 370 104.500 374.300 110 374.400 115.500 374.300 118.200 370 116.200 363" : "M143.500 365C147.500 371.500 153.500 374.700 158.300 373.600 161 372.500 159.500 368.500 154.500 365"} fill="none" stroke={threadOf(c)} strokeWidth="1.100" /><path d={left ? "M104.300 363C101.800 370 104.500 374.300 110 374.400 115.500 374.300 118.200 370 116.200 363" : "M143.500 365C147.500 371.500 153.500 374.700 158.300 373.600 161 372.500 159.500 368.500 154.500 365"} fill="none" stroke={seam} strokeWidth="1.500" strokeDasharray=".450 1.150" strokeLinecap="butt" />
      </g>} />
      {/* fringe and strap with a tassel */}
      <path d={left ? "M103.600 364.200C107 366 114 366 117 364L116.200 369.600 114.500 368.400 113.300 370.300 111.800 368.800 110.300 370.600 108.800 368.800 107.300 370.200 106 368.400 104.500 369.500Z" : "M142.500 366.200C146.500 366.500 150.500 365.200 153.500 362.800L156.500 366.800 154.800 366.900 155 369 153.100 368.500 152.700 370.600 150.900 369.500 149.800 371.400 148.400 369.700 146.900 371 146 368.900Z"} fill={c} stroke={threadOf(c)} strokeWidth="0.700" />
      <path d={left ? "M102.800 362C107 364.800 114 364.800 117.800 361.700L118 364.700C114 367.600 107 367.700 102.500 365.200Z" : "M141.300 364C145.500 364.700 149.500 363.200 152.300 360.700L154.500 363.200C151 366.200 146.500 367.700 142.300 367.200Z"} fill={c} stroke={threadOf(c)} strokeWidth="0.800" /><Stitch d={left ? "M103.800 363.900C107.500 366 113.500 366 117 363.700" : "M142.500 365.600C146.500 365.700 150 364.400 152.800 362.200"} c={seam} w={0.34} />
      {(left ? [[108.800, 367], [112, 367]] : [[147.300, 367.300], [150.300, 366]]).map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})rotate(${(i ? -10 : 10) + (left ? 0 : -14)})`}><circle r="1" fill={metal} stroke={threadOf(metal)} strokeWidth="0.4" /><path d="M-.900.700L-1.500 5.200H1.500L.900.700Z" fill={dusk(c, 0.15)} stroke={threadOf(c)} strokeWidth="0.500" /><path d="M-.400 1.600L-.500 5M.400 1.600L.500 5" stroke={threadOf(c)} strokeWidth="0.300" /></g>)}
    </g>
  );
});
const clothshoes = shoe("clothshoes", "embroidered flats", [["#a9c9a4", "#f6a9c7"], ["#7b2d5b", "#e8c27f"], ["#2f3e66", "#e8c27f"], ["#f3e6ff", "#b38ad9"]], ({ c, a, side, k, left }) => {
  const u = upper(side, { ...LOW[side], l: left ? 363.500 : 359.500 });
  return (
    <g>
      <Sole side={side} c="#fff6ea" thick={2} out={0.6} />
      <Upper id={`u${k}`} side={side} u={u} c={c} cloth="satin" hard={0.3} inner={<g>
        <Vine along={trace(left ? "M100.500 366.500C102.500 372 106 374.600 110 374.800 114 374.600 117.500 372 119 366.500" : "M133.500 367.500C140 371.500 148 374.500 158.500 373.500", 12)} c={a} size={0.85} every={6} seed={left ? 2 : 5} leaf={isDark(c) ? blend(a, c, 0.2) : dusk(a, 0.15)} />
      </g>} />
      <Lining u={u} c={a} w={1} />
      <Over side={side} y={left ? [359.600, 359.200] : [357.800, 359.800]} c={c} w={1.600} bow={left ? 1.500 : 2.100} cloth="satin" />
      {/* a blossom on the toe */}
      <g transform={left ? "translate(110.400 371)" : "translate(151.500 370.300) rotate(16)"}>{[0, 72, 144, 216, 288].map((q) => <path key={q} d="M0 0C-2.300-1-2-3.500-.500-3.800L0-3.300 .500-3.800C2-3.500 2.300-1 0 0Z" transform={`rotate(${q})`} fill={a} stroke={threadOf(a)} strokeWidth="0.35" />)}<circle r="1.100" fill={WHITE} stroke={threadOf(a)} strokeWidth="0.35" /></g>
      <circle cx={left ? 104.200 : 146.300} cy={left ? 361.400 : 361.600} r="1.150" fill={WHITE} stroke={threadOf(a)} strokeWidth="0.45" />
    </g>
  );
});
const sandals = shoe("sandals", "ribbon sandals", [["#f6a9c7", "#fffafd"], ["#e8c27f", "#fff1d9"], ["#fffafd", "#c9b1ee"]], ({ c, a, side, k, left }) => {
  const tie = isPale(c) ? a : c, band = (pts, w = 2.200, q = c) => { const l = trace(pts, 8); return <g><path d={between(beside(l, w / 2), beside(l, w / 2 + 1))} fill="#8a2f4e" opacity="0.26" /><path d={between(beside(l, -w / 2), beside(l, w / 2))} fill={q} stroke={threadOf(q)} strokeWidth="0.750" /><path d={through(beside(l, -w * 0.18).slice(1, 6))} fill="none" stroke="#fff" strokeWidth="0.500" opacity="0.6" /></g>; };
  return (
    <g>
      {/* woven sole, under the foot: her toes stay bare */}
      <Sole side={side} c="#e6cba0" thick={4.200} out={0.2} ridges bare /><path d={between(toeOf(side).map(([x, y]) => [x, y - 0.3]), toeOf(side).map(([x, y]) => [x, y + 0.9]))} fill={c} stroke={threadOf(c)} strokeWidth="0.500" />
      {band(left ? "M101 370.500C104 366.200 114.500 366 119.200 370" : "M144.500 374.600C146.500 369 151.500 365.700 157.200 366.600", 2.800)}
      {band(left ? "M102.200 367C106 361.500 113 361.300 118.300 366.500" : "M139 373.500C141.500 367 147 362.800 152.500 363.500", 2.200)}
      {!left && band("M133.700 367.500C134.800 363 135.300 359.500 135.300 355.500", 1.800)}
      {band(left ? "M105.300 354.200C108.500 356.800 112.500 356.800 115.500 354" : "M134.900 354.500C138.500 357.200 142.500 357 145.500 354.300", 2, tie)}
      {band(left ? "M105 349C108 351.500 112.500 351.500 115.200 348.800" : "M135.300 349C138.500 351.500 142.200 351.300 145 348.800", 1.800, tie)}
      <Bow id={`b${k}`} x={left ? 107.500 : 143.800} y={350.500} s={0.44} c={tie} tails={1.500} droop={4} turn={left ? -8 : 6} />
      <g transform={left ? "translate(110.300 368)" : "translate(149.500 367.600) rotate(14)"}>{[0, 72, 144, 216, 288].map((q) => <path key={q} d="M0 0C-2.100-1-1.800-3.200 0-3.500 1.800-3.200 2.100-1 0 0Z" transform={`rotate(${q})`} fill={isPale(c) ? a : a} stroke={threadOf(a)} strokeWidth="0.35" />)}<circle r="1" fill="#f3c14b" stroke="#a86d1c" strokeWidth="0.3" /></g>
    </g>
  );
});

export const SOCKS = [frillsocks, kneesocks, thighhighs, striped, tights, legwarmers];
export const SHOES = [maryjanes, boots, longboots, sneakers, platforms, pointes, slippers, loafers, clothshoes, sandals];
