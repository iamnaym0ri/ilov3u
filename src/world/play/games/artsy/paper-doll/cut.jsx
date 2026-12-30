// Cutting clothes to her: bodices with necklines, sleeves that follow her arms, skirts and trousers, collars and waistbands, and the
// shadow all of that throws on her. Her measurements come from shape.js, cloth and trims from sew.jsx.
import { BODY, armAcross, armAt, armEdges, legAt, legPath, torsoAt } from "./shape.js";
import { Bow, Bows, Button, Buttons, Crease, Gem, Hang, Lace, Print, Roses, Leaves, Knit, Printed, Weave, Ruffle, STAR, Shadow, Sparkles, Stitch, Vine, beside, between, blend, calm, headings, lengthOf, nick, road, strip, chance, clamp, drape, dusk, ease, evenly, glow, isDark, isPale, lerp, n2, own, p2, pen, put, steps, threadOf, through, trace } from "./sew.jsx";

const fn = (v) => (typeof v === "function" ? v : () => v);
/** Her outer edges at any height, from neck to ankle. */
export const bodyAt = (y) => (y < 204 ? torsoAt(y) : [legAt("left", y)[0], legAt("right", y)[1]]);
/** Her side from y0 to y1 as points; `grow`: how far from the skin. which: 0 left, 1 right. */
export const flank = (which, y0, y1, grow = 0.7, n = 9) => steps(n, y0, y1).map((y) => [bodyAt(y)[which] + (which ? 1 : -1) * fn(grow)(y), y]);
/** A path moved point by point (only M, L, C, Q). */
export const warp = (d, move) => d.replace(/(-?\d*\.?\d+)[ ,]+(-?\d*\.?\d+)/g, (_, x, y) => p2(...move([Number(x), Number(y)])));

// ---------------------------------------------------------------- bodices
/** Necklines, from her left shoulder (as one sees it) to the right one. */
export const NECKS = {
  crew: "M111.400 137.700C112.200 142.600 116 146 120.600 146.200 125.600 146 129.600 142 130.400 135.500",
  round: "M109.600 139C110.300 147 115.200 151.800 120.900 151.800 127 151.600 131.600 146 132.600 136.900",
  scoop: "M108.400 139.600C108.600 149.500 113.400 156.600 121 156.600 128.400 156.400 133.200 149 133.900 137.500",
  v: "M110.400 138.300C112 145.500 116.200 153.600 121 160.800 124.600 153 129 144.600 131.400 135.900",
  square: "M108.600 139.400C108.500 145.500 108.800 151 109.300 156.400 117 158.200 126.500 157.600 133.300 155.300 133.700 149 133.700 143 133.200 137.200",
};
/** Tops that end over the bust: from her left armpit to the right one. */
export const BUSTS = {
  off: "M101.200 157.500C107 155 114 155.500 121 157 128 155.200 135 152.600 141 153.600",
  sweetheart: "M101.400 160.600C104 156 109.600 154.400 114.200 156.600 117.600 158.300 119.700 161 121 163.600 122.700 160.300 125.700 157 129.600 155.200 134 153.200 138.600 153.900 141 157.200",
  straight: "M101.400 160C108 157.600 114 157.400 121 157.800 128 157.200 134.600 156 141 157",
  scallop: "M101.400 160.400C104 155.400 110.800 154.600 114.800 157.600 118.400 160 123.600 159.600 126.800 156.600 130.600 153.200 138.200 153 141 157.200",
};
const ARM_L = "M100.800 143.500", IN_L = "103.200 152 102 160", OUT_R = "140 140.300";
/** The outline of a top: down to `hem`, `grow` from the skin. neck: from NECKS, or a path of your own; strapless: from BUSTS. */
export function bodicePath({ neck = "round", hem = 184, grow = 0.7, sag = 2, tilt = 0 }) {
  const bust = BUSTS[neck], cut = bust ?? NECKS[neck] ?? neck, first = cut.match(/M(-?[\d.]+) (-?[\d.]+)/), rest = cut.replace(/M-?[\d.]+ -?[\d.]+/, "");
  const right = flank(1, bust ? 159 : 161, hem + tilt / 2, grow), left = flank(0, hem - tilt / 2, bust ? 162 : 163.6, grow);
  const low = [(left[0][0] + right.at(-1)[0]) / 2, hem + sag * 2];
  const end = `${through(right, false)}Q${p2(...low)} ${p2(...left[0])}${through(left, false)}`;
  if (bust) return `M${first[1]} ${first[2]}${rest}${end}Z`;
  return `${ARM_L}L${first[1]} ${first[2]}${rest}L${OUT_R}C137.400 146 138 154 ${p2(...right[0])}${end}C102 158 ${IN_L.split(" ").slice(0, 2).join(" ")} 100.800 143.500Z`;
}
/** The cloth of a bodice, for its light and its print. */
export const torsoDrape = ({ hem = 184, grow = 0.7, top = 142, sag = 2, tilt = 0, folds = 1, ...more }) => {
  const down = (which) => steps(12, top, hem + ((which ? 1 : -1) * tilt) / 2).map((y) => [y < 162 ? (which ? 140 : 101) : bodyAt(y)[which] + (which ? 1 : -1) * fn(grow)(y), y]);
  return drape({ edges: [down(0), down(1)], sag: [[0, 1], [0.5, 1.6], [1, sag]], folds, ...more });
};
/** What makes cloth lie on her: the light on the bust, the shade under it, the pull at the waist. loose: a wide top has softer ones. */
export const Bust = ({ c, y = 0, o = 1, loose = 0 }) => {
  const shade = dusk(c, 0.7), lit = glow(c, isDark(c) ? 0.4 : 0.8), pale = isPale(c) ? 0.8 : 1;
  return (
    <g transform={y ? `translate(0 ${y})` : undefined} opacity={o}>
      {[0, 1].map((k) => <path key={k} d={k ? "M103 166.600C107 170.800 115.400 171.200 120.800 166.400 115.800 173.400 106.400 173.600 103 166.600ZM121 166.200C126 170.400 134.800 169.400 139.600 163.800 136.800 171.600 126.400 172.600 121 166.200Z" : "M103.400 168.600C108 172 115.600 171.800 119.800 168.600 115.600 172.600 107.600 173.200 103.400 168.600ZM122.200 168.400C127 171.200 134.200 170.200 138.600 166 135 171 127 172.400 122.200 168.400Z"} fill={shade} opacity={(k ? 0.24 : 0.34) * pale} />)}
      <defs><radialGradient id={`bust${c.slice(1)}`}><stop offset="0" stopColor={lit} stopOpacity={n2(0.6 * (1 - loose * 0.5))} /><stop offset="1" stopColor={lit} stopOpacity="0" /></radialGradient></defs>
      <ellipse cx="109.500" cy="160.500" rx="7" ry="5.500" fill={`url(#bust${c.slice(1)})`} /><ellipse cx="129" cy="158.700" rx="7" ry="5.500" fill={`url(#bust${c.slice(1)})`} />
    </g>
  );
};
/** Little creases where a fitted waist is pulled in. */
export const Waist = ({ c, y = 180, o = 0.6 }) => <path d={[["M105.600 0C108 -.800 110.500 -.600 113 .600", 0.6], ["M105.200 -3.500C107.500 -5 109.500 -5.200 111.500 -4.600", 0.45], ["M134.800 -.500C132 -1.600 129.500 -1.400 127 0", 0.6], ["M135.400 -4C133.600 -5.400 131.600 -5.800 129.600 -5.400", 0.45]].map(([d, w]) => pen(trace(warp(d, ([a, b]) => [a, b + y])), w, 1, 0, 0.1)).join("")} fill={threadOf(c)} opacity={o} />;

