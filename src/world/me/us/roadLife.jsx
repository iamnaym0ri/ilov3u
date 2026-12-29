// What lives on the whole road (round 6): small things that move a little, each with long rests, and what's in the air of a
// season or of a special day. Each is a small drawing of its own that is moved as a whole (only transform and opacity), and
// everything on a hill that's out of sight rests (`data-resting`). How they move is roadPage.css.
import { memo } from "react";
import { Duck, SheepHead, Sails as MillSails, TwoBirds } from "./country.jsx";
import { r } from "./road.jsx";

/** One unit of the road's drawing (WIDE of them across) on this phone. */
export const u = (n) => `calc(${r(n)} * var(--k))`;

/** A drawing that lies on a hill by itself: `box`: [x, y, w, h] on the hill, and what's in it is drawn in the hill's own units. */
export const Piece = ({ box: [x, y, w, h], className = "", style, children }) => (
  <svg className={`rd-piece ${className}`} viewBox={`${r(x)} ${r(y)} ${r(w)} ${r(h)}`} style={{ left: u(x), top: u(y), width: u(w), height: u(h), ...style }} aria-hidden="true" focusable="false">
    {children}
  </svg>
);
/** The same with its own 0 0 where it stands: `x` `y` on the hill, `box` around it, `s` its size. */
export const Bit = ({ x, y, box: [bx, by, w, h], s = 1, flip = false, className = "", style, children }) => (
  <svg className={`rd-piece ${className}`} viewBox={`${bx} ${by} ${w} ${h}`} style={{ left: u(x + (flip ? -(bx + w) : bx) * s), top: u(y + by * s), width: u(w * s), height: u(h * s), ...style }} aria-hidden="true" focusable="false">
    {flip ? <g transform={`translate(${2 * bx + w} 0) scale(-1 1)`}>{children}</g> : children}
  </svg>
);
const HEART = "M0 6C-3 3.600-7 .8-7-3-7-6.600-2-7.800 0-4 2-7.800 7-6.600 7-3 7 .8 3 3.600 0 6Z";
export const Heart = ({ x = 0, y = 0, s = 1, turn = 0, ...rest }) => <path d={HEART} transform={`translate(${r(x)} ${r(y)}) rotate(${turn}) scale(${s})`} {...rest} />;

// ---------- small idle things ----------

