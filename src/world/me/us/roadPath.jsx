// The road itself (round 8): one long way from day one up to today, over every hill without a seam. Each hill draws its own
// piece a little way out over its edge, on top of the hill above, in colours that melt into the neighbour's, so no edge of
// the land ever lies across the road. Now and then a stream runs down between two hills, and there the road has a bridge.
// On the road run their two lines: one red, one white. At day one they meet, wind round each other, and go on as one: pink.
import { memo } from "react";
import { at, r } from "./road.jsx";
import { WIDE, hill } from "./roadWay.js";
import { between } from "./sky.js";

const OVER = 13; // so far each hill's piece of the road reaches up over the edge of the hill
export const ROAD = 27; // how wide it is, and with its edge:
export const EDGED = 31.5;

/** One line along `d`. `colour` and `rim` may be gradients; `clip`: the name of its RoadClip, or none. */
export const Line = ({ d, colour, rim, glow = 0, w = 3.8, cap = "round", clip }) => (
  <g fill="none" strokeLinejoin="round" strokeLinecap={cap}>
    {glow > 0 && <path d={d} stroke={colour} strokeWidth={w * 3} opacity={glow} clipPath={clip && `url(#${clip})`} />}
    <path d={d} stroke={rim} strokeWidth={r(w + 2)} clipPath={clip && `url(#${clip})`} />
    <path d={d} stroke={colour} strokeWidth={w} clipPath={clip && `url(#${clip}t)`} />
  </g>
);

