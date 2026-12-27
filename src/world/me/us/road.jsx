// The land the two of them walk through (round 3): long drawn strips, each a still picture that is only ever moved. The
// near one goes by at exactly the speed of their steps (useWalk.js), the others slower the farther they are. Every
// strip begins again without a seam: its hills are waves that fit its length, and what stands at its beginning stands
// again at its end. Coloured by the season and the light of one place; lamps and windows are lit as it gets dark.
import { Fragment, memo, useMemo } from "react";
import { landAt, tone, under } from "./sky.js";
import "./road.css";

export const VIEW = 370; // the width of every scene, in the drawing's units
const INK = "#46152a";
const TAU = Math.PI * 2;
export const r = (n) => Math.round(n * 10) / 10;

/** How long each strip is before it begins again, and how fast it goes (the ground under their feet is 1). */
export const STRIPS = Object.freeze({ far: { period: 740, k: 0.1 }, mid: { period: 1110, k: 0.34 }, near: { period: 1850, k: 1 }, front: { period: 555, k: 1.5 } });
/** Where they stop: what is in the middle of the scene then, and what they do there. */
export const STOPS = Object.freeze([
  { x: 330, what: "sign" },
  { x: 770, what: "fire" },
  { x: 1190, what: "swing" },
  { x: 1600, what: "phone" },
]);

const STEP = 18.5; // every hill is drawn in steps of this; all lengths are whole numbers of it
/** How much of the land a scene shows: more of it when it's drawn smaller (`zoom`). */
export const viewOf = (zoom = 1) => Math.ceil(VIEW / zoom / STEP) * STEP;

/** A line that rises and falls and fits its strip: `waves`: [how many, how high, where it begins]. */
const heightOf = (period, base, waves) => (x) => base + waves.reduce((y, [n, high, from]) => y + Math.sin((x / period) * n * TAU + from) * high, 0);
const FAR = heightOf(STRIPS.far.period, -44, [[2, 9, 0.4], [3, 6, 2.1], [7, 1.6, 1]]);
const MID = heightOf(STRIPS.mid.period, -26, [[3, 5.5, 1.2], [5, 3.4, 0.2], [11, 0.8, 0]]);
const NEAR = heightOf(STRIPS.near.period, -13, [[7, 1.7, 0.6], [16, 0.7, 1.4]]);
const EDGE = heightOf(STRIPS.near.period, -6.6, [[9, 0.9, 0], [25, 0.6, 2]]); // the road's far side and its near one
const KERB = heightOf(STRIPS.near.period, 9.6, [[7, 0.8, 1], [29, 0.6, 0]]);
const ROLL = heightOf(STRIPS.front.period, 21, [[3, 2.4, 0], [5, 1.2, 1]]);
const topOf = (height, to, step) => {
  let d = `M0 ${r(height(0))}`;
  for (let x = step; x <= to; x += step) d += `Q${r(x - step / 2)} ${r(2 * height(x - step / 2) - (height(x - step) + height(x)) / 2)} ${x} ${r(height(x))}`;
  return d;
};
const backOf = (height, from, step) => Array.from({ length: Math.floor(from / step) }, (_, i) => `L${r(from - (i + 1) * step)} ${r(height(from - (i + 1) * step))}`).join("");
const landOf = (height, to, foot, step = 18.5) => `${topOf(height, to, step)}V${foot}H0Z`;

/**
 * Everything here is drawn with the colours of the hour: `t(hex)`; `lit`: 0 by day, 1 at night. `cast`: what the hour lays
 * over it, "#hex 0.2" (sky.js); `on(n)`: whether the n-th window of a home is lit (all of them in the dark, if nobody says).
 */
