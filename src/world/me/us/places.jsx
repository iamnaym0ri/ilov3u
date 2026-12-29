// Where the walk goes (round 5): out of the village, through the orchard, over the brook, through the wood, up the hill where
// you see the sea, down to the beach and home through the fields. One round is LAP units, four minutes of walking, so nothing
// is seen twice in one look. Seven depths go by, each at its own share of their speed (`k`), and each is made of pieces: a
// piece is one still picture, and only those in sight or about to be are there at all (useWalk.js says which).
//
// Everything is placed by hand. x is along the road; the road itself rises and falls (`rise`), and every foot, post and wall
// near it stands on that same line.
import { memo, useMemo } from "react";
import { Blend } from "./blend.jsx";
import { AppleTree, Bakery, Bale, Barn, Basket, BeachThings, Birch, BoatAshore, Bunting, Church, Drift, Duck, DuneFence, Fern, Hives, Hut, Ladder, Lighthouse, Line, Mill, Mushrooms, Owl, Pole, Reeds, Sails, Scarecrow, Sheep, SheepHead, Spyglass, TableForTwo, TallFir, TwoBirds, Wall, Well, Willow, Woodpile, sized } from "./country.jsx";
import { Bench, BigTree, Bush, Cottage, Fence, FirTree, GRASS, House, LEAF, Lamp, Logs, Mailbox, OfTheSeason, PhoneBox, Signpost, Tent, at, pens, r } from "./road.jsx";
import { between, landAt, tone, under } from "./sky.js";

export const VIEW = 370; // the width of the scene, in the drawing's units
export const LAP = 5920; // one whole round
const CENTRE = VIEW / 2;
/** Where something `k` deep has to stand to be in the middle of the scene together with `x` by the road. */
const deep = (k) => (x) => CENTRE + k * (x - CENTRE);
const onFront = deep(1.6);

/** How fast each depth goes (the road is 1) and after how long it begins again. */
export const STRIPS = Object.freeze({
  clouds: { k: 0.045, lap: 1040 },
  far: { k: 0.08, lap: 1300 },
  hills: { k: 0.2, lap: LAP * 0.2 },
  mid: { k: 0.4, lap: LAP * 0.4 },
  near: { k: 1, lap: LAP },
  over: { k: 1, lap: LAP },
  front: { k: 1.6, lap: LAP * 1.6 },
});

// ---------- the lines of the land ----------

const TAU = Math.PI * 2;
/** A line through `points` ([x, height], in order), level at each of them, and round again after `lap`. */
function through(points, lap, waves = []) {
  const last = points.length - 1;
  return (x0) => {
    const x = ((x0 % lap) + lap) % lap;
    let i = last;
    while (i >= 0 && points[i][0] > x) i -= 1;
    const [ax, ay] = i < 0 ? [points[last][0] - lap, points[last][1]] : points[i];
    const [bx, by] = i === last ? [points[0][0] + lap, points[0][1]] : points[i + 1];
    const t = (x - ax) / (bx - ax || 1);
    const y = ay + (by - ay) * t * t * (3 - 2 * t);
    return waves.reduce((sum, [n, high, from]) => sum + Math.sin((x / lap) * n * TAU + from) * high, y);
  };
}
/** How high the road lies: over the bridge, up the hill. */
export const rise = through([[0, 0], [2378, 0], [2460, 10], [2542, 0], [3560, 0], [3780, 9], [3900, 13], [4020, 12], [4240, 2], [4360, 0]], LAP);
/** The back of the ground they walk on (up is less): just behind the road, or a field away. */
const BACK = through([[0, -15], [700, -14], [1330, -14], [1560, -22], [1980, -22], [2230, -15], [2460, -14], [2700, -15], [2900, -19], [3400, -18], [3620, -20], [3900, -24], [4060, -23], [4330, -14], [4600, -15], [4840, -11], [5120, -14], [5400, -21], [5760, -19]], LAP, [[37, 0.7, 0.4]]);
const EDGE = (x) => -7 - rise(x) + Math.sin((x / LAP) * 61 * TAU) * 0.6;
const KERB = (x) => 9.6 - rise(x) + Math.sin((x / LAP) * 47 * TAU + 1) * 0.6;
const MID = through([[60, -34], [230, -37], [400, -44], [560, -36], [760, -45], [930, -40], [1070, -27], [1150, -31], [1290, -44], [1450, -42], [1580, -31], [1690, -28], [1790, -18], [1880, -9], [2000, -7], [2090, -20], [2160, -23], [2250, -31], [2330, -36]], STRIPS.mid.lap, [[41, 0.8, 0]]);
const HILLS = through([[66, -64], [168, -74], [270, -61], [380, -72], [480, -84], [590, -62], [690, -78], [790, -86], [870, -60], [935, -32], [990, -14], [1160, -12]], STRIPS.hills.lap, [[29, 0.9, 1]]);
const SEA = -50; // the horizon
const PEAKS = through([[0, -62], [90, -74], [170, -96], [215, -86], [262, -112], [330, -80], [410, -92], [480, -66], [600, -58], [700, -57], [810, -62], [900, -84], [960, -76], [1040, -98], [1120, -76], [1220, -64]], STRIPS.far.lap, [[53, 1.1, 0], [97, 0.7, 2]]);
const ROLL = through([[0, 20], [900, 21], [2000, 19], [3300, 21], [4300, 18], [5400, 21], [6800, 17], [7600, 20], [8700, 21]], STRIPS.front.lap, [[59, 1.6, 0], [97, 0.8, 1]]);

/** The path along `line` from `from` to `to`, soft, in steps of about `step`. */
function along(line, from, to, step = 18.5) {
  const n = Math.max(1, Math.round(Math.abs(to - from) / step));
  const w = (to - from) / n;
  let d = `M${r(from)} ${r(line(from))}`;
  for (let i = 1; i <= n; i += 1) {
    const [a, b] = [from + (i - 1) * w, from + i * w];
    d += `Q${r((a + b) / 2)} ${r(2 * line((a + b) / 2) - (line(a) + line(b)) / 2)} ${r(b)} ${r(line(b))}`;
  }
  return d;
}
const land = (line, from, to, foot, step) => `${along(line, from, to, step)}V${foot}H${r(from)}Z`;
const smooth = (t) => ((v) => v * v * (3 - 2 * v))(Math.min(1, Math.max(0, t)));
/** How much sand there is by the road at `x`. */
const sandAt = (x) => smooth((x - 4260) / 150) * (1 - smooth((x - 5130) / 130));

// ---------- the light on it ----------

const RIDGE = { spring: "#8aa8c4", summer: "#86a9c6", autumn: "#9aa3bf", winter: "#b9c9dc", bare: "#9aa9bd" };
let made = 0;
/**
 * Everything the pieces are coloured with. The farther something stands, the more of the sky lies over it: `air(n)` are the
 * pens for a depth (0 by the road). A new look is only made when the light has changed enough to see.
 */
export function lookOf({ season, light, cast, foot, middle }) {
  const p = pens(light, cast);
  made += 1;
  const [far, mid, near] = landAt(season, light).map((c) => under(c, p.over));
  const haze = between(foot, middle, 0.25);
  const veil = (c, n) => between(c, haze, n);
  const air = (n) => {
    const thin = (l) => ({ ...l, stroke: veil(p.ink, n * 1.15) });
    return { ...p, t: (hex) => veil(p.t(hex), n), ink: veil(p.ink, n * 1.15), line: thin(p.line), thin: thin(p.thin) };
  };
  const sand = p.t(season === "winter" ? "#eeeae2" : "#f0dcb2");
  return {
    id: `l${made}`,
    season, light, p,
    mid: air(0.2), hills: air(0.45), far: air(0.62),
    ridge: veil(p.t(RIDGE[season]), 0.5), ridge2: veil(p.t(RIDGE[season]), 0.68),
    snowcap: veil(p.t("#ffffff"), 0.35),
    hill: veil(far, 0.34), hillLight: veil(far, 0.12), hillDark: veil(mid, 0.3),
    field: veil(mid, 0.13), fieldLight: veil(far, 0.06), fieldDark: veil(near, 0.14),
    near, sand, veil,
    sea: between(between(tone(season === "winter" ? "#6f9fb5" : "#4c9fc0", light, 0.62), foot, 0.3), middle, 0.12), seaFar: between(tone("#5aa9c8", light, 0.6), foot, 0.55),
    cloud: under(tone("#ffffff", light, 0.76), p.over), cloudShade: under(tone("#dbe6f0", light, 0.76), p.over),
    glint: light > 0.4 ? "#ffffff" : "#c9d5f2",
    road: p.t(season === "winter" ? "#f4f8fc" : "#f2dcb8"), roadEdge: p.t(season === "winter" ? "#cfdeea" : "#dcbd8f"),
  };
}
/** The ground by the road: grass, and sand near the sea. */
const groundAt = (look, x) => between(look.near, look.sand, sandAt(x));
function Ground({ id, look, from, to }) {
  const some = sandAt(from) > 0 || sandAt(to) > 0 || sandAt((from + to) / 2) > 0;
  if (!some) return { fill: look.near, defs: null };
  const n = 10;
  return {
    fill: `url(#${id})`,
    defs: (
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={from} x2={to} y1="0" y2="0">
          {Array.from({ length: n + 1 }, (_, i) => <stop key={i} offset={i / n} stopColor={groundAt(look, from + ((to - from) * i) / n)} />)}
        </linearGradient>
      </defs>
    ),
  };
}