/** The colours of a hill's road, melting into those of the hills above and below it. `ways`: tones of [above, own, below]. */
export function RoadTones({ id, h, tones: [above, own, below] }) {
  const stops = (key) => {
    const [a, b, c] = [above[key], own[key], below[key]];
    const [top, foot] = [between(a, b, 0.5), between(b, c, 0.5)];
    return [[0, top], [Math.min(0.4, 58 / h), b], [Math.max(0.5, 1 - 100 / h), b], [Math.max(0.6, 1 - 46 / h), foot], [1, foot]];
  };
  return ["road", "edge"].map((key) => (
    <linearGradient key={key} id={`${id}${key}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2={h}>
      {stops(key).map(([at, colour], i) => <stop key={i} offset={r(at * 100) / 100} stopColor={colour} />)}
    </linearGradient>
  ));
}
/**
 * What a hill's piece of the road may cover: the hill, and a little beyond its edge. Two of them: what lies on top (`id`t)
 * reaches a hair farther than what's under it, so nothing of the edge or the rim shows where a piece begins.
 */
export const RoadClip = ({ id, i, foot, over = OVER }) =>
  [["", over], ["t", over + 2]].map(([name, up]) => (
    <clipPath key={name} id={`${id}${name}`}>
      <path d={hill(i, foot + up)} transform={`translate(0 ${-up})`} />
    </clipPath>
  ));

/** The ground of the road: its edge, the sand, a few stones trodden into it. `ways`: one, or the few that meet. */
export const Way = ({ ways, road, edge, stone, clip }) => (
  <g fill="none" strokeLinejoin="round">
    <g clipPath={`url(#${clip})`} stroke={edge} strokeWidth={EDGED}>{ways.map((d) => <path key={d} d={d} />)}</g>
    <g clipPath={`url(#${clip}t)`} stroke={road} strokeWidth={ROAD}>{ways.map((d) => <path key={d} d={d} />)}</g>
    <g clipPath={`url(#${clip})`} stroke={stone} strokeLinecap="round" opacity=".7">
      <path d={ways[0]} strokeWidth="2.800" strokeDasharray=".1 41" transform="translate(-8 2)" />
      <path d={ways[0]} strokeWidth="2.200" strokeDasharray=".1 57" strokeDashoffset="-17" transform="translate(8 5)" />
    </g>
  </g>
);

const JOINT = -11; // the lower edge of the road they walk on, over the first hill's own top
/** Where the road leaves the one they walk on today: it opens out into it on both sides, and the line begins with a heart. */
export const Joint = ({ id, x, walk, tone, lines }) => {
  const [a, b, y] = [ROAD / 2, 24, JOINT];
  const left = `M${r(x - a - b)} ${y}C${r(x - a - 9)} ${y + 0.5} ${r(x - a - 1)} ${y + 6} ${r(x - a)} ${y + 18}`;
  const right = `C${r(x + a + 1)} ${y + 6} ${r(x + a + 9)} ${y + 0.5} ${r(x + a + b)} ${y}`;
  return (
    <g>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={y} y2={y + 18}>
          <stop offset=".1" stopColor={walk.road} />
          <stop offset="1" stopColor={tone.road} />
        </linearGradient>
      </defs>
      <path d={`${left}H${r(x + a)}${right}V${y - 7}H${r(x - a - b)}Z`} fill={`url(#${id})`} />
      <path d={`${left}M${r(x + a)} ${y + 18}${right}`} fill="none" stroke={between(walk.edge, tone.edge, 0.5)} strokeWidth="2.200" strokeLinecap="round" />
      <Line d={`M${x} ${y - 8}V${y + 24}`} colour={lines.pink} rim={lines.pinkRim} glow={lines.glow} cap="butt" />
      <path d={`M${x} ${y - 2}C${x - 4} ${y - 5} ${x - 8.500} ${y - 8} ${x - 8.500} ${y - 11.500} ${x - 8.500} ${y - 16} ${x - 2} ${y - 16.500} ${x} ${y - 12.500} ${x + 2} ${y - 16.500} ${x + 8.500} ${y - 16} ${x + 8.500} ${y - 11.500} ${x + 8.500} ${y - 8} ${x + 4} ${y - 5} ${x} ${y - 2}Z`} fill={lines.pink} stroke={lines.pinkRim} strokeWidth="1.300" strokeLinejoin="round" />
    </g>
  );
};

// ---------- the streams, and the bridges over them ----------

/** Where a stream crosses the road: { x, y, tx, ty } with the way the road goes there. */
export function fordOf(points, y = 0) {
  const k = points.reduce((best, p, i) => (Math.abs(p[1] - y) < Math.abs(points[best][1] - y) ? i : best), 0);
  const [x, py, nx, ny] = points[k];
  return { x, y: py, tx: -ny, ty: nx };
}
/** The stream: it comes down behind the upper hill, goes straight under the bridge, and leaves along the lower one. */
export function streamOf({ x, y, tx, ty }) {
  // (Across the road, the way that points up the page.)
  let [nx, ny] = [ty, -tx];
  if (ny > 0 || (ny === 0 && nx < 0)) [nx, ny] = [-nx, -ny];
  const side = nx >= 0 ? 1 : -1;
  const [up, down] = [side > 0 ? WIDE + 12 : -12, side > 0 ? -12 : WIDE + 12];
  const p = (n) => `${r(x + nx * n)} ${r(y + ny * n)}`;
  return `M${up} ${r(y - 30)}C${r(x + side * 118)} ${r(y - 24)} ${r(x + side * 74)} ${r(y - 46)} ${r(x + side * 50 + nx * 6)} ${r(y - 41)}S${p(38)} ${p(21)}L${p(-21)}C${p(-38)} ${r(x - side * 34 - nx * 6)} ${r(y + 42)} ${r(x - side * 58)} ${r(y + 38)}S${r(x - side * 124)} ${r(y + 26)} ${down} ${r(y + 34)}`;
}
export const Stream = memo(function Stream({ p, season, d }) {
  const ice = season === "winter";
  const [water, light, bank] = ice ? ["#cfe5f6", "#ffffff", "#ffffff"] : season === "autumn" ? ["#7db4c9", "#d8f0f4", "#d9b27c"] : ["#7cc8e4", "#e6f8ff", "#ecdcae"];
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={p.t(bank)} strokeWidth="31" />
      <path d={d} stroke={p.t(between(water, "#2c5f86", 0.28))} strokeWidth="25.500" />
      <path d={d} stroke={p.t(water)} strokeWidth="22" transform="translate(0 1.600)" />
      <g stroke={p.t(light)} opacity=".8">
        <path d={d} strokeWidth="1.700" strokeDasharray={ice ? "20 31" : "9 25"} transform="translate(-3 -4)" />
        <path d={d} strokeWidth="1.700" strokeDasharray={ice ? "7 44" : "13 34"} strokeDashoffset="-19" transform="translate(4 4)" />
        <path d={d} strokeWidth="1.500" strokeDasharray={ice ? "11 52" : "5 37"} strokeDashoffset="-9" transform="translate(1 0)" />
      </g>
    </g>
  );
});

const BRIDGES = {
  // [the boards, their light, the gaps, the side, the rail, its light, the tops of the posts]
  wood: ["#dcae78", "#efcb9a", "#b98450", "#a9744a", "#c98f5c", "#e6b885", "#f7c04a"],
  red: ["#e6bd8a", "#f5d9ae", "#c2925c", "#9c2440", "#d6304f", "#ff7f8f", "#ffd56b"],
  stone: ["#e2d8e4", "#f6f0f7", "#bfb0c6", "#a898b2", "#d3c6d8", "#f6f0f7", "#ff9db0"],
};
const lineOf = (spots) => spots.map(([x, y], i) => `${i ? "L" : "M"}${r(x)} ${r(y)}`).join("");
/**
 * The bridge where the road goes over the stream, `long` along the road. It comes in parts, for the line of the road runs
 * between them: its `shade` on the water, `under` the boards and the rail behind, `over` the rail in front.
 */
export const Bridge = memo(function Bridge({ p, points, y = 0, long = 50, kind = "wood", part, snow, lamps }) {
  const [deck, light, gap, side, rail, shine, top] = BRIDGES[kind].map(p.t);
  const ford = fordOf(points, y);
  const on = points.filter(([px, py]) => Math.hypot(px - ford.x, py - ford.y) < long / 2);
  if (on.length < 4) return null;
  const d = lineOf(on);
  // (Which of its two sides is nearer to us: the lower one.)
  const low = on[on.length >> 1][3] >= 0 ? 1 : -1;
  const wide = 17.5;
  const edges = (n) => on.map(([px, py, nx, ny]) => [px + nx * n, py + ny * n]);
  const Rail = ({ way, near }) => {
    const line = edges(way * wide);
    const n = Math.max(2, Math.round((line.length * long) / on.length / 21));
    const posts = Array.from({ length: n + 1 }, (_, i) => line[Math.round((i * (line.length - 1)) / n)]);
    const high = kind === "stone" ? 6 : 11;
    const [a, z] = [line[0], line.at(-1)];
    // (It bows up a little in the middle, as bridges do.)
    const bow = (lift, more = 3) => lineOf(line.map(([px, py], i) => [px, py - lift - Math.sin((i / (line.length - 1)) * Math.PI) * more]));
    if (kind === "stone")
      return (
        <g fill="none" strokeLinecap="round">
          <path d={bow(3)} stroke={p.ink} strokeWidth="10" />
          <path d={bow(3)} stroke={rail} strokeWidth="7" />
          <path d={bow(5)} stroke={snow ? p.t("#fbfdff") : shine} strokeWidth={snow ? 3 : 1.8} />
          {near && <path d={bow(2)} stroke={gap} strokeWidth="6" strokeDasharray="1.200 9" strokeLinecap="butt" />}
          {[a, z].map(([px, py]) => (
            <g key={px}>
              <path d={`M${r(px - 4.5)} ${r(py + 3)}V${r(py - 10)}H${r(px + 4.5)}V${r(py + 3)}Z`} fill={rail} {...p.line} strokeWidth="1.500" />
              <path d={`M${r(px - 6)} ${r(py - 10)}H${r(px + 6)}V${r(py - 13)}H${r(px - 6)}Z`} fill={snow ? p.t("#fbfdff") : shine} {...p.line} strokeWidth="1.400" />
              {near && <path d={`M${r(px)} ${r(py - 0.5)}c-1.800-1.300-3.400-2.400-3.400-4 0-1.900 2.400-2.300 3.400-.6 1-1.700 3.400-1.300 3.400.6 0 1.600-1.600 2.700-3.400 4Z`} fill={top} />}
            </g>
          ))}
        </g>
      );
    return (
      <g fill="none" strokeLinecap="round">
        <path d={bow(high)} stroke={p.ink} strokeWidth="5.200" />
        <path d={bow(high * 0.45)} stroke={p.ink} strokeWidth="4.200" />
        <path d={bow(high * 0.45)} stroke={rail} strokeWidth="2.100" />
        {posts.map(([px, py], k) => {
          const [end, tall] = [k === 0 || k === n, high + (k === 0 || k === n ? 5 : 4)];
          return (
            <g key={k}>
              <path d={`M${r(px)} ${r(py + 2)}V${r(py - tall)}`} stroke={p.ink} strokeWidth={end ? 7 : 5.4} />
              <path d={`M${r(px)} ${r(py + 2)}V${r(py - tall)}`} stroke={rail} strokeWidth={end ? 4.2 : 2.8} />
              {end && <circle cx={r(px)} cy={r(py - tall - 2.500)} r="3" fill={lamps && p.lit > 0.35 ? "#ffe9a8" : top} {...p.thin} />}
            </g>
          );
        })}
        <path d={bow(high)} stroke={rail} strokeWidth="3" />
        <path d={bow(high + 1)} stroke={snow ? p.t("#fbfdff") : shine} strokeWidth={snow ? 2.6 : 1.2} />
      </g>
    );
  };
  const deep = kind === "stone" ? 13 : 7;
  if (part === "over") return <Rail way={low} near />;
  if (part === "shade") return <path d={d} fill="none" stroke={p.ink} strokeWidth="37" opacity=".22" transform={`translate(0 ${deep + 5})`} />;
  const face = edges(low * wide);
  const [a, z] = [face[0], face.at(-1)];
  const m = face[face.length >> 1];
  return (
    <g>
      {/* Its side with the arch the stream goes through, then the boards. */}
      <path d={`${lineOf(face)}L${r(z[0])} ${r(z[1] + deep)}Q${r(m[0])} ${r(m[1] + deep * 0.1 + (kind === "stone" ? -1 : 1))} ${r(a[0])} ${r(a[1] + deep)}Z`} fill={side} {...p.line} />
      <path d={d} fill="none" stroke={p.ink} strokeWidth="38" />
      <path d={d} fill="none" stroke={deck} strokeWidth="34.500" />
      <path d={d} fill="none" stroke={light} strokeWidth="24" opacity=".55" />
      <path d={d} fill="none" stroke={gap} strokeWidth="34.500" strokeDasharray={kind === "stone" ? "1.100 9.400" : "1.200 5.600"} />
      {kind === "stone" && <path d={d} fill="none" stroke={gap} strokeWidth="1.100" strokeDasharray="5 5.500" />}
      {snow && <path d={lineOf(edges(-low * 12))} fill="none" stroke={p.t("#fbfdff")} strokeWidth="5" strokeLinecap="round" opacity=".9" />}
      <Rail way={-low} />
    </g>
  );
});
/** Which bridge, and how it looks in the winter. */
export const bridgeOf = (nth, season) => ({ kind: ["wood", "stone", "red"][Math.floor(nth / 2) % 3], snow: season === "winter" });

/** Where many places lie close together, the road goes over a lake on a long bridge: tap it, and they come ashore. */
export const Lake = memo(function Lake({ p, season, x, y }) {
  const ice = season === "winter";
  const [water, bank, light] = ice ? ["#cfe5f6", "#ffffff", "#ffffff"] : season === "autumn" ? ["#7db4c9", "#d9b27c", "#d8f0f4"] : ["#7cc8e4", "#ecdcae", "#e6f8ff"];
  const shore = "M-104 2C-110-22-78-40-44-39-18-47 30-46 56-38 92-36 110-16 104 6 106 28 74 42 40 40 12 48-32 47-58 39-88 38-104 22-104 2Z";
  return (
    <g {...at(x, y)}>
      <path d={shore} fill={p.t(water)} stroke={p.t(bank)} strokeWidth="7" strokeLinejoin="round" />
      <path d={shore} fill="none" stroke={p.t(between(water, "#2c5f86", 0.3))} strokeWidth="2.200" transform="scale(.965 .93)" opacity=".7" />
      <path d="M-84-6h16M-70 14h22M-46-24h13M38-22h18M54 2h24M34 22h20M70-14h10M-62 28h10M-36 4h8M32 6h9" fill="none" stroke={p.t(light)} strokeWidth="1.900" strokeLinecap="round" opacity=".85" />
      {!ice && [[-72, -20, 1], [66, 17, 0.9], [-50, 20, 0.7]].map(([lx, ly, s]) => (
        <g key={lx} {...at(lx, ly, s)}>
          <path d="M-9 0C-9-5 9-5 9 0 9 3 5 5 0 5L1 1-4 4.500C-7 4-9 2 -9 0Z" fill={p.t("#6fb562")} {...p.thin} />
          <path d="M1-3C-3-5-2-9 1-10 4-9 5-5 1-3ZM1-3C-1-7-5-7-6-6-6-3-2-2 1-3 4-2 8-3 8-6 7-7 3-7 1-3Z" fill={p.t("#ffb3c7")} {...p.thin} />
        </g>
      ))}
    </g>
  );
});

// ---------- day one: the two lines ----------

/** Two lines winding round each other from `y0` up to `y1` at `x`, closer and closer. Gives the two, and who's on top where. */
export function braid(x, y0, y1, turns = 4, wide = 6.5) {
  const n = turns * 10;
  const spot = (k, way) => {
    const t = k / n;
    return [x + way * Math.sin(t * turns * Math.PI) * wide * (1 - t * 0.72), y0 + (y1 - y0) * t];
  };
  const line = (from, to, way) => lineOf(Array.from({ length: to - from + 1 }, (_, i) => spot(from + i, way)));
  return {
    red: line(0, n, -1),
    white: line(0, n, 1),
    // (Red lies over white at every second crossing: the short piece of it again, on top.)
    over: Array.from({ length: turns >> 1 }, (_, i) => line((i * 2 + 1) * 10 - 4, (i * 2 + 1) * 10 + 4, -1)).join(""),
  };
}
