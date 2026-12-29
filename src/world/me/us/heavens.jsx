// The sky over the two of them (round 5, the distance card): one picture from this person's edge to the partner's. Its colours
// are worked out for every column (sky.js, skiesAcross), so a day melts into a night through a real dusk; every star
// shines by how dark it is right there. The sun and the moon are drawings of their own that go along their way.
import { memo, useLayoutEffect, useMemo, useRef } from "react";
import { still as calm } from "../../../shared/edit/motion.js";
import Fade from "./Fade.jsx";
import { r } from "./road.jsx";
import { columnAt, moonPath, rowOf, veiled } from "./sky.js";
import "./heavens.css";

export const W = 370;
export const H = 240;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => ((t) => t * t * (3 - 2 * t))(clamp(v));

const WIDE = 96; // the sky is painted this small and drawn large: it's all soft
const TALL = 62;
const LAND = 0.74; // (of the scene's height: the sky's foot)
/** Always the same little noise: without it a night sky shows its steps. */
const GRAIN = Array.from({ length: 997 }, (_, i) => ((Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1) * 0.5);

function paint(canvas, across) {
  const pen = canvas.getContext("2d");
  if (!pen) return;
  const picture = pen.createImageData(WIDE, TALL);
  const [a, b] = across.words;
  const same = a.ink === b.ink;
  for (let i = 0; i < WIDE; i += 1) {
    const x = i / (WIDE - 1);
    const one = columnAt(across, x);
    // Behind the words a little deeper, or lighter: over the whole width when both write in the same ink.
    const mine = same ? 1 - x : 1 - smooth((x - 0.28) / 0.2);
    const yours = same ? x : smooth((x - 0.52) / 0.2);
    for (let j = 0; j < TALL; j += 1) {
      const y = j / (TALL - 1);
      const down = 1 - smooth((y - 0.26) / 0.3);
      let c = rowOf(one.rows, Math.min(1, y / LAND));
      if (down > 0) {
        if (same) c = veiled(c, a.ink, (a.k * mine + b.k * yours) * down);
        else c = veiled(veiled(c, a.ink, a.k * mine * down), b.ink, b.k * yours * down);
      }
      const at = (j * WIDE + i) * 4;
      const grain = GRAIN[(j * 131 + i * 17) % GRAIN.length];
      for (let k = 0; k < 3; k += 1) picture.data[at + k] = c[k] + 0.5 + grain;
      picture.data[at + 3] = 255;
    }
  }
  pen.putImageData(picture, 0, 0);
}

// Over the whole scene, clear of the words along the top. In the order they come out: x, y, how large.
const STARS = [[131, 82, 1.6], [232, 70, 1.5], [322, 88, 1.4], [44, 88, 1.4], [186, 24, 1.3], [58, 30, 1.2], [318, 26, 1.3], [96, 48, 0.9], [274, 54, 0.9], [24, 52, 0.8], [346, 48, 0.8], [160, 104, 1], [276, 104, 1.2], [18, 74, 1], [352, 106, 1.1], [92, 72, 1.1], [205, 88, 0.9], [300, 74, 0.9], [68, 108, 0.9], [252, 86, 0.8], [174, 60, 0.9], [112, 98, 0.8], [338, 70, 0.8], [28, 112, 0.8], [216, 112, 0.8], [148, 68, 0.8], [290, 122, 0.8], [84, 90, 0.7], [240, 124, 0.7], [6, 98, 0.8], [364, 78, 0.7], [196, 42, 0.8], [178, 8, 0.8], [124, 118, 0.7], [310, 110, 0.7], [54, 72, 0.7]];
/** How bright the `i`-th star is where the sun is that high: one after the other, from a little after sunset on. */
const shining = (height, i) => clamp((-height - 4 - i * 0.34) / 1.6);

/** Whether a star would stand among the words. */
const written = (x, y, together) => (together ? x > 112 && x < 258 && y < 76 : (x < 118 || x > 252) && y < 76);

const Picture = memo(function Picture({ across, moons, together }) {
  const canvas = useRef(null);
  useLayoutEffect(() => paint(canvas.current, across), [across]);
  return (
    <>
      <canvas ref={canvas} className="heavens__sky" width={WIDE} height={TALL} />
      <svg className="heavens__art" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
        {STARS.map(([x, y, size], i) => {
          const here = columnAt(across, x / W);
          const near = moons.some(([mx, my]) => Math.hypot(mx - x, my - y) < 27);
          const shine = shining(here.h, i) * (1 - smooth((here.cover - 0.15) / 0.6) * 0.92);
          return shine > 0.04 && !near && !written(x, y, together) && <circle key={i} cx={x} cy={y} r={size} fill="#fff" opacity={r(shine * 9.2) / 10} />;
        })}
      </svg>
    </>
  );
});

/** Where the way of a sun or a moon lies: over one half, or over the whole scene when the two of them share it. */
export const spanOf = (one, right) => (one ? [82, 300] : right ? [226, 338] : [32, 144]);
/** How high over the land something stands that is `height` degrees up; `noon`: how high it gets that day. */
export const riseOf = (height, noon) => {
  if (height <= 0) return 163 - height * 3.4;
  const top = 74 * (0.74 + 0.26 * clamp(noon / 58));
  return 163 - top * clamp(Math.sin((height * Math.PI) / 180) / Math.max(0.05, Math.sin((clamp(noon, 2, 90) * Math.PI) / 180))) ** 0.62;
};

/** One of the two, on its way. It goes there along its arc when the hour has moved on, however far. */
function Wanderer({ at, to, shown, className, children }) {
  const node = useRef(null);
  const was = useRef(null);
  const [x, y] = to(at);
  useLayoutEffect(() => {
    const from = was.current;
    was.current = shown ? at : null;
    if (from == null || !shown || calm() || !node.current?.animate) return;
    const gone = Math.abs(from.way - at.way);
    if (gone < 0.0005) return;
    const n = Math.max(2, Math.min(24, Math.ceil(gone * 40)));
    const [w, h] = [node.current.offsetWidth / W, node.current.offsetHeight / H];
    const steps = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; const [px, py] = to({ way: from.way + (at.way - from.way) * t, height: null, from, at, t }); return { transform: `translate(${(px * w).toFixed(2)}px, ${(py * h).toFixed(2)}px)` }; });
    node.current.animate(steps, { duration: gone < 0.05 ? 1500 : 2600, easing: "cubic-bezier(.45, 0, .25, 1)" });
  }, [x, y, shown]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={node} className={`heavens__way ${className}`} data-shown={shown || undefined} style={{ transform: `translate(${((x / W) * 100).toFixed(3)}%, ${((y / H) * 100).toFixed(3)}%)` }}>
      {children}
    </div>
  );
}
const lerp = (a, b, t) => a + (b - a) * t;
/** The place in the scene of something at `at`: { way, height, noon }, also between two of them. */
const placeOn = (span, south) => (at) => {
  const height = at.height ?? lerp(at.from.height, at.at.height, at.t);
  const noon = at.noon ?? lerp(at.from.noon, at.at.noon, at.t);
  // (Between two moments it goes up to its noon and down again, as it does.)
  const arc = at.height == null ? Math.max(height, arcOf(at.way, at.from, at.at, at.t)) : height;
  return [span[0] + (south ? 1 - at.way : at.way) * (span[1] - span[0]), riseOf(arc, noon)];
};
const arcOf = (way, from, at, t) => {
  const noon = lerp(from.noon, at.noon, t);
  const high = noon * Math.sin(Math.PI * way);
  const edge = (one) => one.noon * Math.sin(Math.PI * one.way) - one.height;
  return high - lerp(edge(from), edge(at), t);
};
/** Its way through the day (0 rising, 1 setting), and on under the land on the side where it went down, or will come up. */
const sunWay = ({ sun, way }) => (!sun.rise || !sun.set || sun.up ? way : way > 0.5 ? (way - 1) * 0.6 : 1 + way * 0.6);
export const sunSpot = (side, one, right) => {
  const span = spanOf(one, right);
  return placeOn(span, side.south)({ way: sunWay(side), height: side.sun.height, noon: side.sun.noon });
};
export const moonSpot = (side, one, right) => placeOn(spanOf(one, right), side.south)({ way: side.moon.way, height: side.moon.height, noon: 52 });
export const moonShown = (side) => side.moon.up && side.phase > 0.04 && side.phase < 0.96;