// ---------- far away ----------

const ridge = (line, up) => (x) => line(x) + up;
function Far({ look, from, to }) {
  const { ridge: c, ridge2, snowcap, p } = look;
  const second = (x) => PEAKS(x + 210) * 0.8 - 14;
  // The high tops have snow on them.
  const caps = [];
  for (let x = Math.ceil(from / 4) * 4; x < to; x += 4) if (PEAKS(x) < -88) caps.push(x);
  const runs = [];
  for (const x of caps) (runs.length && x - runs.at(-1).at(-1) <= 4 ? runs.at(-1) : (runs.push([]), runs.at(-1))).push(x);
  // Its lower edge goes up and down by the same measure in every piece, and where the ridge falls below the snow, it runs out in a point.
  const low = (x) => { const t = (((x / 9) % 2) + 2) % 2; return Math.max(PEAKS(x), -89.5 + 6.5 * (t < 1 ? t : 2 - t)); };
  const town = 640;
  return (
    <>
      <path d={land(second, from, to, 30)} fill={ridge2} />
      <path d={land(PEAKS, from, to, 30, 9)} fill={c} />
      {runs.filter((run) => run.length > 3).map((run) => {
        const [a, b] = [run[0] - from < 4 ? from : run[0], to - run.at(-1) <= 4 ? to : run.at(-1)];
        let d = `${along(PEAKS, a, b, 6)}${b === to ? `L${r(b)} ${r(low(b))}` : ""}`;
        for (let i = Math.ceil(b / 9) - 1; i * 9 > a; i -= 1) d += `L${i * 9} ${r(low(i * 9))}`;
        return <path key={a} d={`${d}${a === from ? `L${r(a)} ${r(low(a))}` : ""}Z`} fill={snowcap} opacity=".85" />;
      })}
      {/* The sea lies in front of the far coast; the hills hide it nearly everywhere. */}
      <path d={`M${r(from)} ${SEA}H${r(to)}V30H${r(from)}Z`} fill={look.sea} />
      <path d={`M${r(from)} ${SEA}H${r(to)}V${SEA + 5}H${r(from)}Z`} fill={look.seaFar} />
      <path d={glints(from, to)} fill="none" stroke={look.glint} strokeWidth="1.300" strokeLinecap="round" opacity=".55" />
      {town > from && town < to && (
        <g transform={`translate(${town} ${SEA + 1})`}>
          <path d="M-46 0V-9h6v-5h7v5h6v-12l5-4 5 4v14h6v-9h8v-10h7v10h5v6h8v-13l4-6 4 6v13h7v6h6V0Z" fill={look.veil(p.t("#7d92b4"), 0.42)} />
          {p.lit > 0.35 && <path d="M-37-9h.01M-24-14h.01M-20-6h.01M-7-6h.01M3-12h.01M4-5h.01M13-8h.01M25-13h.01M25-6h.01M35-4h.01" stroke="#ffd977" strokeWidth="1.800" strokeLinecap="round" opacity={r(p.lit)} />}
        </g>
      )}
    </>
  );
}
const glints = (from, to) => {
  let d = "";
  for (let i = Math.ceil(from / 13); i * 13 < to; i += 1) d += `M${i * 13 + ((i * 37) % 9)} ${SEA + 9 + ((i * 53) % 31)}h${5 + ((i * 29) % 11)}`;
  return d;
};

// ---------- the hills ----------

/** A hedge with small round trees in it, along `line`, from `a` to `b`. */
const hedge = (line, a, b, every, size) => {
  let d = "";
  for (let i = 0, x = a; x < b; i += 1, x += every * (0.8 + ((i * 37) % 7) / 14)) d += `M${r(x)} ${r(line(x))}h.01`;
  return { d, size };
};
function Hills({ look, from, to }) {
  const { season, hills: p, light } = look;
  const green = look.veil(p.t(LEAF[season][1]), 0.08);
  const line = (dy) => (x) => HILLS(x) + dy;
  const tree = (x, dy, s) => <g key={`${x}${dy}`}><path d={`M${x} ${r(HILLS(x) + dy + 1)}v${-5 * s}`} stroke={green} strokeWidth={1.6 * s} strokeLinecap="round" /><ellipse cx={x} cy={r(HILLS(x) + dy - 9 * s)} rx={5.2 * s} ry={6 * s} fill={green} /></g>;
  const seen = (x) => x > from - 20 && x < to + 20;
  // Fields of three greens lie over the hills like a patchwork, each with its own side to the light.
  const fields = [[60, 74, 14, 40], [205, 66, 12, 34], [330, 84, 16, 44], [520, 70, 12, 36], [742, 88, 16, 42], [858, 50, 8, 26]];
  const rows = hedge(line(22), from, to, 9, 3);
  return (
    <>
      <path d={land(HILLS, from, to, 40)} fill={look.hill} />
      <path d={along(ridge(HILLS, 1), from, to)} fill="none" stroke={look.hillLight} strokeWidth="2" opacity={r(0.35 + light * 0.4)} />
      {fields.filter(([x, w]) => x + w > from - 5 && x - w < to + 5).map(([x, w, top, low], i) => (
        <path key={x} d={`${along(line(top), x - w / 2, x + w / 2)}L${r(x + w / 2 + 16)} ${r(HILLS(x + w / 2) + low)}${`Q${x} ${r(HILLS(x) + low + 7)} ${r(x - w / 2 + 6)} ${r(HILLS(x - w / 2) + low + 1)}`}Z`} fill={i % 2 ? look.hillDark : look.hillLight} opacity={i % 2 ? 0.5 : 0.8} />
      ))}
      <path d={rows.d} fill="none" stroke={green} strokeWidth="4.600" strokeLinecap="round" opacity=".55" />
      {[[102, 2, 1], [112, 3, 0.8], [252, 2, 0.9], [300, 6, 1.1], [311, 6, 0.8], [436, 3, 1], [620, 2, 0.9], [633, 3, 1.1], [651, 4, 0.8], [706, 2, 1], [718, 3, 0.8], [770, 1, 1.1], [834, 4, 0.9], [905, 2, 0.8], [1040, 1, 0.7]].filter(([x]) => seen(x)).map(([x, dy, s]) => tree(x, dy, s))}
      {[[176, 6, "#d6304f"], [189, 8, "#8f78c9"], [401, 5, "#d98a3f"], [566, 8, "#5f8fb8"], [578, 10, "#d6304f"], [872, 9, "#d98a3f"]].filter(([x]) => seen(x)).map(([x, dy, roof]) => (
        <g key={x} transform={`translate(${x} ${r(HILLS(x) + dy)}) scale(.52)`}>
          <path d="M-9 1v-11h18V1Z" fill={p.t("#fff1da")} />
          <path d="M-12-9 0-19 12-9Z" fill={p.t(roof)} />
          {p.lit > 0.45 && <path d="M-3-5h.01" stroke="#ffd977" strokeWidth="5" strokeLinecap="round" />}
        </g>
      ))}
    </>
  );
}

// ---------- the country behind the road ----------

