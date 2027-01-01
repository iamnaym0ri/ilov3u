// What passes over the two of them (round 5, the distance card): clouds that come in at one edge and leave at the other, rain
// and snow, birds in the morning, a boat, a balloon or a plane on the way between them, leaves from their own tree. Each
// is a small drawing moved as a whole, at the speed of how far away it is, and none begins or ends where one can see it:
// it comes from outside, from behind something, or out of the haze. Everything stands still while the card is out of sight.
import { memo, useId, useRef } from "react";
import { HOT } from "../../../lib/weather.js";
import { Bit } from "./air.jsx";
import Fade from "./Fade.jsx";
import { HEDGE, LAND, LEAVES, brush, r } from "./garden.jsx";
import { H, MILL, W } from "./sides.jsx";
import { between as mixed, columnAt, cssOf, tone, under } from "./sky.js";
import "./passing.css";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => ((t) => t * t * (3 - 2 * t))(clamp(v));
export const WET = ["rain", "storm", "sleet", "drizzle"];
const FALLING = [...WET, "snow"];
const CALM = [null, "clear", "partly", "cloud"];
const kindOf = (weather) => weather?.sky ?? null;

// ---------- clouds ----------

const SHAPES = [
  { w: 92, h: 36, d: "M10 34C-1 34-3 21 8 18.500 7 8 20 4 27 10 32-1 50-2 56 8 66 3 78 9 76 19 90 18 92 34 79 34Z", lit: "M13 20C13 12 21 9 27 14M32 9C37 2 48 2 53 10M61 11C67 8 73 11 72.500 17", under: "M8 30.500C22 33.500 34 30 46 31.500S70 33 82 29.500" },
  { w: 64, h: 26, d: "M9 25C0 25-1 14 8 13 9 4 20 2 25 8 31 0 45 2 46 11 57 9 62 25 52 25Z", lit: "M12 13.500C13 8 20 6.500 24 11.500M30 8C34 3.500 41 5 42.500 11", under: "M8 22C20 24 32 21.500 54 21.500" },
  { w: 110, h: 34, d: "M12 33C0 33 0 21 11 20 12 11 25 9 30 15 35 4 53 3 58 12 66 6 79 9 80 18 92 13 108 20 104 28 103 32 99 33 95 33Z", lit: "M16 21C17 15 25 13.500 30 19M35 13C40 7 50 7 55 14.500M63 14C68 10.500 75 12 76 18", under: "M10 29.500C28 32.500 44 29 60 30.500S88 31.500 101 28" },
  { w: 46, h: 18, d: "M6 17C-1 17 0 9 7 9 9 2 18 2 21 7 27 2 36 5 36 11 44 11 44 17 38 17Z", lit: "M10 9.500C12 5.500 17 5.500 20 10M24 8C28 5.500 32 7 32.500 11", under: "M6 14.500C16 16 26 14 39 14.500" },
];
// Over the whole scene: which, how high, how large, seconds from edge to edge, how far along it is at first.
const WHOLE = {
  fair: [[1, 74, 0.9, 190, 0.2], [3, 97, 0.85, 270, 0.7]],
  partly: [[0, 68, 0.92, 170, 0.12], [3, 99, 0.9, 260, 0.42], [1, 76, 1, 205, 0.62], [3, 88, 0.7, 300, 0.9]],
  deck: [[2, 66, 1.36, 210, 0.1], [0, 72, 1.3, 240, 0.4], [1, 92, 1.15, 290, 0.24], [2, 68, 1.2, 225, 0.72], [0, 84, 1, 265, 0.9]],
};
// Over one of two: this person's, the partner's (never the same two side by side).
const HALF = {
  fair: [[[1, 74, 0.86, 170, 0.38]], [[3, 80, 1.1, 190, 0.52]]],
  partly: [[[0, 70, 0.8, 150, 0.3], [3, 98, 0.86, 210, 0.7]], [[1, 72, 1, 165, 0.55], [3, 100, 0.8, 230, 0.2]]],
  deck: [[[2, 66, 1.05, 190, 0.22], [0, 74, 1.1, 220, 0.55], [1, 94, 0.95, 260, 0.02]], [[0, 68, 1.2, 205, 0.62], [2, 78, 0.95, 235, 0.24], [3, 98, 1.1, 280, 0.8]]],
};
const SETS = { clear: null, partly: "partly", cloud: "deck", fog: "fair", drizzle: "deck", rain: "deck", storm: "deck", snow: "deck", sleet: "deck" };
const FASTER = [1, 0.8, 0.55, 0.36];