/** Smoke over a chimney; now and then a puff is a heart, for a second. */
export const Smoke = ({ p, x, y, s = 1, i = 0 }) => {
  const paint = p.light > 0.5 ? "#ffffff" : p.t("#dcd6f5");
  return (
    <>
      <Bit x={x} y={y} s={s} box={[-8, -12, 18, 16]} className="rd-smoke" style={{ "--rd-d": `${-i * 1.7}s` }}>
        <path d="M-4 1C-8-1-6-6-2-5-2-10 6-9 5-4 9-3 8 2 4 1 2 3-2 3-4 1Z" fill={paint} opacity=".8" />
      </Bit>
      <Bit x={x} y={y - 2 * s} s={s} box={[-9, -10, 18, 18]} className="rd-smoke rd-smoke--heart" style={{ "--rd-d": `${-i * 5.3 - 3}s` }}>
        <Heart s={1.05} fill={paint} opacity=".95" />
      </Bit>
    </>
  );
};
/** Its head goes down to the grass, and up again to see who's coming. */
export const Grazing = ({ p, x, y, s, flip, i = 0 }) => (
  <Bit x={x} y={y} s={s} flip={flip} box={[8, -29, 18, 22]} className={`rd-graze ${flip ? "rd-graze--flip" : ""}`} style={{ "--rd-d": `${-i * 3.1}s` }}>
    <g transform="translate(-22 -32)">
      <SheepHead p={p} />
    </g>
  </Bit>
);
export const Sails = ({ p, x, y, s = 1 }) => (
  <Bit x={x} y={y} s={s} box={[-32, -32, 64, 64]} className="rd-sails">
    <g transform="translate(-32 -32)">
      <MillSails p={p} />
    </g>
  </Bit>
);
/** Two of them, always two. */
export const Ducks = ({ p, x, y, s = 0.7, apart = 26 }) => (
  <>
    <Bit x={x - apart / 2} y={y} s={s} box={[0, -4, 28, 24]} className="rd-float"><Duck p={p} /></Bit>
    <Bit x={x + apart / 2} y={y + 3} s={s * 0.94} box={[0, -4, 28, 24]} className="rd-float rd-float--b"><Duck p={p} light /></Bit>
  </>
);
export const Boat = ({ p, x, y, s = 1 }) => (
  <Bit x={x} y={y} s={s} box={[-15, -28, 32, 34]} className="rd-float">
    <path d="M-1-26V-8" {...p.thin} strokeWidth="1.800" />
    <path d="M1-25C8-22 11-16 11-10H1Z" fill={p.t("#fffaf0")} {...p.thin} />
    <path d="M-3-21C-7-18-10-14-10-10H-3Z" fill={p.t("#d6304f")} {...p.thin} />
    <path d="M-13-7H14C12-1 9 1 6 1H-5C-9 1-12-2-13-7Z" fill={p.t("#c98f5c")} {...p.thin} strokeWidth="1.500" />
    <path d="M-10-4.500H11" fill="none" stroke={p.t("#eec693")} strokeWidth="1.300" strokeLinecap="round" />
  </Bit>
);
/** A cat with her back to us, and what her tail thinks of it. */
export const Cat = ({ p, x, y, s = 1, colour = "#5b4263", flip = false, i = 0 }) => (
  <>
    <Bit x={x} y={y} s={s} flip={flip} box={[2, -13, 14, 16]} className={`rd-tail ${flip ? "rd-tail--flip" : ""}`} style={{ "--rd-d": `${-i * 2.3}s` }}>
      <path d="M4-1.500C11 .5 14-4 12-9.500" fill="none" {...p.line} strokeWidth="5" />
      <path d="M4-1.500C11 .5 14-4 12-9.500" fill="none" stroke={p.t(colour)} strokeWidth="2.600" strokeLinecap="round" />
    </Bit>
    <Bit x={x} y={y} s={s} flip={flip} box={[-9, -24, 18, 26]}>
      <path d="M-6.500 0C-8.500-6-7-10.500-4.500-13L-6-20.500-2-18H2L6-20.500 4.500-13C7.500-10 8.500-5 7 0Z" fill={p.t(colour)} {...p.thin} strokeWidth="1.500" />
      <path d="M-2.700-14.500h.01M2.700-14.500h.01" stroke={p.lit > 0.5 ? "#ffe08a" : p.t("#fff3dc")} strokeWidth="2" strokeLinecap="round" />
      <path d="M-2.500-6C-1-4.500 1-4.500 2.500-6" fill="none" stroke={p.t("#f7ead9")} strokeWidth="1.300" strokeLinecap="round" opacity=".6" />
    </Bit>
  </>
);
/** A kite on its line: line, bows and all lean over the hand that holds it. */
export const Kite = ({ p, x, y, s = 1, flip = false }) => (
  <Bit x={x} y={y} s={s} flip={flip} box={[-6, -86, 56, 88]} className={`rd-kite ${flip ? "rd-kite--flip" : ""}`}>
    <path d="M0 0C10-14 20-30 31-55" fill="none" stroke={p.ink} strokeWidth="1" opacity=".6" />
    <path d="M31-55C24-46 34-42 27-34 22-29 30-25 25-19" fill="none" stroke={p.t("#c32344")} strokeWidth="1.500" strokeLinecap="round" />
    <path d="M27-43l-5-2.500v5l5-2.500 5-2v5ZM27-32l-5-2.500v5l5-2.500 5-2v5Z" fill={p.t("#f0b84c")} {...p.thin} strokeWidth=".9" />
    <path d="M40-82 47-65 31-55 27-71Z" fill={p.t("#e8455f")} {...p.thin} strokeWidth="1.500" />
    <path d="M40-82 47-65 38.500-67.500ZM31-55 27-71 38.500-67.500Z" fill={p.t("#fff3dc")} />
    <path d="M40-82 47-65 31-55 27-71ZM40-82 31-55M27-71 47-65" fill="none" {...p.thin} />
  </Bit>
);
export const Swing = ({ p, x, y, s = 1 }) => (
  <Bit x={x} y={y} s={s} box={[-14, -1, 28, 42]} className="rd-swing">
    <path d="M-8 0-9 34M8 0 9 34" fill="none" {...p.thin} strokeWidth="1.500" />
    <path d="M-12 33.500H12V37.500H-12Z" fill={p.t("#d6304f")} {...p.thin} />
  </Bit>
);
/** Two, round each other. */
export const Butterflies = ({ p, x, y, s = 1 }) => (
  <span className="rd-flight" style={{ left: u(x), top: u(y), width: u(26 * s), height: u(20 * s) }}>
    {[["#f0b84c", 0, 7], ["#b79ae0", 50, 0]].map(([colour, left, top], i) => (
      <svg key={colour} className="rd-flap" viewBox="-7 -7 14 13" style={{ left: `${left}%`, top: `${top * 5}%`, width: "48%", "--rd-d": `${-i * 0.17}s` }} aria-hidden="true" focusable="false">
        <path d="M0 0C-2-6-7-7-6.500-2.500-6-.5-3 .5 0 0-4 1-5 5-2.500 5-.8 5-.2 2 0 0 .2 2 .8 5 2.500 5 5 5 4 1 0 0 3 .5 6-.5 6.500-2.500 7-7 2-6 0 0Z" fill={p.t(colour)} stroke={p.ink} strokeWidth=".9" strokeLinejoin="round" />
        <path d="M0-2.500V3" stroke={p.ink} strokeWidth="1.300" strokeLinecap="round" />
      </svg>
    ))}
  </span>
);
export const Bees = ({ p, x, y, s = 1 }) => (
  <Bit x={x} y={y} s={s} box={[-22, -12, 44, 26]} className="rd-bees">
    {[[-14, -3], [2, 6], [15, -5]].map(([bx, by]) => (
      <g key={bx} transform={`translate(${bx} ${by})`}>
        <path d="M0-1C-2-6 2-6 1.500-1" fill={p.t("#ffffff")} stroke={p.ink} strokeWidth=".8" />
        <path d="M-3 0C-3-2.500 4-2.500 4 0S-3 2.500-3 0Z" fill={p.t("#f7c948")} stroke={p.ink} strokeWidth="1" />
        <path d="M.3-1.800v3.600" stroke={p.ink} strokeWidth="1.200" />
      </g>
    ))}
  </Bit>
);
/** Two on a branch. One of them always has something to say. */
export const Birds = ({ p, x, y, s = 1 }) => (
  <Bit x={x} y={y} s={s} box={[-18, -16, 36, 18]} className="rd-birds">
    <TwoBirds p={p} />
  </Bit>
);
/** Out of its burrow, a look round, and gone. */
export const Bunny = ({ p, x, y, s = 1 }) => (
  <span className="rd-hole" style={{ left: u(x - 11 * s), top: u(y - 25 * s), width: u(22 * s), height: u(25 * s) }}>
    <svg className="rd-pop" viewBox="-11 -25 22 25" aria-hidden="true" focusable="false">
      <path d="M-4.500-11C-8.500-20-5-26-2.500-22-1-18-1-14-1.500-11ZM1.500-11C1-15 1.500-20 4-22.500 7.500-25 7.500-17 4.500-10.500Z" fill={p.t("#fff6ec")} {...p.thin} strokeWidth="1.500" />
      <path d="M-4-13.500C-5.500-18-4.500-21-3.500-20.500M4-13.500C5-17 5.500-20 4.500-20.500" fill="none" stroke={p.t("#f4a6b4")} strokeWidth="1.500" strokeLinecap="round" />
      <path d="M-8 1C-9-6-6-12.500 0-12.500S9-6 8 1Z" fill={p.t("#fff6ec")} {...p.thin} strokeWidth="1.500" />
      <path d="M-3.300-6.500h.01M3.300-6.500h.01" stroke={p.ink} strokeWidth="2.200" strokeLinecap="round" />
      <path d="M-1-4.200h2L0-3Z" fill={p.t("#e8697f")} stroke={p.t("#e8697f")} strokeWidth=".9" strokeLinejoin="round" />
    </svg>
  </span>
);
/** Asleep with its tail for a blanket: only its side goes up and down. */
export const Fox = ({ p, x, y, s = 1, flip = false }) => (
  <Bit x={x} y={y} s={s} flip={flip} box={[-22, -20, 44, 23]} className="rd-breath">
    <path d="M-17 0C-21-9-10-16 1-15 13-15 20-8 17 0 12 2.500-12 2.500-17 0Z" fill={p.t("#e87f3e")} {...p.line} />
    <path d="M-17-7-19-15-12.500-12.500C-9-14-6-12-4.500-9L-9-3C-13-2-17-3-17-7Z" fill={p.t("#f0914f")} {...p.thin} strokeWidth="1.400" />
    <path d="M-15-7.500q1.800 1.600 3.600 0" fill="none" {...p.thin} />
    <path d="M-9.300-3.300h.01" stroke={p.ink} strokeWidth="2.200" strokeLinecap="round" />
    <path d="M17-2C10 4-4 4-11 0-6-6 8-8 17-2Z" fill={p.t("#f0914f")} {...p.thin} strokeWidth="1.400" />
    <path d="M-11 0C-9-2.500-6-4-3-4.800-3-2.500-4 .5-2.500 2.600-6 2.400-9 1.300-11 0Z" fill={p.t("#fff3e2")} {...p.thin} />
  </Bit>
);
export const Hedgehog = ({ p, x, y, s = 1, flip = false }) => (
  <Bit x={x} y={y} s={s} flip={flip} box={[-18, -15, 34, 17]} className="rd-snuffle">
    <path d="M-9 0C-12-1-14-2-16-2.500-14-6-11-8-7-7Z" fill={p.t("#f2d3ac")} {...p.thin} />
    <path d="M-9 0-8.500-7-5.500-7.500-4.500-11-1.500-9.800 .5-13 3-10.300 6.500-12 7.500-8.800 11-8.500 10.500-5.500 13.500-3 12 0Z" fill={p.t("#8a5f48")} {...p.thin} strokeWidth="1.400" />
    <path d="M-11.500-4.300h.01M-16-2.500h.01" stroke={p.ink} strokeWidth="2" strokeLinecap="round" />
    <path d="M-2-6.500 0-4M3-7l1.500 2.500M7-5l1.500 2" stroke={p.t("#c69a7c")} strokeWidth="1.300" strokeLinecap="round" />
  </Bit>
);
/** One small bird that hops: a crow for the scarecrow, a robin in the snow. */
export const Hopper = ({ p, x, y, s = 1, flip = false, robin = false, i = 0 }) => (
  <Bit x={x} y={y} s={s} flip={flip} box={[-12, -15, 26, 17]} className="rd-hop" style={{ "--rd-d": `${-i * 2.1}s` }}>
    <path d="M0 0v1.500M3 0v1.500" {...p.thin} />
    <path d="M-10-2.500C-7-3-6-4-5-6-5-13 6-14 7-7.500 7-2 3 0-1 0-5 0-8-1-10-2.500Z" fill={p.t(robin ? "#a57a58" : "#4a3d5c")} {...p.thin} strokeWidth="1.400" />
    {robin && <path d="M7-7.500C7-2 3 0-1 0 0-4 2-7 7-7.500Z" fill={p.t("#e8573c")} />}
    <path d="M6.800-8.500 11-7 6.800-5.800Z" fill={p.t("#f2a33c")} {...p.thin} strokeWidth=".9" />
    <path d="M3.500-8.700h.01" stroke={robin ? p.ink : "#fff"} strokeWidth="1.900" strokeLinecap="round" />
  </Bit>
);
export const Flame = ({ p, x, y, s = 1 }) => (
  <Bit x={x} y={y} s={s} box={[-9, -25, 18, 26]} className="rd-flame">
    <path d="M0 0C-7 0-9-6-6-11-5-8-4-8-3-9-4-15 0-19 2-24 3-17 9-13 7-5 6-1 3 0 0 0Z" fill="#ff8f3c" />
    <path d="M0 0C-4 0-5-4-3-7.500-2-6-1-6 0-8 1-11 1-13 2-14 3-10 5.500-7 4-3 3 0 2 0 0 0Z" fill="#ffd96b" />
  </Bit>
);
/** Warm light round a lamp or a window that breathes a little. */
export const Glow = ({ p, x, y, s = 30, colour = "#ffd27a", i = 0, much = 0.5 }) =>
  p.lit > 0.35 && (
    <Bit x={x} y={y} s={s / 30} box={[-30, -30, 60, 60]} className="rd-glow" style={{ "--rd-d": `${-i * 1.9}s`, "--rd-much": r(p.lit * much * 10) / 10 }}>
      <circle r="30" fill={`url(#rd-lamp${colour === "#ffd27a" ? "" : colour.slice(1)})`} />
    </Bit>
  );
