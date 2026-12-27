// The sky over one of them and what's in the air (round 4, the distance card): the sun or the moon where it really stands,
// stars that come out one by one, clouds, rain, snow, fog, wind. The hour leads and the weather only lies over it. What
// moves is a small drawing of its own, moved as a whole, so nothing large is ever drawn again for it.
import { memo } from "react";
import { HOT } from "../../../lib/weather.js";
import { GRASS, r } from "./road.jsx";
import { moonPath, tone, under } from "./sky.js";
import { H, W } from "./sides.jsx";
import "./air.css";

/** A small drawing that lies in the scene by itself: `x`, `y`, `w`, `h` in the scene's units. */
export const Bit = ({ x, y, w, h, box = `0 0 ${w} ${h}`, className = "", style, children }) => (
  <svg className={`air ${className}`.trim()} viewBox={box} style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%`, ...style }} aria-hidden="true" focusable="false">
    {children}
  </svg>
);

/** How high over the land something stands that is `height` degrees up. */
const upTo = (height) => 158 - (height > 0 ? 67 * Math.sin((Math.min(90, height) * Math.PI) / 180) ** 0.6 : height * 4);
const LEFT = 26;
const WIDE = 112;
/** Where it stands over its side (or over all of it); the south looks north, so there it goes from right to left. */
const across = (way, south, right, whole = false) => (whole ? 42 : right ? W / 2 + 47 : LEFT) + (south ? 1 - way : way) * (whole ? 286 : WIDE);

// Clear of the words in the upper corner. In the order they come out.
const STARS = [[112, 78, 1.6], [160, 18, 1.3], [24, 84, 1.4], [150, 58, 1.2], [58, 98, 1], [168, 92, 1.1], [18, 116, 1], [132, 112, 1.2], [84, 84, 0.9], [170, 40, 0.9], [44, 124, 0.9], [98, 120, 1], [152, 128, 0.8], [38, 74, 0.8], [70, 132, 0.8], [118, 96, 0.8], [146, 84, 0.8], [6, 98, 0.8]];
/** How bright the `i`-th star is at that height of the sun: one after the other, from a little after sunset on. */
const shining = (height, i) => Math.min(1, Math.max(0, (-height - 4 - i * 0.55) / 1.4));
const place = (x, right) => (right ? W - x : x);

/**
 * The still part of a sky: its colours, the glow round a low sun, the way the sun goes today, the stars, sun and moon.
 * `whole`: one sky over the whole scene (their road), else a half (`right`: the partner's).
 */
export const Heaven = memo(function Heaven({ id, sky, right = false, whole = false }) {
  const { sun, moon, phase, cover, height } = sky;
  const low = Math.max(0, 1 - Math.abs(height - 1) / 11);
  const [x, y] = [across(sky.way, sky.south, right, whole), upTo(height)];
  const moonOut = moon.up && phase > 0.04 && phase < 0.96;
  const night = height < -4;
  const veil = 1 - cover * (sun.up ? 0.5 : 0.62);
  const visible = Math.round(STARS.length * (cover > 0.5 ? 0.22 : moonOut && night ? 0.72 : 1));
  const size = 12 + low * 2.5;
  return (
    <div className="apart__heaven" data-side={whole ? undefined : right ? "theirs" : "mine"} style={{ background: `linear-gradient(${sky.top}, ${sky.middle} 46%, ${sky.foot} 76%)` }}>
      <svg className="apart__art" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id={`${id}-glow`}>
            <stop offset="0" stopColor={sky.evening > 0.5 ? "#ffd08a" : "#ffe3b8"} stopOpacity=".95" />
            <stop offset=".35" stopColor={sky.evening > 0.5 ? "#ff9d63" : "#ffc2a6"} stopOpacity=".55" />
            <stop offset="1" stopColor={sky.evening > 0.5 ? "#ff7d5e" : "#ffb0a0"} stopOpacity="0" />
          </radialGradient>
        </defs>
        {low > 0.02 && <ellipse cx={r(x)} cy={r(Math.min(166, y + 6))} rx="104" ry="58" fill={`url(#${id}-glow)`} opacity={r(low * (1 - cover * 0.6) * 10) / 10} />}
        {sky.path && (
          <path d={sky.path.map(([w, h], i) => `${i ? "L" : "M"}${r(across(w, sky.south, right, whole))} ${r(upTo(h))}`).join("")} fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeDasharray=".1 6.4" opacity={r((0.62 - cover * 0.3) * 10) / 10} />
        )}
        {height < -4 &&
          (whole ? [false, true] : [right]).map((side) =>
            STARS.slice(0, visible).map(([sx, sy, size], i) => {
              // (Over a whole scene the words lie along the top.)
              const shine = whole && sy < 70 && (!side || sx > 60) ? 0 : shining(height, i);
              return shine > 0.03 && <circle key={`${side}${i}`} cx={place(sx, side) + (side && whole ? 9 : 0)} cy={sy + (side && whole ? 6 : 0)} r={size} fill="#fff" opacity={r(shine * 9) / 10} />;
            }),
          )}
        {moonOut && (
          <g transform={`translate(${r(across(moon.way, sky.south, right, whole))} ${r(upTo(moon.height))})${sky.south ? " scale(-1 1)" : ""}`} opacity={r((night ? 1 : 0.46) * veil * 100) / 100}>
            {night && <circle r="23" fill="#fff6d8" opacity=".1" />}
            {night && <circle r="17.500" fill="#fff6d8" opacity=".12" />}
            {night && <circle r="12" fill="#56608f" opacity=".6" />}
            <path d={moonPath(phase, night ? 12 : 9)} fill={night ? "#fff3d0" : "#fff"} />
            {night && phase > 0.3 && phase < 0.7 && <path d="M-4-4.500h.01M3.500 3.500h.01M5-4h.01M-2 5.500h.01" stroke="#ecd9a8" strokeWidth="3.4" strokeLinecap="round" />}
          </g>
        )}
        {height > -3.5 && (
          <g transform={`translate(${r(x)} ${r(y)})`} opacity={r(veil * 100) / 100}>
            <circle r={size + 9} fill="#fff6d2" opacity=".3" />
            <circle r={size + 4} fill="#fff3c4" opacity=".45" />
            <circle r={size} fill={cover > 0.5 ? "#fff3cf" : height < 2.5 ? "#ff8b4e" : height < 9 ? "#ffb04f" : "#ffd257"} />
            {cover <= 0.5 && <path d={`M${r(-size * 0.55)} ${r(-size * 0.5)}a${r(size * 0.75)} ${r(size * 0.75)} 0 0 1 ${r(size * 0.42)} ${r(-size * 0.22)}`} fill="none" stroke="#fff7dc" strokeWidth="1.9" strokeLinecap="round" />}
          </g>
        )}
      </svg>
    </div>
  );
});

