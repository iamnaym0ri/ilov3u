// What a special day does to its stretch of the road (round 6, roadHill.jsx): `moodLand(row, place on the page)` gives what
// stands and hangs around that day, `airOf` what's in its air. Its colours are roadLight.js; the season stays what it was, so a
// valentine's day in february is a snowy one with rose light. The place itself is landmarks.jsx. Everything is laid out for a
// road on the left with the words on the right; `a(x)` turns it over. Four parts, each grows out of the ground by itself:
// `way` (along the road), `out` (its free side, left out when a photo hangs there), `top` (over the words), `foot` (under them).
// Nothing hangs on air: a string runs from pole to pole (`strung`) and is tied there, balloons are tied to a peg in the ground.
import { Bunting, Drift, Stick, sized } from "./country.jsx";
import { BigTree, Bush, Fence, FirTree, Foot, House, Lamp, at, r } from "./road.jsx";
import { HeartTree, Pumpkin, Strewn } from "./roadLand.jsx";
import { Bit, Birds, Cat, Glow, Heart, Smoke, Swing } from "./roadLife.jsx";
import { WIDE, crossing, edgeOf } from "./roadWay.js";
import { between } from "./sky.js";

const dots = (list) => list.map(([x, y]) => `M${r(x)} ${r(y)}h.01`).join("");
/** The green of stems and stalks: lighter in the dark, or their flowers would float there. */
const stalk = (p, day) => between("#86c9a4", p.t(day), p.light);
/** `n` spots on a line that hangs from one end to the other; the ends themselves are left out. */
const hung = (x0, y0, x1, y1, sag, n) => Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 4 * sag * t * (1 - t)]; });
const line = (x0, y0, x1, y1, sag) => `M${r(x0)} ${r(y0)}Q${r((x0 + x1) / 2)} ${r((y0 + y1) / 2 + sag * 2)} ${r(x1)} ${r(y1)}`;
const Pool = ({ p, x, y, s = 24, tint = "", much = 0.7 }) => p.lit > 0.3 && <ellipse cx={r(x)} cy={r(y)} rx={s} ry={r(s * 0.5)} fill={`url(#rd-lamp${tint})`} opacity={r(p.lit * much * 10) / 10} />;

// ---------- things of a feast ----------