/** The soft lights everything on the road shares; once for the whole page. */
export const Lights = () => (
  <svg className="rd-lights" width="0" height="0" aria-hidden="true" focusable="false">
    <defs>
      {["#ffd27a", "#ff9db0", "#ff9a4a", "#bcd2ff"].map((colour) => (
        <radialGradient key={colour} id={`rd-lamp${colour === "#ffd27a" ? "" : colour.slice(1)}`}>
          <stop offset="0" stopColor={colour} stopOpacity=".95" />
          <stop offset=".3" stopColor={colour} stopOpacity=".5" />
          <stop offset=".65" stopColor={colour} stopOpacity=".14" />
          <stop offset="1" stopColor={colour} stopOpacity="0" />
        </radialGradient>
      ))}
    </defs>
  </svg>
);

// ---------- in the air ----------

const spread = (i, seed, wide) => ((i * 0.618034 + seed * 0.37) % 1) * wide;
const Petal = ({ p, i, colours }) => <path d="M0-5C4-4 5 1 0 5-5 1-4-4 0-5Z" transform={`scale(${0.72 + (i % 3) * 0.16})`} fill={p.t(colours[i % colours.length])} />;
const Leaf = ({ p, i }) => (
  <g transform={`scale(${0.9 + (i % 3) * 0.16})`}>
    <path d="M-6 2C-5-4 1-7 7-6 6 0 1 5-6 2Z" fill={p.t(["#e2622e", "#f0a63c", "#c9402f"][i % 3])} />
    <path d="M-7 3.500 4-4" stroke={p.t("#8a3f2a")} strokeWidth=".9" strokeLinecap="round" />
  </g>
);
const Flakes = ({ p, i }) => <path d={["M-14-8h.01M6-2h.01M-4 9h.01", "M-9 5h.01M10-9h.01M2 10h.01", "M-12-3h.01M3-11h.01M13 6h.01"][i % 3]} stroke={p.light > 0.5 ? "#ffffff" : "#eef3ff"} strokeWidth={[3.8, 3, 4.4][i % 3]} strokeLinecap="round" />;
/** On a white hill by day white snow isn't seen: a breath of blue round each. */
const FlakesDay = ({ i }) => <path d={["M-14-8h.01M6-2h.01M-4 9h.01", "M-9 5h.01M10-9h.01M2 10h.01", "M-12-3h.01M3-11h.01M13 6h.01"][i % 3]} stroke="#b9d1e8" strokeWidth={[5, 4.2, 5.6][i % 3]} strokeLinecap="round" />;
const Fly = () => (
  <>
    <circle r="9" fill="url(#rd-lamp)" opacity=".9" />
    <circle r="1.900" fill="#fff3b4" />
  </>
);
const Seed = ({ p }) => (
  <>
    <path d="M0 7V-1M0-1-5-6M0-1 0-8M0-1 5-6M0-1-3-7.500M0-1 3-7.500" stroke={p.light > 0.5 ? "#ffffff" : p.t("#ffffff")} strokeWidth="1.200" strokeLinecap="round" fill="none" />
    <path d="M0 7v1.500" stroke={p.t("#8a6a4a")} strokeWidth="1.800" strokeLinecap="round" />
  </>
);
const Paper = ({ p, i }) => <rect x="-3.500" y="-2" width="7" height="4" rx=".8" fill={p.light > 0.5 ? ["#e8455f", "#f0b84c", "#8f78c9", "#5fb0c9"][i % 4] : ["#ff7d92", "#ffd27a", "#c5aef5", "#8fdcf0"][i % 4]} />;
const Bat = ({ p }) => <path d="M0-3 1.500-5 2.500-2.500C6-6 10-5 13-1 10-2 8-1 7 1.500 5 .5 3 1 0 5-3 1-5 .5-7 1.500-8-1-10-2-13-1-10-5-6-6-2.500-2.500L-1.500-5Z" fill={p.light > 0.5 ? "#5a3560" : "#1c0f33"} stroke={p.light > 0.5 ? "none" : "#a57bd0"} strokeWidth=".7" />;
/** A paper lantern with a wish in it, on its way up. */
const SkyLantern = ({ p, i }) => (
  <>
    {p.lit > 0.3 && <circle r="17" cy="1" fill="url(#rd-lamp)" opacity=".8" />}
    <path d="M-6-8C-6-11 6-11 6-8L7.500 6H-7.500Z" fill={p.lit > 0.3 ? ["#ffc873", "#ffb28a", "#ffd98f"][i % 3] : ["#f9a35c", "#f0697d", "#f7c95f"][i % 3]} stroke={p.ink} strokeWidth="1.200" strokeLinejoin="round" />
    <path d="M-7.500 6H7.500" stroke={p.ink} strokeWidth="1.800" strokeLinecap="round" />
    <path d="M-2.500 6C-2.500 1 2.500 1 2.500 6Z" fill="#fff6cf" />
  </>
);
const BURST = Array.from({ length: 12 }, (_, i) => [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6), i % 2 ? 19 : 25]);
const Rocket = ({ i }) => {
  const [a, b] = [["#ffd27a", "#fff3cf"], ["#ff8fa6", "#ffe0e6"], ["#a9c8ff", "#eef4ff"]][i % 3];
  return (
    <>
      <circle r="24" fill="url(#rd-lamp)" opacity=".34" />
      <path d={BURST.map(([x, y, l]) => `M${r(x * l * 0.36)} ${r(y * l * 0.36)}L${r(x * l * 0.82)} ${r(y * l * 0.82)}`).join("")} stroke={a} strokeWidth="1.800" strokeLinecap="round" />
      <path d={BURST.map(([x, y, l]) => `M${r(x * l)} ${r(y * l)}h.01`).join("")} stroke={b} strokeWidth="3" strokeLinecap="round" />
    </>
  );
};
const Star = ({ p }) => <path d="M0-6C.8-1.500 1.500-.8 6 0 1.500.8.8 1.500 0 6-.8 1.500-1.500.8-6 0-1.500-.8-.8-1.500 0-6Z" fill={p.light > 0.5 ? "#ffffff" : "#eaf1ff"} />;

