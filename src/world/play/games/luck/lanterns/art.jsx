// The wishing lanterns' evening, drawn for this game: the sky with its hills, one lantern, the meadow with two posts and a thread, a coin.
import { memo } from "react";

const PAPER = {
  peach: ["#fff1d8", "#ffcb99", "#ec9d5b", "#98531f"],
  rose: ["#fff0ee", "#f9aebb", "#e67f94", "#93354e"],
  lilac: ["#f8f1ff", "#cfb6f7", "#a888de", "#5d4592"],
  sky: ["#f0f8ff", "#aed0f6", "#7da9df", "#355d93"],
  golden: ["#fffbe0", "#ffd666", "#eaac30", "#87540c"],
};

/** One lantern, 58 by 84. */
export const Lantern = memo(function Lantern({ tint }) {
  const [core, paper, rib, line] = PAPER[tint] ?? PAPER.peach;
  return (
    <svg viewBox="0 0 58 84" aria-hidden="true" className="bo-wl-lantern">
      <path d="M29 1v7" stroke={line} strokeWidth="2.200" strokeLinecap="round" />
      <path d="M10 28c0-11 8-17 19-17s19 6 19 17v17c0 11-8 18-19 18S10 56 10 45Z" fill={paper} />
      <path d="M38 13c6 3 10 8 10 15v17c0 11-8 18-19 18 9-8 12-34 9-50Z" fill={rib} opacity=".45" />
      <path d="M17 35c0-9 5-14 12-14s12 5 12 14v6c0 9-5 14-12 14s-12-5-12-14Z" fill={core} />
      <path d="M10.500 30c11 4 26 4 37 0M10.500 45c11 4 26 4 37 0" stroke={rib} strokeWidth="1.800" fill="none" />
      <path d="M10 28c0-11 8-17 19-17s19 6 19 17v17c0 11-8 18-19 18S10 56 10 45Z" fill="none" stroke={line} strokeWidth="2.500" />
      <rect x="19" y="7" width="20" height="7" rx="3.500" fill={rib} stroke={line} strokeWidth="2.200" />
      <rect x="20" y="60" width="18" height="7" rx="3.500" fill={rib} stroke={line} strokeWidth="2.200" />
      <path d="M29 67v5" stroke={line} strokeWidth="2.200" />
      <path d="M25.500 72h7l1.500 10h-10Z" fill="#ee4863" stroke="#8d1f3a" strokeWidth="2" strokeLinejoin="round" />
      <path d="M16 27c1-5 4-8 8-9" stroke="#fff" strokeWidth="2.800" strokeLinecap="round" fill="none" />
      {tint === "golden" && <path d="m29 29 2.900 6 6.600.900-4.800 4.600 1.200 6.500-5.900-3.200-5.900 3.200 1.200-6.500-4.800-4.600 6.600-.900Z" fill={paper} stroke={line} strokeWidth="1.800" strokeLinejoin="round" />}
    </svg>
  );
});

// A real sky's scatter: many faint, a few bright, never in rows.
const STARS = Array.from({ length: 58 }, (_, i) => {
  const at = (k) => Math.abs((Math.sin((i + 1) * k) * 43758.5453) % 1);
  const size = at(39.425);
  return { x: at(12.9898) * 414, y: at(78.233) ** 1.35 * 560, r: size > 0.92 ? 2 : size > 0.6 ? 1.300 : 0.900, faint: 0.35 + size * 0.6 };
});

/** The whole screen behind everything: evening by day, night in the dark. */
export const Evening = memo(function Evening() {
  return (
    <svg className="bo-wl-evening" viewBox="0 0 414 896" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <g className="bo-we-stars">
        {STARS.map((star, i) => (
          <circle key={i} cx={star.x} cy={star.y} r={star.r} opacity={star.faint} />
        ))}
      </g>
      <path className="bo-we-moon" d="M338 282a27 27 0 1 0 20 40 24 24 0 0 1-20-40Z" />
      <path className="bo-we-cloud" d="M-10 292c30-10 46-2 70-4s40-16 66-8 20 16 44 16H-10ZM250 372c26 0 30-14 56-16s34 10 56 8 30-6 62-2v14H250Z" />
      <path className="bo-we-cloud bo-we-cloud--low" d="M60 470c34 0 40-14 70-14s40 12 66 10 34-4 60 4ZM296 516c24 0 36-12 60-10s34 8 66 6v10H296Z" />
      <g transform="translate(0 -52)">
      <path className="bo-we-far" d="M-4 648c52-34 92-50 142-32 40 14 60 4 98-22 44-30 96-20 182 28v274H-4Z" />
      <path className="bo-we-mid" d="M-4 694c70-30 130-26 190-6 74 24 140 4 232-34v242H-4Z" />
      <g className="bo-we-village">
        <path d="M96 682v-16l11-9 11 9v18ZM122 684v-22l13-10 13 10v25ZM152 690v-15l10-8 10 8v18Z" />
        <path className="bo-we-lit" d="M104 672h6v7h-6ZM131 668h7v8h-7ZM159 680h6v6h-6Z" />
      </g>
      <path className="bo-we-trees" d="M300 676c-8 0-10-9-6-14 0-9 14-9 14 0 5 5 2 14-8 14ZM324 670c-10 0-12-11-7-17 0-11 17-11 17 0 6 6 2 17-10 17ZM346 662c-7 0-9-8-5-13 0-8 12-8 12 0 5 5 2 13-7 13Z" />
      </g>
    </svg>
  );
});