const CLOUDS = [
  { w: 74, h: 34, d: "M13 31C3 31 0 20 8 16 7 8 17 4 23 9 27 0 43-1 47 8 55 4 64 9 63 17 74 18 74 31 63 31Z", under: "M9 27C18 31 28 28 36 29S58 30 67 26" },
  { w: 52, h: 26, d: "M9 24C1 24 0 14 7 13 8 5 18 3 22 8 28 2 40 4 41 12 51 11 53 24 43 24Z", under: "M8 21C17 23 26 21 45 21" },
];
/** Where clouds hang on a side, by how many there are: [which, x, y, how large]. */
const HANG = { 1: [[1, 98, 74, 0.9]], 2: [[1, 104, 72, 0.95], [0, 6, 92, 0.82]], 3: [[0, 92, 66, 1.12], [0, -14, 78, 1.18], [1, 60, 92, 1.1]], 4: [[0, 88, 62, 1.24], [0, -16, 70, 1.34], [0, 48, 84, 1.05], [1, 128, 92, 1.1]] };
const MANY = { clear: 0, partly: 2, cloud: 3, fog: 1, drizzle: 3, rain: 4, storm: 4, snow: 3, sleet: 4 };
const mixOf = (cover) => (cover > 0.95 ? "#aab4c4" : cover > 0.85 ? "#bcc6d2" : cover > 0.6 ? "#d9e0e8" : "#ffffff");