// ---------------------------------------------------------------- on her arms
/** Down an arm (its upper half): p(q, s) is `s` down from the shoulder and `q` outwards. */
export function onArm(side) {
  const a = armAt(side, 0), b = armAt(side, 0.4999), l = Math.hypot(b.x - a.x, b.y - a.y), dx = (b.x - a.x) / l, dy = (b.y - a.y) / l, w = side === "left" ? -1 : 1;
  const ox = w * dy, oy = -w * dx, p = ([q, s]) => [a.x + q * ox + s * dx, a.y + q * oy + s * dy];
  return { p, path: (d) => warp(d, p), pts: (d, per) => trace(d, per).map(p), out: [ox, oy], down: [dx, dy], side };
}
/** The shade a sleeve's end throws on her arm. */
export const ArmShade = ({ side, t, long = 0.12, o = 0.42 }) => {
  const end = Math.min(1, t + long), at = (k) => { const { out, in: inner } = armEdges(side, Math.max(0.151, k), Math.max(0.1511, k), 0.2); return [out[0], inner[0]]; };
  const [a, b] = at(t - 0.03), [c, e] = at(end), p = armAt(side, t - 0.01), q = armAt(side, end), id = `as${side}${n2(t * 100)}`.replace(".", "_");
  if (t < 0.5 && end > 0.5) return <ArmShade side={side} t={t} long={Math.max(0.02, 0.499 - t)} o={o} />;
  return (
    <g>
      <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1={n2(p.x)} y1={n2(p.y)} x2={n2(q.x)} y2={n2(q.y)}><stop offset="0" stopColor="#93344f" stopOpacity={o} /><stop offset="0.35" stopColor="#93344f" stopOpacity={o * 0.6} /><stop offset="1" stopColor="#93344f" stopOpacity="0" /></linearGradient></defs>
      <path d={`M${p2(...a)}L${p2(...c)}L${p2(...e)}L${p2(...b)}Z`} fill={`url(#${id})`} />
    </g>
  );
};
/** The roundness of something long (a sleeve, a stocking): in shade along its right side, in the light along its left. */
export const Round = ({ d, c, o = 1 }) => {
  const line = (u) => steps(7).map((v) => d.flat(u, v)), pale = isPale(c) ? 0.75 : 1;
  return <g><path d={between(line(0.6), line(1))} fill={dusk(c, 0.62)} opacity={n2(0.24 * o * pale)} /><path d={between(line(0.8), line(1))} fill={dusk(c, 0.85)} opacity={n2(0.26 * o * pale)} /><path d={between(line(0), line(0.1))} fill={dusk(c, 0.62)} opacity={n2(0.24 * o * pale)} /><path d={between(line(0.2), line(0.42))} fill={glow(c, isDark(c) ? 0.4 : 0.75)} opacity={n2(0.24 * o)} /></g>;
};
/**
 * A sleeve along her arm from t0 (0: the armhole) to t1 (0.5 the elbow, 1 the wrist). grow: how wide (a number, or a function of t).
 * folds: hanging folds at its end; elbow: creases where the arm bends.
 */