const sunColour = (height, cover) => (cover > 0.5 ? "#fff3cf" : height < 2 ? "#ff854a" : height < 5 ? "#ff9d4c" : height < 9 ? "#ffb552" : "#ffd257");
function Sun({ side, one, right }) {
  const { sun, cover, evening, south } = side;
  const way = sunWay(side);
  const height = sun.height;
  const low = clamp(1 - Math.abs(height - 1) / 11);
  const size = 12 + low * 2.4;
  const veil = 1 - cover * cover * 0.76;
  const to = useMemo(() => placeOn(spanOf(one, right), south), [one, right, south]);
  const id = right ? "theirs" : "mine";
  const [a, b, c] = evening > 0.5 ? ["#ffd593", "#ff9d63", "#ff7d5e"] : ["#ffe9c4", "#ffc2a6", "#ffb0a0"];
  return (
    <Wanderer at={{ way, height, noon: sun.noon }} to={to} shown={height > -7} className="heavens__sun">
      <svg className="heavens__disc" viewBox="-110 -110 220 220" style={{ width: `${(220 / W) * 100}%`, "--veil": r(veil * 100) / 100 }} aria-hidden="true">
        <defs>
          <radialGradient id={`apart-glow-${id}`}>
            <stop offset="0" stopColor={a} stopOpacity=".95" />
            <stop offset=".3" stopColor={b} stopOpacity=".5" />
            <stop offset=".62" stopColor={c} stopOpacity=".17" />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse className="heavens__glow" rx="108" ry="66" fill={`url(#apart-glow-${id})`} style={{ opacity: r(low * (1 - cover * 0.7) * 100) / 100 }} />
        <g className="heavens__face">
          <circle r={size + 9} fill="#fff6d2" opacity={r((0.3 - low * 0.12) * 100) / 100} />
          <circle r={size + 4} fill="#fff3c4" opacity={r((0.45 - low * 0.2) * 100) / 100} />
          <circle className="heavens__ball" r={size} style={{ fill: sunColour(height, cover) }} />
          {cover <= 0.5 && <path d={`M${r(-size * 0.62)} ${r(-size * 0.28)}A${r(size * 0.68)} ${r(size * 0.68)} 0 0 1 ${r(-size * 0.08)} ${r(-size * 0.67)}`} fill="none" stroke="#fff7dc" strokeWidth="1.9" strokeLinecap="round" opacity=".9" />}
        </g>
      </svg>
    </Wanderer>
  );
}
function Moon({ side, one, right }) {
  const { moon, phase, sun, cover, south } = side;
  const night = clamp((-sun.height - 1) / 7);
  const to = useMemo(() => placeOn(spanOf(one, right), south), [one, right, south]);
  const size = 9 + night * 3;
  const veil = (0.42 + night * 0.58) * (1 - cover * 0.6);
  return (
    <Wanderer at={{ way: moon.way, height: moon.height, noon: 52 }} to={to} shown={moonShown(side)} className="heavens__moon">
      <svg className="heavens__disc" viewBox="-30 -30 60 60" style={{ width: `${(60 / W) * 100}%`, "--veil": r(veil * 100) / 100 }} aria-hidden="true">
        <g className="heavens__face" transform={south ? "scale(-1 1)" : undefined}>
          <circle r="27" fill="#fff6d8" opacity={r(night * 7) / 100} />
          <circle r="19" fill="#fff6d8" opacity={r(night * 11) / 100} />
          {night > 0.5 && <circle r={r(size)} fill="#56608f" opacity=".55" />}
          <path d={moonPath(phase, r(size))} fill={night > 0.5 ? "#fff3d0" : "#fff"} />
          {night > 0.5 && phase > 0.28 && phase < 0.72 && <path d="M-4.500-4.200h.01M3.200 4h.01" stroke="#ecd9a8" strokeWidth="4.200" strokeLinecap="round" />}
          {night > 0.5 && phase > 0.28 && phase < 0.72 && <path d="M4.500-4.500h.01M-3.500 5.500h.01M.5-.5h.01" stroke="#ecd9a8" strokeWidth="2.200" strokeLinecap="round" />}
        </g>
      </svg>
    </Wanderer>
  );
}