/** A tile of drops or flakes, twice, one over the other: it slides down by one of them and begins again. */
const FALLS = {
  drizzle: { n: 13, ms: 1500, draw: (x, y) => `M${x} ${y}l-.6 5`, width: 1.3 },
  rain: { n: 17, ms: 1000, draw: (x, y, i) => `M${x} ${y}l-1 ${i % 3 ? 10 : 7}`, width: 1.6 },
  storm: { n: 22, ms: 820, draw: (x, y, i) => `M${x} ${y}l-1.400 ${i % 3 ? 13 : 9}`, width: 1.7 },
};
const spread = (i, n) => [r(((i * 0.618034 + 0.09) % 1) * 172 + 4), r(((i + 0.5) / n) * H)];
function Falling({ kind, light, right }) {
  const flip = right ? { transform: "translate(185 0) scale(-1 1)" } : {};
  const tiles = (draw) => [0, H].map((from) => <g key={from} transform={`translate(0 ${from})`}>{draw}</g>);
  if (kind === "snow" || kind === "sleet") {
    const flakes = (n, size, off) => <path d={Array.from({ length: n }, (_, i) => { const [x, y] = spread(i + off, n + off); return `M${x} ${y}h.01`; }).join("")} fill="none" stroke="#fff" strokeWidth={size} strokeLinecap="round" />;
    return (
      <>
        <svg className="air air__fall" viewBox={`0 0 185 ${H * 2}`} style={{ animationDuration: "15s", opacity: 0.75 }} aria-hidden="true">
          <g {...flip}>{tiles(flakes(11, 2.4, 0))}</g>
        </svg>
        <svg className="air air__fall" viewBox={`0 0 185 ${H * 2}`} style={{ animationDuration: "9.5s", opacity: 0.95 }} aria-hidden="true">
          <g {...flip}>{tiles(flakes(9, 4, 3))}</g>
        </svg>
        {kind === "sleet" && <Falling kind="drizzle" light={light} right={right} />}
      </>
    );
  }
  const { n, ms, draw, width } = FALLS[kind];
  const d = Array.from({ length: n }, (_, i) => draw(...spread(i, n), i)).join("");
  return (
    <svg className="air air__fall" viewBox={`0 0 185 ${H * 2}`} style={{ animationDuration: `${ms}ms`, opacity: light > 0.5 ? 0.72 : 0.5 }} aria-hidden="true">
      <g {...flip} fill="none" stroke={light > 0.5 ? "#ffffff" : "#b9cdf2"} strokeWidth={width} strokeLinecap="round">
        {tiles(<path d={d} />)}
      </g>
    </svg>
  );
}

/**
 * What's in the air over one of them. `sky`: skyOf's; `weather`: { sky, wind } or null; `ground`: the season on the ground;
 * `hour`: theirs. `front`: what falls in front of the two of them; without it, what hangs behind them.
 */