export const pens = (light, cast = "", on = null) => {
  const [hue, much] = cast.split(" ");
  const over = Number(much) ? [hue, Number(much)] : null;
  const t = (hex) => under(tone(hex, light), over);
  const ink = tone(INK, light, 0.35);
  return { t, ink, over, lit: 1 - light, on: on ?? (() => light < 0.55), line: { stroke: ink, strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" }, thin: { stroke: ink, strokeWidth: 1.2, strokeLinecap: "round", strokeLinejoin: "round" } };
};
export const at = (x, y, s = 1, flip = false) => ({ transform: `translate(${r(x)} ${r(y)}) scale(${flip ? -s : s} ${s})` });
export const LEAF = { spring: ["#f9c6d1", "#f0a0b3", "#fde5ea"], summer: ["#7fc07a", "#5a9f66", "#a9d897"], autumn: ["#efa650", "#d37530", "#f9cc7e"], winter: ["#e6eff6", "#bfd1e0", "#ffffff"], bare: ["#a9b683", "#84956a", "#cdd3ab"] };
export const GRASS = { spring: "#5f9a58", summer: "#4b8a58", autumn: "#a86f35", winter: "#b9cbd9", bare: "#7f8c58" };
/** The grounds of a season with the hour over them. */
export const groundsOf = (season, light, p) => landAt(season, light).map((c) => under(c, p.over));

/** A pane that glows when it's dark: its light on what's round it, then the glass. */
const Pane = ({ p, x, y, w, h, round = 1.5, glow = 1, n = 0 }) => (
  <>
    {p.on(n) && p.lit > 0.2 && glow > 0 && <circle cx={x + w / 2} cy={y + h / 2} r={Math.max(w, h) * 1.15} fill="#ffd36b" opacity={r(p.lit * 0.26 * glow * 10) / 10} />}
    <rect x={x} y={y} width={w} height={h} rx={round} fill={p.on(n) ? "#ffd977" : p.t("#a5cfe2")} />
    {!p.on(n) && p.lit <= 0.45 && <path d={`M${x + 1.6} ${y + h - 2}L${x + w - 2} ${y + 1.8}`} stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity=".7" />}
    <path d={`M${x + w / 2} ${y}v${h}M${x} ${y + h * 0.5}h${w}`} fill="none" {...p.thin} />
    <rect x={x} y={y} width={w} height={h} rx={round} fill="none" {...p.thin} />
  </>
);

export function BigTree({ p, season, swing = false, ...where }) {
  const [a, b, c] = LEAF[season].map(p.t);
  const bark = p.t("#9a6a4c");
  return (
    <g {...at(where.x, where.y, where.s, where.flip)}>
      <path d="M-5 1C-3.5-9-3.5-20-5-31L-15-42M4 1C3-9 3-20 5-30L17-41" fill="none" {...p.line} strokeWidth="5" />
      <path d="M-7 1C-4-6-4-20-6-32H6C4-20 4-6 8 1 4 2-3 2-7 1Z" fill={bark} {...p.line} />
      <path d="M-15-42-5-31M17-41 5-30" fill="none" stroke={bark} strokeWidth="3" strokeLinecap="round" />
      <path d="M-1.5-8c.5-4 .5-9 0-14" fill="none" stroke={p.t("#7b5139")} strokeWidth="1.4" strokeLinecap="round" />
      {season === "winter" || season === "bare" ? (
        <>
          <path d="M-14-42C-20-50-22-58-20-68M-15-46C-26-48-32-54-35-62M16-41C22-50 23-60 20-71M18-44C28-46 34-52 37-60M0-33C-1-46-3-60 1-76M0-52C6-57 9-62 10-68M-1-56C-7-60-9-66-9-71" fill="none" stroke={bark} strokeWidth="2.6" strokeLinecap="round" />
          {season === "winter" && <path d="M-37-62c2-3 6-2 7 .5M-23-68c2-3.5 6-3 6.5 0M-3-76c2-3.5 7-3 7 .5M17-71c2-3.5 6-3 6.5 0M33-60c2-3 6-2.5 7 .5M-20-47c2-2.5 5-2 6 0M21-49c2-2.5 5-2 6 0" fill={c} stroke={b} strokeWidth="1.2" strokeLinejoin="round" />}
        </>
      ) : (
        <>
          <path d="M-30-34C-41-34-46-44-40-52-46-62-37-73-26-70-23-82-6-86 2-77 12-85 28-79 28-67 40-68 46-56 39-48 43-38 32-31 22-36 15-28 1-28-5-35-13-28-25-28-30-34Z" fill={a} {...p.line} />
          <path d="M-37-46C-32-38-23-37-17-41M-8-40C0-34 12-35 18-42M24-41C30-39 35-42 36-47" fill="none" stroke={b} strokeWidth="3" strokeLinecap="round" />
          <path d="M-31-60C-29-65-24-67-20-65M-6-73C-2-77 4-77 7-73M22-63C26-63 29-60 30-57" fill="none" stroke={c} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M-14-56h.01M10-60h.01M-24-50h.01M24-53h.01M-1-50h.01" stroke={b} strokeWidth="3.4" strokeLinecap="round" />
        </>
      )}
      {swing && (
        <g>
          <path d="M20-41 21-9M37-46 34-9" fill="none" stroke={p.t("#c32344")} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M18-9.5H37.5V-6.5H18Z" fill={p.t("#f0c79a")} {...p.thin} />
        </g>
      )}
    </g>
  );
}

export function FirTree({ p, season, ...where }) {
  const snow = season === "winter";
  const green = p.t(snow ? "#6f9c94" : "#4f8a68");
  return (
    <g {...at(where.x, where.y, where.s)}>
      <path d="M-2.5 1v-9h5v9Z" fill={p.t("#8a5d44")} {...p.thin} />
      <path d="M0-58C3-52 7-47 11-43L7-42C10-36 14-31 18-27L12-26C15-20 19-14 23-10 15-5-15-5-23-10-19-14-15-20-12-26L-18-27C-14-31-10-36-7-42L-11-43C-7-47-3-52 0-58Z" fill={green} {...p.line} />
      <path d="M-8-38c3 1.5 6 1.5 9 .5M-13-22c4 2 9 2 13 .5M-17-11c5 1.8 11 2 16 .8" fill="none" stroke={p.t(snow ? "#54807a" : "#3a7055")} strokeWidth="2.2" strokeLinecap="round" />
      {snow && <path d="M0-58C3-52 7-47 11-43 7-44 6-46 3-44S-3-46-5-44-9-44-11-43C-7-47-3-52 0-58ZM-7-37C-4-34-2-36 1-35S8-35 11-32L18-27C13-26 11-29 7-27S-2-29-6-27-13-26-18-27Z" fill={p.t("#f8fbfe")} />}
    </g>
  );
}

/** A home: red, or the lavender one with an upstairs. */
export function House({ p, season, kind, ...where }) {
  const snow = season === "winter" && p.t("#f8fbfe");
  const red = kind === "red";
  const roof = p.t(red ? "#d6304f" : "#8f78c9");
  const wall = p.t(red ? "#fff1da" : "#fdf6ff");
  return (
    <g {...at(where.x, where.y, where.s)}>
      {red ? (
        <>
          <path d="M17-62v-17h9v26Z" fill={p.t("#c69a80")} {...p.line} />
          <path d="M15.5-80.5h12v4h-12Z" fill={p.t("#a97a62")} {...p.line} />
          <path d="M-33 1V-39L0-66 33-39V1Z" fill={wall} {...p.line} />
          <path d="M-33-8H33V1H-33Z" fill={p.t("#ecd3b3")} />
          <path d="M-43-36C-28-47-14-59-2-73 0-75 2-75 4-73 15-59 29-47 43-36 42-32 37-31 34-34L2-62-30-34C-34-31-42-32-43-36Z" fill={roof} {...p.line} />
          <path d="M-24-44l5-1.5M-14-53l5-1.5M14-53l-4-2M25-44l-4-2" stroke={p.t("#a81e3b")} strokeWidth="2" strokeLinecap="round" />
          {snow && <path d="M-43-36C-28-47-14-59-2-73 0-75 2-75 4-73 15-59 29-47 43-36 37-35 34-41 29-41S22-48 17-48 9-59 2-61-9-52-15-50-22-42-29-42-36-35-43-36Z" fill={snow} {...p.thin} />}
          <path d="M-6 1V-18C-6-26 8-26 8-18V1Z" fill={p.t("#8f1c36")} {...p.line} />
          <path d="M1-15c-1.2-1.8-4-.7-3.4 1.4.4 1.4 2 2.4 3.4 3.4 1.4-1 3-2 3.4-3.4.6-2.1-2.2-3.2-3.4-1.4Z" fill="#ffd9d3" />
          <Pane p={p} n={0} x={-26} y={-29} w={13} h={14} />
          <Pane p={p} n={1} x={15} y={-29} w={12} h={14} />
          <path d="M-28-13h17v5h-17ZM13-13h16v5h-16Z" fill={p.t("#b07d4f")} {...p.thin} />
          <path d="M-26-14h.01M-21.5-15h.01M-17-14h.01M-13-15h.01M15-14h.01M19-15h.01M23-14h.01M27-15h.01" stroke={p.t(season === "winter" ? "#c32344" : "#f4738b")} strokeWidth="4" strokeLinecap="round" />
          <circle cx="1" cy="-47" r="5" fill={p.on(2) ? "#ffd977" : p.t("#a5cfe2")} {...p.thin} />
          <path d="M1-52v10M-4-47h10" {...p.thin} />
        </>
      ) : (
        <>
          <path d="M-27 1V-60L-2-80 25-60V1Z" fill={wall} {...p.line} />
          <path d="M-27-8H25V1H-27Z" fill={p.t("#e3d6ef")} />
          <path d="M-36-55C-25-65-14-76-5-88-3-90-1-90 1-88 9-76 21-65 34-55 32-51 28-51 25-53L-2-76-29-53C-32-51-36-52-36-55Z" fill={roof} {...p.line} />
          {snow && <path d="M-36-55C-25-65-14-76-5-88-3-90-1-90 1-88 9-76 21-65 34-55 28-55 27-60 22-60S14-68 9-69 3-76-2-76-10-70-15-68-22-60-27-60-31-55-36-55Z" fill={snow} {...p.thin} />}
          <Pane p={p} n={2} x={-9} y={-62} w={14} h={15} round={7} />
          <Pane p={p} n={0} x={-21} y={-35} w={12} h={14} />
          <Pane p={p} n={1} x={8} y={-35} w={11} h={14} glow={0.6} />
          <path d="M-14-43H10M-14-43v5M-6-43v5M2-43v5M10-43v5M-16-38H12" fill="none" {...p.thin} />
          <path d="M-7 1V-15C-7-22 5-22 5-15V1Z" fill={p.t("#5a4a8a")} {...p.line} />
          <circle cx="2" cy="-7" r="1.2" fill="#ffd56b" />
          <path d="M8 1c0-6 4-9 9-9s9 3 9 9Z" fill={LEAF[season].map(p.t)[1]} {...p.thin} />
        </>
      )}
    </g>
  );
}

export function Lamp({ p, ...where }) {
  return (
    <g {...at(where.x, where.y, where.s)}>
      {(p.lamp ?? p.lit > 0.25) && <path d="M-3-57-26 2C-10 6 10 6 26 2L3-57Z" fill="#ffdf8e" opacity={r(p.lit * 1.6) / 10} />}
      {(p.lamp ?? p.lit > 0.25) && <circle cx="0" cy="-59" r="15" fill="#ffdf8e" opacity={r(p.lit * 3) / 10} />}
      <path d="M0 1V-52" {...p.line} strokeWidth="4.6" />
      <path d="M0 1V-52" stroke={p.t("#6d5a78")} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M-5 1.5h10" {...p.line} strokeWidth="3" />
      <path d="M-5.5-53-7-65H7L5.5-53Z" fill={(p.lamp ?? p.lit > 0.3) ? "#ffe9a8" : p.t("#fff6dd")} {...p.line} />
      <path d="M-9-65C-5-68-3-71 0-72 3-71 5-68 9-65Z" fill={p.t("#6d5a78")} {...p.line} />
    </g>
  );
}

export function Bench({ p, ...where }) {
  const wood = p.t("#c98f5c");
  return (
    <g {...at(where.x, where.y, where.s)}>
      <path d="M-20 1v-14M20 1v-14M-22-26v14M22-26v14" {...p.line} strokeWidth="2.6" />
      <path d="M-25-27h50v5h-50ZM-25-20h50v5h-50Z" fill={wood} {...p.thin} />
      <path d="M-27-13h54v5h-54Z" fill={p.t("#dba873")} {...p.thin} />
    </g>
  );
}

export function PhoneBox({ p, ...where }) {
  const red = p.t("#cf2b49");
  return (
    <g {...at(where.x, where.y, where.s)}>
      {p.lit > 0.25 && <circle cx="0" cy="-34" r="34" fill="#ffd977" opacity={r(p.lit * 1.8) / 10} />}
      <path d="M-15 1V-60C-15-68-9-71 0-71S15-68 15-60V1Z" fill={red} {...p.line} />
      <path d="M-18 1h36v-5h-36Z" fill={p.t("#a81e3b")} {...p.line} />
      <path d="M-11-51h22v43h-22Z" fill={p.lit > 0.3 ? "#ffe9a8" : p.t("#cfe5ee")} {...p.thin} />
      <path d="M-4-51v43M4-51v43M-11-40h22M-11-29.5h22M-11-19h22" stroke={red} strokeWidth="2.2" />
      <path d="M-11-51h22v43h-22Z" fill="none" {...p.thin} />
      <path d="M-11-62h22v6h-22Z" fill="#fff8ee" {...p.thin} />
      <path d="M0-57.5c-1.2-.9-2.4-1.7-2.4-2.9 0-1.3 1.7-1.7 2.4-.5.7-1.2 2.4-.8 2.4.5 0 1.2-1.2 2-2.4 2.9Z" fill="#c32344" />
    </g>
  );
}

/** Where they'll meet: its name on two boards, a small flag of the thread's red on top. */
export function Signpost({ p, words, ...where }) {
  const text = words.length > 16 ? `${words.slice(0, 15).trimEnd()}…` : words;
  const w = Math.max(50, text.length * 6.6 + 24);
  return (
    <g {...at(where.x, where.y, where.s)}>
      <path d="M-2.5 1V-68h5V1Z" fill={p.t("#b07d4f")} {...p.line} />
      <path d={`M${-w / 2} -58H${w / 2 - 6}L${w / 2 + 3} -48.5 ${w / 2 - 6} -39H${-w / 2}C${-w / 2 - 3} -39 ${-w / 2 - 3} -58 ${-w / 2} -58Z`} fill={tone("#fff3dc", 1 - p.lit, 0.24)} {...p.line} />
      <path d={`M${-w / 2 + 3} -42.5H${w / 2 - 8}`} stroke={p.t("#ecd3b3")} strokeWidth="1.6" strokeLinecap="round" />
      <text x="-1" y="-45" textAnchor="middle" fill={p.ink} className="road__words">
        {text}
      </text>
    </g>
  );
}

export function Tent({ p, ...where }) {
  return (
    <g {...at(where.x, where.y, where.s)}>
      {p.lit > 0.25 && <path d="M-34 1 2-46 38 1Z" fill="#ffd977" opacity={r(p.lit * 3) / 10} stroke="#ffd977" strokeWidth="16" strokeLinejoin="round" />}
      <path d="M-34 1 2-44 40 1Z" fill={p.lit > 0.3 ? "#f7b968" : p.t("#f0a35e")} {...p.line} />
      <path d="M2-44 40 1H12Z" fill={p.t("#d9823f")} {...p.line} />
      <path d="M-10 1 2-44 12 1C8-10 5-20 2-28-1-18-5-8-10 1Z" fill={p.lit > 0.3 ? "#ffe9a8" : p.t("#7a4b3a")} {...p.line} />
      <path d="M2-44v-7" {...p.line} />
      <path d="M-40 3l5-3M46 3l-5-3" {...p.line} />
    </g>
  );
}

export const Logs = ({ p, ...where }) => (
  <g {...at(where.x, where.y, where.s)}>
    {p.lit > 0.25 && <ellipse cx="0" cy="-3" rx="44" ry="15" fill="#ffb257" opacity={r(p.lit * 3) / 10} />}
    <path d="M-13-1.5 12-7M-12-7 13-1.5" {...p.line} strokeWidth="7" />
    <path d="M-13-1.5 12-7M-12-7 13-1.5" stroke={p.t("#a3714a")} strokeWidth="3.8" strokeLinecap="round" />
    <path d="M-19 1.5h.01M-15 3h.01M19 1.5h.01M15 3h.01M-7 4h.01M7 4h.01M0 4.5h.01" stroke={p.ink} strokeWidth="6.6" strokeLinecap="round" />
    <path d="M-19 1.2h.01M-15 2.7h.01M19 1.2h.01M15 2.7h.01M-7 3.7h.01M7 3.7h.01M0 4.2h.01" stroke={p.t("#b9b2c4")} strokeWidth="4.2" strokeLinecap="round" />
  </g>
);

/** A stream under the road, with the rails of a small bridge behind it. */
export const Bridge = ({ p, season, x }) => (
  <g transform={`translate(${x} 0)`}>
    <path d="M-34-15C-30-8-38 6-46 30H44C34 8 30-6 35-15 20-11-20-11-34-15Z" fill={p.t(season === "winter" ? "#c7e0ef" : "#7fbfdc")} />
    <path d="M-22 18h14M2 24h16M-30 26h10M10 17h9" stroke={p.t("#e8f6fc")} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M-46-7C-20-13 20-13 46-7V8C20 2-20 2-46 8Z" fill={p.t("#d3a06c")} {...p.line} />
    <path d="M-36-8.5v15M-26-10v14.5M-16-11v14.5M-6-11.5v14.5M4-11.5v14.5M14-11v14.5M24-10v14.5M34-9v15" stroke={p.t("#a87548")} strokeWidth="1.5" />
    <path d="M-46-9v-17M-23-12.5v-16M0-14v-16M23-12.5v-16M46-9v-17" {...p.line} strokeWidth="4.6" />
    <path d="M-46-9v-17M-23-12.5v-16M0-14v-16M23-12.5v-16M46-9v-17" stroke={p.t("#c98f5c")} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M-50-24C-22-33 22-33 50-24" fill="none" {...p.line} strokeWidth="5" />
    <path d="M-50-24C-22-33 22-33 50-24" fill="none" stroke={p.t("#dba873")} strokeWidth="2.2" strokeLinecap="round" />
  </g>
);

/** Something of the season beside the road. */
export function OfTheSeason({ p, season, ...where }) {
  const t = p.t;
  return (
    <g {...at(where.x, where.y, where.s)}>
      {season === "winter" && (
        <>
          <path d="M-12 1C-19-7-13-20 0-20S19-7 12 1Z" fill={t("#fdfeff")} {...p.line} />
          <path d="M-8-19C-13-27-8-36 1-36S14-27 9-19Z" fill={t("#fdfeff")} {...p.line} />
          <path d="M-9-20C-4-17 6-17 11-20L12-16C6-13-4-13-10-16ZM6-16l6 9 4-2-5-9Z" fill={t("#c32344")} {...p.thin} />
          <path d="M-1.5-28.5h.01M5.5-28.5h.01M0-10h.01M0-4h.01" {...p.line} strokeWidth="2.6" />
          <path d="M3-26l10 2-10 1.5Z" fill={t("#f0903a")} {...p.thin} />
          <path d="M-13-12-23-19M-20-17l-1-5M13-11 21-17" fill="none" {...p.line} />
          <path d="M-8-36H11M-5-36v-9H8v9Z" fill={t("#5a4a6b")} {...p.line} />
        </>
      )}
      {season === "bare" && (
        <>
          <path d="M-17 1C-24-4-21-14-14-14-13-22-2-24 3-18 9-22 19-17 17-9 23-6 21 1 16 1Z" fill={t("#6f8f62")} {...p.line} />
          <path d="M-12-4c3 2 6 2 9 0M3-5c3 2 6 2 9 0M-7-13c2 1.5 4 1.5 6 0" fill="none" stroke={t("#4f6d4b")} strokeWidth="2" strokeLinecap="round" />
          <path d="M-13-9h.01M-9-10.5h.01M-3-17h.01M7-12h.01M10-14h.01M14-7h.01M-1-6h.01" stroke={t("#d6304f")} strokeWidth="4" strokeLinecap="round" />
        </>
      )}
      {season === "autumn" && (
        <>
          <path d="M-8 1C-20 0-20-15-9-16-6-19 4-19 6-16 17-15 17 0 6 1Z" fill={t("#ee8a36")} {...p.line} />
          <path d="M-6-15C-10-11-10-4-6 0M4-15C8-11 8-4 4 0M-1-17V0" fill="none" stroke={t("#c4651f")} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M-1-17C-1-21 1-23 4-24" fill="none" {...p.line} strokeWidth="3" />
          <path d="M18 1C12 1 11-8 17-9 20-11 25-11 27-9 33-8 32 1 26 1Z" fill={t("#f3ae5c")} {...p.line} />
          <path d="M19-8c-2 3-2 6 0 8M25-8c2 3 2 6 0 8" fill="none" stroke={t("#c98336")} strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
      {(season === "spring" || season === "summer") && (
        <>
          {[[-20, -17], [-10, -25], [0, -19], [11, -27], [21, -18]].map(([x, y], i) => (
            <g key={x}>
              <path d={`M${x * 0.8} 1C${x} ${y / 2} ${x} ${y / 2} ${x} ${y}M${x * 0.86} ${y * 0.4}l5-3.5`} fill="none" stroke={t("#4d8a54")} strokeWidth="1.9" strokeLinecap="round" />
              {season === "spring" ? <path d={`M${x - 5} ${y - 5}l3 2.5 2-4 2 4 3-2.5C${x + 6} ${y + 3} ${x + 3} ${y + 4.5} ${x} ${y + 4.5}S${x - 6} ${y + 3} ${x - 5} ${y - 5}Z`} fill={t(["#e8455f", "#f7c948", "#e8455f", "#b79ae0", "#f7c948"][i])} {...p.thin} /> : (
                <>
                  <path d={`M${x} ${y - 6.5}l2 3 3.6-.6-.6 3.6 3 2-3 2 .6 3.6-3.6-.6-2 3-2-3-3.6.6.6-3.6-3-2 3-2-.6-3.6 3.6.6Z`} fill={t(i % 2 ? "#fff8ee" : "#ffcf4d")} {...p.thin} />
                  <circle cx={x} cy={y + 1.5} r="2.3" fill={t(i % 2 ? "#ffcf4d" : "#8a5a2b")} />
                </>
              )}
            </g>
          ))}
        </>
      )}
    </g>
  );
}

export const Fence = ({ p, x, y, n }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M-4-14H${(n - 1) * 13 + 4}M-4-7H${(n - 1) * 13 + 4}`} {...p.line} strokeWidth="3.6" />
    <path d={`M-4-14H${(n - 1) * 13 + 4}M-4-7H${(n - 1) * 13 + 4}`} stroke={p.t("#fff3e2")} strokeWidth="1.2" strokeLinecap="round" />
    {Array.from({ length: n }, (_, i) => (
      <path key={i} d={`M${i * 13 - 3} 1v-17l3-4 3 4v17Z`} fill={p.t("#fff8ee")} {...p.thin} />
    ))}
  </g>
);

export const Mailbox = ({ p, x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 1v-20" {...p.line} strokeWidth="3.4" />
    <path d="M-9-19v-7c0-7 10-7 10 0v7ZM-4-31H8c6 0 6 5 6 5v7H1" fill={p.t("#7f9ed0")} {...p.line} />
    <path d="M10-26v-9h6v4h-6" fill={p.t("#d6304f")} {...p.thin} />
  </g>
);

export const Bush = ({ p, season, x, y, s = 1 }) => {
  const [a, b] = LEAF[season === "spring" ? "summer" : season].map(p.t);
  return (
    <g {...at(x, y, s)}>
      <path d="M-16 1C-22-3-19-11-13-11-11-18-1-19 2-14 8-18 17-13 15-7 20-5 19 1 15 1Z" fill={a} {...p.line} />
      <path d="M-11-3c3 2 6 2 9 0M4-4c3 1.5 5 1.5 7 0" fill="none" stroke={b} strokeWidth="2.2" strokeLinecap="round" />
      {season === "spring" && <path d="M-8-10h.01M1-11h.01M9-9h.01" stroke={p.t("#f4738b")} strokeWidth="4" strokeLinecap="round" />}
    </g>
  );
};

/** Pebbles, tufts and marks on the road, so the eye has something to see go by: always the same ones in the same places. */
function RoadMarks({ p, season, to }) {
  const pebbles = [];
  const tufts = [];
  for (let i = 0; i * 23 < to; i += 1) {
    const n = i % Math.round(STRIPS.near.period / 23.125);
    const x = i * 23.125;
    const j = (n * 7919) % 97;
    if (n % 3 === 0) pebbles.push(`M${r(x + (j % 13))} ${r(3 + (j % 7) * 0.8)}h.01`);
    if (n % 3 === 1) tufts.push(`M${r(x)} ${r(NEAR(x) + 1)}l-2-5M${r(x + 2)} ${r(NEAR(x) + 1)}l.4-6.5M${r(x + 4)} ${r(NEAR(x) + 1)}l2.4-4.5`);
    if (n % 5 === 2) tufts.push(`M${r(x)} 14l-1.6-4M${r(x + 2)} 14l.6-5M${r(x + 4)} 14l2-3.6`);
  }
  return (
    <>
      <path d={pebbles.join("")} stroke={p.t(season === "winter" ? "#c4d4e2" : "#d2b48c")} strokeWidth="3" strokeLinecap="round" />
      <path d={tufts.join("")} fill="none" stroke={p.t(GRASS[season])} strokeWidth="1.6" strokeLinecap="round" />
    </>
  );
}

function Near({ p, season, light, words, view }) {
  const { period } = STRIPS.near;
  const to = period + view;
  const y = (x) => NEAR(x) + 1;
  const all = { p, season };
  /** What stands by the road, from its beginning to `within`. */
  const things = (within) =>
    [
      [64, (x) => <BigTree {...all} x={x} y={y(x)} s={0.82} />],
      [112, (x) => <Bush {...all} x={x} y={y(x)} />],
      [196, (x) => <OfTheSeason {...all} x={x} y={y(x)} />],
      [STOPS[0].x, (x) => <Signpost p={p} words={words} x={x} y={y(x)} />],
      [404, (x) => <Fence p={p} x={x} y={y(x + 16)} n={4} />],
      [496, (x) => <House {...all} kind="red" x={x} y={y(x)} />],
      [556, (x) => <Mailbox p={p} x={x} y={y(x)} />],
      [590, (x) => <Bush {...all} x={x} y={y(x)} s={0.8} />],
      [704, (x) => <Tent p={p} x={x} y={y(x)} />],
      [STOPS[1].x, (x) => <Logs p={p} x={x} y={y(x) + 1} />],
      [826, (x) => <FirTree {...all} x={x} y={y(x)} s={1.15} />],
      [856, (x) => <FirTree {...all} x={x} y={y(x)} s={0.85} />],
      [960, (x) => <Bridge {...all} x={x} />],
      [1042, (x) => <Bush {...all} x={x} y={y(x)} s={0.9} />],
      [STOPS[2].x - 22, (x) => <BigTree {...all} swing x={x} y={y(x)} s={1.05} />],
      [1290, (x) => <Lamp p={p} x={x} y={y(x)} />],
      [1384, (x) => <House {...all} kind="lavender" x={x} y={y(x)} />],
      [1424, (x) => <Fence p={p} x={x} y={y(x + 16)} n={5} />],
      [STOPS[3].x, (x) => <PhoneBox p={p} x={x} y={y(x)} />],
      [1680, (x) => <Bench p={p} x={x} y={y(x)} />],
      [1728, (x) => <Lamp p={p} x={x} y={y(x)} />],
      [1794, (x) => <FirTree {...all} x={x} y={y(x)} s={0.95} />],
    ]
      .filter(([x]) => x < within)
      .map(([x, draw]) => <Fragment key={x}>{draw(x)}</Fragment>);
  const [, , ground] = groundsOf(season, light, p);
  return (
    <>
      <path d={landOf(NEAR, to, 40)} fill={ground} />
      <path d={topOf(NEAR, to, 18.5)} fill="none" stroke={p.t(LEAF[season === "spring" ? "summer" : season][2])} strokeWidth="1.8" opacity=".55" />
      <path d={`${topOf(EDGE, to, 18.5)}L${to} ${r(KERB(to))}${backOf(KERB, to, 18.5)}Z`} fill={p.t(season === "winter" ? "#f4f8fc" : "#f2dcb8")} />
      <path d={topOf(EDGE, to, 18.5)} fill="none" stroke={p.t(season === "winter" ? "#cfdeea" : "#dcbd8f")} strokeWidth="1.8" />
      <path d={topOf(KERB, to, 18.5)} fill="none" stroke={p.t(season === "winter" ? "#dbe6f0" : "#e3c698")} strokeWidth="1.8" />
      <RoadMarks p={p} season={season} to={to} />
      {things(Infinity)}
      <g transform={`translate(${period} 0)`}>{things(view + 60)}</g>
    </>
  );
}

export const Cottage = ({ p, x, y, s = 1, roof }) => (
  <g {...at(x, y, s)}>
    <path d="M-9 1v-11h18V1Z" fill={p.t("#fff1da")} {...p.thin} />
    <path d="M-12-9 0-19 12-9Z" fill={p.t(roof)} {...p.thin} />
    {p.lit > 0.25 && <circle cx="-3.5" cy="-5" r="6" fill="#ffd36b" opacity={r(p.lit * 3) / 10} />}
    <path d="M-6-7.5h5v5h-5ZM3-7.5h3.5v8.5H3Z" fill={p.lit > 0.45 ? "#ffd977" : p.t("#8fb9cf")} stroke={p.ink} strokeWidth=".9" />
  </g>
);

function Mid({ p, season, light, view }) {
  const { period } = STRIPS.mid;
  const to = period + view;
  const y = (x) => MID(x) + 1.5;
  const poles = Array.from({ length: Math.ceil(to / 185) + 1 }, (_, i) => i * 185);
  const wire = (from, dy) => `M${from + 6} ${r(y(from) - 44 + dy)}Q${from + 92.5} ${r((y(from) + y(from + 185)) / 2 - 32 + dy)} ${from + 179} ${r(y(from + 185) - 44 + dy)}`;
  const firs = [[40, 0.5], [56, 0.38], [300, 0.44], [318, 0.56], [336, 0.4], [640, 0.52], [660, 0.4], [905, 0.46], [921, 0.58], [941, 0.42], [1060, 0.4]];
  const things = (within) => (
    <>
      {firs.filter(([x]) => x < within).map(([x, s]) => <FirTree key={x} p={p} season={season} x={x} y={y(x)} s={s} />)}
      {[[150, 0.9, "#d6304f"], [176, 1.05, "#8f78c9"], [204, 0.85, "#d98a3f"], [742, 1, "#5f8fb8"], [768, 0.86, "#d6304f"]].filter(([x]) => x < within).map(([x, s, roof]) => <Cottage key={x} p={p} x={x} y={y(x)} s={s} roof={roof} />)}
      {[[236, 0.42], [420, 0.4], [446, 0.46], [806, 0.44], [1000, 0.4]].filter(([x]) => x < within).map(([x, s]) => <BigTree key={x} p={p} season={season} x={x} y={y(x)} s={s} />)}
      {within > 590 && (
        <g {...at(560, y(560))}>
          <path d="M-10 1-6-34H6L10 1Z" fill={p.t("#fff1da")} {...p.thin} />
          <path d="M-8-33C-6-41 6-41 8-33Z" fill={p.t("#d6304f")} {...p.thin} />
          <path d="M-2 1v-7c0-4 5-4 5 0v7Z" fill={p.t("#8f1c36")} stroke={p.ink} strokeWidth=".9" />
          <circle cx="0" cy="-20" r="2.2" fill={p.lit > 0.45 ? "#ffd977" : p.t("#8fb9cf")} stroke={p.ink} strokeWidth=".9" />
        </g>
      )}
    </>
  );
  return (
    <>
      <path d={landOf(MID, to, 40)} fill={groundsOf(season, light, p)[1]} />
      <path d={topOf(MID, to, 18.5)} fill="none" stroke="#fff" strokeWidth="1.5" opacity={r(0.1 + light * 0.3)} />
      {/* The wires that carry their words from one to the other, with two birds on them. */}
      <g fill="none" stroke={p.ink} strokeLinecap="round" opacity=".62">
        <path d={poles.map((x) => `M${x} ${r(y(x))}V${r(y(x) - 49)}M${x - 7} ${r(y(x) - 44)}h14`).join("")} strokeWidth="1.8" />
        <path d={poles.slice(0, -1).map((x) => wire(x, 0)).join("")} strokeWidth=".9" />
      </g>
      {[277, 277 + period].filter((x) => x < to).map((x) => (
        <g key={x} transform={`translate(${x} ${r((y(185) + y(370)) / 2 - 38)})`} fill={p.ink}>
          <path d="M-7 0C-10-1-10-5-7-5.5-6-8-3-7.5-3-5.5-1-5-1-1-4 0ZM5 0C2-1 2-5 5-5.5 6-8 9-7.5 9-5.5 11-5 11-1 8 0Z" />
        </g>
      ))}
      {things(Infinity)}
      <g transform={`translate(${period} 0)`}>{things(view + 40)}</g>
    </>
  );
}

function Far({ p, season, light, view }) {
  const { period } = STRIPS.far;
  const to = period + view;
  const [ground, second] = groundsOf(season, light, p);
  const back = heightOf(period, -58, [[2, 8, 3.4], [5, 6, 0.9], [9, 2, 0]]);
  // A town far away: only its shape, and its lights at night.
  const town = (from) => (
    <g transform={`translate(${from} ${r(FAR(300) + 7)})`}>
      <path d="M0 0v-14h7v-7h8v5h5v-15l5-5 5 5v18h6v-9h9v6h5V-24h9v11h6v-6h8V0Z" fill={second} />
      {p.lit > 0.35 && <path d="M3-9h.01M10-14h.01M10-8h.01M25-22h.01M25-15h.01M38-10h.01M41-5h.01M54-18h.01M54-11h.01M68-13h.01M68-7h.01" stroke="#ffd977" strokeWidth="2" strokeLinecap="round" opacity={p.lit} />}
    </g>
  );
  return (
    <>
      <path d={landOf(back, to, 40)} fill={ground} opacity=".55" />
      {town(286)}
      {view > 286 + 90 && town(286 + period)}
      <path d={landOf(FAR, to, 40)} fill={ground} />
    </>
  );
}

function Front({ p, season, light, view }) {
  const { period } = STRIPS.front;
  const to = period + view;
  const green = p.t(GRASS[season]);
  const [a, b] = LEAF[season === "spring" ? "summer" : season].map(p.t);
  const tuft = (x, s) => `M${x} 34C${x - 3 * s} ${30 - 6 * s} ${x - 7 * s} ${28 - 10 * s} ${x - 9 * s} ${27 - 12 * s}C${x - 3 * s} ${27 - 9 * s} ${x} ${28 - 6 * s} ${x + 1} ${28 - 3 * s}C${x + 1} ${26 - 10 * s} ${x + 3 * s} ${24 - 15 * s} ${x + 5 * s} ${23 - 18 * s}C${x + 5 * s} ${26 - 9 * s} ${x + 5 * s} ${28 - 5 * s} ${x + 6 * s} ${28 - 3 * s}C${x + 8 * s} ${26 - 6 * s} ${x + 11 * s} ${26 - 9 * s} ${x + 15 * s} ${26 - 10 * s}C${x + 12 * s} ${28 - 4 * s} ${x + 11 * s} 30 ${x + 9 * s} 34Z`;
  const things = (within) => (
    <>
      {season !== "winter" && <path d={[[30, 0.9], [150, 1.1], [168, 0.7], [292, 0.8], [402, 1.15], [424, 0.75]].filter(([x]) => x < within).map(([x, s]) => tuft(x, s)).join("")} fill={green} />}
      {[[88, 1], [226, 0.8], [350, 1], [500, 0.9]].filter(([x]) => x < within).map(([x, s]) => (
        <g key={x} {...at(x, 30, s)}>
          {season === "winter" ? (
            <path d="M-20 2C-16-8-6-9 0-5 7-12 19-8 22 2Z" fill={p.t("#ffffff")} />
          ) : (
            <>
              <path d="M-15 2C-19-6-10-14-4-9 1-16 13-13 13-5 19-4 19 2 17 2Z" fill={a} />
              <path d="M-9-2c3 2 6 1.5 8-.5M4-4c2 1.5 5 1.5 7 0" fill="none" stroke={b} strokeWidth="2" strokeLinecap="round" />
            </>
          )}
        </g>
      ))}
    </>
  );
  return (
    <>
      <path d={landOf(ROLL, to, 40)} fill={groundsOf(season, light, p)[2]} />
      {things(Infinity)}
      <g transform={`translate(${period} 0)`}>{things(view)}</g>
    </>
  );
}

const DRAW = { far: Far, mid: Mid, near: Near, front: Front };
/** How high above the ground each strip reaches, and how far below it. */
const TALL = { far: [84, 30], mid: [86, 34], near: [96, 34], front: [6, 34] };

/**
 * One strip. It lies in a scene `height` units tall whose ground is `foot` units above its bottom; useWalk.js moves it.
 * `light`: 0 night to 1 day (in few steps, so it's hardly ever drawn again); `cast`: the hour's colour over it; `zoom`: how large the land is drawn.
 */
export const Strip = memo(function Strip({ kind, season, light, cast = "", words = "", height, foot, zoom = 1 }) {
  const Draw = DRAW[kind];
  const { period } = STRIPS[kind];
  const [up, down] = TALL[kind];
  const p = useMemo(() => pens(light, cast), [light, cast]);
  const view = viewOf(zoom);
  const wide = period + view;
  return (
    <div className="road__strip" data-strip={kind} style={{ width: `${((wide * zoom) / VIEW) * 100}%`, height: `${(((up + down) * zoom) / height) * 100}%`, bottom: `${((foot - down * zoom) / height) * 100}%` }}>
      <svg viewBox={`0 ${-up} ${wide} ${up + down}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <Draw p={p} season={season} light={light} words={words} view={view} />
      </svg>
      {kind === "near" && <Living season={season} lit={p.lit} wide={wide} up={up} tall={up + down} />}
    </div>
  );
});

/** The few things in the near strip that move by themselves: the flag, the fire, smoke from two chimneys. */
function Living({ lit, wide, up, tall }) {
  const spot = (x, y, w, h) => ({ left: `${(x / wide) * 100}%`, top: `${((y + up) / tall) * 100}%`, width: `${(w / wide) * 100}%`, height: `${(h / tall) * 100}%` });
  const { period } = STRIPS.near;
  const sign = NEAR(STOPS[0].x) + 1;
  const fire = NEAR(STOPS[1].x) + 2;
  return (
    <>
      {[0, period].map((from) => (
        <svg key={from} className="road__flag" style={spot(STOPS[0].x + from, sign - 84, 22, 18)} viewBox="0 0 22 18">
          <path d="M1 17V1C6-1 9 4 19 1 16 5 16 7 19 11 9 13 6 8 1 11" fill="#c32344" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      ))}
      <svg className="road__fire" style={spot(STOPS[1].x - 13, fire - 34, 26, 30)} viewBox="0 0 26 30">
        <g className="road__flame">
          <path d="M13 29C5 29 1 23 3 16 4 12 8 10 8 4 13 6 14 10 14 13 16 12 17 9 17 7 22 11 25 17 23 22 21.5 27 18 29 13 29Z" fill="#f2743a" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        </g>
        <g className="road__flame road__flame--b">
          <path d="M13 28C8 28 6 24 8 20 9 18 11 17 11 13 14 15 15 17 15 19 16 19 17 18 17 17 20 20 20 28 13 28Z" fill={lit > 0.3 ? "#ffe08a" : "#ffd05a"} />
        </g>
      </svg>
      <svg className="road__smoke" style={spot(505, NEAR(496) - 98, 24, 26)} viewBox="0 0 24 26">
        <circle cx="12" cy="20" r="4" fill="#fff" />
      </svg>
    </>
  );
}

/** A side of the world: its three strips behind the two of them. */
export const World = memo(function World({ season, light, cast = "", words, height, foot, zoom = 1, className = "" }) {
  const scene = { season, light, cast, height, foot, zoom };
  return (
    <div className={`road__world ${className}`.trim()} aria-hidden="true">
      <Strip kind="far" {...scene} />
      <Strip kind="mid" {...scene} />
      <Strip kind="near" words={words} {...scene} />
    </div>
  );
});
