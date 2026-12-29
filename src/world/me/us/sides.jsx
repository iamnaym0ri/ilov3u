// Where the two of them wait for each other (the distance card): what really lies between two people that far apart, in three
// depths that belong together. At the back hills in the haze, mountains or the sea; in the middle their homes, each with a
// way down to its garden, and the town, fields or water between; at the front the lawn they're on. Side by side it's one
// garden: one old tree, one home, one lamp. Still pictures, drawn again only when the light has changed (Fade.jsx puts the
// new one over the old one); what moves in them lies where `layoutOf` says.
import { memo, useMemo } from "react";
import { Bench, Birch, Cast, Fence, Fir, HEDGE, Hedge, Island, LAND, LEAVES, Lamp, LavenderHome, Log, Mountains, Oak, Post, RedHome, SEAT, Sign, Town, boardOf, brush, chainsOf, hookOf, r, tieOf } from "./garden.jsx";
import { between as mixed, columnAt, cssOf, tone, under } from "./sky.js";

export const W = 370;
export const H = 240;
export const GROUND = 212; // where their feet are
export { SEAT };

const ISLES = new Set("Europe/London|Europe/Dublin|Atlantic/Reykjavik|Asia/Tokyo|Asia/Manila|Asia/Taipei|Asia/Jakarta|Asia/Makassar|Asia/Colombo|America/Havana|America/Jamaica|America/Santo_Domingo|America/Puerto_Rico".split("|"));
const partOf = (zone) => ({ America: "west", Europe: "old", Asia: "old", Africa: "old", Arctic: "old", Australia: "south" })[String(zone).split("/")[0]] ?? "sea";
/** What lies between them: "one" (the same place), "town", "land" or "sea". Only a picture, from the rounded distance and the two zones. */
export function betweenOf(km, zones, joined = false) {
  if (joined || (km != null && km < 5)) return "one";
  if (km == null) return "land";
  if (km < 90) return "town";
  const [a, b] = zones.map(partOf);
  const water = a !== b || a === "sea" || (zones[0] !== zones[1] && zones.some((zone) => ISLES.has(zone)));
  return water && km > 250 ? "sea" : "land";
}

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => ((t) => t * t * (3 - 2 * t))(clamp(v));
const lerp = (a, b, t) => a + (b - a) * t;
const bell = (v) => Math.exp(-v * v);

/** Which windows are lit: the kitchen first as it gets dark, the bedroom last; at night the house sleeps. */
const windowsAt = (light, hour) => (n) => {
  const evening = hour >= 14 || hour < 1;
  if (n === 0) return light < 0.72 && (evening ? hour >= 14 && hour < 23.2 : hour >= 5.6);
  if (n === 1) return light < 0.5 && (evening ? hour >= 14 && hour < 22.2 : hour >= 6.6);
  return light < 0.3 && evening && (hour >= 17 || hour < 0.7);
};

// ---------- where everything is ----------

const LAWN = (x) => 200 + 1.5 * Math.sin(x / 47 + 0.6) + 0.8 * Math.sin(x / 19);
/**
 * Everything's place, for the still pictures and for what moves in them. `stands`: where the two of them are; `words`:
 * the place they'll meet, or null.
 */