export function Sleeve({ id, side, t0 = 0, t1 = 0.4, grow = 1.2, folds = 1, elbow = t1 > 0.55, shade = true, children, d: ready, ...cloth }) {
  const d = ready ?? sleeveDrape({ side, t0, t1, grow, folds });
  const g = fn(grow), way = side === "left" ? 1 : -1;
  const creases = () => {
    const one = armAt(side, 0.5), r = one.r + g(0.5), inner = side === "left" ? [one.x + r * 0.9, one.y - 0.5] : [one.x - r * 0.4, one.y - r * 0.95];
    const rays = side === "left" ? [[-7, -3.4], [-8, 0.6], [-6.4, 4], [-4, 7]] : [[-2.4, 7], [1.6, 7.6], [5.4, 6], [6.6, 2.4]];
    return rays.map(([x, y], i) => pen([[inner[0], inner[1] + (side === "left" ? i - 1.5 : 0)], [inner[0] + x * 0.5 - way * 0.4, inner[1] + y * 0.42 + (side === "left" ? i - 1.5 : 0)], [inner[0] + x, inner[1] + y]], 0.75 - i * 0.06, 1, 0, 0.16)).join("");
  };
  return (
    <g>
      {shade && t1 < 0.95 && <ArmShade side={side} t={t1} />}
      <Hang id={id} d={d} top={0.28} form={0.3} {...cloth} />
      <Round d={d} c={cloth.c} />
      {elbow && <path d={creases()} fill={threadOf(cloth.c)} opacity="0.62" />}
      {children?.(d)}
    </g>
  );
}
export function sleeveDrape({ side, t0 = 0, t1 = 0.4, grow = 1.2, folds = 1, sag = 1.3, ...more }) {
  const { out, in: inner } = armEdges(side, t0, t1, grow), left = side === "left";
  if (t0 === 0) out[0] = left ? [102.9, 142.6] : [137.8, 139.4]; // on the bodice's shoulder
  return drape({ edges: left ? [out, inner] : [inner, out], sag: [[0, t0 === 0 ? 0.6 : sag], [0.5, sag * 0.6], [1, sag]], folds, deep: 1.4, over: 1.6, ...more });
}
/** A cuff or a band round an arm between two places. */
export const Cuff = ({ id, side, t0, t1, grow = 1.6, ...cloth }) => <Hang id={id} d={sleeveDrape({ side, t0, t1, grow, folds: 1 })} top={0.12} {...cloth} />;
/** The line round an arm at t, left to right, for lace and ruffles on a sleeve's end. */
export const roundArm = (side, t, grow = 1.2, bow = 1.3) => trace(armAcross(side, t, { grow, bow })).slice();