/** The top of the meadow in front, where they sit. */
export const Meadow = memo(function Meadow() {
  return (
    <svg className="bo-wl-meadow" viewBox="0 0 414 46" preserveAspectRatio="none" aria-hidden="true">
      <path className="bo-wm-land" d="M-4 24C70 4 150-1 207 0s150 6 211 25v24H-4Z" />
      <path className="bo-wm-edge" d="M-4 24C70 4 150-1 207 0s150 6 211 25" />
    </svg>
  );
});
/** Grass and little flowers on it. */
export const Tufts = memo(function Tufts() {
  return (
    <svg className="bo-wl-tufts" viewBox="0 0 414 170" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <path className="bo-wt-grass" d="M22 128c0-7-3-11-6-13M22 128c0-8 2-13 5-16M22 128c2-5 6-8 10-9M128 40c0-6-3-9-5-11M128 40c0-7 2-11 4-13M128 40c2-4 5-6 8-7M340 128c0-7-3-11-6-13M340 128c0-8 2-13 5-16M340 128c2-5 6-8 10-9M384 142c0-6-3-9-5-11M384 142c0-7 2-11 4-13M384 142c2-4 5-6 8-7M76 156c0-6-3-9-5-11M76 156c0-7 2-11 4-13M76 156c2-4 5-6 8-7M250 60c0-6-3-9-5-11M250 60c0-7 2-11 4-13" />
      {[[52, 134, "#fff"], [160, 92, "#ffd15c"], [372, 116, "#fff"], [206, 58, "#f9aebb"], [320, 78, "#ffd15c"], [110, 96, "#f9aebb"], [34, 160, "#ffd15c"]].map(([x, y, tone]) => (
        <g key={`${x}${y}`} transform={`translate(${x} ${y})`}>
          <path className="bo-wt-grass" d="M0 0v9" />
          <path d="M0-3.500v.1M3.300-1v.1M2 2.800v.1M-2 2.800v.1M-3.300-1v.1" stroke={tone} strokeWidth="4.400" strokeLinecap="round" />
          <circle r="1.700" fill={tone === "#ffd15c" ? "#c98a1c" : "#eaac30"} />
        </g>
      ))}
    </svg>
  );
});
export const Posts = memo(function Posts() {
  return (
    <svg className="bo-wl-posts" viewBox="0 0 270 116" aria-hidden="true">
      <path className="bo-wp-post" d="M12 14h9v98h-9ZM249 14h9v98h-9Z" />
      <circle className="bo-wp-knob" cx="16.500" cy="11" r="7.500" />
      <circle className="bo-wp-knob" cx="253.500" cy="11" r="7.500" />
      <path className="bo-wp-thread" d="M20 24C80 46 190 46 250 24" />
      <path className="bo-wp-knot" d="M20 21v7M250 21v7" />
    </svg>
  );
});
/** What a golden one sometimes carries. */
export const Coin = memo(function Coin({ size = 74 }) {
  return (
    <svg className="bo-wl-coin" viewBox="0 0 74 74" width={size} height={size} aria-hidden="true">
      <circle cx="37" cy="39" r="32" fill="#c98a1c" stroke="#87540c" strokeWidth="3" />
      <circle cx="37" cy="35" r="32" fill="#ffd666" stroke="#87540c" strokeWidth="3" />
      <circle cx="37" cy="35" r="24" fill="none" stroke="#eaac30" strokeWidth="3" />
      <path d="M22 35a15 15 0 0 1 30 0Z" fill="#fffbe9" stroke="#87540c" strokeWidth="2.600" strokeLinejoin="round" />
      <path d="M22 35h30a15 15 0 0 1-30 0Z" fill="#ee4863" stroke="#87540c" strokeWidth="2.600" strokeLinejoin="round" />
      <path d="M14 27c2-6 6-11 12-13" stroke="#fff7d0" strokeWidth="4" strokeLinecap="round" fill="none" />
    </svg>
  );
});