export function layoutOf({ between, km, stands, words = null }) {
  if (between === "one") {
    const hill = (x) => 179 - 9.5 * bell((x - 300) / 78) - 4 * bell((x - 60) / 70) + 0.9 * Math.sin(x / 21);
    const tree = { x: 55, y: 207, s: 1.56, rise: 15 };
    const lamp = { who: 0, x: 274, y: 206, tall: 91, arm: -1 };
    const chains = chainsOf(tree);
    return {
      between, hill, lawn: LAWN,
      homes: [{ who: 0, both: true, x: 296, y: r(hill(296) + 4), s: 1.06 }],
      tree,
      lamps: [lamp],
      hang: { from: tieOf(tree).at, lies: tieOf(tree).lies, to: hookOf(lamp) }, // the string of lights: round the long bough, and over the lamp's hook
      sign: words ? { x: tree.x, y: 182, s: Math.min(0.86, 86 / boardOf(words)), hung: chains } : null,
      smoke: [[296 + 24 * 1.06, hill(296) + 4 - 45 * 1.06, 0]],
      falls: [[46, 112], [84, 122], [20, 122]],
    };
  }
  const [a, b] = stands;
  // How far out they stand (0: in the middle, 1: at the edges).
  const out = clamp((112 - a) / 56);
  const door = a > 128 ? a - 82 : 46; // (their eaves stay clear of the card's edge)
  const [hl, hr] = [lerp(170, 160, out), lerp(172, 163, out)];
  const s = lerp(1, 0.86, out);
  const sea = between === "sea";
  const shore = sea ? lerp(150, 117, clamp((94 - a) / 41)) : 0;
  const low = sea ? 196 : 182;
  const hill = (x) => low - (low - hl) * smooth((door + 74 - x) / 78) - (low - hr) * smooth((x - (W - door - 74)) / 78) + (sea ? 0.5 : 0.9) * Math.sin(x / 21) + (sea ? 0 : 1.6 * Math.sin(x / 38 + 1.4));
  const inner = b - a > 176; // room for the lamps between them
  const lampAt = inner ? (a > 86 ? 40 : 47) : -43;
  const tall = inner ? 34 : 54; // (between them it's a low lantern, under their thread)
  const homes = [
    { who: 0, x: door, y: r(hill(door) + 3.5), s, flip: true },
    { who: 1, x: W - door, y: r(hill(W - door) + 3.5), s, flip: true },
  ];
  const lamps = [{ who: 0, x: r(a + lampAt), y: 207, tall }, { who: 1, x: r(b - lampAt), y: 206, tall }];
  // Beside their house; behind it where a lamp would stand right before the trunk.
  const clear = (x, lamp, back) => (Math.abs(x - lamp.x) < 24 ? back : x);
  const [oak, birch] = [r(clear(door + 62, lamps[0], door - 31)), r(clear(W - door - 54, lamps[1], W - door + 33))];
  return {
    between, hill, lawn: LAWN, out, shore, sea,
    homes,
    lamps,
    trees: [
      { who: 0, kind: "oak", x: out > 0.25 ? oak : 3, y: 0, s: out > 0.25 ? 0.62 : 0.8 },
      { who: 1, kind: "birch", x: out > 0.25 ? birch : W - 5, y: 0, s: out > 0.25 ? 0.74 : 0.92 },
      ...(out > 0.25 ? [] : [{ who: 1, kind: "fir", x: W - 24, y: -3, s: 0.6 }, { who: 0, kind: "fir", x: 24, y: -4, s: 0.5 }]),
    ].map((one) => ({ ...one, y: r(hill(one.x) + 3 + one.y) })),
    smoke: [[door - 24 * s, hill(door) + 3.5 - 45 * s, 0]],
    falls: [[out > 0.25 ? oak - 6 : 6, 142], [out > 0.25 ? birch + 2 : W - 8, 140], [out > 0.25 ? oak + 8 : 14, 138]],
    // The farther apart, the higher what's in the way, and the smaller the rock in the sea.
    peaks: between === "land" && km != null ? clamp(Math.log10(km / 260) / 1.35) : 0,
    town: between === "town" ? clamp(Math.log10((km ?? 5) / 6) / 1.2) : 0,
    ...(sea ? rockOf(km, words) : { rock: 0 }),
    mill: between === "land" && km != null && km < 1200 && !words, // (a board would hide all of it but its sails)
  };
}

/** The rock in the sea and the light on it. */
function rockOf(km, words) {
  const rock = lerp(1, 0.66, clamp(Math.log10((km ?? 250) / 250) / 1.8));
  const y = 214 - (1 - rock) * 24;
  return { rock, rockAt: y, beam: words ? null : [185 + 2 * rock, y - 50.5 * rock] };
}

// ---------- shapes ----------