const MILL = 1612;
function Mid({ look, from, to }) {
  const { season, mid: p, light } = look;
  const all = { p, season };
  const y = (x, dy = 0) => MID(x) + 1.5 + dy;
  const seen = (x, w = 40) => x > from - w && x < to + w;
  const put = (list, draw) => list.filter(([x]) => seen(x)).map((one) => draw(...one));
  const q = sized(p, 0.45);
  const sandy = (x) => smooth((x - 1800) / 70) * (1 - smooth((x - 2110) / 60));
  const water = p.t(season === "winter" ? "#d3e6f1" : "#8cc9e2");
  const some = sandy(from) + sandy(to) + sandy((from + to) / 2) > 0;
  const rowsOf = (cx, half) => [0, 1, 2].flatMap((row) => Array.from({ length: 6 - row }, (_, i) => [cx - half + (i + (row % 2) / 2) * ((half * 2) / 5.4), 3 + row * 9.5, 0.17 + row * 0.045]));
  return (
    <>
      {some && (
        <defs>
          <linearGradient id={`${look.id}mid${Math.round(from)}`} gradientUnits="userSpaceOnUse" x1={from} x2={to} y1="0" y2="0">
            {Array.from({ length: 11 }, (_, i) => <stop key={i} offset={i / 10} stopColor={between(look.field, look.veil(look.sand, 0.12), sandy(from + ((to - from) * i) / 10))} />)}
          </linearGradient>
        </defs>
      )}
      <path d={land(MID, from, to, 40)} fill={some ? `url(#${look.id}mid${Math.round(from)})` : look.field} />
      <path d={along(ridge(MID, 1), from, to)} fill="none" stroke={look.fieldLight} strokeWidth="1.800" opacity={r(0.4 + light * 0.4)} />

      {/* The village: a church, roofs of every colour, gardens between them. */}
      {put([[142, 10, 0.95, "#5f8fb8"], [168, 5, 1.1, "#d6304f"], [196, 9, 0.9, "#d98a3f"], [330, 9, 1, "#8f78c9"], [434, 8, 1.15, "#d6304f"], [466, 13, 0.95, "#d98a3f"], [492, 8, 1.05, "#5f8fb8"], [2306, 9, 1, "#d98a3f"]], (x, dy, s, roof) => <Cottage key={x} p={sized(p, 0.8)} x={x} y={y(x, dy)} s={s} roof={roof} />)}
      {seen(382, 60) && <Church p={q} season={season} x={382} y={y(382, 4)} s={0.62} />}
      {put([[120, 6, 0.36], [214, 6, 0.42], [262, 4, 0.36], [352, 9, 0.34], [412, 6, 0.38], [514, 7, 0.42], [556, 5, 0.36], [2266, 7, 0.4], [2338, 6, 0.36]], (x, dy, s) => <BigTree key={x} p={q} season={season} x={x} y={y(x, dy)} s={s} />)}
      {put([[288, 6, 0.46], [302, 8, 0.36], [582, 6, 0.42]], (x, dy, s) => <FirTree key={x} p={q} season={season} x={x} y={y(x, dy)} s={s} />)}

      {/* The orchard: small round trees in rows up the slope. */}
      {seen(785, 130) && rowsOf(785, 104).map(([x, dy, s], i) => seen(x, 20) && <AppleTree key={i} p={sized(p, 0.35)} season={season} n={5} x={x} y={y(x, dy)} s={s * 1.35} />)}

      {/* The brook comes down from the hills. */}
      {seen(1095, 90) && (
        <>
          <path d={`M1132 ${r(MID(1132) + 0.6)}C1120 ${r(MID(1120) + 7)} 1096 ${r(MID(1096) + 6)} 1088 ${r(MID(1088) + 14)}S1072 -4 1062 30H1128C1118 6 1112 ${r(MID(1112) + 26)} 1118 ${r(MID(1118) + 18)}S1138 ${r(MID(1138) + 8)} 1139 ${r(MID(1139) + 0.6)}Z`} fill={water} />
          <path d={`M1100 ${r(MID(1100) + 13)}h9M1093 ${r(MID(1093) + 20)}h12`} stroke={look.glint} strokeWidth="1.300" strokeLinecap="round" opacity=".8" />
        </>
      )}
      {put([[1026, 5, 0.4], [1156, 6, 0.44]], (x, dy, s) => <Willow key={x} p={q} season={season} x={x} y={y(x, dy)} s={s} />)}
      {put([[1178, 7, 0.4], [992, 6, 0.36]], (x, dy, s) => <BigTree key={x} p={q} season={season} x={x} y={y(x, dy)} s={s} />)}

      {/* The wood: a wall of firs, light ones behind, dark ones before them. */}
      {seen(1360, 190) && <path d={woodAt(1206, 1512, 0)} fill={look.fieldDark} />}
      {seen(1360, 190) && Array.from({ length: 22 }, (_, i) => [1208 + i * 14.3 + ((i * 37) % 7), 4 + ((i * 29) % 8), 0.34 + ((i * 53) % 9) * 0.017]).filter(([x]) => seen(x, 20)).sort((a, b) => a[1] - b[1]).map(([x, dy, s], i) => (i % 5 === 3 ? <BigTree key={x} p={q} season={season} x={x} y={y(x, dy)} s={s * 1.1} /> : <TallFir key={x} p={q} season={season} dark={i % 2} x={x} y={y(x, dy)} s={s * 0.86} />))}

      {/* The hill: the mill, sheep like small clouds, the valley falling away to the sea. */}
      {seen(MILL, 60) && <Mill p={sized(p, 0.62)} season={season} x={MILL} y={y(MILL, 3)} s={0.72} />}
      {put([[1560, 9], [1571, 13], [1640, 12], [1652, 9]], (x, dy) => (
        <g key={x} transform={`translate(${x} ${r(y(x, dy))}) scale(.26) translate(-22 -32)`}>
          <Sheep p={sized(p, 0.4)} />
        </g>
      ))}
      {put([[1540, 5, 0.38], [1700, 6, 0.3], [1716, 8, 0.36], [1772, 7, 0.28]], (x, dy, s) => <BigTree key={x} p={q} season={season} x={x} y={y(x, dy)} s={s} />)}
      {put([[1736, 9, 0.8, "#d6304f"], [1751, 11, 0.7, "#5f8fb8"]], (x, dy, s, roof) => <Cottage key={x} p={sized(p, 0.7)} x={x} y={y(x, dy)} s={s} roof={roof} />)}

      {/* The headland with its light. */}
      {seen(2104, 60) && <Lighthouse p={sized(p, 0.62)} x={2104} y={y(2104, 3)} s={0.66} />}
      {seen(2130, 30) && <Cottage p={sized(p, 0.8)} x={2130} y={y(2130, 4)} s={0.95} roof="#d6304f" />}
      {/* The surf at the foot of the low dunes. */}
      {seen(1980, 130) && <path d={along((x) => MID(x) - 1.500 + Math.sin(x / 7) * 0.7, Math.max(from, 1862), Math.min(to, 2052), 8)} fill="none" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" opacity={r(0.45 + light * 0.4)} />}

      {/* The fields: stripes over the slope, a barn. */}
      {seen(2214, 90) && <path d={[0, 1, 2, 3, 4, 5].map((i) => `M${2160 + i * 17} ${r(MID(2160 + i * 17) + 3)}Q${2162 + i * 20} -10 ${2146 + i * 25} 12`).join("")} fill="none" stroke={season === "summer" || season === "autumn" ? p.t("#e6c06a") : look.fieldDark} strokeWidth="4" strokeLinecap="round" opacity=".6" />}
      {seen(2236, 60) && <Barn p={sized(p, 0.55)} season={season} x={2236} y={y(2236, 6)} s={0.52} />}
    </>
  );
}
/** The dark under the trees of the wood. */
const woodAt = (a, b) => `${along((x) => MID(x) - 13 * smooth((x - a) / 30) * smooth((b - x) / 30), a, b, 12)}V10H${a}Z`;

// ---------- by the road ----------

/** Pebbles, tufts and wheel marks: always the same ones in the same places, other ones in every part of the country. */
function Marks({ look, from, to }) {
  const { p, season } = look;
  const pebbles = [], tufts = [], cobbles = [];
  for (let i = Math.floor(from / 23.125); i * 23.125 < to; i += 1) {
    const x = i * 23.125;
    const n = ((i % 256) + 256) % 256;
    const j = (n * 7919) % 97;
    if (x < from || x > 2374 && x < 2546) continue;
    const up = rise(x);
    const sand = sandAt(x);
    if (n % 3 === 0) pebbles.push(`M${r(x + (j % 13))} ${r(3 - up + (j % 7) * 0.8)}h.01`);
    if (sand < 0.3 && n % 3 === 1) tufts.push(`M${r(x)} ${r(EDGE(x) - 1)}l-2-5M${r(x + 2)} ${r(EDGE(x) - 1)}l.4-6.500M${r(x + 4)} ${r(EDGE(x) - 1)}l2.400-4.500`);
    if (sand < 0.3 && n % 5 === 2) tufts.push(`M${r(x)} ${r(15 - up)}l-1.600-4M${r(x + 2)} ${r(15 - up)}l.6-5M${r(x + 4)} ${r(15 - up)}l2-3.600`);
    // The village street has cobbles where the houses are.
    if (((x % LAP) + LAP) % LAP > 480 && ((x % LAP) + LAP) % LAP < 1290) for (let c = 0; c < 3; c += 1) cobbles.push(`M${r(x + c * 7.700 + (c % 2) * 2)} ${r(-2.500 + ((j + c * 5) % 4) * 3)}h${3 + ((j + c) % 3)}`);
  }
  return (
    <>
      <path d={cobbles.join("")} fill="none" stroke={look.roadEdge} strokeWidth="2" strokeLinecap="round" opacity=".62" />
      <path d={pebbles.join("")} stroke={p.t(season === "winter" ? "#c4d4e2" : "#d2b48c")} strokeWidth="3" strokeLinecap="round" />
      <path d={tufts.join("")} fill="none" stroke={p.t(GRASS[season])} strokeWidth="1.600" strokeLinecap="round" />
    </>
  );
}
/** The ground with the road on it, from `from` to `to`. */
function Road({ look, from, to, id, start = null, back = BACK }) {
  const { fill, defs } = Ground({ id, look, from, to });
  const { p, season } = look;
  // (The road reaches a hair farther than its ground, so where two pieces meet no green shines through.)
  const [a, b] = [start ?? from - 1.6, to + 1.6];
  return (
    <>
      {defs}
      <path d={land(back, from, to, 40)} fill={fill} />
      <path d={along(ridge(back, 0.8), from, to)} fill="none" stroke={between(p.t(LEAF[season === "spring" ? "summer" : season][2]), look.sand, sandAt((from + to) / 2) * 0.8)} strokeWidth="1.800" opacity=".6" />
      <path d={`${along(EDGE, a, b)}L${r(b)} ${r(KERB(b))}${along(KERB, b, a).replace(/^M/, "L")}Z`} fill={look.road} />
      <path d={along(EDGE, a, b)} fill="none" stroke={look.roadEdge} strokeWidth="1.800" />
      <path d={along(KERB, a, b)} fill="none" stroke={look.roadEdge} strokeWidth="1.800" opacity=".85" />
      <Marks look={look} from={start ?? from} to={to} />
    </>
  );
}
/** The foot of something beside the road at `x`, `b` farther back than the road's own edge. */
const by = (x, b = 0) => -8 - b - rise(x);

const BRIDGE = [2392, 2528];
/** The brook that goes under it, and the back half of the bridge. */
function Brook({ look }) {
  const { p, season } = look;
  const water = p.t(season === "winter" ? "#c7e0ef" : "#7fc0dd");
  const [a, b] = BRIDGE;
  const deck = (dy) => (x) => -rise(x) + dy;
  const posts = [2, 34, 68, 102, 134].map((v) => a + v);
  return (
    <>
      <path d={`M2466 ${r(BACK(2466) + 0.5)}C2470 -12 2446-12 2436-8 2424-3 2418 6 2404 40H2530C2520 12 2500 0 2492-7 2488-11 2494-12 2492 ${r(BACK(2492) + 0.5)}Z`} fill={water} />
      <path d="M2436-8C2424-3 2418 6 2404 40M2492-7C2500 0 2520 12 2530 40" fill="none" stroke={p.t(season === "winter" ? "#f8fbfe" : "#d9c49a")} strokeWidth="3" strokeLinecap="round" />
      <path d="M2440 17h16M2478 13h12M2462 24h20M2430 28h14M2498 25h12" stroke={p.t("#e8f6fc")} strokeWidth="1.800" strokeLinecap="round" />
      {/* Stones on both banks for the bridge to lie on. */}
      <path d={`M${a - 8} 14C${a - 9}-2 ${a + 8}-4 ${a + 12} 1L${a + 20} 14C${a + 16} 20 ${a - 4} 20 ${a - 8} 14ZM${b + 8} 14C${b + 9}-2 ${b - 8}-4 ${b - 12} 1L${b - 20} 14C${b - 16} 20 ${b + 4} 20 ${b + 8} 14Z`} fill={p.t("#c9c0cc")} {...p.line} />
      <path d={`M${a - 2} 8h8M${a + 4} 14h7M${b - 6} 8h8M${b - 11} 14h7`} stroke={p.t("#a69bae")} strokeWidth="1.800" strokeLinecap="round" />
      {/* The far rail. */}
      <path d={posts.map((x) => `M${x} ${r(deck(-7)(x))}v-19`).join("")} fill="none" {...p.line} strokeWidth="4.400" />
      <path d={along(deck(-25), a - 4, b + 4, 14)} fill="none" {...p.line} strokeWidth="4.600" />
      <path d={posts.map((x) => `M${x} ${r(deck(-7)(x))}v-19`).join("")} fill="none" stroke={p.t("#b98250")} strokeWidth="1.800" strokeLinecap="round" />
      <path d={along(deck(-25), a - 4, b + 4, 14)} fill="none" stroke={p.t("#d3a06c")} strokeWidth="2" strokeLinecap="round" />
      {/* The boards they walk on. */}
      <path d={`${along(deck(-8), a - 6, b + 6, 12)}L${b + 6} ${r(deck(9)(b + 6))}${along(deck(9), b + 6, a - 6, 12).replace(/^M/, "L")}Z`} fill={p.t("#dfb27c")} {...p.line} />
      <path d={Array.from({ length: 15 }, (_, i) => a + 3 + i * 9.3).map((x) => `M${r(x)} ${r(deck(-7.5)(x))}V${r(deck(8.5)(x))}`).join("")} fill="none" stroke={p.t("#b98250")} strokeWidth="1.300" />
      <path d={along(deck(-6), a, b, 12)} fill="none" stroke={p.t("#efcb9c")} strokeWidth="1.600" strokeLinecap="round" opacity=".8" />
    </>
  );
}
/** The near rail and the side of the bridge: in front of the two of them. */
function Rail({ look }) {
  const { p } = look;
  const [a, b] = BRIDGE;
  const side = (dy) => (x) => -rise(x) + dy;
  const posts = [0, 34, 68, 102, 136].map((v) => a + v);
  return (
    <>
      <path d={`${along(side(8), a - 6, b + 6, 12)}L${b + 6} ${r(side(14)(b + 6))}${along(side(14), b + 6, a - 6, 12).replace(/^M/, "L")}Z`} fill={p.t("#b98250")} {...p.line} />
      <path d={posts.map((x) => `M${x} ${r(side(9)(x))}v-21`).join("")} fill="none" {...p.line} strokeWidth="5" />
      <path d={along(side(-11), a - 5, b + 5, 14)} fill="none" {...p.line} strokeWidth="5" />
      <path d={posts.map((x) => `M${x} ${r(side(9)(x))}v-21`).join("")} fill="none" stroke={p.t("#c98f5c")} strokeWidth="2.200" strokeLinecap="round" />
      <path d={along(side(-11), a - 5, b + 5, 14)} fill="none" stroke={p.t("#e0b07c")} strokeWidth="2.400" strokeLinecap="round" />
    </>
  );
}

// A place by the road: { x, w, up, draw }: from x on, w wide, drawn up to `up` high. What moves by itself in it (`live`): [x, y, w, h, class, drawing].
const wires = (xs) => xs.slice(0, -1).flatMap((x, i) => [-9, 9].map((dx) => {
  const [ax, bx] = [x + dx, xs[i + 1] + dx];
  return `M${ax} ${r(by(x, 4) - 97)}Q${r((ax + bx) / 2)} ${r((by(x, 4) + by(xs[i + 1], 4)) / 2 - 80)} ${bx} ${r(by(xs[i + 1], 4) - 97)}`;
})).join("");
const POLES = [5320, 5484, 5648, 5812];
const SIGNS = Object.freeze({ village: 330, orchard: 1622, hill: 4107, home: 5512 });
/**
 * Where they stop: `x` is in the middle of the scene then, and there the road behind them is clear; what they stop for
 * stands to the right of them. Each day begins in front of another one of the four signs.
 */
export const STOPS = Object.freeze([
  { x: 223, what: "sign", first: true },
  { x: 985, what: "well" },
  { x: 1515, what: "orchard", first: true },
  { x: 2460, what: "bridge" },
  { x: 3300, what: "fire" },
  { x: 4000, what: "view", first: true },
  { x: 4800, what: "beach" },
  { x: 5405, what: "sign", first: true },
]);

const NEAR = [
  {
    x: 0, w: 480, up: 96,
    draw: ({ all, p, words }) => (
      <>
        <BigTree {...all} x={78} y={by(78, 3)} s={0.96} />
        <Bush {...all} x={132} y={by(132, 2)} s={0.9} />
        <Drift {...all} x={176} y={by(200)} w={72} seed={3} />
        <Signpost p={p} words={words} x={SIGNS.village} y={by(330)} />
        <Bench p={p} x={402} y={by(402)} />
        <Mailbox p={p} x={452} y={by(452)} />
      </>
    ),
    live: () => [flagAt(SIGNS.village)],
  },
  {
    x: 480, w: 440, up: 100,
    draw: ({ all, p }) => (
      <>
        <Fence p={p} x={482} y={by(490, 3)} n={3} />
        <House {...all} kind="red" x={566} y={by(566, 3)} />
        <Fence p={p} x={616} y={by(624, 3)} n={5} />
        <Bush {...all} x={650} y={by(650)} s={0.72} />
        <Lamp p={p} x={716} y={by(716)} />
        <Bakery {...all} x={808} y={by(808, 3)} />
        <TableForTwo p={p} x={884} y={by(884)} s={0.94} />
      </>
    ),
    live: ({ p }) => [[584, by(566, 3) - 97, 24, 26, "smoke", <circle key="s" cx="12" cy="20" r="4" fill={p.lit > 0.6 ? "#a6aed0" : "#fff"} />]],
  },
  {
    x: 920, w: 500, up: 104,
    draw: ({ all, p }) => (
      <>
        <Bush {...all} x={938} y={by(938, 1)} s={0.7} />
        <Drift {...all} x={962} y={by(980)} w={62} seed={4} />
        <Well {...all} x={1088} y={by(1088)} />
        <BigTree {...all} x={1146} y={by(1146, 5)} s={0.72} flip />
        <House {...all} kind="lavender" x={1206} y={by(1206, 3)} />
        <Line p={p} x={1296} y={by(1296, 3)} />
        <PhoneBox p={p} x={1364} y={by(1364)} />
        <Lamp p={p} x={1402} y={by(1402)} />
      </>
    ),
    live: ({ p }) => [[1260, by(1296, 3) - 34, 72, 30, "wash", <Washing key="w" p={p} />]],
  },
  {
    x: 1420, w: 400, up: 100,
    draw: ({ all, p, words }) => (
      <>
        <Wall p={p} x={1424} w={44} y={by(1440, 2)} />
        <Drift {...all} x={1482} y={by(1500)} w={80} seed={5} />
        <Signpost p={p} words={words} x={SIGNS.orchard} y={by(SIGNS.orchard)} />
        <AppleTree {...all} x={1782} y={by(1782, 9)} s={0.7} n={7} flip />
        <AppleTree {...all} x={1706} y={by(1706, 1)} s={0.98} />
        <Ladder p={p} x={1732} y={by(1732)} s={0.92} flip />
        <Basket {...all} x={1760} y={by(1760, -1)} />
      </>
    ),
    live: () => [flagAt(SIGNS.orchard)],
  },
  {
    x: 1820, w: 460, up: 100,
    draw: ({ all, p }) => (
      <>
        <AppleTree {...all} x={1862} y={by(1862, 9)} s={0.72} n={6} />
        <Hives {...all} x={1948} y={by(1948, 1)} />
        <AppleTree {...all} x={2022} y={by(2022, 2)} s={0.94} flip />
        <Scarecrow p={p} x={2110} y={by(2110, 3)} s={0.96} />
        <OfTheSeason {...all} x={2158} y={by(2158, 1)} s={0.86} />
        <Wall p={p} x={2196} w={58} y={by(2220, 1)} />
      </>
    ),
    live: ({ p, season }) => (season === "winter" || p.lit > 0.4 ? [] : [[1930, by(1948, 1) - 52, 40, 30, "bees", <path key="b" d="M9 12h.01M24 7h.01M31 19h.01" stroke={p.t("#8a5a2b")} strokeWidth="3.400" strokeLinecap="round" />]]),
  },
  {
    x: 2280, w: 420, up: 98,
    draw: ({ all, p, look }) => (
      <>
        <Willow {...all} x={2336} y={by(2336, 2)} s={0.98} />
        <Brook look={look} />
        <Reeds {...all} x={2386} y={by(2386, -14) + 2} s={0.8} />
        <Reeds {...all} x={2540} y={by(2540, 2)} s={0.92} flip />
        <Reeds {...all} x={2556} y={by(2556, -1)} s={0.7} />
        <Drift {...all} x={2578} y={by(2590)} w={50} seed={8} />
        <Bush {...all} x={2660} y={by(2660, 1)} s={0.86} />
      </>
    ),
    live: ({ p, season }) => [[2440, 0.5, 34, 26, "paper", <PaperBoat key="p" p={p} />], ...(season === "winter" ? [] : [[2492, 9, 26, 17, "duck", <Duck key="d" p={p} />]])],
  },
  {
    x: 2700, w: 440, up: 124,
    draw: ({ all, p }) => (
      <>
        <TallFir {...all} dark x={2722} y={by(2722, 8)} s={0.82} />
        <Birch {...all} x={2772} y={by(2772, 4)} />
        <TallFir {...all} x={2836} y={by(2836, 2)} s={1.02} />
        <Fern {...all} x={2872} y={by(2872)} s={0.86} />
        <Birch {...all} x={2918} y={by(2918, 8)} s={0.86} flip />
        <Mushrooms {...all} x={2906} y={by(2906, -1)} />
        <TallFir {...all} dark x={2966} y={by(2966, 9)} s={0.92} />
        <Birch {...all} x={3030} y={by(3030, 2)} s={1.06} />
        <Owl p={p} x={3052} y={by(3030, 2) - 73} s={0.86} />
        <Woodpile {...all} x={3098} y={by(3098, 2)} s={0.94} />
      </>
    ),
  },
  {
    x: 3140, w: 440, up: 124,
    draw: ({ all, p }) => (
      <>
        <TallFir {...all} dark x={3158} y={by(3158, 9)} s={0.88} />
        <TallFir {...all} x={3248} y={by(3248, 10)} s={0.66} />
        <Tent p={p} x={3196} y={by(3196, 2)} s={0.94} />
        <Fern {...all} x={3262} y={by(3262, 5)} s={0.7} flip />
        <Logs p={p} x={3400} y={by(3400) + 1} />
        <TallFir {...all} x={3462} y={by(3462, 6)} s={0.98} />
        <Mushrooms {...all} x={3496} y={by(3496)} s={0.9} flip />
        <Birch {...all} x={3526} y={by(3526, 5)} s={0.92} flip />
        <Bush {...all} x={3560} y={by(3560)} s={0.72} />
      </>
    ),
    live: ({ p }) => [[3387, by(3400) - 34, 26, 30, "fire", <Fire key="f" p={p} />]],
  },
  {
    x: 3580, w: 400, up: 96,
    draw: ({ all, p }) => (
      <>
        <Wall p={p} x={3592} w={52} y={by(3616, 1)} />
        <Drift {...all} x={3660} y={by(3690)} w={70} seed={2} line={(x) => -(rise(x) - rise(3690))} />
        <FirTree {...all} x={3750} y={by(3750, 3)} s={1.02} />
        <Drift {...all} x={3790} y={by(3820)} w={76} seed={6} line={(x) => -(rise(x) - rise(3820))} />
        <Bench p={p} x={3896} y={by(3896, 1)} />
      </>
    ),
    live: ({ p }) => [
      [3812, by(3831, 8) - 25, 38, 27, "", <g key="s" transform="scale(.8)"><Sheep p={p} head={false} /></g>],
      [3812, by(3831, 8) - 25, 38, 27, "graze", <g key="h" transform="scale(.8)"><SheepHead p={p} /></g>],
    ],
  },
  {
    x: 3980, w: 400, up: 96,
    draw: ({ all, p, words }) => (
      <>
        <Signpost p={p} words={words} x={SIGNS.hill} y={by(SIGNS.hill)} />
        <Spyglass p={p} x={4164} y={by(4164, 1)} />
        <Drift {...all} x={4190} y={by(4214)} w={34} seed={9} line={(x) => -(rise(x) - rise(4214))} />
        <Bush {...all} x={4254} y={by(4254, 1)} s={0.82} />
        <DuneFence p={p} x={4290} y={by(4320, 1)} n={11} />
      </>
    ),
    live: () => [flagAt(SIGNS.hill)],
  },
  {
    x: 4380, w: 440, up: 96,
    draw: ({ all, p }) => (
      <>
        <DuneGrass {...all} x={4404} y={by(4404)} />
        <Hut {...all} x={4470} y={by(4470, 1)} />
        <Hut {...all} colour="#5f8fb8" x={4518} y={by(4518, 1)} />
        <Hut {...all} colour="#f0b440" x={4566} y={by(4566, 1)} />
        <Bunting p={p} x={4482} y={by(4470, 1) - 47} w={24} />
        <Bunting p={p} x={4530} y={by(4518, 1) - 47} w={24} />
        <DuneGrass {...all} x={4604} y={by(4604)} flip />
        <BoatAshore {...all} x={4690} y={by(4690, -1)} s={0.94} />
      </>
    ),
  },
  {
    x: 4820, w: 380, up: 96,
    draw: ({ all, p }) => (
      <>
        <BeachThings {...all} x={4910} y={by(4910, -1)} />
        <DuneFence p={p} x={5036} y={by(5060)} n={9} />
        <DuneGrass {...all} x={5112} y={by(5112)} />
        <DuneGrass {...all} x={5150} y={by(5150, 1)} s={0.8} flip />
      </>
    ),
  },
  {
    x: 5200, w: 360, up: 114,
    draw: ({ all, p, words }) => (
      <>
        <path d={wires(POLES.slice(0, 3))} fill="none" {...p.thin} strokeWidth="1" />
        <Bale {...all} x={5226} y={by(5226, 7)} s={0.84} />
        <Bale {...all} x={5254} y={by(5254, 2)} />
        <Pole p={p} x={POLES[0]} y={by(POLES[0], 4)} stay={-24} />
        <Pole p={p} x={POLES[1]} y={by(POLES[1], 4)} />
        <Signpost p={p} words={words} x={SIGNS.home} y={by(SIGNS.home)} />
      </>
    ),
    live: ({ p }) => [flagAt(SIGNS.home), [5385, by(5402, 4) - 88.500 - 16, 34, 18, "birds", <g key="b" transform="translate(17 16)"><TwoBirds p={p} /></g>]],
  },
  {
    x: 5560, w: 360, up: 114,
    draw: ({ all, p }) => (
      <>
        <path d={wires(POLES.slice(2, 4))} fill="none" {...p.thin} strokeWidth="1" />
        <Pole p={p} x={POLES[2]} y={by(POLES[2], 4)} />
        <OfTheSeason {...all} x={5700} y={by(5700, 1)} s={0.9} />
        <OfTheSeason {...all} x={5748} y={by(5748, 5)} s={0.78} />
        <Pole p={p} x={POLES[3]} y={by(POLES[3], 4)} stay={24} />
        <Fence p={p} x={5836} y={by(5850, 1)} n={4} />
        <Bush {...all} x={5900} y={by(5900, 1)} s={0.8} />
      </>
    ),
  },
];

/**
 * Where it all begins: two ways come together, and the road goes on through a gate. It lies before the first village, once;
 * whoever has chosen their day one never passes it again. (`BEGIN`: how far they have walked when they stand there.)
 */
export const BEGIN = -400;
const GATE = LAP - 104;
const JOIN = LAP - 226; // here the two ways are one
const FIRST = {
  x: LAP - 420, w: 420, up: 112, road: JOIN,
  back: (x) => BACK(x) - 23 * smooth((LAP - 236 - x) / 132),
  draw: (o) => <Beginning {...o} />,
  live: ({ look }) => [[GATE - 13, -84, 26, 44, "hung", <Hung key="h" p={look.p} />], [GATE - 13, -84, 26, 44, "hung land__full", <Hung key="f" p={look.p} full />]],
};
/** What hangs in the gate: a heart that's only dotted until their day is chosen. */
const HEART = "M13 40C6 35 3.500 31 3.500 26.800A5 5 0 0 1 13 24.500 5 5 0 0 1 22.500 26.800C22.500 31 20 35 13 40Z";
const Hung = ({ p, full = false }) => (
  <>
    {!full && <path d="M13 0V23" stroke={p.t("#c32344")} strokeWidth="1.600" strokeLinecap="round" />}
    <path d={HEART} fill={full ? "#d6304f" : "#fff"} fillOpacity={full ? 1 : 0.5} stroke={full ? "#46152a" : "#c32344"} strokeWidth={full ? 1.8 : 1.9} strokeDasharray={full ? undefined : ".1 3.600"} strokeLinecap="round" strokeLinejoin="round" />
    {full && <path d="M7 27.500C7 25.500 8.500 24.600 10 24.900" fill="none" stroke="#ff9db0" strokeWidth="1.800" strokeLinecap="round" />}
  </>
);
function Beginning({ look, all }) {
  const x = (v) => LAP + v;
  // One comes over the meadow from the back, one from close by; what's between them is a wedge of grass.
  const top = `M${x(-398)} -37C${x(-354)} -34 ${x(-352)} -22 ${x(-318)} -18.500S${x(-262)} -7.500 ${x(-224)} -7`;
  const inner = `M${x(-398)} -37C${x(-366)} -31 ${x(-362)} -18 ${x(-326)} -12S${x(-286)} -3 ${x(-258)} 1C${x(-300)} 2 ${x(-350)} 6 ${x(-430)} 9`;
  const low = `M${x(-224)} 9.600C${x(-280)} 10 ${x(-340)} 17 ${x(-430)} 26`;
  return (
    <>
      <path d={`${top}V9.600${low.replace(/^M\S+ \S+?C/, "C")}V9C${x(-350)} 6 ${x(-300)} 2 ${x(-258)} 1C${x(-286)} -3 ${x(-292)} -6 ${x(-326)} -12S${x(-366)} -31 ${x(-398)} -37Z`} fill={look.road} />
      <path d={`${top}${inner}${low}`} fill="none" stroke={look.roadEdge} strokeWidth="1.800" strokeLinecap="round" />
      <BigTree {...all} x={x(-324)} y={-33} s={0.86} />
      <Drift {...all} x={x(-394)} y={2} w={58} seed={3} />
      <Bush {...all} x={x(-196)} y={by(x(-196), 2)} s={0.62} />
      <Drift {...all} x={x(-178)} y={by(x(-160))} w={52} seed={5} />
      <Drift {...all} x={x(-74)} y={by(x(-50))} w={58} seed={6} />
      <Arch look={look} side={-1} />
    </>
  );
}
/** Half of the gate: the far post with the roses over it, or the near one, in front of the two of them as they go through. */
function Arch({ look, side }) {
  const { p, season } = look;
  const [a, b] = LEAF[season === "spring" ? "summer" : season].map(p.t);
  const post = side < 0 ? "M-21 -9V-62C-21-78-13-88-1-89" : "M-1-89C12-90 21-76 21-58V12";
  const green = side < 0 ? [[-21, -38, 4.5], [-22, -47, 6], [-21, -58, 7], [-18, -69, 8], [-11, -80, 8.6], [-2, -86, 8.6]] : [[7, -86, 8.6], [15, -78, 8.6], [20, -67, 8.2], [22, -55, 7.4], [22, -43, 6], [21, -33, 4.6]];
  const roses = side < 0 ? [[-23, -45, 3.4], [-19, -60, 4], [-13, -77, 4.4]] : [[2, -89, 4.6], [13, -80, 4.6], [23, -66, 4.2], [19, -49, 3.8]];
  const [rose, light] = season === "winter" ? ["#ffffff", "#dfe9f2"] : ["#f4738b", "#ffd3da"];
  const dot = (list, stroke, more) => list.map(([x, y, s]) => <path key={`${x}${y}${more}`} d={`M${x} ${y}h.01`} stroke={stroke} strokeWidth={r(Math.max(1, s * 2 + more))} strokeLinecap="round" />);
  return (
    <g transform={`translate(${GATE} 0)`}>
      <path d={post} fill="none" {...p.line} strokeWidth="8.800" />
      <path d={post} fill="none" stroke={p.t("#fff6e8")} strokeWidth="5.400" strokeLinecap="round" />
      {side > 0 && <path d="M13 14C12 9 16 7 18 10 19 5 25 6 25 11 29 9 31 13 29 15Z" fill={a} {...p.thin} />}
      {dot(green, p.ink, 3.4)}
      {dot(green, a, 0)}
      <path d={green.map(([x, y, s]) => `M${r(x - s * 0.55)} ${r(y + s * 0.35)}q${r(s * 0.5)} ${r(s * 0.4)} ${r(s)} 0`).join("")} fill="none" stroke={b} strokeWidth="1.800" strokeLinecap="round" />
      {dot(roses, p.ink, 2.6)}
      {dot(roses, p.t(rose), 0)}
      {dot(roses.map(([x, y, s]) => [x, y, s * 0.36]), p.t(light), 0)}
    </g>
  );
}

/** A clump of beach grass. */
function DuneGrass({ p, season, x, y, s = 1, flip = false }) {
  return (
    <g {...at(x, y, s, flip)}>
      <path d="M-14 2C-13-4-6-6 1-5 8-6 14-3 15 2Z" fill={p.t(season === "winter" ? "#eeeae2" : "#e6cf9f")} />
      <path d="M-7 0C-9-8-13-14-20-17M-4 0C-5-10-8-19-12-25M0 0C0-11 1-21 4-29M3 0C5-9 9-17 15-22M6 0C9-6 14-11 21-12" fill="none" stroke={p.t(season === "autumn" || season === "winter" || season === "bare" ? "#b29a5c" : "#7fa05a")} strokeWidth="2.200" strokeLinecap="round" />
    </g>
  );
}
const INK = "#46152a";
const flagAt = (x) => [x, by(x) - 84, 22, 18, "flag", <path key="f" d="M1 17V1C6-1 9 4 19 1 16 5 16 7 19 11 9 13 6 8 1 11" fill="#c32344" stroke={INK} strokeWidth="1.600" strokeLinejoin="round" strokeLinecap="round" />];
const Fire = ({ p }) => (
  <>
    <g className="land__flame">
      <path d="M13 29C5 29 1 23 3 16 4 12 8 10 8 4 13 6 14 10 14 13 16 12 17 9 17 7 22 11 25 17 23 22 21.500 27 18 29 13 29Z" fill="#f2743a" stroke={INK} strokeWidth="1.600" strokeLinejoin="round" />
    </g>
    <g className="land__flame land__flame--b">
      <path d="M13 28C8 28 6 24 8 20 9 18 11 17 11 13 14 15 15 17 15 19 16 19 17 18 17 17 20 20 20 28 13 28Z" fill={p.lit > 0.3 ? "#ffe08a" : "#ffd05a"} />
    </g>
  </>
);
const Washing = ({ p }) => (
  <>
    <path d="M10 3.500 24 5 29 9 26 13 23 11.500 22.500 24 9 23 9.500 10.500 6 11.500 4 7Z" fill={p.t("#8fb6dd")} {...p.thin} />
    <path d="M14 4c2 2.500 5 2.700 6.500.6" fill="none" {...p.thin} />
    <path d="M36 6H46V16C46 19 51 18 51 21.500S44 25 41 23 36 18 36 15ZM54 5.500H63V15C63 18 68 17 68 20.500S61 24 58 22 54 17 54 14Z" fill={p.t("#e8697f")} {...p.thin} />
    <path d="M36 9.500H46M54 9H63" stroke={p.t("#fffaf0")} strokeWidth="2" />
    <path d="M11 2v3M23 3v3M38 4v3M45 4v3M56 3.500v3M62 3v3" stroke={p.t("#c98f5c")} strokeWidth="2.200" strokeLinecap="round" />
  </>
);
const PaperBoat = ({ p }) => (
  <>
    <path d="M17 3 25 15H9Z" fill={p.t("#ffffff")} {...p.thin} />
    <path d="M17 3V15" {...p.thin} />
    <path d="M3 13 11 15H23L31 13 25 23H9Z" fill={p.t("#fffaf0")} {...p.line} strokeWidth="1.400" />
    <path d="M17 3V-3l5 1.700-5 1.800" fill={p.t("#d6304f")} {...p.thin} strokeWidth="1" />
  </>
);

// ---------- close by ----------

const FERNS = [2834, 3096];
/** One leaf of a fern, from 0 0 up to the left, its small leaves getting shorter to the tip. */
const FROND = (() => {
  const mid = (t) => [-27 * t * (0.62 + 0.38 * t), -46 * t * (1.16 - 0.16 * t)];
  const n = 9;
  let [up, down] = ["", ""];
  for (let i = 0; i < n; i += 1) {
    const [x, y] = mid((i + 0.6) / n);
    const l = 13.500 * Math.sin(((i + 1.6) / (n + 1.6)) * Math.PI) ** 0.7 + 1.500;
    up += `L${r(x)} ${r(y)}Q${r(x - l * 0.62)} ${r(y - l * 0.02)} ${r(x - l)} ${r(y + l * 0.36)}Q${r(x - l * 0.5)} ${r(y + l * 0.5)} ${r(x + 1)} ${r(y + 3)}M${r(x)} ${r(y)}`;
    down += `M${r(x)} ${r(y)}Q${r(x + l * 0.34)} ${r(y - l * 0.62)} ${r(x + l * 0.8)} ${r(y - l * 0.62)}Q${r(x + l * 0.72)} ${r(y - l * 0.04)} ${r(x + 1)} ${r(y + 3.5)}Z`;
  }
  return `M0 0${up}${down}M-1.500 0C-6-18-15-34-27-46-13-35-4-18 1.500 0Z`;
})();

/** Things that pass right in front: large, soft shapes in the ground's own colours, without a line. */
function Front({ look, from, to }) {
  const { season, p, light } = look;
  const gap = [onFront(2460) - 92, onFront(2460) + 92];
  const parts = from < gap[1] && to > gap[0] ? [[from, gap[0]], [gap[1], to]].filter(([a, b]) => b > a) : [[from, to]];
  const roll = (x) => ROLL(x) + 26 * (smooth(1 - Math.abs(x - gap[0]) / 40) + smooth(1 - Math.abs(x - gap[1]) / 40)) * (x > gap[0] - 41 && x < gap[1] + 41 ? 1 : 0);
  const beach = (x) => smooth((x - onFront(4290)) / 240) * (1 - smooth((x - onFront(5110)) / 200));
  const dark = between(look.near, p.t(GRASS[season === "winter" ? "winter" : season]), 0.6);
  const deepOf = (x) => between(dark, look.sand, beach(x) * 0.92);
  const wood = [onFront(2720), onFront(3540)];
  const kinds = [];
  // (What stands on the edge of a piece is drawn by both, or it would be cut in two; none where the round closes.)
  for (let i = Math.max(1, Math.floor((from - 46) / 74) - 1); i * 74 < to + 46; i += 1) {
    const x = i * 74 + ((i * 47) % 41);
    if (x < from - 46 || x > to + 46 || x > STRIPS.front.lap - 46 || (x > gap[0] - 34 && x < gap[1] + 34)) continue;
    // (Where they stop, nothing tall stands before them.)
    const clear = STOPS.some((stop) => Math.abs(x - onFront(stop.x)) < 112);
    kinds.push([x, clear ? 8 : ((i * 5) % 9 + 9) % 9, 0.86 + ((i * 31) % 5) * 0.09, i]);
  }
  const blade = (x, y, s) => `M${r(x)} ${y}C${r(x - 3 * s)} ${r(y - 10 * s)} ${r(x - 7 * s)} ${r(y - 16 * s)} ${r(x - 11 * s)} ${r(y - 19 * s)}C${r(x - 4 * s)} ${r(y - 15 * s)} ${r(x)} ${r(y - 11 * s)} ${r(x + s)} ${r(y - 7 * s)}C${r(x + s)} ${r(y - 16 * s)} ${r(x + 3 * s)} ${r(y - 23 * s)} ${r(x + 6 * s)} ${r(y - 28 * s)}C${r(x + 6 * s)} ${r(y - 17 * s)} ${r(x + 5 * s)} ${r(y - 11 * s)} ${r(x + 7 * s)} ${r(y - 7 * s)}C${r(x + 9 * s)} ${r(y - 12 * s)} ${r(x + 13 * s)} ${r(y - 16 * s)} ${r(x + 18 * s)} ${r(y - 17 * s)}C${r(x + 14 * s)} ${r(y - 11 * s)} ${r(x + 12 * s)} ${r(y - 6 * s)} ${r(x + 10 * s)} ${y}Z`;
  const soft = between(dark, p.t("#24452f"), season === "winter" ? 0.05 : 0.16);
  const petal = { spring: "#fbe3e6", summer: "#fff6e6", autumn: "#f0b35a", winter: "#ffffff", bare: "#e4dcb4" }[season];
  return (
    <>
      {parts.map(([a, b]) => {
        const n = 6;
        const id = `${look.id}front${Math.round(a)}`;
        return (
          <g key={a}>
            <defs>
              <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={a} x2={b} y1="0" y2="0">
                {Array.from({ length: n + 1 }, (_, i) => <stop key={i} offset={i / n} stopColor={deepOf(a + ((b - a) * i) / n)} />)}
              </linearGradient>
            </defs>
            <path d={land(roll, a, b, 60, 12)} fill={`url(#${id})`} />
          </g>
        );
      })}
      {kinds.map(([x, kind, s, i]) => {
        const y = ROLL(x) + 8;
        const sandy = beach(x) > 0.5;
        if (x > wood[0] && x < wood[1]) {
          return (
            <g key={x} transform={`translate(${r(x)} ${r(y)}) scale(${s})`} fill={soft}>
              {kind % 3 === 0 ? <path d="M0 2C-6-12-18-22-36-25-32-21-33-19-28-17-31-16-27-13-23-12-25-10-19-8-16-7-15-3-8-1 0 2ZM0 2C6-14 16-26 34-29 30-24 32-22 27-19 29-18 25-16 21-14 22-12 17-11 14-9 13-5 7-1 0 2Z" /> : <path d="M-24 4C-25-6-13-12-5-7 1-15 17-12 18-3 25-3 27 2 25 4Z" />}
            </g>
          );
        }
        if (sandy) return kind % 2 ? <path key={x} d={blade(x, r(y), s * 0.95)} fill={between(look.sand, p.t("#8f9a52"), 0.62)} /> : null;
        if (season === "winter") return <path key={x} d={`M${r(x - 26 * s)} ${r(y + 2)}C${r(x - 20 * s)} ${r(y - 12 * s)} ${r(x - 6 * s)} ${r(y - 13 * s)} ${r(x)} ${r(y - 8 * s)} ${r(x + 9 * s)} ${r(y - 16 * s)} ${r(x + 24 * s)} ${r(y - 11 * s)} ${r(x + 28 * s)} ${r(y + 2)}Z`} fill={between(dark, p.t("#ffffff"), 0.9)} />;
        if (kind < 4) return <path key={x} d={blade(x, r(y), s)} fill={soft} />;
        if (kind < 6)
          return (
            <g key={x} transform={`translate(${r(x)} ${r(y)}) scale(${s})`}>
              <path d="M-26 4C-28-7-15-14-6-9 1-18 18-15 19-5 27-4 28 2 26 4Z" fill={soft} />
              {(season === "spring" || season === "autumn") && <path d="M-15-4h.01M-3-7h.01M9-8h.01M18-1h.01" stroke={p.t(petal)} strokeWidth="5" strokeLinecap="round" opacity=".85" />}
            </g>
          );
        // Cow parsley on long stalks, now and then: the closest thing there is.
        if (kind === 6 && i % 2)
          return (
            <g key={x} transform={`translate(${r(x)} ${r(y)}) scale(${s})`}>
              <path d="M0 2C-1-12-2-22-1-31M-1-16C-6-22-10-25-14-27M-1-20C4-25 8-27 12-28" fill="none" stroke={soft} strokeWidth="2.600" strokeLinecap="round" />
              <path d="M-9-34h.01M-3-37h.01M3-37h.01M8-34h.01M0-32h.01M-20-28h.01M-15-31h.01M-10-28h.01M8-29.500h.01M13-32h.01M18-29h.01" stroke={p.t(petal)} strokeWidth="5.600" strokeLinecap="round" opacity={light > 0.4 ? 0.95 : 0.8} />
            </g>
          );
        return <path key={x} d={blade(x, r(y), s * 0.72)} fill={soft} />;
      })}
      {/* In the wood they go by behind two great ferns, as tall as they are. */}
      {FERNS.map(onFront).filter((x) => x > from + 40 && x < to - 40).map((x, i) => (
        <g key={x} transform={`translate(${r(x)} ${r(ROLL(x) + 10)}) scale(${i % 2 ? -1.24 : 1.34} ${i % 2 ? 1.24 : 1.34})`}>
          <path d={FROND} fill={soft} />
          <path d={FROND} transform="rotate(38) scale(.86)" fill={soft} />
          <path d={FROND} transform="rotate(-74) scale(.9)" fill={soft} />
          <path d="M0 0C-5-18-14-34-27-46M0 0C6-16 12-26 23-35M0 0C-12-6-26-10-41-11" fill="none" stroke={between(soft, dark, 0.7)} strokeWidth="1.500" strokeLinecap="round" />
        </g>
      ))}
    </>
  );
}

// ---------- the clouds ----------

const PUFFS = [
  "M13 31C3 31 0 20 8 16 7 8 17 4 23 9 27 0 43-1 47 8 55 4 64 9 63 17 74 18 74 31 63 31Z",
  "M9 24C1 24 0 14 7 13 8 5 18 3 22 8 28 2 40 4 41 12 51 11 53 24 43 24Z",
  "M10 22C1 22 0 13 9 12 13 3 27 3 31 10 38 4 49 7 50 13 57 10 66 12 68 17 78 16 79 22 72 22Z",
];
const UNDER = ["M9 27C18 31 28 28 36 29S58 30 67 26", "M8 21C17 23 26 21 45 21", "M9 19C24 21 50 19 70 19.500"];
// [x, y above the ground, which, how large]
const SKY = [[24, -128, 1, 0.92], [196, -112, 0, 0.94], [352, -140, 2, 0.9], [520, -118, 1, 1.05], [676, -136, 0, 0.82], [840, -114, 2, 1.06], [948, -138, 1, 0.8]];

// ---------- one piece of a strip ----------

const even = (lap, n, up, draw) => Array.from({ length: n }, (_, i) => ({ x: (lap / n) * i, w: lap / n, up, draw }));
const OVER = [{ x: 2370, w: 180, up: 34, pad: 14, draw: ({ look }) => <Rail look={look} /> }];
/** (In the round before the first one, there's only the beginning.) */
const ONCE = { near: FIRST, over: { x: GATE - 14, w: 52, up: 112, pad: 4, draw: ({ look }) => <Arch look={look} side={1} /> } };
export const PIECES = {
  clouds: SKY.map(([x, y, which, s]) => ({ x, w: 80 * s, up: -y + 4, down: y + 34, pad: 2, cloud: which, s, y })),
  far: even(STRIPS.far.lap, 3, 122, (o) => <Far {...o} />),
  hills: even(STRIPS.hills.lap, 3, 102, (o) => <Hills {...o} />),
  mid: even(STRIPS.mid.lap, 6, 104, (o) => <Mid {...o} />).map((one) => (MILL > one.x && MILL < one.x + one.w ? { ...one, live: ({ look }) => [[MILL - 23, MID(MILL) + 4.500 - 44.600 - 23, 46, 46, "sails", <g key="m" transform="scale(.72)"><Sails p={sized(look.mid, 0.62)} /></g>]] } : one)),
  near: NEAR,
  over: OVER,
  front: even(STRIPS.front.lap, 16, 60, (o) => <Front {...o} />),
};
const DOWN = { far: 30, hills: 30, mid: 32, near: 34, over: 30, front: 34 };
/** So far round a piece its things may reach over its ends. (Far off, a piece simply ends: what stands on the edge is drawn by both.) */
const PAD = { near: 62 };
const OVERLAP = 1.2; // the pieces lie over each other by a hair, so no line of sky ever shows between two of them

/**
 * Which pieces of a strip there have to be when they've come `far`: "lap:piece". `ahead`: seconds of walking that must be
 * ready before anyone sees them.
 */
export function piecesAt(kind, far, ahead = 14) {
  if (ONCE[kind] && far < 0) return [[-1, "once"], ...piecesAt(kind, 0, Math.max(0, ahead + far / 24)).filter(([n]) => n >= 0)];
  const { k, lap } = STRIPS[kind];
  const from = far * k;
  const to = from + VIEW + Math.max(24 * ahead * k, 24);
  const list = [];
  for (let n = Math.floor((from - 700) / lap); n * lap < to; n += 1) {
    PIECES[kind].forEach((one, i) => {
      const pad = one.pad ?? PAD[kind] ?? 0;
      if (n * lap + one.x - pad < to && n * lap + one.x + one.w + pad > from) list.push([n, i]);
    });
  }
  return list;
}

const pct = (v, of) => `${((v / of) * 100).toFixed(4)}%`;
/** A small layer of its own in a piece. */
const Live = ({ x, y, w, h, cls, children, box }) => (
  <svg className={`land__live ${cls && `land__${cls}`}`} viewBox={`0 0 ${w} ${h}`} style={{ left: pct(x - box.x, box.w), top: pct(y + box.up, box.h), width: pct(w, box.w), height: pct(h, box.h) }} aria-hidden="true" focusable="false">
    {children}
  </svg>
);

/** One still picture of the land. `n`: which round it belongs to; `height`, `foot`: the scene's, in units. */
const Piece = memo(function Piece({ kind, n, i, look, words, height, foot }) {
  const one = i === "once" ? ONCE[kind] : PIECES[kind][i];
  const pad = one.pad ?? PAD[kind] ?? 0;
  const down = one.down ?? DOWN[kind];
  const box = { x: one.x - pad, w: one.w + pad * 2 + OVERLAP, up: one.up, h: one.up + down };
  // (What's far off is drawn past its edges and cut there, so nothing shines through where two pieces meet.)
  const over = pad ? 0 : 3;
  const [from, to] = [one.x - over, one.x + one.w + OVERLAP + over];
  const live = useMemo(() => one.live?.({ look, p: look.p, season: look.season }) ?? [], [one, look]);
  return (
    <div className="land__piece" style={{ left: pct(n * STRIPS[kind].lap + box.x, VIEW), width: pct(box.w, VIEW), height: pct(box.h, height), bottom: pct(foot - down, height) }}>
      <Blend look={look}>{(now) => <Art {...{ kind, one, words, from, to }} box={box} look={now} />}</Blend>
      {live.map(([x, y, w, h, cls, art], j) => <Live key={j} {...{ x, y, w, h, cls, box }}>{art}</Live>)}
    </div>
  );
});
function Art({ kind, one, look, words, from, to, box }) {
  const o = { look, p: look.p, season: look.season, all: { p: look.p, season: look.season }, words, from, to };
  return (
      <svg className={one.cloud == null ? "land__art" : "land__art land__cloud"} data-kind={kind} viewBox={`${r(box.x)} ${-one.up} ${r(box.w)} ${r(box.h)}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
        {one.cloud != null ? (
          <g transform={`translate(${one.x} ${one.y}) scale(${one.s})`} opacity={r((0.42 + look.light * 0.46) * 100) / 100}>
            <path d={PUFFS[one.cloud]} fill={look.cloud} />
            <path d={UNDER[one.cloud]} fill="none" stroke={look.cloudShade} strokeWidth="2.400" strokeLinecap="round" />
          </g>
        ) : kind === "near" ? (
          <>
            <Road look={look} from={from} to={to} id={`${look.id}near${Math.round(from)}`} start={one.road} back={one.back} />
            {one.draw(o)}
          </>
        ) : one.draw(o)}
      </svg>
  );
}

/** One depth of the land: its pieces, on a layer that useWalk.js moves. */
export const Strip = memo(function Strip({ kind, list, look, words = "", height, foot }) {
  return (
    <div className="land__strip" data-strip={kind}>
      {list.map(([n, i]) => <Piece key={`${n}:${i}`} {...{ kind, n, i, look, height, foot }} words={kind === "near" ? words : ""} />)}
    </div>
  );
});