const LANTERNS = ["#e8455f", "#f7b545", "#fff0d6", "#b79ae0"];
/** A round paper lantern that hangs from 0 0; `cord`: how much further up it's tied (in a tree). */
const Lantern = ({ p, x, y, s = 1, colour, cord = 0 }) => (
  <g {...at(x, y, s)}>
    {p.lit > 0.3 && <circle cy="10" r="20" fill="url(#rd-lamp)" opacity={r(p.lit * 7) / 10} />}
    <path d={`M0 ${-1 - cord}V4`} {...p.thin} />
    {cord > 0 && <path d={`M0 ${-1 - cord}q-5-4-5.500 1.500M0 ${-1 - cord}q5-4 5.500 1.500M0 ${-1 - cord}h.01`} fill="none" stroke={p.t("#c32344")} strokeWidth="2" strokeLinecap="round" />}
    <path d="M-3 3.500H3L7.500 7C9.500 10 9.500 13 7.500 16L3 19.500H-3L-7.500 16C-9.500 13-9.500 10-7.500 7Z" fill={p.lit > 0.3 ? mixLit(colour) : p.t(colour)} {...p.thin} strokeWidth="1.400" />
    <path d="M-2.500 4C-5 8-5 15-2.500 19M2.500 4C5 8 5 15 2.500 19M-8.700 11.500H8.700" fill="none" stroke={p.ink} strokeWidth=".8" opacity=".5" />
    <path d="M0 19.500V24" stroke={p.t("#c32344")} strokeWidth="1.600" strokeLinecap="round" />
  </g>
);
const LIT = { "#e8455f": "#ff7a6b", "#f7b545": "#ffd06a", "#fff0d6": "#fff1c4", "#b79ae0": "#d9b4f5" };
const mixLit = (colour) => LIT[colour] ?? "#ffd98a";
/** A lantern on a short stick beside the road. */
const Stake = ({ p, x, y, s = 1, i = 0 }) => (
  <g {...at(x, y, s)}>
    <Foot p={p} w={7} />
    <path d="M0 1V-9" {...p.line} strokeWidth="2.600" />
    {p.lit > 0.3 && <circle cy="-15" r="17" fill="url(#rd-lamp)" opacity={r(p.lit * 8) / 10} />}
    <path d="M-5.500-9-6.500-20H6.500L5.500-9Z" fill={p.lit > 0.3 ? "#ffe29a" : p.t(["#fff3dc", "#ffd9a0"][i % 2])} {...p.thin} strokeWidth="1.500" />
    <path d="M-8.500-20C-4-23-2-25 0-26 2-25 4-23 8.500-20Z" fill={p.t("#c32344")} {...p.thin} strokeWidth="1.500" />
    <path d="M0-10.500C-2.500-10.500-2.500-13.500 0-17 2.500-13.500 2.500-10.500 0-10.500Z" fill="#fff8df" stroke="#f0a04a" strokeWidth=".8" />
  </g>
);
const BALLOONS = ["#e8455f", "#f7c04a", "#8fc7e8", "#b79ae0", "#fff3e2"];
/** A few balloons on their strings, tied at 0 0 to a peg in the ground (`post`: there's a post already, only a bow). */
const Balloons = ({ p, x, y, s = 1, hearts = false, n = 3, i = 0, post = false }) => (
  <Bit x={x} y={y} s={s} box={[-26, -64, 52, 66]} className="rd-balloons" style={{ "--rd-d": `${-i * 2.7}s` }}>
    {[[-13, -38], [12, -43], [0, -53]].slice(0, n).map(([bx, by], k) => (
      <g key={bx}>
        <path d={`M0 0Q${bx * 0.2} ${by * 0.4} ${bx} ${by + 10}`} fill="none" {...p.thin} strokeWidth=".9" />
        {hearts ? <Heart x={bx} y={by + 1} s={1.5} fill={p.t(["#e8455f", "#ff9db0", "#c32344"][k])} stroke={p.ink} strokeWidth=".9" /> : <path d={`M${bx} ${by + 11}C${bx - 13} ${by + 3} ${bx - 11} ${by - 12} ${bx} ${by - 12}S${bx + 13} ${by + 3} ${bx} ${by + 11}Z`} fill={p.t(BALLOONS[(k + i) % 5])} {...p.thin} strokeWidth="1.400" />}
        <path d={`M${bx - 5} ${by - 4}C${bx - 5} ${by - 6} ${bx - 4} ${by - 7.5} ${bx - 2.5} ${by - 8}`} fill="none" stroke="#fff" strokeWidth="1.700" strokeLinecap="round" opacity=".8" />
      </g>
    ))}
    {!post && (
      <>
        <ellipse cy="8.500" rx="8" ry="2.200" fill={p.ink} opacity=".18" />
        <path d="M0 8V-1M-3.200-2H3.200" {...p.line} strokeWidth="5.400" />
        <path d="M0 8V-1M-3.200-2H3.200" stroke={p.t("#c08a58")} strokeWidth="2.600" strokeLinecap="round" />
      </>
    )}
    <path d="M0 0C-3-5.500-10-4-8 0-6 3-2 2 0 0 3-5.500 10-4 8 0 6 3 2 2 0 0ZM0 0-3.500 7M0 0 4 6.500" fill={p.t("#e8455f")} {...p.thin} strokeWidth="1.100" />
  </Bit>
);
const Gift = ({ p, x, y, s = 1, colour = "#e8697f", ribbon = "#fff3dc" }) => (
  <g {...at(x, y, s)}>
    <Foot p={p} w={13} />
    <path d="M-10 0V-13H10V0Z" fill={p.t(colour)} {...p.thin} strokeWidth="1.500" />
    <path d="M-12-13V-18H12V-13Z" fill={p.t(colour)} {...p.thin} strokeWidth="1.500" />
    <path d="M-2.200 0V-18H2.200V0Z" fill={p.t(ribbon)} />
    <path d="M0-18C-3-25-11-24-9-19.500-7-17.500-3-17.500 0-18ZM0-18C3-25 11-24 9-19.500 7-17.500 3-17.500 0-18Z" fill={p.t(ribbon)} {...p.thin} />
  </g>
);
const Pole = ({ p, x, y, h, stripes = "#e8697f" }) => (
  <>
    <ellipse cx={x} cy={y + 1.500} rx="9" ry="2.600" fill={p.ink} opacity=".18" />
    <path d={`M${x} ${y}V${y - h}`} {...p.line} strokeWidth="5.600" />
    <path d={`M${x} ${y}V${y - h}`} stroke={p.t("#fff8ee")} strokeWidth="2.800" strokeLinecap="round" />
    {stripes && <path d={`M${x} ${y - 2}V${y - h}`} stroke={p.t(stripes)} strokeWidth="2.800" strokeDasharray="4 5" />}
    <circle cx={x} cy={y - h - 2} r="3" fill={p.t("#f0b84c")} {...p.thin} />
  </>
);
/** Where a cord is tied round something: two turns, the knot and its loose end (`way`: which side that falls to). */
const Knot = ({ p, x, y, way = 1, s = 1 }) => (
  <g {...at(x, y, s)}>
    <path d="M-3.600-1.400 3.600-.6M-3.600 1.200 3.600 1.800" {...p.thin} strokeWidth="1.600" />
    <path d={`M${way * 2.6} .6C${way * 7} 2.500 ${way * 4} 6 ${way * 7.5} 9.500`} fill="none" {...p.thin} strokeWidth="1.300" />
    <circle cx={way * 3} cy=".4" r="1.900" fill={p.ink} />
  </g>
);
/** Small bulbs on a wire, warm or in all colours. */
const Bulbs = ({ p, x0, y0, x1, y1, sag = 7, n = 9, colours = ["#ffd27a"], s = 1 }) => {
  const spots = hung(x0, y0, x1, y1, sag, n);
  return (
    <>
      <path d={line(x0, y0, x1, y1, sag)} fill="none" {...p.thin} strokeWidth="1.100" />
      {p.lit > 0.3 && <path d={dots(spots.map(([x, y]) => [x, y + 3 * s]))} stroke={colours.length > 1 ? "#ffe0b0" : colours[0]} strokeWidth={13 * s} strokeLinecap="round" opacity={r(p.lit * 2.4) / 10} />}
      {colours.map((colour, k) => {
        const mine = spots.filter((_, i) => i % colours.length === k).map(([x, y]) => [x, y + 3 * s]);
        return (
          <g key={colour} strokeLinecap="round">
            <path d={dots(mine)} stroke={p.ink} strokeWidth={6.4 * s} />
            <path d={dots(mine)} stroke={p.lit > 0.3 ? colour : p.t(colour)} strokeWidth={4.4 * s} />
          </g>
        );
      })}
    </>
  );
};
const HEARTS = ["#e8455f", "#fff0ea", "#ff9db0"];
const HEARTS_LIT = ["#ff7d8f", "#ffe9d9", "#ffb0c2"];
const PaperHearts = ({ p, x0, y0, x1, y1, sag = 9, n = 6 }) => (
  <>
    {p.lit > 0.3 && hung(x0, y0, x1, y1, sag, n).map(([x, y], i) => <circle key={i} cx={r(x)} cy={r(y + 7.500)} r="17" fill="url(#rd-lampff9db0)" opacity={r(p.lit * 5) / 10} />)}
    <path d={line(x0, y0, x1, y1, sag)} fill="none" {...p.thin} strokeWidth="1.100" />
    {hung(x0, y0, x1, y1, sag, n).map(([x, y], i) => <Heart key={i} x={x} y={y + 7.5} s={i % 2 ? 0.92 : 1.16} turn={(i % 3) * 7 - 7} fill={p.lit > 0.3 ? HEARTS_LIT[i % 3] : p.t(HEARTS[i % 3])} stroke={p.ink} strokeWidth="1.200" />)}
  </>
);
const Flags = ({ p, x0, y0, x1, y1, sag = 9, n = 9, colours = ["#e8455f", "#f7c04a", "#8fc7e8", "#fff3e2", "#b79ae0"] }) => (
  <>
    {hung(x0, y0, x1, y1, sag, n).map(([x, y], i) => <path key={i} d={`M${r(x - 5.500)} ${r(y - 0.500)}L${r(x + 5.500)} ${r(y - 0.500)} ${r(x)} ${r(y + 11)}Z`} fill={p.t(colours[i % colours.length])} {...p.thin} strokeWidth="1.100" />)}
    <path d={line(x0, y0, x1, y1, sag)} fill="none" {...p.thin} strokeWidth="1.300" />
  </>
);
const BLOOMS = { spring: ["#ff8fa6", "#ffd34f", "#ffffff"], summer: ["#ffffff", "#e8455f", "#ffd34f"], autumn: ["#b79ae0", "#ff9d4a", "#fff0d6"], winter: ["#e8455f", "#ffffff", "#c32344"], bare: ["#ffffff", "#b79ae0", "#e8697f"] };
/** Small flowers on a list of spots, each a little head with a heart of gold; in the snow red berries. */
const Blooms = ({ p, season, spots, colours = BLOOMS[season], s = 1 }) => (
  <g strokeLinecap="round">
    <path d={spots.map(([x, y]) => `M${x} ${y}q-1.500-3 0-6`).join("")} fill="none" stroke={stalk(p, season === "winter" ? "#5f8f7c" : "#4d8f55")} strokeWidth="1.600" />
    {colours.map((colour, k) => {
      const mine = spots.filter((_, i) => i % colours.length === k).map(([x, y]) => [x, y - 6.500]);
      return (
        <g key={colour}>
          <path d={dots(mine)} stroke={p.ink} strokeWidth={6.6 * s} opacity=".85" />
          <path d={dots(mine)} stroke={p.t(colour)} strokeWidth={4.900 * s} />
          <path d={dots(mine)} stroke={p.t(season === "winter" ? "#ffb3bd" : colour === "#ffd34f" ? "#d98a2e" : "#ffcf4d")} strokeWidth={1.700 * s} />
        </g>
      );
    })}
  </g>
);
const FlowerArch = ({ p, x, y, s = 1, season }) => {
  const ring = Array.from({ length: 15 }, (_, i) => { const t = Math.PI * (1 - i / 14); return [Math.cos(t) * 37, -30 - Math.sin(t) * 37, 6.4 + ((i * 7) % 4) * 0.9]; });
  const legs = [[-37, -20, 5.400], [-38, -11, 4.600], [37, -20, 5.400], [38, -11, 4.600]];
  const all = [...ring, ...legs];
  const green = p.t(season === "autumn" ? "#b8903a" : season === "winter" ? "#6f9c86" : "#6fb46a");
  const buds = [["#ff8fa6", 0], ["#fff6ea", 1], ["#ffd34f", 2], ["#e8455f", 3]];
  return (
    <g {...at(x, y, s)}>
      <path d="M-37 2V-30C-37-80 37-80 37-30V2" fill="none" {...p.line} strokeWidth="7" />
      <path d="M-37 2V-30C-37-80 37-80 37-30V2" fill="none" stroke={p.t("#fff6e8")} strokeWidth="4" strokeLinecap="round" />
      {all.map(([x0, y0, w]) => <circle key={`${x0}${y0}`} cx={r(x0)} cy={r(y0)} r={w + 1.300} fill={p.ink} />)}
      {all.map(([x0, y0, w]) => <circle key={`${x0}${y0}`} cx={r(x0)} cy={r(y0)} r={w} fill={green} />)}
      {buds.map(([colour, k]) => <path key={colour} d={dots(all.filter((_, i) => i % 4 === k).map(([x0, y0]) => [x0 * 0.98, y0 - 1]))} stroke={p.ink} strokeWidth="9.400" strokeLinecap="round" />)}
      {buds.map(([colour, k]) => <path key={colour} d={dots(all.filter((_, i) => i % 4 === k).map(([x0, y0]) => [x0 * 0.98, y0 - 1]))} stroke={p.t(colour)} strokeWidth="7" strokeLinecap="round" />)}
      <path d={dots(all.map(([x0, y0]) => [x0 * 0.98, y0 - 1]))} stroke={p.t("#ffcf4d")} strokeWidth="2.200" strokeLinecap="round" />
    </g>
  );
};
const Toast = ({ p, x, y, s = 1 }) => (
  <g {...at(x, y, s)}>
    <Foot p={p} w={17} />
    <Stick p={p} d="M0 1V-16M-10 2C-6-3 6-3 10 2" w={2.4} colour="#6d5a78" />
    <path d="M-21-20H21C23-20 23-16 21-16H-21C-23-16-23-20-21-20Z" fill={p.t("#fffaf0")} {...p.thin} strokeWidth="1.500" />
    <path d="M-17-20V-33C-17-37-14-38-14-42V-47H-9V-42C-9-38-6-37-6-33V-20Z" fill={p.t("#3f7d62")} {...p.thin} strokeWidth="1.500" />
    <path d="M-17-31H-6V-24H-17Z" fill={p.t("#fff3dc")} />
    <path d="M-14.500-47H-8.500V-42.500H-14.500Z" fill={p.t("#f0b84c")} {...p.thin} />
    {[[3, -8], [14, 8]].map(([gx, turn]) => (
      <g key={gx} transform={`translate(${gx} -20) rotate(${turn})`}>
        <path d="M0 0V-9M-3 0H3" {...p.thin} strokeWidth="1.400" />
        <path d="M-3.500-22H3.500L2.500-11C2-8.500-2-8.500-2.500-11Z" fill={p.t("#fff6e0")} {...p.thin} />
        <path d="M-3.200-18H3.200L2.500-11C2-8.500-2-8.500-2.500-11Z" fill={p.lit > 0.3 ? "#ffd98a" : p.t("#ffd98a")} />
      </g>
    ))}
  </g>
);
const Sparkler = ({ p, x, y, s = 1, i = 0 }) => (
  <g {...at(x, y, s)}>
    <path d="M0 2V-13" {...p.thin} strokeWidth="1.600" />
    <circle cy="-15" r="14" fill="url(#rd-lamp)" opacity={p.lit > 0.3 ? 0.9 : 0.5} />
    <path d="M0-15M0-23v-1.500M0-7v1M-8-15h-1.500M8-15h1.500M-5.500-20.500l-1.200-1.200M5.500-20.500l1.200-1.200M-5.500-9.500l-1 1M5.500-9.500l1 1M0-19.500v2M0-12.500v2M-4.500-15h2M2.500-15h2" stroke={p.lit > 0.3 ? "#fff0b8" : p.t(i % 2 ? "#f0a03a" : "#e8697f")} strokeWidth="1.700" strokeLinecap="round" />
    <circle cy="-15" r="2.200" fill="#fffbe8" />
  </g>
);
const Cane = ({ p, x, y, s = 1, flip }) => (
  <g {...at(x, y, s, flip)}>
    <Foot p={p} w={6} />
    <path d="M0 2V-18C0-27 12-27 12-18" fill="none" {...p.line} strokeWidth="7" />
    <path d="M0 2V-18C0-27 12-27 12-18" fill="none" stroke={p.t("#fffaf5")} strokeWidth="4.200" strokeLinecap="round" />
    <path d="M0 0V-18C0-27 12-27 12-18" fill="none" stroke={p.t("#e23a52")} strokeWidth="4.200" strokeDasharray="4 5" />
  </g>
);
/** It only wants to know who's there. */
const Ghost = ({ p, x, y, s = 1, flip }) => (
  <Bit x={x} y={y} s={s} flip={flip} box={[-14, -34, 28, 36]} className="rd-ghost">
    <path d="M-10 0C-12-12-12-30 0-31S12-12 11 0C8 2 6-3 3.500 0 1.500 2-1 2-3 0-5-3-7 2-10 0Z" fill={p.light > 0.5 ? "#ffffff" : "#efe9ff"} {...p.thin} strokeWidth="1.500" />
    <path d="M-3.800-20h.01M3.800-20h.01" stroke={p.ink} strokeWidth="3" strokeLinecap="round" />
    <path d="M-1.500-14.500C-.5-13 .5-13 1.500-14.500" fill="none" {...p.thin} />
    <path d="M-7-15.500h.01M7-15.500h.01" stroke="#ff9db0" strokeWidth="3.600" strokeLinecap="round" />
  </Bit>
);
const CrookedTree = ({ p, x, y, s = 1, flip }) => (
  <g {...at(x, y, s, flip)}>
    <Foot p={p} w={16} />
    <path d="M-9 1C-2-10-10-24-2-38-10-46-20-46-26-58-16-52-10-53-4-49-8-62-4-70-10-82 0-74 2-64 3-52 10-58 16-60 20-72 24-58 16-50 7-41 5-28 9-10 14 1 6-1-2 3-9 1Z" fill={p.t("#6b4a62")} {...p.line} />
    <path d="M-1-20c2-1 3-1 4 0M-2-12c2-1 4-1 6 0" fill="none" stroke={p.t("#4a3046")} strokeWidth="1.700" strokeLinecap="round" />
    <path d="M14-54v7" {...p.thin} />
    <Lantern p={p} x={14} y={-48} s={0.7} colour="#f7b545" />
  </g>
);
const Letterbox = ({ p, x, y, s = 1, snow }) => (
  <g {...at(x, y, s)}>
    <Foot p={p} w={13} />
    <path d="M-3 2V-22H3V2Z" fill={p.t("#c98f5c")} {...p.line} />
    <path d="M-15-22V-36C-15-46 15-46 15-36V-22Z" fill={p.t("#e23a52")} {...p.line} />
    <path d="M-9-33H9V-29.500H-9Z" fill={p.t("#8f1c36")} {...p.thin} />
    <path d="M-11-34-13.500-46 2.500-49 5-34Z" fill={p.t("#fffaf0")} {...p.thin} strokeWidth="1.400" />
    <path d="M-13.300-45.500-4-40.500 2.300-48.700" fill="none" {...p.thin} />
    <path d="M-1-34 3-44 14-39 11-33Z" fill={p.t("#ffd9de")} {...p.thin} strokeWidth="1.400" />
    <Heart x={-4.500} y={-40.500} s={0.5} fill={p.t("#c32344")} />
    <path d="M-15-36C-15-46 15-46 15-36" fill="none" {...p.line} />
    <path d="M15-30H20V-40H25V-35H20" fill={p.t("#f7c04a")} {...p.thin} strokeWidth="1.400" />
    {snow && <path d="M-15-37C-14-41-8-43-14-46M8-42C13-42 15-39 15-36 12-39 10-37 8-39Z" fill={p.t("#fbfdff")} />}
  </g>
);
/** A table for two in the garden, with one rose on it. */
const TableForTwo = ({ p, x, y, s = 1, flip }) => (
  <g {...at(x, y, s, flip)}>
    <Foot p={p} w={40} />
    {[-1, 1].map((k) => (
      <g key={k} transform={`translate(${k * 29} 0) scale(${k} 1)`}>
        <path d="M9-39C14-33 13-24 11-17V0M-9 0V-17H11" fill="none" {...p.line} strokeWidth="4.600" />
        <path d="M9-39C14-33 13-24 11-17V0M-9 0V-17H11" fill="none" stroke={p.t("#fff6ec")} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-11-19H10V-15H-11Z" fill={p.t("#ff9db0")} {...p.thin} strokeWidth="1.500" />
      </g>
    ))}
    <path d="M0 0V-20M-8 1C-5-3 5-3 8 1" fill="none" {...p.line} strokeWidth="4" />
    <path d="M-18-28C-10-30 10-30 18-28L21-13C15-9 11-15 7-12S-1-9-5-12-15-9-21-13Z" fill={p.t("#fffaf2")} {...p.line} />
    <path d="M-12-28-14-12M-4-29-4-12M4-29 5-12M12-28 14-12" stroke={p.t("#f0697d")} strokeWidth="2.200" opacity=".7" />
    <path d="M-18-28C-10-30 10-30 18-28L19.200-22H-19.200Z" fill={p.t("#fffaf2")} {...p.thin} strokeWidth="1.500" />
    <path d="M-15-29V-34H-8V-29C-8-26.500-15-26.500-15-29ZM8-29V-34H15V-29C15-26.500 8-26.500 8-29Z" fill={p.t("#8fc7e8")} {...p.thin} strokeWidth="1.300" />
    <path d="M-2.500-29-3-36H3L2.500-29Z" fill={p.t("#cfe9f5")} {...p.thin} strokeWidth="1.300" />
    <path d="M0-36C0-41 1-43 0-46" fill="none" stroke={p.t("#4f8f5a")} strokeWidth="1.800" strokeLinecap="round" />
    <circle cx="0" cy="-48.500" r="4.600" fill={p.t("#e8455f")} {...p.thin} strokeWidth="1.500" />
    <path d="M-1.800-48.500C-1.500-51 2-50.500 1.500-48.300S-1-46.800-.6-48.800" fill="none" stroke={p.t("#a81b39")} strokeWidth="1" strokeLinecap="round" />
  </g>
);
const Picnic = ({ p, x, y, s = 1 }) => (
  <g {...at(x, y, s)}>
    <path d="M-40 6-26-9H30L42 6Z" fill={p.t("#fff6ec")} {...p.line} />
    <path d="M-34 0H37M-30-5H34M-24 6-13-9M-6 6 1-9M12 6 14-9M28 6 25-9" stroke={p.t("#f0697d")} strokeWidth="3" opacity=".75" />
    <path d="M-40 6-26-9H30L42 6Z" fill="none" {...p.line} />
    <path d="M-20-8C-20-24 4-24 4-8" fill="none" {...p.line} strokeWidth="3.400" />
    <path d="M-20-8C-20-24 4-24 4-8" fill="none" stroke={p.t("#c98f5c")} strokeWidth="1.500" />
    <path d="M-24-10H8L5 3H-21Z" fill={p.t("#dba566")} {...p.thin} strokeWidth="1.600" />
    <path d="M-22-6H6M-21-2H5M-15-10l1 12M-7-10V2M1-10-0 2" fill="none" stroke={p.t("#a9723f")} strokeWidth="1.100" />
    <path d="M-8-10C-12-15-2-18 2-12L4-10Z" fill={p.t("#fff3dc")} {...p.thin} />
    <path d="M14-6h7v5c0 3-7 3-7 0ZM25-3h7v5c0 3-7 3-7 0Z" fill={p.t("#8fc7e8")} {...p.thin} strokeWidth="1.300" />
    <path d="M21-5c3 0 3 3 0 3M32-2c3 0 3 3 0 3" fill="none" {...p.thin} />
  </g>
);
const HeartSign = ({ p, x, y, s = 1, flip }) => (
  <g {...at(x, y, s, flip)}>
    <Foot p={p} w={12} />
    <Stick p={p} d="M0 2V-58" w={4} colour="#b07d4f" />
    <path d="M-20-52H16L25-44 16-36H-20C-22-36-22-52-20-52Z" fill={p.t("#fff3dc")} {...p.line} />
    <path d="M22-31H-14L-22-24.500-14-18H22C24-18 24-31 22-31Z" fill={p.t("#ffe1b0")} {...p.line} />
    <Heart x={-2} y={-43.500} s={0.78} fill={p.t("#d6304f")} />
    <path d="M-8-24.500H15" stroke={p.t("#b98a5e")} strokeWidth="2.200" strokeLinecap="round" strokeDasharray="5 4" />
    <path d="M-5 2C-9-5-12-6-14-7M5 2C8-4 11-5 13-6" fill="none" stroke={p.t("#5a9f55")} strokeWidth="2" strokeLinecap="round" />
  </g>
);
const LanternPond = ({ p, x, y, ice }) => (
  <g {...at(x, y)}>
    <path d="M-52 2C-55-8-28-13-4-12 26-14 54-9 53 1 52 10 20 12-4 11-32 12-51 9-52 2Z" fill={p.t(ice ? "#cfe3f5" : "#79b8dc")} stroke={p.t("#efe0b4")} strokeWidth="3" />
    <path d="M-34-2h12M8 5h16M26-5h10" stroke={p.t("#e8f8ff")} strokeWidth="1.700" strokeLinecap="round" />
  </g>
);
const Afloat = ({ p, x, y, s = 1, i }) => (
  <Bit x={x} y={y} s={s} box={[-16, -24, 32, 36]} className={`rd-float ${i % 2 ? "rd-float--b" : ""}`}>
    {p.lit > 0.3 && <circle cy="-3" r="16" fill="url(#rd-lamp)" opacity=".9" />}
    <path d="M-8 3C-8 6 8 6 8 3L5 1H-5Z" fill={p.t("#e8697f")} {...p.thin} />
    <path d="M-5.500 2V-9H5.500V2Z" fill={p.lit > 0.3 ? ["#ffd98a", "#ffb7a0", "#fff1c4"][i % 3] : p.t(["#ffe6b0", "#ffc9b8", "#fff3dc"][i % 3])} {...p.thin} strokeWidth="1.400" />
    <path d="M0 0C-2 0-2-2.500 0-5.500 2-2.500 2 0 0 0Z" fill="#fffbe6" stroke="#f0a04a" strokeWidth=".7" />
  </Bit>
);
const Bath = ({ p, x, y, s = 1 }) => (
  <g {...at(x, y, s)}>
    <Foot p={p} w={13} />
    <path d="M-10 2H10L5-4V-20H-5V-4Z" fill={p.t("#e6dde8")} {...p.line} />
    <path d="M-20-28H20C18-20 10-18 0-18S-18-20-20-28Z" fill={p.t("#efe8f0")} {...p.line} />
    <path d="M-17-27.500C-10-24.500 10-24.500 17-27.500Z" fill={p.t("#8fcbe6")} {...p.thin} />
  </g>
);
/** Tall flowers of a meadow: blue spires, white umbels, poppies. */
const Meadow = ({ p, x, y, w = 74, seed = 1, season }) => {
  const heads = season === "winter" ? ["#ffffff", "#e8f1fb", "#ffd9de"] : season === "autumn" ? ["#b79ae0", "#ff9d4a", "#ffe6a0"] : ["#8f8fe0", "#ffffff", "#ff6f7f"];
  const all = Array.from({ length: Math.round(w / 6.500) }, (_, i) => [((i * 0.618 + seed * 0.31) % 1) * w - w / 2, ((i * 5 + seed) % 7) * 1.6, 17 + ((i * 11 + seed * 3) % 15), i % 3]).sort((a, b) => a[1] - b[1]);
  return (
    <g {...at(x, y)}>
      <path d={all.map(([fx, fy, up]) => `M${r(fx)} ${r(fy)}q${up > 24 ? 2 : -2} ${-up / 2} 0 ${-up}`).join("")} fill="none" stroke={stalk(p, season === "winter" ? "#8fb3a4" : "#4f9a58")} strokeWidth="1.900" strokeLinecap="round" />
      {all.map(([fx, fy, up, k], i) => k === 0 ? (
        <path key={i} d={`M${r(fx - 2.800)} ${r(fy - up + 9)}C${r(fx - 3.200)} ${r(fy - up)} ${r(fx - 1)} ${r(fy - up - 6)} ${r(fx)} ${r(fy - up - 7)} ${r(fx + 1)} ${r(fy - up - 6)} ${r(fx + 3.200)} ${r(fy - up)} ${r(fx + 2.800)} ${r(fy - up + 9)}Z`} fill={p.t(heads[0])} {...p.thin} strokeWidth="1" />
      ) : k === 1 ? (
        <path key={i} d={`M${r(fx - 6)} ${r(fy - up + 1)}C${r(fx - 6)} ${r(fy - up - 4.500)} ${r(fx + 6)} ${r(fy - up - 4.500)} ${r(fx + 6)} ${r(fy - up + 1)} ${r(fx + 2)} ${r(fy - up + 2.500)} ${r(fx - 2)} ${r(fy - up + 2.500)} ${r(fx - 6)} ${r(fy - up + 1)}Z`} fill={p.t(heads[1])} {...p.thin} strokeWidth="1" />
      ) : (
        <g key={i}><circle cx={r(fx)} cy={r(fy - up)} r="4.600" fill={p.t(heads[2])} {...p.thin} strokeWidth="1" /><circle cx={r(fx)} cy={r(fy - up)} r="1.500" fill={p.t("#46152a")} /></g>
      ))}
    </g>
  );
};
/** A tree in bloom with small lights in it, whatever the season: it's their day. */
const BloomTree = ({ p, x, y, s, flip }) => (
  <g>
    <Pool p={p} x={x} y={y} s={30 * s + 8} much={0.75} />
    <BigTree p={p} season="spring" x={x} y={y} s={s} flip={flip} />
    <g {...at(x, y, s, flip)}>
      {p.lit > 0.3 && <path d={dots([[-26, -56], [-12, -66], [4, -70], [20, -62], [30, -50], [-14, -46], [10, -46], [-30, -42], [24, -38]])} stroke="#ffd27a" strokeWidth="12" strokeLinecap="round" opacity=".32" />}
      <path d={dots([[-26, -56], [-12, -66], [4, -70], [20, -62], [30, -50], [-14, -46], [10, -46], [-30, -42], [24, -38]])} stroke={p.lit > 0.3 ? "#fff0b8" : p.t("#ffd76a")} strokeWidth="3.600" strokeLinecap="round" />
    </g>
  </g>
);
const Pennant = ({ p, x, y, i }) => (
  <g {...at(x, y)}>
    <path d="M0 2V-26" {...p.line} strokeWidth="2.600" />
    <path d="M0-26C6-28 9-22 16-23L12-18 16-13C9-12 6-17 0-14Z" fill={p.t(["#e8455f", "#f7c04a", "#b79ae0"][i % 3])} {...p.thin} strokeWidth="1.300" />
  </g>
);