const lineOf = (height, from, to, step = 6) => {
  let d = `M${r(from)} ${r(height(from))}`;
  for (let x = from + step; x < to + step; x += step) { const at = Math.min(x, to); const mid = at - step / 2; d += `Q${r(mid)} ${r(2 * height(mid) - (height(at - step) + height(at)) / 2)} ${r(at)} ${r(height(at))}`; }
  return d;
};
const landOf = (height, from = 0, to = W, foot = H + 4) => `${lineOf(height, from, to)}V${foot}H${from}Z`;
/** A soft line through points. */
const through = (points, move = true) => {
  let d = move ? `M${r(points[0][0])} ${r(points[0][1])}` : `L${r(points[0][0])} ${r(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const [p, a, b, q] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]];
    d += `C${r(a[0] + (b[0] - p[0]) / 6)} ${r(a[1] + (b[1] - p[1]) / 6)} ${r(b[0] - (q[0] - a[0]) / 6)} ${r(b[1] - (q[1] - a[1]) / 6)} ${r(b[0])} ${r(b[1])}`;
  }
  return d;
};
/** A way through the land: points of [x, y, how wide]; lying on the ground, so its width goes sideways. */
const wayOf = (points) => `${through(points.map(([x, y, w]) => [x - w / 2, y]))}${through(points.map(([x, y, w]) => [x + w / 2, y]).reverse(), false)}Z`;

// ---------- the pictures ----------

const useBrushes = (sides, across, suns) => useMemo(() => {
  const foot = (x) => cssOf(columnAt(across, x).rows[2]);
  const make = (side, sun, x) => brush({ light: side.light, cast: side.cast, sun, season: side.ground, on: windowsAt(side.light, side.hour), lamp: side.light < 0.6, foot: foot(x) });
  const [a, b] = sides;
  const half = columnAt(across, 0.5);
  const lighter = a.light >= b.light ? 0 : 1;
  const light = Math.round(half.light * 25) / 25;
  return {
    a: make(a, suns[0], 0.12), b: make(b, suns[1], 0.88),
    half: brush({ light, cast: half.cast, sun: suns[lighter] ?? suns[1 - lighter], season: sides[lighter].ground, on: () => light < 0.5, lamp: light < 0.6, foot: foot(0.5) }),
  };
}, [sides, across, suns]);

/** Colours that go over from one side's to the other's, just as the sky does. */
function Tints({ id, sides, across }) {
  const [a, b] = sides;
  const stops = across.alike ? [0, 1] : Array.from({ length: 15 }, (_, i) => i / 14);
  const mixIn = (pick, w) => (a.ground === b.ground ? pick(a.ground) : mixed(pick(a.ground), pick(b.ground), w));
  const grad = (name, colour) => (
    <linearGradient key={name} id={`${id}-${name}`} gradientUnits="userSpaceOnUse" x1="0" x2={W} y1="0" y2="0">
      {stops.map((x) => <stop key={x} offset={r(x * 1000) / 1000} stopColor={colour(columnAt(across, x))} />)}
    </linearGradient>
  );
  // (A mixed colour is "rgb(…)": tone wants a hex.)
  const hexed = (c) => (c.startsWith("#") ? c : `#${c.match(/[0-9]+/g).map((v) => Number(v).toString(16).padStart(2, "0")).join("")}`);
  const ground = (key, most, haze) => (col) => {
    const base = under(tone(hexed(mixIn((season) => LAND[season][key], col.w)), col.light, most), col.cast);
    return haze ? mixed(base, cssOf(col.rows[2]), haze) : base;
  };
  const water = (hex, haze) => (col) => mixed(under(tone(hex, col.light, 0.62), col.cast), cssOf(col.rows[haze > 0.4 ? 2 : 1]), haze);
  return (
    <defs>
      {grad("haze", ground("far", 0.66, 0.62))}
      {grad("far", ground("far", 0.68, 0.36))}
      {grad("hill", ground("hill", 0.69, 0.1))}
      {grad("hilldeep", ground("lawn", 0.7, 0.06))}
      {grad("lawn", ground("lawn", 0.7, 0))}
      {grad("light", ground("light", 0.62, 0))}
      {grad("deep", ground("deep", 0.68, 0))}
      {grad("way", ground("way", 0.6, 0))}
      {grad("wayline", ground("wayline", 0.62, 0))}
      {grad("sea1", water("#a5d3e4", 0.5))}
      {grad("sea2", water("#5fa9cd", 0.18))}
      {grad("glint", water("#f2fbff", 0.1))}
      {grad("sand", (col) => under(tone(hexed(mixIn((season) => (season === "winter" ? "#eef3f7" : "#f4dfb4"), col.w)), col.light, 0.62), col.cast))}
      {grad("wet", (col) => under(tone(hexed(mixIn((season) => (season === "winter" ? "#cfdde8" : "#dcbf8e"), col.w)), col.light, 0.64), col.cast))}
      <linearGradient id={`${id}-down`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="1" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      <mask id={`${id}-sinks`} maskUnits="userSpaceOnUse" x="0" y="150" width={W} height="60"><rect x="0" y="150" width={W} height="60" fill={`url(#${id}-down)`} /></mask>
    </defs>
  );
}

/** How bright the crest of a hill is, from left to right: most under the sun. */
function CrestLight({ id, name, suns }) {
  const up = suns.filter((sun) => sun?.up);
  return (
    <linearGradient id={`${id}-${name}`} gradientUnits="userSpaceOnUse" x1="0" x2={W} y1="0" y2="0">
      {Array.from({ length: 11 }, (_, i) => i / 10).map((x) => {
        const near = up.reduce((most, sun) => Math.max(most, bell((x * W - sun.x) / 90) * (1 - sun.soft * 0.8) * (0.35 + sun.low * 0.65)), 0);
        const warm = up.some((sun) => sun.low > 0.55);
        return <stop key={x} offset={x} stopColor={warm ? "#ffe0a6" : "#fffbe2"} stopOpacity={r(near * 85) / 100} />;
      })}
    </linearGradient>
  );
}

/** Rows of something grown on a hill, seen from the side: a patch with its furrows. */
const Field = ({ p, d, rows, colour, line }) => (
  <g>
    <path d={d} fill={p.away(colour, 0.16)} />
    <path d={rows} fill="none" stroke={p.away(line, 0.16)} strokeWidth="1" strokeLinecap="round" opacity=".75" />
  </g>
);
const CROPS = { spring: [["#f3de74", "#dcbf4e"], ["#8cc27a", "#6fa663"]], summer: [["#efd27c", "#d6b257"], ["#7dba73", "#609c5e"]], autumn: [["#b98f5e", "#9c7446"], ["#d9b866", "#bd9a4b"]], winter: [["#f7fbfe", "#cfdeea"], ["#e3edf5", "#c6d7e4"]], bare: [["#a98e6d", "#8f7556"], ["#a9b581", "#8f9c68"]] };

const Trees = ({ list, a, b }) => list.map((one, i) => {
  const p = one.who ? b : a;
  const Tree = { oak: Oak, birch: Birch, fir: Fir }[one.kind];
  return <Tree key={i} p={p} x={one.x} y={one.y} s={one.s} flip={one.who > 0} />;
});

/** The farthest and the middle: hills, mountains or the sea, the town, their homes. */
export const Back = memo(function Back({ id, sides, across, suns, layout }) {
  const { a, b, half } = useBrushes(sides, across, suns);
  const fill = (name) => `url(#${id}-${name})`;
  const { between, hill, sea, shore, homes, trees = [], peaks = 0 } = layout;
  const one = between === "one";
  const ridge = (x) => 153 - 7 * bell((x - 96) / 62) - 9 * bell((x - 286) / 78) + 2.2 * Math.sin(x / 31 + 2) + 0.8 * Math.sin(x / 11);
  const second = (x) => 166 - 6 * bell((x - 150) / 70) - 5 * bell((x - 350) / 60) + 1.8 * Math.sin(x / 26) + 0.6 * Math.sin(x / 9);
  const crop = CROPS[half.season];
  const wood = (list, y, k) => list.map(([x, s], i) => <Fir key={i} p={{ ...half, t: (c) => half.away(c, k) }} x={x} y={y(x) + 2} s={s} line={false} />);
  return (
    <svg className="apart__art" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      <Tints id={id} sides={sides} across={across} />
      <defs><CrestLight id={id} name="crest" suns={suns} /></defs>
      {!sea && <path d={landOf(ridge)} fill={fill("haze")} />}
      {peaks > 0 && <Mountains p={half} x={165} y={174} k={peaks} />}
      {!sea && (
        <>
          <path d={landOf(second)} fill={fill("far")} />
          <path d={lineOf((x) => second(x) + 0.7, 0, W)} fill="none" stroke={fill("crest")} strokeWidth="1.500" opacity=".7" />
          {wood(one ? [[118, 0.24], [127, 0.31], [136, 0.25], [232, 0.27], [241, 0.21]] : [[112, 0.2], [119, 0.27], [252, 0.25], [260, 0.19]], second, 0.4)}
        </>
      )}
      {sea && <Sea id={id} fill={fill} layout={layout} suns={suns} sides={sides} />}
      {!sea && (
        <>
          <path d={landOf(hill)} fill={fill("hill")} />
          <path d={`${lineOf(hill, 0, W)}${through([[W, hill(W) + 7], [320, hill(320) + 5], [262, hill(262) + 9], [205, hill(205) + 5], [150, hill(150) + 8.500], [92, hill(92) + 5], [40, hill(40) + 9], [0, hill(0) + 5]], false)}Z`} fill={fill("light")} opacity=".4" />
          <path d={lineOf((x) => hill(x) + 0.7, 0, W)} fill="none" stroke={fill("crest")} strokeWidth="1.600" />
        </>
      )}
      {between === "land" && (
        <>
          <Field p={half} colour={crop[0][0]} line={crop[0][1]} d={`${lineOf((x) => hill(x) + 2, 128, 178)}L188 197 118 199Z`} rows="M134 182 125 198M143 183 136 198M152 183.500 148 198M161 184 159.500 197.500M170 184.500 172 197.500" />
          <Field p={half} colour={crop[1][0]} line={crop[1][1]} d={`${lineOf((x) => hill(x) + 2, 186, 238)}L254 198 194 197Z`} rows="M191 187C208 184.500 224 185 240 186.500M192.500 191C210 188.500 228 189 245 190.500M193.500 194.500C212 192.500 232 193 250 194.500" />
          <path d={`M182 ${r(hill(182) + 2)}h.01M184 ${r(hill(182) + 6)}h.01M186.500 ${r(hill(182) + 10)}h.01M190 ${r(hill(182) + 14)}h.01`} stroke={half.away(HEDGE[half.season][1], 0.14)} strokeWidth="4.800" strokeLinecap="round" />
        </>
      )}
      {between === "town" && <Town p={half} x={185} y={r(hill(185) + 4)} s={1} wide={layout.town} />}
      {layout.mill && <Mill p={half} x={MILL[0]} y={r(hill(MILL[0]) + 4)} />}
      {trees.filter((tree) => tree.kind !== "fir").length > 0 && <Trees list={[...trees].reverse()} a={a} b={b} />}
      <Ways layout={layout} fill={fill} />
      {homes.map(({ who, both, ...place }) => (who ? <LavenderHome key="b" p={b} {...place} /> : <RedHome key="a" p={a} {...place} both={both} />))}
      {one && (
        <>
          <Fir p={b} x={352} y={r(hill(352) + 4)} s={0.78} />
          <Fir p={b} x={367} y={r(hill(366) + 6)} s={0.6} />
          <Hedge p={b} x={279} y={r(hill(279) + 5)} s={0.62} flowers="#f4738b" />
          <Fence p={b} x={238} y={r(hill(240) + 8)} n={4} s={0.82} />
        </>
      )}
      {!one && (
        <>
          <Hedge p={a} x={homes[0].x + 14 * homes[0].s} y={homes[0].y + 1} s={0.5} flowers="#f4738b" />
          <Hedge p={b} x={homes[1].x - 15 * homes[1].s} y={homes[1].y + 1} s={0.54} flowers="#b79ae0" />
          <Post p={b} x={homes[1].x - 25 * homes[1].s} y={homes[1].y + 3} s={0.62} flip />
        </>
      )}
    </svg>
  );
});

export const MILL = [207, 34]; // where the mill stands, and how high its sails turn
const Mill = ({ p, x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-6.500 1-4.200-27H4.200L6.500 1Z" fill={p.away("#fdf1de", 0.1)} />
    <path d={p.side(x) > 0 ? "M-6.500 1-4.200-27H-.5L-1.500 1Z" : "M6.500 1 4.200-27H.5L1.500 1Z"} fill="#4a2a66" opacity=".13" />
    <path d="M-5.300-26.500C-4.500-33 4.500-33 5.300-26.500Z" fill={p.away("#c95a4a", 0.1)} />
    <path d="M-1.800 1v-5c0-3 3.600-3 3.600 0v5Z" fill={p.away("#8c5a55", 0.1)} />
    <path d="M-1.300-17h2.600v3.200h-2.600Z" fill={p.lit > 0.5 ? "#ffdc82" : p.away("#7fa5bd", 0.1)} />
  </g>
);

/** The water, its two shores, and the light that lies on it. */
function Sea({ id, fill, layout, suns, sides }) {
  const { hill, shore } = layout;
  const [l, R] = [shore, W - shore];
  const left = [[l - 24, 183], [l - 9, 190], [l + 1, 198], [l - 1, 208], [l - 9, 217], [l - 7, 227], [l + 6, 235], [l + 12, 242]];
  const right = [[R + 22, 184], [R + 10, 191], [R + 3, 200], [R + 7, 209], [R + 12, 218], [R + 6, 227], [R - 6, 234], [R - 13, 242]];
  const out = (list, by) => list.map(([x, y], i) => [x + by * (0.55 + 0.45 * Math.sin(i * 1.3 + 1)) * (y > 186 ? 1 : 0.4), y + 0.8]);
  const shoreOf = (list, side) => `${side < 0 ? lineOf(hill, 0, list[0][0] - 14) : `M${W} ${r(hill(W))}${Array.from({ length: Math.ceil((W - list[0][0] - 14) / 6) + 1 }, (_, i) => { const x = Math.max(list[0][0] + 14, W - i * 6); return `L${r(x)} ${r(hill(x))}`; }).join("")}`}${through(list, false)}V${H + 4}H${side < 0 ? 0 : W}Z`;
  return (
    <>
      <defs>
        <linearGradient id={`${id}-deepsea`} x1="0" x2="0" y1="164" y2="238" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".85" /><stop offset="1" stopColor="#fff" /></linearGradient>
        <mask id={`${id}-deeper`} maskUnits="userSpaceOnUse" x="0" y="160" width={W} height="84"><rect y="160" width={W} height="84" fill={`url(#${id}-deepsea)`} /></mask>
      </defs>
      <path d={`M0 164H${W}V${H + 4}H0Z`} fill={fill("sea1")} />
      <path d={`M0 164H${W}V${H + 4}H0Z`} fill={fill("sea2")} mask={`url(#${id}-deeper)`} />
      <path d={`M0 164.500H${W}`} stroke={fill("glint")} strokeWidth="1" opacity=".55" />
      {/* The sun's or the moon's own way over the water. */}
      {suns.map((sun, i) => {
        const light = sun?.up ? { x: sun.x, much: (0.45 + sun.low * 0.5) * (1 - sun.soft * 0.8), c: sun.low > 0.55 ? "#ffe2b0" : "#fffdf0" } : sides[i].moonX ? { x: sides[i].moonX, much: 0.5 * (1 - (sides[i].soft ?? 0)), c: "#fff3d0" } : null;
        if (!light || light.much < 0.08) return null;
        return <path key={i} d={[[0, 7], [1, 11], [-2, 9], [3, 15], [-3, 12], [2, 17], [-1, 13], [4, 16]].map(([dx, w], n) => `M${r(light.x + dx * 1.300 - w / 2)} ${r(167 + n * 3.300 + n * n * 0.28)}h${w}`).join("")} stroke={light.c} strokeWidth="1.600" strokeLinecap="round" opacity={r(light.much * 80) / 100} />;
      })}
      <path d={[[148, 174, 9], [206, 171, 12], [176, 177, 7], [232, 179, 13], [139, 186, 11], [205, 190, 15], [160, 200, 13], [221, 205, 12], [146, 214, 12], [214, 221, 15], [170, 229, 14], [204, 236, 12]].filter(([x]) => x > l + 4 && x < R - 12).map(([x, y, w]) => `M${x} ${y}q${w / 4}-1.300 ${w / 2} 0t${w / 2} 0`).join("")} fill="none" stroke={fill("glint")} strokeWidth="1.300" strokeLinecap="round" opacity=".6" />
      {[[left, 1, "a"], [right, -1, "b"]].map(([list, by, key]) => (
        <g key={key}>
          <path d={shoreOf(out(list, by * 12), -by)} fill={fill("glint")} opacity=".5" />
          <path d={shoreOf(out(list, by * 9), -by)} fill={fill("wet")} />
          <path d={shoreOf(out(list, by * 5.500), -by)} fill={fill("sand")} />
          <path d={shoreOf(out(list, by * -3.500), -by)} fill={fill("hill")} />
        </g>
      ))}
      <path d={lineOf((x) => hill(x) + 0.7, 0, l - 40)} fill="none" stroke={fill("crest")} strokeWidth="1.600" />
      <path d={lineOf((x) => hill(x) + 0.7, R + 40, W)} fill="none" stroke={fill("crest")} strokeWidth="1.600" />
    </>
  );
}

/**
 * The ways: from each door down to the garden and over to the other's; by the sea each goes down to the beach. Drawn whole
 * at the back, and once more over the lawn (`clip`), so it's one way over both.
 */
function Ways({ layout, fill, clip }) {
  const { between, homes, stands, sea } = layout;
  const [door] = homes;
  const down = (home, to) => {
    const turn = Math.sign(to - home.x) || 1;
    return [[home.x, home.y, 4.500 * home.s], [home.x + turn * 1.500, home.y + 7, 6.500], [home.x + turn * 5, lerp(home.y, 204, 0.55), 9], [home.x + turn * 10, 204, 13], [lerp(home.x, to, 0.55), 216, 23], [to + turn * 6, 224, 32]];
  };
  const [a, b] = stands;
  const lines = between === "one"
    ? [[[door.x, door.y, 6], [door.x - 3, door.y + 7, 8], [door.x + 1, door.y + 15, 11], [door.x + 3, 199, 17], [door.x - 6, 209, 27], [door.x - 34, 218, 46], [door.x - 84, 226, 68], [door.x - 140, 234, 92], [door.x - 200, 244, 120]]]
    : sea
      ? homes.map((home, i) => { const to = i ? b : a; const turn = Math.sign(to - home.x) || 1; return [...down(home, to), [to + turn * 26, 232, 34], [to + turn * 34, 243, 40]]; })
      : [[...down(homes[0], a), [lerp(a, 185, 0.5), 230, 30], [185, 232, 26], [lerp(b, 185, 0.5), 230, 30], ...down(homes[1], b).reverse()]];
  return (
    <g clipPath={clip}>
      {lines.map((points, i) => (
        <g key={i}>
          <path d={wayOf(points.map(([x, y, w]) => [x, y, w + 1.500]))} fill={fill("wayline")} />
          <path d={wayOf(points)} fill={fill("way")} />
        </g>
      ))}
    </g>
  );
}

/** What grows on the lawn, here and there, never on the way: small flowers, leaves that have come down, marks in the snow. */
const SPOTS = [[14, 219, 1], [28, 232, 0], [9, 235, 2], [66, 209, 1], [104, 236, 0], [122, 211, 2], [141, 208, 0], [226, 209, 1], [250, 236, 2], [243, 211, 0], [301, 210, 2], [334, 233, 1], [352, 219, 0], [361, 234, 2], [316, 221, 0]];
function Lawn({ p, list }) {
  const { season } = p;
  const land = LAND[season];
  const tuft = ([x, y], k = 1) => `M${x} ${y}q-.5-3-2.200-${r(4.600 * k)}M${x + 1.500} ${y}q.2-3.500 0-${r(6.200 * k)}M${x + 3} ${y}q.6-2.600 2.600-${r(4 * k)}`;
  return (
    <g>
      <path d={list.map((spot, i) => tuft([spot[0] - 5, spot[1] - 1], i % 3 ? 0.9 : 1.15)).join("")} fill="none" stroke={season === "winter" ? p.g("#a9bfd2") : p.g(land.deep)} strokeWidth="1.300" strokeLinecap="round" />
      {(season === "spring" || season === "summer") && list.map(([x, y, kind], i) => {
        const colour = (season === "spring" ? ["#fff8ee", "#f4738b", "#f7cf4f"] : ["#fffaf0", "#f06a4e", "#b79ae0"])[kind];
        return (
          <g key={i}>
            <path d={`M${x + 3} ${y}q.5-2.500.2-4.600M${x + 8} ${y + 1}q0-2-.4-3.400`} stroke={p.g(land.deep)} strokeWidth="1" strokeLinecap="round" fill="none" />
            <path d={`M${x + 3.200} ${y - 5.400}h.01M${x + 7.600} ${y - 3.200}h.01`} stroke={p.t(colour)} strokeWidth="3.700" strokeLinecap="round" />
            {kind === 0 && <path d={`M${x + 3.200} ${y - 5.400}h.01M${x + 7.600} ${y - 3.200}h.01`} stroke={p.t("#f2b63c")} strokeWidth="1.500" strokeLinecap="round" />}
          </g>
        );
      })}
      {season === "autumn" && list.map(([x, y, kind], i) => <path key={i} d={`M${x + 2} ${y}c1.500-2.600 4.600-2.400 6-.2-2 1.900-4.500 2-6 .2ZM${x + 9} ${y + 2.500}c1-2 3.400-2 4.600-.4-1.500 1.600-3.400 1.700-4.600.4Z`} fill={p.t(["#d3622f", "#f0ab3e", "#b9442c"][kind])} />)}
      {season === "winter" && <path d={list.map(([x, y]) => `M${x + 3} ${y}c1.500-2.600 6-3 8 0Z`).join("")} fill={p.g("#ffffff")} />}
    </g>
  );
}

/** What they sit on: a picture of its own, there quickly as somebody sits down. */
export const Seats = memo(function Seats({ id, sides, across, suns, seats }) {
  const { a, b } = useBrushes(sides, across, suns);
  return (
    <svg className="apart__art" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-under`} x1="0" x2="0" y1="207" y2="238" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#3a1d4e" /><stop offset="1" stopColor="#3a1d4e" stopOpacity=".12" /></linearGradient>
      </defs>
      {seats.map((seat) => (
        <g key={seat.key}>
          <Cast fill={`url(#${id}-under)`} p={seat.right ? b : a} x={seat.x} y={GROUND + 1.500} w={seat.wide} h={26} />
          {seat.kind === "log" ? <Log p={b} x={seat.x} y={GROUND + 1} wide={seat.wide} /> : <Bench p={seat.right ? b : a} x={seat.x} y={GROUND + 1} wide={seat.wide} />}
        </g>
      ))}
    </svg>
  );
});