/** A puffed sleeve: a ball of cloth gathered into the armhole and into a cuff. size 1: up to a third of the upper arm. */
export function Puff({ id, side, c, size = 1, long = 1, print, cloth = "cotton", cuff, cuffTone = c, lace, seed = 1, drop = 0, bare = true }) {
  const arm = onArm(side), left = side === "left", next = chance(seed * 11 + (left ? 3 : 8)), z = size, L = 14.4 * long + drop;
  const ball = arm.path(`M1.400 ${-9.4 + drop}C${6 * z} ${-13 * z + drop} ${14.6 * z} ${-9 * z + drop} ${14.6 * z} ${0.4 + drop}C${14.6 * z} ${7 * long + drop} ${10.6 * z} ${11.6 * long + drop} 7 ${L}C3 ${L + 1.2} -2 ${L + 1.2} -5.800 ${L + 0.6}C${-9.2 * z} ${12 * long + drop} ${-9.4 * z} ${8 * long + drop} -6.600 ${4.6 * long + drop}C-4.800 ${1 + drop} -2.800 ${-5 + drop} 1.400 ${-9.4 + drop}Z`);
  const [cx, cy] = arm.p([3.4 * z, 2 + drop]), thread = threadOf(c), dark = isDark(c), pale = isPale(c), k = pale ? 0.75 : 1;
  const shade = dusk(c, 0.62), core = dusk(c, 1), lit = glow(c, dark ? 0.45 : 0.8);
  // creases that start at the cuff and at the armhole and run out over the ball
  const up = steps(6, -4.6, 6).map((q) => { const f = lerp(5, 9.5, next()) * long * z, b = (q - 0.6) * 0.34 * z; return [[q + (next() - 0.5) * 0.7, L + 0.4], [q + b * 0.8, L - f * 0.5], [q + b * 1.9, L - f]].map(arm.p); });
  const hole = trace(`M1.400 ${-9.2 + drop}C-2.800 ${-5 + drop} -4.800 ${1 + drop} -6.600 ${4.6 * long + drop}`, 8);
  const down = [0.12, 0.3, 0.46, 0.64, 0.8].map((t) => { const [q0, s0] = hole[Math.round(t * 8)], f = lerp(2.6, 5, next()) * z; return [[q0, s0], [q0 + f, s0 + f * lerp(-0.2, 0.55, t)]].map(arm.p); });
  const d = print && drape({ edges: left ? [arm.pts(`M${3 * z} ${-11 + drop}C${13 * z} ${-10 + drop} ${17 * z} ${2 + drop} 8 ${L + 1}`), arm.pts(`M1 ${-9 + drop}C-5 ${-2 + drop} ${-11 * z} ${8 + drop} -6 ${L + 1}`)] : [arm.pts(`M1 ${-9 + drop}C-5 ${-2 + drop} ${-11 * z} ${8 + drop} -6 ${L + 1}`), arm.pts(`M${3 * z} ${-11 + drop}C${13 * z} ${-10 + drop} ${17 * z} ${2 + drop} 8 ${L + 1}`)], folds: 1, sag: [[0, 1], [1, 1.4]] });
  const cuffT = (L - 1) / (left ? 74.2 : 79.8), cuffEnd = cuffT + (cuff ?? 0) / 76;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <radialGradient id={`${id}b`} gradientUnits="userSpaceOnUse" cx={n2(cx - 4.5 * z)} cy={n2(cy - 5 * z)} r={n2(19 * z)}>
          <stop offset="0" stopColor={lit} stopOpacity={n2(0.7 * k)} /><stop offset="0.34" stopColor={lit} stopOpacity="0" /><stop offset="0.5" stopColor={shade} stopOpacity="0" /><stop offset="0.82" stopColor={shade} stopOpacity={n2(0.55 * k)} /><stop offset="1" stopColor={core} stopOpacity={n2(0.75 * k)} />
        </radialGradient>
        <clipPath id={`${id}k`}><path d={ball} /></clipPath>
      </defs>
      {bare && <ArmShade side={side} t={cuff ? cuffEnd : cuffT} long={0.1} />}
      {lace && <Lace along={roundArm(side, cuffEnd - 0.004, 1.5)} depth={lace.depth ?? 3} pitch={lace.pitch ?? 3} c={lace.c ?? "#fffafd"} />}
      <path d={ball} fill={thread} stroke={thread} strokeWidth="1.7" />
      <g clipPath={`url(#${id}k)`}>
        <path d={ball} fill={c} />
        {print && <Printed id={`${id}q`} d={d} print={print} />}
        {[2, 1.1].map((w) => <path key={w} d={up.map((pts) => between(pts, beside(pts, (t) => (left ? 1 : -1) * -w * Math.sin(Math.PI * (0.1 + 0.9 * t)) ** 0.8 * (0.7 + t)))).join("")} fill={shade} opacity={n2(0.32 * k)} />)}
        {cloth === "satin" && <path d={pen(arm.pts(`M${8 * z} ${-6 + drop}C${12 * z} ${-2 + drop} ${11 * z} ${5 + drop} ${8 * z} ${9 + drop}`), 2.2, 0, 0)} fill="#fff" opacity="0.5" />}
        <path d={ball} fill={`url(#${id}b)`} />
      </g>
      <path d={`${up.map((pts) => pen(pts, 0.7, 1, 0, 0.1)).join("")}${down.map(([p, q]) => nick(p, q, 0.6, 0.3)).join("")}`} fill={thread} opacity="0.75" />
      {cuff && <Cuff id={`${id}u`} side={side} t0={cuffT} t1={cuffEnd} grow={1.7} c={cuffTone} />}
    </g>
  );
}
/** The same on both arms: `{both((side, id) => <Sleeve …/>)}`. The right arm lies further back. */
export const both = (draw) => ["right", "left"].map((side) => <g key={side}>{draw(side, side[0])}</g>);

/**
 * A wide sleeve that hangs from her arm (a robe's, a haori's). `Wide` is its front, over her arms; `WideBack` its back and lining, which
 * belongs into `draw`, behind her hand. deep: how far it hangs (1: to her knee).
 */