// ---------- every special day ----------

const TIED = 12; // how high the strings over the words are tied
/** A string over the words of a day: two poles in the ground, tied to both; only what hangs between them sways. */
const strung = (high, p, [x0, x1, foot = 56], stripes, hang) => ({
  ...high,
  art: [x0, x1].map((x, k) => <g key={k}><Pole p={p} x={r(x)} y={foot} h={foot - TIED + 4} stripes={stripes} /><Knot p={p} x={x} y={TIED} way={(k ? -1 : 1) * Math.sign(x0 - x1)} /></g>),
  hang: { y: TIED, art: hang({ p, x0, y0: TIED, x1, y1: TIED }) },
});
const box = (x0, y0, x1, y1) => [Math.min(x0, x1), y0, Math.abs(x1 - x0), y1 - y0];
/**
 * `row`: the place (mood, season, nth, today ...); `g`: { p, h, x, right, points } of its hill. Gives { under, way, out, top,
 * foot }: `under` lies on the ground, the others are { box, art, live }.
 */
export function moodLand(row, { p: pens, h, x, right, points }) {
  const { mood, season, nth } = row;
  const p = sized(pens, 0.84, 1);
  const a = (n) => (right ? WIDE - n : n);
  const y = h / 2;
  const inner = right ? -1 : 1; // the side of the road where the place and its words are
  const all = { p, season };
  const snow = season === "winter";
  const [over, below] = [a(crossing(points, 12)), a(crossing(points, h - 14))]; // where the road comes in, and goes out
  const place = row.size.w;
  // Spots along both sides of the road, none of them in the yard of the place, on the edge, or on its own words.
  const free = ([sx, sy]) => sy > 12 && sy < h - 3 && sx > 4 && sx < WIDE - 4 && !(row.newSeason && a(sx) < 142 && sy < 62); // (the board of a new season stands there)
  const inside = ([sx, sy]) => free([sx, sy]) && (sy < y - place * 0.8 - 2 || sy > y + 34);
  // (Nor in front of what stands on the free side, nor among the things under the words.)
  const clear = ([sx, sy]) => (row.kept?.length || a(sx) > a(x) || sy < y - 58 || sy > y + 36) && !(a(sx) > below + 22 && sy > h - 34);
  // (Not in the stream, and in the inside of a bend not on the road itself.)
  const dry = ([sx, sy]) => (!row.ford || sy > 50) && (!row.brook || sy < h - 48) && points.every(([px, py]) => Math.hypot(px - sx, py - sy) > 19);
  const sides = (off, apart, from = 0, keep = () => true) => [...edgeOf(points, -inner * off, apart, from).filter(free), ...edgeOf(points, inner * off, apart, from + apart / 2).filter(inside)].filter(keep).filter(dry).sort((q, w) => q[1] - w[1]);
  /** Whether a tree of size `s` can stand there: its crown not over the road nor over the page's edge, its foot on this hill. */
  const room = ([sx, sy], s) => (!row.kept?.length || a(sx) > a(x) || sy < y - 62 || sy > y + 108 * s) && sx > 41 * s && sx < WIDE - 41 * s && sy < h - 12 && !(row.newSeason && a(sx) < 142 + 40 * s && sy < 40 + 76 * s) && points.every(([px, py]) => py > sy + 2 || py < sy - 74 * s || Math.abs(px - sx) > 14 + 34 * s);
  const outside = { box: box(a(-8), y - 92, a(96), y + 44) };
  const t0 = Math.max(over + 30, 214, Math.min(mood === "year" ? 236 : 270, a(x) + 21 + place)); // over the words: from beside the place
  const ends = [a(t0), a(379), Math.min(56, y - 21)]; // (on a low hill shorter poles, above the words)
  const high = { box: box(a(t0 - 10), -14, a(WIDE), Math.max(56, y - 34)) };
  const [f0, f1] = [Math.max(below + 34, 226), 384]; // under them
  const low = { box: box(a(f0 - 16), y + 28, a(WIDE), h + 4) };
  const alongWay = (art, live = null) => ({ box: [0, 0, WIDE, h], art, live });
  const mid = (f0 + f1) / 2;
  const lamps = [t0, 374].map((n) => <g key={n}><Lamp p={p} x={a(n)} y={58} s={0.72} /><Knot p={p} x={a(n)} y={22} s={0.8} way={n === t0 ? -inner : inner} /></g>); // the two a feast's string is tied to
  const flat = h - 17 - (row.brook ? 40 : 0); // (a stream runs along the foot of some)
  const made = ({
    hundred: () => {
      const spots = sides(25, 50, 8, clear);
      return {
        under: spots.map(([sx, sy]) => <Pool key={`${sx}${sy}`} p={p} x={sx} y={sy} s={30} />),
        way: alongWay(spots.map(([sx, sy], i) => <Stake key={`${sx}${sy}`} p={p} x={sx} y={sy} s={0.72 + (sy / h) * 0.22} i={i} />)),
        out: { ...outside, art: <><Tree {...all} x={a(42)} y={y + 14} s={0.9} />{[[23, -30, 0], [41, -24, 1], [61, -28, 3]].map(([lx, ly, k]) => <Lantern key={lx} p={p} x={a(lx)} y={y + 14 + ly} s={0.74} cord={13} colour={LANTERNS[k]} />)}</> },
        top: strung(high, p, ends, "#f0b84c", ({ x0, y0, x1, y1 }) => <><path d={line(x0, y0, x1, y1, 8)} fill="none" {...p.thin} />{hung(x0, y0, x1, y1, 8, 5).map(([lx, ly], k) => <Lantern key={k} p={p} x={lx} y={ly} s={0.86} colour={LANTERNS[(k + nth) % 4]} />)}</>),
        foot: { ...low, art: <LanternPond p={p} x={a(mid + 6)} y={flat - 10} ice={snow} />, live: [[-22, -12, 0], [12, -7, 1], [32, -14, 2]].map(([dx, dy, i]) => <Afloat key={dx} p={p} x={a(mid + 6 + dx)} y={flat + dy} s={0.78} i={i} />) },
      };
    },
    half: () => {
      const gate = points.reduce((best, q) => (Math.abs(q[1] - 28) < Math.abs(best[1] - 28) ? q : best));
      return {
        way: alongWay(<><Blooms p={p} season={season} spots={sides(20, 15, 4).filter(([, sy]) => sy > 54)} /><FlowerArch p={p} x={gate[0]} y={gate[1] + 9} s={0.82} season={season} /></>),
        out: { ...outside, art: <><Meadow p={p} season={season} x={a(45)} y={y - 24} w={68} seed={3} /><Meadow p={p} season={season} x={a(43)} y={y + 10} w={66} seed={8} /></> },
        top: row.newSeason ? undefined : { ...high, art: <><Bath p={p} x={a(338)} y={48} s={0.92} /><Meadow p={p} season={season} x={a(292)} y={34} w={44} seed={5} /><Meadow p={p} season={season} x={a(372)} y={40} w={30} seed={2} /></>, live: <Birds p={p} x={a(338)} y={22} s={0.66} /> },
        foot: { ...low, art: <Meadow p={p} season={season} x={a(mid)} y={flat - 6} w={f1 - f0} seed={6} /> },
      };
    },
    year: () => {
      const outer = edgeOf(points, -inner * 50, 66, 6).filter(([sx, sy]) => sy > 20 && a(sx) > 6);
      const near = edgeOf(points, inner * 50, 62, 6).filter(([sx, sy]) => sy > 22 && (sy < y - place * 0.9 || sy > y + 84) && sx > 10 && sx < WIDE - 10);
      const grown = (sy) => 0.56 + (sy / h) * 0.24;
      const trees = [...outer, ...near, [a(349), 52], [a(352), h - 18]].filter((q) => room(q, grown(q[1]))).sort((q, w) => q[1] - w[1]);
      return {
        under: trees.map(([sx, sy], i) => <Strewn key={i} p={p} x={sx} y={sy + 3} rx={26} ry={8} n={12} colours={["#ffb3c7", "#fff3f5"]} seed={i + 1} />),
        way: alongWay(<><Blooms p={p} season="spring" spots={sides(20, 17, 6)} />{trees.map(([sx, sy], i) => <BloomTree key={i} p={p} x={sx} y={sy} s={grown(sy)} flip={i % 2 === 1} />)}</>),
        top: strung(high, p, [ends[0], a(t0 + 78), ends[2]], "#ff9db0", (to) => <Bulbs {...to} sag={8} n={6} />), // (a shorter one, clear of the tree beside it)
      };
    },
    valentine: () => {
      const spots = sides(21, 26, 10);
      return {
        under: <Strewn p={p} x={a(mid)} y={flat - 4} rx={60} ry={10} n={20} colours={["#e8455f", "#ff9db0"]} seed={nth} />,
        way: alongWay(<Strewn2 p={p} spots={spots} />),
        out: { ...outside, art: <><Pool p={p} x={a(40)} y={y + 14} s={50} tint="ff9db0" much={0.9} /><HeartTree p={p} x={a(40)} y={y + 14} s={1.08} colours={["#e2566d", "#b93853", "#ff9aa9"]} roses="#fff0ea" /></> },
        top: { ...high, art: lamps, hang: { y: 22, art: <PaperHearts p={p} x0={a(t0)} y0={22} x1={a(374)} y1={22} n={6} /> }, live: <><Glow p={p} x={a(t0)} y={16} s={30} colour="#ff9db0" /><Glow p={p} x={a(374)} y={14} s={30} colour="#ff9db0" i={1} /></> },
        foot: { ...low, art: <><Letterbox p={p} x={a(f0 + 20)} y={flat + 4} s={0.94} snow={snow} /><Bush p={p} season={season} x={a(f0 + 62)} y={flat + 2} s={0.86} /><path d={dots([[a(f0 + 54), flat - 8], [a(f0 + 63), flat - 5], [a(f0 + 71), flat - 9]])} stroke={p.ink} strokeWidth="8.600" strokeLinecap="round" /><path d={dots([[a(f0 + 54), flat - 8], [a(f0 + 63), flat - 5], [a(f0 + 71), flat - 9]])} stroke={p.t("#e8455f")} strokeWidth="6" strokeLinecap="round" /></>, live: <Balloons p={p} x={a(f0 + 104)} y={flat - 2} s={0.62} hearts n={3} /> },
      };
    },
    sweetheart: () => ({
      way: alongWay(<Blooms p={p} season={season} spots={sides(21, 24, 8)} colours={["#ff8fa6", "#fff6ea", "#ffb35c"]} />),
      out: { ...outside, art: <><Tree {...all} x={a(42)} y={y + 14} s={0.9} /><Bulbs p={p} x0={a(16)} y0={y - 35} x1={a(68)} y1={y - 31} sag={6} n={6} s={0.8} /><Knot p={p} x={a(16)} y={y - 35} s={0.6} way={-inner} /><Knot p={p} x={a(68)} y={y - 31} s={0.6} way={inner} /></>, live: <Swing p={p} x={a(65)} y={y - 22} s={0.84} /> },
      top: strung(high, p, ends, "#ff9db0", (to) => <Bulbs {...to} sag={9} n={8} colours={["#ffd27a", "#ff9db0"]} s={1.16} />),
      foot: { ...low, art: <><TableForTwo p={p} x={a(mid - 14)} y={flat + 2} s={0.92} /><Blooms p={p} season={season} spots={[[a(f0 + 2), flat + 4], [a(f0 + 14), flat + 7], [a(f1 - 8), flat + 3]]} /></>, live: <Balloons p={p} x={a(f1 - 18)} y={flat} s={0.66} hearts i={1} /> },
    }),
    birthday: () => ({
      under: <><Strewn p={p} x={a(mid)} y={flat - 4} rx={66} ry={12} n={24} colours={["#e8455f", "#5fb0c9", "#f7c04a", "#b79ae0"]} seed={nth} slant={5} /><Strewn p={p} x={a(44)} y={y + 22} rx={36} ry={10} n={16} colours={["#e8455f", "#5fb0c9", "#f7c04a"]} seed={nth + 3} slant={5} /></>,
      out: { ...outside, art: <><Pool p={p} x={a(38)} y={y + 6} s={50} /><House {...all} kind="red" x={a(40)} y={y + 4} s={0.84} /><Bunting p={p} x={a(40) - 26} y={y - 27} w={52} /></>, live: <><Smoke p={p} x={a(40) + 18} y={y - 66} s={0.9} /><Balloons p={p} x={a(70)} y={y + 20} s={0.66} /></> },
      top: strung(high, p, ends, undefined, (to) => <Flags {...to} n={9} />),
      foot: { ...low, art: <><Fence p={p} x={Math.min(a(f0 + 36), a(f0 + 90))} y={flat - 3} n={5} /><Gift p={p} x={a(f0 + 4)} y={flat + 6} s={1.05} /><Gift p={p} x={a(f0 + 24)} y={flat + 9} s={0.8} colour="#8fc7e8" ribbon="#e8455f" /></>, live: <><Balloons p={p} x={a(f0 + 48)} y={flat - 14} s={0.6} i={1} post /><Balloons p={p} x={a(f0 + 90)} y={flat - 14} s={0.54} i={3} post /></> },
    }),
    newyear: () => {
      const spots = sides(23, 56, 12, clear);
      return {
        under: spots.map(([sx, sy]) => <Pool key={`${sx}${sy}`} p={p} x={sx} y={sy} s={24} />),
        way: alongWay(spots.map(([sx, sy], i) => <Sparkler key={`${sx}${sy}`} p={p} x={sx} y={sy} i={i} s={0.86} />)),
        out: { ...outside, art: <><FirTree {...all} x={a(24)} y={y - 8} s={0.88} /><FirTree {...all} x={a(50)} y={y + 6} s={1.06} /><Bulbs p={p} x0={a(29)} y0={y - 42} x1={a(73)} y1={y - 13} sag={5} n={5} colours={["#ffd27a", "#bcd2ff", "#ff9db0"]} s={0.9} /><FirTree {...all} x={a(73)} y={y + 17} s={0.5} /></> },
        top: { ...high, art: <>{[[250, 0.62], [274, 0.86], [300, 0.6], [338, 0.7], [365, 0.9]].map(([fx, s]) => <FirTree key={fx} {...all} x={a(fx)} y={50 - (1 - s) * 16} s={s} />)}</> },
        foot: { ...low, art: <><Toast p={p} x={a(mid)} y={flat + 3} s={1.02} /><Bush p={p} season={season} x={a(f0 + 22)} y={flat + 6} s={0.56} /></> },
      };
    },
    halloween: () => {
      const spots = sides(25, 58, 14, clear);
      return {
        under: <>{spots.map(([sx, sy]) => <Pool key={`${sx}${sy}`} p={p} x={sx} y={sy} s={28} tint="ff9a4a" much={0.95} />)}<Pool p={p} x={a(mid)} y={flat} s={64} tint="ff9a4a" much={0.9} /></>,
        way: alongWay(spots.map(([sx, sy], i) => <Pumpkin key={`${sx}${sy}`} p={p} x={sx} y={sy + 3} s={0.62 + ((i * 7) % 3) * 0.09} lit face={i} />)),
        out: { ...outside, art: <CrookedTree p={p} x={a(40)} y={y + 14} s={0.98} flip={right} />, live: <Ghost p={p} x={a(66)} y={y + 17} s={0.88} flip={right} /> },
        top: strung(high, p, ends, "#5a4a6b", (to) => <Flags {...to} n={9} colours={["#ee8530", "#5a3f73", "#fff0d6"]} />),
        foot: { ...low, art: <><Pumpkin p={p} x={a(f0 + 14)} y={flat + 4} s={1.16} lit face={0} /><Pumpkin p={p} x={a(f0 + 48)} y={flat - 3} s={0.86} lit face={1} /><Pumpkin p={p} x={a(f0 + 74)} y={flat + 6} s={1} lit face={0} /></>, live: <Cat p={p} x={a(f0 + 112)} y={flat + 3} s={0.92} colour="#33254a" flip={!right} /> },
      };
    },
    christmas: () => {
      const spots = sides(23, 58, 12, clear);
      return {
        under: spots.map(([sx, sy]) => <Pool key={`${sx}${sy}`} p={p} x={sx} y={sy} s={20} much={0.5} />),
        way: alongWay(spots.map(([sx, sy], i) => <Cane key={`${sx}${sy}`} p={p} x={sx} y={sy} s={0.78} flip={i % 2 === 1} />)),
        out: { ...outside, art: <><Pool p={p} x={a(42)} y={y + 6} s={54} /><House {...all} kind="red" x={a(42)} y={y + 4} s={0.94} /><Bulbs p={p} x0={a(12)} y0={y - 32} x1={a(72)} y1={y - 32} sag={5} n={7} colours={["#ff8d86", "#ffd27a", "#8fe0b0"]} s={0.8} /></>, live: <Smoke p={p} x={a(42) + 19} y={y - 74} s={0.9} /> },
        top: { ...high, art: lamps, hang: { y: 22, art: <Bulbs p={p} x0={a(t0)} y0={22} x1={a(374)} y1={22} sag={7} n={8} colours={["#ff7d8f", "#ffd27a", "#8fe0b0"]} s={1.16} /> } },
        foot: { ...low, art: <><Gift p={p} x={a(f0 + 8)} y={flat + 6} s={1.1} colour="#d6304f" ribbon="#fff3dc" /><Gift p={p} x={a(f0 + 32)} y={flat + 2} s={0.86} colour="#4f9a72" ribbon="#f7c04a" /><Gift p={p} x={a(f0 + 52)} y={flat + 7} s={0.7} colour="#f7c04a" ribbon="#d6304f" /><FirTree {...all} x={a(f1 - 24)} y={flat + 2} s={0.94} /></> },
      };
    },
    own: () => ({
      way: alongWay(<Blooms p={p} season={season} spots={sides(20, 22, 8)} />),
      out: { ...outside, art: <><HeartSign p={p} x={a(38)} y={y + 6} s={1.02} flip={right} /><Drift {...all} x={a(38) - 34} y={y + 14} w={68} seed={nth} many={1.3} /></> },
      foot: { ...low, art: <Picnic p={p} x={a(mid + 6)} y={flat - 1} s={0.96} /> },
    }),
    victory: () => ({ way: alongWay(sides(22, 44, 8).map(([sx, sy], i) => <Pennant key={`${sx}${sy}`} p={p} x={sx} y={sy} i={i} />)) }),
    small: () => ({ way: alongWay(<Blooms p={p} season={season} spots={edgeOf(points, inner * 20, 17, 0).filter(([, sy]) => sy > y + 38 && sy < h - (row.brook ? 46 : 6))} />) }),
  })[mood]?.() ?? {};
  // Today is that day: its hill is dressed for it, whatever it is.
  if (row.today) {
    if (!row.newSeason) made.top ??= strung(high, p, ends, undefined, (to) => <Flags {...to} n={9} />); // (else the season's board stands there)
    made.party = <><Balloons p={p} x={a(23)} y={y + 40} s={0.8} /><Balloons p={p} x={a(367)} y={h - 10} s={0.8} i={2} /></>;
  }
  return made;
}
// What a special day has in its air: [what, how many], in the dark and in the snow perhaps something else.
const AIR = {
  hundred: (night) => (night ? [["wishes", 3]] : [["seeds", 3]]), // (a paper lantern in the sky needs the dark)
  half: (night, snow) => (snow ? [["snow", 2], ["petals", 2]] : night ? [["flies", 5]] : [["seeds", 3], ["petals", 2]]),
  year: () => [["bloom", 5]],
  valentine: (night, snow) => (snow ? [["snow", 2], ["roses", 2]] : [["roses", 4]]),
  sweetheart: (night) => (night ? [["flies", 3], ["roses", 2]] : [["roses", 3], ["seeds", 2]]),
  birthday: () => [["confetti", 4]],
  newyear: (night, snow) => (night ? [["rockets", 3], [snow ? "snow" : "frost", 2]] : [["confetti", 3], [snow ? "snow" : "frost", 3]]),
  halloween: () => [["bats", 3], ["leaves", 2]],
  christmas: () => [["snow", 4]],
  victory: () => [["confetti", 3]],
};
// And a season: by day, by night.
const SEASON = { spring: [["petals", 3]], summer: [["seeds", 2]], autumn: [["leaves", 3]], winter: [["snow", 4]], bare: [["leaves", 2]] };
const SEASON_NIGHT = { ...SEASON, summer: [["flies", 4]], bare: [["frost", 3]] };
export function airOf({ mood, season, fold, today }, light) {
  const night = light <= 0.6;
  const list = ((fold ? null : AIR[mood]?.(night, season === "winter")) ?? (night ? SEASON_NIGHT : SEASON)[season]).map(([kind, n]) => [kind === "snow" && !night ? "snowday" : kind, n]);
  return today ? list.map(([kind, n]) => [kind, Math.min(n, 3)]) : list; // (the party is over the two of them: celebrate.jsx)
}
/** The large tree of a place: green or golden, and a fir where it snows. */
const Tree = ({ season, y, s, ...all }) => (season === "winter" ? <FirTree {...all} season={season} y={y} s={s * 1.22} /> : <BigTree {...all} season={season} y={y} s={s} />);
/** Petals of roses along the road. */
const Strewn2 = ({ p, spots }) => <Blooms p={p} season="summer" spots={spots} colours={["#e8455f", "#ff9db0", "#fff0ea"]} />;
