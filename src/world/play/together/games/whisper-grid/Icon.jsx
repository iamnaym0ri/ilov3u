// Whisper grid's tile: paper cards in the lavender field, a ribbon round the pair that blooms, and the whisper over them.
const CARDS = [
  [4, 27, 0],
  [23.500, 27, 1],
  [43, 27, 0],
  [4, 44, 0],
  [23.500, 44, 0],
  [43, 44, 1],
];
export default function Icon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
      <path d="M0 62C10 30 54 30 64 62Z" fill="#d6c7ea" />
      {CARDS.map(([x, y, grown]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width="17" height="14" rx="4.500" fill={grown ? "#8cc48f" : "#d8c6da"} stroke={grown ? "#2f6b41" : "#6a4a86"} strokeWidth="1.900" />
          <rect x={x + 1} y={y + 1} width="15" height="9.800" rx="3.600" fill={grown ? "#d2ebce" : "#fffaf0"} />
          {!grown && <path d={`M${x + 5} ${y + 6}h7`} stroke="#6a4a86" strokeOpacity="0.55" strokeWidth="2.200" />}
        </g>
      ))}
      <path d="M32 34C36 45 44 44 51.500 50" fill="none" stroke="#7c1733" strokeWidth="4.600" />
      <path d="M32 34C36 45 44 44 51.500 50" fill="none" stroke="#ef8aa2" strokeWidth="2.200" />
      {[
        [32, 33],
        [51.500, 50],
      ].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`} stroke="#6a4fa8" strokeWidth="1.400">
          {[0, 72, 144, 216, 288].map((turn) => (
            <path key={turn} d="M0 0C-3-1.700-3.900-5.200-2.200-7 -1.200-8 1.200-8 2.200-7 3.900-5.200 3-1.700 0 0Z" fill="#c9b6f2" transform={`rotate(${turn})`} />
          ))}
          <circle r="2.400" fill="#ffd35e" stroke="#9a6a1c" />
        </g>
      ))}
      <path d="M14 3H50a7 7 0 0 1 7 7v4a7 7 0 0 1-7 7H27l-7 5.500 1-5.500H14a7 7 0 0 1-7-7V10a7 7 0 0 1 7-7Z" fill="#fff" stroke="#a81f45" strokeWidth="2.200" />
      <path d="M32 18.200c-4-2.800-6.300-4.900-6.300-7.400a3.200 3.200 0 0 1 6.300-1.200 3.200 3.200 0 0 1 6.300 1.200c0 2.500-2.300 4.600-6.300 7.400Z" fill="#e0475f" stroke="#7c1733" strokeWidth="1.500" />
      <path d="M17 12h.1M47 12h.1" stroke="#a81f45" strokeWidth="3.600" />
    </svg>
  );
}