const wideEdges = (side, deep) => {
  const k = lerp(0.3, 1, deep);
  if (side === "left") {
    const outer = [[102.8, 142.600], [97.200, 145.200], [94.200, 153], [88.500, 168], [82.200, 186], [77.500, 204], [75.800, 215]];
    const inner = [[103.200, 162], [103.400, 168], [103.600, 180], [104, 194], [105, 208], [n2(106 + k), n2(212 + k * 18)], [n2(106 + k * 2), n2(214 + k * 34)]];
    return { L: outer, R: inner };
  }
  const outer = [[137.400, 139], [142.800, 141.200], [147, 151], [151.400, 163], [154.200, 171], [159.500, 164.500], [166, 154.600]];
  return { outer, L: [[138.600, 158], [140.500, 168], [143.500, 180], [147.500, n2(188 + k * 12)], [150, n2(190 + k * 27)]], fold: [n2(171 + k * 3), n2(168 + k * 46)] };
};
/** Its front hem on the left arm: from her wrist down to the point that hangs. */
const wideHem = (deep) => { const { L, R } = wideEdges("left", deep), a = L.at(-1), b = R.at(-1); return trace(`M${p2(...a)}C${p2(a[0] + 5, a[1] + 0.5)} ${p2(lerp(a[0], b[0], 0.55), lerp(a[1], b[1], 0.25))} ${p2(...b)}`, 14); };
export function WideBack({ side, c, lining, deep = 1, id }) {
  if (side === "right") return null;
  const hem = wideHem(deep), low = hem.map(([x, y], i) => { const t = i / (hem.length - 1); return [x - 1 + t, y + Math.sin(Math.PI * t ** 0.8) * 13 * deep]; });
  return (
    <g strokeLinejoin="round">
      <path d={between(hem.map(([x, y]) => [x, y - 6]), low)} fill={dusk(lining, 0.35)} stroke={threadOf(lining)} strokeWidth="1" />
      <Shadow a={hem} b={low} c={lining} o={0.55} t={1} />
      <path d={between(beside(low, -1.600), low)} fill={c} stroke={threadOf(c)} strokeWidth="0.4" />
    </g>
  );
}
export function Wide({ side, c, a, lining = a, deep = 1, id, print, cloth = "cotton", trim = 4, vine }) {
  const e = wideEdges(side, deep), thread = threadOf(c), k = lerp(0.3, 1, deep);
  if (side === "left") {
    const rim = wideHem(deep), up = beside(rim, -trim), shape = `${through(e.L)}${through(rim, false)}${through([...e.R].reverse(), false)}Z`;
    const d = drape({ edges: [e.L, e.R], sag: [[0, 0.4], [1, 0]], folds: [[0.4, 0.3, 1], [0.7, 0.12, 1.4]], over: 1.6, deep: 1 });
    return (
      <g>
        <Shadow a={rim} b={rim.map(([x, y]) => [x + 1, y + 5])} c="#93344f" o={0.4} />
        <Hang id={`${id}s`} d={d} shape={shape} c={c} cloth={cloth} print={print} top={0.24} />
        <path d={between(up, rim)} fill={a} stroke={threadOf(a)} strokeWidth="0.55" strokeLinejoin="round" />
        {vine && <Vine along={beside(rim, -trim / 2)} c={vine} size={trim / 7} every={6} seed={3} />}
      </g>
    );
  }
  const [fx, fy] = e.fold, top = e.outer.at(-1), low = e.L.at(-1);
  // from the wrist the cloth falls straight down; one looks a little into its mouth
  const shape = `${through(e.outer)}C${p2(top[0] + 3, top[1] + 16)} ${p2(fx - 0.5, fy - 22)} ${p2(fx, fy)}C${p2(fx - 7, fy + 6 * k)} ${p2(low[0] + 6, low[1] + 5 * k)} ${p2(...low)}${through([...e.L].reverse(), false)}Z`;
  const mouth = `M${p2(top[0], top[1])}C${p2(top[0] + 8, top[1] + 12)} ${p2(fx + 9, fy - 24)} ${p2(fx + 5, fy - 5)}C${p2(fx + 3.5, fy - 1)} ${p2(fx + 1.5, fy + 0.5)} ${p2(fx, fy)}C${p2(fx - 0.5, fy - 22)} ${p2(top[0] + 3, top[1] + 16)} ${p2(...top)}Z`;
  const d = drape({ edges: [e.L, [[142.800, 141.200], [150, 160], [155.500, 172], [163, 170], [n2(fx - 1), n2(fy - 26)], [fx, fy]]], sag: [[0, 0], [1, 5 * k]], folds: 1 });
  const line = trace(`M${p2(...top)}C${p2(top[0] + 3, top[1] + 16)} ${p2(fx - 0.5, fy - 22)} ${p2(fx, fy)}`, 12);
  const falls = [[[157, 176], [159, fy - 26], [156, fy - 2]], [[162, 170], [165.5, fy - 28], [163.5, fy + 1]], [[153, 183], [153.5, fy - 18], [151.5, fy - 2]], [[166.5, 164], [170, fy - 30], [169, fy - 3]]];
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={mouth} fill={dusk(lining, 0.55)} stroke={thread} strokeWidth="0.8" />
      <Hang id={`${id}s`} d={d} shape={shape} c={c} cloth={cloth} print={print} top={0.2} />
      {falls.map((pts, i) => <g key={i}><path d={between(evenly(pts, 6), beside(evenly(pts, 6), (t) => 3.4 * Math.sin(Math.PI * t * 0.75)))} fill={dusk(c, 0.75)} opacity="0.32" /><path d={between(beside(evenly(pts, 6), -0.2), beside(evenly(pts, 6), (t) => -2.2 * Math.sin(Math.PI * t * 0.8)))} fill={glow(c, 0.6)} opacity="0.3" /><path d={pen(evenly(pts, 6), 0.8, 0.2, 0.9, 0.7)} fill={thread} opacity="0.7" /></g>)}
      <path d={between(line, beside(line, trim * 0.9))} fill={a} stroke={threadOf(a)} strokeWidth="0.55" />
      {vine && <Vine along={beside(line, trim * 0.45)} c={vine} size={trim / 7} every={6} seed={5} />}
    </g>
  );
}