export const Air = memo(function Air({ sky, weather, ground, hour, right = false, front = false, chimney = null }) {
  const kind = weather?.sky ?? null;
  const wind = weather?.wind ?? 0;
  const { light, height } = sky;
  const dark = light < 0.3;
  const calmAir = !kind || kind === "clear" || kind === "partly" || kind === "cloud";
  const put = putOn(right);
  if (front) {
    const summer = ground === "summer";
    return (
      <div className="apart__air" data-side={right ? "theirs" : "mine"} data-front="" aria-hidden="true">
        {FALLS[kind] || kind === "snow" || kind === "sleet" ? (
          <span className="air__lean" style={{ transform: `rotate(${(right ? -1 : 1) * 0 + wind * 4 + (FALLS[kind] ? 3 : 0)}deg)` }}>
            <Falling kind={kind} light={light} right={right} />
          </span>
        ) : null}

        {weather?.temp >= HOT && calmAir && [[24, 170], [88, 182], [134, 166]].map(([at, y], i) => (
          <Bit key={`h${i}`} {...put(at, y, 16, 30, { className: "air__heat", style: { "--i": i + (right ? 0.500 : 0) } })}>
            <path d="M4 29C-1 23 8 18 4 12 1 7 6 5 5 1M12 29C7 23 16 18 12 12 9 7 14 5 13 1" fill="none" stroke={light > 0.4 ? "#fffdf2" : "#e9c9e0"} strokeWidth="1.900" strokeLinecap="round" />
          </Bit>
        ))}
        {calmAir && ground === "autumn" && [0, 1, wind > 1 ? 2 : null].map((i) => i != null && <Leaf key={i} i={i} put={put} colour={tone(i % 2 ? "#e0863a" : "#d25a3a", light)} />)}
        {calmAir && ground === "spring" && !dark && [0, 1].map((i) => <Leaf key={i} i={i} put={put} colour={i % 2 ? "#f9c3cf" : "#ffffff"} />)}
        {wind > 1 && ground !== "autumn" && [0, wind > 2 ? 1 : null].map((i) => i != null && <Leaf key={i} i={i + 3} put={put} blown colour={tone(GRASS[ground], Math.max(light, 0.5))} />)}
        {summer && dark && calmAir && (hour >= 19 || hour < 2.500) && [[34, 170], [92, 188], [128, 160], [66, 206]].map(([at, y], i) => (
          <Bit key={i} {...put(at, y, 10, 10, { className: "air__firefly", style: { "--i": i + (right ? 2.300 : 0) } })}>
            <circle cx="5" cy="5" r="4.600" fill="#ffe98a" opacity=".3" />
            <circle cx="5" cy="5" r="1.700" fill="#fff6b8" />
          </Bit>
        ))}
        {(summer || ground === "spring") && !dark && light > 0.9 && calmAir && wind < 3 && (
          <Bit {...put(96, 178, 14, 12, { className: "air__butterfly" })}>
            <g className="air__wings">
              <path d="M7 6C2-1-1 3 2 6-1 9 3 12 7 7 11 12 15 9 12 6 15 3 12-1 7 6Z" fill={right ? "#b79ae0" : "#f59ab0"} stroke="#46152a" strokeWidth=".9" />
            </g>
          </Bit>
        )}
      </div>
    );
  }
  const clouds = HANG[kind ? MANY[kind] : 1] ?? [];
  const fill = under(tone(mixOf(sky.cover), light, 0.76), sky.cast);
  const shade = under(tone(sky.cover > 0.6 ? "#a9b5c4" : "#dbe6f0", light, 0.76), sky.cast);
  return (
    <div className="apart__air" data-side={right ? "theirs" : "mine"} aria-hidden="true">
      {height < -7 && sky.cover < 0.5 && [[112, 78], [24, 84], [58, 98]].map(([at, y], i) => (
        <Bit key={i} {...put(at - 5, y - 5, 10, 10, { className: "air__twinkle", style: { "--i": i + (right ? 1.700 : 0) } })}>
          <path d="M5 0C5.300 3.600 6.400 4.700 10 5 6.400 5.300 5.300 6.400 5 10 4.700 6.400 3.600 5.300 0 5 3.600 4.700 4.700 3.600 5 0Z" fill="#fff" />
        </Bit>
      ))}
      {height < -12 && sky.cover < 0.5 && (
        <Bit {...put(142, 68, 30, 16, { className: "air__falling", style: { "--i": right ? 1 : 0 } })}>
          <path d="M29 1 3 14" stroke="#fff" strokeWidth="1.700" strokeLinecap="round" />
        </Bit>
      )}
      {clouds.map(([which, at, y, s], i) => {
        const one = CLOUDS[which];
        return (
          <Bit key={`${which}${i}`} {...put(at, y, one.w * s, one.h * s, { className: "air__cloud", style: { "--i": i + (right ? 0.500 : 0), "--fast": `${[46, 38, 26, 18][wind]}s`, opacity: r((kind ? 0.72 + sky.cover * 0.26 : 0.4 + light * 0.45) * 100) / 100 } })} box={`0 0 ${one.w} ${one.h}`}>
            <path d={one.d} fill={fill} />
            <path d={one.under} fill="none" stroke={shade} strokeWidth="2.400" strokeLinecap="round" />
          </Bit>
        );
      })}

      {kind === "storm" && (
        <>
          <span className="air__flash" />
          <Bit {...put(104, 98, 18, 34, { className: "air__bolt" })}>
            <path d="M11 0 2 17H8L5 34 17 12H10L14 0Z" fill="#ffe9a0" stroke="#fff8dc" strokeWidth="1.200" strokeLinejoin="round" />
          </Bit>
        </>
      )}
      {sky.sun.rising && height > -3 && height < 26 && !["rain", "storm", "sleet", "snow"].includes(kind) && (
        <Bit {...put(-4, 96, 46, 22, { className: "air__birds", style: { "--i": right ? 1 : 0 } })}>
          <path d="M2 8q3.500-4.600 7 0q3.500-4.600 7 0M20 15q3-4 6 0q3-4 6 0M31 5q2.600-3.400 5.200 0q2.600-3.400 5.200 0" fill="none" stroke={tone("#46152a", Math.max(0.4, light), 0.3)} strokeWidth="1.600" strokeLinecap="round" opacity=".7" />
        </Bit>
      )}
      {wind > 1 && [0, wind > 2 ? 1 : null].map((i) => i != null && (
        <Bit key={`w${i}`} {...put(20 + i * 60, 112 + i * 34, 60, 16, { className: "air__gust", style: { "--i": i * 1.700 + (right ? 0.900 : 0) } })}>
          <path d="M2 11C16 7 30 13 44 9 53 6 52 0 47 2 44 3.500 46 7 49 6.500" fill="none" stroke="#fff" strokeWidth="1.700" strokeLinecap="round" opacity={light > 0.4 ? 0.8 : 0.5} />
        </Bit>
      ))}
      {chimney && (
        <Bit {...put(chimney[0] - 9, chimney[1] - 24, 18, 26, { className: "air__smoke", style: { "--wind": wind } })}>
          <circle cx="9" cy="20" r="4.400" fill={light > 0.4 ? "#fff" : "#a6aed0"} />
        </Bit>
      )}
    </div>
  );
});