/** The way the sun goes today, in dots: what's behind it is brighter. */
const Way = memo(function Way({ sides, one }) {
  return (
    <svg className="heavens__art" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      {sides.map((side, i) => {
        if (!side || !side.path) return null;
        const to = placeOn(spanOf(one, i > 0), side.south);
        const dots = Array.from({ length: one ? 33 : 17 }, (_, k, n = one ? 32 : 16) => { const f = k / n; const at = f * 12; const [p, q] = [side.path[Math.floor(at)], side.path[Math.min(12, Math.ceil(at))]]; return [f, ...to({ way: f, height: lerp(p[1], q[1], at % 1), noon: side.sun.noon })]; });
        const put = (list) => list.map(([, x, y]) => `M${r(x)} ${r(y)}h.01`).join("");
        const clear = 1 - side.cover * 0.6;
        return (
          <g key={i} fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round">
            <path d={put(dots.filter(([f]) => f <= side.way))} opacity={r(clear * 7) / 10} />
            <path d={put(dots.filter(([f]) => f > side.way))} opacity={r(clear * 3.6) / 10} />
          </g>
        );
      })}
    </svg>
  );
});

/**
 * `across`: skiesAcross of the two; `sides`: this person's and the partner's skies (skyOf, with way, moon, phase, path);
 * `one`: they share it: one sun, one moon, over the whole scene; `together`: there's one clock in the middle, not one at each side.
 */