/** The lawn and what stands on it: the last of the land behind the two of them. */
export const Near = memo(function Near({ id, sides, across, suns, layout, words }) {
  const { a, b, half } = useBrushes(sides, across, suns);
  const fill = (name) => `url(#${id}-${name})`;
  const { between, sea, shore, lamps, tree, stands, sign } = layout;
  const one = between === "one";
  const of = (who) => (who ? b : a);
  const board = !one && words ? { fits: (stands[1] - stands[0] - 74) / boardOf(words), between: (lamps[1].x - lamps[0].x - 26) / (boardOf(words) + 13) } : null; // (with its arrow, clear of both lamps)
  const post = board && (sea ? 0.84 : between === "town" ? Math.min(0.82, board.fits) : Math.max(0.6, Math.min(0.86, board.between)));
  const spots = SPOTS.filter(([x]) => (one ? x < 145 || x > 330 || (x > 296 && x < 300) : sea ? x < shore - 14 || x > W - shore + 12 : true)).filter(([x]) => stands.every((at) => Math.abs(x - at) > 26));
  const [front, back] = sea ? [lineOf(LAWN, 0, shore - 22), lineOf(LAWN, W - shore + 24, W)] : [null, null];
  return (
    <svg className="apart__art" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      <Tints id={id} sides={sides} across={across} />
      <defs>
        <CrestLight id={id} name="crest" suns={suns} />
        <clipPath id={`${id}-low`}><path d={`${lineOf(LAWN, 0, W)}V${H + 6}H0Z`} /></clipPath>
        <linearGradient id={`${id}-cast`} x1="0" x2="0" y1="207" y2="238" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#3a1d4e" /><stop offset="1" stopColor="#3a1d4e" stopOpacity=".12" /></linearGradient>
        <linearGradient id={`${id}-foot`} x1="0" x2="0" y1="206" y2="240" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#2a1840" stopOpacity="0" /><stop offset="1" stopColor="#2a1840" stopOpacity=".16" /></linearGradient>
      </defs>
      {sea ? (
        <>
          <path d={`${front}${through([[shore - 14, 206], [shore - 18, 215], [shore - 17, 226], [shore - 6, 235], [shore - 1, 244]], false)}H0Z`} fill={fill("lawn")} />
          <path d={`${back}V244${through([[W - shore + 2, 244], [W - shore + 7, 235], [W - shore + 21, 226], [W - shore + 24, 216], [W - shore + 19, 207]], false)}Z`} fill={fill("lawn")} />
          <path d={`${front}${back}`} fill="none" stroke={fill("crest")} strokeWidth="1.500" opacity=".8" />
          <Island p={half} x={185} y={layout.rockAt} s={layout.rock} tower={!words} />
          {words && <Sign p={half} words={words} x={185} y={layout.rockAt - 6} s={0.8} />}
        </>
      ) : (
        <>
          <path d={landOf(LAWN)} fill={fill("lawn")} />
          <path d={`${lineOf(LAWN, 0, W)}${through([[W, 209], [312, 205], [250, 210], [185, 206], [122, 210], [58, 205.500], [0, 209]], false)}Z`} fill={fill("light")} opacity=".34" />
          <path d={lineOf((x) => LAWN(x) + 0.7, 0, W)} fill="none" stroke={fill("crest")} strokeWidth="1.700" />
        </>
      )}
      <path d={sea ? `M0 206H${shore - 14}L${shore - 1} 244H0ZM${W} 206H${W - shore + 19}L${W - shore + 2} 244H${W}Z` : `M0 206H${W}V244H0Z`} fill={`url(#${id}-foot)`} />
      <Ways layout={layout} fill={fill} clip={`url(#${id}-low)`} />
      <Lawn p={a} list={spots.filter(([x]) => x < 185)} />
      <Lawn p={b} list={spots.filter(([x]) => x >= 185)} />
      {tree && (
        <>
          <Cast fill={fill("cast")} p={a} x={tree.x} y={tree.y + 0.5} w={15} h={96} tall={78} />
          <Oak p={a} x={tree.x} y={tree.y} s={tree.s} rise={tree.rise} part={a.season === "winter" || a.season === "bare" ? null : "trunk"} />
        </>
      )}
      {sign && <Sign p={a} words={words} {...sign} />}
      {!one && !sea && words && post > 0.6 && (
        <>
          <Cast fill={fill("cast")} p={half} x={185} y={208} w={4} h={36} tall={boardOf(words) * post * 0.8} />
          <Sign p={half} words={words} x={185} y={208} s={post} high={33} />
        </>
      )}
      {lamps.map((lamp, i) => (
        <g key={i}>
          <Cast fill={fill("cast")} p={of(lamp.who)} x={lamp.x} y={lamp.y + 1} w={5} h={lamp.tall} />
          <Lamp p={of(lamp.who)} x={lamp.x} y={lamp.y} tall={lamp.tall} arm={lamp.arm} />
        </g>
      ))}
    </svg>
  );
});
export { LEAVES, brush, r };
