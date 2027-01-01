// What a kept photo or film hangs on beside the whole road (round 13): a post with a little roof, an easel, a trellis, a
// shepherd's crook, a line of red thread from post to post, a garden fence, and for a film two posts with a red valance and two stools before it.
// Nothing floats. Each is a small picture of its own (`Holder`); the photos themselves are buttons on top (`Card`).
// Each is drawn standing on 0 0, 100 high, with the light from the upper left. How they lie: roadKept.js. Styles: roadStands.css.
import { memo } from "react";
import { mediaSrc } from "../../../lib/chatMedia.js";
import { smallOf } from "./MemoryRows.jsx";
import { Foot, at, r } from "./road.jsx";
import { u } from "./roadLife.jsx";
import { clockWords, standWords, whenWords } from "./roadKept.js";
import { between } from "./sky.js";
import "./roadStands.css";

// ---------- the wood ----------

const WOOD = { oak: ["#c98f5c", "#e9bd86", "#94633a"], birch: ["#efe2cf", "#ffffff", "#b9a58f"], grey: ["#a99aa6", "#cfc3cb", "#776a78"] };
/** A post from its foot up to `y`: its light side, its dark side, a knot, the grain. */
const Post = ({ p, x = 0, y, w = 6.4, wood = "oak", foot = 2, seed = 0 }) => {
  const [c, light, dark] = WOOD[wood].map(p.t);
  const h = w / 2;
  return (
    <g>
      <path d={`M${r(x - h)} ${foot}V${y}H${r(x + h)}V${foot}Q${x} ${foot + 2.2} ${r(x - h)} ${foot}Z`} fill={c} {...p.line} strokeWidth="1.500" />
      <path d={`M${r(x + h - 1.9)} ${foot}V${y + 1}`} stroke={dark} strokeWidth="2.200" opacity=".75" />
      <path d={`M${r(x - h + 1.7)} ${foot - 2}V${y + 1.500}`} stroke={light} strokeWidth="1.500" />
      <path d={`M${r(x + 0.2)} ${-12 - seed * 3}v-7M${r(x - 0.4)} ${-40 - seed * 5}v-5M${r(x + 0.5)} ${y + 15}v-6`} stroke={dark} strokeWidth=".9" strokeLinecap="round" opacity=".8" />
      {wood === "birch" && <path d={`M${r(x - h + 0.8)} -14h2.600M${r(x + 0.4)} -27h2.200M${r(x - h + 0.8)} -46h2M${r(x + 0.6)} -60h2`} stroke={p.t("#5b4a50")} strokeWidth="1.300" strokeLinecap="round" />}
    </g>
  );
};
/** A stick that leans, with its light edge. */
const Leg = ({ p, d, w = 4, wood = "oak", dim = 0 }) => {
  const [c, light] = WOOD[wood].map((one) => (dim ? between(p.t(one), p.ink, dim) : p.t(one)));
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={p.ink} strokeWidth={w + 2.8} />
      <path d={d} stroke={c} strokeWidth={w} />
      <path d={d} stroke={light} strokeWidth={r(w * 0.28)} transform={`translate(${r(-w * 0.22)} -.3)`} />
    </g>
  );
};
const BLADES = { spring: "#5f9a58", summer: "#3f8a50", autumn: "#a8763a", winter: "#8fb0cf", bare: "#7f8c58" };
const BLOOM = { spring: ["#ff8fae", "#fff3f6"], summer: ["#ffd34f", "#f4738b"], autumn: ["#e2672f", "#ffcf5c"], winter: ["#ffffff", "#dcebfa"], bare: ["#c3a46a", "#e3d6a4"] };
/** Grass round a foot, and two small flowers (snow in the winter). */
const Tuft = ({ p, season, x = 0, y = 0, s = 1, flowers = true }) => (
  <g {...at(x, y, s)}>
    {season === "winter" ? (
      <path d="M-12 3.500C-11-2-5-3.500 0-3 6-4 11-1 12 3.500 5 5.500-6 5.500-12 3.500Z" fill={p.t("#ffffff")} stroke={p.t("#b7cfe8")} strokeWidth="1.100" />
    ) : (
      <>
        <path d="M-7 4q-3.500-4-5.500-9.500M-4.500 4.500q-1.500-5-1.500-9M5 4.500q1.500-5 3.500-8.500M8 4q2.500-3.500 5-6" fill="none" stroke={p.t(BLADES[season])} strokeWidth="1.900" strokeLinecap="round" />
        {flowers &&
          [[-12.5, -7.5, 0], [13.5, -4, 1]].map(([fx, fy, k]) => (
            <g key={k}>
              <circle cx={fx} cy={fy} r="2.700" fill={p.t(BLOOM[season][k])} stroke={p.ink} strokeWidth=".8" />
              <circle cx={fx - 0.2} cy={fy} r="1" fill={p.t(k ? "#fff3c9" : "#f0a83c")} />
            </g>
          ))}
      </>
    )}
  </g>
);

