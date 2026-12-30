// The wishing lanterns' evening, put on the screen: what's drawn is in evening.jsx.
import { memo } from "react";
import { Painted, Still } from "../../_solo/paint.jsx";
import { CoinArt, EveningArt, LanternArt, MEADOW, MeadowArt, PAPER, PostsArt } from "./evening.jsx";

const night = () => document.documentElement.dataset.scheme === "dark";
const FREE = { width: null, height: null }; // (lanterns.css says how large)

/** One lantern, 58 by 84. */
export const Lantern = memo(function Lantern({ tint }) {
  const kind = PAPER[tint] ? tint : "peach";
  return <Painted now id={`lantern:${kind}`} box={[0, 0, 58, 84]} width={120} className="bo-wl-lantern" style={FREE}><LanternArt tint={kind} /></Painted>;
});

// A real sky's scatter: many faint, a few bright, never in rows.
const STARS = Array.from({ length: 58 }, (_, i) => {
  const at = (k) => Math.abs((Math.sin((i + 1) * k) * 43758.5453) % 1);
  const size = at(39.425);
  return { x: at(12.9898) * 414, y: at(78.233) ** 1.35 * 560, r: size > 0.92 ? 2 : size > 0.6 ? 1.300 : 0.900, faint: 0.35 + size * 0.6 };
});

/** The whole screen behind everything: evening by day, night in the dark. */
export const Evening = memo(function Evening() {
  const dark = night();
  return (
    <>
      <Still id={`lanterns:evening:${dark}`} box={[0, 0, 414, 896]} width={414} className="bo-wl-evening" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 100%" }}><EveningArt dark={dark} /></Still>
      <svg className="bo-wl-evening" viewBox="0 0 414 896" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <g className="bo-we-stars">
          {STARS.map((star, i) => (
            <circle key={i} cx={star.x} cy={star.y} r={star.r} opacity={star.faint} />
          ))}
        </g>
      </svg>
    </>
  );
});

/** The meadow in front, where they sit, with its grass and flowers. */
export const Meadow = memo(function Meadow() {
  const dark = night();
  return <Still id={`lanterns:meadow:${dark}`} box={MEADOW} width={414} className="bo-wl-meadow" style={FREE}><MeadowArt dark={dark} /></Still>;
});
export const Posts = memo(function Posts() {
  return <Still id="lanterns:posts" box={[0, 0, 270, 116]} width={252} className="bo-wl-posts" style={FREE}><PostsArt /></Still>;
});
/** What a golden one sometimes carries. */
export const Coin = memo(function Coin({ size = 74 }) {
  return <Painted now id="lanterns:coin" box={[0, 0, 74, 74]} width={size} className="bo-wl-coin"><CoinArt /></Painted>;
});