/** Where something lies on one half of the scene; the right half is the left one's mirror. */
const putOn = (right) => (at, y, w, h, rest) => ({ x: 0, y: 0, w, h, ...rest, style: { left: `${((right ? 185 - at - w : at) / 185) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / 185) * 100}%`, height: `${(h / H) * 100}%`, ...rest?.style } });

/** Fog that lies over the land and behind the two of them; `front`: the bank at their feet. */
export const Mist = memo(function Mist({ light, right = false, front = false }) {
  return (
    <div className="apart__air" data-side={right ? "theirs" : "mine"} data-near={front || undefined} aria-hidden="true">
      <Fog bands={front ? [[-60, 190, 250, 56, 0.8]] : [[-50, 104, 210, 60, 0.7], [-10, 140, 214, 60, 0.85]]} put={putOn(right)} light={light} />
    </div>
  );
});

/** Banks of fog: thick in the middle, nothing at their edges. */
const Fog = ({ bands, put, light }) =>
  bands.map(([at, y, w, h, o], i) => (
    <span key={i} className="air air__fog" style={{ ...put(at, y, w, h).style, "--i": i + at / 50, opacity: o, "--fog": light > 0.8 ? "255 255 255" : light > 0.45 ? "226 220 232" : light > 0.2 ? "160 160 196" : "118 128 172" }} />
  ));

const Leaf = ({ i, put, colour, blown = false }) => (
  <Bit {...put([24, 104, 60, 6, 70][i % 5], blown ? 120 + (i % 2) * 40 : -12, 12, 12, { className: blown ? "air__blown" : "air__leaf", style: { "--i": i } })}>
    <path d="M6 1C10 2.500 11 7 6 11 1 7 2 2.500 6 1Z" fill={colour} />
    <path d="M6 3v7" stroke="#46152a" strokeWidth=".7" opacity=".35" />
  </Bit>
);

/** A small boat that goes back and forth on the water between them. */
export const Boat = memo(function Boat({ light, cast }) {
  const t = (hex) => under(tone(hex, light), cast);
  return (
    <Bit x={132} y={176} w={26} h={26} className="air__boat">
      <path d="M12.500 2v16" stroke={t("#46152a")} strokeWidth="1.500" strokeLinecap="round" />
      <path d="M14 3C21 6 23 11 23 16H14Z" fill={t("#fff8ee")} stroke={t("#46152a")} strokeWidth="1.300" strokeLinejoin="round" />
      <path d="M11 6C7 9 5 12 4 16H11Z" fill={t("#d6304f")} stroke={t("#46152a")} strokeWidth="1.300" strokeLinejoin="round" />
      <path d="M2 18.500H24C22.500 23 20 24 17 24H9C6 24 3.500 23 2 18.500Z" fill={t("#c98f5c")} stroke={t("#46152a")} strokeWidth="1.500" strokeLinejoin="round" />
    </Bit>
  );
});