const ROSY = ["#ffb9cb", "#f58fab", "#ffe3ea"];
// what, how it goes, its box around 0 0, how many, how large
const AIRS = {
  petals: [(o) => <Petal {...o} colours={ROSY} />, "fall", [-8, -8, 16, 16], 4, 1],
  bloom: [(o) => <Petal {...o} colours={["#ffd6e0", "#f7a2bb", "#ffffff"]} />, "fall", [-8, -8, 16, 16], 7, 1.1],
  roses: [(o) => <Petal {...o} colours={["#e8455f", "#ff8fa6", "#c32344"]} />, "fall", [-8, -8, 16, 16], 3, 1],
  leaves: [Leaf, "fall", [-10, -10, 20, 20], 4, 1],
  snow: [Flakes, "snow", [-18, -15, 36, 30], 5, 1],
  snowday: [(o) => <><FlakesDay {...o} /><Flakes {...o} /></>, "snow", [-18, -15, 36, 30], 5, 1],
  flies: [Fly, "wink", [-10, -10, 20, 20], 5, 1],
  seeds: [Seed, "drift", [-9, -11, 18, 22], 3, 0.9],
  confetti: [Paper, "fall", [-6, -6, 12, 12], 5, 1],
  bats: [Bat, "bat", [-14, -8, 28, 16], 3, 1],
  wishes: [SkyLantern, "rise", [-18, -18, 36, 36], 3, 0.8],
  rockets: [Rocket, "burst", [-28, -28, 56, 56], 3, 1],
  frost: [Star, "twinkle", [-7, -7, 14, 14], 4, 1],
};
/** What's in the air of one hill, `h` tall: a few of one kind (or of two), each on its own way and with its own rest. */
export const Air = memo(function Air({ kinds, p, h, nth }) {
  return kinds.flatMap(([kind, some]) => {
    const [One, way, box, many, size] = AIRS[kind];
    return Array.from({ length: some ?? many }, (_, i) => {
      const x = 20 + spread(i, nth + kind.length, 350);
      const y = way === "wink" || way === "twinkle" ? 18 + spread(i, nth * 3 + 1, h - 50) : way === "rise" ? h * 0.72 - spread(i, nth, h * 0.3) : way === "burst" ? 8 + ((i * 37) % 44) : way === "bat" ? 22 + i * 24 : -10 + spread(i, nth + 2, h * 0.32);
      return (
        <Bit key={`${kind}${i}`} x={way === "burst" ? [60, 250, 330][(i + nth) % 3] + ((nth * 17) % 20) : x} y={y} s={size * (way === "burst" ? 1 + (i % 2) * 0.35 : 1)} box={box} className={`rd-air rd-${way}`} style={{ "--rd-i": i, "--rd-go": u(h * 0.62 + 40), "--rd-way": (i + nth) % 2 ? 1 : -1 }}>
          <One p={p} i={i + nth} />
        </Bit>
      );
    });
  });
});