// ---------- for one ----------

const ROOFS = [["#d6304f", "#f2667c", "#9c1f3a"], ["#7a8fc9", "#a9bbe8", "#53659c"], ["#5f9f7c", "#93c9a5", "#3f7458"]];
/** A wayside post: a gable keeps the photo dry. */
const Wayside = ({ p, season, seed }) => {
  const [c, light, dark] = ROOFS[seed % 3].map(p.t);
  const snow = season === "winter" && p.t("#fbfdff");
  return (
    <>
      <Post p={p} y={-98} seed={seed % 3} />
      <Leg p={p} d="M-2-78-19-91M2-78 19-91" w={2.6} />
      {/* The board under the roof, then its two sides, the far one in the shade. */}
      <path d="M-30-90 0-105 30-90 27-87.500H-27Z" fill={p.t("#e9c699")} {...p.thin} />
      <path d="M0-111 39-91.500 36-86 0-104Z" fill={dark} {...p.line} strokeWidth="1.400" />
      <path d="M0-111-39-91.500-36-86 0-104Z" fill={c} {...p.line} strokeWidth="1.400" />
      <path d="M-34.500-91-2-107.300" stroke={light} strokeWidth="1.900" strokeLinecap="round" />
      <path d="M-28-93.500l1.700 3.400M-19-98l1.700 3.300M-10-102.500l1.700 3.300M10-102.500l-1.700 3.300M19-98l-1.700 3.300M28-93.500l-1.700 3.400" stroke={p.ink} strokeWidth=".9" strokeLinecap="round" opacity=".55" />
      {snow && <path d="M0-115C12-110 30-100 40-92 37-89.500 34-92 30-92S20-99 14-99.500 5-105 0-105-9-101-14-100-24-93-29-93-37-89.500-40-92C-30-100-12-110 0-115Z" fill={snow} {...p.thin} strokeWidth="1" />}
      <path d="M0-112.500C-2.600-114.600-5-116.500-5-119-5-121.800-1.600-122.400 0-119.900 1.600-122.400 5-121.800 5-119 5-116.500 2.600-114.600 0-112.500Z" fill={p.t("#ffd56b")} {...p.thin} strokeWidth="1" />
      <Tuft p={p} season={season} />
    </>
  );
};
/** A painter's easel; the picture stands on its ledge. */
const Easel = ({ p, season, seed }) => (
  <>
    <Leg p={p} d="M1-100 15-5" w={3.2} dim={0.22} />
    <Leg p={p} d="M-1.500-103-28 1M1.500-103 28 1" w={4} />
    <Leg p={p} d="M-19.500-34H19.500" w={2.8} />
    <path d="M-4.500-104.500H4.500V-94.500H-4.500Z" fill={p.t("#c98f5c")} {...p.thin} />
    <circle cx="0" cy="-99.500" r="1.500" fill={p.t("#ffd56b")} stroke={p.ink} strokeWidth=".8" />
    {/* The ledge with a brush and a dab of the last colours. */}
    <path d="M-36-19H36V-13.500H-36Z" fill={p.t("#dba873")} {...p.thin} strokeWidth="1.400" />
    <path d="M-34.500-17.600H34.500" stroke={p.t("#f3d2a2")} strokeWidth="1.100" />
    <path d="M23-12 39-7" stroke={p.ink} strokeWidth="3" strokeLinecap="round" />
    <path d="M23-12 36-7.900" stroke={p.t("#7fb6d9")} strokeWidth="1.400" strokeLinecap="round" />
    <path d="M38.500-7.200l4.600.4-3.600-3Z" fill={p.t(seed % 2 ? "#f4738b" : "#ffc53d")} {...p.thin} strokeWidth=".9" />
    <Tuft p={p} season={season} x={-28} y={1} s={0.72} />
    <Tuft p={p} season={season} x={28} y={1} s={0.6} flowers={false} />
  </>
);
const LEAFY = { spring: ["#6fb562", "#a5d98f"], summer: ["#4f9f5c", "#86cb70"], autumn: ["#c9502f", "#f0a04a"], winter: ["#6f9c94", "#ffffff"], bare: ["#8b875a", "#b9b37c"] };
const VINE = [[-37, -10, 20], [-31, -22, -30], [-38, -36, 40], [-31, -50, -20], [-38, -64, 30], [-33, -79, -10], [-27, -92, 60], [-13, -103, 80], [3, -106, 100], [17, -101, 120], [30, -90, 150], [37, -76, 170], [32, -62, 200], [38, -47, 160], [31, -33, 210]];
/** A trellis with something climbing up it; the photo hangs under its arch. */
const Trellis = ({ p, season, seed }) => {
  const [leaf, light] = LEAFY[season].map(p.t);
  const white = p.t("#fffaf2");
  const roses = season === "spring" || season === "summer";
  return (
    <>
      <path d="M-34 1V-80C-34-108 34-108 34-80V1" fill="none" stroke={p.ink} strokeWidth="6.600" />
      <g stroke={p.ink} strokeWidth="3.400"><path d="M-33-70 33-26M-33-48 33-4M-33-26 8 1M33-70-33-26M33-48-33-4M33-26-8 1" /></g>
      <g stroke={white} strokeWidth="1.700"><path d="M-33-70 33-26M-33-48 33-4M-33-26 8 1M33-70-33-26M33-48-33-4M33-26-8 1" /></g>
      <path d="M-34 1V-80C-34-108 34-108 34-80V1" fill="none" stroke={white} strokeWidth="3.900" />
      <path d="M35.200 1V-80C35.200-88 31-94 25-97" fill="none" stroke={p.t("#d9c6cf")} strokeWidth="1.300" />
      <path d="M-37 2C-40-14-30-20-36-34S-31-54-37-68-26-92-15-102 18-106 29-92 34-68 36-56 33-40 34-30" fill="none" stroke={p.t(season === "autumn" ? "#8a4f34" : "#5a7a4c")} strokeWidth="1.700" strokeLinecap="round" />
      {VINE.map(([x, y, turn], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${turn}) scale(${r(0.92 + ((i * 7 + seed) % 4) * 0.09)})`}>
          <path d="M0 0C2-5 8-6 11-2 9 3 3 4 0 0Z" fill={i % 3 ? leaf : light} {...p.thin} strokeWidth=".9" />
          <path d="M1.500-.6 8-1.900" stroke={i % 3 ? light : leaf} strokeWidth=".8" strokeLinecap="round" />
        </g>
      ))}
      {roses &&
        [[-35, -30, 1], [-36, -73, 0.86], [-17, -101, 1], [24, -98, 0.9], [36, -68, 0.84], [33, -40, 0.7]].map(([x, y, s], i) => (
          <g key={x} {...at(x, y, s)}>
            <path d="M0-5.200C3.400-6 6-3 5 0 6 3.600 2.600 5.800 0 5-3.400 6-6 3-5 0-6-3-3.400-6 0-5.200Z" fill={p.t(["#f4738b", "#ff9db0", "#e8455f"][(i + seed) % 3])} {...p.thin} strokeWidth="1" />
            <path d="M-2.400-.4C-2-3 2.200-3 2.400-.2 2.200 2.200-1 2.400-1.200.6-1-.8.8-.8.8.2" fill="none" stroke={p.t("#b32a48")} strokeWidth=".9" strokeLinecap="round" />
          </g>
        ))}
      <Tuft p={p} season={season} x={-34} y={1} s={0.8} flowers={false} />
      <Tuft p={p} season={season} x={34} y={1} s={0.8} />
    </>
  );
};
/** A shepherd's crook with a ring; the photo hangs from it on two strings. */
const Crook = ({ p, season }) => {
  const [iron, light] = [p.t("#6d5a78"), p.t("#a993b5")];
  const d = "M-35 3V-80C-35-114 7-117 7-101 7-95-1-94-1-99";
  return (
    <>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} stroke={p.ink} strokeWidth="5.200" />
        <path d={d} stroke={iron} strokeWidth="2.900" />
        <path d="M-35.800 0V-80C-35.800-104-16-111-4-109.500" stroke={light} strokeWidth="1" />
        <path d="M-35-58C-44-58-46-70-38-71-33-71-33-64-37.500-64.500" stroke={p.ink} strokeWidth="3.800" />
        <path d="M-35-58C-44-58-46-70-38-71-33-71-33-64-37.500-64.500" stroke={iron} strokeWidth="1.700" />
        <path d="M3-94.500-21-85M3-94.500 21-85" stroke={p.ink} strokeWidth="1.300" />
      </g>
      <circle cx="3" cy="-95.500" r="2.900" fill="none" stroke={p.ink} strokeWidth="2.800" />
      <circle cx="3" cy="-95.500" r="2.900" fill="none" stroke={p.t("#ffd56b")} strokeWidth="1.300" />
      <Tuft p={p} season={season} x={-35} y={2} />
    </>
  );
};

// ---------- for a film, and for several ----------

/** An evening in the open: two posts, a red and white valance, and two stools before the screen. */
const Cinema = ({ p, season }) => (
  <>
    <Post p={p} x={-41} y={-94} w={5.4} seed={1} />
    <Post p={p} x={41} y={-94} w={5.4} seed={2} />
    <path d="M-40-21.500H40" {...p.line} strokeWidth="4.600" />
    <path d="M-40-21.500H40" stroke={p.t("#c98f5c")} strokeWidth="2.200" />
    {Array.from({ length: 8 }, (_, i) => {
      const x = -48 + i * 12;
      return <path key={x} d={`M${x + 1.500} -98H${x + 10.500}L${x + 12} -86C${x + 12} -78.500 ${x} -78.500 ${x} -86Z`} fill={p.t(i % 2 ? "#fff6ea" : i < 5 ? "#e0405e" : "#c9304c")} {...p.thin} strokeWidth="1.200" />;
    })}
    <path d="M-49-98.500H49" {...p.line} strokeWidth="4.800" />
    <path d="M-49-98.500H49" stroke={p.t("#dba873")} strokeWidth="2.400" strokeLinecap="round" />
    <path d="M-48-99.200H20" stroke={p.t("#f6dcb2")} strokeWidth=".9" strokeLinecap="round" />
    {[-41, 41].map((x) => <circle key={x} cx={x} cy="-103.500" r="3.300" fill={p.lamp ? "#ffe9a8" : p.t("#ffd56b")} {...p.thin} />)}
    {[[-15, "#8f9fd6", "#b6c3ee"], [13, "#f0a83c", "#ffd07a"]].map(([x, c, light], i) => (
      <g key={x} {...at(x, 5 + i, 0.92)}>
        <Foot p={p} w={11} y={1} />
        <path d="M-6-7-8 1M6-7 8 1M0-6V2" {...p.line} strokeWidth="2.400" />
        <path d="M-9.500-10.500C-9.500-13.500 9.500-13.500 9.500-10.500V-8C9.500-5 -9.500-5 -9.500-8Z" fill={p.t(c)} {...p.thin} />
        <ellipse cx="0" cy="-10.700" rx="8" ry="1.900" fill={p.t(light)} />
      </g>
    ))}
    <Tuft p={p} season={season} x={-41} y={1} s={0.8} />
    <Tuft p={p} season={season} x={41} y={1} s={0.8} flowers={false} />
  </>
);
const Ball = ({ p, x }) => <circle cx={x} cy="-88.500" r="3.700" fill={p.lamp ? "#ffe9a8" : p.t("#ffd56b")} {...p.thin} />;
/** Somebody lives on this post. */
const BirdHouse = ({ p, x }) => (
  <g transform={`translate(${r(x)} -85)`}>
    <path d="M-7.500 0V-11L0-17.500 7.500-11V0Z" fill={p.t("#fff1da")} {...p.thin} strokeWidth="1.300" />
    <path d="M3.500 0V-13.500L7.500-10.500V0Z" fill={p.t("#e3c9a4")} />
    <path d="M-10.500-9.500 0-19.500 10.500-9.500" fill="none" {...p.line} strokeWidth="4.800" />
    <path d="M-10.500-9.500 0-19.500 10.500-9.500" fill="none" stroke={p.t("#5f8fc4")} strokeWidth="2.500" strokeLinejoin="round" strokeLinecap="round" />
    <circle cx="-.6" cy="-7.500" r="2.700" fill={p.lamp ? "#ffd977" : p.t("#5b3a3f")} stroke={p.ink} strokeWidth=".9" />
    <path d="M-.6-2.500h.01" stroke={p.ink} strokeWidth="2" strokeLinecap="round" />
  </g>
);
const SAG = 8;
/** How high the thread hangs at `x` on a line `w` wide. */
export const threadAt = (x, w) => { const t = Math.min(1, Math.max(0, x / (w - 14) + 0.5)); return -82 + 4 * SAG * t * (1 - t); };
/** The red thread from post to post. */
const Thread = ({ p, season, seed, w, lines }) => {
  const a = w / 2 - 7;
  const wood = seed % 4 === 1 ? "birch" : "oak";
  const d = `M${r(-a)} -82Q0 ${-82 + SAG * 2} ${r(a)} -82`;
  const [left, right] = seed % 3 === 1 ? [BirdHouse, Ball] : seed % 3 === 2 ? [Ball, BirdHouse] : [Ball, Ball];
  const [Left, Right] = [left, right];
  return (
    <>
      <Post p={p} x={-a} y={-85} w={5.6} wood={wood} />
      <Post p={p} x={a} y={-85} w={5.6} wood={wood} seed={1} />
      <Left p={p} x={-a} />
      <Right p={p} x={a} />
      <g fill="none" strokeLinecap="round">
        <path d={d} stroke={lines.redRim} strokeWidth="3" />
        <path d={d} stroke={lines.red} strokeWidth="1.500" />
        {/* Wound round the posts, and an end that was left over. */}
        <path d={`M${r(-a - 3)} -80.500h6M${r(-a - 3)} -83.300h6M${r(a - 3)} -80.500h6M${r(a - 3)} -83.300h6`} stroke={lines.redRim} strokeWidth="2.600" />
        <path d={`M${r(-a - 3)} -80.500h6M${r(-a - 3)} -83.300h6M${r(a - 3)} -80.500h6M${r(a - 3)} -83.300h6M${r(a + 3)} -80.500q3 4 1 9`} stroke={lines.red} strokeWidth="1.300" />
      </g>
      <Tuft p={p} season={season} x={-a} y={1} s={0.8} flowers={seed % 2 === 0} />
      <Tuft p={p} season={season} x={a} y={1} s={0.8} flowers={seed % 2 === 1} />
    </>
  );
};

/** A garden fence with a red thread along its top: the pictures are clipped to it. */
const Pickets = ({ p, season, seed, w, lines }) => {
  const [white, light, dark] = seed % 2 ? ["#fffaf2", "#ffffff", "#d9c6cf"].map(p.t) : ["#d9a573", "#f3cd9b", "#a5723f"].map(p.t);
  const n = Math.round((w - 6) / 12.5);
  const apart = (w - 12) / (n - 1);
  const snow = season === "winter";
  return (
    <>
      <path d={`M${r(-w / 2 + 1)} -20H${r(w / 2 - 1)}M${r(-w / 2 + 1)} -50H${r(w / 2 - 1)}`} {...p.line} strokeWidth="6.400" />
      <path d={`M${r(-w / 2 + 1)} -20H${r(w / 2 - 1)}M${r(-w / 2 + 1)} -50H${r(w / 2 - 1)}`} stroke={dark} strokeWidth="3.800" strokeLinecap="round" />
      {Array.from({ length: n }, (_, i) => {
        const [x, high] = [r(-w / 2 + 6 + i * apart), -66 - (((i * 5 + seed) % 3) - 1) * 1.300 - (i === 0 || i === n - 1 ? 7 : 0)];
        return (
          <g key={i}>
            <path d={`M${r(x - 4)} 2V${high + 5}L${x} ${high}L${r(x + 4)} ${high + 5}V2Z`} fill={white} {...p.thin} strokeWidth="1.300" />
            <path d={`M${r(x + 2.7)} 1V${high + 5}`} stroke={dark} strokeWidth="1.900" opacity=".8" />
            <path d={`M${r(x - 2.6)} 0V${high + 5.5}`} stroke={light} strokeWidth="1.100" />
            <path d={`M${x} -20h.01M${x} -50h.01`} stroke={p.ink} strokeWidth="1.500" strokeLinecap="round" opacity=".6" />
            {snow && <path d={`M${r(x - 4.6)} ${high + 6}Q${x} ${high - 5} ${r(x + 4.6)} ${high + 6}Q${x} ${high + 2.500} ${r(x - 4.6)} ${high + 6}Z`} fill={p.t("#fbfdff")} {...p.thin} strokeWidth=".9" />}
          </g>
        );
      })}
      <g fill="none" strokeLinecap="round">
        <path d={`M${r(-w / 2 + 2)} -56Q${r(-w / 4)} -51 0 -55.500T${r(w / 2 - 2)} -56`} stroke={lines.redRim} strokeWidth="2.800" />
        <path d={`M${r(-w / 2 + 2)} -56Q${r(-w / 4)} -51 0 -55.500T${r(w / 2 - 2)} -56`} stroke={lines.red} strokeWidth="1.400" />
      </g>
      <Tuft p={p} season={season} x={r(-w / 2 + 5)} y={2} s={0.86} />
      <Tuft p={p} season={season} x={r(w / 2 - 6)} y={2} s={0.78} />
    </>
  );
};

const ONES = [Wayside, Easel, Trellis, Crook];
const HOLDS = ["pin", "ledge", "peg", "ring"];
const hash = (text) => [...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
/** What each of a hill's stands hangs on goes by its own day, so it stays when another one goes; two next to each other never the same. */
export function turnsOf(spots) {
  const all = spots.map(({ stands }) => hash(stands[0].key));
  if (all.length > 1 && all[0] % 4 === all[1] % 4) all[1] += 1;
  return all;
}
/** What `stands` (one, two or three) hang on. `nth`: whose turn it is. */
const kindOf = (stands, nth) => (stands.length > 1 ? (nth % 3 === 1 ? "fence" : "thread") : stands[0].pieces[0].kind === "video" ? "cinema" : nth % 4);
const OVER = [128, 12]; // so much of the drawing is over its foot, and under it
/** The drawing of it with its foot at `x` `y`, with the shade and at night the light it stands in. It grows out of the ground once. */
export const Holder = memo(function Holder({ p, season, stands, nth, x, y, w, lines, late = 0 }) {
  const kind = kindOf(stands, nth);
  const One = ONES[kind];
  const seed = hash(stands[0].key);
  const wide = w + 40;
  return (
    <svg className="rm-stand" viewBox={`${r(-wide / 2)} ${-OVER[0]} ${r(wide)} ${OVER[0] + OVER[1]}`} style={{ left: u(x - wide / 2), top: u(y - OVER[0]), width: u(wide), height: u(OVER[0] + OVER[1]), "--rm-late": `${late}ms` }} aria-hidden="true" focusable="false">
      {p.lit > 0.35 && <ellipse cx="0" cy="-34" rx={r(w * 0.72)} ry="62" fill="url(#rd-lamp)" opacity={r(p.lit * 4.2) / 10} />}
      <ellipse cx="3" cy="2.500" rx={r(w * 0.46)} ry="4.600" fill={p.ink} opacity={p.lit > 0.5 ? 0.24 : 0.13} />
      {kind === "thread" ? <Thread p={p} season={season} seed={seed} w={w} lines={lines} /> : kind === "fence" ? <Pickets p={p} season={season} seed={seed} w={w} lines={lines} /> : kind === "cinema" ? <Cinema p={p} season={season} /> : <One p={p} season={season} seed={seed} />}
    </svg>
  );
});

// ---------- the photos themselves ----------

const TURN = [-2.4, 1.8, -1.2, 2.6, -1.9, 1.1];
// Where the top of it hangs, how large it is: on its own, on a line, a film before its two stools.
const SIZE = { pin: [-86, 60, 71], ledge: [-90, 60, 71], peg: [-88, 58, 69], ring: [-85, 58, 69], line: [0, 43, 54], film: [-80, 73, 58.5] };
/** The kept things of one stand, or of each on a line. `x`, `y`: where its foot is. */
export const Cards = memo(function Cards({ stands, nth, x, y, w, late = 0, watch, onOpen }) {
  const kind = kindOf(stands, nth);
  return stands.map((stand, i) => {
    const hold = stands.length > 1 ? "line" : kind === "cinema" ? "film" : HOLDS[kind];
    const [top, wide, high] = SIZE[hold];
    const cx = hold === "line" ? (i - (stands.length - 1) / 2) * Math.min(47, (w - 22) / stands.length) : hold === "ring" ? 3 : 0;
    const lift = kind === "fence" ? -61 : hold === "line" ? threadAt(cx, w) - 2 : top;
    return <Card key={`${stand.key} ${stand.pieces[0].key} ${stand.pieces[1]?.key}`} stand={stand} hold={hold} turn={hold === "film" || hold === "ledge" ? 0 : TURN[(hash(stand.key) + i) % 6]} style={{ left: u(x + cx - wide / 2), top: u(y + lift), width: u(wide), height: u(high), zIndex: 2 + stands.length - i }} late={late + i * 60} watch={watch} onOpen={onOpen} />;
  });
});

/**
 * Small and never a whole film. Its address waits in `data-src` until it comes near the screen (roadPictures.js puts it in, and
 * asks first whether it may be shown).
 */
export const smallPart = (item) => (item.type === "video" ? (item.poster ? mediaSrc(item.poster) : null) : smallOf(item));
const Small = ({ piece }) => {
  const src = smallPart(piece.item);
  return src ? <img key={src} data-src={src} data-mine={piece.mine || undefined} alt="" decoding="async" draggable={false} /> : null;
};
const Card = memo(function Card({ stand, hold, turn, style, late, watch, onOpen }) {
  const [first, second] = stand.pieces;
  const film = first.kind === "video";
  const n = stand.pieces.length;
  const when = whenWords(stand);
  return (
    <button ref={watch} type="button" className="rm-card" data-stand={stand.key} data-hold={hold} data-film={film || undefined} data-plays={film || undefined} style={{ ...style, "--rm-turn": `${turn}deg`, "--rm-late": `${late + 190}ms`, "--rm-own": `${(hash(stand.key) % 34) / 10}s` }} onClick={(event) => onOpen(stand, event.currentTarget)} aria-label={standWords(stand)}>
      <span className="rm-hung">
        {n > 2 && <i className="rm-under rm-under--b" />}
        {n > 1 && <i className="rm-under"><Small piece={second} /></i>}
        <span className="rm-paper">
          <span className="rm-pic" data-pic="">
            <Small piece={first} />
            {stand.pieces.some((piece) => piece.kind === "video") && (
              <svg className="rm-play" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <circle cx="12" cy="12" r="11" fill="#2a1a2c" opacity=".62" />
                <path d="M9.400 7.200C9.400 6.400 10.200 6 10.900 6.400L17.200 11.100C17.800 11.500 17.800 12.500 17.200 12.900L10.900 17.600C10.200 18 9.400 17.600 9.400 16.800Z" fill="#fff" />
              </svg>
            )}
            {film && clockWords(first.item.duration) && <span className="rm-long">{clockWords(first.item.duration)}</span>}
          </span>
          <span className="rm-when" data-long={when.length > 7 || undefined}>{when}</span>
        </span>
        {n > 1 && <b className="rm-many">{n > 99 ? "99+" : n}</b>}
      </span>
    </button>
  );
});