export const Heavens = memo(function Heavens({ across, sides, one, together }) {
  const [mine, theirs] = sides;
  const moons = sides.filter((side, i) => moonShown(side) && !(one && i)).map((side) => moonSpot(side, one, side === theirs));
  // (The same picture as long as nobody could see it change.)
  const key = `${one}${together}|${across.columns.filter((_, i) => i % 6 === 0).map((c) => `${c.rows.map((row) => row.map((v) => Math.round(v / 2)).join(",")).join(";")}/${Math.round(c.h)}`).join("|")}|${moons.map((m) => m.map((v) => Math.round(v / 6)).join()).join("|")}|${across.words.map((w) => w.ink + Math.round(w.k * 25)).join()}`;
  const ways = one ? [mine, null] : sides;
  const day = ways.map((side) => (side?.path ? `${Math.round(side.way * 60)}/${Math.round(side.sun.noon)}/${Math.round(side.cover * 4)}` : "")).join("|");
  return (
    <div className="heavens" aria-hidden="true">
      <Fade by={key} ms={1800}>
        <Picture across={across} moons={moons} together={together} />
      </Fade>
      <Fade by={`${one}${day}`} cross ms={1200}>
        <Way sides={ways} one={one} />
      </Fade>
      <Moon side={mine} one={one} />
      {!one && <Moon side={theirs} right />}
      <Sun side={mine} one={one} />
      {!one && <Sun side={theirs} right />}
    </div>
  );
});
