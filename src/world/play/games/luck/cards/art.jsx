// The lilac deck and the room it's played in, drawn for this game.
import { memo } from "react";

const PATHS = {
  heart: { d: "M16 28C6 21 2 16 2 10.500 2 6.400 5.200 3.500 9 3.500c3 0 5.400 1.700 7 4.200 1.600-2.500 4-4.200 7-4.200 3.800 0 7 2.900 7 7 0 5.500-4 10.500-14 17.500z", fill: "#e8536c", line: "#8d1f3a" },
  star: { d: "M16 2.500l4.100 8.600 9.400 1.200-6.900 6.500 1.800 9.300L16 23.600l-8.400 4.500 1.800-9.300-6.900-6.500 9.400-1.200z", fill: "#ffcf5e", line: "#94610c" },
  moon: { d: "M20 3a13 13 0 1 0 9 21A11 11 0 0 1 20 3z", fill: "#bba6ea", line: "#56408a" },
};
export const SuitMark = ({ suit, ...rest }) => (
  <svg className="card-suit" viewBox="0 0 32 32" aria-hidden="true" {...rest}>
    {suit === "flower" ? (
      <g stroke="#2f6446" strokeWidth="2.200" strokeLinejoin="round">
        {[0, 72, 144, 216, 288].map((angle) => (
          <ellipse key={angle} cx="16" cy="8.500" rx="5.400" ry="7" transform={`rotate(${angle} 16 16)`} fill="#96cba6" />
        ))}
        <circle cx="16" cy="16" r="4.600" fill="#ffdc7d" />
      </g>
    ) : (
      <path d={PATHS[suit].d} fill={PATHS[suit].fill} stroke={PATHS[suit].line} strokeWidth="2.200" strokeLinejoin="round" />
    )}
  </svg>
);

export const CardFace = memo(function CardFace({ card }) {
  return (
    <div className="lilac-card lilac-card--face" data-suit={card.suit}>
      <span className="lilac-card__corner">
        <b>{card.rank}</b>
        <SuitMark suit={card.suit} />
      </span>
      <span className="lilac-card__middle">
        <b>{card.rank}</b>
        <SuitMark suit={card.suit} />
      </span>
      <span className="lilac-card__corner lilac-card__corner--end">
        <b>{card.rank}</b>
        <SuitMark suit={card.suit} />
      </span>
    </div>
  );
});

const ROWS = Array.from({ length: 7 }, (_, y) => Array.from({ length: 5 }, (_, x) => [x * 20 + (y % 2 ? 20 : 10), y * 20 + 10])).flat();
export const CardBack = memo(function CardBack() {
  return (
    <div className="lilac-card lilac-card--back" aria-hidden="true">
      <svg viewBox="0 0 100 140">
        <rect className="bo-lb-in" x="5" y="5" width="90" height="130" rx="9" />
        <g className="bo-lb-dots">
          {ROWS.filter(([x, y]) => x < 95 && Math.hypot(x - 50, (y - 70) * 0.8) > 30).map(([x, y]) => (
            <path key={`${x} ${y}`} d={`M${x} ${y - 4.500}l3 4.500-3 4.500-3-4.500Z`} />
          ))}
        </g>
        <ellipse className="bo-lb-oval" cx="50" cy="70" rx="25" ry="31" />
        <path className="bo-lb-thread" d="M27 82c8 5 14-1 23 0s15 5 23 0" />
        <path className="bo-lb-heart" d="M50 86C38 78 33 72 33 65.500c0-4.900 3.900-8.500 8.300-8.500 3.700 0 6.800 2.100 8.700 5.200 1.900-3.100 5-5.200 8.700-5.200 4.400 0 8.300 3.600 8.300 8.500C67 72 62 78 50 86Z" />
      </svg>
    </div>
  );
});

/** The wall behind the table: striped paper, two little pictures, a lamp's light from above left. */
export const Room = memo(function Room() {
  return (
    <svg className="cards-room" viewBox="0 0 414 896" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <g className="cards-stripes">
        {Array.from({ length: 11 }, (_, i) => (
          <rect key={i} x={i * 40 - 6} y="0" width="18" height="420" />
        ))}
      </g>
      <path className="cards-light" d="M-120-60 60-60 330 420H-120Z" />
      <g transform="rotate(-3 62 188)">
        <rect className="cards-frame" x="34" y="152" width="56" height="68" rx="7" />
        <rect className="cards-frame__in" x="42" y="160" width="40" height="52" rx="3" />
        <path className="cards-frame__heart" d="M62 199c-9-6-13-10-13-15.500 0-4 3-6.500 6.400-6.500 2.800 0 5.200 1.600 6.600 4 1.400-2.400 3.800-4 6.600-4 3.400 0 6.400 2.500 6.400 6.500 0 5.500-4 9.500-13 15.500Z" />
      </g>
      <g transform="rotate(2.500 352 190)">
        <rect className="cards-frame" x="324" y="152" width="56" height="68" rx="7" />
        <rect className="cards-frame__in" x="332" y="160" width="40" height="52" rx="3" />
        <path className="cards-frame__moon" d="M356 172a15 15 0 1 0 10 24 12.500 12.500 0 0 1-10-24Z" />
      </g>
    </svg>
  );
});