// ---------------------------------------------------------------- skirts and trousers
/** A skirt's cloth: `half` = half its width at the hem; bell: how soon it opens (0.5 straight, more: a bell); swing: the hem swings aside. */
export function skirtDrape({ top = 181.4, hem = 260, half = 36, bell = 0.55, sag = 5, folds = 7, hug = 0, swing = 0, waist = 0.6, cx = 119.6, tilt = -1, ...more }) {
  const [l, r] = bodyAt(top), wl = l - waist, wr = r + waist, tall = hem - top;
  // over her hips it lies on her, below them it never comes in again
  const over = [top + 6, top + 13, top + 20, top + 28].filter((y) => y < hem - 12), ys = [top, ...over, ...steps(4, over.at(-1) ?? top, hem).slice(1)];
  let l0 = 999, r0 = -999;
  const rows = ys.map((y) => {
    const v = (y - top) / tall, open = hug ? clamp((v - hug) / (1 - hug)) ** 1.3 : lerp(v, Math.sin((v * Math.PI) / 2), clamp((bell - 0.5) * 2, -1, 1));
    const [bl, br] = bodyAt(Math.min(y, 214)), at = cx + swing * v * v;
    l0 = Math.min(l0, lerp(wl, at - half, open), bl - (y === top ? waist : 0.75)); r0 = Math.max(r0, lerp(wr, at + half, open), br + (y === top ? waist : 0.75));
    return [y, l0, r0, lerp(1.6, sag, v ** 0.8)];
  });
  return drape({ rows, folds, tilt, ...more });
}
/** The dark inside of a skirt behind her legs. */
export const Inside = ({ d, c, id, up = 1.5, from = 0.35, tone = 0.8 }) => {
  const back = steps(12).map((u) => { const [x, y] = d.flat(u, 1); return [lerp(x, d.flat(0.5, 1)[0], 0.03), y - up - Math.cos((u - 0.5) * Math.PI) * 1.2]; }), side = (at, way, v0, v1, first) => through(steps(5, v0, v1).map((v) => { const [x, y] = at(v); return [x + way * 0.7, y]; }), first), dark = dusk(c, tone);
  return (
    <g>
      <defs><linearGradient id={`${id}i`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={dusk(c, 1)} /><stop offset="1" stopColor={dark} /></linearGradient></defs>
      <path d={`${side(d.left, 1, from, 0.97, true)}${through(back, false)}${side(d.right, -1, 0.97, from, false)}Z`} fill={`url(#${id}i)`} stroke={threadOf(c)} strokeWidth="0.7" strokeLinejoin="round" />
      <path d={steps(6, 0.12, 0.88).map((u) => { const a = back[Math.round(u * 12)]; return pen([[lerp(a[0], 120, 0.25), a[1] - 26], [lerp(a[0], 120, 0.06), a[1] - 10], a], 0.9, 0, 1, 0.9); }).join("")} fill={dusk(c, 1)} opacity="0.7" />
    </g>
  );
};
/** The shade a hem throws on her legs (and on her socks). */
export const LegShade = ({ y, long = 13, o = 0.34, id = "sh" }) => (
  <g>
    <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={y - 4} x2="0" y2={y + long}><stop offset="0" stopColor="#8a2f4e" stopOpacity={o} /><stop offset="0.45" stopColor="#8a2f4e" stopOpacity={o * 0.7} /><stop offset="1" stopColor="#8a2f4e" stopOpacity="0" /></linearGradient></defs>
    {["left", "right"].map((side) => <path key={side} d={legPath(side, Math.max(218, y - 12), Math.min(352, y + long), { grow: 0.3 })} fill={`url(#${id})`} />)}
  </g>
);
/** One trouser leg: from the waist to `hem`; grow: how wide (a number, or a function of the height). */
export function legDrape(side, { top = 181.4, hem = 344, grow = 1.4, folds = 1, sag = 2, waist = 0.6, ...more }) {
  const g = fn(grow), left = side === "left", ys = steps(top < 200 ? 40 : 16, top, hem);
  const outer = ys.map((y) => [bodyAt(y)[left ? 0 : 1] + (left ? -1 : 1) * (y < 196 ? waist : lerp(waist, g(y), clamp((y - 196) / 22))), y]);
  const inner = ys.map((y) => { const mid = 120.1; return [y < 218 ? mid : (left ? Math.min : Math.max)(mid, legAt(side, y)[left ? 1 : 0] + (left ? 1 : -1) * lerp(0.4, g(y), clamp((y - 218) / 30))), y]; });
  return drape({ edges: left ? [outer, inner] : [inner, outer], sag: [[0, 0.8], [1, sag]], folds, deep: 1.4, over: 1.6, close: top < 200 && hem > 280 ? 2.4 : 1, ...more });
}

// ---------------------------------------------------------------- waistbands, collars, straps
/** A band round her at a height: a waistband, a belt, a sash. */
export function Band({ id, y0 = 179.5, y1 = 184, grow = 1, sag = 1.6, c, tilt = -0.5, line = 0.8, cloth = "cotton", children, folds = 1, ...more }) {
  const d = drape({ rows: steps(2, y0, y1).map((y) => { const [l, r] = bodyAt(y); return [y, l - fn(grow)(y), r + fn(grow)(y), sag]; }), folds, tilt, tiltTop: tilt, deep: 0.6, over: 1 });
  return <g><Hang id={id} d={d} c={c} cloth={cloth} top={0.1} line={line} {...more} />{children?.(d)}</g>;
}
/** A shadow just under a band or a hem (points, left to right). */
export const Under = ({ along, long = 5, c, o = 0.34 }) => <Shadow a={along} b={along.map(([x, y]) => [x, y + long])} c={c} o={o} n={3} t={0.9} />;
/** A flat collar with round ends (Peter Pan); lace: an edge on it; points: pointed ends instead. */
export function Collar({ id, c = "#fffafd", lace, points = false, wide = 1, y = 0, line = 1, band = 0 }) {
  const thread = threadOf(c), w = wide;
  const left = points ? `M110.800 137.200C112.400 141.200 116 144.600 120.700 145.600L${n2(114 - w)} ${n2(152 + 5 * w)}C110.400 151 ${n2(108.4 - w)} 146 107.600 140.300Z` : `M110.900 137.200C112.400 141.300 116 144.800 120.800 145.700C120.600 ${n2(149 + 2 * w)} ${n2(118 - w)} ${n2(152 + 2.4 * w)} ${n2(113.4 - w)} ${n2(152 + 2 * w)}C${n2(108.6 - 1.4 * w)} ${n2(151.4 + w)} ${n2(106.4 - 2 * w)} 146 ${n2(106.6 - w)} ${n2(140.8 + 0.4 * w)}Z`;
  const right = points ? `M130.800 134.900C129.800 139.600 126 144.200 120.700 145.600L${n2(127.6 + w)} ${n2(150.4 + 5 * w)}C131.200 149 ${n2(133 + w)} 144 133.800 138Z` : `M130.700 134.900C129.800 139.800 126 144.400 120.800 145.700C121.400 ${n2(149 + 2 * w)} ${n2(124 + w)} ${n2(151.6 + 2 * w)} ${n2(128.6 + w)} ${n2(150.8 + 2 * w)}C${n2(133 + 1.4 * w)} ${n2(150 + w)} ${n2(135.4 + 2 * w)} 144.400 ${n2(134.800 + w)} ${n2(138.2 + 0.4 * w)}Z`;
  const outer = (d) => trace(d).slice(points ? 8 : 9);
  return (
    <g transform={y ? `translate(0 ${y})` : undefined} strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id={`${id}l`} x1="0.1" y1="0" x2="0.8" y2="1"><stop offset="0" stopColor={dusk(c, 0.4)} /><stop offset="0.3" stopColor={c} /><stop offset="0.75" stopColor={c} /><stop offset="1" stopColor={dusk(c, 0.3)} /></linearGradient>
        <linearGradient id={`${id}r`} x1="0.9" y1="0" x2="0.3" y2="1"><stop offset="0" stopColor={dusk(c, 0.5)} /><stop offset="0.4" stopColor={dusk(c, 0.06)} /><stop offset="1" stopColor={dusk(c, 0.36)} /></linearGradient>
      </defs>
      <path d={left + right} transform="translate(.700 1.500)" fill={dusk(c, 1)} opacity="0.3" />
      {lace && [left, right].map((d, i) => { const pts = outer(d); return <Lace key={i} along={i ? pts : [...pts].reverse()} depth={i ? -(lace.depth ?? 2.4) : lace.depth ?? 2.4} pitch={lace.pitch ?? 2.7} c={lace.c ?? c} />; })}
      {[[right, "r"], [left, "l"]].map(([d, k]) => <path key={k} d={d} fill={`url(#${id}${k})`} stroke={thread} strokeWidth={n2(0.7 * line)} />)}
      <path d={through(beside(outer(left), 0.9))} fill="none" stroke={thread} strokeOpacity="0.5" strokeWidth="0.32" strokeDasharray="1.100 0.700" />
      <path d={through(beside(outer(right), -0.9))} fill="none" stroke={thread} strokeOpacity="0.5" strokeWidth="0.32" strokeDasharray="1.100 0.700" />
      {band > 0 && <Hang id={`${id}n`} d={drape({ rows: [[135.6 - band, 113.4, 128.2, 2], [139, 111.6, 130.2, 6.6]], folds: 1, tilt: -2, tiltTop: -1.5 })} c={c} top={0} line={0.8} />}
    </g>
  );
}
/** A collar that stands round her neck, from y0 down to y1; wide: how much it stands off below. */
export function Stand({ id, y0 = 133, y1 = 141.500, wide = 0, c, sag = 3.400, children, ...cloth }) {
  const x0 = 113.400 - wide * 0.3, x1 = 128.500 + wide * 0.3, x2 = 110.900 - wide, x3 = 130.900 + wide;
  const d = drape({ rows: [[y0, x0, x1, sag * 0.55], [lerp(y0, y1, 0.5), lerp(x0, x2, 0.42), lerp(x1, x3, 0.42), sag * 0.8], [y1, x2, x3, sag]], folds: 1, tilt: -2, tiltTop: -0.900 });
  const [a, b, e, f] = [d.left(0), d.right(0), d.right(1), d.left(1)], top = d.round(0, 6), low = d.round(1, 6);
  const shape = `M${p2(a[0] + 0.1, a[1] + 1.800)}Q${p2(a[0] + 0.2, a[1])} ${p2(...top[1])}${through(top.slice(1, -1), false)}Q${p2(b[0] - 0.2, b[1])} ${p2(b[0] - 0.1, b[1] + 1.800)}Q${p2(lerp(b[0], e[0], 0.45), lerp(b[1], e[1], 0.55))} ${p2(...e)}${through([...low].reverse().slice(1, -1), false)}L${p2(...f)}Q${p2(lerp(a[0], f[0], 0.45), lerp(a[1], f[1], 0.55))} ${p2(a[0] + 0.1, a[1] + 1.800)}Z`;
  return <g><path d={through(low.map(([x, y]) => [x, y + 0.900]))} fill="none" stroke={dusk(c, 1)} strokeWidth="1.800" opacity="0.3" /><Hang id={id} d={d} shape={shape} c={c} top={0} line={0.9} {...cloth} />{children?.(d)}</g>;
}
/** A strap over a shoulder: a ribbon between two points. */
export const Strap = ({ a, b, w = 2, c, bend = 0 }) => { const pts = [a, [(a[0] + b[0]) / 2 + bend, (a[1] + b[1]) / 2], b], thread = threadOf(c); return <g><path d={between(beside(pts, -w / 2 - 0.35), beside(pts, w / 2 + 0.35))} fill={thread} /><path d={between(beside(pts, -w / 2), beside(pts, w / 2))} fill={c} /><path d={between(beside(pts, 0), beside(pts, w / 2))} fill={glow(c, 0.7)} opacity="0.6" /></g>; };
/** Laces crossed over a front: points of the left and right eyelets from top to bottom. */
export function Lacing({ left, right, c, w = 0.9, bow = true, id }) {
  const thread = threadOf(c), run = (a, b, k) => <g key={k}><path d={`M${p2(...a)}L${p2(...b)}`} stroke={thread} strokeWidth={w + 0.55} strokeLinecap="round" /><path d={`M${p2(...a)}L${p2(...b)}`} stroke={c} strokeWidth={w} strokeLinecap="round" /></g>;
  return (
    <g>
      {left.slice(0, -1).map((p, i) => <g key={i}>{run(right[i], left[i + 1], "a")}{run(p, right[i + 1], "b")}</g>)}
      {run(left[0], right[0], "t")}
      {[...left, ...right].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="0.75" fill={dusk(c, 0.9)} stroke={glow(c, 0.3)} strokeWidth="0.35" />)}
      {bow && <Bow id={`${id}w`} x={(left.at(-1)[0] + right.at(-1)[0]) / 2} y={left.at(-1)[1] + 0.6} s={0.26} c={c} cloth="cotton" />}
    </g>
  );
}

export { BODY, Bow, Bows, Button, Buttons, Crease, Gem, Hang, Lace, Print, Roses, Leaves, Knit, Printed, Weave, Ruffle, STAR, Shadow, Sparkles, Stitch, Vine, armAcross, armAt, armEdges, beside, between, blend, calm, headings, lengthOf, nick, road, strip, chance, clamp, drape, dusk, ease, evenly, glow, isDark, isPale, legAt, legPath, lerp, n2, own, p2, pen, put, steps, threadOf, through, torsoAt, trace };