function Cloud({ one: [which, y, s, seconds, along], way, colours, wind }) {
  const shape = SHAPES[which];
  const w = shape.w * s;
  // (In shares of its own width: from just outside to just outside, or to where the other's sky begins.)
  const [from, to] = way === "over" ? [-w - 6, W + 6] : way === "out" ? [-w - 6, 186 - w * 0.4] : [184 - w * 0.6, W + 6];
  const share = (x) => `${((x / w) * 100).toFixed(1)}%`;
  const long = seconds * FASTER[wind];
  const top = y + 4; // (clear of the words, on a small phone too)
  return (
    <svg className={`air pass__cloud pass__cloud--${way}`} viewBox={`0 0 ${shape.w} ${shape.h}`} style={{ left: 0, top: `${(top / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${((shape.h * s) / H) * 100}%`, "--from": share(from), "--to": share(to), "--rest": share(from + (to - from) * along), animationDuration: `${Math.round(long)}s`, animationDelay: `${(-long * along).toFixed(1)}s` }} aria-hidden="true">
      <path className="pass__tint" d={shape.d} style={{ fill: colours[0] }} />
      <path className="pass__tint" d={shape.under} fill="none" style={{ stroke: colours[1] }} strokeWidth="3" strokeLinecap="round" />
      <path className="pass__tint" d={shape.lit} fill="none" style={{ stroke: colours[2] }} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
/** A cloud's own colours where it hangs: white or grey, with the sky's own light under it. */
function cloudColours(across, x, kind) {
  const col = columnAt(across, x);
  const heavy = kind === "storm" ? "#a3adc0" : kind === "rain" || kind === "sleet" ? "#b9c3d1" : SETS[kind] === "deck" ? "#d5dce6" : "#ffffff";
  const t = (hex) => under(tone(hex, col.light, 0.8), col.cast);
  const [, middle, foot] = col.rows.map(cssOf);
  const thin = kind == null || SETS[kind] !== "deck";
  const body = mixed(t(heavy), middle, thin ? 0.16 + (1 - col.light) * 0.44 : 0.12 + (1 - col.light) * 0.22);
  const low = clamp(1 - Math.abs(col.h - 1) / 9);
  return [body, mixed(body, low > 0.15 ? foot : t(thin ? "#cfdeec" : "#93a0b4"), low > 0.15 ? 0.35 + low * 0.4 : 0.55), mixed(body, t("#ffffff"), 0.55 - low * 0.25)];
}
// (Where they are as the page is opened: farther on every hour.)
export const Clouds = memo(function Clouds({ across, weathers, one, hour }) {
  const opened = useRef(hour).current;
  const placed = ([which, y, s, seconds, along], i) => [which, y, s, seconds, (along + (opened % 97) * (0.137 + i * 0.011)) % 1];
  const kinds = weathers.map(kindOf);
  const winds = weathers.map((w) => w?.wind ?? 0);
  const whole = one && kinds[0] === kinds[1];
  const setOf = (kind) => (kind == null ? "fair" : SETS[kind]);
  return (
    <div className="pass" aria-hidden="true">
      <Fade by={`${whole}${kinds.map(setOf).join()}${winds.join()}`} cross ms={2200}>
        {whole
          ? (WHOLE[setOf(kinds[0])] ?? []).map(placed).map((cloud, i) => <Cloud key={i} one={cloud} way="over" wind={winds[0]} colours={cloudColours(across, 0.5, kinds[0])} />)
          : kinds.map((kind, side) => (HALF[setOf(kind)]?.[side] ?? []).map((cloud, i) => <Cloud key={`${side}${i}`} one={cloud} way={side ? "in" : "out"} wind={winds[side]} colours={cloudColours(across, side ? 0.8 : 0.2, kind)} />))}
      </Fade>
    </div>
  );
});

// ---------- rain and snow ----------

/** How much falls at `x`: over all of the scene, or thinning out where the other's sky begins. */
const falls = (side) => (x) => (side === 0 ? 1 : side < 0 ? 1 - smooth((x - 112) / 96) : smooth((x - 162) / 96));
const spot = (i, n, wide) => [((i * 0.618034 + 0.09) % 1) * wide, ((i + 0.5) / n) * H];
const inParts = (n, wide, much, draw, from = 0) => {
  const parts = [[], [], []];
  for (let i = 0; i < n; i += 1) {
    const [x, y] = spot(i + from, n + from, wide);
    const here = much(x - (wide - W) / 2);
    const part = here > 0.8 ? 0 : here > 0.45 ? 1 : here > 0.14 ? 2 : -1;
    if (part >= 0) parts[part].push(draw(x - (wide - W) / 2, y, i));
  }
  return parts.map((list) => list.join(""));
};
const RAINS = {
  drizzle: { n: 46, back: 44, long: 5, wide: 1.2, ms: 1500, o: 0.72 },
  sleet: { n: 34, back: 24, long: 6, wide: 1.3, ms: 1150, o: 0.7 },
  rain: { n: 66, back: 72, long: 10, wide: 1.5, ms: 920, o: 0.78 },
  storm: { n: 88, back: 96, long: 14, wide: 1.6, ms: 700, o: 0.8 },
};
function RainLayer({ n, long, wide, ms, o, slant, much, light, className = "" }) {
  const shift = slant * H;
  const span = W + shift * 2 + 20;
  const parts = inParts(n, span, much, (x, y, i) => { const l = long * (i % 3 ? 1 : 0.7); return `M${r(x)} ${r(y)}l${r(-slant * l)} ${r(-l)}`; });
  const colour = light > 0.5 ? "#ffffff" : "#b9cdf2";
  return (
    <svg className={`pass__rain ${className}`} viewBox={`0 0 ${W} ${H * 2}`} style={{ animationDuration: `${ms}ms`, "--shift": `${((-shift / W) * 100).toFixed(2)}%` }} aria-hidden="true">
      {[0, 1].map((tile) => (
        <g key={tile} transform={`translate(${tile * shift} ${tile * H})`} fill="none" stroke={colour} strokeWidth={wide} strokeLinecap="round">
          {parts.map((d, i) => d && <path key={i} d={d} opacity={r(o * [1, 0.6, 0.3][i] * 100) / 100} />)}
        </g>
      ))}
    </svg>
  );
}
const slantOf = (kind, wind) => (kind === "storm" ? 0.2 : kind === "drizzle" ? 0.05 : 0.09) + wind * 0.09;
const SPLASH = [[22, 222], [58, 231], [96, 217], [134, 234], [171, 224], [205, 236], [238, 219], [276, 230], [311, 221], [346, 233], [40, 212], [118, 226], [190, 214], [256, 235], [330, 214], [78, 237], [150, 213], [222, 228]];
function Snow({ n, size, ms, sway, o, much, from }) {
  const parts = inParts(n, W + 40, much, (x, y) => `M${r(x)} ${r(y)}h.01`, from);
  return (
    <span className="pass__sway" style={{ animationDuration: `${sway}s` }}>
      <svg className="pass__rain" viewBox={`0 0 ${W} ${H * 2}`} style={{ animationDuration: `${ms}ms`, "--shift": "0%" }} aria-hidden="true">
        {[0, H].map((y) => (
          <g key={y} transform={`translate(0 ${y})`} fill="none" stroke="#fff" strokeWidth={size} strokeLinecap="round">
            {parts.map((d, i) => d && <path key={i} d={d} opacity={r(o * [1, 0.6, 0.3][i] * 100) / 100} />)}
          </g>
        ))}
      </svg>
    </span>
  );
}
/** One weather that falls: `side` -1 over this person, 1 over the partner, 0 over both. `front`: before the two of them. */
function Fall({ kind, wind, side, light, front, land }) {
  const much = falls(side);
  const rain = RAINS[kind];
  const slant = slantOf(kind, wind);
  return (
    <>
      {rain && (front || rain.back > 0) && (
        <span className="pass__drops" data-front={front || undefined}>
          {front ? <RainLayer {...rain} slant={slant} much={much} light={light} /> : <RainLayer {...rain} n={rain.back} long={rain.long * 0.62} wide={rain.wide * 0.66} ms={rain.ms * 1.35} o={rain.o * 0.72} slant={slant} much={much} light={light} />}
        </span>
      )}
      {(kind === "snow" || kind === "sleet") && (
        <span className="pass__flakes">
          {front ? <Snow n={kind === "snow" ? 34 : 14} size={4.1} ms={13_000 - wind * 1800} sway={7} o={0.95} much={much} from={3} /> : <Snow n={kind === "snow" ? 60 : 24} size={2.3} ms={21_000 - wind * 2600} sway={9.5} o={0.8} much={much} from={0} />}
        </span>
      )}
      {rain && front && kind !== "drizzle" && (
        [0, 1, 2].map((i) => (
          <svg key={i} className="heavens__art pass__splash" viewBox={`0 0 ${W} ${H}`} style={{ "--i": i }} aria-hidden="true">
            <path d={SPLASH.filter((_, n) => n % 3 === i).filter(([x]) => much(x) > 0.5).map(([x, y]) => `M${x - 3} ${y - 2.400}l-1.600-1.800M${x} ${y - 3}v-2.400M${x + 3} ${y - 2.400}l1.600-1.800M${x - 5} ${y}q5 2.400 10 0`).join("")} fill="none" stroke={light > 0.5 ? "#ffffff" : "#c4d4f4"} strokeWidth="1.100" strokeLinecap="round" opacity={land ? 0.75 : 0.5} />
          </svg>
        ))
      )}
    </>
  );
}
export const Falls = memo(function Falls({ weathers, lights, one, front = false }) {
  const kinds = weathers.map((w) => (FALLING.includes(kindOf(w)) ? kindOf(w) : null));
  const both = kinds[0] && kinds[0] === kinds[1];
  const list = both ? [[0, 0]] : [[0, -1], [1, 1]].filter(([i]) => kinds[i]);
  return (
    <div className="pass pass--falls" data-front={front || undefined} aria-hidden="true">
      <Fade by={list.length ? list.map(([i, side]) => `${kinds[i]}${side}${weathers[i].wind}${lights[i] > 0.5}`).join() : null} cross first ms={1600}>
        {list.map(([i, side]) => <Fall key={side} kind={kinds[i]} wind={weathers[i].wind} side={side} light={lights[i]} front={front} land={one || side !== 0} />)}
      </Fade>
    </div>
  );
});

/** Fog: soft banks that lie over the land and behind the two of them; `front`: the one at their feet. */
export const Fog = memo(function Fog({ weathers, lights, front = false }) {
  const list = [0, 1].filter((i) => kindOf(weathers[i]) === "fog");
  const tint = (light) => (light > 0.8 ? "255 255 255" : light > 0.45 ? "226 220 232" : light > 0.2 ? "160 160 196" : "118 128 172");
  const banks = list.length === 2 ? (front ? [[-60, 196, 300, 52, 0.75], [150, 200, 290, 50, 0.7]] : [[-60, 108, 280, 62, 0.62], [140, 120, 300, 66, 0.66], [20, 152, 330, 56, 0.72]]) : list[0] === 0 ? (front ? [[-90, 196, 300, 54, 0.78]] : [[-90, 106, 270, 62, 0.66], [-60, 146, 280, 62, 0.8]]) : front ? [[160, 196, 300, 54, 0.78]] : [[190, 106, 270, 62, 0.66], [150, 146, 280, 62, 0.8]];
  return (
    <div className="pass" data-front={front || undefined} aria-hidden="true">
      <Fade by={list.length ? `${list.join()}${list.map((i) => tint(lights[i])).join()}` : null} cross first ms={2200}>
        {list.length > 0 && banks.map(([x, y, w, h, o], i) => <span key={i} className="air pass__fog" style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%`, opacity: o, "--i": i + (front ? 3 : 0), "--fog": tint(lights[list.length === 2 && x > 100 ? 1 : list[0]]) }} />)}
      </Fade>
    </div>
  );
});

// ---------- what lives there ----------

const Wing = "M0 5.500C2.500 1.500 6 .5 8 4.500 10 .5 13.500 1.500 16 5.500 13 3.800 10.500 3.900 8 6.600 5.500 3.900 3 3.800 0 5.500Z";
/** Three birds that come over the hill in the morning and fly off until they're too small to see. */
const Birds = ({ right, light }) => (
  <Bit x={0} y={0} w={44} h={24} className={`pass__birds${right ? " pass__birds--right" : ""}`}>
    {[[14, 8, 1, 0], [1, 0, 0.78, 0.3], [27, 1, 0.7, 0.55]].map(([x, y, s, late]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
        <path className="pass__flap" d={Wing} style={{ animationDelay: `${-late}s` }} fill={tone("#5a3a52", Math.max(0.45, light), 0.4)} />
      </g>
    ))}
  </Bit>
);
const Balloon = ({ light, cast }) => {
  const t = (hex) => under(tone(hex, light), cast);
  return (
    <Bit x={0} y={0} w={26} h={40} className="pass__balloon">
      <g className="pass__bob">
        <path d="M13 1C4.500 1 .8 7 1 13 1.200 19.500 7 24.500 10 28.500H16C19 24.500 24.800 19.500 25 13 25.200 7 21.500 1 13 1Z" fill={t("#fff6e8")} />
        <path d="M13 1C10 1 7.500 7 7.500 13S9.500 24 11.500 28.500H14.500C16.500 24 18.500 19 18.500 13S16 1 13 1ZM4.500 4.200C1.800 6.800.9 10 1 13 1.200 18 4.500 22 7.300 25.200 5 21 3.600 17 3.600 13 3.600 9.500 3.900 6.700 4.500 4.200ZM21.500 4.200C24.200 6.800 25.100 10 25 13 24.800 18 21.500 22 18.700 25.200 21 21 22.400 17 22.400 13 22.400 9.500 22.100 6.700 21.500 4.200Z" fill={t("#e0506a")} />
        <path d="M13 1C4.500 1 .8 7 1 13 1.200 19.500 7 24.500 10 28.500H16C19 24.500 24.800 19.500 25 13 25.200 7 21.500 1 13 1Z" fill="none" stroke={t("#8f3a4e")} strokeWidth=".9" />
        <path d="M10.500 28.500 11 33M15.500 28.500 15 33" stroke={t("#8f3a4e")} strokeWidth=".7" />
        <path d="M10 33h6v3.500c0 1.500-.8 2.200-2 2.200h-2c-1.200 0-2-.7-2-2.200Z" fill={t("#b98050")} stroke={t("#6b4030")} strokeWidth=".8" />
      </g>
    </Bit>
  );
};
const Plane = ({ night }) => (
  <span className="air pass__plane" style={{ left: 0, top: 0, width: `${(64 / W) * 100}%`, height: `${(14 / H) * 100}%` }}>
    <svg className="air pass__sheet" viewBox="0 0 64 14" aria-hidden="true" focusable="false">
      <path d="M2 9.500H40" stroke="#fff" strokeWidth="1.300" strokeLinecap="round" opacity={night ? 0.14 : 0.6} strokeDasharray="22 3 9 4" />
      <path d="M44 9.500C46 7.600 52 7 57 7.300 60.500 7.500 62.500 8.600 62 9.600 61.500 10.500 58 10.800 54 10.800H47C45.500 10.800 44.300 10.300 44 9.500Z" fill={night ? "#8f97c4" : "#ffffff"} />
      <path d="M44.300 9 42.500 4.500H44.800L48 7.800ZM52 9.600 47.500 13.500H50L56.500 9.700Z" fill={night ? "#7079aa" : "#d8e2ee"} />
      <path d="M51 8.300h.01M53.500 8.300h.01M56 8.400h.01" stroke={night ? "#ffe39a" : "#8fa9c4"} strokeWidth="1" strokeLinecap="round" />
    </svg>
    {/* (Its light on a sheet of its own: blinking inside the drawing, the page would draw all of it anew each time.) */}
    {night && <svg className="air pass__sheet pass__blink" viewBox="0 0 64 14" aria-hidden="true" focusable="false"><circle cx="48.500" cy="13" r="1.500" fill="#ff7d7d" /></svg>}
  </span>
);
const Boat = ({ light, cast }) => {
  const t = (hex) => under(tone(hex, light), cast);
  return (
    <span className="pass__boat">
      <span className="pass__tack">
        <svg className="pass__bob" viewBox="0 0 26 27" aria-hidden="true">
          <path d="M1 25.500q4-1.600 8 0t8 0 8 0" fill="none" stroke={t("#f2fbff")} strokeWidth="1.300" strokeLinecap="round" opacity=".8" />
          <path d="M12.500 2v16" stroke={t("#5e3b2e")} strokeWidth="1.300" strokeLinecap="round" />
          <path d="M14 3C20.500 6 23 11 23 16.500H14Z" fill={t("#fffaf0")} stroke={t("#7d6a6a")} strokeWidth=".9" strokeLinejoin="round" />
          <path d="M11 6C7 9 5 12 4 16.500H11Z" fill={t("#d6304f")} stroke={t("#7d1a35")} strokeWidth=".9" strokeLinejoin="round" />
          <path d="M2 18.500H24C22.500 23 20 24.500 17 24.500H9C6 24.500 3.500 23 2 18.500Z" fill={t("#c98f5c")} stroke={t("#6b4030")} strokeWidth="1.100" strokeLinejoin="round" />
          <path d="M4 20.500h17.500" stroke={t("#e8bd8a")} strokeWidth="1" strokeLinecap="round" />
        </svg>
      </span>
    </span>
  );
};
/** Somebody's cat, up on the roof on some nights. */
const RoofCat = ({ x, y, light }) => (
  <Bit x={x - 7} y={y - 12} w={14} h={14} className="pass__roofcat">
    <path className="pass__tail" d="M10.500 11.500C14 11 13.500 7 12 6.500" fill="none" stroke={tone("#3a2540", light, 0.45)} strokeWidth="1.700" strokeLinecap="round" />
    <path d="M3 13C2.600 9.500 3.500 8 5 7.200L4.300 2.600 6.300 4.200H8L10 2.600 9.600 7C11.500 8.500 11.800 11 11 13Z" fill={tone("#3a2540", light, 0.45)} />
    <path d="M5.900 5.800h.01M8.200 5.800h.01" stroke="#ffe08a" strokeWidth="1.100" strokeLinecap="round" />
  </Bit>
);
const Sails = ({ p, x, y, wind }) => (
  <Bit x={x - 17} y={y - 17} w={34} h={34} className="pass__sails" style={{ animationDuration: `${[34, 22, 13, 8][wind]}s` }}>
    {[0, 90, 180, 270].map((turn) => <path key={turn} transform={`rotate(${turn + 20} 17 17)`} d="M17 17V2M17 3.500H21.500V13H17" fill={p.away("#fffaf0", 0.08)} stroke={p.away("#8c5a55", 0.1)} strokeWidth=".9" strokeLinejoin="round" strokeLinecap="round" />)}
    <circle cx="17" cy="17" r="1.700" fill={p.away("#8c5a55", 0.1)} />
  </Bit>
);

/** Behind the land: birds, a plane from one of them to the other, stars that catch the eye. */
export const Aloft = memo(function Aloft({ across, sides, weathers, one, km, between }) {
  const dark = (x) => { const col = columnAt(across, x / W); return col.h < -8 && col.cover < 0.5; };
  const falling = [236, 96].find((x) => columnAt(across, x / W).h < -12 && columnAt(across, x / W).cover < 0.5);
  const early = (i) => sides[i].sun.rising && sides[i].height > -3 && sides[i].height < 26 && CALM.includes(kindOf(weathers[i]));
  const flock = one ? (early(0) ? 0 : -1) : early(0) ? 0 : early(1) ? 1 : -1;
  const plane = km != null && km >= 1200 && weathers.every((w) => !["storm", "fog"].includes(kindOf(w)));
  return (
    <div className="pass" aria-hidden="true">
      {[[131, 82], [322, 88], [232, 70]].map(([x, y], i) => dark(x) && (
        <Bit key={i} x={x - 5} y={y - 5} w={10} h={10} className="pass__twinkle" style={{ "--i": i }}>
          <path d="M5 0C5.300 3.600 6.400 4.700 10 5 6.400 5.300 5.300 6.400 5 10 4.700 6.400 3.600 5.300 0 5 3.600 4.700 4.700 3.600 5 0Z" fill="#fff" />
        </Bit>
      ))}
      {falling != null && (
        <Bit x={falling} y={66} w={44} h={22} className="pass__falling">
          <path d="M43 1 2 21" stroke="#fff" strokeWidth="1.500" strokeLinecap="round" />
        </Bit>
      )}
      {flock >= 0 && <Birds right={flock > 0} light={sides[flock].light} />}
      {plane && <Plane night={columnAt(across, 0.5).light < 0.4} far={between} />}
    </div>
  );
});

/** Between the hills and the lawn: the balloon, the boat, the mill's sails, smoke, the light over the sea. */
export const Afar = memo(function Afar({ layout, sides, weathers, across, km, between, day }) {
  const [mine] = sides;
  const half = columnAt(across, 0.5);
  const brushed = brush({ light: half.light, cast: half.cast, season: "summer", foot: cssOf(half.rows[2]) });
  const wind = Math.max(...weathers.map((w) => w?.wind ?? 0));
  const calm = weathers.every((w) => CALM.includes(kindOf(w)));
  const smoke = (mine.light < 0.95 || ["winter", "bare"].includes(sides[0].ground) || (weathers[0] && weathers[0].temp < 9)) && !["rain", "storm"].includes(kindOf(weathers[0]));
  const home = layout.homes[0];
  const night = mine.light < 0.2 && (sides[0].hour >= 20 || sides[0].hour < 3) && day % 3 === 1 && !FALLING.includes(kindOf(weathers[0]));
  const beam = between === "sea" && layout.rock && half.light < 0.45;
  const ray = `${useId().replace(/[^a-z0-9]/gi, "")}ray`;
  return (
    <div className="pass" aria-hidden="true">
      {(between === "land" || between === "town") && km != null && calm && wind < 2 && half.light > 0.85 && <Balloon light={half.light} cast={half.cast} />}
      {between === "sea" && <Boat light={half.light} cast={half.cast} />}
      {layout.mill && <Sails p={brushed} x={MILL[0]} y={layout.hill(MILL[0]) + 4 - MILL[1] + 7} wind={wind} />}
      {smoke && layout.smoke.map(([x, y]) => [0, 1, 2].map((i) => (
        <Bit key={i} x={x - 6} y={y - 12} w={12} h={12} className="pass__smoke" style={{ "--i": i, "--wind": weathers[0]?.wind ?? 0 }}>
          <circle cx="6" cy="6" r="4.200" fill={mixed(tone("#ffffff", mine.light, 0.5), cssOf(columnAt(across, x / W).rows[2]), 0.25)} />
        </Bit>
      )))}
      {night && <RoofCat x={home.x + (home.flip ? -10 : 10) * home.s} y={home.y - 33.500 * home.s} light={mine.light} />}
      {beam && layout.beam && (
        <Bit x={layout.beam[0] - 90} y={layout.beam[1] - 20} w={180} h={40} className="pass__beam">
          <defs><radialGradient id={ray} gradientUnits="userSpaceOnUse" cx="90" cy="20" r="88"><stop offset="0" stopColor="#ffeeb8" stopOpacity=".62" /><stop offset=".45" stopColor="#ffeeb8" stopOpacity=".26" /><stop offset="1" stopColor="#ffeeb8" stopOpacity="0" /></radialGradient></defs>
          <path d="M92 20 178 4V36ZM88 20 2 4V36Z" fill={`url(#${ray})`} />
          <path d="M92 20 178 10V30ZM88 20 2 10V30Z" fill={`url(#${ray})`} opacity=".6" />
        </Bit>
      )}
    </div>
  );
});

const Leaf = ({ x, y, i, colour, vein, petal }) => (
  <Bit x={x} y={y} w={9} h={9} className="pass__leaf" style={{ "--i": i, "--down": `${(((218 + (i % 3) * 7 - y) / 9) * 100).toFixed(0)}%` }}>
    <g className="pass__rock">
      {petal ? <path d="M4.500 1C7 1.500 8 4.500 6 7 5.200 8 3.800 8 3 7 1 4.500 2 1.500 4.500 1Z" fill={colour} /> : <><path d="M4.500 .5C7.500 1.500 8.500 5 4.500 8.500 .5 5 1.500 1.500 4.500 .5Z" fill={colour} /><path d="M4.500 2.500V8.800" stroke={vein} strokeWidth=".7" strokeLinecap="round" /></>}
    </g>
  </Bit>
);

/** Before the two of them: leaves from their trees, fireflies, a butterfly that goes from flower to flower, the wind. */
export const Around = memo(function Around({ layout, sides, weathers, one }) {
  const winds = weathers.map((w) => w?.wind ?? 0);
  const stands = layout.stands;
  const flies = [[22, 196], [74, 218], [128, 206], [232, 214], [292, 202], [350, 220]];
  return (
    <div className="pass" data-front="" aria-hidden="true">
      {layout.falls.map(([x, y], i) => {
        const side = sides[x > W / 2 ? 1 : 0];
        const w = weathers[x > W / 2 ? 1 : 0];
        if (!CALM.includes(kindOf(w)) || !["spring", "autumn"].includes(side.ground) || (side.ground === "spring" && x > W / 2)) return null;
        const colour = under(tone(side.ground === "autumn" ? (x > W / 2 ? "#f0b93e" : ["#e0863a", "#d25a3a", "#eda04c"][i]) : "#fbd3dc", side.light), side.cast);
        return <Leaf key={i} x={x} y={y} i={i} colour={colour} vein={tone("#8a4a26", side.light)} petal={side.ground === "spring"} />;
      })}
      {flies.map(([x, y], i) => {
        const side = sides[x > W / 2 ? 1 : 0];
        const w = weathers[x > W / 2 ? 1 : 0];
        return side.ground === "summer" && side.light < 0.3 && CALM.includes(kindOf(w)) && (side.hour >= 19 || side.hour < 2.5) && (
          <Bit key={`f${i}`} x={x - 6} y={y - 6} w={12} h={12} className="pass__firefly" style={{ "--i": i }}>
            <circle cx="6" cy="6" r="5.600" fill="#ffe98a" opacity=".26" />
            <circle cx="6" cy="6" r="1.800" fill="#fff6b8" />
          </Bit>
        );
      })}
      {[0, 1].map((i) => {
        const side = sides[i];
        if (one && i) return null;
        return ["spring", "summer"].includes(side.ground) && side.light > 0.9 && CALM.includes(kindOf(weathers[i])) && winds[i] < 2 && (
          <Bit key={`b${i}`} x={(i ? stands[1] + 46 : stands[0] - 62) - (i && stands[1] > 300 ? 118 : 0) + (!i && stands[0] < 70 ? 122 : 0)} y={206} w={13} h={11} className={`pass__butterfly${i ? " pass__butterfly--b" : ""}`}>
            <g className="pass__wings">
              <path d="M6.500 5.500C2-1-1 2.500 1.800 5.500-1 8 2.500 11 6.500 6.500 10.500 11 14 8 11.200 5.500 14 2.500 11-1 6.500 5.500Z" fill={i ? "#b79ae0" : "#f7a35c"} stroke="#6b3a4a" strokeWidth=".7" />
            </g>
            <path d="M6.500 3.500v5" stroke="#46152a" strokeWidth="1.100" strokeLinecap="round" />
          </Bit>
        );
      })}
      {winds.map((wind, i) => wind > 1 && !(one && i && winds[0] > 1) && (
        <Bit key={`g${i}`} x={i ? 216 : -70} y={i ? 122 : 134} w={70} h={18} className={`pass__gust${one ? " pass__gust--far" : ""}`} style={{ "--i": i }}>
          <path d="M2 12C18 8 34 14 50 10 60 7 59 0 53 2 50 3.500 52 7 55.500 6.500M14 16C26 14 34 17 44 15.500" fill="none" stroke="#fff" strokeWidth="1.500" strokeLinecap="round" opacity={sides[i].light > 0.4 ? 0.8 : 0.45} />
        </Bit>
      ))}
      {weathers.map((w, i) => w?.temp >= HOT && CALM.includes(kindOf(w)) && !(one && i) && [0, 1].map((n) => (
        <Bit key={`h${i}${n}`} x={(i ? stands[1] : stands[0]) + [-46, 38][n] - 8} y={[176, 182][n]} w={16} h={26} className="pass__heat" style={{ "--i": n * 1.7 + i }}>
          <path d="M4 25C-1 20 8 15.500 4 10.500 1.500 7 5.500 5 5 1M12 25C7 20 16 15.500 12 10.500 9.500 7 13.500 5 13 1" fill="none" stroke={sides[i].light > 0.4 ? "#fffdf2" : "#e9c9e0"} strokeWidth="1.700" strokeLinecap="round" />
        </Bit>
      )))}
    </div>
  );
});

/** Lightning, far behind the hills. */
export const Storm = memo(function Storm({ weathers }) {
  const [a, b] = weathers.map((w) => kindOf(w) === "storm");
  if (!a && !b) return null;
  const x = a && b ? 214 : a ? 92 : 272;
  return (
    <div className="pass" aria-hidden="true">
      <span className="pass__flash" style={{ "--x": `${(x / W) * 100}%` }} />
      <Bit x={x - 11} y={98} w={22} h={62} className="pass__bolt">
        <path d="M13 0 4 22 10 21 3 42 9 41 6 61 20 34 13 35 19 16 12 17 17 0Z" fill="#fff1b8" stroke="#fffbe6" strokeWidth="1" strokeLinejoin="round" />
      </Bit>
    </div>
  );
});

// ---------- the front ----------

const blade = (x, h, lean, w = 3) => `M${r(x - w / 2)} 48Q${r(x + lean * 0.2 - w / 3)} ${r(48 - h * 0.6)} ${r(x + lean)} ${r(48 - h)}Q${r(x + lean * 0.35 + w / 2)} ${r(48 - h * 0.5)} ${r(x + w / 2)} 48Z`;
/** What grows at the very front, in both corners: it gives the picture its depth, and it's the season's. */
export const Corner = memo(function Corner({ side, foot, right = false }) {
  const { light, cast, ground: season } = side;
  const p = brush({ light, cast, season, foot });
  const land = LAND[season];
  const dark = p.g(mixed(land.deep, "#24402f", 0.22).startsWith("rgb") ? land.deep : land.deep);
  const snow = season === "winter";
  const green = p.t(HEDGE[season][1], 0.6);
  const tall = right ? [[4, 22, -4], [10, 31, 3], [17, 25, -5], [25, 20, 5], [33, 15, -3], [42, 11, 5], [52, 7, 3]] : [[2, 30, 5], [9, 24, -4], [16, 33, 6], [24, 19, -3], [31, 22, 7], [40, 13, 4], [49, 9, 6]];
  return (
    <Bit x={right ? W - 70 : 0} y={H - 48} w={70} h={48} className={`pass__corner${right ? " pass__corner--right" : ""}`}>
      <g transform={right ? "translate(70 0) scale(-1 1)" : undefined}>
        {snow ? (
          <>
            <path d="M12 44C10 32 16 24 24 17M17 30C12 27 9 24 8 19M16 34C22 31 26 30 31 31" fill="none" stroke={p.t("#6b4a3e")} strokeWidth="1.900" strokeLinecap="round" />
            {[[24, 16], [8, 18], [31, 31], [15, 25], [20, 29]].map(([x, y], i) => <path key={i} d={`M${x} ${y}c-3-1.500-4.500-5-2-8 1.500 1.600 2.700 1.200 3.500-.5 1.600 1.200 2 2.800 1 4.200 2 .3 2.200 2.600.4 3.500-1 .8-2 1-2.900.8Z`} fill={p.t("#4d7c68")} stroke={p.t("#2f5546", 0.6)} strokeWidth=".8" transform={`rotate(${[20, -30, 74, -12, 48][i]} ${x} ${y})`} />)}
            <path d="M18 22h.01M22.500 24h.01M12.500 30h.01" stroke={p.t("#d6304f")} strokeWidth="4.600" strokeLinecap="round" />
            <path d="M-4 50V38C4 30 14 33 20 38 28 34 38 37 42 42 50 41 56 45 60 50Z" fill={p.t("#ffffff", 0.4)} />
            <path d="M2 46C8 41 16 41 22 45M30 46C35 42.500 42 43.500 47 47" fill="none" stroke={p.t("#c9d9e6", 0.5)} strokeWidth="1.600" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d={tall.map(([x, h, lean]) => blade(x, h, lean, 3.4)).join("")} fill={dark} />
            <path d={tall.map(([x, h, lean], i) => blade(x + 3.5, h * 0.66, lean * (i % 2 ? 1.4 : -0.8), 2.8)).join("")} fill={p.g(land.lawn)} />
            {season === "spring" && [[12, 20, "#e8455f"], [24, 27, "#f7c948"], [2, 28, "#f7c948"], [36, 34, "#e8455f"]].slice(0, right ? 3 : 4).map(([x, y, colour], i) => (
              <g key={i}>
                <path d={`M${x} 48C${x - 1} ${(y + 48) / 2} ${x} ${y + 8} ${x} ${y + 4}`} fill="none" stroke={green} strokeWidth="1.900" strokeLinecap="round" />
                <path d={`M${x - 5} ${y - 6}l2.800 2.600 2.200-4 2.200 4 2.800-2.600C${x + 6.300} ${y + 2} ${x + 3.500} ${y + 5} ${x} ${y + 5}S${x - 6.300} ${y + 2} ${x - 5} ${y - 6}Z`} fill={p.t(right ? ["#b79ae0", "#e8455f", "#f7c948"][i] : colour)} stroke={p.t("#8f2a40", 0.6)} strokeWidth=".9" strokeLinejoin="round" />
              </g>
            ))}
            {season === "summer" && (right ? [[8, 14], [19, 22], [31, 30]] : [[14, 18], [27, 27], [3, 26], [40, 36]]).map(([x, y], i) => (
              <g key={i}>
                <path d={`M${x} 48C${x + 1} ${(y + 48) / 2} ${x} ${y + 6} ${x} ${y + 3}`} fill="none" stroke={green} strokeWidth="1.700" strokeLinecap="round" />
                {right ? <path d={`M${x} ${y - 5}h.01M${x - 1.700} ${y - 2}h.01M${x + 1.700} ${y - 1.500}h.01M${x - 1.500} ${y + 1.500}h.01M${x + 1.500} ${y + 2.200}h.01M${x} ${y + 5}h.01`} stroke={p.t("#9a7fd0")} strokeWidth="4.200" strokeLinecap="round" /> : (
                  <>
                    <path d={[0, 1, 2, 3, 4, 5, 6].map((n) => { const a = (n / 7) * Math.PI * 2 + i; return `M${r(x + Math.cos(a) * 2.600)} ${r(y + Math.sin(a) * 2.400)}L${r(x + Math.cos(a) * 5)} ${r(y + Math.sin(a) * 4.500)}`; }).join("")} stroke={p.t("#fffdf6")} strokeWidth="3.200" strokeLinecap="round" />
                    <circle cx={x} cy={y} r="2.500" fill={p.t("#f7bf3e")} />
                  </>
                )}
              </g>
            ))}
            {season === "autumn" && (right ? (
              <>
                <path d="M16 48C15 42 15.500 38 16 34H21C21.500 38 22 42 21 48Z" fill={p.t("#fff1dc")} stroke={p.t("#8c5a55", 0.6)} strokeWidth=".9" />
                <path d="M7 35C8 26 13 23 18.500 23S29 26 30 35C24 38 13 38 7 35Z" fill={p.t("#d2452f")} stroke={p.t("#7d1a25", 0.6)} strokeWidth="1" strokeLinejoin="round" />
                <path d="M13 31h.01M19 27.500h.01M24.500 31.500h.01" stroke={p.t("#fff6e8")} strokeWidth="3.300" strokeLinecap="round" />
                <path d="M31 48C30.500 45 31 43 31 41.500h2.800C34 43 34.400 45 34 48Z" fill={p.t("#fff1dc")} />
                <path d="M26.500 42C27 37.500 30 36 32.500 36S38 37.500 38.500 42C35.500 43.500 29.500 43.500 26.500 42Z" fill={p.t("#d2452f")} stroke={p.t("#7d1a25", 0.6)} strokeWidth=".9" />
              </>
            ) : [[12, 20], [28, 29], [2, 30]].map(([x, y], i) => (
              <g key={i}>
                <path d={`M${x} 48C${x - 2} ${(y + 48) / 2} ${x} ${y + 6} ${x + 2} ${y}`} fill="none" stroke={p.t("#8a5a34")} strokeWidth="1.500" strokeLinecap="round" />
                <path d={[0, 1, 2, 3].map((n) => { const k = n / 3; const [ax, ay] = [x + 2 - k * 2.500, y + k * 15]; const l = 3 + k * 4; return `M${r(ax)} ${r(ay)}q${r(-l * 0.7)} ${r(-l * 0.2)} ${r(-l)} ${r(-l * 0.8)}M${r(ax)} ${r(ay)}q${r(l * 0.7)} ${r(-l * 0.2)} ${r(l)} ${r(-l * 0.8)}`; }).join("")} fill="none" stroke={p.t(["#d3702f", "#b9542c", "#e0953e"][i])} strokeWidth="2.700" strokeLinecap="round" />
              </g>
            )))}
            {season === "bare" && (right ? [[12, 20], [23, 27], [4, 28]] : [[15, 16], [28, 26], [5, 25]]).map(([x, y], i) => (
              <g key={i}>
                <path d={`M${x} 48C${x - 1} ${(y + 48) / 2} ${x + 1} ${y + 6} ${x} ${y}`} fill="none" stroke={p.t("#8a6a48")} strokeWidth="1.400" strokeLinecap="round" />
                <path d={`M${x} ${y - 4}C${x + 3.600} ${y - 3} ${x + 3.600} ${y + 4} ${x} ${y + 6} ${x - 3.600} ${y + 4} ${x - 3.600} ${y - 3} ${x} ${y - 4}Z`} fill={p.t("#c49a68")} stroke={p.t("#7d5a3a", 0.6)} strokeWidth=".9" />
                <path d={`M${x - 1.600} ${y}h3.200M${x - 1.400} ${y + 2.500}h2.800`} stroke={p.t("#8a6a48")} strokeWidth=".9" strokeLinecap="round" />
              </g>
            ))}
          </>
        )}
      </g>
    </Bit>
  );
});
export { LEAVES };
